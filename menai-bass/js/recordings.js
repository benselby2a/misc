// The real recordings in sounds/ (who made them: sounds/CREDITS.md; how they were cut: tools/build_sounds.py).
// Fetched without holding anything up. Until one is here, or if it never comes, sound.js uses its own made-up version.
export const SHOTS = { plop: 4, splash: 3, big: 3, slurp: 3, swish: 2, snap: 1, gull: 2, oyster: 2 };       // how many takes of each
export const LOOPS = { drag: 1.619, lap: 14.8 };        // seconds in one turn of the loop, as build_sounds.py says
const LEAD = .15, SLOT = .1, CLICKS = 8;                 // spare at both ends of a loop; the reel's single clicks are this far apart in one file
const takes = n => SHOTS[n] === 1 ? [n] : Array.from({ length: SHOTS[n] }, (_, i) => n + (i + 1));
export const FILES = ['clicks', 'drag', ...['plop', 'splash', 'swish', 'slurp', 'big', 'snap'].flatMap(takes), 'lap', ...['gull', 'oyster'].flatMap(takes)];     // the most wanted first

// where the sound begins: MP3 puts a little silence in front, and not every browser takes it off again
export function onset(d, part = .03) {
  let top = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > top) top = Math.abs(d[i]);
  let i = 0; while (i < d.length && Math.abs(d[i]) < top * part) i++; return i;
}
const decode = (c, bytes) => new Promise((yes, no) => { const p = c.decodeAudioData(bytes, yes, no); p?.then?.(yes, no); });       // old Safari has no promise

export function createRecordings({ get = f => fetch(f), wait = ms => new Promise(r => setTimeout(r, ms)), pick = Math.random } = {}) {
  const have = {}, bytes = {}, last = {}, opening = new Set(); let busy = null, c = null, arrived = () => {};
  const fresh = f => !have[f] && !opening.has(f);
  async function bring(f) {
    if (bytes[f] || !fresh(f)) return;
    const r = await get(`sounds/${f}.mp3`); if (!r.ok) throw new Error(f); bytes[f] = await r.arrayBuffer();
  }
  async function unpack(f) {
    if (!c || !bytes[f] || !fresh(f)) return; const b = bytes[f]; delete bytes[f]; opening.add(f);      // decoding empties it, so a failure means fetching it again
    try { const buf = await decode(c, b), at = onset(buf.getChannelData(0)) / buf.sampleRate; have[f] = { buf, at: Math.max(0, at - .002) }; } finally { opening.delete(f); }
    arrived(f);
  }
  // three at a time, each tried three times. with: the audio context to decode with; without one yet, they are only fetched
  async function load(using, then) {
    if (using) { c = using; arrived = then || arrived; for (const f of FILES) unpack(f).catch(() => {}); }
    if (busy) return busy;
    const queue = FILES.filter(f => fresh(f) && !bytes[f]);
    const work = async () => { while (queue.length) { const f = queue.shift(); for (let k = 0; k < 3; k++) try { await bring(f); await unpack(f); break; } catch { if (k < 2) await wait(800 * (k + 1)); } } };
    busy = Promise.all([work(), work(), work()]).then(() => { busy = null; }); return busy;
  }
  return {
    load, get busy() { return !!busy; }, has: n => !!have[n], get missing() { return FILES.filter(f => !have[f]); },
    // one take of a sound, never the same one twice running
    take(name) {
      const all = takes(name).filter(n => have[n]); if (!all.length) return null;
      const some = all.length > 1 ? all.filter(n => n !== last[name]) : all, n = some[Math.floor(pick() * some.length)]; last[name] = n; return have[n];
    },
    click() {        // one click of the reel: where it is in its file
      const h = have.clicks; if (!h) return null; let k = Math.floor(pick() * CLICKS); if (k === last.click) k = (k + 1) % CLICKS; last.click = k;
      return { buf: h.buf, at: h.at + k * SLOT, long: .05 };
    },
    loop(name) { const h = have[name]; return h && { buf: h.buf, from: LEAD, to: LEAD + LOOPS[name] }; },
  };
}
