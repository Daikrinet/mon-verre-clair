// Saisie d'un verre : moments de la journée, heure, favoris, et repérage des moments où l'on boit.
import { beer, family, units } from "./calc.js";

export const MOMENTS = [
  { k: "midi", label: "Midi", h: 12, m: 30, phrase: "le midi ou en journée" },
  { k: "apero", label: "Apéro", h: 18, m: 30, phrase: "à l'apéro" },
  { k: "repas", label: "Repas du soir", h: 20, m: 30, phrase: "pendant le repas du soir" },
  { k: "soiree", label: "Soirée", h: 22, m: 30, phrase: "en soirée" },
  { k: "nuit", label: "Nuit", h: 23, m: 45, phrase: "la nuit" }
];
const BY = Object.fromEntries(MOMENTS.map(x => [x.k, x]));

// Moment saisi pour un jour passé, sinon déduit de l'heure (5 h-16 h midi, 16 h-19 h 30 apéro, 19 h 30-22 h repas, 22 h-minuit soirée, minuit-5 h nuit).
export function momentOf(d) {
  if (d.m && BY[d.m]) return d.m;
  const x = new Date(d.t), h = x.getHours() + x.getMinutes() / 60;
  return h < 5 ? "nuit" : h < 16 ? "midi" : h < 19.5 ? "apero" : h < 22 ? "repas" : "soiree";
}
export const momentLabel = k => BY[k]?.label ?? "";

// Horodatage d'un verre : day = le jour choisi, when = { time: "HH:MM" } ou { moment: k }. Jamais dans le futur.
export function drinkTime(day, now, when) {
  const x = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  if (when.moment && BY[when.moment]) x.setHours(BY[when.moment].h, BY[when.moment].m);
  else if (/^\d{1,2}:\d{2}$/.test(when.time || "")) { const [h, m] = when.time.split(":").map(Number); x.setHours(h, m); }
  else return now.getTime();
  return Math.min(x.getTime(), now.getTime());
}

export const favKey = s => `${s.n}|${s.ml}|${s.deg}`;
export const isFav = (favs, s) => favs.some(f => favKey(f) === favKey(s));
export function toggleFav(favs, s) {
  if (isFav(favs, s)) return favs.filter(f => favKey(f) !== favKey(s));
  return [...favs, { n: s.n, fam: family(s), ml: s.ml, deg: s.deg, sucre: s.sucre }];
}
// Favoris enregistrés ; à défaut, la « bière habituelle » de l'ancienne version devient le premier favori.
export function initialFavs(profile) {
  if (Array.isArray(profile.favs)) return profile.favs;
  if (profile.beer?.tier && profile.beer?.size) { const b = beer(profile.beer.tier, profile.beer.size, profile.beer.deg); return toggleFav([], b); }
  return [];
}

// Où se concentrent les verres des 4 dernières semaines ? Rien d'affiché sous 15 verres : trop peu pour une tendance.
export function momentsInsight(drinks, now, days = 28, min = 15) {
  const from = now.getTime() - days * 864e5;
  const recent = drinks.filter(d => d.t >= from && d.t <= now.getTime());
  const u = d => Number.isFinite(d.u) ? d.u : units(d.ml, d.deg);
  const total = recent.reduce((s, d) => s + u(d), 0);
  if (total < min) return { ready: false, total, need: min };
  const by = Object.fromEntries(MOMENTS.map(x => [x.k, 0]));
  for (const d of recent) by[momentOf(d)] += u(d);
  const top = MOMENTS.map(x => x.k).reduce((a, b) => by[b] > by[a] ? b : a);
  const wd = Array(7).fill(0);
  for (const d of recent) if (momentOf(d) === top) wd[new Date(d.t).getDay()] += u(d);
  const di = wd.indexOf(Math.max(...wd));
  const day = new Date(2026, 0, 4 + di).toLocaleDateString("fr-FR", { weekday: "long" }); // 4 janv. 2026 = dimanche
  const pct = Math.round(by[top] / total * 100);
  return {
    ready: true, total, top, pct, day,
    shares: MOMENTS.map(x => ({ k: x.k, label: x.label, pct: Math.round(by[x.k] / total * 100) })),
    text: `${pct} % de tes verres sont pris ${BY[top].phrase}, surtout le ${day}.`
  };
}

// Accueil : pourquoi on est là, et l'objectif suggéré qui va avec.
export const REASONS = [
  { k: "curiosite", label: "Par curiosité", sub: "Juste pour voir. Promis, ça reste entre nous.", goal: 10 },
  { k: "point", label: "Faire le point", sub: "Savoir où j'en suis, chiffres à l'appui.", goal: 10 },
  { k: "reduire", label: "Lever le pied", sub: "Boire un peu moins, sans tout chambouler.", goal: 7 },
  { k: "defi", label: "Relever un défi", sub: "Mois sans alcool, pari entre potes…", goal: 0 }
];
export const suggestedGoal = k => REASONS.find(r => r.k === k)?.goal ?? 10;
export function goalComment(g) {
  if (g > 10) return "Le repère santé est de 10 verres par semaine. Ici, c'est toi qui fixes le cap.";
  if (g === 10) return "Le repère santé officiel. Solide comme base.";
  if (g >= 7) return "Un bel équilibre : tu gardes l'apéro, tu laisses tomber le superflu.";
  if (g >= 3) return "Ambitieux. Ton foie t'envoie déjà des cœurs.";
  if (g >= 1) return "Presque rien. Chaque verre va devenir un vrai choix.";
  return "Zéro. Le grand défi ! On sera là pour compter… les jours sans.";
}
