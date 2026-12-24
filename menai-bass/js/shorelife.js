// What lives on the rock you stand on: limpets, mussels, periwinkles and anemones in and about its pools, and the wrack that hangs from its sides.
import * as THREE from '../lib/three.module.min.js';
import { POOLS, edge, height } from './ledgerock.js';
import { Parts, V, noise, partsMaterial, sheet } from './modelkit.js';
import { wrackMaterial, wrackShape } from './plants.js';
import { mulberry } from './strait.js';

const n = noise(33), C = (r, g, b) => new THREE.Color(r, g, b);
// stands something on the rock at (x, z), upright to its face
function stand(x, z, turn, size, sink = 0) {
  const e = .02, up = V(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn));
  return new THREE.Matrix4().compose(V(x, height(x, z) - sink, z), q, Array.isArray(size) ? V(...size) : V(size, size, size));
}
export function createShoreLife() {
  const p = new Parts(), r = mulberry(64), about = (o, e) => { const a = r() * 6.283; return [o.x + Math.cos(a) * o.a * e, o.z + Math.sin(a) * o.b * e]; }, taken = [], free = (x, z, d) => { if (Math.hypot(x, z) < .3 || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < d + t[2])) return false; taken.push([x, z, d]); return true; };
  // mussels: wedged together where a joint meets the big pool, sharp end down
  for (let i = 0; i < 90 && taken.length < 34; i++) { const o = POOLS[0], a = 2.5 + (r() - .5) * .52, e = .96 + (r() - .5) * .28, x = o.x + Math.cos(a) * o.a * e, z = o.z + Math.sin(a) * o.b * e, L = .013 + .011 * r(), tone = .7 + .6 * r(); if (!free(x, z, L * .30)) continue;
    const g = new THREE.SphereGeometry(1, 11, 7), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const t = q.getX(k) * .5 + .5, w = .34 + .66 * Math.sin(Math.min(1, t * 1.15) * 1.57); q.setXYZ(k, q.getX(k), q.getY(k) * w * .46, q.getZ(k) * w * .57); } g.computeVertexNormals();
    p.add(g, { color: (x, y) => { const rings = .82 + .18 * Math.sin(x * 21); return C(.017, .020, .034).multiplyScalar(tone * rings * (x < -.75 ? 2.4 : 1) * (.45 + .75 * Math.max(0, y * 2.2 + .3))); }, rough: .30 }, stand(x, z, r() * 6.283, L, -L * .10).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r() - .5) * 1.3, 0, .35 + .4 * r())))); }
  // limpets: ribbed cones, each fitted to its own place
  const limpet = (x, z, R) => { if (!free(x, z, R)) return; const s = r() * 50, H = R * (.55 + .25 * r()), k = .75 + .4 * r(), green = r() < .3;
    p.add(sheet(20, 4, (u, v) => { const a = u * 6.28319, rib = 1 + .055 * Math.sin(a * 9 + s) * v + .05 * n(Math.cos(a) * 2 + s, Math.sin(a) * 2), t = v ** .9; return [R * t * rib * Math.cos(a) + .16 * R * (1 - v), H * (1 - v ** 1.35) + .0006 * Math.sin(v * 24), R * .86 * t * rib * Math.sin(a)]; }, { closed: true }),
      { color: (x, y, z) => { const a = Math.atan2(z, x - .1 * R), q = Math.hypot(x, z) / R, ray = .72 + .34 * Math.max(0, Math.sin(a * 9 + s)) + .25 * n(x * 420 + s, z * 420), c = C(.255, .235, .185).lerp(green ? C(.10, .125, .05) : C(.15, .125, .095), .5 + .5 * n(x * 90 + s, z * 90)); return c.multiplyScalar(k * ray * (q < .22 ? 1.35 : 1)); }, rough: .8 }, stand(x, z, r() * 6.283, 1, .0012)); };
  POOLS.forEach((o, i) => { for (let j = 0; j < [17, 14, 7][i]; j++) limpet(...about(o, j % 3 ? .62 + .3 * r() : 1.1 + .35 * r()), .009 + .010 * r()); });
  for (let i = 0; i < 9; i++) limpet(1.32 + (r() - .5) * .8, -.72 + (r() - .5) * .5, .009 + .008 * r());
  // periwinkles: black, olive and yellow
  for (let i = 0; i < 34; i++) { const [x, z] = about(POOLS[i % 3], .5 + .75 * r()), R = .0045 + .004 * r(), c = [C(.03, .03, .034), C(.10, .085, .03), C(.42, .26, .03), C(.05, .045, .04)][i % 4]; if (!free(x, z, R)) continue;
    const g = new THREE.SphereGeometry(1, 9, 6), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const a = Math.atan2(q.getZ(k), q.getX(k)), f = 1 - .14 * (a / 3.14159) * (1 - Math.abs(q.getY(k))); q.setXYZ(k, q.getX(k) * f, q.getY(k) * .82, q.getZ(k) * f); } g.computeVertexNormals();
    p.add(g, { color: (x, y) => c.clone().multiplyScalar(.8 + .35 * Math.sin(y * 9)), rough: .34 }, stand(x, z, r() * 6.283, R, -R * .6)); }
  // beadlet anemones, closed up: dark red jelly
  for (const [i, u, v, R] of [[0, .30, .34, .017], [0, .44, .20, .012], [1, -.15, -.45, .016], [1, .35, .30, .011]]) { const o = POOLS[i], x = o.x + u * o.a, z = o.z + v * o.b;
    p.add(new THREE.SphereGeometry(1, 20, 14), { color: (x, y, z) => C(.17, .014, .012).multiplyScalar(y > .86 ? .35 : .75 + .3 * Math.max(0, y)), rough: .08 }, stand(x, z, 0, [R, R * .74, R], -R * .3)); }
  return new THREE.Mesh(p.build(), partsMaterial());
}
// bladder wrack all round the slab at the tide's edge, the lowest of it afloat
export function createWeed() {
  const r = mulberry(88), N = 170, m = new THREE.InstancedMesh(wrackShape(), wrackMaterial(), N), M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const a = i / N * 6.283 + r() * .1, [ex, ez] = edge(a), y = -.60 - .40 * r() ** .8, fall = y < -.86 ? .12 + .2 * r() : 1.2 + r(), out = .05 + .16 * -y, t = a + (r() - .5) * .9, L = .34 + .34 * r(), k = .30 + .42 * r();
    X.set(Math.cos(t), -fall, Math.sin(t)).normalize(); Z.crossVectors(X, V(Math.cos(a), .8, Math.sin(a))).normalize(); Y.crossVectors(Z, X);
    M.makeBasis(X.multiplyScalar(L), Y.multiplyScalar(L), Z.multiplyScalar(L * (.8 + .5 * r()))); M.setPosition(ex + Math.cos(a) * out, y, ez + Math.sin(a) * out); m.setMatrixAt(i, M); m.setColorAt(i, c.setRGB(k * .84, k * .92, k * .72));
  }
  m.computeBoundingSphere(); m.boundingSphere.radius += .5; return m;
}
