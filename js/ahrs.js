import { clamp, n180, n360, D } from './geo.js';
// Műhorizont a készülék giroszkópjából és gyorsulásmérőjéből, GPS-szel támogatva.
// Készülék-koordináták (W3C): x jobbra, y a képernyő teteje felé, z ki a képernyőből. u = "felfelé" egységvektor ebben a rendszerben.
const G = 9.80665, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, perp = (a, u) => add(a, u, -dot(a, u));
const spin = (u, w, dt) => { const a = len(w) * dt; if (a < 1e-9) return u; const k = unit(w), c = Math.cos(-a), s = Math.sin(-a), x = cross(k, u), d = dot(k, u) * (1 - c); return unit([u[0] * c + x[0] * s + k[0] * d, u[1] * c + x[1] * s + k[1] * d, u[2] * c + x[2] * s + k[2] * d]); };
export const MAPS = { spec: r => [r.beta, r.gamma, r.alpha], xyz: r => [r.alpha, r.beta, r.gamma] };
// A böngészők nem egyformán számozzák a forgási tengelyeket: mozgatásból derítjük ki, melyik igaz.
export class AxisFinder {
  constructor() { this.e = { spec: 0, xyz: 0 }; this.move = 0; this.g0 = null; this.pick = null; }
  feed(g, r, dt) { // g: mért "fel" irány, r: rotationRate fok/s
    if (this.pick || !g || !r) return this.pick; g = unit(g); if (!this.g0) { this.reset(g); return null; }
    for (const k of ['spec', 'xyz']) this.q[k] = spin(this.q[k], MAPS[k](r).map(v => v * D), dt); this.t += dt;
    if (this.t >= 0.6) { const ang = (a, b) => Math.acos(clamp(dot(a, b), -1, 1)) / D, m = ang(this.g0, g); if (m > 6) { this.move += m; for (const k of ['spec', 'xyz']) this.e[k] += ang(this.q[k], g); } this.reset(g);
      const [a, b] = this.e.spec < this.e.xyz ? ['spec', 'xyz'] : ['xyz', 'spec']; if (this.move > 60 && this.e[a] < 0.35 * this.e[b] && this.e[a] < 0.3 * this.move) this.pick = a; }
    return this.pick;
  }
  reset(g) { this.g0 = g; this.q = { spec: g, xyz: g }; this.t = 0; }
  get progress() { return this.pick ? 1 : Math.min(0.95, this.move / 60); }
}
export const DAMP = { light: 0.07, normal: 0.2, strong: 0.35 };
// Merre van az orr a készülékhez képest: a képernyő háta felé, lapos készüléknél a képernyő teteje felé
const fore = (up, angle = 0) => { let f = perp([0, 0, -1], up); if (len(f) < 0.35) f = perp({ 0: [0, 1, 0], 90: [1, 0, 0], 180: [0, -1, 0], 270: [-1, 0, 0] }[((angle % 360) + 360) % 360] || [0, 1, 0], up); return unit(f); };
// A giró nullhibája: csak olyan másodpercből tanul, amikor a készülék biztosan mozdulatlan (a két fél másodperc giróátlaga egyezik, és a "lefelé" sem fordult el).
// A kézmozgás ide nem kerülhet be, különben álló készüléknél is elmászna a horizont.
class Bias {
  constructor() { this.reset(); }
  reset() { this.n = 0; this.new(); }
  new() { this.t = 0; this.h = [0, 1].map(() => ({ w: [0, 0, 0], f: [0, 0, 0], t: 0 })); }
  feed(w, f, dt, b) { if (!dt) return b; const h = this.h[this.t < 0.5 ? 0 : 1]; h.w = add(h.w, w, dt); h.f = add(h.f, f, dt); h.t += dt; this.t += dt; if (this.t < 1) return b; const [p, q] = this.h; this.new(); if (!p.t || !q.t) return b;
    const wp = p.w.map(v => v / p.t), wq = q.w.map(v => v / q.t), m = wp.map((v, i) => (v + wq[i]) / 2), tilt = Math.acos(clamp(dot(unit(p.f), unit(q.f)), -1, 1)) / D;
    if (len(add(wp, wq, -1)) > 0.6 * D || tilt > 0.4 || len(m) > 2 * D) return b; this.n = Math.min(this.n + 1, 10); return add(b.map(v => v * (1 - 1 / this.n)), m, 1 / this.n); }
}
export class Ahrs {
  constructor(tau = DAMP.normal) { this.tau = tau; this.reset(); }
  reset() { this.u = null; this.b = [0, 0, 0]; this.bias = new Bias(); this.flew = false; this.f = [0, 0, G]; this.w = [0, 0, 0]; this.t = null; this.age = 0; this.up = null; this.fwd = null; this.moved = false; this.gps = null; this.acc = null; this.n = 0; this.s1 = this.s2 = null; this.sl = 0; }
  // ha a gép gyorsul vagy fordul, a gyorsulásmérő "lefelé"-je hazudik: ezt a GPS-ből ismert gyorsulással javítjuk
  setGps(gs, dGs, trkRate, t) { if (gs > 2 || Math.abs(dGs) > 0.5) this.flew = true; else if (gs < 1.5) this.flew = false; this.gps = { gs, dGs, w: trkRate, t }; }
  feed(w, f, t) { // w: rad/s, f: fajlagos erő (nyugalomban +g felfelé), t: s
    const dt = this.t == null ? 0 : clamp(t - this.t, 0, 0.1); if (this.t != null && t - this.t > 1) this.gap = true; this.t = t; const lp = Math.min(1, dt / 0.25);
    this.f = add(this.f.map(v => v * (1 - lp)), f, lp); this.w = add(this.w.map(v => v * (1 - lp)), w, lp); if (!this.u) { this.f = [...f]; this.u = unit(f); return; }
    if (this.up && len(this.w) > 100 * D) this.moved = true; this.age += dt; const parked = !this.flew; if (parked) this.b = this.bias.feed(w, f, dt, this.b);
    let a = [0, 0, 0], fresh = false; const g = this.gps; if (g && t - g.t < 2.5 && this.fwd) { fresh = true; const fh = unit(perp(this.fwd, this.u)), rh = cross(fh, this.u); // a fordulás ütemét a gyors giro adja, a sebességet a GPS
      const rate = -dot(add(this.w, this.b, -1), this.u); a = add(fh.map(v => v * g.dGs), rh, g.gs * (Math.abs(rate - g.w) < 6 * D ? rate : g.w)); }
    const m = add(this.f, a, -1), l = len(m), uM = unit(m), turn = Math.abs(dot(add(this.w, this.b, -1), this.u)); let k = !this.up ? 2 : 0.12; if (Math.abs(l - G) > 1.5) k *= 0.15; if (this.up && (Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]) > 0 && Math.abs(g.dGs) > 0.8)) k = 0; if (this.up && len(perp(uM, this.u)) > 0.12) { this.off = (this.off || 0) + dt; k *= this.off < 20 ? 0.03 : 0.3; } else this.off = 0; if (!fresh && this.up && turn > 1.2 * D) k = 0;
    if (parked && this.up) { this.dev = len(perp(uM, this.u)) > 0.04 ? (this.dev || 0) + dt : 0; k = Math.abs(l - G) > 1.5 || this.dev > 0 && this.dev < 4 ? 0.04 : 0.8; this.off = 0; } // állva a horizont mindig visszatalál; hirtelen eltérésnél vár, mert az elgurulás is lehet
    const e = cross(uM, this.u); this.u = spin(this.u, add(add(w, this.b, -1), e, k), dt); this.damp(dt); if (this.up && !parked && k > 0.05) this.b = add(this.b, e, -0.003 * dt).map(v => clamp(v, -3 * D, 3 * D));
    // felszálláskor a gyorsulás iránya megmutatja, merre van az orr: a ferdén rögzített készüléket ez igazítja
    if (this.fwd && fresh && g.dGs > 1 && turn < 2 * D) { const h = perp(add(this.f, this.u, -G), this.u); if (len(h) > 0.8) { this.acc = add(this.acc || [0, 0, 0], h, dt); this.n += dt; if (this.n > 3) { const d = unit(perp(this.acc, this.up)); if (dot(d, this.fwd) > 0.7) this.fwd = d; } } }
  }
  // Kijelzés csillapítása: két egymás utáni aluláteresztő, így a turbulencia remegése kimarad, a valódi mozgás kb. 2·tau késéssel jön
  damp(dt) { const c = 1 - Math.exp(-dt / this.tau), m = (a, b) => unit(add(a.map(v => v * (1 - c)), b, c)); this.s1 = this.s1 ? m(this.s1, this.u) : this.u; this.s2 = this.s2 ? m(this.s2, this.s1) : this.u; if (this.fwd) { const r = cross(this.fwd, this.up), x = -dot(this.f, r) / Math.max(1, dot(this.f, this.up)), tr = -dot(add(this.w, this.b, -1), this.u) / D; this.sl += (x - this.sl) * Math.min(1, dt / 0.8); this.tn = (this.tn ?? 0) + (tr - (this.tn ?? 0)) * Math.min(1, dt / 0.6); } }
  get flying() { return !!this.gps && this.gps.gs > 20; }
  get steady() { return !!this.u && len(add(this.w, this.b, -1)) < 2 * D; }
  // Kiegyenlítés: a mostani helyzet a vízszintes. angle: a képernyő elforgatása (screen.orientation.angle)
  cage(angle = 0) {
    if (!this.u || !this.steady) return false; if (!this.flew && Math.abs(len(this.f) - G) < 1.5) this.u = unit(this.f); /* állva a mért függőleges a nulla, nem a még beálló becslés */ this.up = [...this.u]; this.dev = 0; this.s1 = this.s2 = [...this.u]; this.sl = 0;
    this.fwd = fore(this.up, angle); this.moved = false; this.gap = false; this.acc = null; this.n = 0; this.off = 0; return true;
  }
  out(now) {
    if (!this.u || now - this.t > 0.6) return { ok: false, why: 'NO GYRO' }; if (!this.up) return { ok: false, why: 'ALIGN REQUIRED' }; if (this.moved || this.gap) return { ok: false, why: 'RE-ALIGN' };
    const r = cross(this.fwd, this.up), u = this.s2; return { ok: true, pitch: Math.asin(clamp(dot(u, this.fwd), -1, 1)) / D, bank: Math.atan2(-dot(u, r), dot(u, this.up)) / D, slip: clamp(this.sl, -0.4, 0.4), turn: this.tn ?? 0 };
  }
}
// Böngészős csatoló: engedély, előjel, tengelyek
export class Motion {
  constructor(ahrs, saved) { this.a = ahrs; this.find = new AxisFinder(); if (saved?.map) this.find.pick = saved.map; this.sign = saved?.sign ?? 0; this.on = false; this.hits = 0; this.err = null; this.votes = 0; }
  static get supported() { return typeof DeviceMotionEvent !== 'undefined'; }
  async start() {
    if (this.on) return true; if (!Motion.supported) { this.err = 'This device provides no motion data.'; return false; }
    try { if (typeof DeviceMotionEvent.requestPermission === 'function' && await DeviceMotionEvent.requestPermission() !== 'granted') this.err = 'Motion sensor permission denied.'; if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission().catch(() => {}); } catch { this.err = 'Tap Enable sensor.'; if (typeof DeviceMotionEvent.requestPermission === 'function' && !Motion.free) { Motion.free = true; return false; } }
    this.h = e => this.ev(e); this.o = e => { if (e.beta != null) { const b = e.beta * D, c = e.gamma * D; this.ori = [-Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c)]; } this.compass(e); }; this.oa = e => this.compass(e); addEventListener('devicemotion', this.h); addEventListener('deviceorientation', this.o); addEventListener('deviceorientationabsolute', this.oa); this.on = true; return true;
  }
  stop() { if (this.on) { removeEventListener('devicemotion', this.h); removeEventListener('deviceorientation', this.o); removeEventListener('deviceorientationabsolute', this.oa); } this.on = false; }
  ev(e) {
    const g = e.accelerationIncludingGravity, r = e.rotationRate; if (g?.x == null || r?.alpha == null) return; const t = performance.now() / 1000, dt = this.last ? clamp(t - this.last, 0, 0.1) : 0; this.last = t; this.hits++; this.err = null;
    if (!this.sign) { if (this.ori) { const d = dot(unit([g.x, g.y, g.z]), this.ori); if (Math.abs(d) > 0.8) { this.votes += Math.sign(d); if (Math.abs(this.votes) > 20) this.sign = Math.sign(this.votes); } } return; }
    const f = [g.x * this.sign, g.y * this.sign, g.z * this.sign], lin = e.acceleration, grav = lin?.x != null ? [f[0] - lin.x * this.sign, f[1] - lin.y * this.sign, f[2] - lin.z * this.sign] : f;
    if (!this.find.feed(grav, r, dt)) return; this.a.feed(MAPS[this.find.pick](r).map(v => v * D), f, t);
  }
  // Iránytű álló géphez. iPhone, iPad: az alpha nullpontja tetszőleges, ezt a webkitCompassHeading köti északhoz; Android: az abszolút alpha már északhoz mér.
  compass(e) {
    if (e.alpha == null || e.beta == null) return; const w = e.webkitCompassHeading, ios = w != null, abs = e.absolute === true || e.type === 'deviceorientationabsolute'; if (!ios && !abs) return;
    const a = e.alpha * D, b = e.beta * D, c = e.gamma * D, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sc = Math.sin(c), cc = Math.cos(c); const m = [[ca * cc - sa * sb * sc, -sa * cb, ca * sc + sa * sb * cc], [sa * cc + ca * sb * sc, ca * cb, sa * sc - ca * sb * cc], [-cb * sc, sb, cb * cc]];
    if (ios) { if (w >= 0 && !(e.webkitCompassAccuracy < 0) && Math.abs(m[2][1]) < 0.94) { const d = n180(w - Math.atan2(m[0][1], m[1][1]) / D); this.mo = this.mo == null || Math.abs(n180(d - this.mo)) > 25 ? d : this.mo + n180(d - this.mo) * 0.05; } } else this.mo = 0;
    this.R = m; this.rt = performance.now() / 1000;
  }
  // Mágneses irány fokban az orr felé, vagy null
  heading(angle = 0) { if (!this.R || this.mo == null || performance.now() / 1000 - this.rt > 1.5) return null; const f = this.a.fwd || fore(this.R[2], angle); return n360(Math.atan2(dot(this.R[0], f), dot(this.R[1], f)) / D + this.mo); }
  get ready() { return !!this.sign && !!this.find.pick; }
}
