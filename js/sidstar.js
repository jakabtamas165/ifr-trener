// SID és STAR. Forrás: AIP Hungary, a térképekről szemmel átírva (szövegréteg nincs bennük).
// A közölt irány itt MÁGNESES, a betöltéskor a térkép változásával (mv) lesz valódi. A test/data.test.mjs minden irányt és távot ellenőriz.
// CF = a közölt irányon a pontra (fly-over után rá kell fordulni). CA = pályairányon emelkedés a megadott magasságig, csak utána fordulás.
export const W2 = {
  // LHBP
  BP701:'472317.9 192303.8', BP702:'473517.0 194306.7', BP703:'474718.5 192345.5', BP704:'475805.1 190612.7', BP705:'475617.6 193601.7',
  BP711:'472158.6 192115.0', BP712:'471125.5 190058.3',
  BP801:'472842.7 191020.8', BP802:'473912.3 185728.0', BP803:'474809.1 190951.5', BP811:'474213.3 191913.2', BP812:'474902.9 192845.9', BP813:'480453.5 193319.2',
  BP821:'472011.1 185918.5', BP822:'470559.8 184937.6',
  PUCOG:'472456.2 183530.8', GILEP:'472900.2 181531.6', DUZLA:'465725.0 184349.0', FAHAZ:'465319.0 190255.0', GAZDA:'464819.0 192349.0',
  VETIK:'472110.0 201357.0', WITRI:'480854.0 200712.0', LITKU:'481349.9 193554.7', BADOV:'480116.0 184857.0',
  ANEXA:'475117.0 182910.0', ARFOX:'475828.0 183427.0', VAJDI:'472232.0 181709.0', ULZAK:'465939.0 183401.0', EBAMO:'464956.0 193533.0', KEZAL:'470913.0 201353.0', BETED:'480500.0 201400.0', EDEMU:'481028.0 194829.0',
  JOZEP:'471121.0 184425.0', LAHOR:'474954.0 194341.0', LUCLA:'474146.3 193232.0', OCRIT:'472006.1 195643.4', ZURFA:'472352.0 195045.0', ULPAX:'473132.2 191836.7',
  BP723:'471517.9 185339.8', BP733:'471821.5 190052.4', BP734:'472225.0 185415.7', BP735:'472716.6 184620.1', BP736:'473546.6 183221.4',
  BP741:'470615.0 193529.9', BP742:'471256.1 192450.0', BP743:'472331.2 190747.7', BP744:'472732.0 190117.2',
  BP772:'472056.6 193538.9', BP774:'473533.5 191205.7', BP783:'473640.9 192535.7', BP784:'474042.5 191905.3', BP785:'474540.0 191049.0', BP786:'475254.4 185912.9',
  BP834:'471129.8 190047.8', BP835:'470427.0 191214.2', BP836:'470033.7 191830.9', BP837:'465631.3 192500.7',
  BP840:'474121.2 183839.2', BP841:'473607.3 184715.8', BP842:'473108.7 185524.6', BP843:'472607.3 190335.7', BP844:'472027.8 191245.7',
  BP870:'474925.3 184925.2', BP871:'474201.1 190134.2', BP872:'473526.6 191216.8', BP874:'472643.3 192622.7',
  BP883:'473803.1 192727.6', BP884:'473313.0 193526.0', BP885:'472800.7 194358.5',
  // LHPR
  PR101:'473840.3 173434.3', PR201:'473917.3 174408.3', PR202:'473803.3 172927.8', PR203:'472959.2 174334.6', VAMOG:'474714.0 173945.3', TEKNO:'473725.6 172432.1', OGVUN:'472306.0 175120.0',
  // LHSM
  SM601:'463254.9 171240.7', SM602:'463138.9 170540.3', SM603:'463843.4 165948.4', SM604:'464847.1 165433.3', SM301:'464927.0 170623.4', SM302:'464810.7 165921.0', SM303:'464001.7 165918.4',
  NALOX:'465210.5 164912.3', SUNOR:'462847.0 171750.0', SME:'463956.9 171000.7',
  // LHNY, LHBC
  NY189:'475738.6 214129.5', NY101:'475230.0 213209.0', NY102:'475724.0 213219.0', BKS:'464759.9 210426.0',
};
const mk = (name, rwy, x, ...rows) => ({ name, rwy, ...x, legs: rows.flat().map(r => typeof r === 'string' ? r.split(',') : r) });
export function addRoutes(A, WPT, offset, inv) {
  const fas = (a, r) => A[a].apps.find(x => x.rwy === r).fas, crs = f => inv(f.ltp, f.fpap).brg;
  // pályavég segédpont ott, ahol a kezdő irány eltér a pályairánytól: előtte nem szabad fordulni
  for (const [r, o] of [['31R', '13L'], ['13L', '31R']]) WPT['DER' + r] = { id: 'DER' + r, lat: fas('LHBP', o).ltp.lat, lon: fas('LHBP', o).ltp.lon };
  { const e = fas('LHPR', '29').ltp; WPT['900FT'] = { id: '900FT', ...offset(e, crs(fas('LHPR', '11')), 1.4 * 1852) }; }
  // ---- LHBP
  const P31 = { pdg: 5.5, to: 10000, init: 7000, mv: 5 }, P13 = { pdg: 5.5, to: 7000, init: 7000, mv: 5 };
  const north = ['CF,BP811,,,30,15.8', 'TF,BP812,,,38,9.4'], west = ['DF,BP802', 'TF,BP803,,,38,12.3'], south = ['CF,BP821,,O,200,13.1'], s2 = [...south, 'TF,BP822,,,200,15.6'];
  const s31 = (r, go, n) => [['VETIK2' + n[0], north, 'TF,VETIK,,,127,41.4'], ['VETIK2' + n[1], west, 'TF,BP812,,,81,12.8', 'TF,VETIK,,,127,41.4'], ['WITRI2' + n[2], north, 'TF,WITRI,,,47,32.6'], ['WITRI2' + n[3], west, 'TF,WITRI,,,56,43.8'],
    ['LITKU2' + n[2], north, 'TF,BP813,,,6,16.1', 'TF,LITKU,,,6,9.1,+14000'], ['LITKU2' + n[3], west, 'TF,BP813,,,38,23.0', 'TF,LITKU,,,6,9.1,+14000'], ['BADOV2' + n[3], west, 'TF,BADOV,,,308,19.2,+14000'],
    ['GILEP2' + n[3], south, 'DF,PUCOG', 'TF,GILEP,,,282,14.1'], ['DUZLA2' + n[3], s2, 'TF,DUZLA,,,200,9.5'], ['FAHAZ2' + n[3], s2, 'TF,FAHAZ,,,139,15.6'], ['GAZDA2' + n[3], s2, 'TF,GAZDA,,,122,29.3']].map(([nm, ...q]) => mk(nm, r, P31, go, ...q));
  const s13 = (r, go, n) => { const e = ['DF,BP702'], e3 = [...e, 'TF,BP703,,,308,17.8'], e5 = [...e3, 'TF,BP705,,,38,12.2'], w = ['DF,BP712'];
    return [['VETIK2', e, 'TF,VETIK,,,119,25.2'], ['WITRI2', e5, 'TF,WITRI,,,54,24.4'], ['LITKU2', e5, 'TF,LITKU,,,355,17.6,+14000'], ['BADOV2', e3, 'TF,BP704,,,307,16.0', 'TF,BADOV,,,280,12.0,+14000'],
      ['GILEP2', w, 'TF,PUCOG,,,303,22.0', 'TF,GILEP,,,282,14.2'], ['DUZLA2', w, 'TF,DUZLA,,,215,18.3'], ['FAHAZ2', w, 'TF,FAHAZ,,,171,18.2'], ['GAZDA2', w, 'TF,GAZDA,,,141,27.9']].map(([nm, ...q]) => mk(nm + n, r, P13, go, ...q)); };
  A.LHBP.sids = [...s31('31R', ['CF,DER31R,,O', 'TF,BP801,,O,295,,,230'], 'RVAR'), ...s31('31L', ['CF,BP801,,O,307,,,230'], 'LGXL'), ...s13('13L', ['CF,DER13L,,O', 'TF,BP701,,O,114,,,230'], 'B'), ...s13('13R', ['CF,BP711,,O,127,,,230'], 'J')];
  const V = { mv: 5 }, T3 = '13L, 13R', T1 = '31L, 31R';
  const ecman = ['TF,BP744,,,307,6.0', 'TF,ECMAN,,,307,7.4,+5000,230'], in743 = ['TF,BP743,,,37,7.0,,230', ...ecman], joz = ['TF,BP723,,,53,7.4', 'TF,BP733,,,53,5.8,,250', ...in743], catuz = ['TF,BP774,,,307,6.0', 'TF,CATUZ,,,307,7.4,+5000,230'], lah = ['TF,LUCLA,,,218,11.1', 'TF,BP783,,,218,6.9,,250', 'TF,ULPAX,,,218,7.0,,230', ...catuz];
  const atico = ['TF,ATICO,,,127,10.5,+4000,230'], j8 = ['TF,BP834,,,84,11.2,,250', 'TF,BP844,,,37,12.1,,230', ...atico], nicra = ['TF,BP874,,,127,7.1', 'TF,NICRA,,,127,7.9,+4000,230'], l8 = ['TF,LUCLA,,,218,11.1', 'TF,BP883,,,218,5.1,,250', 'TF,ULPAX,,,218,8.8,,230', ...nicra];
  A.LHBP.stars = [
    mk('ANEXA2T', T3, V, 'IF,ANEXA', 'TF,BP736,,,167,15.7', 'TF,BP735,,,127,12.7', 'TF,BP734,,,127,7.3', 'TF,BP733,,,127,6.1,,250', in743), mk('ARFOX2T', T3, V, 'IF,ARFOX', 'TF,BP786,,,103,17.5', 'TF,BP785,,,128,10.6', 'TF,BP784,,,127,7.5', 'TF,BP783,,,127,6.0,,250', 'TF,ULPAX,,,218,7.0,,230', catuz),
    mk('ULZAK2T', T3, V, 'IF,ULZAK', 'TF,JOZEP,,,26,13.7', joz), mk('VAJDI2T', T3, V, 'IF,VAJDI', 'TF,JOZEP,,,116,21.6', joz), mk('EBAMO2T', T3, V, 'IF,EBAMO', 'TF,BP741,,,355,16.3', 'TF,BP742,,,308,9.9', 'TF,BP743,,,308,15.7,,230', ecman),
    mk('KEZAL2T', T3, V, 'IF,KEZAL', 'TF,OCRIT,,,308,16.0', 'TF,ZURFA,,,308,5.5', 'TF,BP772,,,249,10.7', 'TF,ULPAX,,,308,15.7,,230', catuz), mk('BETED2T', T3, V, 'IF,BETED', 'TF,LAHOR,,,229,25.4', lah), mk('EDEMU2T', T3, V, 'IF,EDEMU', 'TF,LAHOR,,,184,20.8', lah),
    mk('ANEXA2H', T1, V, 'IF,ANEXA', 'TF,BP840,,,142,11.8', 'TF,BP841,,,127,7.8', 'TF,BP842,,,127,7.4', 'TF,BP843,,,127,7.5', 'TF,BP844,,,127,8.4,,230', atico), mk('ARFOX2H', T1, V, 'IF,ARFOX', 'TF,BP870,,,127,13.5', 'TF,BP871,,,127,11.0', 'TF,BP872,,,127,9.8', 'TF,ULPAX,,,127,5.8,,230', nicra),
    mk('ULZAK2H', T1, V, 'IF,ULZAK', 'TF,JOZEP,,,26,13.7', j8), mk('VAJDI2H', T1, V, 'IF,VAJDI', 'TF,JOZEP,,,116,21.6', j8), mk('EBAMO2H', T1, V, 'IF,EBAMO', 'TF,BP837,,,307,9.8', 'TF,BP836,,,307,6.0', 'TF,BP835,,,307,5.8', 'TF,BP834,,,307,10.5,,250', 'TF,BP844,,,37,12.1,,230', atico),
    mk('KEZAL2H', T1, V, 'IF,KEZAL', 'TF,OCRIT,,,308,16.0', 'TF,ZURFA,,,308,5.5', 'TF,BP885,,,307,6.2', 'TF,BP884,,,307,7.8', 'TF,BP883,,,307,7.2,,250', 'TF,ULPAX,,,218,8.8,,230', nicra), mk('BETED2H', T1, V, 'IF,BETED', 'TF,LAHOR,,,229,25.4', l8), mk('EDEMU2H', T1, V, 'IF,EDEMU', 'TF,LAHOR,,,184,20.8', l8)];
  A.LHBP.starNote = 'After the IAF continue on the last heading unless cleared for the approach, radar vectors follow.';
  // ---- LHPR (STAR nincs közölve)
  const G = { mv: 5, init: 9000 }, G5 = { ...G, pdg: 5.5, to: 4000 }, ca = 'CA,900FT,,,,,+900,200';
  A.LHPR.sids = [mk('VAMOG1E', '11', G, ca, 'DF,PR201,,OR,,,,210', 'TF,VAMOG,,O,335,8.5,+4000'), mk('TEKNO1E', '11', G, ca, 'DF,PR101,,R,,,+4000,250', 'TF,TEKNO,,O,255,6.9'), mk('OGVUN1E', '11', G5, ca, 'DF,PR203,,R,,,+4000,210', 'TF,OGVUN,,O,138,8.7'),
    mk('VAMOG1W', '29', G5, 'CF,PR201,,O,,,,210', 'DF,VAMOG,,OR,,,+4000'), mk('TEKNO1W', '29', G5, 'CF,PR201,,O,,,,210', 'CF,PR202,,O,255,10.1,+4000', 'TF,TEKNO,,O,254,3.4'), mk('OGVUN1W', '29', G5, 'CF,PR201,,O,,,,210', 'DF,PR203,,OL,,,+4000', 'DF,OGVUN,,O')];
  // ---- LHSM
  const S6 = { mv: 5, pdg: 5.5, to: 7000, init: 10000 }, S3 = { ...S6, to: 6000 }, a6 = ['CF,SM601,,,160,,+3000,210', 'TF,SM602,,,250,5.0,+4700,250', 'TF,SM603,,O,325,8.2,+7200,250'], a3 = ['CF,SM301,,,340,,+3000,210', 'TF,SM302,,,250,5.0,+4700,250', 'TF,SM303,,O,175,8.2,+6800,250'];
  A.LHSM.sids = [mk('NALOX1S', '16', S6, a6, 'TF,SM604,,,335,10.7,+9400,250', 'TF,NALOX,,O,308,5.0,+10000'), mk('SUNOR1S', '16', S6, a6, 'DF,SUNOR,,OR,,,+10000'), mk('NALOX1N', '34', S3, a3, 'DF,NALOX,,OL,,,+10000'), mk('SUNOR1N', '34', S3, a3, 'DF,SUNOR,,O,,,+10000')];
  A.LHSM.stars = [mk('NALOX1A', '16, 34', V, 'IF,NALOX,,,,,+10000', 'TF,SME,,,125,18.8,+4000,210')]; A.LHSM.stars[0].keep = true; // a kiválasztott RNP-t nem cseréljük le az ILS-re
  A.LHSM.starNote = 'This STAR ends at SME. Only the ILS 16 has its published IAF there. The RNP approaches start elsewhere and are not joined.';
  // ---- LHNY, LHBC
  A.LHNY.sids = [mk('PERIT1S', '18R', { mv: 6, pdg: 5.5, to: 4000 }, 'CF,NY189,,O,175', 'DF,PERIT,,R,,,+4000'), mk('PERIT1N', '36L', { mv: 6 }, 'CF,NY360,,O,355,,,220', 'DF,NYR,,R', 'DF,PERIT,,,,,+4000')];
  A.LHNY.stars = [mk('PERIT1A', '18R, 36L', { mv: 6 }, 'IF,PERIT,,,,,+4000', 'TF,NY101,,,320,6.3', 'TF,NY102,,,355,4.9', 'TF,NYR,,,65,6.5,+3000,210')];
  A.LHBC.sids = [mk('BKS1S', '17L', { mv: 6 }, 'CF,BC014,,O,169,,,230', 'DF,BKS,,R,,,+4000'), mk('BKS1N', '35R', { mv: 6 }, 'CF,BC019,,O,349,,,230', 'DF,BC001,,OR,,,,230', 'DF,BKS,,R,,,+4000')];
  A.LHBC.stars = [mk('BKS1A', '17L, 35R', { mv: 6 }, 'IF,BKS,,,,,+4000', 'TF,BC001,,,149,8.9,+4000,230')];
  // ---- LHKE (katonai AIP). Minden STAR egy közölt IAF-nél ér véget.
  const K = { mv: 5, pdg: 5 }, k24 = 'CF,KE024,,O,118,,+2500,230', k25 = 'CF,KE025,,O,118,,+4000,230', k12 = 'CF,KE012,,O,298,,+3000,210', kd = ['TF,KE020,,,346,7.9,+4000,210', 'TF,KE018,,,282,5.0,+3000,210'];
  A.LHKE.sids = [mk('ILHAK1D', '12', K, k24, 'DF,ILHAK,,R,,,+6000'), mk('ERGUZ1D', '12', K, k24, 'DF,ERGUZ,,L,,,+6000'), mk('MAVIR1D', '12', K, k25, 'DF,MAVIR,,R'), mk('BINKU1D', '12', K, k25, 'DF,BINKU,,L'),
    mk('ILHAK3D', '30', K, k12, 'DF,ILHAK,,L,,,+6000'), mk('ERGUZ3D', '30', K, k12, 'DF,ERGUZ,,R,,,+6000'), mk('MAVIR3D', '30', K, k12, 'DF,BUGAC,,L', 'TF,MAVIR,,,155,17.8'), mk('BINKU3D', '30', K, k12, 'DF,KE013,,L,,,+7000', 'TF,BINKU,,,85,30.1')];
  // BUGAC3A: a térkép 16,8 NM-t ír KE010-ig, a saját koordinátái 16,2-t adnak, ezért itt nincs közölt táv
  A.LHKE.stars = [mk('OSLEN1A', '12', V, 'IF,OSLEN', 'TF,KE023,,,258,23.0,+6000,230', 'TF,KE021,,,298,21.1,+5000,210', 'TF,KE017,,,27,5.0,+4000,210'), mk('BUGAC1A', '12', V, 'IF,BUGAC', 'TF,KE013,,,2,15.1,+6000,230', kd), mk('ILHAK1A', '12', V, 'IF,ILHAK', 'TF,KE019,,,119,13.6,+6000,230', 'TF,KE013,,,28,6.0,+6000,230', kd), mk('ERGUZ1A', '12', V, 'IF,ERGUZ', 'TF,KE013,,,200,8.2,+5000,230', 'TF,KE019,,,208,6.0,+5000,230', 'TF,KE017,,,299,10.1,+4000,210'),
    mk('OSLEN3A', '30', V, 'IF,OSLEN', 'TF,KE011,,,275,10.7,+5000,210'), mk('BUGAC3A', '30', V, 'IF,BUGAC', 'TF,KE010,,,78,,+5000,210', 'TF,KE011,,,21,3.4,+5000,210'), mk('ILHAK3A', '30', V, 'IF,ILHAK,,,,,+7000', 'TF,KE001,,,115,13.1,+6000', 'TF,KE002,,,115,13.1,+3000,210'), mk('ERGUZ3A', '30', V, 'IF,ERGUZ,,,,,+7000', 'TF,KE008,,,134,7.3,+5000', 'TF,KE009,,,118,6.9,+3000,230')];
  for (const a of Object.values(A)) for (const s of [...a.sids, ...a.stars]) { if (s.mv) { for (const r of s.legs) if (r[4]) r[4] = String((+r[4] + s.mv) % 360); } else if (!s.rwy) s.rwy = '04R'; }
}
