import { inv, NM } from './geo.js';
// ETE a jelenlegi földi sebességgel, ahogy a Garmin számolja: a következő pontig, majd szakaszonként tovább a célig.
export function eta(fms, o, p) {
  const legs = fms.legs, r = { legs: [], next: null, dest: null }, l = legs[fms.i]; if (!p || !l || l.pt === 'HM' || o?.holding || o?.raw) return r;
  const v = p.gs > 25 ? p.gs * NM / 3600 : null; let d = Math.max(0, o?.valid && Number.isFinite(o.dtg) ? o.dtg : inv(p, l).d); const past = l.role === 'MAPt' && fms.susp, missed = l.seg === 'MISSED'; if (past) return r;
  for (let k = fms.i; k < legs.length; k++) { const q = legs[k]; if (q.pt === 'HM' || k > fms.i && q.gap || !missed && q.seg === 'MISSED') break; if (k > fms.i) d += inv(legs[k - 1], q).d; r.dest = r.legs[k] = { id: q.id, d, ete: v ? d / v : null }; }
  r.next = r.legs[fms.i]; return r;
}
const two = n => String(n).padStart(2, '0');
export const fmtEte = s => { if (s == null || !Number.isFinite(s) || s > 86400) return '--:--'; s = Math.round(s); return s < 3600 ? `${Math.floor(s / 60)}:${two(s % 60)}` : `${Math.floor(s / 3600)}h${two(Math.floor(s % 3600 / 60))}`; };
export const fmtClock = (ms, utc = true) => { const t = new Date(ms); return utc ? `${two(t.getUTCHours())}:${two(t.getUTCMinutes())}Z` : `${two(t.getHours())}:${two(t.getMinutes())}L`; };
export const fmtEta = (ete, now, utc) => ete == null || !Number.isFinite(ete) || ete > 86400 ? '--:--' : fmtClock(now + ete * 1000, utc);
