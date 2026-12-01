/* Kaushal Pragati – dashboard, section report, my forms, form view, masters, settings */
'use strict';
function statusBadge(f) {
  if (f.status === 'draft') return '<span class="badge draft">' + L('ड्राफ्ट', 'Draft') + '</span>';
  if (f.status === 'void') return '<span class="badge void">Void</span>';
  return (f.stage === 'plan' ? '<span class="badge going">' + L('योजना', 'Plan') + '</span> ' : '') + (f.sync === 'synced' ? '<span class="badge synced">' + L('Synced ✓', 'Synced ✓') + '</span>' : '<span class="badge pending">' + L('Sync बाकी', 'Sync pending') + '</span>');
}
function formTitle(f) {
  if (f.type === 'session') return '📘 ' + L('दैनिक सत्र', 'Daily session') + (f.held ? '' : ' – ' + L('नहीं हुआ', 'not held'));
  if (f.type === 'competency') return '🎯 ' + L('छात्र-दक्षता', 'Competency') + ' – ' + String(f.unit || '').replace('|', '-') + (f.re ? ' (' + L('दोबारा', 're') + ')' : '');
  if (f.type === 'remedial') return '🩹 ' + L('उपचारात्मक सत्र', 'Remedial session');
  if (f.type === 'tracer') return '🎓 ' + L('पूर्व-छात्र संपर्क', 'Alumni call') + ' – ' + f.round + L(' महीने', ' m');
  if (!ATYPES[f.atype]) return f.type || '';
  var m = ATYPES[f.atype]; return m[0] + ' ' + LL(m[1]) + (f.eventName ? ' – ' + f.eventName : f.place ? ' – ' + f.place : f.person ? ' – ' + f.person : '');
}

/* ================= REMINDERS (every 48 h) ================= */
function reminders() {
  var out = [], H = CFG.REMINDER_HOURS * 36e5, now = Date.now();
  if (!isSetupDone()) return out;
  var last = myForms().filter(function (f) { return f.type === 'session' && f.status === 'submitted'; }).map(function (f) { return new Date(f.date + 'T12:00:00').getTime(); }).sort().pop();
  if (!last || now - last > H) out.push(L('पिछले ' + CFG.REMINDER_HOURS + ' घंटे में कोई दैनिक सत्र दर्ज नहीं हुआ – आज का सत्र (या "सत्र नहीं हुआ") दर्ज करें।', 'No daily session in the last ' + CFG.REMINDER_HOURS + ' hours – record today\'s session (or "not held").'));
  var oldPending = S.outbox.filter(function (o) { return now - o.seq > H; }).length;
  if (oldPending) out.push(L(oldPending + ' रिकॉर्ड ' + CFG.REMINDER_HOURS + ' घंटे से sync नहीं हुए – इंटरनेट चालू करके ↻ दबाएँ।', oldPending + ' records unsynced for ' + CFG.REMINDER_HOURS + ' hours – connect and tap ↻.'));
  var drafts = myForms().filter(function (f) { return f.status === 'draft' && now - new Date(f.created || now).getTime() > H; }).length;
  if (drafts) out.push(L(drafts + ' ड्राफ्ट फॉर्म अधूरे हैं – सबमिट या डिलीट करें।', drafts + ' draft forms are pending – submit or delete them.'));
  if (!checkinToday()) out.push(L('आज का Check-in बाकी है।', 'Today\'s check-in is pending.'));
  if (S.authError) out.push(L('सर्वर सत्र समाप्त – Settings से लॉगआउट करके इंटरनेट के साथ दोबारा लॉगिन करें।', 'Server session expired – log out from Settings and log in again with internet.'));
  return out;
}
function maybeNotify() {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var last = Number(localStorage.getItem('kp_notified') || 0); if (Date.now() - last < CFG.REMINDER_HOURS * 36e5) return;
    var r = reminders(); if (!r.length) return;
    localStorage.setItem('kp_notified', Date.now());
    navigator.serviceWorker && navigator.serviceWorker.ready.then(function (reg) { reg.showNotification(L('कौशल प्रगति – अनुस्मारक', 'Kaushal Pragati – reminder'), { body: r[0], icon: 'icons/icon-192.png', tag: 'kp-reminder' }); });
  } catch (e) {}
}

/* ================= DASHBOARD ================= */
function viewDashboard() {
  if (!isSetupDone()) return route('#setup/1');
  var secs = mySections();
  var stats = secs.map(sectionStats), o = overallStats(stats);
  var cnt = { draft: 0, pending: 0, synced: 0, void: 0 };
  myForms().forEach(function (f) { if (f.status === 'draft') cnt.draft++; else if (f.status === 'void') cnt.void++; else if (f.sync === 'synced') cnt.synced++; else cnt.pending++; });
  var ci = checkinToday(), rem = reminders();
  var h = '<div class="row between"><h1 style="margin:0">' + L('नमस्ते, ', 'Hello, ') + esc((S.profile.name || '').split(' ')[0]) + '</h1><span class="small muted">' + fmtDate(today()) + '</span></div>' +
    '<p class="small muted" style="margin-top:2px">' + esc(S.profile.school) + '</p>' +
    rem.slice(0, 2).map(function (r) { return '<div class="alert">🔔 ' + esc(r) + '</div>'; }).join('') + (rem.length > 2 ? '<details class="alert"><summary>🔔 ' + L('और ' + (rem.length - 2) + ' सूचना', (rem.length - 2) + ' more') + '</summary>' + rem.slice(2).map(function (r) { return '<div class="small" style="margin-top:4px">' + esc(r) + '</div>'; }).join('') + '</details>' : '') + homeNotes() +
    (function () { var oc = (S.comments || []).filter(function (c) { return c.status !== 'Closed'; }), un = oc.filter(function (c) { return !c.reply; }).length; return oc.length ? '<a class="alert" style="display:block;text-decoration:none;color:inherit" href="#comments">💬 <b>' + L('अधिकारियों की टिप्पणियाँ: ', 'Comments from officials: ') + oc.length + '</b>' + (un ? ' · ' + L('जवाब बाकी ', 'reply pending ') + un : '') + ' →</a>' : ''; })() +
    '<div class="card tight row wrap" style="gap:6px;padding:6px 10px"><span class="badge draft">' + L('ड्राफ्ट ', 'Draft ') + cnt.draft + '</span><span class="badge pending">' + L('Sync बाकी ', 'Pending ') + (cnt.pending + S.checkins.filter(function (c) { return c.sync !== 'synced'; }).length) + '</span><span class="badge synced">Synced ' + cnt.synced + '</span><span class="badge void">Void ' + cnt.void + '</span><span class="grow"></span><span class="tiny muted">' + L('अंतिम sync: ', 'Last sync: ') + fmtDT(S.lastSync) + '</span></div>' +
    '<div class="card tight row"><span style="font-size:1.4rem">📍</span><div class="grow">' + (ci ? '<b>' + L('आज Check-in ✓ ', 'Checked in ✓ ') + esc(ci.time) + '</b>' : '<b>' + L('आज Check-in बाकी', 'Check-in pending') + '</b>') + '<div class="tiny muted">' + L('कुल Check-in दिवस: ', 'Total check-in days: ') + vtCheckinDays() + '</div></div>' + (ci ? '' : '<a class="btn gold sm" href="#checkin">' + L('Check-in करें', 'Check in') + '</a>') + '</div>' +
    diaryBlock() + actDiaryBlock() + c19DiaryBlock() +
    fold('week', '🗓 ' + L('इस सप्ताह', 'This week'), weeklySummaryBlock(), true) +
    fold('overall', '📊 ' + L('समग्र प्रगति', 'Overall progress') + ' <span class="muted small">· ' + o.cov + '%</span>', '<div class="grid2 grid-k" style="margin-bottom:12px">' +
    kpi(o.cov + '%', L('पाठ्यक्रम कवरेज (A+B)', 'Curriculum coverage (A+B)'), '') +
    kpiPct(o.thPct, r1(o.thA) + ' / ' + r1(o.thP) + ' h', L('सैद्धांतिक घंटे पूर्ण', 'Theory hours completed'), 'blue') +
    kpiPct(o.prPct, r1(o.prA) + ' / ' + r1(o.prP) + ' h', L('प्रायोगिक घंटे पूर्ण', 'Practical hours completed'), 'gold') +
    kpi(o.pace === null ? '—' : o.status.icon + ' ' + o.pace + '%', L('गति (Pace) – ', 'Pace – ') + o.status.label, o.status.key === 'behind' ? 'red' : o.status.key === 'slow' ? 'gold' : '') +
    kpi(o.att + '%', L('छात्र उपस्थिति', 'Student attendance'), o.att < 60 ? 'red' : '') +
    kpi(o.fvDone + ' / ' + o.fvReq, L('फ़ील्ड विज़िट', 'Field visits'), '') +
    kpi(o.evDone + ' / ' + o.evReq, L('परीक्षा/वाइवा/CCE आदि', 'Exams/viva/CCE etc.'), 'blue') +
    kpi(o.gl, L('अतिथि व्याख्यान', 'Guest lectures'), 'gold') +
    kpi(o.remedial + ' / ' + o.students, L('उपचारात्मक सूची में छात्र', 'Students on remedial list'), o.remedial ? 'red' : '') + '</div>') +
    fold('secs', '🏫 ' + L('सेक्शन-वार', 'By section') + ' <span class="muted small">· ' + stats.length + '</span>', stats.map(function (x, i) {
      if (!x) return '<div class="card">' + esc(secLabel(secs[i])) + ' – ' + L('पाठ्यक्रम लोड नहीं हुआ (इंटरनेट से एक बार खोलें)', 'curriculum not loaded (open once with internet)') + '</div>';
      return '<div class="card" data-open="' + x.sec.id + '" style="cursor:pointer"><div class="row between"><b>' + esc(secLabel(x.sec)) + '</b><span class="pill-num">' + x.cov + '%</span></div>' +
        '<div class="small" style="margin-top:2px">' + x.status.icon + ' ' + x.status.label + (x.pace !== null ? ' · Pace ' + x.pace + '%' : '') + (x.fast ? ' · ⬆ ' + L('बहुत तेज़', 'very fast') : '') + (hasLab(x.sec.jr) ? '' : ' · 🔬 ' + L('लैब नहीं', 'no lab')) + '</div>' +
        '<div class="small muted" style="margin:4px 0">Part A ' + x.covA + '% · Part B ' + x.covB + '% · LO ✓' + x.counts.verified + ' ◉' + x.counts.claimed + ' ◑' + x.counts.going + ' ◔' + x.counts.started + ' ○' + x.counts.not + '</div>' + (x.full.length ? '<div class="tiny" style="color:var(--red)">⏱ ' + x.full.length + L(' LO के घंटे पूरे – स्थिति "पूर्ण" चुनें?', ' LOs have their hours done – mark complete?') + '</div>' : '') + bar(x.cov) +
        '<div class="grid3 small" style="margin-top:8px"><div>' + L('सत्र', 'Sessions') + '<br><b>' + x.held + '</b></div><div>' + L('उपस्थिति', 'Attendance') + '<br><b>' + x.att + '%</b></div><div>' + L('एक्सपोज़र', 'Exposure') + '<br><b>' + (x.expAvg === null ? '—' : x.expAvg + '%') + '</b></div>' +
        '<div>' + L('थ्योरी', 'Theory') + '<br><b>' + x.thPct + '%</b> <span class="tiny muted">' + r1(x.thA) + '/' + r1(x.thP) + 'h</span></div><div>' + L('प्रैक्टिकल', 'Practical') + '<br><b>' + x.prPct + '%</b> <span class="tiny muted">' + r1(x.prA) + '/' + r1(x.prP) + 'h</span></div><div>' + L('फ़ील्ड विज़िट', 'Field visits') + '<br><b>' + x.fv.done + '/' + x.fv.req + '</b></div></div>' +
        '<div class="tiny muted" style="margin-top:6px">' + L('विस्तृत रिपोर्ट के लिए टैप करें →', 'Tap for detailed report →') + '</div></div>';
    }).join('')) +
    '<div class="btns no-print"><button class="btn ghost" id="dShare">' + L('WhatsApp पर साझा करें', 'Share on WhatsApp') + '</button><button class="btn ghost" id="dPrint">' + L('PDF / प्रिंट', 'PDF / Print') + '</button></div>';
  render(h); bindDiary(); bindActDiary(); bindC19Diary(); bindFolds(); bindHomeNotes();
  if (window.KPU) { var vp = document.createElement('p'); vp.className = 'tiny muted center no-print'; $('#main').appendChild(vp); KPU.label(vp); }
  $$('[data-open]').forEach(function (c) { c.onclick = function () { route('#section/' + c.dataset.open); }; });
  $('#dPrint').onclick = function () { window.print(); };
  $('#dShare').onclick = function () {
    var t = L('कौशल प्रगति – सारांश', 'Kaushal Pragati – summary') + '\n' + S.profile.name + ' · ' + S.profile.school + '\n' + fmtDate(today()) + '\n\n' +
      stats.filter(Boolean).map(function (x) { return secLabel(x.sec) + '\n' + L('कवरेज ', 'Coverage ') + x.cov + '% (A ' + x.covA + '%, B ' + x.covB + '%)\n' + L('थ्योरी ', 'Theory ') + r1(x.thA) + '/' + r1(x.thP) + 'h · ' + L('प्रैक्टिकल ', 'Practical ') + r1(x.prA) + '/' + r1(x.prP) + 'h\n' + L('उपस्थिति ', 'Attendance ') + x.att + '% · ' + L('फ़ील्ड विज़िट ', 'Field visits ') + x.fv.done + '/' + x.fv.req; }).join('\n\n');
    shareText(t);
  };
}
function kpiPct(p, sub, l, cls) { return '<div class="kpi ' + (cls || '') + '"><div class="v">' + p + '%</div><div class="l">' + esc(l) + '</div><div class="tiny muted">' + esc(sub) + '</div>' + bar(p, cls === 'gold' ? 'gold' : cls === 'blue' ? 'blue' : '') + '</div>'; }
function kpi(v, l, cls) { return '<div class="kpi ' + (cls || '') + '"><div class="v">' + esc(v) + '</div><div class="l">' + esc(l) + '</div></div>'; }

