// Keeps an audio context going on phones. iPhones stop it when the page is hidden, a call comes or another app plays, and afterwards it may need
// a touch to start again, stay stopped, or say it is running while nothing moves. So: ask again on every sign of life, and if a touch
// does not get the clock moving, throw the context away and make a new one. No page or audio here, so it can be tested in Node.
const SIGNS = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'], TOUCH = new Set(['pointerup', 'touchend', 'click', 'keydown']);     // a browser lets sound start in the last four, not as a finger lands
export const WAIT = 450, SOONEST = 1500, LONGEST = 30e3;

// make(): a new context. use(c): everything is to be built in it
// fresh: after an absence, make a new one at the first touch whatever the old one says (Safari's can run on in silence)
export function createAwake({ make, use, fresh = false, doc = document, win = window, now = () => performance.now(), later = setTimeout }) {
  let c = null, checking = 0, turn = 0, stale = false, builtAt = 0, gap = SOONEST, asked = -Infinity;
  const ask = () => { asked = now(); try { c.resume()?.catch?.(() => {}); } catch { /* closed */ } };
  function open() {
    const old = c; c = make(); builtAt = now(); stale = false; c.onstatechange = () => { if (doc.hidden) sleep(); else if (c.state !== 'running' && now() - asked > 1000) ask(); };
    if (old) { old.onstatechange = null; try { old.close()?.catch?.(() => {}); } catch { /* already gone */ } }
    ask(); use(c);
  }
  function check(touched) {        // has its clock moved a moment from now?
    const kind = touched ? 2 : 1; if (checking >= kind) return; checking = kind;       // a touch counts for more than a look
    const mine = c, t = c.currentTime, my = ++turn;
    later(() => {
      if (my !== turn) return; checking = 0; if (doc.hidden || mine !== c) return;
      if (c.state === 'running' && c.currentTime > t) { gap = SOONEST; return; }
      if (touched && now() - builtAt >= gap) { gap = Math.min(LONGEST, gap * 2); open(); } else ask();
    }, WAIT);
  }
  function wake(e) {
    if (!c || doc.hidden) return;
    const touched = TOUCH.has(e?.type); if (touched && stale) return open();
    if (c.state !== 'running') ask();
    check(touched);
  }
  function sleep() { stale = fresh; if (c && c.state === 'running') try { c.suspend()?.catch?.(() => {}); } catch { /* closed */ } }
  return {
    start() {
      if (c) return wake({ type: 'click' });
      open();
      doc.addEventListener('visibilitychange', () => { if (doc.hidden) sleep(); else wake(); });
      win.addEventListener('pagehide', sleep); for (const n of ['pageshow', 'focus']) win.addEventListener(n, wake);
      for (const n of SIGNS) win.addEventListener(n, wake, { passive: true, capture: true });
    },
    get context() { return c; },
  };
}
