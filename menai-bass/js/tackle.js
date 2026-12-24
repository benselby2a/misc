// The rod, reel, line and hands in front of the camera. The rod bends in its shader along a curve worked out here once a frame.
import * as THREE from '../lib/three.module.min.js';
import { clamp, lerp, mulberry, smooth } from './strait.js';
import { cushion, extend, lathe, noise, Parts, partsMaterial, place, tube, V } from './modelkit.js';
import { createHand } from './hands.js';
import { createLine } from './line.js';
import { caps, shaded } from './handlook.js';

const START = .105, REACH = 2.02, N = 24;     // the blank runs from START to REACH in front of the reel's foot; bent as N straight bits
const BUTT_R = .0058, TIP_R = .00085, blank = t => lerp(BUTT_R, TIP_R, t ** .82);
const GUIDES = [[.20, .0120], [.36, .0086], [.50, .0062], [.62, .0046], [.72, .0036], [.81, .0030], [.89, .0027], [.95, .0025]];   // how far along, ring size
const SPOOL_Y = -.069, AXLE = V(-.020, SPOOL_Y - .001, .010), ARM = .047, KNOB_X = -.054;   // the reel: its spindle's height, the handle's axle, its throw
const ALLOY = { color: 0x8d9398, rough: .26, metal: 1 }, BLACK = { color: 0x17191b, rough: .32, metal: .75 }, GUN = { color: 0x4b5258, rough: .30, metal: 1 }, BRONZE = { color: 0x9a6b35, rough: .22, metal: 1 }, EVA = { color: 0x1b1d1e, rough: .92 };
const along = [Math.PI / 2, 0, 0];           // lathes stand on y; this lays them along the rod, +y to the rear

