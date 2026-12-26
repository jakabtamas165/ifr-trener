import { inv, offset, n360, n180, NM, D } from './geo.js'; import { STN } from './nav.js'; import { dms } from './dms.js'; import { milChart } from './mil.js';
// ILS/LOC és VOR megközelítések (AIP Hungary, térképek és eljárásleírás). Az íveket 10 fokonkénti pontokkal közelítjük.
const ll = s => { const [a, b] = s.split(' '); return { lat: dms(a), lon: dms(b) }; };
const NDB = { DC: ll('472724.3 213347.0'), EN: ll('473159.7 214116.9'), PP: ll('460021.0 181358.0'), SME: ll('463956.9 171000.7') };
const L = (id, q, o = {}) => ({ id, lat: q.lat, lon: q.lon, pt: 'TF', role: '', fo: false, dir: null, pubBrg: null, pubNm: null, lo: null, hi: null, spd: null, seg: 'APP', ...o });
const at = a => ({ lo: a, hi: a }), min = a => ({ lo: a });
const M = (id, q, o) => L(id, q, { seg: 'MISSED', ...o });
const H = (id, q, crs, dir, alt) => L(id, q, { pt: 'HM', role: 'HOLD', seg: 'MISSED', lo: alt, hold: { fix: id, crs, dir, min: 1, alt } });
const rad = (v, r, d) => offset(STN[v], r + STN[v].decl, d * NM);
// pont egy vonalon (p0-ból brg irányban), ahol a DME d-t mutat; near: a távolabbi (true) vagy közelebbi metszés
function onLine(p0, brg, stn, d, from = 0) { const s = STN[stn], f = x => inv(offset(p0, brg, x), s.dme).d - s.shift - d * NM; let a = from * NM, h = 200; while (f(a) * f(a + h) > 0 && a < 90 * NM) a += h; let b = a + h; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; f(a) * f(m) <= 0 ? b = m : a = m; } return offset(p0, brg, a); }
function arc(center, brgA, brgB, cw, d, name, alt) { const out = [], tot = cw ? n360(brgB - brgA) : n360(brgA - brgB), n = Math.max(2, Math.round(tot / 10)); for (let i = 1; i < n; i++) out.push(L(name, offset(center, brgA + (cw ? 1 : -1) * tot * i / n, d * NM), { ...min(alt), role: 'ARC' })); return out; }
export function addConventional(AP, legsOf) {
  const rn = (a, r) => AP[a].apps.find(x => x.rwy === r && !x.adv) || AP[a].apps.find(x => x.rwy === r);
  const back = f => inv(f.fpap, f.ltp).brg; // a végső egyenesen kifelé
  const add = (apt, rwy, kind, st, crs, minima, tr, missedText, extra = {}) => {
    const s = STN[st], f0 = rn(apt, rwy).fas, build = Object.fromEntries(Object.entries(tr)), fas = { ...f0, gpa: 3, block: null, ...(extra.fas || {}) };
    if (s.type === 'LOC') { s.thr = f0.ltp; s.full = Math.min(3, Math.atan(105 / inv(s, f0.ltp).d) / D); }
    AP[apt].apps.push({ type: 'APP', conv: kind, rwy, name: `${kind === 'ILS' ? 'ILS' : 'VOR'} ${rwy}${extra.sfx || ''}`, chart: AP[apt].mil ? milChart(apt, extra.ch || kind + rwy + (extra.sfx || '').trim()) : kind === 'ILS' ? `ILS_OR_LOC_${rwy}` : `VOR_${rwy}`, fas, minima, types: kind === 'ILS' ? ['ILS', 'LOC'] : ['VOR'], trans: Object.fromEntries(Object.keys(tr).map(k => [k, []])), build, common: [], nav: { st, crs, ...(extra.nav || {}) }, missedText, info: extra.info, sdf: extra.sdf, mapDme: extra.mapDme });
  };
  const m3 = (a, b, c) => ({ A: a, B: b, C: c }), reuse = (r, names) => { const x = rn('LHBP', r); return Object.fromEntries(names.map(t => [t, legsOf(x, t)])); };
  // ---- LHBP
  const adv = 'The transition is RNAV 1 (GPS), the final uses the LOC signal.';
  add('LHBP', '31R', 'ILS', 'BPR', 307, m3([597, 790], [610, 790], [618, 790]), reuse('31R', ['OFENA', 'NICRA', 'ATICO']), rn('LHBP', '31R').missedText, { info: adv, nav: { st2: 'BUD' }, mapDme: 0.7 });
  add('LHBP', '31L', 'ILS', 'FHL', 307, m3([817, 820], [829, 820], [837, 840]), reuse('31L', ['FUTNA', 'ATICO', 'NICRA']), rn('LHBP', '31L').missedText, { info: adv + ' The minimum assumes a 2.5% climb gradient.', mapDme: 0.8 });
  add('LHBP', '13L', 'ILS', 'BPL', 127, m3([662, 870], [674, 870], [682, 870]), reuse('13L', ['GIFRA', 'ECMAN', 'CATUZ']), rn('LHBP', '13L').missedText, { info: adv + ' LOC only step-down: D 4.0 BPL, 1760 ft.', nav: { st2: 'BUD' }, mapDme: 0.8 });
  add('LHBP', '13R', 'ILS', 'FER', 127, m3([676, 960], [688, 960], [697, 960]), reuse('13R', ['TORAZ', 'CATUZ', 'ECMAN']), rn('LHBP', '13R').missedText, { info: adv, nav: { st2: 'MNR' }, mapDme: 0.7 });
  { const bud = STN.BUD, thr = rn('LHBP', '31R').fas.ltp, out = inv(bud, thr).brg, q = d => offset(bud, out, d * NM), t = onLine(STN.TPS, 135 + 5, 'BUD', 20, 5), b0 = inv(bud, t).brg;
    const legs = [L('TPS', STN.TPS, { pt: 'IF', role: 'IAF', ...min(5000) }), L('R135 TPS', t, min(4000)), ...arc(bud, b0, out, true, 20, 'D20 BUD', 3500), L('D20.0', q(20), min(3500)), L('D13.8', q(13.8), { role: 'IF', ...min(3000) }), L('D8.8 BUD', q(8.8), { role: 'FAF', ...at(2500) }), L('RW31R', thr, { role: 'MAPt', fo: true }),
      M('D1.5 BUD', offset(bud, out + 180, 1.5 * NM), { role: 'MATF', fo: true, spd: 185 }), M('TPS', STN.TPS, { pt: 'DF', dir: 'R', role: 'MAHF', ...at(3000), spd: 185 }), H('TPS', STN.TPS, 251, 'L', 3000)];
    add('LHBP', '31R', 'VOR', 'BUD', 307, m3([790], [790], [790]), { TPS: legs }, 'Climb to 3000 towards BUD, after station passage outbound on R 307, at D 1.5 BUD turn right direct TPS, hold at 3000. Max 185 KIAS.', { nav: { st2: 'TPS' }, mapDme: 2.5 });
    const in13 = n360(out + 180), z = d => offset(bud, in13, d * NM), t2 = onLine(STN.TPS, 303 + 5, 'BUD', 18, 5), b2 = inv(bud, t2).brg, f13 = rn('LHBP', '13L').fas, c13 = n360(in13 + 180);
    const l13 = [L('TPS', STN.TPS, { pt: 'IF', role: 'IAF', ...min(5000) }), L('R303 TPS', t2, min(5000)), ...arc(bud, b2, in13, false, 18, 'D18 BUD', 4000), L('D18.0', z(18), min(4000)), L('D14.6', z(14.6), { role: 'IF', ...min(4000) }), L('D8.8 BUD', z(8.8), { role: 'FAF', ...at(3500) }), L('BUD', bud, { role: 'MAPt', fo: true }),
      M('D4.4 BUD', offset(bud, c13, 4.4 * NM), { role: 'MATF', fo: true, spd: 185 }), M('TPS', STN.TPS, { pt: 'DF', dir: 'L', role: 'MAHF', ...at(3000), spd: 185 }), H('TPS', STN.TPS, 251, 'L', 3000)];
    add('LHBP', '13L', 'VOR', 'BUD', 127, m3([890], [890], [890]), { TPS: l13 }, 'Climb to 3000 outbound on R 127 BUD, at D 4.4 BUD turn left direct TPS, hold at 3000. Max 185 KIAS.', { nav: { st2: 'TPS' }, info: 'Step-down: D 3.4 BUD, 1760 ft. The missed approach point is BUD VOR.', sdf: [3.4, 1760], mapDme: 0 }); f13; }
  // ---- LHPR
  { const g = STN.GYR, t29 = rn('LHPR', '29').fas.ltp, t11 = rn('LHPR', '11').fas.ltp, o = inv(g, t29).brg, q = d => offset(g, o, d * NM), r90 = rad('GYR', 90, 14.4);
    const ms = [M('D1.5 GYR', q(1.5), { role: 'MATF', fo: true, spd: 200 }), M('R090 GYR', rad('GYR', 90, 7), { pt: 'DF', dir: 'L', spd: 200 }), M('D14.4 GYR', r90, { role: 'MAHF', ...min(4500) }), H('D14.4 GYR', r90, 95, 'R', 4500)];
    const l29 = ins => [L('GYR', g, { pt: 'IF', role: 'IAF', ...min(4500) }), L('D14.4 GYR', r90, min(ins ? 2100 : 2100)), ...arc(g, 95, o, true, 14.4, 'D14.4 ARC', 2100), L('R114 D14.4', q(14.4), { role: 'IF', ...min(2100) }), L('D9.4 GYR', q(9.4), { role: 'FAF', ...at(2100) }), L('RW29', t29, { role: 'MAPt', fo: true }), ...ms];
    const mt = 'Climb to 4500 inbound on R 114 GYR, at D 1.5 GYR turn left heading 045°, intercept R 090 GYR, hold at D 14.4 GYR at or above 4500. Max 200 KIAS.';
    add('LHPR', '29', 'ILS', 'GPR', 294, m3([637, 790], [649, 790], [658, 790]), { GYR: l29() }, mt, { nav: { st2: 'GYR' }, info: 'The intermediate arc uses GYR DME, so set GYR on NAV2.' });
    add('LHPR', '29', 'VOR', 'GYR', 294, m3([790], [790], [790]), { GYR: l29() }, mt, { info: 'Step-down: D 5.8 GYR, 960 ft.', sdf: [5.8, 960], mapDme: 4.3 });
    const i11 = inv(g, t11).brg, c = n360(i11 + 180), r257 = rad('GYR', 257, 7);
    add('LHPR', '11', 'VOR', 'GYR', 114, m3([840], [840], [840]), { GYR: [L('GYR', g, { pt: 'IF', role: 'IAF', ...min(4500), spd: 210 }), L('R257 D7', r257, min(2100)), ...arc(g, 262, c, true, 7, 'D7 ARC', 2100), L('R294 D7', offset(g, c, 7 * NM), { role: 'IF', ...min(2100) }), L('D1.9 GYR', offset(g, c, 1.9 * NM), { role: 'FAF', ...at(2100) }), L('RW11', t11, { role: 'MAPt', fo: true }),
      M('D11 GYR', offset(g, i11, 11 * NM), { role: 'MATF', fo: true, spd: 185 }), M('GYR', g, { pt: 'DF', dir: 'L', role: 'MAHF', ...min(4500), spd: 185 }), H('GYR', g, 299, 'R', 4500)] },
      'Climb to 4500 outbound on R 114 GYR, at D 11.0 GYR turn left direct GYR, hold at or above 4500. Max 185 KIAS.', { mapDme: 3.2 }); }
  // ---- LHPP
  { const f = rn('LHPP', '33').fas, b = back(f), q = d => onLine(f.ltp, b, 'PCS', d, 0.3), pp = NDB.PP, crs = n360(b + 180), mt = onLine(f.ltp, crs, 'PCS', 3.5, 1.5), out = n => onLine(pp, n + 5, 'PCS', 8.3, 3);
    const tail = [L('LOC 333', q(6.7), { pt: 'DF', dir: 'L', role: 'IF', ...min(2200) }), L('D4.9 PCS', q(4.9), { role: 'FAF', ...at(2200) }), L('RW33', f.ltp, { role: 'MAPt', fo: true }), M('D3.5 PCS', mt, { role: 'MATF', fo: true, spd: 185 }), M('QDM 035', offset(pp, 220, 4.9 * NM), { pt: 'DF', dir: 'L', spd: 185 }), M('PP', pp, { role: 'MAHF', ...at(4000) }), H('PP', pp, 338, 'L', 4000)];
    add('LHPP', '33', 'ILS', 'PCS', 333, m3([830, 960], [842, 960], [850, 960]), { PP: [L('PP', pp, { pt: 'IF', role: 'IAF', ...min(4000), spd: 185 }), L('D8.3 PCS', out(168), { fo: true, ...min(2500), spd: 185 }), ...tail.map(x => ({ ...x }))] },
      'Climb straight ahead to 4000, at D 3.5 PCS turn left heading 153°, at QDM 035 PP turn left to PP, hold at 4000. Max 185 KIAS.', { info: 'ADF also required: PP 412 kHz. Here the outbound leg is guided by GPS.', mapDme: 0.2 }); }
  // ---- LHSM
  { const f = rn('LHSM', '16').fas, b = back(f), q = d => onLine(f.ltp, b, 'SMK', d, 0.8), sme = NDB.SME, s = STN.SMK, c = n360(b + 180), t = onLine(sme, 305 + 5, 'SMK', 7.7, 3), b0 = inv(s.dme, t).brg, iF = q(7.7), b1 = inv(s.dme, iF).brg;
    add('LHSM', '16', 'ILS', 'SMK', 160, m3([600, 720], [612, 740], [620, 760]), { SME: [L('SME', sme, { pt: 'IF', role: 'IAF', ...min(4000), spd: 210 }), L('QDR 305', t, min(2100)), ...arc(s.dme, b0, b1, true, 7.7, 'D7.7 SMK', 2100), L('D7.7 LOC', iF, { role: 'IF', ...min(2100), spd: 185 }), L('D4.1 SMK', q(4.1), { role: 'FAF', ...at(1700) }), L('RW16', f.ltp, { role: 'MAPt', fo: true }),
      M('SME', sme, { fo: true }), M('D9.3 SMK', onLine(sme, 165, 'SMK', 9.3, 3), { role: 'MATF', fo: true, ...min(1800), spd: 210 }), M('SME', sme, { pt: 'DF', dir: 'R', role: 'MAHF', ...min(4000), spd: 210 }), H('SME', sme, 360, 'L', 4000)] },
      'Climb to 4000 towards SME, then QDR 160 SME, D 9.3 SMK at or above 1800, there turn right direct SME, hold at or above 4000. Max 210 KIAS.', { info: 'ADF also required: SME 436 kHz. LOC only step-down: D 2.2 SMK, 1100 ft.', mapDme: 0.7 }); }
  // ---- Katonai repülőterek (katonai AIP). Az íveken csak ott van magasság, ahol a térkép ír. Az ILS a szintén közölt RNP kezdő szakaszaira és megszakítására épül, a végső a küszöbig tart.
  const mil = (apt, r, st, crs, tch, ils, loc, dme, x = {}) => { const h = x.sfx || '', p = AP[apt].apps.find(a => a.name === `RNP ${r}${h}`), t = { ...p.fas.ltp }, cut = l => l.findIndex(z => z.role === 'MAPt');
    const tr = Object.fromEntries(Object.keys(p.trans).map(k => [k, legsOf(p, k).flatMap((z, i, l) => i === cut(l) ? [L('RW' + r, t, { role: 'MAPt', fo: true })] : i > cut(l) && x.ms ? [] : i === cut(l) + 1 ? [{ ...z, pubBrg: null, pubNm: null }] : [z]).concat(x.ms || [])]));
    add(apt, r, 'ILS', st, crs, m3([ils[0], loc], [ils[1], loc], [ils[2], loc]), tr, x.mt || p.missedText, { sfx: h, fas: { tch }, mapDme: dme, info: 'The first part and the missed approach need GPS (RNAV).' + (x.info || '') }); };
  { const W = r => AP.LHKE.apps.find(a => a.name === 'RNP ' + r), at22 = legsOf(W('12'), 'KE021').find(l => l.id === 'KE022'), c278 = offset(offset(at22, 213, 3.5 * NM), 283, 6 * NM);
    mil('LHKE', '12', 'KEW', 118, 54, [583, 593, 603], 750, 0.3, { mt: 'Climb to 5000 on heading 118°, at D 21.6 KET at or above 4500 turn right (max 210 KIAS) course 278°, then expect ATC.', ms: [{ ...at22, pubBrg: null, pubNm: null }, M('CRS 278', c278, { pt: 'DF', dir: 'R', role: 'MAHF', ...min(5000), spd: 210 })] });
    mil('LHKE', '30', 'KEE', 298, 56, [609, 619, 628], 720, 0.3, { info: ' LOC only step-down: 2.2 NM before the threshold, 1110 ft.' }); }
  mil('LHPA', '16', 'PCN', 155, 57, [675, 685, 695], 830, 0.3, { info: ' LOC only step-down: D 2.5 PCN, 1270 ft.' });
  mil('LHPA', '34', 'PCD', 335, 53, [715, 725, 735], 870, 0.3, { info: ' LOC only step-down: D 2.5 PCD, 1280 ft.' });
  mil('LHSN', '02', 'SZS', 15, 54, [492, 499, 509], 630, 0.3, { info: ' LOC only step-down: D 2.5 SZS, 1100 ft.' });
  mil('LHSN', '20', 'SZN', 195, 54, [492, 492, 492], 640, 0.3, { info: ' LOC only step-down: D 2.5 SZN, 1100 ft.' });
  mil('LHSN', '02', 'SZS', 15, 54, [492, 492, 492], 630, 0.3, { sfx: ' H', info: ' Helicopters only, max 120 KIAS. LOC only step-down: D 2.0 SZS, 930 ft.' });
  mil('LHSN', '20', 'SZN', 195, 54, [492, 492, 492], 640, 0.3, { sfx: ' H', info: ' Helicopters only, max 120 KIAS. LOC only step-down: D 2.0 SZN, 930 ft.' });
  { const k = STN.KET, f12 = rn('LHKE', '12').fas, f30 = rn('LHKE', '30').fas, r = (a, d) => rad('KET', a, d), P = (id, a, d, o) => L(id, r(a, d), o), lmm = ll('465422.6 194628.8');
    add('LHKE', '12', 'VOR', 'KET', 115, m3([780], [780], [780]), { KET: [L('KET', k, { pt: 'IF', role: 'IAF', ...min(7000), spd: 210 }), P('D5.0 KET', 220, 5, min(7000)), P('D10.0 KET', 220, 10, min(6000)), P('R220 D12', 220, 12), ...arc(k, 225, 265, true, 12, 'D12 ARC', null), P('R260 D12', 260, 12, min(5000)), ...arc(k, 265, 300, true, 12, 'D12 ARC', null), P('R295 D12', 295, 12), P('R295 D10', 295, 10, { role: 'IF', ...min(3500) }), P('D4.5 KET', 295, 4.5, { role: 'FAF', ...at(2000) }), L('KET', k, { role: 'MAPt', fo: true }),
      M('D18.0 KET', r(118, 18), { role: 'MAHF', fo: true, ...min(4000), spd: 220 })] }, 'Climb to 7000 on heading 118°, at D 18.0 KET at or above 4000 turn left (max 220 KIAS), then expect ATC.', { ch: 'VORDME12', fas: { fpap: offset(f12.ltp, 120, 2500) }, mapDme: 0, info: 'The missed approach point is KET VOR.' });
    add('LHKE', '30', 'VOR', 'KET', 297, m3([720], [720], [800]), { KET: [L('KET', k, { pt: 'IF', role: 'IAF', fo: true, ...min(7000), spd: 210 }), P('R127 D12.8', 127, 12.8, { fo: true, ...min(3000) }), P('D12.7 KET', 117, 12.7, { pt: 'DF', dir: 'L', role: 'IF', ...min(3000) }), P('D6.7 KET', 117, 6.7, { role: 'FAF', ...at(2000) }), L('LMM T', lmm, { role: 'MAPt', fo: true }),
      M('D8.0 KET', r(298, 8), { role: 'MATF', fo: true, ...min(2500), spd: 210 }), M('KET', k, { pt: 'DF', dir: 'R', role: 'MAHF', ...min(5000), spd: 210 })] }, 'Climb to 5000 on heading 298°, at D 8.0 KET at or above 2500 turn right back to KET (max 210 KIAS), then expect ATC. Needs a 3% climb gradient to 2500.', { ch: 'VORDME30', sdf: [3.9, 1110], mapDme: 2.3, info: 'Step-down: D 3.9 KET, 1110 ft. Category C flies outbound on R 134, here R 127 is drawn.' }); f30; }
  { const k = STN.PCT, r = (a, d) => rad('PCT', a, d), P = (id, a, d, o) => L(id, r(a, d), o), lmm = ll('472041.3 173038.3');
    add('LHPA', '16', 'VOR', 'PCT', 155, m3([830], [830], [830]), { 'D4.2 PCT': [P('D4.2 PCT', 335, 4.2, { pt: 'IF', role: 'IAF', fo: true, ...min(4000), spd: 230 }), P('R310 D9.2', 310, 9.2, { pt: 'DF', dir: 'R', ...min(3000) }), P('R335 PCT', 335, 8.4, { role: 'IF', ...min(3000) }), P('D4.2 FAF', 335, 4.2, { role: 'FAF', ...at(2000) }), L('PCT', k, { role: 'MAPt', fo: true }),
      M('D10.3 PCT', r(155, 10.3), { role: 'MATF', fo: true, ...min(2500), spd: 210 }), M('PCT', k, { pt: 'DF', dir: 'L', fo: true, ...min(4000), spd: 210 }), M('R311 PCT', r(311, 8), { role: 'MAHF', ...min(4000) })] }, 'Climb to 4000 on heading 155°, at D 10.3 PCT at or above 2500 turn left back to PCT (max 210 KIAS), then outbound on R 311. Needs a 3% climb gradient.', { ch: 'VORDME16', sdf: [1.6, 1190], mapDme: 0, info: 'Step-down: D 1.6 PCT, 1190 ft. The missed approach point is PCT VOR.' });
    const tail = () => [P('R155 D14', 155, 14, { role: 'IF', ...min(3500) }), P('D11.1 PCT', 155, 11.1, min(3500)), P('D8.0 PCT', 155, 8, { role: 'FAF', ...at(2500) }), L('LMM P', lmm, { role: 'MAPt', fo: true }), M('D8.4 PCT', r(335, 8.4), { role: 'MATF', fo: true, ...min(2500), spd: 220 }), M('PCT', k, { pt: 'DF', dir: 'L', role: 'MAHF', ...min(4500), spd: 220 })];
    add('LHPA', '34', 'VOR', 'PCT', 335, m3([890], [890], [890]), {
      SOMLO: [P('SOMLO', 196, 12, { pt: 'IF', role: 'IAF', ...min(4500), spd: 220 }), P('R196 D14', 196, 14), ...arc(k, 201, 160, false, 14, 'D14 ARC', null), ...tail()],
      BORZA: [P('BORZA', 115, 12, { pt: 'IF', role: 'IAF', ...min(4500), spd: 220 }), P('R115 D14', 115, 14), ...arc(k, 120, 160, true, 14, 'D14 ARC', null), ...tail()] },
      'Climb to 4500 on course 335°, at D 8.4 PCT at or above 2500 turn left back to PCT (max 220 KIAS), then expect ATC. Needs a 3% climb gradient to 2500.', { ch: 'VOR34', sdf: [4.2, 1300], mapDme: 2.4, info: 'Step-down: D 4.2 PCT, 1300 ft.' }); }
  // ---- LHDC
  { const f = rn('LHDC', '04R').fas, b = back(f), q = d => onLine(f.ltp, b, 'DCN', d, 0.5), dc = NDB.DC, c = n360(b + 180), o6 = 6, side = offset(dc, c + 90, 2.1 * NM);
    const tail = () => [L('LOC 042', q(8.2), { pt: 'DF', dir: 'R', role: 'IF', ...min(2500) }), L('D6.6 DCN', q(6.6), { role: 'FAF', ...at(2500) }), L('RW04R', f.ltp, { role: 'MAPt', fo: true }), M('D9.1 DCN', onLine(f.ltp, c, 'DCN', 9.1, 3), { role: 'MATF', fo: true, ...min(1700), spd: 220 }), M('DC', dc, { pt: 'DF', dir: 'R', role: 'MAHF', ...at(4000), spd: 220 }), H('DC', dc, 38, 'R', 4000)];
    add('LHDC', '04R', 'ILS', 'DCN', 42, m3([544, 670], [555, 670], [564, 670]), {
      'DC 222°': [L('DC', dc, { pt: 'IF', role: 'IAF', fo: true, ...min(5000), spd: 185 }), L('D10.1 DCN', onLine(side, b, 'DCN', 10.1, 3), { pt: 'DF', dir: 'R', fo: true, ...min(2500), spd: 185 }), ...tail()],
      'DC QDR 203°': [L('DC', dc, { pt: 'IF', role: 'IAF', ...min(5000), spd: 185 }), L('D10.1 DCN', onLine(dc, 203 + o6, 'DCN', 10.1, 3), { fo: true, ...min(2500), spd: 185 }), ...tail()] },
      'Climb straight ahead to 4000, D 9.1 DCN at or above 1700, there turn right direct DC, hold at 4000. Max 220 KIAS.', { info: 'ADF also required: DC 295 kHz. The QDR 203° base turn may only be flown with ATS approval.' }); }
}
