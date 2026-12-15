// Dommi: before anything. The 18+ gate; the creator (who your Dom/me is: a woman or a man, their pronouns, a name from suggestions or your
// own, their look and style, what you call each other); then the terms: your rules, what they may give you, and, if you opt in to real
// discipline, how far it goes, your implements (run through in order, anything turned down left out) and your positions; and the traffic
// lights. Agreeing makes the world (js/world.js).
//
//   Setup.start(done(S)) · Setup.implForm(o) (one implement's questions, for the implements sheet too)
(function (root) {
'use strict';
const { h, mount, portrait } = root.View;
const Dom = root.Dom, Impl = root.Impl, Rules = root.Rules, Discipline = root.Discipline;

// (restoring a backup, in place of making anyone: offered at the gate (on a new phone, say), and on the creator's first page when
// you're starting again with someone new)
function restorer(restore, title, enabled) {
  const err = h('div', { class: 'err' });
  const file = h('input', { type: 'file', accept: '.json,application/json', class: 'hide', onchange: async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { restore(root.Save.fromJSON(await f.text())); } catch (x) { err.textContent = x.message; }
  } });
  const button = h('button', { class: 'btn wide', disabled: !enabled, onclick: () => file.click() }, 'Restore from a backup');
  return { button, panel: h('div', { class: 'panel stack' }, h('h2', {}, title),
    h('p', {}, 'Restore a backup you saved, and carry on where you left off.'), button, err, file) };
}

// (the gate)
function gate(next, restore) {
  let ok = false;
  const go = h('button', { class: 'btn go big wide', disabled: true, onclick: next }, 'Enter');
  const R = restore ? restorer(restore, 'Been here before?', false) : null;
  return h('div', { class: 'screen scroll' }, h('div', { class: 'page' },
    h('h1', { class: 'title' }, 'Dommi'),
    h('p', { class: 'lede' }, 'A Dom/me who keeps you to your rules, sits with you while you focus, and corrects you when you don’t.'),
    h('div', { class: 'panel stack' },
      h('h2', {}, 'For adults only'),
      h('p', {}, 'Dommi has adult themes, and if you opt in, instructed discipline you carry out yourself. It isn’t sexual.'),
      h('p', {}, 'Everything stays on this device. Nothing is sent anywhere.'),
      h('label', { class: 'li', style: { cursor: 'pointer' } },
        h('button', { class: 'check', onclick: e => { ok = !ok; e.currentTarget.classList.toggle('on', ok); go.disabled = !ok; if (R) R.button.disabled = !ok; } }),
        h('span', { class: 'grow' }, 'I’m 18 or over, and I want to go on.')),
      go),
    R ? R.panel : null));
}

// ── The creator ──
function creator(C, step, next, back, restore) {
  const steps = h('div', { class: 'steps' }, [1, 2, 3].map(i => h('i', { class: i <= step ? 'on' : '' })));
  const cv = h('canvas', { width: 48, height: 48 });
  const draw = () => portrait(cv, Dom.create(C), step === 3 ? 'smug' : 'neutral');
  const err = h('div', { class: 'err' });
  let body;
  const reRender = () => mount(creator(C, step, next, back, restore), 'creator' + step);
  if (step === 1) {
    const names = Dom.suggest(C.gender, C.seed, 4);
    const nameIn = h('input', { type: 'text', value: C.name || '', maxlength: 24, placeholder: 'Or a name of your own', oninput: e => { C.name = e.target.value; } });
    body = [h('h2', {}, 'Who they are'),
      h('div', { class: 'field' }, h('span', {}, 'Their body'), h('div', { class: 'seg' }, Object.entries(Dom.GENDERS).map(([k, G]) =>
        h('button', { class: 'btn' + (C.gender === k ? ' on' : ''), onclick: () => { C.gender = k; C.pronouns = G.pronouns; C.name = ''; C.title = ''; C.look.hairStyle = k === 'man' ? 'short' : 'long'; reRender(); } }, G.label)))),
      h('div', { class: 'field' }, h('span', {}, 'Their pronouns'), h('div', { class: 'seg' }, Object.entries(Dom.PRONOUNS).map(([k, P]) =>
        h('button', { class: 'btn' + (C.pronouns === k ? ' on' : ''), onclick: () => { C.pronouns = k; reRender(); } }, P.label)))),
      h('div', { class: 'field' }, h('span', {}, 'Their name'),
        h('div', { class: 'seg', style: { marginBottom: 'calc(var(--u) * 4)' } }, names.map(n => h('button', { class: 'btn' + (C.name === n ? ' on' : ''), onclick: () => { C.name = n; reRender(); } }, n)),
          h('button', { class: 'btn quiet', onclick: () => { C.seed = (C.seed * 1103515245 + 12345) >>> 0; reRender(); } }, 'More')),
        nameIn)];
  } else if (step === 2) {
    const L = C.look;
    const sw = (key, list) => h('div', { class: 'swatches' }, list.map(c => h('button', { class: 'swatch' + (L[key] === c ? ' on' : ''), style: { background: c }, 'aria-label': c, onclick: () => { L[key] = c; reRender(); } })));
    body = [h('h2', {}, 'How they look'), h('div', { class: 'preview' }, cv),
      h('div', { class: 'field' }, h('span', {}, 'Skin'), sw('skin', root.Figure.SKIN)),
      h('div', { class: 'field' }, h('span', {}, 'Hair'), sw('hair', root.Figure.HAIRS),
        h('div', { class: 'seg' }, root.Figure.HAIR.map(s => h('button', { class: 'btn' + (L.hairStyle === s ? ' on' : ''), onclick: () => { L.hairStyle = s; reRender(); } }, s[0].toUpperCase() + s.slice(1))))),
      h('div', { class: 'field' }, h('span', {}, 'Eyes'), sw('eyes', root.Figure.EYES)),
      h('div', { class: 'field' }, h('span', {}, 'What they wear'), sw('top', root.Figure.CLOTH),
        h('div', { class: 'seg' }, [['tee', 'Short sleeves'], ['long', 'Long sleeves']].map(([k, l]) => h('button', { class: 'btn' + (L.topStyle === k ? ' on' : ''), onclick: () => { L.topStyle = k; reRender(); } }, l))))];
  } else {
    const titles = (Dom.TITLES[C.pronouns === 'they' ? 'they' : C.gender] || []).concat([C.name].filter(Boolean));
    body = [h('h2', {}, 'Their style'), h('div', { class: 'preview' }, cv),
      ...Object.entries(Dom.STYLES).map(([k, St]) => h('button', { class: 'btn card' + (C.style === k ? ' on' : ''), onclick: () => { C.style = k; reRender(); } }, h('b', {}, St.label), St.blurb)),
      h('div', { class: 'field', style: { marginTop: 'calc(var(--u) * 6)' } }, h('span', {}, 'What you call them'),
        h('div', { class: 'seg', style: { marginBottom: 'calc(var(--u) * 4)' } }, titles.map(n => h('button', { class: 'btn' + (C.title === n ? ' on' : ''), onclick: () => { C.title = n; reRender(); } }, n))),
        h('input', { type: 'text', value: C.title || '', maxlength: 24, placeholder: 'Or your own', oninput: e => { C.title = e.target.value; } })),
      h('div', { class: 'field' }, h('span', {}, 'What they call you'),
        h('div', { class: 'seg', style: { marginBottom: 'calc(var(--u) * 4)' } }, Dom.PETS.map(n => h('button', { class: 'btn' + (C.pet === n ? ' on' : ''), onclick: () => { C.pet = n; reRender(); } }, n))),
        h('input', { type: 'text', value: C.pet || '', maxlength: 24, placeholder: 'Or your own, or your name', oninput: e => { C.pet = e.target.value; } }))];
  }
  draw();
  const ok = () => {
    const D = Dom.create(C);
    if (step === 1 && !D.name) return 'They need a name.';
    if (step === 3) return Dom.check(D);
    return null;
  };
  return h('div', { class: 'screen scroll' }, h('div', { class: 'page' },
    h('h1', { class: 'title' }, 'Your Dom/me'), steps,
    h('div', { class: 'panel' }, body),
    restore && step === 1 ? restorer(restore, 'Have a backup?', true).panel : null,
    err,
    h('div', { class: 'foot' }, back ? h('button', { class: 'btn', onclick: back }, 'Back') : h('span'), h('button', { class: 'btn go', onclick: () => { const e = ok(); if (e) err.textContent = e; else next(); } }, 'Next'))));
}

// ── One implement's questions: what it's made of (what's refused, said), and a nickname (a paddle must have one) ──
function implForm(o) {
  const K = Impl.KINDS[o.kind], st = { material: null, nickname: '' }, err = h('div', { class: 'err' });
  const mats = K.materials ? Object.assign({}, K.materials, Object.fromEntries(Object.keys(K.refused || {}).map(k => [k, k[0].toUpperCase() + k.slice(1)]))) : null;
  const refusal = h('div', { class: 'refused' });
  const seg = mats ? h('div', { class: 'seg' }, Object.entries(mats).map(([k, l]) => h('button', { class: 'btn', onclick: e => {
    st.material = k; for (const b of seg.children) b.classList.toggle('on', b === e.currentTarget);
    const why = Impl.refuse(o.kind, k); refusal.textContent = why || ''; add.disabled = !!why;
  } }, l))) : null;
  const nick = h('input', { type: 'text', maxlength: 24, placeholder: K.nickname ? 'Its nickname' : 'A nickname, if you like', oninput: e => { st.nickname = e.target.value; } });
  const add = h('button', { class: 'btn go', onclick: () => {
    if (mats && !st.material) return (err.textContent = 'What’s it made of?');
    if (K.nickname && !st.nickname.trim()) return (err.textContent = 'Give it a nickname, so I can ask for it by name.');
    o.add(Impl.make(o.kind, { material: st.material, nickname: st.nickname }));
  } }, o.addLabel || 'Add it');
  return h('div', { class: 'stack' }, seg, refusal, nick, err, h('div', { class: 'row' }, add, o.leave ? h('button', { class: 'btn', onclick: o.leave }, o.leaveLabel || 'Leave it out') : null));
}

// ── The terms ──
const STEPS = ['rules', 'allow', 'how', 'impls', 'positions', 'lights'];
function terms(Tm, dom, i, next, back) {
  const name = STEPS[i], spank = Tm.allow.spanking;
  const shown = STEPS.filter(s => spank || !['how', 'impls', 'positions'].includes(s));
  const steps = h('div', { class: 'steps' }, shown.map(s => h('i', { class: shown.indexOf(s) <= shown.indexOf(name) ? 'on' : '' })));
  const cv = h('canvas', { width: 48, height: 48 }); portrait(cv, dom, 'neutral');
  const say = text => h('div', { class: 'say panel' }, cv, h('div', {}, h('span', { class: 'who' }, dom.name), root.Dom.pn(dom, text)));
  const err = h('div', { class: 'err' });
  const re = () => mount(terms(Tm, dom, i, next, back), 'terms' + i);
  const check = (on, fn, fixed) => h('button', { class: 'check' + (on ? ' on' : '') + (fixed ? ' fixed' : ''), onclick: fixed ? null : fn });
  let body, ok = () => null;
  if (name === 'rules') {
    const R = Tm.rules, strict = id => h('select', { onchange: e => { R[id].strictness = e.target.value; } }, Object.keys(Rules.STRICT).map(k => h('option', { value: k, selected: R[id].strictness === k }, k[0].toUpperCase() + k.slice(1))));
    const time = (id, k) => h('input', { type: 'time', value: R[id][k], onchange: e => { R[id][k] = e.target.value; } });
    body = [say('First, your rules. When you check in, when you focus, when you go to bed.'),
      h('div', { class: 'panel' }, h('h2', {}, 'Your rules'),
        h('div', { class: 'rule' }, check(R.checkin.on, () => { R.checkin.on = !R.checkin.on; re(); }), 'Check in with me by', h('div', { class: 'opts' }, time('checkin', 'time'), strict('checkin'))),
        h('div', { class: 'rule' }, check(R.focus.on, () => { R.focus.on = !R.focus.on; re(); }), 'A focus block every day', h('div', { class: 'opts' },
          h('select', { onchange: e => { R.focus.minutes = +e.target.value; } }, [15, 25, 45, 60].map(m => h('option', { value: m, selected: R.focus.minutes === m }, m + ' minutes'))), 'by', time('focus', 'time'), strict('focus'))),
        h('div', { class: 'rule' }, check(R.bedtime.on, () => { R.bedtime.on = !R.bedtime.on; re(); }), 'In bed by', h('div', { class: 'opts' }, time('bedtime', 'time'), strict('bedtime'))),
        h('p', { class: 'note', style: { marginTop: 'calc(var(--u) * 5)' } }, 'Relaxed has half an hour’s grace, firm a quarter, strict none. Always in force: tell the truth, no back-talk, and take a consequence once it’s given.'))];
  } else if (name === 'allow') {
    const A = Tm.allow, row = (k, label, blurb) => h('div', { class: 'rule' }, check(A[k], () => { A[k] = !A[k]; re(); }, k === 'warning'), h('div', {}, label, blurb ? h('div', { class: 'note' }, blurb) : null));
    body = [say('What I may give you when you break them. Nothing outside this, ever.'),
      h('div', { class: 'panel' }, h('h2', {}, 'What they may give you'),
        row('warning', 'A warning'), row('lines', 'Lines', 'Typed out, every one exactly right.'), row('corner', 'Corner time', 'Timed, with the app open.'),
        row('focus', 'An extra focus block'), row('earlyBed', 'An early night', 'Kept by telling me goodnight in time.'),
        row('spanking', 'Real discipline, instructed', 'A spanking you give yourself, called stroke by stroke, with your own implements, calibrated to you. Red stops it at once. Never when you’ve been drinking or you’re ill.'))];
  } else if (name === 'how') {
    const segOf = (opts, cur, set) => h('div', { class: 'seg' }, opts.map(([k, l]) => h('button', { class: 'btn' + (cur === k ? ' on' : ''), onclick: () => { set(k); re(); } }, l)));
    body = [say('How it’s given, and how far it goes.'),
      h('div', { class: 'panel' }, h('h2', {}, 'Bare, or over your underwear'),
        segOf([['ifSaid', 'Bare, if I say so'], ['under', 'Always over underwear']], Tm.way, k => { Tm.way = k; }),
        h('p', { class: 'note', style: { marginTop: 'calc(var(--u) * 4)' } }, 'Bottoms are always out of the way, so it’s one layer or none. Your upper thighs are bare either way, so they’re only used if bare is agreed.')),
      h('div', { class: 'panel' }, h('h2', {}, 'How far a correction should take you'),
        segOf(Object.entries(Discipline.RANGE).map(([k, R]) => [k, R.label]), Tm.range, k => { Tm.range = k; }),
        h('p', { class: 'note', style: { marginTop: 'calc(var(--u) * 4)' } }, 'I’ll learn what that means for you from your colours, and never go past it.')),
      h('div', { class: 'panel' }, h('h2', {}, 'For later, once there’s trust'),
        h('div', { class: 'rule' }, check(Tm.later[1], () => { Tm.later[1] = !Tm.later[1]; re(); }), h('div', {}, 'Heavier implements', h('div', { class: 'note' }, 'Much heavier than your hand: a paddle, usually. Raised after a fortnight, if it’s going well, and only with your yes.'))),
        h('div', { class: 'rule' }, check(Tm.later[2], () => { Tm.later[2] = !Tm.later[2]; re(); }), h('div', {}, 'The heaviest, and the stingiest', h('div', { class: 'note' }, 'Far heavier, or as stingy as it gets: a belt or a hanger, usually. Four weeks at the soonest.'))))];
  } else if (name === 'impls') {
    body = [say('Your implements. Not everyone has a paddle. Tell me what you’ve got; turn down anything you’d rather not.'), implsRun(Tm, re)];
    ok = () => (Tm.run < Impl.RUN.length ? 'Answer each one first.' : null);
  } else if (name === 'positions') {
    const P = Tm.positions;
    body = [say('Where you can be. Not every sofa arm can be reached or will hold you. Only what you choose here, ever.'),
      h('div', { class: 'panel' }, h('h2', {}, 'Your positions'), Object.entries(Impl.POSITIONS).map(([k, X]) => h('div', { class: 'rule' }, check(P[k], () => { P[k] = !P[k]; re(); }), X.label)))];
    ok = () => (Object.values(P).some(Boolean) ? null : 'Choose at least one.');
  } else {
    body = [say('One more thing, and it matters most. The traffic lights.'),
      h('div', { class: 'panel stack' }, h('h2', {}, 'Green, yellow, red'),
        h('p', {}, 'I’ll ask your colour. Green, we carry on. Yellow, we pause, and I put it right: slower, lighter, your hand, or a breather.'),
        h('p', {}, 'Red stops anything, at once. Nothing overrides it, it’s never held against you, and what it stopped is never owed later. Out of a session, red pauses everything till you say green.'),
        h('p', {}, 'There’s no other safeword. Red is the word, for everyone, always.'),
        h('p', {}, 'Never when you’ve been drinking or taken anything: what’s owed waits till you’re sober. Never when you’re ill: I’ll look after you instead.'))];
  }
  const nextLabel = name === 'lights' ? 'Agree to the terms' : 'Next';
  return h('div', { class: 'screen scroll' }, h('div', { class: 'page' },
    h('h1', { class: 'title' }, 'The terms'), steps, body, err,
    h('div', { class: 'foot' }, back ? h('button', { class: 'btn', onclick: back }, 'Back') : h('span'), h('button', { class: 'btn go', onclick: () => { const e = ok(); if (e) err.textContent = e; else next(); } }, nextLabel))));
}
// (the run-through: paddles first; the chopping board only if there are none; then the hairbrush, the hanger, the belt)
function implsRun(Tm, re) {
  const have = Tm.impls, R = Impl.RUN;
  while (Tm.run < R.length && R[Tm.run].onlyIfNone && have.some(I => I.kind === R[Tm.run].onlyIfNone)) Tm.run++;
  const listEl = have.length ? h('div', { class: 'list', style: { marginBottom: 'calc(var(--u) * 6)' } }, have.map(I =>
    h('div', { class: 'li' }, h('span', { class: 'grow' }, (n => n[0].toUpperCase() + n.slice(1))(Impl.name(I)), I.nickname ? h('span', { class: 'note' }, ' · ' + Impl.KINDS[I.kind].label.replace(/^A /, '').toLowerCase()) : null),
      h('button', { class: 'btn quiet', onclick: () => { Tm.impls = have.filter(x => x !== I); re(); } }, 'Remove')))) : null;
  if (Tm.run >= R.length) return h('div', { class: 'panel' }, h('h2', {}, 'That’s everything'), listEl || h('p', {}, 'Your hand, then. That’s enough.'),
    h('p', { class: 'note' }, 'Each one is calibrated before it’s used. Something new later? Tell me from the menu.'), h('button', { class: 'btn quiet', onclick: () => { Tm.run = 0; Tm.excluded = []; re(); } }, 'Start the run-through again'));
  const Q = R[Tm.run], next = () => { Tm.run++; re(); }, leave = () => { if (!Tm.excluded.includes(Q.kind)) Tm.excluded.push(Q.kind); next(); };
  if (Q.many) {
    const mine = have.filter(I => I.kind === Q.kind);
    return h('div', { class: 'panel' }, h('h2', {}, Q.ask), listEl,
      Tm.adding || !mine.length && Tm.adding !== false ? implForm({ kind: Q.kind, addLabel: mine.length ? 'Add this one too' : 'Add this paddle', add: I => { Tm.impls.push(I); Tm.adding = false; re(); } }) : null,
      h('div', { class: 'row', style: { marginTop: 'calc(var(--u) * 6)' } },
        mine.length && !Tm.adding ? h('button', { class: 'btn', onclick: () => { Tm.adding = true; re(); } }, 'Another') : null,
        h('button', { class: 'btn' + (mine.length ? ' good' : ''), onclick: () => { Tm.adding = null; mine.length ? next() : leave(); } }, mine.length ? 'That’s all my paddles' : 'No paddles')));
  }
  return h('div', { class: 'panel' }, h('h2', {}, Q.ask), listEl,
    implForm({ kind: Q.kind, addLabel: 'Yes, add it', add: I => { Tm.impls.push(I); next(); }, leave, leaveLabel: Q.kind === 'belt' ? 'No belt, or leave it out' : 'Leave it out' }));
}

// (o.skipGate: from the creator, when you're starting again with someone new. o.dom: from the terms, starting again with the same Dom/me.
// o.restore(S): a backup restored in place of making anyone, offered on the first page there is: the gate, or the creator's first)
function start(done, o) {
  o = o || {};
  const D = o.dom, first = D ? 4 : o.skipGate ? 1 : 0;
  const C = D ? { gender: D.gender, pronouns: D.pronouns, name: D.name, style: D.style, title: D.title, pet: D.pet, look: Object.assign({}, D.look), seed: 1 }
    : { gender: 'woman', pronouns: 'she', name: '', style: 'strict', title: '', pet: '', look: Object.assign({}, Dom.LOOK, { hairStyle: 'long' }), seed: (Date.now() >>> 0) % 100000 + 1 };
  const Tm = { rules: { checkin: { on: true, time: '09:00', strictness: 'firm' }, focus: { on: true, minutes: 25, time: '20:00', strictness: 'firm' }, bedtime: { on: true, time: '23:00', strictness: 'firm' } },
    allow: { warning: true, lines: true, corner: true, focus: true, earlyBed: true, spanking: false }, way: 'ifSaid', range: 'real', later: { 1: false, 2: false },
    impls: [], excluded: [], run: 0, adding: null, positions: {} };
  const go = step => {
    step = Math.max(first, step);
    const back = s => (step > first ? s : null);
    if (step === 0) return mount(gate(() => go(1), o.restore));
    if (step >= 1 && step <= 3) return mount(creator(C, step, () => go(step + 1), back(() => go(step - 1)), first === 1 ? o.restore : null), 'creator' + step);
    const dom = Dom.create(C);
    let i = step - 4;
    const skip = k => !Tm.allow.spanking && ['how', 'impls', 'positions'].includes(STEPS[k]);
    if (i >= STEPS.length) return finish(dom);
    if (skip(i)) return go(step + (go.dir || 1));
    go.dir = 1;
    mount(terms(Tm, dom, i, () => { go.dir = 1; go(step + 1); }, back(() => { go.dir = -1; go(step - 1); })), 'terms' + i);
  };
  const finish = dom => {
    const rules = ['checkin', 'focus', 'bedtime'].map(id => Rules.make(id, { on: Tm.rules[id].on, strictness: Tm.rules[id].strictness,
      params: id === 'focus' ? { minutes: Tm.rules.focus.minutes, time: Tm.rules.focus.time } : { time: Tm.rules[id].time } }));
    const S = root.World.create({ t: root.App.now(), dom, rules, impls: Tm.allow.spanking ? Tm.impls : [], positions: Tm.positions,
      terms: { allow: Tm.allow, ways: Tm.way === 'ifSaid' ? ['under', 'bare'] : ['under'], range: Tm.range, later: Tm.later, excluded: Tm.excluded } });
    done(S);
  };
  go(first);
}

root.Setup = { start, implForm };
})(window);
