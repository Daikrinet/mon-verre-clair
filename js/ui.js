// Petites briques d'affichage, sans état.
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fmt = n => (Math.round(n * 10) / 10).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
export const plural = (n, w) => fmt(n) + " " + w + (n >= 2 ? "s" : "");
export const int = n => Math.round(n).toLocaleString("fr-FR");
export const icon = fam => `<svg aria-hidden="true"><use href="#i-${fam}"/></svg>`;
export const hm = t => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
export const dayShort = d => d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "");
export const dayLong = d => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
export const key = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
export const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const monday = d => { const x = sod(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export function glassSVG(f, over, i) {
  const fillH = 48 * f;
  return `<svg viewBox="0 0 40 64" aria-hidden="true"><defs><clipPath id="g${i}"><path d="M5 6 L35 6 L31 60 Q30 62 28 62 L12 62 Q10 62 9 60 Z"/></clipPath></defs>
  <g clip-path="url(#g${i})"><rect width="40" height="64" fill="#fff"/><rect y="${62 - fillH}" width="40" height="${fillH}" fill="${over ? "#ff7a59" : "#2f9e74"}"/></g>
  <path d="M5 6 L35 6 L31 60 Q30 62 28 62 L12 62 Q10 62 9 60 Z" fill="none" stroke="#3a2a2a" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
}

export const bigGlass = level => `<svg viewBox="0 0 64 76" aria-hidden="true"><path d="M14 6h36l-5 62a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4z" fill="#fff"/>
<clipPath id="bgc"><path d="M14 6h36l-5 62a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4z"/></clipPath>
<g clip-path="url(#bgc)"><rect class="liq" x="0" y="${76 - 70 * level}" width="64" height="${70 * level}" fill="#ffb38a"/></g>
<path d="M14 6h36l-5 62a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4z" fill="none" stroke="#3a2a2a" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
export const dayEnd = d => { const x = sod(d); return new Date(x.getFullYear(), x.getMonth(), x.getDate() + 1); };
