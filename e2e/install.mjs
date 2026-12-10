import { chromium } from "playwright-core";
import http from "node:http"; import handler from "serve-handler";
const root = process.argv[2], out = process.argv[3];
const srv = http.createServer((q, r) => handler(q, r, { public: root })).listen(4570);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const errs = [];
// Android : faux événement beforeinstallprompt
let ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "fr-FR" });
let p = await ctx.newPage(); p.on("pageerror", e => errs.push(String(e)));
await p.goto("http://localhost:4570/#historique"); await p.waitForSelector("#panel");
await p.evaluate(() => { const e = new Event("beforeinstallprompt", { cancelable: true }); e.prompt = async () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: "accepted" }); dispatchEvent(e); });
await p.waitForSelector('[data-act="install"]'); await p.screenshot({ path: out + "/android.png", clip: { x: 0, y: 0, width: 390, height: 420 } });
await p.click('[data-act="install"]'); await p.waitForTimeout(200);
console.log("android: prompt appelé =", await p.evaluate(() => window.__prompted === true), "| bouton disparu =", await p.locator('[data-act="install"]').count() === 0);
await ctx.close();
// iPhone
ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "fr-FR", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1" });
p = await ctx.newPage(); p.on("pageerror", e => errs.push(String(e)));
await p.goto("http://localhost:4570/#historique"); await p.waitForSelector('[data-act="iosinstall"]');
await p.screenshot({ path: out + "/ios-bandeau.png", clip: { x: 0, y: 0, width: 390, height: 420 } });
await p.click('[data-act="iosinstall"]'); await p.waitForTimeout(300); await p.screenshot({ path: out + "/ios-guide.png" });
console.log("erreurs:", JSON.stringify(errs)); await b.close(); srv.close();
