// node tests/fish.test.mjs (-v for the table): bots fish the Strait, to check that it is good fishing and that nothing leaves the water
import assert from 'node:assert';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
// the browser's .js modules, copied where Node will take them for modules
const dir = mkdtempSync(join(tmpdir(), 'bass-')), js = new URL('../js/', import.meta.url);
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
for (const n of ['strait', 'fight', 'bass']) writeFileSync(join(dir, n + '.js'), readFileSync(new URL(n + '.js', js)));
const load = n => import(pathToFileURL(join(dir, n + '.js')).href);
const { SPOTS, TIP, TIDE, mulberry, shore, depth, cover, landing, BRIDGE, bankZ: bank } = await load('strait');
const { Water, LURES, weightText, lengthOf } = await load('bass');
const { Fight, clear } = await load('fight');
rmSync(dir, { recursive: true });

const dt = 1 / 20, show = process.argv.includes('-v'), TIMES = Object.keys(TIDE), IDS = LURES.map(l => l.id);
const tipOf = s => ({ x: s.x - Math.sin(s.yaw) * TIP, z: s.z - Math.cos(s.yaw) * TIP });
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const inWater = (o, what) => assert(Number.isFinite(o.x + o.z + o.y) && clear(o.x, o.z, 0, .1) && o.y >= 0 && o.y <= depth(o.x, o.z) + .05,
  `${what} out of the water at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}, ${o.y?.toFixed(2)} deep`);

// one step of somebody who knows how to play a fish, a third of a second behind what happens
function playing(F, mem, skill) {
  if (skill === 'mad') return 1.7;
  mem.push({ T: F.tension, mood: F.mood, side: F.side, giving: F.giving }); const s = mem.length > 7 ? mem.shift() : mem[0];
  F.lean = skill !== 'straight' && Math.abs(s.side) > .3 ? -Math.sign(s.side) : 0;
  if (s.mood === 'thrash') return s.T < 1 ? .6 : 0;
  return s.giving ? 0 : s.T < .6 ? 1.8 : s.T < 5.5 ? 1.2 : .4;
}
const STYLE = {        // speed, seconds of winding, seconds of pause, seconds between twitches
  shad: [.85, 3.5, .8, 6],  surface: [.6, 3, 1, 1], minnow: [.85, 3.5, .8, 9], metal: [1.35, 4, .8, 9], soft: [.5, 3, 1, 1.4], steady: [.8, 99, 0, 99],
};
function session(seed, spot, time, id, casts, { style = id, aim = 'lies', skill = 'good', who, neat } = {}) {
  const rand = mulberry(seed), W = new Water(rand, time, who), from = tipOf(spot), out = { t: 0, casts: 0, hits: 0, caught: [], fights: [], spot, id, time, style, events: {} };
  const step = o => { W.update(dt, { from, ...o }); out.t += dt; for (const e of W.events) out.events[e.type] = (out.events[e.type] || 0) + 1; W.events.length = 0;
    if (Math.round(out.t / dt) % 10 === 0) { W.fish.forEach(f => inWater(f, 'fish')); if (W.lure) inWater(W.lure, 'lure'); } };
  const goals = W.lies.filter(l => { const d = Math.hypot(l.x - from.x, l.z - from.z); return d > 7 && d < 34; });
  for (let c = 0; c < casts; c++) {
    let x, z;
    do {
      if (aim === 'lies') { const l = goals[Math.floor(rand() * goals.length)]; if (rand() > l.q / 1.5) continue; x = l.x + (rand() - .5) * 2.6; z = l.z + (rand() - .5) * 2.6; }
      else { const a = spot.yaw + (rand() - .5) * 1.4, d = 9 + rand() * 20; x = from.x - Math.sin(a) * d; z = from.z - Math.cos(a) * d; }
    } while (x === undefined || landing(x, z));
    for (let t = 0; t < 4; t += dt) step({});                       // aiming, casting
    W.cast(x, z, id, neat); out.casts++;
    const [v, on, off, tw] = STYLE[style]; let t = 0, react = 0, nextTw = tw, hit = null;
    const sink = style === 'steady' ? 0 : id === 'metal' ? 1.8 : id === 'soft' ? 2.2 : .5;
    while (W.lure && !W.home && t < 120) {
      t += dt; let twitch = W.lure.caught && t % .8 < dt; if (t > nextTw) { twitch = true; nextTw = t + tw * (.7 + rand() * .6); }
      if (W.lure.caught && twitch) twitch = W.lure.side;
      step({ wind: W.lure.caught || t < sink || (t - sink) % (on + off) > on ? 0 : v, twitch });
      if (W.bite) { if (hit !== W.bite) { hit = W.bite; out.hits++; react = rand() < .06 ? 1.6 : .35 + rand() * .45; } if ((react -= dt) < 0 && W.bite) { const s = W.strike(); assert(s === 'hooked' || s === 'slipped', s); hit = null; } }
    }
    assert(t < 120, 'a retrieve never ends');
    if (!W.fight) { W.lift(); continue; }
    const F = W.fight, mem = []; let ft = 0, hi = 0;
    while (!F.result && !F.canLand && ft < 300) { step({ wind: playing(F, mem, skill) }); ft += dt; hi = Math.max(hi, F.tension); }
    assert(ft < 300, 'a fight never ends');
    out.fights.push({ w: F.fish.w, t: ft, hi, end: F.result || 'landed' });
    if (!F.result) { assert.equal(W.land(), F.fish); out.caught.push(F.fish.w); }
    W.release(F.fish); assert.equal(W.fight, null);
  }
  return out;
}
const sum = (S, f) => S.reduce((a, s) => a + f(s), 0);
function row(name, S) {
  const casts = sum(S, s => s.casts), hits = sum(S, s => s.hits), F = S.flatMap(s => s.fights), big = F.filter(f => f.w >= 8);
  const r = { casts, perHit: casts / hits, wait: (sum(S, s => s.t) - sum(F, f => f.t)) / F.length, hooked: F.length, landed: F.filter(f => f.end === 'landed').length / F.length, big: big.length / F.length };
  if (show) console.log(name.padEnd(18), 'casts', String(casts).padStart(4), ' casts a hit', r.perHit.toFixed(1), ' seconds a hook-up', r.wait.toFixed(0).padStart(4), ' landed', (r.landed * 100).toFixed(0) + '%',
    ' 8 lb+', (r.big * 100).toFixed(0).padStart(2) + '%', ' ', JSON.stringify(F.reduce((o, f) => (o[f.end] = (o[f.end] || 0) + 1, o), {})));
  return r;
}

// ---- fishing
export { BRIDGE, Fight, IDS, SPOTS, TIDE, TIMES, Water, bank, clear, cover, dt, inWater, landing, lengthOf, mean, mulberry, playing, row, session, show, sum, tipOf, weightText };
