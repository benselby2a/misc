// Picks up a new version by itself: looks now and then, fetches every file of it past the browser's own stale copies, makes sure
// each is the right one, and restarts when nothing would be lost. No page or three.js here, so it can be tested in Node.
import { BUILD, FILES } from './version.js';
export const CHECK = { first: 4e3, every: 3 * 60e3, soonest: 20e3, patience: 3 * 60e3, again: 10 * 60e3 };
const KEY = 'menai-updated';
export function parse(text) {
  const build = /BUILD = '(\w+)'/.exec(text)?.[1], files = /FILES = (\{[^}]*\})/.exec(text)?.[1];
  try { return build && files ? { build, files: JSON.parse(files) } : null; } catch { return null; }
}
const print = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');

// free(late) says whether a restart would lose nothing; late once it has waited a while. go() restarts
export function createUpdates({ free, go, get = (...a) => fetch(...a), now = Date.now, store = globalThis.sessionStorage, mine = { build: BUILD, files: FILES } }) {
  let asked = -Infinity, busy = false, ready = null, since = 0, gone = false, last = null;
  try { last = JSON.parse(store.getItem(KEY)); } catch { /* private browsing */ }
  // has the browser swap its copies for the new ones. false if any is not the one it should be: the site is still changing over
  async function bring(next) {
    const want = Object.keys(next.files).filter(f => !/^(lib|sounds)\//.test(f) || next.files[f] !== mine.files[f]);
    const right = await Promise.all(want.map(async f => { const r = await get(f, { cache: 'reload' }); return r.ok && await print(await r.arrayBuffer()) === next.files[f]; }));
    if (!right.every(Boolean)) return false;
    const r = await get('js/version.js', { cache: 'reload' }); if (!r.ok || parse(await r.text())?.build !== next.build) return false;
    return (await get('./', { cache: 'reload' })).ok;           // the page is kept under this address too
  }
  const up = {
    async look() {
      if (busy || gone || now() - asked < CHECK.soonest) return;
      busy = true; asked = now();
      try {
        const r = await get(`js/version.js?check=${asked}`, { cache: 'no-store' }), next = r.ok && parse(await r.text());
        // if it has just restarted for this one and is still the old one, leave it a while rather than go round and round
        if (next && next.build !== mine.build && next.build !== ready && !(last?.build === next.build && now() - last.at < CHECK.again) && await bring(next)) { since ||= now(); ready = next.build; }
      } catch { /* no signal: ask another time */ } finally { busy = false; }
      up.step();
    },
    // call often
    step() {
      if (!ready || gone || !free(now() - since > CHECK.patience)) return;
      gone = true; try { store.setItem(KEY, JSON.stringify({ build: ready, at: now() })); } catch { return; }      // without a memory of it, it might never stop
      go();
    },
    get ready() { return ready; },
  };
  return up;
}
