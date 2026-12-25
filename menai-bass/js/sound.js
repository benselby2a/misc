// Every sound: real recordings (recordings.js), and versions made from noise and sine waves for those without one or while they are on
// their way. Nothing is created until start(); awake.js keeps it going when the phone stops it.
import { createRecordings } from './recordings.js'; import { createAwake } from './awake.js';
const NAMES = ['whoosh', 'plop', 'splash', 'bigsplash', 'strike', 'twitch', 'net', 'click', 'fanfare', 'gull', 'oystercatcher', 'snap', 'slurp'];
const BEDS = {        // how loud each part of the background is
  dawn: { lap: .5, run: .30, trickle: .30, wind: .16, birds: [6, 16] },
  midday: { lap: .55, run: .12, trickle: .22, wind: .26, birds: [10, 24] },
  evening: { lap: .5, run: .46, trickle: .34, wind: .2, birds: [11, 28] },
};
const CLICKS = 9, TEETH = 22;     // clicks in one turn of the handle: made up, and recorded
const LEVEL = { plop: 2, splash: .5, big: 1.1, slurp: 1.3, swish: .6, snap: 1.4, gull: .3, oyster: .3, click: .13, purr: .05, drag: .6, lap: .55 };      // evens out the recordings
const rnd = (a, b) => a + Math.random() * (b - a);

