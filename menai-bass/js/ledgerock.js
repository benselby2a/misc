// The rock you stand on: its shape, its cracks and pools, and the look of its top from a metre away. Origin: where your feet are, looking along -z.
import * as THREE from '../lib/three.module.min.js';
import { winter } from './frost.js';
import { SNOW } from './lying.js';
import { murk } from './murk.js';
import { ROCK, bedMatrix, rockPictures, rockU } from './rock.js';
import { clamp, lerp, mulberry, smooth } from './strait.js';
import { V, dataTexture, extend, noise } from './modelkit.js';

const CX = .02, CZ = -.38, RX = 1.95, RZ = 1.42, SPAN = 4.6;       // the slab's middle, half sizes, and metres its map covers
export const MAT = { x: .04, z: -.62, w: 1.16, d: .47, yaw: .045, h: .013 };
// pools left by the last big tide: middle, half sizes, depth
export const POOLS = [{ x: 1.27, z: -.20, a: .32, b: .24, d: .085 }, { x: -.86, z: .34, a: .23, b: .30, d: .07 }, { x: .56, z: .56, a: .19, b: .14, d: .05 }];
export const LEVEL = -.012;                                       // the water in them
const n1 = noise(2), n2 = noise(13), n3 = noise(29);
const fbm = (x, z) => n1(x, z) + .5 * n2(x * 2.1, z * 2.1) + .25 * n3(x * 4.3, z * 4.3);
export const pool = (p, x, z) => { const u = (x - p.x) / p.a, v = (z - p.z) / p.b; return Math.hypot(u + .20 * Math.sin(v * 2.9 + p.x * 9), v + .20 * Math.sin(u * 3.3 + p.z * 7)); };     // 0 in the middle, 1 at the lip
// the outline: joints have squared it off, and blocks have gone from its edge
const chips = a => { const t = (a / 6.28319 + 1) * 17, i = Math.floor(t), q = k => { const v = Math.sin(((k % 17 + 17) % 17) * 12.99) * 437.58; return (v - Math.floor(v)) ** 2; }; return lerp(q(i), q(i + 1), smooth(.86, 1, t - i)); };
export const rim = a => { let r = 1 + .045 * Math.sin(a * 2 + .7) + .045 * Math.sin(a * 3 + 2.1) + .025 * Math.sin(a * 7 + 1) + .02 * n1(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9) - .07 * chips(a) + .012 * n2(Math.cos(a) * 14, Math.sin(a) * 14); const c = Math.abs(Math.cos(a)) ** 6 + Math.abs(Math.sin(a)) ** 6; return r * c ** (-1 / 6) * .95; };
export const edge = a => [CX + Math.cos(a) * RX * rim(a), CZ + Math.sin(a) * RZ * rim(a)];

// two sets of joints: distance to the nearest of each, with a sign, in metres. Within a set none cross, and the two face each other, so a small smooth
// picture of the distances gives a hairline that stays sharp however close you look
const joint = (x0, z0, x1, z1, w, s, k = 1) => ({ x0, z0, dx: x1 - x0, dz: z1 - z0, l: Math.hypot(x1 - x0, z1 - z0), w, s, k });
const SETS = [[joint(-2.1, -1.05, 2.3, -.02, .05, 1, -1), joint(-2.1, .50, 2.2, .86, .04, 4)], [joint(-.98, 1.2, -.60, -2.0, .05, 2, -1), joint(1.02, -2.0, 1.62, 1.2, .05, 3, -1)]];
function crack(set, x, z) { let best = 9; for (const j of set) { const t = ((x - j.x0) * j.dx + (z - j.z0) * j.dz) / (j.l * j.l), raw = ((x - j.x0) * j.dz - (z - j.z0) * j.dx) / j.l, o = (raw + j.w * n1(t * 5 + j.s * 11, j.s * 5) + .016 * n2(t * 23, j.s * 9) + .006 * n3(t * 70, j.s * 7)) * j.k; if (Math.abs(o) < Math.abs(best)) best = o; } return best; }
const flat = (x, z) => smooth(.15, .55, Math.max(Math.abs(x - MAT.x) / .9, Math.abs(z - MAT.z) / .55) - .55);      // level under the mat
export function height(x, z) {
  const k = flat(x, z), feet = smooth(.12, .5, Math.hypot(x, z)), a = crack(SETS[0], x, z), b = crack(SETS[1], x, z);
  const t = (fbm(x * 1.1 + 5, z * 1.1) + 1.2) * 3.2, plate = (Math.floor(t) + smooth(.72, .94, t - Math.floor(t))) / 3.2 - 1.2;          // torn sheets, one above another
  let y = (.034 * plate + .010 * n3(x * 7, z * 7)) * k * feet - .016 * (Math.exp(-((a / .014) ** 2)) + Math.exp(-((b / .014) ** 2))) * k;
  for (const p of POOLS) { const e = pool(p, x, z); if (e < 1.7) { y *= smooth(1, 1.65, e); y -= p.d * smooth(1.04, .30, e) ** .75; } }
  return y;
}

