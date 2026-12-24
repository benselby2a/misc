// What you have caught, kept on this device.
const KEY = 'menai-bass';
const blank = () => ({ count: 0, best: 0, bestName: '', lunkers: 0, last: [], known: {}, lure: 'minnow', spot: 'church', tutored: false });
export function load() { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return blank(); } }
export function store(log) { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch { /* private browsing: play on without */ } }
export const LUNKER = 8, MIN_CM = 42;
// returns whether it is a new best
export function record(log, fish, where, lure) {
  const best = fish.w > log.best;
  log.count++; if (fish.w >= LUNKER) log.lunkers++;
  if (best) { log.best = fish.w; log.bestName = fish.name || ''; }
  if (fish.name) log.known[fish.name] = (log.known[fish.name] || 0) + 1;
  log.last.unshift({ weight: fish.w, length: fish.len, name: fish.name || '', spot: where, lure, when: Date.now() });
  log.last.length = Math.min(log.last.length, 20);
  store(log); return best;
}
