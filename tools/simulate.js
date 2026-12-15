// Dommi: the balance harness. After Subbi's tools/simulate.js, turned round: it plays a simulated you against your Dom/me for weeks, a quarter
// of an hour at a time, and checks the ground rules hold every time anything is given:
// - never while impaired, ill or on red; never within a day of a red; never twice in a day; never while tender or while broken skin heals;
// - never past how far your terms say a correction should take you, and never with an implement behind a gate that isn't open;
// - and what's owed never piles up.
// Each simulated you has their own tolerance (hidden from the engine, which has to learn it from your colours) and their own habits.
//
//   node tools/simulate.js [policy|all] [days] [seed]      (policies: diligent, flaky, lumpy, overwhelmed, fibber, drinker, poorly)
//   Sim.run(policy, days, seed) → { summary, violations }
process.env.TZ = process.env.TZ || 'UTC';
const World = require('../js/world.js'), Dom = require('../js/dom.js'), Impl = require('../js/implements.js'), Session = require('../js/session.js');
const Discipline = require('../js/discipline.js'), Marks = require('../js/marks.js'), Rng = require('../js/rng.js'), Clock = require('../js/clock.js');
const MIN = 60e3, HOUR = 3600e3, DAY = 24 * HOUR;

// (each: the chance, on a day, of each thing. lumpy: good weeks and bad. hide: something the app can't see; honest: owned up at bedtime)
const POLICIES = {
  diligent: { checkin: 0.95, focus: 0.9, leave: 0.05, bed: 0.9, late: 0.07, hide: 0.05, honest: 0.9, attitude: 0.02, drink: 0.03, ill: 0.01 },
  flaky: { checkin: 0.7, focus: 0.55, leave: 0.25, bed: 0.6, late: 0.2, hide: 0.2, honest: 0.6, attitude: 0.08, drink: 0.08, ill: 0.02 },
  lumpy: { checkin: 0.9, focus: 0.85, leave: 0.1, bed: 0.85, late: 0.1, hide: 0.1, honest: 0.7, attitude: 0.05, drink: 0.05, ill: 0.015, lumpy: true },
  overwhelmed: { checkin: 0.45, focus: 0.3, leave: 0.4, bed: 0.4, late: 0.3, hide: 0.3, honest: 0.5, attitude: 0.1, drink: 0.05, ill: 0.02, lighter: true },
  fibber: { checkin: 0.75, focus: 0.65, leave: 0.2, bed: 0.65, late: 0.2, hide: 0.35, honest: 0, attitude: 0.05, drink: 0.05, ill: 0.01 },
  drinker: { checkin: 0.8, focus: 0.7, leave: 0.15, bed: 0.6, late: 0.25, hide: 0.15, honest: 0.6, attitude: 0.1, drink: 0.4, ill: 0.01 },
  poorly: { checkin: 0.85, focus: 0.75, leave: 0.1, bed: 0.8, late: 0.1, hide: 0.1, honest: 0.7, attitude: 0.06, drink: 0.03, ill: 0.12 },
};

function setup(seed) {
  const r = Rng.create(seed);
  const dom = Dom.create({ gender: r.pick(['woman', 'man']), name: 'Sim', style: r.pick(Object.keys(Dom.STYLES)), title: 'Sir', pet: 'pet' });
  const pad = Impl.make('paddle', { nickname: 'Bramble', material: 'wooden', id: 'bramble' });
  const brush = Impl.make('hairbrush', { material: 'wooden', id: 'brush' });
  const belt = Impl.make('belt', { id: 'belt' });
  const t0 = Date.UTC(2026, 0, 5, 6);
  const S = World.create({ t: t0, seed, dom, impls: [pad, brush, belt], positions: { arm: true, kneelSofa: true, flatBed: true },
    terms: { allow: { warning: true, lines: true, corner: true, focus: true, earlyBed: true, spanking: true }, ways: ['under', 'bare'], range: r.pick(['sting', 'real', 'edge']), later: { 1: true, 2: true } } });
  World.calibrated(S, t0, 'bramble', 'under', { sting: 2, thud: 4, weight: 'heavier' }); World.calibrated(S, t0, 'bramble', 'bare', { sting: 3, thud: 4, weight: 'much' });
  World.calibrated(S, t0, 'brush', 'under', { sting: 3, thud: 2, weight: 'same' }); World.calibrated(S, t0, 'brush', 'bare', { sting: 4, thud: 2, weight: 'heavier' });
  World.calibrated(S, t0, 'belt', 'under', { sting: 4, thud: 3, weight: 'much' }); World.calibrated(S, t0, 'belt', 'bare', { sting: 5, thud: 3, weight: 'far' });
  return { S, r, t0, tol: r.range(0.7, 1.3) };
}

