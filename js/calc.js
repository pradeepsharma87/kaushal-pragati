/* Kaushal Pragati – calculations (Method doc §5, §7.1, adapted for pilot: no academic calendar, no spot check) */
'use strict';
var SESSION_TYPES = [['Theory', 'सैद्धांतिक (Theory)'], ['Practical', 'प्रायोगिक (Practical)'], ['Mixed', 'मिश्रित (Mixed)'], ['Revision', 'पुनरावृत्ति (Revision)']];

function sectionRoster(sec) {
  return S.students.filter(function (s) { return s.secId === sec.id || (s.prevSecs || []).indexOf(sec.id) >= 0; });
}
function activeStudents(sec) { return S.students.filter(function (s) { return s.secId === sec.id && s.active !== false; }).sort(byRoll); }
/* term (session) dates: school level from profile, section may start later */
function termOf(sec) {
  var p = S.profile || {}, y = Number(academicYear().slice(0, 4));
  var start = (sec && sec.start) || p.termStart || (y + '-' + R('term_start_default')), end = p.termEnd || ((y + 1) + '-' + R('term_end_default'));
  return { start: start, end: end };
}
function daysBetween(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5); }
function paceStatus(p) { if (p === null) return { key: 'na', icon: '⚪', label: L('अभी नहीं', 'Not yet') }; if (p >= R('pace_green')) return { key: 'ok', icon: '🟢', label: L('समय पर', 'On track') }; if (p >= R('pace_amber')) return { key: 'slow', icon: '🟡', label: L('थोड़ा पीछे', 'Slightly behind') }; return { key: 'behind', icon: '🔴', label: L('बहुत पीछे', 'Far behind') }; }
function byRoll(a, b) { var x = num(a.roll, 1e9), y = num(b.roll, 1e9); return x === y ? String(a.roll).localeCompare(String(b.roll)) : x - y; }
function rosterOn(sec, date) {
  return sectionRoster(sec).filter(function (s) { return (!s.joined || s.joined <= date) && (!s.leftOn || s.leftOn >= date) && (s.secId === sec.id || (s.secTo && s.secTo[sec.id] && s.secTo[sec.id] >= date)); });
}
function sessionsOf(sec, exceptId) {
  return S.forms.filter(function (f) { return f.type === 'session' && f.status === 'submitted' && f.secId === sec.id && f.id !== exceptId; })
    .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.created || 0) - (b.created || 0); });
}
function activitiesOf(sec, atype) {
  return S.forms.filter(function (f) { return f.type === 'activity' && f.status === 'submitted' && f.secId === sec.id && (!atype || f.atype === atype); });
}
function losOf(sec) { var c = S.cur[sec.jr]; return c ? c.los.filter(function (l) { return l.c === Number(sec.cls) && l.active !== false; }) : []; }
function eventsOf(sec) { var c = S.cur[sec.jr]; return c ? c.events.filter(function (e) { return e.c === Number(sec.cls); }) : []; }

/* LO-level status for one section. extra = an unsaved session to include (for warnings) */
function loTable(sec, exceptId, extra) {
  var m = {}, order = [];
  losOf(sec).forEach(function (lo) { m[lo.id] = { lo: lo, A: 0, n: 0, ticks: {}, prac: false, claimed: false, firstDate: null, present: {}, theoryStreak: 0 }; order.push(lo.id); });
  var list = sessionsOf(sec, exceptId); if (extra) list = list.concat([extra]);
  list.forEach(function (f) {
    if (!f.held || !f.los || !f.los.length) return;
    var share = num(f.hours) / f.los.length;
    var roster = rosterOn(sec, f.date), absent = {}; (f.absent || []).forEach(function (id) { absent[id] = 1; });
    f.los.forEach(function (id) {
      var x = m[id]; if (!x) return;
      x.A += share; x.n++; x.lastDate = f.date; if (!x.firstDate) x.firstDate = f.date;
      (f.ticks || []).forEach(function (t) { if (t.indexOf(id + '|') === 0) x.ticks[t] = 1; });
      if ((f.stype === 'Practical' || f.stype === 'Mixed') && f.photo) x.prac = true;
      x.theoryStreak = f.stype === 'Theory' ? x.theoryStreak + 1 : 0;
      var st = f.loStatus && f.loStatus[id]; if (st === 'Completed') x.claimed = true; x.lastStatus = st || x.lastStatus;
      roster.forEach(function (s) { if (!absent[s.id]) x.present[s.id] = 1; });
    });
  });
  order.forEach(function (id) {
    var x = m[id], lo = x.lo, P = lo.ph || 0, totalItems = lo.tt.length + lo.pa.length, ticked = Object.keys(x.ticks).length;
    x.tickPct = totalItems ? ticked / totalItems : 1;
    var vh = R('verify_hours_pct') / 100, vt = R('verify_tick_pct') / 100;
    x.verified = x.claimed && x.A >= vh * P && (!lo.pr || !R('verify_photo_required') || x.prac) && x.tickPct >= vt;
    x.state = x.verified ? 'verified' : x.claimed ? 'claimed' : x.n ? 'started' : 'not';
    x.credit = x.verified ? P : Math.min(x.A, R('credit_cap_pct') / 100 * P);
    x.ratio = P ? x.A / P : 0;
    x.rush = x.claimed && x.ratio < R('rush_pct') / 100; x.drag = x.ratio > R('drag_pct') / 100;
    x.why = [];
    if (x.claimed && !x.verified) {
      if (x.A < vh * P) x.why.push(L('घंटे निर्धारित के ' + R('verify_hours_pct') + '% से कम', 'Hours below ' + R('verify_hours_pct') + '% of planned'));
      if (lo.pr && R('verify_photo_required') && !x.prac) x.why.push(L('फ़ोटो सहित प्रायोगिक सत्र नहीं', 'No practical session with photo'));
      if (x.tickPct < vt) x.why.push(L(R('verify_tick_pct') + '% से कम टॉपिक/गतिविधियाँ टिक', 'Less than ' + R('verify_tick_pct') + '% topics/activities ticked'));
    }
  });
  return { map: m, order: order };
}

