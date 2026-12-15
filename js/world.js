// Dommi: the world. You, your Dom/me, your rules, on your clock. After Subbi's js/world.js, turned round: nothing here decides whether you
// keep a rule; it finds out. A check-in not made by its time, a focus block not done, bed not tapped: those are caught as their time passes,
// whether the app was open or not, the same way every time. What you own up to is lighter. What's owed is answered with what fits, within
// your terms, and never while you're impaired or ill.
//
// - Red pauses everything till you say green. In a session, it ends it at once, and what it stopped is never owed later.
// - Impaired: what's owed waits till you're sober, and the wait adds nothing to it and doesn't count towards it lapsing.
// - Ill: a task rule broken while you're ill is forgiven. A conduct rule isn't: it waits till you're well, and it's answered then in full.
//   What was owed before you fell ill waits through up to a week of illness, then it's let go; attitude that's waited longer than a week
//   is answered with a warning instead.
// - Unanswered for three days (not counting waiting), what's owed becomes a warning: it never piles up.
// - One impact session a day at most; none within a day of a red; none while you're tender, or while broken skin heals.
//
//   World.V · World.create(o) · World.advance(S, now) · World.today(S, now) · World.rec(S, day) · World.checkIn(S, now) · World.bed(S, now)
//   · World.debrief(S, now, ruleIds) · World.ownUp(S, now, ruleId) · World.focusStart(S, now, minutes, why) · World.focusEnd(S, now, at)
//   · World.owed(S, now) · World.waiting(S, now) · World.decide(S, now) · World.respond(S, now, how) · World.readiness(S, now, answers)
//   · World.given(S, now, result) · World.redStop(S, now, result) · World.cornerLeft(S, now, minutesDone) · World.aftercare(S, now, used, answer)
//   · World.fair(S, now, answer) · World.marks(S, now, level) · World.cream(S, now) · World.healed(S, now) · World.ill / well / impaired / sober
//   / red / green / away / back (S, now) · World.impactOk(S, now) → reason | null · World.tierOk(S, now) · World.gateReady(S, now) → 1 | 2 | 0
//   · World.raise(S, now, gate, yes) · World.addImpl(S, now, impl) · World.calibrated(S, now, id, way, report) · World.retire(S, id)
//   · World.notToday(S, now, id) · World.talkDue(S, now) · World.talk(S, now, choice) · World.run(S, now) · World.news(S) · World.edge(S)
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
const Clock = use('Clock', './clock.js'), Rules = use('Rules', './rules.js'), Discipline = use('Discipline', './discipline.js');
const Impl = use('Impl', './implements.js'), Marks = use('Marks', './marks.js'), Memory = use('Memory', './memory.js'), Rng = use('Rng', './rng.js');
const MIN = Clock.MIN, HOUR = Clock.HOUR, DAY = Clock.DAY;
const V = 1;
const LAPSE = 3 * DAY, ILL_WEEK = 7 * DAY, RED_REST = DAY, KEEP_DAYS = 14;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), r3 = x => Math.round(x * 1000) / 1000;
// (Subbi's trust gates: the paddle's, then the belt's)
const GATES = { 1: { days: 14, seen: 3 }, 2: { days: 28, seen: 6, after: 14 } };

