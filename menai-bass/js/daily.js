// The swim of the day: one spot, time, weather and set of fish, the same for everybody, new at midnight (UTC). No page or three.js here.
import { SPOTS, mulberry } from './strait.js';
export const CASTS = 12;
export const dayOf = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
// what the weather can be at each time. Mist needs low sun
export const SKIES = { dawn: ['mist', 'snow', 'fair', 'still'], midday: ['snow', 'fair', 'still'], evening: ['fair', 'snow', 'still'] };
// everybody meets the same water, however many bass they have had before
export const ANGLER = { ease: .3, craft: .6, lady: .12 };
export function swimOf(day = dayOf()) {
  const seed = hash('menai ' + day), n = Math.floor(Date.parse(day) / 864e5), r = mulberry(seed), times = ['dawn', 'evening', 'midday'];
  // spots and times take turns, out of step with each other, so that two days running never look the same
  const spot = SPOTS[n % SPOTS.length].id, time = times[(n + Math.floor(n / 3)) % 3], skies = SKIES[time];
  return { day, seed, spot, time, weather: skies[Math.floor(r() * skies.length)], casts: CASTS };
}
// where you are in today's: { day, left, best (lb), fish, name }. Yesterday's is dropped
export function today(log, day = dayOf()) { return log.daily?.day === day ? log.daily : { day, left: CASTS, best: 0, count: 0 }; }