/* ================= SECTION REPORT ================= */
function viewSection(id) {
  var sec = findSec(id); if (!sec) return route('#dashboard');
  var x = sectionStats(sec); if (!x) return render('<div class="alert err">' + L('पाठ्यक्रम लोड नहीं हुआ', 'Curriculum not loaded') + '</div>');
  var t = x.lo;
  var h = '<h1>' + esc(secLabel(sec)) + '</h1><p class="small muted">' + esc(sec.sector) + ' · ' + esc(S.profile.school) + ' · ' + fmtDate(today()) + '</p>' +
    '<div class="grid2 grid-k" style="margin-bottom:12px">' + kpi(x.cov + '%', L('कुल कवरेज', 'Total coverage')) + kpi(x.covA + '%', 'Part A', 'blue') + kpi(x.covB + '%', 'Part B', 'gold') + kpi(x.practicalShare + '%', L('प्रायोगिक हिस्सा (शुरू LO)', 'Practical share (started LOs)'), x.practicalShare < R('practical_share_warn') ? 'red' : '') + '</div>' +
    '<div class="card"><h2>' + L('गति (Pace)', 'Pace') + '</h2><div class="row between"><b>' + x.status.icon + ' ' + x.status.label + '</b><span class="pill-num">' + (x.pace === null ? '—' : x.pace + '%') + '</span></div>' + bar(Math.min(100, x.pace || 0), x.status.key === 'behind' ? '' : 'blue') +
    '<table class="tbl" style="margin-top:8px">' + reqRow(L('सत्र अवधि', 'Term'), fmtDate(x.term.start) + ' → ' + fmtDate(x.term.end), '') + reqRow(L('सत्र का बीता हिस्सा', 'Term elapsed'), Math.round(x.elapsed * 100) + '%', '') +
    reqRow(L('अब तक अपेक्षित घंटे', 'Expected hours till date'), x.expected, '') + reqRow(L('उपयोगी घंटे (Pace में गिने)', 'Useful hours (used for pace)'), r1(x.hours), '') +
    reqRow(L('कुल शिक्षण घंटे', 'Total teaching hours'), r1(x.total) + (x.rev || x.extra || x.inactive ? ' (' + L('पुनरावृत्ति ', 'revision ') + r1(x.rev) + ' · ' + L('निर्धारित से अधिक ', 'over plan ') + r1(x.extra) + (x.inactive ? ' · ' + L('निष्क्रिय LO ', 'inactive LOs ') + r1(x.inactive) : '') + ')' : ''), '') +
    reqRow(L('कवरेज बनाम समय', 'Coverage vs time'), x.covVsTime === null ? '—' : x.covVsTime + '%' + (x.fast ? ' ⬆ ' + L('बहुत तेज़ – जाँचें', 'very fast – check') : ''), '') +
    reqRow(L('इस गति से पूर्णता', 'Completion at this pace'), x.eta ? fmtDate(x.eta) + (x.eta > x.term.end ? ' ⚠ ' + L('सत्र के बाद', 'after term end') : ' ✓') : '—', '') + '</table></div>' +
    '<div class="card"><h2>' + L('निर्धारित आवश्यकताएँ बनाम पूर्ण', 'Required vs completed') + '</h2><table class="tbl">' +
    reqRow(L('सैद्धांतिक घंटे', 'Theory hours'), r1(x.thA) + ' (' + x.thPct + '%)', r1(x.thP)) + reqRow(L('प्रायोगिक घंटे', 'Practical hours'), r1(x.prA) + ' (' + x.prPct + '%)', r1(x.prP)) +
    reqRow(L('फ़ील्ड / एक्सपोज़र विज़िट', 'Field / exposure visits'), x.fv.done, x.fv.req) +
    x.events.map(function (e) { return reqRow(e.e.part.split(' – ')[0] + ' · ' + e.e.name, e.done, e.req); }).join('') +
    reqRow(L('OJT / इंटर्नशिप', 'OJT / internship'), x.ojt.length ? L('हाँ', 'Yes') + ' (' + x.ojt.length + ')' : L('नहीं', 'No'), '—') +
    reqRow(L('अतिथि व्याख्यान', 'Guest lectures'), x.gl, '—') +
    reqRow(L('सत्र हुए / नहीं हुए', 'Sessions held / not held'), x.held, x.notHeld) + '</table></div>' +
    (x.rush.length || x.drag.length ? '<div class="alert">' + (x.rush.length ? '⚡ ' + L('जल्दी पूर्ण LO (घंटे ' + R('rush_pct') + '% से कम): ', 'Rushed LOs (hours < ' + R('rush_pct') + '%): ') + x.rush.length + '<br>' : '') + (x.drag.length ? '🐢 ' + L('लंबे खिंचे LO (घंटे ' + R('drag_pct') + '% से अधिक): ', 'Dragging LOs (hours > ' + R('drag_pct') + '%): ') + x.drag.length : '') + '</div>' : '') +
    (x.next.length ? '<div class="card"><h3>' + L('अगले लंबित LO', 'Next pending LOs') + '</h3>' + x.next.map(function (lid) { return '<div class="small">○ ' + esc(loName(t.map[lid].lo)) + '</div>'; }).join('') + '</div>' : '') +
    '<div class="card"><h2>' + L('इकाई-वार LO स्थिति', 'Unit-wise LO status') + '</h2><p class="tiny muted">' + L('प्रगति % = क्रेडिट ÷ निर्धारित घंटे। थ्योरी/प्रैक्टिकल % हर LO की निर्धारित सीमा तक गिने जाते हैं।', 'Progress % = credit ÷ planned hours. Theory/practical % counted up to each LO\'s planned hours.') + '</p>' +
    x.units.map(function (u) {
      return '<details><summary>' + u.part + ' · Unit ' + u.u + ': ' + esc(u.name) + ' <span class="badge ' + ST_NAME[u.status] + '">' + unitLabel(u.status) + '</span> <span class="small muted">(' + u.pct + '%)</span></summary>' + bar(u.pct) +
        '<div class="tiny muted">' + L('थ्योरी ', 'Theory ') + (u.thPct === null ? '—' : u.thPct + '%') + ' · ' + L('प्रैक्टिकल ', 'Practical ') + (u.prPct === null ? '—' : u.prPct + '%') + '</div>' +
        u.ids.map(function (lid) { var m = t.map[lid]; return '<div class="lo-row small"><span class="badge ' + m.state + '">' + stateLabel(m.state) + '</span> LO' + m.lo.n + ': ' + esc(LANG === 'hi' && m.lo.h ? m.lo.h : m.lo.s) +
          '<div class="tiny muted">' + L('प्रगति ', 'Progress ') + m.pct + '% · ' + L('थ्योरी ', 'theory ') + r1(m.thA) + '/' + r1(m.plan.th) + ' h · ' + L('प्रैक्टिकल ', 'practical ') + r1(m.prA) + '/' + r1(m.plan.pr) + ' h' + (m.rev ? ' · ' + L('पुनरावृत्ति ', 'revision ') + r1(m.rev) + ' h' : '') +
          (m.lo.tt.length ? ' · ' + L('टॉपिक टिक ', 'topics ticked ') + Math.round(m.tickT * 100) + '%' : '') + (m.lo.pa.length ? ' · ' + L('गतिविधि टिक ', 'activities ticked ') + Math.round(m.tickP * 100) + '%' : '') +
          (m.why.length ? '<br>⚠ ' + esc(m.why.join('; ')) : '') + (m.full ? '<br>⏱ ' + L('निर्धारित घंटे पूरे – स्थिति "पूर्ण" चुनें?', 'Planned hours done – mark complete?') : '') + '</div></div>'; }).join('') + '</details>';
    }).join('') + '</div>' +
    '<div class="card"><h2>' + L('छात्र-वार एक्सपोज़र व उपस्थिति', 'Student exposure & attendance') + '</h2><div class="scroll-x"><table class="tbl"><tr><th>' + L('रोल', 'Roll') + '</th><th>' + L('नाम', 'Name') + '</th><th>' + L('उपस्थिति', 'Att.') + '</th><th>' + L('एक्सपोज़र', 'Exposure') + '</th><th>' + L('छूटे LO', 'Missed') + '</th></tr>' +
    x.students.map(function (s) { return '<tr' + (s.remedial ? ' style="background:rgba(126,27,30,.08)"' : '') + '><td>' + esc(s.s.roll) + '</td><td>' + esc(s.s.name) + (s.remedial ? ' <span class="badge void">' + L('उपचारात्मक', 'Remedial') + '</span>' : '') + '</td><td>' + s.att + '%</td><td>' + (s.exp === null ? '—' : s.exp + '%') + '</td><td>' + (s.missed.length ? '<a href="#" data-missed="' + s.s.id + '">' + s.missed.length + '</a>' : '0') + '</td></tr>'; }).join('') + '</table></div>' +
    '<p class="tiny muted">' + L('उपचारात्मक: एक्सपोज़र ' + R('remedial_exposure_pct') + '% से कम या लगातार ' + R('remedial_consecutive') + '+ LO छूटे।', 'Remedial: exposure below ' + R('remedial_exposure_pct') + '% or ' + R('remedial_consecutive') + '+ consecutive LOs missed.') + '</p></div>' +
    '<div class="btns no-print"><button class="btn ghost" id="sShare">WhatsApp</button><button class="btn ghost" id="sPrint">' + L('PDF / प्रिंट', 'PDF / Print') + '</button><button class="btn ghost" id="sCsv">Excel (CSV)</button></div>';
  render(h);
  $$('[data-missed]').forEach(function (a) {
    a.onclick = function (e) {
      e.preventDefault(); var s = x.students.filter(function (y) { return y.s.id === a.dataset.missed; })[0];
      alertBox(s.s.name + ' – ' + L('छूटे LO', 'Missed LOs'), s.missed.map(function (lid) { return '<div class="small lo-row">' + esc(loName(t.map[lid].lo)) + '</div>'; }).join(''));
    };
  });
  $('#sPrint').onclick = function () { $$('details').forEach(function (d) { d.open = true; }); window.print(); };
  $('#sShare').onclick = function () { shareText(secLabel(sec) + ' – ' + S.profile.school + '\n' + L('कवरेज ', 'Coverage ') + x.cov + '% (A ' + x.covA + '%, B ' + x.covB + '%)\n' + L('थ्योरी ', 'Theory ') + r1(x.thA) + '/' + r1(x.thP) + 'h, ' + L('प्रैक्टिकल ', 'Practical ') + r1(x.prA) + '/' + r1(x.prP) + 'h\n' + L('उपस्थिति ', 'Attendance ') + x.att + '%, ' + L('एक्सपोज़र ', 'Exposure ') + (x.expAvg || 0) + '%\n' + L('फ़ील्ड विज़िट ', 'Field visits ') + x.fv.done + '/' + x.fv.req + ', ' + L('उपचारात्मक छात्र ', 'Remedial students ') + x.remedial); };
  $('#sCsv').onclick = function () {
    var rows = [['LO_ID', 'Part', 'Unit', 'Unit name', 'LO no', 'Learning outcome', 'Planned hrs', 'Planned theory', 'Planned practical', 'Hours logged', 'Theory hrs', 'Practical hrs', 'Revision hrs', 'Progress %', 'Status', 'Why unverified', 'Topics ticked %', 'Activities ticked %']];
    t.order.forEach(function (lid) { var m = t.map[lid]; rows.push([lid, m.lo.p, m.lo.u, m.lo.un, m.lo.n, m.lo.s, m.plan.ph, r1(m.plan.th), r1(m.plan.pr), r1(m.A), r1(m.thA), r1(m.prA), r1(m.rev), m.pct, stateLabel(m.state), m.why.join('; '), Math.round(m.tickT * 100), Math.round(m.tickP * 100)]); });
    rows.push([]); rows.push(['KP Student ID', 'Roll', 'Name', 'Attendance %', 'Exposure %', 'Missed LOs', 'Remedial']);
    x.students.forEach(function (s) { rows.push([s.s.id, s.s.roll, s.s.name, s.att, s.exp, s.missed.length, s.remedial ? 'Yes' : 'No']); });
    downloadFile('KP_' + sec.cls + sec.sec + '_' + sec.jr + '_' + today() + '.csv', toCSV(rows), 'text/csv');
  };
}
function reqRow(name, done, req) { return '<tr><td>' + esc(name) + '</td><td><b>' + esc(done) + '</b></td><td class="muted">/ ' + esc(req) + '</td></tr>'; }

