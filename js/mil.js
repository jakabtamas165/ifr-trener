// Katonai repülőterek: LHKE, LHPA, LHSN. Forrás: katonai AIP (MILAIP HUNGARY, ket.hm.gov.hu), a térképek 2. oldalának kódtáblájából kézzel átírva.
// A test/data.test.mjs minden közölt irányt és távolságot visszaszámol a koordinátákból.
export const MW = {
  KE017:'465608.9 192637.2', KE018:'470451.6 193444.9', KE021:'465155.9 192242.2', KE016:'470104.5 193112.7', KE015:'465804.2 193804.7', KE014:'465542.8 194327.0', KE022:'464358.2 200957.0', KE023:'464035.3 194839.7',
  KE002:'464459.8 195534.3', KE009:'465348.3 200353.5', KE011:'464531.0 200627.7', KE003:'464846.8 195907.9', KE004:'465200.7 195150.1', KE005:'465422.6 194628.7', KE006:'465809.8 193753.3', KE007:'470304.0 194835.0', KE008:'465732.8 195528.3',
  KE001:'465134.9 193902.0', KE010:'464226.4 200417.9', KE012:'465924.1 193501.5', KE019:'465033.8 193852.4', KE020:'470323.4 194144.5', KE024:'465053.0 195423.2', KE025:'464814.3 200020.9', KET:'465536.2 194336.6', KE013:'465536.2 194336.6', BUGAC:'464039.5 194054.2',
  PA111:'472520.6 171941.5', PA110:'473010.5 171748.9', PA109:'473151.7 172445.6', PA108:'472649.3 172725.0', RW16P:'472227.0 172942.8', PA114:'471251.4 173443.9', PA113:'472414.5 174022.2', PA112:'473332.4 173142.7',
  PA104:'471656.1 174445.6', PA103:'471141.3 174453.5', PA102:'470938.8 173624.3', PA101:'471524.5 173324.0', RW34P:'472113.7 173021.3', PA107:'473046.2 172520.3', PA106:'471140.6 172310.9', PA105:'470805.2 172957.1',
  PH009:'472608.6 172304.8', PH012:'472709.2 172714.5', PH013:'472516.2 172814.0', PH014:'472255.3 172928.0', PH015:'471907.2 173127.7', PH016:'471806.7 172718.4', PH010:'472958.6 172545.3', PH011:'472809.6 173124.4',
  PH001:'471656.9 173857.5', PH004:'471535.0 173318.6', PH005:'471820.1 173152.2', PH006:'472041.3 173038.3', PH007:'472425.9 172840.5', PH008:'472325.3 172430.9', PH003:'471434.6 172909.7', PH002:'471245.5 173447.0', PCT:'472253.4 172926.7',
  FEPLA:'471336.5 200640.7', SN014:'470856.8 200402.1', SN015:'465950.5 200509.7', ABLUG:'465613.6 201846.5', SN016:'465845.6 200915.0', SN017:'470201.3 201105.8', RW02:'470652.4 201351.2', SN018:'470958.0 201536.9', FURGA:'470547.5 202213.0',
  SN019:'471830.5 200927.8', VICOL:'471325.7 202837.0', SN020:'471558.5 201902.9', SN021:'471243.4 201711.3', RW20:'470751.9 201425.1', SN022:'470446.3 201239.5',
  SH105:'465906.4 201851.0', SH106:'465829.0 200905.6', SH107:'470221.8 200635.1', SH104:'470011.7 201445.9', SH103:'470116.9 201040.4', SH102:'470331.1 201156.6', SH101:'470619.5 201332.4', SH108:'471040.3 201601.0', SH109:'470911.3 202135.8',
  SH113:'471432.6 201330.2', SH114:'471615.1 201912.4', SH115:'471201.9 202305.1', SH112:'471327.4 201736.4', SH111:'471113.2 201619.8', SH110:'470815.5 201438.5', SH116:'470356.1 201210.8', SH117:'470227.2 201752.2',
};
const BASE = 'https://www.ket.hm.gov.hu/milaiphun/Megosztott dokumentumok/MILAIP/Part 3 AERODROMES (AD)/AERODROMES 2/', DIR = { LHKE: 'LHKE KECSKEMÉT/LHKE CHARTS/', LHPA: 'LHPA PÁPA/LHPA CHARTS/', LHSN: 'LHSN SZOLNOK/LHSN CHARTS/' };
const FILES = { LHKE: 'ILS12_en_2024-04-18 ILS30_en_2024-04-18 RNP12_en_2024-04-18 RNP30_en_2024-04-18 VORDME12_en_2024-04-18 VORDME30_en_2024-04-18 STAR12_en_2024-04-18 STAR30_en-2024-09-05 SID12_en_2024-04-18 SID30_en_2024-04-18',
  LHPA: 'ILS16_en-2024-09-05 ILS34_en_2024-04-18 RNP16H_en-2024-09-05 RNP16_en_2024-04-18 RNP34H_en-2024-09-05 RNP34_en_2024-04-18 VORDME16_en-2024-09-05 VOR34_en_2024-09-05',
  LHSN: 'ILS02H_en_2024-04-18 ILS02_en_2024-04-18 ILS20H_en-2024-09-05 ILS20_en-2024-09-05 RNP02H_en_2024-04-18 RNP02_en_2022-11-03 RNP20H_en_2024-04-18 RNP20_en_2022-11-03' };