// r, g: the joints; b: pale lichens; a: orange ones. All as distances: under 0.5 is inside
const REACH = .064;
function mapPicture() {
  const N = 512, d = new Uint8Array(N * N * 4), r = mulberry(47), cell = .16, sets = [];
  // patches grow into each other, thickest where nobody treads and nothing drips
  for (const [count, size, seed] of [[330, .072, 5], [230, .026, 9]]) { const near = new Map(); let hx = 0, hz = 0;
    for (let i = 0; i < count; i++) { const small = seed === 9; if (!small || i % 11 === 0) { hx = CX + (r() - .5) * 3.9; hz = CZ + (r() - .5) * 2.9; } const x = hx + (small ? (r() - .5) * .34 : 0), z = hz + (small ? (r() - .5) * .22 : 0);
      if (Math.hypot(x, z - .05) < .30 || Math.abs(x - MAT.x) < .52 && Math.abs(z - MAT.z) < .2 || POOLS.some(p => pool(p, x, z) < 1.25)) continue;
      const l = { x, z, r: size * (.22 + r() ** 2.2) }, q = l.r + REACH * 1.3; for (let a = Math.floor((x - q) / cell); a <= (x + q) / cell; a++) for (let b = Math.floor((z - q) / cell); b <= (z + q) / cell; b++) { const k = a * 97 + b; (near.get(k) || near.set(k, []).get(k)).push(l); } }
    sets.push(near); }
  const code = v => clamp(v / REACH * .5 + .5) * 255;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = CX + ((i + .5) / N - .5) * SPAN, z = CZ - ((j + .5) / N - .5) * SPAN, q = (j * N + i) * 4, k = Math.floor(x / cell) * 97 + Math.floor(z / cell), wob = n2(x * 21, z * 21) + .6 * n3(x * 52, z * 52), out = [9, 9];
    if (Math.abs(x) > 2.1 || z > 1.2 || z < -2) { d.set([255, 255, 255, 255], q); continue; }
    for (let s = 0; s < 2; s++) for (const l of sets[s].get(k) || []) out[s] = Math.min(out[s], Math.hypot(x - l.x, z - l.z) - l.r * (1 + .34 * wob));
    d[q] = code(crack(SETS[0], x, z)); d[q + 1] = code(crack(SETS[1], x, z)); d[q + 2] = code(out[0]); d[q + 3] = code(out[1]);
  }
  const t = dataTexture(d, N, N); t.anisotropy = 4; return t;
}

