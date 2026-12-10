import { test } from "node:test";
import assert from "node:assert/strict";
import { MOMENTS, momentOf, drinkTime, favKey, isFav, toggleFav, initialFavs, momentsInsight } from "../js/entry.js";
import { beer, units, PRESETS } from "../js/calc.js";

const NOW = new Date(2026, 11, 10, 21, 40); // jeudi
const at = (y, m, d, h, mi) => new Date(y, m, d, h, mi).getTime();
const mk = (t, spec = beer("legere", "demi"), m) => ({ id: "x" + Math.random(), t, ...spec, u: units(spec.ml, spec.deg), ...(m ? { m } : {}) });

test("5 moments dans l'ordre de la journée", () => {
  assert.deepEqual(MOMENTS.map(x => x.k), ["midi", "apero", "repas", "soiree", "nuit"]);
  assert.deepEqual(MOMENTS.map(x => x.label), ["Midi", "Apéro", "Repas du soir", "Soirée", "Nuit"]);
});
test("momentOf : le moment saisi prime, sinon il se déduit de l'heure", () => {
  assert.equal(momentOf({ t: at(2026, 11, 9, 12, 30), m: "apero" }), "apero");
  assert.equal(momentOf({ t: at(2026, 11, 9, 13, 0) }), "midi");
  assert.equal(momentOf({ t: at(2026, 11, 9, 18, 0) }), "apero");
  assert.equal(momentOf({ t: at(2026, 11, 9, 20, 0) }), "repas");
  assert.equal(momentOf({ t: at(2026, 11, 9, 23, 0) }), "soiree");
  assert.equal(momentOf({ t: at(2026, 11, 10, 1, 30) }), "nuit");
  assert.equal(momentOf({ t: at(2026, 11, 9, 20, 0), m: "bidon" }), "repas");
});
test("drinkTime : aujourd'hui à l'heure choisie, jamais dans le futur", () => {
  const today = new Date(2026, 11, 10);
  assert.equal(drinkTime(today, NOW, { time: "19:30" }), at(2026, 11, 10, 19, 30));
  assert.equal(drinkTime(today, NOW, { time: "23:00" }), NOW.getTime());
  assert.equal(drinkTime(today, NOW, {}), NOW.getTime());
});
test("drinkTime : jour passé à l'heure type du moment", () => {
  const tue = new Date(2026, 11, 8);
  assert.equal(drinkTime(tue, NOW, { moment: "apero" }), at(2026, 11, 8, 18, 30));
  assert.equal(drinkTime(tue, NOW, { moment: "nuit" }), at(2026, 11, 8, 23, 45));
  assert.equal(drinkTime(tue, NOW, { time: "17:05" }), at(2026, 11, 8, 17, 5));
});
test("favoris : clé stable, ajout puis retrait", () => {
  const v = PRESETS.find(p => p.n === "Vin rouge"), b = beer("forte", "pinte", 8.2);
  assert.equal(favKey(v), favKey({ ...v }));
  assert.notEqual(favKey(beer("forte", "pinte")), favKey(b));
  let f = toggleFav([], v); f = toggleFav(f, b);
  assert.equal(f.length, 2); assert.ok(isFav(f, b));
  f = toggleFav(f, v); assert.equal(f.length, 1); assert.ok(!isFav(f, v));
  assert.deepEqual(Object.keys(f[0]).sort(), ["deg", "fam", "ml", "n", "sucre"]);
});
test("favoris de départ : la bière habituelle de l'ancienne version", () => {
  assert.deepEqual(initialFavs({ favs: [] }), []);
  const f = initialFavs({ beer: { tier: "moyenne", size: "bouteille" } });
  assert.equal(f.length, 1); assert.equal(f[0].ml, 330); assert.equal(f[0].deg, 6.5);
  assert.deepEqual(initialFavs({}), []);
});
test("momentsInsight : rien avant 15 verres sur 4 semaines", () => {
  const ds = Array.from({ length: 10 }, (_, i) => mk(at(2026, 11, 1 + i % 9, 18, 30)));
  const r = momentsInsight(ds, NOW);
  assert.equal(r.ready, false); assert.equal(r.need, 15);
});
test("momentsInsight : moment principal, part et jour le plus fréquent", () => {
  const ds = [];
  for (let w = 0; w < 3; w++) { // vendredis 20 nov., 27 nov., 4 déc.
    for (let k = 0; k < 4; k++) ds.push(mk(at(2026, 10, 20 + 7 * w, 18, 30 + k)));
    ds.push(mk(at(2026, 10, 18 + 7 * w, 0, 0), beer("legere", "demi"), "repas"));
  }
  ds.push(mk(at(2026, 9, 1, 18, 0))); // trop ancien, ignoré
  const r = momentsInsight(ds, NOW);
  assert.equal(r.ready, true);
  assert.equal(r.top, "apero"); assert.equal(r.pct, 80); assert.equal(r.day, "vendredi");
  assert.equal(r.text, "80 % de tes verres sont pris à l'apéro, surtout le vendredi.");
  assert.equal(r.shares.length, 5);
});

import { REASONS, suggestedGoal, goalComment } from "../js/entry.js";
test("raisons d'utiliser l'appli et objectif suggéré", () => {
  assert.deepEqual(REASONS.map(r => r.k), ["curiosite", "point", "reduire", "defi"]);
  assert.equal(suggestedGoal("curiosite"), 10); assert.equal(suggestedGoal("point"), 10);
  assert.equal(suggestedGoal("reduire"), 7); assert.equal(suggestedGoal("defi"), 0);
  assert.equal(suggestedGoal(undefined), 10);
});
test("petit mot selon l'objectif, de 0 à 10", () => {
  for (let g = 0; g <= 10; g++) assert.ok(goalComment(g).length > 5, "objectif " + g);
  assert.notEqual(goalComment(0), goalComment(10));
});
test("objectif au-delà de 10 : info neutre, pas de blocage", () => {
  assert.equal(goalComment(15), "Le repère santé est de 10 verres par semaine. Ici, c'est toi qui fixes le cap.");
  assert.equal(goalComment(50), goalComment(11));
});
