// Napi légtérfelhasználási terv (HungaroControl AIS). A nyilvános oldal táblázatát olvassuk, mert külön adatkimenet nincs.
// Alapelv: ami hiányzik vagy nem olvasható, arról sosem állítjuk, hogy nem aktív.
import { ASP } from './asp.js'; import { BORDER } from './airspace.js'; import { dms } from './dms.js'; import { inv, offset } from './geo.js';
export const AUP_URL = 'https://ais.hungarocontrol.hu/legterfelhasznalasi-terv';
const text = h => h.replace(/<br[^>]*>/g, '\n').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0*39;/g, "'").replace(/&quot;/g, '"').replace(/&[lg]t;/g, ' ').replace(/[ \t\r]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
const T = /^\d\d:\d\d$/, lim = s => { const m = s.match(/^FL ?(\d+)$/); return m ? 'FL ' + m[1] : s.replace(/ ?feet$/i, ' FT'); };
export function parseAup(html) {
  const at = [...html.matchAll(/terkep\?date=(\d{4}-\d\d-\d\d)/g)], days = {};
  at.forEach((m, i) => { if (days[m[1]]) return; const part = html.slice(m.index, i + 1 < at.length ? at[i + 1].index : undefined), d = { a: [], x: [], bad: 0 }; let heads = 0;
    for (const [, r] of part.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      if (/scope="col"/.test(r)) { heads++; continue; } const c = [...r.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g)].map(x => text(x[1])); if (!/\d/.test(c.join('')) || /^NIL$/i.test(c[0])) continue; // üres sor vagy alcím
      if (c.length === 6 && T.test(c[4]) && T.test(c[5])) d.a.push({ id: c[0], lo: lim(c[2]), hi: lim(c[3]), from: c[4], to: c[5] });
      else if (c.length === 4 && T.test(c[2]) && T.test(c[3])) d.a.push({ id: c[0], lim: c[1], from: c[2], to: c[3] });
      else if (c.length === 7 && T.test(c[4]) && T.test(c[5])) { const p = [], nm = []; let r = 0; for (const l of c[1].split('\n')) { const q = l.match(/^(\d{6})N (\d{7})E$/); if (q) p.push([+dms(q[1]).toFixed(5), +dms(q[2]).toFixed(5)]); else if (/^(Országhatár|State border)$/i.test(l)) p.push(0); else { const k = l.match(/^r ?= ?(\d+) ?m$/i); k ? r = +k[1] : nm.push(l); } } const ok = r ? p.length === 1 : p.filter(Boolean).length >= 3; if (!ok) d.bad++; d.x.push({ n: nm.join(' ').replace(/ \.$/, '').replace(/^\((.*)\)$/, '$1').replace(/ +/g, ' ') || c[0], p, r, lo: lim(c[2]), hi: lim(c[3]), from: c[4], to: c[5] }); }
      else if (c.filter(Boolean).length > 1) d.bad++;
    }
    if (heads >= 3) days[m[1]] = d; // hiányos vagy átalakított oldalból nem lesz terv
  });
  return days;
}
const mins = s => +s.slice(0, 2) * 60 + +s.slice(3), key = s => s.toUpperCase().replace(/\s+/g, ''), MIL = { LHKE: 'KECSKEMET', LHSN: 'SZOLNOK', LHPA: 'PAPA' };
const norm = s => { const k = key(s); return MIL[k.slice(0, 4)] && /^M(CTR|TMA)/.test(k.slice(4)) ? MIL[k.slice(0, 4)] + k.slice(4) : /^(TRA|D|R)\d/.test(k) ? 'LH' + k : k; };
const P = ([lat, lon]) => ({ lat, lon }), N = BORDER.length - 1;
function ring(p) { // két pont között az államhatár rövidebb oldalán
  const near = q => { let b = 0, d = Infinity; for (let i = 0; i < N; i++) { const x = inv(P(q), P(BORDER[i])).d; if (x < d) { d = x; b = i; } } return b; }, walk = (a, b, s) => { const o = []; let l = 0; for (let i = a, n = 0; n <= N; n++, i = (i + s + N) % N) { o.push(P(BORDER[i])); if (i === b) break; l += inv(P(BORDER[i]), P(BORDER[(i + s + N) % N])).d; } return { o, l }; };
  const out = []; p.forEach((q, i) => { if (q) return out.push(P(q)); const a = p[i - 1], b = p[(i + 1) % p.length]; if (!a || !b) return; const x = near(a), y = near(b), f = walk(x, y, 1), g = walk(x, y, -1); out.push(...(f.l < g.l ? f : g).o); }); return out;
}
const num = s => s === 'GND' ? 0 : /^FL/.test(s) ? parseInt(s.slice(2)) * 100 : / m$/.test(s) ? Math.round(parseInt(s) * 3.28) : parseInt(s);
export const adhoc = [];
let made = null;
// d: egy nap terve vagy null, min: most hányadik perc UTC, vagy null, ha az egész nap érdekel
export function applyPlan(d, min) {
  const on = z => min == null || min >= mins(z.from) && min <= mins(z.to), by = {}; for (const a of ASP) { a.pl = null; a.act = false; by[key(a.short)] = a; }
  const other = []; let n = 0; for (const z of d ? d.a : []) { const a = by[norm(z.id)]; if (!a) { other.push(z); continue; } (a.pl = a.pl || []).push(z); if (on(z)) a.act = true; n++; }
  if (made !== d) { made = d; adhoc.length = 0; for (const z of d ? d.x : []) { const q = z.r && z.p.length === 1 ? Array.from({ length: 36 }, (_, i) => offset(P(z.p[0]), i * 10, z.r)) : ring(z.p); if (q.length < 3) continue; const m = { lat: q.reduce((s, v) => s + v.lat, 0) / q.length, lon: q.reduce((s, v) => s + v.lon, 0) / q.length }; adhoc.push({ n: z.n, k: 'X', c: '', polys: [q], mid: m, rad: Math.max(...q.map(v => inv(m, v).d)), short: z.n.split(' (')[0], hi: z.hi, lo: z.lo, lim: [z.hi, z.lo].map(s => s.replace(' FT', '').replace('FL ', 'FL')).join('/'), l0: num(z.lo), h0: num(z.hi), pl: [z] }); } }
  for (const a of adhoc) a.act = a.pl.some(on); return { n, other };
}
export const COVERED = ['MCTR', 'MTMA', 'TRA', 'D', 'X']; // a terv ezekről a légterekről szól
export const utcDay = (off = 0, t = Date.now()) => new Date(t + off * 864e5).toISOString().slice(0, 10);
