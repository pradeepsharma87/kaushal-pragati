/* Kaushal Pragati – data entry: check-in, daily session, academic event, OJT, visit, guest lecture */
'use strict';
var NOT_HELD = [['Holiday', 'अवकाश|Holiday'], ['Exam', 'परीक्षा|Exam'], ['VT leave', 'VT अवकाश पर|VT on leave'], ['VT other duty', 'VT अन्य ड्यूटी पर|VT on other duty'], ['No students', 'छात्र उपस्थित नहीं|No students'], ['Lab not available', 'लैब/कक्ष उपलब्ध नहीं|Lab not available'], ['Other', 'अन्य|Other']];
var ATYPES = { event: ['🧪', 'शैक्षणिक गतिविधि|Academic event', 'प्रायोगिक परीक्षा, लिखित परीक्षा, वाइवा, पोर्टफोलियो, CCE|Practical exam, written test, viva, portfolio, CCE'], ojt: ['🏭', 'OJT / इंटर्नशिप|OJT / Internship', 'ऑन-द-जॉब ट्रेनिंग|On-the-job training'], visit: ['🚌', 'फ़ील्ड / एक्सपोज़र विज़िट|Field / Exposure visit', 'उद्योग/कार्यस्थल भ्रमण|Industry/workplace visit'], guest: ['🎤', 'अतिथि व्याख्यान|Guest lecture', 'विशेषज्ञ द्वारा सत्र|Session by an expert'] };
function secOptions(sel) { return S.sections.filter(function (s) { return s.active !== false; }).map(function (s) { return opt(s.id, secLabel(s), sel); }).join(''); }
function minDate(days) { return addDays(today(), -(days === undefined ? CFG.BACKDATE_DAYS : days)); }

/* ================= ➕ HUB ================= */
function viewNew() {
  var done = isSetupDone(), ci = checkinToday();
  var tiles = [
    ['checkin', '📍', 'आज का Check-in|Today\'s check-in', ci ? L('✓ ', '✓ ') + ci.time : L('Selfie + लोकेशन', 'Selfie + location')],
    ['session', '📘', 'दैनिक सत्र|Daily session', L('उपस्थिति + LO + टॉपिक', 'Attendance + LO + topics')]
  ].concat(Object.keys(ATYPES).map(function (k) { return [k, ATYPES[k][0], ATYPES[k][1], LL(ATYPES[k][2])]; }));
  render('<h1>' + L('नई एंट्री', 'New entry') + '</h1>' +
    (!done ? '<div class="alert">🔒 ' + L('पहले सभी मास्टर डेटा (सेटअप) पूरा करें, तभी फॉर्म खुलेंगे।', 'Complete all master data (setup) first; forms open after that.') + ' <a href="#setup/1">' + L('सेटअप खोलें', 'Open setup') + '</a></div>' : '') +
    (done && !ci ? '<div class="alert">' + L('आज का Check-in अभी नहीं हुआ है। दैनिक सत्र से पहले Check-in करें।', 'Today\'s check-in is pending. Check in before the daily session.') + '</div>' : '') +
    '<div class="grid2">' + tiles.map(function (t) { return '<button class="tile' + (done ? '' : ' locked') + '" data-go="' + t[0] + '"><span class="ic">' + t[1] + '</span><b>' + LL(t[2]) + '</b><span class="small muted">' + esc(t[3]) + '</span></button>'; }).join('') + '</div>');
  $$('[data-go]').forEach(function (b) {
    b.onclick = function () {
      if (!done) return toast(L('पहले सेटअप पूरा करें', 'Complete setup first'));
      route(b.dataset.go === 'checkin' ? '#checkin' : '#form/' + b.dataset.go);
    };
  });
}

