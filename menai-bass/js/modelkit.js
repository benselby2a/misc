// Tools the close-up models are made with: joining many small parts into one mesh, each part with its own colour, roughness and metal.
import * as THREE from '../lib/three.module.min.js';
import { murk } from './murk.js';
import { mulberry } from './strait.js';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// add more shader edits to a material that murk() has already patched
export function extend(mat, key, edit) {
  const before = mat.onBeforeCompile, name = mat.customProgramCacheKey;
  mat.onBeforeCompile = (s, r) => { before.call(mat, s, r); edit(s); };
  mat.customProgramCacheKey = () => name.call(mat) + '|' + key;
  return mat;
}
// bumps that stay smooth from pixel to pixel: add slopes to `climb` (the height's change across one pixel, right and up) in place of a height map.
// RIDGE(v, slope): v is a varying, slope how the height changes with it. BUMP goes where <normal_fragment_maps> is
export const CLIMB = 'vec2 climb = vec2(0.);\n#define RIDGE(v, slope) climb += (slope) * vec2(dFdx(v), dFdy(v))';
export const BUMP = `#include <normal_fragment_maps>
  { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
    normal = normalize(abs(det) * normal - sign(det) * (climb.x * r1 + climb.y * r2)); }`;
// one material for joined parts: colour, roughness and metal come from the vertices; `grain` adds woven cloth
export function partsMaterial(opts = {}, murkOpts = {}) {
  const { clearcoat, ...rest } = opts, Kind = clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  return extend(murk(new Kind({ vertexColors: true, roughness: 1, metalness: 1, ...rest, ...(clearcoat ? { clearcoat, clearcoatRoughness: .08 } : {}) }), murkOpts), 'parts', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPbr; varying vec3 vPbr; varying vec3 vOwn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr; vOwn = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPbr; varying vec3 vOwn;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 weave = sin(vOwn * 2600.); float cloth = weave.x * weave.y + weave.y * weave.z + weave.z * weave.x;
        cloth *= clamp(1. - length(fwidth(vOwn)) * 700., 0., 1.);
        diffuseColor.rgb *= 1. + cloth * vPbr.z;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vPbr.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vPbr.y;');
  });
}

const toMat = m => m instanceof THREE.Matrix4 ? m : place(...m);
export function place(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const k = Array.isArray(s) ? V(...s) : V(s, s, s);
  return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), k);
}
// a heap of parts that becomes one geometry
export class Parts {
  constructor() { this.list = []; }
  // look: { color, rough, metal, grain } ; color may be a function (x, y, z) -> THREE.Color in the part's own space
  add(geo, look = {}, matrix) {
    const { color = 0xffffff, rough = .6, metal = 0, grain = 0 } = look, n = geo.attributes.position.count, col = new Float32Array(n * 3), pbr = new Float32Array(n * 3);
    const c = new THREE.Color(), p = geo.attributes.position, fn = typeof color === 'function' ? color : null;
    if (!fn) c.set(color);
    for (let i = 0; i < n; i++) {
      const k = fn ? fn(p.getX(i), p.getY(i), p.getZ(i)) : c;
      col.set([k.r, k.g, k.b], i * 3); pbr.set([rough, metal, grain], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aPbr', new THREE.BufferAttribute(pbr, 3));
    if (matrix) { const m = toMat(matrix); geo.applyMatrix4(m); if (m.determinant() < 0) flip(geo); }
    this.list.push(geo); return this;
  }
  build() { return join(this.list); }
}
export function flip(geo) {
  const a = geo.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; }
  return geo;
}
export function join(list) {
  const out = new THREE.BufferGeometry(), names = Object.keys(list[0].attributes).filter(k => list.every(g => g.attributes[k]));
  let nv = 0, ni = 0; for (const g of list) { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); nv += g.attributes.position.count; ni += g.index.count; }
  for (const k of names) {
    const size = list[0].attributes[k].itemSize, arr = new Float32Array(nv * size); let at = 0;
    for (const g of list) { arr.set(g.attributes[k].array, at); at += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(arr, size));
  }
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let at = 0, base = 0;
  for (const g of list) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[at++] = a[i] + base; base += g.attributes.position.count; g.dispose(); }
  out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}