/* ================= MY FORMS ================= */
var _fFilter = { type: 'all', status: 'all' };
function viewForms() {
  if (['all', 'draft', 'pending', 'synced', 'void'].indexOf(_fFilter.status) < 0) _fFilter.status = 'all';
  if (['all', 'session', 'event', 'ojt', 'visit', 'guest', 'checkin'].indexOf(_fFilter.type) < 0) _fFilter.type = 'all';
  var types = [['all', 'सभी|All'], ['session', 'दैनिक सत्र|Sessions'], ['event', 'शैक्षणिक|Events'], ['ojt', 'OJT|OJT'], ['visit', 'विज़िट|Visits'], ['guest', 'अतिथि व्याख्यान|Guest'], ['checkin', 'Check-in|Check-in']];
  var stats = [['all', 'सभी|All'], ['draft', 'ड्राफ्ट|Draft'], ['pending', 'Sync बाकी|Pending'], ['synced', 'Synced|Synced'], ['void', 'Void|Void']];
  var items = myForms();
  if (_fFilter.type === 'checkin') items = S.checkins.map(function (c) { return Object.assign({ status: 'submitted', type: 'checkin' }, c); });
  else items = items.filter(function (f) { return _fFilter.type === 'all' || (f.type === 'session' ? 'session' : f.atype) === _fFilter.type; });
  items = items.filter(function (f) { var s = f.status === 'draft' ? 'draft' : f.status === 'void' ? 'void' : f.sync === 'synced' ? 'synced' : 'pending'; return _fFilter.status === 'all' || s === _fFilter.status; })
    .sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || String(b.created || '').localeCompare(String(a.created || '')); });
  var counts = {}; types.forEach(function (t) { counts[t[0]] = t[0] === 'all' ? myForms().length : t[0] === 'checkin' ? S.checkins.length : myForms().filter(function (f) { return (f.type === 'session' ? 'session' : f.atype) === t[0]; }).length; });
  render('<h1>' + L('मेरे फॉर्म', 'My forms') + '</h1>' +
    '<div class="tabs">' + types.map(function (t) { return '<button class="chip' + (_fFilter.type === t[0] ? ' on' : '') + '" data-ft="' + t[0] + '">' + LL(t[1]) + ' (' + counts[t[0]] + ')</button>'; }).join('') + '</div>' +
    '<div class="tabs">' + stats.map(function (t) { return '<button class="chip' + (_fFilter.status === t[0] ? ' on' : '') + '" data-fs="' + t[0] + '">' + LL(t[1]) + '</button>'; }).join('') + '</div>' +
    '<div class="card">' + (items.length ? items.slice(0, 300).map(function (f) {
      if (f.type === 'checkin') return '<div class="list-item" data-ci="' + f.id + '"><div class="grow"><b>📍 Check-in</b><div class="small muted">' + fmtDate(f.date) + ' ' + esc(f.time) + (f.lat ? ' · ±' + f.acc + 'm' : ' · ' + L('लोकेशन नहीं', 'no location')) + '</div></div>' + (f.sync === 'synced' ? '<span class="badge synced">Synced ✓</span>' : '<span class="badge pending">' + L('Sync बाकी', 'Pending') + '</span>') + '</div>';
      var sec = findSec(f.secId);
      return '<div class="list-item" data-fid="' + f.id + '"><div class="grow"><b>' + esc(formTitle(f)) + '</b><div class="small muted">' + fmtDate(f.date) + ' · ' + esc(sec ? sec.cls + '-' + sec.sec + ' ' + sec.jrName.split(' (')[0] : '') + (f.type === 'session' && f.held ? ' · ' + f.hours + 'h · ' + L('उप. ', 'P ') + f.present + '/' + f.enrolled : '') + '</div></div>' + statusBadge(f) + '</div>';
    }).join('') : '<p class="muted center">' + L('कोई फॉर्म नहीं', 'No forms') + '</p>') + '</div>' +
    '<div class="btns"><button class="btn ghost" id="fCsv">⇩ Excel (CSV)</button></div>');
  $$('#main [data-ft]').forEach(function (b) { b.onclick = function () { _fFilter.type = b.dataset.ft; viewForms(); }; });
  $$('#main [data-fs]').forEach(function (b) { b.onclick = function () { _fFilter.status = b.dataset.fs; viewForms(); }; });
  $$('#main [data-fid]').forEach(function (r) { r.onclick = function () { var f = loadForm(r.dataset.fid); route(f.status === 'draft' ? '#form/' + (f.type === 'session' ? 'session' : f.atype) + '/' + f.id : '#view/' + f.id); }; });
  $$('[data-ci]').forEach(function (r) { r.onclick = function () { var c = S.checkins.filter(function (x) { return x.id === r.dataset.ci; })[0]; alertBox('Check-in ' + fmtDate(c.date) + ' ' + c.time, (c.selfie ? '<img class="photo-prev" src="' + esc(c.selfie) + '" onerror="this.remove()">' : '') + '<p class="small">' + (c.lat ? c.lat + ', ' + c.lng + ' (±' + c.acc + ' m)' : L('लोकेशन उपलब्ध नहीं', 'Location not available')) + '</p>'); }; });
  $('#fCsv').onclick = function () { exportFormsCSV(items); };
}
function exportFormsCSV(items) {
  var rows = [['Record ID', 'Type', 'Status', 'Sync', 'Date', 'Class', 'Section', 'Job role', 'Held', 'Reason', 'Hours', 'Session type', 'LOs', 'Enrolled', 'Present', 'Event/Visit', 'Place', 'Remarks']];
  items.forEach(function (f) { rows.push([f.id, f.type === 'session' ? 'Session' : f.type === 'checkin' ? 'Check-in' : f.atype, f.status, f.sync, f.date, f.cls, f.sec, f.jrName, f.type === 'session' ? (f.held ? 'Yes' : 'No') : '', f.reason || '', f.hours || '', f.stype || '', (f.los || []).join(' '), f.enrolled || '', f.present || '', f.eventName || '', f.place || f.person || '', f.remarks || '']); });
  downloadFile('KP_forms_' + today() + '.csv', toCSV(rows), 'text/csv');
}

