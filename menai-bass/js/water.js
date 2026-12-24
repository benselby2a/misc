// The sea: a flat sheet whose slopes, seams, boils and foam move with the tide. What it reflects is drawn first, from below, at a lower
// resolution (things on layer 0 only, no sky); the sky's part comes from the baked dome. Rings and flying drops too.
import * as THREE from '../lib/three.module.min.js';
import { air, AIR, NOISE, bake, shared } from './air.js';
import { DOME } from './sky.js';
import { BRIDGE, ROCKS, current, lee, shore } from './strait.js';

const RINGS = 14, DROPS = 260, MAP = { x0: -128, x1: 128, z0: -8, z1: 160, w: 640, h: 420 };

// slopes in rg, height in b, froth in a. Many small waves of whole numbers of lengths across the tile, bent by noise
const WAVES = `${NOISE}
vec3 field(vec2 q) { vec2 b = q + (vec2(tfbm(q * 5., 5.), tfbm(q * 5. + 31., 5.)) - .5) * .075; vec3 s = vec3(0.);
  for (int i = 0; i < 54; i++) { vec2 h = h22(vec2(float(i) * 3.7 + 1., 8.3)); float m = 3. + float(i) * .66, a = (h.x - .5) * 4.4 + .5;
    vec2 k = floor(vec2(cos(a), sin(a)) * m + .5); float l = max(length(k), 1.), f = dot(k, b) * 6.2831853 + h.y * 6.28, A = pow(l, -1.25);
    float c = sin(f); s.z += A * (1. - pow(abs(c), .8) * 2.) * .5 + A * c * .5; } return s; }
void main() { float e = 1. / 512.; float h = field(v).z, hx = field(v + vec2(e, 0.)).z, hy = field(v + vec2(0., e)).z;
  vec3 a = cells(v * 9. + (tfbm(v * 8., 8.) - .5) * 1.6, 9.), b = cells(v * 26. + (tfbm(v * 16., 16.) - .5) * 2., 26.);
  float froth = (1. - smoothstep(.0, .22, a.y - a.x)) * .65 + (1. - smoothstep(.0, .3, b.y - b.x)) * .6; froth *= .35 + 1.1 * tfbm(v * 6. + 9., 6.);
  gl_FragColor = vec4(clamp(vec2(hx - h, hy - h) / e * .012 + .5, 0., 1.), h * .25 + .5, froth); }`;
// boils: water welling up in smooth round lenses with a rim. Slope in rg, smoothness in b, the scum line at the rim in a
const BOILS = `${NOISE}
void main() { vec2 p = v * 5. + (vec2(tfbm(v * 10., 10.), tfbm(v * 10. + 5., 10.)) - .5) * .9, i = floor(p), f = fract(p); vec4 r = vec4(0.);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(x, y), h = h22(mod(i + o, 5.)), d = o + h - f; float R = .22 + .34 * h.x, l = length(d) + 1e-4, q = l / R;
    float rim = exp(-pow((q - 1.) * 5., 2.)), in1 = 1. - smoothstep(.55, 1., q); float a = atan(d.y, d.x), sp = sin(a * 2. + log(l) * 5. + h.y * 6.);
    r.xy += -d / l * rim * sign(q - 1. + .001) * .8 + vec2(-d.y, d.x) / l * in1 * sp * .22; r.z = max(r.z, in1); r.w = max(r.w, rim * (.5 + .5 * sin(a + h.y * 9.)) + in1 * .35 * smoothstep(.75, 1., sp)); }
  gl_FragColor = vec4(r.xy * .4 + .5, r.zw); }`;

const VERT = `varying vec3 vP; varying vec4 vR; uniform mat4 uTex;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vR = uTex * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `varying vec3 vP; varying vec4 vR;
uniform sampler2D tWave, tBoil, tMap, tRefl, tSky; uniform vec3 uSun, uSunCol, uFoam, uMurk; uniform float uTime, uTide, uPower, uK, uChop; uniform vec4 uRing[${RINGS}]; uniform int uRings;
${AIR} ${DOME} ${NOISE}
vec3 finish(vec3 c) {
#ifdef TONE_MAPPING
  c = toneMapping(c);
#endif
  return linearToOutputTexel(vec4(c, 1.)).rgb; }