/* ================= CHECK-IN ================= */
function viewCheckin() {
  if (!isSetupDone()) return route('#new');
  var ci = checkinToday();
  if (ci) {
    return render('<h1>' + L('आज का Check-in', 'Today\'s check-in') + '</h1><div class="card"><div class="alert ok">✓ ' + L('आज ', 'Checked in today at ') + esc(ci.time) + L(' बजे Check-in हो चुका है', '') + '</div>' +
      (ci.selfie ? '<img class="photo-prev" src="' + esc(ci.selfie) + '" alt="selfie" onerror="this.remove()">' : '') +
      '<p class="small">' + (ci.lat ? L('लोकेशन: ', 'Location: ') + ci.lat + ', ' + ci.lng + ' (±' + ci.acc + ' m)' : L('लोकेशन उपलब्ध नहीं', 'Location not available')) + '</p>' +
      '<p class="small"><span class="badge ' + (ci.sync === 'synced' ? 'synced' : 'pending') + '">' + (ci.sync === 'synced' ? 'Synced' : L('Sync बाकी', 'Sync pending')) + '</span></p>' +
      '<a class="btn block" href="#form/session">' + L('दैनिक सत्र भरें', 'Fill daily session') + ' →</a></div>');
  }
  var c = { id: newId('CHK'), type: 'checkin', udise: S.profile.udise, date: today(), selfie: null, loc: null, tries: 0 };
  render('<h1>' + L('आज का Check-in', 'Today\'s check-in') + '</h1><div class="card">' +
    '<p class="small muted">' + fmtDate(c.date) + ' · ' + esc(S.profile.school) + '</p>' +
    '<label>1. ' + L('सेल्फ़ी लें', 'Take a selfie') + ' <span class="req">*</span></label>' +
    '<input type="file" id="ciCam" accept="image/*" capture="user" class="hidden"><button class="btn ghost block" id="ciShot">📷 ' + L('कैमरा खोलें', 'Open camera') + '</button><div id="ciPrev"></div>' +
    '<label>2. ' + L('लोकेशन', 'Location') + ' <span class="req">*</span></label><div id="ciLoc" class="small muted">' + L('लोकेशन ली जा रही है…', 'Getting location…') + '</div><button class="btn ghost sm" id="ciRetry" style="margin-top:6px">↻ ' + L('दोबारा लोकेशन लें', 'Retry location') + '</button>' +
    '<button class="btn teal block" id="ciSave" style="margin-top:16px">✓ ' + L('Check-in दर्ज करें', 'Record check-in') + '</button></div>');
  function locate() {
    $('#ciLoc').textContent = L('लोकेशन ली जा रही है…', 'Getting location…');
    getLocation().then(function (g) {
      c.tries++; c.loc = g;
      $('#ciLoc').innerHTML = g.error ? '<span style="color:var(--red)">' + (g.error === 'denied' ? L('लोकेशन की अनुमति नहीं दी गई – फ़ोन की सेटिंग में Location चालू करें।', 'Location permission denied – enable Location in phone settings.') : L('लोकेशन नहीं मिली – खुली जगह में दोबारा प्रयास करें।', 'Location not found – retry in an open area.')) + '</span>'
        : '✓ ' + g.lat + ', ' + g.lng + ' (±' + g.acc + ' m)';
    });
  }
  locate();
  $('#ciRetry').onclick = locate;
  $('#ciShot').onclick = function () { $('#ciCam').click(); };
  $('#ciCam').onchange = function () {
    var f = this.files[0]; if (!f) return;
    compressImage(f, 640, 0.6).then(function (d) { c.selfie = d; $('#ciPrev').innerHTML = '<img class="photo-prev" src="' + d + '">'; });
  };
  $('#ciSave').onclick = function () {
    if (!c.selfie) return toast(L('सेल्फ़ी लें', 'Take a selfie'));
    if (!c.loc || c.loc.error) {
      if (c.tries < 2) return toast(L('लोकेशन आवश्यक है – दोबारा प्रयास करें', 'Location required – please retry'));
    }
    var now = new Date();
    var rec = { id: c.id, type: 'checkin', udise: c.udise, date: c.date, time: pad(now.getHours()) + ':' + pad(now.getMinutes()), lat: c.loc && c.loc.lat || '', lng: c.loc && c.loc.lng || '', acc: c.loc && c.loc.acc || '', locError: c.loc && c.loc.error || '', selfie: c.selfie, created: now.toISOString(), sync: 'pending' };
    S.checkins.push(rec);
    DB.put('checkins', rec).then(function () { return enqueue({ kind: 'record', ref: { store: 'checkins', id: rec.id } }); })
      .then(function () { toast(L('Check-in दर्ज ✓', 'Checked in ✓')); route('#form/session'); });
  };
}

/* ================= shared pieces ================= */
function attendanceBlock(sec, absent, date) {
  var list = rosterOn(sec, date || today()).filter(function (s) { return s.active !== false || (s.leftOn && s.leftOn >= date); }).sort(byRoll);
  var ab = {}; (absent || []).forEach(function (id) { ab[id] = 1; });
  return '<label>' + L('छात्र उपस्थिति', 'Student attendance') + ' <span class="req">*</span></label>' +
    '<p class="tiny muted">' + L('सभी उपस्थित मान लिए गए हैं – अनुपस्थित छात्र पर टैप करें।', 'All are marked present – tap the absent students.') + '</p>' +
    '<div class="row wrap" style="margin-bottom:6px"><span id="attCount" class="pill-num"></span><span class="grow"></span><button type="button" class="btn ghost sm" id="attAllP">' + L('सभी उपस्थित', 'All present') + '</button><button type="button" class="btn ghost sm" id="attAllA">' + L('सभी अनुपस्थित', 'All absent') + '</button></div>' +
    '<div class="att" id="attGrid">' + list.map(function (s) { return '<button type="button" data-sid="' + s.id + '" class="' + (ab[s.id] ? 'ab' : '') + '"><b>' + esc(s.roll) + '</b><small>' + esc(s.name) + '</small></button>'; }).join('') + '</div>';
}
function bindAttendance(f, onChange) {
  function count() { var n = $$('#attGrid button').length, a = $$('#attGrid button.ab').length; $('#attCount').textContent = L('उपस्थित ', 'Present ') + (n - a) + '/' + n; f.enrolled = n; f.present = n - a; f.absent = $$('#attGrid button.ab').map(function (b) { return b.dataset.sid; }); if (onChange) onChange(); }
  $$('#attGrid button').forEach(function (b) { b.onclick = function () { b.classList.toggle('ab'); count(); }; });
  $('#attAllP').onclick = function () { $$('#attGrid button').forEach(function (b) { b.classList.remove('ab'); }); count(); };
  $('#attAllA').onclick = function () { $$('#attGrid button').forEach(function (b) { b.classList.add('ab'); }); count(); };
  count();
}
function photoBlock(f, required, label) {
  return '<label>' + esc(label || L('फ़ोटो', 'Photo')) + (required ? ' <span class="req">*</span>' : ' (' + L('वैकल्पिक', 'optional') + ')') + '</label>' +
    '<input type="file" id="phCam" accept="image/*" capture="environment" class="hidden"><button type="button" class="btn ghost block" id="phShot">📷 ' + (f.photo ? L('फ़ोटो बदलें', 'Change photo') : L('फ़ोटो लें', 'Take photo')) + '</button>' +
    '<div id="phPrev">' + (f.photo ? '<img class="photo-prev" src="' + esc(f.photo) + '" onerror="this.remove()">' : '') + '</div>';
}
function bindPhoto(f) {
  $('#phShot').onclick = function () { $('#phCam').click(); };
  $('#phCam').onchange = function () { var file = this.files[0]; if (!file) return; compressImage(file, 1024, 0.6).then(function (d) { f.photo = d; $('#phPrev').innerHTML = '<img class="photo-prev" src="' + d + '">'; $('#phShot').textContent = '📷 ' + L('फ़ोटो बदलें', 'Change photo'); }); };
}
function formActions(f) {
  return '<div class="btns fab-row"><button class="btn ghost" id="fDraft">💾 ' + L('ड्राफ्ट सहेजें', 'Save draft') + '</button><button class="btn teal" id="fSubmit">✓ ' + L('सबमिट करें', 'Submit') + '</button></div>' +
    '<p class="tiny muted center">' + L('सबमिट के बाद फॉर्म सिर्फ़ देखा जा सकेगा; गलती होने पर उसे Void करके नई एंट्री करें।', 'After submit the form is view-only; if wrong, void it and make a new entry.') + '</p>';
}
function loadForm(id) { return S.forms.filter(function (x) { return x.id === id; })[0]; }
function stampSec(f, sec) { f.udise = S.profile.udise; f.secId = sec.id; f.jr = sec.jr; f.jrName = sec.jrName; f.cls = sec.cls; f.sec = sec.sec; }
function lateFlag(f) { var d = new Date(); return f.date < today() || d.getHours() >= CFG.LATE_HOUR; }
function finishSubmit(f, warnings) {
  f.warnings = warnings || []; f.late = lateFlag(f); f.created = f.created || new Date().toISOString();
  return submitForm(f).then(function () { toast(L('सबमिट हुआ ✓', 'Submitted ✓')); route('#view/' + f.id); });
}
function saveDraft(f) { f.created = f.created || new Date().toISOString(); f.status = 'draft'; f.sync = 'none'; return saveForm(f).then(function () { toast(L('ड्राफ्ट सहेजा ✓', 'Draft saved ✓')); route('#forms'); }); }
function showErrors(errs) { return alertBox(L('कृपया सुधारें', 'Please fix'), '<div class="alert err">' + errs.map(esc).join('<br>') + '</div>'); }

