// Dommi: your Dom/me, as the creator makes them (after Subbi's js/sub.js, turned round). Dommi is the app's name, not theirs: their gender,
// name, look and style are yours to choose. A woman's body or a man's, with pronouns chosen; a name from suggestions that fit, or your own;
// a style (Subbi's four resistance styles become four ways of being in charge); what you call them, and what they call you.
//
//   Dom.GENDERS · Dom.PRONOUNS · Dom.STYLES · Dom.NAMES · Dom.TITLES · Dom.PETS · Dom.suggest(gender, seed, n) · Dom.create(o) · Dom.check(p)
//   · Dom.pn(p, text) (fills {they} {them} {their} {theirs} {themself} {theyre} {is} {s} {have}, and capitalised as {They} …)
(function (root) {
'use strict';
const GENDERS = { woman: { label: 'A woman', body: 'f', pronouns: 'she' }, man: { label: 'A man', body: 'm', pronouns: 'he' } };
const PRONOUNS = {
  she: { label: 'She / her', they: 'she', them: 'her', their: 'her', theirs: 'hers', themself: 'herself', theyre: 'she’s', is: 'is', s: 's', have: 'has' },
  he: { label: 'He / him', they: 'he', them: 'him', their: 'his', theirs: 'his', themself: 'himself', theyre: 'he’s', is: 'is', s: 's', have: 'has' },
  they: { label: 'They / them', they: 'they', them: 'them', their: 'their', theirs: 'theirs', themself: 'themself', theyre: 'they’re', is: 'are', s: '', have: 'have' },
};
// (Subbi's four resistance styles, as four ways of being in charge. Each has its own lines (js/lines.js), and its own first guess at what
// helps you in aftercare, till it learns)
const STYLES = {
  strict: { label: 'Strict', blurb: 'Clear rules, kept. Few words, and they mean them.', approach: 'why', prefer: { spanking: 0.3, corner: 0.2 } },
  nurturing: { label: 'Nurturing', blurb: 'Warm, and firm because they care. Checks you’ve eaten.', approach: 'reassure', prefer: { lines: 0.2, earlyBed: 0.2, focus: 0.1 } },
  playful: { label: 'Playful', blurb: 'Teasing and quick. Fun, till it isn’t.', approach: 'ask', prefer: { spanking: 0.2, corner: 0.1 } },
  cool: { label: 'Cool', blurb: 'Calm, exact, unhurried. Never raises their voice.', approach: 'why', prefer: { lines: 0.2, focus: 0.2 } },
};
// (suggested names, for each body: chosen from, or your own)
const NAMES = {
  woman: ['Eleanor', 'Vivienne', 'Margot', 'Helena', 'Celeste', 'Imogen', 'Rosalind', 'Juliet', 'Sabine', 'Harriet', 'Delphine', 'Cora', 'Isadora', 'Maren', 'Thea', 'Valerie'],
  man: ['Alexander', 'Julian', 'Marcus', 'Sebastian', 'Theo', 'Adrian', 'Hugo', 'Rhys', 'Gabriel', 'Laurence', 'Callum', 'Felix', 'Ronan', 'Silas', 'Elliot', 'Damian'],
};
// (what you call them: suggestions, or your own, or their name)
const TITLES = { woman: ['Ma’am', 'Miss', 'Mistress', 'Madam'], man: ['Sir', 'Master'], they: ['Sir', 'Ma’am', 'Boss'] };
// (what they call you: suggestions, or your own, or your name)
const PETS = ['pet', 'darling', 'sweetheart', 'brat', 'love'];
const LOOK = { skin: '#eec1a0', hair: '#4a3022', hairStyle: 'short', eyes: '#4a3020', top: '#3a3a3e', topStyle: 'long', bottoms: '#3d4a73', shoes: '#5a4a42', bottomsStyle: 'trousers' };

// (a few suggestions, the same for the same seed)
function suggest(gender, seed, n) {
  const list = (NAMES[gender] || NAMES.woman).slice(), out = [];
  let s = (seed >>> 0) || 1;
  while (out.length < Math.min(n || 4, list.length)) {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    const i = s % list.length;
    out.push(list.splice(i, 1)[0]);
  }
  return out;
}
const tidy = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 24);
function create(o) {
  o = o || {};
  const gender = GENDERS[o.gender] ? o.gender : 'woman', G = GENDERS[gender];
  const style = STYLES[o.style] ? o.style : 'strict';
  return {
    gender, body: G.body, pronouns: PRONOUNS[o.pronouns] ? o.pronouns : G.pronouns,
    name: tidy(o.name), style, title: tidy(o.title), pet: tidy(o.pet),
    look: Object.assign({}, LOOK, o.look || {}),
  };
}
// (what's missing, in plain words; null if they're ready)
function check(p) {
  if (!p || !GENDERS[p.gender]) return 'Choose who they are.';
  if (!p.name) return 'They need a name.';
  if (!STYLES[p.style]) return 'Choose their style.';
  if (!p.title) return 'Choose what you call them.';
  if (!p.pet) return 'Choose what they call you.';
  return null;
}
// (their pronouns into a line: {they} … and, capitalised, {They} …)
function pn(p, text) {
  const P = PRONOUNS[(p && p.pronouns) || 'they'];
  return String(text).replace(/\{(they|them|their|theirs|themself|theyre|is|s|have|They|Them|Their|Theirs|Themself|Theyre)\}/g, (m, k) => {
    const v = P[k.toLowerCase()];
    return k[0] === k[0].toUpperCase() ? v[0].toUpperCase() + v.slice(1) : v;
  });
}

const api = { GENDERS, PRONOUNS, STYLES, NAMES, TITLES, PETS, LOOK, suggest, create, check, pn };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Dom = api;
})(typeof window !== 'undefined' ? window : globalThis);
