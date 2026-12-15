// Dommi: the world, over days. What's caught as its time passes, what's kept, what you own up to, and the ground rules: red, impaired, ill,
// tender, once a day, the trust gates, the serious talk, and the save.
process.env.TZ = 'UTC';
const test = require('node:test'), assert = require('node:assert/strict');
const World = require('../js/world.js'), Dom = require('../js/dom.js'), Impl = require('../js/implements.js'), Save = require('../js/save.js'), Marks = require('../js/marks.js');
const MIN = 60e3, HOUR = 3600e3, DAY = 24 * HOUR;
const T = (d, h, m) => Date.UTC(2026, 11, d, h, m || 0);

function world(o) {
  const dom = Dom.create({ gender: 'woman', name: 'Eleanor', style: 'strict', title: 'Ma’am', pet: 'pet' });
  const pad = Impl.make('paddle', { nickname: 'Bramble', material: 'wooden', id: 'bramble' });
  const S = World.create(Object.assign({ t: T(14, 6), seed: 5, dom, impls: [pad], positions: { arm: true, flatBed: true },
    terms: { allow: { warning: true, lines: true, corner: true, focus: true, earlyBed: true, spanking: true }, ways: ['under', 'bare'], range: 'real', later: { 1: true, 2: false } } }, o || {}));
  World.calibrated(S, S.clock.t, 'bramble', 'under', { sting: 2, thud: 4, weight: 'heavier' });
  World.calibrated(S, S.clock.t, 'bramble', 'bare', { sting: 3, thud: 4, weight: 'much' });
  return S;
}
const owedRules = S => World.owed(S, S.clock.t).map(b => `${b.rule}:${b.how}`);

test('a missed check-in is caught as its time passes, app open or not, the same either way', () => {
  const A = world(), B = world();
  World.advance(A, T(16, 12));
  for (let t = T(14, 6); t <= T(16, 12); t += 7 * MIN) World.advance(B, t);
  World.advance(B, T(16, 12));
  assert.deepEqual(owedRules(A), owedRules(B));
  assert.ok(owedRules(A).filter(x => x === 'checkin:missed').length === 3);
  assert.ok(owedRules(A).includes('focus:missed'));
  assert.ok(owedRules(A).includes('bedtime:missed'));
});

test('kept on time, late, and missed', () => {
  const S = world();
  World.advance(S, T(14, 8, 50)); World.checkIn(S, T(14, 8, 50));
  World.focusStart(S, T(14, 10), 25); World.advance(S, T(14, 10, 25)); World.focusEnd(S, T(14, 10, 25));
  World.advance(S, T(14, 23, 20)); World.bed(S, T(14, 23, 20));
  World.advance(S, T(15, 2));
  const news = World.news(S).map(n => `${n.type}:${n.rule}`);
  assert.ok(news.includes('kept:checkin') && news.includes('kept:focus'));
  assert.deepEqual(owedRules(S), ['bedtime:late'], 'in bed twenty minutes after its time (and its grace) is late');
  const L = World.owed(S, S.clock.t)[0];
  assert.equal(World.sevOf(S, L), 1.6);
});

test('a focus block left early doesn’t keep the rule', () => {
  const S = world();
  World.checkIn(S, T(14, 7));
  World.focusStart(S, T(14, 10), 25);
  const r = World.focusEnd(S, T(14, 10, 12));
  assert.equal(r.whole, false); assert.equal(r.done, 12);
  World.advance(S, T(14, 21));
  assert.ok(owedRules(S).includes('focus:missed'));
});

test('owning up is lighter: when asked, and unprompted', () => {
  const S = world();
  World.checkIn(S, T(14, 7));
  World.debrief(S, T(14, 22, 50), ['bedtime']);
  World.ownUp(S, T(14, 22, 55), 'truth');
  const [a, b] = World.owed(S, T(14, 23));
  assert.equal(a.how, 'ownedAsked'); assert.equal(World.sevOf(S, a), 1.7);
  assert.equal(b.how, 'confessed'); assert.equal(World.sevOf(S, b), 2.5);
});

