// Dommi: consequences, and whether they fit. Subbi's scale (github.com/asonichero/subbi, js/discipline.js, and combined() in js/world.js),
// unchanged: a breach has a severity, raised if it was on purpose or keeps happening, lowered if you owned up; a consequence has a weight; within
// 0.7 either way is fair. Several at once are the most serious, and a third of each of the others, up to one and a half more, never past 3.3.
//
// Dommi's additions: an extra focus block as a consequence; a spanking's weight from what it's planned to do to you, by your calibration
// (js/implements.js) and how far your terms say a correction should take you; and the choice itself, your Dom/me's, of what fits, within your
// terms and never past them.
//
// The dose: a unit is one stroke of your hand at Firm, against the reference you calibrated with. Subbi sets a dozen paddle strokes at Firm,
// bare, to take someone of middling tolerance to the edge (12 × 2.4 = 28.8 units); yours is that, times what Dommi's learned of you. A quick
// warm-up smack is 0.06 of a unit, so three runs of warm-up come to about a fifth of the edge.
//
//   Discipline.LABELS · DETAILS · WEIGHT · AGAIN · SEV · EDGE · RANGE · QUICK · RUN · weight(kind, o) · spanking({ add, peak }) · severity(b, rule, history)
//   · combine(sevs) · shares(sevs) · split(total, shares, least) · fit(w, sev) · dose(plan, impl, ways) · pick(ctx) → plan · plans(ctx) (every candidate, scored)
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), r3 = x => Math.round(x * 1000) / 1000;
const LABELS = { warning: 'A warning', lines: 'Lines', corner: 'Corner time', focus: 'An extra focus block', earlyBed: 'An early night', spanking: 'A spanking' };
// (the options each takes, and their range: [least, most, to start])
const DETAILS = { lines: { count: [10, 50, 20] }, corner: { minutes: [5, 20, 10] }, focus: { minutes: [15, 45, 25] }, earlyBed: { hours: [1, 2, 1] }, spanking: { strokes: [4, 30, 12] } };
const WEIGHT = { warning: 0.5, lines: 1.0, corner: 1.3, focus: 1.15, earlyBed: 1.6, spanking: 2.6 };
const span = (v, [a, b]) => clamp((v - a) / (b - a), 0, 1);
// (Subbi's: a spanking's weight from what it was given with and how far it took you)
const spanking = r => 1.6 + (r.add || 0) + 0.9 * Math.min(1, r.peak || 0) + 0.4 * Math.max(0, (r.peak || 0) - 1);
function weight(kind, o) {
  o = o || {};
  switch (kind) {
    case 'lines': return 0.8 + 0.4 * span(o.count == null ? 20 : o.count, DETAILS.lines.count);
    case 'corner': return 1.0 + 0.6 * span(o.minutes == null ? 10 : o.minutes, DETAILS.corner.minutes);
    case 'focus': return 0.9 + 0.5 * span(o.minutes == null ? 25 : o.minutes, DETAILS.focus.minutes);
    case 'earlyBed': return 1.4 + 0.4 * span(o.hours == null ? 1 : o.hours, DETAILS.earlyBed.hours);
    case 'spanking': return o.peak != null ? spanking(o) : WEIGHT.spanking;
    default: return WEIGHT[kind] || 0;
  }
}
// (how serious a breach is: Subbi's. history: { repeats (the same rule broken in the last week, before this one), again ({ weight } of what
// it was dealt with, if that was within a day before this one) }, and scale: what you've said was fair for it, learned)
const AGAIN = { hours: 24, more: 0.6, step: 0.5 };
function severity(b, rule, history) {
  if (!b) return 0;
  const Rules = use('Rules', './rules.js');
  let s = rule ? Rules.severity(rule) : (b.severity || 1);
  if (b.playful) return Math.max(0.5, s - 0.3);
  if (b.deliberate) s += 0.6;
  s += Math.min(0.6, 0.2 * ((history && history.repeats) || 0));
  const A = history && history.again;
  if (A) s = Math.max(s + AGAIN.more, (A.weight || 0) + AGAIN.step);
  if (b.late) s -= 0.4;
  if (b.how === 'confessed') s -= 0.5;
  else if (b.how === 'ownedAsked') s -= 0.3;
  return Math.max(0.5, s);
}
// (several at once: Subbi's)
const SEV = { max: 3.3, rest: 1 / 3, restMax: 1.5 };
function combine(sevs) {
  const s = sevs.slice().sort((a, b) => b - a);
  return s.length ? r3(Math.min(SEV.max, s[0] + Math.min(SEV.restMax, SEV.rest * s.slice(1).reduce((a, b) => a + b, 0)))) : 0;
}
// (several at once, answered in turn: how much in all is combine's; each one's share of it is in proportion to how serious it is)
function shares(sevs) {
  const tot = sevs.reduce((a, b) => a + Math.max(0, b), 0);
  return tot > 0 ? sevs.map(x => Math.max(0, x) / tot) : sevs.map(() => 1 / (sevs.length || 1));
}
// (a whole number split by shares, at least `least` each where there's enough to go round, adding up to the whole)
function split(total, sh, least) {
  const n = sh.length; if (!n) return [];
  const lo = Math.min(least == null ? 1 : least, Math.floor(total / n)), free = total - lo * n;
  const raw = sh.map(s => s * free), out = raw.map(Math.floor);
  let left = free - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k++, left--) out[order[k % n][1]]++;
  return out.map(x => x + lo);
}
// (Subbi's: within 0.7 either way is fair)
function fit(w, sev) {
  if (!(sev > 0)) return { verdict: 'unwarranted', diff: r3(w) };
  const diff = w - sev;
  return { verdict: diff > 0.7 ? 'harsh' : diff < -0.7 ? 'lenient' : 'fair', diff: r3(diff) };
}
// ── The dose ──
const EDGE = 28.8, QUICK = 0.06;
// (a warm-up run: thirty seconds at a smack a second, with your hand at Firm)
const RUN = { seconds: 30, perSecond: 1 };
// (how far your terms say a correction should take you, as a share of the edge)
const RANGE = { sting: { label: 'Make it sting', peak: 0.6 }, real: { label: 'Make it real', peak: 0.85 }, edge: { label: 'To the edge', peak: 1.0 } };
// (what a plan comes to, in units: the warm-up, and the strokes)
function dose(p, I, ways) {
  const Impl = use('Impl', './implements.js');
  const hand = Impl.factor(Impl.hand(), p.way, ways), warm = (p.warm || 0) * RUN.seconds * RUN.perSecond * QUICK * hand;
  return warm + (p.strokes || 0) * Impl.factor(I, p.way, ways) * Impl.STRENGTHS[p.strength].k;
}
// ── Your Dom/me's choice ──
// ctx: { severity, rng, terms: { allow: { kind: true }, ways: ['under', 'bare'], range }, impls, positions (yours: { key: true }), style,
//   canImpact, tierOk (the highest trust gate open), edge (your edge, in units), maxPeak?, earlyBedOk, last (the kind given last), today }
function plans(ctx) {
  const Impl = use('Impl', './implements.js'), Dom = use('Dom', './dom.js');
  const T = ctx.terms || {}, allow = T.allow || {}, sev = ctx.severity, out = [];
  const pref = (Dom.STYLES[ctx.style] || Dom.STYLES.strict).prefer;
  const push = (kind, params, w, extra) => out.push(Object.assign({ kind, params, weight: r3(w), fit: fit(w, sev) }, extra || {}));
  if (sev <= 1.2) push('warning', {}, WEIGHT.warning);
  if (allow.lines) for (let n = 10; n <= 50; n += 10) push('lines', { count: n }, weight('lines', { count: n }));
  if (allow.corner) for (let m = 5; m <= 20; m += 5) push('corner', { minutes: m }, weight('corner', { minutes: m }));
  if (allow.focus) for (let m = 15; m <= 45; m += 15) push('focus', { minutes: m }, weight('focus', { minutes: m }));
  if (allow.earlyBed && ctx.earlyBedOk) for (let h = 1; h <= 2; h++) push('earlyBed', { hours: h }, weight('earlyBed', { hours: h }));
  if (allow.spanking && ctx.canImpact) {
    const ways = T.ways || ['under'], E = ctx.edge || EDGE, maxPeak = Math.min(ctx.maxPeak || 1, (RANGE[T.range] || RANGE.real).peak);
    for (const I of ctx.impls || []) {
      if (I.state !== 'ready' || I.setAside || I.notToday === ctx.today || !Impl.ready(I, ways) || Impl.tier(I) > (ctx.tierOk || 0)) continue;
      const pos = Impl.positions(I, ctx.positions);
      if (!pos.length) continue;
      const a = Impl.add(I), warm = Impl.warmRuns(I);
      for (const way of ways) for (let st = 0; st <= (I.ceiling == null ? 1 : I.ceiling); st++) {
        // (how far it would have to take you to weigh what the breach does, and no further than your terms)
        const want = sev - 1.6 - a, p = Math.min(maxPeak, want <= 0.9 ? want / 0.9 : 1 + (want - 0.9) / 0.4);
        if (!(p >= 0.15)) continue;
        const unit = Impl.factor(I, way, ways) * Impl.STRENGTHS[st].k, w0 = dose({ way, warm, strokes: 0, strength: st }, I, ways);
        let n = Math.round((p * E - w0) / unit / 2) * 2;
        n = clamp(n, 4, Impl.countCap(I));
        while (n > 4 && (w0 + n * unit) / E > maxPeak + 1e-9) n -= 2;
        const peak = (w0 + n * unit) / E;
        if (peak > maxPeak + 1e-9) continue;
        push('spanking', { impl: I.id, way, strength: st, strokes: n, warm, positions: pos, areas: Impl.areas(I).filter(x => x !== 'thighs' || ways.includes('bare')) },
          spanking({ add: a, peak }), { peak: r3(peak) });
      }
    }
  }
  for (const c of out) {
    const off = Math.abs(c.weight - sev) + (c.fit.verdict === 'fair' ? 0 : 5);
    c.score = r3(off - 0.3 * ((pref && pref[c.kind]) || 0) + (c.kind === ctx.last ? 0.25 : 0) + (ctx.rng ? 0.15 * ctx.rng.next() : 0));
  }
  return out.sort((a, b) => a.score - b.score);
}
// (the one that fits best, with where and how: a position and an area your Dom/me picks)
// ctx.keep: what you'd already been told, when more is added to it (back-talk, when you're told). More of the same (the same implement and
// way, and no less of it); if that can't hold more, a heavier kind your terms allow; if there's nothing heavier, the same as before
const amount = c => c.params.strokes || c.params.count || c.params.minutes || c.params.hours || 0;
function pick(ctx) {
  const all = plans(ctx), K = ctx.keep;
  const same = c => c.kind === K.kind && amount(c) >= amount(K) && (c.kind !== 'spanking' ||
    (c.params.impl === K.params.impl && c.params.way === K.params.way && c.params.strength >= K.params.strength));
  const heavier = c => c.weight > K.weight + 1e-9;
  const c = K ? all.find(x => same(x) && heavier(x)) || all.find(x => x.kind !== K.kind && heavier(x)) || all.find(same) || all[0] : all[0];
  if (!c) return null;
  if (K && same(c) && c.kind === 'spanking') { Object.assign(c.params, { position: K.params.position, area: K.params.area, bare: K.params.bare }); return c; }
  if (c.kind === 'spanking') {
    const r = ctx.rng, P = c.params;
    P.position = r ? r.pick(P.positions) : P.positions[0];
    const areaW = P.areas.map(a => [a, a === 'cheek' ? 3 : a === 'sitspot' ? (ctx.severity > 2.5 ? 3 : 2) : 1]);
    P.area = r ? r.weighted(areaW) : P.areas[0];
    P.bare = P.way === 'bare';
  }
  return c;
}

const api = { LABELS, DETAILS, WEIGHT, AGAIN, SEV, EDGE, QUICK, RUN, RANGE, weight, spanking, severity, combine, shares, split, fit, dose, plans, pick };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Discipline = api;
})(typeof window !== 'undefined' ? window : globalThis);
