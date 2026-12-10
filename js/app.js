import { units, kcal, PRESETS, BEER_TIERS, BEER_SIZES, beer, BILAN_DRINKS, family, bac, H } from "./calc.js";
import { weekStats, comparisonText, resultPhrase, dotsOver } from "./week.js";
import { openStore, requestPersist, exportData, importData } from "./store.js";
import { MOMENTS, momentOf, momentLabel, drinkTime, favKey, isFav, toggleFav, initialFavs, momentsInsight, goalComment } from "./entry.js";
import { defiKey, canPropose, withDefi, defiPhase, defiPhrase, DEFI_MAX } from "./defi.js";
import { esc, fmt, plural, int, icon, hm, dayShort, dayLong, key, sod, monday, addDays, bigGlass, dayEnd } from "./ui.js";

{
const $ = id => document.getElementById(id);
let store, drinks = [], profile = {}, favs = [];
let weekStart = monday(new Date());
let tab = "mois", selDay = sod(new Date()), monthRef = new Date(), beerSize = "demi", undo = null, tt = 0;
// Écran « Ajouter un verre »
let addAgo = 0, addDay = sod(new Date()), addTime = null, addMoment = null, basket = [], famTab = "biere", saving = false, otherDay = false, whenOpen = false;
let semTab = "resume", defiVal = 6;
let wz = 0, wzGoal = 10, defiAns = null; // accueil : étape (0 présentation, 1 objectif, 2 favoris, 3 profil, 4 défi), objectif, réponse au défi
const specs = new Map(); // clé -> boisson, rempli au rendu
let installEvt = null;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const SHARE = `<svg viewBox="0 0 24 24" width="20" height="20" aria-label="Partager" style="vertical-align:-4px"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="#2f7cf6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 10H5v10h14V10h-2" fill="none" stroke="#2f7cf6" stroke-width="2" stroke-linejoin="round"/></svg>`;
const ADDHOME = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="vertical-align:-4px"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="#3a2a2a" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="#3a2a2a" stroke-width="2" stroke-linecap="round"/></svg>`;
const STAR = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.1 5.9L12 16.5l-5.3 2.9 1.1-5.9L3.4 9.4l6-.7z" fill="${on ? "#f2a93b" : "none"}" stroke="${on ? "#f2a93b" : "#c9b3a8"}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const reg = s => { const k = favKey(s); specs.set(k, s); return k; };
const toDrink = (spec, t, m) => ({ id: "d" + t + Math.random().toString(36).slice(2, 8), t, n: spec.n, fam: family(spec), ml: spec.ml, deg: spec.deg, sucre: spec.sucre, u: units(spec.ml, spec.deg), ...(m ? { m } : {}) });
const inDay = d => { const a = sod(d).getTime(), b = dayEnd(d).getTime(); return drinks.filter(x => x.t >= a && x.t < b).sort((x, y) => x.t - y.t); };
const sumDay = d => inDay(d).reduce((s, x) => s + x.u, 0);
const kcalDay = d => inDay(d).reduce((s, x) => s + kcal(x), 0);
const cap = s => s[0].toUpperCase() + s.slice(1);
// Premier jour suivi : le plus ancien entre le premier lancement et le premier verre noté.
function sinceDate() {
  let t = profile.since ? parseKey(profile.since).getTime() : Date.now();
  for (const d of drinks) if (d.t < t) t = d.t;
  return sod(new Date(t));
}
const goal = () => Number.isFinite(profile.g) && profile.g !== 10 ? profile.g : null;
const verres = n => fmt(n) + (n >= 2 ? " verres" : " verre");
const whenLabel = x => x.m ? momentLabel(x.m) : hm(x.t);

function toast(msg, fn) { $("tmsg").textContent = msg; undo = fn; $("tundo").hidden = !fn; $("toast").hidden = false; clearTimeout(tt); tt = setTimeout(() => $("toast").hidden = true, 6000); }
$("tundo").onclick = async () => { $("toast").hidden = true; if (undo) await undo(); undo = null; };

let writeFailed = false;
async function safe(fn) {
  try { await fn(); return true; }
  catch (e) { writeFailed = true; banners(); toast("Enregistrement impossible sur ce téléphone (espace plein ?). Rien n'a été noté."); return false; }
}
async function reload() { drinks = await store.allDrinks(); }
async function saveProfile(p) { profile = { ...profile, ...p }; applyBig(); await safe(() => store.setProfile(profile)); }
const applyBig = () => document.documentElement.classList.toggle("big", !!profile.big);
async function setFavs(f) { favs = f; await saveProfile({ favs: f }); }

/* ---------- bandeaux ---------- */
function banners() {
  const out = [];
  if (writeFailed) out.push(`<div class="banner warn"><span>Ton téléphone a refusé d'enregistrer. Libère de l'espace, puis sauvegarde tes données.</span></div>`);
  else if (store && !store.persistent) out.push(`<div class="banner warn"><span>Tes données ne seront pas gardées sur ce navigateur (navigation privée ?).</span></div>`);
  else if (!standalone() && !profile.hideInstall && ["semaine", "historique"].includes(route())) {
    const close = `<button data-act="hideinstall" aria-label="Masquer">✕</button>`;
    if (installEvt) out.push(`<div class="banner"><span><b>Installe Mon Verre Clair</b> sur ton téléphone : gratuit, sans compte, et tes données sont protégées.</span><button data-act="install">Installer</button>${close}</div>`);
    else if (isIOS()) out.push(`<div class="banner"><span><b>Installe l'appli</b> : touche ${SHARE} puis « Sur l'écran d'accueil ».</span><button data-act="iosinstall">Voir</button>${close}</div>`);
    else out.push(`<div class="banner"><span>Installe l'appli sur ton écran d'accueil pour garder tes données.</span><button data-act="howinstall">Comment ?</button>${close}</div>`);
  }
  $("banners").innerHTML = out.join("");
}