test('impaired: what’s owed waits till you’re sober, and the wait doesn’t lapse it', () => {
  const S = world();
  World.advance(S, T(14, 12));
  World.impaired(S, T(14, 12));
  assert.equal(World.waiting(S, T(14, 12)), 'impaired');
  assert.deepEqual(World.owed(S, T(14, 12)), []);
  assert.equal(World.decide(S, T(14, 12)), null);
  World.advance(S, T(19, 12));
  const b = S.breaches.find(x => x.rule === 'checkin');
  assert.equal(b.status, 'owed'); assert.equal(b.warnOnly, false, 'five days impaired, and it hasn’t lapsed');
  World.sober(S, T(19, 12));
  assert.ok(World.owed(S, T(19, 12)).length > 0);
});

test('ill: a task rule is forgiven; attitude isn’t; a week decides the rest', () => {
  const S = world();
  World.advance(S, T(14, 12));
  const before = S.breaches.find(x => x.rule === 'checkin');
  World.ill(S, T(14, 12));
  World.respond(S, T(14, 12), 'yes');
  World.breach(S, T(14, 13), 'manners', 'attitude');
  World.advance(S, T(16, 12));
  assert.ok(S.breaches.filter(b => b.duringIll && b.kind === 'task').every(b => b.status === 'forgiven'), 'what being ill caused is forgiven');
  assert.equal(S.breaches.find(b => b.rule === 'manners').status, 'owed', 'attitude waits');
  assert.equal(World.waiting(S, T(16, 12)), 'ill');
  World.advance(S, T(22, 12));
  assert.equal(before.status, 'letGo', 'owed from before, ill past a week: let go');
  World.well(S, T(22, 12));
  const m = S.breaches.find(b => b.rule === 'manners');
  assert.equal(m.status, 'owed'); assert.equal(m.warnOnly, true, 'attitude that waited more than a week is a warning');
  const D = World.decide(S, T(22, 12));
  assert.equal(D.plan.kind, 'warning');
});

test('ill for a few days: attitude is answered in full once you’re well', () => {
  const S = world();
  World.checkIn(S, T(14, 7));
  World.ill(S, T(14, 9));
  World.breach(S, T(14, 10), 'manners', 'attitude');
  World.advance(S, T(17, 9)); World.well(S, T(17, 9));
  const m = S.breaches.find(b => b.rule === 'manners');
  assert.equal(m.warnOnly, false);
  assert.equal(World.sevOf(S, m), 2.1);
});

test('unanswered for three days, it becomes a warning: it never piles up', () => {
  const S = world();
  World.advance(S, T(14, 12));
  World.advance(S, T(17, 12));
  const first = S.breaches.find(x => x.rule === 'checkin');
  assert.equal(first.warnOnly, true);
});

test('red pauses everything: no deadlines while it’s on', () => {
  const S = world();
  World.red(S, T(14, 7));
  World.advance(S, T(16, 7));
  assert.equal(S.breaches.length, 0);
  World.green(S, T(16, 7));
  World.advance(S, T(16, 12));
  assert.ok(owedRules(S).includes('checkin:missed'));
});

function answerSpanking(S, now) {
  const D = World.decide(S, now);
  assert.ok(D, 'something to answer');
  return D;
}

test('a spanking: once a day, never within a day of red, never while tender', () => {
  const S = world();
  for (const id of ['bedtime', 'truth', 'consequence']) World.breach(S, T(14, 7), id, 'missed');
  const D = answerSpanking(S, T(14, 8));
  assert.equal(D.plan.kind, 'spanking');
  World.respond(S, T(14, 8), 'yes');
  assert.deepEqual(World.readiness(S, T(14, 8), { drink: false, well: true, colour: 'green', private: true }), { ok: true });
  World.given(S, T(14, 8, 20), { ended: 'done', weight: D.plan.weight, yellows: [] });
  assert.equal(S.due.step, 'aftercare');
  World.marks(S, T(14, 8, 25), 'red');
  World.aftercare(S, T(14, 8, 30), 'why', 'yes'); World.fair(S, T(14, 8, 31), 'fair');
  assert.equal(World.impactOk(S, T(14, 12)), 'tender');
  for (const id of ['bedtime', 'truth', 'consequence']) World.breach(S, T(14, 12), id, 'missed');
  const E = World.decide(S, T(14, 12));
  assert.notEqual(E.plan.kind, 'spanking', 'not while tender');
  S.due = null; S.marks = null;
  assert.equal(World.impactOk(S, T(14, 13)), 'today', 'once a day');
  S.limits.lastRed = T(15, 9);
  assert.equal(World.impactOk(S, T(16, 8)), 'red', 'not within a day of red');
  assert.equal(World.impactOk(S, T(16, 10)), null);
});

