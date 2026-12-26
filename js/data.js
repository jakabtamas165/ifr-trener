import { ENR, VFR, FIR } from './points.js'; import { MW, milAirports } from './mil.js';
import { inv, offset } from './geo.js'; import { W2, addRoutes } from './sidstar.js';
import { FIELDS } from './fields.js'; import { dms } from './dms.js'; import { addConventional } from './conv.js';
// Forrás: AIP Hungary (HungaroControl), hatályos 2026-11-26. Kézzel átírva a térképek kódtáblájából,
// a test/data.test.mjs a közölt irányokkal, távolságokkal és FAS adatblokkokkal veti össze.
// Leg: [típus, pont, szerep, flags, közölt irány T, közölt NM, magasság, max IAS]
// flags: O = fly-over, L/R = kötelező fordulóirány. Magasság: @ pontosan, + legalább, - legfeljebb, "a:b" között.
export const AIRAC = { from: '2026-11-26', next: '2027-01-21' };

const W = {
  DC001:'472724.2 213346.9', DC031:'472252.9 213948.3', DC032:'471900.5 213053.1', DC033:'472238.8 212602.3',
  DC021:'472459.7 212951.3', DC022:'472853.0 213610.9', DC034:'473458.0 214609.8', DC002:'473231.6 215205.1',
  DC003:'473552.5 214738.8', DC004:'473301.3 214257.5', DC005:'472940.7 213728.9', DC006:'472310.7 212655.8',
  DC007:'473436.6 214534.6', DC008:'473159.7 214117.0', DC009:'472249.4 214650.0', DC010:'472224.9 214215.8',
  DC012:'472054.3 214304.4', DC013:'472501.3 212954.9', DC014:'471757.2 213910.3', DC015:'473551.1 214225.6',
  DC016:'472025.3 214345.6', DC017:'471909.5 213829.2', DC018:'471958.2 213008.1', DC030:'473951.1 214039.8',
  NARKA:'471454.5 215135.8', PERIT:'474718.0 213722.0', VERIG:'471020.0 214329.0',
  GYR:'473932.8 174327.7', PR014:'473817.4 180425.7', PR015:'473230.2 180154.4', PR016:'473222.9 174924.5',
  PR117:'473603.8 174033.6', PR118:'473843.1 173333.9', PR119:'474212.3 173627.7', PR028:'474029.5 174058.7',
  RW11:'473758.3 174735.6', PR022:'473536.7 175345.6', PR115:'473312.7 180001.4', PR133:'473456.0 175532.4',
  RW29:'473726.0 174900.3', PR025:'473854.3 174508.2', PR026:'473849.6 175535.4',
  SM001:'464002.6 170535.5', SM002:'464750.3 165926.9', SM003:'464907.0 170631.1', SM014:'464534.9 170752.1',
  SM005:'464150.1 170917.6', SM006:'463238.9 171246.8', SM007:'463753.0 170554.2', SM008:'463140.7 170537.8',
  SM009:'463257.0 171240.0', SM010:'463643.8 171114.1', SM011:'464031.8 170947.4', SM012:'464827.6 170646.1',
  PP001:'460021.0 181358.0', PP002:'460531.2 181838.1', PP003:'461008.4 181553.5', PP004:'460813.7 180914.8',
  PP005:'460454.2 181113.7', RW15:'455943.6 181418.3', PP006:'455353.8 181745.5', PP007:'455729.1 180927.4',
  PP020:'454921.7 181242.0', PP010:'455310.5 182555.6', PP011:'455116.3 181918.6', PP012:'455435.9 181720.6',
  RW33:'455858.7 181445.0', PP013:'460145.0 181306.2', PP014:'455241.2 181043.8',
  BC001:'463953.6 210954.3', BC007:'464957.8 211549.1', BC008:'464929.4 210834.1', BC019:'464556.1 210903.8',
  RW17L:'464121.1 210942.2', BC011:'463141.3 211102.5', BC012:'463540.1 210415.2', BC002:'463206.3 210445.2',
  BC003:'463230.8 211055.7', BC014:'463604.7 211026.1', RW35R:'464039.2 210948.0', BC006:'464715.8 210852.8',
  GIFRA:'474447.6 184558.3',
  BP766:'474052.8 185224.1',
  BP765:'473651.5 185859.1',
  BP764:'473257.9 190519.9',
  BP763:'472405.1 191943.0',
  ECMAN:'473231.5 185309.4',
  CATUZ:'474033.0 190358.1',
  TORAZ:'474409.7 184505.9',
  BP756:'474015.8 185135.1',
  BP755:'473613.8 185809.0',
  BP754:'473315.7 190257.2',
  BP753:'472417.0 191730.7',
  FUTNA:'470908.2 194146.4',
  BP856:'471300.0 193537.3',
  BP855:'471703.4 192908.0',
  BP854:'472135.4 192151.1',
  ATICO:'471322.3 192410.5',
  NICRA:'472122.3 193457.8',
  OFENA:'470946.0 194238.1',
  BP866:'471338.1 193628.7',
  BP865:'471741.5 192959.5',
  BP864:'472104.1 192434.4',
  BP863:'472801.0 191321.8',
  BEREV:'472414.9 193021.2',
  BP329:'472149.1 192704.2',
  BP331:'472233.1 192211.2',
  ODVAS:'471615.0 191934.7',
  BP328:'471918.7 192341.6',
  RW13L:'472643.5 191527.2',
  RW13R:'472655.3 191314.7',
  RW31L:'472549.7 191500.9',
  RW31R:'472522.6 191737.9',
  TPS:'472935.7 192646.4',
  NYR:'475928.3 214133.2', NY194:'480246.9 214737.8', NY193:'480746.7 214748.7', NY192:'480752.3 214150.5',
  NY191:'480422.5 214143.3', RW18:'475918.7 214132.9', NY180:'475216.6 214118.5', NY374:'475517.6 213527.7',
  NY373:'475017.9 213518.1', NY372:'475012.5 214114.2', NY371:'475342.3 214121.4', RW36:'475846.2 214131.8',
  NY360:'480548.3 214146.3',
};
export { dms };
export const WPT = {};
export const VRP = [];
for (const k in { ...W2, ...MW }) if (W[k] || W2[k] && MW[k]) throw new Error('kettős pont ' + k);
for (const [id, s] of Object.entries({ ...ENR, ...Object.assign({}, ...Object.values(VFR)), ...W, ...W2, ...MW })) { const [a, b] = s.split(' '); WPT[id] = { id, lat: dms(a), lon: dms(b) }; }
for (const a in VFR) for (const id in VFR[a]) VRP.push({ ...WPT[id], apt: a }); for (const id of FIR) VRP.push({ ...WPT[id], fir: true });
// Irányra emelkedés (VM leg): 10 NM-re kitett segédpont, a folytatás radarvektor
WPT.HDG307 = { id: 'HDG307', ...offset(WPT.RW31L, 312.4, 18520) }; WPT.HDG160 = { id: 'HDG160', ...offset(WPT.BP753, 165, 18520) };