function buildRod() {
  const p = new Parts(), L = REACH - START, z = t => -(t * L), whip = { color: 0x23405a, rough: .25, metal: .5 }, thread = { color: 0xb08a4a, rough: .25, metal: .9 };
  p.add(tube(Array.from({ length: 73 }, (_, i) => [0, 0, z(i / 72)]), blank, { seg: 10 }), { color: 0x14171a, rough: .34, metal: .25 });
  const band = (a, b, look, up = .0004) => p.add(tube([a, lerp(a, b, .5), b].map(t => [0, 0, z(t)]), t => blank(lerp(a, b, t)) + up, { seg: 10 }), look);
  band(0, .012, thread); band(.012, .040, whip); band(.040, .043, thread);
  for (const [t, r] of GUIDES) {
    const y = -(blank(t) + r * 1.75), wire = Math.max(.00035, r * .055), half = Math.max(.006, r * 1.1) / L;
    p.add(new THREE.TorusGeometry(r, wire * 1.5, 5, r > .004 ? 24 : 14), { color: 0x9ea4a8, rough: .25, metal: 1 }, place(0, y, z(t))).add(new THREE.TorusGeometry(r * .88, r * .11, 6, r > .004 ? 24 : 14), { color: 0x0c0d0f, rough: .08, metal: .3 }, place(0, y, z(t)));
    for (const s of [1, -1]) p.add(tube([[s * r * .82, y + r * .45, z(t)], [s * r * .5, y * .45, z(t - half * .8)], [s * .0006, -blank(t), z(t - half * 1.6)], [0, -blank(t), z(t - half * 2.6)]], wire, { seg: 4, smooth: 6 }), ALLOY);
    p.add(tube([[0, y + r * .95, z(t)], [0, -blank(t), z(t + half)], [0, -blank(t), z(t + half * 2)]], wire, { seg: 4, smooth: 5 }), ALLOY);
    band(t - half * 3, t - half * 1.3, whip); band(t + half * .8, t + half * 2.3, whip); band(t - half * 3.3, t - half * 3, thread); band(t + half * 2.3, t + half * 2.6, thread);
  }
  p.add(new THREE.TorusGeometry(.0024, .0006, 6, 16), ALLOY, place(0, -.002, z(1))); band(.985, 1, thread);
  return p.build();
}
function buildGrip() {   // the handle, the reel's foot and its body: everything that never moves
  const p = new Parts(), r = mulberry(6), n = noise(9), n2 = noise(14);
  // worn cork behind, foam in front, a skeleton seat between
  // rings of cork glued end to end, each its own shade, pitted, and dark with handling where the hand goes
  const cork = (x, y, z) => { const a = Math.atan2(x, z), row = Math.floor(y / .0127), tone = .90 + .11 * n(row * 7.3, 3.5), glue = Math.abs(y / .0127 - Math.round(y / .0127)) < .035 ? .74 : 1, pit = n2(a * 5 + row * 9, y * 420) * .7 + n(a * 11 + 30, y * 900) * .5, dark = 1 - .55 * smooth(.42, .72, pit), grain = 1 + .06 * n(a * 14 + 60, y * 1500), grime = lerp(1, .66, clamp(smooth(.095, .060, y) * .7 + .35 * n(a * 2 + 9, y * 60) + .15)); return new THREE.Color(.50, .305, .150).multiplyScalar(tone * glue * dark * grain * grime); };
  // split: a short cork, bare blank, and a cork and foam butt
  const grips = (a, b, r0, r1) => { const prof = [[.0062, a - .002], [r0 - .0015, a - .0015], [r0, a]]; for (let i = 0; i <= 46; i++) { const t = i / 46; prof.push([lerp(r0, r1, smooth(0, 1, t)) - .0006 * Math.sin(t * 3.14), lerp(a, b, t)]); } prof.push([r1 - .001, b + .0015], [.0062, b + .002]); return lathe(prof, 28); };
  p.add(grips(.0640, .108, .0125, .0098), { color: cork, rough: .82 }, place(0, 0, 0, ...along)); p.add(grips(.190, .222, .0095, .0122), { color: cork, rough: .82 }, place(0, 0, 0, ...along));
  p.add(lathe([[.0068, .10], [.0068, .195]], 14), { color: 0x14171a, rough: .2, metal: .3 }, place(0, 0, 0, ...along)); for (const [a, b] of [[.110, .114], [.184, .188]]) p.add(lathe([[.0068, a - .0005], [.0078, a], [.0078, b], [.0068, b + .0005]], 20), BRONZE, place(0, 0, 0, ...along));
  // the butt: a ring of alloy, a ribbed rubber cap, and a turned plate let into its end
  p.add(lathe([[.0116, .2225], [.0128, .2230], [.0128, .2248], [.0116, .2252]], 32), ALLOY, place(0, 0, 0, ...along));
  { const cap = [[.0118, .2250]]; for (let i = 0; i < 4; i++) cap.push([.0129, .2256 + i * .0032], [.0129, .2278 + i * .0032], [.0122, .2282 + i * .0032]); cap.push([.0128, .2386], [.0124, .2412], [.0110, .2428], [.0088, .2431]); p.add(lathe(cap, 32), { color: 0x17191a, rough: .78 }, place(0, 0, 0, ...along)); }
  p.add(lathe([[.0088, .2431], [.0086, .2425], [.0066, .2424], [.0062, .2430], [.0024, .2430], [.0020, .2422], [0, .2422]], 32), { color: 0x6d7378, rough: .34, metal: 1 }, place(0, 0, 0, ...along)); p.add(lathe([[.0090, .2428], [.0089, .2434], [.0084, .2434], [.0083, .2426]], 32), BRONZE, place(0, 0, 0, ...along));
  p.add(lathe([[.0126, .0555], [.0136, .057], [.0136, .061], [.0126, .0625]], 28), BRONZE, place(0, 0, 0, ...along));
  p.add(lathe([[.0098, -.066], [.0112, -.060], [.0116, -.045], [.0114, 0], [.0116, .045], [.0124, .056]], 28), { color: 0x1c1f22, rough: .38, metal: .1 }, place(0, 0, 0, ...along));
  const foam = [[.0060, -.108], [.0074, -.106]]; for (let i = 0; i <= 12; i++) { const t = i / 12; foam.push([lerp(.0080, .0112, smooth(0, 1, t)) + .0006 * Math.sin(t * 9), lerp(-.104, -.071, t)]); } foam.push([.0104, -.069]);
  p.add(lathe(foam, 26), EVA, place(0, 0, 0, ...along)); p.add(lathe([[.0104, -.070], [.0118, -.0692], [.0118, -.0658], [.0104, -.065]], 28), BRONZE, place(0, 0, 0, ...along)); p.add(lathe([[.0061, -.1115], [.0068, -.111], [.0068, -.1078], [.0061, -.107]], 20), ALLOY, place(0, 0, 0, ...along));
  // foot and stem
  p.add(cushion(.0085, .0036, .062, .0016), GUN, place(0, -.0122, -.004)); p.add(tube([[0, -.012, -.006], [0, -.028, -.0055], [0, -.044, .003], [0, -.054, .010]], t => lerp(.0046, .0078, t * t), { seg: 14, smooth: 16, flat: .62, up: V(0, 0, 1) }), GUN);
  // gearbox: a rounded, slightly pinched casting with a side plate and screws
  p.add(cushion(.0275, .043, .046, .0125, 5, v => { v.x *= 1 - .22 * smooth(.004, .024, v.z); v.y *= 1 - .30 * smooth(.004, .024, v.z); }), GUN, place(0, SPOOL_Y - .001, .012));
  for (const s of [-1, 1]) { p.add(lathe([[.0150, 0], [.0148, .0012], [.0125, .0022], [.0085, .0024], [.0080, .0040], [0, .0042]], 30), BLACK, place(s * .0128, SPOOL_Y - .001, .010, 0, 0, -s * Math.PI / 2)); p.add(lathe([[.0152, -.0004], [.0156, .0004], [.0152, .0012]], 30), BRONZE, place(s * .0128, SPOOL_Y - .001, .010, 0, 0, -s * Math.PI / 2));
    for (let i = 0; i < 3; i++) p.add(lathe([[.0014, 0], [.0014, .0006], [0, .0006]], 8), ALLOY, place(s * .0150, SPOOL_Y - .001 + .0112 * Math.cos(i * 2.09 + .5), .010 + .0112 * Math.sin(i * 2.09 + .5), 0, 0, -s * Math.PI / 2)); }
  p.add(lathe([[.0085, 0], [.0075, .010], [.0050, .013], [0, .0135]], 20), BLACK, place(0, SPOOL_Y, .032, ...along)); p.add(lathe([[.0170, -.0175], [.0190, -.0165], [.0190, -.0135], [.0150, -.0095], [.0125, -.004]], 32), GUN, place(0, SPOOL_Y, 0, ...along));
  return p.build();
}
function buildSpool() {   // on its own, for it turns when a fish takes line, and rides in and out as line is wound on
  const p = new Parts();
  // spool: lipped and drilled, with braid wound on it
  const s = (pts, look, seg = 40) => p.add(lathe(pts, seg), look, place(0, 0, 0, ...along)), braid = [[.0165, -.0605]]; for (let i = 0; i <= 26; i++) braid.push([.0208 + .00022 * (i % 2) + .0004 * Math.sin(i * .5), lerp(-.0600, -.0425, i / 26)]); braid.push([.0165, -.0420]);
  s([[.0165, -.0660], [.0226, -.0655], [.0234, -.0640], [.0230, -.0622], [.0195, -.0605]], ALLOY); s([[.0238, -.0648], [.0239, -.0640], [.0236, -.0632]], BRONZE); s(braid, { color: (x, y) => new THREE.Color(0x7c8a4a).multiplyScalar(.75 + .35 * (Math.floor(y * 3000) & 1)), rough: .5 }, 40);
  s([[.0200, -.0420], [.0228, -.0412], [.0228, -.0290], [.0205, -.0285]], ALLOY); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.add(lathe([[.0024, 0], [.0024, .0001], [0, .0001]], 12), { color: 0x050607, rough: .9 }, place(Math.cos(a) * .0228, Math.sin(a) * .0228, -.0355, 0, 0, a - Math.PI / 2)); }
  s([[0, -.0770], [.0060, -.0768], [.0098, -.0755], [.0104, -.0735], [.0104, -.0695], [.0150, -.0675], [.0168, -.0658]], BLACK); s([[.0104, -.0728], [.0109, -.0722], [.0109, -.0712], [.0104, -.0706]], BRONZE); p.add(cushion(.017, .0036, .006, .0016, 3), ALLOY, place(0, 0, -.0768));
  return p.build();
}
function buildRotor() {   // the cup, its two arms, the bail wire and line roller; the axle is z
  const p = new Parts(), O = (pts, look) => p.add(lathe(pts, 36), look, place(0, 0, 0, ...along));
  O([[.0192, -.0340], [.0206, -.0335], [.0212, -.0260], [.0195, -.0190], [.0140, -.0165], [.0110, -.0160]], GUN); O([[.0207, -.0338], [.0211, -.0330], [.0210, -.0320]], BRONZE);
  for (const s of [1, -1]) { p.add(tube([[s * .0195, 0, -.0225], [s * .0262, 0, -.0300], [s * .0292, 0, -.0430], [s * .0290, 0, -.0560], [s * .0282, 0, -.0640]], t => lerp(.0082, .0050, t), { seg: 12, smooth: 18, flat: .42, up: V(0, 1, 0) }), GUN); p.add(lathe([[.0048, 0], [.0046, .0016], [0, .0018]], 18), ALLOY, place(s * .0302, 0, -.0605, 0, 0, -s * Math.PI / 2)); }
  p.add(tube([[.0290, 0, -.0640], [.0280, .0100, -.0730], [.0190, .0230, -.0800], [0, .0290, -.0820], [-.0190, .0230, -.0800], [-.0280, .0100, -.0730], [-.0290, 0, -.0640]], .00105, { seg: 8, smooth: 40 }), ALLOY);
  p.add(lathe([[.0036, -.0035], [.0024, -.0012], [.0024, .0012], [.0036, .0035]], 16), BRONZE, place(.0270, .0020, -.0680, 0, 0, Math.PI / 2)); return p.build();
}
function buildCrank() {   // the handle: axle along x, the arm up +y
  const p = new Parts(); p.add(tube([[.008, 0, 0], [-.0105, 0, 0]], .0042, { seg: 14 }), ALLOY).add(lathe([[.0062, 0], [.0066, .002], [.0058, .0052], [0, .006]], 18), BLACK, place(-.0085, 0, 0, 0, 0, Math.PI / 2));
  p.add(tube([[-.0110, -.0090, 0], [-.0115, .004, 0], [-.0135, .022, 0], [-.0165, ARM - .004, 0], [-.0168, ARM + .003, 0]], t => .0046 - .0013 * Math.sin(t * Math.PI), { seg: 12, smooth: 22, flat: .5, up: V(0, 0, 1) }), ALLOY);
  const k = KNOB_X - AXLE.x; p.add(tube([[-.0165, ARM, 0], [k, ARM, 0]], .0026, { seg: 10 }), ALLOY).add(lathe([[.0050, -.0150], [.0088, -.0145], [.0108, -.0100], [.0112, 0], [.0106, .0100], [.0086, .0145], [.0050, .0150]], 24), EVA, place(k, ARM, 0, 0, 0, Math.PI / 2)).add(lathe([[.0058, -.0010], [.0058, .0010], [0, .0012]], 16), BRONZE, place(k - .0152, ARM, 0, 0, 0, Math.PI / 2));
  return p.build();
}

