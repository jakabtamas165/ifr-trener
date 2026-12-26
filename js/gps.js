import { inv, offset, n180, n360, clamp, NM, FT, D } from './geo.js';
export const pAlt = (hPa, qnh) => 145366.45 * (1 - (hPa / qnh) ** 0.190263); // nyomásmagasság adott QNH-val, láb
// Élő helyzet: GPS, két fix között továbbszámolva; dőlés és bólintás a giróból (ahrs.js), magasság GPS-ből vagy a telefon barométeréből.
export class Gps {
  constructor() { this.p = null; this.offset = 0; this.err = null; this.at = 0; this.cal = false; this.hpa = null; this.hpaAt = 0; this.bcorr = 0; this.qnh = 1013; this.dgs = 0; this.w = 0; this.onfix = null; }
  start() { if (!navigator.geolocation) { this.err = 'This device has no GPS.'; return; } this.id = navigator.geolocation.watchPosition(g => this.fix(g), e => { this.err = e.code === 1 ? 'Location permission denied.' : 'No GPS signal.'; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }); }
  stop() { if (this.id != null) navigator.geolocation.clearWatch(this.id); this.id = null; this.p = null; this.raw = null; }
  baro(h) { const t = Date.now(), dt = (t - this.hpaAt) / 1000, k = this.hpa == null || dt > 3 ? 1 : clamp(dt / 0.6, 0, 1), old = this.hpa; this.hpa = old == null ? h : old + (h - old) * k; if (old != null && dt > 0 && dt < 3) { const v = (pAlt(this.hpa, 1013.25) - pAlt(old, 1013.25)) / dt * 60; this.bvs = (this.bvs ?? 0) + (v - (this.bvs ?? 0)) * clamp(dt / 1.5, 0, 1); } this.hpaAt = t; }
  get hasBaro() { return this.hpa != null && Date.now() - this.hpaAt < 3000; }
  fix(g) {
    const c = g.coords, q = this.p, t = g.timestamp, dt = q ? (t - q.t) / 1000 : 0; if (q && dt < 0.2) return; this.err = null; this.at = Date.now();
    this.raw = c.altitude == null ? null : c.altitude / FT; const alt = this.raw == null ? null : this.raw + this.offset, m = q && dt < 10 ? inv(q, { lat: c.latitude, lon: c.longitude }) : null;
    const gs = c.speed != null && c.speed >= 0 ? c.speed * 3600 / NM : m ? m.d / dt * 3600 / NM : 0; let trk = c.heading != null && !Number.isNaN(c.heading) && gs > 5 ? c.heading : m && m.d > 15 ? m.brg : q?.trk ?? 0;
    const k = clamp(dt / 3, 0, 1), vs0 = q && alt != null && q.galt != null && dt > 0 ? (alt - q.galt) / dt * 60 : 0, vs = q ? q.vs + (vs0 - q.vs) * k : 0;
    const w = q && dt > 0 && gs > 30 ? n180(trk - q.trk) / dt : 0, b0 = clamp(Math.atan(gs * NM / 3600 * w * D / 9.81) / D, -45, 45), bank = q ? q.bank + (b0 - q.bank) * k : 0; if (q && dt > 0) this.dgs += ((gs - q.gs) / dt - this.dgs) * clamp(dt / 1.5, 0, 1); this.w = w;
    this.p = { lat: c.latitude, lon: c.longitude, alt: alt ?? q?.alt ?? 0, galt: alt, noAlt: alt == null, trk, hdg: trk, gs, ias: gs, vs, bank, pitch: gs > 30 ? Math.atan2(vs * FT / 60, gs * NM / 3600) / D : 0, t, acc: c.accuracy, vacc: c.altitudeAccuracy }; this.rec?.add(this.p); this.onfix?.(gs * NM / 3600, this.dgs * NM / 3600, w * D);
  }
  // Sima helyzet képkockánként. att: az Ahrs kimenete
  // hd: a készülék iránytűje (valódi irány) vagy null. Lassan és állva ez adja az irányt, mert ott nincs GPS-útirány; 10 csomó fölött a GPS.
  pose(att, hd = null) {
    const q = this.p; if (!q) return null; this.slow = q.gs < (this.slow ? 10 : 6); const age = clamp((Date.now() - this.at) / 1000, 0, 2.5), rate = att?.ok && q.gs > 30 ? att.turn : this.w, trk = n360(q.trk + rate * age), mv = q.gs > 3 ? offset(q, q.trk + rate * age / 2, q.gs * NM / 3600 * age) : q, b = this.hasBaro;
    const vs = b ? this.bvs ?? 0 : q.vs, mg = this.slow && hd != null, dir = mg ? hd : trk, alt = b ? pAlt(this.hpa, this.qnh) + this.bcorr : q.alt + vs / 60 * age;
    return { ...q, lat: mv.lat, lon: mv.lon, trk: dir, hdg: dir, mag: mg, alt, vs, noAlt: b ? false : q.noAlt, src: b ? 'BARO' : 'GPS', turn: rate, bank: att?.ok ? att.bank : q.bank, pitch: att?.ok ? att.pitch : q.pitch };
  }
  // elev: ismert tengerszint feletti magasság (láb), ahol állunk
  calibrate(elev) { let ok = false; if (this.raw != null) { this.offset = elev - this.raw; if (this.p) { this.p.alt = this.p.galt = elev; this.p.vs = 0; } ok = true; } if (this.hasBaro) { this.bcorr = elev - pAlt(this.hpa, this.qnh); ok = true; } return this.cal = ok; }
  ok() { return !!this.p && Date.now() - this.at < 3500; }
  latOk() { return this.ok() && this.p.acc != null && this.p.acc < 60; }
  gpOk() { return this.cal && this.latOk() && (this.hasBaro || (!this.p.noAlt && this.p.vacc != null && this.p.vacc <= 15)); }
}
