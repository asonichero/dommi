// Dommi: what your Dom/me says. After Subbi's js/lines.js: shuffled packs, dealt so a line doesn't come round again till the rest have, with
// fills, and their own lines for each style (strict, nurturing, playful, cool) over the ones they share. Which line is said draws on its own
// generator, so what's said can never change what happens. Red, and anything out of character, is the same whoever they are: plain and kind.
//
//   Lines.say(dom, key, fills) → text · Lines.has(key) · Lines.LINES · Lines.list(items) → 'a, b and c'
//   fills: {title} (what you call them), {pet} (what they call you), {name} (theirs), {Pet}, and anything passed
(function (root) {
'use strict';
const L = {
  greet: { all: ['There you are, {pet}.', 'Hello, {pet}.'], strict: ['You’re here. Good.', 'Hello, {pet}. Let’s see how you’re doing.'],
    nurturing: ['There you are, {pet}. Have you eaten?', 'Hello, sweet thing. How are you holding up?'], playful: ['Well, look who it is.', 'Oh, hello, trouble.'],
    cool: ['{Pet}.', 'Good to see you, {pet}.'] },
  checkin: { all: ['On time. Good.', 'Morning, {pet}. Checked in on time.'], strict: ['On time. That’s what I expect.'], nurturing: ['Morning, {pet}. On time, too. Have some breakfast.'],
    playful: ['Up and accounted for. Look at you.'], cool: ['Noted. On time.'] },
  checkinLate: { all: ['Late. You know that’s already on the list.', 'Better late, but it’s still late.'] },
  kept: { all: ['{Rule}: kept. Good.', 'You kept to {rule}. I noticed.'], strict: ['{Rule}, kept. Good. Keep it that way.'], nurturing: ['{Rule}, kept. I’m proud of you, {pet}.'],
    playful: ['{Rule}, kept. Who are you and what have you done with my brat?'], cool: ['{Rule}: kept. As it should be.'] },
  run: { all: ['{n} days without a rule broken. I’m counting.', 'That’s {n} days clean. Don’t stop now.'] },
  focusStart: { all: ['{min} minutes. The screen stays on, and so do you. I’m watching.', '{min} minutes. Eyes on your work. I’ll be here.'],
    strict: ['{min} minutes. No wandering off.'], nurturing: ['{min} minutes. You can do this. I’m right here.'], playful: ['{min} minutes. Bet you can’t do it without looking at me.'], cool: ['{min} minutes. Begin.'] },
  focusDone: { all: ['Done. That’s what I like to see.', 'All of it. Good.'], nurturing: ['All of it. Well done, {pet}.'], playful: ['Done! See? Not so hard.'], cool: ['Complete. Good.'] },
  focusLeft: { all: ['You left after {done} minutes. It’s only less, but it’s less.', '{done} of {min} minutes. Go again when you’re ready.'] },
  caught: { all: ['{Rule}: missed. It’s on the list.', 'You missed {rule}. That’s on the list.'] },
  late: { all: ['{Rule}: late. Most of the way, but it’s on the list.'] },
  forgiven: { all: ['{Rule}: not today, and that’s all right. You’re poorly.'] },
  lapsed: { all: ['{Rule} has waited long enough. It’s a warning now.'] },
  debriefAsk: { all: ['Anything to tell me about today?'], nurturing: ['Before you sleep. Anything to tell me about today?'], playful: ['Anything you’d like to confess before lights out?'] },
  owned: { all: ['Thank you for telling me. It’s lighter for it.', 'That took something. It counts in your favour.'], strict: ['Thank you. It still counts, but less.'] },
  nothing: { all: ['Good. Sleep well, {pet}.', 'Then goodnight, {pet}.'] },
  goodnight: { all: ['Goodnight, {pet}.', 'Sleep well.'], nurturing: ['Goodnight, sweet thing. Sleep well.'] },
  ownUp: { all: ['Thank you for telling me. Owning up makes it lighter.'] },
  charges: { all: ['Come here. We need to talk about {list}.', 'We have something to settle: {list}.'], strict: ['Come here. {List}. We’re dealing with it now.'],
    nurturing: ['Come and sit with me. We need to talk about {list}.'], playful: ['So. {List}. Did you think I wouldn’t notice?'], cool: ['{List}. Let’s deal with it.'] },
  again: { all: ['{Rule}, again. That’s {nth} this week.'] },
  tell_warning: { all: ['This is a warning. Next time, it won’t be.'], playful: ['Consider yourself warned. I won’t be so nice next time.'] },
  tell_lines: { all: ['{n} lines. “{line}” Every one exactly right.'] },
  tell_corner: { all: ['{min} minutes in the corner. Face the wall, hands on your head. Leave the timer running.'] },
  tell_focus: { all: ['An extra {min} minutes of focus. Today.'] },
  tell_earlyBed: { all: ['An early night. In bed by {time}.'] },
  yes: { all: ['Good.', 'Good. Go on, then.'], playful: ['That’s more like it.'], nurturing: ['Good. Thank you, {pet}.'] },
  attitude: { all: ['That’s attitude. It’s added to the rest, now.', 'Attitude, too. We’ll deal with that now, with the rest.'], strict: ['Watch your tone. That’s added to it.'],
    playful: ['Oh, that’s going on the pile. Right now.'], cool: ['That tone is added to it.'] },
  refused: { all: ['Then that’s on the list too.'] },
  ready_intro: { all: ['Before we start, some questions. Answer honestly.'] },
  ready_impaired: { all: ['Then not tonight. It’ll keep till you’re sober. Drink some water.'] },
  ready_ill: { all: ['Then it waits. Look after yourself first.'] },
  ready_yellow: { all: ['Then no impact today. Something else, or it keeps.'] },
  ready_red: { all: ['Red. Everything’s paused till you say green. You did right.'] },
  ready_later: { all: ['Then tell me when you are.'] },
  wait_tender: { all: ['You’re still tender. It keeps till you’re not.'] },
  wait_today: { all: ['Not twice in a day. It keeps till tomorrow.'] },
  wait_red: { all: ['Not within a day of a red. It keeps.'] },
  wait_broken: { all: ['Not till that’s healed. Tell me when it is.'] },
  position: { all: ['Tell me when you’re in position.'] },
  warmRun: { all: ['Your hand. Thirty seconds, steady, both sides. Go.', 'Warm up first. Your hand, both sides, thirty seconds.'] },
  warmDone: { all: ['Good. Stay there.'] },
  counted: { all: ['Now {impl}. {n}, counted, {strength}. One at a time, and tap each one.'] },
  tooQuick: { all: ['Too quick. That one doesn’t count.'] },
  colour: { all: ['Colour?'] },
  green: { all: ['Good. Carry on.', 'Good.'] },
  fix_fast: { all: ['Slower, then. A breath between each.'] },
  fix_hard: { all: ['Lighter. I’ll still have them all.'] },
  fix_implement: { all: ['Put it down. Your hand for the rest.'] },
  fix_much: { all: ['Thirty seconds. Breathe. I’m here.'] },
  enough: { all: ['That’s enough for today.'] },
  last: { all: ['That’s all of them. Stay there a moment.'] },
  red: { all: ['Red. We stop, now. You did right to say it.'] },
  marksAsk: { all: ['Have a look, and tell me honestly. How are the marks?'] },
  marksCream: { all: ['Cream on, then. And a glass of water.'] },
  marksBroken: { all: ['Then everything waits till it’s healed. Clean it, and look after it. Tell me when it’s better.'] },
  after_reassure: { all: ['It’s done, and it’s over. You’re forgiven, {pet}.', 'That’s the end of it. Nothing’s owed. Come here.'] },
  after_why: { all: ['{why}'] },
  after_ask: { all: ['How are you feeling?', 'Talk to me. How are you?'] },
  helped: { all: ['Did that help?'] },
  fairAsk: { all: ['Out of character for a moment: was that fair?'] },
  fair_much: { all: ['Thank you for telling me. I’ll remember it.'] },
  fair_fair: { all: ['Good. Thank you.'] },
  fair_little: { all: ['Noted.'] },
  ill: { all: ['You’re poorly. The rules can wait. Have you had some water?'], nurturing: ['Oh, {pet}. Bed, water, rest. The rules can wait.'] },
  well: { all: ['Back on your feet. Good.'] },
  impaired: { all: ['Then nothing tonight. Drink some water, and go to bed when you’re ready.'] },
  sober: { all: ['Good. What was owed is still owed.'] },
  redPause: { all: ['Everything’s paused. Take the time you need. Say green when you’re ready.'] },
  greenBack: { all: ['Welcome back, {pet}.'] },
  talk_reds: { all: ['Out of character for a minute. You’ve needed red more than once this week. I want to talk about it.'] },
  talk_misses: { all: ['Out of character for a minute. It’s been a hard week. Talk to me.'] },
  talk_list: { all: ['Out of character for a minute. The list’s got long. That’s on me as much as you.'] },
  talk_lighter: { all: ['Lighter, then. We’ll build back up.'] },
  talk_pause: { all: ['Three days off. I’m still here.'] },
  talk_carry: { all: ['All right. Tell me if that changes.'] },
  raise: { all: ['You’ve done well. I think you’re ready for something heavier: {impl}. What do you say?'] },
  raise_yes: { all: ['Good.'] },
  raise_no: { all: ['Then not yet. I’ll ask again another time.'] },
  calibrate: { all: ['Let’s find out what {impl} is to you. Your hand first, then three light and three firm.'] },
  nothingOwed: { all: ['Nothing to answer for. Keep it that way.'] },
};
const STYLE_KEYS = ['strict', 'nurturing', 'playful', 'cool'];
// (dealt like Subbi's: a shuffled pack per key and style, drawn from on its own generator)
let seed = (Date.now() >>> 0) || 1;
const next = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const packs = new Map();
function deal(key, style) {
  const E = L[key]; if (!E) return '';
  const list = (STYLE_KEYS.includes(style) && E[style] ? E[style] : []).concat(E.all || []);
  const id = key + ':' + style;
  let P = packs.get(id);
  if (!P || !P.length) { P = list.slice(); for (let i = P.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; } packs.set(id, P); }
  return P.pop();
}
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
function list(items) { const a = items.filter(Boolean); return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
function say(dom, key, fills) {
  const F = Object.assign({ title: dom ? dom.title : '', pet: dom ? dom.pet : '', name: dom ? dom.name : '' }, fills || {});
  const text = deal(key, dom && dom.style).replace(/\{(\w+)\}/g, (m, k) => {
    if (F[k] != null) return F[k];
    const low = k[0].toLowerCase() + k.slice(1);
    return F[low] != null ? cap(String(F[low])) : m;
  });
  const Dom = root.Dom || (typeof require !== 'undefined' ? require('./dom.js') : null);
  return Dom ? Dom.pn(dom, text) : text;
}
const has = key => !!L[key];

const api = { LINES: L, say, has, list };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Lines = api;
})(typeof window !== 'undefined' ? window : globalThis);
