// Dommi: the pieces every screen is made of. Elements, the screen's pixel (--u, from the width, in whole device pixels so it stays crisp),
// sheets from the bottom, a toast, your Dom/me's portrait (Subbi's js/ui/figure.js), and the conversation box: their card on top, centred,
// with the choices under it (Subbi's layout). And the screen kept on while you're at something (the Screen Wake Lock API).
//
//   View.h(tag, props, ...kids) · View.mount(el, key) · View.fit() · View.sheet(title, body) → close (close.update(body)) · View.toast(text)
//   · View.portrait(canvas, dom, expr) · View.Talk.say(dom, text, expr) · View.Talk.ask(dom, text, options, expr) → value · View.Talk.close()
//   · View.wake(on)
(function (root) {
'use strict';
const $ = (q, el) => (el || document).querySelector(q);
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
  return el;
}
// (a screen into the app. Given the key of the screen that's showing, it's the same screen drawn again: it keeps where you'd scrolled to)
function mount(el, key) {
  const app = $('#app'), same = key != null && app.dataset.key === key;
  const tops = same ? [...app.querySelectorAll('.scroll')].map(x => x.scrollTop) : [];
  app.replaceChildren(el); app.dataset.key = key == null ? '' : key;
  if (same) [...app.querySelectorAll('.scroll')].forEach((x, i) => { if (tops[i]) x.scrollTop = tops[i]; });
  return el;
}
// (the UI's pixel: as many whole device pixels as fit a 205-pixel column, at least one)
function fit() {
  const dpr = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min(innerWidth, 470) * dpr / 205)), u = k / dpr, root = document.documentElement.style;
  root.setProperty('--u', u + 'px'); root.setProperty('--f', 10 * u + 'px'); root.setProperty('--lh', 13 * u + 'px');
}
// (a sheet from the bottom. close.update(body) draws it again where it is, scrolled where it was)
function sheet(title, body, o) {
  const veil = h('div', { id: 'veil' }), close = () => { veil.remove(); el.remove(); if (o && o.onClose) o.onClose(); };
  const inner = h('div', { class: 'body' }, body);
  const el = h('div', { class: 'sheet panel', role: 'dialog' },
    h('div', { class: 'head' }, h('h2', {}, title), h('button', { class: 'btn ibtn', 'aria-label': 'Close', onclick: close }, '✕')), inner);
  veil.addEventListener('click', close);
  document.body.append(veil, el);
  close.update = b => { const top = inner.scrollTop; inner.replaceChildren(...[b].flat()); inner.scrollTop = top; };
  return close;
}
let toastT = null;
function toast(text) {
  let el = $('#toast'); if (!el) { el = h('div', { id: 'toast', class: 'panel gone' }); document.body.append(el); }
  el.textContent = text; el.classList.remove('gone');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('gone'), 2600);
}
// (their portrait into a canvas, 48 by 48)
function portrait(cv, dom, expr) {
  const P = root.Figure.portrait(dom.look, { body: dom.body, expr: expr || 'neutral' });
  cv.width = P.w; cv.height = P.h;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(P.w, P.h); img.data.set(P.data); ctx.putImageData(img, 0, 0);
  return cv;
}
// ── The conversation box ──
const Talk = (() => {
  let el = null, cv = null, txt = null, who = null, choices = null, tap = null;
  function open(dom) {
    if (el) return;
    cv = h('canvas', { width: 48, height: 48 }); txt = h('div', { class: 'txt' }); who = h('div', { class: 'who' }); tap = h('div', { class: 'tap' });
    choices = h('div', { class: 'choices' });
    el = h('div', { id: 'talk' }, h('div', { class: 'stack' }, h('div', { class: 'box panel' }, h('div', {}, who, txt), cv, tap), h('div', { style: { height: 'calc(var(--u) * 5)' } }), choices));
    document.body.append(el);
  }
  function show(dom, text, expr) {
    open(dom);
    who.textContent = dom.name; txt.textContent = text; portrait(cv, dom, expr);
  }
  // (a line: tap anywhere to go on)
  function say(dom, text, expr) {
    show(dom, text, expr); choices.replaceChildren(); tap.textContent = '▼';
    return new Promise(res => { const go = e => { e.stopPropagation(); el.removeEventListener('click', go); if (root.Sound) root.Sound.play('tap'); res(); }; setTimeout(() => el.addEventListener('click', go), 120); });
  }
  // (a line with choices under it: [{ label, value, cls }])
  function ask(dom, text, options, expr) {
    show(dom, text, expr); tap.textContent = '';
    return new Promise(res => {
      choices.replaceChildren(...options.map(o => h('button', { class: 'btn ' + (o.cls || ''), onclick: e => { e.stopPropagation(); if (root.Sound) root.Sound.play('tap'); res(o.value); } }, o.label)));
    });
  }
  function close() { if (el) el.remove(); el = null; }
  return { say, ask, close, get open() { return !!el; } };
})();
// ── The screen kept on ──
let lock = null, want = false;
async function wake(on) {
  want = !!on;
  try {
    if (!on) { if (lock) await lock.release(); lock = null; return; }
    if (lock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; });
  } catch (e) { lock = null; }
}
document.addEventListener('visibilitychange', () => { if (want && document.visibilityState === 'visible') wake(true); });

root.View = { $, h, mount, fit, sheet, toast, portrait, Talk, wake };
})(window);
