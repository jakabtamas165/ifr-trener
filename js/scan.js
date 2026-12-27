// Kamera és QR. A QR-könyvtár csak itt, párosításkor töltődik be.
export async function qrCanvas(text, cv) { const { qrcode } = await import('./qr.js'), q = qrcode(0, 'L'); q.addData(text); q.make(); const n = q.getModuleCount(), k = Math.max(3, Math.floor(640 / (n + 8))), c = cv.getContext('2d'); cv.width = cv.height = (n + 8) * k; c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.width); c.fillStyle = '#000'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) c.fillRect((x + 4) * k, (y + 4) * k, k, k); }
export class Scanner {
  constructor(video, hit) { this.v = video; this.hit = hit; this.s = null; this.face = 'environment'; this.c = document.createElement('canvas'); }
  async start() { this.stop(); const my = this.my = {}; if (!navigator.mediaDevices?.getUserMedia) return false; let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: this.face, width: { ideal: 1280 } } }); } catch { return false; } if (my !== this.my) { s.getTracks().forEach(t => t.stop()); return false; }
    this.s = s; this.v.srcObject = s; this.v.setAttribute('playsinline', ''); this.v.muted = true; this.v.play()?.catch?.(() => {}); const { jsQR } = await import('./qr.js'); if (my === this.my) this.loop(jsQR, my); return true; }
  loop(jsQR, my) { if (my !== this.my) return; const v = this.v, c = this.c; if (v.videoWidth) { const k = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight)), w = c.width = Math.round(v.videoWidth * k), h = c.height = Math.round(v.videoHeight * k), x = c.getContext('2d'); x.drawImage(v, 0, 0, w, h); const r = jsQR(x.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); if (r?.data) this.hit(r.data); } setTimeout(() => this.loop(jsQR, my), 140); }
  flip() { this.face = this.face === 'user' ? 'environment' : 'user'; return this.start(); }
  stop() { this.my = null; this.s?.getTracks().forEach(t => t.stop()); this.s = null; this.v.srcObject = null; }
}