const FRONT = GUIDES.length + 3;              // points of line from the reel to the tip
// a spring that settles: kicked, it swings a little and stops
const spring = (stiff, damp) => ({ x: 0, v: 0, step(dt) { for (let k = 0; k < 3; k++) { this.v += (-stiff * this.x - damp * this.v) * dt / 3; this.x += this.v * dt / 3; } return this.x; } });

export function createTackle({ scene, camera }) {
  const rig = new THREE.Group(), grip = new THREE.Group(), uCurve = { value: Array.from({ length: N + 2 }, () => V()) }, uUp = { value: V(0, 1, 0) };
  const metal = shaded(partsMaterial(), [0, 0, 0, 1]), moving = shaded(partsMaterial(), [1, 0, 0, 1]), rodMat = partsMaterial({ clearcoat: .9 }, { uniforms: { uCurve, uUp }, head: `uniform vec3 uCurve[${N + 2}]; uniform vec3 uUp;`, vertex: `{
    float t = clamp(-position.z / ${(REACH - START).toFixed(4)}, 0., 1.) * ${N}., i = min(floor(t), ${N - 1}.), f = t - i; int k = int(i);
    vec3 a = uCurve[k], b = uCurve[k + 1], T0 = normalize(b - uCurve[max(k - 1, 0)]), T1 = normalize(uCurve[k + 2] - a), T = normalize(mix(T0, T1, f)), S = normalize(cross(T, uUp)), U = cross(S, T);
    transformed = mix(a, b, f) + S * position.x + U * position.y; vNormal = normalize(normalMatrix * (S * objectNormal.x + U * objectNormal.y - T * objectNormal.z)); }` });
  const put = (geo, mat, to) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; to.add(m); return m; };
  put(buildRod(), rodMat, rig); put(buildGrip(), metal, grip); const rotor = put(buildRotor(), moving, grip), spool = put(buildSpool(), moving, grip), crank = put(buildCrank(), moving, grip), right = createHand('right'), left = createHand('left'), line = createLine(scene, FRONT);
  rotor.position.set(0, SPOOL_Y, 0); crank.position.copy(AXLE); grip.add(right, left); rig.add(grip); camera.add(rig);
  rig.traverse(m => { m.layers.set(1); m.frustumCulled = false; }); line.each(m => m.layers.set(1));
  // the rod and hands are drawn as if nearer than anything else, so that they never sink into the rock at your feet. Not the line: that goes behind things
  const front = new Set(); rig.traverse(m => { for (const x of [m.material].flat()) if (x) front.add(x); });
  for (const m of front) extend(m, 'front', s => { s.vertexShader = s.vertexShader.replace(/}\s*$/, 'gl_Position.z = (gl_Position.z + gl_Position.w) * .08 - gl_Position.w; }'); });

  const tip = V(), lag = V(), lagV = V(), last = V(), dir = V(), to = V(), n = V(), side = V(), T = V(), P = V(), at = V(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), FWD = V(0, 0, -1), world = new THREE.Matrix4(), inverse = new THREE.Matrix4(), still = new THREE.Quaternion(), back1 = new THREE.Quaternion();
  const jolt = spring(260, 13), shoulder = spring(90, 12), elbow = V(), aim = V();
  // the shapes that shade the others (js/handlook.js), in their own places
  const SHAPES = [[V(0, 0, -.25), V(0, 0, .24), .012, grip], [V(0, SPOOL_Y, -.07), V(0, SPOOL_Y, .03), .026, grip], [V(.016, -.002, -.04), V(.022, -.002, .05), .026, grip], [V(-.035, .012, .005), V(-.060, .002, .11), .027, left]];
  // the forearm runs from the wrist to an elbow that hardly moves, whatever the hand is doing
  function forearm(hand, move, calm) {
    hand.updateMatrix(); elbow.copy(hand.arm.position).addScaledVector(hand.reach, .30).add(move).applyQuaternion(grip.quaternion).add(grip.position);          // where it would be if it were fixed to the rod
    aim.copy(hand.arm.position).addScaledVector(hand.reach, .30).add(move).applyQuaternion(still).add(rest); elbow.lerp(aim, calm);
    elbow.sub(grip.position).applyQuaternion(back1).sub(hand.position).applyQuaternion(q.copy(hand.quaternion).invert()).sub(hand.arm.position).normalize(); hand.arm.quaternion.setFromUnitVectors(hand.reach, elbow);
    const w = Math.abs(hand.arm.quaternion.w), most = .955; if (w < most) hand.arm.quaternion.slerp(q.identity(), 1 - Math.acos(most) / Math.acos(w));      // no wrist bends further than this
  }
  let now = 0, load = 0, shake = 0, spun = 0, rest = V();
  let swing = 0, lift = 0, lean = 0, bend = 0, fresh = true, leftAway = 0, twist = 0;
  return {
    tip,
    update(dt, s) {
      dt = Math.min(dt, .1); const ease = k => fresh ? 1 : 1 - Math.exp(-dt * k), f = s.fovScale || 1, aspect = s.aspect || camera.aspect, base = Math.tan(camera.fov * Math.PI / 360) / f;
      swing += (clamp(s.swing || 0) - swing) * ease(26); lift += (clamp(s.lift || 0, -1, 1) - lift) * ease(12); lean += (clamp(s.lean || 0, -1, 1) - lean) * ease(9); bend += (clamp(s.bend || 0) - bend) * ease(14);
      // a bite jerks at the hands; a fish shaking its head shakes the rod; holding a heavy fish makes the arms strain
      now += dt; const jerk = dt && !fresh ? (bend - load) / dt : 0; load = bend; if (jerk > .8) { const hit = Math.min(jerk - .8, 5) * dt; jolt.v += hit * 80; shoulder.v += hit * 45; } jolt.step(dt); shoulder.step(dt); shake += ((s.shake ? +s.shake : 0) - shake) * ease(9);
      const strain = smooth(.25, .9, bend), breath = Math.sin(now * 1.55) * (1 - .5 * strain), quiver = strain * (Math.sin(now * 53) + Math.sin(now * 71 + 1)) * .5, nod = Math.sin(now * 39 + 1.3 * Math.sin(now * 7)) * shake;
      // where the reel's foot sits and where the tip points, as fractions of the screen, so it looks alike on every shape of screen
      const wide = base * aspect, tall = smooth(1.1, .55, aspect), z = -lerp(.47, .56, tall), hx = clamp(lerp(.40, .30, tall) * wide * -z, .055, .23), hy = -lerp(.52, .50, tall) * base * -z;
      const far = -z + REACH, tx = lerp(.10, .13, tall) * wide * far, ty = -.13 * base * far;
      dir.set(tx - hx, ty - hy, -REACH).normalize(); const yaw = Math.atan2(-dir.x, -dir.z), pitch = Math.asin(dir.y), back = smooth(0, 1, swing);
      rest.set(hx, hy, z); still.setFromEuler(e.set(pitch, yaw, 0));
      e.set(pitch + .50 * lift + 2.15 * swing - .10 * jolt.x + .0022 * breath + .0012 * quiver - .012 * nod, yaw - .55 * lean + .016 * nod - .22 * Math.sin(swing * Math.PI), -.10 * lean - .12 * swing + .05 * jolt.x); grip.quaternion.setFromEuler(e);
      grip.position.set(hx + .05 * lean * (1 - tall * .5) + .03 * back, hy + .05 * lift + .13 * back * (1 - .35 * back), z + .10 * Math.max(0, lift) * .4 + .20 * back);
      grip.position.x += .0016 * nod; grip.position.y += .0011 * breath + .0003 * quiver - .012 * shoulder.x - .004 * strain; grip.position.z += .012 * strain - .016 * shoulder.x; back1.copy(grip.quaternion).invert();
      dir.copy(FWD).applyQuaternion(grip.quaternion); uUp.value.set(0, 1, 0).applyQuaternion(grip.quaternion);
      // the tip lags behind quick moves, then springs
      at.copy(dir).multiplyScalar(REACH).add(grip.position); if (fresh) last.copy(at); for (let k = 0, h = dt / 3; k < 3; k++) { P.lerpVectors(last, at, (k + 1) / 3); lagV.addScaledVector(lag, -h * 260).multiplyScalar(Math.exp(-h * 9)); lag.addScaledVector(lagV, h); }
      lag.addScaledVector(n.subVectors(last, at), .55); lag.addScaledVector(dir, -lag.dot(dir)); const far2 = lag.length(); if (far2 > .8) lag.multiplyScalar(.8 / far2); last.copy(at);
      // the pull of the line
      rig.scale.set(f, f, 1); rig.updateMatrix(); camera.updateWorldMatrix(true, false); world.copy(camera.matrixWorld).multiply(rig.matrix);
      inverse.copy(camera.matrixWorld).invert(); to.copy(s.target || tip).applyMatrix4(inverse); to.x /= f; to.y /= f; to.sub(at).normalize();
      const open = Math.acos(clamp(to.dot(dir), -1, 1)); n.copy(to).addScaledVector(dir, -to.dot(dir)); if (n.lengthSq() > 1e-8) n.normalize(); else n.set(0, -1, 0);
      side.copy(n).multiplyScalar(Math.min(open * .92, 1.75) * bend ** .8); side.y -= .035 * (1 - swing); side.addScaledVector(lag, 1.25); 
      // the rod is alive under load: tail beats, and shakes of the head; and a lure winding makes the tip tremble
      if (bend > .015 && !fresh) { const beat = .020 * smooth(.15, .5, bend) * Math.sin(now * 17 + Math.sin(now * 2.3) * 2) + .10 * nod * (.35 + bend) + .0035 * smooth(.02, .06, bend) * (1 - smooth(.12, .3, bend)) * Math.sin(now * 74); side.addScaledVector(n, beat * .8); T.crossVectors(dir, n); side.addScaledVector(T, beat); }
      const most = side.length(); if (most > 1e-5) n.copy(side).divideScalar(most); n.addScaledVector(dir, -n.dot(dir)).normalize();
      const C = uCurve.value, L = REACH - START; P.copy(dir).multiplyScalar(START).add(grip.position); C[0].copy(P); const curl = lerp(2.5, 1.65, smooth(.1, 1.1, most));      // a light load bends only the tip, a heavy one the whole rod
      for (let i = 1; i <= N + 1; i++) { const a = Math.min(most, 1.9) * ((i - .5) / N) ** curl; T.copy(dir).multiplyScalar(Math.cos(a)).addScaledVector(n, Math.sin(a)); P.addScaledVector(T, L / N); C[i].copy(P); }
      // the reel turns; the left hand keeps hold of the knob, and lets go for a cast
      const turn = s.crank || 0; crank.rotation.x = -turn; rotor.rotation.z = turn * 5.2 % (Math.PI * 2) + .9; spun += dt * (s.giving ? (s.giving === true ? 1 : s.giving) * (15 + 6 * Math.sin(now * 9)) : 0); spool.position.set(0, SPOOL_Y, .0035 * Math.sin(turn * .83)); spool.rotation.z = -spun; leftAway += ((swing > .04 ? 1 : 0) - leftAway) * ease(swing > .04 ? 14 : 5);
      const cy = Math.cos(turn), sy = Math.sin(turn); left.position.set(KNOB_X, AXLE.y + ARM * cy - .20 * leftAway, AXLE.z - ARM * sy + .10 * leftAway); left.rotation.set(-.13 * Math.sin(turn + .6), .035 * sy, .07 * cy); left.visible = leftAway < .97;
      forearm(left, n.set(KNOB_X - .010 * bend, AXLE.y + ARM * cy * .22 - .20 * leftAway + .0015 * breath, AXLE.z - ARM * sy * .34 + .10 * leftAway), .5 * (1 - back)); forearm(right, n.set(.006 * strain, -.008 * strain - .02 * shoulder.x + .0012 * breath, 0), .5 * (1 - back));
      grip.updateMatrix();
      // line: up from the roller through every ring, then away
      const pts = line.points, ring = (t, drop, out) => { const k = t * N, i = Math.min(N - 1, Math.floor(k)); T.subVectors(C[i + 1], C[i]).normalize(); side.crossVectors(T, uUp.value).normalize(); n.crossVectors(side, T); out.lerpVectors(C[i], C[i + 1], k - i).addScaledVector(n, -drop); };
      const spin = rotor.rotation.z; pts[0].set(.027 * Math.cos(spin) - .002 * Math.sin(spin), SPOOL_Y + .027 * Math.sin(spin), -.068).applyMatrix4(grip.matrix); GUIDES.forEach(([t, r], i) => ring(t, blank(t) + r * 1.75, pts[i + 2])); pts[1].lerpVectors(pts[0], pts[2], .5); ring(1, .002, pts[FRONT - 1]);
      for (const p of pts) p.applyMatrix4(world); tip.copy(pts[FRONT - 1]); line.update(dt, s.target || tip, clamp(s.slack || 0), bend, fresh);
      SHAPES.forEach(([a, b, r, on], i) => { const seen = on !== left || left.visible; if (on === left) { left.updateMatrix(); P.copy(a).applyMatrix4(left.matrix); T.copy(b).applyMatrix4(left.matrix); } else { P.copy(a); T.copy(b); }
        P.applyMatrix4(grip.matrix).applyMatrix4(rig.matrix); T.applyMatrix4(grip.matrix).applyMatrix4(rig.matrix); caps.uCapA.value[i].set(P.x, P.y, seen ? P.z : 9, r * f); caps.uCapB.value[i].set(T.x, T.y, seen ? T.z : 9.1, 0); });
      fresh = false;
    },
    setVisible(b) { rig.visible = b; line.setVisible(b); if (!b) fresh = true; },
    lineColor: line.color,
    dispose() { camera.remove(rig); line.dispose(); rig.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); },
  };
}
