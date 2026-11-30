/* Network helper: warm-up ping, "waking the server" banner, timeout + retry, keep-alive while open. */
(function () {
  var of = window.fetch.bind(window), lastOk = 0, shown = false, bar = null, pending = 0;
  var lang = (function () { try { return localStorage.getItem('owner_lang') || document.documentElement.lang || 'ar'; } catch (e) { return 'ar'; } })();
  var MSG = { ar: 'السيرفر بيصحى من النوم… ممكن ياخد لحد دقيقة أول مرة. استنى شوية ومتقفلش التطبيق.', en: 'Waking the server up… the first request can take up to a minute. Please wait.', de: 'Server wird geweckt… die erste Anfrage kann bis zu einer Minute dauern.' };
  var RETRY = { ar: 'بنحاول تاني…', en: 'Retrying…', de: 'Neuer Versuch…' };
  function txt(m) { var l = (document.documentElement.lang || lang || 'ar').slice(0, 2); return (m[l] || m.ar); }
  function show(m) {
    if (!document.body) return;
    if (!bar) { bar = document.createElement('div'); bar.id = 'wakebar'; bar.setAttribute('role', 'status'); bar.style.cssText = 'position:fixed;left:8px;right:8px;top:max(8px,env(safe-area-inset-top));z-index:99999;background:#1e1b4b;color:#fff;padding:10px 14px;border-radius:12px;font:600 14px system-ui,sans-serif;text-align:center;box-shadow:0 4px 16px rgba(0,0,0,.3)'; document.body.appendChild(bar); }
    bar.textContent = m; bar.style.display = 'block'; shown = true;
  }
  function hide() { if (bar) bar.style.display = 'none'; shown = false; }
  function asleepLikely() { return Date.now() - lastOk > 8 * 60 * 1000; }
  var LONG = /^\/api\/(ai\/|tts|exam|stories|story|placement|admin|owner\/export)/;
  function once(url, init, ms) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms), o = Object.assign({}, init || {});
    if (o.signal) { var s = o.signal; s.addEventListener && s.addEventListener('abort', function () { c.abort(); }); }
    o.signal = c.signal;
    return of(url, o).finally(function () { clearTimeout(t); });
  }
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var path = url.replace(/^https?:\/\/[^/]+/, '');
    if (path.indexOf('/api/') !== 0 || typeof input !== 'string') return of(input, init);
    var method = ((init && init.method) || 'GET').toUpperCase();
    var safe = method === 'GET' || /^\/api\/(auth\/(login|guest)|owner\/login)/.test(path);
    var tries = safe ? 3 : 2, timeout = LONG.test(path) ? 90000 : 40000, n = 0;
    pending++;
    var tm = setTimeout(function () { if (pending > 0 && asleepLikely() && path.indexOf('/api/health') !== 0) show(txt(MSG)); }, 2500);
    function go() {
      n++;
      return once(input, init, n === 1 && asleepLikely() ? 70000 : timeout).then(function (r) {
        if ((r.status === 502 || r.status === 503 || r.status === 504) && n < tries) { show(txt(MSG)); return new Promise(function (ok) { setTimeout(ok, 2500 * n); }).then(go); }
        if (r.status < 500) lastOk = Date.now();
        return r;
      }, function (e) {
        var aborted = e && e.name === 'AbortError';
        if (n < tries && (safe || !aborted)) { show(txt(n > 1 ? RETRY : MSG)); return new Promise(function (ok) { setTimeout(ok, 2000 * n); }).then(go); }
        throw e;
      });
    }
    return go().finally(function () { clearTimeout(tm); if (--pending <= 0) { pending = 0; hide(); } });
  };
  // warm-up as soon as the app opens, then keep the free server awake while the app is open
  function ping() { of('/api/health', { cache: 'no-store' }).then(function (r) { if (r.ok) { lastOk = Date.now(); if (pending <= 0) hide(); } }).catch(function () { }); }
  ping();
  setInterval(function () { if (document.visibilityState === 'visible') ping(); }, 9 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && asleepLikely()) ping(); });
})();
