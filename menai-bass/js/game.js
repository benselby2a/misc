// One turn after another: aim, cast, wind, strike, fight, land, look at it, put it back.
import { SPOTS, LEDGE_Y, EYE, clamp, lerp, wrap, cover, landing, shore, mulberry } from './strait.js';
import { Water, LURES } from './bass.js';
import { load, store, record, gotAway } from './save.js';
import { LUNKER, angler, progress } from './ranks.js';
import { GAME } from './gametext.js';
import { createTutorial, SPOT, LURE } from './tutorial.js';

const NEAR = 6, REACH = { metal: 40, minnow: 34, surface: 32, soft: 30 };
const PER_TURN = .62;                    // metres of line for one turn of the handle
const TURN = .42, REEL_OUT = 9;          // aiming: radians a second, metres a second
const GOOD = .13;                        // how far off .5 a flick can be and still land on the ring

// roughly how old a bass of this length is: they grow slowly, and slower as they go
const AGES = [[.25, 3], [.36, 5], [.42, 7], [.5, 9], [.6, 12], [.7, 16], [.8, 20], [.9, 25]];
function ageOf(len) {
  const i = Math.max(1, AGES.findIndex(a => a[0] >= len)), [a, b] = AGES.at(-1)[0] < len ? AGES.slice(-2) : [AGES[i - 1], AGES[i]];
  return Math.max(2, Math.round(lerp(a[1], b[1], (len - a[0]) / (b[0] - a[0]))));
}