/* ================= FORM VIEW ================= */
function viewForm(id) {
  var f = loadForm(id); if (!f) return route('#forms');
  var sec = findSec(f.secId), rows = [];
  function r(k, v) { if (v !== undefined && v !== null && v !== '') rows.push('<tr><th style="width:40%">' + esc(k) + '</th><td>' + v + '</td></tr>'); }
  r(L('स्थिति', 'Status'), statusBadge(f) + (f.voidReason ? '<div class="small">' + esc(f.voidReason) + '</div>' : ''));
  r(L('तारीख', 'Date'), fmtDate(f.date) + (f.endDate ? ' → ' + fmtDate(f.endDate) : ''));
  r(L('कक्षा-सेक्शन', 'Class-section'), esc(sec ? secLabel(sec) : f.secId));
  if (f.type === 'session') {
    r(L('सत्र हुआ', 'Held'), f.held ? L('हाँ', 'Yes') : L('नहीं', 'No') + ' – ' + esc(f.reason) + (f.reasonOther ? ': ' + esc(f.reasonOther) : ''));
    if (f.held) {
      r(L('पीरियड × मिनट', 'Periods × min'), f.periods + ' × ' + f.mpp + ' = ' + f.hours + ' h');
      r(L('सत्र का प्रकार', 'Session type'), esc(f.stype));
      if (f.cards && f.cards.length) r(L('पीरियड', 'Periods'), f.cards.map(function (c, i) { var lo = sec && loById(sec, c.lo); return (i + 1) + '. ' + esc(lo ? loShort(lo) : c.lo) + ' – ' + LL((CARD_TYPES.filter(function (t) { return t[0] === c.t; })[0] || ['', c.t])[1]); }).join('<br>') + ' <span class="tiny muted">(× ' + f.mpp + L(' मि.', ' min') + ')</span>');
      else if (f.split && f.stype !== 'Revision') r(L('पीरियड बँटवारा', 'Periods split'), f.los.map(function (lid) { var sp = f.split[lid] || {}; var lo = sec && loById(sec, lid); return esc(lo ? lo.p + '-' + lo.u + '.' + lo.n : lid) + ': ' + L('थ्योरी ', 'theory ') + (sp.th || 0) + ' · ' + L('प्रैक्टिकल ', 'practical ') + (sp.pr || 0); }).join('<br>'));
      f.los.forEach(function (lid) { var lo = sec && loById(sec, lid); r('LO', esc(loName(lo)) + ' <span class="badge">' + esc(f.loStatus[lid]) + '</span><div class="tiny muted">' + f.ticks.filter(function (t) { return t.indexOf(lid + '|') === 0; }).length + L(' टॉपिक/गतिविधि टिक', ' topics/activities ticked') + '</div>'); });
      r(L('उपस्थिति', 'Attendance'), f.present + ' / ' + f.enrolled);
      if (f.absent && f.absent.length) r(L('अनुपस्थित', 'Absent'), f.absent.map(function (sid) { var s = S.students.filter(function (x) { return x.id === sid; })[0]; return esc(s ? s.roll + ' ' + s.name : sid); }).join(', '));
      if (f.equip && f.equip.length) r(L('उपकरण', 'Equipment'), esc(f.equip.join(', ')));
    }
  } else {
    if (f.stage === 'plan') r(L('चरण', 'Stage'), '<b>' + L('योजना – अभी पूर्ण नहीं', 'Plan – not completed yet') + '</b>');
    if (f.eventName) r(L('गतिविधि', 'Event'), esc(f.eventName) + (f.reexam ? ' <span class="badge">' + L('पुनः', 're-test') + '</span>' : ''));
    if (f.units && f.units.length) r(L('इकाइयाँ', 'Units'), f.yearEnd ? L('पूरा पाठ्यक्रम', 'Whole course') : esc(f.units.map(function (k) { return k.replace('|', '-'); }).join(', ')));
    if (f.cov) r(L('उस दिन पाठ्यक्रम', 'Course covered that day'), f.cov.cov + '% · ' + L('सत्यापित LO ', 'verified LOs ') + f.cov.v + '%');
    if (f.t1) r(L('समय', 'Time'), esc(f.t1 + ' – ' + f.t2));
    if (f.saw && f.saw.length) r(L('देखा / सीखा', 'Saw / learnt'), esc(f.saw.join('; ')));
    if (f.geo) r(L('लोकेशन', 'Location'), f.geo.lat ? '📍 ±' + f.geo.acc + ' m' : '—');
    if (f.supName) r(L('सुपरवाइज़र', 'Supervisor'), esc(f.supName + ' · ' + (f.supMobile || '')) + (f.rating ? ' · ' + esc({ good: L('अच्छा', 'Good'), ok: L('ठीक', 'OK'), improve: L('सुधार चाहिए', 'Needs improvement') }[f.rating] || f.rating) : ''));
    if (f.atype === 'visit' && f.visitNo) r(L('विज़िट क्रमांक', 'Visit no.'), '#' + f.visitNo + ' / 3');
    if (f.serverDup) r(L('सर्वर चेतावनी', 'Server warning'), '<span style="color:var(--red)">' + L('इसी सेक्शन-तारीख की एक और एंट्री सर्वर पर है: ', 'Another entry for the same section and date exists: ') + esc(f.serverDup) + '</span>');
    r(L('स्थान / संस्था', 'Place / organisation'), esc(f.place)); r(L('वक्ता', 'Resource person'), esc(f.person ? f.person + ' – ' + (f.designation || '') : ''));
    r(L('विषय', 'Topic'), esc(f.topic)); r(L('घंटे', 'Hours'), f.hours || ''); r(L('कुल दिवस', 'Total days'), f.days || '');
    r(L('उपस्थित / कुल', 'Present / total'), f.present + ' / ' + f.enrolled);
    var ps = f.perStudent || {}; if (Object.keys(ps).length) r(L('छात्र-वार', 'Per student'), Object.keys(ps).map(function (sid) { var s = S.students.filter(function (x) { return x.id === sid; })[0]; return esc((s ? s.roll + ' ' + s.name : sid) + ': ' + ps[sid]); }).join('<br>'));
  }
  r(L('टिप्पणी', 'Remarks'), esc(f.remarks));
  if (f.warnings && f.warnings.length) r(L('चेतावनी', 'Warnings'), esc(f.warnings.join('; ')));
  r(L('दर्ज', 'Created'), fmtDT(f.created) + (f.late ? ' (' + L('देर से', 'late') + ')' : ''));
  if (f.syncedAt) r('Synced', fmtDT(f.syncedAt));
  render('<h1>' + esc(formTitle(f)) + '</h1><div class="card"><table class="tbl">' + rows.join('') + '</table>' + (f.photo ? '<img class="photo-prev" src="' + esc(f.photo) + '" onerror="this.outerHTML=\'<a href=&quot;' + esc(f.photo) + '&quot; target=&quot;_blank&quot;>' + L('फ़ोटो देखें', 'View photo') + '</a>\'">' : '') + '</div>' +
    '<div class="btns no-print"><button class="btn ghost" id="vShare">WhatsApp</button><button class="btn ghost" id="vPrint">PDF</button>' + (f.stage === 'plan' && f.status === 'submitted' ? '<button class="btn teal" id="vDone">' + L('पूर्ण करें →', 'Complete →') + '</button>' : '') + (f.status === 'submitted' ? '<button class="btn red" id="vVoid">Void</button>' : '') + '</div>' +
    '<p class="tiny muted center">' + L('सबमिट किए गए फॉर्म डिलीट या बदले नहीं जा सकते।', 'Submitted forms cannot be deleted or edited.') + '</p>');
  $('#vPrint').onclick = function () { window.print(); };
  $('#vShare').onclick = function () { shareText(formTitle(f) + '\n' + fmtDate(f.date) + ' · ' + (sec ? secLabel(sec) : '') + '\n' + S.profile.school + (f.type === 'session' && f.held ? '\n' + f.hours + ' h · ' + f.stype + ' · ' + L('उपस्थिति ', 'Attendance ') + f.present + '/' + f.enrolled + '\n' + f.los.map(function (l) { return loName(loById(sec, l)); }).join('\n') : '')); };
  var vd = $('#vDone'); if (vd) vd.onclick = function () { route('#form/' + f.atype + '/' + f.id); };
  var v = $('#vVoid'); if (v) v.onclick = function () {
    promptBox(L('यह फॉर्म Void करें?', 'Void this form?'), L('कारण लिखें (रिकॉर्ड शीट में सुरक्षित रहेगा, पर गणना से हट जाएगा)', 'Write a reason (record stays in the sheet but is removed from calculations)'), R('min_void_reason_chars')).then(function (reason) {
      if (!reason) return; voidForm(f.id, reason).then(function () { toast(L('Void किया गया – अब सही एंट्री दोबारा करें', 'Voided – now make the correct entry')); route('#view/' + f.id); });
    });
  };
}

