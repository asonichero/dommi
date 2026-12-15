// Dommi: your marks, from what you report. Subbi's marks model (js/world.js: MARK_FADE, MARK_SEEN, MARK_SORE, TENDER_AFTER, SALVE_HOURS,
// SALVE_HEAL), with you saying how they are in place of the scene drawing them. Marks fade by an eighth of what's left an hour, slower from a
// thuddy implement (js/implements.js fadeK), and a bruise three times slower again. Pink or more and you're tender to sit on till a couple of
// hours after they've faded from sight. Cream works for four hours, and they fade twice as fast meanwhile. Broken skin sets everything
// aside till you say it's healed.
//
//   Marks.LEVELS · Marks.SORE · Marks.report(level, t, { fadeK }) → M · Marks.value(M, t) · Marks.tender(M, t) · Marks.tenderUntil(M, t)
//   · Marks.fadedAt(M, t) · Marks.cream(M, t) · Marks.now(M, t) → { level, tender, fadedAt, tenderUntil, creamed }
(function (root) {
'use strict';
const HOUR = 3600e3;
const LEVELS = {
  none: { label: 'Nothing to see', v: 0 }, pink: { label: 'Pink', v: 0.35 }, red: { label: 'Red', v: 0.65 }, raised: { label: 'Red and raised', v: 0.85 },
  bruised: { label: 'Bruised', v: 1, bruise: true }, broken: { label: 'The skin’s broken', v: 1, bruise: true, broken: true },
};
const FADE = 8, SEEN = 0.05, SORE = 0.25, TENDER_AFTER = 2, CREAM_HOURS = 4, CREAM_HEAL = 2, BRUISE = 3;
function report(level, t, o) {
  const L = LEVELS[level] || LEVELS.none;
  return { level: LEVELS[level] ? level : 'none', v: L.v, at: t, fade: FADE * ((o && o.fadeK) || 1) * (L.bruise ? BRUISE : 1), sore: L.v >= SORE, broken: !!L.broken, cream: null };
}
// (hours of cream between t0 and t1)
const creamHours = (M, t0, t1) => (M.cream == null ? 0 : Math.max(0, Math.min(t1, M.cream + CREAM_HOURS * HOUR) - Math.max(t0, M.cream)) / HOUR);
function value(M, t) {
  if (!M || !(M.v > 0) || t <= M.at) return M ? M.v : 0;
  const h = (t - M.at) / HOUR, c = creamHours(M, M.at, t);
  return M.v * Math.exp(-(h + (CREAM_HEAL - 1) * c) / M.fade);
}
// (when they'll have faded from sight, and when you'll stop being tender, counting in the cream: worked out from when they were last
// reported or creamed, so it's the same whenever it's asked)
function hoursTo(M, x) {
  if (!(M.v > x)) return 0;
  const need = M.fade * Math.log(M.v / x), left = M.cream == null ? 0 : Math.max(0, (M.cream + CREAM_HOURS * HOUR - M.at) / HOUR);
  return need <= CREAM_HEAL * left ? need / CREAM_HEAL : left + need - CREAM_HEAL * left;
}
const fadedAt = M => (M && M.v > 0 ? M.at + hoursTo(M, SEEN) * HOUR : M ? M.at : 0);
const tenderUntil = M => (M && M.sore ? fadedAt(M) + TENDER_AFTER * HOUR : M ? M.at : 0);
const tender = (M, t) => !!M && (M.broken || (M.sore && t < tenderUntil(M)));
// (cream on: what's left now is where it fades from, twice as fast for four hours)
const cream = (M, t) => { if (M) { M.v = value(M, t); M.at = t; M.cream = t; } return M; };
function now(M, t) {
  const v = value(M, t);
  const level = !M || !(v > 0) ? 'none' : v >= 0.6 ? 'red' : v >= 0.3 ? 'pink' : v >= SEEN ? 'faint' : 'trace';
  return { level, broken: !!(M && M.broken), tender: tender(M, t), fadedAt: fadedAt(M), tenderUntil: tenderUntil(M),
    creamed: !!(M && M.cream != null && t - M.cream < CREAM_HOURS * HOUR) };
}

const api = { LEVELS, FADE, SEEN, SORE, TENDER_AFTER, CREAM_HOURS, CREAM_HEAL, report, value, tender, tenderUntil, fadedAt, cream, now };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Marks = api;
})(typeof window !== 'undefined' ? window : globalThis);