// FAS: LTP, FPAP, küszöbmagasság (m, MSL), TCH (ft), siklószög, ellenőrző adatblokk az AIP-ből.
const F = (ltp, fpap, elevM, tch, gpa, block) => { const p = s => { const [a, b] = s.split(' '); return { lat: dms(a), lon: dms(b) }; }; return { ltp: p(ltp), fpap: p(fpap), elev: elevM / 0.3048, tch, gpa, block }; };
const L = s => s.trim().split('\n').map(r => r.trim().split(/\s*,\s*/));
const app = (rwy, name, fas, minima, trans, common, hold, missedText) => ({ type: 'APP', rwy, name, fas, minima, trans, common: L(common), hold, missedText });
// minima: [LPV, LNAV/VNAV, LNAV] kategóriánként

export const AIRPORTS = {
  LHBP: { name: 'Budapest Liszt Ferenc', lat: dms('472622'), lon: dms('191543'), elev: 496, var: 5, freq: 'APP 122.980, TWR 118.715, ATIS 132.380',
    note: 'Training flights must be requested 1–3 days in advance (AOCC, +36 1 296 7421) and coordinated with the tower on the day (+36 1 293 4600). Only direction 31, runway 31R can be approved, not direction 13.',
    rwys: [['13L', '31R'], ['13R', '31L']],
    apps: [
      app('31R', 'RNP Z 31R', F('472522.6200 191737.8800', '472644.5930 191525.4275', 126.9, 49.2, 3.0, '10 10 02 08 0C 5F D0 00 02 31 33 05 78 0A 5A 14 B0 AF 47 08 AD 1A 6A 80 02 37 F5 FB 2C 81 2C 01 64 07 C8 AF 17 43 EB 2D'),
        { A: [597, 673, 790], B: [610, 686, 790], C: [618, 694, 790] },
        { OFENA: L(`IF,OFENA,IAF,,,,+5000,
                    TF,BP866,,,312.6,5.7,+4000,230
                    TF,BP865,IF,,312.5,6.0,+3000,230`),
          NICRA: L(`IF,NICRA,IAF,,,,+4000,230
                    TF,BP865,IF,,222.5,5.0,+3000,230`),
          ATICO: L(`IF,ATICO,IAF,,,,+4000,230
                    TF,BP865,IF,,042.6,5.9,+3000,230`) },
        `TF,BP864,FAF,,312.5,5.0,@2500,
        TF,RW31R,MAPt,O,312.4,6.4,,
        TF,BP863,MATF,O,312.3,3.9,,185
        DF,TPS,MAHF,R,,,@3000,185`, { fix: 'TPS', crs: 251, dir: 'L', min: 1, alt: 3000 },
        'Climb to BP863, turn right direct TPS, climb to 3000, hold over TPS at 3000. Max 185 KIAS.'),
      { ...app('31R', 'RNP Y 31R', F('472522.6200 191737.8800', '472644.5930 191525.4275', 126.9, 49.2, 3.0, null),
        { A: [null, null, 1300], B: [null, null, 1300], C: [null, null, 1300] },
        { BEREV: L(`IF,BEREV,IAF,,,,+3000,180
                    TF,BP329,IF,,222.5,3.3,+2300,180
                    TF,BP331,FAF,,282.5,3.4,+1800,165`),
          ODVAS: L(`IF,ODVAS,IAF,,,,+3000,180
                    TF,BP328,IF,,042.5,4.2,+2300,180
                    TF,BP331,FAF,,342.5,3.4,+1800,165`) },
        `TF,RW31R,MAPt,O,312.4,4.2,,
        TF,BP863,MATF,O,312.3,3.9,,
        DF,TPS,MAHF,R,,,@3000,185`, { fix: 'TPS', crs: 251, dir: 'L', min: 1, alt: 3000 },
        'Climb to BP863, turn right direct TPS, climb to 3000, hold over TPS at 3000. Max 185 KIAS.'),
        adv: true, info: 'LNAV only, with visual completion: requires VMC, 1500 ft AGL ceiling and 5 km visibility. Vertical indication is advisory.' },
      app('31L', 'RNP 31L', F('472549.7100 191500.8900', '472655.6755 191314.1980', 136.7, 49.2, 3.0, '10 10 02 08 0C DF 00 00 01 31 33 05 1C DE 5A 14 34 E5 42 08 0F 1B 5B 03 02 78 BE FC 2C 81 2C 01 64 02 C8 AF 7A 70 EE 20'),
        { A: [817, 817, 910], B: [829, 829, 910], C: [837, 848, 910] },
        { FUTNA: L(`IF,FUTNA,IAF,,,,+5000,
                    TF,BP856,,,312.6,5.7,+4000,230
                    TF,BP855,IF,,312.5,6.0,+3000,230`),
          ATICO: L(`IF,ATICO,IAF,,,,+4000,230
                    TF,BP855,IF,,042.5,5.0,+3000,230`),
          NICRA: L(`IF,NICRA,IAF,,,,+4000,230
                    TF,BP855,IF,,222.5,5.9,+3000,230`) },
        `TF,BP854,FAF,,312.4,6.7,@2500,
        TF,RW31L,MAPt,O,312.4,6.3,,
        TF,HDG307,MATF,O,,,@3000,`, null,
        'Climb on runway track (307°) to 3000, then expect radar vectors.'),
      app('13L', 'RNP 13L', F('472643.5200 191527.1800', '472521.5520 191739.6190', 151.3, 49.2, 3.0, '10 10 02 08 0C CD 00 00 01 33 31 05 80 82 5C 14 98 B2 43 08 A1 1B A0 7F FD AE 0A 04 2C 81 2C 01 64 07 C8 AF B7 29 71 10'),
        { A: [662, 795, 870], B: [674, 807, 880], C: [682, 815, 900] },
        { GIFRA: L(`IF,GIFRA,IAF,,,,+6000,
                    TF,BP766,,,132.1,5.8,+6000,230
                    TF,BP765,IF,,132.2,6.0,+4000,230`),
          ECMAN: L(`IF,ECMAN,IAF,,,,+5000,230
                    TF,BP765,IF,,042.3,5.9,+4000,230`),
          CATUZ: L(`IF,CATUZ,IAF,,,,+5000,230
                    TF,BP765,IF,,222.3,5.0,+4000,230`) },
        `TF,BP764,FAF,,132.2,5.8,@3500,
        TF,RW13L,MAPt,O,132.4,9.3,,
        TF,BP763,MATF,O,132.4,3.9,,185
        DF,TPS,MAHF,L,,,@3000,185`, { fix: 'TPS', crs: 251, dir: 'L', min: 1, alt: 3000 },
        'Climb to BP763, turn left direct TPS, climb to 3000, hold over TPS at 3000. Max 185 KIAS.'),
      app('13R', 'RNP 13R', F('472655.3400 191314.7300', '472547.9550 191503.7180', 136.6, 49.2, 3.0, '10 10 02 08 0C 4D 00 00 02 33 31 05 D8 DE 5C 14 D4 A7 3F 08 0E 1B 8E F1 FD 78 53 03 2C 81 2C 01 64 0B C8 AF C3 C6 1F 72'),
        { A: [676, 725, 960], B: [688, 737, 960], C: [697, 746, 960] },
        { TORAZ: L(`IF,TORAZ,IAF,,,,+6000,
                    TF,BP756,,,131.7,5.9,+6000,230
                    TF,BP755,IF,,132.3,6.0,+4000,230`),
          CATUZ: L(`IF,CATUZ,IAF,,,,+5000,230
                    TF,BP755,IF,,222.3,5.8,+4000,230`),
          ECMAN: L(`IF,ECMAN,IAF,,,,+5000,230
                    TF,BP755,IF,,042.4,5.0,+4000,230`) },
        `TF,BP754,FAF,,132.4,4.4,@3500,
        TF,RW13R,MAPt,O,132.3,9.4,,
        TF,BP753,MATF,O,132.4,3.9,,
        TF,HDG160,,O,,,@3000,`, null,
        'Climb to BP753, turn right heading 160°, climb to 3000, then expect radar vectors.'),
    ], sids: [], stars: [] },
  LHDC: { name: 'Debrecen', lat: dms('472920'), lon: dms('213655'), elev: 361, var: 6, freq: 'Debrecen Info 125.910',
    note: 'Training flights only by prior arrangement with the airport (OPS) and AFIS. Circling NW is prohibited.',
    rwys: [['04R', '22L']],
    apps: [
      app('04R', 'RNP 04R', F('472853.0100 213610.8700', '472947.3095 213739.4325', 108.2, 55, 3.4, '10 03 04 08 0C 44 00 00 01 34 30 05 24 76 60 14 EC 60 45 09 D4 19 37 A8 01 E5 B3 02 26 02 54 01 64 00 C8 AF 58 36 6F 30'),
        { A: [550, 578, 670], B: [562, 591, 670], C: [573, 625, 680] }, { DC001: [] },
        `IF,DC001,IAF,,,,@5000,220
        TF,DC031,,,137.9,6.1,+4500,220
        TF,DC032,,,237.4,7.2,+3400,220
        TF,DC033,IF,,317.9,4.9,+2800,180
        TF,DC021,FAF,,047.8,3.5,@2500,
        TF,DC022,MAPt,O,047.8,5.8,,
        TF,DC034,MATF,O,047.9,9.1,+1700,220
        DF,DC001,MAHF,R,,,@4000,220`, { fix: 'DC001', crs: 38, dir: 'R', min: 1, alt: 4000 },
        'Climb straight ahead to 4000. DC034 at or above 1700, then turn right direct DC001, hold at 4000.'),
      app('22L', 'RNP 22L', F('472940.7420 213728.8520', '472852.9925 213610.7885', 109.8, 49.2, 3.0, '10 03 04 08 0C D6 00 00 01 32 32 05 0C EB 61 14 28 C2 47 09 E4 19 F5 8A FE 21 9E FD 2C 81 2C 01 64 00 C8 FA E3 55 64 04'),
        { A: [595, 651, 790], B: [607, 663, 790], C: [615, 671, 790] }, { DC001: [] },
        `IF,DC001,IAF,,,,@5000,220
        TF,DC002,,,067.4,13.4,+2500,220
        TF,DC003,IF,,318.1,4.5,+2500,180
        TF,DC004,FAF,,228.0,4.3,@2000,
        TF,DC005,MAPt,O,228.0,5.0,,
        TF,DC006,MATF,O,227.8,9.7,+2000,220
        DF,DC001,MAHF,L,,,@4000,220`, { fix: 'DC001', crs: 38, dir: 'R', min: 1, alt: 4000 },
        'Climb straight ahead to 4000. DC006 at or above 2000, then turn left direct DC001, hold at 4000.'),
    ],
    sids: [
      { rwy: '04R', name: 'PERIT7D', pdg: 5.9, legs: L(`CF,DC008,,O,,,-3000,
        TF,DC007,,O,,,,230
        DF,DC008,,OR,,,5000:9000,
        TF,PERIT,,,,,+10000,`) },
      { rwy: '04R', name: 'NARKA7D', pdg: 7.4, legs: L(`CF,DC008,,O,,,-3000,230
        DF,DC009,,R,,,,250
        TF,NARKA,,,,,,`) },
      { rwy: '04R', name: 'VERIG7D', pdg: 5.5, legs: L(`CF,DC008,,O,,,-3000,230
        DF,DC010,,R,,,,
        TF,VERIG,,,,,10000:13000,`) },
      { rwy: '22L', name: 'PERIT4D', pdg: 6.2, legs: L(`CF,DC001,,O,,,,230
        DF,DC008,,OL,,,5000:9000,
        TF,PERIT,,,,,+10000,`) },
      { rwy: '22L', name: 'NARKA4D', pdg: 6.7, legs: L(`CF,DC013,,O,,,,230
        DF,DC012,,L,,,-9000,250
        TF,NARKA,,,,,+10000,`) },
      { rwy: '22L', name: 'VERIG4D', pdg: 6.5, legs: L(`CF,DC013,,O,,,,230
        DF,DC014,,OL,,,-9000,250
        TF,VERIG,,,,,10000:13000,`) },
    ],
    // közölt mágneses irány itt +6 fokkal valódira számolva
    stars: [
      { name: 'PERIT7A', legs: L(`IF,PERIT,,,,,,250
        TF,DC030,,,163,7.8,+11000,250
        TF,DC015,,,163,4.2,+5500,250
        TF,DC001,,,215,10.3,+5000,250`) },
      { name: 'NARKA7A', legs: L(`IF,NARKA,,,,,,250
        TF,DC016,,,316,7.7,5000:9000,250
        TF,DC018,,,267,9.3,,250
        TF,DC001,,,018,7.8,+5000,250`) },
      { name: 'VERIG7A', legs: L(`IF,VERIG,,,,,,250
        TF,DC017,,,339,9.5,5000:9000,250
        TF,DC018,,,278,5.7,,250
        TF,DC001,,,018,7.8,+5000,250`) },
    ] },
  LHPR: { name: 'Győr-Pér', lat: dms('473742'), lon: dms('174818'), elev: 426, var: 5.4, freq: 'Pér Information 129.910', note: 'Parallel and offset entries to the PR014 hold are prohibited.', rwys: [['11', '29']],
    apps: [
      app('11', 'RNP 11', F('473758.3400 174735.6300', '473726.0200 174900.3000', 126.5, 50, 3.0, '10 12 10 08 0C 0B 00 00 01 31 31 05 88 1A 71 14 9C D2 A2 07 AC 1A 80 03 FF 7C 95 02 F4 01 2C 01 64 00 C8 FA EE 41 C1 02'),
        { A: [639, 664, 820], B: [651, 673, 820], C: [659, 682, 820] }, { GYR: [] },
        `IF,GYR,IAF,,,,-9000,240
        TF,PR014,,,095.2,14.2,+6000,240
        TF,PR015,,R,196.4,6.0,+6000,240
        TF,PR016,,,269.1,8.5,+6000,240
        TF,PR117,,,301.5,7.0,+4900,
        TF,PR118,,,299.3,5.4,+3600,210
        TF,PR119,IF,,029.3,4.0,+2100,180
        TF,PR028,FAF,,119.4,3.5,+2100,
        TF,RW11,MAPt,O,119.5,5.1,,
        TF,PR022,MATF,,119.5,4.8,,210
        TF,PR014,MAHF,L,069.7,7.7,+2000,210`, { fix: 'PR014', crs: 95.2, dir: 'R', min: 1, alt: 2000 },
        'Climb to PR022, turn left to PR014, hold at or above 2000. Max 210 KIAS.'),
      app('29', 'RNP 29', F('473726.0200 174900.3000', '473758.3400 174735.6300', 129.8, 56.1, 3.0, '10 12 10 08 0C 1D 00 00 01 39 32 05 08 1E 70 14 18 68 A5 07 CD 1A 80 FC 00 84 6A FD 56 81 2C 01 64 00 C8 AF 6C 80 8E B4'),
        { A: [637, 653, 790], B: [649, 664, 790], C: [658, 679, 790] }, { GYR: [] },
        `IF,GYR,IAF,,,,-9000,240
        TF,PR014,,,095.2,14.2,+4000,230
        TF,PR115,IF,,210.4,5.9,+2100,180
        TF,PR133,FAF,,299.5,3.5,+2100,
        TF,RW29,MAPt,O,299.5,5.1,,
        TF,PR025,MATF,O,299.4,3.0,,185
        DF,PR026,MATF,L,,,+3300,210
        TF,PR014,MAHF,R,095.2,6.0,+4000,210`, { fix: 'PR014', crs: 95.2, dir: 'R', min: 1, alt: 4000 },
        'Climb to PR025, turn left direct PR026 at or above 3300, continue to PR014, hold at or above 4000. Max 185, then 210 KIAS.'),
    ], sids: [], stars: [] },
  LHSM: { name: 'Hévíz-Balaton', lat: dms('464111'), lon: dms('170932'), elev: 408, var: 5, freq: 'Balaton Info 134.585', note: '', rwys: [['16', '34']],
    apps: [
      app('16', 'RNP 16', F('464150.1430 170917.6120', '464031.8170 170947.4020', 124.5, 57.7, 3.0, '10 0D 13 08 0C 10 00 00 02 36 31 05 7E 50 0A 14 58 B1 5C 07 A9 1A 14 9C FD BC E8 00 60 81 2C 01 64 00 C8 AF 97 61 49 B9'),
        { A: [600, 638, 760], B: [612, 650, 760], C: [620, 658, 760] }, { SM001: [] },
        `IF,SM001,IAF,,,,+4000,210
        TF,SM002,,,331.5,8.9,+2100,210
        TF,SM003,IF,,075.3,5.0,+2100,185
        TF,SM014,FAF,,165.3,3.7,+1700,
        TF,SM005,MAPt,O,165.3,3.9,,
        TF,SM006,MATF,O,165.4,9.5,+1800,210
        DF,SM001,MAHF,R,,,+4000,210`, { fix: 'SM001', crs: 345, dir: 'L', min: 1, alt: 4000 },
        'Climb to SM006 at or above 1800, turn right direct SM001, hold at or above 4000. Max 210 KIAS.'),
      app('34', 'RNP 34', F('464031.8170 170947.4020', '464150.1430 170917.6120', 121.5, 50, 3.0, '10 0D 13 08 0C 22 00 00 02 34 33 05 92 EC 07 14 14 9A 5D 07 8B 1A EC 63 02 44 17 FF F4 01 2C 01 64 00 C8 FA 9C 0D 12 1F'),
        { A: [625, 661, 790], B: [637, 673, 790], C: [645, 682, 790] }, { SM007: [] },
        `IF,SM007,IAF,,,,+4000,210
        TF,SM008,,,181.7,6.2,+2100,210
        TF,SM009,IF,,075.4,5.0,+2100,185
        TF,SM010,FAF,,345.4,3.9,+1700,
        TF,SM011,MAPt,O,345.3,3.9,,
        TF,SM012,MATF,O,345.3,8.2,+1700,210
        DF,SM007,MAHF,L,,,+4000,210`, { fix: 'SM007', crs: 165, dir: 'R', min: 1, alt: 4000 },
        'Climb to SM012 at or above 1700, turn left direct SM007, hold at or above 4000. Max 210 KIAS.'),
    ], sids: [], stars: [] },
  LHPP: { name: 'Pécs-Pogány', lat: dms('455921'), lon: dms('181432'), elev: 650, var: 4.7, freq: 'Pogány Information 126.915', note: '', rwys: [['15', '33']],
    apps: [
      app('15', 'RNP 15', F('455943.6200 181418.3200', '455852.8895 181448.4205', 198.0, 50, 3.36, '10 10 10 08 0C 0F 00 00 01 35 31 05 08 36 BD 13 A0 BB D3 07 7B 1D AB 73 FE 29 EB 00 F4 01 50 01 64 19 C8 FA A4 9D FB F1'),
        { A: [899, 1045, 1150], B: [912, 1058, 1150], C: [920, 1067, 1150] }, { PP001: [] },
        `IF,PP001,IAF,,,,+4000,250
        TF,PP002,,,032.1,6.1,+4000,
        TF,PP003,,,337.6,5.0,+4000,230
        TF,PP004,IF,,247.6,5.0,+3300,185
        TF,PP005,FAF,,157.5,3.6,+2700,
        TF,RW15,MAPt,O,157.5,5.6,,
        TF,PP006,MATF,O,157.5,6.3,+1500,185
        DF,PP007,MATF,R,,,+3400,185
        TF,PP001,MAHF,,047.6,4.3,@4000,`, { fix: 'PP001', crs: 338, dir: 'L', min: 1, alt: 4000 },
        'Climb to PP006 at or above 1500, turn right direct PP007 at or above 3400, continue to PP001, hold at 4000. Max 185 KIAS.'),
      app('33', 'RNP 33', F('455858.7400 181444.9500', '455949.4700 181414.8480', 195.1, 50, 3.0, null),
        { A: [830, 866, 970], B: [842, 878, 970], C: [850, 985, 970] },
        { PP020: L(`IF,PP020,IAF,,,,+3500,210
                    TF,PP011,IF,,067.5,5.0,+2800,185`),
          PP010: L(`IF,PP010,IAF,,,,+3500,210
                    TF,PP011,IF,,247.7,5.0,+2800,185`) },
        `TF,PP012,FAF,,337.6,3.6,+2200,
        TF,RW33,MAPt,O,337.6,4.7,,
        TF,PP013,MATF,O,337.5,3.0,+1100,185
        DF,PP014,,L,,,+3000,185
        TF,PP020,MAHF,,157.5,3.6,+3500,210`, null,
        'Climb to PP013 at or above 1100, turn left direct PP014 at or above 3000, continue to PP020 at or above 3500. Max 185 KIAS.'),
    ], sids: [], stars: [] },
  LHBC: { name: 'Békéscsaba', lat: dms('464100'), lon: dms('210945'), elev: 286, var: 5.6, freq: 'Békéscsaba Info 123.260', note: 'Circling west of the aerodrome is prohibited.', rwys: [['17L', '35R']],
    apps: [
      app('17L', 'RNP 17L', F('464121.1000 210942.1500', '464026.4580 210949.7505', 86.3, 50, 3.0, '10 03 02 08 0C D1 00 00 01 37 31 05 98 6D 09 14 0C E5 14 09 21 19 1C 55 FE 61 3B 00 F4 01 2C 01 64 32 C8 FA 61 91 20 84'),
        { A: [511, 526, 650], B: [523, 539, 650], C: [531, 547, 650] }, { BC001: [] },
        `IF,BC001,IAF,,,,@4000,230
        TF,BC007,,,021.9,10.9,+1800,220
        TF,BC008,IF,L,264.6,5.0,+1800,185
        TF,BC019,FAF,,174.5,3.6,+1800,
        TF,RW17L,MAPt,O,174.5,4.6,,
        TF,BC011,MATF,O,174.5,9.7,+1700,230
        DF,BC001,MAHF,R,,,@4000,230`, { fix: 'BC001', crs: 27, dir: 'R', min: 1, alt: 4000 },
        'Climb to BC011 at or above 1700, turn right direct BC001, hold at 4000. Max 230 KIAS.'),
      app('35R', 'RNP 35R', F('464039.1900 210947.9800', '464133.8315 210940.3785', 87.1, 50, 3.0, '10 03 02 08 0C 63 00 00 01 35 33 05 2C 26 08 14 98 12 15 09 29 19 E3 AA 01 9D C4 FF F4 01 2C 01 64 32 C8 FA 2F 23 E0 FB'),
        { A: [552, 552, 670], B: [564, 564, 670], C: [573, 573, 670] }, { BC001: [] },
        `IF,BC001,IAF,,,,@4000,230
        TF,BC012,,,222.7,5.7,+2000,220
        TF,BC002,,,174.5,3.6,+1800,220
        TF,BC003,IF,,084.5,4.3,+1800,185
        TF,BC014,FAF,,354.6,3.6,+1800,
        TF,RW35R,MAPt,O,354.5,4.6,,
        TF,BC006,MATF,O,354.5,6.6,+1300,230
        DF,BC001,MAHF,R,,,@4000,230`, { fix: 'BC001', crs: 202, dir: 'L', min: 1, alt: 4000 },
        'Climb to BC006 at or above 1300, turn right direct BC001, hold at 4000. Max 230 KIAS.'),
    ], sids: [], stars: [] },
  LHNY: { name: 'Nyíregyháza', lat: dms('475902'), lon: dms('214132'), elev: 338, var: 6, freq: 'Nyíregyháza Info 119.410', note: 'The AIP publishes minima for categories B and C only.', rwys: [['18R', '36L']],
    apps: [
      app('18R', 'RNP Y 18R', F('475918.6500 214132.8800', '475823.7855 214131.0025', 103.0, 40, 3.2, '10 19 0E 08 0C 52 C8 00 02 38 31 05 F4 2C 98 14 A0 34 4F 09 99 19 5F 53 FE 55 F1 FF 90 01 40 01 64 57 C8 FA FE E8 6E 46'),
        { B: [606, 650, 710], C: [615, 658, 710] }, { NYR: [] },
        `IF,NYR,IAF,,,,+3000,210
        TF,NY194,,,051.0,5.3,+3000,210
        TF,NY193,,,001.4,5.0,+2700,180
        TF,NY192,IF,,271.4,4.0,+2600,180
        TF,NY191,FAF,,181.3,3.5,+2100,
        TF,RW18,MAPt,O,181.3,5.1,,
        TF,NY180,MATF,O,181.3,7.0,+1300,220
        DF,NYR,MAHF,R,,,+3000,220`, { fix: 'NYR', crs: 144, dir: 'L', min: 1, alt: 3000 },
        'Climb to NY180 at or above 1300, turn right direct NYR, hold at or above 3000. Max 220 KIAS.'),
      app('36L', 'RNP Y 36L', F('475846.2200 214131.7700', '475941.0845 214133.6480', 103.0, 40, 3.2, '10 19 0E 08 0C E4 C8 00 02 36 33 05 98 2F 97 14 F4 2B 4F 09 99 19 A1 AC 01 AC 0E 00 90 01 40 01 64 57 C8 FA 63 17 FA 7A'),
        { B: [613, 770, 880], C: [621, 778, 880] }, { NYR: [] },
        `IF,NYR,IAF,,,,+3000,210
        TF,NY374,,,224.4,5.9,+3000,210
        TF,NY373,,,181.2,5.0,+2700,180
        TF,NY372,IF,,091.2,4.0,+2600,180
        TF,NY371,FAF,,001.3,3.5,+2100,
        TF,RW36,MAPt,O,001.3,5.1,,
        TF,NY360,MATF,O,001.3,7.0,+1300,220
        DF,NYR,MAHF,R,,,+3000,220`, { fix: 'NYR', crs: 144, dir: 'L', min: 1, alt: 3000 },
        'Climb to NY360 at or above 1300, turn right direct NYR, hold at or above 3000. Max 220 KIAS.'),
    ], sids: [], stars: [] },
};
Object.assign(AIRPORTS, milAirports(app, F, L));
for (const [id, a] of Object.entries(AIRPORTS)) { a.id = id; WPT[id] = { id, lat: a.lat, lon: a.lon, apt: true }; }
for (const f of FIELDS) WPT[f.id] = { id: f.id, lat: f.lat, lon: f.lon, apt: true };
export const ALL = [...Object.values(AIRPORTS), ...FIELDS];
export { FIELDS };

