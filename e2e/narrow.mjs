import { chromium } from "playwright-core";
import http from "node:http"; import handler from "serve-handler";
const srv = http.createServer((q, r) => handler(q, r, { public: "." })).listen(4571);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await (await b.newContext({ viewport: { width: 360, height: 1400 }, deviceScaleFactor: 1, locale: "fr-FR" })).newPage();
await p.goto("http://localhost:4571/#historique"); await p.goto("http://localhost:4571/#ajouter"); await p.waitForSelector(".ctabar");
const cut = async () => p.$$eval(".pa strong", a => a.filter(e => e.scrollWidth > e.clientWidth).map(e => e.textContent));
for (const f of ["biere", "vin", "fort", "cocktail"]) { await p.click(`[data-ft="${f}"]`); console.log(f, "coupés:", JSON.stringify(await cut())); }
await p.click('[data-ft="biere"]'); { const e2 = await p.$(".fts"); await p.screenshot({ path: "/tmp/narrow-biere.png", clip: { x: 0, y: (await e2.boundingBox()).y, width: 360, height: 420 } }); }
await p.click('[data-ft="fort"]'); const el = await p.$(".fts"); await p.screenshot({ path: "/tmp/narrow-fort.png", clip: { x: 0, y: (await el.boundingBox()).y, width: 360, height: 700 } });
await b.close(); srv.close();