/* ================= MASTERS ================= */
var _mTab = 'school';
function viewMasters() {
  var tabs = [['school', 'विद्यालय व प्रोफ़ाइल|School & profile'], ['sections', 'सेक्शन|Sections'], ['students', 'छात्र|Students'], ['equipment', 'उपकरण|Equipment'], ['orgs', 'संस्थाएँ|Organisations'], ['experts', 'अतिथि वक्ता|Resource persons'], ['curriculum', 'पाठ्यक्रम|Curriculum'], ['roles', 'जॉब रोल|Job roles']];
  var secs = mySections(), body = '';
  if (_mTab === 'school') {
    var p = S.profile || {};
    body = '<table class="tbl">' + [[L('VT का नाम', 'VT name'), p.name], [L('यूज़र आईडी', 'User ID'), S.user.uid], [L('मोबाइल', 'Mobile'), p.mobile], ['VTP', p.vtp], [L('कार्यभार ग्रहण', 'Joining'), fmtDate(p.joining)], [L('विद्यालय', 'School'), p.school], ['UDISE', p.udise], [L('ज़िला', 'District'), p.district], [L('ब्लॉक', 'Block'), p.block || '—']].map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1] || '') + '</td></tr>'; }).join('') + '</table>' + editBtn(1);
  } else if (_mTab === 'sections') {
    body = secs.map(function (s) { return '<div class="lo-row"><b>' + esc(secLabel(s)) + '</b><div class="small muted">' + esc(s.sector) + ' · ' + s.ppw + ' ' + L('पीरियड/सप्ताह', 'periods/week') + ' × ' + s.mpp + L(' मिनट', ' min') + ' · ' + activeStudents(s).length + L(' छात्र', ' students') + ' · ' + s.ay + '</div></div>'; }).join('') + editBtn(2);
    body += '<div class="btns"><a class="btn teal" href="#timetable">🗓 ' + L('टाइम-टेबल देखें / बदलें', 'View / change timetable') + '</a></div>';
  } else if (_mTab === 'students') {
    var q = (window._mQ || '').toLowerCase();
    body = '<input id="mQ" placeholder="' + L('नाम / रोल / ID से खोजें', 'Search name / roll / ID') + '" value="' + esc(window._mQ || '') + '">' +
      secs.map(function (s) {
        var list = activeStudents(s).filter(function (x) { return !q || (x.name + ' ' + x.roll + ' ' + x.id + ' ' + (x.pen || '')).toLowerCase().indexOf(q) >= 0; });
        return '<h3 style="margin-top:12px">' + esc(secLabel(s)) + ' (' + list.length + ')</h3><div class="scroll-x"><table class="tbl"><tr><th>' + L('रोल', 'Roll') + '</th><th>' + L('नाम', 'Name') + '</th><th>' + L('लिंग', 'Sex') + '</th><th>' + L('वर्ग', 'Cat.') + '</th><th>KP ID</th></tr>' + list.map(function (x) { return '<tr><td>' + esc(x.roll) + '</td><td>' + esc(x.name) + '<div class="tiny muted">' + esc(x.parent || '') + '</div></td><td>' + esc(x.gender) + '</td><td>' + esc(x.cat || '') + '</td><td class="tiny">' + esc(x.id) + '</td></tr>'; }).join('') + '</table></div>';
      }).join('') + '<div class="btns"><button class="btn ghost" id="mStuCsv">⇩ Excel (CSV)</button></div>' +
      '<h3 style="margin-top:14px">' + L('छात्र कार्रवाई (अगली कक्षा / पास-आउट / स्कूल छोड़ा)', 'Student action (next class / passed out / left)') + '</h3><div class="row wrap" style="gap:6px">' + secs.map(function (s) { return '<button class="btn ghost sm" data-sact="' + s.id + '">' + esc(s.cls + '-' + s.sec + ' ' + s.jrName.split(' (')[0]) + '</button>'; }).join('') + '</div>' +
      (function () { var gone = S.students.filter(function (x) { return x.active === false && x.leftOn && secs.some(function (s) { return s.id === x.secId; }); }); return gone.length ? '<details style="margin-top:10px"><summary class="small">' + L('सूची से हटे छात्र: ', 'Students no longer active: ') + gone.length + '</summary><table class="tbl small">' + gone.map(function (x) { return '<tr><td>' + esc(x.name) + '<div class="tiny muted">' + esc(x.id) + '</div></td><td>' + (x.status === 'passout' ? '🎓 ' + L('पास-आउट', 'Passed out') : '↩ ' + esc((listPairs('leave_reasons', x.leftReason).filter(function (q) { return q[0] === x.leftReason; }).map(function (q) { return LL(q[1]); })[0]) || x.leftReason || L('छोड़ा', 'Left'))) + '</td><td>' + fmtDate(x.leftOn) + '</td></tr>'; }).join('') + '</table></details>' : ''; })() + editBtn(3);
  } else if (_mTab === 'equipment') {
    body = rolesInUse().map(function (code) { var lb = labFor(code) || {}; return '<h3>' + esc((role(code) || {}).name || code) + '</h3><p class="small">🔬 ' + L('VE लैब: ', 'VE lab: ') + '<b>' + (lb.lab === 'yes' ? L('हाँ', 'Yes') : lb.lab === 'no' ? L('नहीं', 'No') : '—') + '</b>' + (lb.lab === 'no' ? ' – ' + esc(lb.reason === 'Other' ? lb.reasonOther : (listPairs('lab_reasons', lb.reason).filter(function (q) { return q[0] === lb.reason; }).map(function (q) { return LL(q[1]); })[0] || lb.reason)) : '') + (lb.remarks ? '<br><span class="muted">' + esc(lb.remarks) + '</span>' : '') + '</p>' + (lb.lab === 'no' ? '' : equipmentFor(code).map(function (e) { var st = EQ_STATUS.filter(function (s) { return s[0] === e.status; })[0]; return '<div class="row small lo-row"><span class="grow">' + esc(e.item) + '</span><span class="badge ' + (e.status === 'available' ? 'synced' : e.status ? 'void' : 'draft') + '">' + (st ? LL(st[1]) : '—') + '</span></div>'; }).join('')); }).join('') + editBtn(4);
  } else if (_mTab === 'orgs') {
    var ol = districtOrgs().sort(function (a, b) { return a.name.localeCompare(b.name); });
    body = '<p class="small muted">' + L('ज़िला ', 'District ') + esc(S.profile.district) + L(' की साझा सूची – सिर्फ़ जोड़ने वाले VT बदल सकते हैं।', ' – shared list; only the VT who added an entry can edit it.') + '</p>' +
      (ol.length ? ol.map(function (o) { return '<div class="lo-row"><div class="row between"><b>' + esc(o.name) + '</b>' + (o.createdBy === S.user.uid ? '<button class="btn ghost sm" data-eorg="' + o.id + '">✎</button>' : '') + '</div><div class="small muted">' + esc(o.owner) + ' · ' + esc(o.contact) + (o.email ? ' · ' + esc(o.email) : '') + '<br>' + esc([o.address, o.block, o.pin].filter(Boolean).join(', ')) + (o.block ? '' : ' <span style="color:var(--red)">⚠ ' + L('ब्लॉक/पिन बाकी', 'block/pin missing') + '</span>') + '<br>' + esc((o.sectors || []).join(', ')) + ' · ' + esc((o.offers || []).map(function (v) { var x = OFFERS.filter(function (q) { return q[0] === v; })[0]; return x ? LL(x[1]) : v; }).join(', ')) + '</div></div>'; }).join('') : '<div class="alert">' + L('अभी कोई संस्था नहीं', 'No organisations yet') + '</div>') +
      '<div class="btns"><button class="btn teal" id="mAddOrg">+ ' + L('संस्था जोड़ें', 'Add organisation') + '</button></div>';
  } else if (_mTab === 'experts') {
    var el = districtExperts().sort(function (a, b) { return a.name.localeCompare(b.name); });
    body = (el.length ? el.map(function (x) { return '<div class="lo-row"><div class="row between"><b>' + esc(x.name) + '</b>' + (x.createdBy === S.user.uid ? '<button class="btn ghost sm" data-eexp="' + x.id + '">✎</button>' : '') + '</div><div class="small muted">' + esc(x.designation) + (x.orgName ? ', ' + esc(x.orgName) : ' · ' + L('स्वतंत्र', 'Independent') + (x.shop ? ': ' + esc(x.shop) + ' (' + esc(x.indDistrict || '') + ')' : '')) + (x.block ? ' · ' + L('ब्लॉक ', 'Block ') + esc(x.block) : '') + ' · ' + esc(x.expertise) + ' · ' + esc(x.contact) + '</div></div>'; }).join('') : '<div class="alert">' + L('अभी कोई वक्ता नहीं', 'No resource persons yet') + '</div>') +
      '<div class="btns"><button class="btn teal" id="mAddExp">+ ' + L('वक्ता जोड़ें', 'Add resource person') + '</button></div>';
  } else if (_mTab === 'curriculum') {
    var cs = window._mSec && findSec(window._mSec) ? findSec(window._mSec) : secs[0];
    body = '<select id="mSecSel">' + secs.map(function (s) { return opt(s.id, secLabel(s), cs && cs.id); }).join('') + '</select>';
    if (cs) {
      var cur = S.cur[cs.jr], r = role(cs.jr);
      body += '<p class="small muted">' + esc(r.qp) + ' · ' + L('पाठ्यक्रम वर्ष ', 'Curriculum year ') + esc(r.year) + ' · ' + losOf(cs).length + ' LOs</p>';
      var last = '';
      body += losOf(cs).map(function (lo) {
        var head = lo.p + '|' + lo.u, out = '';
        if (head !== last) { out += '<h3 style="margin-top:12px">' + lo.p + ' · Unit ' + lo.u + ': ' + esc(lo.un) + '</h3>'; last = head; }
        return out + '<details class="lo-row small"><summary style="font-weight:400">LO' + lo.n + ': ' + esc(LANG === 'hi' && lo.h ? lo.h : lo.s) + ' <span class="muted">(' + lo.ph + 'h)</span></summary><div class="tiny">' + esc(lo.s) + '<br><b>' + L('टॉपिक: ', 'Topics: ') + '</b>' + esc(lo.tt.join('; ')) + '<br><b>' + L('गतिविधियाँ: ', 'Activities: ') + '</b>' + esc(lo.pa.join('; ')) + '</div></details>';
      }).join('');
      if (cur) body += '<h3 style="margin-top:12px">' + L('गतिविधियाँ / मूल्यांकन', 'Events / assessment') + '</h3>' + eventsOf(cs).map(function (e) { return '<div class="small lo-row">' + esc(e.part) + ' · ' + esc(e.name) + (e.hrs ? ' · ' + e.hrs + 'h' : '') + (e.max ? ' · ' + L('अंक ', 'marks ') + e.max : '') + (e.req ? ' · ' + L('आवश्यक ', 'required ') + e.req : '') + '</div>'; }).join('');
    }
  } else {
    body = S.jobroles.map(function (j) { return '<div class="lo-row small"><b>' + esc(j.name) + '</b><div class="muted">' + esc(j.sector) + ' · ' + esc(j.qp) + ' · ' + L('कक्षा ', 'Class ') + j.classes.join('–') + ' · ' + j.los + ' LOs</div></div>'; }).join('');
  }
  render('<h1>' + L('मास्टर्स', 'Masters') + '</h1><div class="tabs">' + tabs.map(function (t) { return '<button class="chip' + (_mTab === t[0] ? ' on' : '') + '" data-mt="' + t[0] + '">' + LL(t[1]) + '</button>'; }).join('') + '</div><div class="card">' + body + '</div>');
  $$('[data-mt]').forEach(function (b) { b.onclick = function () { _mTab = b.dataset.mt; viewMasters(); }; });
  $$('[data-edit-step]').forEach(function (b) { b.onclick = function () { if (needOnline()) route('#setup/' + b.dataset.editStep); }; });
  var ao = $('#mAddOrg'); if (ao) ao.onclick = function () { orgModal(null, viewMasters); };
  var ae = $('#mAddExp'); if (ae) ae.onclick = function () { expertModal(null, viewMasters); };
  $$('[data-eorg]').forEach(function (b) { b.onclick = function () { orgModal(S.orgs.filter(function (o) { return o.id === b.dataset.eorg; })[0], viewMasters); }; });
  $$('[data-eexp]').forEach(function (b) { b.onclick = function () { expertModal(S.experts.filter(function (o) { return o.id === b.dataset.eexp; })[0], viewMasters); }; });
  $$('[data-sact]').forEach(function (b) { b.onclick = function () { studentActionModal(findSec(b.dataset.sact)); }; });
  var mq = $('#mQ'); if (mq) mq.oninput = function () { window._mQ = this.value; clearTimeout(mq._t); mq._t = setTimeout(function () { viewMasters(); var n = $('#mQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 350); };
  var ms = $('#mSecSel'); if (ms) ms.onchange = function () { window._mSec = this.value; viewMasters(); };
  var mc = $('#mStuCsv'); if (mc) mc.onclick = function () {
    var rows = [['KP Student ID', 'Class', 'Section', 'Job role', 'Roll', 'Name', 'Gender', 'Father/Mother', 'UDISE+ ID/PEN', 'Category', 'CWSN', 'DOB', 'Mobile']];
    S.students.filter(function (x) { return x.active !== false; }).forEach(function (x) { rows.push([x.id, x.cls, x.sec, x.jrName, x.roll, x.name, x.gender, x.parent, x.pen, x.cat, x.cwsn, x.dob, x.mobile]); });
    downloadFile('KP_students_' + today() + '.csv', toCSV(rows), 'text/csv');
  };
}
function editBtn(step) { return '<div class="btns"><button class="btn" data-edit-step="' + step + '">✎ ' + L('संपादित करें (इंटरनेट आवश्यक)', 'Edit (internet needed)') + '</button></div>'; }

/* ================= SETTINGS ================= */
function viewSettings() {
  var theme = localStorage.getItem('kp_theme') || 'light';
  render('<h1>' + L('सेटिंग्स', 'Settings') + '</h1>' +
    '<div class="card"><h2>' + L('प्रोफ़ाइल', 'Profile') + '</h2><p><b>' + esc(S.profile ? S.profile.name : S.user.name) + '</b><br><span class="small muted">' + esc(S.user.uid) + (S.profile ? ' · ' + esc(S.profile.school) : '') + '</span></p>' +
    (S.user.demo ? '<div class="alert">' + L('डेमो मोड – डेटा सर्वर पर नहीं जा रहा', 'Demo mode – data is not sent to server') + '</div>' : '<button class="btn ghost block" id="setPw">🔑 ' + L('पासवर्ड बदलें', 'Change password') + '</button>') + '</div>' +
    '<div class="card"><h2>' + L('भाषा व रूप', 'Language & look') + '</h2><label>' + L('भाषा', 'Language') + '</label><div class="seg" id="setLang"><button data-v="hi" class="' + (LANG === 'hi' ? 'on' : '') + '">हिंदी</button><button data-v="en" class="' + (LANG === 'en' ? 'on' : '') + '">English</button></div>' +
    '<label>' + L('थीम', 'Theme') + '</label><div class="seg" id="setTheme"><button data-v="light" class="' + (theme === 'light' ? 'on' : '') + '">☀ ' + L('लाइट', 'Light') + '</button><button data-v="dark" class="' + (theme === 'dark' ? 'on' : '') + '">☾ ' + L('डार्क', 'Dark') + '</button></div>' +
    displaySettingsHtml() +
    '<label>' + L('ऐप PIN लॉक', 'App PIN lock') + '</label><button class="btn ghost block" id="setPin">🔒 ' + (pinEnabled() ? L('PIN चालू है – बदलें / हटाएँ', 'PIN is on – change / remove') : L('4 अंकों का PIN लगाएँ', 'Set a 4-digit PIN')) + '</button>' +
    '<label>' + L('अनुस्मारक सूचना (हर ' + CFG.REMINDER_HOURS + ' घंटे)', 'Reminder notifications (every ' + CFG.REMINDER_HOURS + ' h)') + '</label><button class="btn ghost block" id="setNotif">🔔 ' + (('Notification' in window) && Notification.permission === 'granted' ? L('चालू है ✓', 'On ✓') : L('चालू करें', 'Turn on')) + '</button></div>' +
    '<div class="card"><h2>' + L('डेटा सिंक', 'Data sync') + '</h2><p class="small">' + L('बाकी रिकॉर्ड: ', 'Pending records: ') + '<b>' + S.outbox.length + '</b> · ' + L('अंतिम sync: ', 'Last sync: ') + fmtDT(S.lastSync) + '</p>' +
    (S.outbox.length && S.outbox[0].lastError ? '<p class="tiny muted">' + L('अंतिम त्रुटि: ', 'Last error: ') + esc(S.outbox[0].lastError) + '</p>' : '') +
    '<button class="btn teal block" id="setSync">↻ ' + L('अभी sync करें', 'Sync now') + '</button></div>' +
    '<div class="card"><h2>' + L('ऑफ़लाइन डेटा', 'Offline data') + '</h2><p class="small" id="setStore">…</p>' +
    '<button class="btn ghost block" id="setBackup">⇩ ' + L('बैकअप फ़ाइल डाउनलोड करें', 'Download backup file') + '</button>' +
    (S.user.demo ? '' : '<button class="btn ghost block" id="setRestore" style="margin-top:8px">⇅ ' + L('सर्वर से डेटा वापस लाएँ', 'Restore data from server') + '</button>') + '</div>' +
    '<div class="card"><h2>' + L('मदद व संपर्क', 'Help & contact') + '</h2><div class="row wrap" style="gap:6px"><button class="btn ghost sm" id="setHelp">❓ ' + L('मदद', 'Help') + '</button><button class="btn ghost sm" id="setNew">✨ ' + L('नया क्या है', "What's new") + '</button><button class="btn teal sm" id="setFb">📨 ' + L('शिकायत / सुझाव', 'Complaint / suggestion') + '</button><button class="btn ghost sm" id="setSv">📝 ' + L('मासिक सर्वे', 'Monthly survey') + '</button></div></div>' +
    '<div class="card"><h2>' + L('फ़ोन की जगह', 'Phone storage') + '</h2><p class="small"><span id="setStore2"></span><br>' + L('फ़ोन में रखी फ़ोटो: ', 'Photos kept on the phone: ') + localPhotoCount() + '</p><p class="tiny muted">' + L('30 दिन से पुरानी, sync हो चुकी फ़ोटो फ़ोन से हटती हैं (हर सप्ताह अपने-आप) – सर्वर पर सुरक्षित रहती हैं।', 'Synced photos older than 30 days are removed from the phone (weekly, automatically) – they stay safe on the server.') + '</p><button class="btn ghost block" id="setClean">🧹 ' + L('अभी साफ़ करें', 'Clean now') + '</button></div>' +
    '<div class="card"><h2>' + L('सहायता', 'Help') + '</h2><ul class="small" style="padding-left:18px;margin:0">' +
    '<li>' + L('हर दिन स्कूल पहुँचकर पहले Check-in करें, फिर हर सेक्शन का दैनिक सत्र भरें। सत्र न हुआ हो तो "नहीं" चुनकर कारण दें।', 'Check in daily on arrival, then fill the daily session for each section. If not held, choose "No" and give a reason.') + '</li>' +
    '<li>' + L('LO तभी "सत्यापित-पूर्ण" गिना जाएगा जब: आपने पूर्ण चिह्नित किया हो, निर्धारित घंटों के 50% से अधिक हुए हों, प्रायोगिक LO में फ़ोटो सहित प्रायोगिक सत्र हुआ हो, और 60% टॉपिक/गतिविधियाँ टिक हों।', 'An LO counts as verified-complete when: you marked it complete, more than 50% of planned hours are logged, a practical session with photo exists for practical LOs, and 60% of topics/activities are ticked.') + '</li>' +
    '<li>' + L('बिना इंटरनेट भी सब कुछ भरा जा सकता है; नेट आते ही अपने-आप sync होगा। ऊपर ↻ पर संख्या बाकी रिकॉर्ड दिखाती है।', 'Everything works offline; it syncs automatically when online. The number on ↻ shows pending records.') + '</li></ul></div>' +
    '<div class="card"><h2>' + L('ऐप के बारे में', 'About') + '</h2><p class="small">' + L('कौशल प्रगति – पायलट संस्करण ', 'Kaushal Pragati – pilot version ') + CFG.APP_VERSION + ' <button class="btn ghost sm" id="setUpd">🔄 ' + L('अपडेट जाँचें', 'Check for update') + '</button><br>' + L('पाठ्यक्रम: ', 'Curriculum: ') + activeJobroles().length + L(' जॉब रोल', ' job roles') + '<br>' + L('पाठ्यक्रम संस्करण: ', 'Curriculum version: ') + verLabel(S.curVer) + '<br>' + L('नियम संस्करण: ', 'Rules version: ') + verLabel(S.rulesVer) + '</p><button class="btn ghost sm" id="setBoot">↻ ' + L('नियम व पाठ्यक्रम अभी लाएँ', 'Fetch rules & curriculum now') + '</button> <button class="btn ghost sm" id="setResend">⇪ ' + L('सारा डेटा दोबारा भेजें', 'Send all data again') + '</button></div>' +
    '<button class="btn red block" id="setOut">⎋ ' + L('लॉगआउट', 'Log out') + '</button>');
  if ($('#setUpd')) $('#setUpd').onclick = function () { if (window.KPU) KPU.check(true); };
  $$('#setLang button').forEach(function (b) { b.onclick = function () { setLang(b.dataset.v); viewSettings(); }; });
  $$('#setTheme button').forEach(function (b) { b.onclick = function () { setTheme(b.dataset.v); viewSettings(); }; });
  $('#setPin').onclick = pinModal; bindDisplaySettings();
  $('#setHelp').onclick = function () { showHelp('home'); }; $('#setNew').onclick = function () { whatsNew(true); }; $('#setFb').onclick = feedbackModal; $('#setSv').onclick = surveyModal;
  $('#setClean').onclick = function () { cleanOldPhotos(true).then(viewSettings); };
  if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { var el = $('#setStore2'); if (el) el.textContent = L('उपयोग: ', 'Used: ') + r1((e.usage || 0) / 1048576) + ' MB / ' + r1((e.quota || 0) / 1073741824) + ' GB'; });
  $('#setNotif').onclick = function () { if (!('Notification' in window)) return toast(L('यह फ़ोन सूचना सपोर्ट नहीं करता', 'Notifications not supported')); Notification.requestPermission().then(function () { viewSettings(); }); };
  $('#setSync').onclick = function () { syncNow(true).then(function () { if (location.hash === '#settings') viewSettings(); }); };
  $('#setOut').onclick = logout;
  var rs = $('#setResend'); if (rs) rs.onclick = function () {
    if (!needOnline(L('इसके लिए इंटरनेट चाहिए', 'Internet needed'))) return;
    confirmBox(L('सारा डेटा दोबारा भेजें?', 'Send all data again?'), '<p class="small">' + L('प्रोफ़ाइल, सेक्शन, छात्र, लैब/उपकरण और सभी भेजी गई एंट्री सर्वर पर दोबारा भेजी जाएँगी। सर्वर पर कुछ दोहराया नहीं जाता – वही पंक्तियाँ अपडेट होती हैं। इसमें कुछ मिनट लग सकते हैं।', 'Profile, sections, students, lab/equipment and all sent entries go to the server again. Nothing is duplicated – the same rows are updated. This can take a few minutes.') + '</p>', L('भेजें', 'Send'), 'teal').then(function (ok) {
      if (!ok) return; checkInventory(true, true).then(function (n) { toast(n + L(' आइटम भेजने के लिए कतार में ✓', ' items queued to send ✓')); syncNow(true); });
    });
  };
  var sb = $('#setBoot'); if (sb) sb.onclick = function () { if (!needOnline(L('इसके लिए इंटरनेट चाहिए', 'Internet needed'))) return; S.cur = {}; DB.clear('cur').then(function () { return bootstrap({ forceCur: true }); }).then(function () { return ensureAllCurricula(); }).then(function () { toast(L('नियम व पाठ्यक्रम अपडेट ✓', 'Rules & curriculum updated ✓')); viewSettings(); }); };
  $('#setBackup').onclick = function () { var data = { app: 'Kaushal Pragati', version: CFG.APP_VERSION, exported: new Date().toISOString(), user: S.user.uid, profile: S.profile, sections: S.sections, students: S.students, equipment: S.equipment, checkins: S.checkins, forms: S.forms, outbox: S.outbox.length }; downloadFile('KP_backup_' + S.user.uid + '_' + today() + '.json', JSON.stringify(data), 'application/json'); };
  var rs = $('#setRestore'); if (rs) rs.onclick = function () { if (!needOnline(L('इसके लिए इंटरनेट चाहिए', 'Internet needed'))) return; confirmBox(L('सर्वर से डेटा लाएँ?', 'Restore from server?'), '<p class="small">' + L('सर्वर पर सहेजा गया आपका डेटा इस फ़ोन में जोड़ा/अपडेट किया जाएगा। जो रिकॉर्ड अभी sync नहीं हुए, वे सुरक्षित रहेंगे।', 'Your data saved on the server will be added/updated on this device. Unsynced records stay safe.') + '</p>', L('हाँ', 'Yes')).then(function (ok) { if (ok) restoreFromServer(false).then(viewSettings); }); };
  var pw = $('#setPw'); if (pw) pw.onclick = changePasswordModal;
  if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { var el = $('#setStore'); if (el) el.textContent = L('फ़ोन में उपयोग: ', 'Used on device: ') + r1((e.usage || 0) / 1048576) + ' MB · ' + S.forms.length + L(' फॉर्म, ', ' forms, ') + S.students.length + L(' छात्र', ' students'); });
  else $('#setStore').textContent = S.forms.length + L(' फॉर्म', ' forms');
}
function changePasswordModal() {
  if (!needOnline(L('पासवर्ड बदलने के लिए इंटरनेट चाहिए', 'Internet needed to change password'))) return;
  modal('<h2>' + L('पासवर्ड बदलें', 'Change password') + '</h2><label>' + L('पुराना पासवर्ड', 'Old password') + '</label><input type="password" id="pOld"><label>' + L('नया पासवर्ड (कम से कम 6 अक्षर)', 'New password (min 6 chars)') + '</label><input type="password" id="pNew"><label>' + L('नया पासवर्ड दोबारा', 'Repeat new password') + '</label><input type="password" id="pNew2">' +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('बदलें', 'Change') + '</button></div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      var o = $('#pOld', b).value, n = $('#pNew', b).value;
      if (n.length < 6) return toast(L('नया पासवर्ड कम से कम 6 अक्षर', 'New password min 6 chars'));
      if (n !== $('#pNew2', b).value) return toast(L('दोनों नए पासवर्ड मेल नहीं खाते', 'New passwords do not match'));
      api('changePassword', { oldPw: o, newPw: n }).then(function (r) {
        if (!r.ok) return toast(r.error === 'wrong' ? L('पुराना पासवर्ड गलत है', 'Old password is wrong') : L('बदल नहीं सका', 'Could not change'));
        return sha256(S.user.uid.toLowerCase() + ':' + n + ':kp-offline').then(function (h) { S.user.offHash = h; return kvSet('user', S.user); }).then(function () { return dkRewrapPw(S.user.uid, n); }).then(function () { closeModal(); toast(L('पासवर्ड बदला गया ✓', 'Password changed ✓')); });
      }).catch(function () { toast(L('नेटवर्क त्रुटि', 'Network error')); });
    };
  });
}

