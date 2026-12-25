// node tests/sound.test.mjs : the recordings are all here, small and credited, and are fetched, retried and varied; and the sound comes back after the phone has stopped it
import assert from 'node:assert'; import fs from 'node:fs'; import { createRecordings, FILES } from '../js/recordings.js'; import { createAwake, WAIT } from '../js/awake.js'; import { FILES as STAMPED } from '../js/version.js';
const dir = import.meta.dirname + '/../sounds/', there = fs.readdirSync(dir).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)), credits = fs.readFileSync(dir + 'CREDITS.md', 'utf8');
assert.deepEqual([...there].sort(), [...FILES].sort()); assert(there.reduce((a, f) => a + fs.statSync(`${dir}${f}.mp3`).size, 0) < 400e3, 'the sounds are too big');
for (const f of FILES) { assert(credits.includes('`' + f + '`'), f + ' has no credit'); assert(STAMPED[`sounds/${f}.mp3`], f + ' is not in js/version.js'); }

// fetching: one that fails twice still comes, one that never comes leaves the made-up sound, and no take is heard twice running
{ const tries = {}, data = new Float32Array(4800).fill(0, 0, 480).fill(.5, 480), c = { decodeAudioData: (b, yes) => yes({ sampleRate: 48000, getChannelData: () => data }) }, got = [];
  const r = createRecordings({ wait: async () => {}, get: async f => { tries[f] = (tries[f] || 0) + 1; return { ok: f !== 'sounds/snap.mp3' && !(f === 'sounds/clicks.mp3' && tries[f] < 3), arrayBuffer: async () => new ArrayBuffer(8) }; } });
  await r.load(); assert(!r.has('drag')); await r.load(c, f => got.push(f)); assert.deepEqual(r.missing, ['snap']); assert.equal(r.take('snap'), null); assert.equal(got.length, FILES.length - 1); assert.equal(tries['sounds/clicks.mp3'], 3);
  assert(Math.abs(r.take('plop').at - .008) < .001); let was = null; for (let i = 0; i < 60; i++) { const t = r.take('splash'); assert(t !== was); was = t; } }

// staying awake
const life = (fresh = false) => {
  const on = {}, made = [], timers = []; let t = 0; const listen = { addEventListener: (n, f) => { (on[n] ||= []).push(f); } }, doc = { hidden: false, ...listen };
  const make = () => { const c = { state: 'suspended', t: 0, stuck: false, dead: false, resume: async () => { if (!c.dead) c.set('running'); }, suspend: async () => c.set('suspended'), close: async () => { c.state = 'closed'; },
    set(s) { if (c.state === s) return; c.state = s; c.onstatechange?.(); }, get currentTime() { return c.t; } }; made.push(c); return c; };
  const a = createAwake({ make, use() {}, fresh, doc, win: listen, now: () => t, later: (f, ms) => timers.push([t + ms, f]) });
  const pass = ms => { for (let i = 0; i < ms; i += 50) { t += 50; for (const c of made) if (c.state === 'running' && !c.stuck) c.t += .05; for (const x of timers.splice(0)) x[0] <= t ? x[1]() : timers.push(x); } };
  const say = n => (on[n] || []).forEach(f => f({ type: n })), hide = h => { doc.hidden = h; say('visibilitychange'); }; a.start(); pass(2000); return { a, made, pass, say, hide, get c() { return a.context; } };
};
{ const l = life(), c = l.c; assert.equal(c.state, 'running'); l.say('pointerup'); l.pass(1000); assert.equal(l.made.length, 1);                      // all well: left alone
  l.hide(true); assert.equal(c.state, 'suspended'); l.pass(5000); l.hide(false); assert.equal(c.state, 'running');                                       // away and back
  c.set('interrupted'); l.pass(WAIT); assert.equal(c.state, 'running');                                                                                 // a call ends
  l.hide(true); c.set('running'); assert.equal(c.state, 'suspended', 'plays on in the background'); l.hide(false);
  c.dead = true; c.set('interrupted'); l.pass(1100); l.say('pointerdown'); l.pass(WAIT + 50); assert.equal(l.made.length, 1); c.dead = false; l.say('touchend'); assert.equal(c.state, 'running');     // starts only at a touch
  c.stuck = true; l.pass(100); l.say('pointerdown'); l.say('pointerup'); l.pass(WAIT + 50); assert.equal(l.made.length, 2); assert.equal(l.c.state, 'running'); assert.equal(c.state, 'closed');      // says it is running, but is not
  l.pass(2000); l.say('keydown'); l.pass(WAIT + 50); assert.equal(l.made.length, 2); }
{ const l = life(true); l.say('click'); assert.equal(l.made.length, 1); l.hide(true); l.pass(1000); l.hide(false); assert.equal(l.c.state, 'running'); l.say('pointerdown'); assert.equal(l.made.length, 1); l.say('pointerup'); l.say('touchend'); l.say('click'); assert.equal(l.made.length, 2); }      // Safari: a new one at the first touch
console.log('sound: ok');
