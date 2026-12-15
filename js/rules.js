// Dommi: the rules. After Subbi's js/rules.js, turned round: the rules are about your real life, and you keep them or you don't (nothing here
// decides that for you). Every rule is a task rule or a conduct rule, which matters when you're ill: a task rule broken while you're ill is
// forgiven, a conduct rule isn't (js/world.js).
// - Task rules are things to do, by a time: the check-in, a focus block, bedtime.
// - Conduct rules are how you behave, always in force: Tell the truth, No back-talk, and Take a consequence once it's given.
// Strictness is Subbi's: how much a breach weighs, and the grace before it's late.
//
//   Rules.TYPES · Rules.CONDUCT · Rules.STRICT · Rules.make(type, { params, strictness }) · Rules.byId(id, rules) · Rules.label(rule)
//   · Rules.severity(rule) · Rules.deadline(rule, day, { earlyBed }) → t · Rules.LATE · Rules.line(rule) (for lines) · Rules.why(rule)
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
const STRICT = { relaxed: { k: 0.7, grace: 30 }, firm: { k: 1, grace: 15 }, strict: { k: 1.3, grace: 0 } };
// (in bed after its time, but within this many minutes: late, which is most of the way to keeping it)
const LATE = 30;
// severity: 1 minor, 2 moderate, 3 serious, before strictness (Subbi's scale). line: what you write, for lines. why: what your Dom/me says
// in aftercare, when they say why it mattered.
const TYPES = {
  checkin: { label: 'Check in with me by {time}', params: { time: '09:00' }, kind: 'task', severity: 1.5,
    line: 'I will check in on time.', why: 'Checking in starts your day with me. It’s how I know you’re up and on it.' },
  focus: { label: '{minutes} minutes of focus by {time}', params: { minutes: 25, time: '20:00' }, kind: 'task', severity: 1.5,
    line: 'I will do my focus block.', why: 'You asked me to keep you to your work. That block is the least of it, and you can do it.' },
  bedtime: { label: 'In bed by {time}', params: { time: '23:00' }, kind: 'task', severity: 2,
    line: 'I will be in bed on time.', why: 'You’re better for the sleep, and you know it. Tomorrow starts tonight.' },
};
const CONDUCT = {
  truth: { id: 'truth', type: 'truth', label: 'Tell the truth', kind: 'conduct', severity: 3, builtIn: true,
    line: 'I will tell the truth.', why: 'Everything else rests on this. I can only help you if I can believe you.' },
  manners: { id: 'manners', type: 'manners', label: 'No back-talk', kind: 'conduct', severity: 1.5, builtIn: true,
    line: 'I will not answer back.', why: 'You can tell me anything, and argue it properly. Not like that.' },
  consequence: { id: 'consequence', type: 'consequence', label: 'Take a consequence once it’s given', kind: 'conduct', severity: 2, builtIn: true,
    line: 'I will take what I am given.', why: 'A consequence you don’t take teaches you the rules don’t matter. They do.' },
};
function make(type, o) {
  const T = TYPES[type]; if (!T) throw new Error('No such rule: ' + type);
  o = o || {};
  return { id: type, type, kind: T.kind, on: o.on !== false, params: Object.assign({}, T.params, o.params || {}), strictness: STRICT[o.strictness] ? o.strictness : 'firm' };
}
const type = r => (r.builtIn ? r : TYPES[r.type]);
const byId = (id, rules) => CONDUCT[id] || (rules || []).find(r => r.id === id) || null;
const fill = (text, params) => String(text).replace(/\{(\w+)\}/g, (m, k) => (params && params[k] != null ? params[k] : m));
const label = r => (r.builtIn ? r.label : fill(TYPES[r.type].label, r.params));
const severity = r => (r.builtIn ? r.severity : TYPES[r.type].severity * STRICT[r.strictness].k);
const grace = r => (r.builtIn ? 0 : STRICT[r.strictness].grace);
// (when a task rule is broken on a day: its time and its grace. An early night brings bedtime forward)
function deadline(r, day, o) {
  const Clock = use('Clock', './clock.js');
  let time = r.params.time;
  if (r.type === 'bedtime' && o && o.earlyBed) time = Clock.addMinutes(time, -o.earlyBed);
  return Clock.at(day, time) + grace(r) * Clock.MIN;
}
const line = r => type(r).line;
const why = r => type(r).why;

const api = { TYPES, CONDUCT, STRICT, LATE, make, type, byId, fill, label, severity, grace, deadline, line, why };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