export const milChart = (apt, k) => { const f = FILES[apt].split(' ').find(x => x.split('_')[0] === k); return f && encodeURI(`${BASE}${DIR[apt]}LH_AD_2_${apt}_${f}.pdf`); };
const NOTE = 'Military aerodrome, only with prior permission. Source: military AIP, charts from 2022 to 2024. Check for changes before use.';
const HELI = 'Helicopters only, max 120 KIAS.';
export function milAirports(app, F, L) {
  const one = (a, b) => ({ A: [null, a, b], B: [null, a, b], C: [null, a, b] }), A = (id, x, apps) => ({ ...x, mil: true, note: NOTE, apps: apps.map(p => ({ ...p, chart: milChart(id, p.name.replace(/ /g, '')) })), sids: [], stars: [] });
  const k12 = '465524.8100 194407.5800', k30 = '465441.0500 194546.9600', p16 = '472226.9600 172942.8400', p34 = '472113.7300 173021.2500', s02 = '470652.4200 201351.2000', s20 = '470751.8900 201425.0500';
  const f16 = F(p16, p34, 143.5, 50, 3.0, null), f34 = F(p34, p16, 146.5, 50, 3.0, null), f02 = F(s02, '470752.3385 201425.3050', 89.0, 49.2, 3.0, '10 0E 13 08 0C 02 00 00 01 32 30 05 08 29 38 14 C0 A1 AE 08 23 19 1D D4 01 72 0A 01 2C 81 2C 01 64 00 C8 FA 70 CE A2 D0'), f20 = F(s20, '470651.9705 201350.9430', 89.0, 49.2, 3.0, '10 0E 13 08 0C 14 00 00 01 30 32 05 A4 F9 39 14 34 AA AF 08 23 19 E1 2B FE 8A F5 FE 2C 81 2C 01 64 00 C8 FA EC 3A D4 A9');
  const oneLine = 'The chart gives one minimum for LNAV and LPV together. Here it is used as LPV.', furga = { fix: 'FURGA', crs: 285, dir: 'L', min: 1, alt: 3000 };
  return {
    LHKE: A('LHKE', { name: 'Kecskemét (military)', lat: 46.9175, lon: 19.750833, elev: 379, var: 5, freq: 'APP 120.250, TWR 135.750, GND 121.750, PAR 120.850', rwys: [['12', '30']] }, [
      app('12', 'RNP 12', F(k12, k30, 115.5, 54, 3.0, null), { A: [null, 619, 760], B: [null, 629, 760], C: [null, 639, 760] }, {
        KE021: L(`IF,KE021,IAF,,,,+5000,210
          TF,KE017,,,032.5,5.0,+4000,210
          TF,KE016,IF,,032.5,5.8,+2500,210`),
        KE017: L(`IF,KE017,IAF,,,,+4000,210
          TF,KE016,IF,,032.5,5.8,+2500,210`),
        KE018: L(`IF,KE018,IAF,,,,+3000,210
          TF,KE016,IF,,212.6,4.5,+2500,210`) },
        `TF,KE015,FAF,,122.6,5.6,+2000,
        TF,KE014,MAPt,O,122.6,4.4,,
        TF,KE022,MATF,O,122.7,21.7,+4500,210
        DF,KE023,MATF,R,,,+5000,230
        TF,KE021,MAHF,,302.6,21.1,+5000,210`, { fix: 'KE021', crs: 32.5, dir: 'R', min: 1, alt: 6000 },
        'Climb to 5000 on heading 118°, at KE022 at or above 4500 turn right direct KE023, then expect ATC. Max 210 KIAS.'),
      { ...app('30', 'RNP 30', F(k30, k12, 113.5, 56, 3.0, null), { A: [null, 699, 800], B: [null, 708, 800], C: [null, 716, 800] }, {
        KE009: L(`IF,KE009,IAF,,,,+3000,230
          TF,KE003,IF,,213.0,6.0,+3000,210`),
        KE011: L(`IF,KE011,IAF,,,,+5000,210
          TF,KE003,IF,,303.0,6.0,+3000,210`),
        KE002: L(`IF,KE002,IAF,,,,+3000,210
          TF,KE003,IF,,032.9,4.5,+3000,210`) },
        `TF,KE004,FAF,,302.9,6.0,+2000,
        TF,KE005,MAPt,O,302.8,4.4,,
        TF,KE006,MATF,,302.8,7.0,+2000,195
        TF,KE007,MATF,R,056.1,8.8,+3000,210
        TF,KE008,MATF,,139.5,7.3,+3000,
        TF,KE009,MAHF,,122.9,6.9,+3000,230`, null,
        'Climb to 3000 via KE006 (max 195 KIAS), KE007 and KE008 to KE009, then expect ATC. Needs a 3% climb gradient to 3000.'), info: 'Step-down: 2.2 NM before the threshold, 1110 ft.' },
    ]),
    LHPA: A('LHPA', { name: 'Pápa (military)', lat: 47.363889, lon: 17.500556, elev: 481, var: 5, freq: 'APP 131.250, TWR 129.500, GND 133.250, PAR 135.300, ATIS 126.375', rwys: [['16', '34']] }, [
      app('16', 'RNP 16', f16, { A: [null, 727, 870], B: [null, 737, 870], C: [null, 747, 870] }, {
        PA111: L(`IF,PA111,IAF,,,,+4500,210
          TF,PA110,,,345.3,5.0,+3500,210
          TF,PA109,IF,,070.2,5.0,+2500,210`),
        PA113: L(`IF,PA113,IAF,,,,+4500,210
          TF,PA112,,,327.8,11.0,+3500,210
          TF,PA109,IF,,250.4,5.0,+2500,210`) },
        `TF,PA108,FAF,,160.3,5.4,+2000,
        TF,RW16P,MAPt,O,160.4,4.6,,
        TF,PA114,MATF,O,160.4,10.2,+2500,210
        DF,PA113,MAHF,L,,,+4500,210`, { fix: 'PA113', crs: 340.4, dir: 'R', min: 1, alt: 4500 },
        'Climb to 4500 on course 155°, at PA114 at or above 2500 turn left to PA113, hold at 4500. Max 210 KIAS. Needs a 3% climb gradient to 2500.'),
      { ...app('34', 'RNP 34', f34, { A: [null, 745, 880], B: [null, 755, 880], C: [null, 765, 880] }, {
        PA104: L(`IF,PA104,IAF,,,,+4500,210
          TF,PA103,,,179.0,5.2,+3500,210
          TF,PA102,IF,,250.6,6.1,+3500,210`),
        PA106: L(`IF,PA106,IAF,,,,+4500,210
          TF,PA105,,,127.8,5.9,+3500,210
          TF,PA102,IF,,070.4,4.7,+3500,210`) },
        `TF,PA101,FAF,,340.5,6.1,+2500,
        TF,RW34P,MAPt,O,340.4,6.2,,
        TF,PA107,MATF,O,340.4,10.1,+2500,220
        DF,PA106,MAHF,L,,,+4500,220`, { fix: 'PA106', crs: 201, dir: 'R', min: 1, alt: 4500 },
        'Climb to 4500 on course 335°, at PA107 at or above 2500 turn left direct PA106, hold at 4500. Max 220 KIAS. Needs a 3% climb gradient to 2500.'), info: 'Step-down: 2.4 NM before the threshold, 1300 ft.' },
      { ...app('16', 'RNP 16 H', f16, one(730, 830), {
        PH009: L(`IF,PH009,IAF,,,,+2500,120
          TF,PH012,IF,,070.3,3.0,+1500,120`),
        PH010: L(`IF,PH010,IAF,,,,+2500,120
          TF,PH012,IF,,160.3,3.0,+1500,120`),
        PH011: L(`IF,PH011,IAF,,,,+2500,120
          TF,PH012,IF,,250.4,3.0,+1500,120`) },
        `TF,PH013,FAF,,160.4,2.0,+1500,
        TF,PH014,MAPt,O,160.4,2.5,,
        TF,PH015,MATF,,160.4,4.0,+1500,90
        TF,PH016,MATF,,250.4,3.0,+2500,120
        TF,PH009,MAHF,,340.4,8.5,+3500,120`, { fix: 'PH009', crs: 340.4, dir: 'L', min: 1, alt: 3500 },
        'Climb to 3500, at PH015 at or above 1500 turn right via PH016 to PH009, hold at 3500.'), info: HELI },
      { ...app('34', 'RNP 34 H', f34, one(740, 870), {
        PH001: L(`IF,PH001,IAF,,,,+3500,120
          TF,PH004,IF,,250.5,4.1,+2200,120`),
        PH002: L(`IF,PH002,IAF,,,,+3000,120
          TF,PH004,IF,,340.4,3.0,+2200,120`),
        PH003: L(`IF,PH003,IAF,,,,+2500,120
          TF,PH004,IF,,070.4,3.0,+2200,120`) },
        `TF,PH005,FAF,,340.4,2.9,+1500,
        TF,PH006,MAPt,O,340.4,2.5,,
        TF,PH007,MATF,,340.4,4.0,+1500,90
        TF,PH008,MATF,,250.4,3.0,+2500,120
        TF,PH003,MAHF,,160.3,9.4,+3500,120`, { fix: 'PH003', crs: 160.3, dir: 'R', min: 1, alt: 3500 },
        'Climb to 3500, at PH007 at or above 1500 turn left via PH008 to PH003, hold at 3500.'), info: HELI },
    ]),
    LHSN: A('LHSN', { name: 'Szolnok (military)', lat: 47.122778, lon: 20.235556, elev: 292, var: 6, freq: 'APP 127.750, TWR 132.500, GND 130.250, PAR 122.750, ATIS 125.300', rwys: [['02', '20']] }, [
      { ...app('02', 'RNP 02', f02, { A: [509, null, null], B: [521, null, null], C: [529, null, null] }, {
        FEPLA: L(`IF,FEPLA,IAF,,,,+4000,210
          TF,SN014,,,201.1,5.0,+4000,210
          TF,SN015,,,175.2,9.1,+3000,210
          TF,SN016,IF,,111.1,3.0,+2500,185`),
        ABLUG: L(`IF,ABLUG,IAF,,,,+4000,210
          TF,SN016,IF,,291.3,7.0,+2500,185`) },
        `TF,SN017,FAF,,021.2,3.5,+2000,
        TF,RW02,MAPt,O,021.2,5.2,,
        TF,SN018,MATF,O,021.2,3.3,,220
        DF,FURGA,MAHF,R,,,+3000,220`, furga, 'Climb to SN018, turn right direct FURGA, climb to 3000, hold at or above 3000. Max 220 KIAS.'), info: oneLine },
      { ...app('20', 'RNP 20', f20, { A: [493, null, null], B: [505, null, null], C: [513, null, null] }, {
        FEPLA: L(`IF,FEPLA,IAF,,,,+4000,210
          TF,SN019,,,021.1,5.3,+4000,210
          TF,SN020,IF,,111.2,7.0,+2500,185`),
        VICOL: L(`IF,VICOL,IAF,,,,+4000,210
          TF,SN020,IF,,291.4,7.0,+2500,185`) },
        `TF,SN021,FAF,,201.3,3.5,+2000,
        TF,RW20,MAPt,O,201.3,5.2,,
        TF,SN022,MATF,O,201.2,3.3,,220
        DF,FURGA,MAHF,L,,,+3000,220`, furga, 'Climb to SN022, turn left direct FURGA, climb to 3000, hold at or above 3000. Max 220 KIAS.'), info: oneLine },
      { ...app('02', 'RNP 02 H', { ...f02, block: null }, one(518, 640), {
        SH105: L(`IF,SH105,IAF,,,,+2500,120
          TF,SH104,,,291.3,3.0,+2500,120
          TF,SH103,IF,,291.2,3.0,+1500,120`),
        SH106: L(`IF,SH106,IAF,,,,+2500,120
          TF,SH103,IF,,021.1,3.0,+1500,120`),
        SH107: L(`IF,SH107,IAF,,,,+2500,120
          TF,SH103,IF,,111.1,3.0,+1500,120`) },
        `TF,SH102,FAF,,021.2,2.4,+1500,
        TF,SH101,MAPt,O,021.2,3.0,,
        TF,SH108,MATF,,021.2,4.7,+1500,120
        TF,SH109,MAHF,,111.3,4.1,+2500,120`, { fix: 'SH109', crs: 111.3, dir: 'L', min: 1, alt: 2500 }, 'Climb to 2500 on course 015°, at SH108 at or above 1500 turn right to SH109, hold at 2500.'), info: HELI + ' Circling west of the aerodrome is not authorised.' },
      { ...app('20', 'RNP 20 H', { ...f20, block: null }, one(631, 650), {
        SH113: L(`IF,SH113,IAF,,,,+2500,120
          TF,SH112,IF,,111.2,3.0,+1500,120`),
        SH114: L(`IF,SH114,IAF,,,,+2500,120
          TF,SH112,IF,,201.3,3.0,+1500,120`),
        SH115: L(`IF,SH115,IAF,,,,+2500,120
          TF,SH112,IF,,290.9,4.0,+1500,120`) },
        `TF,SH111,FAF,,201.3,2.4,+1500,
        TF,SH110,MAPt,O,201.3,3.2,,
        TF,SH116,MATF,,201.3,4.6,+1500,120
        TF,SH117,MAHF,,110.8,4.2,+2500,120`, { fix: 'SH117', crs: 110.8, dir: 'R', min: 1, alt: 2500 }, 'Climb to 2500 on course 195°, at SH116 at or above 1500 turn left to SH117, hold at 2500.'), info: HELI + ' Circling west of the aerodrome is not authorised.' },
    ]),
  };
}
