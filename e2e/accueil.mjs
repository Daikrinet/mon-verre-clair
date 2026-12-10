// Accueil de première visite : présentation, objectif, favoris, « Un peu sur toi », puis « Prêt pour un petit défi ? » (Oui / Non) et « Terminer ».
import { chromium } from "playwright-core";
import http from "node:http"; import handler from "serve-handler";
const root = process.argv[2] || ".", out = process.argv[3] || "/tmp";
const srv = http.createServer((q, r) => handler(q, r, { public: root })).listen(4584);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const fails = []; const ok = (c, m) => { console.log((c ? "ok  " : "KO  ") + m); if (!c) fails.push(m); };
const fresh = async (w = 390) => { const c = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, locale: "fr-FR", timezoneId: "Europe/Paris" }); const p = await c.newPage(); await p.goto("http://localhost:4584/"); return p; };
const vis = (p, s) => p.locator(s).first().isVisible().catch(() => false);
const txt = p => p.evaluate(() => document.getElementById("view").innerText);
const lines = (p, s) => p.locator(s).first().evaluate(e => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight));
const flat = (p, w) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth).then(v => ok(v, "pas de débordement horizontal à " + w + " px"));

// parcours « Oui »
let p = await fresh();
await p.waitForSelector(".wintro");
let t = await txt(p);
ok(!(await vis(p, ".reasons")) && !/Qu'est-ce qui t'amène/.test(t), "plus de question « Qu'est-ce qui t'amène ? »");
ok(/On a quelques questions pour préparer au mieux ton expérience/.test(t), "phrase d'annonce des questions");
ok((await p.locator(".wdots").count()) === 0, "pas de petits points sur la présentation");
ok(await vis(p, '[data-wz="skipall"]') && await vis(p, '[data-wz="next"]'), "boutons « Passer » et « C'est parti »");
await p.screenshot({ path: out + "/accueil-1.png" });
await p.click('[data-wz="next"]'); await p.waitForSelector(".goalpick");
ok((await p.locator(".goalpick output").innerText()) === "10", "objectif à 10 au départ");
ok((await p.locator(".wdots i.on").count()) === 1 && (await p.locator(".wdots i").count()) === 4, "quatre points, le premier allumé");
await p.screenshot({ path: out + "/accueil-2.png" });
await p.click('[data-wz="save"]'); await p.waitForSelector(".wpicks");
ok((await p.locator(".wdots i.on").count()) === 2, "favoris : deuxième point");
await p.click('[data-wz="save"]'); await p.waitForSelector("#wprof");
ok(/Un peu sur toi/.test(await txt(p)) && !/Dernière petite question/.test(await txt(p)), "titre « Un peu sur toi »");
await p.selectOption("#ps", "f"); await p.fill("#pw", "62");
await p.screenshot({ path: out + "/accueil-3.png" });
await p.click('[data-wz="save"]'); await p.waitForSelector('[data-dq]');
t = await txt(p);
ok(/Prêt pour un petit défi\s\?/.test(t) && /C'est prêt !/.test(t), "dernier écran : « Prêt pour un petit défi ? » et « C'est prêt ! »");
ok((await p.locator(".wdots i.on").count()) === 4, "quatre points allumés");
ok(await vis(p, '[data-dq="1"]') && await vis(p, '[data-dq="0"]') && !(await vis(p, "[data-dg]")), "Oui et Non visibles, pas encore de compteur");
ok(!/Faire le point de ma semaine/.test(t) && !/Voir l'appli/.test(t) && await vis(p, '[data-wz="finish"]') && /Terminer/.test(await p.locator('[data-wz="finish"]').innerText()), "un seul bouton « Terminer »");
await p.click('[data-dq="1"]');
ok(await vis(p, "[data-dg]"), "« Oui » fait apparaître le compteur");
ok((await p.locator(".wdefi output").innerText()) === "6", "compteur à 6 au départ");
ok(/Essaye d'estimer ta consommation d'ici dimanche\./.test(await txt(p)), "phrase « Essaye d'estimer ta consommation d'ici dimanche. »");
ok(await p.locator('[data-dq="1"]').getAttribute("aria-pressed") === "true", "« Oui » est marqué");
await p.screenshot({ path: out + "/accueil-4.png" });
for (const w of [390, 360]) {
  await p.setViewportSize({ width: w, height: 844 });
  ok((await lines(p, ".oneline")) < 1.5, "la phrase tient sur une ligne à " + w + " px");
}
for (const w of [320]) {
  await p.setViewportSize({ width: w, height: 844 });
  await flat(p, w);
  ok((await lines(p, ".oneline")) < 1.5, "la phrase tient sur une ligne à " + w + " px");
}
await p.setViewportSize({ width: 390, height: 844 });
await p.click('[data-dg="1"]'); await p.click('[data-dg="1"]');
ok((await p.locator(".wdefi output").innerText()) === "8", "+ + → 8");
await p.click('[data-wz="finish"]'); await p.waitForSelector(".seg");
ok(p.url().endsWith("#semaine"), "« Terminer » mène à Ma semaine");
ok(/Défi : tu as prévu 8 verres/.test(await txt(p)), "pastille « Défi : tu as prévu 8 verres »");
await p.screenshot({ path: out + "/accueil-5.png" });
await p.goto("http://localhost:4584/#profil"); await p.waitForSelector("#pw");
ok((await p.inputValue("#pw")) === "62" && (await p.inputValue("#ps")) === "f", "sexe et poids de « Un peu sur toi » sont gardés");
await p.reload(); await p.goto("http://localhost:4584/"); await p.waitForSelector(".seg");
ok(!(await vis(p, ".wintro")), "l'accueil n'est pas revu");

// parcours « Non »
p = await fresh(); await p.waitForSelector(".wintro");
for (let i = 0; i < 4; i++) await p.click('[data-wz="next"]'); await p.waitForSelector("[data-dq]");
await p.click('[data-dq="0"]');
ok(!(await vis(p, "[data-dg]")) && await p.locator('[data-dq="0"]').getAttribute("aria-pressed") === "true", "« Non » : pas de compteur");
await p.click('[data-wz="finish"]'); await p.waitForSelector(".seg");
ok(!/Défi : tu as prévu/.test(await txt(p)), "« Non » : aucun défi enregistré");

// terminer sans répondre
p = await fresh(); await p.waitForSelector(".wintro");
for (let i = 0; i < 4; i++) await p.click('[data-wz="next"]'); await p.waitForSelector("[data-dq]");
await p.click('[data-wz="finish"]'); await p.waitForSelector(".seg");
ok(!/Défi : tu as prévu/.test(await txt(p)), "sans réponse : aucun défi enregistré");

// « Passer » sur la présentation : on va droit à l'appli
p = await fresh(); await p.waitForSelector(".wintro");
await p.click('[data-wz="skipall"]'); await p.waitForSelector(".seg");
ok(p.url().endsWith("#semaine") && !/Défi : tu as prévu/.test(await txt(p)), "« Passer » sur la présentation mène à Ma semaine");

// largeurs étroites sur chaque écran
for (const w of [360, 320]) {
  p = await fresh(w); await p.waitForSelector(".wintro"); await flat(p, w);
  for (let i = 0; i < 4; i++) { await p.click('[data-wz="next"]'); await flat(p, w); }
}
console.log(fails.length ? "ÉCHECS : " + fails.length : "tout est bon");
await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
