// The woods on both banks in winter: bare oak, ash, beech and birch, a few brown leaves held on, and Scots pine, all rimed and
// with snow on their upper sides. Grown by rule from a trunk, limbs and sprays of twigs or needles drawn on canvas.
// Close trees are full; those over the water are made of fewer, larger sprays.
import * as THREE from '../lib/three.module.min.js';
import { Shape, dress, fbm } from './air.js';
import { ISLAND, SPOTS, bankZ, clamp, farZ, islandDist, mulberry } from './strait.js';
import { land } from './terrain.js';
import { frosted } from './frost.js';

const S = 1024, TINT = [[.92, .93, .88], [1.0, .95, .84], [.90, .95, .98], [.8, .92, 1.1], [.95, .90, .76], [1.06, .95, .80], [.98, .90, .92]];     // oak, oak, ash, pine, bush, beech, birch
function atlas(renderer) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), r = mulberry(11), R = (a, b) => a + (b - a) * r();
  const leaf = (x, y, a, l, w, col, lobes) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, R(.45, 1)); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
    if (lobes) { for (let k = 1; k <= 7; k++) g.lineTo(l * k / 7, w * Math.sin(k / 7 * 2.9) * (k % 2 ? 1 : .68)); for (let k = 6; k >= 0; k--) g.lineTo(l * k / 7, -w * Math.sin(k / 7 * 2.9) * (k % 2 ? 1 : .68)); }
    else { g.quadraticCurveTo(l * .5, w * 1.7, l, 0); g.quadraticCurveTo(l * .5, -w * 1.7, 0, 0); }
    g.fill(); g.strokeStyle = 'rgba(190,160,110,.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .9, 0); g.stroke(); g.restore(); };
  // a spray: twigs fanning from the middle, leaves in three layers, the back ones dark
  const spray = (ox, oy, draw) => { g.save(); g.beginPath(); g.rect(ox, oy, 512, 512); g.clip(); g.translate(ox + 256, oy + 256); draw(); g.restore(); };
  const twigs = (n, len, put) => { const out = []; for (let i = 0; i < n; i++) { let a = i / n * 6.283 + R(-.4, .4), x = R(-30, 30), y = R(-30, 30); const L = len * R(.55, 1); g.strokeStyle = `rgba(62,52,40,1)`; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 9; k++) { a += R(-.32, .32); x += Math.cos(a) * L / 9; y += Math.sin(a) * L / 9; g.lineTo(x, y); out.push([x, y, a, k / 9]); } g.stroke(); } for (let layer = 0; layer < 3; layer++) for (const t of out) put(t, layer); };
  // a bare spray: one bough forking again and again from the middle of its lower edge into fine twigs. held: how many brown leaves still hang on
  const bare = (tone, held) => { const ends = [], fork = (x, y, a, L, w, n) => { const v = R(.8, 1.2) * (1.25 - w * .06); g.strokeStyle = `rgb(${tone[0] * v | 0},${tone[1] * v | 0},${tone[2] * v | 0})`; g.lineWidth = Math.max(w, 1.25); g.beginPath(); g.moveTo(x, y); const kids = [];
      for (let k = 0; k < 5; k++) { a += R(-.16, .16); x += Math.cos(a) * L / 5; y += Math.sin(a) * L / 5; g.lineTo(x, y); if (k) kids.push([x, y, a]); } g.stroke(); if (n > 0) for (const [i, q] of kids.entries()) if (r() < .60) fork(q[0], q[1], q[2] + (i % 2 ? 1 : -1) * R(.35, .85), L * R(.5, .74), w * .6, n - 1); if (n > 0) fork(x, y, a, L * .7, w * .7, n - 1); else ends.push([x, y, a]); };
    for (let i = -2; i < 3; i++) fork(R(-24, 24), -246, Math.PI / 2 + i * .34 + R(-.1, .1), R(120, 158), 5, 3);
    for (const [x, y, a] of ends) if (r() < held) { const v = R(.7, 1.25); leaf(x, y, a + R(-1, 1), R(13, 22), R(5, 7), `rgb(${122 * v | 0},${80 * v | 0},${46 * v | 0})`, true); } };
  spray(0, 0, () => bare([84, 77, 64], .16)); spray(512, 0, () => bare([88, 81, 73], 0));
  spray(0, 512, () => twigs(15, 205, ([x, y, a, k], l) => { if (k < .2) return; for (let i = 0; i < 26; i++) { const b = a + R(-1.25, 1.25), L = R(20, 36), v = [.45, .72, 1][l] * R(.75, 1.2); g.strokeStyle = `rgb(${62 * v | 0},${80 * v | 0},${58 * v | 0})`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * L, y + Math.sin(b) * L); g.stroke(); } }));
  for (let y = 0; y < 512; y += 2) for (let x = 0; x < 512; x += 4) { const pine = x >= 256, q = x % 256, n = fbm(q * .055, y * .011, pine ? 5 : 1, 4), f = Math.abs(2 * fbm(q * .09, y * .016, 9, 3) - 1), v = (.45 + .9 * n) * (.45 + .75 * Math.min(1, f * 4));
    g.fillStyle = pine ? `rgb(${128 * v | 0},${86 * v | 0},${60 * v | 0})` : `rgb(${92 * v | 0},${86 * v | 0},${74 * v | 0})`; g.fillRect(512 + x, 512 + y, 4, 2); }
  // clear pixels take the leaves' colour, so that the edges do not go dark far off
  const d = g.getImageData(0, 0, S, S).data, px = new Uint8Array(d.buffer.slice(0));
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 30) { const y = (i / 4 / S | 0) >= 512; px[i] = y ? 44 : 82; px[i + 1] = y ? 58 : 75; px[i + 2] = y ? 42 : 64; }
  const t = new THREE.DataTexture(px, S, S); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const CELL = { bush: [.004, .004, .496, .496], beech: [.004, .004, .496, .496], birch: [.504, .004, .996, .496], oak: [.004, .004, .496, .496], ash: [.504, .004, .996, .496], pine: [.004, .504, .496, .996] }, BARK = [.505, .505, .745, .995], PINEBARK = [.755, .505, .995, .995];