/* ================= DAILY SESSION ================= */
function viewSessionForm(id) {
  if (!isSetupDone()) return route('#new');
  var f = id ? loadForm(id) : null;
  if (f && f.status !== 'draft') return route('#view/' + f.id);
  if (!f) {
    var first = S.sections.filter(function (s) { return s.active !== false; })[0];
    f = { id: newId('SES'), type: 'session', status: 'draft', date: today(), secId: first.id, held: true, periods: 1, mpp: first.mpp, stype: 'Theory', los: [], loStatus: {}, ticks: [], absent: [], equip: [], remarks: '' };
  }
  f = JSON.parse(JSON.stringify(f));
  var pick = {}; // part/unit choices per LO slot
  f.los.forEach(function (lid, i) { var sec = findSec(f.secId), lo = loById(sec, lid); if (lo) pick[i] = { p: lo.p, u: lo.u }; });
  var loSlots = Math.max(1, f.los.length);

  function draw() {
    var sec = findSec(f.secId);
    var tab = loTable(sec, f.id), units = {};
    losOf(sec).forEach(function (lo) { var k = lo.p + '|' + lo.u; if (!units[k]) units[k] = { p: lo.p, u: lo.u, name: lo.un, los: [] }; units[k].los.push(lo); });
    var mark = function (lo) { var st = tab.map[lo.id].state; return st === 'verified' ? '✓ ' : st === 'claimed' ? '◉ ' : st === 'started' ? '◐ ' : '○ '; };
    var html = '<h1>' + L('दैनिक सत्र', 'Daily session') + '</h1><div class="card">' +
      '<div class="grid2"><div><label>' + L('तारीख', 'Date') + ' <span class="req">*</span></label><input type="date" id="sDate" min="' + minDate() + '" max="' + today() + '" value="' + f.date + '"></div>' +
      '<div><label>' + L('सत्र हुआ?', 'Session held?') + '</label><div class="seg" id="sHeld"><button type="button" data-v="1" class="' + (f.held ? 'on' : '') + '">' + L('हाँ', 'Yes') + '</button><button type="button" data-v="0" class="' + (!f.held ? 'on' : '') + '">' + L('नहीं', 'No') + '</button></div></div></div>' +
      '<label>' + L('कक्षा-सेक्शन', 'Class-section') + ' <span class="req">*</span></label><select id="sSec">' + secOptions(f.secId) + '</select>';
    if (!f.held) {
      html += '<label>' + L('सत्र न होने का कारण', 'Reason not held') + ' <span class="req">*</span></label><select id="sReason"><option value="">—</option>' + NOT_HELD.map(function (r) { return opt(r[0], LL(r[1]), f.reason); }).join('') + '</select>' +
        '<div id="sROther" class="' + (f.reason === 'Other' ? '' : 'hidden') + '"><label>' + L('अन्य कारण लिखें', 'Write other reason') + '</label><input id="sReasonTxt" maxlength="100" value="' + esc(f.reasonOther || '') + '"></div>';
    } else {
      html += '<div class="grid3"><div><label>' + L('पीरियड', 'Periods') + ' <span class="req">*</span></label><input type="number" id="sPer" min="1" max="' + sec.ppw + '" inputmode="numeric" value="' + f.periods + '"></div>' +
        '<div><label>' + L('मिनट/पीरियड', 'Min/period') + '</label><input type="number" id="sMpp" min="20" max="90" inputmode="numeric" value="' + (f.mpp || sec.mpp) + '"></div>' +
        '<div><label>' + L('घंटे', 'Hours') + '</label><input id="sHrs" disabled value="' + r1(num(f.periods) * num(f.mpp || sec.mpp) / 60) + '"></div></div>' +
        '<label>' + L('सत्र का प्रकार', 'Session type') + ' <span class="req">*</span></label><div class="seg" id="sType">' + SESSION_TYPES.map(function (t) { return '<button type="button" data-v="' + t[0] + '" class="' + (f.stype === t[0] ? 'on' : '') + '">' + (LANG === 'hi' ? t[1].split(' (')[0] : t[0]) + '</button>'; }).join('') + '</div>';
      for (var i = 0; i < loSlots; i++) {
        var pk = pick[i] || {}, lid = f.los[i], lo = lid ? loById(sec, lid) : null;
        html += '<div class="card tight" style="background:var(--pearl);margin-top:12px"><div class="row between"><b>' + L('पढ़ाया गया LO ', 'LO taught ') + (i + 1) + '</b>' + (i > 0 ? '<button type="button" class="btn ghost sm" data-rmlo="' + i + '">✕</button>' : '') + '</div>' +
          '<label>' + L('भाग', 'Part') + '</label><div class="seg" data-part="' + i + '"><button type="button" data-v="A" class="' + (pk.p === 'A' ? 'on' : '') + '">A · ' + L('रोज़गार कौशल', 'Employability') + '</button><button type="button" data-v="B" class="' + (pk.p === 'B' ? 'on' : '') + '">B · ' + L('व्यावसायिक कौशल', 'Vocational') + '</button></div>' +
          (pk.p ? '<label>' + L('इकाई (Unit)', 'Unit') + '</label><select data-unit="' + i + '"><option value="">—</option>' + Object.keys(units).filter(function (k) { return units[k].p === pk.p; }).map(function (k) { var un = units[k]; return opt(un.u, 'Unit ' + un.u + ': ' + un.name, pk.u); }).join('') + '</select>' : '') +
          (pk.p && pk.u ? '<label>' + L('लर्निंग आउटकम (LO)', 'Learning outcome (LO)') + '</label><select data-lo="' + i + '"><option value="">—</option>' + units[pk.p + '|' + pk.u].los.map(function (x) { return opt(x.id, mark(x) + 'LO' + x.n + ': ' + (LANG === 'hi' && x.h ? x.h : x.s) + ' (' + x.ph + 'h)', lid); }).join('') + '</select>' : '');
        if (lo) {
          var x = tab.map[lo.id];
          html += '<p class="tiny muted">' + esc(lo.s) + '<br>' + L('अब तक: ', 'So far: ') + r1(x.A) + '/' + lo.ph + ' h · ' + stateLabel(x.state) + '</p>';
          if (lo.tt.length) html += '<b class="small">' + L('सैद्धांतिक टॉपिक', 'Theory topics') + '</b>' + lo.tt.map(function (t, j) { var k = lo.id + '|t|' + j; return '<label class="tick"><input type="checkbox" data-tick="' + k + '"' + (f.ticks.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(t) + (x.ticks[k] ? ' <span class="badge verified">✓</span>' : '') + '</label>'; }).join('');
          if (lo.pa.length) html += '<b class="small">' + L('प्रायोगिक गतिविधियाँ', 'Practical activities') + '</b>' + lo.pa.map(function (t, j) { var k = lo.id + '|p|' + j; return '<label class="tick"><input type="checkbox" data-tick="' + k + '"' + (f.ticks.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(t) + (x.ticks[k] ? ' <span class="badge verified">✓</span>' : '') + '</label>'; }).join('');
          html += '<label>' + L('आज के बाद इस LO की स्थिति', 'LO status after today') + ' <span class="req">*</span></label><div class="seg" data-lostat="' + lo.id + '">' + [['Started', 'शुरू|Started'], ['Continuing', 'जारी|Continuing'], ['Completed', 'पूर्ण|Completed']].map(function (s) { return '<button type="button" data-v="' + s[0] + '" class="' + (f.loStatus[lo.id] === s[0] ? 'on' : '') + '">' + LL(s[1]) + '</button>'; }).join('') + '</div>';
        }
        html += '</div>';
      }
      if (loSlots < 2) html += '<button type="button" class="btn ghost sm" id="sAddLo" style="margin-top:8px">+ ' + L('दूसरा LO जोड़ें', 'Add second LO') + '</button>';
      html += attendanceBlock(sec, f.absent, f.date) + photoBlock(f, f.stype === 'Practical' || f.stype === 'Mixed', L('प्रायोगिक कार्य की फ़ोटो', 'Practical work photo'));
      var eq = equipmentFor(sec.jr).filter(function (e) { return e.status === 'available'; });
      if (eq.length) html += '<label>' + L('प्रयुक्त उपकरण', 'Equipment used') + '</label><div class="chips">' + eq.map(function (e) { return '<button type="button" class="chip' + (f.equip.indexOf(e.item) >= 0 ? ' on' : '') + '" data-eqp="' + esc(e.item) + '">' + esc(e.item) + '</button>'; }).join('') + '</div>';
    }
    html += '<label>' + L('टिप्पणी', 'Remarks') + '</label><textarea id="sRem" maxlength="200">' + esc(f.remarks) + '</textarea>' + formActions(f) + '</div>';
    render(html);
    bind(sec);
  }
  function collect() {
    f.date = $('#sDate').value; f.remarks = $('#sRem').value.trim();
    if (!f.held) { f.reason = $('#sReason').value; var o = $('#sReasonTxt'); f.reasonOther = o ? o.value.trim() : ''; f.hours = 0; return; }
    var sec = findSec(f.secId);
    f.periods = num($('#sPer').value); f.mpp = num($('#sMpp').value, sec.mpp); f.hours = r1(f.periods * f.mpp / 60);
    f.ticks = $$('[data-tick]').filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.tick; });
    f.equip = $$('[data-eqp].on').map(function (b) { return b.dataset.eqp; });
  }
  function bind(sec) {
    $('#sDate').onchange = function () { collect(); draw(); };
    $$('#sHeld button').forEach(function (b) { b.onclick = function () { collect(); f.held = b.dataset.v === '1'; draw(); }; });
    $('#sSec').onchange = function () { collect(); f.secId = this.value; var s = findSec(f.secId); f.mpp = s.mpp; f.los = []; f.loStatus = {}; f.ticks = []; f.absent = []; f.equip = []; pick = {}; loSlots = 1; draw(); };
    var rs = $('#sReason'); if (rs) rs.onchange = function () { $('#sROther').classList.toggle('hidden', this.value !== 'Other'); };
    if (!f.held) return bindCommon();
    $('#sPer').oninput = $('#sMpp').oninput = function () { $('#sHrs').value = r1(num($('#sPer').value) * num($('#sMpp').value) / 60); };
    $$('#sType button').forEach(function (b) { b.onclick = function () { collect(); f.stype = b.dataset.v; draw(); }; });
    $$('[data-part]').forEach(function (g) { $$('button', g).forEach(function (b) { b.onclick = function () { collect(); var i = +g.dataset.part; pick[i] = { p: b.dataset.v }; dropLo(i); draw(); }; }); });
    $$('[data-unit]').forEach(function (s) { s.onchange = function () { collect(); var i = +s.dataset.unit; pick[i].u = Number(s.value) || null; dropLo(i); draw(); }; });
    $$('[data-lo]').forEach(function (s) {
      s.onchange = function () {
        collect(); var i = +s.dataset.lo, v = s.value;
        if (v && f.los.some(function (x, j) { return x === v && j !== i; })) { toast(L('यह LO पहले से चुना है', 'This LO is already selected')); return draw(); }
        dropLo(i); if (v) { f.los[i] = v; var st = loTable(sec, f.id).map[v]; f.loStatus[v] = st && st.n ? 'Continuing' : 'Started'; } draw();
      };
    });
    $$('[data-lostat]').forEach(function (g) { $$('button', g).forEach(function (b) { b.onclick = function () { $$('button', g).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); f.loStatus[g.dataset.lostat] = b.dataset.v; }; }); });
    var add = $('#sAddLo'); if (add) add.onclick = function () { collect(); loSlots = 2; draw(); };
    $$('[data-rmlo]').forEach(function (b) { b.onclick = function () { collect(); dropLo(1); delete pick[1]; loSlots = 1; draw(); }; });
    $$('[data-eqp]').forEach(function (b) { b.onclick = function () { b.classList.toggle('on'); }; });
    bindAttendance(f); bindPhoto(f); bindCommon();
  }
  function dropLo(i) { var old = f.los[i]; if (old) { delete f.loStatus[old]; f.ticks = f.ticks.filter(function (t) { return t.indexOf(old + '|') !== 0; }); } f.los.splice(i, 1); f.los = f.los.filter(Boolean); }
  function bindCommon() {
    $('#fDraft').onclick = function () { collect(); stampSec(f, findSec(f.secId)); saveDraft(f); };
    $('#fSubmit').onclick = function () { collect(); var sec = findSec(f.secId); stampSec(f, sec); validateSession(f, sec); };
  }
  draw();
}

