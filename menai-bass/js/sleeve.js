// A waterproof jacket's sleeve: the folds of js/sleevedata.js laid along an arm, a stitched cuff, and the strap that draws it in.
import * as THREE from '../lib/three.module.min.js';
import { clamp, lerp, smooth } from './strait.js';
import { flip, Parts, sheet, tube, V } from './modelkit.js';
import { sleeveMaterial } from './handlook.js';
import { AROUND, ALONG, LONG, SCALE, TWIST, FOLDS } from './sleevedata.js';

const CLOTH = 0x3f4630, TRIM = 0x23271c, DARK = 0x15181a, SLIM = .95;
let data = null;
const folds = () => data ||= Int8Array.from(atob(FOLDS), c => c.charCodeAt(0) << 24 >> 24);
// arm: { wrist, arm } in the hand's space; the mesh comes back with its origin at the wrist. mirror: for the left
export function createSleeve({ wrist, arm }, { mirror = false, from = [0, 0, 0, 0] } = {}) {
  const F = folds(), dir = V(...arm).sub(V(...wrist)).normalize(), up = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), out = V().crossVectors(dir, up).multiplyScalar(mirror ? -1 : 1), parts = new Parts();
  const lay = (x, y, z) => { const p = V().addScaledVector(dir, x - .006).addScaledVector(up, y * SLIM).addScaledVector(out, z * SLIM * 1.05); p.y -= .10 * x * x; return p; };
  const node = (i, j, up1 = 0) => { const k = (j * AROUND + (i % AROUND + AROUND) % AROUND) * 4, s = j / ALONG * LONG, a = i / AROUND * Math.PI * 2 + TWIST * j / ALONG, R = lerp(.0345, .056, smooth(0, .36, s)) + up1, q = SCALE / 127; return lay(s + F[k] * q, Math.cos(a) * R + F[k + 1] * q, Math.sin(a) * R + F[k + 2] * q); };
  // the cloth between the points that are known; lift: stand off it
  const on = (u, s, lift = 0) => { const x = u * AROUND, y = clamp(s / LONG, 0, .999) * ALONG, i = Math.floor(x), j = Math.floor(y); return node(i, j, lift).lerp(node(i + 1, j, lift), x - i).lerp(node(i, j + 1, lift).lerp(node(i + 1, j + 1, lift), x - i), y - j); };
  const add = (geo, color, kind, rough, open = 1) => parts.add(geo, { color, rough, metal: open, grain: kind });
  const face = (...o) => { const g = sheet(...o); if (mirror) { flip(g); const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; } return g; };      // a sheet laid on a mirrored arm comes out inside out

  // the shell. one more column than the data, so that the seam's millimetres do not run backwards across the join
  const W = AROUND + 1, pos = new Float32Array(W * (ALONG + 1) * 3), nor = pos.slice(), uv = new Float32Array(W * (ALONG + 1) * 2), idx = [], open = [], a = V(), b = V();
  for (let j = 0; j <= ALONG; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i; node(i, j).toArray(pos, k * 3); a.copy(node(i + 1, j)).sub(node(i - 1, j)); b.copy(node(i, Math.min(j + 1, ALONG))).sub(node(i, Math.max(j - 1, 0))); a.cross(b).normalize().multiplyScalar(mirror ? -1 : 1).toArray(nor, k * 3);
    uv.set([i / AROUND * 270, j / ALONG * LONG * 1000], k * 2); open.push(.25 + .75 * F[(j * AROUND + i % AROUND) * 4 + 3] / 127);
    if (i < AROUND && j < ALONG) idx.push(k, k + 1, k + W + 1, k, k + W + 1, k + W);
  }
  const shell = new THREE.BufferGeometry(); shell.setAttribute('position', new THREE.BufferAttribute(pos, 3)); shell.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); shell.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); shell.setIndex(idx);
  if (mirror) flip(shell); add(shell, CLOTH, 0, .70); open.forEach((v, k) => shell.attributes.aPbr.setY(k, v));
  // inside the cuff, and its rolled edge
  const ring = (s, lift, r) => tube(Array.from({ length: 49 }, (_, i) => on(i / 48, s, lift)), r, { seg: 6 });
  add(face(30, 3, (u, v) => on(1 - u % 1, .001 + .03 * v, -.0022).toArray(), { closed: true }), DARK, 3, .95, .25); add(ring(.0008, -.0009, .0013), TRIM, 3, .7);

  // the strap round the cuff: loop pile sewn on to it, and over that a tab with a moulded rubber end to pull
  const strip = (u0, u1, s0, s1, lift, thick, round, nu = 30) => { const mid = (s0 + s1) / 2, half = (s1 - s0) / 2, sec = [[-1, 0], [-1, .75], [-.93, 1], [-.5, 1.06], [0, 1.08], [.5, 1.06], [.93, 1], [1, .75], [1, 0]];
    return face(nu, 8, (u, v) => { u = 1 - (1 - u) ** 2; const k = v * 8, i = Math.min(7, Math.floor(k)), t = k - i, q = [0, 1].map(e => lerp(sec[i][e], sec[i + 1][e], t)), end = Math.min(1, (1 - u) * (u1 - u0) * .21 / round), narrow = Math.sqrt(clamp(end * (2 - end))); return on(lerp(u0, u1, u), mid + q[0] * half * lerp(.0, 1, narrow), lift + q[1] * thick * (end < .02 ? .2 : 1)).toArray(); }, { uv: (u, v) => [lerp(u0, u1, 1 - (1 - u) ** 2) * 210, 100 + v * 24] }); };
  add(strip(-.30, .15, .0085, .0275, .0002, .0011, .002), 0x1b1e1f, 1, .95);
  add(strip(-.42, .035, .0075, .0285, .0014, .0018, .007), CLOTH, 3, .6); add(strip(-.055, .058, .0070, .0290, .0032, .0017, .0095, 20), DARK, 2, .42);
  for (const u of [-.012, .002, .016, .030]) add(tube(Array.from({ length: 7 }, (_, i) => on(u, .0112 + i * .00225, .0051)), t => .0007 * Math.sqrt(clamp(4.4 * t * (1 - t) + .05)), { seg: 6 }), DARK, 2, .5);
  const m = new THREE.Mesh(parts.build(), sleeveMaterial(from)); return m;
}
