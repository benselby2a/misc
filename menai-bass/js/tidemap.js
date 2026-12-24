// How the tide runs, drawn into two maps of the water near you for the surface shader to read. The rules' own current() and lee() are the
// ground of it, so slack water, seams and wakes lie exactly where bass do; the turning, piling up and boiling round each rock is added.
// Also how far each bit of water is from anything standing in it, measured from the scene itself, seen from above.
import * as THREE from '../lib/three.module.min.js';
import { NOISE, bake } from './air.js';
import { PIERS, ROCKS, WEED, current, lee, shore } from './strait.js';

export const BOX = { x: -84, z: -7, w: 168, d: 62 };          // the part of the strait the maps cover
const TW = 420, TH = 155, W = 1152, H = 432, LOW = -2, HIGH = .5;
const BLOCKS = [...ROCKS.map(r => [r.x, r.z, r.r, r.r, r.h > 0 ? 1 : .45]), ...PIERS.map(p => [p.x, p.z, p.hx, p.hz, 1.15])];

const MAP = `${NOISE}
uniform sampler2D tRules, tTop; uniform float uTide; uniform vec4 uAt[${BLOCKS.length}]; uniform float uHow[${BLOCKS.length}]; uniform vec3 uWeed[${WEED.length}];
uniform vec4 uPier[${PIERS.length}];
float top(vec2 p) { for (int i = 0; i < ${PIERS.length}; i++) { vec2 b = abs(p - uPier[i].xy) - uPier[i].zw; if (max(b.x, b.y) < .1) return 1.; }
  vec2 u = (p - vec2(${BOX.x}., ${BOX.z}.)) / vec2(${BOX.w}., ${BOX.d}.); return texture2D(tTop, vec2(u.x, 1. - u.y)).r; }
void main() {
  vec2 p = vec2(${BOX.x}., ${BOX.z}.) + v * vec2(${BOX.w}., ${BOX.d}.); vec2 bent = vec2(tn(p * .7, 512.) - .5, tn(p * .9 + 9., 512.) - .5);
  vec4 t = texture2D(tRules, v + bent * vec2(1.6, 1.1) / vec2(${BOX.w}., ${BOX.d}.)); float way = uTide < 0. ? -1. : 1., k = abs(uTide), shoreD = t.b, lee = t.g, mid = smoothstep(.5, 13., shoreD), U = mid * k, wob = bent.x;
  vec2 vel = vec2(t.r, 0.), sl = vec2(0.); float foam = 0., boil = 0., rough = mix(.45, 1., smoothstep(.3, 6., shoreD)) * (1. - .78 * smoothstep(0., .5, lee) * min(k * 2., 1.));
  for (int i = 0; i < ${BLOCKS.length}; i++) {
    vec2 d = p - uAt[i].xy, hs = uAt[i].zw; float r = hs.y, g = uHow[i] * max(U, .35 * k), a = d.x * way, sd = d.y < 0. ? -1. : 1., side = abs(d.y), l = length(d) + 1e-3;
    if (a > 60. || a < -12. || side > 24.) continue;
    bool sq = hs.x > hs.y + .01, shown = uHow[i] > .9; float q = sq ? max(abs(d.x) / hs.x, side / hs.y) : l / r, gap = sq ? length(max(abs(d) - hs, 0.)) : (q - 1.) * r; q = max(q, 1.);
    vec2 n = sq ? normalize(max(abs(d) - hs, .001) * sign(d)) : d / l; float up = smoothstep(hs.x * .8, -hs.x * .3, a), nx = n.x * way;
    // it parts round the up-tide face, faster past the shoulders, and piles up against it
    vel -= way * .85 * g * up / (q * q) * vec2(n.x * n.x - n.y * n.y, 2. * n.x * n.y) * .9;
    float face = smoothstep(.05, .8, -nx);
    if (shown) { float c = exp(-max(gap, 0.) / (.18 + .10 * r)); sl -= n * c * face * g * .30; foam += exp(-max(gap - .12, 0.) / .22) * smoothstep(-.1, .7, -nx) * g * .75; rough *= 1. - .6 * face * exp(-max(gap, 0.) / (.5 * r)); }
    else { float over = exp(-dot(d + vec2(-way * r * .7, 0.), d + vec2(-way * r * .7, 0.)) / (r * r * .9)); boil += over * g * 1.6; sl.x += cos(a * 4.2 / r) * exp(-pow((a - r * 1.1) / (r * 1.2), 2.) - pow(side / r, 2.)) * g * .16; foam += over * .28 * g; }
    float b = a - hs.x * .2; if (b < 0.) continue;
    float sm = (side - r * (1.2 - .07 * b / r) - bent.y * (.3 + .12 * b)) / (.14 + .10 * r); foam += exp(-sm * sm) * exp(-b / (r * 2.2)) * g * .8;       // fast water shearing past slack: it frays away down-tide
    // down-tide: a V of small steep waves off each shoulder, turning water behind, then boils
    float line = side - (r * .92 + b * .24) - wob * .10 * b, w = .16 + .10 * r + b * .035, m = line / w, env = exp(-m * m * .9) * exp(-b / (r * 3.4 + 2.)) * smoothstep(0., .5 * r, b);
    sl += normalize(vec2(-.24 * way, sd)) * sin(m * 3.1) * env * g * .36; foam += exp(-m * m * 2.2) * exp(-b / (r * 1.7 + 1.)) * g * .55; rough *= 1. + .9 * env * g;
    vec2 e = vec2(b - 1.35 * r, side - .55 * r); vel += vec2(way * e.y, -e.x * sd) / r * exp(-dot(e, e) / (r * r * .4)) * g * 1.2;
    float tail = smoothstep(.6 * r, 2.5 * r, b) * (1. - smoothstep(5. * r, 12. * r, b)) * exp(-pow(side / (r * .8 + b * .17), 4.)); boil += tail * g * .9; foam += tail * g * .10;
  }
  // where the main stream shears past the slack by the bank: a wandering line of scum, and boils out in the fast water
  float at = 5.5 + 5. * tn(vec2(p.x * .09, 3.), 512.) + wob * .8, edge = exp(-pow((shoreD - at) / .45, 2.)) * smoothstep(.35, .65, tn(p * vec2(.12, .1) + 20., 512.)); foam += edge * k * .5;
  boil += smoothstep(.42, .72, tn(p * vec2(.055, .09) + 7., 512.) * .7 + .3 * tn(p * vec2(.17, .25), 512.)) * smoothstep(.15, .6, U) + exp(-dot(p - vec2(3., 13.), p - vec2(3., 13.)) / 45.) * smoothstep(.2, .55, U) * .8;
  for (int i = 0; i < ${WEED.length}; i++) rough *= mix(.42, 1., smoothstep(-.5, .7, length(p + bent * 1.6 - uWeed[i].xy) - uWeed[i].z));
  boil *= smoothstep(1., 4., shoreD);
#ifdef FLOW
  gl_FragColor = vec4(vel, clamp(boil, 0., 1.), clamp(foam, 0., 1.));
#else
  float near = 1.2; for (int j = 0; j < 28; j++) { float an = float(j) * 2.39996, r = 1.2 * (float(j) + .5) / 28.; if (top(p + r * vec2(cos(an), sin(an))) > -.03) near = min(near, r); }
  gl_FragColor = vec4(sl + .5, clamp(rough / 1.5, 0., 1.), near / 1.2);
#endif
}`;

