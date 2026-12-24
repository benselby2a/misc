// The shape of rocks: stacks of leaning beds, split by joints into blocks, each bed broken back a little from the one beneath.
// A rock { x, z, r, h } keeps inside its circle at the waterline (the rules in strait.js use the same circle), its top h above the water.
import * as THREE from '../lib/three.module.min.js';
import { Shape, fbm, noise } from './air.js';
import { DOWN } from './rock.js';
import { clamp, lerp, mulberry } from './strait.js';

const down = (u, v) => u * DOWN[0] + v * DOWN[1], turn = Math.atan2(DOWN[1], DOWN[0]);
// what is left of a convex outline on the near side of the line nx*u + nz*v = d
function clip(poly, nx, nz, d) {
  const out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = p[0] * nx + p[1] * nz - d, b = q[0] * nx + q[1] * nz - d;
    if (a <= 0) out.push(p); if (a * b < 0) { const t = a / (a - b); out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]); } } return out;
}
const cutAt = (poly, a, d) => clip(poly, Math.cos(a), Math.sin(a), d), area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0) / 2);
// [{ poly, top, thick, dip }]: each block's upper face is y = top - dip * down(u, v)
const made = new Map();
export function slabsOf(k) {
  if (made.has(k)) return made.get(k);
  const r = mulberry(Math.floor(k.x * 37 + k.z * 101 + 5000)), R = k.r, up = k.h > 0, dip = up ? clamp(k.h * .52 / (1.72 * R), .05, .34) : .14, out = [];
  let base = Array.from({ length: k.sides || 28 }, (_, i, n = k.sides || 28) => [Math.cos(i / n * 6.28319) * R * .985, Math.sin(i / n * 6.28319) * R * .985]);
  for (let i = 0; i < 4; i++) base = cutAt(base, turn + i * Math.PI / 2 + (r() - .5) * .5, R * (.80 + .14 * r()));
  for (let i = 0; i < 3; i++) base = cutAt(base, r() * 6.283, R * (.84 + .12 * r()));
  // joints, running down the slope of the beds, part it into blocks of different heights
  const parts = R < .95 ? 2 : R < 1.45 ? 3 : 4, high = Math.floor(r() * parts); let at = -R;
  for (let b = 0; b < parts; b++) { const end = b === parts - 1 ? R * 1.1 : -R + 2 * R * (b + 1 + (r() - .5) * .5) / parts, skew = (r() - .5) * .14, dir = turn + Math.PI / 2 + skew; let poly = cutAt(cutAt(base, dir, end - .012), dir + Math.PI, -at - .012); at = end; if (poly.length < 3 || area(poly) < .02) continue;
    const H = b === high ? k.h : k.h - Math.abs(k.h || .3) * (up ? .06 + .28 * r() : .1 + .3 * r()), T = clamp(Math.abs(k.h) * .22, .07, .22), n = 1 + Math.max(0, Math.floor((up ? H - dip * 1.72 * R - .03 : .1) / T)); let front = 0, back = 0;
    for (let j = 0; j < n; j++) { if (j) { front += R * (.03 + .20 * r() ** 1.6); back += R * (.04 + .40 * r() ** 1.5) * (j > 1 ? .8 : 1); }          // from the bottom bed up
      let p = cutAt(cutAt(poly, turn + Math.PI + (r() - .5) * .35, .86 * R - front), turn + (r() - .5) * .5, R * 1.05 - back); if (j && r() < .6) p = cutAt(p, turn + (r() < .5 ? 1 : -1) * (.6 + .7 * r()), R * (.35 + .5 * r())); if (p.length < 3 || area(p) < .025 * R) continue;
      out.push({ poly: p, top: H - (n - 1 - j) * T, w1: Math.min(...p.map(q => down(...q))), thick: j ? T * 1.02 : 9, dip }); } }
  // stand it so that its highest corner is at h
  const most = Math.max(...out.map(s => s.top - s.dip * s.w1)); for (const s of out) s.top += k.h - most;
  made.set(k, out); return out;
}
const inside = (poly, u, v) => { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], c = (b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0]); if (c < 0) s++; } return s === 0 || s === poly.length; };
// how high the rock stands at (u, v) from its middle
export function rockTop(k, u, v) { let y = -9; for (const s of slabsOf(k)) if (inside(s.poly, u, v)) y = Math.max(y, s.top - s.dip * down(u, v)); return y; }
// how far a rock reaches out at height y towards angle a
export function rockAt(k, a, y) { for (let r = k.r; r > .1; r -= .04) if (rockTop(k, Math.cos(a) * r, Math.sin(a) * r) > y) return r; return .1; }

