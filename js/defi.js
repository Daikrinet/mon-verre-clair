// « Prêt pour un petit défi ? » : la personne prévoit son nombre de verres en début de semaine,
// avant d'en noter un. Le chiffre est ensuite verrouillé ; on le compare à la réalité en fin de semaine.
const pad = n => String(n).padStart(2, "0");
export const defiKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const DEFI_MAX = 99;
export const validDefiKey = k => typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k);
export const validDefiValue = v => Number.isInteger(v) && v >= 0 && v <= DEFI_MAX;

// start : lundi de la semaine en cours. Proposé tant qu'aucun verre n'est noté cette semaine,
// et seulement une fois qu'un premier verre existe (sinon on ajouterait une ligne à « Des verres oubliés ? »).
export function canPropose({ drinks, start, defis }) {
  if (!drinks.length || defis[defiKey(start)] !== undefined) return false;
  return !drinks.some(d => d.t >= start.getTime());
}

// Verrouillé : un chiffre déjà enregistré ne se modifie plus.
export function withDefi(defis, k, n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v) || defis[k] !== undefined) return defis;
  return { ...defis, [k]: Math.max(0, Math.min(DEFI_MAX, v)) };
}

export function defiPhase(defis, start, now) {
  if (defis[defiKey(start)] === undefined) return "none";
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7).getTime();
  return now.getTime() >= end ? "done" : "running";
}

const verre = n => n + (n >= 2 ? " verres" : " verre");
// Neutre dans les deux sens : ni bravo ni reproche.
export function defiPhrase(guess, total) {
  if (total === 0) return "0 verre noté sur cette semaine.";
  const gap = total - guess;
  if (gap === 0) return "Pile sur ton chiffre.";
  const n = Math.abs(gap);
  return gap > 0
    ? `Un écart de ${verre(n)}. Prévoir une semaine est difficile : un apéro, un repas, et ça s'additionne.`
    : `Un écart de ${verre(n)}, dans l'autre sens. Prévoir une semaine, ce n'est pas simple.`;
}
