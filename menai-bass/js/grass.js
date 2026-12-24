// Rough winter grass on the bank either side of you, bleached and rimed, with last summer's thrift gone brown. Only close to the places you can stand.
import * as THREE from '../lib/three.module.min.js';
import { frosted } from './frost.js';
import { murk } from './murk.js';
import { SPOTS, LEDGE_Y, ground, mulberry, lerp } from './strait.js';

const REACH = 11, COUNT = [350, 700, 2000];
function tuft(rand) {
  const pos = [], nor = [], col = [], idx = [];
  for (let i = 0; i < 13; i++) {
    const a = rand() * 6.283, r = rand() * .10, h = .13 + rand() * .19, out = .03 + rand() * .15, w = .0035 + rand() * .004, dry = rand() < .7;
    const cx = Math.cos(a), cz = Math.sin(a), x = cx * r, z = cz * r, n = pos.length / 3;
    for (let j = 0; j < 4; j++) {
      const t = j / 3, k = t * t * out, half = w * (1 - t * .92), y = h * (t - .18 * t * t * (out / .15));
      for (const s of [-1, 1]) {
        pos.push(x + cx * k - cz * half * s, y, z + cz * k + cx * half * s); nor.push(cx * .35, 1, cz * .35);
        const g = lerp(.22, 1, t); col.push(...(dry ? [.37 * g, .30 * g, .17 * g] : [.17 * g, .175 * g, .075 * g]).map((v, q) => lerp(v, [.62, .66, .72][q], t ** 3 * .75)));
      }
      if (j < 3) { const q = n + j * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
  return g;
}
function thrift() {       // a dry head on a thin stalk
  const g = new THREE.IcosahedronGeometry(.013, 1).scale(1, .75, 1).translate(0, .15, 0), n = g.attributes.position.count, c = [];
  for (let i = 0; i < n; i++) { const v = .7 + .3 * ((i * 7) % 5) / 4; c.push(.30 * v, .22 * v, .15 * v); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
export function createGrass(scene, quality) {
  const rand = mulberry(77), mat = frosted(murk(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .85 }), { glow: .35, sway: .35 }), { snow: .3, frost: .28, above: .5, edge: .9, scale: .4 });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), tint = new THREE.Color(), beds = [];
  for (const spot of SPOTS) {
    const g = new THREE.InstancedMesh(tuft(rand), mat, COUNT[2]), f = new THREE.InstancedMesh(thrift(), mat, 150), c = Math.cos(spot.yaw), n = Math.sin(spot.yaw); let i = 0, j = 0;
    for (let tries = 0; tries < 60000 && i < COUNT[2]; tries++) {
      const a = rand() * 6.283, d = Math.sqrt(rand()) * REACH, x = spot.x + Math.cos(a) * d, z = spot.z + Math.sin(a) * d, y = ground(x, z);
      const lx = (x - spot.x) * c - (z - spot.z) * n, lz = (x - spot.x) * n + (z - spot.z) * c;       // as the ledge sees it
      const patch = Math.sin(x * 1.7 + z * .6) + Math.sin(z * 2.3 - x * .9);
      if (y < LEDGE_Y - .33 + rand() * .3 || Math.abs(lx) < 2.15 && lz > -2.1 && lz < 1.3 || patch < -.75 + rand() * .5) continue;
      const size = .6 + rand() * .8; q.setFromAxisAngle(up, rand() * 6.283);
      g.setMatrixAt(i, m.compose(p.set(x, y - .015, z), q, s.setScalar(size))); g.setColorAt(i++, tint.setScalar(.65 + rand() * .6));
      if (j < 150 && patch > .9 && rand() < .5) f.setMatrixAt(j++, m.compose(p, q, s.setScalar(.8 + rand() * .7)));
    }
    g.count = i; f.count = j; g.userData.all = i; g.receiveShadow = true;
    for (const b of [g, f]) { b.layers.set(1); b.computeBoundingSphere(); scene.add(b); }
    beds.push(g);
  }
  const set = n => { for (const g of beds) g.count = Math.min(g.userData.all, COUNT[n]); };
  set(quality); return { quality: set };
}
