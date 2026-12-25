// ForeFlight-kapcsolat: .fpl / .gpx beolvasás, útvonal átadás linkkel, szimulált GPS küldés a helyi szerveren át.
import { WPT, userLeg } from './data.js';
export function parsePlan(text) {
  const x = new DOMParser().parseFromString(text, 'text/xml'); if (x.querySelector('parsererror')) throw new Error('Unreadable file.');
  const all = n => [...x.getElementsByTagNameNS('*', n)], sub = (e, n) => e.getElementsByTagNameNS('*', n)[0]?.textContent.trim();
  const ok = (id, la, lo) => { la = +la; lo = +lo; if (!(Math.abs(la) <= 90 && Math.abs(lo) <= 180)) throw new Error('Invalid coordinate: ' + id); return userLeg({ id: String(id || 'WPT').slice(0, 10), lat: la, lon: lo }); };
  const tab = new Map(all('waypoint').map(w => [sub(w, 'identifier') + '|' + (sub(w, 'type') || ''), w]));
  let legs = all('route-point').map(r => { const id = sub(r, 'waypoint-identifier'), w = tab.get(id + '|' + (sub(r, 'waypoint-type') || '')) || [...tab].find(([k]) => k.startsWith(id + '|'))?.[1]; if (!w) throw new Error('Missing waypoint: ' + id); return ok(id, sub(w, 'lat'), sub(w, 'lon')); });
  if (!legs.length) legs = all('rtept').map(r => ok(sub(r, 'name'), r.getAttribute('lat'), r.getAttribute('lon')));
  if (!legs.length) throw new Error('No route in this file.'); return legs;
}
export const ffLink = legs => 'foreflightmobile://maps/search?q=' + encodeURIComponent(legs.filter(l => l.pt !== 'HM' && l.seg !== 'MISSED').map(l => WPT[l.id]?.apt ? l.id : `${l.lat.toFixed(5)}/${l.lon.toFixed(5)}`).join(' '));
export const gpx = tr => `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="IFR Trainer" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>IFR practice</name><trkseg>${tr.map(p => `<trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}"><ele>${(p.alt * 0.3048).toFixed(1)}</ele><time>${new Date(p.t).toISOString()}</time></trkpt>`).join('')}</trkseg></trk></gpx>`;