export function thr(icao, rwy) { return AIRPORTS[icao].apps.find(a => a.rwy === rwy)?.fas; }
function mk(r, seg) {
  const [pt, id, role = '', fl = '', brg, nm, alt = '', spd] = r, w = WPT[id];
  let lo = null, hi = null;
  if (alt.includes(':')) [lo, hi] = alt.split(':').map(Number);
  else if (alt[0] === '@') lo = hi = +alt.slice(1); else if (alt[0] === '+') lo = +alt.slice(1); else if (alt[0] === '-') hi = +alt.slice(1);
  return { id, lat: w.lat, lon: w.lon, pt, role, fo: fl.includes('O'), dir: fl.includes('R') ? 'R' : fl.includes('L') ? 'L' : null, pubBrg: brg ? +brg : null, pubNm: nm ? +nm : null, lo, hi, spd: spd ? +spd : null, seg };
}
export function approachLegs(ap, trans) {
  if (ap.build) return (ap.build[trans] || Object.values(ap.build)[0]).map(l => ({ ...l }));
  const tr = trans && ap.trans[trans] || [], out = []; let missed = false;
  for (const r of [...tr, ...ap.common]) { const l = mk(r, missed ? 'MISSED' : 'APP'); out.push(l); if (l.role === 'MAPt') missed = true; }
  if (ap.hold) { const w = WPT[ap.hold.fix]; out.push({ id: w.id, lat: w.lat, lon: w.lon, pt: 'HM', role: 'HOLD', seg: 'MISSED', lo: ap.hold.alt, hi: null, hold: ap.hold, dir: null, spd: null }); }
  return out;
}
export const routeLegs = (rows, seg) => rows.map(r => mk(r, seg));
export const userLeg = w => ({ id: w.id, lat: w.lat, lon: w.lon, pt: 'TF', role: '', fo: false, dir: null, lo: null, hi: null, spd: null, seg: 'ENR' });

