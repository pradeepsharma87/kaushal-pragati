/* Kaushal Pragati Dashboard v1.9.1 – speed: libraries loaded only when needed, last data shown at once,
   raw sessions only for the last 60 days (older on request), version label */
var LIB_URL = { chart: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js', xlsx: 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js' }, _libP = {};
function loadLib(k) {
  if (_libP[k]) return _libP[k];
  _libP[k] = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = LIB_URL[k]; s.onload = ok; s.onerror = function () { delete _libP[k]; no(new Error('lib')); }; document.head.appendChild(s); });
  return _libP[k];
}

/* S1: charts come after the page is on screen; Excel library only when "Excel" is pressed */
var _chart0 = chart;
chart = function (host, id, cfg, cls) {
  if (window.Chart) return _chart0(host, id, cfg, cls);
  host.innerHTML = '<p class="small muted">' + L('चार्ट लोड हो रहा है…', 'Loading chart…') + '</p>';
  loadLib('chart').then(function () { if (document.body.contains(host)) _chart0(host, id, cfg, cls); }).catch(function () { host.innerHTML = '<p class="small muted">' + L('चार्ट लाइब्रेरी लोड नहीं हुई (इंटरनेट जाँचें)।', 'Chart library not loaded.') + '</p>'; });
};
var _exp191 = exportTable;
exportTable = function (id, kind) {
  if (kind !== 'xlsx' || window.XLSX) return _exp191(id, kind);
  toast(L('Excel फ़ाइल बन रही है…', 'Preparing Excel…'));
  loadLib('xlsx').then(function () { _exp191(id, kind); }).catch(function () { toast(L('Excel लाइब्रेरी नहीं आई – CSV दे रहे हैं', 'Excel library unavailable – giving CSV')); _exp191(id, 'csv'); });
};

/* S5: the last data of this browser tab is shown at once while fresh data loads (kept only in this tab; gone when the tab closes) */
var DCACHE = function () { return 'kp_dash_data_' + (A.user && A.user.uid || ''); };
var _apiD = api;
api = function (action, body) {
  return _apiD(action, body).then(function (j) {
    if (action === 'dashData' && j && j.ok) { try { sessionStorage.setItem(DCACHE(), JSON.stringify({ t: Date.now(), d: j.data })); } catch (e) { try { sessionStorage.removeItem(DCACHE()); } catch (x) {} } }
    return j;
  });
};
var _load191 = load;
load = function (keepPage) {
  if (!A.data && A.user) {
    try {
      var c = JSON.parse(sessionStorage.getItem(DCACHE()) || 'null');
      if (c && c.d) { prepare(c.d); A.stale = c.t; var h = location.hash.slice(1); if (PAGES.some(function (p) { return p[0] === h; })) A.page = h; shell(); }
    } catch (e) {}
  }
  return _load191(keepPage).then(function () { if (A.stale) { A.stale = 0; if (A.data && $('#top')) renderTop(); } });
};
var _prep191 = prepare;
prepare = function (D) { A.stale = 0; _prep191(D); };
var _top191 = renderTop;
renderTop = function () {
  _top191();
  var f = $('#top .fresh');
  if (f && A.stale) f.innerHTML += ' <span class="badge" style="background:#fff3d6;color:#8a5a00">⏳ ' + L('पिछला डेटा – ताज़ा हो रहा है…', 'Earlier data – refreshing…') + '</span>';
};
var _logout191 = logout;
logout = function (msg) { try { Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf('kp_dash_data_') === 0) sessionStorage.removeItem(k); }); } catch (e) {} _logout191(msg); };

/* version label + update check in the side bar */
var _shell191 = shell;
shell = function () { _shell191(); if (window.KPU) KPU.label($('#side .foot')); };

/* S4: profile page – sessions / check-ins older than 60 days on request */
A.fullSecs = {};
var _prof191 = PAGE_FN.profile;
PAGE_FN.profile = function (c) {
  _prof191(c);
  var p = A.sub.profile, m = A.data.meta || {}; if (!p || !m.rawFrom || !m.rawOld) return;
  var mine = A.data.sections.filter(function (s) { return p.kind === 'school' ? s.udise === p.id : s.vt === p.id; }), ids = mine.map(function (s) { return s.id; });
  if (!ids.length || ids.every(function (x) { return A.fullSecs[x]; })) return;
  var host = $('#pBody'); if (!host) return;
  var d = document.createElement('div'); d.className = 'card small'; d.style.marginBottom = '14px';
  d.innerHTML = '🗂 ' + L('यहाँ ' + fmtD(m.rawFrom) + ' के बाद के सत्र व check-in दिख रहे हैं (डैशबोर्ड तेज़ रखने के लिए)। ', 'Showing sessions & check-ins after ' + fmtD(m.rawFrom) + ' (keeps the dashboard fast). ') +
    '<button class="btn ghost sm" id="pOld">⇩ ' + L('पुराना रिकॉर्ड भी लाएँ', 'Load older records') + '</button>';
  host.insertBefore(d, host.firstChild);
  $('#pOld').onclick = function () {
    this.disabled = true; this.textContent = L('ला रहे हैं…', 'Loading…');
    api('dashSecDetail', { secIds: ids }).then(function (r) {
      if (!r.ok) return fail(r);
      var have = {}; A.data.sessions.forEach(function (x) { have[x[0]] = 1; });
      r.sessions.forEach(function (x) { if (!have[x[0]]) A.data.sessions.push(x); });
      var hc = {}; A.data.checkins.forEach(function (x) { hc[x.slice(0, 3).join('|')] = 1; });
      r.checkins.forEach(function (x) { if (!hc[x.slice(0, 3).join('|')]) A.data.checkins.push(x); });
      ids.forEach(function (x) { A.fullSecs[x] = 1; });
      PAGE_FN.profile(c);
    });
  };
};
setTimeout(function () { loadLib('chart').catch(function () {}); }, 0);
