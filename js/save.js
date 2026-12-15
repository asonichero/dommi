// Dommi: the save. After Subbi's js/save.js: the world (js/world.js) is plain JSON, written out with a version (moved forward when the version
// changes), kept on the device, and exported or imported as a file for a backup. It never leaves the device otherwise. An import is checked:
// it must be Dommi's, made by an adult, and have your Dom/me in it.
//
//   Save.toJSON(S) → text · Save.fromJSON(text) → S (throws if it isn't a Dommi save, or is refused) · Save.store(storage?, key?) → { load(), save(S), clear() }
(function (root) {
'use strict';
const use = (name, file) => root[name] || require(file);
const KEY = 'dommi.save';
// (each step moves a save from one version to the next; none yet)
const MIGRATE = {};
function toJSON(S) { return JSON.stringify({ app: 'dommi', v: S.v, saved: S.clock.t, state: S }); }
function fromJSON(text) {
  let o; try { o = JSON.parse(text); } catch (e) { throw new Error('That isn’t a Dommi save.'); }
  if (!o || o.app !== 'dommi' || !o.state || typeof o.state !== 'object') throw new Error('That isn’t a Dommi save.');
  let S = o.state;
  const World = use('World', './world.js');
  while (S.v < World.V) { const m = MIGRATE[S.v]; if (!m) throw new Error('That save is too old to open.'); S = m(S); }
  if (S.v > World.V) throw new Error('That save is from a newer Dommi.');
  if (S.adult !== true) throw new Error('Dommi is for adults only.');
  if (!S.dom || !S.dom.name) throw new Error('That save is missing your Dom/me.');
  for (const k of ['clock', 'rules', 'impls', 'terms', 'breaches', 'memory', 'states', 'learn', 'trust']) if (!S[k]) throw new Error('That save is damaged.');
  return S;
}
function memory() { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
function store(storage, key) {
  const st = storage || (typeof localStorage !== 'undefined' ? localStorage : memory()), k = key || KEY;
  return {
    load() { const t = st.getItem(k); return t ? fromJSON(t) : null; },
    save(S) { st.setItem(k, toJSON(S)); },
    clear() { st.removeItem(k); },
  };
}

const api = { KEY, MIGRATE, toJSON, fromJSON, store };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Save = api;
})(typeof window !== 'undefined' ? window : globalThis);