float ph1, ph2, wgt; vec2 mv1, mv2;
vec4 fl(sampler2D t, vec2 q, float s, vec2 wind) { vec2 g = wind * uTime;                 // a pattern carried by the tide: two copies, each fading out as it wears thin
  return mix(texture2D(t, (q - mv1 - g) * s + ph1), texture2D(t, (q - mv2 - g) * s + ph2 + .37), wgt); }
void main() {
  vec3 V = cameraPosition - vP; float L = length(V); V /= L; vec2 p = vP.xz;
  vec2 muv = vec2((p.x - ${MAP.x0}.) / ${MAP.x1 - MAP.x0}., (p.y - (${MAP.z0}.)) / ${MAP.z1 - MAP.z0}.);
  vec2 e = min(muv, 1. - muv); float in1 = smoothstep(0., .03, e.x);
  vec4 m = texture2D(tMap, clamp(muv, .001, .999)); m = mix(vec4(12., 0., 20., uTide * .8), m, in1);
  float sh = m.r, lee = m.g, rock = m.b, sp = m.a, aS = abs(sp);
  float T = 7., c = uTime / T + .35 * tn(p * .06, 512.); ph1 = floor(c) * .618; ph2 = floor(c + .5) * .618; float f1 = fract(c), f2 = fract(c + .5);
  wgt = abs(f1 - .5) * 2.; mv1 = vec2(sp, 0.) * (f1 - .5) * T; mv2 = vec2(sp, 0.) * (f2 - .5) * T;
  // calmer and rougher water: long cat's paws, the lee of rocks, sheltered shallows
  float paws = tn(vec2(p.x * .022 - uTime * .02, p.y * .055 + uTime * .013), 512.) * .65 + tn(vec2(p.x * .07 - uTime * .05, p.y * .19), 512.) * .35;
  float ruff = uChop * mix(.34, 1.25, smoothstep(.32, .68, paws)) * mix(.45, 1., smoothstep(.3, 6., sh)) * (1. - .45 * lee) * (.75 + .4 * aS);
  vec4 w1 = fl(tWave, p, .115, vec2(.10, -.16)), w2 = fl(tWave, p.yx + 3., .41, vec2(-.12, .17));
#if Q > 0
  vec4 w3 = fl(tWave, p * mat2(.8, .6, -.6, .8), 1.37, vec2(.16, .08));
#else
  vec4 w3 = texture2D(tWave, p * 1.37 - uTime * .15);
#endif
  float near = exp(-L * .09);
  vec2 s = ((w1.xy - .5) * .30 + (w2.yx - .5) * .34 + (w3.xy - .5) * mix(.08, .32, near)) * ruff;
  // boils and the seams between fast water and slack
  float turb = smoothstep(.12, .6, aS) * smoothstep(.45, .62, tn(p * vec2(.05, .08) + 7., 512.)) ; turb = clamp(turb + smoothstep(.04, .3, lee) * (1. - smoothstep(.5, .95, lee)) * abs(uTide) * 1.3, 0., 1.) * smoothstep(1., 5., sh);
  vec4 bo = fl(tBoil, p, .062, vec2(0.)); s *= 1. - .75 * bo.z * turb; s += (bo.xy - .5) * .26 * turb;
  // rings
  for (int i = 0; i < ${RINGS}; i++) { if (i >= uRings) break; vec4 r = uRing[i]; vec2 d = p - r.xy; float a = uTime - r.z, l = length(d) + .001, fr = a * .85;
    if (l > fr + .8) continue; float env = exp(-pow((l - fr * .72) / (.12 + fr * .24), 2.)) * r.w * exp(-a * .55) / (1. + fr * .35); s += d / l * cos((l - fr) * (15. - min(a, 4.) * 1.8)) * env * .55; }
  // foam: along the shore, round rocks, scum in the seams, flecks on the tide
  float froth = fl(tWave, p, .23, vec2(0.)).a, fine = fl(tWave, p.yx, .71, vec2(0.)).a, streak = fl(tWave, p * vec2(.22, 1.), .16, vec2(0.)).a;
  float lap = .22 + .20 * sin(uTime * .8 + p.x * .55 + tn(p * .5, 512.) * 5.) + .10 * sin(uTime * 1.33 + p.x * 1.7), wash = min(sh, rock + .1);
  float fo = (1. - smoothstep(0., max(lap, .06), wash)) * (.12 + fine) * .75;
  fo += (1. - smoothstep(.1, 1.1 + lap, wash)) * smoothstep(.25, .8, froth * .7 + fine * .5) * .4;
  float rock2 = texture2D(tMap, clamp(muv + vec2(${(.6 / (MAP.x1 - MAP.x0)).toFixed(5)}, 0.), .001, .999)).b, meet = clamp((rock - rock2) * sign(uTide) / .5, 0., 1.) * exp(-max(rock, 0.) * 1.5) * smoothstep(.1, .8, abs(uTide));
  fo += meet * smoothstep(.12, .75, froth * .6 + fine * .6 + .12 * sin(uTime * 1.7 + p.y * 3.)) * 1.1; s.x -= sign(uTide) * meet * .16;
  float seam = smoothstep(.02, .14, lee) * (1. - smoothstep(.2, .5, lee)); fo += seam * abs(uTide) * smoothstep(.30, .8, streak * .8 + froth * .4) * .55;
  fo += smoothstep(.55, 1., lee) * abs(uTide) * smoothstep(.45, .9, froth) * .35;
  fo += turb * bo.a * smoothstep(.2, .7, fine + froth * .4) * .35 * aS;
  float lanes = smoothstep(.62, .78, tn(vec2(p.x * .012 - uTime * uTide * .01, p.y * .16), 512.)); fo += lanes * smoothstep(.15, .7, aS) * smoothstep(.55, 1., streak * .6 + fine * .6) * .32;
  fo = clamp(fo, 0., 1.) * mix(1., .22, smoothstep(25., 110., L));

  vec3 N = normalize(vec3(-s.x, 1., -s.y)); float rough = mix(.018, .085, smoothstep(3., 80., L)) * (.35 + .75 * ruff);
  float nv = max(dot(N, V), .015), F = .02 + .98 * pow(1. - nv, 5. * exp(-2.69 * rough)) / (1. + 22.7 * pow(rough, 1.5));
  vec3 R = reflect(-V, N); R.y = abs(R.y) + rough * .8; R = normalize(R);
  vec3 sky = textureLod(tSky, domeUv(R), 1.5 + rough * 22.).rgb;
  vec2 fw = -normalize(V.xz), sd = vec2(-fw.y, fw.x), nx = -s * mix(.62, 1., near); vec2 ruv = vR.xy / vR.w; float up = -dot(nx, fw), side = dot(nx, sd);
  up = clamp(up, -.16, .2); ruv += vec2(side * .35, up * .8 + rough * .35) * uK;
  float jit = (w3.b - .5) * .8; vec4 rf = vec4(0.); float sm = rough * uK * 1.5;
#if Q > 0
  for (int i = 0; i < 5; i++) { float o = (float(i) + jit) / 2.5 - .5; rf += textureLod(tRefl, clamp(ruv + vec2(0., o * sm), .002, .998), 1. + rough * 16.); } rf *= .2;
#else
  for (int i = 0; i < 3; i++) { float o = (float(i) + jit) / 1.5 - .5; rf += textureLod(tRefl, clamp(ruv + vec2(0., o * sm), .002, .998), 1. + rough * 14.); } rf /= 3.;
#endif
  rf *= 1. - smoothstep(.93, 1., ruv.y); vec3 refl = sky * (1. - clamp(rf.a, 0., 1.)) + rf.rgb;
  // the sun: how many of the little faces too small to see are turned just so
  vec3 H = normalize(V + uSun); vec2 hs = -H.xz / H.y; float s2 = rough * rough * 1.1 + .00025; vec2 q = (hs - s * 1.35);
  float P = exp(-dot(q, q) / (2. * s2)) / (6.283 * s2), fh = .02 + .98 * pow(1. - max(dot(H, V), 0.), 5.);
  vec3 glit = uSunCol * uPower * min(P * fh / (4. * max(V.y, .09) * pow(H.y, 4.)) * .32, 9.) * (1. - smoothstep(.15, .9, rf.a));
  float a = clamp(max(F, fo * .92), 0., 1.); vec3 C = refl * F * (1. - fo) + glit + uFoam * fo * (.75 + .5 * froth);
  // light scattered back out of the tops of the waves
  C += uSunCol * uMurk * .35 * smoothstep(-.02, .12, up) * near;
  // blended after tone mapping, so work out what this pixel should look like over deep water and hand over the difference
  vec3 deep = finish(hazed(uMurk, vP, cameraPosition, uSun)), all = finish(hazed(C + (1. - a) * uMurk, vP, cameraPosition, uSun)), own = finish(hazed(C, vP, cameraPosition, uSun));
  float k = clamp(1. - dot(all - own, vec3(1.)) / max(dot(deep, vec3(1.)), .02), a, 1.);
  gl_FragColor = vec4(max(all - (1. - k) * deep, 0.), k);
}`;

export function createWater(renderer, scene, sky) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const wave = bake(renderer, 512, 512, WAVES, {}, { mips: true, aniso }), boil = bake(renderer, 512, 512, BOILS, {}, { mips: true, aniso });
  // what the shader needs to know of the strait: metres to the shore, shelter, metres to a rock, speed
  const { w, h } = MAP, H = THREE.DataUtils.toHalfFloat, data = new Uint16Array(w * h * 4), up = ROCKS.filter(r => r.h > 0);
  const at = (i, j) => [MAP.x0 + (i + .5) / w * (MAP.x1 - MAP.x0), MAP.z0 + (j + .5) / h * (MAP.z1 - MAP.z0)];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const [x, z] = at(i, j), k = (j * w + i) * 4; let d = 20;
    if (z < 48) { for (const r of up) d = Math.min(d, Math.hypot(x - r.x, z - r.z) - r.r * .92);
      d = Math.min(d, Math.hypot(Math.max(Math.abs(x - BRIDGE.x) - BRIDGE.pier.hx, 0), Math.max(Math.abs(z - BRIDGE.near) - BRIDGE.pier.hz, 0))); }
    data[k] = H(Math.max(-4, Math.min(14, shore(x, z)))); data[k + 2] = H(d); }
  const map = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType); map.magFilter = map.minFilter = THREE.LinearFilter;
  let rt = null, scale = .5; const rings = Array.from({ length: RINGS }, () => new THREE.Vector4()), old = [];
  const U = { tWave: { value: wave.texture }, tBoil: { value: boil.texture }, tMap: { value: map }, tRefl: { value: null }, tSky: sky.texture, uTex: { value: new THREE.Matrix4() }, uFoam: { value: new THREE.Color() },
    uTide: { value: 0 }, uPower: { value: 3 }, uK: { value: 1 }, uChop: { value: 1 }, uRing: { value: rings }, uRings: { value: 0 }, uTime: shared.uTime, uSun: shared.uSun, uSunCol: shared.uSunCol, uMurk: shared.uMurk, ...air };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, defines: { Q: 2 }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const geo = new THREE.PlaneGeometry(3000, 260, 24, 8).rotateX(-Math.PI / 2).translate(0, 0, 100), mesh = new THREE.Mesh(geo, mat);
  mesh.layers.set(1); mesh.renderOrder = 10; mesh.frustumCulled = false; scene.add(mesh);

  // the view from under the water
  const eye = new THREE.PerspectiveCamera(), pos = new THREE.Vector3(), to = new THREE.Vector3(), rot = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), size = new THREE.Vector2(), col = new THREE.Color();
  function reflect(camera) {
    camera.updateMatrixWorld(); renderer.getDrawingBufferSize(size);
    const W = Math.max(64, Math.round(size.x * scale)), Ht = Math.max(64, Math.round(size.y * scale));
    if (!rt) { rt = new THREE.WebGLRenderTarget(W, Ht, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.tRefl.value = rt.texture; } else if (rt.width !== W || rt.height !== Ht) rt.setSize(W, Ht);
    pos.setFromMatrixPosition(camera.matrixWorld); rot.extractRotation(camera.matrixWorld); to.set(0, 0, -1).applyMatrix4(rot).add(pos); eye.up.set(0, 1, 0).applyMatrix4(rot); eye.up.y *= -1;
    // a mirror turns left and right about: the picture is taken with the mirrored view and looked up by where each point falls in it
    eye.up.multiplyScalar(-1); eye.position.set(pos.x, -pos.y, pos.z); eye.lookAt(to.x, -to.y, to.z); eye.far = camera.far; eye.near = camera.near; eye.updateMatrixWorld(); eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrix.elements[0] *= .9; eye.projectionMatrix.elements[5] *= .76; U.uK.value = eye.projectionMatrix.elements[5];   // a little wider than the view: waves look past its edges
    U.uTex.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(to.set(0, 1, 0), pos.set(0, -.03, 0)).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const P = eye.projectionMatrix.elements; q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); clip.multiplyScalar(2 / clip.dot(q));
    P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1; P[14] = clip.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); eye.layers.set(0);
    const before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), auto = renderer.autoClear, back = scene.background; renderer.getClearColor(col); scene.background = null;
    renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.render(scene, eye); renderer.setRenderTarget(before); renderer.setClearColor(col, alpha); renderer.autoClear = auto; scene.background = back;
  }

  // drops thrown up: they work out their own flight
  const dp = new Float32Array(DROPS * 3), dv = new Float32Array(DROPS * 3), ds = new Float32Array(DROPS * 2).fill(-99), dg = new THREE.BufferGeometry(); let next = 0, last = -99;
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('vel', new THREE.BufferAttribute(dv, 3)); dg.setAttribute('born', new THREE.BufferAttribute(ds, 2));
  const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: shared.uTime, uFoam: U.uFoam, uPx: { value: 400 } },
    vertexShader: `attribute vec3 vel; attribute vec2 born; uniform float uTime, uPx; varying float a; void main() { float t = uTime - born.x; vec3 p = position + vel * t * (1. - t * .12); p.y -= 4.9 * t * t;
      vec4 e = viewMatrix * vec4(p, 1.); a = step(0., t) * step(-.02, p.y) * step(t, 3.) * smoothstep(0., .04, t); gl_Position = a > 0. ? projectionMatrix * e : vec4(2., 2., 2., 1.); gl_PointSize = clamp(born.y * uPx / -e.z, 1.2, 26.); }`,
    fragmentShader: `uniform vec3 uFoam; varying float a; void main() { vec2 c = gl_PointCoord - .5; float r = length(c); if (r > .5) discard; vec3 k = uFoam * (.45 + 1.1 * smoothstep(.2, -.45, c.y + c.x * .4)); gl_FragColor = vec4(k, a * (.75 - r * .8));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const drops = new THREE.Points(dg, dm); drops.frustumCulled = false; drops.layers.set(1); drops.renderOrder = 12; scene.add(drops);
  const ripple = (x, z, k = .5) => { old.unshift([x, z, shared.uTime.value, k]); if (old.length > RINGS) old.length = RINGS; };
  return { mesh, ripple, foam: U.uFoam,
    splash(x, z, k = .5) {
      ripple(x, z, .5 + k * .5); if (k > .35) ripple(x + .1, z, k * .6);
      const n = Math.round(10 + k * 90), t = shared.uTime.value; last = t;
      for (let i = 0; i < n; i++) { const j = next++ % DROPS, a = Math.random() * 6.283, r = Math.random(), out = (.25 + .9 * r) * (.6 + k * 1.3), v = (1 + 1.5 * Math.random() * (1.2 - r * .6)) * (.8 + k * 1.7);
        dp.set([x + Math.cos(a) * .05 * (1 + k * 4), 0, z + Math.sin(a) * .05 * (1 + k * 4)], j * 3); dv.set([Math.cos(a) * out, v, Math.sin(a) * out], j * 3); ds.set([t + Math.random() * .06, (.006 + .02 * Math.random() ** 3) * (1 + k * 1.2)], j * 2); }
      for (const k2 of ['position', 'vel', 'born']) dg.attributes[k2].needsUpdate = true;
    },
    set(t, tide) {
      U.uTide.value = tide; U.uPower.value = t.power; U.uFoam.value.copy(t.foam); U.uChop.value = .55 + .45 * Math.abs(tide);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const [x, z] = at(i, j), k = (j * w + i) * 4; data[k + 1] = H(z < 60 ? lee(x, z, tide) : 0); data[k + 3] = H(z < 60 ? current(x, z, tide) : tide * .85); }
      map.needsUpdate = true;
    },
    quality(n) { scale = [.3, .42, .6][n]; mat.defines.Q = n; mat.needsUpdate = true; },
    update(camera) {
      const now = shared.uTime.value; while (old.length && now - old[old.length - 1][2] > 9) old.pop();
      old.forEach((r, i) => rings[i].fromArray(r)); U.uRings.value = old.length; drops.visible = now - last < 3.2; reflect(camera);
      dm.uniforms.uPx.value = size.y * camera.projectionMatrix.elements[5] * .5;
    } };
}
