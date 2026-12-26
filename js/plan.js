// Terv szerkesztése: útvonal begépelése, beszúrás, csere, STAR és megközelítés cseréje repülés közben, mentés.
import { WPT, userLeg, appendApp } from './data.js';
const RE = /-?\d+\.\d+\s*[,;]\s*-?\d+\.\d+|[^\s,;]+/g;
// "LHKK BUZRA KEZAL LHBP" vagy "47.489,21.615": pontok; bad: ami nincs az adatbázisban
export function parseRoute(text, taken = []) {
  const pts = [], bad = []; let n = 1; const used = new Set(taken);
  for (const s of (String(text).toUpperCase().match(RE) || [])) {
    if (s === 'DCT' || /^[-–>.]+$/.test(s)) continue; const m = s.match(/^(-?\d+\.\d+)\s*[,;]\s*(-?\d+\.\d+)$/);
    if (m) { if (Math.abs(m[1]) > 90 || Math.abs(m[2]) > 180) { bad.push(s); continue; } while (used.has('P' + n)) n++; used.add('P' + n); pts.push({ id: 'P' + n, lat: +m[1], lon: +m[2] }); }
    else if (Object.prototype.hasOwnProperty.call(WPT, s)) pts.push(WPT[s]); else bad.push(s);
  }
  return { pts, bad };
}
export const canEdit = l => !!l && (l.seg === 'ENR' || !!l.user);
export const canInsert = l => !!l && l.seg !== 'APP' && l.seg !== 'MISSED'; // a megközelítés közölt pontjai közé nem kerülhet semmi
// at: ez elé kerül; null: a STAR vagy a megközelítés elé, ha nincs, a végére
export function insertPts(legs, i, pts, at = null) {
  const L = [...legs]; let k = at; if (k == null) { k = L.findIndex(l => l.seg === 'STAR' || l.seg === 'APP'); if (k < 0) k = L.length; }
  const seg = L[k] && L[k].seg === 'STAR' && L[k - 1]?.seg === 'STAR' ? 'STAR' : L[k]?.seg === 'SID' ? 'SID' : 'ENR';
  L.splice(k, 0, ...pts.map(p => seg === 'ENR' ? userLeg(p) : { ...userLeg(p), seg, user: true })); return { legs: L, at: k, i: legs.length && k <= i ? i + pts.length : i };
}
// STAR vagy megközelítés betöltése a meglévő tervbe. A folyamatban lévő szakasz nem változik meg magától:
// ha a pont az új eljárásban is megvan, onnan megy tovább; ha nincs, a pont marad, utána szakadás. same: a mostani szakasz él tovább
export function swapProc(legs, i, next, { star = false, apt = null, air = false } = {}) {
  const drop = star ? ['STAR', 'APP', 'MISSED'] : ['APP', 'MISSED'], cur = legs[i]; let keep = legs.filter(l => !drop.includes(l.seg));
  if (star) keep = keep.filter(l => l.seg !== 'ENR' || l.id !== next[0].id && l.id !== apt); else if (keep.at(-1)?.id === apt) keep.pop();
  let held = false; const inNew = cur ? next.findIndex(l => l.id === cur.id && l.pt !== 'HM' && l.seg !== 'MISSED') : -1;
  if (cur && air && !keep.includes(cur) && inNew < 0 && cur.pt !== 'HM' && cur.seg !== 'MISSED' && cur.id !== apt) { keep.push({ ...userLeg(cur), dir: cur.dir, pt: cur.pt === 'IF' ? 'TF' : cur.pt, pubBrg: cur.pubBrg, pubNm: cur.pubNm }); held = true; }
  const r = appendApp(keep, next), L = r.legs, n = r.n; if (held) L[n].gap = true;
  else if (L[n].pt === 'IF' && !L[n].gap && L[n - 1]?.seg === 'ENR') L[n].pt = 'TF'; // a beírt útvonal szakasza vezet az eljárás első pontjára
  let j = cur ? L.indexOf(cur) : -1, same = j >= 0; if (!same && held) { j = n - 1; same = true; } if (!same && inNew >= 0) { j = n + inNew; same = air && cur.pt !== 'HM'; } if (j < 0) j = n;
  return { legs: L, n, i: j, same, held };
}
// Mentett terv: AIRAC-váltás után az eljárások már nem érvényesek, csak a beírt útvonal marad
export function unpack(s, airac, now = Date.now()) {
  if (!s || !Array.isArray(s.legs) || !s.legs.length || s.legs.some(l => !l || !Number.isFinite(l.lat) || !Number.isFinite(l.lon))) return null;
  const old = s.airac !== airac, legs = old ? s.legs.filter(l => l.seg === 'ENR') : s.legs; if (!legs.length) return null; if (legs[0].gap) legs[0].gap = false;
  const go = !old && s.live && now - s.t < 30 * 60e3 && now >= s.t; return { legs, i: go ? Math.min(Math.max(0, s.i | 0), legs.length - 1) : 0, go, old, app: old ? null : s.app || null };
}