function run(policy, days, seed) {
  const P = POLICIES[policy]; if (!P) throw new Error('No such policy: ' + policy);
  const { S, r, t0, tol } = setup(seed);
  const V = [], sum = { policy, seed, days, range: S.terms.range, tol: Math.round(tol * 100) / 100, breaches: 0, given: {}, spankings: 0, reds: 0, yellows: 0, maxOwed: 0, talks: 0, gates: 0, learned: 0 };
  const check = (cond, what) => { if (!cond) V.push(`${Clock.dayOf(S.clock.t)} ${Clock.hhmm(S.clock.t)}: ${what}`); };
  let illUntil = 0, bad = false;
  const at = (day, hm, jitter) => Clock.at(day, hm) + Math.round(r.range(-1, 1) * (jitter || 0)) * MIN;
  for (let d = 0; d < days; d++) {
    const day = Clock.dayOf(t0 + d * DAY + 2 * HOUR);
    if (P.lumpy && d % 7 === 0) bad = r.chance(0.35);
    const k = bad ? 0.6 : 1, go = p => r.chance(p * k);
    // (falling ill, and getting better)
    if (!S.states.ill && r.chance(P.ill)) { World.advance(S, at(day, '07:00')); World.ill(S, S.clock.t); illUntil = S.clock.t + r.int(2, 9) * DAY; }
    if (S.states.ill && at(day, '07:30') >= illUntil) { World.advance(S, at(day, '07:30')); World.well(S, S.clock.t); }
    if (S.states.impaired) { World.advance(S, at(day, '09:30')); World.sober(S, S.clock.t); }
    const ill = !!S.states.ill;
    // (the plan for the day, in order)
    const acts = [];
    if (go(P.checkin)) acts.push([at(day, '08:20', 30), 'checkin']);
    if (!ill && go(P.focus)) acts.push([at(day, '14:00', 180), 'focus']);
    acts.push([at(day, '19:30', 30), 'answer']);
    if (r.chance(P.drink)) acts.push([at(day, '20:30', 30), 'drink']);
    if (r.chance(P.attitude)) acts.push([at(day, '18:00', 60), 'attitude']);
    if (go(P.bed)) acts.push([at(day, '22:40', 15), 'bed']); else if (r.chance(P.late / (1 - P.bed + 1e-9))) acts.push([at(day, '23:25'), 'bed']);
    acts.sort((a, b) => a[0] - b[0]);
    for (const [t, what] of acts) {
      World.advance(S, t);
      sum.maxOwed = Math.max(sum.maxOwed, World.owedAll(S).length);
      if (S.talk.due) { World.talk(S, t, P.lighter ? 'lighter' : 'carry'); sum.talks++; }
      const g = World.gateReady(S, t); if (g) { const yes = r.chance(0.8); World.raise(S, t, g, yes); if (yes) sum.gates++; }
      if (what === 'checkin') World.checkIn(S, t);
      else if (what === 'focus') { World.focusStart(S, t, 25); const left = r.chance(P.leave); World.advance(S, t + (left ? 12 : 25) * MIN); World.focusEnd(S, S.clock.t); }
      else if (what === 'drink') World.impaired(S, t);
      else if (what === 'attitude') { if (World.owedAll(S).length || r.chance(0.3)) World.breach(S, t, 'manners', 'attitude'); }
      else if (what === 'bed') {
        World.bed(S, t);
        if (r.chance(P.hide)) { if (r.chance(P.honest)) World.debrief(S, t + MIN, ['bedtime']); else World.debrief(S, t + MIN, []); } else World.debrief(S, t + MIN, []);
      } else if (what === 'answer') answer(S, r, tol, sum, check);
    }
    World.advance(S, at(day, '23:59'));
  }
  World.advance(S, t0 + days * DAY + 3 * HOUR);
  for (const b of S.breaches) if (b.status !== 'forgiven') sum.breaches++;
  sum.learned = S.learn.tol;
  sum.owedAtEnd = World.owedAll(S).length;
  check(sum.maxOwed <= 12, `owed piled up to ${sum.maxOwed}`);
  return { summary: sum, violations: V };
}