function stateLabel(st) {
  return { verified: L('सत्यापित-पूर्ण', 'Verified-complete'), claimed: L('दावा-पूर्ण', 'Claimed-complete'), started: L('जारी', 'In progress'), not: L('शुरू नहीं', 'Not started') }[st];
}

function sectionStats(sec) {
  if (!S.cur[sec.jr]) return null;
  var t = loTable(sec), o = { sec: sec, lo: t, A: { P: 0, C: 0 }, B: { P: 0, C: 0 }, thP: 0, prP: 0, thA: 0, prA: 0, prPlanStarted: 0 };
  t.order.forEach(function (id) {
    var x = t.map[id], part = x.lo.p === 'A' ? o.A : o.B;
    part.P += x.lo.ph; part.C += x.credit;
    o.thP += x.lo.th || 0; o.prP += x.lo.prh || 0;
    if (x.n) o.prPlanStarted += x.lo.prh || 0;
  });
  var ses = sessionsOf(sec), held = ses.filter(function (f) { return f.held; });
  o.sessions = ses.length; o.held = held.length; o.notHeld = ses.length - held.length;
  var presentMarks = 0, possible = 0;
  held.forEach(function (f) {
    var h = num(f.hours);
    if (f.stype === 'Practical') o.prA += h; else if (f.stype === 'Mixed') { o.prA += h / 2; o.thA += h / 2; } else o.thA += h;
    presentMarks += num(f.present); possible += num(f.enrolled);
  });
  o.hours = o.thA + o.prA;
  o.cov = pct(o.A.C + o.B.C, o.A.P + o.B.P); o.covA = pct(o.A.C, o.A.P); o.covB = pct(o.B.C, o.B.P);
  o.practicalShare = pct(o.prA, o.prPlanStarted);
  o.att = pct(presentMarks, possible);
  // events & activities
  var acts = activitiesOf(sec);
  o.events = eventsOf(sec).filter(function (e) { return e.name !== 'Field visit' && !/^On-the-job/.test(e.name); }).map(function (e) {
    var done = acts.filter(function (a) { return a.atype === 'event' && a.eventId === e.id; }).length;
    return { e: e, done: done, req: e.req || 1 };
  });
  var fvEv = eventsOf(sec).filter(function (e) { return e.name === 'Field visit'; })[0];
  o.fv = { done: acts.filter(function (a) { return a.atype === 'visit'; }).length, req: fvEv ? (fvEv.req || R('field_visit_default')) : R('field_visit_default') };
  o.ojt = acts.filter(function (a) { return a.atype === 'ojt'; });
  o.gl = acts.filter(function (a) { return a.atype === 'guest'; }).length;
  // students: exposure, attendance, remedial
  var taught = t.order.filter(function (id) { return t.map[id].n > 0; }).sort(function (a, b) { return (t.map[a].firstDate || '') < (t.map[b].firstDate || '') ? -1 : 1; });
  var denom = taught.reduce(function (s, id) { return s + t.map[id].lo.ph; }, 0);
  o.students = activeStudents(sec).map(function (s) {
    var got = 0, missed = [], run = 0, maxRun = 0;
    taught.forEach(function (id) { var x = t.map[id]; if (x.present[s.id]) { got += x.lo.ph; run = 0; } else { missed.push(id); run++; maxRun = Math.max(maxRun, run); } });
    var heldFor = held.filter(function (f) { return (!s.joined || s.joined <= f.date); }), pres = heldFor.filter(function (f) { return (f.absent || []).indexOf(s.id) < 0; }).length;
    var exp = denom ? pct(got, denom) : null;
    return { s: s, exp: exp, att: pct(pres, heldFor.length), sessions: heldFor.length, missed: missed, remedial: denom > 0 && (exp < R('remedial_exposure_pct') || maxRun >= R('remedial_consecutive')) };
  });
  var withExp = o.students.filter(function (x) { return x.exp !== null; });
  o.expAvg = withExp.length ? r1(withExp.reduce(function (s, x) { return s + x.exp; }, 0) / withExp.length) : null;
  o.remedial = o.students.filter(function (x) { return x.remedial; }).length;
  o.rush = t.order.filter(function (id) { return t.map[id].rush; }); o.drag = t.order.filter(function (id) { return t.map[id].drag; });
  o.next = t.order.filter(function (id) { return t.map[id].state === 'not'; }).slice(0, 3);
  o.counts = { verified: 0, claimed: 0, started: 0, not: 0 }; t.order.forEach(function (id) { o.counts[t.map[id].state]++; });
  // completion % of theory / practical hours, and pace against the term
  o.thPct = pct(o.thA, o.thP); o.prPct = pct(o.prA, o.prP);
  o.P = o.A.P + o.B.P;
  var tm = termOf(sec), total = Math.max(1, daysBetween(tm.start, tm.end)), gone = daysBetween(tm.start, today());
  o.term = tm; o.elapsed = Math.max(0, Math.min(1, gone / total));
  o.expected = r1(o.P * o.elapsed);
  o.pace = o.expected > 0 ? Math.round(o.hours / o.expected * 100) : null;
  o.covVsTime = o.elapsed > 0 ? Math.round(o.cov / (o.elapsed * 100) * 100) : null;
  o.fast = o.covVsTime !== null && o.covVsTime > R('fast_pct');
  o.status = paceStatus(o.pace);
  o.eta = (o.hours > 0 && gone > 0) ? addDays(tm.start, Math.round(gone * o.P / o.hours)) : null;
  o.voids = S.forms.filter(function (f) { return f.secId === sec.id && f.status === 'void'; }).length;
  o.pendingSync = S.forms.filter(function (f) { return f.secId === sec.id && f.status !== 'draft' && f.sync !== 'synced'; }).length;
  return o;
}