function pinModal() {
  modal('<h2>' + L('ऐप PIN', 'App PIN') + '</h2><p class="small">' + L('ऐप खोलने पर या 5 मिनट बाद लौटने पर PIN पूछा जाएगा। फ़ोन साझा हो तो छात्र डेटा सुरक्षित रहता है।', 'PIN is asked when the app opens or after 5 minutes away. Keeps student data safe on shared phones.') + '</p>' +
    '<label>' + L('नया PIN (4 अंक)', 'New PIN (4 digits)') + '</label><input id="p1" type="password" inputmode="numeric" maxlength="4"><label>' + L('PIN दोबारा', 'Repeat PIN') + '</label><input id="p2" type="password" inputmode="numeric" maxlength="4">' +
    '<div class="btns">' + (pinEnabled() ? '<button class="btn red" id="pOff">' + L('PIN हटाएँ', 'Remove PIN') + '</button>' : '<button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button>') + '<button class="btn" id="mOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    var no = $('#mNo', b); if (no) no.onclick = closeModal;
    var off = $('#pOff', b); if (off) off.onclick = function () { S.user.pinHash = null; kvSet('user', S.user).then(dkClearPin).then(function () { closeModal(); toast(L('PIN हटाया गया', 'PIN removed')); viewSettings(); }); };
    $('#mOk', b).onclick = function () {
      var a = $('#p1', b).value, c = $('#p2', b).value;
      if (!/^\d{4}$/.test(a)) return toast(L('PIN 4 अंकों का हो', 'PIN must be 4 digits'));
      if (a !== c) return toast(L('दोनों PIN मेल नहीं खाते', 'PINs do not match'));
      pinHash(a).then(function (h) { S.user.pinHash = h; return kvSet('user', S.user); }).then(function () { return dkSetPin(a); }).then(function () { closeModal(); toast(L('PIN लगाया गया ✓', 'PIN set ✓')); viewSettings(); });
    };
  });
}

