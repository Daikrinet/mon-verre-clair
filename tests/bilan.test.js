import { test } from "node:test";
import assert from "node:assert/strict";
import { createBilan } from "../js/bilan.js";
import { PRESETS, beer, units } from "../js/calc.js";

const P = n => PRESETS.find(p => p.n === n);
const NOW = new Date(2026, 11, 10, 15, 30);
const vinHier = { id: "v1", t: new Date(2026, 11, 9, 21).getTime(), ...P("Vin rouge"), u: units(125, 13) };

test("un verre du carnet apparaît verrouillé et ne se retire pas", () => {
  const b = createBilan([vinHier], NOW);
  assert.equal(b.days.length, 7);
  assert.equal(b.days[5].locked.length, 1);
  b.remove(5, P("Vin rouge"));
  assert.equal(b.days[5].locked.length, 1);
  assert.equal(b.newDrinks(NOW).length, 0);
});
test("ajout d'un demi le jour 2 : daté à 20 h, famille bière", () => {
  const b = createBilan([], NOW); b.add(2, beer("legere", "demi"));
  const nd = b.newDrinks(NOW); assert.equal(nd.length, 1);
  const d = new Date(nd[0].t); assert.equal(d.getDate(), 6); assert.equal(d.getHours(), 20); assert.equal(d.getMinutes(), 0);
  assert.equal(nd[0].fam, "biere"); assert.equal(nd[0].u, 1);
});
test("ajout aujourd'hui : daté maintenant", () => {
  const b = createBilan([], NOW); b.add(6, P("Pastis"));
  assert.equal(b.newDrinks(NOW)[0].t, NOW.getTime());
});
test("retrait d'un ajout, sans effet si absent", () => {
  const b = createBilan([], NOW); b.add(3, P("Whisky")); b.add(3, P("Whisky")); b.remove(3, P("Whisky")); b.remove(3, P("Spritz"));
  assert.equal(b.newDrinks(NOW).length, 1);
});
test("ids uniques et distincts des existants", () => {
  const b = createBilan([vinHier], NOW); for (let i = 0; i < 5; i++) b.add(1, P("Vin rouge"));
  const ids = b.newDrinks(NOW).map(d => d.id);
  assert.equal(new Set(ids).size, 5); assert.ok(!ids.includes("v1"));
});
test("allDrinks = existants de la fenêtre + nouveaux", () => {
  const b = createBilan([vinHier, { ...vinHier, id: "old", t: new Date(2026, 10, 1).getTime() }], NOW); b.add(0, P("Mojito"));
  assert.equal(b.allDrinks(NOW).length, 2);
});
test("count(day) = verrouillés + ajoutés", () => { const b = createBilan([vinHier], NOW); b.add(5, P("Kir")); assert.equal(b.count(5), 2); });