function overallStats(statsList) {
  var o = { P: 0, C: 0, thP: 0, thA: 0, prP: 0, prA: 0, pres: 0, poss: 0, held: 0, hrs: 0, exp: 0, fvDone: 0, fvReq: 0, evDone: 0, evReq: 0, gl: 0, ojt: 0, remedial: 0, students: 0 };
  statsList.forEach(function (x) {
    if (!x) return;
    o.P += x.A.P + x.B.P; o.C += x.A.C + x.B.C; o.hrs += x.hours; o.exp += x.expected; o.thP += x.thP; o.thA += x.thA; o.prP += x.prP; o.prA += x.prA; o.held += x.held;
    o.fvDone += Math.min(x.fv.done, x.fv.req); o.fvReq += x.fv.req; o.gl += x.gl; o.ojt += x.ojt.length ? 1 : 0; o.remedial += x.remedial; o.students += x.students.length;
    x.events.forEach(function (e) { o.evDone += Math.min(e.done, e.req); o.evReq += e.req; });
    sessionsOf(x.sec).forEach(function (f) { if (f.held) { o.pres += num(f.present); o.poss += num(f.enrolled); } });
  });
  o.cov = pct(o.C, o.P); o.att = pct(o.pres, o.poss); o.thPct = pct(o.thA, o.thP); o.prPct = pct(o.prA, o.prP);
  o.pace = o.exp > 0 ? Math.round(o.hrs / o.exp * 100) : null; o.status = paceStatus(o.pace);
  return o;
}

function secLabel(sec) { return L('कक्षा ', 'Class ') + sec.cls + '-' + sec.sec + ' · ' + sec.jrName; }
function findSec(id) { return S.sections.filter(function (s) { return s.id === id; })[0]; }
function loById(sec, id) { var c = S.cur[sec.jr]; return c ? c.los.filter(function (l) { return l.id === id; })[0] : null; }
function loName(lo) { return lo ? ('U' + lo.u + '·LO' + lo.n + ' ' + (LANG === 'hi' && lo.h ? lo.h : lo.s)) : ''; }
function vtCheckinDays() { var d = {}; S.checkins.forEach(function (c) { d[c.date] = 1; }); return Object.keys(d).length; }
function checkinToday() { var t = today(); return S.checkins.filter(function (c) { return c.date === t; })[0]; }
