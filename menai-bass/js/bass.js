// The bass and the lure: where fish lie, how a lure swims, what makes one follow and hit. No three.js here; the fight is in fight.js.
import { shore, depth, current, cover, clamp, lerp, smooth, wrap, ROCKS, WEED, BRIDGE, TIDE, bankZ } from './strait.js';
import { Fight, glide, clear } from './fight.js';

// draw: how far off it turns a head, and how fast it wins one over. set: how surely a strike goes home. keep: how well it stays in. Each out of 5, 9 in all
export const LURES = [
  { id: 'shad', name: 'Paddletail shad', draw: 3, set: 3, keep: 3, tip: 'A good all-rounder.', how: 'A steady wind does it. Pause or twitch now and then, and they hit as it drops.' },
  { id: 'surface', name: 'Surface walker', draw: 5, set: 2, keep: 2, tip: 'Noisy. Best in low light.', how: 'Wind slowly and twitch, so it walks from side to side. Then stop, and wait for it.' },
  { id: 'minnow', name: 'Shallow minnow', draw: 2, set: 5, keep: 2, tip: 'Sharp, but easily shaken off.', how: 'A steady, middling wind, with a short pause every few turns. Hits come on the pause.' },
  { id: 'metal', name: 'Metal spoon', draw: 4, set: 3, keep: 2, tip: 'Casts far and sinks deep.', how: 'Let it sink a moment, then wind fast. Let it flutter down now and then.' },
  { id: 'soft', name: 'Soft sandeel', draw: 2, set: 2, keep: 5, tip: 'Stays put. Slips through weed.', how: 'Let it sink, then wind slowly with a twitch or two and a pause, so it hops along the bottom.' },
];
// speed: the band of winding that suits it (metres a second). base: how good steady winding in that band is. pause, twitch: what each adds.
// hold: how long it can lie still and stay interesting. snag: chance a second of catching in weed. bang: how far off its landing frightens fish
// what it takes, on top of how each is worked (WORK), for the bites to come out in the order the bars promise: tests/fish.test.mjs checks
const PULL = { shad: 1.12, surface: 1.6, minnow: .75, metal: 2.4, soft: .2 };
const POWER = Object.fromEntries(LURES.map(l => [l.id, { draw: PULL[l.id], window: 1 + .15 * (l.set - 3), slip: [0, .3, .2, .09, .04, 0][l.set] }]));
export const WORK = {
  shad: { speed: [.45, 1.2], base: .64, pause: .22, twitch: .15, hold: 1.9, snag: .12, bang: .7, time: { dawn: 1, midday: .95, evening: 1 }, deep: 1.05, cover: 1 },
  surface: { speed: [.3, .85], base: .58, pause: .17, twitch: .25, hold: 2.6, snag: .03, bang: .8, time: { dawn: 1.3, midday: .65, evening: 1.2 }, deep: .8, cover: 1.1 },
  minnow: { speed: [.55, 1.15], base: .65, pause: .25, twitch: .1, hold: 1.5, snag: .3, bang: .8, time: { dawn: 1, midday: .85, evening: 1 }, deep: 1, cover: 1 },
  metal: { speed: [.95, 1.75], base: .72, pause: .2, twitch: .08, hold: 1.6, snag: .45, bang: 1.2, time: { dawn: .85, midday: 1, evening: 1.1 }, deep: 1.35, cover: .9 },
  soft: { speed: [.25, .8], base: .6, pause: .16, twitch: .24, hold: 2.4, snag: .02, bang: .5, time: { dawn: .9, midday: 1.15, evening: .95 }, deep: 1.1, cover: 1.25 },
};
// what the weather does for each lure: calm water carries a surface lure's noise, falling snow drives them down
export const SKY = { still: { surface: 1.35, metal: .85 }, mist: { surface: 1.25, shad: 1.1 }, snow: { surface: .65, metal: 1.2, soft: 1.15 }, fair: {} };
const KEEN = { notice: 1.05, near: 1.75, gain: .85 };
// how well the lure must be worked before a bass of this weight wants it: anything will do for a small one, the big ones have seen it all
export const needs = (w, ease = 0) => .26 + .017 * Math.min(w, 5) + .3 * smooth(5, 8.5, w) + .017 * Math.max(0, w - 9) - (w < 5 ? .1 * ease : 0);
// the ones everybody on the Strait knows. One of the first three and one of the next are about on any trip; the last, the biggest, only sometimes and in low light
export const FAMOUS = [
  { w: 10.4, name: 'Cheeky Charlie', area: 2, likes: 'shad' }, { w: 11.2, name: 'Jumping Jojo', area: 1, likes: 'minnow' }, { w: 12, name: 'Tall Paul', area: 2, likes: 'metal' },
  { w: 13.2, name: 'Mighty Jude', area: 2, likes: 'soft' }, { w: 14, name: 'Terrible Trevor', area: 2, likes: 'metal' }, { w: 15.2, name: 'Fierce Louise', area: 1, likes: 'surface' },
  { w: 18, name: 'Big Ben', area: 1, likes: 'surface', by: 1.5 },
].map((f, i) => ({ ...f, face: 101 + i * 13 }));
const FISH = [ null, null,        // two of the famous; then the good ones. The rest are ordinary
  { w: 9, area: 2, by: 1.2 }, { w: 7.8, area: 1, by: 1.8 }, { w: 6.8, area: 0, by: 1.6 },      // by: how far either way it may be
];
const COUNT = 14, AREAS = [0, 0, 0, 1, 1, 1, 2, 2, 2];       // areas: 0 Church Island, 1 the Swellies, 2 the bridge
const areaOf = x => x < -20 ? 0 : x < 23 ? 1 : 2;

