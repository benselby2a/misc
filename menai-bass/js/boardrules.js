// What may go on the high score board. The game cleans a name with this before sending; the server (server/) checks with the same file.
import { SCENARIOS, HOME } from './scenarios.js';
export const NAME_MAX = 14, MOST = 19.6 * 16;
const BAD = ['fuck', 'shit', 'cunt', 'nigg', 'bitch', 'whore', 'slut', 'twat', 'wank', 'paedo', 'rapist'];
const LURES = ['shad', 'surface', 'minnow', 'metal', 'soft'], SPOTS = ['church', 'swellies', 'bridge'];
export const cleanName = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} '.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
export function isRude(name) {
  const flat = name.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/[^a-z]/g, '');
  return BAD.some(w => flat.includes(w));
}
// { name, oz, lure, spot, day: 'YYYY-MM-DD' or null, scenario } or null if it can't be right. now: the server's clock
export function validEntry(e, now = Date.now()) {
  if (!e || typeof e !== 'object') return null;
  const name = cleanName(e.name), day = e.day ?? null, scenario = e.scenario ?? HOME;
  if (!name || isRude(name) || !Number.isInteger(e.oz) || e.oz < 12 || e.oz > MOST || !LURES.includes(e.lure) || !SPOTS.includes(e.spot) || !SCENARIOS.some(s => s.id === scenario)) return null;
  if (day !== null && !(/^\d{4}-\d\d-\d\d$/.test(day) && Math.abs(Date.parse(day) + 432e5 - now) < 1296e5)) return null;     // today, give or take a clock
  return { name, oz: e.oz, lure: e.lure, spot: e.spot, day, scenario };
}
