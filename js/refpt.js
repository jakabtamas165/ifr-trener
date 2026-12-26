import { inv, n180, D } from './geo.js';
// Küszöb referenciapont: beírt koordináta, vagy a küszöbön állva, GPS-ből átlagolva felvett pont.
export function parseCoord(s) {
  s = String(s).trim().toUpperCase().replace(/[°º′'″"”’]/g, ' ').replace(/\s+/g, ' '); let m = s.match(/^(-?\d{1,2}[.,]\d+)\s*[;, ]\s*(-?\d{1,3}[.,]\d+)$/); const f = x => +x.replace(',', '.'), ok = (a, b) => a >= 45 && a <= 49.5 && b >= 15.5 && b <= 23.5 ? { lat: a, lon: b } : null; if (m) return ok(f(m[1]), f(m[2]));
  const h = s.match(/[NESW]/g); if (!h || h.join('') !== 'NE') return null; const q = s.split(/[NE]/).map(x => x.trim().replace(/^[,;]|[,;]$/g, '').trim()).filter(Boolean); if (q.length !== 2) return null;
  const one = (t, n) => { t = t.replace(',', '.'); let p = t.split(' ').map(Number); if (p.length === 1 && /^\d+(\.\d+)?$/.test(t) && t.split('.')[0].length >= n + 2) { const i = t.split('.')[0], fr = t.includes('.') ? '.' + t.split('.')[1] : ''; p = i.length >= n + 4 ? [+i.slice(0, -4), +i.slice(-4, -2), +(i.slice(-2) + fr)] : [+i.slice(0, -2), +(i.slice(-2) + fr)]; } if (p.some(v => !Number.isFinite(v)) || p.length > 3 || p[1] >= 60 || p[2] >= 60) return NaN; return p[0] + (p[1] || 0) / 60 + (p[2] || 0) / 3600; };
  return ok(one(q[0], 2), one(q[1], 2));
}
// A mező a saját küszöbökkel. Ha mindkét vég saját, az irány is a két pontból jön.
export function withRefs(f, refs) {
  if (!refs || !Object.keys(refs).length) return f; const rw = f.rw.map(r => { const x = refs[r[0]]; return x ? [r[0], r[1], r[2], r[3], r[4], x.lat, x.lon, x.elev] : [...r]; });
  for (let i = 0; i < rw.length; i += 2) { const [a, b] = [rw[i], rw[i + 1]]; if (refs[a[0]] && refs[b[0]]) { const P = r => ({ lat: r[5], lon: r[6] }), g = inv(P(a), P(b)); if (g.d > 200 && Math.abs(n180(g.brg - a[1])) < 15) { a[1] = g.brg; b[1] = inv(P(b), P(a)).brg; } } }
  return { ...f, rw };
}
// Ellenőrzés mentés előtt: elfogadható-e a pont ehhez a küszöbhöz
export function checkRef(f, rwy, p) { const r = f.rw.find(x => x[0] === rwy), d = inv({ lat: r[5], lon: r[6] }, p).d; return { d, ok: d < 3000 }; }
export class Recorder { // legalább 5 mérés, 5 másodperc, álló helyzet, 10 m-nél jobb pontosság
  constructor(done, fail) { this.a = []; this.done = done; this.fail = fail; this.t0 = null; }
  add(p) { if (p.gs > 3) return this.fail('Stop on the threshold'); this.t0 = this.t0 ?? p.t; if (p.acc <= 10) this.a.push(p); const s = (p.t - this.t0) / 1000; if (this.a.length >= 5 && s >= 5) { let w = 0, la = 0, lo = 0; for (const q of this.a) { const k = 1 / Math.max(q.acc, 1) ** 2; w += k; la += q.lat * k; lo += q.lon * k; } return this.done({ lat: la / w, lon: lo / w, acc: Math.round(Math.min(...this.a.map(q => q.acc))) }); } if (s > 25) this.fail('GPS not accurate enough (10 m needed)'); }
}