const SAW = .3;            // chance a second that the line parts when you wind hard against a snag, for each metre a second
const STEER = .28;         // metres a twitch moves it to one side
const SWEEP = .25;          // how much of the tide's speed carries the lure sideways: a slow swing downtide
export const lengthOf = w => .35 * Math.cbrt(w);
export function weightText(w) {
  const oz = Math.round(w * 16), lb = Math.floor(oz / 16);
  return lb ? `${lb} lb ${oz % 16} oz` : `${oz} oz`;
}

// the places a bass would sit or feed on this tide. q: how good; big ones take the best
export function lies(tide) {
  const way = Math.sign(tide) || 1, out = [], add = (x, z, q, kind) => { if (clear(x, z, .5, 1.2) && x > -52) out.push({ x, z, q, kind, area: areaOf(x) }); };
  for (const r of ROCKS) add(r.x + way * (r.r + 1), r.z, .5 + r.r * .3, 'rock');
  const { x, near: z, pier: p } = BRIDGE;
  add(x + way * (p.hx + 1), z - 2.2, 2.2, 'pier'); add(x + way * (p.hx + 1.3), z + .8, 2, 'pier');
  add(x + way * 2.4, z - p.hz - 1, 1.8, 'pier'); add(x - way * 1.8, z - p.hz - 1.1, 1.4, 'pier');
  for (const w of WEED) for (const a of [-2.3, -.8, 1.2]) add(w.x + Math.cos(a) * (w.r + .7), w.z + Math.sin(a) * (w.r + .7), .6, 'weed');
  for (let x = -48; x < 64; x += 7) add(x, bankZ(x) + 4.5, .35, 'shallow');
  return out;
}

export class Water {
  // ease, craft, lady: from angler() in ranks.js
  constructor(rand, time = 'dawn', { ease = 0, craft = .5, lady = 0 } = {}) {
    this.ease = ease; this.craft = craft; this.sky = 'fair';
    this.rand = rand; this.time = time in TIDE ? time : 'dawn'; this.tide = TIDE[this.time];
    this.low = this.time !== 'midday';                  // low light: they feed in the shallows and at the top
    this.lies = lies(this.tide); this.from = null;
    this.lure = null; this.bite = null; this.fight = null; this.home = false; this.events = []; this.topIn = 4;
    const here = [FAMOUS[3 + Math.floor(rand() * 3)], FAMOUS[Math.floor(rand() * 3)]], BEN = FAMOUS[6]; this.fish = [];
    for (let id = 0; id < COUNT; id++) {
      const big = here[id] || FISH[id], w = big ? big.w + (rand() * 2 - 1) * (big.by || .35) : this.ordinary();
      const f = { id, w, len: lengthOf(w), x: 0, z: 0, y: 1, h: 0, speed: 0, turn: 0, state: 'hold', wait: 0, wary: 0, keen: 0, area: big ? big.area : AREAS[id - FISH.length] };
      if (big?.name) { f.name = big.name; f.likes = big.likes; f.face = big.face; }
      this.fish.push(f); this.choose(f); f.x = f.tx; f.z = f.tz; f.y = f.ty; f.h = this.upTide(); f.wait = rand() * 40;
    }
    if (this.low && rand() < lady) {
      const w = BEN.w + (rand() * 2 - 1) * BEN.by, f = { ...this.fish[0], id: COUNT, w, len: lengthOf(w), area: BEN.area, name: BEN.name, likes: BEN.likes, face: BEN.face, lie: null };
      this.fish.push(f); this.choose(f); f.x = f.tx; f.z = f.tz; f.y = f.ty; f.wait = 30;
    }
  }
  ordinary() { return lerp(1.1, 5.8, this.rand() ** lerp(2, 1.1, this.craft)); }
  say(type, o, w = 0) { this.events.push({ type, x: o.x, z: o.z, w }); if (this.events.length > 60) this.events.shift(); }
  upTide() { return this.tide >= 0 ? Math.PI : 0; }

