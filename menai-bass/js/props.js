// Rocks in the tide and along the shore, boats at their moorings, and gulls.
import * as THREE from '../lib/three.module.min.js';
import { Shape, dress, fbm, noise, shared } from './air.js';
import { ROCKS, SPOTS, bankZ, clamp, depth, farZ, lerp, mulberry, shore, smooth } from './strait.js';
import { land, shoreMaterial } from './terrain.js';

// A rock in the tide, as heights: tilted beds that break off in steps, split by joints into blocks that have shifted, falling steeply at the edge
const DIP = .42, STRIKE = [.86, .51];        // the beds all lean the same way, as they do all along the strait
function joints(x, z, seed) {                // [which block, how near its edge]
  const X = Math.floor(x), Z = Math.floor(z); let a = 9, b = 9, id = 0;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const p = X + i, q = Z + j, d = Math.max(Math.abs(p + noise(p, q, seed) - x) * 1.1, Math.abs(q + noise(p, q, seed + 9) - z)); if (d < a) { b = a; a = d; id = noise(p, q, seed + 5); } else if (d < b) b = d; }
  return [id, b - a];
}
function rockTop(k, u, v) {
  const s = Math.floor(k.x * 3.7 + k.z * 11), a = Math.atan2(v, u); let cut = 1.12; for (let q = 0; q < 6; q++) { const c = Math.cos(a - q * 1.05 - noise(s, q, 3) * .9); if (c > .2) cut = Math.min(cut, (.82 + .32 * noise(s, q, 8)) / c); }
  const p = Math.hypot(u, v) / k.r / cut, w = u * STRIKE[0] + v * STRIKE[1], c = .62 * Math.sqrt(k.r), [id, e] = joints((u * STRIKE[0] + v * STRIKE[1]) / c, (v * STRIKE[0] - u * STRIKE[1]) / c * .7, s);
  let y = (p < 1 ? (k.h > 0 ? k.h * (1 - p ** 2.6) : k.h - .5 * p ** 2.4) : (k.h > 0 ? 0 : k.h - .5) - (p - 1) * k.r * 1.9) + (id - .45) * .62 * Math.min(1, .35 + k.r * .3) * (p < 1.3 ? 1 : .4);
  const step = .21 + .07 * k.r, t = (y + DIP * w) / step; y = (Math.floor(t) + smooth(.66, .97, t - Math.floor(t))) * step - DIP * w;
  y = Math.min(y, Math.max(k.h, k.h > 0 ? 0 : -.2) + .12) - .16 * (1 - smooth(0, .10, e)) + .07 * (fbm(u * 3.3 + s, v * 3.3, 2, 3) - .5); return y;
}
// how far a rock reaches out at height y towards angle a
export function rockAt(k, a, y) { for (let r = k.r * 1.6; r > .1; r -= .05) if (rockTop(k, Math.cos(a) * r, Math.sin(a) * r) > y) return r; return .1; }
const chip = (k, detail) => { const g = new THREE.IcosahedronGeometry(1, detail), s = new Shape(), seen = new Map(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), id = [x, y, z].map(v => Math.round(v * 999)).join(); if (!seen.has(id)) {
    // cut by flat planes, as rock breaks
    let d = 1; for (let q = 0; q < 11; q++) { const u = noise(q * 3.1, k * 7.7) * 12.566, w = noise(q * 5.3, k * 3.1, 4) * 2 - 1, h = Math.sqrt(1 - w * w), dot = x * Math.cos(u) * h + y * w + z * Math.sin(u) * h; if (dot > .1) d = Math.min(d, (.50 + .28 * noise(q, k, 9)) / dot); }
    d *= .95 + .16 * (fbm(x * 2.2 + k * 9, y * 2.2, z * 2.2, 4) - .4); seen.set(id, s.v(x * d, y * d * .78, z * d, 0, 1, 0)); } s.i.push(seen.get(id)); } return s; };
