/* Kaushal Pragati – timetable, "today's diary" and day type (v1.6) */
'use strict';
var WEEKDAYS = [['सोम', 'Mon'], ['मंगल', 'Tue'], ['बुध', 'Wed'], ['गुरु', 'Thu'], ['शुक्र', 'Fri'], ['शनि', 'Sat']];
/* timetable of a section on a date: { periods, mpp } or null when no timetable covers that date */
function ttEntry(sec, date) {
  var list = (sec.tt || []).filter(function (t) { return t.from <= date; }).sort(function (a, b) { return a.from < b.from ? 1 : -1; });
  return list[0] || null;
}
function ttPeriods(sec, date) {
  var e = ttEntry(sec, date); if (!e) return null;
  var wd = new Date(date + 'T00:00:00').getDay();          // 0 = Sunday
  return wd === 0 ? 0 : Number(e.d[wd - 1]) || 0;
}
function hasTimetable() { return mySections().some(function (s) { return s.tt && s.tt.length; }); }

/* day type (holiday, half day …) kept on this phone per date; its effect is stored in the session records */
var DAY_TYPES = [['normal', 'सामान्य|Normal'], ['holiday', 'अवकाश (पूरा स्कूल)|Holiday (whole school)'], ['exam', 'परीक्षा|Exam'], ['vtleave', 'VT अवकाश|VT leave'], ['duty', 'VT अन्य ड्यूटी|VT other duty'], ['half', 'आधा दिन|Half day'], ['event', 'कार्यक्रम / समारोह|Function / event']];
var DAY_REASON = { holiday: 'Holiday', exam: 'Exam', vtleave: 'VT leave', duty: 'VT other duty', event: 'Event', half: 'Half day' };
function dayInfo(date) { return (S.days || {})[date] || { type: 'normal' }; }
function setDayInfo(date, info) { S.days = S.days || {}; S.days[date] = info; var keep = {}; Object.keys(S.days).filter(function (d) { return d >= addDays(today(), -30); }).forEach(function (d) { keep[d] = S.days[d]; }); S.days = keep; return kvSet('days', keep); }

function sessionOn(sec, date) { return S.forms.filter(function (f) { return f.type === 'session' && f.secId === sec.id && f.date === date && f.status !== 'void'; }).sort(function (a, b) { return a.status === 'submitted' ? -1 : 1; })[0] || null; }
/* sections expected on a date: from the timetable; without a timetable, every section */
function diaryFor(date) {
  return mySections().map(function (sec) {
    var p = ttPeriods(sec, date), f = sessionOn(sec, date);
    return { sec: sec, periods: p, scheduled: p === null ? true : p > 0, entry: f };
  }).filter(function (x) { return x.scheduled || x.entry; });
}
/* earlier days (within the back-date window) where a timetabled class has no entry */
function pendingDays() {
  var out = [];
  for (var i = 1; i <= R('backdate_days'); i++) {
    var d = addDays(today(), -i);
    diaryFor(d).forEach(function (x) { if (x.periods !== null && !x.entry) out.push({ date: d, sec: x.sec, periods: x.periods }); });
  }
  return out;
}
/* suggestions for the LO picker: LOs going on (latest first) and the next LO of each part */
function loSuggest(sec, tab) {
  var byLast = function (a, b) { return (tab.map[b].lastDate || '') < (tab.map[a].lastDate || '') ? -1 : 1; };
  var going = tab.order.filter(function (id) { var x = tab.map[id]; return x.n > 0 && !x.claimed; }).sort(byLast);
  var unver = tab.order.filter(function (id) { var x = tab.map[id]; return x.claimed && !x.verified; }).sort(byLast);
  var next = ['B', 'A'].map(function (p) { return tab.order.filter(function (id) { var x = tab.map[id]; return x.lo.p === p && x.n === 0; })[0]; }).filter(Boolean);
  return { going: going.length ? going : [], unver: unver, next: next };
}
function loShort(lo) { return lo.p + '-' + lo.u + '.' + lo.n; }

