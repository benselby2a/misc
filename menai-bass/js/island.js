// Church Island: the little old chapel, its graves and wall, and the causeway to the Anglesey shore.
import * as THREE from '../lib/three.module.min.js';
import { Shape, dress, noise } from './air.js';
import { frosted } from './frost.js';
import { ISLAND as I, bankZ, islandDist, mulberry } from './strait.js';
import { stoneMaterial } from './bridge.js';
import { land } from './terrain.js';

export function createIsland(renderer, scene) {
  const r = mulberry(12), wall = new Shape(), roof = new Shape(), plain = new Shape(), lit = new Shape(), W = [1, 1, 1], T = [1.12, 1.1, 1.05], glow = [1.25, .58, .17], oak = [.09, .06, .035];
  // the chapel: x along its length, on the crown of the island
  const cx = I.x + .5, cz = I.z - .5, L = 3.7, H = 2.05, B = 2.35, R = 4.35, y0 = Math.min(land(cx - L, cz - H), land(cx + L, cz - H), land(cx - L, cz + H), land(cx + L, cz + H)) - .3, g = land(cx, cz) - .1;
  wall.box(cx - L, y0, cz - H, cx + L, g + B, cz + H, W); wall.box(cx - L - .12, y0, cz - H - .12, cx + L + .12, g + .25, cz + H + .12, T);
  for (const e of [-1, 1]) wall.quad([cx + e * L, g + B, cz + H * e], [cx + e * L, g + B, cz - H * e], [cx + e * L, g + R, cz], [cx + e * L, g + R, cz], W);
  const o = .16, ry = z => g + R + .10 - Math.abs(z) / H * (R - B), N = 7;
  for (const e of [-1, 1]) for (let i = 0; i < N; i++) { const a = (H + .26) * (1 - i / N), b = (H + .26) * (1 - (i + 1) / N), lift = .02 * noise(i, e), pts = [[cx - L - o, ry(a) + .05 + lift, cz + e * a], [cx + L + o, ry(a) + .05, cz + e * a], [cx + L + o, ry(b), cz + e * b], [cx - L - o, ry(b), cz + e * b]]; roof.quad(...(e > 0 ? pts : [pts[1], pts[0], pts[3], pts[2]]), W); }
  for (const e of [-1, 1]) for (const s of [-1, 1]) wall.quad(...(e * s > 0 ? [[cx + e * (L + .02), ry(H + .2) - .16, cz + s * (H + .2)], [cx + e * (L + .02), g + R - .16, cz], [cx + e * (L + .02), g + R + .1, cz], [cx + e * (L + .02), ry(H + .2) + .08, cz + s * (H + .2)]].reverse() : [[cx + e * (L + .02), ry(H + .2) - .16, cz + s * (H + .2)], [cx + e * (L + .02), g + R - .16, cz], [cx + e * (L + .02), g + R + .1, cz], [cx + e * (L + .02), ry(H + .2) + .08, cz + s * (H + .2)]]), T);
  wall.box(cx - L - .16, g + R + .04, cz - .1, cx + L + .16, g + R + .2, cz + .1, T);
  // bellcote on the west gable, its bell in an open arch
  const bx = cx - L + .22, by = g + R - .25; wall.box(bx - .24, by, cz - .55, bx + .24, by + .55, cz + .55, T); for (const s of [-1, 1]) wall.box(bx - .2, by + .55, cz + s * .36 - .13, bx + .2, by + 1.25, cz + s * .36 + .13, W);
  wall.box(bx - .22, by + 1.25, cz - .52, bx + .22, by + 1.45, cz + .52, T); wall.box(bx - .22, by + 1.45, cz - .46, bx + .22, by + 1.95, cz + .46, W, .8, .12); plain.tube([[bx, by + .72, cz, .17], [bx, by + .85, cz, .12], [bx, by + 1.08, cz, .07], [bx, by + 1.2, cz, .02]], 9, [.16, .12, .05]);
  // door on the north side facing you, small windows, the east window
  const lancet = (x, y, z, w, h, ax, col) => { const s = col === glow ? lit : plain, n = 7, F = .05; const P = (u, v) => ax === 'z' ? [x + u, y + v, z + F * Math.sign(z - cz)] : [x + F * Math.sign(x - cx), y + v, z + u], flip = ax === 'z' ? z < cz : x > cx; for (let i = 0; i < n; i++) { const a = -w + 2 * w * i / n, b = -w + 2 * w * (i + 1) / n, t = u => h + w * 1.25 * Math.sqrt(Math.max(0, 1 - (u / w) ** 2)), q = [P(a, 0), P(b, 0), P(b, t(b)), P(a, t(a))]; s.quad(...(flip ? q.reverse() : q), col); }
    const d = z - cz > 0 ? 1 : -1; if (ax === 'z') { wall.box(x - w - .16, y - .12, z - .02, x + w + .16, y, z + d * .12 + .02, T); for (const e of [-1, 1]) wall.box(x + e * (w + .09) - .08, y, Math.min(z, z + d * .07), x + e * (w + .09) + .08, y + h, Math.max(z, z + d * .07), T); } };
  for (const s of [-1, 1]) { lancet(cx - 1.9, g + .15, cz + s * H, .46, 1.35, 'z', oak); lancet(cx + .2, g + .95, cz + s * H, .15, .65, 'z', glow); lancet(cx + 2.1, g + .95, cz + s * H, .15, .65, 'z', glow); } lancet(cx + L, g + .9, cz, .34, .95, 'x', glow); lancet(cx - L, g + 1.2, cz, .16, .6, 'x', glow);
  // a small wreath on each door: holly and ivy, a red bow
  for (const e of [-1, 1]) { const x = cx - 1.9, y = g + 1.42, z = cz + e * (H + .10), N = 30, leaves = new THREE.OctahedronGeometry(1); for (let i = 0; i < N * 2; i++) { const a = i / N * 3.14159, d = .165 + .035 * (r() - .5), k = .6 + .8 * r(); plain.add(leaves, new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * d, y + Math.sin(a) * d, z + e * .02 * r()), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, a)), new THREE.Vector3(.055, .022, .030)), i % 7 ? [.022 * k, .060 * k, .020 * k] : [.32, .018, .014]); }
    for (const q of [-1, 0, 1]) plain.add(leaves, new THREE.Matrix4().compose(new THREE.Vector3(x + q * .055, y - .17 - Math.abs(q) * .015, z + e * .035), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, q * .5)), new THREE.Vector3(q ? .055 : .024, .030, .018)), [.38, .016, .018]); }
  // graves: slate and stone, most of them leaning
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), stone = new Shape(), pts = [];
  for (let i = 0; i < 200 && pts.length < 30; i++) { const a = r() * 6.283, d = 4.4 + 5 * r(), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * .85; if (Math.abs(x - cx) < L + .7 && Math.abs(z - cz) < H + .9 || pts.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.35)) continue; pts.push([x, z]);
    const w = .26 + .1 * r(), h = .65 + .5 * r(), s = new Shape(), sl = r() < .55, k = .75 + .4 * r(), c = sl ? [.10 * k, .10 * k, .105 * k] : [.27 * k, .26 * k, .225 * k], n = 6; if (r() < .12) { s.box(-.07, 0, -.09, .07, 1.35, .09, c); s.box(-.34, .82, -.08, .34, .97, .08, c); s.box(-.25, -.2, -.2, .25, .18, .2, c); } else { s.box(-w, -.3, -.05, w, h, .05, c); for (let j = 0; j < n; j++) { const u = -w + 2 * w * j / n, v = -w + 2 * w * (j + 1) / n, t = q => h + (sl ? .22 : .12) * Math.cos(q / w * 1.57); for (const e of [1, -1]) { const q = [[u, h - .01, .05 * e], [v, h - .01, .05 * e], [v, t(v), .05 * e], [u, t(u), .05 * e]]; s.quad(...(e > 0 ? q : q.reverse()), c); } s.quad([u, t(u), .05], [v, t(v), .05], [v, t(v), -.05], [u, t(u), -.05], c); } }
    M.compose(new THREE.Vector3(x, land(x, z) - .02, z), Q.setFromEuler(new THREE.Euler((r() - .5) * .22, Math.PI / 2 + (r() - .5) * .35, (r() - .5) * .16)), one); plain.add(s.build(), M); const cc = plain.c; void cc; const cn = s.count; for (let j = 0; j < cn; j++) for (let q = 0; q < 3; q++) plain.c[(plain.count - cn + j) * 3 + q] = s.c[j * 3 + q]; }
  // the churchyard wall, with a gap for the path
  const ring = a => { let d = 5; while (islandDist(I.x + Math.cos(a) * d, I.z + Math.sin(a) * d) < -4.2) d += .15; return [I.x + Math.cos(a) * d, I.z + Math.sin(a) * d]; }, S = 74;
  for (let i = 0; i < S; i++) { const a = i / S * 6.283, b = (i + 1) / S * 6.283; if (Math.abs(a - 4.62) < .09) continue; const p = ring(a), q = ring(b), dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), nx = -dz / l * .2, nz = dx / l * .2, ya = land(...p), yb = land(...q), t = k => .72 + .10 * noise(k * .8, 3), e = 1;
    const A = [p[0] + nx, p[1] + nz], C = [q[0] + nx, q[1] + nz], D = [p[0] - nx, p[1] - nz], E = [q[0] - nx, q[1] - nz], ta = ya + t(i), tb = yb + t(i + 1); wall.quad([A[0], ya - .4, A[1]], [C[0], yb - .4, C[1]], [C[0], tb, C[1]], [A[0], ta, A[1]].map(v => v * e), W); wall.quad([E[0], yb - .4, E[1]], [D[0], ya - .4, D[1]], [D[0], ta, D[1]], [E[0], tb, E[1]], W); wall.quad([A[0], ta, A[1]], [C[0], tb, C[1]], [E[0], tb, E[1]], [D[0], ta, D[1]], T); }
  // the causeway: a low stone path over the shallows
  const zx = z => I.x - 2.2 + .7 * Math.sin(z * .4), z0 = bankZ(I.x) - 2.5, z1 = I.z - I.r + 2.5; for (let z = z0; z < z1; z += 1.1) { const a = zx(z), b = zx(z + 1.1), f = (x, z) => .95 + .05 * noise(x * 2, z * 2) + Math.max(0, land(x, z) - .85); const y = f(a, z), v = f(b, z + 1.1);
    wall.quad([a - 1.1, y, z], [b - 1.1, v, z + 1.1], [b + 1.1, v, z + 1.1], [a + 1.1, y, z], [.9, .88, .84]); wall.quad([a + 1.1, y, z], [b + 1.1, v, z + 1.1], [b + 1.7, -2.5, z + 1.1], [a + 1.7, -2.5, z], W); wall.quad([b - 1.1, v, z + 1.1], [a - 1.1, y, z], [a - 1.7, -2.5, z], [b - 1.7, -2.5, z + 1.1], W); }
  const slate = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), { fragHead: 'float hs(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    surf: `vec2 q = vec2(vMurkPos.x / .26, vMurkPos.y / .16); float rw = floor(q.y); q.x += .5 * mod(rw, 2.); vec2 id = vec2(floor(q.x), rw), f = fract(q); float s = hs(id), px = fwidth(q.x); float ed = (1. - smoothstep(.0, .10 + px, min(f.x, 1. - f.x))) + (1. - smoothstep(0., .16 + px, f.y)); ed *= 1. - smoothstep(.3, 1.2, px);
      vec3 col = mix(vec3(.068, .072, .086), vec3(.125, .118, .128), s) * (1. - .5 * min(ed, 1.)); col = mix(col, vec3(.20, .19, .09), step(.90, hs(id + 7.)) * .5); diffuseColor.rgb *= col;` });
  const add = (s, mat) => { const m = new THREE.Mesh(s.build(), mat); m.castShadow = m.receiveShadow = true; scene.add(m); };
  add(wall, stoneMaterial(renderer, { row: .24, block: .46, rubble: 1, lying: { snow: .95, frost: .10, above: 1.0, edge: .62 } })); add(roof, frosted(slate, { snow: .93, frost: .45, above: 1.3, edge: .50, scale: 1.6 }));
  add(plain, frosted(dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 })), { snow: .95, frost: .16, above: 1.0, edge: .5, scale: .5 }));
  // candles inside: small leaded panes, brighter low down
  const panes = new THREE.Mesh(lit.build(), dress(new THREE.MeshBasicMaterial({ vertexColors: true }), { last: 'vec2 pq = vec2(vMurkPos.x + vMurkPos.z, vMurkPos.y) / vec2(.085, .12); pq = abs(fract(pq + pq.yx * vec2(1., 1.)) - .5); outgoingLight *= mix(.30, 1., smoothstep(.02, .10, min(pq.x, pq.y))) * (.75 + .35 * sin(vMurkPos.y * 5.)) * (.96 + .04 * sin(vMurkPos.x * 9. + vMurkPos.y * 3.));' })); scene.add(panes);
  return {};
}