/* section summary sent to the server so the management dashboard can compare its own numbers with the app */
var _sumTimer = null;
window.queueSummary = function () {
  clearTimeout(_sumTimer);
  _sumTimer = setTimeout(function () {
    if (!S.user || S.user.demo || !isSetupDone()) return;
    var rows = mySections().map(sectionStats).filter(Boolean).map(function (x) {
      return { secId: x.sec.id, udise: x.sec.udise, jrName: x.sec.jrName, cls: x.sec.cls, sec: x.sec.sec, at: new Date().toISOString(), appVersion: CFG.APP_VERSION,
        cov: x.cov, covA: x.covA, covB: x.covB, thA: r1(x.thA), thP: r1(x.thP), prA: r1(x.prA), prP: r1(x.prP), hours: r1(x.hours), expected: x.expected, pace: x.pace, status: x.status.key,
        held: x.held, sessions: x.sessions, voids: x.voids, pending: x.pendingSync, att: x.att, exp: x.expAvg, remedial: x.remedial,
        loV: x.counts.verified, loC: x.counts.claimed, loG: x.counts.going, loS: x.counts.started, loN: x.counts.not, total: r1(x.total), rev: r1(x.rev), engine: 2 };
    });
    if (!rows.length) return;
    S.outbox.filter(function (o) { return o.kind === 'master' && o.mkind === 'summary'; }).forEach(function (o) { S.outbox = S.outbox.filter(function (x) { return x !== o; }); DB.del('outbox', o.id); });
    saveMasters('summary', rows);
  }, 60000);
};

