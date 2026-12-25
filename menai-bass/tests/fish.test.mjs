// the fishing and the fights, played by the made-up anglers in angler.mjs. -v prints what they caught
import assert from 'node:assert'; import { BRIDGE, Fight, IDS, SPOTS, TIDE, TIMES, Water, bank, clear, cover, dt, inWater, landing, lengthOf, mean, mulberry, playing, row, session, show, sum, tipOf, weightText } from './angler.mjs';
const good = [], new_ = []; let seed = 1;
const N = process.env.N ?? (show ? 2 : 1);
for (let k = 0; k < N; k++) for (const s of SPOTS) for (const time of TIMES) for (const id of IDS) {
  good.push(session(seed++ * 77, s, time, id, show ? 18 : 8));
  new_.push(session(seed++ * 77, s, time, id, show ? 8 : 5, { style: 'steady', aim: 'about' }));
}
const all = row('good, all', good), fresh = row('newcomer, all', new_);
for (const id of IDS) { const r = row('  ' + id, good.filter(s => s.id === id)); assert(r.perHit < 5.5, id + ' is no use');
  if (show) row('  ' + id + ' steady', new_.filter(s => s.id === id)); }
for (const s of SPOTS) { const r = row('  ' + s.id, good.filter(g => g.spot === s)); assert(r.perHit < 5, s.id + ' is dead'); }
for (const t of TIMES) row('  ' + t, good.filter(g => g.time === t));
if (show) for (const s of SPOTS) for (const id of IDS) row(`  ${s.id} ${id}`, good.filter(g => g.spot === s && g.id === id));
const wild = row('steady, at lies', SPOTS.map((s, i) => session(900 + i, s, TIMES[i], 'minnow', 20, { style: 'steady' })));
assert(all.perHit > 1.7 && all.perHit < 4, 'casts a hit: ' + all.perHit); assert(all.wait > 40 && all.wait < 100, 'seconds a hook-up: ' + all.wait);
assert(all.big > .04 && all.big < .16, 'lunkers: ' + all.big); assert(fresh.perHit < 9 && fresh.perHit > all.perHit, 'newcomer casts a hit: ' + fresh.perHit);
// a beginner's first ten fish come easily; the big ones want skill; the biggest of all can be had, by somebody good who keeps at it
const many = (name, n, casts, id, o, time) => row(name, Array.from({ length: n }, (_, i) => session(2000 + i * 7, SPOTS[o.at ?? i % 3], time || TIMES[i % 3], id, casts, o)));
const first = many('beginner', 12, 12, 'minnow', { style: 'steady', aim: 'about', neat: .3, who: { ease: 1, craft: 0 } });
const dull = many('steady, bridge', 24, 14, 'minnow', { style: 'steady', neat: .3, at: 2 }), sharp = many('skilled, bridge', 24, 14, 'shad', { neat: 1, at: 2 });
const ladies = Array.from({ length: 10 }, (_, i) => session(5000 + i, SPOTS[1], i % 2 ? 'dawn' : 'evening', 'surface', 14, { neat: 1, who: { craft: 1, lady: 1 } })).flatMap(s => s.fights).filter(f => f.w > 16);
if (show) console.log('Big Ben hooked', ladies.length, 'landed', ladies.filter(f => f.end === 'landed').length);
assert(first.wait < 85 && first.landed > .8, `a beginner waits ${first.wait}, lands ${first.landed}`); assert(sharp.big > dull.big * 1.8, `big ones: skilled ${sharp.big}, dull ${dull.big}`); assert(ladies.length > 0, 'nobody can hook the Big Ben');
const ev = {}; for (const s of [...good, ...new_]) for (const k in s.events) ev[k] = (ev[k] || 0) + s.events[k];
if (show) console.log('events', JSON.stringify(ev));
for (const k of ['swirl', 'jump', 'miss', 'hit', 'follow', 'run', 'snag', 'shake', 'top']) assert(ev[k] > 0, 'never a ' + k);

// ---- the bars on the lure list are true: which brings most bites, which strikes home most, which loses fewest