function validateSession(f, sec) {
  var e = [], w = [];
  if (!f.date || f.date > today() || f.date < minDate()) e.push(L('तारीख आज या पिछले ' + CFG.BACKDATE_DAYS + ' दिनों की ही हो सकती है (V1)', 'Date must be today or within the last ' + CFG.BACKDATE_DAYS + ' days (V1)'));
  var dup = S.forms.filter(function (x) { return x.type === 'session' && x.status === 'submitted' && x.secId === f.secId && x.date === f.date && x.id !== f.id; })[0];
  if (dup) e.push(L('इस सेक्शन की इस तारीख की एंट्री पहले से है (V4)', 'An entry for this section and date already exists (V4)'));
  if (f.date === today() && !checkinToday()) e.push(L('पहले आज का Check-in (Selfie + लोकेशन) करें', 'First do today\'s check-in (selfie + location)'));
  if (!f.held) {
    if (!f.reason) e.push(L('कारण चुनें', 'Select reason'));
    if (f.reason === 'Other' && !f.reasonOther) e.push(L('अन्य कारण लिखें', 'Write the other reason'));
  } else {
    var maxH = sec.ppw * (f.mpp || sec.mpp) / 60;
    if (!(f.periods >= 1)) e.push(L('पीरियड संख्या भरें', 'Enter periods'));
    if (f.periods > sec.ppw || f.hours > maxH) e.push(L('घंटे स्कूल प्रोफ़ाइल से अधिक हैं (V5)', 'Hours exceed school profile (V5)'));
    if (!(f.present >= 1)) e.push(L('कम से कम 1 छात्र उपस्थित होना चाहिए (V6)', 'At least 1 student must be present (V6)'));
    if (!f.los.length) e.push(L('पढ़ाया गया LO चुनें (V7)', 'Select the LO taught (V7)'));
    var tab = loTable(sec, f.id);
    f.los.forEach(function (id) {
      var x = tab.map[id]; if (!x) return;
      if (x.verified && f.stype !== 'Revision') e.push(loName(x.lo) + ': ' + L('LO पूर्ण है – सत्र प्रकार "पुनरावृत्ति" चुनें (V9)', 'LO complete – choose "Revision" (V9)'));
      if (!f.ticks.some(function (t) { return t.indexOf(id + '|') === 0; })) e.push(loName(x.lo).slice(0, 40) + '…: ' + L('कम से कम 1 टॉपिक/गतिविधि टिक करें (V10)', 'tick at least 1 topic/activity (V10)'));
      if (!f.loStatus[id]) e.push(L('LO की स्थिति चुनें', 'Select LO status'));
    });
    if ((f.stype === 'Practical' || f.stype === 'Mixed') && !f.photo) e.push(L('प्रायोगिक सत्र के लिए फ़ोटो आवश्यक (V11)', 'Photo required for a practical session (V11)'));
    if (f.present > f.enrolled) e.push('V13');
    // soft warnings
    var after = loTable(sec, f.id, Object.assign({}, f, { status: 'submitted' }));
    f.los.forEach(function (id) {
      var x = after.map[id]; if (!x) return;
      if (f.loStatus[id] === 'Completed' && x.A < 0.5 * x.lo.ph) w.push('W1 ' + L('LO जल्दी पूर्ण दिखाया – पुष्टि करें', 'LO completed quickly – confirm') + ' (' + r1(x.A) + '/' + x.lo.ph + ' h)');
      var earlier = after.order.filter(function (oid) { var y = after.map[oid]; return y.lo.p === x.lo.p && y.lo.u < x.lo.u && y.n === 0; });
      if (earlier.length && tab.map[id].n === 0) w.push('W2 ' + L('पिछली इकाई अभी शुरू नहीं हुई', 'Earlier unit not started'));
      if (x.lo.pr && f.stype === 'Theory' && x.theoryStreak >= 3 && !x.prac) w.push('W4 ' + L('प्रायोगिक भाग बाकी है (3 बार सिर्फ़ Theory)', 'Practical part pending (3 theory-only sessions)'));
    });
    if (f.enrolled && f.present < 0.5 * f.enrolled) w.push('W3 ' + L('आज उपस्थिति 50% से कम', 'Attendance below 50% today'));
  }
  if (lateFlag(f)) w.push('W7 ' + L('देर से एंट्री के रूप में दर्ज होगी', 'Will be recorded as a late entry'));
  if (e.length) return showErrors(e);
  var w2 = w.filter(function (x, i) { return w.indexOf(x) === i; });
  if (!w2.length) return finishSubmit(f, []);
  confirmBox(L('पुष्टि करें', 'Please confirm'), '<div class="alert">' + w2.map(esc).join('<br>') + '</div><p class="small">' + L('फिर भी सबमिट करें?', 'Submit anyway?') + '</p>', L('हाँ, सबमिट करें', 'Yes, submit'), 'teal').then(function (ok) { if (ok) finishSubmit(f, w2); });
}

