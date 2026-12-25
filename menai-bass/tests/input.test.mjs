// node tests/input.test.mjs : every control does what it says, driven with real pointers, keys and made-up phone movement
import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
import { serve, ARGS } from '../tools/shot.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const s = await serve(), b = await chromium.launch({ args: ARGS }), errors = [];
const url = `http://localhost:${s.address().port}/trial/input.html`;
// a bare page, so that this does not lean on anything in trial/
const PAGE = `<!doctype html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="../style.css"><canvas id="view"></canvas><div id="ui"></div><script type="module">
  import { createUI } from '../js/ui.js'; import { createInput } from '../js/input.js'; import { createSound } from '../js/sound.js';
  localStorage.setItem('menai-hints', '{"aim":1,"cast":1,"wind":1,"twitch":1,"fight":1,"lean":1}');
  const root = document.getElementById('ui'); window.ui = createUI(root); window.input = createInput({ canvas: document.getElementById('view'), root }); window.createSound = createSound;
  window.seen = []; for (const n of ['back', 'flick', 'strike', 'twitch', 'button', 'cancel']) input.on(n, a => seen.push([n, a]));
  window.go = m => { ui.setMode(m); input.setMode(m); seen.length = 0; input.takeLook(); };
  // phone movement in real time: steps of [milliseconds, degrees of beta reached, sideways gravity]
  window.move = async (steps, b0 = 60, wrongAxes) => { let b = b0; for (const [ms, to] of steps) { const n = Math.max(1, Math.round(ms / 16)), from = b, t0 = performance.now(); for (let i = 1; i <= n; i++) {
      b = from + (to - from) * i / n; const v = (to - from) / ms * 1000;
      dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: (360 + (b - b0) * (window.swing || 0)) % 360, beta: b, gamma: 0 }));
      dispatchEvent(new DeviceMotionEvent('devicemotion', { rotationRate: wrongAxes ? { alpha: v, beta: 1, gamma: 2 } : { alpha: 1, beta: v, gamma: 2 }, accelerationIncludingGravity: { x: window.gx || 0, y: 9, z: 2 } }));
      while (performance.now() < t0 + i * 16) await new Promise(r => setTimeout(r, 1)); } } };
  window.ready = true;</script>`;