// ---- the line caught round a rock: the right way frees it in a few twitches, the wrong way does not
for (const way of [1, -1]) {
  const s = SPOTS[1], from = tipOf(s), rock = { x: 1.5, z: 33 }, near = { x: 6.5, z: 19, r: 1.5 }, a = Math.atan2(near.z - from.z, near.x - from.x) + .03 * way, W = new Water(mulberry(4), 'midday'); for (const f of W.fish) f.wary = 1e9;
  W.cast(from.x + Math.cos(a) * 24, from.z + Math.sin(a) * 24, 'shad', 1); let t = 0, n = 0; while (W.lure.caught !== 'line' && t < 30) { W.update(.05, { wind: 1, from }); t += .05; } assert.equal(W.lure.caught, 'line', 'never caught round the rock');
  const x = W.lure.x, z = W.lure.z; for (let i = 0; i < 20; i++) W.update(.05, { wind: .6, from }); assert(Math.hypot(W.lure.x - x, W.lure.z - z) < .01, 'winds in through a rock'); const side = W.lure.side;
  for (let i = 0; i < 2; i++) W.update(.05, { twitch: -side, from }); assert.equal(W.lure.caught, 'line'); while (W.lure.caught && n < 9) { W.update(.05, { twitch: side, from }); n++; } assert(!W.lure.caught && n <= 5, 'twitches to get free: ' + n);
  t = 0; while (!W.home && t < 90) { if (W.lure.caught) W.update(.05, { twitch: W.lure.side, from }); W.update(.05, { wind: 1.2, from }); t += .05; } assert(W.home, 'freed but never home');
}

// ---- fights, by weight
{ // winding hard against a snag breaks it before long; leaving it be does not. A perfect cast draws them a little better
  const go = wind => { let n = 0; for (let i = 0; i < 60; i++) { const W = new Water(mulberry(i), 'midday'); for (const f of W.fish) f.wary = 1e9; W.cast(0, 30, 'shad', 1); W.update(.05, { from: tipOf(SPOTS[1]) }); W.lure.caught = 'rock'; W.lure.side = 1; for (let k = 0; k < 80 && !W.parted; k++) W.update(.05, { wind, from: tipOf(SPOTS[1]) }); n += !!W.parted; } return n / 60; };
  const hard = go(2), soft = go(.4); assert(hard > .6 && hard < 1, 'parts when wound hard: ' + hard); assert.equal(soft, 0);
}
{ // the bar and the bites rise as the lure passes cover, however it got there
  const s = SPOTS[1], from = tipOf(s), W = new Water(mulberry(4), 'midday'); for (const f of W.fish) f.wary = 1e9; let near = [], off = [];
  for (let a = -.5; a <= .5; a += .1) { W.cast(from.x - Math.sin(s.yaw + a) * 24, from.z - Math.cos(s.yaw + a) * 24, 'shad', 1); for (let t = 0; !W.home && t < 60; t += .05) { W.update(.05, { wind: .9, twitch: W.lure.caught ? W.lure.side : 0, from }); const d = cover(W.lure.x, W.lure.z).d; if (d < 1) near.push(W.interest); else if (d > 5) off.push(W.interest); } }
  assert(near.length && off.length && mean(near) > mean(off) + .08, `interest by cover ${mean(near)}, away ${mean(off)}`);
}
function bout(seed, w, skill) {
  const rand = mulberry(seed), s = SPOTS[seed % 3], time = TIMES[seed % 3 ^ (seed & 1)] || 'dawn', from = tipOf(s), a = s.yaw + (rand() - .5) * .7, d = 10 + rand() * 12;
  const f = { w, x: from.x - Math.sin(a) * d, z: from.z - Math.cos(a) * d, y: 1, h: 0 }; if (!clear(f.x, f.z, .3, .5)) return null;
  const F = new Fight(f, from, rand, TIDE[time]), mem = []; let t = 0;
  while (!F.result && !F.canLand && t < 300) { F.update(dt, playing(F, mem, skill)); t += dt; if ((t / dt | 0) % 10 === 0) inWater(f, 'hooked fish'); }
  assert(t < 300, 'a fight never ends'); return { t, w, end: F.result || 'landed', hi: F.stamina };
}
const B = {};
for (const w of [2, 5, 8, 11, 14, 18]) for (const skill of ['good', 'mad']) {
  const all = []; for (let i = 0; i < (show ? 90 : 40); i++) { const b = bout(i * 31 + w, w, skill); if (b) all.push(b); }
  const won = all.filter(b => b.end === 'landed'), r = B[w + skill] = { t: mean(won.map(b => b.t)), landed: won.length / all.length };
  if (show) console.log(`${w} lb ${skill}`.padEnd(12), 'landed', (r.landed * 100).toFixed(0) + '%', ' in', r.t.toFixed(0) + ' s ', JSON.stringify(all.reduce((o, f) => (o[f.end] = (o[f.end] || 0) + 1, o), {})));
}
{ // leading a big one keeps it on; for a small one it hardly matters
  const kept = (w, lead) => { let n = 0, all = 0; for (let i = 0; i < 90; i++) { const b = bout(i * 31 + w, w, lead ? 'good' : 'straight'); if (b) { all++; n += b.end === 'landed'; } } return n / all; };
  const big = kept(12, true), bent = kept(12, false), small = kept(2, false); if (show) console.log('12 lb led', big, 'straight', bent, '; 2 lb straight', small); assert(big > bent + .2, `leaning on a big one: ${big} against ${bent}`); assert(small > .75, 'small ones without leaning: ' + small);
}
const between = (v, a, b, what) => assert(v >= a && v <= b, `${what}: ${v}`);
between(B['2good'].t, 9, 22, '2 lb takes'); between(B['5good'].t, 25, 45, '5 lb takes'); between(B['11good'].t, 55, 100, '11 lb takes'); between(B['14good'].t, 60, 115, '14 lb takes');
for (const w of [2, 5, 8, 11, 14]) between(B[w + 'good'].landed, w > 9 ? .5 : .7, .99, w + ' lb landed');
for (const w of [8, 11, 14]) between(B[w + 'mad'].landed, 0, .5, w + ' lb landed by winding hard'); between(B['18good'].landed, .2, .75, '18 lb landed');

