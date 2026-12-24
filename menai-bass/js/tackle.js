// The rod, reel, line and hands in front of the camera. The rod bends in its shader along a curve worked out here once a frame.
import * as THREE from '../lib/three.module.min.js';
import { murk, shared } from './murk.js';
import { clamp, lerp, mulberry, smooth } from './strait.js';
import { cushion, extend, lathe, noise, Parts, partsMaterial, place, tube, V } from './modelkit.js';
import { createHand } from './hands.js';

const START = .105, REACH = 2.02, N = 24;     // the blank runs from START to REACH in front of the reel's foot; bent as N straight bits
const BUTT_R = .0058, TIP_R = .00085, blank = t => lerp(BUTT_R, TIP_R, t ** .82);
const GUIDES = [[.20, .0120], [.36, .0086], [.50, .0062], [.62, .0046], [.72, .0036], [.81, .0030], [.89, .0027], [.95, .0025]];   // how far along, ring size
const SPOOL_Y = -.069, AXLE = V(-.020, SPOOL_Y - .001, .010), ARM = .047, KNOB_X = -.054;   // the reel: its spindle's height, the handle's axle, its throw
const ALLOY = { color: 0x8d9398, rough: .26, metal: 1 }, BLACK = { color: 0x17191b, rough: .32, metal: .75 }, GUN = { color: 0x34393d, rough: .24, metal: .95 }, BRONZE = { color: 0x9a6b35, rough: .22, metal: 1 }, EVA = { color: 0x1b1d1e, rough: .92 };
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
  const cork = (x, y, z) => { const a = Math.atan2(x, z), g = n(a * 5 + 30, y * 900) + n2(a * 11 + 60, y * 1900) * .8, dark = n2(a * 7 + 20, y * 1300) > .74 ? .5 : 1, grime = lerp(1, .74, smooth(.1, .02, y - .05) * .6 + .3 * Math.max(0, n(a * 2 + 9, y * 60))); const c = new THREE.Color(.60, .385, .20).multiplyScalar((.88 + g * .09) * dark * grime); return c; };
  // split: a short cork, bare blank, and a cork and foam butt
  const grips = (a, b, r0, r1) => { const prof = [[.0062, a - .002], [r0 - .0015, a - .0015], [r0, a]]; for (let i = 0; i <= 26; i++) { const t = i / 26; prof.push([lerp(r0, r1, smooth(0, 1, t)) - .0006 * Math.sin(t * 3.14), lerp(a, b, t)]); } prof.push([r1 - .001, b + .0015], [.0062, b + .002]); return lathe(prof, 28); };
  p.add(grips(.0640, .108, .0125, .0098), { color: cork, rough: .82 }, place(0, 0, 0, ...along)); p.add(grips(.190, .222, .0095, .0122), { color: cork, rough: .82 }, place(0, 0, 0, ...along));
  p.add(lathe([[.0068, .10], [.0068, .195]], 14), { color: 0x14171a, rough: .2, metal: .3 }, place(0, 0, 0, ...along)); for (const [a, b] of [[.110, .114], [.184, .188]]) p.add(lathe([[.0068, a - .0005], [.0078, a], [.0078, b], [.0068, b + .0005]], 20), BRONZE, place(0, 0, 0, ...along));
  p.add(lathe([[.0118, .2235], [.0128, .225], [.0128, .238], [.0110, .243], [0, .244]], 24), EVA, place(0, 0, 0, ...along));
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
  // spool: lipped and drilled, with braid wound on it
  const s = (pts, look, seg = 40) => p.add(lathe(pts, seg), look, place(0, SPOOL_Y, 0, ...along)), braid = [[.0165, -.0605]]; for (let i = 0; i <= 26; i++) braid.push([.0208 + .00022 * (i % 2) + .0004 * Math.sin(i * .5), lerp(-.0600, -.0425, i / 26)]); braid.push([.0165, -.0420]);
  s([[.0165, -.0660], [.0226, -.0655], [.0234, -.0640], [.0230, -.0622], [.0195, -.0605]], ALLOY); s([[.0238, -.0648], [.0239, -.0640], [.0236, -.0632]], BRONZE); s(braid, { color: (x, y) => new THREE.Color(0x7c8a4a).multiplyScalar(.75 + .35 * (Math.floor(y * 3000) & 1)), rough: .5 }, 40);
  s([[.0200, -.0420], [.0228, -.0412], [.0228, -.0290], [.0205, -.0285]], ALLOY); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.add(lathe([[.0024, 0], [.0024, .0001], [0, .0001]], 12), { color: 0x050607, rough: .9 }, place(Math.cos(a) * .0228, SPOOL_Y + Math.sin(a) * .0228, -.0355, 0, 0, a - Math.PI / 2)); }
  s([[0, -.0770], [.0060, -.0768], [.0098, -.0755], [.0104, -.0735], [.0104, -.0695], [.0150, -.0675], [.0168, -.0658]], BLACK); s([[.0104, -.0728], [.0109, -.0722], [.0109, -.0712], [.0104, -.0706]], BRONZE); p.add(cushion(.017, .0036, .006, .0016, 3), ALLOY, place(0, SPOOL_Y, -.0768));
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

