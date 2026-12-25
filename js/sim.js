import { offset, n180, n360, clamp, NM, FT, D } from './geo.js';
import { lateralCmd } from './fms.js';
// Egyszerűsített mozgásmodell. A sebességek jellemző értékek, NEM POH-adatok.
export const ACFT = { C152: { cruise: 95, app: 65, climb: 500, vy: 67 }, C172: { cruise: 110, app: 75, climb: 600, vy: 75 }, C182: { cruise: 135, app: 85, climb: 800, vy: 82 } };
export class Sim {
  constructor() { this.wind = { dir: 0, kt: 0 }; this.p = { lat: 47.5, lon: 19, alt: 3000, hdg: 0, trk: 0, gs: 100, ias: 100, vs: 0, bank: 0, pitch: 0 }; this.type = 'C172'; this.ap = true; this.lat = 'NAV'; this.ver = 'VNAV'; this.sel = { hdg: 0, alt: 3000, ias: 100, vs: 0 }; this.stick = { x: 0, y: 0 }; this.aerr = 0; this.altHold = null; this.arm = false; this.last = null; }
  holdAlt(alt = Math.round((this.p.alt + this.aerr) / 10) * 10, arm = false) { this.ver = 'ALT'; this.altHold = alt; this.arm = arm; }
  step(dt, fms) {
    const p = this.p, o = fms.update(p, dt), c = ACFT[this.type];
    let bank, vs; this.gpCap = false;
    // vezetési parancsok (FD akkor is, ha kézzel repülünk)
    if (this.lat === 'NAV' && o.valid) bank = lateralCmd(o, p.trk, p.gs); else if (this.lat === 'NAV') bank = 0; else bank = clamp(n180(this.sel.hdg - p.hdg) * 1.2, -20, 20);
    const ia = p.alt + this.aerr, to = (alt, up, dn) => clamp((alt - ia) * 6, -dn, up), climb = Math.max(100, c.climb * (1 - p.alt / 15000));
    if (this.ver === 'ALT' && this.arm && (o.gp?.active || Math.abs(this.sel.alt - this.altHold) > 50)) this.ver = 'VNAV'; // élesített siklópálya vagy új kiválasztott magasság
    const onGp = this.ver === 'VNAV' && o.gp?.active, d = this.sel.alt - ia, q = this.last; this.last = { d, alt: this.sel.alt };
    // a kiválasztott magasság elérésekor ALT mód, a siklópályán nem
    if (this.ver !== 'ALT' && !onGp && (this.ver === 'VS' ? Math.abs(d) < 20 && d * p.vs > 0 || q?.alt === this.sel.alt && q.d * d < 0 : Math.abs(d) < 20)) this.holdAlt(this.sel.alt, this.ver === 'VNAV');
    if (onGp) { this.gpCap = true; vs = clamp(-p.gs * NM / 60 / FT * Math.tan(fms.app.fas.gpa * D) - o.gp.dev * 5, -1000, 300); }
    else if (this.ver === 'VNAV' && o.vnav) { const f = Math.max(o.vnav.path, this.sel.alt); vs = ia > f + 15 ? clamp(-p.gs * NM / 60 / FT * Math.tan(3 * D) - (ia - f) * 3, -1000, 0) : 0; if (this.sel.alt > ia + 20 && fms.leg.seg !== 'APP') vs = to(this.sel.alt, climb, 700); }
    else if (this.ver === 'VS') vs = Math.abs(this.sel.alt - ia) < Math.abs(this.sel.vs) / 6 && Math.sign(this.sel.alt - ia) === Math.sign(this.sel.vs) ? to(this.sel.alt, climb, 900) : Math.min(this.sel.vs, climb);
    else if (this.ver === 'ALT') vs = to(this.altHold ?? this.sel.alt, 500, 500); else vs = to(Math.min(this.sel.alt, o.ceil ?? Infinity), climb, 700);
    this.fd = { bank, vs };
    if (!this.ap) { bank = this.stick.x * 35; vs = this.stick.y * -1000 + 0; }
    p.bank += clamp(bank - p.bank, -10 * dt, 10 * dt); p.vs += clamp(vs - p.vs, -350 * dt, 350 * dt);
    p.ias += clamp(this.sel.ias - p.ias, -1.5 * dt, 1.5 * dt);
    const tas = p.ias * (1 + 0.02 * p.alt / 1000), v = tas * NM / 3600;
    p.hdg = n360(p.hdg + 9.81 * Math.tan(p.bank * D) / v / D * dt);
    const w = this.wind.kt * NM / 3600, wx = -Math.sin(this.wind.dir * D) * w, wy = -Math.cos(this.wind.dir * D) * w;
    const vx = Math.sin(p.hdg * D) * v + wx, vy = Math.cos(p.hdg * D) * v + wy, g = Math.hypot(vx, vy);
    p.trk = n360(Math.atan2(vx, vy) / D); p.gs = g * 3600 / NM; Object.assign(p, offset(p, p.trk, g * dt)); p.alt += p.vs / 60 * dt;
    p.pitch = Math.atan2(p.vs * FT / 60, v) / D + clamp((90 - p.ias) * 0.08, -2, 4); return o;
  }
}

// Repülésvezető az élő módhoz: kívánt dőlés és emelkedés
export function guide(o, fms, p) {
  const g3 = a => -p.gs * NM / 60 / FT * Math.tan(a * D); let vs = null; if (o.gp?.active && !o.gp.hide) vs = clamp(g3(fms.app.fas.gpa) - o.gp.dev * 5, -1000, 300); else if (o.gp?.active) vs = null; else if (o.vnav && !p.noAlt) vs = p.alt > o.vnav.path + 15 ? clamp(g3(3) - (p.alt - o.vnav.path) * 3, -1000, 0) : 0;
  return { bank: lateralCmd(o, p.trk, p.gs), vs };
}