// ---- shape and odd use
for (const time of TIMES) {
  const W = new Water(mulberry(5), time), w = W.fish.map(f => f.w);
  assert.equal(w.length, 14); assert(w.filter(x => x >= 10).length === 2 && Math.max(...w) < 15.6 && w.filter(x => x < 5.9).length === 9);
  for (const f of W.fish) { assert.equal(f.len, lengthOf(f.w)); for (const k of ['id', 'w', 'len', 'x', 'z', 'y', 'h', 'speed', 'turn']) assert(Number.isFinite(f[k]), k); }
  assert.equal(W.strike(), 'nothing'); W.lift(); W.update(.1); W.update(0, {}); assert.equal(W.interest, 0); assert.equal(W.land(), null); W.release(null);
}
{ // the same luck gives the same day
  const go = () => { const s = session(42, SPOTS[1], 'dawn', 'minnow', 4); return JSON.stringify([s.t, s.fights, s.events]); }; assert.equal(go(), go());
}
{ // everything done at the wrong moment, in big steps, from every spot
  const rand = mulberry(9), kinds = [...IDS, 'nonsense', undefined];
  for (const s of SPOTS) { const W = new Water(mulberry(3), TIMES[s.x & 1]), from = tipOf(s);
    for (let i = 0; i < 2500; i++) {
      const q = rand(), F = W.fight;
      if (q < .01) W.cast(s.x + (rand() - .5) * 80, rand() * 60 - 10, kinds[Math.floor(rand() * 6)]); else if (q < .013) W.lift(); else if (q < .02) W.strike();
      else if (q < .025) W.release(F ? F.fish : W.fish[Math.floor(rand() * 14)]); if (W.bite && rand() < .2) W.strike();
      if (W.fight) { W.fight.lean = rand() * 6 - 3; W.land(); }
      W.update(rand() * .1, { wind: rand() * 3, twitch: rand() < .1, from });
      if (W.lure) { inWater(W.lure, 'lure'); assert(W.lure.action >= 0 && W.lure.action <= 1 && ['slower', 'faster', 'pause', 'twitch', 'good', 'snagLeft', 'snagRight', 'sawing'].includes(W.lure.advice)); }
      W.fish.forEach(f => inWater(f, 'fish')); assert(W.interest >= 0 && W.interest <= 1);
    }
    assert(W.events.length <= 80); }
}
{ // on its head is too close; a metre or two off is just right
  let near = 0, far = 0;
  for (let i = 0; i < 60; i++) for (const off of [0, 1.7, 5]) { const W = new Water(mulberry(i), 'dawn'), f = W.fish[2 + i % 12]; W.fish = [f]; f.state = 'hold'; f.wait = 99;
    W.cast(f.x, f.z + off, 'minnow'); if (!off) { assert.equal(f.state, 'flee'); continue; }
    let got = 0; for (let t = 0; t < 4; t += dt) { W.update(dt, { wind: .8, from: { x: f.x, z: bank(f.x) + 2.3 } }); got ||= W.followed > 0; } if (off < 2) near += got; else far += got; }
  if (show) console.log('looked at, of 60: landing 1.7 m off', near, ' 5 m off', far); assert(near > 25 && near > far * 1.3, `accuracy: ${near} ${far}`);
}
{ // from behind the pier, back round it
  const W = new Water(mulberry(4), 'dawn'), from = tipOf(SPOTS[2]); W.cast(BRIDGE.x + 5, BRIDGE.near + 4.5, 'metal'); W.fish.length = 0;
  let t = 0; while (!W.home && t < 90) { W.update(.05, { wind: 1.2, twitch: W.lure.caught ? W.lure.side : 0, from }); inWater(W.lure, 'lure'); t += .05; } assert(W.home, 'lure stuck behind the pier');
}
assert.equal(weightText(1.99999), '2 lb 0 oz'); assert.equal(weightText(.5), '8 oz'); assert.equal(weightText(8.5), '8 lb 8 oz');
console.log('fish: ok');
