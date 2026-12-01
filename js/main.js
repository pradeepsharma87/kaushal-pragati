/* Kaushal Pragati – router & start-up */
'use strict';
var LOGGED_IN = false;
function route(h) { if (location.hash === h) handleRoute(); else location.hash = h; }
function handleRoute() {
  closeModal();
  if (!LOGGED_IN || !S.user) return viewLogin();
  var h = location.hash || '#dashboard', parts = h.slice(1).split('/'), top = parts[0];
  var setupDone = isSetupDone();
  if (!setupDone && ['setup', 'settings', 'comments'].indexOf(top) < 0) { if (S.profile && S.profile.setupDone) { /* masters became incomplete */ } else return route('#setup/1'); }
  $('#bottomnav').classList.toggle('hidden', !setupDone && top === 'setup');
  $$('#bottomnav a').forEach(function (a) { a.classList.toggle('active', a.dataset.tab === top || (top === 'section' && a.dataset.tab === 'dashboard') || (['form', 'checkin'].indexOf(top) >= 0 && a.dataset.tab === 'new') || (top === 'view' && a.dataset.tab === 'forms')); });
  $('#backBtn').classList.toggle('hidden', ['section', 'form', 'view', 'checkin', 'comments', 'timetable', 'comp', 'remedial', 'tracer'].indexOf(top) < 0 && !(top === 'setup' && setupDone));
  try {
    if (top === 'dashboard' || top === '') return viewDashboard();
    if (top === 'forms') return viewForms();
    if (top === 'new') return viewNew();
    if (top === 'masters') return viewMasters();
    if (top === 'comments') return viewComments();
    if (top === 'timetable') return viewTimetable();
    if (top === 'comp') return viewCompetency(parts[1], decodeURIComponent(parts[2] || ''));
    if (top === 'remedial') return viewRemedial();
    if (top === 'tracer') return viewTracer();
    if (top === 'settings') return viewSettings();
    if (top === 'setup') return viewSetup(Number(parts[1]) || 1);
    if (top === 'checkin') return viewCheckin();
    if (top === 'section') return viewSection(parts[1]);
    if (top === 'view') return viewForm(parts[1]);
    if (top === 'form') return parts[1] === 'session' ? viewSessionForm(parts[2]) : viewActivityForm(parts[1], parts[2]);
    return viewDashboard();
  } catch (e) {
    console.error(e);
    render('<div class="alert err">' + L('कुछ गड़बड़ हुई: ', 'Something went wrong: ') + esc(e.message) + '</div><a class="btn" href="#dashboard">' + L('डैशबोर्ड', 'Dashboard') + '</a>');
  }
}

function start() {
  setTheme(localStorage.getItem('kp_theme') || 'light');
  document.documentElement.lang = LANG; applyStaticLang();
  $('#backBtn').onclick = function () { history.length > 1 ? history.back() : route('#dashboard'); };
  $('#syncBtn').onclick = function () { syncNow(true); };
  window.addEventListener('online', function () { updateTopbar(); syncNow(); });
  window.addEventListener('offline', updateTopbar);
  window.addEventListener('hashchange', handleRoute);
  window.onSynced = function () { clearTimeout(S._cmT); S._cmT = setTimeout(fetchComments, 3000); var t = (location.hash || '').slice(1).split('/')[0]; if (['dashboard', 'forms', 'view', ''].indexOf(t) >= 0) handleRoute(); };
  setInterval(function () { syncNow(); }, 180000);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { S.hiddenAt = Date.now(); return; }
    if (LOGGED_IN && pinEnabled() && S.hiddenAt && Date.now() - S.hiddenAt > PIN_IDLE_MS && !$('#pinLock')) showPinLock();
    syncNow(); maybeNotify();
  });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  DB.open().then(loadState).then(loadStatic).then(function () { return kvGet('session'); }).then(function (sess) {
    LOGGED_IN = !!(sess && S.user);
    updateTopbar();
    var bg = function () { if (!LOGGED_IN) return; bootstrap().catch(function () {}).then(function () { return ensureAllCurricula(); }).catch(function () {}); fetchComments(); setTimeout(function () { checkInventory(true); }, 8000); syncNow(); maybeNotify(); if (window.queueSummary) window.queueSummary(); afterOpen(); };
    var go = function () { handleRoute(); bg(); };
    // v1.8: student details are encrypted – the app opens with the PIN, or else the password
    if (LOGGED_IN && encOn() && !SEC.dk) {
      return dkHasPin().then(function (hp) {
        if (hp && pinEnabled()) { render('<div class="splash">🔒</div>'); showPinLock(go); }
        else { LOGGED_IN = false; viewLogin(L('सुरक्षा के लिए पासवर्ड डालकर ऐप खोलें (PIN लगाने पर अगली बार सिर्फ़ PIN)', 'Enter your password to open the app (set a PIN to use only the PIN next time)')); }
      });
    }
    if (LOGGED_IN && pinEnabled()) { render('<div class="splash">🔒</div>'); showPinLock(go); } else go();
  }).catch(function (e) {
    render('<div class="alert err">' + L('ऐप शुरू नहीं हो सका: ', 'App could not start: ') + esc(e && e.message) + '<br>' + L('पहली बार ऐप खोलने के लिए इंटरनेट आवश्यक है।', 'Internet is needed to open the app the first time.') + '</div>');
  });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      reg.addEventListener('updatefound', function () {
        var nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBar(false); });
      });
      setInterval(function () { if (navigator.onLine) reg.update().catch(function () {}); }, 30 * 60000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden && navigator.onLine) reg.update().catch(function () {}); });
    }).catch(function () {});
  }
}
var _viewLogin = viewLogin;
viewLogin = function (m) { LOGGED_IN = false; _viewLogin(m); };
document.addEventListener('DOMContentLoaded', start);
