// Dommi: the day, on your clock. A day runs from four in the morning to four the next, so a bedtime after midnight still belongs to the
// day before. Everything is local time, as your phone has it.
//
//   Clock.HOUR · Clock.DAY · Clock.ROLL (minutes: when a day starts) · Clock.minutes('22:30') → 1350 · Clock.dayOf(t) → 'YYYY-MM-DD'
//   · Clock.at(day, 'HH:MM') → t (on that day: before four, it's the small hours after it) · Clock.dayStart(day) · Clock.nextDay(day)
//   · Clock.hhmm(t) → '22:30' · Clock.said(t) → 'half ten' · Clock.addMinutes('22:30', -60) → '21:30'
(function (root) {
'use strict';
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR, ROLL = 4 * 60;
const pad = n => String(n).padStart(2, '0');
const minutes = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return (((h || 0) * 60 + (m || 0)) % 1440 + 1440) % 1440; };
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = day => { const [y, m, d] = day.split('-').map(Number); return [y, m - 1, d]; };
// (the day a moment belongs to: before four in the morning, it's still yesterday)
function dayOf(t) { const d = new Date(t); if (d.getHours() * 60 + d.getMinutes() < ROLL) d.setDate(d.getDate() - 1); return keyOf(d); }
// (a time on a day: before four, it's the small hours after it)
function at(day, hhmm) {
  const [y, m, d] = parse(day), mins = minutes(hhmm);
  return new Date(y, m, d + (mins < ROLL ? 1 : 0), Math.floor(mins / 60), mins % 60).getTime();
}
const dayStart = day => { const [y, m, d] = parse(day); return new Date(y, m, d, ROLL / 60, 0).getTime(); };
const nextDay = day => { const [y, m, d] = parse(day); return keyOf(new Date(y, m, d + 1)); };
const hhmm = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const addMinutes = (hm, n) => { const x = ((minutes(hm) + n) % 1440 + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
// (a time as you'd say it: 'nine', 'half ten', 'quarter past eight', '7:40')
const WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
function said(t) {
  const d = new Date(t), h = d.getHours(), m = d.getMinutes(), w = i => WORDS[((i % 12) + 12) % 12];
  if (m === 0) return h === 0 ? 'midnight' : h === 12 ? 'midday' : w(h);
  if (m === 30) return 'half ' + w(h);
  if (m === 15) return 'quarter past ' + w(h);
  if (m === 45) return 'quarter to ' + w(h + 1);
  return `${(h % 12) || 12}:${pad(m)}`;
}

const api = { MIN, HOUR, DAY, ROLL, minutes, dayOf, at, dayStart, nextDay, hhmm, addMinutes, said };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Clock = api;
})(typeof window !== 'undefined' ? window : globalThis);
