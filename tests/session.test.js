// Dommi: an instructed session. Warm-up first, then the strokes counted one at a time; too quick doesn't count (only so many times); your
// colour asked every few; yellow put right; red ends it at once.
process.env.TZ = 'UTC';
const test = require('node:test'), assert = require('node:assert/strict');
const Session = require('../js/session.js'), Impl = require('../js/implements.js');

function paddle() {
  const p = Impl.make('paddle', { nickname: 'Bramble', material: 'wooden' });
  Impl.calibrate(p, 'bare', { sting: 3, thud: 4, weight: 'much' }); p.state = 'ready';
  return p;
}
const plan = o => Object.assign({ way: 'bare', strength: 1, strokes: 8, warm: 2, position: 'arm', area: 'cheek' }, o || {});

test('warm-up runs, then the count, with your colour asked every four', () => {
  const X = Session.create(plan(), { impl: paddle(), ways: ['bare'], t: 0 });
  assert.equal(X.phase, 'position');
  Session.inPosition(X, 0);
  assert.equal(X.phase, 'warm');
  let t = 1000;
  for (let i = 0; i < 2; i++) { Session.runStart(X, t); t += 30e3; Session.runEnd(X, t); assert.equal(X.ask, true); Session.colour(X, 'green', null, t); }
  assert.equal(X.phase, 'counted');
  const said = [];
  for (let i = 0; i < 8; i++) { t += 2000; const r = Session.stroke(X, t); said.push(r.said || ''); if (r.said === 'colour') Session.colour(X, 'green', null, t); }
  assert.deepEqual(said, ['', '', '', 'colour', '', '', '', 'last']);
  const R = Session.result(X);
  assert.equal(R.ended, 'done'); assert.equal(R.strokes, 8);
  assert.ok(Math.abs(R.dose - (2 * 30 * 0.06 + 8 * 2.4)) < 0.01);
  assert.ok(R.weight > 2.5 && R.weight < 3.1);
});

test('too quick doesn’t count, but only three times', () => {
  const X = Session.create(plan({ warm: 0 }), { impl: paddle(), ways: ['bare'], t: 0 });
  Session.inPosition(X, 0);
  let t = 0; const out = [];
  for (let i = 0; i < 6; i++) { t += 500; out.push(Session.stroke(X, t)); }
  assert.equal(out.filter(r => r.said === 'tooQuick').length, 3);
  assert.equal(X.count, 3);
});

test('yellow is put right: slower, lighter, your hand, a breather', () => {
  const X = Session.create(plan({ warm: 0, strokes: 12 }), { impl: paddle(), ways: ['bare'], t: 0 });
  Session.inPosition(X, 0);
  Session.colour(X, 'yellow', 'fast', 0); assert.equal(X.gap, 3000);
  Session.colour(X, 'yellow', 'hard', 0); assert.equal(X.strength, 0);
  const before = Session.unit(X);
  Session.colour(X, 'yellow', 'implement', 0); assert.equal(X.usingHand, true); assert.ok(Session.unit(X) < before);
  Session.colour(X, 'yellow', 'much', 0);
  assert.equal(Session.stroke(X, 10e3).said, 'breather');
  assert.equal(Session.stroke(X, 31e3).counted, true);
  assert.equal(Session.result(X).yellows.length, 4);
});

test('red ends it at once, whatever’s happening', () => {
  for (const phase of ['position', 'warm', 'counted']) {
    const X = Session.create(plan(), { impl: paddle(), ways: ['bare'], t: 0 });
    if (phase !== 'position') Session.inPosition(X, 0);
    if (phase === 'counted') { X.phase = 'counted'; Session.stroke(X, 1e3); }
    Session.red(X, 5e3);
    assert.equal(X.phase, 'done'); assert.equal(Session.result(X).ended, 'red');
    assert.equal(Session.stroke(X, 9e3).counted, false);
  }
});

test('several charges, in turn: a pause and your colour between each', () => {
  const X = Session.create(plan({ warm: 0, strokes: 10, parts: [{ rules: ['checkin'], n: 4 }, { rules: ['bedtime'], n: 6 }] }), { impl: paddle(), ways: ['bare'], t: 0 });
  Session.inPosition(X, 0);
  const said = []; let t = 0;
  for (let i = 0; i < 10; i++) { t += 2000; assert.equal(Session.part(X), i < 4 ? 0 : 1); const r = Session.stroke(X, t); said.push(r.said || ''); if (X.ask) Session.colour(X, 'green', null, t); }
  assert.deepEqual(said, ['', '', '', 'part', '', '', '', 'colour', '', 'last']);
});