/* ---------- home: today's diary ---------- */
function diaryBlock() {
  var d = today(), di = dayInfo(d), list = diaryFor(d), pend = pendingDays();
  var h = '<div class="card"><div class="row between"><h2 style="margin:0">📒 ' + L('आज की डायरी', "Today's diary") + '</h2><select id="dayType" style="width:auto;max-width:190px">' + DAY_TYPES.map(function (t) { return opt(t[0], LL(t[1]), di.type); }).join('') + '</select></div>';
  if (di.type === 'half') h += '<p class="small">⏱ ' + L('आधा दिन: आज एक पीरियड ', 'Half day: a period today is ') + '<b>' + (di.mpp || '—') + L(' मिनट', ' min') + '</b> <button class="btn ghost sm" id="dayMpp">' + L('बदलें', 'Change') + '</button></p>';
  if (!hasTimetable()) h += '<a class="alert" style="display:block;text-decoration:none;color:inherit" href="#timetable">🗓 ' + L('<b>टाइम-टेबल भरें</b> – फिर डायरी में रोज़ के सेक्शन और पीरियड अपने-आप आएँगे →', '<b>Fill your timetable</b> – then the diary shows each day\'s sections and periods →') + '</a>';
  var pendH = pend.map(function (x) { return '<div class="alert">⚠ ' + fmtDate(x.date) + ' · ' + esc(secLabel(x.sec)) + ' ' + L('की एंट्री बाकी', 'entry pending') + ' <button class="btn sm" data-dnew="' + x.sec.id + '|' + x.date + '">' + L('भरें', 'Fill') + ' →</button></div>'; }).join('');
  // v1.9.1: more than 2 pending days → one line that opens / closes
  h += pend.length > 2 ? fold('pend', '⚠ ' + L('पिछले दिनों की एंट्री बाकी', 'Earlier entries pending') + ' <span class="badge void">' + pend.length + '</span>', pendH, true) : pendH;
  if (!list.length) h += '<p class="small muted">' + L('टाइम-टेबल के अनुसार आज कोई कक्षा नहीं।', 'No class today as per timetable.') + '</p>';
  list.forEach(function (x) {
    var st = x.entry ? (x.entry.status === 'draft' ? '📝 ' + L('ड्राफ्ट', 'Draft') : x.entry.held ? '✅ ' + L('भरा', 'Done') : '⛔ ' + L('नहीं हुआ', 'Not held') + (x.entry.reason ? ' – ' + esc(LL((listPairs('not_held_reasons', x.entry.reason).filter(function (r) { return r[0] === x.entry.reason; })[0] || ['', x.entry.reason])[1])) : '')) : '⏳ ' + L('बाकी', 'Pending');
    var hint = '';
    var tab = S.cur[x.sec.jr] ? loTable(x.sec) : null;
    if (tab) {
      var sg = loSuggest(x.sec, tab), id = sg.going[0] || sg.unver[0], m = id && tab.map[id];
      if (m) { var tl = Math.max(0, m.plan.th - m.thA), pl = Math.max(0, m.plan.pr - m.prA); hint = L('जारी: ', 'Going: ') + loShort(m.lo) + ' (' + (tl > 0.05 ? L('थ्योरी ', 'theory ') + r1(tl) + L(' घं.', ' h') : '') + (tl > 0.05 && pl > 0.05 ? ', ' : '') + (pl > 0.05 ? L('प्रैक्टिकल ', 'practical ') + r1(pl) + L(' घं.', ' h') : '') + (tl <= 0.05 && pl <= 0.05 ? L('घंटे पूरे – पूर्ण करें?', 'hours done – complete?') : L(' बाकी', ' left')) + ')'; }
      else if (sg.next[0]) hint = L('अगला: ', 'Next: ') + loShort(tab.map[sg.next[0]].lo);
    }
    h += '<div class="lo-row"><div class="row between"><div><b>' + esc(secLabel(x.sec)) + '</b>' + (x.periods !== null ? ' <span class="small muted">· ' + x.periods + L(' पीरियड', ' period(s)') + '</span>' : '') + '<div class="tiny muted">' + hint + '</div></div>' +
      (x.entry && x.entry.status !== 'draft' ? '<span class="small">' + st + '</span>' : '<button class="btn sm" data-dnew="' + x.sec.id + '|' + d + '"' + (x.entry ? ' data-draft="' + x.entry.id + '"' : '') + '>' + (x.entry ? L('ड्राफ्ट खोलें', 'Open draft') : L('भरें', 'Fill')) + ' →</button>') + '</div></div>';
  });
  h += '<div class="row" style="margin-top:8px;gap:6px"><button class="btn ghost sm" id="dExtra">+ ' + L('अतिरिक्त कक्षा', 'Extra class') + '</button><a class="btn ghost sm" href="#timetable">🗓 ' + L('टाइम-टेबल', 'Timetable') + '</a></div></div>';
  return h;
}
function bindDiary() {
  $$('[data-dnew]').forEach(function (b) { b.onclick = function () { if (b.dataset.draft) return route('#form/session/' + b.dataset.draft); var k = b.dataset.dnew.split('|'); S._newSes = { secId: k[0], date: k[1] }; route('#form/session'); }; });
  var ex = $('#dExtra'); if (ex) ex.onclick = function () { S._newSes = { date: today(), extra: true }; route('#form/session'); };
  var dm = $('#dayMpp'); if (dm) dm.onclick = function () { askHalfDay(today()); };
  var dt = $('#dayType'); if (dt) dt.onchange = function () { changeDayType(today(), this.value); };
}
function askHalfDay(date) {
  var cur = dayInfo(date).mpp || Math.round((mySections()[0] || {}).mpp / 2) || 25;
  confirmBox(L('आधा दिन', 'Half day'), '<label>' + L('आज एक पीरियड कितने मिनट का है?', 'How many minutes is a period today?') + '</label><input type="number" id="hdM" min="10" max="60" inputmode="numeric" value="' + cur + '">', L('ठीक है', 'OK'), 'teal').then(function (ok) {
    if (!ok) return viewDashboard();
    var m = Math.max(10, Math.min(60, num($('#hdM') ? $('#hdM').value : cur))); setDayInfo(date, { type: 'half', mpp: m }).then(viewDashboard);
  });
  setTimeout(function () { var i = $('#hdM'); if (i) i.focus(); }, 50);
}
function changeDayType(date, type) {
  if (type === 'normal') return setDayInfo(date, { type: 'normal' }).then(viewDashboard);
  if (type === 'half') return askHalfDay(date);
  if (type === 'event') return setDayInfo(date, { type: 'event' }).then(function () { toast(L('जो कक्षा लगी उसे भरें, जो नहीं लगी उस पर "नहीं हुआ – कार्यक्रम"', 'Fill classes that were held; mark the others "not held – event"'), 5000); viewDashboard(); });
  // whole-day closure: every class of the day is saved as "not held" with this reason
  var todo = diaryFor(date).filter(function (x) { return !x.entry || x.entry.status === 'draft'; });
  var reason = DAY_REASON[type], label = LL(DAY_TYPES.filter(function (t) { return t[0] === type; })[0][1]);
  if (!todo.length) return setDayInfo(date, { type: type }).then(viewDashboard);
  confirmBox(label, '<p>' + L('आज की ये कक्षाएँ "नहीं हुई – ' + label + '" के रूप में सेव होंगी:', 'These classes of today will be saved as "not held – ' + label + '":') + '</p><ul class="small">' + todo.map(function (x) { return '<li>' + esc(secLabel(x.sec)) + '</li>'; }).join('') + '</ul><p class="tiny muted">' + L('गलत हो तो बाद में Void करके दोबारा भर सकते हैं।', 'If wrong, void and re-enter later.') + '</p>', L('हाँ, सेव करें', 'Yes, save'), 'teal').then(function (ok) {
    if (!ok) return viewDashboard();
    var p = setDayInfo(date, { type: type });
    todo.forEach(function (x) {
      p = p.then(function () {
        var f = x.entry || { id: newId('SES'), vt: S.user.uid, type: 'session', loStatus: {}, ticks: [], cards: [], absent: [], equip: [], los: [] };
        f.date = date; f.held = false; f.reason = reason; f.reasonOther = ''; f.hours = 0; f.periods = 0; f.ttPeriods = x.periods; f.dayType = type; f.remarks = f.remarks || '';
        stampSec(f, x.sec); f.warnings = []; f.late = lateFlag(f); f.created = f.created || new Date().toISOString();
        return submitForm(f);
      });
    });
    p.then(function () { toast(todo.length + L(' कक्षाएँ सेव ✓', ' classes saved ✓')); viewDashboard(); });
  });
}

