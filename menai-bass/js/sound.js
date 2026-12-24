// Every sound, made from noise and sine waves with WebAudio. Nothing is created until start().
const NAMES = ['whoosh', 'plop', 'splash', 'bigsplash', 'strike', 'twitch', 'net', 'click', 'fanfare', 'gull', 'oystercatcher', 'snap', 'slurp'];
const BEDS = {        // how loud each part of the background is
  dawn: { lap: .5, run: .30, trickle: .30, wind: .16, birds: [6, 16] },
  midday: { lap: .55, run: .12, trickle: .22, wind: .26, birds: [10, 24] },
  evening: { lap: .5, run: .46, trickle: .34, wind: .2, birds: [11, 28] },
};
const CLICKS = 9;     // clicks in one turn of the handle
const rnd = (a, b) => a + Math.random() * (b - a);

export function createSound(given) {      // given: an audio context to use instead (the tests render to a file)
  let c = null, out, master, room, beds = {}, noise, hiss, ratchet, time = 'dawn', muted = false, turns = 0, nextClick = 0, dragOn = null, birdAt = 0, timer = 0;

  // ---- building blocks ----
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

  // ---- the background ----
  function build() {
    out = c.createDynamicsCompressor(); out.threshold.value = -14; out.knee.value = 12; out.ratio.value = 8; out.attack.value = .004; out.release.value = .22;
    master = c.createGain(); master.gain.value = given && !muted ? .85 : 0; out.connect(master); master.connect(c.destination); master.gain.linearRampToValueAtTime(muted ? 0 : .85, c.currentTime + 1.2);
    noise = buffer(5, pink, 2); hiss = buffer(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const far = c.createConvolver(); far.buffer = buffer(1.8, (d, sr) => { for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (Math.random() * 2 - 1) * Math.exp(-3.4 * t) * (t < .03 ? .2 : 1); } }, 2);
    room = c.createGain(); room.gain.value = .5; room.connect(filter('lowpass', 2600, .3, far)); far.connect(out);
    for (const k of ['lap', 'run', 'trickle', 'wind']) beds[k] = gain(0);
    // lapping: soft swells of low water against the rock, at uneven intervals
    const lap = buffer(23, (d, sr) => {
      let at = .4, low = 0, mid = 0; const swell = new Float32Array(d.length);
      while (at < 21) { const len = rnd(1.1, 2.1), v = rnd(.45, 1); for (let i = 0; i < len * sr; i++) { const t = i / sr / len; swell[Math.floor(at * sr + i) % d.length] += v * Math.sin(Math.PI * t ** .55) ** 2; }
        for (let i = 0; i < 5; i++) bubble(d, sr, Math.floor((at + rnd(.25, len)) * sr), rnd(240, 620), rnd(.05, .11), rnd(.05, .16) * v); at += rnd(1.5, 2.9); }
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; low += (w - low) * .05; mid += (w - mid) * .16; d[i] += (low * 1.5 + (mid - low) * .34) * swell[i]; }
    }, 2);
    loop(lap, filter('lowpass', 1900, .3, beds.lap));
    const run = filter('bandpass', 620, .45, beds.run); loop(noise, run, .8);
    // small eddies chuckling past the rock
    const trickle = buffer(11, (d, sr) => { for (let i = 0; i < 210; i++) bubble(d, sr, Math.floor(Math.random() * d.length), 380 * 4 ** Math.random(), rnd(.03, .08), rnd(.02, .1) * (.4 + .6 * Math.sin(i) ** 2)); }, 2);
    loop(trickle, beds.trickle);
    const wind = filter('lowpass', 420, .4, beds.wind); loop(noise, wind, .55);
    if (!given) for (const [node, base, deep, hz] of [[run.frequency, 0, 160, .13], [wind.frequency, 0, 190, .071], [beds.wind.gain, 0, .025, .047]]) {      // nothing stays still
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = deep; o.connect(g); g.connect(node); o.start(); }
    // the clutch: a loop of soft ticks, run faster or slower
    ratchet = buffer(.5, (d, sr) => { for (let k = 0; k < 22; k++) { const at = Math.floor(k / 22 * d.length); for (let i = 0; i < sr * .012; i++) d[at + i] += (Math.sin(i / sr * 2 * Math.PI * 1900) + .5 * (Math.random() * 2 - 1)) * Math.exp(-i / sr * 520) * (k % 2 ? .6 : .75); } });
    dragOn = gain(0); const src = loop(ratchet, filter('bandpass', 1900, .7, dragOn)); dragOn.rate = src.playbackRate;
    setBeds(given ? .01 : 1.5); birdAt = c.currentTime + rnd(2.5, 6);
  }
  function setBeds(secs = 3) { if (c) for (const k of ['lap', 'run', 'trickle', 'wind']) beds[k].gain.setTargetAtTime(BEDS[time][k] * .42, c.currentTime, secs / 3); }

  // clicks and birds are booked a little ahead, so a slow frame does not make them stutter
  function ahead() {
    if (!c || c.state !== 'running') return;
    const now = c.currentTime, till = now + .12;
    if (turns > .04) {
      const gap = 1 / (turns * CLICKS); if (nextClick < now) nextClick = now + .005; if (nextClick - now > gap) nextClick = now + gap;
      while (nextClick < till) { const v = (.045 + .02 * Math.min(1, turns / 3)) * rnd(.8, 1.1);
        tone(out, nextClick, { f: [2500 * rnd(.97, 1.03), 1700], env: [[.001, v], [.012, 0]] }); tone(out, nextClick, { f: [520, 300], env: [[.002, v * 1.3], [.022, 0]] }); nextClick += gap * rnd(.97, 1.03); }
    }
    if (now > birdAt && !given) { api.play(Math.random() < .58 ? 'gull' : 'oystercatcher', rnd(.12, .34), rnd(-.85, .85)); const [a, b] = BEDS[time].birds; birdAt = now + rnd(a, b); }
  }
  const wake = () => { if (c && !given && !document.hidden && c.state !== 'running') c.resume().catch(() => {}); };

  const api = {
    names: NAMES,
    start() {
      if (c) return wake();
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!given && !AC) return;
      c = given || new AC({ latencyHint: 'interactive' }); if (!given) c.resume?.();
      build(); if (given) return;
      timer ||= setInterval(ahead, 40);
      document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else wake(); });
      for (const n of ['pointerup', 'touchend', 'keydown']) addEventListener(n, wake, { passive: true });      // iPhones stop the sound for calls, and want a tap to go on
    },
    setTime(t) { if (BEDS[t]) { time = t; setBeds(); } },
    play(name, volume = 1, pan = 0) {
      if (!c || !MAKE[name] || c.state === 'suspended' && !given) return;
      const to = gain(Math.max(0, Math.min(1, volume)), panned(pan)); MAKE[name](to, c.currentTime + .005);
      if (!given) setTimeout(() => to.disconnect(), 6000);
    },
    reel(t) { turns = Math.max(0, +t || 0); },
    drag(v) {
      if (!dragOn) return; v = Math.max(0, Math.min(1, +v || 0));
      if (Math.abs(v - (dragOn.was || 0)) < .01) return; dragOn.was = v;
      dragOn.gain.setTargetAtTime(v ? .1 + .16 * v : 0, c.currentTime, v ? .03 : .07); if (v) dragOn.rate.setTargetAtTime(.75 + .9 * v, c.currentTime, .06);
    },
    mute(m) { muted = !!m; if (c) { master.gain.cancelScheduledValues(c.currentTime); master.gain.setTargetAtTime(muted ? 0 : .85, c.currentTime, .06); } },
    get muted() { return muted; }, get state() { return c ? c.state : 'off'; },
  };
  return api;
}
