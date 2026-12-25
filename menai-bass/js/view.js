// The camera, and the things that move: lure, ring, line, the fish you can see in the water and the one on the mat.
import * as THREE from '../lib/three.module.min.js';
import { LEDGE_Y, EYE, TIP, clamp, lerp, smooth, wrap } from './strait.js';
import { LEAP } from './fight.js';
import { createBass } from './bassmodel.js';
import { createLure } from './lures.js';
import { createLedge } from './ledge.js';
import { createTackle } from './tackle.js';

const FAR = 45;      // fish are drawn within this many metres
const PX = .0042;     // radians the view turns for each pixel dragged
export function createView({ scene, camera }) {
  const ledge = createLedge(), tackle = createTackle({ scene, camera });
  scene.add(ledge.group); ledge.group.traverse(m => m.layers.enable(1));
  const me = { x: 0, z: 0, yaw: 0 }, cam = { yaw: 0, pitch: -.1, fov: 60, kick: 0 }, look = { x: 0, y: 0, idle: 0 };
  const lures = {}, bass = new Map(), target = new THREE.Vector3(), tmp = new THREE.Vector3(), swayAt = new THREE.Vector3();
  let lure = null, matFish = null, base = 60, aspect = 1, swing = 0, bend = 0, lean = 0, lift = 0, slack = .5, pose = 0, crouch = 0, knelt = false, facing = null;
  const tint = new THREE.Color(0xffa63d), low = new THREE.Vector3(), gone = new THREE.Vector3();

  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: { col: { value: new THREE.Color() }, t: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 p; uniform vec3 col; uniform float t; void main(){ float r = length(p), w = fwidth(r) * 1.3;
      float a = (1. - smoothstep(.0, w, abs(r - .8) - .035)) * .95 + (1. - smoothstep(0., w, r - .09)) + .13 * step(r, .8);
      float tick = min(abs(p.x), abs(p.y)); a += (1. - smoothstep(0., w, tick - .025)) * step(.5, r) * step(r, .98);
      float q = fract(t * .5); a += .35 * (1. - q) * (1. - smoothstep(0., w, abs(r - .8 * q) - .015));
      gl_FragColor = vec4(col, min(a, 1.)); }` }));
  ring.position.y = .06; ring.renderOrder = 20; ring.layers.set(1); scene.add(ring);

  // where the lure, or a hooked fish, is: a faint circle on the surface above it that spreads and fades, warmer as a fish takes interest
  const mark = new THREE.Mesh(ring.geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { col: { value: new THREE.Color() }, t: { value: 0 }, a: { value: 1 } }, vertexShader: ring.material.vertexShader,
    fragmentShader: `varying vec2 p; uniform vec3 col; uniform float t, a; void main() { float r = length(p), w = fwidth(r) * 1.4, k = fract(t * .55);
      float on = (1. - smoothstep(0., w, abs(r - .42) - .03)) * .8 + (1. - smoothstep(0., w, abs(r - .42 - .55 * k) - .012)) * .7 * (1. - k) + (1. - smoothstep(0., w, r - .07)) * .9; gl_FragColor = vec4(col, min(on, 1.) * a); }` }));
  mark.position.y = .05; mark.renderOrder = 19; mark.layers.set(1); mark.visible = false; scene.add(mark);

  function setLure(id) {
    if (lure) lure.group.visible = false;
    lure = lures[id] ||= (() => { const l = createLure(id); scene.add(l.group); return l; })(); lure.group.visible = true;
  }
  function resize(w, h) {
    aspect = w / h; base = aspect < 1 ? 66 : 54; camera.aspect = aspect; camera.updateProjectionMatrix();
  }
  function stand(spot) {
    Object.assign(me, { x: spot.x, z: spot.z, yaw: spot.yaw }); cam.yaw = spot.yaw; cam.pitch = -.12;
    ledge.group.position.set(spot.x, LEDGE_Y, spot.z); ledge.group.rotation.y = spot.yaw; ledge.group.updateMatrixWorld(true); shade();
  }
  // the ledge is left out of the reflection (layer 1), but has to be in it for the moment when the shadows are drawn
  let shading = 0;
  function shade() { shading = 4; ledge.group.traverse(m => m.layers.enable(0)); }
  // the water under the rod tip
  function from(lean = 0) { const y = cam.yaw - lean * .35; return { x: me.x - Math.sin(y) * TIP, z: me.z - Math.cos(y) * TIP }; }

  // out of the water when it thrashes: it drives up, clears the surface in an arc under its own weight, goes back in nose first and rolls about.
  // Some come right out, some only half. The rules only know that it is at the top
  const flat = { y: 0, pitch: 0, roll: 0, out: false }, ease = q => q * q * (3 - 2 * q);
  function leap(f, F) {
    flat.y = -f.y; flat.pitch = flat.roll = 0; flat.out = false;
    if (F?.fish !== f || F.mood !== 'thrash') return flat;
    const t = F.toss - F.left, { rise, fly, sink } = LEAP, odd = (F.toss * 7.3) % 1, high = (.10 + f.len * .42) * (.45 + .75 * odd), up = .5 + .35 * odd, a = t - rise, b = a - fly;
    const shake = smooth(0, .3, t) * (1 - smooth(rise + fly, rise + fly + sink * 1.6, t));        // the head goes from side to side two or three times, no more
    if (a < 0) { const q = ease(clamp(t / rise)); flat.y = lerp(-f.y - .22, -.05, q * q); flat.pitch = up * q; }
    else if (b < 0) { const q = a / fly; flat.out = true; flat.y = -.05 + high * 4 * q * (1 - q); flat.pitch = lerp(up, -up * .95, ease(q)); }
    else { const q = clamp(b / sink), s = ease(q); flat.y = lerp(-.05, -f.y - .06, s) - .16 * Math.sin(Math.PI * q); flat.pitch = lerp(-up * .95, .08, s) + .05 * Math.sin(t * 5) * s; }
    flat.roll = Math.sin(t * 9.5 + odd * 6) * .26 * shake + .16 * Math.sin(t * 4.2) * smooth(0, sink, b);
    return flat;
  }
  function showFish(water, dt) {
    for (const f of water.fish) {
      let b = bass.get(f.id);
      const near = f !== matFish?.fish && f.y < 1.9 && Math.hypot(f.x - me.x, f.z - me.z) < FAR;
      if (!near) { if (b) b.group.visible = false; continue; }
      if (b && b.w !== f.w) { b.group.removeFromParent(); b.dispose(); b = null; }       // another fish has moved in
      if (!b) { b = createBass(f.w, { id: f.face ?? f.id + (f.changed || 0) * 31, name: f.name }); b.w = f.w; bass.set(f.id, b); scene.add(b.group); }
      const up = leap(f, water.fight);
      b.group.visible = true; b.group.position.set(f.x, up.y, f.z);
      const F = f.state === 'hooked' ? water.fight : null, roll = F ? clamp(1 - F.stamina * 2.5) * (1 + .45 * Math.sin(F.t * 2.3)) : 0;      // beaten, it lies over and rights itself
      b.group.rotation.set(roll + up.roll, -f.h, up.pitch, 'YXZ');
      b.update(dt, { speed: f.speed || 0, turn: f.turn || 0, mouth: f.state === 'hooked' ? .5 : .08, limp: 0, flap: 0 });
    }
  }
  function putOnMat(fish) {
    const b = createBass(fish.w, { id: fish.face ?? fish.id + (fish.changed || 0) * 31, name: fish.name }); matFish = { fish, b, t: 0, at: ledge.group.localToWorld(ledge.matPos.clone()) };
    const wild = bass.get(fish.id); if (wild) wild.group.visible = false;
    ledge.lay(b); b.group.getWorldPosition(matFish.at);
  }
  function clearMat() { if (matFish) { ledge.clear(); matFish.b.group.removeFromParent(); matFish.b.dispose(); matFish = null; } }

  // s: { mode, ring {x,z,ok}|null, lure {x,y,z,h,speed,action,twitch}|null (y up), follow {x,y,z}|null, zoom, swing, bend, lean, lift, crank, slack, drag {x,y} }
  function update(dt, t, s, water) {
    if (shading && !--shading) ledge.group.traverse(m => m.layers.disable(0));
    const k = r => 1 - Math.exp(-r * dt);
    if (s.drag.x || s.drag.y) { look.x = clamp(look.x + s.drag.x * PX, -1.5, 1.5); look.y = clamp(look.y + s.drag.y * PX, -.6, .6); look.idle = 0; }
    else if ((look.idle += dt) > 1.6 && s.mode !== 'title') { look.x *= 1 - k(1.8); look.y *= 1 - k(1.8); }
    let yaw = me.yaw, pitch = -.1, fov = base;
    if (s.follow) {
      const dx = s.follow.x - me.x, dz = s.follow.z - me.z, d = Math.hypot(dx, dz);
      yaw = Math.atan2(-dx, -dz);
      // winding in, you turn slowly after the lure as the tide carries it, and never let it get far off to one side
      const winding = s.mode === 'retrieve' || s.mode === 'strike';
      if (winding) { facing ??= yaw; const most = Math.max(.12, Math.atan(1.2 / Math.max(d, 1))); facing += wrap(yaw - facing) * k(.5); const off = wrap(yaw - facing); if (Math.abs(off) > most) facing += off - Math.sign(off) * most; yaw = facing; } else facing = null;
      pitch = -Math.atan2(LEDGE_Y + EYE - s.follow.y, d) + (winding ? 0 : aspect < 1 ? .03 : .05) - (s.mode === 'fight' && aspect < 1 ? .1 : 0);
      const wide = THREE.MathUtils.radToDeg(2 * Math.atan(3.6 / Math.max(d, 1)));
      if (winding) pitch -= Math.atan(Math.tan(cam.fov * Math.PI / 360) * (aspect < 1 ? .2 : .12));       // the lure above the rod's tip, so the line runs out to it
      fov = lerp(base, clamp(wide, 24, base), s.zoom * clamp(1 - Math.hypot(look.x, look.y) * 3));
    } else if (s.mode === 'title') { yaw += Math.sin(t * .05) * .35; pitch = -.03; }
    cam.yaw += wrap(yaw - cam.yaw) * k(s.follow ? 4 : 2.5); cam.pitch += (pitch - cam.pitch) * k(3.5); cam.fov += (fov - cam.fov) * k(2.2);
    cam.kick *= 1 - k(7);
    pose += ((matFish ? 1 : 0) - pose) * k(3.2);
    camera.fov = lerp(cam.fov, 50, pose); camera.updateProjectionMatrix();
    camera.rotation.set(cam.pitch + look.y + Math.sin(t * 1.1) * .0025 + cam.kick * .05, cam.yaw + look.x + Math.sin(t * .7) * .002, Math.sin(t * 43) * cam.kick * .012, 'YXZ');
    camera.position.set(me.x, LEDGE_Y + EYE + Math.sin(t * .9) * .006, me.z);
    if (matFish) lookAtMat(dt, t);
    crouch += ((s.mode === 'release' ? 1 : 0) - crouch) * k(s.mode === 'release' ? 5 : 3.2);
    if (crouch > .01 && !matFish) {                     // down by the water to see it go
      if (s.mode === 'release') { if (!knelt) { knelt = true; const c = Math.sin(me.yaw), e = Math.cos(me.yaw); low.set(s.follow.x + c * 1.15, LEDGE_Y + .75, s.follow.z + e * 1.15); } gone.set(s.follow.x, s.follow.y, s.follow.z); }
      tmp.set(low.x, low.y, low.z); camera.position.lerp(tmp, crouch);
      const dx = gone.x - camera.position.x, dz = gone.z - camera.position.z, d = Math.hypot(dx, dz);
      camera.rotation.x = lerp(camera.rotation.x, -Math.atan2(camera.position.y - gone.y, d) + (aspect < 1 ? .2 : .1), crouch); camera.rotation.y += wrap(Math.atan2(-dx, -dz) - camera.rotation.y) * crouch;
    } else knelt = false;
    if (s.mode !== 'release') knelt = false;
    camera.updateMatrixWorld(true);

    ring.visible = !!s.ring;
    if (s.ring) {
      ring.position.set(s.ring.x, .06, s.ring.z); const d = Math.hypot(s.ring.x - me.x, s.ring.z - me.z);
      ring.scale.setScalar(.62 + d * .022); ring.rotation.y = cam.yaw; ring.material.uniforms.t.value = t;
      ring.material.uniforms.col.value.set(s.ring.ok ? 0xffd79a : 0xff6a4d);
    }
    mark.visible = !!s.mark;
    if (s.mark) { const d = Math.hypot(s.mark.x - me.x, s.mark.z - me.z), u = mark.material.uniforms; mark.position.set(s.mark.x, .05, s.mark.z); mark.scale.setScalar((.35 + d * .028) * Math.max(.45, Math.tan(camera.fov * Math.PI / 360) / Math.tan(base * Math.PI / 360))); u.t.value = t; u.a.value = s.mark.a; u.col.value.set(0xffffff).lerp(tint, s.mark.warm); }
    // the rod
    const q = k(12); swing += (s.swing - swing) * k(22); bend += (s.bend - bend) * q; lean += (s.lean - lean) * k(7); lift += (s.lift - lift) * k(9); slack += (s.slack - slack) * k(5);
    const fish = water?.fight?.fish;
    if (fish) { const up = leap(fish, water.fight), n = fish.len * .45; target.set(fish.x + Math.cos(fish.h) * n * Math.cos(up.pitch), Math.max(up.y + Math.sin(up.pitch) * n, -2.5), fish.z + Math.sin(fish.h) * n * Math.cos(up.pitch)); }
    else if (s.lure) target.set(s.lure.x, s.lure.y, s.lure.z);
    else { // hanging from the tip, swinging a little
      swayAt.lerp(tmp.copy(tackle.tip).add({ x: Math.sin(t * 1.7) * .03, y: -.55, z: Math.cos(t * 1.3) * .03 }), k(9)); target.copy(swayAt);
    }
    // out at sea the line runs to where it meets the water over the lure, not to the lure itself, which would point it at your feet
    if (fish || s.lure) target.y = Math.max(target.y, -.1 - 3 * (1 - smooth(2.2, 5.5, Math.hypot(target.x - me.x, target.z - me.z) - 1.5)));
    const put = s.mode === 'title' || s.mode === 'release'; tackle.setVisible(pose < .4 && crouch < .3 && !put);
    tackle.update(dt, { giving: !!water?.fight?.giving, shake: water?.fight?.mood === 'thrash', swing, lift, lean, bend, crank: s.crank, target, slack, aspect, fovScale: Math.tan(camera.fov * Math.PI / 360) / Math.tan(base * Math.PI / 360) });
    if (lure) {
      lure.group.visible = !put && pose < .4 && crouch < .3; lure.group.position.copy(target);
      const d = target.distanceTo(camera.position); lure.group.scale.setScalar(1 + clamp((d - 3) / 9) * .9);
      const L = s.lure;
      if (fish) lure.group.rotation.set(0, -fish.h, 0); else if (L) lure.group.rotation.set(0, -(L.h ?? 0), L.pitch || 0, 'YXZ'); else lure.group.rotation.set(0, cam.yaw, -1.35, 'YXZ');
      if (lure.nose) lure.group.position.sub(tmp.copy(lure.nose).multiply(lure.group.scale).applyQuaternion(lure.group.quaternion));
      lure.update(dt, { speed: L?.speed || 0, action: L?.action || 0, twitch: L?.twitch || 0, depth: L ? -L.y : -1 });
    }
    if (water) showFish(water, dt);
  }
  function lookAtMat(dt, t) {
    const m = matFish, len = m.fish.len, seen = .8 * (len / .8) ** .62;       // the camera comes in for a small one, but not all the way: a big fish should look it
    m.t += dt;
    const flap = Math.max(0, Math.sin(m.t * 1.3 - 1)) ** 12 + (m.t < .8 ? 1 - m.t / .8 : 0);
    m.b.update(dt, { speed: 0, turn: 0, mouth: .25 + .2 * Math.sin(m.t * 2.1), limp: 1, flap });
    // fit the fish across the frame, leaving room for the card: below it on a tall screen, to its right on a wide one
    const tall = aspect < .9, half = Math.tan(camera.fov * Math.PI / 360), across = tall ? 2 * half : 2 * half * aspect;
    const h = clamp(seen * (tall ? 2.5 : 1.95) / across, .6, tall ? 2.5 : 1.7), yaw = me.yaw + ledge.matYaw, back = h * (tall ? .12 : .3);
    const cx = Math.cos(yaw), sx = -Math.sin(yaw), bx = Math.sin(yaw), bz = Math.cos(yaw), along = tall ? 0 : h * half * aspect * .36;
    const shift = tall ? h * half * .52 : 0;          // sideways along the mat, which is down the screen once the camera is rolled
    // first close along its flank from the head, slowly for a lunker, then back to see it whole
    const long = m.fish.w >= 8 ? 3 : 1.1, near = 1 - smooth(long * .62, long, m.t), run = lerp(-.3, m.fish.w >= 8 ? .16 : -.2, smooth(0, long * .85, m.t)) * len;
    const H = lerp(h, clamp(len * .62, .3, .55), near), B = lerp(back, H * .55, near), A = lerp(along + shift, run, near);
    tmp.set(m.at.x + bx * B + cx * A, m.at.y + H, m.at.z + bz * B + sx * A);
    camera.position.lerp(tmp, pose);
    camera.rotation.set(lerp(camera.rotation.x, -Math.atan2(H, B), pose), camera.rotation.y + wrap(yaw - camera.rotation.y) * pose, tall ? pose * Math.PI / 2 : 0, 'YXZ');
  }
  // aims a camera of its own at the fish on the mat, whole, for a picture: the fish runs down it in the upper part, with room for words below
  const lens = new THREE.PerspectiveCamera(40, .8, .02, 60);
  function photograph(renderer, w, h) {
    const m = matFish, len = m.fish.len, half = Math.tan(20 * Math.PI / 180), H = clamp(len * 1.85, .7, 2.2) / (2 * half), yaw = me.yaw + ledge.matYaw, cx = Math.cos(yaw), sx = -Math.sin(yaw), A = H * half * .24;
    lens.aspect = w / h; lens.updateProjectionMatrix(); lens.position.set(m.at.x + cx * A, m.at.y + H, m.at.z + sx * A); lens.rotation.set(-Math.PI / 2, yaw, Math.PI / 2, 'YXZ'); lens.layers.mask = camera.layers.mask; lens.updateMatrixWorld();
    m.b.update(.016, { speed: 0, turn: 0, mouth: .2, limp: 1, flap: 0 });
    const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(), out = document.createElement('canvas'); out.width = w; out.height = h; tackle.setVisible(false);
    const light = renderer.toneMappingExposure; renderer.toneMappingExposure *= 1.4;
    try { renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.render(scene, lens); out.getContext('2d').drawImage(renderer.domElement, 0, 0); }
    finally { renderer.toneMappingExposure = light; tackle.setVisible(!pose); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); renderer.render(scene, camera); }
    return out;
  }
  // where a place in the world is on the screen, in pixels
  function screen(x, y, z) { tmp.set(x, y, z).project(camera); return [(tmp.x + 1) / 2 * innerWidth, (1 - tmp.y) / 2 * innerHeight]; }
  // the first bass takes a second to make, and its shaders longer: do it while the title is up, not when one swims by
  function warm(renderer) {
    const b = createBass(3); b.update(.016, { speed: 0, turn: 0, mouth: 0, limp: 1, flap: 0 }); b.group.position.set(me.x, -40, me.z); scene.add(b.group);
    renderer.compile(scene, camera); b.group.removeFromParent(); b.dispose();
  }
  return { warm, photograph, shade, screen, tackle, me, cam, setLure, resize, stand, from, putOnMat, clearMat, update, kick: v => { cam.kick = v; },
    get tip() { return tackle.tip; }, get settled() { return pose < .05; }, forget() { for (const b of bass.values()) { scene.remove(b.group); b.dispose(); } bass.clear(); } };
}
