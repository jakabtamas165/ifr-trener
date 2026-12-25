export const D = Math.PI / 180, NM = 1852, FT = 0.3048, KT = NM / 3600;
const a = 6378137, f = 1 / 298.257223563, b = a * (1 - f), e2 = f * (2 - f);
export const n360 = x => ((x % 360) + 360) % 360;
export const n180 = x => n360(x + 180) - 180;
export const clamp = (x, l, h) => Math.max(l, Math.min(h, x));
// Vincenty (WGS-84): távolság méterben, kezdeti valódi irány
export function inv(p, q) {
  const L = (q.lon - p.lon) * D, U1 = Math.atan((1 - f) * Math.tan(p.lat * D)), U2 = Math.atan((1 - f) * Math.tan(q.lat * D));
  const s1 = Math.sin(U1), c1 = Math.cos(U1), s2 = Math.sin(U2), c2 = Math.cos(U2);
  let l = L, sl, cl, ss, cs, sg, sa, ca2, c2m;
  for (let i = 0; i < 50; i++) {
    sl = Math.sin(l); cl = Math.cos(l); ss = Math.hypot(c2 * sl, c1 * s2 - s1 * c2 * cl);
    if (ss < 1e-14) return { d: 0, brg: 0 };
    cs = s1 * s2 + c1 * c2 * cl; sg = Math.atan2(ss, cs); sa = c1 * c2 * sl / ss; ca2 = 1 - sa * sa; c2m = ca2 ? cs - 2 * s1 * s2 / ca2 : 0;
    const C = f / 16 * ca2 * (4 + f * (4 - 3 * ca2)), l0 = l;
    l = L + (1 - C) * f * sa * (sg + C * ss * (c2m + C * cs * (2 * c2m * c2m - 1))); if (Math.abs(l - l0) < 1e-12) break;
  }
  const u2 = ca2 * (a * a - b * b) / (b * b), A = 1 + u2 / 16384 * (4096 + u2 * (-768 + u2 * (320 - 175 * u2))), B = u2 / 1024 * (256 + u2 * (-128 + u2 * (74 - 47 * u2)));
  const ds = B * ss * (c2m + B / 4 * (cs * (2 * c2m * c2m - 1) - B / 6 * c2m * (4 * ss * ss - 3) * (4 * c2m * c2m - 3)));
  return { d: b * A * (sg - ds), brg: n360(Math.atan2(c2 * sl, c1 * s2 - s1 * c2 * cl) / D) };
}
const radii = lat => { const s = Math.sin(lat * D), w = 1 - e2 * s * s; return { M: a * (1 - e2) / w ** 1.5, N: a / Math.sqrt(w) }; };
export function offset(p, brg, d) { const { M, N } = radii(p.lat); return { lat: p.lat + d * Math.cos(brg * D) / M / D, lon: p.lon + d * Math.sin(brg * D) / (N * Math.cos(p.lat * D)) / D }; }
export function xy(o, p) { const { M, N } = radii(o.lat); return [(p.lon - o.lon) * D * N * Math.cos(o.lat * D), (p.lat - o.lat) * D * M]; } // kelet, észak
const R = 6371000;
// A->B vonalhoz képest: xtk (jobbra +), atk az A ponttól
export function track(A, B, P) {
  const ab = inv(A, B), ap = inv(A, P), t = (ap.brg - ab.brg) * D, dr = ap.d / R;
  const x = Math.asin(clamp(Math.sin(dr) * Math.sin(t), -1, 1));
  return { len: ab.d, xtk: x * R, atk: Math.atan2(Math.sin(dr) * Math.cos(t), Math.cos(dr)) * R, crs: P ? (inv(P, B).d > 300 && ab.d > 0 ? n360(ab.brg + (n180(inv(B, A).brg + 180 - ab.brg)) * clamp(ap.d / ab.d, 0, 1)) : n360(inv(B, A).brg + 180)) : ab.brg };
}
export function turnRadius(gsMs) { const w = 3 * D, bank = Math.min(25 * D, Math.atan(gsMs * w / 9.81)); return { r: gsMs * gsMs / (9.81 * Math.tan(Math.max(bank, 0.02))), bank: bank / D }; }