/* ================= ACTIVITIES ================= */
function viewActivityForm(atype, id) {
  if (!isSetupDone()) return route('#new');
  var f = id ? loadForm(id) : null;
  if (f && f.status !== 'draft') return route('#view/' + f.id);
  if (!f) {
    var first = S.sections.filter(function (s) { return s.active !== false; })[0];
    f = { id: newId(atype.toUpperCase()), type: 'activity', atype: atype, status: 'draft', date: today(), secId: first.id, absent: [], perStudent: {}, remarks: '' };
    if (atype === 'visit') f.visitKind = 'Field visit';
  }
  f = JSON.parse(JSON.stringify(f)); atype = f.atype;
  var meta = ATYPES[atype];

  function draw() {
    var sec = findSec(f.secId), html = '<h1>' + meta[0] + ' ' + LL(meta[1]) + '</h1><div class="card">' +
      '<label>' + L('कक्षा-सेक्शन', 'Class-section') + ' <span class="req">*</span></label><select id="aSec">' + secOptions(f.secId) + '</select>';
    var ev = null;
    if (atype === 'event') {
      var evs = eventsOf(sec).filter(function (e) { return e.name !== 'Field visit' && !/^On-the-job/.test(e.name); }), st = sectionStats(sec);
      ev = evs.filter(function (e) { return e.id === f.eventId; })[0];
      html += '<label>' + L('गतिविधि', 'Event') + ' <span class="req">*</span></label><select id="aEv"><option value="">—</option>' + evs.map(function (e) { var d = st ? st.events.filter(function (x) { return x.e.id === e.id; })[0] : null; return opt(e.id, e.part.split(' – ')[0] + ' · ' + e.name + (e.max ? ' (' + L('अधिकतम अंक ', 'max ') + e.max + ')' : '') + (d ? ' [' + d.done + '/' + d.req + ']' : ''), f.eventId); }).join('') + '</select>';
      if (ev) html += '<p class="tiny muted">' + L('प्रमाण: ', 'Evidence: ') + esc(ev.ev) + (ev.hrs ? ' · ' + L('निर्धारित ', 'planned ') + ev.hrs + ' h' : '') + '</p>';
    }
    if (atype === 'visit') html += '<label>' + L('विज़िट का प्रकार', 'Visit type') + '</label><div class="seg" id="aKind">' + [['Field visit', 'फ़ील्ड विज़िट|Field visit'], ['Exposure visit', 'एक्सपोज़र विज़िट|Exposure visit']].map(function (k) { return '<button type="button" data-v="' + k[0] + '" class="' + (f.visitKind === k[0] ? 'on' : '') + '">' + LL(k[1]) + '</button>'; }).join('') + '</div>' +
      '<p class="tiny muted">' + L('इस सेक्शन में अब तक: ', 'Done so far in this section: ') + activitiesOf(sec, 'visit').filter(function (a) { return a.visitKind === f.visitKind && a.id !== f.id; }).length + (f.visitKind === 'Field visit' ? ' / 3' : '') + '</p>';
    if (atype === 'ojt') {
      html += '<label>' + L('संस्था / स्थान का नाम', 'Organisation / place') + ' <span class="req">*</span></label><input id="aPlace" maxlength="120" value="' + esc(f.place || '') + '">' +
        '<div class="grid2"><div><label>' + L('आरंभ तिथि', 'Start date') + ' <span class="req">*</span></label><input type="date" id="aDate" min="' + minDate(90) + '" max="' + today() + '" value="' + f.date + '"></div><div><label>' + L('समाप्ति तिथि', 'End date') + ' <span class="req">*</span></label><input type="date" id="aEnd" min="' + minDate(90) + '" max="' + today() + '" value="' + (f.endDate || today()) + '"></div></div>' +
        '<label>' + L('कुल OJT दिवस', 'Total OJT days') + ' <span class="req">*</span></label><input type="number" id="aDays" min="1" max="60" inputmode="numeric" value="' + (f.days || '') + '">';
    } else {
      html += '<div class="grid2"><div><label>' + L('तारीख', 'Date') + ' <span class="req">*</span></label><input type="date" id="aDate" min="' + minDate() + '" max="' + today() + '" value="' + f.date + '"></div>' +
        '<div><label>' + L('अवधि (घंटे)', 'Duration (hours)') + ' <span class="req">*</span></label><input type="number" id="aHrs" min="0.5" max="8" step="0.5" inputmode="decimal" value="' + (f.hours || (ev && ev.hrs) || '') + '"></div></div>';
    }
    if (atype === 'visit') html += '<label>' + L('स्थान / संस्था', 'Place / organisation') + ' <span class="req">*</span></label><input id="aPlace" maxlength="120" value="' + esc(f.place || '') + '">';
    if (atype === 'guest') {
      html += '<label>' + L('अतिथि वक्ता का नाम', 'Resource person name') + ' <span class="req">*</span></label><input id="aPerson" maxlength="80" value="' + esc(f.person || '') + '">' +
        '<label>' + L('पद / संस्था', 'Designation / organisation') + ' <span class="req">*</span></label><input id="aDesig" maxlength="120" value="' + esc(f.designation || '') + '">' +
        '<label>' + L('विषय', 'Topic') + ' <span class="req">*</span></label><input id="aTopic" maxlength="150" value="' + esc(f.topic || '') + '">' +
        '<label>' + L('संबंधित LO (वैकल्पिक)', 'Related LO (optional)') + '</label><select id="aLo"><option value="">—</option>' + losOf(sec).map(function (lo) { return opt(lo.id, lo.p + '-U' + lo.u + '-LO' + lo.n + ': ' + (LANG === 'hi' && lo.h ? lo.h : lo.s), f.loId); }).join('') + '</select>';
    }
    if (atype === 'event' && ev && /^Project title/.test(ev.ev)) html += '<label>' + L('प्रोजेक्ट का शीर्षक', 'Project title') + ' <span class="req">*</span></label><input id="aTopic" maxlength="150" value="' + esc(f.topic || '') + '">';
    // students
    var mode = atype === 'ojt' ? 'days' : (ev ? (/Marks|CCE/.test(ev.ev) ? 'marks' : /Portfolio/.test(ev.ev) ? 'yn' : '') : '');
    if (atype === 'ojt') {
      var list = activeStudents(sec);
      html += '<label>' + L('प्रत्येक छात्र के उपस्थित दिवस', 'Days attended per student') + ' <span class="req">*</span></label><button type="button" class="btn ghost sm" id="aFill">' + L('सभी को कुल दिवस भरें', 'Fill total days for all') + '</button><table class="tbl" style="margin-top:6px">' +
        list.map(function (s) { return '<tr><td>' + esc(s.roll) + '</td><td>' + esc(s.name) + '</td><td style="width:90px"><input type="number" min="0" max="60" inputmode="numeric" data-ps="' + s.id + '" value="' + esc(f.perStudent[s.id] !== undefined ? f.perStudent[s.id] : '') + '"></td></tr>'; }).join('') + '</table>';
    } else {
      html += attendanceBlock(sec, f.absent, f.date);
      if (mode) {
        var lst = rosterOn(sec, f.date).sort(byRoll);
        html += '<label>' + (mode === 'yn' ? L('पोर्टफोलियो जाँचा गया (उपस्थित छात्र)', 'Portfolio checked (present students)') : L('अंक (उपस्थित छात्र)', 'Marks (present students)') + (ev.max ? ' / ' + ev.max : '')) + '</label><table class="tbl">' +
          lst.map(function (s) { return '<tr data-psrow="' + s.id + '"><td>' + esc(s.roll) + '</td><td>' + esc(s.name) + '</td><td style="width:90px">' + (mode === 'yn' ? '<input type="checkbox" style="width:22px;min-height:22px" data-ps="' + s.id + '"' + (f.perStudent[s.id] === 'Y' ? ' checked' : '') + '>' : '<input type="number" min="0" max="' + (ev.max || 100) + '" step="0.5" inputmode="decimal" data-ps="' + s.id + '" value="' + esc(f.perStudent[s.id] !== undefined ? f.perStudent[s.id] : '') + '">') + '</td></tr>'; }).join('') + '</table>';
      }
    }
    var photoReq = atype === 'visit' || atype === 'ojt' || (ev && /photo/i.test(ev.ev));
    html += photoBlock(f, photoReq) + '<label>' + L('टिप्पणी', 'Remarks') + '</label><textarea id="aRem" maxlength="200">' + esc(f.remarks || '') + '</textarea>' + formActions(f) + '</div>';
    render(html);
    f._mode = mode; f._photoReq = photoReq; f._ev = ev;
    bind(sec);
  }
  function val(idq) { var el = $(idq); return el ? el.value.trim() : undefined; }
  function collect() {
    f.date = val('#aDate') || f.date; f.remarks = val('#aRem') || '';
    ['place:#aPlace', 'person:#aPerson', 'designation:#aDesig', 'topic:#aTopic', 'loId:#aLo', 'endDate:#aEnd'].forEach(function (p) { var k = p.split(':'); var v = val(k[1]); if (v !== undefined) f[k[0]] = v; });
    if ($('#aHrs')) f.hours = num($('#aHrs').value);
    if ($('#aDays')) { f.days = num($('#aDays').value); }
    var ps = {};
    $$('[data-ps]').forEach(function (i) { if (i.type === 'checkbox') { if (i.checked) ps[i.dataset.ps] = 'Y'; } else if (i.value !== '') ps[i.dataset.ps] = num(i.value); });
    f.perStudent = ps;
    if (f.atype === 'ojt') { var ids = Object.keys(ps); f.enrolled = activeStudents(findSec(f.secId)).length; f.present = ids.filter(function (k) { return ps[k] > 0; }).length; f.hours = 0; }
  }
  function bind(sec) {
    $('#aSec').onchange = function () { collect(); f.secId = this.value; f.absent = []; f.perStudent = {}; f.eventId = ''; draw(); };
    var e = $('#aEv'); if (e) e.onchange = function () { collect(); f.eventId = this.value; var ev = eventsOf(sec).filter(function (x) { return x.id === f.eventId; })[0]; f.eventName = ev ? ev.name : ''; f.hours = ev && ev.hrs || f.hours; f.perStudent = {}; draw(); };
    $$('#aKind button').forEach(function (b) { b.onclick = function () { collect(); f.visitKind = b.dataset.v; draw(); }; });
    var d = $('#aDate'); if (d && f.atype !== 'ojt') d.onchange = function () { collect(); draw(); };
    var fill = $('#aFill'); if (fill) fill.onclick = function () { var t = $('#aDays').value; if (!t) return toast(L('पहले कुल दिवस भरें', 'Enter total days first')); $$('[data-ps]').forEach(function (i) { i.value = t; }); };
    if ($('#attGrid')) bindAttendance(f, function () { var ab = {}; f.absent.forEach(function (id) { ab[id] = 1; }); $$('[data-psrow]').forEach(function (r) { r.style.opacity = ab[r.dataset.psrow] ? .35 : 1; }); });
    bindPhoto(f);
    $('#fDraft').onclick = function () { collect(); stampSec(f, findSec(f.secId)); saveDraft(clean(f)); };
    $('#fSubmit').onclick = function () { collect(); stampSec(f, findSec(f.secId)); validateActivity(f); };
  }
  draw();
}
function clean(f) { var c = Object.assign({}, f); delete c._mode; delete c._photoReq; delete c._ev; return c; }

