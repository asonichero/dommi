// Dommi: your implements and your positions. Not everyone has a paddle, so at setup your Dom/me runs through what you might have, in order,
// and anything suggested can be turned down (then it's left out, and never suggested again unless you add it yourself). Every paddle has a
// nickname, so your Dom/me can name the one they want. Anything bought later is added, and calibrated then or at your earliest free moment;
// it can't be used till it is.
//
// Calibration is against your hand at Firm, given the same way as the test: over underwear for the over-underwear test, bare for the bare
// one. You report sting and thud (1 to 5) and weight against your hand, each way your terms allow. That gives the engine Subbi's numbers: how much a stroke weighs against a hand smack
// (Subbi's COUNTED), what the implement adds to a spanking's weight (Subbi's IMPL), how much your underwear takes off (in place of Subbi's
// fixed CUSHION), how marks fade, and which of Subbi's trust gates it sits behind.
//
//   Impl.KINDS · Impl.RUN (the run-through) · Impl.WEIGHTS · Impl.STRENGTHS · Impl.POSITIONS · Impl.AREAS · Impl.make(kind, o) · Impl.hand()
//   · Impl.calibrate(impl, way, report, t) · Impl.ready(impl, ways) · Impl.factor(impl, way, ways) · Impl.add(impl) · Impl.tier(impl)
//   · Impl.sting(impl) · Impl.thud(impl) · Impl.fadeK(impl) · Impl.countCap(impl) · Impl.askEvery(impl) · Impl.warmRuns(impl) · Impl.areas(impl)
//   · Impl.positions(impl, have) · Impl.name(impl) · Impl.handling(impl) · Impl.refuse(kind, material) → reason | null
(function (root) {
'use strict';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// (what each is, its materials, what's refused, and how it's held. swing: it needs room to swing, so not lying flat. narrow: cheeks and sit
// spots only, never the thighs)
const KINDS = {
  hand: { label: 'Your hand', the: 'your hand' },
  paddle: { label: 'A paddle', the: 'the paddle', materials: { wooden: 'Wooden', leatherSupple: 'Leather, supple', leatherSolid: 'Leather, solid', plastic: 'Plastic' }, nickname: true },
  board: { label: 'A chopping board with a handle', the: 'the chopping board', materials: { wooden: 'Wooden', plastic: 'Plastic' },
    refused: { glass: 'Not glass or stone. It could break, and it doesn’t give.', stone: 'Not glass or stone. It could break, and it doesn’t give.' },
    handling: 'Flat, never on its edge.' },
  hairbrush: { label: 'A flat-backed hairbrush', the: 'the hairbrush', materials: { wooden: 'Wooden', plastic: 'Plastic' } },
  hanger: { label: 'A clothes hanger', the: 'the hanger', materials: { wire: 'Wire', plastic: 'Plastic' },
    refused: { wooden: 'Not a wooden one. They’re heavy and hard-edged, and the hook can work loose.' },
    handling: 'Hold it by the hook. Strike with the straight bar along the bottom, never the hook end.', swing: true, narrow: true },
  belt: { label: 'A belt', the: 'the belt', handling: 'Doubled, the buckle in your fist. Keep the end from wrapping round your hip.', swing: true, narrow: true },
  strap: { label: 'A strap', the: 'the strap', materials: { leather: 'Leather', other: 'Something else' }, swing: true },
  cane: { label: 'A cane', the: 'the cane', materials: { rattan: 'Rattan', synthetic: 'Synthetic' }, handling: 'Let it land level. Don’t let it wrap.', swing: true, narrow: true },
  other: { label: 'Something else', the: 'it', nickname: true },
};
// (the run-through at setup, in order. Paddles first; the chopping board only if there are none)
const RUN = [
  { kind: 'paddle', ask: 'Do you have any paddles?', many: true },
  { kind: 'board', ask: 'A chopping board with a handle?', onlyIfNone: 'paddle' },
  { kind: 'hairbrush', ask: 'A flat-backed hairbrush?' },
  { kind: 'hanger', ask: 'A clothes hanger? It feels like a cane.' },
  { kind: 'belt', ask: 'A belt?' },
];
// (weight against your hand at Firm: one stroke counted as this many hand smacks. Much heavier and far heavier are Subbi's paddle and belt)
const WEIGHTS = { lighter: { label: 'Lighter', k: 0.75 }, same: { label: 'About the same', k: 1 }, heavier: { label: 'Heavier', k: 1.6 },
  much: { label: 'Much heavier', k: 2.4 }, far: { label: 'Far heavier', k: 3.8 } };
// (Subbi's How hard, a step at a time)
const STRENGTHS = [{ label: 'Light', k: 0.75 }, { label: 'Firm', k: 1 }, { label: 'Hard', k: 1.25 }, { label: 'Very hard', k: 1.5 }];
// (your positions: each can be turned down at setup. say: how your Dom/me tells you)
const POSITIONS = {
  arm: { label: 'Over the arm of the sofa', say: 'Over the arm of the sofa.' },
  kneelSofa: { label: 'Kneeling over the sofa', say: 'Kneel at the sofa, chest down on the seat.' },
  bedEdge: { label: 'Bent over the edge of the bed', say: 'Bend over the edge of the bed.' },
  bedKneel: { label: 'Kneeling at the side of the bed', say: 'Kneel at the side of the bed, chest down on it.' },
  flatBed: { label: 'Lying flat on the bed', say: 'Lie flat on the bed, face down.', flat: true },
  flatSofa: { label: 'Lying flat on the sofa', say: 'Lie flat on the sofa, face down.', flat: true },
  table: { label: 'Bent over the table', say: 'Bend over the table.' },
  worktop: { label: 'At the worktop', say: 'Bend over the worktop.' },
};
// (Subbi's areas. Underwear doesn't reach the upper thighs, so they're bare either way)
const AREAS = { cheek: { label: 'Your cheeks', say: 'Both cheeks, the fullest part.' }, sitspot: { label: 'Your sit spots', say: 'Your sit spots, where you sit.' },
  thighs: { label: 'Your upper thighs', say: 'The backs of your upper thighs.', bare: true } };

let seq = 0;
function make(kind, o) {
  const K = KINDS[kind]; if (!K) throw new Error('No such implement: ' + kind);
  o = o || {};
  return { id: o.id || `${kind}-${Date.now().toString(36)}-${(seq++).toString(36)}`, kind, material: o.material || null,
    nickname: String(o.nickname || '').trim().slice(0, 24), state: kind === 'hand' ? 'ready' : 'calibrate', cal: {},
    added: o.t || 0, ceiling: 1, greens: 0, notToday: null, setAside: false };
}
const hand = () => Object.assign(make('hand', { id: 'hand' }), { state: 'ready', ceiling: 3 });
// (a reason it's refused, or null)
const refuse = (kind, material) => ((KINDS[kind] && KINDS[kind].refused && KINDS[kind].refused[material]) || null);
const name = I => (I.nickname ? I.nickname : I.kind === 'hand' ? 'Your hand' : (I.material && KINDS[I.kind].materials ? KINDS[I.kind].materials[I.material].toLowerCase() + ' ' : '') + KINDS[I.kind].label.replace(/^A /, '').replace(/^Your /, ''));
const handling = I => KINDS[I.kind].handling || null;
// (a calibration: { sting, thud, weight } for a way, 'bare' or 'under')
function calibrate(I, way, rep, t) {
  if (I.kind === 'hand') return I;
  I.cal[way] = { sting: clamp(Math.round(rep.sting), 1, 5), thud: clamp(Math.round(rep.thud), 1, 5), weight: WEIGHTS[rep.weight] ? rep.weight : 'same', at: t || 0 };
  return I;
}
// (calibrated each way your terms allow: then it's ready)
const ready = (I, ways) => I.kind === 'hand' || (ways || []).every(w => I.cal[w]);
// (how much one stroke weighs against the reference: your bare hand at Firm if bare is agreed, otherwise your hand over underwear. Your hand
// over underwear is Subbi's 0.88 of your bare hand, so an implement reported against your hand over underwear is scaled by that, and what
// underwear takes off is measured for each implement)
const HAND_UNDER = 0.88;
function factor(I, way, ways) {
  const under = way === 'under' && (ways || []).includes('bare') ? HAND_UNDER : 1;
  if (I.kind === 'hand') return under;
  const c = I.cal[way] || I.cal.bare || I.cal.under;
  return c ? WEIGHTS[c.weight].k * (c === I.cal.under ? under : 1) : 1;
}
const most = (I, f) => Math.max(0, ...Object.values(I.cal).map(f));
const sting = I => (I.kind === 'hand' ? 2 : most(I, c => c.sting) || 3);
const thud = I => (I.kind === 'hand' ? 2 : most(I, c => c.thud) || 3);
const heaviest = I => (I.kind === 'hand' ? 1 : most(I, c => WEIGHTS[c.weight].k) || 1);
// (what it adds to a spanking's weight: Subbi's IMPL, the hand 0, the hairbrush 0.3, the paddle and the belt 0.5)
const add = I => { const k = heaviest(I); return k <= 1 ? 0 : k <= 1.6 ? 0.3 : 0.5; };
// (which trust gate it's behind: 0 from the start, 1 Subbi's paddle gate, 2 Subbi's belt gate)
const tier = I => { const k = heaviest(I), s = sting(I); return s >= 5 || k > 2.4 ? 2 : k > 1.6 ? 1 : 0; };
// (marks from a thuddy one go deeper, and stay tender longer)
const fadeK = I => 1 + 0.25 * (thud(I) - 1);
const countCap = I => (sting(I) >= 5 ? 12 : 30);
const askEvery = I => (sting(I) >= 4 ? 3 : 4);
const warmRuns = I => { const k = heaviest(I); return k <= 1 ? 1 : k <= 1.6 ? 2 : 3; };
const areas = I => Object.keys(AREAS).filter(a => !(KINDS[I.kind].narrow && a === 'thighs'));
// (the positions you have that suit it: one that needs room to swing, not lying flat)
const positions = (I, have) => Object.keys(POSITIONS).filter(p => (have || {})[p] && !(KINDS[I.kind].swing && POSITIONS[p].flat));

const api = { KINDS, RUN, WEIGHTS, HAND_UNDER, STRENGTHS, POSITIONS, AREAS, make, hand, refuse, name, handling, calibrate, ready, factor, sting, thud, heaviest, add, tier,
  fadeK, countCap, askEvery, warmRuns, areas, positions };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Impl = api;
})(typeof window !== 'undefined' ? window : globalThis);
