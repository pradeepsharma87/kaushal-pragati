/* Kaushal Pragati – activity forms v1.7: academic assessment / CCE, field visit (plan → done), guest lecture, OJT (plan → done)
 * Linked to curriculum UNITS (taught units pre-selected). Activity hours never add to LO progress – they only mark the unit. */
'use strict';

/* ---------- helpers ---------- */
function evKindOf(ev) {
  if (!ev) return '';
  if (/CCE/.test(ev.ev || '') || /Continuous/i.test(ev.name || '')) return 'cce';
  if (/Portfolio/i.test(ev.ev || '')) return 'yn';
  if (/^Project title/.test(ev.ev || '')) return 'project';
  if (/Marks/i.test(ev.ev || '')) return 'marks';
  return '';
}
function isYearEnd(ev) { return !!ev && evKindOf(ev) !== 'cce'; }
function assessEvents(sec) { return eventsOf(sec).filter(function (e) { return e.name !== 'Field visit' && !/^On-the-job/.test(e.name); }); }
function unitRows(sec) {
  var tab = loTable(sec);
  return kpUnits(tab).map(function (u) { return { key: u.part + '|' + u.u, part: u.part, u: u.u, name: u.name, taught: u.st.n < u.ids.length, pct: u.pct, ids: u.ids }; });
}
function unitLabelK(sec, key) { var u = unitRows(sec).filter(function (x) { return x.key === key; })[0]; var k = key.split('|'); return k[0] + '-' + k[1] + (u && u.name ? ' ' + u.name : ''); }
function covNow(sec) {
  var tab = loTable(sec), c = kpSectionCore(tab), n = tab.order.length;
  return { cov: c.P ? Math.round(c.C / c.P * 1000) / 10 : 0, v: n ? Math.round(c.cnt.v / n * 100) : 0, pr: c.prP ? Math.round(c.prU / c.prP * 100) : null };
}
function plansOf(sec, atype) { return S.forms.filter(function (f) { return f.type === 'activity' && f.status === 'submitted' && f.stage === 'plan' && (!sec || f.secId === sec.id) && (!atype || f.atype === atype); }); }
function workDays(a, b) { var n = 0; if (!a || !b || b < a) return 0; for (var d = a, g = 0; d <= b && g < 400; d = addDays(d, 1), g++) if (new Date(d + 'T00:00:00').getDay() !== 0) n++; return n; }
function hoursBetween(t1, t2) { if (!t1 || !t2) return 0; var a = t1.split(':'), b = t2.split(':'); var m = (+b[0] * 60 + +b[1]) - (+a[0] * 60 + +a[1]); return m > 0 ? Math.round(m / 60 * 10) / 10 : 0; }
function recentExperts() {
  var last = {}; S.forms.forEach(function (f) { if (f.atype === 'guest' && f.expertId && f.status !== 'void' && (!last[f.expertId] || f.date > last[f.expertId])) last[f.expertId] = f.date; });
  return districtExperts().sort(function (a, b) { return (last[b.id] || '') < (last[a.id] || '') ? -1 : (last[b.id] || '') > (last[a.id] || '') ? 1 : a.name.localeCompare(b.name); });
}
function recentOrgIds() { var last = {}; S.forms.forEach(function (f) { if (f.orgId && f.status !== 'void' && (!last[f.orgId] || f.date > last[f.orgId])) last[f.orgId] = f.date; }); return last; }
function unitActs(sec) { // unit key → markers from activities linked to it
  var m = {}; S.forms.forEach(function (f) { if (f.type !== 'activity' || f.status !== 'submitted' || f.stage === 'plan' || f.secId !== sec.id) return; (f.units || []).forEach(function (k) { (m[k] = m[k] || {})[f.atype] = 1; }); });
  return m;
}
function unitMarkers(sec, lo) { var m = unitActs(sec)[lo.p + '|' + lo.u] || {}; return (m.visit ? '<span class="tag">🚌 ' + L('विज़िट', 'Visit') + ' ✓</span>' : '') + (m.guest ? '<span class="tag">🎤 ' + L('गेस्ट लेक्चर', 'Guest lecture') + ' ✓</span>' : '') + (m.ojt ? '<span class="tag">🏭 OJT ✓</span>' : ''); }

