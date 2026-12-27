import { offset, n180, n360, clamp, NM, FT, D } from './geo.js';
import { lateralCmd } from './fms.js';
// Egyszerűsített mozgásmodell. A sebességek jellemző értékek, NEM POH-adatok.
// cruise: közelkörzeti utazósebesség, app: végső megközelítés, vy: műszeres emelkedési sebesség (helikopternél a legjobb emelkedésé fölött),
// min/max: a sebességválasztó határai, cat: javasolt megközelítési kategória. Csomó és láb/perc, a légikönyv az irányadó.
// ga: a GA mód bólintási parancsa fokban (jet 14, dugattyús 7). Helikopternél nincs, ott emelkedési sebességet parancsol (GAVS)
const T = (name, cruise, app, climb, vy, min, max, cat = 'A', heli = false) => ({ name, cruise, app, climb, vy, min, max, cat, heli, ga: heli ? null : cat === 'B' ? 14 : 7 });
const GAVS = 1000, GPKEEP = 3; // elfogott siklópálya rövid kimaradásakor ennyi másodpercig nem vált módot
export const ACFT = {
  C152: T('C 152', 95, 65, 500, 67, 50, 120), C172: T('C 172', 110, 75, 600, 75, 50, 140), C182: T('C 182', 135, 85, 800, 82, 50, 160),
  PA34: T('PA-34 Seneca', 150, 90, 1200, 89, 75, 190), AN2: T('An-2', 90, 70, 600, 75, 50, 120), BE40: T('Beechjet 400', 190, 115, 2500, 180, 105, 250, 'B'), E55P: T('Phenom 300', 190, 112, 2800, 180, 105, 250, 'B'),
  R22: T('R22', 80, 60, 800, 60, 45, 100, 'A', true), R44: T('R44', 100, 65, 1000, 60, 45, 120, 'A', true), H269: T('Hu 269', 75, 55, 750, 55, 45, 90, 'A', true), B206: T('B206', 105, 65, 1200, 60, 45, 125, 'A', true),
  AS350: T('AS350', 115, 75, 1400, 65, 50, 140, 'A', true), AS355: T('AS355', 115, 75, 1200, 65, 50, 140, 'A', true), H145: T('H145', 125, 80, 1500, 70, 50, 145, 'A', true), H160: T('H160', 140, 85, 1500, 80, 55, 160, 'A', true),
};
const sink = gs => Math.max(1000, gs * 8); // süllyedési határ: gyors gépnek egy 3 fokos pályához is több kell
// Magasság elfogása: 20 lábon belül vagy átlépéskor, de csak ha a kiválasztott érték már egy másodperce áll (tekerés közben nem)
export class AltCap {
  constructor() { this.q = null; }
  step(dt, ia, sel) { const d = sel == null ? null : sel - ia, q = this.q, t = !q ? 1 : q.sel === sel ? q.t + dt : 0; this.q = { sel, d, t }; return d != null && t >= 1 && (Math.abs(d) < 20 || q?.sel === sel && q.d * d < 0); }
}
const toAlt = (alt, ia, up, dn) => clamp((alt - ia) * 6, -dn, up), vsTo = (sel, vs, ia, up, dn) => sel != null && Math.abs(sel - ia) < Math.abs(vs) / 6 && Math.sign(sel - ia) === Math.sign(vs) ? toAlt(sel, ia, up, dn) : vs;
// VNAV pályakövetés: már a pálya alatt elkezdi a süllyedést, folyamatosan simul rá, és a megállási magasság előtt kilebeg.
// A korlát magasságán vízszintesen érkezve a pontig nem süllyed. Emelkedni csak akkor emelkedik, ha a közölt magasság alá került (legfeljebb 500 lábbal).
const vnavCmd = (v, ia, gs, stop) => {
  if (v.wait) stop = Math.max(stop ?? ia, ia); // a FAF előtt tartja a magasságot, és alulról fogja el a siklópályát
  if (!v.slope) { const d = v.path - ia; return d > 500 ? 0 : Math.max(toAlt(v.path, ia, 500, sink(gs)), stop != null && stop > v.path ? clamp((stop - ia) * 6, -sink(gs), 0) : -Infinity); }
  const under = v.alt - ia; if (under > 60 && under <= 500) return Math.min((under - 60) * 6, 500);
  let vs = -gs * NM / 60 / FT * v.slope - v.dev * 5; if (stop != null) vs = Math.max(vs, (stop - ia) * 6);
  vs += (Math.max(vs, (v.stop - ia) * 6) - vs) * (v.cont ? clamp((-v.dev - 10) / 30, 0, 1) : 1); return clamp(vs, -sink(gs), 0);
};
// Élesített VNAV: a mostani függőleges mód marad, és csak akkor adja át, amikor a gép eléri a süllyedési pályát (a siklópályát külön nézzük).
// Alulról az simítás kezdetén, felülről 150 lábon belül. ALT-ból csak akkor, ha a kiválasztott magasság lejjebb van. A pálya fölött nem kezd magától süllyedni.
const vnavCap = (ver, o, ia, gs, sel) => { const v = o?.valid && !o.gp?.active ? o.vnav : null; if (!v || sel != null && sel > ia - 50) return false; return v.slope > 0 ? v.dev < 150 && v.dev * 5 > -gs * NM / 60 / FT * v.slope : ver !== 'ALT' && Math.abs(v.dev) < 50; };
export const abovePath = (d, o, ia, sel) => !!d.arm && d.ver === 'ALT' && !!o?.valid && (o.gp?.active ? !o.gp.hide && o.gp.dev >= o.gp.full : !!o.vnav && o.vnav.dev >= 150) && sel != null && sel <= ia - 50;
// VS-sel vagy FLC-vel egy magasabb kiválasztott magasság felé emelkedve az élesített VNAV vár: nem viheti vissza a gépet a siklópályára
// az élesített mód csak a siklópálya közelében fogja el azt, magasan fölötte nem
const gpNear = g => !!g?.active && !(g.dev >= g.full);
const climbing = (ver, vs, sel, ia) => sel != null && sel > ia - 20 && (ver === 'FLC' || ver === 'VS' && vs > 0);
const press = d => { if (d.ver === 'VNAV') return; if (d.ver === 'GA') { d.ver = 'VNAV'; d.arm = false; } else d.arm = !d.arm; }; // második nyomásra kikapcsol
const slew = (from, to, dt) => from == null || to == null ? to : from + clamp(to - from, -400 * dt, 400 * dt); // a parancs nem ugorhat
const aoa = (c, ias) => clamp((c.app + 15 - ias) * 0.08, -2, 4); // egyszerűsített állásszög
export class Sim {
  constructor() { this.wind = { dir: 0, kt: 0 }; this.p = { lat: 47.5, lon: 19, alt: 3000, hdg: 0, trk: 0, gs: 100, ias: 100, vs: 0, bank: 0, pitch: 0 }; this.type = 'C172'; this.ap = true; this.lat = 'NAV'; this.ver = 'VNAV'; this.sel = { hdg: 0, alt: 3000, ias: 100, vs: 0 }; this.stick = { x: 0, y: 0 }; this.aerr = 0; this.altHold = null; this.arm = false; this.cap = new AltCap(); this.gpT = 9; }
  setType(t) { const c = ACFT[t]; this.type = t; this.sel.ias = clamp(this.sel.ias, c.min, c.max); }
  // GA/GA: szárny vízszintben, emelkedő orr. Oldal- és függőleges módot utána a pilóta választ, magától csak a kiválasztott magasságot fogja el
  vnav() { press(this); }
  goAround() { this.lat = this.ver = 'GA'; this.arm = false; this.altHold = null; }
  holdAlt(alt = Math.round((this.p.alt + this.aerr) / 10) * 10, arm = false) { this.ver = 'ALT'; this.altHold = alt; this.arm = arm; }
  step(dt, fms) {
    const p = this.p; p.ind = p.alt + this.aerr; const o = fms.update(p, dt), c = ACFT[this.type];
    let bank, vs, pitch = null, ias = this.sel.ias; this.gpCap = false;
    // vezetési parancsok (FD akkor is, ha kézzel repülünk)
    if (this.lat === 'NAV' && o.valid) bank = lateralCmd(o, p.trk, p.gs); else if (this.lat !== 'HDG') bank = 0; else bank = clamp(n180(this.sel.hdg - p.hdg) * 1.2, -20, 20);
    const ia = p.alt + this.aerr, to = (alt, up, dn) => clamp((alt - ia) * 6, -dn, up), climb = Math.max(100, c.climb * (1 - p.alt / 15000));
    if (this.ver === 'VNAV' || this.ver === 'GA') this.arm = false; else if (this.arm && !climbing(this.ver, this.sel.vs, this.sel.alt, ia) && (gpNear(o.gp) || vnavCap(this.ver, o, ia, p.gs, this.sel.alt))) { this.ver = 'VNAV'; this.arm = false; }
    const onGp = this.ver === 'VNAV' && o.gp?.active; this.gpT = onGp ? 0 : this.gpT + dt; const keep = this.ver === 'VNAV' && !onGp && o.valid && this.gpT < GPKEEP, hit = this.cap.step(dt, ia, this.sel.alt);
    // a kiválasztott magasság elérésekor ALT mód, a siklópályán nem
    if (hit && this.ver !== 'ALT' && !onGp && !keep) this.holdAlt(this.sel.alt, this.ver === 'VNAV' || this.arm);
    if (onGp) { this.gpCap = true; vs = clamp(-p.gs * NM / 60 / FT * Math.tan(fms.app.fas.gpa * D) - o.gp.dev * 5, -sink(p.gs), 300); }
    else if (keep) { this.gpCap = true; vs = this.fd?.vs ?? 0; }
    else if (this.ver === 'VNAV' && o.vnav) { vs = vnavCmd(o.vnav, ia, p.gs, this.sel.alt); if (this.sel.alt > ia + 20 && fms.leg.seg !== 'APP') vs = to(this.sel.alt, climb, 700); }
    else if (this.ver === 'GA') {
      const v = p.ias * (1 + 0.02 * p.alt / 1000), k = NM / 3600 / FT * 60, up = c.ga == null ? Math.min(GAVS, climb) : Math.tan((c.ga - aoa(c, p.ias)) * D) * v * k;
      vs = vsTo(this.sel.alt, up, ia, up, 0); if (vs === up) pitch = c.ga;
      if (c.ga != null) ias = Math.max(Math.min(ias, climb * 1.25 / up * p.ias), Math.min(ias, c.app)); // ha a teljesítmény kevés a szöghöz, a sebesség fogy, de a megközelítési alá nem
    }
    else if (this.ver === 'VS') vs = Math.abs(this.sel.alt - ia) < Math.abs(this.sel.vs) / 6 && Math.sign(this.sel.alt - ia) === Math.sign(this.sel.vs) ? to(this.sel.alt, climb, 900) : Math.min(this.sel.vs, climb);
    else if (this.ver === 'VNAV' && ['APP', 'STAR'].includes(fms.leg?.seg) && this.sel.alt <= ia + 20) vs = 0; // nincs pálya, például hibás rádió: vízszintesen marad
    else if (this.ver === 'ALT') vs = to(this.altHold ?? this.sel.alt, 500, 500); else vs = to(Math.min(this.sel.alt, o.ceil ?? Infinity), climb, 700);
    vs = slew(this.fd?.vs, vs, dt); this.fd = { bank, vs, pitch };
    if (!this.ap) { bank = this.stick.x * 35; vs = this.stick.y * -(this.stick.y < 0 ? Math.max(1000, c.climb * 1.4) : 1000) + 0; }
    p.bank += clamp(bank - p.bank, -10 * dt, 10 * dt); p.vs += clamp(vs - p.vs, -350 * dt, 350 * dt);
    p.ias += clamp(ias - p.ias, -1.5 * dt, 1.5 * dt);
    const tas = p.ias * (1 + 0.02 * p.alt / 1000), v = tas * NM / 3600;
    p.hdg = n360(p.hdg + 9.81 * Math.tan(p.bank * D) / v / D * dt);
    const w = this.wind.kt * NM / 3600, wx = -Math.sin(this.wind.dir * D) * w, wy = -Math.cos(this.wind.dir * D) * w;
    const vx = Math.sin(p.hdg * D) * v + wx, vy = Math.cos(p.hdg * D) * v + wy, g = Math.hypot(vx, vy);
    p.trk = n360(Math.atan2(vx, vy) / D); p.gs = g * 3600 / NM; Object.assign(p, offset(p, p.trk, g * dt)); p.alt += p.vs / 60 * dt;
    p.pitch = Math.atan2(p.vs * FT / 60, v) / D + aoa(c, p.ias); return o;
  }
}

