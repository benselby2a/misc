// The angler's hands and sleeves. Each hand is worked out from its bones as one smooth skin (a distance field turned into a mesh),
// in half-finger gloves with bare fingertips; the sleeve is an olive waterproof with a strapped cuff.
import * as THREE from '../lib/three.module.min.js';
import { murk } from './murk.js';
import { clamp, lerp, mulberry, smooth } from './strait.js';
import { extend, noise, Parts, partsMaterial, sheet, tube, V } from './modelkit.js';

// bones in metres. fingers: [knuckle, middle joint, end joint, tip]; thumb: [root, knuckle, joint, tip]
const RIGHT = {   // round a rod along -z, the reel's stem between middle and ring fingers
  fingers: [[[.0285, .0225, -.041], [.0275, -.0165, -.0475], [.0035, -.0240, -.0465], [-.0150, -.0135, -.0440]], [[.0315, .0175, -.0205], [.0280, -.0235, -.0245], [.0005, -.0265, -.0235], [-.0185, -.0125, -.0215]],
    [[.0315, .0085, .0010], [.0275, -.0265, .0045], [.0005, -.0265, .0065], [-.0180, -.0125, .0070]], [[.0300, -.0020, .0205], [.0250, -.0265, .0225], [.0045, -.0245, .0245], [-.0110, -.0130, .0250]]],
  thumb: [[.0170, .0070, .0420], [.0085, .0225, .0150], [.0010, .0225, -.0160], [-.0035, .0205, -.0405]], wrist: [.0345, -.0110, .0670], arm: [.052, -.050, .180],
};
const LEFT = {    // the thumb and first two fingers on a reel handle's knob at the origin, its spindle along x
  fingers: [[[-.0270, .0320, .0420], [-.0180, .0385, .0050], [-.0070, .0235, -.0150], [.0010, .0040, -.0215]], [[-.0450, .0280, .0380], [-.0380, .0335, -.0020], [-.0265, .0155, -.0185], [-.0170, -.0035, -.0200]],
    [[-.0610, .0180, .0370], [-.0580, .0210, .0000], [-.0460, .0030, -.0125], [-.0370, -.0110, -.0030]], [[-.0735, .0050, .0390], [-.0720, .0050, .0100], [-.0610, -.0100, .0030], [-.0520, -.0175, .0120]]],
  thumb: [[-.0340, -.0010, .0780], [-.0170, -.0040, .0500], [-.0055, -.0070, .0255], [.0010, -.0140, .0030]], wrist: [-.0560, .0040, .1080], arm: [-.105, -.055, .215],
};
const FR = [[.0112, .0098, .0086, .0070], [.0116, .0100, .0088, .0072], [.0110, .0096, .0084, .0069], [.0100, .0085, .0074, .0061]], TR = [.0150, .0122, .0106, .0084];
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const part = { t: 0 };     // where along the last bone the nearest point was
function bone(x, y, z, a, b, r1, r2) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); part.t = t; return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (r1 + (r2 - r1) * t); }
const CUT = 1.52, TCUT = 1.95;    // where the glove's fingers stop: bones along from the knuckle
function field(hand) {
  const { fingers, thumb, wrist } = hand, w2 = [wrist[0] * 2 - (fingers[0][0][0] + fingers[3][0][0]) / 2, wrist[1] * 2 - (fingers[0][0][1] + fingers[3][0][1]) / 2, wrist[2] + .05];
  const glove = u => .0013 * (1 - smooth(-.03, .03, u)), info = { cut: -1, joint: 9, which: 0, u: 0 };
  const digit = (x, y, z, b, r, cut, k0) => { let d = 9, u = 0, near = 9; for (let i = k0; i < 3; i++) { const q = bone(x, y, z, b[i], b[i + 1], r[i], r[i + 1]); if (q < near) { near = q; u = i + part.t; } d = d > 8 ? q : smin(d, q, .0035); } info.u = u; return d - glove(u - cut); };
  const f = (x, y, z, want) => {
    let palm = 9; for (let i = 0; i < 4; i++) { const k = fingers[i][0], to = [lerp(wrist[0], k[0], .18), lerp(wrist[1], k[1], .22), lerp(wrist[2], k[2], .1)]; palm = smin(palm, bone(x, y, z, k, to, FR[i][0] + .0010, .0165), .010); }
    palm = smin(palm, bone(x, y, z, thumb[0], thumb[1], TR[0] + .002, TR[1] + .001), .014); palm = smin(palm, bone(x, y, z, thumb[0], wrist, TR[0], .0190), .016);
    palm = smin(palm, bone(x, y, z, wrist, w2, .0225, .0240), .012) - .0011;
    let d = 9, best = 9, bu = 0, who = 0;
    for (let i = 0; i < 4; i++) { const q = digit(x, y, z, fingers[i], FR[i], CUT, 0); if (q < best) { best = q; bu = info.u; who = i; } d = d > 8 ? q : smin(d, q, .0012); }
    let all = smin(palm, d, .0075); const t = digit(x, y, z, thumb, TR, TCUT, 1); all = smin(all, t, .0055); if (t < best) { best = t; bu = info.u; who = 4; }
    if (want) { info.which = who; info.u = best < palm + .004 ? bu : 0; }
    return all;
  };
  return { f, info };
}
// surface nets: one point in every cell the skin passes through
function skinMesh(hand, h = .0034) {
  const { f, info } = field(hand), all = [...hand.fingers.flat(), ...hand.thumb, hand.wrist], lo = [0, 1, 2].map(k => Math.min(...all.map(p => p[k])) - .02), hi = [0, 1, 2].map(k => Math.max(...all.map(p => p[k])) + .02);
  const N = [0, 1, 2].map(k => (Math.ceil((hi[k] - lo[k]) / h / 4) + 1) * 4 + 1), [nx, ny, nz] = N, g = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) {   // far from the skin a rough answer will do
    const d = f(lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h), far = Math.abs(d) > h * 4.6;
    for (let c = k; c < Math.min(nz, k + 4); c++) for (let b = j; b < Math.min(ny, j + 4); b++) for (let a = i; a < Math.min(nx, i + 4); a++) g[id(a, b, c)] = far ? d : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
  }
  const at = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = g[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m++; } if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); n++; }
    at[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h);
  }
  const quad = (a, b, c, d, turn) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; turn ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = g[id(i, j, k)] < 0;
    if (s !== g[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j - 1, k)], at[id(i, j, k)], !s);
    if (s !== g[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], s);
    if (s !== g[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i - 1, j, k)], at[id(i, j, k)], !s);
  }
  const n = pos.length / 3, nor = new Float32Array(n * 3), mark = new Float32Array(n * 4), e = .0006, G = V(), back = V(), ax = V(), rel = V();
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    for (let p = 0; p < 2; p++) { const d = f(x, y, z); G.set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); if (!p) { x -= G.x * d; y -= G.y * d; z -= G.z * d; } }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor.set([G.x, G.y, G.z], i * 3); f(x, y, z, true);
    const thumb = info.which === 4, b = thumb ? hand.thumb : hand.fingers[info.which], u = info.u, cut = u - (thumb ? TCUT : CUT), A = V(...b[1]), B = V(...b[2]), C = V(...b[3]);
    ax.copy(C).sub(B); const len = ax.length(); ax.normalize(); back.copy(B).multiplyScalar(2).sub(A).sub(C); back.addScaledVector(ax, -back.dot(ax)).normalize();
    if (thumb) back.set(hand === LEFT ? -.35 : .25, hand === LEFT ? -.9 : 1, 0).addScaledVector(ax, -back.dot(ax)).normalize();
    rel.set(x, y, z).sub(B); const along = rel.dot(ax) / len, up = G.dot(back), nail = u > 1.8 ? Math.min((along - .42) * 3.2, (1.22 - along) * 3.2, (up - .62) * 2.2) : -1;
    const near = Math.min(...[1, 2].map(q => { const J = V(...b[q]), D = V(...b[q + 1]).sub(V(...b[q - 1])).normalize(); return Math.abs(rel.set(x, y, z).sub(J).dot(D)) + (rel.length() > .02 ? 1 : 0); }));
    mark.set([cut, Math.min(near, .02) * 1000, nail, u], i * 4);
  }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('aHand', new THREE.BufferAttribute(mark, 4)); m.setIndex(idx); return m;
}
const NOISE = `float hsh(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float nse(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(hsh(i), hsh(i + vec3(1,0,0)), f.x), mix(hsh(i + vec3(0,1,0)), hsh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hsh(i + vec3(0,0,1)), hsh(i + vec3(1,0,1)), f.x), mix(hsh(i + vec3(0,1,1)), hsh(i + vec3(1)), f.x), f.y), f.z); }`;
const RELIEF = `{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1), hx = dFdx(relief), hy = dFdy(relief);
  normal = normalize(abs(det) * normal - sign(det) * (hx * r1 + hy * r2)); }`;
