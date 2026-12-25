// Everything the player does: arrows, the cast (phone flick, finger flick, Space), the reel handle, the strike, leaning.
// It listens to the whole page and finds controls by data-ctl, so it does not mind when js/ui.js draws them.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const turn180 = a => ((a + 180) % 360 + 360) % 360 - 180;
const curve = pts => v => { let i = 1; while (i < pts.length - 1 && v > pts[i][0]) i++; const [a, p] = pts[i - 1], [b, q] = pts[i]; return clamp(p + (q - p) * (v - a) / (b - a), 0, 1); };
export const TUNE = {
  phone: curve([[150, .15], [280, .4], [430, .5], [600, .6], [850, .8], [1150, 1]]),        // degrees a second at the flick -> power
  finger: curve([[250, .1], [700, .4], [1400, .5], [2300, .6], [3600, .8], [5500, 1]]),     // pixels a second
  phoneNeed: 150, fingerNeed: 250, flickLife: 700,
  aimStart: .16, aimRamp: 1.3, nudge: 90,         // a tap is always this slow for this long (ms)
  steady: 1.3, fast: 2.6, wheel: 1 / 420, top: 5, // turns a second; turns a wheel pixel
  strike: 170, early: 340, twitch: 140, aside: 3.5,  // phone jerks, degrees a second
  leanPx: 90, sweep: 1.05,                        // pixels for a full lean; seconds for the needle to cross
};
const WINDING = ['retrieve', 'strike', 'fight'], STRIKING = ['retrieve', 'strike'];
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const SHORT = { KeyL: 'lures', KeyP: 'spots', KeyB: 'log', KeyM: 'sound' };

