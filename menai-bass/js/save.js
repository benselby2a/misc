// What you have caught, kept on this device.
import { GOALS, LUNKER } from './ranks.js';
const KEY = 'menai-bass';
const blank = () => ({ count: 0, best: 0, bestName: '', lunkers: 0, last: [], known: {}, lure: 'minnow', spot: 'church', tutored: false,
  daily: null, top: [], goals: {}, spots: {}, lures: {}, away: 0 });
export function load() { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return blank(); } }
export function store(log) { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch { /* private browsing: play on without */ } }
// the biggest you have hooked and lost. Returns true if this is it
export function gotAway(log, w) { const most = w > log.away; if (most) { log.away = w; store(log); } return most; }
// returns { best: a new best?, by: how much over the old best (or under it, less than 0), goals: ids of those just reached }
export function record(log, fish, where, lure) {
  const old = log.best, best = fish.w > old, kept = { weight: fish.w, name: fish.name || '', when: Date.now() };
  log.count++; if (fish.w >= LUNKER) log.lunkers++;
  if (best) { log.best = fish.w; log.bestName = fish.name || ''; }
  if (fish.name) log.known[fish.name] = (log.known[fish.name] || 0) + 1;
  log.spots[where] = (log.spots[where] || 0) + 1; log.lures[lure] = (log.lures[lure] || 0) + 1;
  log.top.push(kept); log.top.sort((a, b) => b.weight - a.weight); log.top.length = Math.min(log.top.length, 10);
  const goals = GOALS.filter(g => !log.goals[g.id] && g.done(log, fish)).map(g => g.id); for (const id of goals) log.goals[id] = Date.now();
  log.last.unshift({ weight: fish.w, length: fish.len, name: fish.name || '', spot: where, lure, when: Date.now() });
  log.last.length = Math.min(log.last.length, 20);
  store(log); return { best, by: old ? fish.w - old : 0, goals };
}