let handMat = null;
const handMaterial = () => handMat ||= extend(murk(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 })), 'hand', s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aHand; varying vec4 vHand; varying vec3 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHand = aHand; vOwn = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vHand; varying vec3 vOwn; float relief, wetness; ${NOISE}`)
    .replace('#include <color_fragment>', `
      float w = max(fwidth(vHand.x), .002), bare = smoothstep(-w, w, vHand.x), fine = nse(vOwn * 1900.), mid = nse(vOwn * 420.), broad = nse(vOwn * 95.);
      float near = clamp(1. - length(fwidth(vOwn)) * 900., 0., 1.);
      float line = exp(-vHand.y * vHand.y * 6.) + .6 * exp(-pow(vHand.y - 1.7, 2.) * 7.) + .35 * exp(-pow(vHand.y - 3.1, 2.) * 6.);
      vec3 skin = mix(vec3(.37, .195, .115), vec3(.47, .27, .175), broad); skin = mix(skin, vec3(.46, .18, .115), .32 * smoothstep(1.7, 2.9, vHand.w) + .20 * exp(-vHand.y * .35));
      skin *= .90 + .14 * mid + .08 * fine * near; skin *= 1. - .30 * line;
      float nail = smoothstep(0., .22, vHand.z), rimN = smoothstep(-.10, .02, vHand.z) * (1. - smoothstep(.0, .12, vHand.z));
      skin = mix(skin, vec3(.52, .32, .235) * (.95 + .1 * mid), nail * .8); skin *= 1. - .35 * rimN;
      // the glove: stretch cloth, a stitched hem, a lighter panel over the back of the hand
      float weave = sin(vOwn.x * 3600. + vOwn.y * 900.) * sin(vOwn.z * 3600. + vOwn.y * 2100.) * near;
      vec3 cloth = mix(vec3(.030, .034, .036), vec3(.052, .057, .058), broad * .6 + .4 * mid); cloth *= 1. + .20 * weave;
      float hem = smoothstep(-.17, -.15, vHand.x) * (1. - bare), stitch = exp(-pow((vHand.x + .16) * 70., 2.)) * step(.35, fract((vOwn.x + vOwn.y * .7 + vOwn.z) * 420.));
      cloth = mix(cloth, vec3(.020, .023, .025), hem * .7); cloth = mix(cloth, vec3(.26, .27, .24), stitch * .7);
      cloth *= 1. - .25 * line * step(.4, vHand.w);
      diffuseColor.rgb = mix(cloth, skin, bare); diffuseColor.rgb *= 1. - .55 * exp(-pow(vHand.x * 26., 2.)) * bare;
      relief = mix(.00016 * weave + .00035 * mid + .0008 * broad - .0004 * line * step(.4, vHand.w), .00010 * fine * near + .00022 * mid - .00045 * line - .0003 * rimN, bare);
      wetness = mix(.82, mix(.46, .22, nail) + .12 * mid, bare);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = wetness;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${RELIEF}`)
    // light that soaks into skin comes back redder at the edges of shadow
    .replace('#include <opaque_fragment>', `outgoingLight += bare * diffuseColor.rgb * vec3(.10, .025, .012) * (1. - .6 * abs(dot(normal, normalize(vViewPosition))));\n#include <opaque_fragment>`);
});
let clothMat = null;
const sleeveMaterial = () => clothMat ||= extend(partsMaterial(), 'sleeve', s => {
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float near = clamp(1. - length(fwidth(vOwn)) * 700., 0., 1.); float a = nse(vOwn * 130.), b = nse(vOwn * 330.), beads = smoothstep(.76, .86, nse(vOwn * 560. + 7.)) * step(.05, vPbr.z);
      float relief = .0011 * a + .0004 * b + .00012 * cloth * near + .00035 * beads * near; ${RELIEF} roughnessFactor = mix(roughnessFactor + .12 * (a - .5), .12, beads * near); }`);
});
function sleeve(hand, seed) {
  const W = V(...hand.wrist), A = V(...hand.arm), dir = A.clone().sub(W).normalize(), n = noise(seed), r = mulberry(seed), side = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), other = V().crossVectors(dir, side), parts = new Parts();
  const from = W.clone().addScaledVector(dir, -.006), bends = Array.from({ length: 11 }, (_, i) => ({ s: .05 + i * .045 + r() * .02, a: r() * 6.28, d: .0035 + r() * .0045, w: .008 + r() * .010, k: .8 + r() * 1.2 }));
  const at = (u, s, extra = 0) => { const a = u * Math.PI * 2; let R = lerp(.0335, .058, smooth(0, .34, s)) + .0045 * smooth(.035, .075, s) + extra;
    R += .0022 * n(u * 6 + 40, s * 40) * smooth(.03, .08, s) * (1 - 0) + .0012 * n(Math.cos(a) * 3 + 20, s * 90 + Math.sin(a) * 3);
    for (const b of bends) { const q = (s - b.s - .014 * Math.sin(a - b.a)) / b.w; R += b.d * Math.exp(-q * q) * (.25 + .75 * smooth(-.4, .7, Math.cos((a - b.a) * b.k))) - b.d * .6 * Math.exp(-((q - 1.5) ** 2)) * smooth(-.2, .8, Math.cos(a - b.a)); }
    const p = from.clone().addScaledVector(dir, s).addScaledVector(side, Math.cos(a) * R * .94).addScaledVector(other, Math.sin(a) * R * 1.04); p.y -= .10 * s * s; return p; };
  const olive = new THREE.Color(0x565c3a), pale = new THREE.Color(0x676d48), col = (x, y, z) => olive.clone().lerp(pale, clamp(.5 + .7 * n(x * 60 + 9, z * 60 + y * 40)));
  const outside = sheet(40, 60, (u, v) => at(u % 1, .42 * v).toArray(), { closed: true }), inside = sheet(24, 3, (u, v) => at(1 - u % 1, .001 + .03 * v, -.0025).toArray(), { closed: true });
  parts.add(outside, { color: col, rough: .62, grain: .07 }).add(inside, { color: 0x14160f, rough: .95 });
  const loop = (s, r2, extra) => tube(Array.from({ length: 41 }, (_, i) => at((i % 40) / 40, s, extra)), r2, { seg: 6 });
  parts.add(loop(.0012, .0016, -.0008), { color: 0x4a5032, rough: .7 }).add(loop(.030, .0007, .0006), { color: 0x3a3f27, rough: .8 }).add(loop(.0275, .0004, .0010), { color: 0x7b8157, rough: .8 });
  // the strap that tightens the cuff
  const strap = sheet(26, 4, (u, v) => at((.62 + .40 * u) % 1, .0075 + .017 * v, .0032 + .0008 * Math.sin(v * Math.PI) - .0022 * smooth(.96, 1, u)).toArray());
  parts.add(strap, { color: 0x3b4029, rough: .7, grain: .12 });
  return parts.build();
}
// which: 'right' holds the rod (origin on its axis at the reel's foot), 'left' holds a reel handle's knob (origin at the knob)
export function createHand(which) {
  const bones = which === 'right' ? RIGHT : LEFT, group = new THREE.Group(), skin = new THREE.Mesh(skinMesh(bones), handMaterial()), arm = new THREE.Mesh(sleeve(bones, which === 'right' ? 31 : 47), sleeveMaterial());
  group.add(skin, arm); return group;
}