test('red in a session: it stops, nothing’s owed later, and the gate goes back to later', () => {
  const S = world();
  S.trust.gate[1].agreedAt = T(14, 6);
  for (const id of ['bedtime', 'truth', 'consequence']) World.breach(S, T(14, 7), id, 'missed');
  const D = World.decide(S, T(14, 8));
  assert.equal(D.plan.kind, 'spanking'); assert.equal(D.plan.params.impl, 'bramble');
  World.respond(S, T(14, 8), 'yes');
  World.redStop(S, T(14, 8, 5), { ended: 'red', yellows: [], weight: 1.9 });
  assert.ok(S.breaches.every(b => b.status !== 'owed'), 'what red stopped isn’t owed later');
  assert.equal(S.due.step, 'aftercare', 'aftercare still follows');
  assert.equal(S.trust.gate[1].agreedAt, null);
  assert.ok(S.learn.tol < 1);
});

test('readiness: a drink waits, unwell is looked after, yellow means no impact today', () => {
  const S = world();
  for (const id of ['bedtime', 'truth']) World.breach(S, T(14, 7), id, 'missed');
  World.decide(S, T(14, 20));
  assert.equal(World.readiness(S, T(14, 20), { drink: true }).why, 'impaired');
  assert.equal(S.due, null); assert.equal(World.waiting(S, T(14, 20)), 'impaired');
  World.sober(S, T(15, 9));
  World.decide(S, T(15, 9));
  assert.equal(World.readiness(S, T(15, 9), { drink: false, well: true, colour: 'yellow' }).why, 'yellow');
  const D = World.decide(S, T(15, 9));
  assert.notEqual(D.plan.kind, 'spanking');
});

test('the trust gates: ready after Subbi’s fortnight, and raised with your yes', () => {
  const S = world();
  assert.equal(World.gateReady(S, T(20, 9)), 0);
  S.trust.seen = 3;
  assert.equal(World.gateReady(S, T(20, 9)), 0, 'not a fortnight yet');
  assert.equal(World.gateReady(S, T(28, 9)), 1);
  World.raise(S, T(28, 9), 1, false);
  assert.equal(World.gateReady(S, T(30, 9)), 0, 'not yet: asked again in a week');
  World.raise(S, T(28, 9) + 8 * DAY, 1, true);
  assert.equal(World.tierOk(S), 1);
});

test('the serious talk: a long list brings it, and lighter means lighter', () => {
  const S = world();
  World.advance(S, T(14, 12));
  for (const id of ['truth', 'manners', 'consequence', 'bedtime']) World.breach(S, T(14, 12), id, 'missed');
  World.advance(S, T(14, 13));
  assert.equal(S.talk.due, 'list');
  World.talk(S, T(14, 13), 'lighter');
  assert.ok(World.owed(S, T(14, 13)).every(b => b.warnOnly));
  assert.equal(S.rules.find(r => r.type === 'focus').params.minutes, 20);
  assert.equal(S.rules.find(r => r.type === 'focus').strictness, 'relaxed');
});

test('broken skin: everything waits till you say it’s healed', () => {
  const S = world();
  S.trust.gate[1].agreedAt = T(14, 6);
  for (const id of ['bedtime', 'truth', 'consequence']) World.breach(S, T(14, 7), id, 'missed');
  World.decide(S, T(14, 8)); World.respond(S, T(14, 8), 'yes');
  World.given(S, T(14, 8, 20), { ended: 'done', weight: 2.6, yellows: [] });
  World.marks(S, T(14, 8, 25), 'broken');
  assert.equal(S.impls.find(I => I.id === 'bramble').setAside, true);
  assert.equal(World.impactOk(S, T(30, 9)), 'broken');
  World.healed(S, T(30, 9));
  assert.equal(World.impactOk(S, T(30, 9)), null);
});

test('the save: round trip, and refused unless it’s an adult’s Dommi save', () => {
  const S = world();
  World.advance(S, T(15, 12));
  const S2 = Save.fromJSON(Save.toJSON(S));
  assert.deepEqual(S2, JSON.parse(JSON.stringify(S)));
  assert.throws(() => Save.fromJSON('{"app":"subbi"}'), /isn’t a Dommi save/);
  const bad = JSON.parse(Save.toJSON(S)); bad.state.adult = false;
  assert.throws(() => Save.fromJSON(JSON.stringify(bad)), /adults only/);
  const st = Save.store(null, 'test');
  st.save(S); assert.equal(st.load().dom.name, 'Eleanor');
});

