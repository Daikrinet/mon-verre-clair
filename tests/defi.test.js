import { test } from "node:test";
import assert from "node:assert/strict";
import { defiKey, canPropose, withDefi, defiPhase, defiPhrase } from "../js/defi.js";

const lundi = new Date(2026, 11, 7); // lundi 7 décembre 2026
const jeudi = new Date(2026, 11, 10, 18);
const dim = new Date(2026, 11, 13, 23);
const lundiSuivant = new Date(2026, 11, 14, 9);
const verre = (d, h = 20) => ({ id: "x", t: new Date(d.getFullYear(), d.getMonth(), d.getDate(), h).getTime(), u: 1 });

test("clé de la semaine : le lundi, au format AAAA-MM-JJ", () => assert.equal(defiKey(lundi), "2026-12-07"));

test("proposé : un premier verre existe ailleurs, aucun cette semaine, pas de défi", () => {
  const avant = [verre(new Date(2026, 11, 2))];
  assert.equal(canPropose({ drinks: avant, start: lundi, defis: {} }), true);
});
test("pas proposé : première utilisation (aucun verre noté nulle part)", () => assert.equal(canPropose({ drinks: [], start: lundi, defis: {} }), false));
test("pas proposé : un verre est déjà noté cette semaine (même de mémoire)", () => {
  assert.equal(canPropose({ drinks: [verre(new Date(2026, 11, 2)), verre(new Date(2026, 11, 8))], start: lundi, defis: {} }), false);
});
test("pas proposé : défi déjà relevé", () => {
  assert.equal(canPropose({ drinks: [verre(new Date(2026, 11, 2))], start: lundi, defis: { "2026-12-07": 6 } }), false);
});

test("withDefi : enregistre, borne et arrondit", () => {
  assert.deepEqual(withDefi({}, "2026-12-07", 6), { "2026-12-07": 6 });
  assert.deepEqual(withDefi({}, "2026-12-07", 6.6), { "2026-12-07": 7 });
  assert.deepEqual(withDefi({}, "2026-12-07", -3), { "2026-12-07": 0 });
  assert.deepEqual(withDefi({}, "2026-12-07", 500), { "2026-12-07": 99 });
  assert.deepEqual(withDefi({}, "2026-12-07", "abc"), {});
});
test("withDefi : verrouillé, le chiffre ne change plus", () => {
  const d = { "2026-12-07": 6 };
  assert.deepEqual(withDefi(d, "2026-12-07", 2), { "2026-12-07": 6 });
});

test("phase : aucune, en cours, terminée", () => {
  assert.equal(defiPhase({}, lundi, jeudi), "none");
  assert.equal(defiPhase({ "2026-12-07": 6 }, lundi, jeudi), "running");
  assert.equal(defiPhase({ "2026-12-07": 6 }, lundi, dim), "running");
  assert.equal(defiPhase({ "2026-12-07": 6 }, lundi, lundiSuivant), "done");
  assert.equal(defiPhase({ "2026-12-07": 0 }, lundi, lundiSuivant), "done"); // 0 est un vrai chiffre
});

test("phrase d'écart : neutre dans les deux sens", () => {
  assert.match(defiPhrase(6, 9), /écart de 3 verres/);
  assert.match(defiPhrase(6, 9), /Prévoir une semaine est difficile/);
  assert.match(defiPhrase(6, 5), /écart de 1 verre\b/);
  assert.match(defiPhrase(6, 5), /dans l'autre sens/);
  assert.match(defiPhrase(6, 6), /Pile/);
  assert.match(defiPhrase(6, 0), /0 verre noté/);
  for (const p of [defiPhrase(6, 9), defiPhrase(6, 5), defiPhrase(6, 6), defiPhrase(6, 0)]) assert.doesNotMatch(p, /bravo|perdu|gagné|dommage|tu t'es trompé|chapeau/i);
});
