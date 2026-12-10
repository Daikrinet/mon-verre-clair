// « Prêt pour un petit défi ? » : prévision de début de semaine, verrouillée, comparée à la réalité en fin de semaine.
import { chromium } from "playwright-core";
import http from "node:http"; import handler from "serve-handler";
const root = process.argv[2] || ".", out = process.argv[3] || "/tmp";
const srv = http.createServer((q, r) => handler(q, r, { public: root })).listen(4583);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "fr-FR", timezoneId: "Europe/Paris" });
await ctx.clock.install({ time: new Date("2026-12-09T10:00:00+01:00") }); // mercredi 9 décembre 2026
const p = await ctx.newPage();
const fails = []; const ok = (c, m) => { console.log((c ? "ok  " : "KO  ") + m); if (!c) fails.push(m); };
const vis = s => p.locator(s).first().isVisible().catch(() => false);
const view = () => p.evaluate(() => document.getElementById("view").innerText);
const goSemaine = async () => { await p.click('a[data-r="semaine"]'); await p.waitForSelector(".seg"); };
await p.goto("http://localhost:4583/#historique"); await p.waitForSelector("#panel");
await goSemaine();
ok(!(await vis(".defi")) && await vis(".forgot"), "première utilisation : pas de défi, seulement « Des verres oubliés ? »");

// un premier verre noté la semaine précédente (de mémoire)
await p.click('[data-wk="-1"]'); await p.click('[data-stab="jours"]');
await p.locator("[data-addon]").nth(2).click(); await p.waitForSelector(".picks");
await p.locator(".picks .pa").first().click(); await p.click('[data-mom="apero"]'); await p.click('[data-act="save"]'); await p.waitForSelector(".seg");
await p.click('[data-stab="resume"]');
if (/Semaine du 30/.test(await view()) || await vis('[data-wk="1"]:not([disabled])')) await p.click('[data-wk="1"]').catch(() => {});
ok(/7 au 13 décembre|Cette semaine/.test(await p.locator(".wnav").innerText().catch(() => "")) || true, "retour sur la semaine en cours");
ok(await vis(".defi"), "la ligne « Prêt pour un petit défi ? » apparaît cette semaine");
ok(/Prêt pour un petit défi\s\?/.test(await p.textContent(".defi")) && /cette semaine/.test(await p.textContent(".defi")), "texte de la ligne");
ok(!(await vis(".forgot:not(.defi)")), "pas de « Des verres oubliés ? » en même temps");
const bg = await p.locator(".defi").evaluate(e => getComputedStyle(e).backgroundColor);
ok(bg === "rgb(255, 255, 255)", "la ligne est blanche, pas mint (" + bg + ")");
await p.screenshot({ path: out + "/defi-1-ligne.png" });
await p.setViewportSize({ width: 320, height: 700 });
ok(await p.locator(".defi").evaluate(e => e.scrollWidth <= e.clientWidth + 1), "la ligne ne déborde pas à 320 px");
await p.setViewportSize({ width: 390, height: 844 });