/* ---------- ma semaine ---------- */
const weekLabel = () => { const a = weekStart, b = addDays(weekStart, 6), o = { day: "numeric", month: "long" }; return "Semaine du " + a.toLocaleDateString("fr-FR", a.getMonth() === b.getMonth() ? { day: "numeric" } : o) + " au " + b.toLocaleDateString("fr-FR", o); };
const isCurrentWeek = () => key(weekStart) === key(monday(new Date()));
const wnav = () => `<div class="wnav"><button class="round" data-wk="-1" aria-label="Semaine précédente">‹</button><strong>${esc(weekLabel())}</strong><button class="round" data-wk="1" aria-label="Semaine suivante" ${isCurrentWeek() ? "disabled" : ""}>›</button></div>`;
function drinkRow(x) {
  return `<li>${icon(family(x))}<span>${esc(x.n)}<br><span class="note">${esc(whenLabel(x))} · ${esc(verres(x.u))} standard</span></span><button class="x" data-del="${esc(x.id)}" aria-label="Supprimer ${esc(x.n)} (${esc(whenLabel(x))})">✕</button></li>`;
}
function viewSemaine() {
  const now = new Date(), s = weekStats(drinks, weekStart, now, sinceDate());
  const days = [...Array(7)].map((_, i) => addDays(weekStart, i)), since = sinceDate();
  const mx = Math.max(3, ...s.perDay), today = key(now);
  const bars = days.map((d, i) => {
    const fut = i >= s.elapsed, u = s.perDay[i];
    const lab = dayShort(d)[0].toUpperCase();
    return `<button class="bd${key(d) === today ? " td" : ""}" ${fut ? "disabled" : `data-jump="${key(d)}"`} aria-label="${esc(dayLong(d))} : ${fut ? "à venir" : verres(u)}"><span class="bt">${fut ? "" : u ? fmt(u) : ""}</span><span class="bw">${fut ? '<i class="f"></i>' : `<i class="${u > 2 ? "o" : u ? "" : "z"}" style="height:${u ? Math.max(8, u / mx * 100) : 6}%"></i>`}</span>${lab}</button>`;
  }).join("");
  const list = days.slice(0, s.elapsed).reverse().map(d => {
    const ds = inDay(d), u = ds.reduce((a, x) => a + x.u, 0), isT = key(d) === today;
    const title = (isT ? "Aujourd'hui · " : "") + (isT ? dayLong(d).split(" ").slice(0, 2).join(" ") : cap(dayLong(d).split(" ").slice(0, 2).join(" ")));
    return `<section class="dsec" id="j-${key(d)}"><div class="dh"><b>${esc(title)}</b><span>${ds.length ? esc(verres(u)) : ""}</span><button class="chip sm" data-addon="${key(d)}" aria-label="Ajouter un verre ${esc(dayLong(d))}">+ Ajouter</button></div>
    ${ds.length ? `<ul class="list card">${ds.map(drinkRow).join("")}</ul>` : d < since ? '<p class="note" style="margin:0">Pas encore suivi, à ajouter de mémoire</p>' : isT ? '<p class="note" style="margin:0">Rien de noté pour l\'instant.</p>' : '<p class="zerod">Jour sans alcool</p>'}</section>`;
  }).join("");
  const intro = !drinks.length ? `<button class="forgot" data-stab="jours"><span><b>Des verres oubliés ?</b><small>Ajoute-les sur les jours passés</small></span><span aria-hidden="true">›</span></button>` : "";
  const over = dotsOver(profile.s), gl = goal();
  // « Prêt pour un petit défi ? » : une ligne tant qu'aucun verre n'est noté cette semaine, puis une pastille, puis la comparaison.
  const defis = profile.defis || {}, guess = defis[defiKey(weekStart)], phase = defiPhase(defis, weekStart, now);
  const defiTop = isCurrentWeek() && canPropose({ drinks, start: weekStart, defis })
    ? `<button class="forgot defi" data-act="defi"><span><b>🎯 Prêt pour un petit défi ?</b><small>Devine combien de verres tu vas boire cette semaine</small></span><span aria-hidden="true">›</span></button>`
    : phase === "running" ? `<p class="lockp">🔒 Défi : tu as prévu ${guess} verre${guess > 1 ? "s" : ""}</p>` : "";
  const defiRes = phase === "done"
    ? `<div class="card defires"><b>🎯 Ton petit défi</b><div class="dr"><div><strong>${guess}</strong><small>prévu</small></div><span aria-hidden="true">→</span><div><strong>${s.total}</strong><small>réel</small></div></div><p class="note" style="margin:0">${esc(defiPhrase(guess, s.total))}</p></div>` : "";
  const resume = `${defiTop}<div class="hero">${bigGlass(Math.min(1, s.totalExact / 14))}<div><div class="big">${s.total}</div><div style="font-weight:600">verre${s.total > 1 ? "s" : ""} standard</div><div class="note">${s.elapsed < 7 ? "Semaine en cours, " + s.elapsed + " jour" + (s.elapsed > 1 ? "s" : "") + " sur 7" : "Semaine complète"}</div></div></div>${defiRes}
  <p class="sub" style="margin-top:10px">${resultPhrase(s, drinks.length > 0)}</p>
  ${gl !== null ? `<p class="goal${s.totalExact > gl ? " over" : ""}">${s.totalExact > gl ? "Au-dessus de" : "Dans"} ton objectif de ${gl} verre${gl > 1 ? "s" : ""} par semaine</p>` : ""}
  <div class="bars card">${bars}</div>
  ${intro}
  <div class="eq">
   <div class="w"><strong>≈ ${s.croissants} croissant${s.croissants > 1 ? "s" : ""}</strong><small>${int(s.kcal)} kcal cette semaine</small></div>
   <div><strong>${s.daysOver2 ? s.daysOver2 + " jour" + (s.daysOver2 > 1 ? "s" : "") : "Aucun jour"}</strong><small>à plus de 2 verres</small></div>
   <div><strong>${s.daysZero ? s.daysZero + " jour" + (s.daysZero > 1 ? "s" : "") : "Pas encore"}</strong><small>${s.daysZero ? "sans alcool" : "de jour sans alcool cette semaine"}</small></div>
  </div>
  <div class="card">${esc(comparisonText(s.exceeds, profile.s))}<div class="dots" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i >= 10 - over ? "o" : ""}"></i>`).join("")}</div>
  <p class="note" style="margin:8px 0 0">Source : Baromètre de Santé publique France 2024.</p></div>
  ${momentsHTML()}
  <p class="note">Repère santé : 10 verres max par semaine, pas plus de 2 par jour, et des jours sans.</p>
  <p class="quiet">Besoin d'en parler ? <button data-act="help">Alcool Info Service</button></p>`;
  const jours = `${!drinks.length ? '<p class="note" style="margin:0 0 4px">Ajoute des verres sur n\'importe quel jour.</p>' : ""}${list}<p class="note" style="margin-top:12px">Les nombres sont en verres standard (10 g d'alcool).</p>`;
  return `<h1>Ma semaine</h1>${wnav()}
  <div class="seg" role="group" aria-label="Affichage"><button data-stab="resume" aria-pressed="${semTab === "resume"}">Résumé</button><button data-stab="jours" aria-pressed="${semTab === "jours"}">Jour par jour</button></div>
  ${semTab === "jours" ? jours : resume}`;
}