const finish = (pos, nor, uv, idx) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
};
// a grid of points: fn(u, v) -> [x, y, z]; faces look towards dP/du x dP/dv
export function sheet(nu, nv, fn, { uv = (u, v) => [u, v], closed = false } = {}) {
  const pos = [], uvs = [], idx = [], nor = [], e = 1e-3, a = V(), b = V(), c = V();
  const cu = t => closed ? (t + 1) % 1 : Math.min(1, Math.max(0, t)), cv = t => Math.min(1, Math.max(0, t));
  const across = (u, v, h = e) => { a.fromArray(fn(cu(u + h), v)).sub(c.fromArray(fn(cu(u - h), v))); b.fromArray(fn(u, cv(v + h))).sub(c.fromArray(fn(u, cv(v - h)))); return a.cross(b); };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv;
    pos.push(...fn(u, v)); uvs.push(...uv(u, v));
    if (across(u, v).lengthSq() < 1e-22) across(u, v < .5 ? v + .02 : v - .02);
    a.normalize(); nor.push(a.x, a.y, a.z);
    if (i < nu && j < nv) { const k = j * (nu + 1) + i, l = k + nu + 1; idx.push(k, k + 1, l + 1, k, l + 1, l); }
  }
  return finish(pos, nor, uvs, idx);
}
// turned on a lathe about y. profile [[radius, y], ...] from the bottom up; corners sharper than about 35 degrees stay crisp
export function lathe(P, seg = 16) {
  const pos = [], nor = [], uv = [], idx = [], dir = i => { const x = P[i + 1][0] - P[i][0], y = P[i + 1][1] - P[i][1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; };
  for (let k = 0; k < P.length - 1; k++) {
    const d = dir(k), soft = j => { if (j < 0 || j > P.length - 2) return d; const o = dir(j); if (o[0] * d[0] + o[1] * d[1] < .82) return d; const l = Math.hypot(o[0] + d[0], o[1] + d[1]); return [(o[0] + d[0]) / l, (o[1] + d[1]) / l]; };
    const ends = [soft(k - 1), soft(k + 1)], base = pos.length / 3;
    for (let e = 0; e < 2; e++) for (let i = 0; i <= seg; i++) {
      const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), [r, y] = P[k + e], n = ends[e];
      pos.push(r * c, y, -r * s); nor.push(n[0] * c, n[1], -n[0] * s); uv.push(i / seg, y);
    }
    for (let i = 0; i < seg; i++) { const a = base + i, b = a + seg + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  return finish(pos, nor, uv, idx);
}
// a rod along a path. r: number or fn(t 0..1). flat: squash across the second axis. Ends are closed
export function tube(points, r, { seg = 8, smooth = 0, flat = 1, up = V(0, 1, 0) } = {}) {
  let pts = points.map(p => p.isVector3 ? p : V(...p));
  if (smooth) pts = new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(smooth);
  const n = pts.length, rad = typeof r === 'function' ? r : () => r, pos = [], nor = [], uv = [], idx = [], T = V(), N = up.clone(), B = V(), q = V();
  for (let i = 0; i < n; i++) {
    T.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
    N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-4) N.set(T.y, T.z, T.x).addScaledVector(T, -(T.y * T.x + T.z * T.y + T.x * T.z)); N.normalize(); B.crossVectors(T, N);
    const R = Math.max(1e-5, rad(i / (n - 1)));
    for (let k = 0; k <= seg; k++) {
      const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      q.copy(pts[i]).addScaledVector(N, c * R).addScaledVector(B, s * R * flat); pos.push(q.x, q.y, q.z);
      q.set(0, 0, 0).addScaledVector(N, c * flat).addScaledVector(B, s).normalize(); nor.push(q.x, q.y, q.z); uv.push(k / seg, i / (n - 1));
      if (i < n - 1 && k < seg) { const a0 = i * (seg + 1) + k, b0 = a0 + seg + 1; idx.push(a0, a0 + 1, b0 + 1, a0, b0 + 1, b0); }
    }
  }
  for (const end of [0, n - 1]) {
    const c = pos.length / 3; T.copy(pts[end]).sub(pts[end ? end - 1 : 1]).normalize();
    pos.push(...pts[end].toArray()); nor.push(T.x, T.y, T.z); uv.push(0, 0);
    for (let k = 0; k <= seg; k++) { const f = (end * (seg + 1) + k) * 3; pos.push(pos[f], pos[f + 1], pos[f + 2]); nor.push(T.x, T.y, T.z); uv.push(0, 0);
      if (k < seg) end ? idx.push(c, c + 1 + k, c + 2 + k) : idx.push(c, c + 2 + k, c + 1 + k); }
  }
  return finish(pos, nor, uv, idx);
}
export const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
// a box with rounded edges, sides w h d, corner radius r; warp(p) can push points about
export function cushion(w, h, d, r, n = 4, warp) {
  const g = new THREE.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), p = g.attributes.position, no = g.attributes.normal, a = V(), b = V(), C = THREE.MathUtils.clamp;
  const e = (v, s) => { const t = v / (s / 2); return Math.sign(t) * (1 - (1 - Math.abs(t)) ** 2) * s / 2; };
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i); a.set(e(a.x, w), e(a.y, h), e(a.z, d));
    b.set(C(a.x, -w / 2 + r, w / 2 - r), C(a.y, -h / 2 + r, h / 2 - r), C(a.z, -d / 2 + r, d / 2 - r));
    a.sub(b); if (a.lengthSq() > 1e-12) { a.normalize(); no.setXYZ(i, a.x, a.y, a.z); a.multiplyScalar(r); } a.add(b); if (warp) warp(a); p.setXYZ(i, a.x, a.y, a.z);
  }
  if (warp) smoothNormals(g);
  return g;
}
// normals shared between points in the same place
export function smoothNormals(g) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, at = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e4)).join();
  for (let i = 0; i < p.count; i++) { const k = key(i), v = at.get(k) || V(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); at.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = at.get(key(i)), l = v.length() || 1; n.setXYZ(i, v.x / l, v.y / l, v.z / l); }
  return g;
}
// smooth noise that repeats every `period` cells (a power of two), about -1..1
export function noise(seed, period = 64) {
  const r = mulberry(seed), m = period - 1, t = new Float32Array(period * period); for (let i = 0; i < t.length; i++) t[i] = r() * 2 - 1;
  return (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const i = X & m, i2 = (X + 1) & m, j = (Y & m) * period, j2 = ((Y + 1) & m) * period, a = t[j + i], b = t[j + i2], c = t[j2 + i], d = t[j2 + i2];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
// a normal map from heights (Float32Array w*h); k: how steep. rows run upwards, as uv does
export function normalTexture(h, w, H, k, { wrap = false } = {}) {
  const d = new Uint8Array(w * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const l = wrap ? (x + w - 1) % w : Math.max(0, x - 1), r = wrap ? (x + 1) % w : Math.min(w - 1, x + 1), b = wrap ? (y + H - 1) % H : Math.max(0, y - 1), t = wrap ? (y + 1) % H : Math.min(H - 1, y + 1);
    const nx = (h[y * w + l] - h[y * w + r]) * k, ny = (h[b * w + x] - h[t * w + x]) * k, s = 127.5 / Math.sqrt(nx * nx + ny * ny + 1), i = (y * w + x) * 4;
    d[i] = 127.5 + nx * s; d[i + 1] = 127.5 + ny * s; d[i + 2] = 127.5 + s; d[i + 3] = 255;
  }
  return dataTexture(d, w, H, { wrap });
}
export function dataTexture(d, w, h, { srgb = false, wrap = false } = {}) {
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function canvasTexture(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
