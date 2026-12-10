import { units, BEER_TIERS, BEER_SIZES, FAMILIES } from "./calc.js";
import { validDefiKey, validDefiValue } from "./defi.js";
// Stockage local : IndexedDB si possible, sinon mémoire. Sauvegarde et restauration par fichier JSON.
const DB = "carnet", VERSION = 1;
const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });

function memoryStore() {
  const drinks = new Map(); let profile = {};
  return {
    persistent: false,
    async allDrinks() { return [...drinks.values()].map(d => ({ ...d })); },
    async addDrinks(list) { for (const d of list) drinks.set(d.id, { ...d }); },
    async removeDrink(id) { drinks.delete(id); },
    async getProfile() { return { ...profile }; },
    async setProfile(p) { profile = { ...p }; }
  };
}

function idbStore(db) {
  const tx = (store, mode) => db.transaction(store, mode).objectStore(store);
  const done = t => new Promise((ok, ko) => { t.oncomplete = () => ok(); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); });
  return {
    persistent: true,
    allDrinks: () => req(tx("drinks", "readonly").getAll()),
    async addDrinks(list) { const t = db.transaction("drinks", "readwrite"); const s = t.objectStore("drinks"); for (const d of list) s.put(d); await done(t); },
    async removeDrink(id) { const t = db.transaction("drinks", "readwrite"); t.objectStore("drinks").delete(id); await done(t); },
    async getProfile() { const r = await req(tx("settings", "readonly").get("profile")); return r ? r.value : {}; },
    async setProfile(p) { const t = db.transaction("settings", "readwrite"); t.objectStore("settings").put({ key: "profile", value: p }); await done(t); }
  };
}

export async function openStore(idb = globalThis.indexedDB) {
  if (!idb) return memoryStore();
  try {
    const r = idb.open(DB, VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("drinks")) db.createObjectStore("drinks", { keyPath: "id" });
      if (!db.objectStoreNames.contains("settings")) db.createObjectStore("settings", { keyPath: "key" });
    };
    return idbStore(await req(r));
  } catch (e) {
    return memoryStore();
  }
}

export async function requestPersist() {
  try { return !!(await globalThis.navigator?.storage?.persist?.()); } catch (e) { return false; }
}

const APP = "mon-carnet-alcool";
export async function exportData(store) {
  return JSON.stringify({ app: APP, version: 1, exportedAt: new Date().toISOString(), drinks: await store.allDrinks(), profile: await store.getProfile() });
}

const validDrink = d => d && typeof d.id === "string" && Number.isFinite(d.t) && typeof d.n === "string" && Number.isFinite(d.ml) && Number.isFinite(d.deg);

export async function importData(store, text) {
  let j;
  try { j = JSON.parse(text); } catch (e) { throw new Error("Fichier non reconnu"); }
  if (!j || j.app !== APP || !Array.isArray(j.drinks) || !j.drinks.every(validDrink)) throw new Error("Fichier non reconnu");
  const have = new Set((await store.allDrinks()).map(d => d.id));
  const fresh = j.drinks.filter(d => !have.has(d.id)).map(d => ({ ...d, u: Number.isFinite(d.u) ? d.u : units(d.ml, d.deg) }));
  await store.addDrinks(fresh);
  const clean = sanitizeProfile(j.profile), cur = await store.getProfile();
  if (clean.defis) clean.defis = { ...clean.defis, ...(cur.defis || {}) }; // un défi déjà verrouillé n'est jamais écrasé
  if (Object.keys(clean).length) await store.setProfile({ ...cur, ...clean });
  return { added: fresh.length };
}

// Ne garde que les champs connus, avec des valeurs sûres (le profil d'un fichier importé n'est pas fiable).
export function sanitizeProfile(p) {
  const out = {};
  if (!p || typeof p !== "object") return out;
  const num = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
  if (p.s === "h" || p.s === "f" || p.s === "") out.s = p.s;
  if (num(p.w, 30, 250)) out.w = p.w;
  if (p.p === "0" || p.p === "1" || p.p === "n") out.p = p.p;
  if (num(p.g, 0, 50)) out.g = p.g;
  if (p.beer && typeof p.beer === "object") { const b = { tier: BEER_TIERS[p.beer.tier] ? p.beer.tier : "legere", size: BEER_SIZES[p.beer.size] ? p.beer.size : "demi" }; if (num(p.beer.deg, 0.5, 20)) b.deg = p.beer.deg; out.beer = b; }
  if (typeof p.big === "boolean") out.big = p.big;
  if (typeof p.hideInstall === "boolean") out.hideInstall = p.hideInstall;
  if (["curiosite", "point", "reduire", "defi"].includes(p.why)) out.why = p.why;
  if (typeof p.onboarded === "boolean") out.onboarded = p.onboarded;
  if (typeof p.since === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.since)) out.since = p.since;
  if (p.defis && typeof p.defis === "object" && !Array.isArray(p.defis)) {
    const d = {}; for (const [k, v] of Object.entries(p.defis).slice(0, 400)) if (validDefiKey(k) && validDefiValue(v)) d[k] = v;
    if (Object.keys(d).length) out.defis = d;
  }
  if (Array.isArray(p.favs)) out.favs = p.favs.filter(f => f && typeof f.n === "string" && f.n.length <= 40 && num(f.ml, 1, 2000) && num(f.deg, 0.1, 80))
    .slice(0, 30).map(f => ({ n: f.n, fam: FAMILIES.includes(f.fam) ? f.fam : undefined, ml: f.ml, deg: f.deg, sucre: num(f.sucre, 0, 2) ? f.sucre : undefined }));
  return out;
}
