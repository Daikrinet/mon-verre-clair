import { test } from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { openStore, exportData, importData, requestPersist, sanitizeProfile } from "../js/store.js";

const D = (id, t = 1765000000000) => ({ id, t, n: "Vin rouge", fam: "vin", ml: 125, deg: 13, sucre: 0.125, u: 1.3 });

test("ajout puis relecture, persistant", async () => {
  const s = await openStore(new IDBFactory());
  assert.equal(s.persistent, true);
  await s.addDrinks([D("a"), D("b")]);
  assert.deepEqual((await s.allDrinks()).map(d => d.id).sort(), ["a", "b"]);
  await s.removeDrink("a");
  assert.deepEqual((await s.allDrinks()).map(d => d.id), ["b"]);
});
test("profil", async () => {
  const s = await openStore(new IDBFactory());
  assert.deepEqual(await s.getProfile(), {});
  await s.setProfile({ s: "f", w: 60 });
  assert.deepEqual(await s.getProfile(), { s: "f", w: 60 });
});
test("les données survivent à une réouverture", async () => {
  const f = new IDBFactory();
  await (await openStore(f)).addDrinks([D("z")]);
  assert.equal((await (await openStore(f)).allDrinks()).length, 1);
});
test("sans IndexedDB : magasin en mémoire", async () => {
  const s = await openStore(undefined);
  assert.equal(s.persistent, false);
  await s.addDrinks([D("m")]); assert.equal((await s.allDrinks()).length, 1);
});
test("IndexedDB qui refuse l'ouverture : magasin en mémoire", async () => {
  const bad = { open() { throw new Error("SecurityError"); } };
  const s = await openStore(bad); assert.equal(s.persistent, false);
});
test("import invalide : rejet, rien de modifié", async () => {
  const s = await openStore(new IDBFactory()); await s.addDrinks([D("a")]);
  await assert.rejects(importData(s, "pas du json"), /Fichier non reconnu/);
  await assert.rejects(importData(s, JSON.stringify({ app: "autre", drinks: [] })), /Fichier non reconnu/);
  await assert.rejects(importData(s, JSON.stringify({ app: "mon-carnet-alcool", version: 1, drinks: [{ id: 3 }] })), /Fichier non reconnu/);
  assert.equal((await s.allDrinks()).length, 1);
});
test("export puis import : restitue, sans doublon la seconde fois", async () => {
  const a = await openStore(new IDBFactory()); await a.addDrinks([D("a"), D("b")]); await a.setProfile({ s: "h", w: 80 });
  const txt = await exportData(a);
  const j = JSON.parse(txt); assert.equal(j.app, "mon-carnet-alcool"); assert.equal(j.version, 1);
  const b = await openStore(new IDBFactory());
  assert.deepEqual(await importData(b, txt), { added: 2 });
  assert.deepEqual(await importData(b, txt), { added: 0 });
  assert.equal((await b.allDrinks()).length, 2);
  assert.deepEqual(await b.getProfile(), { s: "h", w: 80 });
});
test("requestPersist sans API = false", async () => assert.equal(await requestPersist(), false));

test("C1 : profil importé assaini", async () => {
  const s = await openStore(new IDBFactory());
  const evil = { app: "mon-carnet-alcool", version: 1, drinks: [], profile: { s: "h", w: "70\"><img src=x onerror=alert(1)>", prices: { biere: "\"><img>", vin: 4 }, beer: { tier: "x", size: "pinte", deg: "<b>" }, big: true, hack: "<script>" } };
  await importData(s, JSON.stringify(evil));
  assert.deepEqual(await s.getProfile(), { s: "h", beer: { tier: "legere", size: "pinte" }, big: true });
});
test("C1/M5 : profil importé fusionné avec l'existant", async () => {
  const s = await openStore(new IDBFactory()); await s.setProfile({ w: 80, g: 7 });
  await importData(s, JSON.stringify({ app: "mon-carnet-alcool", version: 1, drinks: [], profile: { s: "f" } }));
  assert.deepEqual(await s.getProfile(), { w: 80, g: 7, s: "f" });
});
test("M3 : verre importé sans u : u recalculé", async () => {
  const s = await openStore(new IDBFactory());
  await importData(s, JSON.stringify({ app: "mon-carnet-alcool", version: 1, drinks: [{ id: "q", t: 1, n: "Demi", ml: 250, deg: 5 }] }));
  assert.equal((await s.allDrinks())[0].u, 1);
});

test("sanitizeProfile garde les favoris valides et l'accueil fait", () => {
  const p = sanitizeProfile({ onboarded: true, favs: [{ n: "Vin rouge", fam: "vin", ml: 125, deg: 12.5, sucre: 0.125 }, { n: "<img>", ml: "x", deg: 5 }, { n: "Bière", ml: 99999, deg: 5 }, "nimp"] });
  assert.equal(p.onboarded, true);
  assert.equal(p.favs.length, 1); assert.equal(p.favs[0].n, "Vin rouge");
  assert.deepEqual(sanitizeProfile({ favs: "x" }).favs, undefined);
});
test("sanitizeProfile accepte « pas de permis »", () => { assert.equal(sanitizeProfile({ p: "n" }).p, "n"); assert.equal(sanitizeProfile({ p: "x" }).p, undefined); });
test("sanitizeProfile : objectif jusqu'à 50", () => { assert.equal(sanitizeProfile({ g: 25 }).g, 25); assert.equal(sanitizeProfile({ g: 51 }).g, undefined); });

test("défis : profil importé assaini, et un défi déjà verrouillé n'est jamais écrasé", async () => {
  const s = await openStore(new IDBFactory());
  await s.setProfile({ defis: { "2026-12-07": 6 } });
  const f = { app: "mon-carnet-alcool", version: 1, drinks: [], profile: { defis: { "2026-12-07": 1, "2026-11-30": 4, "n'importe quoi": 3, "2026-11-23": -2, "2026-11-16": 500, "2026-11-09": "x" } } };
  await importData(s, JSON.stringify(f));
  assert.deepEqual((await s.getProfile()).defis, { "2026-12-07": 6, "2026-11-30": 4 });
  assert.deepEqual(sanitizeProfile({ defis: [1, 2] }), {});
});
