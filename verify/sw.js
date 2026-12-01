/* Kaushal Pragati – verification page: works offline after the first open (cache first, refreshed in background) */
var V = 'kpv-v1.9.1', FILES = ['./', 'index.html', 'verify.js', 'manifest.webmanifest', '../config.js', '../kpupdate.js', '../css/app.css', '../icons/icon-192.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(FILES.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== V && x.indexOf('kpv-') === 0; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin || u.search.indexOf('kpcheck=') >= 0) return;
  e.respondWith(caches.open(V).then(function (c) { return c.match(r, { ignoreSearch: true }).then(function (hit) { var net = fetch(r).then(function (res) { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(function () { return hit; }); return hit || net; }); }));
});
