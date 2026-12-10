// Calculs purs : verres standards, calories, prix, bières par paliers, alcoolémie estimée.
export const H = 3.6e6, DAY = 864e5;

export const units = (ml, deg) => ml * deg / 100 * 0.8 / 10;

export const SUCRE = { biere: 0.12, vin: 0.125, fort: 0, cocktail: 0.77 };
export const FAMILIES = ["biere", "vin", "fort", "cocktail"];
export const FAMILY_LABEL = { biere: "Bière", vin: "Vin", fort: "Alcool fort", cocktail: "Cocktail" };

const cl = ml => (ml / 10).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " cl";
const pct = d => d.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " %";
const mkPreset = (n, fam, ml, deg, sucre) => ({ n, fam, ml, deg, sucre, s: cl(ml) + " · " + pct(deg) });

export const PRESETS = [
  mkPreset("Vin rouge", "vin", 125, 13, 0.125),
  mkPreset("Vin rosé", "vin", 125, 12.5, 0.125),
  mkPreset("Vin blanc", "vin", 125, 12, 0.125),
  mkPreset("Champagne ou crémant", "vin", 100, 12, 0.125),
  mkPreset("Kir", "vin", 120, 11.5, 0.3),
  mkPreset("Cidre", "biere", 250, 4.5, 0.2),
  mkPreset("Whisky", "fort", 40, 40, 0),
  mkPreset("Pastis / Ricard", "fort", 20, 45, 0),
  mkPreset("Rhum", "fort", 40, 40, 0),
  mkPreset("Ti-punch", "fort", 60, 33, 0.5),
  mkPreset("Vodka", "fort", 40, 40, 0),
  mkPreset("Digestif (cognac, calvados)", "fort", 30, 40, 0),
  mkPreset("Liqueur ou crème", "fort", 40, 25, 1.2),
  mkPreset("Apéritif (porto, vermouth)", "fort", 70, 17, 0.5),
  mkPreset("Spritz", "cocktail", 180, 9, 0.35),
  mkPreset("Gin tonic", "cocktail", 200, 8, 0.27),
  mkPreset("Mojito", "cocktail", 250, 6.4, 0.5)
];

export const BEER_TIERS = {
  legere: { label: "Légère", window: "jusqu'à 5,5 %", examples: "blonde classique, blanche", deg: 5, sucre: 0.12 },
  moyenne: { label: "Moyenne", window: "5,5 à 7,5 %", examples: "IPA, ambrée, saison", deg: 6.5, sucre: 0.12 },
  forte: { label: "Forte", window: "plus de 7,5 %", examples: "triple, abbaye, impériale", deg: 9, sucre: 0.15 }
};
export const BEER_SIZES = {
  demi: { label: "demi", ml: 250 },
  bouteille: { label: "bouteille", ml: 330 },
  pinte: { label: "pinte", ml: 500 }
};

export function beer(tier, size, exactDeg) {
  const t = BEER_TIERS[tier] || BEER_TIERS.legere, z = BEER_SIZES[size] || BEER_SIZES.demi;
  const deg = Number.isFinite(exactDeg) && exactDeg > 0 ? exactDeg : t.deg;
  return { n: "Bière " + t.label.toLowerCase() + " · " + z.label + " " + cl(z.ml), fam: "biere", ml: z.ml, deg, sucre: t.sucre };
}

export const BILAN_DRINKS = { vin: "Vin rouge", fort: "Whisky", cocktail: "Spritz" };

const OLD_NAMES = {
  "Bière": "biere", "Pinte de bière": "biere", "Bière forte": "biere", "Cidre": "biere",
  "Verre de vin": "vin", "Pastis": "fort", "Coupe de champagne": "vin", "Apéritif": "fort", "Alcool fort": "fort"
};

export function family(d) {
  if (FAMILIES.includes(d.fam)) return d.fam;
  const p = PRESETS.find(x => x.n === d.n);
  if (p) return p.fam;
  if (OLD_NAMES[d.n]) return OLD_NAMES[d.n];
  if (d.deg < 8) return "biere";
  if (d.deg <= 16) return "vin";
  return "fort";
}

export function kcal(d) {
  const sucre = Number.isFinite(d.sucre) ? d.sucre : SUCRE[family(d)];
  return d.ml * d.deg / 100 * 0.8 * 7 + d.ml * sucre;
}

export const DEFAULT_PRICES = { biere: 3, vin: 3, fort: 4, cocktail: 8 };
const REF_ML = { biere: 250, vin: 125, fort: 40, cocktail: 180 };

export function price(d, prices) {
  const f = family(d), p = { ...DEFAULT_PRICES, ...(prices || {}) };
  return p[f] * d.ml / REF_ML[f];
}

// Repris de la V1 : Widmark, élimination linéaire prudente.
export function bac(drinks, profile, now) {
  // Sexe non renseigné : coefficient 0,6, le plus prudent (alcoolémie estimée plus haute).
  if (!profile || !profile.w) return null;
  const r = profile.s === "h" ? 0.7 : 0.6, beta = 0.10;
  const ds = drinks.filter(x => x.t > now - DAY && x.t <= now).sort((a, b) => a.t - b.t);
  let c = 0, last = null;
  for (const d of ds) { if (last !== null) c = Math.max(0, c - beta * (d.t - last) / H); c += d.u * 10 / (profile.w * r); last = d.t; }
  if (last !== null) c = Math.max(0, c - beta * (now - last) / H);
  return { c, beta };
}