// edges sharp but not like cut glass: each corner's normal leans half way to its own face's
function crisp(g, k = .6) { const smoothN = g.toNonIndexed(), flat = smoothN.clone(); flat.computeVertexNormals(); const a = smoothN.attributes.normal.array, b = flat.attributes.normal.array; for (let i = 0; i < a.length; i += 3) { const x = a[i] + (b[i] - a[i]) * k, y = a[i + 1] + (b[i + 1] - a[i + 1]) * k, z = a[i + 2] + (b[i + 2] - a[i + 2]) * k, l = Math.hypot(x, y, z) || 1; a[i] = x / l; a[i + 1] = y / l; a[i + 2] = z / l; } return smoothN; }
function rocks(scene, mat) {
  const s = new Shape(), A = 44, rs = [.02, .16, .3, .42, .52, .61, .69, .76, .82, .87, .92, .97, 1.02, 1.08, 1.15, 1.25, 1.4, 1.7, 2.3], r = mulberry(19), M = new THREE.Matrix4(), chips = [0, 1, 2, 3].map(k => chip(k, k % 2).build(true));
  for (const k of ROCKS) { const D = depth(k.x, k.z) + .3, base = s.count, W = rs.length;
    for (let i = 0; i <= A; i++) for (const q of rs) { const a = i / A * 6.28318 + (i % A ? .05 * Math.sin(q * 40 + i) : 0), u = Math.cos(a) * q * k.r, v = Math.sin(a) * q * k.r; s.v(k.x + u, Math.max(-D, rockTop(k, u, v)), k.z + v, 0, 1, 0); }
    for (let i = 0; i < A; i++) for (let j = 0; j < W - 1; j++) { const p = base + i * W + j; s.i.push(p, p + W, p + 1, p + 1, p + W, p + W + 1); }
    // broken stones about its foot
    if (k.h > 0) for (let i = 0; i < 5 + k.r * 5; i++) { const a = r() * 6.283, d = k.r * (.86 + .42 * r()), z = k.r * (.10 + .20 * r() ** 2); M.compose(new THREE.Vector3(k.x + Math.cos(a) * d, -z * .55 + .34 * r() * z + .05, k.z + Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() - .5, r() * 6.283, .42)), new THREE.Vector3(z * (1 + .7 * r()), z * (.7 + .4 * r()), z)); s.add(chips[i % 4], M, [.8 + .3 * r(), .8 + .3 * r(), .8 + .25 * r()]); } }
  const m = new THREE.Mesh(crisp(s.build(true)), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.rock = true; scene.add(m);
}
// loose rock along both edges
function boulders(scene, mat) {
  const r = mulberry(21), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3(), c = new THREE.Color(), out = [];
  const shapes = [0, 1, 2, 3, 4, 5, 6, 7].map(k => crisp(chip(k, k < 3 ? 2 : k < 6 ? 1 : 0).build(true), k < 3 ? .45 : .6));
  const lists = {}, put = (id, k, x, z, s, sink) => (lists[id + k] ||= { k, list: [] }).list.push([x, land(x, z) - s * sink, z, s, r() * 6.283, (r() - .5) * .7, r()]);
  for (let i = 0; i < 560; i++) { const x = -106 + 188 * r(), b = -1.6 + 5.4 * r() ** 1.4, z = bankZ(x) - b, s = .16 + .85 * r() ** 3.2; if (fbm(x * .11, 5, z * .3, 2) < .40) continue;
    const d = Math.min(...SPOTS.map(p => Math.hypot(x - p.x, z - p.z))); if (d < 3.4 + s * 1.5) continue; put(x < -20 ? 'a' : 'b', i % 3 + (s < .34 ? 3 : 0), x, z, s, .25); }
  for (const p of SPOTS) for (const [lat, back, z] of [[-2.35, .5, .62], [2.4, .35, .70], [-2.7, -.35, .55], [2.75, -.6, .5], [-2.15, 1.35, .42], [2.3, 1.5, .45], [-3.3, .2, .5], [3.4, .3, .6]]) { const c = Math.cos(p.yaw), q = Math.sin(p.yaw), x = p.x + c * lat + q * back, w = p.z - q * lat + c * back; put(x < -20 ? 'a' : 'b', Math.abs(Math.round(lat * 10)) % 3, x, w, z, z > .5 ? .12 : .25); }
  for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = 15.2 + 3.2 * r(), x = -64 + Math.cos(a) * d * (1 + .1 * Math.sin(2 * a + .6)), z = 27 + Math.sin(a) * d * (1 + .1 * Math.sin(2 * a + .6)); if (Math.abs(shore(x, z)) < 1.6) put('i', i % 3 + (i % 4 ? 3 : 0), x, z, i % 4 ? .2 + .3 * r() : .5 + .8 * r(), .3); }
  for (let i = 0; i < 420; i++) { const x = -250 + 500 * r(), z = farZ(x) - 1 + 4.5 * r(); put('f', i % 9 ? 6 + i % 2 : 4, x, z, .4 + 2.1 * r() ** 2.4, .3); }
  for (const id in lists) { const { k, list } = lists[id], m = new THREE.InstancedMesh(shapes[k], mat, list.length); list.forEach((t, i) => { M.compose(P.set(t[0], t[1], t[2]), Q.setFromEuler(E.set(t[5], t[4], t[5] * .8)), Z.set(t[3] * (.8 + .6 * t[6]), t[3] * (.75 + .3 * t[6]), t[3])); m.setMatrixAt(i, M); const g = (id[0] === 'f' ? .5 : .75) + .35 * t[6]; m.setColorAt(i, c.setRGB(g, g, g)); });
    m.userData.full = list.length; m.castShadow = id[0] !== 'f'; m.receiveShadow = m.castShadow; m.computeBoundingSphere(); m.layers.set(id[0] === 'a' || id[0] === 'b' ? 1 : 0); scene.add(m); out.push(m); }
  return out;
}