function validateActivity(f) {
  var e = [], sec = findSec(f.secId), ev = f._ev;
  if (!f.date || f.date > today()) e.push(L('सही तारीख भरें', 'Enter a valid date'));
  if (f.atype !== 'ojt' && f.date < minDate()) e.push(L('तारीख आज या पिछले ' + CFG.BACKDATE_DAYS + ' दिनों की ही हो सकती है', 'Date must be today or within the last ' + CFG.BACKDATE_DAYS + ' days'));
  if (f.atype === 'event' && !f.eventId) e.push(L('गतिविधि चुनें', 'Select event'));
  if (f.atype === 'event' && ev && /^Project title/.test(ev.ev) && !f.topic) e.push(L('प्रोजेक्ट शीर्षक भरें', 'Enter project title'));
  if ((f.atype === 'visit' || f.atype === 'ojt') && !f.place) e.push(L('स्थान / संस्था भरें', 'Enter place / organisation'));
  if (f.atype === 'guest') { if (!f.person) e.push(L('वक्ता का नाम भरें', 'Enter resource person')); if (!f.designation) e.push(L('पद / संस्था भरें', 'Enter designation')); if (!f.topic) e.push(L('विषय भरें', 'Enter topic')); }
  if (f.atype !== 'ojt' && !(f.hours > 0)) e.push(L('अवधि (घंटे) भरें', 'Enter duration'));
  if (f.atype === 'ojt') {
    if (!f.endDate || f.endDate < f.date) e.push(L('समाप्ति तिथि आरंभ के बाद हो', 'End date must be after start'));
    if (!(f.days >= 1)) e.push(L('कुल OJT दिवस भरें', 'Enter total OJT days'));
    var over = Object.keys(f.perStudent).filter(function (k) { return f.perStudent[k] > f.days; });
    if (over.length) e.push(L('किसी छात्र के दिवस कुल दिवस से अधिक हैं', 'Some student days exceed total days'));
    if (!f.present) e.push(L('कम से कम 1 छात्र के दिवस भरें', 'Enter days for at least 1 student'));
  } else if (!(f.present >= 1)) e.push(L('कम से कम 1 छात्र उपस्थित होना चाहिए', 'At least 1 student must be present'));
  if (f._mode === 'marks') {
    var ab = {}; f.absent.forEach(function (id) { ab[id] = 1; });
    Object.keys(f.perStudent).forEach(function (k) { if (ab[k]) delete f.perStudent[k]; });
    if (ev.max && Object.keys(f.perStudent).some(function (k) { return f.perStudent[k] > ev.max; })) e.push(L('अंक अधिकतम अंक से अधिक नहीं हो सकते', 'Marks cannot exceed max marks'));
  }
  if (f._photoReq && !f.photo) e.push(L('फ़ोटो आवश्यक है', 'Photo is required'));
  if (e.length) return showErrors(e);
  if (f.atype === 'visit') f.visitNo = activitiesOf(sec, 'visit').filter(function (a) { return a.visitKind === f.visitKind; }).length + 1;
  finishSubmit(clean(f), lateFlag(f) ? ['W7 late entry'] : []);
}
