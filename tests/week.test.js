import { test } from "node:test";
import assert from "node:assert/strict";
import { weekDays, defaultWeekStart, weekStats, comparisonText } from "../js/week.js";
import { beer, units } from "../js/calc.js";

const NOW = new Date(2026, 11, 10, 12, 0);
const mk = (date, spec = beer("legere", "demi")) => ({ id: "x" + Math.random(), t: date.getTime(), ...spec, u: units(spec.ml, spec.deg) });
const MON = new Date(2026, 10, 30); // semaine complète du lundi 30 nov. au dimanche 6 déc.
const days = weekDays(MON);
function sampleWeek() { const out = []; [0, 1, 0, 2, 4, 5, 2].forEach((n, i) => { for (let k = 0; k < n; k++) { const d = new Date(days[i]); d.setHours(20, k); out.push(mk(d)); } }); return out; }

test("weekDays : lundi au dimanche", () => { assert.equal(days.length, 7); assert.equal(days[0].getDay(), 1); assert.equal(days[6].getDay(), 0); assert.equal(days[6].getDate(), 6); });
test("semaine par défaut : la semaine en cours, sauf le lundi (semaine précédente)", () => {
  assert.equal(defaultWeekStart(NOW).getDate(), 7);
  assert.equal(defaultWeekStart(new Date(2026, 11, 7, 9)).getDate(), 30);
  assert.equal(defaultWeekStart(new Date(2026, 11, 13, 22)).getDate(), 7);
});
test("semaine en cours : jours à venir ignorés, pas de dépassement « aucun jour sans » avant la fin", () => {
  const thisMon = new Date(2026, 11, 7);
  const ds = weekDays(thisMon).slice(0, 4).map(d => { const x = new Date(d); x.setHours(12); return mk(x); });
  const s = weekStats(ds, thisMon, NOW);
  assert.equal(s.total, 4); assert.equal(s.elapsed, 4); assert.equal(s.daysZero, 0); assert.equal(s.exceeds, false);
  assert.equal("eurosYear" in s, false); // plus de coût dans l'appli
});
test("semaine exemple de la maquette", () => {
  const s = weekStats(sampleWeek(), MON, NOW);
  assert.equal(s.total, 14); assert.equal(s.daysZero, 2); assert.equal(s.daysOver2, 2); assert.equal(s.exceeds, true);
  assert.equal(s.kcal, 1400); assert.equal(s.croissants, 6); assert.deepEqual(s.perDay, [0, 1, 0, 2, 4, 5, 2]);
});
test("aucun jour sans alcool suffit à dépasser", () => {
  const ds = days.map(d => { const x = new Date(d); x.setHours(19); return mk(x); });
  const s = weekStats(ds, MON, NOW); assert.equal(s.total, 7); assert.equal(s.exceeds, true);
});
test("sous les repères", () => { const s = weekStats([mk(new Date(2026, 11, 5, 20))], MON, NOW); assert.equal(s.exceeds, false); assert.equal(s.daysZero, 6); });
test("hors semaine ignoré (avant et après)", () => { const s = weekStats([mk(new Date(2026, 10, 29, 23, 59)), mk(new Date(2026, 11, 7, 0, 1))], MON, NOW); assert.equal(s.total, 0); });
test("23 h 59 reste sur son jour", () => assert.deepEqual(weekStats([mk(new Date(2026, 11, 5, 23, 59))], MON, NOW).perDay, [0, 0, 0, 0, 0, 1, 0]));
test("changement d'heure : 7 jours distincts", () => assert.equal(new Set(weekDays(new Date(2026, 2, 23)).map(d => d.getDate())).size, 7));
test("textes de comparaison", () => {
  assert.equal(comparisonText(true), "Tu fais partie des 22 % d'adultes qui dépassent les repères. Près de 8 sur 10 restent en dessous.");
  assert.equal(comparisonText(true, "h"), "Tu fais partie des 30 % d'hommes qui dépassent les repères. 7 sur 10 restent en dessous.");
  assert.equal(comparisonText(true, "f"), "Tu fais partie des 15 % de femmes qui dépassent les repères. Plus de 8 sur 10 restent en dessous.");
  assert.equal(comparisonText(false), "Comme près de 8 adultes sur 10, tu restes sous les repères.");
  assert.equal(comparisonText(false, "h"), "Comme 7 hommes sur 10, tu restes sous les repères.");
  assert.equal(comparisonText(false, "f"), "Comme plus de 8 femmes sur 10, tu restes sous les repères.");
});

import { resultPhrase, dotsOver } from "../js/week.js";
test("M1 : 0,4 verre n'est pas « aucun verre »", () => {
  const s = weekStats([mk(new Date(2026, 11, 5, 20), { n: "Pastis", fam: "fort", ml: 15, deg: 33, sucre: 0 })], MON, NOW);
  assert.equal(s.total, 0); assert.ok(s.totalExact > 0);
  assert.doesNotMatch(resultPhrase(s), /Aucun verre/);
  assert.match(resultPhrase(weekStats([], MON, NOW)), /Aucun verre/);
});
test("résultat : phrases sans jugement (ni « Chapeau », ni « Belle semaine »)", () => {
  const s = weekStats([], MON, NOW);
  assert.match(resultPhrase(s, false), /Rien de noté pour l'instant/);
  assert.doesNotMatch(resultPhrase(s, false), /Chapeau/);
  assert.equal(resultPhrase(s, true), "Aucun verre cette semaine.");
  assert.equal(resultPhrase({ totalExact: 3, exceeds: false }), "Cette semaine, tu restes dans les repères.");
  assert.doesNotMatch(resultPhrase({ totalExact: 3, exceeds: false }), /Belle|Chapeau|bien joué/i);
});
test("M2 : points colorés selon le sexe", () => { assert.equal(dotsOver(), 2); assert.equal(dotsOver("h"), 3); assert.equal(dotsOver("f"), 2); });

test("weekStats : les jours avant la première utilisation ne comptent pas", () => {
  const now = new Date(2026, 11, 10, 21); // jeudi
  const start = new Date(2026, 11, 7), since = new Date(2026, 11, 9); // début mercredi
  const s = weekStats([mk(new Date(2026, 11, 9, 20))], start, now, since);
  assert.equal(s.elapsed, 4); assert.equal(s.counted, 2);
  assert.equal(s.daysZero, 1); // jeudi seulement, pas lundi ni mardi
});
test("weekStats : jours suivis depuis la première utilisation", () => {
  const now = new Date(2026, 11, 10, 21), start = new Date(2026, 11, 7);
  const s = weekStats([mk(new Date(2026, 11, 9, 20))], start, now, new Date(2026, 11, 8));
  assert.equal(s.counted, 3);
  const sem = weekStats([], start, now); assert.equal(sem.counted, 4);
});
test("weekStats : semaine complète sans jour sans alcool ne compte que si les 7 jours sont suivis", () => {
  const all = []; days.forEach(d => { const x = new Date(d); x.setHours(20); all.push(mk(x)); });
  assert.equal(weekStats(all, MON, NOW, new Date(2026, 11, 2)).exceeds, false);
  assert.equal(weekStats(all, MON, NOW).exceeds, true);
});