// one tree. full 0..1: how much there is of it
function grow(kind, full, seed) {
  const bush = kind === 'bush', r = mulberry(seed), R = (a, b) => a + (b - a) * r(), s = new Shape(), pine = kind === 'pine', birch = kind === 'birch', H = { bush: 4, pine: 15, ash: 14, oak: 11.5, beech: 15, birch: 12.5 }[kind] * (1 + .12 * Math.sin(seed)), lobes = [];
  const bark = p => { const k = (full < .5 ? .5 : 1) * (.55 + .45 * clamp(p[1] / H * 1.4)); return pine && p[1] > H * .45 ? [1.14 * k, .95 * k, .84 * k] : [k, k, k]; }, sides = full > .6 ? 7 : full > .3 ? 4 : 3, uv = pine ? PINEBARK : BARK;
  if (bush) for (let i = 0; i < 9; i++) { const a = i * 2.4, d = .55 * Math.sqrt(i); lobes.push([Math.cos(a) * d, 1.1 + 1.7 * r() * (1 - i / 14), Math.sin(a) * d, R(.9, 1.4), R(.8, 1.2)]); }
  const lx = R(-.6, .6), lz = R(-.6, .6), top = H * { pine: .86, ash: .72, birch: .86, beech: .6 }[kind] || H * .5, tr = birch ? .14 : pine ? .24 : kind === 'ash' ? .26 : .36, at = k => [lx * k + .18 * Math.sin(k * 5 + seed), top * k, lz * k + .16 * Math.sin(k * 4)];
  if (!bush) s.tube([[0, -.6, 0, tr * 1.7], [0, .15, 0, tr * 1.25], ...[.16, .4, .7, 1].map(k => [...at(k), tr * (1.02 - .72 * k)])], sides, bark, uv);
  const limbs = { bush: 0, pine: 9, ash: 9, birch: 14, beech: 13 }[kind] ?? 10;
  for (let i = 0; i < limbs; i++) {
    const k = pine ? .55 + .45 * (i + r()) / limbs : (birch ? .16 : kind === 'beech' ? .22 : kind === 'ash' ? .34 : .36) + (birch ? .84 : kind === 'beech' ? .78 : .62) * (i + .4) / limbs, a = i * 2.4 + R(-.4, .4), b = at(k), up = pine ? R(-.05, .3) : R(.25, .75) * (.5 + k * .8) + (i > limbs - 3 ? .9 : 0);
    const L = pine ? R(1.6, 3.3) * (1.35 - k * .55) : (birch ? R(1.3, 2.3) * (1.5 - k) : kind === 'ash' ? R(2.3, 3.7) : R(3.2, 5)) * (1.25 - .6 * Math.abs(k - .6)), rad = tr * (.42 - .16 * k), pts = [[...b, rad]]; let x = b[0], y = b[1], z = b[2], dir = a, u = up;
    for (let j = 1; j <= 3; j++) { dir += R(-.35, .35); u += pine ? .05 : R(-.1, .2); const q = L / 3 / Math.hypot(1, u); x += Math.cos(dir) * q; z += Math.sin(dir) * q; y += u * q; pts.push([x, y, z, rad * (1 - j * .28)]);
      if (j > 1) { const e = pine ? [R(1.0, 1.6), R(.35, .6)] : birch ? [R(.8, 1.3), R(.9, 1.5)] : [R(1.25, 2.2), R(.95, 1.7)]; lobes.push([x + R(-.4, .4), y + e[1] * .35, z + R(-.4, .4), e[0], e[1]]); } }
    if (full > .2 || (pine && i % 3 === 0)) s.tube(full > .6 ? pts : [pts[0], pts[3]], full > .6 ? 4 : 3, bark, uv);
  }
  if (!pine && !bush) { const t = at(1); lobes.push([t[0], H - 1.6, t[2], 1.9, 1.5]); if (kind === 'oak') lobes.push([t[0] + 1, H - 2.8, t[2] - .8, 2.2, 1.6]); }
  let cx = 0, cy = 0, cz = 0; for (const l of lobes) { cx += l[0]; cy += l[1]; cz += l[2]; } cx /= lobes.length; cy /= lobes.length; cz /= lobes.length;
  const cards = Math.round((bush ? 90 : pine ? 150 : full < .5 ? 350 : 230) * full), size = (pine ? .92 : full < .5 ? .92 : 1.1) / Math.pow(full, .42), c = CELL[kind], reach = Math.max(...lobes.map(l => Math.hypot(l[0] - cx, l[1] - cy, l[2] - cz) + l[3] * .8));
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Vector3(), Z = new THREE.Vector3();
  for (let i = 0; i < cards; i++) {
    const l = lobes[i % lobes.length]; let dx, dy, dz, d; do { dx = R(-1, 1); dy = R(-1, 1); dz = R(-1, 1); d = Math.hypot(dx, dy, dz); } while (d > 1 || d < .35 || (dy < -.45 && r() < .7));
    const px = l[0] + dx * l[3], py = l[1] + dy * l[4], pz = l[2] + dz * l[3];
    N.set(dx * .9 + R(-.6, .6), dy * .8 + R(-.2, .9), dz * .9 + R(-.6, .6)).normalize(); if (pine) N.y += .8, N.normalize();
    if (pine) { X.set(R(-1, 1), R(-1, 1) * .5, R(-1, 1)).cross(N).normalize(); Y.crossVectors(N, X); }
    else { Y.set((px - cx) / reach + dx * .6 + R(-.4, .4), .55 + (py - cy) / reach + dy * .4 + R(-.2, .3), (pz - cz) / reach + dz * .6 + R(-.4, .4)).normalize(); X.set(R(-1, 1), R(-.3, .3), R(-1, 1)).cross(Y).normalize(); }      // twigs grow outwards and up
    const h = size * R(.72, 1.25);
    const deep = Math.hypot(px - cx, py - cy, pz - cz) / reach, base = pine ? clamp(.10 + .72 * deep * deep + .24 * dy + .34 * (py - cy) / (H * .3), .10, 1.35) * R(.85, 1.12) : (.28 + .28 * deep + .32 * clamp(py / H)) * R(.8, 1.15), warm = R(-.07, .09);
    const quad = s.count; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const h2 = pine ? h : h * 1.18, u2 = pine ? u : u * .68, qx = px + X.x * u2 * h + Y.x * v * h2, qy = py + X.y * u2 * h + Y.y * v * h2, qz = pz + X.z * u2 * h + Y.z * v * h2;
      Q.set((qx - l[0]) / l[3] * .55 + (qx - cx) / reach * .8, (qy - l[1]) / l[4] * .55 + (qy - cy) / reach * .8 + .25, (qz - l[2]) / l[3] * .55 + (qz - cz) / reach * .8).normalize(); if (!pine) Q.multiplyScalar(.45).add(Z.set(0, .62, 0)).normalize();      // twigs catch light from all round
      s.v(qx, qy, qz, Q.x, Q.y, Q.z, u < 0 ? c[0] : c[2], v < 0 ? c[1] : c[3], [base * (1 + warm), base, base * (1 - warm)]); }
    s.i.push(quad, quad + 1, quad + 2, quad, quad + 2, quad + 3);
  }
  return s.build();
}

