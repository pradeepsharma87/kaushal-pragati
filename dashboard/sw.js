/* Kaushal Pragati v1.9.1 – dashboard app: keeps its own files on the device so it opens fast.
   Data (API calls to Apps Script) is never stored here. New versions come through the "update" pop-up (kpupdate.js). */
var V = 'kpd-v1.9.1';
self.addEventListener('install', function (e) { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== V && x.indexOf('kpd-') === 0; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.search.indexOf('kpcheck=') >= 0) return;
  var same = u.origin === self.location.origin;
  if (!same && !/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u.hostname)) return;   // Apps Script, Drive photos: always network
  // cache first, refreshed in the background (the next open gets the newer copy)
  e.respondWith(caches.open(V).then(function (c) {
    return c.match(r).then(function (hit) {
      var net = fetch(r).then(function (res) { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
