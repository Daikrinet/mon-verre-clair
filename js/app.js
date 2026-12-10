import { units, kcal, price, PRESETS, BEER_TIERS, BEER_SIZES, beer, BILAN_DRINKS, FAMILIES, FAMILY_LABEL, family, bac, H, DAY, DEFAULT_PRICES } from "./calc.js";
import { weekStats, comparisonText, resultPhrase, dotsOver, defaultWeekStart } from "./week.js";
import { openStore, requestPersist, exportData, importData } from "./store.js";
import { createBilan } from "./bilan.js";
import { esc, fmt, plural, int, icon, hm, dayShort, dayLong, key, sod, monday, addDays, glassSVG, bigGlass, dayEnd } from "./ui.js";

{
const $ = id => document.getElementById(id);
let store, drinks = [], profile = {}, bilan = null, sheetDay = 0;
let weekStart = null, builtFor = "";
const pending = new Map(); // verres ajoutés dans le bilan mais pas encore enregistrés, par jour
let tab = "jour", selDay = sod(new Date()), monthRef = new Date(), beerSize = "demi", undo = null, tt = 0;
let installEvt = null;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const SHARE = `<svg viewBox="0 0 24 24" width="20" height="20" aria-label="Partager" style="vertical-align:-4px"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="#2f7cf6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 10H5v10h14V10h-2" fill="none" stroke="#2f7cf6" stroke-width="2" stroke-linejoin="round"/></svg>`;
const ADDHOME = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="vertical-align:-4px"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="#3a2a2a" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="#3a2a2a" stroke-width="2" stroke-linecap="round"/></svg>`;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const habit = () => profile.beer || { tier: "legere", size: "demi" };
const habitDrink = () => beer(habit().tier, habit().size, habit().deg);
const specOf = (fam) => fam === "biere" ? habitDrink() : PRESETS.find(p => p.n === BILAN_DRINKS[fam]);
const toDrink = (spec, t) => ({ id: "d" + t + Math.random().toString(36).slice(2, 7), t, n: spec.n, fam: family(spec), ml: spec.ml, deg: spec.deg, sucre: spec.sucre, u: units(spec.ml, spec.deg) });
const sumDay = d => { const a = sod(d).getTime(), b = dayEnd(d).getTime(); return drinks.filter(x => x.t >= a && x.t < b).reduce((s, x) => s + x.u, 0); };
const kcalDay = d => { const a = sod(d).getTime(), b = dayEnd(d).getTime(); return drinks.filter(x => x.t >= a && x.t < b).reduce((s, x) => s + kcal(x), 0); };

function toast(msg, fn) { $("tmsg").textContent = msg; undo = fn; $("tundo").hidden = !fn; $("toast").hidden = false; clearTimeout(tt); tt = setTimeout(() => $("toast").hidden = true, 6000); }
$("tundo").onclick = async () => { $("toast").hidden = true; if (undo) await undo(); undo = null; };

// Écriture protégée : en cas d'échec, message clair au lieu d'un silence.
let writeFailed = false;
async function safe(fn) {
  try { await fn(); return true; }
  catch (e) { writeFailed = true; banners(); toast("Enregistrement impossible sur ce téléphone (espace plein ?). Rien n'a été noté."); return false; }
}
async function reload() { drinks = await store.allDrinks(); if (bilan) freshBilan(); }
async function saveProfile(p) { profile = { ...profile, ...p }; applyBig(); await safe(() => store.setProfile(profile)); }
const applyBig = () => document.documentElement.classList.toggle("big", !!profile.big);

/* ---------- bandeaux ---------- */
function banners() {
  const out = [];
  if (writeFailed) out.push(`<div class="banner warn"><span>Ton téléphone a refusé d'enregistrer. Libère de l'espace, puis sauvegarde ton carnet.</span></div>`);
  else if (store && !store.persistent) out.push(`<div class="banner warn"><span>Tes données ne seront pas gardées sur ce navigateur (navigation privée ?).</span></div>`);
  else if (!standalone() && !profile.hideInstall && location.hash !== "#profil") {
    const close = `<button data-act="hideinstall" aria-label="Masquer">✕</button>`;
    if (installEvt) out.push(`<div class="banner"><span><b>Installe Mon Verre Clair</b> sur ton téléphone : gratuit, sans compte, et ton carnet est protégé.</span><button data-act="install">Installer</button>${close}</div>`);
    else if (isIOS()) out.push(`<div class="banner"><span><b>Installe l'appli</b> : touche ${SHARE} puis « Sur l'écran d'accueil ».</span><button data-act="iosinstall">Voir</button>${close}</div>`);
    else out.push(`<div class="banner"><span>Installe l'appli sur ton écran d'accueil pour garder ton carnet.</span><button data-act="howinstall">Comment ?</button>${close}</div>`);
  }
  $("banners").innerHTML = out.join("");
}