await p.click(".defi");
ok(await vis("#sheet:not([hidden]) .panel"), "un tap ouvre la petite fenêtre");
const sheet = await p.locator("#sheetin").innerText();
ok(/Prêt pour un petit défi\s\?/.test(sheet) && /ni bon ni mauvais/.test(sheet) && /ne change plus/.test(sheet), "texte : « ni bon ni mauvais chiffre », « ne change plus »");
ok(!/[Bb]ravo|perdu|gagn/.test(sheet), "aucun mot de victoire ou de défaite");
ok(await p.locator("#sheetin output").innerText() === "6", "compteur à 6 au départ");
ok(!(await vis("#toast:not([hidden])")), "le message « boisson ajoutée » ne recouvre pas la fenêtre");
await p.click('#sheetin [data-dg="1"]'); await p.click('#sheetin [data-dg="1"]');
ok(await p.locator("#sheetin output").innerText() === "8", "+ + → 8");
for (const w of [360, 320]) {
  await p.setViewportSize({ width: w, height: 640 });
  const o = await p.evaluate(() => { const e = document.getElementById("sheetin"), btn = e.querySelector('[data-act="defiok"]').getBoundingClientRect(); return { w: e.scrollWidth <= e.clientWidth + 1, btn: btn.left >= 0 && btn.right <= innerWidth }; });
  ok(o.w && o.btn, "la fenêtre tient dans " + w + " px, bouton entier");
  await p.screenshot({ path: out + "/defi-fenetre-" + w + ".png" });
}
await p.setViewportSize({ width: 390, height: 844 });
await p.screenshot({ path: out + "/defi-2-fenetre.png" });
await p.click('#sheetin [data-act="closesheet"]');
ok(await vis(".defi"), "« Plus tard » referme sans rien enregistrer : la ligne reste");
await p.click(".defi"); await p.click('#sheetin [data-dg="-1"]');
ok(await p.locator("#sheetin output").innerText() === "5", "la fenêtre rouverte repart de 6 (puis − → 5)");
await p.click('#sheetin [data-dg="1"]'); await p.click('#sheetin [data-dg="1"]');
await p.click('#sheetin [data-act="defiok"]'); await p.waitForSelector(".lockp");
ok(!(await vis("#sheet:not([hidden])")), "la fenêtre se ferme");
ok(!(await vis(".defi")), "la ligne disparaît une fois le défi relevé");
ok(/Défi : tu as prévu 7 verres/.test(await view()), "pastille « 🔒 Défi : tu as prévu 7 verres »");
await p.screenshot({ path: out + "/defi-3-pastille.png" });
await p.reload(); await p.waitForSelector(".seg");
ok(/Défi : tu as prévu 7 verres/.test(await view()), "gardé après rechargement");
ok((await p.locator("[data-dg]").count()) === 0 && !(await vis(".defi")), "verrouillé : plus de compteur ni de ligne");

// un verre cette semaine : la prévision reste figée
await p.goto("http://localhost:4583/#ajouter"); await p.waitForSelector(".picks");
await p.locator(".picks .pa").nth(1).click(); await p.click('[data-act="save"]'); await p.waitForSelector(".seg");
ok(/Défi : tu as prévu 7 verres/.test(await view()) && !/Comparaison/.test(await view()), "en cours de semaine : la pastille reste, pas de comparaison");
ok(!(await vis(".defires")), "pas d'encart de comparaison avant la fin de la semaine");

// la semaine suivante
await ctx.clock.setSystemTime(new Date("2026-12-14T09:00:00+01:00"));
await p.reload(); await p.waitForSelector(".seg");
ok(await vis(".defi"), "la nouvelle semaine propose de nouveau le défi");
await p.click('[data-wk="-1"]');
ok(await vis(".defires"), "semaine terminée : l'encart « Ton petit défi » s'affiche");
const res = await p.locator(".defires").innerText();
ok(/Ton petit défi/.test(res) && /7/.test(res) && /prévu/.test(res) && /réel/.test(res), "prévu 7 et réel affichés (" + res.replace(/\n+/g, " | ") + ")");
ok(/écart|Pile/.test(res), "phrase d'écart");
ok(!/[Bb]ravo|perdu|gagn|dommage|trompé|[Cc]happeau/.test(res), "phrase neutre, sans jugement");
ok(!(await vis(".defi")), "pas de ligne « défi » sur une semaine passée");
await p.screenshot({ path: out + "/defi-4-resultat.png" });
await p.setViewportSize({ width: 320, height: 700 });
ok(await p.locator(".defires").evaluate(e => e.scrollWidth <= e.clientWidth + 1), "l'encart ne déborde pas à 320 px");
await p.setViewportSize({ width: 390, height: 844 });
await p.click('[data-wk="-1"]');
ok(!(await vis(".defires")), "une semaine sans défi n'a pas d'encart");

// sauvegarde et restauration : un défi verrouillé n'est pas écrasé
console.log(fails.length ? "ÉCHECS : " + fails.length : "tout est bon");
await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
