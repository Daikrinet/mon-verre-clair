import { test } from "node:test";
import assert from "node:assert/strict";
import { createBilan } from "../js/bilan.js";
import { PRESETS, beer, units } from "../js/calc.js";

const P = n => PRESETS.find(p => p.n === n);
const NOW = new Date(2026, 11, 10, 15, 30);
const MON = new Date(2026, 11, 7); // jeudi 10 = index 3
const vinHier = { id: "v1", t: new Date(2026, 11, 9, 21).getTime(), ...P("Vin rouge"), u: units(125, 13) };

test("un verre du carnet apparaît verrouillé et ne se retire pas", () => {
  const b = createBilan([vinHier], MON, NOW);
  assert.equal(b.days.length, 7);
  assert.equal(b.days[2].locked.length, 1);
  b.remove(2, P("Vin rouge"));
  assert.equal(b.days[2].locked.length, 1);
  assert.equal(b.newDrinks(NOW).length, 0);
});
test("ajout d'un demi le jour 2 : daté à 20 h, famille bière", () => {
  const b = createBilan([], MON, NOW); b.add(2, beer("legere", "demi"));
  const nd = b.newDrinks(NOW); assert.equal(nd.length, 1);
  const d = new Date(nd[0].t); assert.equal(d.getDate(), 9); assert.equal(d.getHours(), 20); assert.equal(d.getMinutes(), 0);
  assert.equal(nd[0].fam, "biere"); assert.equal(nd[0].u, 1);
});
test("ajout aujourd'hui : daté maintenant", () => {
  const b = createBilan([], MON, NOW); b.add(3, P("Pastis"));
  assert.equal(b.newDrinks(NOW)[0].t, NOW.getTime());
});
test("retrait d'un ajout, sans effet si absent", () => {
  const b = createBilan([], MON, NOW); b.add(3, P("Whisky")); b.add(3, P("Whisky")); b.remove(3, P("Whisky")); b.remove(3, P("Spritz"));
  assert.equal(b.newDrinks(NOW).length, 1);
});
test("ids uniques et distincts des existants", () => {
  const b = createBilan([vinHier], MON, NOW); for (let i = 0; i < 5; i++) b.add(1, P("Vin rouge"));
  const ids = b.newDrinks(NOW).map(d => d.id);
  assert.equal(new Set(ids).size, 5); assert.ok(!ids.includes("v1"));
});
test("allDrinks = existants de la fenêtre + nouveaux", () => {
  const b = createBilan([vinHier, { ...vinHier, id: "old", t: new Date(2026, 10, 1).getTime() }], MON, NOW); b.add(0, P("Mojito"));
  assert.equal(b.allDrinks(NOW).length, 2);
});
test("count(day) = verrouillés + ajoutés", () => { const b = createBilan([vinHier], MON, NOW); b.add(2, P("Kir")); assert.equal(b.count(2), 2); });

test("jours à venir : marqués et ajout refusé", () => {
  const b = createBilan([], MON, NOW);
  assert.deepEqual(b.days.map(d => d.future), [false, false, false, false, true, true, true]);
  b.add(5, P("Whisky")); assert.equal(b.newDrinks(NOW).length, 0);
});
test("semaine passée complète : aucun jour à venir, verres à 20 h", () => {
  const b = createBilan([], new Date(2026, 10, 30), NOW); b.add(6, P("Whisky"));
  assert.ok(b.days.every(d => !d.future)); assert.equal(new Date(b.newDrinks(NOW)[0].t).getHours(), 20);
});
