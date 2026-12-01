/* Kaushal Pragati – service worker (offline app shell) */
var VERSION = 'kp-v1.9.1';
var SHELL = ['./', 'index.html', 'config.js', 'kpupdate.js', 'css/app.css', 'js/core.js', 'js/engine.js', 'js/calc.js', 'js/diary.js', 'js/activity.js', 'js/secure.js', 'js/v18.js', 'js/c19.js', 'js/setup.js', 'js/forms.js', 'js/views.js', 'js/main.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'data/jobroles.json', 'data/vtps.json', 'data/schools.json'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== VERSION && k.indexOf('kp-') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                                   // API calls (POST) go straight to network
  if (url.search.indexOf('kpcheck=') >= 0) return;                    // v1.9.1: version check always asks GitHub
  if (url.hostname.indexOf('script.google') >= 0 || url.hostname.indexOf('googleusercontent') >= 0 || url.hostname.indexOf('drive.google') >= 0) return;
  var sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && (url.pathname.indexOf('/admin/') >= 0 || url.pathname.indexOf('/dashboard/') >= 0 || url.pathname.indexOf('/verify/') >= 0)) return;   // Admin & Dashboard apps are online-only: always fresh
  if (/\/(admin|dashboard|verify)\//.test(req.referrer || '')) return;   // v1.8: their CDN files (Chart.js, SheetJS) are not handled by the VT app's worker
  if (sameOrigin || /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(url.hostname)) {
    // cache first, refresh in background (stale-while-revalidate)
    e.respondWith(caches.open(VERSION).then(function (c) {
      return c.match(req, { ignoreSearch: sameOrigin }).then(function (hit) {
        var net = fetch(req).then(function (res) { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
  }
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (cl) { if (cl.length) return cl[0].focus(); return self.clients.openWindow('./'); }));
});