function verLabel(v) { if (!v || v === '0') return L('मूल (ऐप में शामिल)', 'built-in'); var d = new Date(Number(v)); return isNaN(d) ? v : fmtDT(d.getTime()); }
window.onRulesChanged = function () { var t = (location.hash || '').slice(1).split('/')[0]; if (['dashboard', 'section', 'settings', ''].indexOf(t) >= 0) handleRoute(); };

/* ---------- comments from officials ---------- */
function viewComments() {
  var list = (S.comments || []).slice().sort(function (a, b) { return (a.status === 'Closed') - (b.status === 'Closed') || b.at - a.at; });
  render('<h1>💬 ' + L('अधिकारियों की टिप्पणियाँ', 'Comments from officials') + '</h1><p class="small muted">' + L('डैशबोर्ड से आपके सेक्शन पर लिखी टिप्पणियाँ। जवाब लिखकर भेजें (इंटरनेट चाहिए)।', 'Comments on your sections from the dashboard. Reply below (needs internet).') + '</p>' +
    '<button class="btn ghost sm" id="cmRef">↻ ' + L('ताज़ा करें', 'Refresh') + '</button>' +
    (list.length ? list.map(function (c) {
      var sec = S.sections.filter(function (s) { return s.id === c.secId; })[0];
      return '<div class="card' + (c.status === 'Closed' ? '" style="opacity:.65' : '') + '"><div class="small"><b>' + esc(c.byName) + '</b> · ' + fmtDT(c.at) + ' · <span class="badge ' + (c.status === 'Closed' ? 'synced' : 'pending') + '">' + (c.status === 'Closed' ? L('बंद', 'Closed') : L('खुली', 'Open')) + '</span></div>' +
        '<div class="tiny muted">' + esc(sec ? sec.jrName + ' · ' + L('कक्षा ', 'Class ') + sec.cls + '-' + sec.sec : c.secId) + (c.label ? ' · ' + esc(c.label) : '') + '</div><p>' + esc(c.text) + '</p>' +
        (c.reply ? '<div class="alert" style="background:var(--pearl)"><b>' + L('आपका जवाब: ', 'Your reply: ') + '</b>' + esc(c.reply) + '</div>' : '') +
        (c.due ? '<div class="tiny">⏰ ' + L('कार्रवाई की अंतिम तिथि: ', 'Action due: ') + fmtDate(c.due) + (c.assignee ? ' · ' + esc(c.assignee) : '') + '</div>' : '') +
        (c.status !== 'Closed' && !c.noReply ? '<textarea data-rp="' + esc(c.id) + '" placeholder="' + L('जवाब लिखें…', 'Write a reply…') + '">' + esc(c.reply || '') + '</textarea><div class="btns"><button class="btn sm" data-rps="' + esc(c.id) + '">' + (c.reply ? L('जवाब बदलें', 'Update reply') : L('जवाब भेजें', 'Send reply')) + '</button></div>' : '') + '</div>';
    }).join('') : '<div class="card muted">' + L('अभी कोई टिप्पणी नहीं।', 'No comments yet.') + '</div>'));
  $('#cmRef').onclick = function () { if (!needOnline(L('इसके लिए इंटरनेट चाहिए', 'Internet needed'))) return; fetchComments().then(function () { toast(L('ताज़ा ✓', 'Refreshed ✓')); }); };
  $$('[data-rps]').forEach(function (b) {
    b.onclick = function () {
      var id = b.dataset.rps, t = $('[data-rp="' + id + '"]').value.trim();
      if (t.length < 2) return toast(L('जवाब लिखें', 'Write a reply'));
      if (!needOnline(L('जवाब भेजने के लिए इंटरनेट चाहिए', 'Internet needed to send the reply'))) return;
      b.disabled = true;
      api('commentReply', { id: id, text: t }).then(function (r) { b.disabled = false; if (!r || !r.ok) return toast(L('नहीं भेजा जा सका', 'Could not send')); toast(L('जवाब भेजा ✓', 'Reply sent ✓')); return fetchComments(); }).catch(function () { b.disabled = false; toast(L('नेटवर्क त्रुटि', 'Network error')); });
    };
  });
}

function unitLabel(st) { return { v: L('पूर्ण – सत्यापित', 'Completed – verified'), c: L('पूर्ण (असत्यापित LO सहित)', 'Completed (with unverified LOs)'), g: L('जारी', 'Going'), s: L('शुरू हुआ', 'Started'), n: L('शुरू नहीं', 'Not started') }[st]; }