// the beds down its sides: how thick each is
const BEDS = [.055, .10, .05, .15, .08, .19, .11, .26, .16, .34, .60];
function shape() {
  const A = 144, TOP = 28, pos = [], idx = [], r = V(), rows = []; let y = -.012;
  BEDS.forEach((t, b) => { rows.push([y - .002, b, .014], [y - .014, b, 0], [y - t * .86, b, .004], [y - t, b, .022]); y -= t; });
  const K = TOP + rows.length;
  for (let k = 0; k <= K; k++) for (let i = 0; i <= A; i++) {
    const a = i / A * Math.PI * 2, [ex, ez] = edge(a), cx = Math.cos(a), cz = Math.sin(a);
    if (k <= TOP) { const t = (k / TOP) ** .85, x = lerp(CX, ex, t), z = lerp(CZ, ez, t); r.set(x, height(x, z) * (1 - .6 * smooth(.9, 1, t)) - .012 * smooth(.95, 1, t), z); }
    else { const [y, b, back] = rows[k - TOP - 1], w = i % A / A * 6.28319, part = Math.floor((w + b * .37) * (3.2 + b % 3 * .8)), h = Math.sin(part * 78.2 + b * 37.7) * 4375.5, out = -.012 + (h - Math.floor(h) - .45) * .085 * Math.min(1, b * .5 + .3) + .035 * n1(Math.cos(a) * 5, Math.sin(a) * 5 + b) + .015 * n3(a * 26, y * 11) + .20 * (-y / 2.1) ** 1.3 - back;
      r.set(ex + cx * out, y - .03 * n2(Math.cos(a) * 3 + 5, Math.sin(a) * 3) * Math.min(1, b), ez + cz * out); }
    pos.push(r.x, r.y, r.z); if (k < K && i < A) { const p = k * (A + 1) + i, q = p + A + 1; idx.push(p, q + 1, q, p, p + 1, q + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let k = 0; k <= K; k++) { const p = k * (A + 1), q = p + A; r.set(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize(); if (!k) r.set(0, 1, 0); n.setXYZ(p, r.x, r.y, r.z); n.setXYZ(q, r.x, r.y, r.z); } for (let i = 0; i <= A; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

const g = v => v.toFixed(4);
const LOOK = `
  vec3 L = vLocal, ln = normalize(vLocalN), eye = normalize(vMurkPos - cameraPosition);
  float sunk = 0., inPool = 0.; ${POOLS.map(p => `{ vec2 d = (L.xz - vec2(${g(p.x)}, ${g(p.z)})) / vec2(${g(p.a)}, ${g(p.b)}); d += .2 * sin(d.yx * vec2(2.9, 3.3) + vec2(${g(p.x * 9)}, ${g(p.z * 7)})); float e = length(d); inPool = max(inPool, 1.45 - e); sunk = max(sunk, ${g(p.d)} * pow(smoothstep(1.04, .30, e), .75)); }`).join(' ')} sunk += ${g(LEVEL)};
  float still = smoothstep(.3, .45, inPool) * step(.0, sunk);
  vec3 q0 = L; q0.xz += vEyeL.xz / max(-vEyeL.y, .3) * -.26 * max(sunk, 0.) * still;                      // the bottom of a pool looks nearer than it is
  vec2 uv = (q0.xz - vec2(${g(CX)}, ${g(CZ)})) / ${g(SPAN)} * vec2(1., -1.) + .5;
  vec4 broad = texture2D(tRock, q0.xz * .137 + .2), mask = (texture2D(tMap, uv) - .5) * ${g(REACH * 2)}; float mott = smoothstep(.25, .75, broad.g), mot2 = texture2D(tRock, q0.zx * .31 + .7).g;
  vec3 q = LBED * q0, nb = LBED * ln, w = rockW(nb); q.y += (mott - .5) * .10 + (mot2 - .5) * .05; w.z += (.22 + .75 * smoothstep(.42, .62, mot2)) * w.y; w /= w.x + w.y + w.z;
  vec3 c = rockH1(q, w, 1.05), k = texture2D(tRock, (q.xz + q.y * .7) * 2.9).gba, steep = rockN1(q, w, 1.05) * .54; float grit = k.y, top = smoothstep(.5, .85, ln.y);
  // the stone: silver grey, greenish, its thin beds alternately dark and pale, a sheen of mica, rust, white quartz
  float bed = c.x * .62 + k.x * .38; vec3 col = mix(vec3(.050, .055, .049), vec3(.190, .194, .176), smoothstep(.14, .74, bed)); col *= .72 + .62 * mott; col *= .66 + .68 * grit;
  col = mix(col, col * vec3(1.40, 1., .64), smoothstep(.52, .74, mot2 * .7 + c.x * .3) * .5);
  float vein = abs(fract(q.y * 1.35 + (mott - .5) * .32 + (c.x - .4) * .05 + .31) - .5), white = (1. - smoothstep(0., .010, vein - .030 * smoothstep(.52, .78, mot2))) * smoothstep(.44, .56, mott); col = mix(col, vec3(.52, .50, .46) * (.62 + .62 * grit), white * .85);
  col *= mix(.40, 1.04, smoothstep(.08, .32, c.x)); float rg = .80 - .10 * smoothstep(.6, .8, grit);
  // lichens: thin crusts that crack as they dry, palest at the rim
  float rag = (c.x - .42) * .040 + (grit - .5) * .026 + (k.x - .42) * .016, pa = mask.b + rag, oa = mask.a + rag * .8, py = 1. - smoothstep(-.002, .002, pa), on = 1. - smoothstep(-.001, .001, oa); py *= top; on *= top;
  float cr = smoothstep(.18, .52, grit), tone = smoothstep(.40, .62, mott); vec3 pc = mix(vec3(.30, .315, .285), vec3(.165, .195, .125), tone); pc = mix(pc, vec3(.35, .35, .31), smoothstep(-.007, -.001, pa) * .6); pc *= mix(.42, 1.12, cr);
  col = mix(col, pc, py * .72); col = mix(col, vec3(.03), py * smoothstep(.80, .90, k.z) * (1. - tone) * .5);
  vec3 oc = mix(vec3(.22, .145, .035), vec3(.36, .195, .022), smoothstep(-.010, -.001, oa)) * mix(.40, 1.15, cr); col = mix(col, oc, on * .88); steep *= 1. - .45 * max(py, on); rg = mix(rg, .93, max(py, on));
  // joints: a hairline gap, dirt and moss along it
  float jag = (c.x - .42) * .016 + (grit - .5) * .006, g1 = abs(mask.r + jag), g2 = abs(mask.g - jag), gap = min(g1, g2), wide = .0022 + .0045 * smoothstep(.3, .7, mot2); wide = max(wide, fwidth(gap) * .7);
  float dark = 1. - smoothstep(wide * .45, wide, gap), by = 1. - smoothstep(0., .030, gap); col = mix(col, vec3(.045, .058, .016) * (.4 + grit), by * smoothstep(.45, .62, mott * .6 + grit * .4) * .75 * top); col *= 1. - .93 * dark; steep *= 1. + .8 * by;
  // damp: hollows, round the mat, below the pools' lips
  float drip = 1. - smoothstep(.75, 1.25, length((L.xz - vec2(${g(MAT.x)}, ${g(MAT.z)})) / vec2(.86, .52)) + (mott - .5) * .9), damp = clamp(max(drip * .85, smoothstep(.10, .34, inPool)) + smoothstep(.62, .40, mott) * .25, 0., 1.) * top; damp *= 1. - .35 * smoothstep(.45, .6, c.x);
  col *= 1. - .50 * damp; rg = mix(rg, mix(.46, .22, smoothstep(.5, .25, c.x)), damp);
  // the tide's marks down its sides: black lichen, barnacles, then wet and weedy
  float y = vMurkPos.y + (mott - .5) * .22 + (c.x - .4) * .08, side = 1. - top, blk = side * smoothstep(.40, .56, y) * (1. - smoothstep(.72, .90, y)), bz = smoothstep(.06, .22, y) * (1. - smoothstep(.40, .58, y)) * side, wet = (1. - smoothstep(.16, .40, y)) * side;
  col = mix(col, vec3(.024, .025, .023) * (.6 + grit), blk * .82); col = mix(col, vec3(.40, .375, .32) * (.7 + .5 * grit), bz * smoothstep(.12, .5, c.z) * .9); col *= 1. - .6 * wet; rg = mix(rg, .26, wet); col = mix(col, vec3(.050, .075, .012) * (.4 + grit), wet * smoothstep(.5, .7, mot2) * .7);
  { vec2 d = L.xz - vec2(1.024, -.062); col *= 1. - .55 * exp(-dot(d, d) / .0045); }                    // the shade among the mussels
  // pools: pink crusts and green silt on the bottom, seen through clear water
  float deep = max(sunk + (c.x - .42) * .022 + (k.x - .42) * .010, 0.), water = still * smoothstep(0., .0015, deep); float fur = smoothstep(.36, .62, k.x * .55 + grit * .45); vec3 bot = mix(vec3(.034, .036, .016), vec3(.150, .142, .105), fur) * (.55 + .9 * mott); bot = mix(bot, vec3(.20, .095, .085) * (.4 + grit), smoothstep(.56, .68, mot2 * .6 + k.x * .4) * .6); bot *= mix(1., .35, smoothstep(.30, .12, c.x));
  bot *= exp(-deep * vec3(10., 5.5, 6.5));
  col = mix(col, bot, water); rg = mix(rg, .035, water);
  // a cold night: ice creeping in from the pools' edges, snow at the back of the slab, along its sides and in its joints; none by the mat or the tackle
  float shelf = 1. - smoothstep(.40, .78, inPool + (k.x - .45) * .35), ice = water * (.35 + .65 * step(.2, L.z)) * max(shelf, step(.2, L.z) * .8); float star = 1. - smoothstep(0., .035, abs(c.x - .46)); col = mix(col, mix(vec3(.20, .245, .27), vec3(.50, .55, .60), clamp(shelf * .8 + star * .4, 0., 1.)), ice * (.34 + .5 * mot2)); rg = mix(rg, .13 + .2 * grit, ice);
  col = mix(col, vec3(.50, .55, .61), top * (1. - water) * (1. - damp) * (.10 + .30 * smoothstep(.45, .75, grit)) * uSnow);          // rime
  float clear = smoothstep(1.05, 1.45, length((L.xz - vec2(.22, -.74)) / vec2(.86, .52))), back = smoothstep(.10, .85, L.z + (mott - .5) * .5), rims = max(smoothstep(1.25, 1.85, abs(L.x)), smoothstep(-1.45, -1.75, L.z)) * .62;
  float lie = lying((max(max(back * .84, rims), (.36 + by * .34) * (.55 + .9 * mot2)) - (c.x - .42) * .45) * clear, mott * .5 + mot2 * .5, grit) * smoothstep(.70, .92, ln.y) * step(-.05, L.y) * (1. - water) * (1. - smoothstep(.36, .50, inPool)); col = mix(col, SNOWY * (.76 + .28 * grit), lie * .97); rg = mix(rg, .86, lie); steep *= 1. - .8 * lie;
  col *= mix(1., mix(.62, 1., smoothstep(-2., -.2, L.y)), side); diffuseColor.rgb = col;`;

export function buildRock() {
  const tMap = { value: mapPicture() };
  const mat = extend(murk(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 })), 'ledge', () => {}), before = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, renderer) => {
    rockPictures(renderer); before(s, renderer); Object.assign(s.uniforms, rockU, { tMap, uSnow: winter.uSnow });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal, vLocalN, vEyeL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position; vLocalN = normal; vEyeL = normalize(position - (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLocal, vLocalN, vEyeL; uniform sampler2D tMap; uniform mat3 normalMatrix; ${ROCK} ${SNOW} const mat3 LBED = ${bedMatrix([.80, .60], .42)};`)
      .replace('#include <map_fragment>', LOOK).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rg, .03, 1.);')
      .replace('#include <normal_fragment_maps>', `steep = steep * LBED; steep *= 1. - .62 * damp; steep -= ln * dot(steep, ln);
        vec3 calm = vec3(.0025 * sin(L.x * 60. + uTime * 1.3) + .002 * sin(L.z * 83. - uTime), 1., .0025 * sin(L.z * 71. + uTime * 1.1)); normal = normalize(normalMatrix * mix(normalize(ln - steep), calm, water));`);
  };
  const free = mat.dispose; mat.dispose = function () { tMap.value.dispose(); free.call(mat); };
  const m = new THREE.Mesh(shape(), mat); m.userData.rock = true; return m;
}