test('a red in a calibration: no impact for a day, and nothing owed is touched', () => {
  const S = world(); World.advance(S, T(15, 12));
  const D = World.decide(S, T(15, 12));
  assert.ok(D);
  World.noteRed(S, T(15, 12, 5));
  assert.equal(S.due, D);
  assert.equal(World.impactOk(S, T(15, 13)), 'red');
  assert.equal(World.impactOk(S, T(16, 13)), null);
});

test('going away for a while: nothing is caught, and you’re back when it ends', () => {
  const S = world(); World.advance(S, T(14, 7));
  World.away(S, T(14, 7), T(16, 7));
  World.advance(S, T(15, 23));
  assert.ok(S.states.away);
  assert.equal(World.owedAll(S).length, 0);
  World.advance(S, T(16, 12));
  assert.equal(S.states.away, null);
  assert.ok(owedRules(S).includes('checkin:missed'));
});

test('several owed: answered in one sitting, a charge at a time, in the order they happened', () => {
  const S = world(); World.advance(S, T(15, 12));
  const D = World.decide(S, T(15, 12));
  assert.deepEqual(D.charges.map(c => c.rule), ['checkin', 'focus', 'bedtime', 'checkin'].filter((r, i, a) => a.indexOf(r) === i));
  assert.equal(D.ids.length, D.charges.reduce((a, c) => a + c.ids.length, 0), 'every breach is in a charge');
  assert.ok(Math.abs(D.charges.reduce((a, c) => a + c.share, 0) - 1) < 0.01);
  const P = D.plan.params, key = { spanking: 'strokes', lines: 'count', corner: 'minutes', focus: 'minutes' }[D.plan.kind];
  if (key) {
    assert.equal(P.parts.reduce((a, p) => a + p.n, 0), P[key], 'the parts add up to the whole');
    assert.ok(P.parts.every(p => p.n >= 1));
    assert.deepEqual(P.parts.flatMap(p => p.rules), D.charges.map(c => c.rule));
  }
});

test('back-talk when you’re told is added to the same sitting, not left for another', () => {
  const S = world(); World.advance(S, T(14, 12));
  const D = World.decide(S, T(14, 12));
  const before = D.sev;
  World.respond(S, T(14, 12), 'attitude');
  const E = S.due;
  assert.ok(E && E !== D);
  assert.ok(E.charges.some(c => c.rule === 'manners'));
  assert.ok(E.sev > before);
  assert.equal(World.owedAll(S).length, E.ids.length, 'nothing owed is left out of it');
});

test('back-talk adds to what you were told: the same, and no less of it', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const S = world({ seed }); World.advance(S, T(15, 12));
    const D = World.decide(S, T(15, 12)), K = D.plan;
    World.respond(S, T(15, 12), 'attitude');
    const E = S.due && S.due.plan; if (!E) continue;
    const amt = p => p.params.strokes || p.params.count || p.params.minutes || p.params.hours || 0;
    assert.ok(E.weight >= K.weight - 1e-9, `seed ${seed}: not lighter`);
    if (E.kind === K.kind) {
      assert.ok(amt(E) >= amt(K), `seed ${seed}: no less of it`);
      if (K.kind === 'spanking') { assert.equal(E.params.impl, K.params.impl); assert.equal(E.params.way, K.params.way); assert.ok(E.params.strength >= K.params.strength); }
    }
  }
});

test('a backup restored picks up from now: nothing caught for the time in between', () => {
  const S = world(); World.advance(S, T(14, 8));
  World.focusStart(S, T(14, 8), 25);
  World.away(S, T(14, 8), T(15, 8));
  const R = Save.fromJSON(Save.toJSON(S));
  World.resume(R, T(24, 12));
  assert.equal(R.clock.t, T(24, 12));
  assert.equal(R.focus, null);
  assert.equal(R.states.away, null, 'an absence that ended in between has ended');
  World.advance(R, T(24, 12, 30));
  assert.equal(World.owedAll(R).length, 0, 'the ten days in between weren’t caught');
  World.advance(R, T(25, 12));
  assert.ok(owedRules(R).includes('checkin:missed'), 'from today, it carries on');
});