// one bed as a solid: its outline worn and chipped, its edge standing in and out where softer layers have gone, a rounded lip, a nearly flat top.
// fine: metres between points; floor: how far down the lowest goes; plain: fewer rows, for the many along the shore
function solid(shape, k, s, id, { fine = .28, floor = 1.2, plain = false } = {}) {
  let U = 0, V = 0; for (const p of s.poly) { U += p[0]; V += p[1]; } U /= s.poly.length; V /= s.poly.length;
  const rim = []; for (let i = 0; i < s.poly.length; i++) { const a = s.poly[i], b = s.poly[(i + 1) % s.poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / fine)); for (let j = 0; j < n; j++) rim.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n), j ? 0 : 1]); }
  const N = rim.length, topAt = (u, v) => s.top - s.dip * down(u, v), deep = s.thick > 5, T = deep ? floor : s.thick, wide = Math.sqrt(area(s.poly));
  // rows: [how far down, how far in, roughness]
  const rows = deep ? [[.0, .085], [.012, .030], [.05, .004], [.10, .035], [.17, .0], [.26, .045], [.38, .01], [.55, -.02], [T, -.12]] : [[.0, .075], [.008, .026], [.030, .0], [T * .45, .028], [T * .62, .004], [T, .03]];
  if (plain) rows.splice(0, 9, ...(deep ? [[.0, .075], [.03, .0], [.12, .035], [.20, .0], [T, -.10]] : [[.0, .070], [.025, .0], [T, .02]]));
  const base = shape.count, W = rows.length;
  for (let i = 0; i < N; i++) { const [u0, v0, corner] = rim[i], d = Math.hypot(u0 - U, v0 - V) || 1, wear = wide * .05 * fbm(u0 * 2.6 + id, 1, v0 * 2.6, 2) + corner * .035 * wide + (noise(u0 * 7 + id * 3, 5, v0 * 7) > .72 ? .06 * wide : 0);
    for (let j = 0; j < W; j++) { const [dy, dn] = rows[j], cut = Math.min(d * .8, Math.max(j < W - 1 || !deep ? 0 : -.12, dn * Math.min(1, wide) * (.6 + .9 * noise(u0 * 4 + id, dy * 30, v0 * 4)) + wear)), u = u0 + (U - u0) / d * cut, v = v0 + (V - v0) / d * cut; shape.v(k.x + u, topAt(u, v) - dy, k.z + v, 0, 1, 0); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < W - 1; j++) { const p = base + i * W + j, q = base + ((i + 1) % N) * W + j; shape.i.push(p, q, p + 1, q, q + 1, p + 1); }
  // the top: a ring half way in, and the middle
  const ring = shape.count; for (let i = 0; i < N; i++) { const [u0, v0] = rim[i], u = lerp(U, u0, .56), v = lerp(V, v0, .56); shape.v(k.x + u, topAt(u, v) + .035 * (noise(u * 3 + id, 2, v * 3) - .5) * Math.min(1, wide), k.z + v, 0, 1, 0); }
  const mid = shape.v(k.x + U, topAt(U, V), k.z + V, 0, 1, 0);
  for (let i = 0; i < N; i++) { const n = (i + 1) % N, p = base + i * W, q = base + n * W; shape.i.push(p, ring + i, q, q, ring + i, ring + n, ring + i, mid, ring + n); }
}
export function addRock(shape, k, opts) { slabsOf(k).forEach((s, i) => solid(shape, k, s, i * 7.3 + k.x, opts)); }

// a loose block: cut by flat planes, two of them the beds it split along
export function block(k, detail) {
  const g = new THREE.IcosahedronGeometry(1, detail), s = new Shape(), seen = new Map(), p = g.attributes.position, thick = .30 + .16 * noise(k, 3, 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), id = [x, y, z].map(v => Math.round(v * 999)).join(); if (!seen.has(id)) {
    let d = Math.min(1, thick / Math.max(Math.abs(y + .10 * x), .01)); for (let q = 0; q < 7; q++) { const u = q * .92 + noise(q * 3.1, k * 7.7) * .8, w = (noise(q * 5.3, k * 3.1, 4) - .5) * .7, h = Math.sqrt(1 - w * w), dot = x * Math.cos(u) * h + y * w + z * Math.sin(u) * h; if (dot > .1) d = Math.min(d, (.60 + .34 * noise(q, k, 9)) / dot); }
    d *= .96 + .10 * (fbm(x * 2.4 + k * 9, y * 2.4, z * 2.4, 3) - .4); seen.set(id, s.v(x * d, y * d, z * d, 0, 1, 0)); } s.i.push(seen.get(id)); } return s;
}
// edges sharp but not like cut glass: each corner's normal leans part of the way to its own face's
export function crisp(g, k = .6) { const smoothN = g.toNonIndexed(), flat = smoothN.clone(); flat.computeVertexNormals(); const a = smoothN.attributes.normal.array, b = flat.attributes.normal.array; for (let i = 0; i < a.length; i += 3) { const x = a[i] + (b[i] - a[i]) * k, y = a[i + 1] + (b[i + 1] - a[i + 1]) * k, z = a[i + 2] + (b[i + 2] - a[i + 2]) * k, l = Math.hypot(x, y, z) || 1; a[i] = x / l; a[i + 1] = y / l; a[i + 2] = z / l; } return smoothN; }