/* ---------- bilan ---------- */
// Reconstruit le bilan à partir du carnet ; les ajouts non enregistrés sont gardés par jour (même en changeant de semaine).
function freshBilan() {
  const now = new Date();
  if (!weekStart) weekStart = defaultWeekStart(now);
  bilan = createBilan(drinks, weekStart, now);
  bilan.days.forEach(d => { const k = key(d.date); if (!pending.has(k)) pending.set(k, []); d.added = pending.get(k); });
  builtFor = key(weekStart) + "|" + key(now);
}
function ensureBilan() { const now = new Date(); if (!bilan || builtFor !== key(weekStart || defaultWeekStart(now)) + "|" + key(now)) freshBilan(); }
const weekLabel = () => { const a = bilan.days[0].date, b = bilan.days[6].date, o = { day: "numeric", month: "long" }; return "Semaine du " + a.toLocaleDateString("fr-FR", a.getMonth() === b.getMonth() ? { day: "numeric" } : o) + " au " + b.toLocaleDateString("fr-FR", o); };
const isCurrentWeek = () => key(weekStart) === key(monday(new Date()));
function viewBilan() {
  const now = new Date();
  ensureBilan();
  const s = weekStats(bilan.allDrinks(now), weekStart, now, profile.prices);
  const h = habit();
  return `<h1>Mes ${s.total} verre${s.total > 1 ? "s" : ""} de la semaine</h1>
  <div class="wnav"><button class="round" data-wk="-1" aria-label="Semaine précédente">‹</button><strong>${esc(weekLabel())}</strong><button class="round" data-wk="1" aria-label="Semaine suivante" ${isCurrentWeek() ? "disabled" : ""}>›</button></div>
  <p class="sub">Faisons le point, sans jugement. Tape sur un jour et ajoute tes verres de mémoire.</p>
  <div class="habit"><span>Ma bière habituelle : <b>${esc(BEER_TIERS[h.tier].label.toLowerCase())}, ${esc(BEER_SIZES[h.size].label)}</b></span><button class="chip" data-act="habit">Changer</button></div>
  <div class="days">${bilan.days.map((d, i) => {
    const name = d.date.toLocaleDateString("fr-FR", { weekday: "long" });
    const title = name[0].toUpperCase() + name.slice(1) + " " + d.date.getDate();
    if (d.future) return `<div class="day future"><b>${esc(title)}</b><span class="zero">à venir</span></div>`;
    const g = d.locked.map(x => `<span class="lk">${icon(family(x))}</span>`).join("") + d.added.map(x => icon(x.fam)).join("");
    const n = bilan.count(i);
    return `<button class="day${d.isToday ? " today" : ""}" data-day="${i}" aria-label="${esc(dayLong(d.date))} : ${n} verre${n > 1 ? "s" : ""}, ajouter">
      <span class="dl"><b>${esc(title)}${d.isToday ? ' <span class="tag">Aujourd\'hui</span>' : ""}</b><span class="gl">${g || '<span class="zero">Aucun verre</span>'}</span></span>
      <span class="plus" aria-hidden="true">+</span></button>`;
  }).join("")}</div>
  <button class="btn" data-act="result">Faisons le point</button>
  <p class="note" style="margin-top:10px">Les verres déjà notés dans ton carnet apparaissent en plus clair.</p>`;
}

