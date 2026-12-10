// Logique du bilan express : 7 jours, verres déjà au carnet verrouillés, ajouts du bilan.
import { family, units } from "./calc.js";
import { weekDays } from "./week.js";

// start = lundi de la semaine ; les jours après aujourd'hui sont « à venir » et ne prennent pas de verre.
export function createBilan(existing, start, now) {
  const dates = weekDays(start);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7).getTime();
  const dayOf = t => { if (t < dates[0].getTime() || t >= end) return -1; let i = 6; while (i > 0 && t < dates[i].getTime()) i--; return i; };
  const days = dates.map(date => ({ date, future: date.getTime() > today, isToday: date.getTime() === today, locked: [], added: [] }));
  const inWindow = [];
  for (const d of existing) { const i = dayOf(d.t); if (i >= 0) { days[i].locked.push(d); inWindow.push(d); } }
  const taken = new Set(existing.map(d => d.id));
  let seq = 0;
  const newId = t => { let id; do { id = "b" + t + "-" + (seq++) + Math.random().toString(36).slice(2, 6); } while (taken.has(id)); taken.add(id); return id; };

  const toDrink = (spec, i, nowT) => {
    let t;
    if (days[i].isToday) t = nowT;
    else { const x = new Date(days[i].date); x.setHours(20, 0, 0, 0); t = x.getTime(); }
    return { t, n: spec.n, fam: family(spec), ml: spec.ml, deg: spec.deg, sucre: spec.sucre, u: units(spec.ml, spec.deg) };
  };

  return {
    days,
    add(i, spec) { if (days[i].future) return; days[i].added.push({ n: spec.n, fam: family(spec), ml: spec.ml, deg: spec.deg, sucre: spec.sucre }); },
    remove(i, spec) { const a = days[i].added; const k = a.map(x => x.n).lastIndexOf(spec.n); if (k >= 0) a.splice(k, 1); },
    count(i) { return days[i].locked.length + days[i].added.length; },
    newDrinks(nowDate) {
      const nowT = nowDate.getTime(), out = [];
      days.forEach((d, i) => d.added.forEach(spec => { const x = toDrink(spec, i, nowT); out.push({ id: newId(x.t), ...x }); }));
      return out;
    },
    allDrinks(nowDate) {
      const nowT = nowDate.getTime(), out = [...inWindow];
      days.forEach((d, i) => d.added.forEach(spec => out.push({ id: "tmp", ...toDrink(spec, i, nowT) })));
      return out;
    }
  };
}
