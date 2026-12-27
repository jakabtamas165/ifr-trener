import { n180 } from './geo.js';
// Közvetlen kapcsolat két készülék között ugyanazon a wifin (WebRTC adatcsatorna). Szerver és internet nem kell hozzá: a két oldal egy-egy QR-kódot olvas le.
// A kód: IFR1|o vagy a|próba azonosító|ufrag|pwd|DTLS ujjlenyomat (base64)|ip:port,…  A teljes SDP-t ebből rakjuk össze, így elfér egy kis QR-ben.
const need = (s, re) => { const m = s.match(re); if (!m) throw new Error("bad sdp"); return m[1]; }, ICE = /^[A-Za-z0-9+/]{4,256}$/, HOST = /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-f:]+|[0-9a-zA-Z-]+\.local)$/;
export function pack(type, id, sdp) {
  const c = [...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].map(m => [m[1], m[2]]).filter(([h]) => !/^(127\.|169\.254\.|::1$|fe80)/i.test(h)), v4 = c.filter(([h]) => !h.includes(':')), all = [...v4, ...c.filter(([h]) => h.includes(':'))].slice(0, 5);
  if (!all.length) throw new Error("no network"); const fp = need(sdp, /a=fingerprint:sha-256 ([0-9A-F:]+)/i).split(':').map(x => String.fromCharCode(parseInt(x, 16))).join('');
  return ['IFR1', type === 'offer' ? 'o' : 'a', id, need(sdp, /a=ice-ufrag:(\S+)/), need(sdp, /a=ice-pwd:(\S+)/), btoa(fp), all.map(x => x.join(':')).join(',')].join('|');
}
export function unpack(text) {
  const [h, t, id, u, p, f, c] = String(text).trim().split('|'); if (h !== 'IFR1' || !/^[oa]$/.test(t) || !/^[a-z0-9]{4}$/.test(id) || !ICE.test(u) || !ICE.test(p) || !c) return null; let fp; try { fp = atob(f); } catch { return null; } if (fp.length !== 32) return null;
  const L = c.split(',').map(x => { const i = x.lastIndexOf(':'); return [x.slice(0, i), +x.slice(i + 1)]; }); if (L.length > 5 || !L.every(([a, b]) => HOST.test(a) && b > 0 && b < 65536)) return null;
  return { id, type: t === 'o' ? 'offer' : 'answer', sdp: ['v=0', 'o=- 1 1 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', `a=ice-ufrag:${u}`, `a=ice-pwd:${p}`, `a=fingerprint:sha-256 ${[...fp].map(x => x.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':')}`, `a=setup:${t === 'o' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ...L.map(([a, b], i) => `a=candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${a} ${b} typ host`), ''].join('\r\n') };
}
export class Link {
  constructor(on) { this.on = on; this.pc = null; this.id = null; this.up = false; this.dead = false; } // on: { data, ctl, state }
  static get supported() { return typeof RTCPeerConnection !== 'undefined'; }
  open() { this.pc = new RTCPeerConnection({ iceServers: [] }); this.pc.onconnectionstatechange = this.pc.oniceconnectionstatechange = () => { const s = this.pc.connectionState || this.pc.iceConnectionState; if (s === 'failed' || s === 'closed') this.dead = true; this.on.state?.(); }; }
  bind(c) { if (c.label === 'att') this.att = c; else this.ctl = c; c.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') this.on[c.label === 'att' ? 'data' : 'ctl']?.(m); }; c.onopen = c.onclose = () => { this.up = this.att?.readyState === 'open' && this.ctl?.readyState === 'open'; if (c.readyState === 'closed') this.dead = true; this.on.state?.(); }; if (c.readyState === 'open') c.onopen(); }
  gathered() { const p = this.pc; return new Promise(r => { const t = setTimeout(r, 2500), f = () => { if (p.iceGatheringState === 'complete') { clearTimeout(t); r(); } }; p.addEventListener('icegatheringstatechange', f); f(); }); }
  async offer() { this.open(); this.id = Math.random().toString(36).slice(2, 6).padEnd(4, '0'); this.bind(this.pc.createDataChannel('att', { ordered: false, maxRetransmits: 0 })); this.bind(this.pc.createDataChannel('ctl')); await this.pc.setLocalDescription(await this.pc.createOffer()); await this.gathered(); return pack('offer', this.id, this.pc.localDescription.sdp); }
  async answer(o) { this.open(); this.id = o.id; this.pc.ondatachannel = e => this.bind(e.channel); await this.pc.setRemoteDescription({ type: 'offer', sdp: o.sdp }); await this.pc.setLocalDescription(await this.pc.createAnswer()); await this.gathered(); return pack('answer', this.id, this.pc.localDescription.sdp); }
  accept(a) { return this.pc.setRemoteDescription({ type: 'answer', sdp: a.sdp }); }
  send(m) { if (this.att?.readyState === 'open' && this.att.bufferedAmount < 4000) this.att.send(JSON.stringify(m)); }
  tell(m) { if (this.ctl?.readyState !== 'open') return false; this.ctl.send(JSON.stringify(m)); return true; }
  close() { this.up = false; this.dead = true; if (this.pc) { this.pc.onconnectionstatechange = this.pc.oniceconnectionstatechange = null; for (const c of [this.att, this.ctl]) if (c) c.onclose = null; this.pc.close(); } }
}
const fin = (...v) => v.every(Number.isFinite);
// A távoli műhorizont a fogadó oldalon. Elakadt, régi vagy hibás adatból sosem lesz kép: 0,6 s után hibajelzés, és nem vált át a saját giróra.
export class Remote {
  constructor() { this.reset(); }
  reset() { this.m = null; this.seq = -1; this.at = -9; this.base = null; this.late = 0; this.s = null; this.st = null; }
  feed(m, now) { // m: { s: sorszám, t: küldés ideje a küldő óráján (s), ok, p, b, l, n, w, h }
    if (!fin(m.s, m.t) || m.s <= this.seq) return false; this.seq = m.s; const d = now - m.t; this.base = this.base == null ? d : Math.min(d, this.base + 2e-4 * Math.max(0, now - this.at)); this.late = d - this.base; if (this.late > 0.5) return false; // torlódás után érkező, elavult csomag
    if (m.ok && !(fin(m.p, m.b, m.l, m.n) && Math.abs(m.p) <= 90 && Math.abs(m.b) <= 180)) return false; this.m = m; this.at = now; return true;
  }
  live(now) { return !!this.m && now - this.at < 0.6; }
  out(now) {
    if (!this.live(now)) { this.s = null; return { ok: false, why: 'NO SENSOR LINK' }; } const m = this.m; if (!m.ok) { this.s = null; return { ok: false, why: m.w === 'ALIGN REQUIRED' || m.w === 'RE-ALIGN' ? m.w : 'NO GYRO' }; }
    // a wifi egyenetlenül hozza a csomagokat: rövid simítás, 50 ms
    const k = this.s ? 1 - Math.exp(-Math.min(now - this.st, 0.2) / 0.05) : 1, q = this.s || { p: m.p, b: m.b, n: m.n }; this.st = now; this.s = { p: q.p + (m.p - q.p) * k, b: n180(q.b + n180(m.b - q.b) * k), n: q.n + (m.n - q.n) * k }; return { ok: true, pitch: this.s.p, bank: this.s.b, turn: this.s.n, slip: m.l };
  }
  heading(now) { return this.live(now) && Number.isFinite(this.m.h) ? this.m.h : null; }
}