export function createTrees(renderer, scene) {
  const map = atlas(renderer), mat = frosted(dress(new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: .42, alphaToCoverage: true }), { glow: .28, sway: .005, soft: true,
    alpha: `if (vMapUv.x < .5 || vMapUv.y < .5) { vec2 mx = dFdx(vMapUv) * ${S}., my = dFdy(vMapUv) * ${S}.; float mip = max(0., .5 * log2(max(dot(mx, mx), dot(my, my)) + 1e-6));
      vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); diffuseColor.a *= (1. + mip * (vMapUv.y < .5 ? .26 : .30)) * smoothstep(.04, .34, abs(dot(fn, normalize(vViewPosition)))); }` }), { snow: .82, frost: .075, edge: .52, scale: 1.6, by: 'vMapUv.y < .5 ? .15 : vMapUv.x < .5 ? 1. : .5' });
  const kinds = ['oak', 'oak', 'ash', 'pine', 'bush', 'beech', 'birch'], full = [.85, .27, .1], protos = full.map((f, l) => kinds.map((k, i) => grow(k, f, 31 + i * 7 + l * 0)));
  const r = mulberry(5), lots = new Map(), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = new THREE.Vector3(), col = new THREE.Color(), blobs = [];
  const add = (lot, lod, kind, x, z, size, layer = 0, sink = .1) => { const id = [lot, lod, kind, layer].join(); if (!lots.has(id)) lots.set(id, { lod, kind, layer, list: [] });
    const y = land(x, z) - sink, s = size * (.68 + .62 * r()); lots.get(id).list.push([x, y, z, s * (.88 + .28 * r()), s, r() * 6.283, (r() - .5) * .09, r(), r()]); };
  const pick = (x, z, pines) => { const n = fbm(x * .03, 3, z * .03, 2) + (r() - .5) * .5; const q = r(); return n > .74 - pines ? 3 : n > .60 ? (q < .5 ? 2 : 6) : n > .48 ? (q < .55 ? 5 : 2) : n > .38 ? (q < .5 ? 0 : 1) : q < .4 ? 6 : q < .7 ? 0 : 5; };
  // our own bank: the wood stands back from the rocks, and well clear of where you cast
  for (let x = -112; x < 92; x += 4.6) for (let row = 0; row < 8; row++) { const px = x + (r() - .5) * 4, b = 6.2 + row * 5.2 + (r() - .5) * 3.4, z = bankZ(px) - b; if (Math.abs(px - 58) < 7) continue;
    if (SPOTS.some(s => Math.hypot(px - s.x, z - s.z) < 9.5) || fbm(px * .06, 8, z * .06, 2) < .30) continue;
    const near = Math.min(...SPOTS.map(s => Math.hypot(px - s.x, z - s.z))); add('n' + Math.floor((px + 112) / 52), row < 2 && near < 40 ? 0 : 1, pick(px, z, px < -45 ? .16 : 0), px, z, row === 0 ? .72 : .95, 1); }
  for (let i = 0; i < 230; i++) { const x = -110 + 198 * r(), z = bankZ(x) - 5 - 9 * r(); if (Math.abs(x - 58) < 6 || SPOTS.some(s => Math.hypot(x - s.x, z - s.z) < 8) || fbm(x * .1, 2, z * .1, 2) < .44) continue; add('n' + Math.floor((x + 112) / 52), 1, 4, x, z, .45 + .5 * r(), 1, .3); }
  // the island: pines, with a few low trees
  for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 5 + r() * 9, x = ISLAND.x + Math.cos(a) * d, z = ISLAND.z + Math.sin(a) * d; if (islandDist(x, z) > -2.6 || Math.hypot(x - ISLAND.x - 1, (z - ISLAND.z) * 1.15) < 7.6 || (a > 4.0 && a < 6.6) || blobs.some(b => Math.hypot(b[0] - x, b[1] - z) < 2.8)) continue;
    blobs.push([x, z]); const k = r(); add('i', 0, k < .62 ? 3 : 0, x, z, k < .62 ? .74 : .42); }
  // the mainland: hanging woods to the water, gaps of field, woods again up the slope
  for (let x = -262; x < 262; x += 5.4) for (let row = 0; row < 12; row++) { const px = x + (r() - .5) * 5, b = 5 + row * 6.4 + (r() - .5) * 5, z = farZ(px) + b; if (Math.abs(px - 58) < 7) continue;
    const field = fbm(px * .017 + 3, 1, z * .024, 2); if (row > 1 && field < .42 && r() > .05) continue; if (row === 0 && fbm(px * .05, 6, 0, 2) < .36) continue;
    if (row > 6 && r() < .35) continue; add('f', row < 3 ? 1 : 2, pick(px, z, -.3), px, z, row === 0 ? .8 : 1 - row * .012, row > 2 ? 1 : 0, row === 0 ? 3.2 : row < 3 ? 1.8 : 1.2); }
  for (let i = 0; i < 620; i++) { const x = -262 + 524 * r(), z = farZ(x) + 2.5 + (i % 3 ? 5 : 40) * r(); if (Math.abs(x - 58) < 6 || fbm(x * .05, 6, z * .05, 2) < .38) continue; add('f', 2, 4, x, z, .8 + .9 * r(), z > farZ(x) + 9 ? 1 : 0, .4); }
  for (const s of [-1, 1]) for (let i = 0; i < 420; i++) { const x = s * (262 + 560 * Math.pow(r(), 1.3)), far = r() < .62, z = far ? farZ(x) + 5 + r() * 45 : bankZ(x) - 5 - r() * 34; add('o', 2, [0, 5, 6][i % 3], x, z, 1.15, far && z > farZ(x) + 20 ? 1 : 0); }
  for (let i = 0; i < 260; i++) { const w = r() < .5, x = w ? -112 - 150 * r() : 92 + 170 * r(), z = bankZ(x) - 5 - r() * 30; add('o', 2, [0, 5, 6][i % 3], x, z, .95, 1); }
  const meshes = [];
  for (const { lod, kind, layer, list } of lots.values()) {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    const m = new THREE.InstancedMesh(protos[lod][kind], mat, list.length); m.userData.full = list.length; m.userData.lod = lod; m.userData.kind = kind;
    list.forEach((t, i) => { M.compose(P.set(t[0], t[1], t[2]), Q.setFromEuler(E.set(t[6], t[5], t[6] * .7)), Z.set(t[3], t[4], t[3])); m.setMatrixAt(i, M);
      const k = .74 + .5 * t[7], w = t[8], h = TINT[kind]; m.setColorAt(i, col.setRGB(k * (.82 + .36 * w) * h[0], k * (.95 + .08 * w) * h[1], k * (1.08 - .30 * w) * h[2])); });
    m.castShadow = lod < 2 && list.some(t => t[2] < 60); m.receiveShadow = m.castShadow; m.computeBoundingSphere(); m.layers.set(layer); scene.add(m); meshes.push(m);
  }
  return { quality(n) { for (const m of meshes) { const l = m.userData.lod, g = protos[n === 2 ? l : Math.max(l, n === 1 ? (l === 1 ? 2 : l) : l + 1 > 2 ? 2 : l + 1)][m.userData.kind]; if (m.geometry !== g) m.geometry = g; m.count = Math.round(m.userData.full * (m.userData.lod === 2 ? [.5, .64, 1][n] : 1)); } } };
}