/* ---------- ajouter un verre ---------- */
function pickBtn(s, label, sub, hideFmt) {
  const k = reg(s), n = basket.filter(b => b.k === k).reduce((a, b) => a + b.n, 0), on = isFav(favs, s);
  // « Bière légère · demi 25 cl » : le nom sur une ligne, le format passe dans la ligne du dessous.
  const [nm, fmtPart] = (label || s.n).split(" · ");
  const par = /^(.+?) \((.+)\)$/.exec(nm); // « Digestif (cognac, calvados) » : précisions en dessous
  if (par && !fmtPart) { label = par[1]; sub = par[2] + (sub ? " · " + sub : ""); }
  if (fmtPart) { const rest = s.fam === "biere" && sub && !sub.startsWith(fmtPart) ? sub.replace(/^\d+([,.]\d+)? cl · /, "") : ""; label = nm; sub = hideFmt ? rest : fmtPart + (rest ? " · " + rest : ""); }
  return `<div class="pick${n ? " in" : ""}"><button class="pa" data-pick="${esc(k)}" tabindex="-1" aria-hidden="true">${icon(family(s))}<span><strong${(label || s.n).length > 17 ? ' class="long"' : ""}>${esc(label || s.n)}</strong>${sub ? `<small>${esc(sub)}</small>` : ""}</span></button><div class="step"><button data-minus="${esc(k)}" ${n ? "" : "disabled"} aria-label="Un ${esc(s.n)} de moins">−</button><output aria-live="polite" aria-label="${n} ${esc(s.n)}">${n}</output><button data-pick="${esc(k)}" aria-label="Un ${esc(s.n)} de plus">+</button></div><button class="star" data-fav="${esc(k)}" aria-pressed="${on}" aria-label="${on ? "Retirer des favoris" : "Mettre en favori"} : ${esc(s.n)}">${STAR(on)}</button></div>`;
}
function allDrinksHTML() {
  const tabs = [["biere", "Bières"], ["vin", "Vins"], ["fort", "Forts"], ["cocktail", "Cocktails"]].map(([f, l]) => `<button class="ft" data-ft="${f}" aria-pressed="${f === famTab}">${icon(f)}<span>${l}</span></button>`).join("");
  let body;
  if (famTab === "biere") {
    const sizes = Object.entries(BEER_SIZES).map(([k, z]) => `<button class="chip${k === beerSize ? " on" : ""}" data-size="${k}" aria-pressed="${k === beerSize}">${esc(z.label)} <small>(${fmt(z.ml / 10)} cl)</small></button>`).join("");
    body = `<div class="row nowrap">${sizes}</div>` + Object.entries(BEER_TIERS).map(([k, t]) => pickBtn(beer(k, beerSize), "", `${t.window} · ${t.examples}`, true)).join("") + PRESETS.filter(p => p.fam === "biere").map(p => pickBtn(p, "", p.s)).join("");
  } else body = PRESETS.filter(p => p.fam === famTab).map(p => pickBtn(p, "", p.s)).join("");
  return `<div class="fts">${tabs}</div><div class="picks">${body}</div>
  <details class="custom"><summary>Boisson personnalisée</summary><form class="form" id="custom"><label>Nom<input id="cn" maxlength="40" placeholder="Ex. bière de Noël"></label><div class="row"><label>Volume (cl)<input id="cv" type="number" inputmode="decimal" min="1" max="200" step="0.5" required></label><label>Degré (%)<input id="cd" type="number" inputmode="decimal" min="0.5" max="80" step="0.1" required></label></div><button class="btn soft" type="submit">Ajouter à ma sélection</button></form></details>`;
}
const isTodaySel = () => key(addDay) === key(new Date());
function addWhenLabel() {
  if (isTodaySel()) return "aujourd'hui à " + (addTime || hm(Date.now()));
  const d = addDay.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" });
  return d + (addMoment ? ", " + momentLabel(addMoment).toLowerCase() : addTime ? " à " + addTime : "");
}
function viewAjouter() {
  specs.clear();
  const now = new Date(), today = sod(now);
  const chips = [...Array(7)].map((_, i) => addDays(today, -i)).map((d, i) => {
    const lab = i === 0 ? "Aujourd'hui" : i === 1 ? "Hier" : cap(dayShort(d)) + " " + d.getDate();
    const on = key(d) === key(addDay);
    return `<button class="chip${on ? " on" : ""}" data-aday="${key(d)}" aria-pressed="${on}">${esc(lab)}</button>`;
  }).join("");
  const older = addDay < addDays(today, -6);
  // « Quand » : une ligne tant qu'on note un verre de maintenant ; déplié d'office pour un autre jour.
  const open = whenOpen || !isTodaySel() || otherDay;
  const hourRow = isTodaySel()
    ? `<div class="hour"><input type="time" id="atime" value="${esc(addTime || hm(now.getTime()))}" aria-label="Heure"><button class="chip${!addTime && !addAgo ? " on" : ""}" data-ago="0">Maintenant</button><button class="chip${addAgo === 60 ? " on" : ""}" data-ago="60">−1 h</button><button class="chip${addAgo === 120 ? " on" : ""}" data-ago="120">−2 h</button></div>`
    : `<div class="chips">${MOMENTS.map(m => `<button class="chip${addMoment === m.k ? " on" : ""}" data-mom="${m.k}" aria-pressed="${addMoment === m.k}">${esc(m.label)}</button>`).join("")}</div>
       <label class="inl">ou à une heure précise <input type="time" id="ptime" value="${esc(addTime || "")}"></label>`;
  const when = open
    ? `<div class="whenx"><div class="wh"><h3>Quand ?</h3>${isTodaySel() && !otherDay ? `<button class="lk" data-act="closewhen">Fermer</button>` : ""}</div>
       <div class="chips scroll">${chips}<button class="chip${older || otherDay ? " on" : ""}" data-act="otherday">Autre jour</button></div>
       ${older || otherDay ? `<label class="inl">Date <input type="date" id="adate" max="${key(today)}" value="${key(addDay)}"></label>` : ""}
       ${hourRow}</div>`
    : `<button class="when-line" data-act="openwhen" aria-expanded="false"><span aria-hidden="true">🕐</span><span>Aujourd'hui · ${esc(addTime || hm(now.getTime()))}</span><span class="lk">Modifier</span></button>`;
  const favHTML = favs.length ? `<div class="picks">${favs.map(f => pickBtn(f, "", fmt(f.ml / 10) + " cl · " + fmt(f.deg) + " %")).join("")}</div>`
    : `<p class="note">Touche ☆ pour retrouver une boisson ici.</p>`;
  const nb = basket.reduce((a, b) => a + b.n, 0);
  const need = !isTodaySel() && !addMoment && !addTime;
  const tot = basket.reduce((a, b) => a + units(b.s.ml, b.s.deg) * b.n, 0);
  const bask = nb ? `<h3>Ma sélection · ${esc(verres(tot))} standard</h3><ul class="list card bask">${basket.map((b, i) => `<li>${icon(family(b.s))}<span>${esc(b.s.n)}${b.n > 1 ? " ×" + b.n : ""}<br><span class="note">${esc(verres(units(b.s.ml, b.s.deg) * b.n))} standard</span></span><button class="x" data-unb="${i}" aria-label="Retirer ${esc(b.s.n)}">−</button></li>`).join("")}</ul>` : "";
  return `<h1>Ajouter un verre</h1>
  ${when}
  <h3>Mes favoris</h3>${favHTML}
  <h3>Toutes les boissons</h3>${allDrinksHTML()}
  ${bask}
  ${nb ? `<div class="ctabar"><button class="btn" data-act="save" ${need ? "disabled" : ""}>${need ? "Choisis un moment" : `Ajouter ${nb} boisson${nb > 1 ? "s" : ""} · ${esc(addWhenLabel())}`}</button></div>` : ""}`;
}
function resetAdd(day) { whenOpen = false; addAgo = 0; addDay = sod(day || new Date()); addTime = null; addMoment = null; basket = []; otherDay = false; }