function sheetDayHTML() {
  const d = bilan.days[sheetDay];
  const fams = FAMILIES.map(f => { const sp = specOf(f); return `<button class="fam" data-add="${f}">${icon(f)}<span>${esc(f === "biere" ? "Bière" : sp.n)}</span></button>`; }).join("");
  const added = d.added.map((x, k) => `<li>${icon(x.fam)}<span>${esc(x.n)}</span><span class="u">${fmt(units(x.ml, x.deg))}</span><button class="x" data-rm="${k}" aria-label="Retirer ${esc(x.n)}">✕</button></li>`).join("");
  const locked = d.locked.map(x => `<li>${icon(family(x))}<span>${esc(x.n)} <span class="note">${hm(x.t)}</span></span><span class="u">${fmt(x.u)}</span></li>`).join("");
  return `<div class="snav"><button class="round" data-sd="-1" ${sheetDay === 0 ? "disabled" : ""} aria-label="Jour précédent">‹</button><strong>${esc(dayLong(d.date))}</strong><button class="round" data-sd="1" ${sheetDay === 6 || bilan.days[sheetDay + 1].future ? "disabled" : ""} aria-label="Jour suivant">›</button></div>
  <div class="fams">${fams}</div>
  <details><summary>Autre boisson</summary>${otherList("addspec")}</details>
  <h3>${bilan.count(sheetDay)} verre${bilan.count(sheetDay) > 1 ? "s" : ""} ce jour-là</h3>
  <ul class="list">${added}</ul>
  ${locked ? `<p class="note" style="margin-top:8px">Déjà dans ton carnet (à modifier dans le carnet) :</p><ul class="list">${locked}</ul>` : ""}
  ${!added && !locked ? '<p class="note">Rien pour l\'instant. Tape sur une boisson.</p>' : ""}
  <button class="btn" data-act="closesheet" style="margin-top:12px">C'est bon</button>`;
}

// Liste complète : bières par palier et format, puis préréglages par famille.
function otherList(attr) {
  const sizes = Object.entries(BEER_SIZES).map(([k, z]) => `<button class="chip" data-size="${k}" aria-pressed="${k === beerSize}" style="${k === beerSize ? "background:var(--acc);color:#fff" : ""}">${esc(z.label)}</button>`).join(" ");
  const tiers = Object.entries(BEER_TIERS).map(([k, t]) => `<button class="pre" data-${attr}="beer:${k}"><strong>Bière ${esc(t.label.toLowerCase())}</strong><span>${esc(t.window)} · ${esc(t.examples)}</span></button>`).join("");
  const groups = ["vin", "fort", "cocktail"].map(f => `<h3>${esc(f === "vin" ? "Vins" : f === "fort" ? "Alcools forts et apéritifs" : "Cocktails")}</h3><div class="presets">${PRESETS.filter(p => p.fam === f).map(p => `<button class="pre" data-${attr}="p:${esc(p.n)}"><strong>${esc(p.n)}</strong><span>${esc(p.s)}</span></button>`).join("")}</div>`).join("");
  const cidre = PRESETS.filter(p => p.fam === "biere").map(p => `<button class="pre" data-${attr}="p:${esc(p.n)}"><strong>${esc(p.n)}</strong><span>${esc(p.s)}</span></button>`).join("");
  return `<h3>Bières</h3><div class="row" style="margin-bottom:8px">${sizes}</div><div class="presets">${tiers}${cidre}</div>${groups}`;
}
const specFrom = v => v.startsWith("fam:") ? specOf(v.slice(4)) : v.startsWith("beer:") ? beer(v.slice(5), beerSize) : PRESETS.find(p => p.n === v.slice(2));

