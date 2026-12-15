// Dommi: the app. Boots, keeps the world (js/world.js) moving with the clock, and draws the screens: home (your Dom/me, what's owed, today's
// rules, and what you can do), focus, lines, the corner, an instructed session, calibration, and the conversations in between (being told,
// readiness, marks, aftercare, was that fair, the serious talk, a trust gate raised). Saved after everything, on the device only.
//
// The clock is the phone's. With ?dev in the address there's a bar to move it on, for trying things out.
(function (root) {
'use strict';
const { $, h, mount, sheet, toast, portrait, Talk, wake } = root.View;
const { World, Rules, Impl, Discipline, Session, Marks, Lines, Dom, Clock, Save, Sound } = root;
const MIN = Clock.MIN, DAY = Clock.DAY;
const DEV = /[?&]dev\b/.test(location.search);
const dev = { offset: DEV ? +(localStorage.getItem('dommi.dev') || 0) : 0 };
const now = () => Date.now() + dev.offset;
let S = null, store = null, screen = 'home', busy = false, hiddenAt = null, idle = null, timer = null;
const said = [];

// ── Words ──
const say = (key, fills) => Lines.say(S.dom, key, fills);
const pn = text => Dom.pn(S.dom, text);
const tell = (key, fills, expr) => Talk.say(S.dom, say(key, fills), expr);
const tellText = (text, expr) => Talk.say(S.dom, pn(text), expr);
const ask = (text, opts, expr) => Talk.ask(S.dom, pn(text), opts, expr);
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const PHRASE = { checkin: 'your check-in', focus: 'your focus block', bedtime: 'bedtime', truth: 'not telling me the truth', manners: 'back-talk', consequence: 'refusing a consequence' };
// (what you say when you own up to each)
const OWN = { checkin: 'I didn’t really check in on time', focus: 'I didn’t really do my focus', bedtime: 'I wasn’t really in bed on time', truth: 'I wasn’t honest with you', manners: 'I answered back' };
const phrase = id => PHRASE[id] || id;
const implThe = I => (I.kind === 'hand' ? 'your hand' : I.nickname ? I.nickname : 'the ' + Impl.name(I));
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const save = () => { if (!S) return; try { store.save(S); } catch (e) { toast('Couldn’t save: ' + e.message); } };
const sound = n => { try { Sound.play(n); } catch (e) { /* no sound */ } };

// (a flow: one thing at a time, then home)
async function run(fn) {
  if (busy) return; busy = true;
  try { await fn(); } catch (e) { console.error(e); toast('Something went wrong: ' + e.message); }
  finally { busy = false; Talk.close(); save(); if (screen === 'home') home(); }
}

// ── What your Dom/me has to say, from what's happened ──
function push(text, expr) { said.push({ text, expr: expr || 'neutral' }); while (said.length > 6) said.shift(); }
function drain() {
  for (const n of World.news(S)) {
    const r = phrase(n.rule);
    if (n.type === 'breach' && n.how === 'missed') { push(say('caught', { rule: r }), 'neutral'); sound('caught'); }
    else if (n.type === 'breach' && n.how === 'late') push(say('late', { rule: r }), 'neutral');
    else if (n.type === 'kept' && n.rule === 'bedtime') push(say('kept', { rule: r }), 'happy');
    else if (n.type === 'forgiven') push(say('forgiven', { rule: r }), 'tender');
    else if (n.type === 'lapsed') push(say('lapsed', { rule: r }), 'calm');
    else if (n.type === 'letGo') push(pn('What was owed from before you were ill is let go. We start again.'), 'soft');
  }
}
function idleLine() {
  const t = now(), St = S.states;
  if (St.red) return { text: say('redPause'), expr: 'tender' };
  if (St.away) return { text: pn('Enjoy your time away. I’ll be here when you’re back.'), expr: 'soft' };
  if (St.impaired) return { text: say('impaired'), expr: 'concerned' };
  if (St.ill) return { text: say('ill'), expr: 'concerned' };
  if (S.due) return { text: pn('We’re not finished, {pet}.').replace('{pet}', S.dom.pet), expr: 'neutral' };
  if (World.owed(S, t).length) return { text: pn(`You’ve something to answer for, ${S.dom.pet}.`), expr: 'neutral' };
  const n = World.run(S, t);
  if (n >= 2) return { text: say('run', { n }), expr: 'happy' };
  return idle || (idle = { text: say('greet'), expr: 'soft' });
}

// ── Home ──
function home() {
  screen = 'home';
  const t = now(), day = World.today(S, t), d = World.rec(S, day), St = S.states;
  const top = h('div', { id: 'top' },
    h('div', { class: 'who' }, h('b', {}, S.dom.name), h('small', {}, status(t))),
    h('button', { class: 'colourbtn ' + (St.red ? 'red' : 'green'), 'aria-label': St.red ? 'Red: paused. Say green' : 'Your colour: green. Say red', onclick: () => run(St.red ? greenFlow : redFlow) }),
    h('button', { class: 'btn ibtn', 'aria-label': 'Menu', onclick: menu }, '☰'));
  const line = said[0] || idleLine();
  const cv = h('canvas', { width: 48, height: 48 }); portrait(cv, S.dom, line.expr);
  const bubble = h('div', { class: 'say panel', onclick: () => { if (said.length) { said.shift(); home(); } } }, cv,
    h('div', {}, h('span', { class: 'who' }, S.dom.name), line.text, said.length > 1 ? h('span', { class: 'more' }, `▼ ${said.length - 1} more`) : null));
  const chips = h('div', { id: 'chips' }, todo(t).map(c => h('button', { class: 'chip ' + (c.cls || ''), onclick: c.go || null }, h('span', { class: 'grow' }, c.text), c.go ? h('span', { class: 'go' }, '›') : null)));
  const rules = S.rules.filter(r => r.on);
  const today = h('div', { class: 'today panel' }, h('h3', {}, 'Today'), rules.length ? rules.map(r => {
    const [cls, txt] = ruleStatus(r, t, day, d);
    return h('div', { class: 'li' }, h('span', { class: 'grow' }, ruleLabel(r, d)), h('span', { class: 'st ' + cls }, txt));
  }) : h('p', { class: 'note' }, 'No rules on. Add some from the menu.'));
  const n = World.run(S, t);
  const actions = h('div', { id: 'actions' },
    h('button', { class: 'btn', onclick: () => run(checkInFlow) }, 'Check in'),
    h('button', { class: 'btn', onclick: focusSheet }, 'Focus'),
    h('button', { class: 'btn', onclick: tellSheet }, pn('Tell {them}')),
    h('button', { class: 'btn', onclick: () => run(goodnightFlow) }, 'Goodnight'));
  mount(h('div', { class: 'screen' }, top, h('div', { class: 'home scroll' }, bubble, chips, today,
    h('div', { class: 'runline' }, n === 1 ? 'A day without a rule broken' : n > 1 ? `${n} days without a rule broken` : '')), actions), 'home');
}
function status(t) {
  const St = S.states, style = Dom.STYLES[S.dom.style].label;
  if (St.red) return 'Red: everything’s paused';
  if (St.away) return 'You’re away' + (St.away.until ? ' till ' + new Date(St.away.until).toLocaleDateString(undefined, { weekday: 'short' }) : '');
  if (St.impaired) return 'Waiting till you’re sober';
  if (St.ill) return 'Looking after you: you’re ill';
  if (S.focus) return 'Focusing';
  return `${style}, and yours`;
}
function ruleLabel(r, d) {
  if (r.type === 'bedtime' && d.earlyBed) return `In bed by ${Clock.addMinutes(r.params.time, -d.earlyBed)} (an early night)`;
  return Rules.label(r);
}
function ruleStatus(r, t, day, d) {
  const missed = S.breaches.some(b => b.rule === r.id && b.day === day && (b.how === 'missed' || b.how === 'late'));
  const forgiven = S.breaches.some(b => b.rule === r.id && b.day === day && b.status === 'forgiven');
  if (d.kept[r.id]) return ['kept', '✓'];
  if (forgiven) return ['due', 'let off'];
  if (missed) return ['missed', '✗'];
  if (r.type === 'checkin') return d.checkin != null ? ['missed', 'late'] : ['due', 'to do'];
  if (r.type === 'focus') return d.focus >= r.params.minutes ? ['kept', '✓'] : ['due', 'to do'];
  if (r.type === 'bedtime') return d.bed != null ? ['kept', 'in bed'] : ['due', 'tonight'];
  return ['due', ''];
}
// (the chips: what's waiting for you, most pressing first)
function todo(t) {
  const out = [], D = S.due, why = World.waiting(S, t), all = World.owedAll(S);
  if (S.focus) out.push({ text: 'Back to your focus block', cls: 'hot', go: focusScreen });
  if (S.talk.due && !why) out.push({ text: pn(`${S.dom.name} wants a word, out of character`), cls: 'talk', go: () => run(talkFlow) });
  if (D) {
    const k = D.plan.kind, step = D.step;
    if (step === 'told') out.push({ text: 'Answer for it', cls: 'hot', go: () => run(answerFlow) });
    else if (step === 'giving' && k === 'earlyBed') out.push({ text: `An early night: in bed by ${Clock.addMinutes(bedRule().params.time, -D.plan.params.hours * 60)}`, cls: 'wait' });
    else if (step === 'giving' && k === 'focus' && S.focus) { /* above */ }
    else if (step === 'giving') out.push({ text: { lines: `Your lines: ${D.linesDone || 0} of ${D.plan.params.count}`, corner: 'The corner', focus: 'Your extra focus block', spanking: 'Your spanking' }[k] || 'Carry on', cls: 'hot', go: () => run(answerFlow) });
    else if (step === 'aftercare' || step === 'fair') out.push({ text: pn('Come back to {them} for a minute'), cls: 'hot', go: () => run(answerFlow) });
  } else if (!why && all.length) {
    out.push({ text: `Answer for it (${all.length})`, cls: 'hot', go: () => run(answerFlow) });
  }
  if (why && all.length) out.push({ text: `${all.length} waiting: ` + { red: 'you said red', away: 'you’re away', impaired: 'till you’re sober', ill: 'till you’re well' }[why], cls: 'wait' });
  const g = !why && World.gateReady(S, t);
  if (g) out.push({ text: pn(`${S.dom.name} has something to ask you`), cls: 'talk', go: () => run(() => raiseFlow(g)) });
  if (S.terms.allow.spanking && !why) for (const I of S.impls.filter(x => x.state === 'calibrate')) out.push({ text: `Calibrate ${implThe(I)}`, go: () => run(() => calibrateFlow(I)) });
  if (S.marks && S.marks.broken) out.push({ text: 'It’s healed', go: () => run(async () => { World.healed(S, now()); save(); await tellText('Good. Thank you for telling me.', 'soft'); }) });
  if (S.states.away) out.push({ text: 'I’m back', go: () => run(async () => { World.back(S, now()); await tell('greenBack', {}, 'happy'); }) });
  return out;
}
const bedRule = () => S.rules.find(r => r.type === 'bedtime' && r.on) || Rules.make('bedtime');

// ── Checking in, focus, goodnight ──
async function checkInFlow() {
  const t = now(), r = S.rules.find(x => x.type === 'checkin' && x.on);
  if (!World.checkIn(S, t)) return tellText('You’ve checked in today already. Go on with your day.', 'soft');
  save(); sound('wake');
  const d = World.rec(S, World.today(S, t));
  if (!r) return tellText(`Morning, ${S.dom.pet}.`, 'soft');
  await (d.kept.checkin ? tell('checkin', {}, 'happy') : tell('checkinLate', {}, 'neutral'));
  World.news(S);
}
function focusSheet() {
  if (S.focus) return focusScreen();
  const r = S.rules.find(x => x.type === 'focus' && x.on), D = S.due;
  if (D && D.plan.kind === 'focus' && D.step === 'giving') return run(answerFlow);
  let mins = r ? r.params.minutes : 25;
  const seg = h('div', { class: 'seg' }, [15, 25, 45, 60, 90].map(m => h('button', { class: 'btn' + (m === mins ? ' on' : ''), onclick: e => { mins = m; for (const b of seg.children) b.classList.toggle('on', b === e.currentTarget); } }, m + 'm')));
  const close = sheet('Focus', h('div', { class: 'stack' },
    h('p', {}, pn('The screen stays on. Leave the app for more than ten seconds and the block ends there.')),
    r ? h('p', { class: 'note' }, `Your rule: ${Rules.label(r).toLowerCase()}.`) : null, seg,
    h('button', { class: 'btn go big wide', onclick: () => { close(); World.focusStart(S, now(), mins, 'rule'); save(); focusScreen(true); } }, 'Start')));
}
async function goodnightFlow() {
  const t = now(), d = World.rec(S, World.today(S, t)), early = S.due && S.due.plan.kind === 'earlyBed' && S.due.step === 'giving';
  World.bed(S, t); save(); sound('goodnight');
  if (early && S.due && S.due.step === 'aftercare') { await tellText('An early night, as you were told. Good.', 'soft'); await aftercareFlow(); }
  if (!d.said) {
    const a = await ask(say('debriefAsk'), [{ label: 'Nothing to tell', value: 'no' }, { label: 'There’s something', value: 'yes' }], 'soft');
    const ids = a === 'yes' ? await pickRules('What is it? Choose each one.') : [];
    World.debrief(S, now(), ids); save();
    await tell(ids.length ? 'owned' : 'nothing', {}, 'soft');
  } else await tell('goodnight', {}, 'soft');
}
// (choose rules, one at a time, for owning up)
async function pickRules(text) {
  const left = S.rules.filter(r => r.on).map(r => r.id).concat(['truth', 'manners']), out = [];
  for (;;) {
    const opts = left.filter(id => !out.includes(id)).map(id => ({ label: OWN[id] || cap(phrase(id)), value: id }));
    opts.push({ label: out.length ? 'That’s all' : 'Never mind', value: null, cls: out.length ? 'go' : '' });
    const v = await ask(out.length ? 'Anything else?' : text, opts, 'calm');
    if (!v) return out;
    out.push(v);
  }
}

// ── Telling them things ──
function tellSheet() {
  const St = S.states, b = (label, fn, cls) => h('button', { class: 'btn wide ' + (cls || ''), onclick: () => { close(); run(fn); } }, label);
  const close = sheet(pn('Tell {them}'), h('div', { class: 'stack' },
    h('div', { class: 'group' }, 'Own up'),
    h('p', { class: 'note' }, 'Owning up makes it lighter. Unprompted, lighter still.'),
    b('I’ve something to own up to', async () => {
      const ids = await pickRules('What is it?');
      for (const id of ids) World.ownUp(S, now(), id);
      save(); if (ids.length) await tell('ownUp', {}, 'soft');
    }),
    h('div', { class: 'group' }, 'How you are'),
    St.ill ? b('I’m better', async () => { World.well(S, now()); sound('better'); await tell('well', {}, 'happy'); })
      : b('I’m ill', async () => { World.ill(S, now()); sound('ill'); await tell('ill', {}, 'concerned'); }),
    St.impaired ? b('I’m sober', async () => { World.sober(S, now()); await tell('sober', {}, 'neutral'); })
      : b('I’ve been drinking, or taken something', async () => { World.impaired(S, now()); await tell('impaired', {}, 'concerned'); }),
    St.away ? b('I’m back', async () => { World.back(S, now()); await tell('greenBack', {}, 'happy'); })
      : b('I’m going away', async () => {
        const days = await ask('How long for?', [1, 2, 3, 7, 14].map(n => ({ label: n === 1 ? 'A day' : n + ' days', value: n })).concat([{ label: 'Never mind', value: 0 }]), 'calm');
        if (!days) return;
        const t = now(); World.away(S, t, t + days * DAY); await tellText('Go on, then. Nothing’s caught while you’re away. I’ll be here.', 'soft');
      }),
    h('div', { class: 'group' }, 'Your colour'),
    St.red ? b('Green', greenFlow, 'good') : b('Red: pause everything', redFlow, 'red')));
}
async function redFlow() { World.red(S, now()); save(); await tell('redPause', {}, 'tender'); }
async function greenFlow() { World.green(S, now()); save(); await tell('greenBack', {}, 'soft'); }

// ── Answering for it ──
// (what you're answering for: each charge, and how many times)
const times = k => (k === 2 ? ' (twice)' : k > 2 ? ` (${k} times)` : '');
function chargeList(D, warn) {
  const ids = warn ? D.warnIds : D.ids.filter(id => !D.warnIds.includes(id) || !(D.charges || []).length || D.plan.kind === 'warning'), n = new Map();
  for (const id of ids) { const b = S.breaches.find(x => x.id === id); if (b) n.set(b.rule, (n.get(b.rule) || 0) + 1); }
  return Lines.list([...n].map(([r, k]) => phrase(r) + times(k)));
}
// (several charges are answered in turn, in one sitting: each part, and what it's for)
const partsOf = D => D.plan.params.parts || [{ rules: [(D.charges && D.charges[0] && D.charges[0].rule) || 'consequence'], n: D.plan.params.strokes || D.plan.params.count || D.plan.params.minutes || 0 }];
const partName = p => Lines.list(p.rules.map(phrase));
const lineFor = p => Rules.line(Rules.byId(p.rules[0], S.rules));
// (which part a count, or a number of minutes, is in)
function partAt(parts, x) { let c = 0; for (let i = 0; i < parts.length; i++) { c += parts[i].n; if (x < c) return i; } return parts.length - 1; }
const partStart = (parts, i) => parts.slice(0, i).reduce((a, p) => a + p.n, 0);
const inTurn = (parts, unit) => (parts.length > 1 ? 'First ' + parts.map(p => `${p.n}${unit ? ' ' + unit : ''} for ${partName(p)}`).join(', then ') + '.' : '');
function tellOf(D) {
  const P = D.plan.params, k = D.plan.kind, parts = partsOf(D);
  if (k === 'lines') return parts.length > 1 ? pn(`Lines. ${parts.map((p, i) => `${i ? 'Then ' : ''}${p.n} of “${lineFor(p)}”`).join(' ')} Every one exactly right.`) : say('tell_lines', { n: P.count, line: lineFor(parts[0]) });
  if (k === 'corner') return say('tell_corner', { min: P.minutes }) + (parts.length > 1 ? ' ' + inTurn(parts, 'minutes') : '');
  if (k === 'focus') return say('tell_focus', { min: P.minutes }) + (parts.length > 1 ? ' ' + inTurn(parts, 'minutes') : '');
  if (k === 'earlyBed') return say('tell_earlyBed', { time: Clock.addMinutes(bedRule().params.time, -P.hours * 60) });
  if (k === 'spanking') {
    const I = S.impls.find(x => x.id === P.impl);
    return pn(`A spanking. ${cap(implThe(I))}, ${P.bare ? 'bare' : 'over your underwear'}: ${P.strokes} strokes, ${Impl.STRENGTHS[P.strength].label.toLowerCase()}, after a warm-up with your hand. ${inTurn(parts)}${parts.length > 1 ? ' ' : ''}I’ll talk you through it.`);
  }
  return say('tell_warning');
}
async function answerFlow() {
  let D = S.due;
  if (!D) {
    D = World.decide(S, now()); save();
    if (!D) {
      const why = World.impactOk(S, now());
      return why && Lines.has('wait_' + why) ? tell('wait_' + why, {}, 'calm') : tell('nothingOwed', {}, 'soft');
    }
  }
  if (D.step === 'told' && !(await toldFlow(D))) return;
  D = S.due; if (!D) return;
  if (D.step === 'giving') return give(D);
  if (D.step === 'aftercare') return aftercareFlow();
  if (D.step === 'fair') return fairFlow();
}
async function toldFlow(D) {
  await Talk.say(S.dom, say('charges', { list: chargeList(D) }), 'neutral');
  if (D.warnIds.length && D.plan.kind !== 'warning') await tellText(`And ${chargeList(D, true)}: that’s waited long enough. A warning for it.`, 'calm');
  for (;;) {
    const a = await ask(tellOf(D), [{ label: `Yes, ${S.dom.title}.`, value: 'yes', cls: 'go' }, { label: 'Whatever.', value: 'attitude' }, { label: 'I won’t.', value: 'refuse' }, { label: 'Red', value: 'red', cls: 'red' }], 'neutral');
    if (a === 'attitude') {
      World.respond(S, now(), 'attitude'); save(); await tell('attitude', {}, 'smug');
      D = S.due;
      if (!D) { await tellText('And that can’t be given today. It all keeps till it can.', 'neutral'); return false; }
      continue;
    }
    if (a === 'refuse') { World.respond(S, now(), 'refuse'); save(); await tell('refused', {}, 'neutral'); return false; }
    if (a === 'red') { World.redStop(S, now(), null); save(); await tell('red', {}, 'tender'); await aftercareFlow(); return false; }
    World.respond(S, now(), 'yes'); save();
    await tell('yes', {}, 'soft');
    return !!S.due;
  }
}
async function give(D) {
  const k = D.plan.kind;
  if (k === 'lines') return linesScreen();
  if (k === 'corner') return cornerScreen();
  if (k === 'focus') { if (!S.focus) World.focusStart(S, now(), D.plan.params.minutes, 'consequence'); save(); return focusScreen(true); }
  if (k === 'earlyBed') return tellText(`In bed by ${Clock.addMinutes(bedRule().params.time, -D.plan.params.hours * 60)}. Tell me goodnight before then.`, 'neutral');
  if (k === 'spanking') {
    const ok = await readyFlow(false); if (!ok) return;
    return sessionScreen();
  }
}
// (before any impact: sober, well, your colour, somewhere private)
async function readyFlow(calibrating) {
  await tell('ready_intro', {}, 'calm');
  const yn = [{ label: 'Yes', value: true }, { label: 'No', value: false }];
  const A = {};
  A.drink = await ask('Have you had a drink today, or taken anything?', yn, 'calm');
  if (!A.drink) A.well = await ask('Are you well?', yn, 'calm');
  if (!A.drink && A.well) A.colour = await ask('Your colour?', [{ label: 'Green', value: 'green', cls: 'good' }, { label: 'Yellow', value: 'yellow', cls: 'amber' }, { label: 'Red', value: 'red', cls: 'red' }], 'calm');
  if (!A.drink && A.well && A.colour === 'green') A.private = await ask('Are you somewhere private, with fifteen minutes to yourself?', [{ label: 'Yes', value: true }, { label: 'Not now', value: false }], 'calm');
  const R = World.readiness(S, now(), A); save();
  if (R.ok || (calibrating && R.why === 'today')) return true;
  const key = { impaired: 'ready_impaired', ill: 'ready_ill', red: A.colour === 'red' ? 'ready_red' : 'wait_red', yellow: 'ready_yellow', later: 'ready_later', tender: 'wait_tender', today: 'wait_today', broken: 'wait_broken' }[R.why];
  if (key) await tell(key, {}, 'tender');
  // (no impact today, or not yet: what it answers waits, and something else may fit)
  if (!calibrating && ['yellow', 'tender', 'today', 'red', 'broken', 'notToday'].includes(R.why) && S.due && S.due.step === 'giving') {
    World.drop(S); save();
    if (R.why === 'yellow') { const D = World.decide(S, now()); save(); if (D && await toldFlow(D) && S.due) await give(S.due); }
  }
  return false;
}

// ── The marks, aftercare, was that fair ──
async function marksFlow(implId) {
  const lv = await ask(say('marksAsk'), Object.entries(Marks.LEVELS).map(([k, L]) => ({ label: L.label, value: k })), 'concerned');
  World.marks(S, now(), lv, implId); save();
  if (lv === 'broken') return tell('marksBroken', {}, 'concerned');
  if (lv !== 'none') {
    const c = await ask('Have you got some cream, or aloe? Put some on.', [{ label: 'Done', value: true, cls: 'good' }, { label: 'I haven’t any', value: false }], 'soft');
    if (c) { World.cream(S, now()); save(); await tell('marksCream', {}, 'soft'); }
  }
}
async function aftercareFlow() {
  const D = S.due; if (!D || D.step !== 'aftercare') return D && D.step === 'fair' ? fairFlow() : null;
  sound('care');
  const used = World.approach(S);
  const main = (D.charges || []).slice().sort((a, b) => b.share - a.share)[0], mainRule = main ? main.rule : ((S.breaches.find(b => b.id === D.ids[0]) || {}).rule || 'consequence');
  if (used === 'why') await tell('after_why', { why: Rules.why(Rules.byId(mainRule, S.rules)) }, 'soft');
  else if (used === 'ask') {
    const f = await ask(say('after_ask'), [{ label: 'I’m all right', value: 'ok' }, { label: 'A bit shaken', value: 'shaken' }, { label: 'Not good', value: 'bad' }], 'tender');
    await tellText(f === 'ok' ? 'Good. I’m glad.' : 'Come here. It’s over, and you did well. Take your time.', 'tender');
  } else await tell('after_reassure', {}, 'tender');
  const ans = await ask(say('helped'), [{ label: 'Yes', value: 'yes' }, { label: 'A bit', value: 'some' }, { label: 'No', value: 'no' }], 'tender');
  let needed = null;
  if (ans === 'no') needed = await ask('What would have helped?', [{ label: 'Being told it’s over', value: 'reassure' }, { label: 'Hearing why it mattered', value: 'why' }, { label: 'Being asked how I am', value: 'ask' }].filter(o => o.value !== used), 'soft');
  World.aftercare(S, now(), used, ans, needed); save();
  if (needed) await tellText('Then that’s what I’ll do next time.', 'soft');
  return fairFlow();
}
async function fairFlow() {
  if (!S.due) return;
  const a = await ask(say('fairAsk'), [{ label: 'Too much', value: 'much' }, { label: 'About right', value: 'fair' }, { label: 'Too little', value: 'little' }], 'calm');
  World.fair(S, now(), a); save();
  await tell('fair_' + a, {}, 'soft');
}

// ── The serious talk, a trust gate ──
async function talkFlow() {
  const why = S.talk.due; if (!why) return;
  await tell('talk_' + why, {}, 'concerned');
  const a = await ask('What would help?', [{ label: 'Lighter rules for a while', value: 'lighter' }, { label: 'A pause: three days off', value: 'pause' }, { label: 'Carry on as we are', value: 'carry' }], 'concerned');
  World.talk(S, now(), a); save();
  await tell('talk_' + a, {}, 'soft');
}
async function raiseFlow(g) {
  const names = S.impls.filter(I => I.state === 'ready' && Impl.tier(I) === g).map(implThe);
  const a = await ask(say('raise', { impl: Lines.list(names) }), [{ label: 'Yes', value: true, cls: 'go' }, { label: 'Not yet', value: false }], 'smug');
  World.raise(S, now(), g, a); save();
  await tell(a ? 'raise_yes' : 'raise_no', {}, a ? 'happy' : 'soft');
}

// ── Doing it: the shell every doing screen has ──
function doing(title, kids, o) {
  Talk.close();
  const cv = h('canvas', { width: 48, height: 48 }); portrait(cv, S.dom, (o && o.expr) || 'calm');
  const line = h('div', { class: 'grow' }, (o && o.line) || '');
  mount(h('div', { class: 'screen scroll' }, h('div', { class: 'doing' },
    h('div', { class: 'mini' }, cv, h('div', {}, h('div', { style: { color: 'var(--brass)' } }, title), line)), kids)));
  return { line, cv };
}
const stopTimer = () => { clearInterval(timer); timer = null; };
function leave() { stopTimer(); wake(false); screen = 'home'; }

// ── Focus ──
function focusScreen(fresh) {
  const F = S.focus; if (!F) return home();
  screen = 'focus'; wake(true);
  const big = h('div', { class: 'clock' }), bar = h('i'), meter = h('div', { class: 'meter' }, bar);
  const V = doing(F.why === 'consequence' ? 'An extra focus block' : 'Focus', [
    h('div', { class: 'spacer' }), big, h('div', { class: 'lab' }, `of ${F.minutes} minutes`), meter, h('div', { class: 'spacer' }),
    h('p', { class: 'lab' }, 'Leave the app for more than ten seconds and it ends there.'),
    h('button', { class: 'btn wide', onclick: () => run(async () => { const a = await ask('Stop now? Only a whole block counts.', [{ label: 'Keep going', value: false, cls: 'go' }, { label: 'Stop', value: true }], 'neutral'); if (a) await endFocus(now()); else focusScreen(); }) }, 'Stop early')],
  { line: say('focusStart', { min: F.minutes }), expr: 'neutral' });
  const parts = F.why === 'consequence' && S.due && S.due.plan.kind === 'focus' ? partsOf(S.due) : null;
  let shown = null;
  const draw = () => {
    const t = now(), end = F.start + F.minutes * MIN;
    if (document.visibilityState === 'visible') F.seen = t;
    if (t >= end) { stopTimer(); return run(() => endFocus(end)); }
    big.textContent = mmss(end - t); bar.style.width = (100 * (t - F.start) / (F.minutes * MIN)) + '%';
    if (parts) { const m = (t - F.start) / MIN; V.line.textContent = turnLine(parts, m, shown, 'minutes') || V.line.textContent; shown = partAt(parts, m); }
  };
  stopTimer(); timer = setInterval(() => { draw(); if (Math.floor(now() / 1000) % 10 === 0) save(); }, 1000); draw();
  void V; void fresh;
}
async function endFocus(at) {
  const F = S.focus; if (!F) return;
  leave();
  const out = World.focusEnd(S, now(), at); save(); World.news(S);
  home();
  if (out.whole) { sound('done'); await tell('focusDone', {}, 'happy'); if (out.why === 'consequence' && S.due && S.due.step === 'aftercare') await aftercareFlow(); }
  else await tell('focusLeft', { done: Math.floor(out.done), min: out.minutes }, 'neutral');
}

// (moving on from one charge to the next, as the minutes go: what they say, or nothing)
function turnLine(parts, x, shown, unit) {
  if (parts.length < 2) return null;
  const i = partAt(parts, x);
  if (i === shown) return null;
  const left = Math.round(partStart(parts, i + 1) - Math.max(x, partStart(parts, i)));
  if (shown == null) return pn(`This is for ${partName(parts[i])}, ${left} ${unit}.`);
  return pn(`That’s ${partName(parts[shown])} done. Now ${left} ${unit} for ${partName(parts[i])}.`);
}

// ── Lines ──
const norm = s => String(s).toLowerCase().replace(/[‘’`]/g, '\'').replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
function linesScreen() {
  const D = S.due, n = D.plan.params.count, parts = partsOf(D), multi = parts.length > 1;
  const target = () => lineFor(parts[partAt(parts, D.linesDone)]);
  screen = 'lines'; D.linesDone = D.linesDone || 0;
  const count = h('div', { class: 'lab' }), done = h('div', { class: 'done' }), err = h('div', { class: 'err' }), tgt = h('div', { class: 'target' });
  const input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'sentences', spellcheck: false, placeholder: 'Type the line', onpaste: e => e.preventDefault(), ondrop: e => e.preventDefault(),
    onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } } });
  const box = h('div', { class: 'card2 panel linesbox' }, tgt, input, err, h('div', { class: 'row end', style: { marginTop: 'calc(var(--u) * 4)' } }, h('button', { class: 'btn go', onclick: () => submit() }, 'Next')), done);
  const draw = () => {
    const i = partAt(parts, D.linesDone), p = parts[i];
    tgt.textContent = target();
    count.textContent = multi ? `${Math.min(p.n, D.linesDone - partStart(parts, i))} of ${p.n}, for ${partName(p)}` : `${D.linesDone} of ${n}`;
    done.replaceChildren(...Array.from({ length: D.linesDone }, (x, k) => h('div', {}, `${k + 1}. ${lineFor(parts[partAt(parts, k)])}`)).reverse());
  };
  function submit() {
    if (!input.value.trim()) return;
    const was = partAt(parts, D.linesDone);
    if (norm(input.value) !== norm(target())) { err.textContent = 'Not quite. Again, exactly.'; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); return; }
    err.textContent = ''; input.value = ''; D.linesDone++; save(); sound('tap'); draw();
    const now_ = partAt(parts, D.linesDone);
    if (D.linesDone < n && now_ !== was) V.line.textContent = pn(`That’s ${partName(parts[was])} done. Now ${parts[now_].n} for ${partName(parts[now_])}.`);
    if (D.linesDone >= n) run(async () => { screen = 'home'; World.given(S, now(), { ended: 'done' }); save(); home(); await tellText('That’s all of them. Good.', 'soft'); await aftercareFlow(); });
    else input.focus();
  }
  const V = doing('Lines', [count, box, h('div', { class: 'spacer' }), h('button', { class: 'btn quiet', onclick: () => { screen = 'home'; home(); } }, 'Finish later')], { line: tellOf(D), expr: 'neutral' });
  draw(); setTimeout(() => input.focus(), 50);
}

// ── The corner ──
function cornerScreen() {
  const D = S.due, total = D.left == null ? D.plan.params.minutes : D.left;
  screen = 'corner';
  const big = h('div', { class: 'clock' }, mmss(total * MIN)), bar = h('i'), go = h('button', { class: 'btn go big wide' }, 'I’m in the corner');
  const V = doing('Corner time', [h('div', { class: 'spacer' }), big, h('div', { class: 'meter' }, bar), h('div', { class: 'spacer' }),
    h('p', { class: 'lab' }, 'Leave the app for more than ten seconds and what’s left is owed later.'), go], { line: say('tell_corner', { min: Math.ceil(total) }), expr: 'neutral' });
  const parts = partsOf(D), before = D.plan.params.minutes - total;
  let shown = null;
  go.onclick = () => {
    D.cornerAt = now(); save(); wake(true); go.remove(); V.line.textContent = pn('Face the wall. I’ll tell you when.');
    const draw = () => {
      const t = now(), el = t - D.cornerAt;
      if (document.visibilityState === 'visible') D.cornerSeen = t;
      if (el >= total * MIN) { stopTimer(); return run(() => cornerDone(total)); }
      big.textContent = mmss(total * MIN - el); bar.style.width = (100 * el / (total * MIN)) + '%';
      V.line.textContent = turnLine(parts, before + el / MIN, shown, 'minutes') || V.line.textContent; shown = partAt(parts, before + el / MIN);
    };
    stopTimer(); timer = setInterval(draw, 1000); draw();
  };
}
async function cornerDone(minutes, left) {
  leave();
  const D = S.due; if (D) { delete D.cornerAt; delete D.cornerSeen; }
  const r = World.cornerLeft(S, now(), minutes); save(); home();
  if (left) return tellText(`You left the corner. ${Math.ceil(r)} minute${Math.ceil(r) === 1 ? '' : 's'} still owed.`, 'neutral');
  sound('done');
  await tellText('Time. You can come out.', 'soft');
  await aftercareFlow();
}

// ── An instructed session ──
function instruction(I, P, o) {
  const kv = [['Position', Impl.POSITIONS[P.position] ? Impl.POSITIONS[P.position].say : 'As you’re comfortable.'], ['Where', Impl.AREAS[P.area] ? Impl.AREAS[P.area].say : Impl.AREAS.cheek.say],
    ['How', P.bare ? 'Bottoms out of the way, underwear down. Bare.' : 'Bottoms out of the way. Over your underwear.']];
  if (o && o.strokes) kv.push(['Then', `${P.strokes} with ${implThe(I)}, ${Impl.STRENGTHS[P.strength].label.toLowerCase()}`]);
  const H = Impl.handling(I);
  return h('div', { class: 'card2 panel instr' }, h('b', {}, cap(implThe(I))), h('div', { class: 'kv' }, kv.map(([k, v]) => [h('span', {}, k), h('span', {}, v)])), H ? h('div', { class: 'handling' }, H) : null);
}
function sessionScreen() {
  const D = S.due, P = D.plan.params, I = S.impls.find(x => x.id === P.impl) || Impl.hand();
  const X = Session.create(P, { impl: I, ways: S.terms.ways, edge: World.edge(S), t: now() });
  screen = 'session'; wake(true); sound('pager');
  const stage = h('div', { class: 'stack', style: { flex: 1 } });
  const redBtn = h('button', { class: 'btn red', onclick: () => { Session.red(X, now()); draw(); } }, 'Red: stop');
  const V = doing(pn('Your spanking'), [instruction(I, P, { strokes: true }), stage, h('div', { class: 'redbar' }, redBtn)], { expr: 'neutral' });
  const setLine = (text, expr) => { V.line.textContent = text; portrait(V.cv, S.dom, expr || 'neutral'); };
  let runT = null, tick = null;
  const colourAsk = () => {
    setLine((X.partDone ? X.partDone + ' ' : '') + say('colour'), 'calm'); X.partDone = null;
    stage.replaceChildren(h('div', { class: 'spacer' }), h('div', { class: 'row stretch' },
      h('button', { class: 'btn good big', onclick: () => { Session.colour(X, 'green', null, now()); setLine(say('green'), 'soft'); draw(true); } }, 'Green'),
      h('button', { class: 'btn amber big', onclick: yellowAsk } , 'Yellow'),
      h('button', { class: 'btn red big', onclick: () => { Session.red(X, now()); draw(); } }, 'Red')));
  };
  const yellowAsk = () => {
    setLine(pn('Thank you for telling me. What would put it right?'), 'tender');
    stage.replaceChildren(...Object.entries(Session.YELLOW).filter(([k]) => k !== 'implement' || !X.usingHand).map(([k, Y]) => h('button', { class: 'btn wide', onclick: () => {
      Session.colour(X, 'yellow', k, now()); setLine(say('fix_' + k), 'tender'); draw(true);
    } }, `${Y.label}: ${Y.fix.toLowerCase()}`)), h('button', { class: 'btn wide', onclick: () => { Session.enough(X, now()); draw(); } }, 'That’s enough for today'));
  };
  function draw(keepLine) {
    clearInterval(tick); tick = null;
    if (X.phase === 'done') return finish();
    if (X.ask) return colourAsk();
    if (X.phase === 'position') {
      setLine(say('position'), 'calm');
      return stage.replaceChildren(h('div', { class: 'spacer' }), h('button', { class: 'btn go big wide', onclick: () => { Session.inPosition(X, now()); draw(); } }, 'I’m in position'));
    }
    if (X.phase === 'warm') {
      if (!keepLine) setLine(say('warmRun'), 'neutral');
      const big = h('div', { class: 'clock' }, '0:30'), lab = h('div', { class: 'lab' }, `Warm-up ${X.run + 1} of ${X.plan.warm}: your hand, a smack a second`);
      const btn = h('button', { class: 'btn go big wide' }, 'Start');
      btn.onclick = () => {
        if (runT == null) {
          Session.runStart(X, now()); runT = now(); btn.textContent = 'Stop early'; btn.className = 'btn big wide';
          tick = setInterval(() => {
            const left = Discipline.RUN.seconds * 1000 - (now() - runT);
            big.textContent = mmss(left); sound('tap');
            if (left <= 0) { clearInterval(tick); runT = null; Session.runEnd(X, now()); setLine(say('warmDone'), 'soft'); draw(true); }
          }, 1000);
        } else { clearInterval(tick); runT = null; Session.runEnd(X, now()); draw(true); }
      };
      return stage.replaceChildren(lab, big, h('div', { class: 'spacer' }), btn);
    }
    // (counted: a charge at a time, if there's more than one)
    const pi = Session.part(X), Pt = X.parts[pi], multi = X.parts.length > 1, from = partStart(X.parts, pi);
    if (X.toldPart !== pi) {
      X.toldPart = pi;
      if (pi === 0) setLine(say('counted', { impl: X.usingHand ? 'your hand' : implThe(I), n: X.need, strength: Impl.STRENGTHS[X.strength].label.toLowerCase() }) + (multi ? ' ' + pn(`First, ${Pt.n} for ${partName(Pt)}.`) : ''), 'neutral');
      else setLine(pn(`Now ${Pt.n} for ${partName(Pt)}.`), 'neutral');
    }
    const n = h('span', { class: 'n' }, String(X.count - from)), zone = h('button', { class: 'tapzone' }, n,
      h('span', {}, multi ? `of ${Pt.n}, for ${partName(Pt)}` : `of ${X.need}. Tap after each one.`), multi ? h('small', {}, `${X.count} of ${X.need} in all`) : null);
    const breathe = () => {
      if (Session.breatherOver(X, now())) { zone.disabled = false; return draw(true); }
      zone.disabled = true; n.textContent = mmss(X.breatherTill - now());
    };
    zone.onclick = () => {
      const r = Session.stroke(X, now());
      if (r.said === 'breather') return;
      if (r.said === 'tooQuick') { setLine(say('tooQuick'), 'neutral'); zone.classList.remove('shake'); void zone.offsetWidth; zone.classList.add('shake'); return; }
      if (r.counted) { sound('tap'); n.textContent = String(X.count - from); if (r.said === 'last') setLine(say('last'), 'soft'); }
      if (r.said === 'part') X.partDone = pn(`That’s ${partName(X.parts[r.done])} done.`);
      if (r.said === 'colour' || r.said === 'last' || r.said === 'part') draw(true);
    };
    stage.replaceChildren(zone, h('div', { class: 'lab' }, X.usingHand ? 'Your hand, now' : '', X.gap > Session.GAP.usual ? ' Slower: a breath between.' : ''));
    if (!Session.breatherOver(X, now())) { breathe(); tick = setInterval(breathe, 500); }
  }
  async function finish() {
    clearInterval(tick); leave();
    const res = Session.result(X);
    run(async () => {
      if (res.ended === 'red') { World.redStop(S, now(), res); save(); home(); await tell('red', {}, 'tender'); }
      else { World.given(S, now(), res); save(); home(); await (res.ended === 'enough' ? tell('enough', {}, 'soft') : tellText('Good. You can get up, slowly.', 'soft')); }
      await marksFlow(P.impl);
      await aftercareFlow();
    });
  }
  draw();
}

// ── Calibration: against your hand at Firm, each way your terms allow, over underwear first ──
async function calibrateFlow(I) {
  const ways = ['under', 'bare'].filter(w => S.terms.ways.includes(w) && !I.cal[w]);
  if (!ways.length) { I.state = 'ready'; return; }
  await tell('calibrate', { impl: implThe(I) }, 'calm');
  if (!(await readyFlow(true))) return;
  for (const way of ways) {
    const rep = await calibScreen(I, way);
    screen = 'home'; home();
    if (rep.stop === 'red') { save(); return tell('red', {}, 'tender'); }
    if (rep.stop) return tellText('That’s enough for today. We’ll finish it another time.', 'tender');
    World.calibrated(S, now(), I.id, way, rep); save();
  }
  await marksFlow(I.id);
  const later = Impl.tier(I) > World.tierOk(S);
  await tellText(later ? `Thank you. ${cap(implThe(I))} is calibrated. It’s for later, once there’s trust.` : `Thank you. ${cap(implThe(I))} is ready.`, 'soft');
}
function calibScreen(I, way) {
  return new Promise(resolve => {
    screen = 'calibrate'; wake(true);
    const pos = Impl.positions(I, S.positions)[0] || Object.keys(S.positions).find(k => S.positions[k]) || 'bedEdge';
    const P = { position: pos, area: 'cheek', bare: way === 'bare', strength: 1 };
    const STEPS = [{ warm: true }, { hand: true, st: 1, n: 3, say: 'Your hand, firm. Three. This is the one to measure against.' }, { st: 0, n: 3, say: `Now ${implThe(I)}, light. Three.` }, { st: 1, n: 3, say: `${cap(implThe(I))}, firm. Three.` }];
    let i = -1, ended = false;
    const stage = h('div', { class: 'stack', style: { flex: 1 } });
    const V = doing(`Calibrating: ${way === 'bare' ? 'bare' : 'over your underwear'}`, [instruction(I, P), stage, h('div', { class: 'redbar' }, h('button', { class: 'btn red', onclick: () => stop('red') }, 'Red: stop'))], { line: say('position'), expr: 'calm' });
    let tick = null;
    const end = r => { if (ended) return; ended = true; clearInterval(tick); leave(); resolve(r); };
    function stop(why) {
      if (why === 'red') World.noteRed(S, now());
      end({ stop: why });
    }
    function next() {
      i++;
      if (i >= STEPS.length) return report();
      const St = STEPS[i];
      if (St.warm) {
        V.line.textContent = say('warmRun');
        const big = h('div', { class: 'clock' }, '0:30'), btn = h('button', { class: 'btn go big wide' }, 'Start');
        btn.onclick = () => {
          const t0 = now(); btn.remove();
          tick = setInterval(() => { const left = 30e3 - (now() - t0); big.textContent = mmss(left); sound('tap'); if (left <= 0) { clearInterval(tick); next(); } }, 1000);
        };
        return stage.replaceChildren(h('div', { class: 'lab' }, 'Your hand, a smack a second'), big, h('div', { class: 'spacer' }), btn);
      }
      V.line.textContent = pn(St.say);
      let c = 0;
      const n = h('span', { class: 'n' }, '0'), zone = h('button', { class: 'tapzone' }, n, h('span', {}, `of ${St.n}. Tap after each one.`));
      zone.onclick = () => { c++; n.textContent = String(c); sound('tap'); if (c >= St.n) (i === 1 || i === 3 ? colour() : next()); };
      stage.replaceChildren(zone);
    }
    function colour() {
      V.line.textContent = say('colour');
      stage.replaceChildren(h('div', { class: 'spacer' }), h('div', { class: 'row stretch' },
        h('button', { class: 'btn good big', onclick: next }, 'Green'), h('button', { class: 'btn amber big', onclick: () => stop('yellow') }, 'Yellow'), h('button', { class: 'btn red big', onclick: () => stop('red') }, 'Red')));
    }
    function report() {
      const rep = { sting: 0, thud: 0, weight: null };
      V.line.textContent = pn(`Now tell me what ${implThe(I)} is to you, against your hand.`);
      const scale = (k, lo, hi) => { const seg = h('div', { class: 'seg' }, [1, 2, 3, 4, 5].map(v => h('button', { class: 'btn', onclick: e => { rep[k] = v; for (const b of seg.children) b.classList.toggle('on', b === e.currentTarget); } }, String(v)))); return [seg, h('div', { class: 'row', style: { justifyContent: 'space-between' } }, h('small', {}, lo), h('small', {}, hi))]; };
      const wseg = h('div', { class: 'seg' }, Object.entries(Impl.WEIGHTS).map(([k, W]) => h('button', { class: 'btn', onclick: e => { rep.weight = k; for (const b of wseg.children) b.classList.toggle('on', b === e.currentTarget); } }, W.label)));
      const err = h('div', { class: 'err' });
      stage.replaceChildren(h('div', { class: 'card2 panel stack' },
        h('div', { class: 'field' }, h('span', {}, 'Sting: sharp, on the surface'), scale('sting', 'barely', 'fierce')),
        h('div', { class: 'field' }, h('span', {}, 'Thud: deep, a push'), scale('thud', 'barely', 'deep')),
        h('div', { class: 'field' }, h('span', {}, 'Weight, against your hand'), wseg), err,
        h('button', { class: 'btn go wide', onclick: () => { if (!rep.sting || !rep.thud || !rep.weight) { err.textContent = 'All three, please.'; return; } end(rep); } }, 'That’s it')));
    }
    stage.replaceChildren(h('div', { class: 'spacer' }), h('button', { class: 'btn go big wide', onclick: next }, 'I’m in position'));
  });
}

// ── The menu ──
function menu() {
  const item = (label, fn) => h('button', { class: 'btn wide', style: { justifyContent: 'flex-start' }, onclick: () => { close(); fn(); } }, label);
  const close = sheet('Menu', h('div', { class: 'stack' },
    item('Your rules', rulesSheet), item('What they may give you', termsSheet),
    S.terms.allow.spanking ? item('Your implements', implsSheet) : null, S.terms.allow.spanking ? item('Your positions', positionsSheet) : null,
    item(Sound.on() ? 'Sound: on' : 'Sound: off', () => { Sound.set(!Sound.on()); toast(Sound.on() ? 'Sound on' : 'Sound off'); }),
    item('Back up or restore', saveSheet), item('About Dommi', aboutSheet),
    h('button', { class: 'btn quiet', onclick: () => { close(); run(startAgain); } }, 'Start again')));
}
// (the menu's sheets: each is drawn again in place as you change it, scrolled where it was)
function rulesSheet() {
  const re = () => close.update(body());
  const check = (on, fn) => h('button', { class: 'check' + (on ? ' on' : ''), onclick: fn });
  const body = () => h('div', {}, S.rules.map(r => {
    const time = k => h('input', { type: 'time', value: r.params[k], onchange: e => { r.params[k] = e.target.value; save(); re(); } });
    const strict = h('select', { onchange: e => { r.strictness = e.target.value; save(); } }, Object.keys(Rules.STRICT).map(k => h('option', { value: k, selected: r.strictness === k }, cap(k))));
    const opts = r.type === 'focus' ? [h('select', { onchange: e => { r.params.minutes = +e.target.value; save(); re(); } }, [10, 15, 20, 25, 30, 45, 60].map(m => h('option', { value: m, selected: r.params.minutes === m }, m + ' minutes'))), 'by', time('time'), strict] : [time('time'), strict];
    return h('div', { class: 'rule' }, check(r.on, () => { r.on = !r.on; save(); re(); }), Rules.label(r), h('div', { class: 'opts' }, opts));
  }), h('p', { class: 'note', style: { marginTop: 'calc(var(--u) * 5)' } }, 'Changes count from now. Always in force: tell the truth, no back-talk, take a consequence once it’s given.'));
  const close = sheet('Your rules', body(), { onClose: () => { if (screen === 'home') home(); } });
}
function termsSheet() {
  const A = S.terms.allow, re = () => close.update(body());
  const check = (on, fn, fixed) => h('button', { class: 'check' + (on ? ' on' : '') + (fixed ? ' fixed' : ''), onclick: fixed ? null : fn });
  const row = (k, label) => h('div', { class: 'rule' }, check(A[k], () => { A[k] = !A[k]; save(); re(); }, k === 'warning'), label);
  const seg = (opts, cur, set) => h('div', { class: 'seg' }, opts.map(([k, l]) => h('button', { class: 'btn' + (cur === k ? ' on' : ''), onclick: () => { set(k); save(); re(); } }, l)));
  const body = () => h('div', {},
    row('warning', 'A warning'), row('lines', 'Lines'), row('corner', 'Corner time'), row('focus', 'An extra focus block'), row('earlyBed', 'An early night'), row('spanking', 'Real discipline, instructed'),
    A.spanking ? [h('div', { class: 'group' }, 'Bare, or over underwear'),
      seg([['ifSaid', 'Bare, if they say so'], ['under', 'Always over underwear']], S.terms.ways.includes('bare') ? 'ifSaid' : 'under', k => { S.terms.ways = k === 'ifSaid' ? ['under', 'bare'] : ['under']; for (const I of S.impls) if (I.state === 'ready' && !Impl.ready(I, S.terms.ways)) I.state = 'calibrate'; }),
      h('div', { class: 'group' }, 'How far'), seg(Object.entries(Discipline.RANGE).map(([k, R]) => [k, R.label]), S.terms.range, k => { S.terms.range = k; }),
      h('div', { class: 'group' }, 'For later, once there’s trust'),
      h('div', { class: 'rule' }, check(S.terms.later[1], () => { S.terms.later[1] = !S.terms.later[1]; save(); re(); }), 'Heavier implements'),
      h('div', { class: 'rule' }, check(S.terms.later[2], () => { S.terms.later[2] = !S.terms.later[2]; save(); re(); }), 'The heaviest, and the stingiest'),
      !Object.values(S.positions).some(Boolean) ? h('p', { class: 'err' }, 'Choose at least one position, from the menu.') : null] : null);
  const close = sheet('What they may give you', body(), { onClose: () => { if (screen === 'home') home(); } });
}
function positionsSheet() {
  const re = () => close.update(body());
  const body = () => h('div', {}, Object.entries(Impl.POSITIONS).map(([k, X]) => h('div', { class: 'rule' },
    h('button', { class: 'check' + (S.positions[k] ? ' on' : ''), onclick: () => { S.positions[k] = !S.positions[k]; save(); re(); } }), X.label)));
  const close = sheet('Your positions', body());
}
function implsSheet() {
  const re = () => close.update(body()), tier = World.tierOk(S);
  const stateOf = (I, day) => I.setAside ? 'Set aside till you’ve healed' : I.state === 'calibrate' ? 'Needs calibrating' : I.notToday === day ? 'Not today' : Impl.tier(I) > tier ? 'Ready, for later' : 'Ready';
  const add = h('div', { class: 'stack' });
  const body = () => {
    const day = World.today(S, now());
    const list = h('div', { class: 'list' }, S.impls.filter(I => I.state !== 'retired').map(I => h('div', { class: 'li' },
      h('span', { class: 'grow' }, cap(Impl.name(I)), h('br'), h('small', {}, stateOf(I, day))),
      I.state === 'calibrate' ? h('button', { class: 'btn', onclick: () => { close(); run(() => calibrateFlow(I)); } }, 'Calibrate') : null,
      I.kind !== 'hand' && I.state === 'ready' && I.notToday !== day ? h('button', { class: 'btn', onclick: () => { World.notToday(S, now(), I.id); save(); re(); } }, 'Not today') : null,
      I.kind !== 'hand' ? h('button', { class: 'btn quiet', onclick: () => { World.retire(S, I.id); save(); re(); } }, 'Retire') : null)));
    const kinds = h('div', { class: 'seg' }, Object.entries(Impl.KINDS).filter(([k]) => k !== 'hand').map(([k, K]) => h('button', { class: 'btn', onclick: () => {
      add.replaceChildren(h('div', { class: 'group' }, K.label), root.Setup.implForm({ kind: k, add: I => { World.addImpl(S, now(), I); save(); add.replaceChildren(); re(); toast(`${cap(Impl.name(I))}: added. Calibrate it when you’re free.`); } }));
    } }, cap(K.label.replace(/^A /, '').replace(/ with a handle$/, '')))));
    return [list, h('div', { class: 'group' }, 'Something new?'), kinds, add];
  };
  const close = sheet('Your implements', body(), { onClose: () => { if (screen === 'home') home(); } });
}
function saveSheet() {
  const file = h('input', { type: 'file', accept: '.json,application/json', class: 'hide', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const T = Save.fromJSON(await f.text());
      close();
      run(async () => { const a = await ask(`Restore this backup? It replaces everything here, with ${T.dom.name}.`, [{ label: 'Restore it', value: true, cls: 'go' }, { label: 'Keep what’s here', value: false }], 'calm'); if (a) { stopTimer(); wake(false); S = World.resume(T, now()); save(); said.length = 0; idle = null; screen = 'home'; toast('Restored.'); } });
    } catch (err) { toast(err.message); }
  } });
  const close = sheet('Back up or restore', h('div', { class: 'stack' },
    h('p', {}, 'Everything is kept on this device, and nowhere else. A backup is a file you keep.'),
    h('button', { class: 'btn wide', onclick: () => {
      const a = h('a', { href: URL.createObjectURL(new Blob([Save.toJSON(S)], { type: 'application/json' })), download: `dommi-${Clock.dayOf(now())}.json` });
      document.body.append(a); a.click(); a.remove(); toast('Saved a backup.');
    } }, 'Save a backup'),
    h('button', { class: 'btn wide', onclick: () => file.click() }, 'Restore from a backup'), file));
}
function aboutSheet() {
  sheet('About Dommi', h('div', { class: 'stack' },
    h('p', {}, pn(`${S.dom.name} keeps you to your rules, sits with you while you focus, and corrects you when you don’t, within the terms you agreed.`)),
    h('p', {}, 'Red stops anything, at once. Nothing is given when you’ve been drinking or you’re ill. Everything stays on this device.'),
    h('p', { class: 'note' }, 'Dommi is for adults. Made after Subbi, the other way round.')));
}
// (starting again is saying goodbye: from scratch with them, or someone new. Either way, everything you had together goes)
async function startAgain() {
  const pet = S.dom.pet;
  await tellText(`Start again? Then this is goodbye, ${pet}. Everything we’ve built goes with it: your rules, what’s owed, all I’ve learned about you.`, 'wistful');
  const a = await ask('Would you rather start from scratch with me?', [{ label: 'Yes, from scratch with you', value: 'same', cls: 'go' },
    { label: 'No, someone new', value: 'new' }, { label: 'Actually, let’s not', value: null }], 'tender');
  if (!a) return tellText('Good. I’d rather keep you.', 'soft');
  if (a === 'same') await tellText('Then we begin again, you and me. New terms, and a clean slate.', 'soft');
  else {
    await tellText(`Thank you for trusting me, ${pet}. With all of it. It meant something.`, 'tender');
    await tellText('Look after yourself. I wish you well.', 'soft');
  }
  const dom = S.dom;
  stopTimer(); wake(false); Talk.close();
  store.clear(); S = null; screen = 'setup'; said.length = 0; idle = null;
  root.Setup.start(begin, a === 'same' ? { dom } : { skipGate: true, restore: restored });
}
// (a backup restored before anyone was made, or in place of someone new: as it was, from now)
function restored(T) {
  S = World.resume(T, now()); save(); said.length = 0; idle = null; screen = 'home';
  home();
  run(async () => {
    await tellText(`There you are, ${S.dom.pet}. Everything’s as you left it.`, 'soft');
    await tellText('Nothing’s caught for the time in between. We carry on from today.', 'calm');
  });
}
// (the terms agreed: a new start)
function begin(made) {
  S = made; save(); screen = 'home';
  home();
  run(async () => {
    await tellText(`Those are the terms, ${S.dom.pet}. I’ll hold you to them.`, 'smug');
    await tellText('Check in with me each morning, and tell me goodnight. If you break a rule, I’ll know. If I don’t, you’ll tell me.', 'neutral');
    if (S.impls.some(I => I.state === 'calibrate')) await tellText('Your implements need calibrating before I use them. When you’re free.', 'calm');
  });
}

// ── Time ──
function tick() {
  if (!S) return;
  World.advance(S, now()); drain(); save();
  if (screen === 'home' && !busy && !Talk.open && !$('#veil')) home();
}
function devBar() {
  const jump = ms => { dev.offset += ms; localStorage.setItem('dommi.dev', dev.offset); tick(); toast(new Date(now()).toLocaleString()); };
  document.body.append(h('div', { class: 'dev' },
    h('button', { onclick: () => jump(10 * MIN) }, '+10m'), h('button', { onclick: () => jump(Clock.HOUR) }, '+1h'), h('button', { onclick: () => jump(6 * Clock.HOUR) }, '+6h'),
    h('button', { onclick: () => jump(DAY) }, '+1d'), h('button', { onclick: () => { dev.offset = 0; localStorage.removeItem('dommi.dev'); toast('Real time'); } }, 'now')));
}
document.addEventListener('visibilitychange', () => {
  if (!S) return;
  if (document.visibilityState === 'hidden') {
    hiddenAt = now();
    if (S.focus) S.focus.hiddenAt = hiddenAt;
    if (S.due && S.due.cornerAt) S.due.cornerSeen = hiddenAt;
    save(); return;
  }
  const away = hiddenAt != null && now() - hiddenAt > 10e3, at = hiddenAt; hiddenAt = null;
  if (S.focus) delete S.focus.hiddenAt;
  if (away && screen === 'focus' && S.focus) { stopTimer(); run(() => endFocus(at)); return; }
  if (away && screen === 'corner' && S.due && S.due.cornerAt) { stopTimer(); const done = (at - S.due.cornerAt) / MIN; run(() => cornerDone(done, true)); return; }
  tick();
});
// (opened again in the middle of something: focus carries on if you were only gone a moment, otherwise it ends when you left)
function recover() {
  const t = now(), F = S.focus;
  if (F) {
    const last = F.hiddenAt || F.seen || F.start;
    if (t - last > 10e3) { const out = World.focusEnd(S, t, Math.min(last, F.start + F.minutes * MIN)); push(out.whole ? say('focusDone') : say('focusLeft', { done: Math.floor(out.done), min: out.minutes }), out.whole ? 'happy' : 'neutral'); }
    else delete F.hiddenAt;
  }
  const D = S.due;
  if (D && D.cornerAt) {
    const done = ((D.cornerSeen || D.cornerAt) - D.cornerAt) / MIN; delete D.cornerAt; delete D.cornerSeen;
    const r = World.cornerLeft(S, t, done);
    if (typeof r === 'number') push(pn(`You left the corner. ${Math.ceil(r)} minute${Math.ceil(r) === 1 ? '' : 's'} still owed.`), 'neutral');
  }
}

function boot() {
  View.fit(); addEventListener('resize', View.fit);
  document.addEventListener('pointerdown', () => { try { Sound.unlock(); } catch (e) { /* none */ } }, { once: true });
  if ('serviceWorker' in navigator && !DEV && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (DEV) devBar();
  store = Save.store();
  try { S = store.load(); } catch (e) { S = null; toast(e.message); }
  setInterval(tick, 30e3);
  if (!S) { screen = 'setup'; return root.Setup.start(begin, { restore: restored }); }
  World.advance(S, now()); recover(); drain(); save();
  if (S.focus) focusScreen(); else home();
}

root.App = { now, get S() { return S; }, boot, home };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