export function createSound(given) {      // given: an audio context to use instead (the tests render to a file)
  const real = createRecordings(), kept = {};
  let c = null, out, master, room, beds = {}, noise, hiss, time = 'dawn', muted = false, turns = 0, nextClick = 0, tooth = 0, pull = 0, dragOn = null, purr = null, clicker = null, live = {}, birdAt = 0, askAt = 60, timer = 0;

  // ---- building blocks ----
  const once = (name, make) => kept[name] ||= make();      // these take a moment to make, and serve a new context as well as the old
  function buffer(secs, fill, channels = 1) {
    const b = c.createBuffer(channels, Math.ceil(c.sampleRate * secs), c.sampleRate);
    for (let k = 0; k < channels; k++) fill(b.getChannelData(k), c.sampleRate); return b;
  }
  function pink(d) {
    let a = 0, b = 0, e = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = .99765 * a + w * .099; b = .963 * b + w * .2965; e = .57 * e + w * 1.0527; d[i] = (a + b + e + w * .1848) * .16; }
    const n = Math.floor(d.length * .08);                    // join the end to the beginning
    for (let i = 0; i < n; i++) { const t = i / n; d[i] = d[i] * Math.sqrt(t) + d[d.length - n + i] * Math.sqrt(1 - t); }
  }
  const bubble = (d, sr, at, f, len, vol) => { let p = 0; for (let i = 0; i < len * sr; i++) { const t = i / sr / len; p += 2 * Math.PI * f * (1 + .55 * t) / sr; d[(at + i) % d.length] += Math.sin(p) * vol * Math.min(1, i / 60) * Math.exp(-5.5 * t); } };
  function gain(v, to = out) { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }
  function filter(type, f, q, to) { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; }
  function panned(p, to = out) { if (!c.createStereoPanner) return gain(1, to); const n = c.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); n.connect(to); return n; }
  function shape(g, t, pts) { g.gain.setValueAtTime(0, t); for (const [dt, v] of pts) g.gain.linearRampToValueAtTime(v, t + dt); g.gain.linearRampToValueAtTime(0, t + pts.at(-1)[0] + .02); return pts.at(-1)[0] + .05; }
  function loop(buf, to, rate = 1) { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(c.currentTime, Math.random() * buf.duration); return s; }
  // a burst of filtered noise: sweep [f0, f1], envelope points
  function puff(to, t, { type = 'bandpass', f, q = .8, env, buf = noise }) {
    const g = gain(0, to), len = shape(g, t, env), n = filter(type, f[0], q, g), s = c.createBufferSource();
    f.slice(1).forEach((v, i) => n.frequency.exponentialRampToValueAtTime(v, t + len * (i + 1) / (f.length - 1))); n.frequency.setValueAtTime(f[0], t);
    s.buffer = buf; s.loop = true; s.connect(n); s.start(t, Math.random() * 2); s.stop(t + len);
  }
  function tone(to, t, { type = 'sine', f, env, at }) {       // f: frequencies; at: when each is reached (seconds)
    const g = gain(0, to), len = shape(g, t, env), o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f[0], t);
    f.slice(1).forEach((v, i) => o.frequency.exponentialRampToValueAtTime(v, t + (at ? at[i] : len * (i + 1) / (f.length - 1))));
    o.connect(g); o.start(t); o.stop(t + len);
  }
  const wet = (to, v) => { const n = c.createGain(); n.connect(to); n.connect(gain(v, room)); return n; };       // some of it goes to the far bank and back

  // ---- one-off sounds ----
  const splash = (to, t, size) => {
    puff(to, t, { f: [2600, 900, 500], q: .5, env: [[.012, .5], [.09 + .1 * size, .2], [.35 + .6 * size, 0]] });
    puff(to, t, { type: 'lowpass', f: [700, 180], env: [[.02, .7 * size], [.16 + .2 * size, .2 * size], [.5 + .5 * size, 0]] });
    puff(to, t + .1, { type: 'highpass', f: [3200, 5200], buf: hiss, env: [[.05, .05 + .06 * size], [.3 + .5 * size, .02], [.6 + .8 * size, 0]] });
    for (let i = 0; i < 3 + 7 * size; i++) { const f = rnd(500, 1700); tone(to, t + rnd(.12, .4 + .7 * size), { f: [f, f * 1.6], env: [[.004, .07], [.05, 0]] }); }
  };
  const MAKE = {
    click(to, t) { tone(to, t, { f: [900, 620], env: [[.003, .16], [.05, 0]] }); },
    whoosh(to, t) {
      puff(to, t, { f: [500, 2600, 1100], q: 1.6, env: [[.09, .6], [.2, .34], [.42, 0]] });
      puff(to, t + .1, { f: [4200, 3000, 2100], q: 5, buf: hiss, env: [[.12, .16], [.7, .08], [1.3, 0]] });       // line running out
    },
    plop(to, t) { tone(to, t, { f: [240, 720], env: [[.008, .5], [.05, .3], [.11, 0]] }); tone(to, t + .07, { f: [420, 1050], env: [[.006, .14], [.07, 0]] }); splash(gain(.3, to), t + .01, .1); },
    splash(to, t) { splash(to, t, .4); },
    bigsplash(to, t) { tone(to, t, { f: [130, 48], env: [[.02, .7], [.3, 0]] }); splash(to, t, 1); splash(gain(.4, to), t + .28, .6); },
    strike(to, t) { tone(to, t, { f: [150, 52], env: [[.006, .85], [.1, .5], [.34, 0]] }); puff(to, t, { f: [1500, 3600], q: 2, env: [[.03, .4], [.17, 0]] }); tone(to, t + .03, { type: 'triangle', f: [330, 392], env: [[.01, .1], [.25, 0]] }); },
    twitch(to, t) { puff(to, t, { f: [900, 2400], q: 2.2, env: [[.03, .28], [.12, 0]] }); },
    net(to, t) { splash(gain(.6, to), t, .3); puff(to, t + .25, { f: [600, 1500, 700], q: 1, env: [[.1, .3], [.5, 0]] }); for (let i = 0; i < 12; i++) { const f = rnd(700, 1900); tone(to, t + rnd(.4, 1.3), { f: [f, f * 1.5], env: [[.004, .06], [.05, 0]] }); } },
    snap(to, t) { puff(to, t, { type: 'highpass', f: [1800, 900], buf: hiss, env: [[.002, .6], [.04, .1], [.09, 0]] }); tone(to, t, { type: 'triangle', f: [620, 210], env: [[.003, .4], [.12, .12], [.4, 0]] }); },
    slurp(to, t) { puff(to, t, { f: [350, 1300, 420], q: 3, env: [[.05, .7], [.13, .3], [.26, 0]] }); tone(to, t + .13, { f: [150, 420], env: [[.012, .5], [.13, 0]] }); splash(gain(.35, to), t + .1, .25); },
    fanfare(to, t) {     // four soft horn notes and an open chord, then done
      const w = wet(to, .5), lp = filter('lowpass', 1500, .3, w), note = (at, f, len, v) => {
        for (const d of [-3, 3]) tone(lp, t + at, { type: 'sawtooth', f: [f * 2 ** (d / 1200), f * 2 ** (d / 1200)], env: [[.04, v * .16], [len * .5, v * .11], [len, 0]] });
        tone(lp, t + at, { f: [f, f], env: [[.03, v * .3], [len * .5, v * .2], [len, 0]] }); };
      note(0, 293.66, .24, .8); note(.2, 392, .24, .85); note(.4, 493.88, .26, .9); note(.62, 587.33, 1.5, .9); note(.62, 392, 1.5, .55); note(.62, 246.94, 1.5, .5);
    },
    gull(to, t) {        // a few falling "kyow"s, brassy and far off
      const w = wet(to, .9), lp = filter('bandpass', 1500, .6, w), n = 3 + Math.floor(rnd(0, 4)), base = rnd(720, 860);
      for (let i = 0; i < n; i++) { const at = t + i * rnd(.36, .42) + (i ? .1 : 0), f = base * (1 - i * .02), long = i ? .26 : .42;
        tone(lp, at, { type: 'sawtooth', f: [f * .8, f * 1.45, f * 1.3, f * .72], at: [.05, long * .5, long], env: [[.03, .22], [long * .6, .2], [long, 0]] });
        tone(lp, at, { type: 'triangle', f: [f * 1.6, f * 2.9, f * 2.6, f * 1.44], at: [.05, long * .5, long], env: [[.03, .1], [long * .6, .08], [long, 0]] }); }
    },
    oystercatcher(to, t) {      // sharp piping, "kleep, kleep, kleep-kleep"
      const w = wet(to, .8), n = 4 + Math.floor(rnd(0, 5)); let at = t;
      for (let i = 0; i < n; i++) { const f = rnd(2650, 2850), l = rnd(.09, .13);
        tone(w, at, { f: [f * .72, f * 1.08, f], at: [.03, l], env: [[.012, .16], [l * .7, .13], [l, 0]] }); tone(w, at, { f: [f * 1.44, f * 2.16, f * 2], at: [.03, l], env: [[.012, .03], [l, 0]] });
        at += i > n * .5 ? rnd(.13, .17) : rnd(.24, .32); }
    },
  };

  // ---- the same from the recordings: each says whether it had one to play. v: how loud, which for water is also how big ----
  function take(name, to, t, { rate = 1, vol = 1, vary = .05, low = 0 } = {}) {
    const h = real.take(name); if (!h) return false;
    const s = c.createBufferSource(); s.buffer = h.buf; s.playbackRate.value = rate * rnd(1 - vary, 1 + vary);
    s.connect(gain(vol * LEVEL[name], low ? filter('lowpass', low, .3, to) : to)); s.start(t, h.at); return true;
  }
  const size = v => 1.16 - .26 * v;       // small ones are higher and shorter
  const REAL = {
    plop: (to, t, v) => take('plop', to, t, { rate: size(v) * .92 }),
    splash: (to, t, v) => take('splash', to, t, { rate: size(v) }),
    bigsplash(to, t, v) { if (!take('big', to, t, { rate: size(v) + .06 })) return false; take('splash', to, t + .02, { vol: .55, rate: .92 }); take('slurp', to, t + rnd(.7, 1), { vol: .4 }); return true; },
    slurp: (to, t) => take('slurp', to, t, { rate: .95, vary: .09 }),
    net(to, t) { if (!take('splash', to, t, { vol: .6, rate: 1.05 })) return false; take('slurp', to, t + .3, { vol: .5 }); take('slurp', to, t + .8, { vol: .4, rate: 1.1 }); return true; },
    whoosh(to, t) { if (!take('swish', to, t, { rate: .8 })) return false; puff(to, t + .1, { f: [4200, 3000, 2100], q: 5, buf: hiss, env: [[.12, .09], [.7, .045], [1.3, 0]] }); return true; },       // and the line running out
    twitch: (to, t) => take('swish', to, t, { rate: 1.45, vol: .45 }),
    strike(to, t) { if (!take('swish', to, t, { rate: 1.05 })) return false; tone(to, t, { f: [150, 52], env: [[.006, .6], [.1, .35], [.34, 0]] }); return true; },
    snap: (to, t) => take('snap', to, t, { rate: 1.1 }),
    gull: (to, t) => take('gull', wet(to, .5), t, { vary: .04, low: 4200 }),
    oystercatcher: (to, t) => take('oyster', wet(to, .45), t, { vary: .04, low: 7000 }),
  };
  // the loops, as each arrives: the real one takes over from the made-up one
  function plug() {
    if (!c || !out) return;
    const go = (h, to, rate = 1) => { const s = c.createBufferSource(); s.buffer = h.buf; s.loop = true; s.loopStart = h.from; s.loopEnd = h.to; s.playbackRate.value = rate; s.connect(to); s.start(c.currentTime, rnd(h.from, h.to)); return s; };
    const drag = real.loop('drag'), lap = real.loop('lap');
    if (drag && !live.drag) {
      live.ratchet?.stop(); live.drag = go(drag, gain(LEVEL.drag, dragOn)); live.purr = go(drag, filter('lowpass', 1100, .4, purr), .7); dragOn.was = -1; api.drag(pull); api.reel(turns);
    }
    if (lap && !live.lap) { const g = gain(0, beds.lap); live.lap = go(lap, g); g.gain.setTargetAtTime(LEVEL.lap, c.currentTime, given ? .01 : .6); live.made?.gain.setTargetAtTime(0, c.currentTime, .6); setBeds(); }
  }

  // ---- the background ----
  function build() {
    out = c.createDynamicsCompressor(); out.threshold.value = -14; out.knee.value = 12; out.ratio.value = 8; out.attack.value = .004; out.release.value = .22;
    master = c.createGain(); master.gain.value = given && !muted ? .85 : 0; live = {}; out.connect(master); master.connect(c.destination); master.gain.linearRampToValueAtTime(muted ? 0 : .85, c.currentTime + (birdAt ? .3 : 1.2));
    noise = once('noise', () => buffer(5, pink, 2)); hiss = once('hiss', () => buffer(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }));
    const far = c.createConvolver(); far.buffer = once('far', () => buffer(1.8, (d, sr) => { for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (Math.random() * 2 - 1) * Math.exp(-3.4 * t) * (t < .03 ? .2 : 1); } }, 2));
    room = c.createGain(); room.gain.value = .5; room.connect(filter('lowpass', 2600, .3, far)); far.connect(out);
    for (const k of ['lap', 'run', 'trickle', 'wind']) beds[k] = gain(0);
    // lapping: soft swells of low water against the rock, at uneven intervals
    if (!real.has('lap')) {
    const lap = once('lap', () => buffer(23, (d, sr) => {
      let at = .4, low = 0, mid = 0; const swell = new Float32Array(d.length);
      while (at < 21) { const len = rnd(1.1, 2.1), v = rnd(.45, 1); for (let i = 0; i < len * sr; i++) { const t = i / sr / len; swell[Math.floor(at * sr + i) % d.length] += v * Math.sin(Math.PI * t ** .55) ** 2; }
        for (let i = 0; i < 5; i++) bubble(d, sr, Math.floor((at + rnd(.25, len)) * sr), rnd(240, 620), rnd(.05, .11), rnd(.05, .16) * v); at += rnd(1.5, 2.9); }
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; low += (w - low) * .05; mid += (w - mid) * .16; d[i] += (low * 1.5 + (mid - low) * .34) * swell[i]; }
    }, 2));
    live.made = gain(1, beds.lap); loop(lap, filter('lowpass', 1900, .3, live.made));
    }
    const run = filter('bandpass', 620, .45, beds.run); loop(noise, run, .8);
    // small eddies chuckling past the rock
    if (!real.has('lap')) loop(once('trickle', () => buffer(11, (d, sr) => { for (let i = 0; i < 210; i++) bubble(d, sr, Math.floor(Math.random() * d.length), 380 * 4 ** Math.random(), rnd(.03, .08), rnd(.02, .1) * (.4 + .6 * Math.sin(i) ** 2)); }, 2)), beds.trickle);
    const wind = filter('lowpass', 420, .4, beds.wind); loop(noise, wind, .55);
    if (!given) for (const [node, base, deep, hz] of [[run.frequency, 0, 160, .13], [wind.frequency, 0, 190, .071], [beds.wind.gain, 0, .025, .047]]) {      // nothing stays still
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = deep; o.connect(g); g.connect(node); o.start(); }
    // the clutch: a loop of soft ticks, run faster or slower
    dragOn = gain(0); dragOn.was = 0; purr = gain(0);
    if (!real.has('drag')) { live.ratchet = loop(once('ratchet', () => buffer(.5, (d, sr) => { for (let k = 0; k < 22; k++) { const at = Math.floor(k / 22 * d.length); for (let i = 0; i < sr * .012; i++) d[at + i] += (Math.sin(i / sr * 2 * Math.PI * 1900) + .5 * (Math.random() * 2 - 1)) * Math.exp(-i / sr * 520) * (k % 2 ? .6 : .75); } })), filter('bandpass', 1900, .7, dragOn)); }
    const dull = filter('lowpass', 5200, .4, out); clicker = [.7, .85, 1].map(v => gain(v * LEVEL.click, dull));       // the reel's clicks, at three strengths
    setBeds(given ? .01 : 1.5); birdAt = c.currentTime + rnd(2.5, 6); nextClick = 0; plug(); dragOn.was = -1; api.drag(pull); api.reel(turns);
  }
  function setBeds(secs = 3) { if (c) for (const k of ['lap', 'run', 'trickle', 'wind']) beds[k].gain.setTargetAtTime(k === 'trickle' && live.lap ? 0 : BEDS[time][k] * .42, c.currentTime, secs / 3); }

  // clicks and birds are booked a little ahead, so a slow frame does not make them stutter
  function ahead() {
    if (!c || c.state !== 'running') return;
    const now = c.currentTime, till = now + .12;
    if (turns > .04 && real.has('clicks')) {        // the real reel: one click for each tooth, a little uneven as a hand is, and heavier on the way down
      const gap = 1 / (turns * TEETH); if (nextClick < now) nextClick = now + .005; if (nextClick - now > gap) nextClick = now + gap;
      while (nextClick < till) {
        const h = real.click(), s = c.createBufferSource(), a = tooth++ / TEETH * 2 * Math.PI; s.buffer = h.buf; s.playbackRate.value = rnd(.94, 1.04);
        s.connect(clicker[Math.max(0, Math.min(2, Math.round(1 + .8 * Math.sin(a) + rnd(-.6, .6))))]); s.start(nextClick, h.at, h.long); nextClick += gap * (1 - .06 * Math.sin(a)) * rnd(.95, 1.05);
      }
    } else if (turns > .04) {
      const gap = 1 / (turns * CLICKS); if (nextClick < now) nextClick = now + .005; if (nextClick - now > gap) nextClick = now + gap;
      while (nextClick < till) { const v = (.045 + .02 * Math.min(1, turns / 3)) * rnd(.8, 1.1);
        tone(out, nextClick, { f: [2500 * rnd(.97, 1.03), 1700], env: [[.001, v], [.012, 0]] }); tone(out, nextClick, { f: [520, 300], env: [[.002, v * 1.3], [.022, 0]] }); nextClick += gap * rnd(.97, 1.03); }
    }
    if (now > birdAt && !given) { api.play(Math.random() < .58 ? 'gull' : 'oystercatcher', rnd(.12, .34), rnd(-.85, .85)); const [a, b] = BEDS[time].birds; birdAt = now + rnd(a, b); }
    if (now > askAt) { askAt = now + 60; if (real.missing.length && !real.busy) real.load(c, plug); }       // some never came: ask again now and then
  }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  const awake = given || !AC ? null : createAwake({ make: () => new AC({ latencyHint: 'interactive' }), use: n => { c = n; build(); real.load(c, plug); }, fresh: 'GestureEvent' in globalThis });      // only Safari has that

  const api = {
    names: NAMES, load: () => real.load(c, plug),
    start() {
      if (given) { c = given; build(); } else if (awake) { awake.start(); timer ||= setInterval(ahead, 40); }
    },
    setTime(t) { if (BEDS[t]) { time = t; setBeds(); } },
    play(name, volume = 1, pan = 0) {
      if (!c || !MAKE[name] || c.state !== 'running' && !given) return;
      const to = gain(Math.max(0, Math.min(1, volume)), panned(pan)), t = c.currentTime + .005; if (!REAL[name]?.(to, t, volume)) MAKE[name](to, t);
      if (!given) setTimeout(() => to.disconnect(), 6000);
    },
    reel(t) {
      turns = Math.max(0, +t || 0); if (!live.purr) return;
      const v = turns > .04 ? LEVEL.purr * (.4 + .6 * Math.min(1, turns / 2.5)) : 0; if (Math.abs(v - (purr.was || 0)) < .002) return; purr.was = v;
      purr.gain.setTargetAtTime(v, c.currentTime, v ? .05 : .03); live.purr.playbackRate.setTargetAtTime(Math.max(.5, Math.min(1.25, .45 + .28 * turns)), c.currentTime, .06);
    },
    drag(v) {
      pull = v = Math.max(0, Math.min(1, +v || 0)); if (!dragOn || Math.abs(v - dragOn.was) < .01) return; dragOn.was = v;
      dragOn.gain.setTargetAtTime(v ? .1 + .16 * v : 0, c.currentTime, v ? .03 : .07); if (v && live.drag) live.drag.playbackRate.setTargetAtTime(.8 + .45 * v, c.currentTime, .06); else if (v) live.ratchet?.playbackRate.setTargetAtTime(.75 + .9 * v, c.currentTime, .06);
    },
    mute(m) { muted = !!m; if (c) { master.gain.cancelScheduledValues(c.currentTime); master.gain.setTargetAtTime(muted ? 0 : .85, c.currentTime, .06); } },
    get muted() { return muted; }, get state() { return c ? c.state : 'off'; },
  };
  if (!given && AC) setTimeout(() => real.load(), 1500);       // while the game is getting ready, without it having to wait
  return api;
}
