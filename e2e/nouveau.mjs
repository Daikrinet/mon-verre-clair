// Capture d'un nouvel utilisateur un jeudi : rien de noté avant aujourd'hui.
import { chromium } from "playwright-core";
import http from "node:http"; import handler from "serve-handler";
const srv = http.createServer((q, r) => handler(q, r, { public: "." })).listen(4572);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "fr-FR", timezoneId: "Europe/Paris" })).newPage();
const errs = []; p.on("pageerror", e => errs.push(String(e)));
await p.goto("http://localhost:4572/"); await p.waitForSelector(".wintro"); for (let i = 0; i < 4; i++) await p.click('[data-wz="next"]'); await p.click('[data-wz="finish"]'); await p.waitForSelector(".bars");
await p.evaluate(() => { const s = document.createElement("style"); s.textContent = "nav.tabbar{position:static!important}#banners{display:none}"; document.head.append(s); });
await p.screenshot({ path: process.argv[2] + "/nouveau.png", fullPage: true });
console.log(JSON.stringify(errs)); await b.close(); srv.close();
