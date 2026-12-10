import { chromium } from "playwright-core";
import http from "node:http"; import handler from "serve-handler";
const root = process.argv[2], out = process.argv[3];
const srv = http.createServer((q, r) => handler(q, r, { public: root })).listen(4569);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "fr-FR", timezoneId: "Europe/Paris" });
const p = await ctx.newPage();
await p.goto("http://localhost:4569/#bilan"); await p.waitForSelector(".day");
await p.click('[data-act="hideinstall"]');
const plan = [[0, ["vin"]], [2, ["biere", "biere", "vin", "vin", "cocktail"]], [3, ["biere"]]];
for (const [d, fs] of plan) { await p.click(`[data-day="${d}"]`); for (const f of fs) await p.click(`[data-add="${f}"]`); await p.click('[data-act="closesheet"]'); }
await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: out + "/1-bilan.png" });
await p.click('[data-day="2"]'); await p.waitForTimeout(200); await p.screenshot({ path: out + "/2-saisie.png" }); await p.click('[data-act="closesheet"]');
await p.click('[data-act="result"]'); await p.waitForSelector(".hero"); await p.waitForTimeout(1300); await p.screenshot({ path: out + "/3-resultat.png" });
await p.click('[data-act="follow"]'); await p.waitForSelector("#panel"); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
await p.screenshot({ path: out + "/4-carnet.png" });
await b.close(); srv.close();
