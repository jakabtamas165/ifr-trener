import { inv, offset, n360, NM, FT, D } from './geo.js';
// Virtuális RNP: a felhasználó által kért gyakorló-megközelítés. NEM publikált, akadály- és légtérvizsgálat nélkül.
export const VDEF = { nm: 4, gpa: 3.2, dh: 400, off: 0 };
export function virtualApp(f, rwy, o = {}) {
  const { nm, gpa, dh, off } = { ...VDEF, ...o }, r = f.rw.find(x => x[0] === rwy); f = { ...f, elev: r[7] ?? f.elev }; const thr = { lat: r[5], lon: r[6] }, tch = 50, tan = Math.tan(gpa * D), dDA = (dh - tch) * FT / tan;
  const crs = n360(r[1] + off), X = offset(thr, r[1] + 180, off ? dDA : 0), ltp = off ? offset(X, crs, dDA) : thr; // ferde végső: a DA pontjában metszi a pályatengelyt
  const at = d => offset(ltp, crs + 180, d), faf = at(nm * NM), iF = at((nm + 2) * NM), fAlt = Math.round((f.elev + tch + nm * NM * tan / FT) / 10) * 10;
  const L = (id, q, x) => ({ id, lat: q.lat, lon: q.lon, pt: 'TF', role: '', fo: false, dir: null, pubBrg: null, pubNm: null, lo: null, hi: null, spd: null, seg: 'APP', ...x }), n = rwy.slice(0, 2), up = Math.ceil((f.elev + 1000) / 100) * 100;
  const core = () => [L('VI' + n, iF, { role: 'IF', lo: fAlt }), L('VF' + n, faf, { role: 'FAF', lo: fAlt, hi: fAlt }), L((off ? 'VM' : 'RW') + n, ltp, { role: 'MAPt', fo: true }), L('VH' + n, offset(ltp, crs, 4 * NM), { role: 'MATF', fo: true, lo: up, seg: 'MISSED' })];
  const iaf = s => [L('V' + s + n, offset(iF, crs + (s === 'L' ? -90 : 90), 3 * NM), { pt: 'IF', role: 'IAF', lo: fAlt }), ...core()];
  return { type: 'APP', virtual: true, rwy, name: `VRNP ${rwy}`, fas: { ltp, fpap: offset(ltp, crs, Math.max(2743, r[2])), elev: f.elev, tch, gpa, block: null }, types: ['V-LPV'], minima: { A: [f.elev + dh], B: [f.elev + dh], C: [f.elev + dh] }, dh, off, crs, rwyCrs: r[1],
    trans: { 'Straight-in': [], 'From left': [], 'From right': [] }, build: { 'Straight-in': [L('VA' + n, at((nm + 5) * NM), { pt: 'IF', role: 'IAF', lo: fAlt }), ...core()], 'From left': iaf('L'), 'From right': iaf('R') }, common: [], missedText: `Climb on runway track to at or above ${up} ft, then visually to the local traffic circuit.` };
}