addConventional(AIRPORTS, approachLegs);
addRoutes(AIRPORTS, WPT, offset, inv);
// STAR + megközelítés: csak ott fűzzük össze, ahol a STAR vége a megközelítés közölt IAF-je
export function joinStar(star, app) { const s = routeLegs(star.legs, 'STAR'); return app?.[0]?.id === s.at(-1).id ? [...s, ...app.slice(1)] : s; }
// a STAR végpontjából induló közölt megközelítés: a kiválasztott, vagy az első illő; null, ha nincs ilyen
export function matchApp(a, star, cur) { const end = star.legs.at(-1)[1], fit = a.apps.map((p, i) => i).filter(i => star.rwy.includes(a.apps[i].rwy) && a.apps[i].trans[end]), i = fit.includes(cur) ? cur : star.keep ? null : fit.find(i => a.apps[i].rwy === a.apps[cur].rwy) ?? fit[0] ?? null; return i == null ? null : { ap: i, tr: end }; }
// megközelítés a meglévő terv végére; SID vagy STAR után nem közölt folytatásnál szakadás (gap), nem összekötés
export function appendApp(keep, legs) { const k = [...keep], l = legs.map(x => ({ ...x })), e = k.at(-1); if (e?.id === l[0].id) k.pop(); else if (e && ['SID', 'STAR'].includes(e.seg)) l[0].gap = true; return { legs: [...k, ...l], n: k.length }; }
