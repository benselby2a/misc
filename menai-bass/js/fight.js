// A hooked bass: the rod is a spring, the clutch slips, the fish pulls. No three.js here.
// Also `glide`, which moves anything in the water without letting it ashore, on to a rock or into the pier.
import { shore, depth, cover, current, clamp, smooth, wrap, ROCKS, PIERS } from './strait.js';

// slide o by (dx, dz), keeping `gap` metres from rocks that show and the pier, and `bank` from the shore. True if something was in the way
export function glide(o, dx, dz, gap, bank = .5) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .2));
  let hit = false;
  for (let i = 0; i < steps; i++) hit = nudge(o, dx / steps, dz / steps, gap, bank) || hit;
  return hit;
}
function nudge(o, dx, dz, gap, bank) {
  const p = { x: o.x + dx, z: o.z + dz }, go = Math.hypot(dx, dz);
  let hit = false;
  for (let k = 0; k < 3 && pushOut(p, gap, bank); k++) hit = true;
  if (hit && go) {              // and round it, rather than leaning on it for ever
    const nx = p.x - o.x - dx, nz = p.z - o.z - dz, n = Math.hypot(nx, nz) || 1, side = (dx * -nz + dz * nx) >= 0 ? 1 : -1;
    p.x += -nz / n * side * go * .6; p.z += nx / n * side * go * .6;
    for (let k = 0; k < 3 && pushOut(p, gap, bank); k++);
  }
  if (!hit || clear(p.x, p.z, gap * .9, bank * .9) || !clear(o.x, o.z, gap * .9, bank * .9)) { o.x = p.x; o.z = p.z; }
  return hit;
}
function pushOut(p, gap, bank) {
  let moved = false;
  for (const r of ROCKS) {
    if (r.h < 0) continue;
    const dx = p.x - r.x, dz = p.z - r.z, far = r.r + gap; if (dx > far || dx < -far || dz > far || dz < -far) continue;
    const d = Math.sqrt(dx * dx + dz * dz); if (d < far) { const k = far / (d || 1); p.x = r.x + (d ? dx : 1) * k; p.z = r.z + dz * k; moved = true; }
  }
  for (const b of PIERS) {
    const dx = p.x - b.x, dz = p.z - b.z, ox = b.hx + gap - Math.abs(dx), oz = b.hz + gap - Math.abs(dz); if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) p.x += ox * (dx < 0 ? -1 : 1); else p.z += oz * (dz < 0 ? -1 : 1); moved = true;
  }
  const s = shore(p.x, p.z);
  if (s < bank) {
    const e = .05, gx = shore(p.x + e, p.z) - s, gz = shore(p.x, p.z + e) - s, g = Math.hypot(gx, gz) || 1;
    p.x += gx / g * (bank - s + .01); p.z += gz / g * (bank - s + .01); moved = true;
  }
  return moved;
}
export function clear(x, z, gap = 0, bank = 0) {
  if (shore(x, z) < bank) return false;
  if (PIERS.some(b => Math.abs(x - b.x) < b.hx + gap && Math.abs(z - b.z) < b.hz + gap)) return false;
  return !ROCKS.some(r => r.h >= 0 && Math.hypot(x - r.x, z - r.z) < r.r + gap);
}

// a jump, for the drawing: seconds rising to the surface, in the air, and sinking back. Then it wallows until it has done
export const LEAP = { rise: .34, fly: .74, sink: .45 };
export const RIG = {
  limit: 10,          // lb: the line parts if held above this
  clutch: 6.2,        // lb: above this the reel gives line
  slip: .5,           // metres a second given for each lb over the clutch
  stiff: 3.2,         // lb for each metre the rod is pulled down
  snapAfter: .3,      // seconds over the limit
  slackAfter: 1.6,    // seconds of slack before the hook may fall out
  land: 2.6, tired: .24,        // how near, and how beaten, before you can lift it out
  scrape: .03,        // chance a second that the line parts while it is dragged over rock, at a middling pull. It frays as it goes
  risky: .8,          // of the limit: held above this, it may part at any moment
  stuckFor: 7.5,     // seconds in weed or on a rock before it is gone for good
};