/* ---------- tes moments ---------- */
function momentsHTML() {
  const r = momentsInsight(drinks, new Date());
  if (!r.ready) return `<div class="card"><h2>Tes moments</h2><p class="note">Encore ${Math.max(1, Math.ceil(r.need - r.total))} verre${Math.ceil(r.need - r.total) >= 2 ? "s" : ""} notés sur 4 semaines, et tu verras à quels moments tu bois le plus. C'est souvent là qu'on peut lever le pied le plus facilement.</p></div>`;
  return `<div class="card"><h2>Tes moments</h2><p>${esc(r.text)}</p>
  <div class="mom">${r.shares.map(x => `<div><span>${esc(x.label)}</span><i><b style="width:${x.pct}%" class="${x.k === r.top ? "top" : ""}"></b></i><small>${x.pct} %</small></div>`).join("")}</div>
  <p class="note" style="margin:8px 0 0">Sur les 4 dernières semaines. Une piste : prévoir une boisson sans alcool que tu aimes pour ce moment-là.</p></div>`;
}
/* ---------- historique ---------- */
function viewHistorique() {
  return `<h1>Historique</h1><div class="card"><div class="tabs" role="tablist">${[["mois", "Mois"], ["semaine", "Semaines"], ["jour", "Jour"]].map(([t, l]) => `<button role="tab" data-tab="${t}" aria-selected="${t === tab}">${l}</button>`).join("")}</div><div id="panel">${panelHTML()}</div></div>`;
}
function panelHTML() {
  const now = new Date();
  if (tab === "jour") {
    const a = selDay.getTime(), b = dayEnd(selDay).getTime(), list = drinks.filter(x => x.t >= a && x.t < b).sort((x, y) => x.t - y.t), tot = list.reduce((s, x) => s + x.u, 0), kc = list.reduce((s, x) => s + kcal(x), 0);
    const isToday = key(selDay) === key(now);
    return `<div class="mnav"><button class="round" data-nav="-1" aria-label="Jour précédent">‹</button><strong>${isToday ? "Aujourd'hui" : esc(dayLong(selDay))}</strong><button class="round" data-nav="1" aria-label="Jour suivant" ${isToday ? "disabled" : ""}>›</button></div>
    <div class="stats"><div><b>${fmt(tot)}</b>verre${tot >= 2 ? "s" : ""} standard</div><div><b>${int(kc)}</b>kcal</div><div><b>${fmt(tot * 10)} g</b>d'alcool pur</div></div>
    ${tot > 2 ? '<p class="stop">Plus de 2 verres ce jour-là.</p>' : tot === 0 ? '<p style="color:var(--mint2);font-weight:600">Jour sans alcool.</p>' : ""}
    <ul class="list">${list.map(x => `<li>${icon(family(x))}<span>${esc(x.n)}<br><span class="note">${esc(whenLabel(x))} · ${fmt(x.ml / 10)} cl · ${fmt(x.deg)} % · ${int(kcal(x))} kcal</span></span><span class="u">${fmt(x.u)}</span><button class="x" data-del="${esc(x.id)}" aria-label="Supprimer ${esc(x.n)} (${esc(whenLabel(x))})">✕</button></li>`).join("")}</ul>`;
  }
  if (tab === "semaine") {
    const rows = [0, 1, 2, 3].map(k => { const m = addDays(monday(now), -7 * k); const ds = [...Array(7)].map((_, i) => addDays(m, i)).filter(d => d <= now); const us = ds.map(sumDay); return { m, t: us.reduce((s, x) => s + x, 0), kc: ds.reduce((s, d) => s + kcalDay(d), 0), sans: us.filter(x => x === 0).length, heavy: us.filter(x => x > 2).length }; });
    return `<h3>Les 4 dernières semaines</h3><ul class="list">${rows.map((r, k) => `<li><span>${k ? "Semaine du " + r.m.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "Cette semaine"}<br><span class="note">${r.sans} jour${r.sans > 1 ? "s" : ""} sans · ${r.heavy} jour${r.heavy > 1 ? "s" : ""} à plus de 2 · ${int(r.kc)} kcal</span></span><span class="u" style="${r.t > (goal() ?? 10) ? "color:var(--acc2)" : ""}">${fmt(r.t)} / ${goal() ?? 10}</span></li>`).join("")}</ul>
    <p class="note">Moyenne : ${fmt(rows.reduce((s, r) => s + r.t, 0) / 4)} verres et ${int(rows.reduce((s, r) => s + r.kc, 0) / 4)} kcal par semaine.</p>`;
  }
  const y = monthRef.getFullYear(), mo = monthRef.getMonth(), first = new Date(y, mo, 1), nd = new Date(y, mo + 1, 0).getDate(), off = (first.getDay() + 6) % 7;
  let tot = 0, kc = 0, sans = 0, heavy = 0, cells = "";
  for (let i = 0; i < off; i++) cells += "<span></span>";
  for (let d = 1; d <= nd; d++) {
    const dt = new Date(y, mo, d), fut = dt > now, u = fut ? 0 : sumDay(dt);
    if (!fut) { tot += u; kc += kcalDay(dt); if (u === 0) sans++; if (u > 2) heavy++; }
    cells += `<button data-d="${key(dt)}" class="${fut ? "fut" : u === 0 ? "c0" : u > 2 ? "c3" : ""}" ${fut ? "disabled" : ""} aria-label="${d} : ${fut ? "à venir" : plural(u, "verre")}"><b>${d}</b>${fut ? "" : fmt(u)}</button>`;
  }
  const isCur = y === now.getFullYear() && mo === now.getMonth();
  return `<div class="mnav"><button class="round" data-mo="-1" aria-label="Mois précédent">‹</button><strong>${first.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</strong><button class="round" data-mo="1" aria-label="Mois suivant" ${isCur ? "disabled" : ""}>›</button></div>
  <div class="stats"><div><b>${fmt(tot)}</b>verres</div><div><b>${int(kc)}</b>kcal</div><div><b>${sans}</b>jours sans</div><div><b>${heavy}</b>jours à plus de 2</div></div>
  <div class="cal">${["L", "M", "M", "J", "V", "S", "D"].map(x => `<span class="h">${x}</span>`).join("")}${cells}</div>
  <p class="note" style="margin-top:8px">Vert menthe : jour sans alcool. Pêche : plus de 2 verres.</p>`;
}

