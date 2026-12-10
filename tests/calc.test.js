import { test } from "node:test";
import assert from "node:assert/strict";
import { units, family, kcal, price, PRESETS, BEER_TIERS, BEER_SIZES, beer, BILAN_DRINKS, bac } from "../js/calc.js";

const P = n => PRESETS.find(p => p.n === n);
test("units bière 25 cl 5 %", () => assert.equal(units(250, 5), 1));
test("17 préréglages + 3 paliers + 3 formats", () => { assert.equal(PRESETS.length, 17); assert.equal(Object.keys(BEER_TIERS).length, 3); assert.equal(Object.keys(BEER_SIZES).length, 3); });
test("kcal demi légère = 100", () => assert.equal(Math.round(kcal(beer("legere", "demi"))), 100));
test("pinte forte = 3,6 verres et ≈ 327 kcal", () => { const b = beer("forte", "pinte"); assert.equal(Math.round(units(b.ml, b.deg) * 10) / 10, 3.6); assert.equal(Math.round(kcal(b)), 327); });
test("degré exact remplace le palier", () => assert.equal(beer("moyenne", "bouteille", 7.2).deg, 7.2));
test("nom de bière", () => assert.equal(beer("moyenne", "bouteille").n, "Bière moyenne · bouteille 33 cl"));
test("kcal vin rouge ≈ 107", () => assert.equal(Math.round(kcal(P("Vin rouge"))), 107));
test("kcal whisky ≈ 90", () => assert.equal(Math.round(kcal(P("Whisky"))), 90));
test("kcal spritz ≈ 154", () => assert.equal(Math.round(kcal(P("Spritz"))), 154));
test("kcal mojito ≈ 215", () => assert.equal(Math.round(kcal(P("Mojito"))), 215));
test("kcal ti-punch ≈ 141", () => assert.equal(Math.round(kcal(P("Ti-punch"))), 141));
test("ancien verre V1 sans fam ni sucre", () => assert.equal(Math.round(kcal({ n: "Alcool fort", ml: 30, deg: 40 })), 67));
test("famille par champ, par ancien nom V1, par degré", () => {
  assert.equal(family(P("Kir")), "vin");
  assert.equal(family({ n: "Coupe de champagne", ml: 100, deg: 12 }), "vin");
  assert.equal(family({ n: "Cidre", ml: 250, deg: 4.5 }), "biere");
  assert.equal(family({ n: "Perso", ml: 100, deg: 7.9 }), "biere");
  assert.equal(family({ n: "Perso", ml: 100, deg: 16 }), "vin");
  assert.equal(family({ n: "Perso", ml: 40, deg: 16.1 }), "fort");
});
test("prix pinte = 2 × demi", () => assert.equal(price(beer("legere", "pinte")), 6));
test("prix personnalisés", () => assert.equal(price(P("Whisky"), { biere: 3, vin: 3, fort: 8, cocktail: 8 }), 8));
test("BILAN_DRINKS pointe vers des préréglages", () => { for (const n of Object.values(BILAN_DRINKS)) assert.ok(P(n), n); });
test("bac sans profil = null", () => assert.equal(bac([], {}, Date.now()), null));
test("bac : 1 verre, 70 kg, homme, à l'instant ≈ 0,2 g/L", () => {
  const now = Date.now(); const r = bac([{ t: now, u: 1 }], { s: "h", w: 70 }, now);
  assert.equal(Math.round(r.c * 100) / 100, 0.2);
});
test("bac sans sexe renseigné : calcul prudent (coefficient femme 0,6)", () => {
  const now = Date.now(), d = [{ t: now, u: 1 }];
  assert.equal(bac(d, { w: 70 }, now).c, bac(d, { s: "f", w: 70 }, now).c);
  assert.equal(bac(d, { s: "" }, now), null);
});