const FRONT = GUIDES.length + 3, FAR = 30;    // points of line from the reel to the tip, then from the tip to the lure
function buildLine() {
  const n = FRONT + FAR, a = new Float32Array(n * 4), idx = []; for (let i = 0; i < n; i++) { a.set([i, -1, i, 1], i * 4); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('aAt', new THREE.BufferAttribute(a, 2)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uPts: { value: Array.from({ length: FRONT }, () => V()) }, uTo: { value: V() }, uSag: { value: 0 }, uView: { value: new THREE.Vector3(800, 400, 1) }, uColor: { value: new THREE.Color(.80, .84, .70) }, uSunCol: shared.uSunCol },
    vertexShader: `attribute vec2 aAt; uniform vec3 uPts[${FRONT}]; uniform vec3 uTo, uView; uniform float uSag; varying float vSide; varying float vFade; varying float vFar;
      vec3 spot(float i) { if (i < ${FRONT}. - .5) return uPts[int(i)];
        float t = clamp((i - ${FRONT - 1}.) / ${FAR}., 0., 1.); t = 1. - pow(1. - t, 1.35); vec3 a = uPts[${FRONT - 1}], p = mix(a, uTo, t);
        float straight = p.y; p.y -= uSag * 4. * t * (1. - t); p.y = max(p.y, min(straight, .006)); return p; }
      void main() { vec3 p = spot(aAt.x); vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.);
        vec4 a = projectionMatrix * viewMatrix * vec4(spot(max(aAt.x - 1., 0.)), 1.), b = projectionMatrix * viewMatrix * vec4(spot(aAt.x + 1.), 1.);
        vec2 d = (b.xy / max(b.w, .01) - a.xy / max(a.w, .01)) * uView.xy; d = length(d) < 1e-5 ? vec2(0., 1.) : normalize(d);
        float wide = 1.2 + 1. / uView.z; vFar = c.w; vSide = aAt.y; vFade = wide / 1.2;
        c.xy += vec2(-d.y, d.x) * aAt.y * wide / uView.xy * c.w; gl_Position = c; }`,
    fragmentShader: `uniform vec3 uColor, uSunCol; varying float vSide; varying float vFade; varying float vFar;
      void main() { float a = 1. - smoothstep(2. - vFade - .25, 1., abs(vSide)); vec3 lit = uColor * (.30 + .55 * uSunCol); gl_FragColor = vec4(lit, a * mix(.9, .62, smoothstep(3., 30., vFar)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(g, mat), size = new THREE.Vector2(); m.frustumCulled = false; m.renderOrder = 5;
  m.onBeforeRender = r => { r.getSize(size); mat.uniforms.uView.value.set(size.x, size.y, r.getPixelRatio()); mat.uniformsNeedUpdate = true; };
  return m;
}

export function createTackle({ scene, camera }) {
  const rig = new THREE.Group(), grip = new THREE.Group(), uCurve = { value: Array.from({ length: N + 2 }, () => V()) }, uUp = { value: V(0, 1, 0) };
  const metal = partsMaterial(), rodMat = partsMaterial({ clearcoat: .9 }, { uniforms: { uCurve, uUp }, head: `uniform vec3 uCurve[${N + 2}]; uniform vec3 uUp;`, vertex: `{
    float t = clamp(-position.z / ${(REACH - START).toFixed(4)}, 0., 1.) * ${N}., i = min(floor(t), ${N - 1}.), f = t - i; int k = int(i);
    vec3 a = uCurve[k], b = uCurve[k + 1], T0 = normalize(b - uCurve[max(k - 1, 0)]), T1 = normalize(uCurve[k + 2] - a), T = normalize(mix(T0, T1, f)), S = normalize(cross(T, uUp)), U = cross(S, T);
    transformed = mix(a, b, f) + S * position.x + U * position.y; vNormal = normalize(normalMatrix * (S * objectNormal.x + U * objectNormal.y - T * objectNormal.z)); }` });
  const put = (geo, mat, to) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; to.add(m); return m; };
  put(buildRod(), rodMat, rig); put(buildGrip(), metal, grip); const rotor = put(buildRotor(), metal, grip), crank = put(buildCrank(), metal, grip), right = createHand('right'), left = createHand('left'), line = buildLine();
  rotor.position.set(0, SPOOL_Y, 0); crank.position.copy(AXLE); grip.add(right, left); rig.add(grip); camera.add(rig); scene.add(line);
  for (const g of [rig, line]) g.traverse(m => { m.layers.set(1); m.frustumCulled = false; });

  const tip = V(), lag = V(), lagV = V(), last = V(), dir = V(), to = V(), n = V(), side = V(), T = V(), P = V(), at = V(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), FWD = V(0, 0, -1), world = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  let swing = 0, lift = 0, lean = 0, bend = 0, fresh = true, leftAway = 0, twist = 0;
  return {
    tip,
    update(dt, s) {
      dt = Math.min(dt, .1); const ease = k => fresh ? 1 : 1 - Math.exp(-dt * k), f = s.fovScale || 1, aspect = s.aspect || camera.aspect, base = Math.tan(camera.fov * Math.PI / 360) / f;
      swing += (clamp(s.swing || 0) - swing) * ease(26); lift += (clamp(s.lift || 0, -1, 1) - lift) * ease(12); lean += (clamp(s.lean || 0, -1, 1) - lean) * ease(9); bend += (clamp(s.bend || 0) - bend) * ease(14);
      // where the reel's foot sits and where the tip points, as fractions of the screen, so it looks alike on every shape of screen
      const wide = base * aspect, tall = smooth(1.1, .55, aspect), z = -lerp(.47, .56, tall), hx = clamp(lerp(.40, .30, tall) * wide * -z, .055, .23), hy = -lerp(.52, .50, tall) * base * -z;
      const far = -z + REACH, tx = lerp(.10, .13, tall) * wide * far, ty = -.13 * base * far;
      dir.set(tx - hx, ty - hy, -REACH).normalize(); const yaw = Math.atan2(-dir.x, -dir.z), pitch = Math.asin(dir.y), back = smooth(0, 1, swing);
      e.set(pitch + .50 * lift + 2.15 * swing, yaw - .55 * lean - .22 * Math.sin(swing * Math.PI), -.10 * lean - .12 * swing); grip.quaternion.setFromEuler(e);
      grip.position.set(hx + .05 * lean * (1 - tall * .5) + .03 * back, hy + .05 * lift + .13 * back * (1 - .35 * back), z + .10 * Math.max(0, lift) * .4 + .20 * back);
      dir.copy(FWD).applyQuaternion(grip.quaternion); uUp.value.set(0, 1, 0).applyQuaternion(grip.quaternion);
      // the tip lags behind quick moves, then springs
      at.copy(dir).multiplyScalar(REACH).add(grip.position); if (fresh) last.copy(at); for (let k = 0, h = dt / 3; k < 3; k++) { P.lerpVectors(last, at, (k + 1) / 3); lagV.addScaledVector(lag, -h * 260).multiplyScalar(Math.exp(-h * 9)); lag.addScaledVector(lagV, h); }
      lag.addScaledVector(n.subVectors(last, at), .55); lag.addScaledVector(dir, -lag.dot(dir)); const far2 = lag.length(); if (far2 > .8) lag.multiplyScalar(.8 / far2); last.copy(at);
      // the pull of the line
      rig.scale.set(f, f, 1); rig.updateMatrix(); camera.updateWorldMatrix(true, false); world.copy(camera.matrixWorld).multiply(rig.matrix);
      inverse.copy(camera.matrixWorld).invert(); to.copy(s.target || tip).applyMatrix4(inverse); to.x /= f; to.y /= f; to.sub(at).normalize();
      const open = Math.acos(clamp(to.dot(dir), -1, 1)); n.copy(to).addScaledVector(dir, -to.dot(dir)); if (n.lengthSq() > 1e-8) n.normalize(); else n.set(0, -1, 0);
      side.copy(n).multiplyScalar(Math.min(open * .92, 1.75) * bend ** .8); side.y -= .035 * (1 - swing); side.addScaledVector(lag, 1.25); const most = side.length(); if (most > 1e-5) n.copy(side).divideScalar(most); n.addScaledVector(dir, -n.dot(dir)).normalize();
      const C = uCurve.value, L = REACH - START; P.copy(dir).multiplyScalar(START).add(grip.position); C[0].copy(P);
      for (let i = 1; i <= N + 1; i++) { const a = Math.min(most, 1.9) * ((i - .5) / N) ** 1.9; T.copy(dir).multiplyScalar(Math.cos(a)).addScaledVector(n, Math.sin(a)); P.addScaledVector(T, L / N); C[i].copy(P); }
      // the reel turns; the left hand keeps hold of the knob, and lets go for a cast
      const turn = s.crank || 0; crank.rotation.x = -turn; rotor.rotation.z = turn * 5.2 % (Math.PI * 2) + .9; leftAway += ((swing > .04 ? 1 : 0) - leftAway) * ease(swing > .04 ? 14 : 5);
      left.position.set(KNOB_X, AXLE.y + ARM * Math.cos(turn) - .20 * leftAway, AXLE.z - ARM * Math.sin(turn) + .10 * leftAway); left.rotation.set(-.10 * Math.sin(turn + .6), 0, .06 * Math.cos(turn)); left.visible = leftAway < .97;
      grip.updateMatrix();
      // line: up from the roller through every ring, then away
      const pts = line.material.uniforms.uPts.value, ring = (t, drop, out) => { const k = t * N, i = Math.min(N - 1, Math.floor(k)); T.subVectors(C[i + 1], C[i]).normalize(); side.crossVectors(T, uUp.value).normalize(); n.crossVectors(side, T); out.lerpVectors(C[i], C[i + 1], k - i).addScaledVector(n, -drop); };
      const spin = rotor.rotation.z; pts[0].set(.027 * Math.cos(spin) - .002 * Math.sin(spin), SPOOL_Y + .027 * Math.sin(spin), -.068).applyMatrix4(grip.matrix); GUIDES.forEach(([t, r], i) => ring(t, blank(t) + r * 1.75, pts[i + 2])); pts[1].lerpVectors(pts[0], pts[2], .5); ring(1, .002, pts[FRONT - 1]);
      for (const p of pts) p.applyMatrix4(world); tip.copy(pts[FRONT - 1]); const far3 = s.target ? tip.distanceTo(s.target) : 0; line.material.uniforms.uTo.value.copy(s.target || tip); line.material.uniforms.uSag.value = clamp(s.slack || 0) * (.12 + far3 * .16);
      fresh = false;
    },
    setVisible(b) { rig.visible = line.visible = b; if (!b) fresh = true; },
    lineColor: line.material.uniforms.uColor.value,
    dispose() { camera.remove(rig); scene.remove(line); for (const g of [rig, line]) g.traverse(m => m.geometry?.dispose()); metal.dispose(); rodMat.dispose(); line.material.dispose(); },
  };
}
