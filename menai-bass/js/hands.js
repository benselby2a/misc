// The angler's hands and sleeves. Each hand is worked out from its bones as one smooth skin (a distance field turned into a mesh),
// in half-finger gloves with bare fingertips. What it is made of is in handlook.js, the sleeve in sleeve.js.
import * as THREE from '../lib/three.module.min.js';
import { clamp, lerp, smooth } from './strait.js';
import { V } from './modelkit.js';
import { handMaterial } from './handlook.js';
import { createSleeve } from './sleeve.js';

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
  const { fingers, thumb, wrist } = hand, w2 = [wrist[0] * 2 - (fingers[0][0][0] + fingers[3][0][0]) / 2, wrist[1] * 2 - (fingers[0][0][1] + fingers[3][0][1]) / 2, wrist[2] + .030];
  // the back of the hand's own direction, the web of the thumb, and the knuckles standing up a little
  const across = V(...fingers[3][0]).sub(V(...fingers[0][0])), down = V(...wrist).sub(V(...fingers[1][0]).lerp(V(...fingers[2][0]), .5)), up = across.clone().cross(down).normalize(); if (up.dot(V(...fingers[1][1]).sub(V(...fingers[1][0]))) > 0) up.negate(); down.normalize();
  const mix3 = (a, b, t) => a.map((v, k) => lerp(v, b[k], t)), web = [mix3(thumb[0], thumb[1], .62), mix3(fingers[0][0], wrist, .30)], bump = fingers.map((b, i) => b[0].map((v, k) => v + up.getComponent(k) * FR[i][0] * .40));
  const glove = u => .0014 * (1 - smooth(-.03, .02, u)), info = { cut: -1, joint: 9, which: 0, u: 0 };
  const digit = (x, y, z, b, r, cut, k0) => { let d = 9, u = 0, near = 9; for (let i = k0; i < 3; i++) { const q = bone(x, y, z, b[i], b[i + 1], r[i], r[i + 1]); if (q < near) { near = q; u = i + part.t; } d = d > 8 ? q : smin(d, q, .0035); } info.u = u; return d - glove(u - cut); };
  const f = (x, y, z, want) => {
    let palm = 9; for (let i = 0; i < 4; i++) { const k = fingers[i][0], to = [lerp(wrist[0], k[0], .18), lerp(wrist[1], k[1], .22), lerp(wrist[2], k[2], .1)]; palm = smin(palm, bone(x, y, z, k, to, FR[i][0] + .0010, .0165), .010); }
    palm = smin(palm, bone(x, y, z, thumb[0], thumb[1], TR[0] + .002, TR[1] + .001), .014); palm = smin(palm, bone(x, y, z, thumb[0], wrist, TR[0], .0190), .016);
    palm = smin(palm, bone(x, y, z, web[0], web[1], .0085, .0080), .012); palm = smin(palm, bone(x, y, z, wrist, w2, .0225, .0175), .012) - .0011;
    for (let i = 0; i < 4; i++) palm = smin(palm, Math.hypot(x - bump[i][0], y - bump[i][1], z - bump[i][2]) - FR[i][0] * .88, .0045);
    let d = 9, best = 9, bu = 0, who = 0;
    for (let i = 0; i < 4; i++) { const q = digit(x, y, z, fingers[i], FR[i], CUT, 0); if (q < best) { best = q; bu = info.u; who = i; } d = d > 8 ? q : smin(d, q, .0012); }
    let all = smin(palm, d, .0075); const t = digit(x, y, z, thumb, TR, TCUT, 1); all = smin(all, t, .0055); if (t < best) { best = t; bu = info.u; who = 4; }
    if (want) { info.which = who; info.u = best < palm + .004 ? bu : 0; }
    return all;
  };
  return { f, info, crest: up, down };
}
// what it holds: the handle and the reel's stem, or the knob
const hold = (hand, x, y, z) => hand === RIGHT ? Math.min(bone(x, y, z, [0, 0, -.12], [0, 0, .12], .0112, .0112), bone(x, y, z, [0, -.012, 0], [0, -.054, .006], .006, .008)) : bone(x, y, z, [-.012, 0, 0], [.012, 0, 0], .0105, .0105);
// surface nets: one point in every cell the skin passes through
function skinMesh(hand, h = .0034) {
  const { f, info, crest, down } = field(hand), all = [...hand.fingers.flat(), ...hand.thumb, hand.wrist], lo = [0, 1, 2].map(k => Math.min(...all.map(p => p[k])) - .02), hi = [0, 1, 2].map(k => Math.max(...all.map(p => p[k])) + .02);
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
  const n = pos.length / 3, nor = new Float32Array(n * 3), mark = new Float32Array(n * 4), more = new Float32Array(n * 4), mid = V(...hand.fingers[1][0]).lerp(V(...hand.fingers[2][0]), .5), at0 = V(), e = .0006, G = V(), back = V(), ax = V(), rel = V(), side = V();
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    for (let p = 0; p < 2; p++) { const d = f(x, y, z); G.set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); if (!p) { x -= G.x * d; y -= G.y * d; z -= G.z * d; } }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor.set([G.x, G.y, G.z], i * 3); f(x, y, z, true);
    const thumb = info.which === 4, b = thumb ? hand.thumb : hand.fingers[info.which], u = info.u, cut = u - (thumb ? TCUT : CUT), A = V(...b[1]), B = V(...b[2]), C = V(...b[3]);
    ax.copy(C).sub(B); const len = ax.length(); ax.normalize(); back.copy(B).multiplyScalar(2).sub(A).sub(C); back.addScaledVector(ax, -back.dot(ax)).normalize();
    if (thumb) back.set(hand === LEFT ? -.35 : .25, hand === LEFT ? -.9 : 1, 0).addScaledVector(ax, -back.dot(ax)).normalize();
    rel.set(x, y, z).sub(B); const along = rel.dot(ax) / len, up = G.dot(back), nail = u > 1.8 && up > 0 ? .55 * (1 - (Math.abs(along - .82) / .38) ** 2.6 - ((1 - up * up) / .40) ** 1.5) : -1;
    const near = Math.min(...[1, 2].map(q => { const J = V(...b[q]), D = V(...b[q + 1]).sub(V(...b[q - 1])).normalize(); return Math.abs(rel.set(x, y, z).sub(J).dot(D)) + (rel.length() > .02 ? 1 : 0); }));
    mark.set([cut, Math.min(near, .02) * 1000, nail, u], i * 4);
    // where the seams run: along the sides of the fingers, and on round the edge of the hand
    const k = Math.min(2, Math.floor(u)), P = V(...b[k]), way = V(...b[k + 1]).sub(P), long = way.length(); way.normalize(); at0.set(x, y, z);
    side.crossVectors(ax.copy(B).sub(A), rel.copy(C).sub(B)); const over = V().crossVectors(side, way).normalize(); if (over.dot(back) < 0) over.negate(); if (thumb) over.copy(back).addScaledVector(way, -back.dot(way)).normalize();
    let run = 0; for (let q = 0; q < k; q++) run += V(...b[q]).distanceTo(V(...b[q + 1])); run += at0.clone().sub(P).dot(way);
    const w = thumb ? smooth(1.0, 1.25, u) : smooth(0, .45, u); rel.copy(at0).sub(mid);
    // how open to the sky: how soon something else comes near on the way out
    let open = 1; for (const [d, much] of [[.0035, .34], [.009, .32], [.020, .26]]) { const q = Math.min(f(x + G.x * d, y + G.y * d, z + G.z * d), hold(hand, x + G.x * d, y + G.y * d, z + G.z * d)); open -= much * clamp(1 - q / d); }
    open *= lerp(.35, 1, smooth(-.004, .020, V(...hand.wrist).sub(at0).dot(V(...hand.arm).sub(V(...hand.wrist)).normalize())));      // under the cuff
    more.set([lerp(rel.dot(crest), at0.sub(P).dot(over), w) * 1000, lerp(-rel.dot(down), run, w) * 1000, open, thumb || u > 2 ? along : 0], i * 4);
  }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('aHand', new THREE.BufferAttribute(mark, 4)); m.setAttribute('aMore', new THREE.BufferAttribute(more, 4)); m.setIndex(idx); return m;
}
// which: 'right' holds the rod (origin on its axis at the reel's foot), 'left' holds a reel handle's knob (origin at the knob).
// The group's `arm` turns about the wrist; `reach` is the way the forearm runs from it when nothing has moved
export function createHand(which) {
  const right = which === 'right', bones = right ? RIGHT : LEFT, group = new THREE.Group(), skin = new THREE.Mesh(skinMesh(bones), handMaterial(right ? [1, 1, 0, 1] : [1, 1, 1, 0])), arm = new THREE.Group(), cloth = createSleeve(bones, { mirror: !right, from: right ? [1, 0, 0, 1] : [1, 1, 1, 0] });
  arm.position.set(...bones.wrist); arm.add(cloth); group.add(skin, arm); group.arm = arm; group.reach = V(...bones.arm).sub(arm.position).normalize(); return group;
}