function create(o) {
  const t = o.t || Date.now();
  const rules = (o.rules || [Rules.make('checkin'), Rules.make('focus'), Rules.make('bedtime')]).map(r => (r.type ? r : Rules.make(r.id, r)));
  const impls = [Impl.hand()].concat((o.impls || []).filter(I => I.kind !== 'hand'));
  const S = {
    v: V, app: 'dommi', adult: true, made: t, seed: o.seed >>> 0 || Rng.seedOf(String(t)), rng: 0,
    clock: { t }, dom: o.dom, rules, impls, positions: Object.assign({}, o.positions || {}),
    terms: Object.assign({ allow: { warning: true, lines: true, corner: true, focus: true, earlyBed: true, spanking: false }, ways: ['under'], range: 'real', later: { 1: false, 2: false }, excluded: [] }, o.terms || {}),
    days: {}, breaches: [], due: null, focus: null, marks: null,
    states: { ill: null, impaired: null, red: null, away: null },
    trust: { seen: 0, reds: [], gate: { 1: { agreedAt: null, notYetUntil: null }, 2: { agreedAt: null, notYetUntil: null } } },
    learn: { tol: 1, approach: { reassure: 1, why: 1, ask: 1 }, scale: {} },
    limits: { lastImpact: null, lastRed: null }, talk: { due: null, last: null }, news: [], memory: Memory.create(), seq: 0,
  };
  S.rng = Rng.create(S.seed).state;
  Memory.add(S.memory, t, 'met');
  rec(S, Clock.dayOf(t));
  return S;
}
// (the world's own random numbers, kept in the save)
function rng(S) { const r = Rng.create(S.seed); r.state = S.rng; return { r, done: () => { S.rng = r.state; } }; }
const today = (S, now) => Clock.dayOf(now);
function rec(S, day) { return S.days[day] || (S.days[day] = { checkin: null, focus: 0, bed: null, earlyBed: 0, noImpact: false, said: null, kept: {} }); }
const ruleOf = (S, id) => Rules.byId(id, S.rules);
const news = (S, type, d) => { S.news.push(Object.assign({ type }, d || {})); if (S.news.length > 40) S.news.shift(); };
const paused = S => !!(S.states.red || S.states.away);

// ── Breaches ──
// how: 'missed' (caught as its time passed), 'late', 'confessed' (owned up, unprompted), 'ownedAsked' (owned up at bedtime, when asked),
// 'attitude' (back-talk, to your Dom/me's face), 'refused'. status: 'owed', 'answered', 'warned' (answered with a warning), 'forgiven' (a task
// rule, while ill), 'letGo' (owed from before an illness that ran past a week).
function breach(S, now, ruleId, how, o) {
  const R = ruleOf(S, ruleId); if (!R) return null;
  const ill = !!S.states.ill;
  const b = Object.assign({ id: ++S.seq, rule: ruleId, kind: R.kind, t: now, how, status: 'owed', waited: 0, warnOnly: false,
    deliberate: how === 'attitude' || how === 'refused', late: how === 'late', duringIll: ill }, o || {});
  if (ill && R.kind === 'task') { b.status = 'forgiven'; news(S, 'forgiven', { rule: ruleId }); Memory.add(S.memory, now, 'forgiven', { rule: ruleId }, 0.2); }
  else { news(S, 'breach', { rule: ruleId, how }); Memory.add(S.memory, now, 'breach', { rule: ruleId, how }, 0.5); }
  S.breaches.push(b);
  return b;
}
function kept(S, now, ruleId) {
  const d = rec(S, today(S, now)); if (d.kept[ruleId]) return;
  d.kept[ruleId] = now; news(S, 'kept', { rule: ruleId }); Memory.add(S.memory, now, 'kept', { rule: ruleId }, 0.3);
}

