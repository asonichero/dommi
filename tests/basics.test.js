// Dommi: the small pieces. The day and its clock, your Dom/me, your implements and positions, and Subbi's scale.
process.env.TZ = 'UTC';
const test = require('node:test'), assert = require('node:assert/strict');
const Clock = require('../js/clock.js'), Dom = require('../js/dom.js'), Impl = require('../js/implements.js'), Discipline = require('../js/discipline.js');
const Rules = require('../js/rules.js'), Marks = require('../js/marks.js'), Lines = require('../js/lines.js'), Rng = require('../js/rng.js');
const T = (d, h, m) => Date.UTC(2026, 11, d, h, m || 0);

test('a day runs from four in the morning', () => {
  assert.equal(Clock.dayOf(T(15, 3, 59)), '2026-12-14');
  assert.equal(Clock.dayOf(T(15, 4, 0)), '2026-12-15');
  assert.equal(Clock.at('2026-12-14', '00:30'), T(15, 0, 30));
  assert.equal(Clock.at('2026-12-14', '23:00'), T(14, 23, 0));
  assert.equal(Clock.said(T(14, 22, 30)), 'half ten');
  assert.equal(Clock.addMinutes('00:30', -60), '23:30');
});

test('your Dom/me: named, gendered, and in their pronouns', () => {
  const d = Dom.create({ gender: 'man', name: '  Julian ', style: 'cool', title: 'Sir', pet: 'pet' });
  assert.equal(d.name, 'Julian'); assert.equal(d.body, 'm'); assert.equal(d.pronouns, 'he');
  assert.equal(Dom.check(d), null);
  assert.match(Dom.check(Dom.create({ gender: 'woman' })), /name/);
  assert.equal(Dom.pn(d, '{They} said {their} piece.'), 'He said his piece.');
  assert.equal(Dom.pn(Dom.create({ gender: 'woman', pronouns: 'they' }), '{theyre} sure {they} {is}.'), 'they’re sure they are.');
  assert.deepEqual(Dom.suggest('woman', 7, 4), Dom.suggest('woman', 7, 4));
  assert.equal(new Set(Dom.suggest('man', 3, 6)).size, 6);
  for (const n of Dom.suggest('man', 3, 6)) assert.ok(Dom.NAMES.man.includes(n));
});

test('implements: what is refused, and what calibration gives', () => {
  assert.match(Impl.refuse('hanger', 'wooden'), /wooden/);
  assert.match(Impl.refuse('board', 'glass'), /glass/);
  assert.equal(Impl.refuse('hanger', 'wire'), null);
  const p = Impl.make('paddle', { nickname: 'Bramble', material: 'wooden' });
  assert.equal(p.state, 'calibrate');
  assert.equal(Impl.ready(p, ['under', 'bare']), false);
  Impl.calibrate(p, 'under', { sting: 2, thud: 4, weight: 'heavier' });
  Impl.calibrate(p, 'bare', { sting: 3, thud: 4, weight: 'much' });
  assert.equal(Impl.ready(p, ['under', 'bare']), true);
  assert.equal(Impl.factor(p, 'bare', ['under', 'bare']), 2.4);
  // (reported against your hand over underwear, which is Subbi's 0.88 of your bare hand, the reference)
  assert.ok(Math.abs(Impl.factor(p, 'under', ['under', 'bare']) - 1.6 * 0.88) < 1e-9);
  assert.equal(Impl.factor(p, 'under', ['under']), 1.6);
  assert.equal(Impl.add(p), 0.5);
  assert.equal(Impl.tier(p), 1);
  assert.equal(Impl.name(p), 'Bramble');
  // (your hand over underwear is Subbi's 0.88 against your bare hand; over underwear alone, it's the reference)
  assert.equal(Impl.factor(Impl.hand(), 'under', ['under', 'bare']), 0.88);
  assert.equal(Impl.factor(Impl.hand(), 'under', ['under']), 1);
  const h = Impl.make('hanger', { material: 'wire' });
  Impl.calibrate(h, 'bare', { sting: 5, thud: 1, weight: 'heavier' });
  assert.equal(Impl.tier(h), 2, 'sting 5 is behind the belt’s gate');
  assert.equal(Impl.countCap(h), 12);
  assert.deepEqual(Impl.areas(h), ['cheek', 'sitspot'], 'the hanger never goes to the thighs');
  const have = { arm: true, flatBed: true, kneelSofa: true };
  assert.deepEqual(Impl.positions(h, have), ['arm', 'kneelSofa'], 'nothing that needs room to swing while lying flat');
  assert.deepEqual(Impl.positions(p, have).sort(), ['arm', 'flatBed', 'kneelSofa']);
});

