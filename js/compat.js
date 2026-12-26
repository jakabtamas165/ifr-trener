// Régebbi Safari (iPadOS 13.4–15.3) hiányzó funkciói, és látható hibaüzenet, ha az app nem tud elindulni. Hagyományos script, a modulok előtt fut.
(function () {
  var at = function (n) { n = Math.trunc(n) || 0; if (n < 0) n += this.length; return n < 0 || n >= this.length ? undefined : this[n]; };
  [Array, String, Object.getPrototypeOf(Int8Array)].forEach(function (C) { if (!C.prototype.at) Object.defineProperty(C.prototype, 'at', { value: at, writable: true, configurable: true }); });
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var Q = window.MediaQueryList && MediaQueryList.prototype; if (Q && !Q.addEventListener && Q.addListener) Q.addEventListener = function (t, f) { this.addListener(f); };
  var d = document.getElementById('start');
  if (d && !d.showModal) { // a <dialog> 15.4 előtt nem létezik
    var bg = document.createElement('div'); bg.className = 'dbg'; bg.hidden = true; d.parentNode.insertBefore(bg, d); d.className = 'poly'; d.open = false;
    d.showModal = function () { d.open = true; d.setAttribute('open', ''); bg.hidden = false; }; d.close = function () { d.open = false; d.removeAttribute('open'); bg.hidden = true; };
  }
  var why = ''; window.addEventListener('error', function (e) { if (!why && e.message) why = e.message; });
  setTimeout(function () { if (window.IFR_OK) return; var b = document.createElement('div'), v = (/OS (\d+[_.\d]*) like Mac|Version\/([\d.]+)/.exec(navigator.userAgent) || []); b.className = 'fail';
    b.textContent = 'Az app nem tudott elindulni. Frissítsd az iPadOS-t vagy a böngészőt. / The app could not start. Update iPadOS or the browser. (' + (v[1] || v[2] || '?') + (why ? ', ' + why.slice(0, 120) : '') + ')'; document.body.appendChild(b); }, 8000);
})();