// a clinker rowing boat, bow along +x
function boat(hull, trim) {
  const s = new Shape(), L = 4.1, N = 14, K = 7, half = (t, k) => { const f = Math.pow(Math.sin(Math.PI * clamp(.5 + t * .5 * (t > 0 ? 1 : .62), 0, 1)), .62), w = k / (K - 1); return .78 * f * Math.pow(w, .42); }, keel = t => .02 + .20 * Math.max(t, 0) ** 3 + .05 * t * t, rail = t => .52 + .26 * Math.max(t, 0) ** 2 + .07 * t * t;
  for (const [inn, col] of [[0, hull], [1, [.33, .25, .16]]]) for (const sd of [1, -1]) { const b = s.count;
    for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; for (let k = 0; k < K; k++) for (const e of [0, 1]) { const w = (k + e * .98) / K, y = lerp(keel(t), rail(t), w) + inn * .02 * (1 - w), z = (half(t, Math.min(k + e, K - 1) * (K - 1) / K + .3) + (e ? 0 : .018)) * (1 - inn * .05); s.v(t * L / 2, y - .16, z * sd, 0, 1, 0, 0, 0, k === K - 1 ? trim : col); } }
    const W = K * 2; for (let i = 0; i < N; i++) for (let k = 0; k < W - 1; k++) { const p = b + i * W + k, q = p + W; if ((sd > 0) !== !!inn) s.i.push(p, q, p + 1, p + 1, q, q + 1); else s.i.push(p, p + 1, q, p + 1, q + 1, q); } }
  const wood = [.36, .27, .17]; for (const [x, w] of [[-1.35, .5], [-.2, .74], [.95, .62]]) s.box(x - .13, .2, -w, x + .13, .235, w, wood);
  s.box(-L / 2 - .02, -.1, -.5, -L / 2 + .03, .44, .5, hull); s.box(-L / 2 - .22, -.5, -.1, -L / 2 - .02, .22, .1, [.05, .05, .055]); s.box(-L / 2 - .3, .2, -.14, -L / 2 + .05, .62, .14, [.12, .13, .14], .8, .8);
  return s.build(true);
}
const MOORED = [{ x: -19, z: 52, h: [.10, .17, .22], t: [.62, .60, .54] }, { x: 27, z: 60, h: [.60, .58, .52], t: [.16, .22, .20] }, { x: -47, z: 50, h: [.30, .09, .07], t: [.6, .58, .5] }];
function boats(scene) {
  const mat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide })), all = MOORED.map(b => { const m = new THREE.Mesh(boat(b.h, b.t), mat); m.position.set(b.x, 0, b.z); scene.add(m); return m; });
  const s = new Shape(), bs = new THREE.SphereGeometry(.24, 14, 10); for (const b of MOORED) s.add(bs, new THREE.Matrix4().makeTranslation(b.x, .07, b.z), [.55, .13, .05]); scene.add(new THREE.Mesh(s.build(), mat)); let tide = 1, yaw = null;
  return { set(k, v) { tide = v; }, update(dt, t) { all.forEach((m, i) => { const to = (tide > 0 ? Math.PI : 0) + .16 * Math.sin(t * .13 + i * 2) + .07 * Math.sin(t * .31 + i) + (Math.abs(tide) < .4 ? 1.1 * Math.sin(t * .03 + i * 2.2) : 0), b = MOORED[i], a = m.userData.a = m.userData.a === undefined ? to : lerp(m.userData.a, to, Math.min(1, dt * .4));
    m.rotation.set(.035 * Math.sin(t * 1.1 + i), a, .018 * Math.sin(t * .8 + i * 3)); m.position.set(b.x - Math.cos(a) * 2.7, .02 + .02 * Math.sin(t * .9 + i), b.z + Math.sin(a) * 2.7); }); } };
}

