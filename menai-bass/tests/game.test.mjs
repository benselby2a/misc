// node tests/game.test.mjs : plays whole turns with the drawing, interface and sound faked
import assert from 'node:assert';
const later = [];
globalThis.document = { createElement: () => ({}), body: { append() {} } };
globalThis.setTimeout = f => { later.push(f); return 0; };
Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
const { createGame } = await import('../js/game.js');
const noop = () => {}, calls = [], bag = () => { const m = {}; return { on: (n, f) => { m[n] = f; }, fire: (n, a) => m[n]?.(a) }; };
const me = { x: 0, z: 0, yaw: 0 };
const view = { me, tip: { x: 0, y: 3, z: 0 }, stand(s) { Object.assign(me, { x: s.x, z: s.z, yaw: s.yaw }); }, setLure: noop, screen: () => [0, 0], kick: noop, putOnMat: f => calls.push('mat'), clearMat: noop, forget: noop, update: noop,
  from: () => ({ x: me.x - Math.sin(me.yaw) * 2.4, z: me.z - Math.cos(me.yaw) * 2.4 }) };
const input = { ...bag(), aim: { x: 0, y: 0 }, wind: 0, crank: 0, lean: 0, tilt: 0, power: null, takeLook: () => ({ x: 0, y: 0 }), setMode: noop, askMotion: noop };
let start; const ui = { ...bag(), title: o => { start = o.onStart; }, showCatch: c => calls.push(c) };
for (const k of ['coach', 'teach', 'teachLine', 'here', 'message', 'setMode', 'hint', 'tension', 'interest', 'power', 'ringLabel', 'setLure', 'showLures', 'showSpots', 'showLog', 'setSound', 'closePanel']) ui[k] = noop;
const sound = { start: noop, setTime: noop, play: noop, reel: noop, drag: noop, mute: noop }, scenery = { setTime: noop, ripple: noop, splash: noop };
const g = createGame({ view, input, ui, sound, scenery, camera: {} });
let t = 0; const step = () => { g.update(1 / 30, t += 1 / 30); while (later.length) later.shift()(); };
step(); assert.equal(g.mode, 'title'); start({ time: 'dawn' }); step(); assert.equal(g.mode, 'aim');
// the first cast is the tutorial: do as it says, clumsily
const steps = []; assert(g.lesson.on); input.fire('flick', { power: .9 }); assert.equal(g.mode, 'aim', 'no casting before you have aimed');
for (let i = 0; i < 30 * 240 && g.lesson.on; i++) {
  const st = g.lesson.step; if (steps.at(-1) !== st) steps.push(st); input.wind = 0; input.aim = { x: 0, y: 0 };
  if (st === 'aim' && i > 30) { const m = g.lesson.mark, x = m.x - me.x, z = m.z - me.z; g.aim({ yaw: Math.atan2(-x, -z) + .03, dist: Math.hypot(x, z) }); }
  if (st === 'cast' && g.mode === 'aim') input.fire('flick', { power: .95 });
  if (st === 'wind' || st === 'fight') input.wind = 2.5;
  if (st === 'twitch' && i % 50 === 0) input.fire('twitch');
  if (st === 'strike' && g.water.bite.t > 6) input.fire('strike');
  if (st === 'catch' && g.mode === 'catch') ui.fire('release');
  if (st === 'done') ui.fire('skip');
  step();
}
assert.deepEqual(steps, ['aim', 'cast', 'wind', 'twitch', 'strike', 'fight', 'catch', 'done']); assert(g.log.tutored && g.log.count === 1); g.log.count = 0; calls.length = 0;
const seen = new Set(); let caught = 0, lost = 0;
for (let i = 0; i < 30 * 60 * 40 && caught < 4; i++) {
  const m = g.mode, w = g.water; seen.add(m); input.wind = input.lean = 0;
  if (m === 'aim' && i % 40 === 0) { const l = w.lies.filter(l => Math.hypot(l.x - me.x, l.z - me.z) < 26)[i % 5] || { x: 5, z: 15 };
    g.aim({ yaw: Math.atan2(-(l.x - me.x), -(l.z - me.z)), dist: Math.hypot(l.x - me.x, l.z - me.z) + 2 }); input.fire('flick', { power: .5 }); }
  if (m === 'retrieve') { input.wind = 1.3; if (w.lure?.caught) input.fire('twitch'); }
  if (m === 'strike' && w.bite.t > .4) input.fire('strike');
  if (m === 'fight') { const f = w.fight; input.wind = f.mood === 'thrash' || f.tension > 6 ? 0 : 2; input.lean = f.snagged || f.side > .4 ? -1 : f.side < -.4 ? 1 : 0; }
  if (m === 'catch') { caught++; ui.fire('release'); assert.equal(g.mode, 'aim'); }
  if (m === 'lost') lost++;
  step();
}
assert(caught >= 4, `caught ${caught}`); for (const m of ['aim', 'cast', 'retrieve', 'strike', 'fight', 'land']) assert(seen.has(m), m);
const card = calls.find(c => c.weight); assert(card.length > .2 && card.title); assert.equal(g.log.count, 4); assert(g.log.last[0].weight);
console.log(`game: ok (4 fish in ${(t / 60).toFixed(1)} minutes)`);