function habitHTML() {
  const h = habit();
  return `<h2>Ma bière habituelle</h2><p class="note">Le degré des bières varie beaucoup. Choisis le palier le plus proche de ce que tu bois.</p>
  <div class="grid2" style="grid-template-columns:1fr">${Object.entries(BEER_TIERS).map(([k, t]) => `<button class="opt" data-tier="${k}" aria-pressed="${k === h.tier}"><b>${esc(t.label)}</b> · ${esc(t.window)}<small>${esc(t.examples)} (calcul à ${fmt(t.deg)} %)</small></button>`).join("")}</div>
  <h3>Format</h3><div class="grid2" style="grid-template-columns:repeat(3,minmax(0,1fr))">${Object.entries(BEER_SIZES).map(([k, z]) => `<button class="opt" data-hsize="${k}" aria-pressed="${k === h.size}"><b>${esc(z.label)}</b><small>${fmt(z.ml / 10)} cl</small></button>`).join("")}</div>
  <label class="form" style="margin-top:10px"><span>Degré exact (facultatif)</span><input id="hdeg" type="number" inputmode="decimal" min="0.5" max="20" step="0.1" value="${esc(h.deg ?? "")}" placeholder="Ex. 6,8"></label>
  <button class="btn" data-act="closesheet" style="margin-top:12px">OK</button>`;
}