// herring gulls: some on the rocks, some on the wing. Wings beat in the shader
function gulls(scene) {
  const s = new Shape(), W = [.86, .86, .85], G = [.38, .41, .45], K = [.03, .03, .035], Y = [.62, .42, .05];
  s.tube([[-.30, .02, 0, .012], [-.2, .015, 0, .05], [-.05, 0, 0, .082], [.09, .012, 0, .08], [.18, .035, 0, .052], [.235, .055, 0, .046], [.275, .055, 0, .034], [.292, .05, 0, .012]], 9, W); s.tube([[.285, .05, 0, .013], [.345, .036, 0, .006]], 5, Y);
  s.quad([-.2, .012, -.04], [-.42, .01, -.075], [-.42, .01, .075], [-.2, .012, .04], W); const legs = s.count; s.box(-.01, -.2, .02, .005, -.05, .034, Y); s.box(-.01, -.2, -.034, .005, -.05, -.02, Y); const legsEnd = s.count, wings = s.count;
  const SPAN = [0, .16, .34, .5, .62, .70], LEAD = [.10, .15, .17, .10, .0, -.12], CH = [.24, .235, .2, .15, .10, .02];
  for (const d of [1, -1]) for (let i = 0; i < SPAN.length - 1; i++) { const a = [LEAD[i], .035, d * (SPAN[i] + .04)], b = [LEAD[i + 1], .035, d * (SPAN[i + 1] + .04)], c = [LEAD[i + 1] - CH[i + 1], .03, b[2]], e = [LEAD[i] - CH[i], .03, a[2]]; s.quad(a, b, c, e, i >= 3 ? K : G, [0, 0, 1, 1], [0, 1, 0]); }
  const g = s.build(), n = g.attributes.position.count, part = new Float32Array(n); for (let i = 0; i < n; i++) part[i] = i >= wings ? 1 : i >= legs && i < legsEnd ? 2 : 0; g.setAttribute('part', new THREE.BufferAttribute(part, 1));
  const FLY = 6, seat = ROCKS.filter(r => r.h > .5), count = FLY + 4, fl = new Float32Array(count * 2), mat = dress(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { glow: .2, soft: true, head: 'attribute float part; attribute vec2 fl;',
    vertex: `if (part > .5 && part < 1.5) { float w = abs(position.z), sd = sign(position.z); if (fl.x < .5) { transformed = vec3(position.x * .75 - w * .52 + .02, .062 - w * .055, sd * (.070 + .02 * sin(w * 4.))); }
      else { float b = sin(uTime * 7.5 + fl.y * 9.) * smoothstep(-.1, .7, sin(uTime * .37 + fl.y * 5.)), a = .16 + b * .5; transformed.y += w * a - w * w * (.35 + b * .25); transformed.z *= 1. - .12 * abs(a); } } if (part > 1.5 && fl.x > .5) transformed.y += .16;` });
  const m = new THREE.InstancedMesh(g, mat, count), r = mulberry(3), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Z = new THREE.Vector3(1, 1, 1);
  const birds = Array.from({ length: FLY }, (_, i) => ({ x: [-30, 5, 36, 20, -48, 0][i], z: 34 + 34 * r(), R: 9 + 20 * r(), y: 7 + 14 * r(), w: (i % 2 ? 1 : -1) * (.20 + .12 * r()), p: r() * 6 }));
  for (let i = 0; i < count; i++) { fl[i * 2] = i < FLY ? 1 : 0; fl[i * 2 + 1] = r(); } g.setAttribute('fl', new THREE.InstancedBufferAttribute(fl, 2)); m.frustumCulled = false; m.layers.set(1); scene.add(m);
  const sit = seat.slice(0, 4); let perch = null;
  return { rocks: sit, update(dt, t) {
    birds.forEach((b, i) => { const a = b.p + t * b.w, cx = b.x + 12 * Math.sin(t * .021 + i), e = b.R * (1 + .25 * Math.sin(a * .5)); E.set(0, -a - (b.w > 0 ? Math.PI / 2 : -Math.PI / 2), 0); E.x = b.w > 0 ? .42 : -.42; E.order = 'YXZ'; M.compose(P.set(cx + Math.cos(a) * e, b.y + 1.6 * Math.sin(t * .23 + i * 2), b.z + Math.sin(a) * e * .7), Q.setFromEuler(E), Z.setScalar(1.15)); m.setMatrixAt(i, M); });
    perch ||= sit.map(k => { let best = [0, -9, 0]; for (let u = -.6; u <= .6; u += .1) for (let v = -.6; v <= .6; v += .1) { const y = Math.min(...[[0, 0], [.12, 0], [-.12, 0], [0, .12], [0, -.12]].map(o => rockTop(k, u * k.r + o[0], v * k.r + o[1]))); if (y > best[1]) best = [u * k.r, y, v * k.r]; } return best; });
    sit.forEach((k, i) => { E.set(0, 2.2 + i * 1.7 + .35 * Math.sin(t * .11 + i * 3), .12); M.compose(P.set(k.x + perch[i][0], perch[i][1] + .24, k.z + perch[i][2]), Q.setFromEuler(E), Z.setScalar(1.1)); m.setMatrixAt(FLY + i, M); }); m.instanceMatrix.needsUpdate = true; } };
}

export function createProps(renderer, scene) {
  const mat = shoreMaterial(renderer, { tri: true }); rocks(scene, mat);
  const loose = boulders(scene, mat), b = boats(scene), g = gulls(scene);
  return { set(k, tide) { b.set(k, tide); }, update(dt, t) { b.update(dt, t); g.update(dt, t); }, quality(n) { for (const m of loose) m.count = Math.round(m.userData.full * [.4, .55, 1][n]); } };
}
