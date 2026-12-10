// Statistiques d'une semaine calendaire (lundi au dimanche) et messages de comparaison.
import { kcal as kcalOf, units } from "./calc.js";

const EPS = 1e-9;
const r1 = x => Math.round(x * 10) / 10;

export function weekDays(start) {
  return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}
const mondayOf = d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
// Semaine proposée par défaut : la semaine en cours, sauf le lundi où l'on fait le point de la semaine écoulée.
export function defaultWeekStart(now) {
  const m = mondayOf(now);
  return now.getDay() === 1 ? new Date(m.getFullYear(), m.getMonth(), m.getDate() - 7) : m;
}

// since : premier jour d'utilisation ; les jours d'avant ne comptent pas comme « sans alcool ».
export function weekStats(drinks, start, now, since) {
  const days = weekDays(start);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  const weekEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7).getTime();
  const end = Math.min(tomorrow, weekEnd);
  const elapsed = days.filter(d => d.getTime() < end).length;
  const raw = [0, 0, 0, 0, 0, 0, 0];
  let kcal = 0;
  for (const d of drinks) {
    if (d.t < days[0].getTime() || d.t >= end) continue;
    let i = 6; while (i > 0 && d.t < days[i].getTime()) i--;
    raw[i] += Number.isFinite(d.u) ? d.u : units(d.ml, d.deg);
    kcal += kcalOf(d);
  }
  const from = since ? new Date(since.getFullYear(), since.getMonth(), since.getDate()).getTime() : -Infinity;
  const idx = [...Array(elapsed).keys()].filter(i => days[i].getTime() >= from);
  const counted = idx.length;
  const past = idx.map(i => raw[i]);
  const sum = raw.reduce((a, b) => a + b, 0);
  const daysOver2 = past.filter(x => x > 2 + EPS).length;
  const daysZero = past.filter(x => x < EPS).length;
  return {
    total: Math.round(sum), totalExact: r1(sum), perDay: raw.map(r1), elapsed,
    kcal: Math.round(kcal), croissants: Math.round(kcal / 250),
    counted,
    daysOver2, daysZero,
    exceeds: sum > 10 + EPS || daysOver2 > 0 || (counted === 7 && daysZero === 0)
  };
}

const TXT = {
  over: {
    "": "Tu fais partie des 22 % d'adultes qui dépassent les repères. Près de 8 sur 10 restent en dessous.",
    h: "Tu fais partie des 30 % d'hommes qui dépassent les repères. 7 sur 10 restent en dessous.",
    f: "Tu fais partie des 15 % de femmes qui dépassent les repères. Plus de 8 sur 10 restent en dessous."
  },
  under: {
    "": "Comme près de 8 adultes sur 10, tu restes sous les repères.",
    h: "Comme 7 hommes sur 10, tu restes sous les repères.",
    f: "Comme plus de 8 femmes sur 10, tu restes sous les repères."
  }
};
export function comparisonText(exceeds, sex) {
  const k = sex === "h" || sex === "f" ? sex : "";
  return TXT[exceeds ? "over" : "under"][k];
}

// tracked : l'appli a déjà au moins un verre noté ; sinon « Chapeau » sonnerait faux (rien n'a encore été saisi).
export function resultPhrase(s, tracked = true) {
  if (s.totalExact === 0 && !tracked) return "Rien de noté pour l'instant.";
  if (s.totalExact === 0) return "Aucun verre cette semaine. Chapeau !";
  return s.exceeds ? "Pas de panique, on regarde ça ensemble." : "Belle semaine, tu restes dans les repères.";
}
// Nombre de points sur 10 qui représentent les personnes au-dessus des repères (SPF 2024 : 22 %, H 30 %, F 15 %).
export const dotsOver = sex => sex === "h" ? 3 : 2;