export function createTideMap(renderer, scene) {
  // the rules, once for each change of tide
  const half = THREE.DataUtils.toHalfFloat, data = new Uint16Array(TW * TH * 4), rules = new THREE.DataTexture(data, TW, TH, THREE.RGBAFormat, THREE.HalfFloatType); rules.magFilter = rules.minFilter = THREE.LinearFilter;
  // the lie of rock and bed from above: everything higher than HIGH is cut away
  const above = new THREE.OrthographicCamera(BOX.x, BOX.x + BOX.w, -BOX.z, -(BOX.z + BOX.d), 0, HIGH - LOW); above.position.set(0, HIGH, 0); above.rotation.x = -Math.PI / 2; above.layers.set(7); above.updateMatrixWorld();
  const top = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  const heights = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `varying float h; void main() { vec4 p = vec4(position, 1.);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
      p = modelMatrix * p; h = p.y; gl_Position = projectionMatrix * viewMatrix * p; }`, fragmentShader: 'varying float h; void main() { gl_FragColor = vec4(gl_FrontFacing ? h : .4, 0., 0., 1.); }', toneMapped: false });
  const uniforms = { tRules: { value: rules }, tTop: { value: top.texture }, uTide: { value: 0 }, uAt: { value: BLOCKS.map(b => new THREE.Vector4(...b)) }, uHow: { value: BLOCKS.map(b => b[4]) }, uPier: { value: PIERS.map(q => new THREE.Vector4(q.x, q.z, q.hx, q.hz)) }, uWeed: { value: WEED.map(w => new THREE.Vector3(w.x, w.z, w.r)) } };
  const out = { flow: null, wake: null, tide: 0, set, measure }; let flow, wake, moved = true, turned = true;

  // rock and ground are known by the texture they share, or by userData.rock
  const solid = m => m.isMesh && m.material.side === THREE.FrontSide && (m.userData.rock || /tDet|\|rock/.test(m.material.customProgramCacheKey?.() || ''));
  function look() {
    const mine = []; scene.updateMatrixWorld(); scene.traverse(m => { if (solid(m)) { mine.push(m); m.layers.enable(7); } });
    const before = renderer.getRenderTarget(), back = scene.background, env = scene.environment, need = renderer.shadowMap.needsUpdate, col = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    scene.overrideMaterial = heights; scene.background = null; scene.environment = null; renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(top);
    renderer.setClearColor(new THREE.Color(-9, 0, 0), 1); renderer.clear(); renderer.render(scene, above);
    renderer.setRenderTarget(before); renderer.setClearColor(col, alpha); scene.overrideMaterial = null; scene.background = back; scene.environment = env; renderer.shadowMap.needsUpdate = need; for (const m of mine) m.layers.disable(7);
  }
  function measure() { moved = true; }
  function set(tide) {
    out.tide = uniforms.uTide.value = tide; turned = true;
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const x = BOX.x + (i + .5) / TW * BOX.w, z = BOX.z + (j + .5) / TH * BOX.d, k = (j * TW + i) * 4;
      data[k] = half(current(x, z, tide)); data[k + 1] = half(lee(x, z, tide)); data[k + 2] = half(Math.max(-9, shore(x, z))); }
    rules.needsUpdate = true;
  }
  // called before each frame; does nothing unless something has changed
  out.ready = () => {
    if (!moved && !turned) return; if (moved) look(); const edge = { wrapT: THREE.ClampToEdgeWrapping };
    if (turned) flow = bake(renderer, 768, 288, '\n#define FLOW\n' + MAP, uniforms, { ...edge, type: THREE.HalfFloatType, target: flow }); wake = bake(renderer, W, H, MAP, uniforms, { ...edge, mips: true, aniso: 4, target: wake });
    out.flow = flow.texture; out.wake = wake.texture; moved = turned = false;
  };
  return out;
}