/* ---------- form ---------- */
function viewActivityForm(atype, id) {
  if (!isSetupDone()) return route('#new');
  var f = id ? loadForm(id) : null;
  if (f && f.status !== 'draft' && !(f.status === 'submitted' && f.stage === 'plan')) return route('#view/' + f.id);
  if (!f) {
    var pre = S._newAct || {}; S._newAct = null;
    var first = (pre.secId && findSec(pre.secId)) || mySections()[0];
    f = { id: newId(atype.toUpperCase()), vt: S.user.uid, type: 'activity', atype: atype, status: 'draft', date: today(), secId: first.id, absent: [], perStudent: {}, remarks: '', eventId: pre.eventId || '' };
    if (atype === 'visit' || atype === 'ojt') f.stage = 'plan';
  }
  f = JSON.parse(JSON.stringify(f)); atype = f.atype;
  if (f.status === 'submitted' && f.stage === 'plan') { f.stage = 'done'; f.fromPlan = true; f.planDate = f.planDate || f.date; if (atype === 'visit' && f.date > today()) f.date = today(); }
  var meta = ATYPES[atype];
  var needOrg = atype === 'visit' || atype === 'ojt', needExp = atype === 'guest';
  if (needOrg && !districtOrgs().length) return masterPrompt('org', function () { viewActivityForm(atype, id); });
  if (needExp && !districtExperts().length) return masterPrompt('expert', function () { viewActivityForm(atype, id); });
  if (f.eventId) { var ev0 = assessEvents(findSec(f.secId)).filter(function (e) { return e.id === f.eventId; })[0]; if (ev0) { f.eventName = ev0.name; if (!f.hours) f.hours = ev0.hrs || ''; } }

  function stageSeg() {
    if (!needOrg) return '';
    if (f.fromPlan) return '<div class="alert info small">' + L('योजना से: ', 'From plan: ') + fmtDate(f.planDate) + (f.endDate && atype === 'ojt' ? ' → ' + fmtDate(f.endDate) : '') + ' · ' + L('अब "पूर्ण" विवरण भरें', 'now fill the "done" details') + '</div>';
    return '<div class="seg" id="aStage">' + [['plan', '① ' + L('योजना (पहले से)', 'Plan (in advance)')], ['done', '② ' + (atype === 'ojt' ? L('OJT पूर्ण हुई', 'OJT completed') : L('विज़िट हो चुकी', 'Visit done'))]].map(function (s) { return '<button type="button" data-v="' + s[0] + '" class="' + (f.stage === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div>' +
      '<p class="tiny muted">' + (f.stage === 'plan' ? L('योजना सबमिट करें – विज़िट/OJT के बाद डायरी से "पूर्ण करें" दबाकर बाकी भरें।', 'Submit the plan – after the visit/OJT tap "Complete" in the diary.') : L('पहले से योजना नहीं बनी थी तो सीधे यहाँ भरें।', 'If there was no plan, fill it here directly.')) + '</p>';
  }
  function unitBlock(sec, opt2) {
    var rows = unitRows(sec);
    if (f.units === undefined) f.units = rows.filter(function (u) { return u.taught && u.part === 'B'; }).map(function (u) { return u.key; });
    var bad = f.units.filter(function (k) { var u = rows.filter(function (x) { return x.key === k; })[0]; return u && !u.taught; });
    return '<label>' + L('किन इकाइयों से जुड़ा?', 'Linked to which units?') + (opt2 ? ' (' + L('वैकल्पिक', 'optional') + ')' : ' <span class="req">*</span>') + '</label>' +
      '<p class="tiny muted">' + L('पढ़ाई जा चुकी इकाइयाँ पहले से चुनी हैं (●)।', 'Units already taught are pre-selected (●).') + '</p>' +
      '<div class="chips" id="aUnits">' + rows.map(function (u) { return '<button type="button" class="chip' + (f.units.indexOf(u.key) >= 0 ? ' on' : '') + '" data-unit="' + u.key + '">' + (u.taught ? '● ' : '○ ') + esc(u.part + '-' + u.u + ' ' + (u.name || '')) + ' <span class="tiny">' + u.pct + '%</span></button>'; }).join('') + '</div>' +
      (bad.length ? '<div class="alert small">⚠ ' + L('ये इकाइयाँ अभी शुरू नहीं हुईं: ', 'These units have not started yet: ') + bad.map(function (k) { return esc(k.replace('|', '-')); }).join(', ') + '</div>' : '');
  }
  function geoLine() {
    if (atype !== 'visit' || f.stage !== 'done') return '';
    return '<div class="small" id="aGeo">' + (f.geo && f.geo.lat ? '📍 ' + L('लोकेशन दर्ज ✓', 'Location recorded ✓') + ' (±' + f.geo.acc + ' m)' : f.photo ? '<span style="color:var(--red)">📍 ' + L('लोकेशन नहीं मिली', 'No location') + '</span> <button type="button" class="btn ghost sm" id="aGeoTry">↻ ' + L('फिर कोशिश', 'Retry') + '</button>' : '<span class="tiny muted">' + L('फ़ोटो लेते समय लोकेशन (GPS) भी दर्ज होगी – लोकेशन चालू रखें।', 'Location (GPS) is recorded with the photo – keep location on.') + '</span>') + '</div>';
  }
  function marksTable(sec, mode, ev) {
    var lst = rosterOn(sec, f.date).sort(byRoll), ab = {}; (f.absent || []).forEach(function (x) { ab[x] = 1; });
    return '<label>' + (mode === 'yn' ? L('पोर्टफोलियो जाँचा गया', 'Portfolio checked') : L('अंक', 'Marks') + (ev.max ? ' (' + L('अधिकतम ', 'max ') + ev.max + ')' : '')) + ' <span class="req">*</span></label>' +
      '<p class="tiny muted">' + L('अनुपस्थित छात्र के आगे "अनु." दबाएँ।', 'Tap "Ab" for absent students.') + ' <span id="mkCnt"></span></p><table class="tbl mk">' +
      lst.map(function (s) { var v = f.perStudent[s.id]; return '<tr data-psrow="' + s.id + '" class="' + (ab[s.id] ? 'ab' : '') + '"><td>' + esc(s.roll) + '</td><td>' + esc(s.name) + '</td><td style="width:92px">' + (mode === 'yn' ? '<input type="checkbox" style="width:22px;min-height:22px" data-ps="' + s.id + '"' + (v === 'Y' ? ' checked' : '') + '>' : '<input type="number" min="0" max="' + (ev.max || 100) + '" step="0.5" inputmode="decimal" enterkeyhint="next" data-ps="' + s.id + '" value="' + esc(v !== undefined ? v : '') + '">') + '</td><td style="width:54px"><button type="button" class="btn ghost sm abbtn" data-ab="' + s.id + '">' + L('अनु.', 'Ab') + '</button></td></tr>'; }).join('') + '</table>';
  }

  function draw() {
    var sec = findSec(f.secId), html = '<h1>' + meta[0] + ' ' + LL(meta[1]) + '</h1><div class="card">' + stageSeg() +
      '<label>' + L('कक्षा-सेक्शन', 'Class-section') + ' <span class="req">*</span></label><select id="aSec"' + (f.fromPlan ? ' disabled' : '') + '>' + secOptions(f.secId) + '</select>';
    var ev = null, mode = '', plan = f.stage === 'plan';
    if (atype === 'event') {
      var evs = assessEvents(sec), st = sectionStats(sec);
      ev = evs.filter(function (e) { return e.id === f.eventId; })[0];
      html += '<label>' + L('आकलन / कार्यक्रम', 'Assessment / event') + ' <span class="req">*</span></label><select id="aEv"><option value="">—</option>' + evs.map(function (e) { var d = st ? st.events.filter(function (x) { return x.e.id === e.id; })[0] : null; return opt(e.id, e.part.split(' – ')[0] + ' · ' + e.name + (e.max ? ' (' + L('अधिकतम ', 'max ') + e.max + ')' : '') + (d ? ' [' + d.done + '/' + d.req + ']' : ''), f.eventId); }).join('') + '</select>';
      if (ev) {
        mode = evKindOf(ev) === 'yn' ? 'yn' : /Marks|CCE/.test(ev.ev) ? 'marks' : '';
        var dn = st ? (st.events.filter(function (x) { return x.e.id === ev.id; })[0] || {}) : {};
        if (isYearEnd(ev)) {
          var cv = covNow(sec), low = cv.cov < R('exam_min_coverage');
          html += '<div class="alert ' + (low ? '' : 'info') + ' small">📋 ' + L('साल में एक बार – पूरे पाठ्यक्रम (सभी इकाइयों) का आकलन।', 'Once a year – covers the whole course (all units).') + '<br>' + L('आज तक पाठ्यक्रम: ', 'Course covered so far: ') + '<b>' + cv.cov + '%</b> · ' + L('सत्यापित LO: ', 'Verified LOs: ') + cv.v + '%' + (cv.pr !== null ? ' · ' + L('प्रैक्टिकल घंटे: ', 'Practical hours: ') + cv.pr + '%' : '') +
            (low ? '<br>⚠ ' + L('पाठ्यक्रम ' + R('exam_min_coverage') + '% से कम पूरा है – डैशबोर्ड पर दिखेगा।', 'Less than ' + R('exam_min_coverage') + '% of the course is covered – this will show on the dashboard.') : '') + '</div>';
          if ((dn.done || 0) >= (dn.req || 1)) html += '<label>' + L('यह आकलन इस वर्ष हो चुका है – दोबारा क्यों?', 'Already done this year – why again?') + ' <span class="req">*</span></label><select id="aRe"><option value="">—</option>' + [['absent', 'अनुपस्थित छात्रों की पुनः परीक्षा|Re-test for absent students'], ['fail', 'असफल/कम अंक वालों की पुनः परीक्षा|Re-test for low scorers'], ['other', 'अन्य|Other']].map(function (r) { return opt(r[0], LL(r[1]), f.reexam); }).join('') + '</select>';
        } else html += unitBlock(sec);
        html += '<p class="tiny muted">' + L('प्रमाण: ', 'Evidence: ') + esc(ev.ev) + (ev.hrs ? ' · ' + L('निर्धारित ', 'planned ') + ev.hrs + ' h' : '') + '</p>';
      }
    }
    if (needOrg) {
      var last = recentOrgIds();
      html += orgPicker(f, sec, atype === 'ojt' ? 'OJT' : 'Visit').replace(/<option value="([^"]+)"([^>]*)>([^<]*)<\/option>/g, function (m0, v, a, t) { return '<option value="' + v + '"' + a + '>' + (last[v] ? '★ ' : '') + t + '</option>'; });
      if (atype === 'visit') html += '<p class="tiny muted">' + L('इस सेक्शन में अब तक विज़िट: ', 'Visits so far in this section: ') + activitiesOf(sec, 'visit').filter(function (a) { return a.id !== f.id; }).length + ' / ' + (sectionStats(sec) || { fv: { req: 3 } }).fv.req + '</p>';
    }
    if (needExp) {
      html += '<label>' + L('अतिथि वक्ता', 'Resource person') + ' <span class="req">*</span></label><div class="row" style="gap:6px"><select id="aExp" class="grow"><option value="">— ' + L('चुनें', 'Select') + ' —</option>' +
        recentExperts().map(function (x) { return opt(x.id, x.name + ' – ' + x.designation + (x.orgName ? ', ' + x.orgName : x.shop ? ', ' + x.shop : ''), f.expertId); }).join('') + '</select><button type="button" class="btn ghost sm" id="aExpAdd">+ ' + L('नया', 'New') + '</button></div>';
    }
    // dates / times
    if (atype === 'ojt') {
      var minS = plan ? addDays(today(), -R('ojt_backdate_days')) : minDate(R('ojt_backdate_days')), maxS = plan ? addDays(today(), 180) : today();
      html += '<div class="grid2"><div><label>' + L('आरंभ तिथि', 'Start date') + ' <span class="req">*</span></label><input type="date" id="aDate" min="' + minS + '" max="' + maxS + '" value="' + f.date + '"></div><div><label>' + L('समाप्ति तिथि', 'End date') + ' <span class="req">*</span></label><input type="date" id="aEnd" min="' + minS + '" max="' + maxS + '" value="' + (f.endDate || f.date) + '"></div></div>' +
        '<div class="grid2"><div><label>' + L('सुपरवाइज़र का नाम', 'Supervisor name') + ' <span class="req">*</span></label><input id="aSup" maxlength="60" value="' + esc(f.supName || '') + '"></div><div><label>' + L('सुपरवाइज़र मोबाइल', 'Supervisor mobile') + ' <span class="req">*</span></label><input id="aSupM" inputmode="numeric" maxlength="10" value="' + esc(f.supMobile || '') + '"></div></div>';
    } else if (atype === 'visit' && plan) {
      html += '<label>' + L('विज़िट की संभावित तारीख', 'Planned visit date') + ' <span class="req">*</span></label><input type="date" id="aDate" min="' + today() + '" max="' + addDays(today(), 120) + '" value="' + (f.date < today() ? today() : f.date) + '">';
    } else if (atype === 'visit') {
      html += '<label>' + L('विज़िट की तारीख', 'Visit date') + ' <span class="req">*</span></label><input type="date" id="aDate" min="' + minDate(R('activity_backdate_days')) + '" max="' + today() + '" value="' + f.date + '">' +
        '<div class="grid2"><div><label>' + L('स्कूल से निकले', 'Left school') + ' <span class="req">*</span></label><input type="time" id="aT1" value="' + esc(f.t1 || '') + '"></div><div><label>' + L('वापस आए', 'Returned') + ' <span class="req">*</span></label><input type="time" id="aT2" value="' + esc(f.t2 || '') + '"></div></div><p class="small" id="aHrsTxt">' + (f.hours ? L('अवधि: ', 'Duration: ') + f.hours + ' h' : '') + '</p>';
    } else {
      html += '<div class="grid2"><div><label>' + L('तारीख', 'Date') + ' <span class="req">*</span></label><input type="date" id="aDate" min="' + minDate(R('activity_backdate_days')) + '" max="' + today() + '" value="' + f.date + '"></div>' +
        '<div><label>' + L('अवधि (घंटे)', 'Duration (hours)') + ' <span class="req">*</span></label><input type="number" id="aHrs" min="0.5" max="8" step="0.5" inputmode="decimal" value="' + (f.hours || '') + '"></div></div>';
    }
    if (atype === 'visit' || atype === 'guest') html += unitBlock(sec);
    if (atype === 'ojt') html += unitBlock(sec, true);
    if (atype === 'guest') html += '<label>' + L('विषय', 'Topic') + ' <span class="req">*</span></label><input id="aTopic" maxlength="150" value="' + esc(f.topic || '') + '"><p class="tiny muted">' + L('खाली छोड़ें तो पहली चुनी इकाई का नाम भर जाएगा।', 'Left empty, the first selected unit name is used.') + '</p>';
    if (atype === 'event' && ev && evKindOf(ev) === 'project') html += '<label>' + L('प्रोजेक्ट का शीर्षक', 'Project title') + ' <span class="req">*</span></label><input id="aTopic" maxlength="150" value="' + esc(f.topic || '') + '">';
    if (atype === 'visit' && !plan) {
      var saw = [], seen = {};
      unitRows(sec).filter(function (u) { return (f.units || []).indexOf(u.key) >= 0; }).forEach(function (u) { u.ids.forEach(function (id) { var lo = loById(sec, id); (lo && lo.pa || []).forEach(function (t) { t = String(t).trim().slice(0, 70); if (t && !seen[t] && saw.length < 10) { seen[t] = 1; saw.push(t); } }); }); });
      if (saw.length) html += '<label>' + L('छात्रों ने क्या देखा / सीखा?', 'What did students see / learn?') + '</label>' + chipsHtml('saw', saw, f.saw || []);
    }
    if ((atype === 'visit' || atype === 'ojt') && !plan) html += '<label>' + L('क्या यह संस्था अगले साल भी जुड़ेगी?', 'Will this organisation join again next year?') + ' <span class="req">*</span></label><div class="seg" id="aAgain">' + AGAIN.map(function (r) { return '<button type="button" data-v="' + r[0] + '" class="' + (f.orgAgain === r[0] ? 'on' : '') + '">' + LL(r[1]) + '</button>'; }).join('') + '</div>';
    // students
    if (atype === 'ojt') {
      var list = activeStudents(sec);
      if (f.students === undefined) f.students = list.map(function (s) { return s.id; });
      if (plan) html += '<label>' + L('किन छात्रों को भेजा जाएगा?', 'Which students go?') + ' <span class="req">*</span> <span class="tiny muted">(' + f.students.length + '/' + list.length + ')</span></label><div class="att" id="ojtStu">' + list.map(function (s) { return '<button type="button" data-ost="' + s.id + '" class="' + (f.students.indexOf(s.id) >= 0 ? '' : 'ab') + '"><b>' + esc(s.roll) + '</b><small>' + esc(s.name) + '</small></button>'; }).join('') + '</div>';
      else {
        var wd = workDays(f.date, f.endDate || f.date); if (!f.days) f.days = wd;
        html += '<label>' + L('कुल OJT दिवस', 'Total OJT days') + ' <span class="req">*</span></label><input type="number" id="aDays" min="1" max="90" inputmode="numeric" value="' + (f.days || '') + '"><p class="tiny muted">' + L('तारीखों के हिसाब से (रविवार छोड़कर): ', 'From the dates (excluding Sundays): ') + wd + '</p>' +
          '<label>' + L('हर छात्र के उपस्थित दिवस', 'Days attended per student') + ' <span class="req">*</span></label><p class="tiny muted">' + L('भेजे गए छात्रों में कुल दिवस पहले से भरे हैं – सिर्फ़ कम वाले बदलें।', 'Total days are pre-filled for students sent – change only those with fewer days.') + '</p><table class="tbl">' +
          list.map(function (s) { var v = f.perStudent[s.id] !== undefined ? f.perStudent[s.id] : (f.students.indexOf(s.id) >= 0 ? f.days : ''); return '<tr><td>' + esc(s.roll) + '</td><td>' + esc(s.name) + '</td><td style="width:90px"><input type="number" min="0" max="90" inputmode="numeric" data-ps="' + s.id + '" value="' + esc(v) + '"></td></tr>'; }).join('') + '</table>' +
          '<label>' + L('सुपरवाइज़र की राय', 'Supervisor feedback') + ' <span class="req">*</span></label><div class="seg" id="aRate">' + [['good', 'अच्छा|Good'], ['ok', 'ठीक|OK'], ['improve', 'सुधार चाहिए|Needs improvement']].map(function (r) { return '<button type="button" data-v="' + r[0] + '" class="' + (f.rating === r[0] ? 'on' : '') + '">' + LL(r[1]) + '</button>'; }).join('') + '</div>';
      }
    } else if (!plan) {
      if (mode) html += marksTable(sec, mode, ev);
      else html += attendanceBlock(sec, f.absent, f.date);
    }
    var photoReq = !plan && (atype === 'visit' || atype === 'ojt' || atype === 'guest' || (ev && /photo/i.test(ev.ev)));
    if (!plan) html += photoBlock(f, photoReq, atype === 'ojt' ? L('प्रमाण-पत्र / उपस्थिति-पत्र की फ़ोटो', 'Photo of certificate / attendance sheet') : atype === 'guest' ? L('फ़ोटो (वक्ता और छात्र दिखें)', 'Photo (speaker and students visible)') : null) + geoLine();
    html += '<label>' + L('टिप्पणी', 'Remarks') + '</label><textarea id="aRem" maxlength="200">' + esc(f.remarks || '') + '</textarea>' + formActions(f) + '</div>';
    render(html);
    f._mode = mode; f._photoReq = photoReq; f._ev = ev;
    if (f.fromPlan) { var dl = $('#fDel'); if (dl) dl.remove(); var dr = $('#fDraft'); if (dr) dr.remove(); }
    bind(sec);
  }
  function val(q) { var el = $(q); return el ? el.value.trim() : undefined; }
  function collect() {
    f.date = val('#aDate') || f.date; f.remarks = val('#aRem') || '';
    ['topic:#aTopic', 'endDate:#aEnd', 'supName:#aSup', 'supMobile:#aSupM', 't1:#aT1', 't2:#aT2', 'reexam:#aRe'].forEach(function (p) { var k = p.split(':'); var v = val(k[1]); if (v !== undefined) f[k[0]] = v; });
    if ($('#aHrs')) f.hours = num($('#aHrs').value);
    if ($('#aT1')) f.hours = hoursBetween(f.t1, f.t2);
    var og = $('#aOrg'); if (og) { var o = S.orgs.filter(function (x) { return x.id === og.value; })[0]; f.orgId = o ? o.id : ''; f.place = o ? o.name : ''; }
    var ex = $('#aExp'); if (ex) { var e2 = S.experts.filter(function (x) { return x.id === ex.value; })[0]; f.expertId = e2 ? e2.id : ''; f.person = e2 ? e2.name : ''; f.designation = e2 ? (e2.designation + (e2.orgName ? ', ' + e2.orgName : e2.shop ? ', ' + e2.shop : '')) : ''; }
    if ($('#aUnits')) f.units = $$('#aUnits [data-unit].on').map(function (b) { return b.dataset.unit; });
    if ($('[data-chips="saw"]')) f.saw = chipVals(document, 'saw');
    if ($('#aDays')) f.days = num($('#aDays').value);
    if ($('#ojtStu')) f.students = $$('#ojtStu [data-ost]').filter(function (b) { return !b.classList.contains('ab'); }).map(function (b) { return b.dataset.ost; });
    if ($('.tbl.mk')) f.absent = $$('.tbl.mk tr.ab').map(function (r) { return r.dataset.psrow; });
    var ps = {};
    $$('[data-ps]').forEach(function (i) { if (i.type === 'checkbox') { if (i.checked) ps[i.dataset.ps] = 'Y'; } else if (i.value !== '') ps[i.dataset.ps] = num(i.value); });
    if ($$('[data-ps]').length) f.perStudent = ps;
    if ($('.tbl.mk')) { var sec = findSec(f.secId), all = rosterOn(sec, f.date); f.enrolled = all.length; f.present = all.length - f.absent.length; }
    if (f.atype === 'ojt' && f.stage === 'done') { var ids = Object.keys(ps); f.enrolled = activeStudents(findSec(f.secId)).length; f.present = ids.filter(function (k) { return ps[k] > 0; }).length; f.hours = 0; }
  }
  function markCount() { var c = $('#mkCnt'); if (!c) return; var n = $$('.tbl.mk tr').length, a = $$('.tbl.mk tr.ab').length; c.textContent = '· ' + L('उपस्थित ', 'Present ') + (n - a) + '/' + n; }
  function bind(sec) {
    $('#aSec').onchange = function () { collect(); f.secId = this.value; f.absent = []; f.perStudent = {}; f.eventId = ''; delete f.units; delete f.students; draw(); };
    $$('#aStage button').forEach(function (b) { b.onclick = function () { collect(); f.stage = b.dataset.v; if (f.stage === 'done' && f.date > today()) f.date = today(); draw(); }; });
    var e = $('#aEv'); if (e) e.onchange = function () { collect(); f.eventId = this.value; var ev = assessEvents(sec).filter(function (x) { return x.id === f.eventId; })[0]; f.eventName = ev ? ev.name : ''; f.hours = ev && ev.hrs || f.hours; f.perStudent = {}; f.absent = []; delete f.reexam; draw(); };
    var ao = $('#aOrgAdd'); if (ao) ao.onclick = function () { collect(); orgModal(null, function (o) { f.orgId = o.id; f.place = o.name; draw(); }); };
    var ae = $('#aExpAdd'); if (ae) ae.onclick = function () { collect(); expertModal(null, function (x) { f.expertId = x.id; draw(); }); };
    var d = $('#aDate'); if (d) d.onchange = function () { collect(); if (f.atype === 'ojt' && f.stage === 'done') f.days = 0; draw(); };
    var en = $('#aEnd'); if (en) en.onchange = function () { collect(); if (f.stage === 'done') f.days = 0; draw(); };
    $$('#aUnits [data-unit]').forEach(function (b) { b.onclick = function () { b.classList.toggle('on'); collect(); if (f.atype === 'visit' && f.stage === 'done') draw(); else { var rows = unitRows(sec), bad = f.units.filter(function (k) { var u = rows.filter(function (x) { return x.key === k; })[0]; return u && !u.taught; }); if (bad.length) toast(L('यह इकाई अभी शुरू नहीं हुई', 'This unit has not started yet')); } }; });
    $$('#ojtStu [data-ost]').forEach(function (b) { b.onclick = function () { b.classList.toggle('ab'); }; });
    $$('#aAgain button').forEach(function (b) { b.onclick = function () { f.orgAgain = b.dataset.v; $$('#aAgain button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    $$('#aRate button').forEach(function (b) { b.onclick = function () { f.rating = b.dataset.v; $$('#aRate button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    bindChips(document);
    ['#aT1', '#aT2'].forEach(function (q) { var t = $(q); if (t) t.onchange = function () { collect(); $('#aHrsTxt').textContent = f.hours ? L('अवधि: ', 'Duration: ') + f.hours + ' h' : ''; }; });
    $$('[data-ab]').forEach(function (b) { b.onclick = function () { var tr = b.closest('tr'); tr.classList.toggle('ab'); var inp = $('[data-ps]', tr); if (tr.classList.contains('ab') && inp) { if (inp.type === 'checkbox') inp.checked = false; else inp.value = ''; } markCount(); }; });
    $$('.tbl.mk input[type=number]').forEach(function (i, k, all) { i.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); var n = all.slice(k + 1).filter(function (x) { return !x.closest('tr').classList.contains('ab'); })[0]; if (n) n.focus(); } }; i.oninput = function () { var mx = num(i.max); if (num(i.value) > mx) { i.value = ''; toast(L('अधिकतम अंक ', 'Max marks ') + mx); } }; });
    markCount();
    if ($('#attGrid')) bindAttendance(f);
    if ($('#phCam')) {
      $('#phShot').onclick = function () { $('#phCam').click(); };
      $('#phCam').onchange = function () {
        var file = this.files[0]; if (!file) return;
        compressImage(file, 1024, 0.6).then(function (dd) {
          f.photo = dd; $('#phPrev').innerHTML = '<img class="photo-prev" src="' + dd + '">'; $('#phShot').textContent = '📷 ' + L('फ़ोटो बदलें', 'Change photo');
          if (f.atype === 'visit' && f.stage === 'done') takeGeo();
        });
      };
    }
    var gt = $('#aGeoTry'); if (gt) gt.onclick = takeGeo;
    $('#fDraft') && ($('#fDraft').onclick = function () { collect(); stampSec(f, findSec(f.secId)); saveDraft(clean(f)); }); bindDelete(f);
    $('#fSubmit').onclick = function () { collect(); stampSec(f, findSec(f.secId)); validateActivity(f); };
  }
  function takeGeo() {
    var g = $('#aGeo'); if (g) g.innerHTML = '📍 ' + L('लोकेशन ली जा रही है…', 'Getting location…');
    getLocation().then(function (r) {
      if (r.error) { f.geo = { error: r.error }; collect(); draw(); gpsHelp(r.error); return; }
      f.geo = { lat: r.lat, lng: r.lng, acc: r.acc, at: new Date().toISOString() }; collect(); draw();
    });
  }
  draw();
}
function clean(f) { var c = Object.assign({}, f); delete c._mode; delete c._photoReq; delete c._ev; return c; }

function validateActivity(f) {
  var e = [], w = [], sec = findSec(f.secId), ev = f._ev, plan = f.stage === 'plan';
  if (!f.date) e.push(L('सही तारीख भरें', 'Enter a valid date'));
  if (!plan && f.date > today()) e.push(L('तारीख आज के बाद की नहीं हो सकती', 'Date cannot be in the future'));
  if (f.atype !== 'ojt' && !plan && !f.fromPlan && f.date < minDate(R('activity_backdate_days'))) e.push(L('तारीख आज या पिछले ' + R('activity_backdate_days') + ' दिनों की ही हो सकती है', 'Date must be today or within the last ' + R('activity_backdate_days') + ' days'));
  if (f.atype === 'event') {
    if (!f.eventId) e.push(L('आकलन चुनें', 'Select the assessment'));
    if (ev && evKindOf(ev) === 'project' && !f.topic) e.push(L('प्रोजेक्ट शीर्षक भरें', 'Enter project title'));
    if (ev && isYearEnd(ev) && $('#aRe') && !f.reexam) e.push(L('दोबारा आकलन का कारण चुनें', 'Choose why it is repeated'));
    if (ev && !isYearEnd(ev) && !(f.units || []).length) e.push(L('कम से कम 1 इकाई चुनें', 'Select at least 1 unit'));
  }
  if (((f.atype === 'visit' && !plan) || f.atype === 'guest') && !(f.units || []).length) e.push(L('कम से कम 1 इकाई चुनें', 'Select at least 1 unit'));
  if ((f.atype === 'visit' || f.atype === 'ojt') && !f.orgId) e.push(L('संस्था चुनें (संस्था मास्टर से)', 'Select the organisation (from master)'));
  if (f.atype === 'guest') { if (!f.expertId) e.push(L('अतिथि वक्ता चुनें', 'Select the resource person')); if (!f.topic && (f.units || []).length) f.topic = unitLabelK(sec, f.units[0]); if (!f.topic) e.push(L('विषय भरें', 'Enter topic')); }
  if (f.atype === 'visit' && !plan) {
    if (!f.t1 || !f.t2 || !(f.hours > 0)) e.push(L('निकलने और लौटने का समय भरें (लौटना बाद में हो)', 'Enter leave and return time (return later than leave)'));
    else if (f.hours < 1 || f.hours > 8) w.push(L('विज़िट अवधि असामान्य: ', 'Unusual visit duration: ') + f.hours + ' h');
    if (R('visit_gps_required') && !(f.geo && f.geo.lat)) e.push(L('फ़ोटो के साथ लोकेशन (GPS) ज़रूरी है – लोकेशन चालू करके "फिर कोशिश" दबाएँ', 'Location (GPS) is required with the photo – turn location on and tap "Retry"'));
  }
  if (f.atype === 'guest' || f.atype === 'event') { if (!(f.hours > 0)) e.push(L('अवधि (घंटे) भरें', 'Enter duration')); }
  if (f.atype === 'guest' && f.hours > 0 && (f.hours < 0.5 || f.hours > 3)) w.push(L('गेस्ट लेक्चर अवधि असामान्य: ', 'Unusual guest lecture duration: ') + f.hours + ' h');
  if (f.atype === 'ojt') {
    if (!f.endDate || f.endDate < f.date) e.push(L('समाप्ति तिथि आरंभ के बाद हो', 'End date must be after start'));
    if (!f.supName || f.supName.length < 3) e.push(L('सुपरवाइज़र का नाम भरें', 'Enter supervisor name'));
    if (!/^[6-9]\d{9}$/.test(f.supMobile || '')) e.push(L('सुपरवाइज़र का सही 10 अंकों का मोबाइल भरें', 'Enter a valid 10-digit supervisor mobile'));
    if (plan) { if (!(f.students || []).length) e.push(L('कम से कम 1 छात्र चुनें', 'Select at least 1 student')); }
    else {
      if (f.endDate > today()) e.push(L('OJT पूरी होने के बाद ही "पूर्ण" भरें (समाप्ति तिथि आज या पहले)', 'Fill "completed" only after the OJT ends (end date today or earlier)'));
      if (!(f.days >= 1)) e.push(L('कुल OJT दिवस भरें', 'Enter total OJT days'));
      if (Object.keys(f.perStudent).some(function (k) { return f.perStudent[k] > f.days; })) e.push(L('किसी छात्र के दिवस कुल दिवस से अधिक हैं', 'Some student days exceed total days'));
      if (!f.present) e.push(L('कम से कम 1 छात्र के दिवस भरें', 'Enter days for at least 1 student'));
      if (!f.rating) e.push(L('सुपरवाइज़र की राय चुनें', 'Choose supervisor feedback'));
      var wdays = workDays(f.date, f.endDate); if (f.days > wdays) w.push(L('कुल दिवस तारीखों से ज़्यादा: ', 'Total days more than the dates allow: ') + f.days + '/' + wdays);
    }
  } else if (!plan && !(f.present >= 1)) e.push(L('कम से कम 1 छात्र उपस्थित होना चाहिए', 'At least 1 student must be present'));
  if (!plan && f._mode) {
    var ab = {}; (f.absent || []).forEach(function (id) { ab[id] = 1; });
    Object.keys(f.perStudent).forEach(function (k) { if (ab[k]) delete f.perStudent[k]; });
    var present = rosterOn(sec, f.date).filter(function (s) { return !ab[s.id]; });
    if (f._mode === 'marks') {
      if (present.some(function (s) { return f.perStudent[s.id] === undefined; })) e.push(L('सभी उपस्थित छात्रों के अंक भरें (अनुपस्थित हो तो "अनु." दबाएँ)', 'Enter marks for every present student (tap "Ab" if absent)'));
      if (ev.max && Object.keys(f.perStudent).some(function (k) { return f.perStudent[k] > ev.max || f.perStudent[k] < 0; })) e.push(L('अंक 0 से अधिकतम अंक के बीच हों', 'Marks must be between 0 and max'));
      var vals = Object.keys(f.perStudent).map(function (k) { return f.perStudent[k]; });
      if (vals.length >= 5 && vals.every(function (v) { return v === vals[0]; })) w.push(L('सभी छात्रों के अंक एक जैसे हैं (' + vals[0] + ') – कृपया जाँचें', 'All students have the same marks (' + vals[0] + ') – please check'));
    }
  }
  if (f._photoReq && !f.photo) e.push(L('फ़ोटो आवश्यक है', 'Photo is required'));
  if ((f.atype === 'visit' || f.atype === 'ojt') && !plan && !f.orgAgain) e.push(L('बताएँ – क्या संस्था अगले साल भी जुड़ेगी?', 'Say whether the organisation will join again next year'));
  if (e.length) return showErrors(e);
  if (f.atype === 'visit' && !plan) f.visitNo = activitiesOf(sec, 'visit').filter(function (a) { return a.id !== f.id; }).length + 1;
  if (f.atype === 'ojt') f.roster = (f.students && f.students.length ? f.students : activeStudents(sec).map(function (x) { return x.id; }));
  else if (!plan) f.roster = rosterOn(sec, f.date).map(function (x) { return x.id; });
  f.evKind = f.atype === 'event' && ev ? evKindOf(ev) : '';
  f.maxMarks = ev && ev.max ? ev.max : '';
  if (f.atype === 'event' && ev && isYearEnd(ev)) { f.yearEnd = true; f.units = unitRows(sec).map(function (u) { return u.key; }); f.cov = covNow(sec); if (f.cov.cov < R('exam_min_coverage')) w.push(L('पाठ्यक्रम ', 'Course ') + f.cov.cov + L('% पूरा होने पर आकलन', '% covered at assessment')); }
  else if (f.atype === 'event') delete f.yearEnd;
  if (f.atype === 'event' && ev && !isYearEnd(ev)) { var rows = unitRows(sec); f.untaught = f.units.filter(function (k) { var u = rows.filter(function (x) { return x.key === k; })[0]; return u && !u.taught; }); if (f.untaught.length) w.push(L('बिना पढ़ाई इकाई का आकलन: ', 'Assessment of untaught unit: ') + f.untaught.join(', ').replace(/\|/g, '-')); }
  if (lateFlag(f) && !plan && f.atype !== 'ojt') w.push('W7 late entry');
  // summary before submit
  var unitTxt = (f.units || []).length ? (f.yearEnd ? L('पूरा पाठ्यक्रम', 'Whole course') : f.units.map(function (k) { return k.replace('|', '-'); }).join(', ')) : '';
  var s = '<div class="small">' + esc(secLabel(sec)) + '<br>' + (plan ? '<b>' + L('योजना', 'Plan') + '</b> · ' : '') + fmtDate(f.date) + (f.endDate && f.atype === 'ojt' ? ' → ' + fmtDate(f.endDate) : '') +
    (f.eventName ? '<br>' + esc(f.eventName) : '') + (f.place ? '<br>🏭 ' + esc(f.place) : '') + (f.person ? '<br>🎤 ' + esc(f.person) : '') + (f.topic ? '<br>' + esc(f.topic) : '') +
    (unitTxt ? '<br>' + L('इकाइयाँ: ', 'Units: ') + esc(unitTxt) : '') + (f.hours ? '<br>' + L('अवधि: ', 'Duration: ') + f.hours + ' h' : '') + (f.days ? '<br>' + L('दिवस: ', 'Days: ') + f.days : '') +
    (plan ? (f.atype === 'ojt' ? '<br>' + L('छात्र: ', 'Students: ') + f.students.length : '') : '<br>' + L('उपस्थित ', 'Present ') + f.present + '/' + f.enrolled) + '</div>';
  var w2 = w.filter(function (x, i) { return w.indexOf(x) === i; });
  confirmBox(plan ? L('योजना सबमिट करें?', 'Submit plan?') : L('सबमिट करें?', 'Submit?'), s + (w2.length ? '<div class="alert">' + w2.map(esc).join('<br>') + '</div>' : ''), L('हाँ, सबमिट करें', 'Yes, submit'), 'teal').then(function (ok) {
    if (!ok) return;
    var c = clean(f);
    if (!plan) delete c.fromPlan;
    finishSubmit(c, w2.filter(function (x) { return x !== 'W7 late entry'; }).concat(lateFlag(f) && !plan && f.atype !== 'ojt' ? ['W7 late entry'] : []));
  });
}

/* ---------- diary: pending activities ---------- */
function actDiaryBlock() {
  var rows = [], m = new Date().getMonth(), T = today();
  mySections().forEach(function (sec) {
    var st = sectionStats(sec); if (!st) return;
    plansOf(sec).forEach(function (p) {
      var due = p.atype === 'ojt' ? (p.endDate || p.date) : p.date, over = due < T;
      rows.push('<div class="alert' + (over ? ' err' : ' info') + ' small">' + (p.atype === 'ojt' ? '🏭 OJT' : '🚌 ' + L('विज़िट', 'Visit')) + ' · ' + esc(secLabel(sec)) + ' · ' + esc(p.place || '') + ' · ' + fmtDate(p.date) + (p.atype === 'ojt' ? ' → ' + fmtDate(p.endDate) : '') +
        (over ? ' <b>' + L('(तारीख निकल गई)', '(date passed)') + '</b>' : '') + (due <= T ? ' <button class="btn sm" data-aplan="' + p.id + '">' + L('पूर्ण करें', 'Complete') + ' →</button>' : '') + '</div>');
    });
    var pv = plansOf(sec, 'visit').length;
    if (st.fv.done + pv < st.fv.req) rows.push('<div class="row between small" style="margin:4px 0"><span>🚌 ' + esc(secLabel(sec)) + ': ' + L('फ़ील्ड विज़िट ', 'field visits ') + st.fv.done + '/' + st.fv.req + (pv ? ' (+' + pv + ' ' + L('योजना', 'planned') + ')' : '') + '</span><button class="btn ghost sm" data-anew="visit|' + sec.id + '">+ ' + L('योजना', 'Plan') + '</button></div>');
    if ([11, 0, 1, 2].indexOf(m) >= 0) {
      var left = st.events.filter(function (x) { return isYearEnd(x.e) && x.done < x.req; });
      if (left.length) rows.push('<div class="small" style="margin:4px 0">📋 ' + esc(secLabel(sec)) + ' – ' + L('साल के अंत के आकलन बाकी: ', 'year-end assessments pending: ') + left.map(function (x) { return '<button class="chip" data-anew="event|' + sec.id + '|' + x.e.id + '">' + esc(x.e.name) + '</button>'; }).join(' ') + '</div>');
    }
  });
  if (!rows.length) return '';
  // v1.9.1: opens / closes like the other home sections; count + overdue stay visible when closed
  var over = rows.filter(function (r) { return r.indexOf('alert err') >= 0; }).length;
  return fold('acts', '🗂 ' + L('बाकी गतिविधियाँ', 'Pending activities') + ' <span class="muted small">· ' + rows.length + '</span>' + (over ? ' <span class="badge void">⚠ ' + over + L(' बकाया', ' overdue') + '</span>' : ''), rows.join(''), true);
}
function bindActDiary() {
  $$('[data-aplan]').forEach(function (b) { b.onclick = function () { var p = loadForm(b.dataset.aplan); route('#form/' + p.atype + '/' + p.id); }; });
  $$('[data-anew]').forEach(function (b) { b.onclick = function () { var k = b.dataset.anew.split('|'); S._newAct = { secId: k[1], eventId: k[2] || '' }; route('#form/' + k[0]); }; });
}

/* ---------- weekly summary (home) ---------- */
function weekStart(d) { var x = new Date(d + 'T00:00:00'), k = (x.getDay() + 6) % 7; return addDays(d, -k); }
function weeklySummaryBlock() {
  var T = today(), ws = weekStart(T), we = addDays(ws, 5), secs = mySections();
  var schedP = 0, heldP = 0, th = 0, pr = 0, rev = 0, pres = 0, poss = 0, done = 0, notH = 0, missing = 0;
  secs.forEach(function (sec) {
    for (var d = ws; d <= T && d <= we; d = addDays(d, 1)) { var p = ttPeriods(sec, d); if (p) { schedP += p; var e = sessionOn(sec, d); if (!e && d < T) missing++; } }
    sessionsOf(sec).filter(function (f) { return f.date >= ws && f.date <= we; }).forEach(function (f) {
      if (!f.held) { notH++; return; }
      heldP += num(f.periods); var t = kpSessionTotals(f); th += t.th; pr += t.pr; rev += t.rev; pres += num(f.present); poss += num(f.enrolled);
      Object.keys(f.loStatus || {}).forEach(function (k) { if (f.loStatus[k] === 'Completed') done++; });
    });
  });
  var acts = S.forms.filter(function (f) { return f.type === 'activity' && f.status === 'submitted' && f.stage !== 'plan' && f.date >= ws && f.date <= we; }).length;
  var hrs = Math.round((th + pr) * 10) / 10;
  return '<div class="card tight"><div class="row between"><span></span><span class="tiny muted">' + fmtDate(ws) + ' – ' + fmtDate(we) + '</span></div>' +
    '<div class="grid3 small" style="margin-top:6px"><div>' + L('पीरियड', 'Periods') + '<br><b>' + heldP + (schedP ? ' / ' + schedP : '') + '</b></div><div>' + L('घंटे (थ्यो/प्रै)', 'Hours (th/pr)') + '<br><b>' + hrs + '</b> <span class="tiny muted">' + r1(th) + '/' + r1(pr) + '</span></div><div>' + L('उपस्थिति', 'Attendance') + '<br><b>' + (poss ? Math.round(pres / poss * 100) + '%' : '—') + '</b></div>' +
    '<div>' + L('पूर्ण LO', 'LOs completed') + '<br><b>' + done + '</b></div><div>' + L('गतिविधियाँ', 'Activities') + '<br><b>' + acts + '</b></div><div>' + L('नहीं हुए / छूटे', 'Not held / missing') + '<br><b' + (missing ? ' style="color:var(--red)"' : '') + '>' + notH + ' / ' + missing + '</b></div></div></div>';
}
