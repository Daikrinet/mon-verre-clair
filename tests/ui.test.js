import { test } from "node:test";
import assert from "node:assert/strict";
import { dayEnd, sod } from "../js/ui.js";
test("I1 : jour du passage à l'heure d'hiver (25 h)", () => {
  const d = new Date(2026, 9, 25), t = new Date(2026, 9, 25, 23, 30).getTime();
  assert.ok(t >= sod(d).getTime() && t < dayEnd(d).getTime());
});
test("I1 : jour du passage à l'heure d'été (23 h)", () => {
  assert.equal(dayEnd(new Date(2026, 2, 29, 12)).getTime(), new Date(2026, 2, 30).getTime());
});