/* ---------- résultat ---------- */
function viewResult() {
  const now = new Date();
  ensureBilan();
  const s = weekStats(bilan.allDrinks(now), weekStart, now, profile.prices);
  const phrase = resultPhrase(s), over = dotsOver(profile.s);
  return `<div class="hero">${bigGlass(Math.min(1, s.totalExact / 14))}<div><div class="big">${s.total}</div><div style="font-weight:600">verre${s.total > 1 ? "s" : ""} standard</div><div class="note">${esc(weekLabel())}${s.elapsed < 7 ? " · semaine en cours, " + s.elapsed + " jour" + (s.elapsed > 1 ? "s" : "") + " sur 7" : ""}</div></div></div>
  <p class="sub" style="margin-top:10px">${phrase}</p>
  <div class="eq">
   <div><strong>≈ ${int(s.eurosYear)} €</strong><small>par an à ce rythme</small></div>
   <div><strong>≈ ${s.croissants} croissant${s.croissants > 1 ? "s" : ""}</strong><small>${int(s.kcal)} kcal cette semaine</small></div>
   <div><strong>${s.daysOver2 ? s.daysOver2 + " soirée" + (s.daysOver2 > 1 ? "s" : "") : "Aucune soirée"}</strong><small>à plus de 2 verres</small></div>
   <div><strong>${s.daysZero ? s.daysZero + " jour" + (s.daysZero > 1 ? "s" : "") : "Pas encore"}</strong><small>${s.daysZero ? "sans alcool, bien joué" : "de jour sans alcool cette semaine"}</small></div>
  </div>
  <div class="card">${esc(comparisonText(s.exceeds, profile.s))}<div class="dots" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i >= 10 - over ? "o" : ""}"></i>`).join("")}</div>
  <p class="note" style="margin:8px 0 0">Source : Baromètre de Santé publique France 2024.</p></div>
  <p class="note">Repère santé : 10 verres max par semaine, pas plus de 2 par jour, et des jours sans.</p>
  <button class="btn" data-act="follow">Suivre mes semaines</button>
  <button class="btn ghost" data-act="later">Refaire le point plus tard</button>`;
}

/* ---------- carnet ---------- */
function viewCarnet() {
  const now = new Date(), m = monday(now);
  const days = [...Array(7)].map((_, i) => { const d = addDays(m, i); return { d, u: sumDay(d), fut: d > now }; });
  const wk = days.reduce((s, x) => s + x.u, 0), goal = Math.min(10, Math.max(0, +profile.g || 10));
  const n = Math.max(goal, Math.ceil(wk), 1);
  const wkcal = days.reduce((s, x) => s + kcalDay(x.d), 0);
  const past = days.filter(x => !x.fut), sans = past.filter(x => x.u === 0).length, heavy = past.filter(x => x.u > 2).length;
  const issues = [];
  if (wk > 10) issues.push("plus de 10 verres cette semaine"); else if (wk > goal) issues.push("au-dessus de ton objectif de " + goal);
  if (heavy) issues.push(heavy + (heavy > 1 ? " jours" : " jour") + " à plus de 2 verres");
  const verdict = issues.length ? "À surveiller : " + issues.join(", ") + "." : (sans ? sans + (sans > 1 ? " jours sans alcool, " : " jour sans alcool, ") : "") + "tu es dans les repères.";
  const mx = Math.max(3, ...days.map(x => x.u));
  return `<h1>Mon carnet</h1>
  <div class="card"><div class="week"><div><h2>Cette semaine</h2><div class="glasses" role="img" aria-label="${fmt(wk)} verres sur un objectif de ${goal}">${[...Array(n)].map((_, i) => glassSVG(Math.max(0, Math.min(1, wk - i)), i >= goal, i)).join("")}</div></div>
  <div style="text-align:right"><div class="big" style="font-size:2.6rem">${fmt(wk)}</div><div class="note">verres sur ${goal}<br>${int(wkcal)} kcal</div></div></div>
  <p class="verdict">${esc(verdict)}</p>
  <div class="strip">${days.map(x => `<button class="sd${key(x.d) === key(selDay) ? " sel" : ""}" data-d="${key(x.d)}" aria-label="${esc(dayLong(x.d))} : ${x.fut ? "à venir" : plural(x.u, "verre")}">${esc(dayShort(x.d))}<span class="bar"><i class="${x.u > 2 ? "" : "ok"}" style="height:${x.u / mx * 100}%"></i></span>${x.fut ? "&nbsp;" : fmt(x.u)}</button>`).join("")}</div></div>
  <div class="card"><h2>Noter un verre</h2>
   <label class="form"><span>Quand ?</span><select id="when"><option value="0">Maintenant</option><option value="30">Il y a 30 min</option><option value="60">Il y a 1 h</option><option value="120">Il y a 2 h</option><option value="x">Autre moment…</option></select></label>
   <input type="datetime-local" id="whenx" hidden aria-label="Date et heure" style="margin-top:8px">
   <div class="fams" style="margin-top:12px">${FAMILIES.map(f => `<button class="fam" data-note="fam:${f}" style="background:var(--bg)">${icon(f)}<span>${esc(f === "biere" ? "Ma bière" : specOf(f).n)}</span></button>`).join("")}</div>
   <details><summary>Autre boisson</summary>${otherList("note")}</details>
   <details><summary>Boisson personnalisée</summary><form class="form" id="custom"><label>Nom<input id="cn" maxlength="40" placeholder="Ex. bière de Noël"></label><div class="row"><label>Volume (cl)<input id="cv" type="number" inputmode="decimal" min="1" max="200" step="0.5" required></label><label>Degré (%)<input id="cd" type="number" inputmode="decimal" min="0.5" max="80" step="0.1" required></label></div><button class="btn" type="submit">Ajouter</button></form></details>
  </div>
  <div class="card"><div class="tabs" role="tablist">${["jour", "semaine", "mois"].map(t => `<button role="tab" data-tab="${t}" aria-selected="${t === tab}">${t[0].toUpperCase() + t.slice(1)}</button>`).join("")}</div><div id="panel">${panelHTML()}</div></div>
  <div class="card" id="drive"><h2>Puis-je prendre le volant ?</h2>${driveHTML()}<p class="note"><b>Indication seulement.</b> Le corps de chacun réagit différemment (repas, fatigue, médicaments). Seul un éthylotest ou un alcootest fait foi. Dans le doute, ne conduis pas : passe le volant ou rentre autrement.</p></div>`;
}

function panelHTML() {
  const now = new Date();
  if (tab === "jour") {
    const a = selDay.getTime(), b = dayEnd(selDay).getTime(), list = drinks.filter(x => x.t >= a && x.t < b).sort((x, y) => x.t - y.t), tot = list.reduce((s, x) => s + x.u, 0), kc = list.reduce((s, x) => s + kcal(x), 0);
    const isToday = key(selDay) === key(now);
    return `<div class="mnav"><button class="round" data-nav="-1" aria-label="Jour précédent">‹</button><strong>${isToday ? "Aujourd'hui" : esc(dayLong(selDay))}</strong><button class="round" data-nav="1" aria-label="Jour suivant" ${isToday ? "disabled" : ""}>›</button></div>
    <div class="stats"><div><b>${fmt(tot)}</b>verre${tot >= 2 ? "s" : ""} standard</div><div><b>${int(kc)}</b>kcal</div><div><b>${fmt(tot * 10)} g</b>d'alcool pur</div></div>
    ${tot > 2 ? '<p class="stop">Plus de 2 verres ce jour-là.</p>' : tot === 0 ? '<p style="color:var(--mint2);font-weight:600">Jour sans alcool.</p>' : ""}
    <ul class="list">${list.map(x => `<li>${icon(family(x))}<span>${esc(x.n)}<br><span class="note">${hm(x.t)} · ${fmt(x.ml / 10)} cl · ${fmt(x.deg)} % · ${int(kcal(x))} kcal</span></span><span class="u">${fmt(x.u)}</span><button class="x" data-del="${esc(x.id)}" aria-label="Supprimer ${esc(x.n)} de ${hm(x.t)}">✕</button></li>`).join("") || '<li class="note">Aucun verre noté.</li>'}</ul>`;
  }
  if (tab === "semaine") {
    const rows = [0, 1, 2, 3].map(k => { const m = addDays(monday(now), -7 * k); const ds = [...Array(7)].map((_, i) => addDays(m, i)).filter(d => d <= now); const us = ds.map(sumDay); return { m, t: us.reduce((s, x) => s + x, 0), kc: ds.reduce((s, d) => s + kcalDay(d), 0), sans: us.filter(x => x === 0).length, heavy: us.filter(x => x > 2).length }; });
    return `<h3>Les 4 dernières semaines</h3><ul class="list">${rows.map((r, k) => `<li><span>${k ? "Semaine du " + r.m.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "Cette semaine"}<br><span class="note">${r.sans} jour${r.sans > 1 ? "s" : ""} sans · ${r.heavy} jour${r.heavy > 1 ? "s" : ""} à plus de 2 · ${int(r.kc)} kcal</span></span><span class="u" style="${r.t > 10 ? "color:var(--acc2)" : ""}">${fmt(r.t)} / 10</span></li>`).join("")}</ul>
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
  if (!r) return '<p>Renseigne ton sexe et ton poids dans « Profil » pour obtenir une estimation.</p>';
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
  const p = profile, pr = { ...DEFAULT_PRICES, ...(p.prices || {}) };
  return `<h1>Mon profil</h1>
  <form class="card form" id="prof">
   <label>Sexe<select id="ps"><option value="">Choisir</option><option value="h">Homme</option><option value="f">Femme</option></select></label>
   <label>Poids (kg)<input id="pw" type="number" inputmode="numeric" min="30" max="250" value="${esc(p.w ?? "")}"></label>
   <label>Permis<select id="pp"><option value="0">Plus de 3 ans</option><option value="1">Probatoire (moins de 3 ans)</option></select></label>
   <label>Objectif (verres par semaine)<input id="pg" type="number" inputmode="numeric" min="0" max="10" value="${esc(p.g ?? 10)}"></label>
   <h3>Prix moyens payés</h3>
   <div class="grid2">${FAMILIES.map(f => `<label>${esc(FAMILY_LABEL[f])} (€)<input id="pr-${f}" type="number" inputmode="decimal" min="0" max="50" step="0.5" value="${esc(pr[f])}"></label>`).join("")}</div>
   <p class="note">Pour un demi, un verre de vin de 12,5 cl, 4 cl d'alcool fort, un cocktail de 18 cl.</p>
   <button class="btn" type="submit">Enregistrer</button>
   <p class="note" id="saved">Sexe et poids servent uniquement à l'estimation d'alcoolémie et à la comparaison.</p>
  </form>
  <div class="card"><h2>Confort</h2><button class="chip" data-act="big" aria-pressed="${!!p.big}">${p.big ? "Texte normal" : "Texte plus grand"}</button></div>
  <div class="card" id="install"><h2>Mes données</h2>
   <p>Tout reste sur ce téléphone : aucun compte, aucun serveur. Pense à sauvegarder ton carnet de temps en temps, et avant de changer de téléphone.</p>
   <div class="row"><button class="btn soft" data-act="export">Sauvegarder mon carnet</button><button class="btn soft" data-act="import">Restaurer</button></div>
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

/* ---------- routage et rendu ---------- */
let sheetKind = null;
function openSheet(kind) { sheetKind = kind; renderSheet(); $("sheet").hidden = false; }
function closeSheet() { $("sheet").hidden = true; sheetKind = null; render(); }
function renderSheet() { $("sheetin").innerHTML = sheetKind === "day" ? sheetDayHTML() : sheetKind === "habit" ? habitHTML() : sheetKind === "ios" ? iosHTML() : helpHTML(); }

function route() { const r = location.hash.slice(1); return ["bilan", "resultat", "carnet", "profil"].includes(r) ? r : "bilan"; }
function render() {
  const r = route();
  const cur = r === "resultat" ? "bilan" : r;
  for (const a of document.querySelectorAll("nav.tabbar a")) { if (a.dataset.r === cur) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
  banners();
  $("view").innerHTML = r === "resultat" ? viewResult() : r === "carnet" ? viewCarnet() : r === "profil" ? viewProfil() : viewBilan();
  if (r === "profil") { $("ps").value = profile.s || ""; $("pp").value = profile.p || "0"; }
}
addEventListener("hashchange", () => { render(); scrollTo(0, 0); });

/* ---------- actions ---------- */
function when() { const v = $("when").value; if (v === "x") { const t = new Date($("whenx").value).getTime(); return isNaN(t) ? Date.now() : Math.min(t, Date.now()); } return Date.now() - (+v) * 60000; }
async function addToCarnet(spec) {
  const d = toDrink(spec, when()); if (!await safe(() => store.addDrinks([d]))) return; await reload(); selDay = sod(new Date(d.t)); render();
  toast("Noté : " + spec.n + " (" + plural(d.u, "verre") + ")", async () => { await safe(() => store.removeDrink(d.id)); await reload(); render(); });
}
async function download(text) {
  const name = "mon-verre-clair-" + key(new Date()) + ".json";
  const file = new File([text], name, { type: "application/json" });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Mon Verre Clair" }); return; } } catch (e) { if (e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

document.addEventListener("click", async e => {
  const t = e.target.closest("button,[data-act]"); if (!t) return;
  const ds = t.dataset;
  if (t.id === "helpbtn") return openSheet("help");
  if (ds.act === "closesheet") { if (sheetKind === "habit") { const v = parseFloat(String($("hdeg").value).replace(",", ".")); await saveProfile({ beer: { ...habit(), deg: v > 0 && v <= 20 ? v : undefined } }); } return closeSheet(); }
  if (ds.act === "habit") return openSheet("habit");
  if (ds.tier) { await saveProfile({ beer: { ...habit(), tier: ds.tier, deg: undefined } }); return renderSheet(); }
  if (ds.hsize) { await saveProfile({ beer: { ...habit(), size: ds.hsize } }); return renderSheet(); }
  if (ds.day) { sheetDay = +ds.day; return openSheet("day"); }
  if (ds.sd) { const n = sheetDay + +ds.sd; if (n >= 0 && n <= 6 && !bilan.days[n].future) sheetDay = n; return renderSheet(); }
  if (ds.add) { bilan.add(sheetDay, specOf(ds.add)); return renderSheet(); }
  if (ds.addspec) { bilan.add(sheetDay, specFrom(ds.addspec)); return renderSheet(); }
  if (ds.rm) { bilan.days[sheetDay].added.splice(+ds.rm, 1); return renderSheet(); }
  if (ds.size) { beerSize = ds.size; return sheetKind ? renderSheet() : render(); }
  if (ds.act === "result") { location.hash = "#resultat"; return; }
  if (ds.act === "follow") {
    if (!bilan) return;
    t.disabled = true;
    const nd = bilan.newDrinks(new Date()); bilan.days.forEach(d => d.added.length = 0); bilan = null;
    if (nd.length) { if (!await safe(() => store.addDrinks(nd))) { t.disabled = false; return; } requestPersist(); }
    await reload(); selDay = sod(new Date()); location.hash = "#carnet";
    if (nd.length) toast(plural(nd.length, "verre") + " ajouté" + (nd.length > 1 ? "s" : "") + " à ton carnet.");
    return;
  }
  if (ds.act === "later") { location.hash = "#bilan"; render(); return; }
  if (ds.wk) { const w = new Date(weekStart); w.setDate(w.getDate() + 7 * +ds.wk); if (w <= monday(new Date())) weekStart = w; bilan = null; return render(); }
  if (ds.note) return addToCarnet(specFrom(ds.note));
  if (ds.del) { const d = drinks.find(x => x.id === ds.del); if (!d) return; if (!await safe(() => store.removeDrink(d.id))) return; await reload(); render(); return toast("Verre supprimé.", async () => { await safe(() => store.addDrinks([d])); await reload(); render(); }); }
  if (ds.tab) { tab = ds.tab; return render(); }
  if (ds.nav) { selDay = addDays(selDay, +ds.nav); if (selDay > new Date()) selDay = sod(new Date()); return render(); }
  if (ds.mo) { monthRef = new Date(monthRef.getFullYear(), monthRef.getMonth() + +ds.mo, 1); return render(); }
  if (ds.d) { const [y, m, d] = ds.d.split("-").map(Number); selDay = new Date(y, m - 1, d); tab = "jour"; render(); return $("panel")?.scrollIntoView({ block: "nearest" }); }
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
  if (e.target.id === "when") $("whenx").hidden = e.target.value !== "x";
  if (e.target.id === "importfile") {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try { const r = await importData(store, await f.text()); profile = await store.getProfile(); applyBig(); bilan = null; await reload(); render(); toast(r.added ? plural(r.added, "verre") + " restauré" + (r.added > 1 ? "s" : "") + "." : "Rien de nouveau : ton carnet était déjà à jour."); }
    catch (err) { toast("Ce fichier n'est pas une sauvegarde de Mon Verre Clair. Rien n'a été modifié."); }
  }
});
document.addEventListener("submit", async e => {
  e.preventDefault();
  if (e.target.id === "custom") {
    const ml = parseFloat($("cv").value.replace(",", ".")) * 10, deg = parseFloat($("cd").value.replace(",", "."));
    if (!(ml > 0 && ml <= 2000 && deg > 0 && deg <= 80)) return toast("Vérifie le volume et le degré.");
    const n = $("cn").value.trim() || "Boisson personnalisée";
    return addToCarnet({ n, ml, deg, fam: family({ n: "", ml, deg }) });
  }
  if (e.target.id === "prof") {
    const num = id => { const v = parseFloat(String($(id).value).replace(",", ".")); return Number.isFinite(v) ? v : undefined; };
    const prices = {}; for (const f of FAMILIES) { const v = num("pr-" + f); if (v !== undefined && v >= 0) prices[f] = v; }
    const w = num("pw");
    await saveProfile({ s: $("ps").value, w: w >= 30 && w <= 250 ? w : undefined, p: $("pp").value, g: Math.min(10, Math.max(0, num("pg") ?? 10)), prices });
    $("saved").textContent = "Profil enregistré.";
  }
});

/* ---------- installation ---------- */
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (store) render(); });
addEventListener("appinstalled", () => { installEvt = null; if (store) render(); });

/* ---------- démarrage ---------- */
(async () => {
  store = await openStore();
  try { profile = await store.getProfile(); drinks = await store.allDrinks(); } catch (e) { profile = {}; drinks = []; }
  applyBig();
  if (standalone()) requestPersist();
  render();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
}