export function createGame({ view, input, ui, sound, scenery, camera }) {
  const log = load(), rand = mulberry(Date.now() | 0);
  let mode = 'title', water = null, spot = SPOTS.find(s => s.id === log.spot) || SPOTS[0], lureId = log.lure in REACH ? log.lure : 'minnow';
  let aim = { yaw: 0, dist: 18 }, since = 0, back = 0, flight = null, twitch = 0, twitchNow = false, strikeNow = false, struck = 0, caught = null, paused = false, drawn = false, neat = .5, wake = 0, told = 0, shown = 0, hud = 0;
  const say = ui.message, pan = x => clamp((x - view.me.x) / 25, -1, 1);

  const lesson = createTutorial({ ui, onEnd() { log.tutored = true; store(log); } });
  function go(m) { mode = m; since = 0; if (m !== 'fight') ui.coach(''); input.setMode(m); ui.setMode(m); if (m !== 'fight') sound.drag(0); if (m !== 'retrieve' && m !== 'fight' && m !== 'strike') sound.reel(0); lesson.did(m); }
  function stand(s, quiet) {
    spot = s; log.spot = s.id; store(log); view.stand(s); scenery.refreshShadows?.(); aim = { yaw: s.yaw, dist: 18 };
    if (!quiet) say(s.name, s.about);
  }
  function pick(id) { lureId = id; log.lure = id; store(log); view.setLure(id); const l = LURES.find(l => l.id === id); ui.setLure(l); aim.dist = Math.min(aim.dist, REACH[id]); }
  function ready() { back = 0; drawn = false; go('aim'); }

  const point = (yaw, d) => ({ x: view.me.x - Math.sin(yaw) * d, z: view.me.z - Math.cos(yaw) * d });
  // the furthest open water along a line, no further than d
  function open(yaw, d) { for (; d > 3; d -= .3) { const p = point(yaw, d); if (!landing(p.x, p.z)) return { ...p, d }; } return { ...point(yaw, 3), d: 3 }; }

  function flick({ power = .5 }) {
    if (mode !== 'aim') return;
    if (!lesson.canCast) { drawn = false; return; }
    if (lesson.on) power = .5;
    const off = power - .5, miss = Math.sign(off) * Math.max(0, Math.abs(off) - GOOD), wild = Math.abs(miss);
    const want = clamp(aim.dist * (1 + miss * 1.3), 4, REACH[lureId] * 1.1), yaw = aim.yaw + (rand() - .5) * (.012 + wild * .5);
    const p = open(yaw, want), tip = view.tip;
    flight = { t: 0, for: .45 + p.d / 24, x: p.x, z: p.z, from: { x: tip.x, y: tip.y, z: tip.z }, high: 1.2 + p.d * .11 * (off > .2 ? 1.6 : 1), hit: want - p.d > .8 ? landing(...Object.values(point(yaw, p.d + .6))) : null,
      word: miss < -.02 ? GAME.short : miss > .02 ? GAME.long : GAME.good };
    back = 0; drawn = false; ui.power(null); go('cast'); sound.play('whoosh', .5 + power * .5); neat = clamp(1.15 - Math.abs(off) * 4);
  }
  function touchdown() {
    const f = flight; flight = null; const c = cover(f.x, f.z);
    if (c.d < 2.2) neat = Math.min(1, neat + .1); else neat *= .75;
    water.cast(f.x, f.z, lureId, neat);
    scenery.splash(f.x, f.z, lureId === 'metal' ? .3 : .16); sound.play(lureId === 'metal' ? 'splash' : 'plop', .5, pan(f.x));
    say(f.hit ? GAME.blocked[f.hit] || GAME.good : neat > .97 ? GAME.perfect : f.word, f.hit ? '' : c.d < 2.2 ? GAME.beside[c.kind] : '');
    told++;
    go('retrieve');
  }
  function strike() {
    if (mode !== 'strike' && (mode !== 'retrieve' || since < .4)) return;
    struck = 1; view.kick(.6); sound.play('strike', .6);
    const f = water.bite?.fish, r = water.strike();
    if (r === 'hooked') { sound.play('splash', .8, pan(f.x)); scenery.splash(f.x, f.z, .6); say(GAME.on, ''); hookedAt = Math.hypot(f.x - view.me.x, f.z - view.me.z); go('fight'); }
    else { if (mode === 'strike') go('retrieve'); if (r === 'early') say(GAME.early, GAME.earlyMore); else twitchNow = true; }
  }
  let bout = 0, hookedAt = 0;
  function lost(why) { const f = water.fight.fish; water.release(f); const most = gotAway(log, f.w); say(GAME.lost[why][0], f.w > 4 ? GAME.away(f.w, most) + ' ' + GAME.lost[why][1] : GAME.lost[why][1], f.w > 4 ? 3.4 : 2.6); sound.play(why === 'snapped' ? 'snap' : 'slurp', .8); view.kick(.5); go('lost'); }
  function land() {
    bout = since; caught = water.land() || water.fight.fish; go('land');
    sound.play('net', .8); scenery.splash(caught.x, caught.z, .7); sound.play('splash', .7); view.kick(.4);
  }
  function show() {
    const known = caught.name, { best, by, goals } = record(log, caught, spot.name, lureId), lunker = caught.w >= LUNKER;
    view.putOnMat(caught); say('', ''); go('catch');
    ui.showCatch({ weight: caught.w, length: caught.len, title: GAME.title(caught.w), best, by, goals: goals.map(id => GAME.goals[id][0]), rank: rankWords(), lunker, name: known,
      lure: LURES.find(l => l.id === lureId).name, spot: spot.name, time: water.time, tide: GAME.tide[water.time], hooked: hookedAt, fight: bout, age: ageOf(caught.len), fact: GAME.facts[(log.count - 1) % GAME.facts.length] }); if (lunker) sound.play('fanfare', .8); else sound.play('click', .5);
  }
  const rankWords = () => { const p = progress(log.best); return { name: GAME.ranks[p.rank], next: GAME.ranks[p.rank + 1], at: p.next, part: p.part }; };
  function putBack() {
    if (mode !== 'catch') return;
    const p = view.from(); view.clearMat(); water.release(caught); caught = null; const a = angler(log); water.ease = a.ease; water.craft = a.craft;
    scenery.splash(p.x, p.z, .5); sound.play('splash', .7); say(GAME.back, ''); ready();
  }

  function events() {
    for (const e of water.events.splice(0)) {
      const p = pan(e.x ?? view.me.x), big = clamp((e.w || 3) / 10, .15, 1);
      if (e.type === 'top') { scenery.splash(e.x, e.z, .2 + big * .3); sound.play('splash', .18 + big * .2, p); if (mode === 'aim' && shown < 2 && told > 1) { shown++; ui.hint(GAME.showing); } }
      else if (e.type === 'swirl') { scenery.ripple(e.x, e.z, .5 + big * .5); sound.play('slurp', .2, p); }
      else if (e.type === 'follow') { scenery.ripple(e.x, e.z, .35 + big * .3); if (e.w >= LUNKER && !lesson.on) { say(GAME.big, ''); sound.play('slurp', .25, p); } }
      else if (e.type === 'refuse') { if (mode === 'retrieve' && !lesson.on) say(GAME.refused, GAME.why[e.why] || GAME.why.good, 3.2); }
      else if (e.type === 'hit') { scenery.splash(e.x, e.z, .25 + big * .4); sound.play('splash', .7, p); view.kick(1); navigator.vibrate?.(60); say('', ''); ui.hint(''); }
      else if (e.type === 'miss') { if (since > .2 && !struck) say(GAME.miss, GAME.missMore); }
      else if (e.type === 'jump') { scenery.splash(e.x, e.z, .5 + big * .5); sound.play('bigsplash', .8, p); say(GAME.jump, ''); }
      else if (e.type === 'run') { scenery.ripple(e.x, e.z, .8); if (e.w > 3) say(GAME.run, ''); }
      else if (e.type === 'shake') view.kick(.35);
      else if (e.type === 'snag') say(mode === 'fight' ? GAME.making : GAME.caughtUp, mode === 'fight' ? '' : GAME.free);
    }
  }

  input.on('back', () => { if (mode === 'aim') drawn = true; }); input.on('cancel', () => { drawn = false; });
  input.on('flick', flick); input.on('strike', strike);
  const jerk = () => { if (mode === 'retrieve' || mode === 'strike') { twitchNow = true; twitch = 1; sound.play('twitch', .5); lesson.did('twitch'); } };
  input.on('twitch', jerk);
  const press = name => {
    if (name === 'release') putBack();
    else if (name === 'lures') { if (mode === 'aim') ui.showLures(LURES, lureId); }
    else if (name === 'spots') { if (mode === 'aim') ui.showSpots(SPOTS, spot.id); }
    else if (name === 'log') ui.showLog({ ...log, rank: rankWords(), goals: Object.entries(GAME.goals).map(([id, [name, how]]) => ({ name, how, done: !!log.goals[id] })) });
    else if (name === 'sound') { sound.mute(!sound.muted); ui.setSound(!sound.muted); }
  };
  input.on('button', press); ui.on('release', putBack);
  ui.on('lure', id => { if (mode === 'aim') { pick(id); ui.closePanel(); sound.play('click', .5); } });
  ui.on('spot', id => { if (mode === 'aim') { ui.closePanel(); sound.play('click', .5); fade(() => { water.lift(); view.forget(); stand(SPOTS.find(s => s.id === id)); }); } });
  ui.on('time', when => { if (mode === 'title') { scenery.setTime(when); view.shade?.(); sound.setTime(when); } });
  ui.on('panel', open => { paused = open; if (open) { sound.reel(0); sound.drag(0); } });
  ui.title({ time: 'dawn', again: log.tutored, best: log.best, rank: rankWords(), onStart({ time: when, teach }) {
    sound.start(); sound.setTime(when); input.askMotion();
    fade(() => { scenery.setTime(when); water = new Water(rand, when, angler(log)); for (let i = 0; i < 60; i++) water.update(.1, { wind: 0, twitch: false, from: view.from() }); water.events.length = 0; view.forget(); if (teach || !log.tutored) teachMe(); else { stand(spot); ready(); } });
  } });
  // the first cast is a lesson, always at the same place
  function teachMe() {
    stand(SPOTS.find(s => s.id === SPOT), true); pick(LURE);
    const m = lesson.mark, yaw = Math.atan2(-(m.x - view.me.x), -(m.z - view.me.z));
    aim = { yaw: yaw + .16, dist: Math.hypot(m.x - view.me.x, m.z - view.me.z) - 4 }; ready(); lesson.start();
  }
  ui.on('skip', () => lesson.end());
  ui.on('teach', () => { if (mode === 'aim') { ui.closePanel(); fade(() => { water.lift(); teachMe(); }); } });
  const curtain = Object.assign(document.createElement('div'), { id: 'curtain' }); document.body.append(curtain);
  function fade(then) { curtain.className = 'on'; setTimeout(() => { then(); setTimeout(() => { curtain.className = ''; }, 120); }, 380); }

  stand(spot, true); pick(lureId); scenery.setTime('dawn'); view.shade?.(); go('title');

  function update(dt, t) {
    if (paused) dt = 0;
    since += dt; struck = Math.max(0, struck - dt * 1.6); twitch = Math.max(0, twitch - dt * 5);
    const drag = input.takeLook(), s = { mode, ring: null, lure: null, follow: null, zoom: 0, swing: 0, bend: 0, lean: 0, lift: 0, crank: input.crank, slack: .5, drag };
    let wind = input.wind * PER_TURN; const from = view.from(mode === 'fight' ? input.lean : 0);
    if (mode === 'aim') {
      aim.yaw = clampYaw(aim.yaw - input.aim.x * TURN * dt * (14 / (aim.dist + 6))); aim.dist = clamp(aim.dist + input.aim.y * REEL_OUT * dt, NEAR, REACH[lureId]);
      const p = point(aim.yaw, aim.dist), bad = landing(p.x, p.z), c = cover(p.x, p.z);
      s.ring = { ...p, ok: !bad }; s.follow = { x: p.x, y: 0, z: p.z }; s.zoom = .35;
      back = drawn ? Math.max(.45, clamp((input.tilt || 0) / 50)) : 0; if (input.power !== null) back = Math.max(back, .4 + input.power * .5); s.swing = back; ui.power(input.power); s.lift = .15;
      ui.ringLabel(`${Math.round(aim.dist)} m · ${bad ? GAME.on_[bad] : c.d < 2.2 ? GAME.beside[c.kind] : shore(p.x, p.z) < 3 ? GAME.margin : GAME.openWater}`, ...view.screen(p.x, 0, p.z));
      if (lesson.on) {
        const m = lesson.mark, dx = m.x - view.me.x, dz = m.z - view.me.z;
        if (lesson.aim(p, dt)) aim = { yaw: Math.atan2(-dx, -dz), dist: Math.hypot(dx, dz) };
        ui.here(lesson.step === 'aim' ? view.screen(m.x, .3, m.z) : null);
      }
      water.update(dt, { wind: 0, twitch: false, from });
    } else if (mode === 'cast') {
      const f = flight; f.t = Math.min(1, f.t + dt / f.for); const q = f.t;
      s.lure = { x: lerp(f.from.x, f.x, q), y: lerp(f.from.y, 0, q * q) + Math.sin(Math.PI * q) * f.high, z: lerp(f.from.z, f.z, q), h: Math.atan2(f.z - f.from.z, f.x - f.from.x), speed: 0, pitch: lerp(.5, -.8, q) };
      s.follow = { x: f.x, y: s.lure.y * .5, z: f.z }; s.zoom = q * .5; s.slack = .35; s.lift = lerp(-.2, .1, q);
      water.update(dt, { wind: 0, twitch: false, from });
      if (q === 1) touchdown();
    } else if (mode === 'retrieve' || mode === 'strike') {
      if (lesson.on) wind = lesson.wind(wind, dt, water, from);
      water.update(dt, { wind, twitch: twitchNow, from }); twitchNow = false;
      const l = water.lure;
      if (l) {
        s.lure = { x: l.x, y: -l.y + (l.y < .03 ? .015 : 0), z: l.z, h: l.h, speed: l.speed, action: l.action, twitch };
        s.follow = { x: l.x, y: 0, z: l.z }; s.zoom = 1; s.lift = twitch * .7 + struck; s.slack = clamp(.6 - wind * .6, .06, .6); s.bend = clamp(.04 + wind * .06 + (l.caught ? .35 * clamp(wind) : 0) + (water.bite ? .4 : 0) + twitch * .12, 0, .8);
        if ((wake += dt * (.3 + l.speed)) > .35 && l.y < .35) { wake = 0; scenery.ripple(l.x, l.z, .12 + twitch * .3); }
      }
      if ((hud += dt) > .1) { hud = 0; ui.interest(water.interest, l?.advice || 'good'); }
      if (water.bite && mode === 'retrieve') go('strike'); else if (!water.bite && mode === 'strike') go('retrieve');
      if (water.home) { water.lift(); ready(); }
    } else if (mode === 'fight') {
      const f = water.fight; f.lean = input.lean; water.update(dt, { wind, twitch: false, from });
      const fish = f.fish; s.follow = { x: fish.x, y: 0, z: fish.z }; s.zoom = .55; s.lean = input.lean; s.lift = .45 + f.tension / f.limit * .25; s.slack = f.tension < .3 ? .4 : 0; s.bend = clamp(.1 + f.tension / f.limit * .9);
      ui.tension(clamp(f.tension / f.limit, f.mood === 'thrash' ? .16 : 0), f.stamina); sound.drag(f.giving ? clamp((f.tension / f.limit - .55) * 2.2, .15, 1) : 0);
      if ((wake += dt * (.5 + fish.speed)) > .5) { wake = 0; if (fish.y < 1) scenery.ripple(fish.x, fish.z, clamp(.7 - fish.y * .6, .1, .7)); }
      if ((hud += dt) > .25) { hud = 0; const word = f.mood === 'thrash' ? GAME.ease : f.snagged ? GAME.leanOut : f.tension < .25 && f.dist > 3 ? GAME.slackLine : f.tension > f.limit * .8 ? GAME.tooHard : Math.abs(f.side || 0) > .45 && f.mood === 'run' ? (f.side > 0 ? GAME.leanLeft : GAME.leanRight) : f.giving ? GAME.letRun : f.mood === 'rest' ? GAME.windNow : ''; if (!lesson.on) ui.coach(word);
        lesson.fight(f, input.lean, word === GAME.ease || word === GAME.tooHard || word === GAME.letRun ? 'stop' : word === GAME.leanLeft ? 'left' : word === GAME.leanRight ? 'right' : word === GAME.leanOut ? 'snag' : ''); }
      if (lesson.on && f.result) lesson.fight(f, 0, '');
      if (f.result) lost(f.result); else if (f.canLand) land();
    } else if (mode === 'land') {
      const p = view.from(); s.follow = { x: p.x, y: 0, z: p.z }; s.lift = .8; s.bend = .55; s.lure = { x: p.x, y: 0, z: p.z, h: 0, speed: 0 };
      caught.x = lerp(caught.x, p.x, dt * 5); caught.z = lerp(caught.z, p.z, dt * 5); caught.y = .02;
      if (since > 1) show();
    } else { if (water) water.update(dt, { wind: 0, twitch: false, from }); if (mode === 'lost' && since > (log.count < 3 ? 2.6 : 2)) ready(); }
    if (water) events();
    if (mode === 'retrieve' || mode === 'fight' || mode === 'strike') sound.reel(input.wind);
    view.update(dt, t, s, water);
  }
  const clampYaw = y => spot.yaw + clamp(wrap(y - spot.yaw), -1.15, 1.15);
  return { update, get mode() { return mode; }, get water() { return water; }, aim: a => Object.assign(aim, a), flick, strike, twitch: jerk, log, lesson };
}