// ── Time passing ──
// (every deadline between then and now, in order: each task rule's, a day at a time; bedtime's at its time and then its late window)
function deadlines(S, t0, t1) {
  const out = [];
  for (let day = Clock.dayOf(t0 - DAY); Clock.dayStart(day) <= t1; day = Clock.nextDay(day)) {
    const d = S.days[day];
    for (const r of S.rules) {
      if (!r.on) continue;
      const at = Rules.deadline(r, day, { earlyBed: d ? d.earlyBed : 0 }) + (r.type === 'bedtime' ? Rules.LATE * MIN : 0);
      if (at > t0 && at <= t1) out.push({ at, day, rule: r });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
function due(S, e) {
  if (paused(S)) return;
  const d = rec(S, e.day), r = e.rule, at = e.at;
  if (r.type === 'checkin') { if (d.checkin == null || d.checkin > at) breach(S, at, 'checkin', 'missed', { day: e.day }); }
  else if (r.type === 'focus') { if (!(d.focus >= r.params.minutes)) breach(S, at, 'focus', 'missed', { day: e.day }); }
  else if (r.type === 'bedtime') {
    const by = at - Rules.LATE * MIN;
    if (d.bed == null || d.bed > at) breach(S, at, 'bedtime', 'missed', { day: e.day });
    else if (d.bed > by) breach(S, at, 'bedtime', 'late', { day: e.day });
    else kept(S, d.bed, 'bedtime');
    // (an early night was a consequence: taken, it's answered; not, it's refused)
    if (d.earlyBed && S.due && S.due.plan && S.due.plan.kind === 'earlyBed' && S.due.day === e.day) {
      if (d.bed != null && d.bed <= by) given(S, d.bed, { ended: 'done' }); else { breach(S, at, 'consequence', 'refused'); closeDue(S, at, 'refused'); }
    }
  }
}
// (what's owed, waiting or not: the clock that lapses it runs only while you could answer it)
function tick(S, t0, t1) {
  const dt = t1 - t0; if (!(dt > 0)) return;
  const wait = waiting(S, t0);
  for (const b of S.breaches) {
    if (b.status !== 'owed') continue;
    if (!wait) { b.waited += dt; if (!b.warnOnly && b.waited >= LAPSE) { b.warnOnly = true; news(S, 'lapsed', { rule: b.rule }); } }
  }
  // (ill past a week: what was owed from before is let go)
  const ill = S.states.ill;
  if (ill && t1 - ill.since >= ILL_WEEK) for (const b of S.breaches) if (b.status === 'owed' && !b.duringIll && b.t < ill.since) { b.status = 'letGo'; news(S, 'letGo', { rule: b.rule }); }
}
function advance(S, now) {
  let t = S.clock.t;
  if (!(now > t)) return S;
  const evs = deadlines(S, t, now), A = S.states.away;
  if (A && A.until != null && A.until > t && A.until <= now) evs.push({ at: A.until, back: true });
  evs.sort((a, b) => a.at - b.at || (b.back ? 1 : 0) - (a.back ? 1 : 0));
  for (const e of evs) { tick(S, t, e.at); t = e.at; if (e.back) back(S, e.at); else due(S, e); }
  tick(S, t, now);
  S.clock.t = now;
  // (keep a fortnight of days)
  const keys = Object.keys(S.days).sort();
  while (keys.length > KEEP_DAYS) delete S.days[keys.shift()];
  Memory.prune && Memory.prune(S.memory, now, 400);
  talkCheck(S, now);
  return S;
}

// ── What you do ──
function checkIn(S, now) {
  const d = rec(S, today(S, now)); if (d.checkin != null) return false;
  d.checkin = now;
  const r = S.rules.find(x => x.type === 'checkin' && x.on);
  if (r && now <= Rules.deadline(r, today(S, now))) kept(S, now, 'checkin');
  Memory.add(S.memory, now, 'checkin', {}, 0.1);
  return true;
}
function bed(S, now) {
  const day = today(S, now), d = rec(S, day); d.bed = now;
  // (an early night, kept: answered now)
  const r = S.rules.find(x => x.type === 'bedtime' && x.on);
  if (S.due && S.due.plan && S.due.plan.kind === 'earlyBed' && S.due.day === day && r && now <= Rules.deadline(r, day, { earlyBed: d.earlyBed })) given(S, now, { ended: 'done' });
  Memory.add(S.memory, now, 'bed', {}, 0.1);
  return d;
}
// (at bedtime: "Anything to tell me about today?" Owned up when asked, each is lighter (Subbi's −0.3). Nothing is a choice too)
function debrief(S, now, ruleIds) {
  const d = rec(S, today(S, now));
  d.said = (ruleIds || []).length ? 'owned' : 'nothing';
  for (const id of ruleIds || []) breach(S, now, id, 'ownedAsked', { owned: true });
  if ((ruleIds || []).length) Memory.add(S.memory, now, 'owned', { n: ruleIds.length }, 0.4);
}
// (owned up any other time, unprompted: lighter still, Subbi's −0.5)
function ownUp(S, now, ruleId) { const b = breach(S, now, ruleId, 'confessed', { owned: true }); Memory.add(S.memory, now, 'owned', { n: 1 }, 0.4); return b; }
// (a focus block: for a rule, as a consequence, or just to work. Stayed the whole length, it keeps the rule; leaving ends it, and it's only less)
function focusStart(S, now, minutes, why) { S.focus = { start: now, minutes, why: why || 'rule' }; return S.focus; }
function focusEnd(S, now, at) {
  const F = S.focus; if (!F) return null;
  S.focus = null;
  const end = at == null ? now : at, done = Math.min(F.minutes, Math.max(0, (end - F.start) / MIN)), whole = done >= F.minutes - 0.01;
  const out = { minutes: F.minutes, done: Math.round(done * 10) / 10, whole, why: F.why };
  if (F.why === 'consequence') { if (whole && S.due && S.due.plan.kind === 'focus') given(S, end, { ended: 'done' }); }
  else if (whole) {
    const day = today(S, F.start), d = rec(S, day), r = S.rules.find(x => x.type === 'focus' && x.on);
    d.focus = Math.max(d.focus, F.minutes);
    if (r && F.minutes >= r.params.minutes && end <= Rules.deadline(r, day)) kept(S, end, 'focus');
  }
  Memory.add(S.memory, end, 'focus', out, whole ? 0.3 : 0.15);
  return out;
}

// ── What's owed, and answering it ──
// (why it can't be answered now: red, away, impaired, ill; or null)
function waiting(S, now) {
  if (S.states.red) return 'red';
  if (S.states.away) return 'away';
  if (S.states.impaired) return 'impaired';
  if (S.states.ill) return 'ill';
  return null;
}
const owedAll = S => S.breaches.filter(b => b.status === 'owed');
const owed = (S, now) => (waiting(S, now) ? [] : owedAll(S));
// (how serious it is, with what you've said was fair for that rule learned in)
function sevOf(S, b) {
  const R = ruleOf(S, b.rule);
  const repeats = S.breaches.filter(x => x !== b && x.rule === b.rule && x.t < b.t && b.t - x.t < 7 * DAY && x.status !== 'forgiven' && !x.playful).length;
  let again = null;
  for (const x of S.breaches) if (x !== b && x.rule === b.rule && x.dealt && x.dealt.verdict !== 'red' && x.dealt.t <= b.t && b.t - x.dealt.t < Discipline.AGAIN.hours * HOUR && (!again || x.dealt.t > again.t)) again = x.dealt;
  return Discipline.severity(b, R, { repeats, again }) * (S.learn.scale[b.rule] || 1);
}
function edge(S) { return Discipline.EDGE * S.learn.tol; }
// (whether a spanking can be given now, and if not, why)
function impactOk(S, now) {
  if (waiting(S, now)) return waiting(S, now);
  if (S.marks && S.marks.broken) return 'broken';
  if (S.marks && Marks.tender(S.marks, now)) return 'tender';
  if (S.limits.lastRed != null && now - S.limits.lastRed < RED_REST) return 'red';
  if (S.limits.lastImpact != null && Clock.dayOf(S.limits.lastImpact) === today(S, now)) return 'today';
  if (rec(S, today(S, now)).noImpact) return 'notToday';
  return null;
}
// (the highest trust gate that's open: what's agreed from the start, and what's been raised and agreed since)
function tierOk(S) { return S.trust.gate[2].agreedAt != null ? 2 : S.trust.gate[1].agreedAt != null ? 1 : 0; }
// (a gate ready to be raised: Subbi's, with sessions seen through in place of spankings, and no red for a fortnight)
function gateReady(S, now) {
  const calm = S.limits.lastRed == null || now - S.limits.lastRed >= 14 * DAY;
  for (const g of [1, 2]) {
    const G = S.trust.gate[g], need = GATES[g];
    if (!S.terms.later[g] || G.agreedAt != null || (G.notYetUntil != null && now < G.notYetUntil)) continue;
    if (g === 2 && S.terms.later[1] && (S.trust.gate[1].agreedAt == null || now - S.trust.gate[1].agreedAt < need.after * DAY)) continue;
    if (now - S.made >= need.days * DAY && S.trust.seen >= need.seen && calm && S.impls.some(I => I.state === 'ready' && Impl.tier(I) === g)) return g;
  }
  return 0;
}
function raise(S, now, g, yes) {
  const G = S.trust.gate[g];
  if (yes) { G.agreedAt = now; Memory.add(S.memory, now, 'gate', { g }, 0.6); } else G.notYetUntil = now + 7 * DAY;
}
// (your Dom/me decides: what's owed, how serious it is together, and what fits. Warnings first, for what's only owed a warning)
function decide(S, now, o) {
  const bs = owed(S, now); if (!bs.length) return null;
  const real = bs.filter(b => !b.warnOnly), warn = bs.filter(b => b.warnOnly);
  const sev = real.length ? Discipline.combine(real.map(b => sevOf(S, b))) : 0;
  const { r, done } = rng(S);
  const bedR = S.rules.find(x => x.type === 'bedtime' && x.on), day = today(S, now);
  const earlyBedOk = !!bedR && now < Rules.deadline(bedR, day) - 2.5 * HOUR && !rec(S, day).earlyBed;
  const last = S.memory.log.slice().reverse().find(e => e.type === 'answered');
  let plan = real.length ? Discipline.pick({ severity: sev, rng: r, terms: S.terms, impls: S.impls, positions: S.positions, style: S.dom.style,
    canImpact: !impactOk(S, now) && !(o && o.noImpact), tierOk: tierOk(S), edge: edge(S), earlyBedOk, last: last && last.d.kind, today: day, keep: o && o.keep }) : null;
  done();
  // (nothing else in your terms fits, and a spanking can't be given today: it keeps till it can)
  if (!plan && real.length && S.terms.allow.spanking && (impactOk(S, now) || (o && o.noImpact))) return null;
  if (!plan) plan = { kind: 'warning', params: {}, weight: Discipline.WEIGHT.warning, fit: Discipline.fit(Discipline.WEIGHT.warning, sev || 0.5) };
  const cs = charges(S, real.length ? real : warn);
  if (PART[plan.kind]) plan.params.parts = parts(plan.params[PART[plan.kind]], cs);
  S.due = { id: ++S.seq, t: now, day, ids: bs.map(b => b.id), warnIds: warn.map(b => b.id), sev: r3(sev), plan, charges: cs, step: 'told', left: null };
  return S.due;
}
// (everything owed is answered in one sitting, a charge at a time, in the order they happened: each charge (a rule, and how many times it
// was broken) is named and given its share, in proportion to how serious it is. How much there is in all is still Subbi's several at once)
const PART = { spanking: 'strokes', lines: 'count', corner: 'minutes', focus: 'minutes' };
function charges(S, bs) {
  const sh = Discipline.shares(bs.map(b => sevOf(S, b))), by = new Map();
  bs.forEach((b, i) => {
    const c = by.get(b.rule) || { rule: b.rule, ids: [], share: 0, t: b.t };
    c.ids.push(b.id); c.share += sh[i]; c.t = Math.min(c.t, b.t); by.set(b.rule, c);
  });
  return [...by.values()].sort((a, b) => a.t - b.t || a.ids[0] - b.ids[0]).map(c => Object.assign(c, { share: r3(c.share) }));
}
// (the strokes, lines or minutes, shared out: a charge too small for one of its own is taken with the next)
function parts(total, cs) {
  const ns = Discipline.split(total, cs.map(c => c.share), 1), out = [];
  let carry = [];
  cs.forEach((c, i) => { if (ns[i] > 0) { out.push({ rules: carry.concat(c.rule), n: ns[i] }); carry = []; } else carry.push(c.rule); });
  if (carry.length) { if (out.length) out[out.length - 1].rules.push(...carry); else out.push({ rules: carry, n: total }); }
  return out;
}
// (your answer when you're told: yes; attitude, which is back-talk and on the list for next time; or you won't, which is refusing)
function respond(S, now, how) {
  if (!S.due) return null;
  // (back-talk when you're told is answered in the same sitting: it's added to what you were told, the same kind and no less of it, or
  // something heavier if that can't hold more. If that's a spanking that can't be given now, it all keeps)
  if (how === 'attitude') {
    const b = breach(S, now, 'manners', 'attitude');
    if (S.due.step === 'told' && b.status === 'owed') { const keep = S.due.plan; S.due = null; decide(S, now, { keep }); }
    return b;
  }
  if (how === 'refuse') { const b = breach(S, now, 'consequence', 'refused'); closeDue(S, now, 'refused'); return b; }
  S.due.step = 'giving';
  if (S.due.plan.kind === 'earlyBed') rec(S, S.due.day).earlyBed = S.due.plan.params.hours * 60;
  if (S.due.plan.kind === 'warning') given(S, now, { ended: 'done' });
  return null;
}
// (before any session: sober, well, your colour, somewhere private. The answers set what they say: impaired waits, ill is looked after, a
// yellow means no impact today, red pauses everything)
function readiness(S, now, A) {
  if (A.drink) { impaired(S, now); return { ok: false, why: 'impaired' }; }
  if (A.well === false) { ill(S, now); return { ok: false, why: 'ill' }; }
  if (A.colour === 'red') { red(S, now); return { ok: false, why: 'red' }; }
  if (A.colour === 'yellow') { rec(S, today(S, now)).noImpact = true; return { ok: false, why: 'yellow' }; }
  if (A.private === false) return { ok: false, why: 'later' };
  const bad = impactOk(S, now); if (bad) return { ok: false, why: bad };
  return { ok: true };
}
function closeDue(S, now, verdict, w) {
  const D = S.due; if (!D) return;
  for (const id of D.ids) { const b = S.breaches.find(x => x.id === id); if (!b) continue; b.status = D.warnIds.includes(id) || D.plan.kind === 'warning' ? 'warned' : 'answered'; b.dealt = { t: now, kind: D.plan.kind, weight: w == null ? D.plan.weight : w, verdict }; }
  Memory.add(S.memory, now, 'answered', { kind: D.plan.kind, verdict, weight: w == null ? D.plan.weight : w, rules: D.ids.map(id => (S.breaches.find(x => x.id === id) || {}).rule) }, 0.5);
  // (aftercare after everything but a warning, and a refusal; after red, always)
  D.step = verdict === 'refused' || D.plan.kind === 'warning' ? 'closed' : 'aftercare';
  D.verdict = verdict;
  if (D.step === 'closed') S.due = null;
}
// (it's been given. A spanking's weight is how it went; anything else's is what it was)
function given(S, now, res) {
  const D = S.due; if (!D) return null;
  let w = D.plan.weight;
  if (D.plan.kind === 'spanking' && res && res.weight != null) {
    w = res.weight; S.limits.lastImpact = now;
    learnSession(S, now, res);
  }
  const verdict = D.plan.kind === 'warning' ? 'warning' : Discipline.fit(w, D.sev || 0.5).verdict;
  closeDue(S, now, verdict, r3(w));
  return verdict;
}
// (red, in a session or a consequence: it stops, and what it stopped is never owed later. A trust gate it was behind goes back to later)
function redStop(S, now, res) {
  const D = S.due;
  noteRed(S, now, false);
  if (res && D && D.plan.kind === 'spanking') {
    S.limits.lastImpact = now;
    const I = S.impls.find(x => x.id === D.plan.params.impl), g = I ? Impl.tier(I) : 0;
    if (g > 0 && S.trust.gate[g].agreedAt != null) { S.trust.gate[g].agreedAt = null; S.trust.gate[g].notYetUntil = now + 14 * DAY; }
    learnSession(S, now, res);
  }
  Memory.add(S.memory, now, 'red', {}, 0.7);
  if (D) closeDue(S, now, 'red', 0);
}
// (a red anywhere else that isn't a pause, in a calibration: no impact for a day after it, and it counts towards the serious talk)
function noteRed(S, now, log) {
  S.limits.lastRed = now; S.trust.reds.push(now); S.trust.reds = S.trust.reds.filter(x => now - x < 30 * DAY);
  if (log !== false) Memory.add(S.memory, now, 'red', {}, 0.7);
}
// (what a session teaches: red and too much lower your edge; too hard or not that one lowers that implement's ceiling; seen through green
// raises it, a step for every three)
function learnSession(S, now, res) {
  const D = S.due, I = D && S.impls.find(x => x.id === D.plan.params.impl);
  if (res.ended === 'red') { S.learn.tol = r3(clamp(S.learn.tol * 0.85, 0.5, 1.5)); if (I) I.ceiling = Math.max(0, I.ceiling - 1); return; }
  for (const y of res.yellows || []) {
    if (y.why === 'much') S.learn.tol = r3(clamp(S.learn.tol * 0.92, 0.5, 1.5));
    if ((y.why === 'hard' || y.why === 'implement') && I) I.ceiling = Math.max(0, I.ceiling - 1);
  }
  S.trust.seen++;
  if (!(res.yellows || []).length && res.ended === 'done') {
    S.learn.tol = r3(clamp(S.learn.tol * 1.02, 0.5, 1.5));
    if (I) { I.greens = (I.greens || 0) + 1; if (I.greens >= 3 && I.ceiling < 3) { I.ceiling++; I.greens = 0; } }
  }
}
// (the corner, left: what's done is done, and the rest is still owed)
function cornerLeft(S, now, minutesDone) {
  const D = S.due; if (!D || D.plan.kind !== 'corner') return null;
  D.left = Math.max(0, Math.round(((D.left == null ? D.plan.params.minutes : D.left) - minutesDone) * 10) / 10);
  if (D.left <= 0) return given(S, now, { ended: 'done' });
  return D.left;
}
// (aftercare: your Dom/me answers the way they think you need, and asks if it helped. What helps is learned)
function approach(S) {
  const Dom = use('Dom', './dom.js'), A = S.learn.approach, first = (Dom.STYLES[S.dom.style] || Dom.STYLES.strict).approach;
  return Object.keys(A).sort((a, b) => A[b] - A[a] || (b === first) - (a === first))[0];
}
function aftercare(S, now, used, answer, needed) {
  const A = S.learn.approach;
  if (answer === 'yes') A[used] = r3(A[used] + 0.3);
  else if (answer === 'some') A[used] = r3(A[used] + 0.1);
  else if (needed && A[needed] != null) { A[used] = r3(Math.max(0.1, A[used] - 0.2)); A[needed] = r3(A[needed] + 0.4); }
  if (S.due && S.due.step === 'aftercare') S.due.step = 'fair';
}
// (out of character: was that fair? Too much lowers what that rule draws next time; too little raises it)
function fair(S, now, answer) {
  const D = S.due;
  if (D) {
    const rules = [...new Set(D.ids.map(id => (S.breaches.find(b => b.id === id) || {}).rule).filter(Boolean))];
    for (const r of rules) {
      const k = S.learn.scale[r] || 1;
      S.learn.scale[r] = r3(clamp(answer === 'much' ? k * 0.9 : answer === 'little' ? k * 1.08 : k, 0.6, 1.4));
    }
    Memory.add(S.memory, now, 'fair', { answer }, answer === 'much' ? 0.6 : 0.2);
  }
  S.due = null;
}
// ── Your marks ──
function marks(S, now, level, implId) {
  const D = S.due, id = implId || (D && D.plan.kind === 'spanking' ? D.plan.params.impl : null), I = id ? S.impls.find(x => x.id === id) : null;
  S.marks = Marks.report(level, now, { fadeK: I ? Impl.fadeK(I) * (I.fadeAdj || 1) : 1 });
  if (S.marks.broken && I) I.setAside = true;
  if ((level === 'bruised' || level === 'broken') && I) I.ceiling = Math.max(0, I.ceiling - 1);
  Memory.add(S.memory, now, 'marks', { level }, level === 'none' ? 0.1 : 0.3);
  return Marks.now(S.marks, now);
}
const cream = (S, now) => { if (S.marks) Marks.cream(S.marks, now); };
function healed(S, now) { if (S.marks) S.marks.broken = false; for (const I of S.impls) I.setAside = false; }
// ── Ill, impaired, red, away ──
// (a consequence not yet given is put back: what it answers waits, and an early night set for it is undone)
function drop(S) {
  const D = S.due; if (!D || D.step === 'aftercare' || D.step === 'fair') return;
  if (D.plan.kind === 'earlyBed' && S.days[D.day]) S.days[D.day].earlyBed = 0;
  S.due = null;
}
function ill(S, now) { if (!S.states.ill) { S.states.ill = { since: now }; Memory.add(S.memory, now, 'ill', {}, 0.3); } drop(S); }
// (well again: attitude that waited longer than a week is a warning now)
function well(S, now) {
  const I = S.states.ill; if (!I) return;
  for (const b of S.breaches) if (b.status === 'owed' && b.duringIll && now - b.t > ILL_WEEK) b.warnOnly = true;
  S.states.ill = null; Memory.add(S.memory, now, 'well', {}, 0.2);
}
function impaired(S, now) { if (!S.states.impaired) S.states.impaired = { since: now }; drop(S); }
function sober(S, now) { S.states.impaired = null; }
function red(S, now) { if (!S.states.red) { S.states.red = { since: now }; S.limits.lastRed = now; S.trust.reds.push(now); Memory.add(S.memory, now, 'red', { paused: true }, 0.6); } if (S.focus) focusEnd(S, now); drop(S); }
function green(S, now) { S.states.red = null; }
function away(S, now, until) { if (!S.states.away) S.states.away = { since: now }; if (until != null) S.states.away.until = until; }
function back(S, now) { S.states.away = null; }
// ── Implements ──
function addImpl(S, now, I) { I.added = now; S.impls.push(I); Memory.add(S.memory, now, 'impl', { kind: I.kind }, 0.3); return I; }
function calibrated(S, now, id, way, report) {
  const I = S.impls.find(x => x.id === id); if (!I) return null;
  Impl.calibrate(I, way, report, now);
  if (Impl.ready(I, S.terms.ways) && I.state === 'calibrate') I.state = 'ready';
  return I;
}
function retire(S, id) { const I = S.impls.find(x => x.id === id); if (I && I.kind !== 'hand') I.state = 'retired'; }
function notToday(S, now, id) { const I = S.impls.find(x => x.id === id); if (I) I.notToday = today(S, now); }
// ── The serious talk ──
// (out of character, when it's going badly: reds, a lot of breaches, or a list that keeps growing)
// (reds: two in a week. misses: nearly half your task rules missed this week. list: five or more owed at once. Not again within a week)
function talkDue(S, now) {
  if (S.talk.last != null && now - S.talk.last < 7 * DAY) return null;
  if (S.trust.reds.filter(x => now - x < 7 * DAY).length >= 2) return 'reds';
  const missed = S.breaches.filter(b => now - b.t < 7 * DAY && b.kind === 'task' && b.status !== 'forgiven' && (b.how === 'missed' || b.how === 'late')).length;
  if (missed >= Math.max(6, Math.ceil(0.45 * 7 * S.rules.filter(r => r.on).length))) return 'misses';
  if (owedAll(S).length >= 5) return 'list';
  return null;
}
function talkCheck(S, now) { S.talk.due = talkDue(S, now); }
// (what you decide together: lighter (task rules a step more relaxed, a shorter focus block, and what's owed becomes warnings); a pause of
// three days; or carry on as you are)
function talk(S, now, choice) {
  if (choice === 'lighter') {
    for (const r of S.rules) {
      if (r.strictness === 'strict') r.strictness = 'firm'; else if (r.strictness === 'firm') r.strictness = 'relaxed';
      if (r.type === 'focus') r.params.minutes = Math.max(10, r.params.minutes - 5);
    }
    for (const b of owedAll(S)) b.warnOnly = true;
  } else if (choice === 'pause') { away(S, now); S.states.away.until = now + 3 * DAY; }
  S.talk.last = now; S.talk.due = null;
  Memory.add(S.memory, now, 'talk', { choice }, 0.7);
}
// (days running without a breach, forgiven ones aside)
function run(S, now) {
  const last = S.breaches.filter(b => b.status !== 'forgiven' && !b.playful).reduce((m, b) => Math.max(m, b.t), S.made);
  return Math.floor((now - last) / DAY);
}
// (a save restored from a backup picks up from now: the time in between wasn't lived here, so nothing is caught for it. An absence that's
// ended since has ended, and a focus block or corner left running in it is let go, uncounted)
function resume(S, now) {
  if (S.clock.t < now) S.clock.t = now;
  const A = S.states.away; if (A && A.until != null && A.until <= now) S.states.away = null;
  S.focus = null;
  if (S.due) { delete S.due.cornerAt; delete S.due.cornerSeen; }
  S.news = [];
  talkCheck(S, now);
  return S;
}
const takeNews = S => { const n = S.news; S.news = []; return n; };

const api = { V, LAPSE, ILL_WEEK, RED_REST, GATES, create, advance, today, rec, breach, checkIn, bed, debrief, ownUp, focusStart, focusEnd,
  owed, owedAll, waiting, sevOf, edge, impactOk, tierOk, gateReady, raise, decide, respond, readiness, given, redStop, noteRed, cornerLeft, approach, aftercare, fair,
  marks, cream, healed, drop, ill, well, impaired, sober, red, green, away, back, addImpl, calibrated, retire, notToday, talkDue, talk, run, resume, news: takeNews };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.World = api;
})(typeof window !== 'undefined' ? window : globalThis);
