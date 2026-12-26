import { inv, track, offset, turnRadius, n180, n360, clamp, NM, FT, D } from './geo.js';
const GRAD = Math.tan(3 * D);
// Útvonalkövetés: legek léptetése, CDI, siklópálya, VNAV, várakozás.
export const KINDS = ['LPV', 'LNAV/VNAV', 'LNAV'];
export class FMS {
  constructor() { this.clear(); }
  clear() { this.legs = []; this.i = 0; this.from = null; this.app = null; this.minType = 0; this.cat = this.cat || 'A'; this.susp = false; this.hold = null; this.dest = null; this.obs = null; this.nav = this.nav || null; this.own = null; }
  setLegs(legs, i = 0) { this.legs = legs; this.activate(Math.min(i, Math.max(0, legs.length - 1))); }
  get leg() { return this.legs[this.i]; }
  activate(i, pos = null, direct = false) {
    this.i = i; this.vHold = null; this.vA = null; this.susp = false; this.hold = null; const l = this.legs[i]; if (!l) return;
    this.forced = l.pt === 'DF' && !direct ? l.dir : null;
    this.turned = 0; this.lastTrk = null;
    if (direct || l.gap || l.pt === 'DF' || l.pt === 'IF' && !l.joined || i === 0) { this.from = pos ? { ...pos } : (this.legs[i - 1] || null); this.dynamic = true; }
    else { this.from = this.legs[i - 1]; this.dynamic = false; }
    if (l.pt === 'CF' && i > 0 && !direct && l.pubBrg != null) { this.from = offset(l, l.pubBrg + 180, Math.max(l.pubNm || 0, 5) * NM); this.dynamic = false; } // közölt irányon a pontra
    if (l.pt === 'HM') this.startHold(l, pos);
  }
  directTo(i, pos) { this.activate(i, pos, true); this.dynamic = false; }
  // szakadás kézi összekötése és visszabontása; ha a szakadás előtti pontot már elhagytuk, innen közvetlenül a következőre
  join(k, pos) { const l = this.legs[k]; if (!l || !k || !l.gap) return false; l.gap = false; l.joined = true; if (pos && this.i === k - 1 && this.leg.pt !== 'HM' && this.out?.dtg <= 0) this.activate(k, pos, true); return true; }
  unjoin(k) { const l = this.legs[k]; if (!l?.joined) return false; l.joined = false; l.gap = true; return true; }
  get after() { const n = this.legs[this.i + 1]; return n?.gap ? undefined : n; } // szakadás után nincs automatikus folytatás
  goAround(pos) { // a megszakított eljárás indítása
    const k = this.legs.findIndex(l => l.seg === 'MISSED'); if (k < 0) return false;
    if (this.i < k) this.activate(k, pos); else this.susp = false; return true;
  }
  startHold(l, pos) {
    const e = pos ? n180(pos.trk - l.hold.crs) : 0, s = l.hold.dir === 'R' ? 1 : -1, x = e * s;
    // ICAO szektorok a belépő track alapján
    this.hold = { ph: 'OUT', t: 0, entry: Math.abs(e) <= 70 || (x > 0 && x <= 110) || (x < 0 && x >= -70) ? 'direct' : (x < 0 ? 'parallel' : 'offset'), n: 0 };
  }
  next(pos) { const l = this.leg; if (l?.role === 'MAPt') { this.susp = true; return; } if (this.after) this.activate(this.i + 1, pos); }
  // Teljes kitérések: LPV és LNAV/VNAV: 105 m a küszöbnél, onnan szögben nyílik, legfeljebb 0,3 NM; LNAV: 2 fok, legalább 350 láb, legfeljebb 0,3 NM.
  kind() { return this.app?.types ? this.app.types[Math.min(this.minType, this.app.types.length - 1)] : KINDS[this.app?.minima ? this.minimum().k : 0]; }
  finalInfo(pos) {
    const a = this.app; if (!a) return null; const f = a.fas, t = track(f.ltp, f.fpap, pos), dThr = -t.atk, kind = this.kind(), tan = Math.tan(f.gpa * D);
    const L = t.len + 305, lnav = kind === 'LNAV', half = lnav ? clamp((dThr + L) * Math.tan(2 * D), 350 * FT, 0.3 * NM) : clamp(105 * (dThr + L) / L, 105, 0.3 * NM);
    const alt = f.elev + f.tch + dThr * tan / FT, dG = Math.max(0, dThr + f.tch * FT / tan);
    // függőleges: a siklószög negyede, legfeljebb 150 m, legalább 15 m (LPV) vagy 45 m (a többi); ILS: 0,24 × siklószög, tisztán szögben
    const full = a.conv === 'ILS' ? Math.max(dG * (Math.tan(f.gpa * 1.24 * D) - tan) / FT, 5) : clamp(dG * tan * 0.25 / FT, kind === 'LPV' || kind === 'V-LPV' ? 49 : 148, 492);
    return { dThr, xtk: t.xtk, half, gpAlt: alt, gpDev: pos.alt - alt, gpFull: full, crs: t.crs };
  }
  update(pos, dt = 0) {
    const l = this.leg, o = { valid: false, id: l?.id }; if (!l) { const n = this.nav; if (n?.src === 'NAV1') { const x = n.read(0, pos); if (!x.flag) Object.assign(o, { valid: true, raw: true, id: x.id, crs: x.crsT, xtk: Math.sin(x.ang * D) * x.d, cdi: x.cdi, half: Math.sin(x.full * D) * x.d, full: x.full, mode: x.type, dtg: x.dme * NM }); } return this.out = o; }
    if (l.pt === 'HM') return this.out = this.updHold(l, pos, dt);
    const to = inv(pos, l), gs = Math.max(pos.gs, 20) * NM / 3600, { r } = turnRadius(gs);
    let crs = to.brg, xtk = 0, dtg = to.d;
    if (this.forced) {
      if (this.lastTrk != null) this.turned += n180(pos.trk - this.lastTrk); this.lastTrk = pos.trk;
    }
    if (this.dynamic && Math.abs(n180(pos.trk - to.brg)) < 8 && to.d > 200) { this.from = { lat: pos.lat, lon: pos.lon }; this.dynamic = false; this.forced = null; }
    if (!this.dynamic && this.from) {
      const t = track(this.from, l, pos); crs = t.crs; xtk = t.xtk; dtg = t.len - t.atk;
      if (this.susp && l.role === 'MAPt') { dtg = t.len - t.atk; }
    }
    // léptetés
    if (!this.susp) {
      const nx = this.after; let lead = 0;
      if (nx && !l.fo && nx.pt !== 'HM') { const nb = inv(l, nx).brg, dc = Math.abs(n180(nb - crs)); lead = Math.min(r * Math.tan(Math.min(dc, 150) / 2 * D) + gs * 1.5, 8000); }
      const near = this.dynamic ? to.d < Math.max(lead, 250) : dtg <= lead && to.d < Math.max(5 * NM, lead * 2);
      if (l.pt === 'CA' && !pos.noAlt) { o.climb = l.lo; if (pos.alt >= l.lo && nx) { this.next(pos); return this.update(pos, 0); } dtg = Math.max(dtg, 0); } // magasságig egyenesen, a segédponton túl is
      else if (near && (nx || l.role === 'MAPt')) { this.next(pos); if (!this.susp) return this.update(pos, 0); }
    }
    Object.assign(o, { valid: true, crs, xtk, dtg, brg: to.brg, forced: this.forced, susp: this.susp });
    this.scale(o, l, pos); this.vertical(o, l, pos);
    const nx = this.after; o.next = nx?.id; o.ete = pos.gs > 25 ? dtg / gs : null;
    return this.out = o;
  }
  scale(o, l, pos) {
    let half = 2 * NM, mode = 'ENR';
    if (['SID', 'STAR', 'APP', 'MISSED'].includes(l.seg)) { half = NM; mode = 'TERM'; }
    else if (this.dest) { const d = inv(pos, this.dest).d / NM, k = clamp(d - 30, 0, 1); half = (1 + k) * NM; if (k < 1) mode = 'TERM'; } // 31 NM-től 1 NM alatt szűkül 2-ről 1 NM-re
    if (l.seg === 'SID' && this.i === 0) { half = 0.3 * NM; mode = 'DPRT'; }
    const conv = this.app?.conv, fin = l.role === 'MAPt' || l.role === 'FAF';
    if (conv && fin) { // ILS, LOC, VOR: csak a helyesen beállított NAV1 vezet
      const f = this.finalInfo(pos), c = this.nav?.check(this.app, pos); o.fin = f; o.mode = conv === 'ILS' ? 'LOC' : 'VOR'; o.radio = true;
      if (!c || !c.ok) { o.navErr = c ? c.errs : ['NO NAV1']; o.valid = false; o.half = NM; o.cdi = 0; return; }
      o.crs = l.role === 'MAPt' || Math.abs(n180(o.crs - f.crs)) < 15 ? f.crs : o.crs; o.xtk = Math.sin(c.x.ang * D) * c.x.d; if (conv === 'VOR' && c.x.d < 1000) o.cone = true; if (o.cone) o.xtk = f.xtk;
      o.full = c.x.full; o.half = Math.max(Math.sin(c.x.full * D) * c.x.d, 30); o.cdi = o.cone ? 0 : c.x.cdi; o.dme = c.x.dme; o.st = c.x.id; return;
    }
    if (this.app && fin && this.nav?.src === 'NAV1') { o.navErr = ['CDI NOT GPS']; o.valid = false; o.half = NM; o.cdi = 0; o.mode = 'APR'; return; } // RNP végső: a CDI-nek GPS-en kell állnia
    if (l.role === 'MAPt') {
      const f = this.finalInfo(pos); half = f.half; mode = 'APR'; o.xtk = f.xtk; o.crs = f.crs; o.fin = f;
    } else if (l.role === 'FAF') { const f = this.finalInfo(pos), k = clamp(o.dtg / (2 * NM), 0, 1); half = NM * k + 0.3 * NM * (1 - k); o.fin = f; if (k < 1) mode = 'APR'; }
    else if (l.role === 'MATF' && this.legs[this.i - 1]?.role === 'MAPt') { half = 0.3 * NM; mode = 'MAPR'; }
    o.half = half; o.mode = mode; o.cdi = clamp(o.xtk / half, -1.25, 1.25); // + : jobbra vagyunk
  }
  vertical(o, l, pos) {
    if (o.navErr) return;
    if (o.fin && (l.role === 'MAPt' || l.role === 'FAF') && !this.susp) {
      const ang = n180(pos.trk - o.fin.crs); if (Math.abs(ang) < 60 && Math.abs(o.cdi) < 1.2) { o.gp = { alt: o.fin.gpAlt, dev: o.fin.gpDev, full: o.fin.gpFull, active: l.role === 'MAPt' || o.fin.gpDev > -Math.min(o.fin.gpFull / 4, pos.gs * NM / 60 / FT * Math.tan(this.app.fas.gpa * D) / 5), hide: this.app.conv === 'VOR' || (this.app.conv && this.kind() === 'LOC'), adv: this.app.adv || this.kind() === 'LNAV' }; }
    }
    // süllyedési pálya a következő magasságkorlátokhoz, 3 fokkal
    if (l.seg === 'APP' || l.seg === 'STAR' || l.seg === 'ENR') {
      // a VNAV barometrikus: a műszer szerinti magassággal számol; a távolság a ténylegesen repült, levágott íven értendő, a korlát a forduló felénél teljesül
      const alt = pos.ind ?? pos.alt, C = [], G = this.legs, I = this.i, { r } = turnRadius(Math.max(pos.gs, 20) * NM / 3600), rad = x => Math.abs(n180(x)) * D;
      const turn = k => { const m = G[k], n = G[k + 1]; if (!n || n.gap || m.fo || n.pt === 'HM' || m.role === 'MAPt' || k > 0 && k !== I && G[k - 1].gap) return { th: 0, e: 0 }; const c = k === I ? o.crs : k > 0 ? inv(G[k - 1], m).brg : null; if (c == null) return { th: 0, e: 0 }; const th = Math.min(rad(inv(m, n).brg - c), 150 * D); return { th, e: Math.min(r * Math.tan(th / 2), 8000) - r * th / 2 }; };
      const ph = this.dynamic ? 0 : rad(pos.trk - o.crs), arc = ph > 0.05 && ph < 2.8 && o.xtk * n180(o.crs - pos.trk) > 0 ? Math.abs(o.xtk) * (ph - Math.sin(ph)) / (1 - Math.cos(ph)) : 0;
      const pv = I > 0 && !this.dynamic && !l.gap && ['APP', 'STAR', 'ENR'].includes(G[I - 1].seg) ? G[I - 1] : null, pa = pv?.lo ?? pv?.hi ?? null, pt = pv ? turn(I - 1) : null, db = pa != null && pt.th && arc ? Math.max(0, r * (ph - pt.th / 2)) : 0, len = pv ? inv(pv, l).d - pt.e : 0;
      const cap = pa != null ? pa + db * GRAD / FT : Infinity; if (!this.dynamic && this.vHold == null) { this.vHold = !(alt >= cap + 400); this.vA = this.vHold ? null : alt; } // magasabban érkezett: a tényleges magasságból számol meredekebb pályát
      const hi = this.vA ?? pa;
      let d = o.dtg + arc, off = 0, prev = l, floor = -Infinity, low = -Infinity, best = Infinity, tgt = null, g = GRAD;
      for (let k = I; k < G.length; k++) {
        const m = G[k]; if (m.seg === 'MISSED' || m.role === 'MAPt' || k > I && m.gap) break; if (k > I) { const x = inv(prev, m).d; d += x; off += x; } const { e } = turn(k); d -= e; off -= e; prev = m;
        if (m.lo != null) low = Math.max(low, m.lo); const a = m.lo ?? m.hi; if (a != null) { // ha az előző korláttól 3 foknál meredekebb kell, legfeljebb 6 fokig azt követi
          const raw = hi != null ? (hi - a) * FT / Math.max(len + off, 500) : 0; if (raw > 2 * GRAD && m.hi == null && this.vA == null) { d -= e; off -= e; continue; } if (m.lo != null) floor = Math.max(floor, m.lo); // ennél meredekebben csak legkisebb magasság, nem célpont
          const gr = clamp(raw, GRAD, 2 * GRAD), h = a + Math.max(d, 0) * gr / FT; C.push({ alt: a, d }); if (h < best && a >= floor) { best = h; g = gr; tgt = { id: m.id, alt: a, d: Math.max(d, 0) }; } }
        d -= e; off -= e;
      }
      if (tgt) { floor = low;
        if (db && pv.lo != null) floor = Math.max(floor, pv.lo); // a forduló feléig még az előző pont korlátja él
        const held = this.vHold !== false && cap < best, path = Math.max(held ? cap : best, floor); // az előző pont magasságán marad, amíg a következő süllyedés el nem kezdődik
        const cont = held ? best - db * g / FT <= pa + 30 : C.some(c => c.d > tgt.d && c.alt + (c.d - tgt.d) * GRAD / FT <= tgt.alt + 30); // megállás nélkül tovább süllyed
        const slope = path > floor && (!held || db) ? held ? GRAD : g : 0; // a jelző csak lejtős pályán látszik, a süllyedés kezdete előtt egy perctől, mint a Garminon
        o.vnav = { ...tgt, path, cont, wait: !!(o.gp && !o.gp.hide && !o.gp.active && !held && tgt.id === l.id), show: slope > 0 && alt - path > -pos.gs * NM / 60 / FT * slope, stop: held ? pa : tgt.alt, slope, dev: alt - path, vsr: o.valid && pos.gs > 25 && alt > tgt.alt ? -(alt - tgt.alt) / (tgt.d / (pos.gs * NM / 3600) / 60) : 0, tod: (tgt.d - (alt - tgt.alt) * FT / GRAD) };
      }
    }
    if (l.seg === 'SID' || l.seg === 'MISSED') { let c = Infinity; for (let k = this.i; k < this.legs.length; k++) { const m = this.legs[k]; if (m.hi != null) c = Math.min(c, m.hi); } o.ceil = c; }
  }
  holdGeo(l, gsMs) { const s = l.hold.dir === 'R' ? 1 : -1, { r } = turnRadius(gsMs), len = Math.max(gsMs * l.hold.min * 60, 1000); return { s, r, len, crs: l.hold.crs }; }
  updHold(l, pos, dt) {
    const h = this.hold || (this.hold = { ph: 'OUT', t: 0, n: 0, entry: '' }), gs = Math.max(pos.gs, 40) * NM / 3600, g = this.holdGeo(l, gs);
    const outB = n360(g.crs + 180), side = n360(g.crs + g.s * 90), base = offset(l, side, 2 * g.r);
    const o = { valid: true, id: l.id, half: NM, mode: 'TERM', holding: true, entry: h.entry, brg: inv(pos, l).brg, dtg: inv(pos, l).d, ceil: Infinity };
    const ot = track(base, offset(base, outB, 20000), pos);
    if (h.ph === 'OUT') {
      if (ot.atk > 0 && Math.abs(n180(pos.trk - outB)) < 60) h.t += dt;
      o.crs = outB; o.xtk = ot.xtk; if (Math.abs(n180(pos.trk - outB)) <= 30) h.rev = true; o.forced = h.rev ? null : l.hold.dir; // a kötelező irányú forduló csak egyszer: szélben a visszatérő korrekcióból nem lehet újabb teljes kör
      if (h.t >= l.hold.min * 60 || ot.atk > g.len * 1.4) { h.ph = 'IN'; h.t = 0; h.rev = false; }
    }
    if (h.ph === 'IN') {
      const it = track(offset(l, outB, 20000), l, pos); o.crs = g.crs; o.xtk = it.xtk; o.dtg = it.len - it.atk;
      if (Math.abs(n180(pos.trk - g.crs)) <= 90) h.rev = true; o.forced = h.rev ? null : l.hold.dir;
      if (Math.abs(n180(pos.trk - g.crs)) < 60 && o.dtg <= 0) { h.ph = 'OUT'; h.t = 0; h.n++; h.rev = false; }
    }
    o.ph = h.ph; o.t = h.t; o.n = h.n; o.cdi = clamp(o.xtk / o.half, -1.25, 1.25); return o;
  }
  // own: a pilóta saját minimuma { mode: 'DA' | 'DH', v }
  minimum() { const m = this.app?.minima; if (!m) return null; const names = this.app.types || KINDS, c = m[this.cat] ? this.cat : Object.keys(m)[0], k = m[c][this.minType] != null ? this.minType : m[c].findIndex(x => x != null), pub = m[c][k], e = Math.round(this.app.fas.elev), w = this.own, alt = w ? (w.mode === 'DH' ? e + w.v : w.v) : pub, da = ['LPV', 'LNAV/VNAV', 'ILS', 'V-LPV'].includes(names[k]); return { alt, pub, k, cat: c, dh: alt - e, own: !!w, below: alt < pub, lab: da ? 'DA' : 'MDA', type: names[k] }; }
}
// Kívánt dőlés az FD-hez és a robotpilótához
export function lateralCmd(o, trk, gsKt) {
  const v = Math.max(gsKt, 40) * NM / 3600, { bank } = turnRadius(v), ang = clamp(Math.atan(o.xtk / (v * 9)) / D, -45, 45);
  let e = n180(o.crs - ang - trk);
  if (o.forced === 'R' && e < -5) e += 360; if (o.forced === 'L' && e > 5) e -= 360;
  return clamp(e * 1.3, -Math.max(bank, 12), Math.max(bank, 12));
}
