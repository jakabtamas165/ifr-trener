import { inv, offset, NM, FT, D } from './geo.js';
// Domborzat: 4×4 képpontos maximum a Terrarium Z10 csempékből, 5 m-es lépcsők (felfelé kerekítve). Épület és antenna NINCS benne.
const ROWS = 960, COLS = 1344, X0 = 557, Y0 = 352, N = 1024; let T = null;
export const setTerrain = b => { T = b; };
export const terrainGrid = () => T && { T, W: COLS, H: ROWS, lon0: X0 / N * 360 - 180, lon1: (X0 + COLS / 64) / N * 360 - 180, latAt: y => Math.atan(Math.sinh(Math.PI * (1 - 2 * (Y0 + y / 64) / N))) / D, yAt: lat => ((1 - Math.asinh(Math.tan(lat * D)) / Math.PI) / 2 * N - Y0) * 64 };
export const hasTerrain = () => !!T;
export function elevFt(p) { if (!T) return null; const x = Math.floor(((p.lon + 180) / 360 * N - X0) * 64), y = Math.floor(((1 - Math.asinh(Math.tan(p.lat * D)) / Math.PI) / 2 * N - Y0) * 64); return x < 0 || y < 0 || x >= COLS || y >= ROWS ? null : T[y * COLS + x] * 5 / FT; }
// A legkisebb domborzati tartalék a szakaszok mentén, ±0,5 NM sávban. A MAPt-nál a siklópályát nézzük a DA-ig.
export function clearance(ap, legs) {
  if (!T) return null; let best = null; const see = (q, alt, id) => { for (const s of [0, 300, -300, 600, -600, 900, -900]) { const e = elevFt(s ? offset(q.p, q.b + 90, s) : q.p); if (e != null && (!best || alt - e < best.ft)) best = { ft: Math.round(alt - e), id }; } };
  for (let i = 1; i < legs.length; i++) { const a = legs[i - 1], b = legs[i]; if (b.seg === 'MISSED') break; const g = inv(a, b); for (let d = 0; d <= g.d; d += 400) { const p = offset(a, g.brg, d); if (b.role === 'MAPt') { const alt = ap.fas.elev + ap.fas.tch + (g.d - d) * Math.tan(ap.fas.gpa * D) / FT; if (alt < ap.fas.elev + (ap.dh ?? 400)) break; see({ p, b: g.brg }, Math.min(alt, a.lo), b.id); } else see({ p, b: g.brg }, b.lo, b.id); } }
  return best;
}
