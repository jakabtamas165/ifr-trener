// Térképalap: árnyékolt domborzat, tavak, városnevek. Minden a készüléken van, net nem kell hozzá.
import { terrainGrid } from './terrain.js'; import { LAKES, TOWNS } from './water.js'; import { D } from './geo.js';
export const TOWN = TOWNS.map(([n, lon, lat, k]) => ({ n, lat, lon, k })); const U = 100, O = { lat: 47, lon: 19.5 }; let img = null, lakes = null;
const COL = [[0, 24, 46, 33], [120, 30, 54, 36], [200, 44, 62, 36], [350, 66, 68, 40], [600, 88, 72, 46], [1000, 112, 88, 62], [2200, 150, 140, 128]];
export function shade(h) { let i = 1; while (i < COL.length - 1 && h > COL[i][0]) i++; const a = COL[i - 1], b = COL[i], q = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * q); }
// Mercator rácsból egyenletes szélességi lépésű kép, hogy a térkép vetületébe egyetlen affin leképezéssel illeszkedjen
export function raster(G) { const { T, W, H, lon0, lon1, latAt, yAt } = G, n = latAt(0), s = latAt(H), out = new Uint8ClampedArray(W * H * 4), LUT = Array.from({ length: 256 }, (_, i) => shade(i * 5));
  for (let r = 0; r < H; r++) { const y = Math.max(1, Math.min(H - 2, Math.floor(yAt(n + (s - n) * (r + 0.5) / H)))) * W; for (let x = 0; x < W; x++) { const q = y + Math.max(1, Math.min(W - 2, x)), l = Math.max(0.55, Math.min(1.6, 1 + (T[q + 1] - T[q - 1] + T[q + W] - T[q - W]) * 0.045)), c = LUT[T[q]], o = (r * W + x) * 4; out[o] = c[0] * l; out[o + 1] = c[1] * l; out[o + 2] = c[2] * l; out[o + 3] = 255; } }
  return { data: out, W, H, n, s, w: lon0, e: lon1 }; }
export function drawBase(g, P) { // P: szélesség-hosszúság → képpont, affin
  const G = terrainGrid(), o = P(O), a = P({ lat: O.lat, lon: O.lon + 1 }), b = P({ lat: O.lat + 1, lon: O.lon }), A = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]];
  if (G && !img) { const R = raster(G), c = document.createElement('canvas'); c.width = R.W; c.height = R.H; c.getContext('2d').putImageData(new ImageData(R.data, R.W, R.H), 0, 0); img = { c, R }; }
  if (img) { const { c, R } = img, x = (R.e - R.w) / R.W, y = (R.s - R.n) / R.H, k = P({ lat: R.n, lon: R.w }); g.save(); g.transform(A[0] * x, A[1] * x, A[2] * y, A[3] * y, k[0], k[1]); g.drawImage(c, 0, 0); g.restore(); }
  if (!lakes) { lakes = new Path2D(); for (const r of LAKES) { let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; const p = [(x / 1e4 - O.lon) * U, (y / 1e4 - O.lat) * U]; i ? lakes.lineTo(...p) : lakes.moveTo(...p); } lakes.closePath(); } }
  g.save(); g.transform(A[0] / U, A[1] / U, A[2] / U, A[3] / U, o[0], o[1]); g.fillStyle = '#1d4a6b'; g.fill(lakes, 'evenodd'); g.restore();
}