export function createInput({ canvas, root }) {
  const ears = {}, emit = (n, ...a) => (ears[n] || []).forEach(f => f(...a));
  const fingers = new Map(), keys = new Set();    // pointers down, keys down
  const dirs = { up: null, down: null, left: null, right: null };   // { n sources, at, upAt }
  let mode = 'title', look = { x: 0, y: 0 }, crank = 0, wind = 0, owed = 0, knob = 0, knobTo = null, spin = 1;
  let lean = 0, roll = 0, tilt = 0, tiltTo = 0, power = null, cast = null, strikeAt = -1e9, modeAt = 0, steadyClick = false;
  const ctl = n => root.querySelector(`[data-ctl="${n}"]`);
  const modal = () => 'modal' in root.dataset;
  const mark = (n, on) => ctl(n)?.classList.toggle('held', on);

  // ---- aim: velocity, slow at first ----
  const press = d => { const s = dirs[d] || { n: 0 }; if (!s.n) { s.at = performance.now(); s.upAt = null; } s.n++; dirs[d] = s; mark(d, true); };
  const release = d => { const s = dirs[d]; if (!s?.n) return; if (!--s.n) { s.upAt = performance.now(); mark(d, false); } };
  function push(d) {
    const s = dirs[d], now = performance.now(); if (!s) return 0;
    if (!s.n && now - s.at >= TUNE.nudge) { dirs[d] = null; return 0; }
    return Math.min(1, TUNE.aimStart + (1 - TUNE.aimStart) * Math.max(0, (now - s.at - 180) / 1000 / TUNE.aimRamp) ** 1.4);
  }

  // ---- strike ----
  function strike() {
    const now = performance.now(); if (!STRIKING.includes(mode) || now - strikeAt < 600) return;
    strikeAt = now; mark('strike', true); setTimeout(() => mark('strike', false), 160); emit('strike');
  }
  // way: -1 left, 1 right, nothing for a flick of the phone, which could be either
  function twitch(way) { if (mode !== 'retrieve') return; const c = way && 'twitch-' + (way < 0 ? 'left' : 'right'); if (c) { mark(c, true); setTimeout(() => mark(c, false), 120); } emit('twitch', way); }
  const wayOf = c => (c === 'twitch-left' ? -1 : 1);

  // ---- cast ----
  function beginCast(kind, id) {
    if (cast || mode !== 'aim') return;
    cast = { kind, id, at: performance.now(), beta0: phone.beta, max: 0, peak: 0, peakAt: -1e9, fell: false, back: false, y0: 0, low: 0, pull: 0, path: [] };
    root.dataset.casting = '1'; mark('pad', true);
  }
  function wentBack() { if (cast && !cast.back) { cast.back = true; emit('back'); } }
  function endCast(p) {
    const c = cast; if (!c) return; cast = null; power = null; tiltTo = 0;
    delete root.dataset.casting; mark('pad', false); ctl('pad')?.style.setProperty('--pull', 0);
    if (p === undefined) { if (c.back) emit('cancel'); return; }
    if (!c.back) emit('back');
    emit('flick', { power: clamp(p, 0, 1), by: c.kind });
  }
  function fingerSpeed(c, now) {                  // fastest upward stretch of the last moments, pixels a second
    let best = 0; const p = c.path.filter(s => now - s.t < 170);
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) { const dt = p[j].t - p[i].t; if (dt >= 22) best = Math.max(best, (p[i].y - p[j].y) / dt * 1000); }
    if (!best && p.length > 1) best = (p[0].y - p.at(-1).y) / 22 * 1000;
    return best;
  }
  const phoneFlick = (c, now) => now - c.peakAt < TUNE.flickLife && c.peak >= TUNE.phoneNeed && (!phone.pitch() || (c.max >= 8 || c.peak >= 280) && c.fell);
  function letGo(now) {
    const c = cast; if (!c) return;
    if (phoneFlick(c, performance.now())) return endCast(TUNE.phone(c.peak));
    const v = fingerSpeed(c, now), up = c.low - (c.path.at(-1)?.y ?? c.low);
    if (v >= TUNE.fingerNeed && up >= 24) return endCast(TUNE.finger(v));
    endCast();
  }

  // ---- the phone's own movement ----
  const phone = { beta: null, way: 0, rate: 0, betaAt: 0, live: false, on: false, spike: null, fired: false,
    angle: () => screen.orientation?.angle ?? ((window.orientation || 0) + 360) % 360,
    pitch() { return this.beta !== null && innerHeight > innerWidth && this.angle() % 180 === 0; } };    // is beta the way the rod tips?
  function onTurn(e) {
    if (e.beta === null || e.beta === undefined) return;
    phone.beta = e.beta; if (Number.isFinite(e.alpha)) phone.way = e.alpha;
    if (phone.spike) phone.spike.low = Math.min(phone.spike.low, phone.spike.b0 + turn180(e.beta - phone.spike.b0));
    if (!cast || cast.kind !== 'pad' || !phone.pitch()) return;
    if (cast.beta0 === null) cast.beta0 = e.beta;
    const rel = turn180(e.beta - cast.beta0); cast.max = Math.max(cast.max, rel);
    cast.falling = rel < (cast.rel ?? 0); cast.rel = rel;
    if (cast.max - rel >= 10) cast.fell = true;
    if (cast.max >= 8) wentBack();
    if (cast.back) tiltTo = clamp(Math.max(rel, cast.pull), 0, 60);
  }
  // which way a flick went: the phone swung round (its heading, which grows to the left) or tipped over. 0: neither, so straight up
  const sideOf = s => { const swung = turn180(s.way - phone.way), tipped = (roll - s.roll) * 57, by = Math.abs(swung) > Math.abs(tipped) ? swung : tipped; return Math.abs(by) < TUNE.aside ? 0 : Math.sign(by); };
  function onMotion(e) {
    const r = e.rotationRate, g = e.accelerationIncludingGravity, now = performance.now();
    if (g && g.x !== null && g.x !== undefined) {
      const a = phone.angle(), [sx, sy] = a === 90 ? [-g.y, g.x] : a === 270 ? [g.y, -g.x] : a === 180 ? [-g.x, -g.y] : [g.x, g.y];
      const to = -sx * Math.sign(sy || 1) / 9.8;       // iPhones and Androids sign gravity opposite ways; this comes out the same on both
      roll += (clamp(to, -1, 1) - roll) * .2;
    }
    if (!r || r.alpha === null || r.alpha === undefined) return;
    if (!phone.live) { phone.live = true; root.dataset.motion = '1'; }
    const speed = Math.hypot(r.alpha, r.beta, r.gamma);          // the size of the turn, whichever way round the browser names the axes
    if (cast?.kind === 'pad') {
      if (now - cast.peakAt > TUNE.flickLife) cast.peak = 0;
      if (!phone.pitch() && speed > 60) { wentBack(); tiltTo = Math.max(tiltTo, 34); }
      if ((!phone.pitch() || cast.falling) && speed > cast.peak) { cast.peak = speed; cast.peakAt = now; }
      if (phone.pitch() && speed < 70 && now - cast.peakAt > 330 && cast.max >= 12 && phoneFlick(cast, now)) endCast(TUNE.phone(cast.peak));   // forgot to lift the thumb
      return;
    }
    if (!STRIKING.includes(mode) || modal()) { phone.spike = null; return; }
    let s = phone.spike;
    if (!s) { if (speed > 90 && now - modeAt > (mode === 'strike' ? 0 : 450)) s = phone.spike = { t: now, peak: speed, way: phone.way, roll, b0: phone.beta ?? 0, low: phone.beta ?? 0, done: false }; else return; }
    s.peak = Math.max(s.peak, speed);
    const rose = !phone.pitch() || s.b0 + turn180(phone.beta - s.b0) - s.low > 2;     // up, not down
    if (!s.done && rose && s.peak >= (mode === 'strike' ? TUNE.strike : TUNE.early)) { s.done = true; strike(); }
    if (speed < 60) {
      const winding = [...fingers.values()].some(f => f.ctl === 'reel');     // a busy thumb shakes the phone
      if (!s.done && mode === 'retrieve' && now - s.t < 380 && s.peak >= TUNE.twitch * (winding ? 1.5 : 1)) twitch(sideOf(s));
      phone.spike = null;
    }
  }

  // ---- the reel: which way the thumb is heading, not where it is, so it may wander ----
  function reelMove(f, x, y, t) {
    if (f.hub && Math.hypot(x - f.x0, y - f.y0) > 16) f.hub = false;
    const dx = x - f.px, dy = y - f.py; if (dx * dx + dy * dy < 30) return;
    f.px = x; f.py = y; const h = Math.atan2(dy, dx), was = f.heading; f.heading = h; f.moved = t;
    if (was === undefined) return;
    let d = h - was; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
    if (Math.abs(d) > 2.2) return;                                   // straight back again is not winding
    f.sum += d;
    if (f.sum * f.dir > f.best) { owed += f.sum * f.dir - f.best; f.best = f.sum * f.dir; spin = f.dir; knobTo = h - f.dir * Math.PI / 2; }
    else if (f.sum * f.dir < f.best - .9) { f.dir = -f.dir; f.best = f.sum * f.dir; }
  }

  // ---- pointers ----
  const which = e => e.target.closest?.('[data-ctl]')?.dataset.ctl || (e.target === canvas ? 'scene' : null);
  addEventListener('pointerdown', e => {
    if (e.button > 0 || modal() || mode === 'title' || mode === 'catch') return;
    const c = which(e); if (!c || fingers.has(e.pointerId)) return;
    if (c !== 'scene' && [...fingers.values()].some(f => f.ctl === c)) return;
    const x = e.clientX, y = e.clientY, f = { ctl: c, x0: x, y0: y, px: x, py: y, t: e.timeStamp, path: [{ x, y, t: e.timeStamp }] };
    try { e.target.setPointerCapture(e.pointerId); } catch { /* a made-up event in a test */ }
    fingers.set(e.pointerId, f);
    if (c in dirs) press(c);
    else if (c === 'strike') strike();
    else if (c.startsWith('twitch')) twitch(wayOf(c));
    else if (c === 'pad') { beginCast('pad', e.pointerId); if (cast) { cast.y0 = cast.low = y; cast.path.push({ y, t: e.timeStamp }); } }
    else if (c === 'reel') {
      const b = ctl('reel').getBoundingClientRect(), r = Math.hypot(x - b.x - b.width / 2, y - b.y - b.height / 2);
      Object.assign(f, { hub: r < b.width * .19, sum: 0, best: 0, dir: spin, moved: e.timeStamp }); mark('reel', true);
    }
  });
  addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return;
    const x = e.clientX, y = e.clientY, t = e.timeStamp, lx = f.lx ?? f.x0, ly = f.ly ?? f.y0; f.lx = x; f.ly = y;
    if (f.ctl === 'reel') reelMove(f, x, y, t);
    if (f.ctl === 'pad' && cast?.id === e.pointerId) {
      cast.path.push({ y, t }); if (cast.path.length > 60) cast.path.shift();
      cast.low = Math.max(cast.low, y); const down = y - cast.y0; cast.pull = clamp(down / 65, 0, 1) * 60;
      if (down > 10) wentBack();
      if (cast.back && (down > 10 || !phone.pitch() || !phone.live)) tiltTo = clamp(Math.max(cast.pull, phone.live && phone.pitch() ? cast.rel || 0 : 0), 0, 60);
      ctl('pad')?.style.setProperty('--pull', clamp(down / 60, -1, 1).toFixed(3));
    }
    if (f.ctl === 'scene' && mode === 'aim') { look.x += x - lx; look.y += y - ly; }
    if ((f.ctl === 'scene' || f.ctl === 'reel' && mode === 'strike') && STRIKING.includes(mode) && !f.struck) {      // a swipe up
      f.path.push({ x, y, t }); while (f.path.length > 1 && t - f.path[0].t > 240) f.path.shift();
      const up = f.path[0].y - y, side = Math.abs(x - f.path[0].x);
      const off = f.ctl === 'scene' || y < ctl('reel').getBoundingClientRect().top - 10;                             // from the reel: right off the top of it
      if (off && up > (f.ctl === 'reel' ? 110 : 55) && up > side * 1.6) { f.struck = true; strike(); }
    }
  });
  function lift(e, cancelled) {
    const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId);
    if (f.ctl in dirs) release(f.ctl);
    if (f.ctl === 'reel') mark('reel', false);
    if (f.ctl === 'pad' && cast?.id === e.pointerId) cancelled ? endCast() : letGo(e.timeStamp);
  }
  addEventListener('pointerup', e => lift(e, false));
  addEventListener('pointercancel', e => lift(e, true));
  function releaseAll() {
    [...fingers.keys()].forEach(id => lift({ pointerId: id }, true)); keys.clear();
    for (const d in dirs) { if (dirs[d]?.n) mark(d, false); dirs[d] = null; }
    endCast(); steadyClick = false; owed = 0; phone.spike = null;
  }
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); else stayAwake(); });

  // buttons, by tap, by keyboard, or by a screen reader (whose clicks bring no pointer)
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-button]'), c = e.target.closest('[data-ctl]')?.dataset.ctl;
    if (b) emit('button', b.dataset.button);
    if (c && e.detail === 0) {
      if (c in dirs) { press(c); release(c); } else if (c === 'strike') strike(); else if (c.startsWith('twitch')) twitch(wayOf(c));
      else if (c === 'reel') { steadyClick = !steadyClick; mark('reel', steadyClick); }
      else if (c === 'pad' && mode === 'aim') { beginCast('button', 'button'); endCast(.5); }
    }
    if (e.detail > 0) e.target.closest('.hud button, [data-ctl]')?.blur();        // or Space would press it again
  });

  // ---- keys ----
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || modal() || mode === 'title' || mode === 'catch') return;
    const k = e.code, on = document.activeElement, tabbed = on && root.contains(on) && on.matches('button');
    if (tabbed && (k === 'Enter' || k === 'Space')) return;
    const known = k in KEYS || k in SHORT || ['Space', 'KeyR', 'KeyT', 'KeyH', 'Enter'].includes(k) || k.startsWith('Shift');
    if (!known) return; e.preventDefault();
    if (e.repeat || keys.has(k)) return; keys.add(k);
    if (KEYS[k] && mode === 'aim') press(KEYS[k]);
    if (mode === 'retrieve' && (KEYS[k] === 'left' || KEYS[k] === 'right')) twitch(KEYS[k] === 'left' ? -1 : 1);
    if (k === 'Space') { if (mode === 'aim') { beginCast('key', 'key'); wentBack(); } else if (mode === 'strike') strike(); }
    if (k === 'Enter') strike();
    if (k === 'KeyT') twitch();
    if (SHORT[k]) { const b = root.querySelector(`[data-button="${SHORT[k]}"]`); if (b?.offsetParent) b.click(); }
    if (k === 'KeyH') root.querySelector('[data-help]')?.click();
  });
  addEventListener('keyup', e => {
    const k = e.code; if (!keys.delete(k)) return;
    if (KEYS[k]) release(KEYS[k]);
    if (k === 'Space' && cast?.kind === 'key') endCast(power ?? 0);
  });
  addEventListener('wheel', e => {
    if (modal() || e.target.closest?.('.scroll')) return;
    e.preventDefault(); if (WINDING.includes(mode)) owed += Math.min(.5, Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1) * TUNE.wheel) * 2 * Math.PI;
  }, { passive: false });

  // ---- keep the page still on phones ----
  const stop = e => { if (e.cancelable && !e.target.closest?.('.scroll')) e.preventDefault(); };
  document.addEventListener('touchmove', stop, { passive: false });
  canvas.addEventListener('touchstart', stop, { passive: false });
  for (const n of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
  let lock = null;
  async function stayAwake() { if (phone.on && !lock) try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { /* not offered */ } }

  // ---- every frame: smooth things out ----
  let last = performance.now();
  function step(now) {
    requestAnimationFrame(step);
    const dt = clamp((now - last) / 1000, .001, .1); last = now;
    if (modal() && (fingers.size || keys.size || cast)) releaseAll();
    const ease = tau => 1 - Math.exp(-dt / tau);
    // winding: thumb and wheel come through owed; hub, keys and assistive clicks are steady
    let out = 0;
    if (WINDING.includes(mode) && !modal()) {
      out = Math.min(owed < .02 ? owed : owed * ease(.05), TUNE.top * 2 * Math.PI * dt); owed = Math.min(owed - out, 8);
      const hub = [...fingers.values()].some(f => f.hub && performance.now() - f.t > 130);
      const held = keys.has('KeyR') || keys.has('Space') && mode !== 'strike';
      if (hub || held || steadyClick) out = Math.max(out, (held && (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? TUNE.fast : TUNE.steady) * 2 * Math.PI * dt);
    } else owed = 0;
    crank += out; const rate = out / dt / (2 * Math.PI);
    wind += (rate - wind) * ease(rate > wind ? .1 : .14); if (!out && wind < .03) wind = 0;
    // the drawn knob keeps under a circling thumb, and just turns otherwise
    if (out > 0) { knob += spin * out; if (knobTo !== null) { let d = knobTo - knob; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); knob += d * ease(.06); } }
    if (![...fingers.values()].some(f => f.ctl === 'reel' && !f.hub)) knobTo = null;
    if (out > 0) ctl('reel')?.style.setProperty('--turn', `${(knob * 180 / Math.PI + 90).toFixed(1)}deg`);
    // leaning: drag, keys or tipping the phone sideways
    let to = 0;
    if (WINDING.includes(mode)) {
      for (const f of fingers.values()) if (f.ctl === 'scene' && f.lx !== undefined) to += (f.lx - f.x0) / TUNE.leanPx;
      to += (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      if (mode === 'fight' && phone.live) to += Math.sign(roll) * clamp((Math.abs(roll) - .14) / .42, 0, 1);
    }
    lean += (clamp(to, -1, 1) - lean) * ease(.11); if (!to && Math.abs(lean) < .005) lean = 0;
    // the needle, and the rod going back
    if (cast?.kind === 'key') { const s = (performance.now() - cast.at) / 1000 / TUNE.sweep % 2; power = s < 1 ? s : 2 - s; tiltTo = 12 + 48 * power; }
    tilt += (tiltTo - tilt) * ease(tiltTo > tilt ? .06 : .04); if (!tiltTo && tilt < .1) tilt = 0;
  }
  requestAnimationFrame(step);

  const api = {
    on(n, fn) { (ears[n] ||= []).push(fn); return api; },
    get aim() { return mode === 'aim' && !cast && !modal() ? { x: push('right') - push('left'), y: push('up') - push('down') } : { x: 0, y: 0 }; },
    get wind() { return wind; }, get crank() { return crank; }, get lean() { return lean; }, get tilt() { return tilt; },
    get power() { return power; }, get casting() { return !!cast; }, get look() { return { ...look }; },
    takeLook() { const l = look; look = { x: 0, y: 0 }; return l; },
    get motion() { return phone.live; },
    setMode(m) {
      if (m === 'bite') m = 'strike';
      if (m === mode) return; mode = m; modeAt = performance.now();
      if (m === 'strike') strikeAt = -1e9;
      if (m !== 'aim') { endCast(); for (const d in dirs) { if (dirs[d]?.n) mark(d, false); dirs[d] = null; } }
      if (!WINDING.includes(m)) { owed = 0; steadyClick = false; mark('reel', false); }
      for (const f of fingers.values()) { f.path = f.path.slice(-1); }
      for (const [id, f] of fingers) if (f.ctl === 'reel' ? !WINDING.includes(m) : f.ctl !== 'scene') fingers.delete(id);
      for (const f of fingers.values()) if (f.ctl === 'scene' && !(m === 'fight')) f.x0 = f.lx ?? f.x0;
    },
    // call in a tap. True once the phone really sends readings; false on a computer, or if the player says no
    async askMotion() {
      try {
        for (const E of [globalThis.DeviceMotionEvent, globalThis.DeviceOrientationEvent])
          if (typeof E?.requestPermission === 'function' && await E.requestPermission() !== 'granted') return false;
      } catch { return false; }
      if (!phone.on) { phone.on = true; addEventListener('devicemotion', onMotion); addEventListener('deviceorientation', onTurn); stayAwake(); }
      for (let i = 0; i < 16 && !phone.live; i++) await new Promise(r => setTimeout(r, 50));
      return phone.live;
    },
  };
  return api;
}
