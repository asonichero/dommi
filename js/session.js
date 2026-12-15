// Dommi: an instructed session, played. Your Dom/me can't swing, so they call it and you give it. After Subbi's js/correction.js, with the
// scene taken out and you in its place: a warm-up with your hand first, always, in timed runs (Subbi's warm-up); then the strokes, counted,
// one at a time, each one a tap; your colour asked every few strokes; and red, at any moment, ending it at once.
//
// - Counted: give it, then tap. Faster than a deliberate stroke (a second and a half apart; three seconds once you've asked for slower) and
//   that one doesn't count ("Too quick. That one's again."), but only so many times in a session.
// - Yellow pauses it, with what would put it right, and your Dom/me does it: slower, lighter, back to your hand for the rest, or a breather
//   (or that's enough, if you'd rather end it there).
// - Red ends it at once. Nothing overrides it.
//
//   Session.create(plan, { impl, ways, edge, t }) → X · Session.inPosition(X, t) · Session.runStart(X, t) · Session.runEnd(X, t)
//   · Session.stroke(X, t) → { counted, said } · Session.colour(X, colour, why, t) · Session.breatherOver(X, t) · Session.enough(X, t)
//   · Session.red(X, t) · Session.result(X) · Session.unit(X) · Session.part(X) (which charge the count is on) · Session.YELLOW · Session.GAP
//   · Session.CALLS
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
const GAP = { usual: 1500, slower: 3000 }, CALLS = 3, BREATHER = 30e3;
const YELLOW = {
  fast: { label: 'Too fast', fix: 'Slower' },
  hard: { label: 'Too hard', fix: 'Lighter' },
  implement: { label: 'Not that one', fix: 'Back to your hand' },
  much: { label: 'Too much', fix: 'A breather' },
};
function create(plan, o) {
  const P = plan.params || plan;
  return { plan: P, impl: o.impl, hand: use('Impl', './implements.js').hand(), ways: o.ways || ['under'], edge: o.edge || 28.8,
    phase: 'position', run: 0, runAt: null, count: 0, need: P.strokes || 0, strength: P.strength, gap: GAP.usual, last: null, calls: 0,
    usingHand: o.impl.kind === 'hand', asked: 0, yellows: [], ended: null, dose: 0, start: o.t || 0, breatherTill: null, used: [o.impl.kind === 'hand' ? 'hand' : o.impl.id],
    since: 0, parts: P.parts && P.parts.length ? P.parts : [{ rules: [], n: P.strokes || 0 }] };
}
// (several charges are taken in turn: which one the count is on now, and where each ends)
const ends = X => { let c = 0; return X.parts.map(p => (c += p.n)); };
const part = X => { const e = ends(X), i = e.findIndex(x => X.count < x); return i < 0 ? X.parts.length - 1 : i; };
const Impl = () => use('Impl', './implements.js'), Disc = () => use('Discipline', './discipline.js');
// (one stroke now, in units: the implement or your hand, at the strength it's at)
const unit = X => Impl().factor(X.usingHand ? X.hand : X.impl, X.plan.way, X.ways) * Impl().STRENGTHS[X.strength].k;
const every = X => Impl().askEvery(X.usingHand ? X.hand : X.impl);
function inPosition(X, t) { if (X.phase === 'position') X.phase = X.plan.warm > 0 ? 'warm' : 'counted'; X.last = null; return X; }
function runStart(X, t) { if (X.phase === 'warm') X.runAt = t; return X; }
// (a run done: what it gave, up to its length; then, after the last, the counted strokes. Your colour's asked after each run)
function runEnd(X, t) {
  if (X.phase !== 'warm' || X.runAt == null) return X;
  const R = Disc().RUN, secs = Math.min(R.seconds, Math.max(0, (t - X.runAt) / 1000));
  X.dose += secs * R.perSecond * Disc().QUICK * Impl().factor(X.hand, X.plan.way, X.ways);
  X.run++; X.runAt = null;
  if (X.run >= X.plan.warm) X.phase = 'counted';
  X.ask = true;
  return X;
}
function stroke(X, t) {
  if (X.phase !== 'counted' || X.ask) return { counted: false };
  if (!breatherOver(X, t)) return { counted: false, said: 'breather' };
  if (X.last != null && t - X.last < X.gap && X.calls < CALLS) { X.calls++; X.last = t; return { counted: false, said: 'tooQuick' }; }
  X.count++; X.last = t; X.dose += unit(X); X.since++;
  if (X.count >= X.need) { X.phase = 'done'; X.ended = 'done'; return { counted: true, said: 'last' }; }
  // (one charge done, and the next to come: a pause, and your colour)
  const e = ends(X).indexOf(X.count);
  if (e >= 0 && e < X.parts.length - 1) { X.ask = true; X.since = 0; return { counted: true, said: 'part', done: e }; }
  if (X.since >= every(X)) { X.ask = true; X.since = 0; return { counted: true, said: 'colour' }; }
  return { counted: true };
}
// (your answer to "Colour?": green carries on; yellow pauses it and puts it right; red ends it)
function colour(X, c, why, t) {
  if (c === 'red') return red(X, t);
  X.ask = false;
  if (c !== 'yellow') return X;
  X.yellows.push({ why, at: X.count });
  if (why === 'fast') X.gap = GAP.slower;
  else if (why === 'hard') X.strength = Math.max(0, X.strength - 1);
  else if (why === 'implement' && !X.usingHand) { X.usingHand = true; if (!X.used.includes('hand')) X.used.push('hand'); }
  else if (why === 'much') X.breatherTill = t + BREATHER;
  return X;
}
const breatherOver = (X, t) => X.breatherTill == null || t >= X.breatherTill;
function enough(X, t) { X.phase = 'done'; X.ended = 'enough'; X.ask = false; return X; }
function red(X, t) { X.phase = 'done'; X.ended = 'red'; X.ask = false; X.redAt = t; return X; }
// (how it went: what was given, how far it took you, and what it weighs, by the heaviest thing it was given with)
function result(X) {
  const peak = X.dose / X.edge, a = X.used.includes(X.impl.id) ? Impl().add(X.impl) : 0;
  return { ended: X.ended, strokes: X.count, need: X.need, dose: Math.round(X.dose * 100) / 100, peak: Math.round(peak * 1000) / 1000,
    weight: Math.round(Disc().spanking({ add: a, peak }) * 1000) / 1000, yellows: X.yellows.slice(), used: X.used.slice(), runs: X.run };
}

const api = { GAP, CALLS, BREATHER, YELLOW, create, unit, every, part, ends, inPosition, runStart, runEnd, stroke, colour, breatherOver, enough, red, result };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Session = api;
})(typeof window !== 'undefined' ? window : globalThis);