test('Subbi’s scale, unchanged', () => {
  const rule = Rules.make('bedtime');
  assert.equal(Discipline.severity({ how: 'missed' }, rule, {}), 2);
  assert.equal(Discipline.severity({ how: 'ownedAsked' }, rule, {}), 1.7);
  assert.equal(Discipline.severity({ how: 'confessed' }, rule, {}), 1.5);
  assert.equal(Discipline.severity({ how: 'attitude', deliberate: true }, Rules.CONDUCT.manners, {}), 2.1);
  assert.equal(Discipline.severity({ how: 'missed' }, rule, { repeats: 5 }), 2.6);
  assert.equal(Discipline.severity({ how: 'missed' }, rule, { again: { weight: 2.0 } }), 2.6);
  assert.equal(Discipline.combine([2, 1.5, 1, 1]), 3.167);
  assert.equal(Discipline.combine([3, 3, 3, 3]), 3.3);
  assert.equal(Discipline.fit(2.0, 2.6).verdict, 'fair');
  assert.equal(Discipline.fit(3.0, 2.0).verdict, 'harsh');
  assert.equal(Discipline.fit(1.0, 2.0).verdict, 'lenient');
  assert.equal(Discipline.weight('lines', { count: 20 }), 0.9);
});

function kit() {
  const pad = Impl.make('paddle', { nickname: 'Bramble', material: 'wooden' });
  Impl.calibrate(pad, 'under', { sting: 2, thud: 4, weight: 'heavier' }); Impl.calibrate(pad, 'bare', { sting: 3, thud: 4, weight: 'much' }); pad.state = 'ready';
  const belt = Impl.make('belt'); Impl.calibrate(belt, 'under', { sting: 4, thud: 3, weight: 'much' }); Impl.calibrate(belt, 'bare', { sting: 5, thud: 3, weight: 'far' }); belt.state = 'ready';
  return [Impl.hand(), pad, belt];
}
const ctx = (sev, o) => Object.assign({ severity: sev, rng: Rng.create(9), terms: { allow: { lines: 1, corner: 1, focus: 1, spanking: 1 }, ways: ['under', 'bare'], range: 'real' },
  impls: kit(), positions: { arm: 1, flatBed: 1 }, style: 'strict', canImpact: true, tierOk: 1, today: 'x' }, o || {});

test('your Dom/me picks what fits, within your terms and never past them', () => {
  for (let s = 0.6; s <= 3.3; s += 0.1) {
    for (const range of ['sting', 'real', 'edge']) {
      const C = ctx(s, { terms: Object.assign({}, ctx(0).terms, { range }) });
      for (const p of Discipline.plans(C)) if (p.kind === 'spanking') {
        assert.ok(p.peak <= Discipline.RANGE[range].peak + 1e-9, `never past ${range}`);
        assert.ok(p.params.strokes >= 4 && p.params.strokes <= 30);
        assert.notEqual(p.params.impl.slice(0, 4), 'belt', 'the belt is behind a gate that isn’t open');
      }
      const best = Discipline.pick(C);
      assert.equal(best.fit.verdict, 'fair', `fair at ${s.toFixed(1)}`);
    }
  }
  assert.ok(Discipline.plans(ctx(3, { canImpact: false })).every(p => p.kind !== 'spanking'), 'no impact when it can’t be given');
  const under = ctx(3, { terms: Object.assign({}, ctx(0).terms, { ways: ['under'] }) });
  for (const p of Discipline.plans(under)) if (p.kind === 'spanking') assert.ok(!p.params.areas.includes('thighs'), 'thighs only if bare is agreed');
  const open = Discipline.plans(ctx(3.3, { tierOk: 2 }));
  assert.ok(open.some(p => p.kind === 'spanking' && p.params.impl.startsWith('belt')), 'with the gate open, the belt can be chosen');
  for (const p of open) if (p.kind === 'spanking' && p.params.impl.startsWith('belt')) assert.deepEqual(p.params.positions, ['arm']);
});

test('marks: fading, tender, cream, and broken skin', () => {
  const t = T(14, 20);
  const M = Marks.report('red', t, { fadeK: 1 });
  assert.ok(Marks.tender(M, t + 3600e3));
  const until = Marks.tenderUntil(M);
  assert.ok(!Marks.tender(M, until + 60e3));
  const C = Marks.report('red', t, { fadeK: 1 }); Marks.cream(C, t);
  assert.ok(Marks.tenderUntil(C) < until - 3 * 3600e3, "cream shortens it");
  const B = Marks.report('bruised', t, { fadeK: 1 });
  assert.ok(Marks.tenderUntil(B) - t > 2 * 24 * 3600e3, "a bruise is days");
  assert.ok(Marks.tender(Marks.report('broken', t), t + 30 * 24 * 3600e3), 'broken skin waits till you say it’s healed');
  assert.ok(!Marks.tender(Marks.report('none', t), t));
});

test('lines: filled, in their style and their pronouns', () => {
  const d = Dom.create({ gender: 'woman', name: 'Eleanor', style: 'playful', title: 'Miss', pet: 'brat' });
  for (let i = 0; i < 10; i++) assert.doesNotMatch(Lines.say(d, 'greet'), /\{/);
  assert.match(Lines.say(d, 'charges', { list: 'bedtime' }), /bedtime|Bedtime/);
  assert.equal(Lines.list(['a', 'b', 'c']), 'a, b and c');
});