export class Fight {
  // `from` is the water below the rod tip
  constructor(fish, from, rand, tide = 0, ease = 0, keep = 3) {
    this.grip = [0, .45, .65, 1, 1.7, 3][keep] || 1;                   // how well the lure's hooks stay in, 1 for the all-rounder
    this.ease = ease;                                   // a beginner's line and hook hold longer
    Object.assign(this, { fish, from: { x: from.x, z: from.z }, rand, tide, tension: 2, limit: RIG.limit, stamina: 1, lean: 0, snagged: null, result: null,
      mood: 'run', left: 0, t: 0, giving: false, side: 0, want: 0, led: .6, vx: 0, vz: 0, strain: 0, slack: 0, stuck: 0, shake: 0, dives: 0, diving: false, veer: .4, fray: 0, events: [] });
    this.dist = Math.hypot(fish.x - from.x, fish.z - from.z);
    this.line = Math.max(.6, this.dist - .5);
    this.pull = 2.05 * fish.w ** .66;                    // lb, fresh
    this.top = Math.min(3, 1.5 + fish.w * .12);         // metres a second, fresh and free
    this.pick('run');
  }
  say(type) { const f = this.fish; this.events.push({ type, x: f.x, z: f.z, w: f.w }); }
  get canLand() { return !this.result && !this.snagged && this.dist < RIG.land && this.stamina < RIG.tired; }
  // seeing you, or the bank, it turns and bores for the bottom. A big fish has more than one of these in it
  dive() { this.dives++; this.pick('run'); this.diving = true; this.left = .9 + this.rand() * .5; this.want = Math.atan2(this.fish.z - this.from.z, this.fish.x - this.from.x) + (this.rand() - .5) * 1.8; this.say('dive'); }
  pick(mood) {
    const f = this.fish, r = this.rand, away = Math.atan2(f.z - this.from.z, f.x - this.from.x);
    this.mood = mood; this.shake = 0; this.diving = false; this.veer = (r() < .5 ? -1 : 1) * (.25 + r() * .5);
    if (mood === 'thrash') { this.left = this.toss = 1.2 + r() * .7; this.say('jump'); return; }
    if (mood === 'rest') { this.left = 1.1 + r() * 1.6; this.want = away + (r() - .5) * 2; if (this.stamina < .3 && r() < .45) this.say('roll'); else if (r() < .65) { this.shake = .7 + r() * .6; this.say('shake'); } return; }
    this.left = 1.3 + r() * (1.2 + Math.min(2, f.w * .2)) + (this.t < .1 ? .8 : 0);        // the first run is the long one
    const down = this.tide >= 0 ? 0 : Math.PI;          // which way the tide goes
    this.want = away + wrap(down - away) * r() * .7 * Math.min(1, Math.abs(this.tide) + .3) + (r() - .5) * 1.4;
    if (r() < .3 + f.w * .02) {                         // they know where the rocks and weed are
      const c = cover(f.x, f.z), a = Math.atan2(c.z - f.z, c.x - f.x); if (c.d < 9 && c.d > .3 && Math.cos(a - away) > -.2) this.want = a;
    }
    if (this.t > .3) this.say('run');
  }
  next() {
    const r = this.rand();
    if (this.mood !== 'rest') return 'rest';
    if (this.stamina < .1) return 'rest';
    return this.fish.y < 1.5 && r < clamp(.38 - this.fish.w * .015, .14, .36) ?       // small ones jump, big ones bore deep
      'thrash' : this.stamina > .16 ? 'run' : 'rest';
  }
  update(dt, wind = 0, from) {
    if (this.result || !(dt > 0)) return;
    if (from) this.from = { x: from.x, z: from.z };
    this.lean = clamp(+this.lean || 0, -1, 1); wind = clamp(+wind || 0, 0, 2.5);
    for (let n = Math.ceil(dt / .02), i = 0; i < n && !this.result; i++) this.step(dt / n, wind);
  }
  step(dt, wind) {
    const f = this.fish, r = this.rand, R = RIG; this.t += dt;
    if ((this.left -= dt) < 0) this.pick(this.next());
    let ux = f.x - this.from.x, uz = f.z - this.from.z; const d = this.dist = Math.hypot(ux, uz) || .01; ux /= d; uz /= d;
    if (d < 3.2 && this.mood === 'rest' && this.t > 3 && (this.stamina > R.tired || this.stamina > .12 && this.dives < f.w / 5)) this.dive();
    // the line
    this.shake = Math.max(0, this.shake - dt);
    // what you feel up the rod: slow thumps of the head from a big one, a quick rattle from a small one
    const beat = 30 / (1 + f.w * .06), jolt = (this.shake ? 1.1 : this.mood === 'thrash' ? 1.3 : 0) * Math.sin(this.t * beat) * Math.min(1, .25 + f.w / 9);
    const load = Math.max(0, (d - this.line) * R.stiff);
    this.tension += ((load ? Math.max(0, load + jolt) : 0) - this.tension) * Math.min(1, dt * 14);
    this.giving = load > R.clutch;
    if (this.giving) this.line += (load - R.clutch) * R.slip * dt;
    if (this.mood === 'thrash' && wind < .3 && load > 2.5) this.line += 1.2 * dt;       // stop winding and the rod drops to it
    this.line = clamp(this.line - wind * dt, .6, d + .8);
    // the fish: its own pull, the line's, and yours sideways
    // a run comes in surges, not one steady pull, and bends one way as it goes; at rest it circles, a little wider each time it is let
    const surge = 1 + .2 * Math.sin(this.t * (5.2 - Math.min(2.6, f.w * .17))) + .1 * Math.sin(this.t * 1.9 + f.w); this.want = wrap(this.want + this.veer * dt * (this.mood === 'rest' ? 1.5 : this.mood === 'run' ? .8 : 0));
    const go = this.mood === 'run' ? (.3 + .7 * this.stamina) * surge * (this.diving ? 1.3 : 1) : this.mood === 'thrash' ? .3 : .12 + .25 * this.stamina;
    const drag = this.pull / this.top, tight = clamp(this.tension / 3), pull = this.pull * go;
    this.side = this.mood === 'run' ? Math.sin(wrap(this.want - Math.atan2(uz, ux))) : 0;    // + it is going right, as you see it
    const against = Math.max(0, -this.lean * this.side) * tight;
    this.want += this.lean * tight * dt * .9 * Math.cos(wrap(this.want - Math.atan2(uz, ux)));
    const across = this.lean * tight * (1.6 + pull * .35);
    const ax = (Math.cos(this.want) * pull - ux * this.tension - uz * across) / drag + current(f.x, f.z, this.tide) * .5,
      az = (Math.sin(this.want) * pull - uz * this.tension + ux * across) / drag;
    const cap = Math.min(1, 3.4 / (Math.hypot(ax, az) || 1)), k = Math.min(1, dt * 6 / (1 + f.w * .08));
    this.vx += (ax * cap - this.vx) * k; this.vz += (az * cap - this.vz) * k;
    const ox = f.x, oz = f.z, bumped = glide(f, this.vx * dt, this.vz * dt, .15, .4);
    if (bumped) { this.vx = (f.x - ox) / dt; this.vz = (f.z - oz) / dt; }
    f.speed = Math.hypot(this.vx, this.vz);
    const face = this.stamina < .15 && this.tension > .5 ? Math.atan2(-uz, -ux) : this.want;
    f.turn = wrap(face - f.h); f.h = wrap(f.h + clamp(f.turn, -5 * dt, 5 * dt));
    const deep = Math.max(.1, depth(f.x, f.z) - .15), y = this.mood === 'thrash' ? .04 : this.stamina < .25 && !this.diving ? .12 : (this.mood === 'run' ? (this.diving ? 2.2 : .5 + 1.2 * this.stamina + f.w * .06) : .4 + .6 * this.stamina);
    f.y = clamp(f.y + (y - f.y) * Math.min(1, dt * (this.mood === 'thrash' ? 5 : this.diving ? 3 : 1.2)), .03, deep);
    // it tires against the line, and faster when you turn it
    // how well you have led it lately, 0 to 1: leaning against a run. Big fish punish a straight rod
    if (this.mood === 'run' && Math.abs(this.side) > .35) this.led += (clamp(-this.lean * Math.sign(this.side) * 1.2) - this.led) * Math.min(1, dt * .9);
    const work = Math.min(1.25, this.tension / 5) * (1 + against * .7) * (this.mood === 'rest' ? .7 : 1);
    this.stamina = Math.max(0, this.stamina - dt * (.005 + .27 * work / Math.max(1, f.w) ** 1.5));
    this.lose(dt, wind);
  }
  lose(dt, wind) {
    const f = this.fish, r = this.rand, R = RIG;
    this.strain = this.tension > R.limit ? this.strain + dt : Math.max(0, this.strain - dt * .5);
    if (this.strain > R.snapAfter + this.ease * .6) return this.end('snapped');
    // rock saws at it, and winding hard asks for it: never certain, never safe
    const load = this.tension / R.limit, rough = this.snagged && this.snagged !== 'weed' ? clamp((load - .2) * 2) : 0;
    this.fray = Math.min(1, this.fray + rough * dt * .15);
    const risk = R.scrape * rough * 2 + .07 * clamp((load - R.risky) / (1 - R.risky)) + (load > .5 ? .05 * this.fray : 0) + (this.mood !== 'rest' && wind > 1.4 && load > .6 ? .06 : 0);
    // a hook held at one angle works a hole and comes out: hardly at all with a small fish, soon with a big one
    const big = smooth(4, 14, f.w), loose = this.mood === 'run' && this.tension > 1 ? big * Math.max(0, .55 - this.led) * .06 : 0;
    if (loose && !this.gentle && r() < loose * dt / this.grip) return this.end('pulled');
    if (risk && r() < risk * (1 + big * (.5 - this.led)) * dt * (this.gentle ? 0 : 1 - .5 * Math.min(1, this.ease))) return this.end(this.fray > .12 || rough ? 'frayed' : 'snapped');
    this.slack = this.tension < .2 ? this.slack + dt : 0;
    if (this.slack > (R.slackAfter + this.ease * 1.5) * this.grip && r() < .6 * dt) return this.end('threw');
    if (this.mood === 'thrash' && this.toss - this.left > .5) {      // ease off while it shakes its head at the top; half a second's grace
      const hard = clamp(this.tension / R.limit * 2 - 1) + clamp(wind - .6) * 1.1;
      if (r() < dt / this.grip * (.01 + .32 / Math.max(1, f.w) + (1.3 + 1.2 * smooth(5, 9, f.w)) * hard * Math.min(1.2, .3 + f.w * .09))) return this.end('threw');
    }
    const c = cover(f.x, f.z), was = this.snagged;
    this.snagged = c.d < (c.kind === 'weed' ? -.5 : .22) ? c.kind : null;
    if (this.snagged && !was && this.stuck < .5) this.say('snag');
    this.stuck = this.snagged && this.stamina > .12 ? this.stuck + dt * (this.lean && this.tension > 1.5 ? .4 : 1) : Math.max(0, this.stuck - dt);
    if (this.stuck > R.stuckFor) this.end('snagged');
  }
  end(why) { this.result = why; this.tension = 0; this.giving = false; }
}