// Repülésvezető az élő módhoz: kívánt dőlés és emelkedés
export function guide(o, fms, p, alt = null, gpOk = true) {
  const g3 = a => -p.gs * NM / 60 / FT * Math.tan(a * D); let vs = null; if (o.gp?.active && !o.gp.hide) vs = clamp(g3(fms.app.fas.gpa) - o.gp.dev * 5, -sink(p.gs), 300); else if (o.gp?.active) vs = null; else if (o.vnav && !p.noAlt) vs = vnavCmd(gpOk ? o.vnav : { ...o.vnav, wait: false }, p.alt, p.gs, alt);
  return { bank: lateralCmd(o, p.trk, p.gs), vs };
}

// Élő mód: flight director üzemmódok a valódi repülőhöz, a pilóta kézzel követi. Oldal: NAV vagy HDG, függőleges: VNAV, ALT vagy VS.
export class FlightDir {
  constructor() { this.reset(); }
  reset() { Object.assign(this, { hdg: null, alt: null, vs: null, mode: 'NAV', ver: 'VNAV', hold: null, arm: false, ga: null, cap2: null, onGp: false, gpT: 9, cap: new AltCap(), cmd: null }); }
  holdAlt(alt, arm = false) { this.ver = 'ALT'; this.hold = alt; this.arm = arm; }
  vnav() { press(this); }
  goAround(ga = 7) { this.mode = this.ver = 'GA'; this.ga = ga; this.arm = false; this.hold = this.cap2 = null; } // GA/GA, a többi módot a pilóta választja
  step(dt, o, p, fms, gpOk = true) {
    const nav = o?.valid ? guide(o, fms, p, this.alt, gpOk) : null, bank = this.mode === 'HDG' ? clamp(n180(this.hdg - p.trk) * 1.2, -20, 20) : this.mode === 'GA' ? 0 : nav?.bank ?? null, gp = !!(o?.valid && o.gp?.active), gpc = gp && !o.gp.hide && gpOk;
    this.onGp = false; if (p.noAlt) { this.cap.q = null; this.cmd = null; return { bank, vs: null, pitch: this.ver === 'GA' ? this.ga : null }; }
    if (this.ver === 'VNAV' || this.ver === 'GA') this.arm = false; else if (this.arm && !climbing(this.ver, this.vs, this.alt, p.alt) && (gpc && gpNear(o.gp) || !gp && vnavCap(this.ver, o, p.alt, p.gs, this.alt))) { this.ver = 'VNAV'; this.arm = false; }
    this.onGp = this.ver === 'VNAV' && gpc; this.gpT = this.onGp ? 0 : this.gpT + dt; const keep = this.ver === 'VNAV' && this.gpT < GPKEEP, hit = this.cap.step(dt, p.alt, this.alt);
    if (hit && this.ver !== 'ALT' && !this.onGp && !keep && !(this.ver === 'VNAV' && gp)) this.holdAlt(this.alt, this.ver === 'VNAV' || this.arm);
    if (this.ver === 'GA' && this.ga != null) { // bólintási parancs, a kiválasztott magasság előtt átmegy simításba
      const d = this.alt == null ? -1 : this.alt - p.alt; if (this.cap2 !== this.alt) this.cap2 = null; if (d > 0 && d < p.vs / 6) this.cap2 = this.alt;
      if (this.cap2 == null) { this.cmd = p.vs; return { bank, vs: null, pitch: this.ga }; }
    }
    let vs; if (this.ver === 'GA') vs = this.cap2 != null ? toAlt(this.alt, p.alt, 3000, 500) : vsTo(this.alt, GAVS, p.alt, GAVS, 0); else if (this.ver === 'ALT') vs = toAlt(this.hold, p.alt, 500, 500); else if (this.ver === 'VS') vs = vsTo(this.alt, this.vs ?? 0, p.alt, 1000, 1000);
    else { vs = gp && !gpOk ? null : nav?.vs ?? null; }
    vs = this.cmd = slew(this.cmd, vs, dt); return { bank, vs };
  }
}

// A kirajzolt pálca: a parancs és a gép eltérése fokban, csillapítva, hogy a magasság, a varió és az irány zaja ne rázza
export class FdBars {
  constructor() { this.q = null; }
  step(dt, fd, p, tau) {
    if (!fd) return this.q = null;
    const v = Math.max(p.gs, 30) * NM / 3600, a = x => Math.atan2(x * FT / 60, v) / D, up = fd.pitch != null ? clamp(fd.pitch - p.pitch, -10, 10) : fd.vs == null ? 0 : clamp(a(fd.vs) - a(p.vs), -10, 10), roll = fd.bank - p.bank;
    if (!this.q) return this.q = { up, roll, u1: up, r1: roll };
    const q = this.q, k = clamp(dt / tau, 0, 1); q.u1 += (up - q.u1) * k; q.r1 += (roll - q.r1) * k; q.up += (q.u1 - q.up) * k; q.roll += (q.r1 - q.roll) * k; return q; // kétszeres szűrés
  }
}
