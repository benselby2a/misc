// What you have to show for it: ranks by your best fish, goals from the first schoolie on, and how the Strait answers a regular. No page or three.js here.
import { clamp } from './strait.js';
export const LUNKER = 8, MIN_CM = 42;

// a rank for your best fish, in lb. Names in gametext.js
export const RANKS = [0, .1, 3, 5, 8, 10, 13, 16];
export function rankOf(best) { let i = 0; while (i < RANKS.length - 1 && best >= RANKS[i + 1]) i++; return i; }
// { rank, next: weight of the next rank or null, part: how far there from the last, 0 to 1 }
export function progress(best) {
  const rank = rankOf(best), next = RANKS[rank + 1] ?? null;
  return { rank, next, part: next ? clamp((best - RANKS[rank]) / (next - RANKS[rank])) : 1 };
}

// goals, easy ones first. Each looks at the log with the new fish already in it
const size = o => Object.keys(o || {}).length;
export const GOALS = [
  { id: 'first', done: l => l.count >= 1 }, { id: 'legal', done: (l, f) => f.len * 100 >= MIN_CM }, { id: 'five', done: l => l.count >= 5 },
  { id: 'spots', done: l => size(l.spots) >= 3 }, { id: 'lures', done: l => size(l.lures) >= 5 }, { id: 'proper', done: l => l.best >= 5 },
  { id: 'lunker', done: l => l.lunkers >= 1 }, { id: 'fifty', done: l => l.count >= 50 }, { id: 'double', done: l => l.best >= 10 },
  ...['Cheeky Charlie', 'Jumping Jojo', 'Tall Paul', 'Mighty Jude', 'Terrible Trevor', 'Fierce Louise', 'Big Ben'].map(n => ({ id: n.split(' ')[1].toLowerCase(), done: l => l.known[n] })),
];

// what the water makes of you. ease: 1 for a beginner, gone after ten fish; it only ever helps with small ones.
// craft: how good the ordinary fish run, growing as you keep at it. lady: the chance that the biggest of all is about
export function angler(log) {
  return { ease: clamp(1 - log.count / 10), craft: clamp(log.count / 40), lady: Math.min(.4, .03 + log.count * .004 + (log.best >= LUNKER ? .08 : 0) + (log.best >= 10 ? .1 : 0)) };
}
