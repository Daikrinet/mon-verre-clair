// Écran « Ajouter un verre » allégé : un seul titre, « Quand » replié, barre de validation seulement après un choix.
import { chromium } from "playwright-core";
import http from "node:http"; import handler from "serve-handler";
const root = process.argv[2] || ".", out = process.argv[3] || "/tmp";
const srv = http.createServer((q, r) => handler(q, r, { public: root })).listen(4572);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "fr-FR", timezoneId: "Europe/Paris" });
const p = await ctx.newPage(); const fails = [];
const ok = (cond, msg) => { console.log((cond ? "ok  " : "KO  ") + msg); if (!cond) fails.push(msg); };
const vis = s => p.locator(s).first().isVisible().catch(() => false);
await p.goto("http://localhost:4572/#historique"); await p.goto("http://localhost:4572/#ajouter"); await p.waitForSelector(".picks");

ok(!(await vis("header .brand")), "pas de bandeau « Mon Verre Clair » sur cet écran");
ok((await p.locator("h1").count()) === 1 && (await vis("h1")), "un seul titre");
const line = (await p.locator(".when-line").textContent().catch(() => "")) || "";
ok(/Aujourd'hui · \d\d:\d\d/.test(line), "« Quand » tient sur une ligne : " + line.trim());
ok(!(await vis("[data-aday]")) && !(await vis("#atime")), "jours et heure repliés");
ok((await p.locator(".ctabar").count()) === 0, "pas de barre « Touche une boisson » avant un choix");
const sub = await p.locator(".picks .pa small").first().textContent();
ok(!/^demi/.test(sub), "le format n'est pas répété sous le nom : « " + sub + " »");
const hintH = async () => p.locator(".note", { hasText: "☆" }).first().evaluate(e => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight));
ok((await hintH()) < 1.5, "texte d'aide des favoris sur une seule ligne à 390 px");
await p.setViewportSize({ width: 320, height: 760 });
ok((await hintH()) < 1.5, "texte d'aide des favoris sur une seule ligne à 320 px");
await p.setViewportSize({ width: 390, height: 844 });
await p.screenshot({ path: out + "/ajouter-1-replie.png" });

await p.click(".when-line");
ok((await vis("[data-aday]")) && (await vis("#atime")), "un tap sur « Modifier » déplie jours et heure");
ok(await vis('[data-act="closewhen"]'), "bouton « Fermer » quand c'est aujourd'hui");
await p.click('[data-act="closewhen"]');
ok(!(await vis("[data-aday]")), "« Fermer » replie");

await p.click(".when-line"); await p.locator("[data-aday]").nth(1).click();
ok((await vis("[data-mom]")) && !(await vis('[data-act="closewhen"]')), "jour passé : moments visibles, déplié d'office");
await p.click('[data-mom="repas"]');
await p.locator(".picks .pa").first().click(); await p.locator(".picks .pa").first().click();
const cta = await p.textContent('.ctabar [data-act="save"]');
ok(/Ajouter 2 boissons · .+, repas du soir/.test(cta), "barre sous la liste après un choix : " + cta.trim());
const bar = await p.locator(".ctabar").boundingBox(), nav = await p.locator("nav.tabbar").boundingBox();
ok(bar.y + bar.height <= nav.y + 1, "la barre ne recouvre pas le menu du bas");
// Le récap couvre toutes les familles (bière + vin) et porte un titre, pour ne pas ressembler à une boisson personnalisée.
await p.click('[data-ft="vin"]'); await p.locator(".picks .pa").first().click();
const head = (await p.locator("h3:has-text('Ma sélection')").textContent().catch(() => "")) || "";
ok(/Ma sélection · \d+(,\d+)? verres? standard/.test(head), "titre du récap : " + head.trim());
ok((await p.locator(".bask li").count()) === 2, "le récap garde bière et vin ensemble");
const order = await p.evaluate(() => { const h = [...document.querySelectorAll("#view > *")]; const i = h.findIndex(e => e.matches("details.custom") || e.querySelector?.("details.custom")), j = h.findIndex(e => /Ma sélection/.test(e.textContent) && e.tagName === "H3"); return i < j; });
ok(order, "le titre sépare « Boisson personnalisée » du récap");
await p.screenshot({ path: out + "/ajouter-2-passe.png" });
await p.setViewportSize({ width: 320, height: 700 });
ok((await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "pas de débordement à 320 px");
console.log(fails.length ? "ÉCHECS : " + fails.length : "tout est bon");
await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