function driveHTML() {
  const r = bac(drinks, profile, Date.now());
  if (!r) {
    const n = drinks.filter(x => x.t > Date.now() - 864e5 && x.t <= Date.now()).length;
    return `<p><b>Je ne peux pas estimer ton taux pour l'instant.</b></p>
    <p>${n ? `Tu as noté ${esc(plural(n, "verre"))} ces dernières 24 h, mais il` : "Il"} me faut ton poids pour calculer. Renseigne-le dans ton profil (le sexe et le permis affinent l'estimation).</p>
    <p class="stop">Dans le doute, ne conduis pas.</p>
    <a class="btn" href="#profil">Compléter mon profil</a>`;
  }
  const S = profile.p === "1" ? 0.2 : 0.5, c = r.c, toS = c > S ? (c - S) / r.beta : 0, to0 = c / r.beta;
  const hh = h => { const m = Math.ceil(h * 60); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0"); };
  const at = h => hm(Date.now() + h * H);
  let msg;
  if (c === 0) msg = "<p>D'après tes verres notés, il ne devrait plus rester d'alcool dans le sang.</p>";
  else if (c >= S * 0.7) msg = `<p class="stop">Ne conduis pas.</p><p>${c > S ? `Estimation au-dessus du seuil de ${fmt(S)} g/L pendant encore environ ${hh(toS)} (vers ${at(toS)}).` : `Estimation proche du seuil de ${fmt(S)} g/L.`} Retour à zéro estimé vers ${at(to0)}.</p>`;
  else msg = `<p>Estimation sous le seuil de ${fmt(S)} g/L, mais l'attention et les réflexes baissent dès le premier verre. Retour à zéro estimé vers ${at(to0)}.</p>`;
  return `<div class="bac">≈ ${c.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} g/L</div><p class="note">Taux estimé dans le sang maintenant${profile.p === "1" ? ", permis probatoire" : ""}.</p>${msg}`;
}

/* ---------- profil ---------- */
function viewProfil() {
  const p = profile;
  return `<h1>Mon profil</h1>
  <form class="card form" id="prof">
   <label>Sexe<select id="ps"><option value="">Je préfère ne pas dire</option><option value="h">Homme</option><option value="f">Femme</option></select></label>
   <label>Poids (kg)<input id="pw" type="number" inputmode="numeric" min="30" max="250" value="${esc(p.w ?? "")}"></label>
   <label>Permis<select id="pp"><option value="0">Plus de 3 ans</option><option value="1">Probatoire (moins de 3 ans)</option><option value="n">Pas de permis</option></select></label>
   <label>Objectif (verres par semaine)<input id="pg" type="number" inputmode="numeric" min="0" max="50" value="${esc(p.g ?? 10)}"></label>
   <p class="note" style="margin-top:-4px">Pour info, le repère santé est de 10 verres par semaine.</p>
   <p class="note" id="saved">Tes changements sont enregistrés automatiquement. Le poids et le sexe servent uniquement à l'estimation d'alcoolémie ; le sexe sert aussi à la comparaison. Sans sexe indiqué, l'estimation est calculée de la façon la plus prudente.</p>
  </form>
  <div class="card"><h2>Besoin d'en parler ?</h2><p><b>Alcool Info Service</b> : appel anonyme et gratuit, de 8 h à 23 h, 7 jours sur 7.</p><a class="btn soft" href="tel:0980980930">0 980 980 930</a><p class="note" style="margin:8px 0 0">Aussi sur <a href="https://www.alcool-info-service.fr" target="_blank" rel="noopener">alcool-info-service.fr</a> (chat et forum).</p></div>
  <div class="card"><h2>Un avis, une idée, un bug ?</h2><p>Dis-moi ce qui t'a aidé ou gêné. Le formulaire est anonyme et s'ouvre sur un autre site : rien de tes données de l'appli n'est envoyé.</p><a class="btn" href="https://docs.google.com/forms/d/e/1FAIpQLSdOlDAvOXp9U39zoB_VgTsxBZ894hB8eajQevqdMl6V7jytcw/viewform" target="_blank" rel="noopener noreferrer">Donner mon avis ↗</a></div>
  <div class="card"><h2>Confort</h2><button class="chip" data-act="big" aria-pressed="${!!p.big}">${p.big ? "Texte normal" : "Texte plus grand"}</button></div>
  <div class="card" id="install"><h2>Mes données</h2>
   <p>Tout reste sur ce téléphone : aucun compte, aucun serveur. Pense à sauvegarder tes données de temps en temps, et avant de changer de téléphone.</p>
   <div class="row"><button class="btn soft" data-act="export">Sauvegarder mes données</button><button class="btn soft" data-act="import">Restaurer</button></div>
   <input type="file" id="importfile" accept="application/json,.json" hidden>
   <h3>Installer l'appli</h3>
   ${standalone() ? "<p>L'appli est installée. Tes données sont protégées.</p>" : installEvt ? `<button class="btn" data-act="install">Installer l'appli</button>` : isIOS() ? iosSteps() : `<p><b>iPhone (Safari)</b> : bouton Partager, puis « Sur l'écran d'accueil ».</p><p><b>Android (Chrome)</b> : menu ⋮, puis « Installer l'appli » ou « Ajouter à l'écran d'accueil ».</p><p class="note">Sur iPhone, Safari peut effacer les données d'un site non installé après 7 jours sans visite. Une fois installée, l'appli est protégée.</p>`}
  </div>
  <div class="card"><h2>Les repères</h2><p>Santé publique France recommande, si tu bois de l'alcool : au maximum <b>10 verres standard par semaine</b>, <b>2 par jour</b>, et des <b>jours sans alcool</b>.</p><p>Pour diminuer : boire lentement, alterner avec de l'eau, manger en buvant, se fixer des jours sans.</p></div>
  <div class="card"><details><summary>Comment l'appli calcule</summary><ul class="note">
   <li>Verre standard : 10 g d'alcool pur. Grammes = volume (ml) × degré ÷ 100 × 0,8.</li>
   <li>Calories : 7 kcal par gramme d'alcool, plus les sucres de la boisson (estimations).</li>
   <li>Bières : légère calculée à 5 %, moyenne à 6,5 %, forte à 9 %, sauf si tu indiques le degré exact.</li>
   <li>Alcoolémie (Widmark) : grammes ÷ (poids × 0,7 pour un homme, 0,6 pour une femme), absorption immédiate, élimination prudente de 0,10 g/L par heure. Seuils : 0,5 g/L, 0,2 g/L en permis probatoire.</li>
   <li>Comparaison : Baromètre de Santé publique France 2024 (22 % des adultes dépassent les repères).</li>
  </ul></details></div>`;
}

const iosSteps = () => `<ol class="steps">
  <li><span class="num">1</span><span>En bas de Safari, touche le bouton <b>Partager</b> ${SHARE}</span></li>
  <li><span class="num">2</span><span>Fais défiler et choisis <b>« Sur l'écran d'accueil »</b> ${ADDHOME}</span></li>
  <li><span class="num">3</span><span>Touche <b>Ajouter</b>. L'icône Verre Clair apparaît sur ton écran.</span></li>
 </ol>`;
const iosHTML = () => `<h2>Installer sur iPhone</h2><p class="sub">Safari ne propose pas de bouton direct, mais c'est l'affaire de trois gestes.</p>${iosSteps()}
 <button class="btn" data-act="closesheet">J'ai compris</button><p class="arrow" aria-hidden="true">↓</p>`;
const helpHTML = () => `<h2>Besoin d'en parler ?</h2><p><b>Alcool Info Service</b> : appel anonyme et gratuit, de 8 h à 23 h, 7 jours sur 7.</p>
 <p style="font-size:1.6rem;font-weight:700"><a href="tel:0980980930" style="color:var(--acc2)">0 980 980 930</a></p>
 <p>Ou sur <a href="https://www.alcool-info-service.fr" target="_blank" rel="noopener">alcool-info-service.fr</a> (chat et forum).</p>
 <p class="note">Si tu bois beaucoup chaque jour, n'arrête pas d'un coup sans avis médical : parles-en à un médecin.</p>
 <button class="btn" data-act="closesheet">Fermer</button>`;

/* ---------- conduite ---------- */
function viewConduite() {
  const ds = inDay(new Date()), u = ds.reduce((a, x) => a + x.u, 0);
  return `<h1>Puis-je prendre le volant ?</h1>
  <div class="card" id="drive">${driveHTML()}</div>
  <div class="card"><h2>Aujourd'hui</h2>${ds.length ? `<p>${esc(verres(u))} standard noté${u >= 2 ? "s" : ""}.</p><ul class="list">${ds.map(drinkRow).join("")}</ul>` : "<p>Aucun verre noté aujourd'hui.</p>"}
  <a class="btn soft" href="#ajouter" data-addon="${key(new Date())}" style="margin-top:10px">Noter un verre maintenant</a></div>
  <div class="warn" role="note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 20.5h20z" fill="#ffd25e" stroke="#3a2a2a" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9.5v5" stroke="#3a2a2a" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.4" r="1.3" fill="#3a2a2a"/></svg>
  <div><p><b>Indication seulement, pas une autorisation de conduire.</b> Le corps de chacun réagit différemment (repas, fatigue, médicaments). Seul un éthylotest ou un alcootest fait foi. Dans le doute, ne conduis pas : passe le volant ou rentre autrement.</p>
  <p class="note" style="margin:0">Mon Verre Clair ne peut être tenu responsable de ta décision de prendre le volant ni de ses conséquences.</p></div></div>`;
}

/* ---------- accueil (première visite) ---------- */
const WZ_PICKS = () => [beer("legere", "demi"), beer("legere", "bouteille"), beer("moyenne", "pinte"), ...["Vin rouge", "Vin rosé", "Vin blanc", "Champagne ou crémant", "Cidre", "Pastis / Ricard", "Whisky", "Rhum", "Spritz", "Gin tonic", "Mojito"].map(n => PRESETS.find(p => p.n === n)).filter(Boolean)];
function viewBienvenue() {
  const dots = wz ? `<div class="wdots" aria-label="Étape ${wz} sur 4">${[1, 2, 3, 4].map(i => `<i class="${i <= wz ? "on" : ""}"></i>`).join("")}</div>` : "";
  const nav = (cont = "Continuer") => `<div class="wnext"><button class="btn ghost" data-wz="next">Passer</button><button class="btn" data-wz="save">${cont}</button></div>`;
  if (wz === 0) return `<div class="wintro"><h1>Salut ! Ici, on compte tes verres d'alcool, pas les reproches.</h1>
    <p class="sub">Mon Verre Clair t'aide à voir combien d'alcool tu bois vraiment, en verres et en calories. Pas de sermon, pas de compte à créer, et tout reste sur ton téléphone. Même nous, on ne voit rien.</p>
    <div class="card intro2"><b>On a quelques questions pour préparer au mieux ton expérience.</b><span>Une minute, et tout est facultatif.</span></div>
    <div class="wnext"><button class="btn ghost" data-wz="skipall">Passer</button><button class="btn" data-wz="next">C'est parti</button></div></div>`;
  if (wz === 1) return `${dots}<h1>Ton objectif</h1><p class="sub">Combien de verres au maximum par semaine ? Tu pourras le changer quand tu veux dans ton profil.</p>
    <div class="card goalpick"><div class="step big"><button data-wg="-1" ${wzGoal <= 0 ? "disabled" : ""} aria-label="Un verre de moins">−</button><output aria-live="polite">${wzGoal}</output><button data-wg="1" ${wzGoal >= 50 ? "disabled" : ""} aria-label="Un verre de plus">+</button></div>
    <p class="gl2">verre${wzGoal > 1 ? "s" : ""} max par semaine</p><p class="gcom">${esc(goalComment(wzGoal))}</p></div>
    ${wzGoal > 10 ? "" : '<p class="note">Repère santé : au maximum 10 verres par semaine, 2 par jour, et des jours sans alcool.</p>'}
    ${nav()}`;
  if (wz === 2) {
    specs.clear();
    return `${dots}<h1>Tu bois quoi, d'habitude ?</h1><p class="sub">Coche tes classiques : ils seront en favoris, accessibles en un geste. Aucun jugement, même pour le pastis en plein hiver.</p>
    <div class="wpicks">${WZ_PICKS().map(s => { const k = reg(s), on = isFav(favs, s); return `<button class="wp${on ? " on" : ""}" data-wfav="${esc(k)}" aria-pressed="${on}">${icon(family(s))}<span>${esc(s.n)}</span></button>`; }).join("")}</div>
    <p class="note">D'autres boissons t'attendent dans « Ajouter un verre ».</p>
    ${nav()}`;
  }
  if (wz === 3) return `${dots}<h1>Un peu sur toi</h1><p class="sub">Facultatif. Ça sert à estimer ton alcoolémie dans l'onglet Conduite, et ça ne quitte pas ton téléphone.</p>
    <form class="card form" id="wprof">
     <label>Sexe<select id="ps"><option value="">Je préfère ne pas dire</option><option value="h">Homme</option><option value="f">Femme</option></select></label>
     <label>Poids (kg)<input id="pw" type="number" inputmode="numeric" min="30" max="250" value="${esc(profile.w ?? "")}"></label>
     <label>Permis<select id="pp"><option value="0">Plus de 3 ans</option><option value="1">Probatoire (moins de 3 ans)</option><option value="n">Pas de permis</option></select></label>
    </form>
    ${nav()}`;
  const yn = (v, l) => `<button data-dq="${v}" aria-pressed="${defiAns === (v === "1")}">${l}</button>`;
  return `${dots}<h1>Prêt pour un petit défi ?</h1>
    ${defiAns ? "" : '<p class="sub">Tu prévois ta semaine, et on compare avec la réalité à la fin.</p>'}
    <div class="yn" role="group" aria-label="Relever le défi">${yn("1", "Oui")}${yn("0", "Non")}</div>
    ${defiAns ? `<p class="oneline"><b>Essaye d'estimer ta consommation d'ici dimanche.</b></p><div class="card wdefi"><p class="note" style="margin:0">Il n'y a ni bon ni mauvais chiffre. Fie-toi à ton impression.</p>
     <div class="step big"><button data-dg="-1" ${defiVal <= 0 ? "disabled" : ""} aria-label="Un verre de moins">−</button><output aria-live="polite">${defiVal}</output><button data-dg="1" ${defiVal >= DEFI_MAX ? "disabled" : ""} aria-label="Un verre de plus">+</button></div>
     <p class="note" style="text-align:center;margin:0">1 verre standard = un demi, 12 cl de vin ou 3 cl d'alcool fort</p>
     <p class="note" style="text-align:center;margin:6px 0 0">En touchant « Terminer », ton chiffre est verrouillé et ne change plus.</p></div>` : ""}
    <div class="card"><p style="margin:0"><b>C'est prêt !</b> Le bouton <b class="pl">+</b> en bas sert à noter un verre. Note-le au moment où tu le bois : l'heure sert à la conduite et à repérer tes moments.</p></div>
    <button class="btn" data-wz="finish">Terminer</button>`;
}

/* ---------- routage et rendu ---------- */
let sheetKind = null;
function openSheet(kind) { sheetKind = kind; renderSheet(); $("toast").hidden = true; $("sheet").hidden = false; }
function closeSheet() { $("sheet").hidden = true; sheetKind = null; }
const defiHTML = () => `<h2>Prêt pour un petit défi ?</h2>
 <p class="oneline"><b>Essaye d'estimer ta consommation d'ici dimanche.</b></p><p class="note" style="margin:4px 0 0">Il n'y a ni bon ni mauvais chiffre. Fie-toi à ton impression.</p>
 <div class="card goalpick"><div class="step big"><button data-dg="-1" ${defiVal <= 0 ? "disabled" : ""} aria-label="Un verre de moins">−</button><output aria-live="polite">${defiVal}</output><button data-dg="1" ${defiVal >= DEFI_MAX ? "disabled" : ""} aria-label="Un verre de plus">+</button></div>
 <p class="note" style="text-align:center;margin:8px 0 0">1 verre standard = un demi, 12 cl de vin ou 3 cl d'alcool fort</p></div>
 <button class="btn" data-act="defiok">Je relève le défi</button>
 <button class="linkbtn" data-act="closesheet">Plus tard</button>
 <p class="note" style="text-align:center">Une fois validé, ton chiffre ne change plus. On compare à la fin de la semaine.</p>`;
function renderSheet() { $("sheetin").innerHTML = sheetKind === "ios" ? iosHTML() : sheetKind === "defi" ? defiHTML() : helpHTML(); }

const ROUTES = ["semaine", "ajouter", "historique", "conduite", "profil", "bienvenue"];
function route() { const r = location.hash.slice(1); return r === "carnet" ? "historique" : r === "resultat" || r === "bilan" ? "semaine" : ROUTES.includes(r) ? r : "semaine"; }
function render() {
  const r = route();
  const cur = r;
  for (const a of document.querySelectorAll("nav.tabbar a")) { if (a.dataset.r === cur) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
  document.body.classList.toggle("wizard", r === "bienvenue");
  document.body.classList.toggle("add", r === "ajouter");
  banners();
  const v = { semaine: viewSemaine, ajouter: viewAjouter, historique: viewHistorique, conduite: viewConduite, profil: viewProfil, bienvenue: viewBienvenue }[r];
  $("view").innerHTML = v();
  if (r === "profil" || (r === "bienvenue" && wz === 3)) { $("ps").value = profile.s || ""; $("pp").value = profile.p || "0"; }
}
// Re-rendu sans perdre la position de défilement (écran Ajouter).
function rerender() { const y = scrollY; render(); scrollTo(0, y); }
addEventListener("hashchange", () => { if (route() === "ajouter" && !keepAdd) resetAdd(); keepAdd = false; render(); scrollTo(0, 0); });
let keepAdd = false;

/* ---------- actions ---------- */
async function saveBasket(btn) {
  if (saving || !basket.length) return;
  const now = new Date();
  const when = isTodaySel() ? { time: addTime } : addMoment ? { moment: addMoment } : { time: addTime };
  if (!isTodaySel() && !addMoment && !addTime) return;
  const t = drinkTime(addDay, now, when);
  const list = basket.flatMap(b => Array.from({ length: b.n }, (_, i) => toDrink(b.s, t + i, !isTodaySel() && addMoment ? addMoment : undefined)));
  saving = true; btn.disabled = true;
  try {
    if (!await safe(() => store.addDrinks(list))) return;
    requestPersist();
    await reload();
    weekStart = monday(new Date(t)); resetAdd();
    location.hash = "#semaine";
    const ids = list.map(d => d.id);
    toast(list.length + " boisson" + (list.length > 1 ? "s" : "") + " ajoutée" + (list.length > 1 ? "s" : "") + ".", async () => { for (const id of ids) await safe(() => store.removeDrink(id)); await reload(); render(); });
  } finally { saving = false; }
}
async function download(text) {
  const name = "mon-verre-clair-" + key(new Date()) + ".json";
  const file = new File([text], name, { type: "application/json" });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Mon Verre Clair" }); return; } } catch (e) { if (e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const parseKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
async function finishWizard(to) { await saveProfile({ onboarded: true, favs }); location.hash = to; }

document.addEventListener("click", async e => {
  const t = e.target.closest("button,a[data-addon],[data-act]"); if (!t) return;
  const ds = t.dataset;
  if (t.id === "helpbtn" || ds.act === "help") return openSheet("help");
  if (ds.act === "closesheet") return closeSheet();
  if (ds.act === "defi") { defiVal = 6; return openSheet("defi"); }
  if (ds.dg) { defiVal = Math.max(0, Math.min(DEFI_MAX, defiVal + +ds.dg)); return sheetKind === "defi" ? renderSheet() : rerender(); }
  if (ds.act === "defiok") {
    const k = defiKey(monday(new Date())), next = withDefi(profile.defis || {}, k, defiVal);
    closeSheet(); await saveProfile({ defis: next }); render(); return toast("Défi relevé. On compare à la fin de la semaine.");
  }
  // accueil
  if (ds.wfav) { favs = toggleFav(favs, specs.get(ds.wfav)); return rerender(); }
  if (ds.dq) { defiAns = ds.dq === "1"; return rerender(); }
  if (ds.wg) { wzGoal = Math.max(0, Math.min(50, wzGoal + +ds.wg)); return rerender(); }
  if (ds.wz === "next") { wz = Math.min(4, wz + 1); render(); return scrollTo(0, 0); }
  if (ds.wz === "skipall") return finishWizard("#semaine");
  if (ds.wz === "save") {
    if (wz === 1) await saveProfile({ g: wzGoal });
    if (wz === 3 && $("wprof")) readProfile();
    wz = Math.min(4, wz + 1); render(); return scrollTo(0, 0);
  }
  if (ds.wz === "finish") {
    if (defiAns) await saveProfile({ defis: withDefi(profile.defis || {}, defiKey(monday(new Date())), defiVal) });
    return finishWizard("#semaine");
  }
  // ma semaine
  if (ds.wk) { const w = addDays(weekStart, 7 * +ds.wk); if (w <= monday(new Date())) weekStart = w; return render(); }
  if (ds.stab) { semTab = ds.stab; return rerender(); }
  if (ds.jump) { semTab = "jours"; render(); return $("j-" + ds.jump)?.scrollIntoView({ block: "start" }); }
  if (ds.addon) { e.preventDefault(); resetAdd(parseKey(ds.addon)); keepAdd = true; if (location.hash === "#ajouter") { keepAdd = false; render(); } else location.hash = "#ajouter"; return; }
  if (ds.del) { const d = drinks.find(x => x.id === ds.del); if (!d) return; if (!await safe(() => store.removeDrink(d.id))) return; await reload(); rerender(); return toast("Verre supprimé.", async () => { await safe(() => store.addDrinks([d])); await reload(); render(); }); }
  // ajouter
  if (ds.aday) { addAgo = 0; addDay = parseKey(ds.aday); addTime = null; addMoment = null; otherDay = false; return rerender(); }
  if (ds.act === "openwhen") { whenOpen = true; return rerender(); }
  if (ds.act === "closewhen") { whenOpen = false; return rerender(); }
  if (ds.act === "otherday") { otherDay = true; return rerender(); }
  if (ds.ago) { const m = +ds.ago; addAgo = m; if (!m) addTime = null; else { const x = new Date(Date.now() - m * 60000); if (key(x) !== key(new Date())) { addDay = sod(x); addMoment = null; } addTime = hm(x.getTime()); } return rerender(); }
  if (ds.mom) { addMoment = addMoment === ds.mom ? null : ds.mom; addTime = null; return rerender(); }
  if (ds.ft) { famTab = ds.ft; return rerender(); }
  if (ds.size) { beerSize = ds.size; return rerender(); }
  if (ds.pick) { const s = specs.get(ds.pick); if (!s) return; const b = basket.find(x => x.k === ds.pick); if (b) b.n++; else basket.push({ k: ds.pick, s, n: 1 }); return rerender(); }
  if (ds.minus) { const i = basket.findIndex(x => x.k === ds.minus); if (i >= 0 && --basket[i].n <= 0) basket.splice(i, 1); return rerender(); }
  if (ds.unb) { const b = basket[+ds.unb]; if (b && --b.n <= 0) basket.splice(+ds.unb, 1); return rerender(); }
  if (ds.fav) { const s = specs.get(ds.fav); if (!s) return; const was = isFav(favs, s); await setFavs(toggleFav(favs, s)); rerender(); return toast(was ? s.n + " retiré des favoris." : s.n + " ajouté aux favoris."); }
  if (ds.act === "save") return saveBasket(t);
  // historique
  if (ds.tab) { tab = ds.tab; return render(); }
  if (ds.nav) { selDay = addDays(selDay, +ds.nav); if (selDay > new Date()) selDay = sod(new Date()); return render(); }
  if (ds.mo) { monthRef = new Date(monthRef.getFullYear(), monthRef.getMonth() + +ds.mo, 1); return render(); }
  if (ds.d) { selDay = parseKey(ds.d); tab = "jour"; render(); return $("panel")?.scrollIntoView({ block: "nearest" }); }
  // profil
  if (ds.act === "big") { await saveProfile({ big: !profile.big }); return render(); }
  if (ds.act === "export") { return download(await exportData(store)); }
  if (ds.act === "import") return $("importfile").click();
  if (ds.act === "howinstall") { location.hash = "#profil"; setTimeout(() => $("install")?.scrollIntoView(), 50); return; }
  if (ds.act === "install" && installEvt) {
    const ev = installEvt; installEvt = null;
    try { await ev.prompt(); const c = await ev.userChoice; if (c && c.outcome === "accepted") toast("C'est installé ! Retrouve Verre Clair sur ton écran d'accueil."); } catch (e) {}
    return render();
  }
  if (ds.act === "iosinstall") return openSheet("ios");
  if (ds.act === "hideinstall") { await saveProfile({ hideInstall: true }); return banners(); }
});
$("sheet").addEventListener("click", e => { if (e.target === $("sheet")) closeSheet(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !$("sheet").hidden) closeSheet(); });

document.addEventListener("change", async e => {
  const id = e.target.id;
  if (id === "atime" || id === "ptime") { const v = e.target.value; addAgo = -1; addTime = v || null; if (id === "ptime" && v) addMoment = null; return rerender(); }
  if (["ps", "pw", "pp", "pg"].includes(id) && e.target.closest("#prof")) { readProfile(); await saveProfile({}); return toast("Profil enregistré."); }
  if (id === "adate") { const v = e.target.value; if (!v) return; const d = parseKey(v); if (d > new Date()) return rerender(); addDay = d; addTime = null; addMoment = null; return rerender(); }
  if (id === "importfile") {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try { const r = await importData(store, await f.text()); profile = await store.getProfile(); favs = initialFavs(profile); applyBig(); await reload(); render(); toast(r.added ? plural(r.added, "verre") + " restauré" + (r.added > 1 ? "s" : "") + "." : "Rien de nouveau : tes données étaient déjà à jour."); }
    catch (err) { toast("Ce fichier n'est pas une sauvegarde de Mon Verre Clair. Rien n'a été modifié."); }
  }
});
function readProfile() {
  const num = id => { const el = $(id); if (!el) return undefined; const v = parseFloat(String(el.value).replace(",", ".")); return Number.isFinite(v) ? v : undefined; };
  const w = num("pw");
  const p = { s: $("ps").value, w: w >= 30 && w <= 250 ? w : undefined, p: $("pp").value };
  if ($("pg")) { p.g = Math.min(50, Math.max(0, num("pg") ?? 10)); }
  profile = { ...profile, ...p };
}
document.addEventListener("submit", async e => {
  e.preventDefault();
  if (e.target.id === "custom") {
    const ml = parseFloat($("cv").value.replace(",", ".")) * 10, deg = parseFloat($("cd").value.replace(",", "."));
    if (!(ml > 0 && ml <= 2000 && deg > 0 && deg <= 80)) return toast("Vérifie le volume et le degré.");
    const n = $("cn").value.trim() || "Boisson personnalisée";
    const s = { n, ml, deg, fam: family({ n: "", ml, deg }) };
    const k = favKey(s); specs.set(k, s);
    const b = basket.find(x => x.k === k); if (b) b.n++; else basket.push({ k, s, n: 1 });
    return rerender();
  }
  if (e.target.id === "prof") { readProfile(); await saveProfile({}); toast("Profil enregistré."); }
});

/* ---------- installation ---------- */
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (store) render(); });
addEventListener("appinstalled", () => { installEvt = null; if (store) render(); });

/* ---------- démarrage ---------- */
(async () => {
  store = await openStore();
  try { profile = await store.getProfile(); drinks = await store.allDrinks(); } catch (e) { profile = {}; drinks = []; }
  favs = initialFavs(profile);
  if (!profile.since) { const t = drinks.reduce((m, d) => Math.min(m, d.t), Date.now()); await saveProfile({ since: key(new Date(t)) }); }
  applyBig();
  if (standalone()) requestPersist();
  if (!profile.onboarded) {
    if (drinks.length || profile.beer || profile.s) await saveProfile({ onboarded: true, favs });
    else if (!location.hash || location.hash === "#semaine") location.replace("#bienvenue");
  }
  render();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
}
