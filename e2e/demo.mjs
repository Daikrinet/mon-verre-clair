import { chromium } from "playwright-core";
import http from "node:http"; import handler from "serve-handler";
const root = process.argv[2], out = process.argv[3];
const srv = http.createServer((q, r) => handler(q, r, { public: root })).listen(4569);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--lang=fr-FR"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "fr-FR", timezoneId: "Europe/Paris" });
const p = await ctx.newPage(); const errs = [];
p.on("pageerror", e => errs.push(String(e)));
await p.goto("http://localhost:4569/#profil"); await p.waitForTimeout(500);
await p.evaluate(() => new Promise(ok => {
  const r = indexedDB.open("carnet");
  r.onsuccess = () => {
    const db = r.result, tx = db.transaction(["drinks", "settings"], "readwrite"), st = tx.objectStore("drinks");
    const now = Date.now(), D = 864e5, sp = [["Bière légère · demi 25 cl", "biere", 250, 5], ["Vin rouge", "vin", 125, 13], ["Spritz", "cocktail", 180, 9]];
    let n = 0;
    for (let k = 1; k < 28; k++) {
      const d = new Date(now - k * D); const wd = d.getDay();
      const plan = wd === 5 ? [[0, 18, 30, "apero"], [0, 18, 31, "apero"], [2, 18, 32, "apero"], [1, 20, 30, "repas"]] : wd === 6 ? [[2, 18, 30, "apero"], [1, 20, 30, "repas"], [1, 20, 31, "repas"]] : wd === 3 ? [[0, 18, 30, "apero"]] : [];
      for (const [i, h, m, mo] of plan) { const x = new Date(d); x.setHours(h, m, 0, 0); const s = sp[i]; st.put({ id: "demo" + (n++), t: x.getTime(), n: s[0], fam: s[1], ml: s[2], deg: s[3], u: s[2] * s[3] / 100 * .8 / 10, m: mo }); }
    }
    const t = new Date(now - 90 * 60000); st.put({ id: "demo-t", t: t.getTime(), n: "Vin rouge", fam: "vin", ml: 125, deg: 13, u: 1.3 });
    tx.objectStore("settings").put({ key: "profile", value: { onboarded: true, s: "h", w: 75, p: "0", g: 7, favs: [{ n: "Bière légère · demi 25 cl", fam: "biere", ml: 250, deg: 5, sucre: .12 }, { n: "Vin rouge", fam: "vin", ml: 125, deg: 13, sucre: .125 }, { n: "Spritz", fam: "cocktail", ml: 180, deg: 9, sucre: .77 }] } });
    tx.oncomplete = () => ok();
  };
}));
const shot = async (h, name, sel, act) => { await p.goto("http://localhost:4569/" + h); await p.reload(); await p.waitForSelector(sel); if (act) await act(); await p.waitForTimeout(1300); await p.evaluate(() => { document.getElementById("banners").innerHTML = ""; document.getElementById("toast").hidden = true; const s = document.createElement("style"); s.textContent = "nav.tabbar{position:static!important}.ctabar{position:static!important}.app{padding-bottom:0!important}"; document.head.append(s); }); await p.screenshot({ path: out + "/" + name, fullPage: true }); };
await shot("#semaine", "1-ma-semaine.png", ".bars");
await shot("#ajouter", "2-ajouter.png", ".picks", async () => { await p.click(".when-line"); await p.locator("[data-aday]").nth(2).click(); await p.click('[data-mom="apero"]'); await p.locator(".pa").nth(1).click(); await p.locator(".pa").nth(1).click(); });
await shot("#semaine", "3-jour-par-jour.png", ".seg", async () => { await p.click('[data-wk="-1"]'); await p.click('[data-stab="jours"]'); });
await shot("#historique", "4-historique.png", "#panel");
await shot("#bienvenue", "0-accueil.png", ".wpicks");
await shot("#conduite", "5-conduite.png", "#drive");
console.log(JSON.stringify(errs)); await b.close(); srv.close();