  // ---- where fish go
  choose(f) {
    const r = this.rand, all = this.lies.filter(l => l.area === f.area && l !== f.lie), big = clamp((f.w - 4) / 4);
    let sum = 0;
    const score = all.map(l => {
      let q = l.q ** (1 + big);
      if (l.kind === 'shallow' || l.kind === 'weed') q *= (this.low ? 1.7 : .6) * (1 - .6 * big);
      if (this.fish.some(o => o !== f && o.lie === l)) q *= .12;
      sum += q; return q;
    });
    let pick = r() * sum, i = 0;
    while (i < all.length - 1 && (pick -= score[i]) > 0) i++;
    const l = f.lie = all[i], a = r() * 6.28, p = { x: l.x, z: l.z };
    glide(p, Math.cos(a) * .5, Math.sin(a) * .5, .3, .8);
    f.tx = p.x; f.tz = p.z; f.stuck = 0; f.state = 'cruise';
    f.patrol = this.low && big < .5 && l.kind !== 'pier';
    f.wait = f.patrol ? 5 + r() * 14 : 25 + r() * 50;
    f.ty = clamp(depth(p.x, p.z) * (.4 + r() * .3) * (this.low ? .85 : 1.1), .3, 2.6);
  }
  flee(f, from, wary = 35) {
    const a = Math.atan2(f.z - from.z, f.x - from.x) + (this.rand() - .5) * .8;
    f.state = 'flee'; f.wait = 2.2; f.wary = wary; f.keen = 0; f.tx = f.x + Math.cos(a) * 8; f.tz = f.z + Math.sin(a) * 8;
  }
  turnAway(f, wary = 12) {
    if (f.y < 1.2) this.say('swirl', f, f.w);
    f.keen = 0; this.choose(f); f.wary = wary;
  }
  swim(f, dt, want, quick = 2.4) {
    const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz), turn = d > .05 ? wrap(Math.atan2(dz, dx) - f.h) : 0;
    f.turn = turn; f.h = wrap(f.h + clamp(turn, -quick * dt, quick * dt));
    f.speed += (Math.min(want, d * 2.5) * (Math.abs(turn) > 1.2 ? .35 : 1) - f.speed) * Math.min(1, dt * 3);
    const hit = glide(f, Math.cos(f.h) * f.speed * dt, Math.sin(f.h) * f.speed * dt, .25);
    this.level(f, dt, f.ty);
    return hit;
  }
  level(f, dt, y) { f.y = clamp(f.y + (y - f.y) * Math.min(1, dt * 1.3), .05, Math.max(.1, depth(f.x, f.z) - .15)); }

  move(f, dt) {
    f.wary = Math.max(0, f.wary - dt);
    if (f.state === 'cruise') {
      if (this.swim(f, dt, f.patrol ? .75 : .9)) f.stuck += dt;
      if (Math.hypot(f.tx - f.x, f.tz - f.z) < .4) f.state = 'hold'; else if (f.stuck > 6) this.choose(f);
    } else if (f.state === 'hold') {                    // nose to the tide, tail just going
      const flow = Math.abs(current(f.x, f.z, this.tide)), sway = Math.sin(f.wait * .7 + f.id * 2);
      f.turn = wrap(this.upTide() + sway * .2 - f.h); f.h = wrap(f.h + clamp(f.turn, -1.2 * dt, 1.2 * dt)); f.speed = .1 + flow * .8;
      const mx = (f.tx + sway * .15 - f.x) * dt * .5, mz = (f.tz + Math.cos(f.wait * .5) * .15 - f.z) * dt * .5;
      if (Math.abs(f.tx - f.x) + Math.abs(f.tz - f.z) < .2) { f.x += mx; f.z += mz; } else glide(f, mx, mz, .25);
      this.level(f, dt, f.ty + sway * .06);
      if ((f.wait -= dt) < 0) this.choose(f);
    } else if (f.state === 'flee') {
      this.swim(f, dt, 2.8, 6); if ((f.wait -= dt) < 0) { const w = f.wary; this.choose(f); f.wary = w; if (f.next) { f.w = f.next; f.len = lengthOf(f.w); f.next = 0; f.changed = (f.changed || 0) + 1; } }
    } else if (f.state === 'chase') {                   // after sandeels at the top
      this.swim(f, dt, 1.9, 5); f.ty = .15;
      if ((f.next -= dt) < 0) { const a = this.rand() * 6.28; f.next = .8 + this.rand() * .9; f.tx = f.x + Math.cos(a) * 2; f.tz = f.z + Math.sin(a) * 2;
        this.say(this.rand() < .6 ? 'top' : 'swirl', f, f.w); }
      if ((f.wait -= dt) < 0) this.choose(f);
    }
  }
  showing(dt) {
    if ((this.topIn -= dt) > 0) return;
    const r = this.rand; this.topIn = this.low ? 8 + r() * 14 : 18 + r() * 20;
    const at = this.from, near = this.fish.filter(f => (f.state === 'hold' || f.state === 'cruise') && !f.wary && (!at || r() < .15 || Math.hypot(f.x - at.x, f.z - at.z) < 34));
    const f = near[Math.floor(r() * near.length)];
    if (!f || f.w > 6 && r() < .5) return;
    if (r() < .5) { f.state = 'chase'; f.wait = 4 + r() * 4; f.next = 0; f.tx = f.x; f.tz = f.z; } else { f.y = Math.min(f.y, .5); this.say(r() < .4 ? 'top' : 'swirl', f, f.w); }
  }

  // for the tutorial: a small bass takes the lure now, and holds on until you strike
  offer() {
    const l = this.lure; if (!l || this.bite || this.fight) return;
    const f = this.fish.filter(f => f.state !== 'landed' && !f.name).reduce((a, b) => Math.abs(b.w - 2.4) < Math.abs(a.w - 2.4) ? b : a);
    Object.assign(f, { x: l.x, z: l.z, y: l.y + .05, state: 'bite', speed: 0 });
    this.bite = { fish: f, t: 0, window: Infinity }; this.say('hit', l, f.w);
  }

  // ---- the lure
  // neat: how good the cast was, 0 to 1. The old ones notice
  cast(x, z, id = 'minnow', neat = .5) {
    this.lift();
    if (!(id in WORK)) id = 'minnow';
    const p = { x: +x || 0, z: +z || 0 }; glide(p, 0, 0, .1, .5);
    for (let i = 0; i < 20 && !clear(p.x, p.z, 0, .3); i++) p.z += .5;      // thrown ashore: into the nearest water out from there
    this.home = false; this.parted = null; this.held = { t: 0, still: 0, pausedAt: -9, ran: 0, run: 0, twitches: [], line: null, tugs: 0 };
    this.lure = { id, x: p.x, z: p.z, y: .02, speed: 0, h: 0, action: .3, advice: 'good', caught: null, neat, stir: 0 };
    const bang = WORK[id].bang;
    for (const f of this.fish) {
      if (!this.free(f)) continue;
      const d = Math.hypot(f.x - p.x, f.z - p.z);
      if (d < bang * (.9 + f.w * .05) && f.state !== 'chase') this.flee(f, p, 30);
      else if (d < 2.8 && this.rand() < .5 * this.taste(f)) this.follow(f, .15);      // plop, and it turns to look
    }
  }
  lift() {
    if (this.fight) { const f = this.fight.fish; this.fight = null; if (f.state === 'hooked') this.flee(f, this.from || f, 60); }
    if (this.bite) { this.flee(this.bite.fish, this.from || this.lure, 30); this.bite = null; }
    for (const f of this.fish) if (f.state === 'follow') this.turnAway(f, 5);
    this.lure = null; this.home = false;
  }
  swimLure(dt, wind, twitch, from) {
    const l = this.lure, m = this.held, W = WORK[l.id], r = this.rand, way = twitch === 1 || twitch === -1 ? twitch : twitch ? (m.tw = -(m.tw || 1)) : 0; m.t += dt;
    if (twitch) { m.twitches.push(m.t); if (m.twitches.length > 12) m.twitches.shift(); }
    if (l.caught) {
      l.speed = 0;
      if (twitch) this.tug(way, from);
      if (l.caught) {
        // winding against it only saws the line: a moment's warning, then it can part at any time
        m.saw = wind > .7 ? (m.saw || 0) + dt : Math.max(0, (m.saw || 0) - dt);
        if (m.saw > .8 && r() < dt * SAW * (wind - .4) * (l.caught === 'weed' ? .3 : 1) * (this.gentle ? 0 : 1 - .5 * this.ease)) { this.parted = l.caught; this.say('parted', l); }
        l.action += (0 - l.action) * Math.min(1, dt * 2); l.advice = m.saw > .5 ? 'sawing' : l.side < 0 ? 'snagLeft' : 'snagRight'; return;
      }
      m.saw = 0;
    }
    const ox = l.x, oz = l.z, flow = current(l.x, l.z, this.tide), d0 = Math.hypot(l.x - from.x, l.z - from.z) || .01;
    m.line = clamp((m.line ?? d0) - wind * dt - (twitch ? .22 : 0), .4, d0 + .5);
    let nx = l.x + flow * SWEEP * dt, nz = l.z; const d1 = Math.hypot(nx - from.x, nz - from.z) || .01;
    if (d1 > m.line) { const k = Math.max(m.line, d1 - 3 * dt - (twitch ? .22 : 0)) / d1; nx = from.x + (nx - from.x) * k; nz = from.z + (nz - from.z) * k; }
    const side = way * STEER * (l.id === 'surface' ? 1.3 : 1);       // a twitch darts it that way, so it can be led round things. Right is +
    glide(l, nx - ox + side * -(oz - from.z) / d0, nz - oz + side * (ox - from.x) / d0, .1, .3);
    const mx = (l.x - ox) / dt - flow * SWEEP, mz = (l.z - oz) / dt, v = Math.min(3, Math.hypot(mx, mz));
    l.speed += (v - l.speed) * Math.min(1, dt * 6);
    if (v > .08) l.h = wrap(l.h + wrap(Math.atan2(mz, mx) - l.h) * Math.min(1, dt * 7)); else if (m.t < .2) l.h = Math.atan2(from.z - l.z, from.x - l.x);
    // how deep
    const d = Math.hypot(l.x - from.x, l.z - from.z), bed = Math.max(.05, depth(l.x, l.z) - .08), s = l.speed;
    if (l.id === 'surface') l.y = .02;
    else if (l.id === 'minnow') l.y += ((.2 + .95 * clamp(s / .85)) - l.y) * Math.min(1, dt * (s > .2 ? 1.1 : .35));
    else if (l.id === 'metal') l.y += Math.max(-.35, .75 * (1 - s / 1.15)) * dt;
    else l.y += Math.max(-.2, .42 * (1 - s / (l.id === 'shad' ? .95 : .7))) * dt - (twitch ? .16 : 0);
    l.y = clamp(l.y, .02, Math.min(bed, .35 + d * .4));
    this.home = d < 1.4;
    // what it can catch on
    if (m.t - (m.freed ?? -9) > 2.5 && d > 3 && s > .1) {
      const c = cover(l.x, l.z), low = l.y > bed - .12;
      if (c.kind === 'weed' && c.d < -.2 && r() < W.snag * dt) l.caught = 'weed';
      else if (l.id !== 'surface' && low && r() < dt * (c.kind !== 'weed' && c.d < 1.5 ? .22 : .025) * (l.id === 'soft' ? .5 : 1)) l.caught = 'rock';
      if (l.caught) { m.tugs = 0; l.side = r() < .5 ? -1 : 1; this.say('snag', l); }
    }
    // the line itself, laid across a rock that stands out of the water
    if (!l.caught && wind > .1 && m.t > .6 && d > 2.5) { const over = this.across(from, .7); if (over && over.rock !== m.clear) { l.caught = 'line'; l.side = over.s > 0 ? -1 : 1; m.rock = over.rock; m.tugs = 0; l.speed = 0; this.say('snag', l); } }
    // rocks, weed and the pier are where they lie up: working past one stirs them, wherever the cast came down
    const by = cover(l.x, l.z), good = d > 2 ? 1 - smooth(1, 3.4, by.d) : 0; l.stir += (good * (.35 + .65 * l.action) - l.stir) * Math.min(1, dt * (good > l.stir ? 1.6 : .5));
    this.work(dt, wind, W);
  }
  // the rock the line crosses, if any: k, how much of its width counts. s: how far its middle is to the right of the line
  across(from, k, only) {
    const l = this.lure, dx = l.x - from.x, dz = l.z - from.z, d = Math.hypot(dx, dz) || .01;
    for (const rock of only ? [only] : ROCKS) {
      if (rock.h < 0) continue;
      const ax = rock.x - from.x, az = rock.z - from.z, along = (ax * dx + az * dz) / d, s = (az * dx - ax * dz) / d;
      if (along > .5 && along < d - .2 && Math.abs(s) < rock.r * k) return { rock, s, along, d };
    }
    return null;
  }
  // a twitch while it is snagged: the right way works it free, the wrong way does nothing or makes it worse
  tug(way, from) {
    const l = this.lure, m = this.held, right = way === l.side; m.tugs++;
    const free = () => { l.caught = null; m.tugs = 0; m.freed = m.t; this.say('free', l); };
    if (l.caught !== 'line') { if (right ? this.rand() < .65 || m.tugs > 2 : m.tugs > 5) free(); return; }
    const o = this.across(from, .92, m.rock);
    if (o) {                                                     // swing the line across the rock, about a pace at a time
      const go = (right ? .75 : -.3) * l.side * Math.min(2.6, o.d / o.along);
      glide(l, go * -(l.z - from.z) / o.d, go * (l.x - from.x) / o.d, .1, .3);
      if (m.tugs < 7 && this.across(from, .92, m.rock)) return;
    }
    m.clear = m.rock; free();                                    // clear of it, or it has ridden up and over
  }
  // how well is it being worked? The band of speed first, then the pauses and twitches that make it look alive
  work(dt, wind, W) {
    const l = this.lure, m = this.held, [lo, hi] = W.speed;
    if (wind > .12) {
      if (m.still > .25 && m.ran > .8) m.pausedAt = m.t;
      if (m.still > .25) m.ran = 0;
      m.still = 0; m.ran += dt; m.run += (wind - m.run) * Math.min(1, dt * (m.run ? 2.2 : 60));
    } else m.still += dt;
    const lively = m.twitches.filter(t => m.t - t < 3).length, sunk = m.t < 2.5 && !m.ran;
    const pace = m.run < lo ? smooth(lo * .2, lo, m.run) : 1 - .8 * smooth(hi, hi * 1.9, m.run);
    const paused = m.t - m.pausedAt < 4.5 || m.still > .3 && m.still < W.hold;
    let a = pace * W.base + (paused ? W.pause * pace : 0) + (lively && lively < 7 ? W.twitch * Math.min(1, lively / 2) * (.4 + .6 * pace) : 0);
    if (lively > 6) a *= .6;
    if (m.still > W.hold) a *= Math.exp(-(m.still - W.hold) * .9);
    if (sunk) a = Math.max(a, .3);
    l.action = clamp(l.action + (a - l.action) * Math.min(1, dt * 1.8));
    l.advice = sunk ? 'good' : m.still > W.hold || m.run < lo * .85 ? 'faster' : m.run > hi * 1.12 ? 'slower' : lively > 6 ? 'pause'
      : m.ran > 4 && !paused ? 'pause' : W.twitch > .2 && !lively && l.action < .8 ? 'twitch' : 'good';
  }

  // ---- what the fish make of it
  free(f) { return !f.wary && (f.state === 'hold' || f.state === 'cruise' || f.state === 'chase'); }
  taste(f) {
    const l = this.lure, W = WORK[l.id], deep = smooth(1.8, 3.2, depth(f.x, f.z));
    const old = smooth(5, 9, f.w), own = f.likes ? (f.likes === l.id ? f.w > 16 ? 2 : 1.3 : .6) : 1, small = f.w < 5 ? 1 + 2 * this.ease : 1;
    return own * small * (l.neat > .97 && this.held.t < 8 ? 1.3 : 1) * lerp(1, .15 + .75 * l.neat, old) * W.time[this.time] * (SKY[this.sky]?.[l.id] ?? 1) * lerp(1, W.deep, deep) * (f.lie?.kind === 'weed' ? W.cover : 1) / (1 + (f.w / 8.5) ** 2.5) * (f.state === 'chase' ? 1.8 : 1);
  }
  follow(f, keen) { f.rash = f.w >= 6 && this.rand() < .3;       // now and then a big one forgets itself, whoever you are
    f.state = 'follow'; f.keen = f.top = keen; f.tried = false; f.seen = this.held.pausedAt; this.say('follow', f, f.w); }
  tempt(f, dt) {
    const l = this.lure, m = this.held, r = this.rand;
    if (f.state !== 'follow') {
      if (l.caught || this.home || !this.free(f)) return;
      const dy = f.y - l.y, d = Math.hypot(f.x - l.x, f.z - l.z, dy * (dy > 0 ? .7 : 1.3));
      if (d > 7 || this.fish.filter(o => o.state === 'follow').length > 1) return;
      const rate = KEEN.notice * POWER[l.id].draw * this.taste(f) * (.25 + l.action) * (.8 + .9 * l.stir) / (1 + (d / (KEEN.near + (f.w < 5 ? 1.6 * this.ease : 0))) ** 4);
      if (r() < 1 - Math.exp(-rate * dt)) this.follow(f, .1 + r() * .15);
      return;
    }
    const away = .35 + .75 * (1 - f.keen);
    f.tx = l.x - Math.cos(l.h) * away; f.tz = l.z - Math.sin(l.h) * away; f.ty = l.y + .15 + .3 * (1 - f.keen);
    const d = Math.hypot(f.x - l.x, f.z - l.z);
    this.swim(f, dt, d > 2 ? 2.6 : l.speed + 1, 5);
    const need = needs(f.w, this.ease) - (f.rash ? .32 : 0); f.top = Math.max(f.top || 0, f.keen);
    f.keen += dt * (l.caught ? -.25 : l.action > need ? (l.action - need) * KEEN.gain * (.92 + .4 * l.stir) * Math.sqrt(POWER[l.id].draw) * (d < 2.5 ? 1 : .2) : (l.action - need) * .5);
    if (m.still > .35 && m.still < 1.2 && f.seen !== m.t - m.still && l.action > need && !f.stopped) { f.stopped = true; f.keen += .14; }
    if (m.still === 0) f.stopped = false;
    f.keen = Math.min(f.keen, 1.05);
    const near = this.held.line ?? 9;
    if (near < 5 && !f.tried) { f.tried = true; if (r() < f.keen * .7) f.keen = 1; }       // last chance, at your feet
    if (f.keen <= 0 || this.home || d > 9) {
      if (f.w >= 6) this.events.push({ type: 'refuse', x: f.x, z: f.z, w: f.w, why: this.home ? 'home' : l.caught ? 'snag' : l.advice });
      return this.turnAway(f, 9 + f.w);
    }
    if (f.keen >= 1 && d < 1.5 && !this.bite && !l.caught) {
      f.state = 'bite'; f.y = l.y + .05;
      this.bite = { fish: f, t: 0, window: Math.max(.9, 1.2 - f.w * .022) * POWER[l.id].window + (f.w < 5 ? .8 * this.ease : 0) }; this.say('hit', l, f.w);
    }
  }
  get followed() {
    if (this.bite) return 1;
    let best = 0; if (this.lure) for (const f of this.fish) if (f.state === 'follow') best = Math.max(best, f.keen);
    return clamp(best);
  }
  // what the bar shows: how keen the nearest follower is or, with none, how good the water is that the lure is passing
  get interest() { return Math.max(this.followed, this.lure ? .34 * this.lure.stir : 0); }
  // it felt the hooks and let go. It may come again
  spat(f, again) {
    this.bite = null; this.say('miss', this.lure || f, f.w);
    if (this.rand() < again && this.lure && !this.home) { f.state = 'follow'; f.keen = .45; f.tried = false; } else this.flee(f, this.lure || f, 30);
  }
  strike() {
    if (this.fight || !this.lure) return 'nothing';
    const b = this.bite;
    if (!b) {
      const f = this.fish.filter(o => o.state === 'follow').sort((a, c) => c.keen - a.keen)[0];
      if (!f || Math.hypot(f.x - this.lure.x, f.z - this.lure.z) > 3) return 'nothing';
      this.spat(f, .55); return 'early';
    }
    const f = b.fish, kind = LURES.find(l => l.id === this.lure.id); if (this.rand() < POWER[kind.id].slip * (1 - this.ease)) { this.spat(f, .8); this.events.pop(); return 'slipped'; }
    f.state = 'hooked'; this.bite = null; this.lure = null; this.home = false;
    for (const o of this.fish) if (o !== f && (o.state === 'follow' || this.free(o) && Math.hypot(o.x - f.x, o.z - f.z) < 2)) this.flee(o, f, 25);
    this.fight = new Fight(f, this.from || { x: f.x, z: bankZ(f.x) + 2.3 }, this.rand, this.tide, f.w < 5 ? this.ease : 0, kind.keep); this.fight.gentle = this.gentle;
    return 'hooked';
  }
  // out of the water and on to the mat; release() puts it back
  land() {
    if (!this.fight?.canLand) return null;
    const f = this.fight.fish; this.fight = null; f.state = 'landed'; f.speed = 0; return f;
  }
  // the fight is over, however it ended. An ordinary fish that has been caught moves house, so another takes its place
  release(f) {
    const lost = this.fight?.fish === f && this.fight.result; if (this.fight?.fish === f) this.fight = null;
    if (!f || !this.fish.includes(f)) return;
    if (this.bite?.fish === f) this.bite = null;
    if (!lost && this.from && Math.hypot(f.x - this.from.x, f.z - this.from.z) > 1.6) { f.x = this.from.x; f.z = this.from.z; f.y = .3; glide(f, 0, 0, .25); }
    if (!f.name && !lost && f.state === 'landed') {                         // another one moves in where it was
      f.next = f.w < 6 ? this.ordinary() : clamp(f.w + (this.rand() - .4) * 3, 6, 11.5);      // once this one has swum off
    }
    if (!f.name && f.w < 6) {
      const o = this.fish.filter(o => !o.name && o.w < 6 && o.area !== f.area && this.free(o)); const swap = o[Math.floor(this.rand() * o.length)];
      if (swap) { [f.area, swap.area] = [swap.area, f.area]; this.choose(swap); }
    }
    this.flee(f, { x: f.x, z: f.z - 1 }, lost ? 70 : f.w > 6 ? 260 : 150);
  }

  update(dt, { wind = 0, twitch = false, from } = {}) {
    dt = Math.min(+dt || 0, .25); if (!(dt > 0)) return;
    if (from) this.from = { x: from.x, z: from.z };
    wind = clamp(+wind || 0, 0, 2.5);
    this.showing(dt);
    for (let n = Math.ceil(dt / .051), i = 0; i < n; i++) this.step(dt / n, wind, i === 0 && twitch);
  }
  step(dt, wind, twitch) {
    for (const f of this.fish) if (f.state !== 'follow' && f.state !== 'bite' && f.state !== 'hooked' && f.state !== 'landed') this.move(f, dt);
    const F = this.fight;
    if (F) { F.update(dt, wind, this.from); this.events.push(...F.events); F.events.length = 0; }
    if (!this.lure) return;
    const at = this.from || { x: this.lure.x, z: bankZ(this.lure.x) + 2.3 };
    this.swimLure(dt, wind, twitch, at);
    for (const f of this.fish) if (this.lure) this.tempt(f, dt);
    const b = this.bite;
    if (b) {
      const f = b.fish, l = this.lure; b.t += dt; f.tx = l.x; f.tz = l.z; f.ty = l.y; this.swim(f, dt, l.speed + 1, 6);
      if (b.t > b.window) this.spat(f, .5);
    }
  }
}