async function page(w, h, touch) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message));
  await p.route(url, r => r.fulfill({ contentType: 'text/html', body: PAGE })); await p.goto(url); await p.waitForFunction('window.ready'); return p;
}
const names = p => p.evaluate(() => seen.map(e => e[0]).join(' ')), power = p => p.evaluate(() => seen.find(e => e[0] === 'flick')?.[1].power);
const mid = async (p, n) => { const r = await p.locator(n).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const inp = (p, k) => p.evaluate(k => input[k], k);
try {
  // ---- computer ----
  const p = await page(1280, 760, false), go = m => p.evaluate(m => go(m), m), settle = ms => p.waitForTimeout(ms);
  await go('aim');
  await p.keyboard.down('ArrowRight'); await settle(60); const slow = (await inp(p, 'aim')).x; await settle(1700); const quick = (await inp(p, 'aim')).x; await p.keyboard.up('ArrowRight');
  assert(slow > .1 && slow < .25 && quick > .95, `aim speeds up: ${slow} ${quick}`); assert.equal((await inp(p, 'aim')).x, 0);
  await p.keyboard.press('KeyW'); assert((await inp(p, 'aim')).y > .1, 'one quick tap still nudges'); await settle(130); assert.equal((await inp(p, 'aim')).y, 0);
  let [x, y] = await mid(p, '[data-ctl=left]'); await p.mouse.move(x, y); await p.mouse.down(); assert((await inp(p, 'aim')).x < 0, 'arrow button'); await p.mouse.up();
  await p.mouse.move(600, 300); await p.mouse.down(); await p.mouse.move(640, 310, { steps: 4 }); await p.mouse.up(); assert.deepEqual(await p.evaluate(() => input.takeLook()), { x: 40, y: 10 });
  await p.keyboard.down('Space'); await settle(430); assert((await inp(p, 'tilt')) > 10, 'rod goes back'); const needle = await inp(p, 'power'); await p.keyboard.up('Space');
  assert.equal(await names(p), 'back flick'); assert(needle > .25 && needle < .75 && await power(p) >= needle, 'needle');
  const flick = async (pull, up, ms) => { await go('aim'); [x, y] = await mid(p, '[data-ctl=pad]'); await p.evaluate(async ([x, y, pull, up, ms]) => { const el = document.elementFromPoint(x, y), ev = (t, y) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 9, clientX: x, clientY: y, button: t === 'pointermove' ? -1 : 0 }));
    const glide = async (a, b, ms) => { const t0 = performance.now(); let k = 0; while (k < 1) { await new Promise(r => setTimeout(r, 7)); k = Math.min(1, (performance.now() - t0) / ms); ev('pointermove', a + (b - a) * k); } };
    ev('pointerdown', y); await glide(y, y + pull, 180); if (up) await glide(y + pull, y + pull - up, ms); ev('pointerup', y + pull - up); }, [x, y, pull, up, ms]); };
  await flick(45, 150, 110); const easy = await power(p); assert.equal(await names(p), 'back flick'); assert(easy > .4 && easy < .6, `an ordinary flick is about right: ${easy}`);
  await flick(45, 300, 70); assert(await power(p) > .75, 'a wild one is not');
  await flick(45, 45, 900); assert.equal(await names(p), 'back cancel', 'a slow push is no cast');
  await go('retrieve'); await p.keyboard.down('KeyR'); await settle(700); const w1 = await inp(p, 'wind'); await p.keyboard.down('ShiftLeft'); await settle(600); const w2 = await inp(p, 'wind'); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyR'); await settle(900);
  assert(Math.abs(w1 - 1.3) < .1 && Math.abs(w2 - 2.6) < .2 && await inp(p, 'wind') === 0, `steady winding ${w1} ${w2}`);
  await p.mouse.move(600, 300); const c0 = await inp(p, 'crank'); for (let i = 0; i < 5; i++) await p.mouse.wheel(0, 100); await settle(400); const c1 = await inp(p, 'crank'); assert(c1 - c0 > 5, 'wheel ' + (c1 - c0));
  await p.keyboard.press('ArrowRight'); assert.deepEqual(await p.evaluate(() => seen.at(-1)), ['twitch', 1]); await go('retrieve'); await p.keyboard.press('KeyT'); assert.equal(await names(p), 'twitch'); await p.keyboard.press('Enter'); assert.equal(await names(p), 'twitch strike', 'an early strike counts');
  await p.keyboard.down('Space'); await settle(80); await go('strike'); await settle(50); assert.equal(await names(p), ''); await p.keyboard.up('Space'); await p.keyboard.press('Space'); await p.keyboard.press('Space'); assert.equal(await names(p), 'strike', 'once');
  await go('fight'); await p.keyboard.down('KeyD'); await settle(500); assert(await inp(p, 'lean') > .95); await p.evaluate(() => dispatchEvent(new Event('blur'))); await settle(900); assert.equal(await inp(p, 'lean'), 0, 'blur lets go');
  await p.keyboard.up('KeyD'); await go('aim'); await p.keyboard.press('KeyL'); assert.equal(await names(p), 'button');
  await p.keyboard.press('KeyH'); assert(await p.locator('.panel.help').isVisible()); await p.keyboard.press('Space'); assert.equal(await names(p), 'button', 'no casting behind a panel'); await p.keyboard.press('Escape'); assert.equal(await p.locator('.panel').count(), 0);
  assert.equal(await p.evaluate(() => input.askMotion()), false);

  // ---- phone ----
  const q = await page(390, 760, true), cdp = await q.context().newCDPSession(q), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const wait = ms => q.waitForTimeout(ms), g = m => q.evaluate(m => go(m), m);
  await g('fight'); const [cx, cy] = await mid(q, '[data-ctl=reel]');
  // circles of any size, either way, about a wandering middle, while the other thumb leans
  for (const [name, r, dir, drift] of [['neat', 55, 1, 0], ['backwards', 55, -1, 0], ['small, off the middle', 24, 1, 34], ['wandering', 45, 1, 40]]) {
    const from = await inp(q, 'crank'), n = 72; const at = i => { const a = dir * i / 24 * 2 * Math.PI; return [cx - drift * i / n + r * Math.cos(a), cy + (name[0] === 's' ? 30 : 0) + r * Math.sin(a)]; };
    await touch('touchStart', [at(0)]); await touch('touchStart', [at(0), [120, 400]]); let top = 0;
    for (let i = 1; i <= n; i++) { await touch('touchMove', [at(i), [120 - Math.min(90, i * 4), 400]]); await wait(8); if (i === 60) top = await inp(q, 'wind'); }
    const lean = await inp(q, 'lean'); await touch('touchEnd', []); await wait(700); const turns = (await inp(q, 'crank') - from) / 2 / Math.PI;
    assert(turns > 2.6 && turns < 3.2, `three ${name} turns came out as ${turns}`); assert(top > .5, 'speed ' + top); assert(lean < -.9, 'lean ' + lean); assert.equal(await inp(q, 'wind'), 0);
  }
  { const from = await inp(q, 'crank'); await touch('touchStart', [[cx, cy + 40]]); for (let i = 0; i < 40; i++) await touch('touchMove', [[cx + (i % 8 < 4 ? i % 4 : 4 - i % 4) * 8, cy + 40]]); await touch('touchEnd', []); await wait(300); assert(await inp(q, 'crank') - from < 1.5, 'rubbing to and fro winds nothing'); }
  await touch('touchStart', [[cx, cy]]); await wait(900); assert(Math.abs(await inp(q, 'wind') - 1.3) < .12, 'holding the middle'); await touch('touchCancel', []); await wait(900); assert.equal(await inp(q, 'wind'), 0);
  await g('retrieve'); await q.touchscreen.tap(...await mid(q, '[data-ctl=twitch-left]')); await q.touchscreen.tap(...await mid(q, '[data-ctl=strike]')); assert.equal(await names(q), 'twitch strike');
  await g('strike'); await touch('touchStart', [[180, 420]]); for (let i = 1; i < 8; i++) await touch('touchMove', [[180, 420 - i * 16]]); await touch('touchEnd', []); assert.equal(await names(q), 'strike', 'swipe up');
  // movement, asked for as an iPhone does: first refused, then allowed
  assert.equal(await q.evaluate(() => { window.say = 'denied'; for (const E of [DeviceMotionEvent, DeviceOrientationEvent]) E.requestPermission = async () => say; return input.askMotion(); }), false);
  await q.evaluate(() => { say = 'granted'; });
  const ask = q.evaluate(() => input.askMotion()); await wait(60); await q.evaluate(() => move([[200, 61]])); assert.equal(await ask, true);
  const flickPhone = async (steps, odd, hold = 120) => { await g('aim'); const [x, y] = await mid(q, '[data-ctl=pad]'); await touch('touchStart', [[x, y]]); const m = q.evaluate(([s, o]) => move(s, 60, o), [steps, odd]); await m; await wait(hold); const early = await names(q); await touch('touchEnd', []); return early; };
  await flickPhone([[250, 90], [130, 38], [60, 37]]); assert.equal(await names(q), 'back flick'); let pw = await power(q); assert(pw > .38 && pw < .65, 'phone flick ' + pw);
  await flickPhone([[250, 90], [130, 38], [60, 37]], true); assert.equal(await names(q), 'back flick', 'whatever the axes are called');
  await flickPhone([[250, 90], [900, 60]]); assert.equal(await names(q), 'back cancel', 'eased back down');
  assert.equal(await flickPhone([[250, 90], [130, 38], [500, 37]]), 'back flick', 'thumb never lifted');
  await q.evaluate(async () => { go('strike'); await move([[150, 88], [150, 88]]); }); assert.equal(await names(q), 'strike', 'jerk up');
  await q.evaluate(async () => { go('strike'); await move([[150, 32], [150, 32]]); }); assert.equal(await names(q), '', 'not down');
  await q.evaluate(async () => { go('retrieve'); await move([[600, 60], [100, 78], [200, 78]]); }); assert.equal(await names(q), 'twitch', 'small flick');
  for (const [swing, way] of [[1, -1], [-1, 1]]) { await q.evaluate(async w => { go('retrieve'); swing = w; await move([[600, 60], [100, 78], [200, 78]]); swing = 0; }, swing); assert.deepEqual(await q.evaluate(() => seen.find(s => s[0] === 'twitch')), ['twitch', way], 'flicked to a side'); }
  await q.evaluate(async () => { go('retrieve'); await move([[600, 60], [120, 115], [200, 115]]); }); assert.equal(await names(q), 'strike', 'too soon');
  await q.evaluate(async () => { go('fight'); gx = -5.5; await move([[600, 60]]); }); assert(await inp(q, 'lean') > .7, 'tilt right'); await q.evaluate(() => { gx = 0; });
  await q.evaluate(() => move([[500, 60]]));
  // on its side only the speed of the turn counts
  await q.setViewportSize({ width: 844, height: 390 }); await flickPhone([[250, 62], [120, 10], [60, 10]]); assert.equal(await names(q), 'back flick', 'landscape');
  // nothing is under anything else, and everything is on the screen, whichever way up
  for (const [w, h] of [[390, 760], [844, 390], [320, 568], [667, 375]]) { await q.setViewportSize({ width: w, height: h }); for (const m of ['aim', 'retrieve', 'strike', 'fight']) { await g(m); const bad = await q.evaluate(() => [...document.querySelectorAll('.ui button')].filter(b => b.offsetParent && !b.hidden).filter(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || !b.contains(e); }).map(b => b.className)); assert.deepEqual(bad, [], `${m} at ${w}x${h}`); } }

  // ---- sounds: each is heard, none is harsh or broken ----
  const levels = await q.evaluate(async () => { const out = {}; const run = async (secs, fn) => { const c = new OfflineAudioContext(2, 44100 * secs, 44100), s = createSound(c); s.start(); fn(s); const d = (await c.startRendering()).getChannelData(0); let top = 0, sum = 0; for (const v of d) { top = Math.max(top, Math.abs(v)); sum += v * v; } return [top, Math.sqrt(sum / d.length)]; };
    out.background = await run(6, () => {}); for (const n of createSound().names) out[n] = await run(2.5, s => s.play(n, 1)); return out; });
  for (const [n, [top, rms]] of Object.entries(levels)) assert(top > .005 && top < 1 && rms > .0005 && rms < .3, `${n} ${top} ${rms}`);
  if (process.env.LEVELS) console.log(Object.entries(levels).map(([n, v]) => `${n} ${v.map(x => x.toFixed(3))}`).join('\n'));
  assert.deepEqual(errors, []);
  console.log('input: all controls and sounds pass');
} finally { await b.close(); s.close(); }