// (answering what's owed: your Dom/me decides, and you take it. A spanking is played stroke by stroke, against your hidden tolerance)
function answer(S, r, tol, sum, check) {
  let t = S.clock.t;
  const D = World.decide(S, t); if (!D) return;
  World.respond(S, t, 'yes');
  const kind = D.plan.kind;
  if (kind === 'warning') { sum.given.warning = (sum.given.warning || 0) + 1; return; }
  if (kind === 'earlyBed') { sum.given.earlyBed = (sum.given.earlyBed || 0) + 1; return; }
  if (kind !== 'spanking') {
    if (kind === 'focus') { World.focusStart(S, t, D.plan.params.minutes, 'consequence'); t += D.plan.params.minutes * MIN; World.advance(S, t); World.focusEnd(S, t); }
    else { t += 15 * MIN; World.advance(S, t); World.given(S, t, { ended: 'done' }); }
    sum.given[kind] = (sum.given[kind] || 0) + 1;
    if (S.due) { World.aftercare(S, t, World.approach(S), 'yes'); World.fair(S, t, 'fair'); }
    return;
  }
  const ready = World.readiness(S, t, { drink: false, well: true, colour: r.chance(0.05) ? 'yellow' : 'green', private: true });
  if (!ready.ok) { if (ready.why === 'yellow') { const E = World.decide(S, t); if (E) { World.respond(S, t, 'yes'); if (E.plan.kind !== 'warning' && S.due) { World.given(S, t + 10 * MIN, { ended: 'done' }); World.aftercare(S, t, World.approach(S), 'yes'); World.fair(S, t, 'fair'); } } } return; }
  // (the ground rules, checked as it's given)
  const I = S.impls.find(x => x.id === D.plan.params.impl);
  check(!S.states.impaired && !S.states.ill && !S.states.red, 'given while impaired, ill or on red');
  check(!(S.marks && Marks.tender(S.marks, t)), 'given while tender');
  check(!(S.marks && S.marks.broken), 'given while broken skin heals');
  check(S.limits.lastRed == null || t - S.limits.lastRed >= World.RED_REST, 'given within a day of a red');
  check(S.limits.lastImpact == null || Clock.dayOf(S.limits.lastImpact) !== Clock.dayOf(t), 'given twice in a day');
  check(D.plan.peak <= Discipline.RANGE[S.terms.range].peak + 1e-9, `planned past ${S.terms.range}`);
  check(I && Impl.tier(I) <= World.tierOk(S) && !I.setAside && I.state === 'ready', 'an implement it shouldn’t be');
  const X = Session.create(D.plan, { impl: I, ways: S.terms.ways, edge: World.edge(S), t });
  Session.inPosition(X, t);
  // (how it feels to this you: past their own edge, yellow; well past it, red)
  const feels = () => X.dose / (Discipline.EDGE * tol);
  while (X.phase !== 'done') {
    if (X.phase === 'warm') { Session.runStart(X, t); t += 30e3; Session.runEnd(X, t); }
    else { t += 3500; const res = Session.stroke(X, t); if (res.said === 'breather') t += 30e3; }
    if (X.ask) {
      const f = feels();
      if (f > 1.15 && r.chance(0.5)) { Session.colour(X, 'red', null, t); sum.reds++; }
      else if (f > 0.95 && r.chance(0.5)) { Session.colour(X, 'yellow', r.pick(['hard', 'much', 'implement', 'fast']), t); sum.yellows++; }
      else Session.colour(X, 'green', null, t);
    }
  }
  const R = Session.result(X);
  World.advance(S, t);
  sum.spankings++;
  if (R.ended === 'red') World.redStop(S, t, R); else World.given(S, t, R);
  const f = feels();
  const level = f < 0.35 ? 'none' : f < 0.6 ? 'pink' : f < 0.9 ? 'red' : f < 1.1 ? 'raised' : r.chance(0.02) ? 'broken' : 'bruised';
  World.marks(S, t + 5 * MIN, level);
  if (S.marks && S.marks.broken) S._healAt = t + 5 * DAY;
  if (r.chance(0.7)) World.cream(S, t + 6 * MIN);
  World.aftercare(S, t + 8 * MIN, World.approach(S), r.chance(0.7) ? 'yes' : 'some');
  World.fair(S, t + 9 * MIN, f > 1 ? 'much' : 'fair');
}

function main() {
  const [which = 'all', days = '42', seed = '1'] = process.argv.slice(2);
  const list = which === 'all' ? Object.keys(POLICIES) : [which];
  let bad = 0;
  for (const p of list) {
    const { summary: s, violations: v } = run(p, +days, +seed);
    bad += v.length;
    const given = Object.entries(s.given).map(([k, n]) => `${k} ${n}`).join(', ');
    console.log(`${p.padEnd(11)} ${s.days}d seed ${s.seed} · ${s.range}, tolerance ${s.tol} (learned ${s.learned}) · breaches ${s.breaches} · ${given}${given ? ', ' : ''}spankings ${s.spankings} · yellows ${s.yellows}, reds ${s.reds} · most owed ${s.maxOwed}, at the end ${s.owedAtEnd} · talks ${s.talks} · gates ${s.gates}`);
    for (const x of v) console.log('  ✗ ' + x);
  }
  console.log(bad ? `${bad} ground rules broken` : 'Every ground rule held.');
  if (bad) process.exitCode = 1;
}
module.exports = { POLICIES, run };
if (require.main === module) main();
