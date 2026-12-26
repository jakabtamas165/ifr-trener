import { inv, offset, n180, n360, clamp, NM, FT, D } from './geo.js';
import { dms } from './dms.js';
// Rádiónavigációs adók, AIP Hungary AD 2.19. A jelet GPS-helyzetből számoljuk (gyakorlójel), rádióvétel nincs.
const P = s => { const [a, b] = s.split(' '); return { lat: dms(a), lon: dms(b) }; };
const S = {
  BUD: ['VOR', 117.3, '472701.6 191458.0', '472701.4 191457.5', 5], TPS: ['VOR', 115.9, '472935.7 192646.4', '472935.8 192645.8', 5], MNR: ['VOR', 112.5, '472005.0 192419.7', '472004.7 192420.1', 5],
  GYR: ['VOR', 115.1, '473932.8 174327.7', '473932.4 174327.6', 5], BKS: ['VOR', 115.8, '464759.9 210426.0', '464759.9 210426.0', 6], NYR: ['VOR', 116.1, '475928.3 214133.2', '475928.3 214133.2', 6],
  BPR: ['LOC', 109.5, '472651.3 191514.7', '472525.8 191723.5', 307, 'LHBP', '31R'], FHL: ['LOC', 111.5, '472702.3 191303.4', '472555.1 191443.1', 307, 'LHBP', '31L'],
  BPL: ['LOC', 109.15, '472514.9 191750.4', '472638.7 191544.2', 127, 'LHBP', '13L'], FER: ['LOC', 110.5, '472541.3 191514.5', '472651.9 191330.0', 127, 'LHBP', '13R'],
  GPR: ['LOC', 111.35, '473802.5 174724.8', '473727.8 174843.9', 294, 'LHPR', '29'], PCS: ['LOC', 108.35, '455952.2 181413.3', '455905.3 181434.9', 333, 'LHPP', '33'],
  KET: ['VOR', 114.15, '465536.2 194336.6', '465536.2 194336.6', 5], PCT: ['VOR', 114.75, '472253.4 172926.7', '472253.4 172926.7', 5],
  KEW: ['LOC', 111.3, '465436.5 194557.2', '465522.2 194423.5', 118, 'LHKE', '12'], KEE: ['LOC', 109.95, '465530.5 194354.6', '465449.7 194537.2', 298, 'LHKE', '30'],
  PCN: ['LOC', 108.55, '472104.0 173026.3', '472219.1 172953.5', 155, 'LHPA', '16'], PCD: ['LOC', 110.35, '472235.5 172938.3', '472121.8 173010.1', 335, 'LHPA', '34'],
  SZS: ['LOC', 110.75, '470801.1 201430.3', '470702.9 201351.0', 15, 'LHSN', '02'], SZN: ['LOC', 109.55, '470643.1 201345.9', '470744.2 201414.6', 195, 'LHSN', '20'],
  SMK: ['LOC', 108.75, '464022.8 170950.9', '464140.6 170927.1', 160, 'LHSM', '16'], DCN: ['LOC', 110.1, '472953.5 213749.6', '472902.6 213618.6', 42, 'LHDC', '04R'],
};
export const STN = {};
for (const [id, [type, f, a, d, x, apt, rwy]] of Object.entries(S)) STN[id] = { id, type, freq: f, ...P(a), dme: P(d), shift: id === 'DCN' ? 320 : 0, ...(type === 'VOR' ? { decl: x } : { crs: x, apt, rwy }) };
export const fmt = f => f.toFixed(2);
// az ILS-sáv teljes kitérése a küszöbnél 105 m, legfeljebb 3 fok: a pálya bekötésekor (conv.js) számoljuk
export const VOR_FULL = 10, GS_HALF = 0.24;
export class Nav {
  constructor() { this.r = [{ act: 113.0, sby: 113.0, crs: 360 }, { act: 113.0, sby: 113.0, crs: 360 }]; this.src = 'GPS'; }
  swap(i) { const r = this.r[i]; [r.act, r.sby] = [r.sby, r.act]; }
  // Mit vesz a rádió ezen a helyen? VOR 100 NM, ILS 25 NM / ±35 fok
  station(i, p) {
    let best = null; for (const s of Object.values(STN)) { if (Math.abs(s.freq - this.r[i].act) > 0.001) continue; const g = inv(s, p), lim = s.type === 'VOR' ? 100 : 25; if (g.d > lim * NM) continue;
      if (s.type === 'LOC' && s.thr && Math.abs(n180(inv(s, s.thr).brg - g.brg)) > 35) continue; if (!best || g.d < best.g.d) best = { s, g }; }
    return best;
  }
  read(i, p) {
    const c = this.r[i], q = this.station(i, p); if (!q) return { flag: true, freq: c.act, crs: c.crs }; const { s, g } = q, dme = Math.max(0, Math.hypot(inv(s.dme, p).d, (p.alt - 500) * FT) - s.shift) / NM;
    if (s.type === 'LOC') { const crsT = inv(s.thr, s).brg, dev = n180(g.brg - (inv(s, s.thr).brg)), a = -dev; return { id: s.id, type: 'LOC', freq: c.act, crs: c.crs, crsT, ang: a, full: s.full, cdi: clamp(a / s.full, -1.25, 1.25), dme, d: g.d }; }
    const rad = n360(g.brg - s.decl), e = n180(rad - c.crs), to = Math.abs(e) > 90, a = to ? -n180(e - 180) : e; // + : a beállított iránytól jobbra
    return { id: s.id, type: 'VOR', freq: c.act, crs: c.crs, crsT: n360(c.crs + s.decl), radial: rad, to, ang: a, full: VOR_FULL, cdi: clamp(a / VOR_FULL, -1.25, 1.25), dme, d: g.d };
  }
  // A növendék beállításai: frekvencia, irány, jelforrás. Amíg hibás, nincs vezetés.
  check(ap, p) {
    const s = STN[ap.nav.st], r = this.r[0], x = this.read(0, p), e = [];
    if (Math.abs(r.act - s.freq) > 0.001) e.push('NAV1 FREQUENCY'); else if (x.flag) e.push('NAV1: NO SIGNAL');
    if (Math.abs(n180(r.crs - ap.nav.crs)) > 2) e.push('CRS SETTING'); if (this.src !== 'NAV1') e.push('CDI NOT NAV1');
    return { ok: !e.length, errs: e, x };
  }
}