/* ---------- timetable editor ---------- */
function viewTimetable() {
  var secs = mySections(), t = today();
  var cur = {}; secs.forEach(function (s) { var e = ttEntry(s, '9999-12-31'); cur[s.id] = e ? JSON.parse(JSON.stringify(e)) : { from: '', d: [0, 0, 0, 0, 0, 0], mpp: s.mpp }; });
  var first = !hasTimetable(), y = new Date().getMonth() < 3 ? new Date().getFullYear() - 1 : new Date().getFullYear();
  var from = first ? ((S.profile && S.profile.termStart) || (y + '-07-01')) : t;
  function draw() {
    render('<h1>🗓 ' + L('टाइम-टेबल', 'Timetable') + '</h1><p class="small muted">' + L('हर सेक्शन के लिए हर दिन कितने पीरियड। खाली (0) = उस दिन कक्षा नहीं। रविवार अवकाश माना जाता है।', 'Periods per day for each section. 0 = no class that day. Sunday is off.') + '</p>' +
      secs.map(function (s) {
        var e = cur[s.id];
        return '<div class="card tight"><b>' + esc(secLabel(s)) + '</b><div class="tt-grid">' + WEEKDAYS.map(function (w, i) {
          return '<div class="tt-cell"><span class="tiny">' + (LANG === 'hi' ? w[0] : w[1]) + '</span><div class="row"><button type="button" class="btn ghost sm" data-tt="' + s.id + '|' + i + '|-1">−</button><b class="tt-n">' + (e.d[i] || 0) + '</b><button type="button" class="btn ghost sm" data-tt="' + s.id + '|' + i + '|1">+</button></div></div>';
        }).join('') + '</div><div class="row" style="gap:8px;margin-top:6px"><span class="small">' + L('मिनट/पीरियड', 'Min/period') + '</span><input type="number" min="20" max="90" inputmode="numeric" data-ttm="' + s.id + '" value="' + (e.mpp || s.mpp) + '" style="max-width:90px"><span class="tiny muted">' + L('सप्ताह में ', 'per week ') + e.d.reduce(function (a, b) { return a + (Number(b) || 0); }, 0) + L(' पीरियड', ' periods') + '</span></div></div>';
      }).join('') +
      '<div class="card tight"><label>' + L('यह टाइम-टेबल कब से लागू है?', 'Effective from') + '</label><input type="date" id="ttFrom" value="' + from + '" max="' + addDays(t, 60) + '"><p class="tiny muted">' + L('बदलाव इस तारीख से लागू होगा; पहले के दिनों का हिसाब पुराने टाइम-टेबल से ही रहेगा।', 'The change applies from this date; earlier days keep the old timetable.') + '</p></div>' +
      '<div class="btns"><button class="btn ghost" onclick="history.back()">' + L('रद्द करें', 'Cancel') + '</button><button class="btn teal" id="ttSave">💾 ' + L('सहेजें', 'Save') + '</button></div>');
    $$('[data-tt]').forEach(function (b) { b.onclick = function () { keep(); var k = b.dataset.tt.split('|'), e = cur[k[0]]; e.d[+k[1]] = Math.max(0, Math.min(6, (Number(e.d[+k[1]]) || 0) + Number(k[2]))); draw(); }; });
    $('#ttSave').onclick = save;
  }
  function keep() { $$('[data-ttm]').forEach(function (el) { cur[el.dataset.ttm].mpp = Math.max(20, Math.min(90, num(el.value))); }); var fr = $('#ttFrom'); if (fr && fr.value) from = fr.value; }
  function save() {
    keep();
    if (!from) return toast(L('तारीख चुनें', 'Pick a date'));
    var changed = [];
    secs.forEach(function (s) {
      var e = cur[s.id], tt = (s.tt || []).filter(function (x) { return x.from !== from; });
      var before = ttEntry(s, from);
      if (before && before.from !== from && JSON.stringify(before.d) === JSON.stringify(e.d) && before.mpp === e.mpp) return;      // nothing changed for this section
      tt.push({ from: from, d: e.d.map(function (x) { return Number(x) || 0; }), mpp: e.mpp });
      tt.sort(function (a, b) { return a.from < b.from ? -1 : 1; });
      s.tt = tt; s.updated = Date.now(); changed.push(s);
    });
    if (!changed.length) { toast(L('कोई बदलाव नहीं', 'No change')); return route('#dashboard'); }
    Promise.all(changed.map(function (s) { return DB.put('sections', s); })).then(function () { return saveMasters('sections', changed); }).then(function () { toast(L('टाइम-टेबल सहेजा ✓', 'Timetable saved ✓')); syncNow(); route('#dashboard'); });
  }
  draw();
}
