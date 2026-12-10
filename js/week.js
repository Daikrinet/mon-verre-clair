// Statistiques sur les 7 derniers jours (aujourd'hui inclus) et messages de comparaison.
import { kcal as kcalOf, price, units } from "./calc.js";

const EPS = 1e-9;
const r1 = x => Math.round(x * 10) / 10;

export function last7Days(now) {
  const out = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); out.push(d); }
  return out;
}

export function weekStats(drinks, now, prices) {
  const days = last7Days(now);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  const raw = [0, 0, 0, 0, 0, 0, 0];
  let kcal = 0, euros = 0;
  for (const d of drinks) {
    if (d.t < days[0].getTime() || d.t >= end) continue;
    let i = 6; while (i > 0 && d.t < days[i].getTime()) i--;
    raw[i] += Number.isFinite(d.u) ? d.u : units(d.ml, d.deg);
    kcal += kcalOf(d); euros += price(d, prices);
  }
  const sum = raw.reduce((a, b) => a + b, 0);
  const daysOver2 = raw.filter(x => x > 2 + EPS).length;
  const daysZero = raw.filter(x => x < EPS).length;
  return {
    total: Math.round(sum), totalExact: r1(sum), perDay: raw.map(r1),
    kcal: Math.round(kcal), croissants: Math.round(kcal / 250),
    eurosYear: Math.round(euros * 52 / 100) * 100,
    daysOver2, daysZero,
    exceeds: sum > 10 + EPS || daysOver2 > 0 || daysZero === 0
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

export function resultPhrase(s) {
  if (s.totalExact === 0) return "Aucun verre cette semaine. Chapeau !";
  return s.exceeds ? "Pas de panique, on regarde ça ensemble." : "Belle semaine, tu restes dans les repères.";
}
// Nombre de points sur 10 qui représentent les personnes au-dessus des repères (SPF 2024 : 22 %, H 30 %, F 15 %).
export const dotsOver = sex => sex === "h" ? 3 : 2;
