// Telford's suspension bridge: two tapering limestone towers with twin arches, stone approaches, chains, hangers and a thin deck.
// Also what stands far off to the west: the Britannia Bridge, and the islet of Gored Goch with its white cottage.
import * as THREE from '../lib/three.module.min.js';
import { Shape, dress, fbm, noise } from './air.js';
import { frosted } from './frost.js';
import { BRIDGE as B, clamp } from './strait.js';
import { detailTexture, shoreMaterial } from './terrain.js';

// coursed stone, laid out by where it is in the world. row, block: metres
export function stoneMaterial(renderer, { row = .43, block = .98, rubble = 0, sea = 1, lying } = {}) {
  return frosted(dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), { uniforms: { tDet: { value: detailTexture(renderer) } },
    fragHead: 'uniform sampler2D tDet; float hh(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    surf: `vec3 P = vMurkPos; bool side = abs(wn.x) > abs(wn.z); vec2 q = abs(wn.y) > .8 ? P.xz : vec2(side ? P.z : P.x, P.y); vec4 a = texture2D(tDet, q * .061), b = texture2D(tDet, q * .37), c = texture2D(tDet, q * 1.7);
      q += (b.rg - .5) * ${(.05 + rubble * .28).toFixed(3)}; float ry = q.y / ${row.toFixed(3)}, r0 = floor(ry), bx = q.x / ${block.toFixed(3)} * (.8 + .4 * hh(vec2(r0, 3.))) + hh(vec2(r0, 7.)) * 5.; vec2 f = vec2(fract(bx), fract(ry)), id = vec2(floor(bx), r0);
      vec2 e = min(f, 1. - f) * vec2(${block.toFixed(3)}, ${row.toFixed(3)}); float px = max(fwidth(q.y), fwidth(q.x)), joint = 1. - smoothstep(.008, .03 + px, min(e.x, e.y)); joint *= 1. - smoothstep(.05, .30, px); float show = 1. - smoothstep(.12, .7, px);
      vec3 col = mix(vec3(.215, .200, .172), vec3(.315, .298, .262), b.r * .5 + c.g * .35); col *= mix(1., .84 + .30 * hh(id), show * .9); col *= .70 + .62 * a.r; col = mix(col, col * vec3(1.08, .93, .76), hh(id + 9.) * .35 * show);
      col *= 1. - joint * .24; col *= .8 + .35 * c.g; float weep = smoothstep(.5, .72, texture2D(tDet, vec2(q.x * .21, q.y * .012)).r); col *= 1. - weep * .42;                         // dark streaks where the rain runs
      col = mix(col, vec3(.10, .115, .055), smoothstep(.56, .74, a.r * .6 + b.r * .4) * .35); float rg = .92;
      ${sea ? `float h = P.y + (a.r - .5) * .9; float wet = 1. - smoothstep(.3, .9, h), wd = 1. - smoothstep(.05, .5, h + (b.g - .5) * .4); col = mix(col * mix(1., .38, wet), mix(vec3(.018, .016, .006), vec3(.075, .058, .018), c.g), wd); rg = mix(rg, .35, wet);
      float ba = smoothstep(.4, .9, h) * (1. - smoothstep(1., 1.6, h)) * c.b; col = mix(col, vec3(.33, .31, .27), ba * .6);` : ''}
      diffuseColor.rgb = col * diffuseColor.rgb;`, rough: 'roughnessFactor = clamp(rg + (c.a - .5) * .2, .1, 1.);' }), lying || { snow: .95, frost: .13, edge: .42 });
}

// a wall pierced by round-headed openings. put(u, y, w) places a point; w0, w1: its two faces
export function arcade(s, put, u0, u1, y0, y1, w0, w1, holes, col = [1, 1, 1]) {
  const q = (a, b, c, d) => s.quad(put(...a), put(...b), put(...c), put(...d), col), face = (a, b, lo, hi, lo2 = lo) => { if (b - a < .001) return; q([a, lo, w1], [b, lo2, w1], [b, hi, w1], [a, hi, w1]); q([b, lo2, w0], [a, lo, w0], [a, hi, w0], [b, hi, w0]); };
  let at = u0; for (const h of holes) { const a = h.c - h.half, b = h.c + h.half, N = 16; face(at, a, y0, y1); at = b; if (h.floor > y0) { face(a, b, y0, h.floor); q([a, h.floor, w1], [b, h.floor, w1], [b, h.floor, w0], [a, h.floor, w0]); }
    const lo = Math.max(h.floor ?? y0, y0); q([a, lo, w1], [a, lo, w0], [a, h.spring, w0], [a, h.spring, w1]); q([b, lo, w0], [b, lo, w1], [b, h.spring, w1], [b, h.spring, w0]);
    for (let i = 0; i < N; i++) { const t = k => [h.c - Math.cos(k / N * Math.PI) * h.half, h.spring + Math.sin(k / N * Math.PI) * h.half * (h.rise ?? 1)], [x0, a0] = t(i), [x1, a1] = t(i + 1); face(x0, x1, a0, y1, a1); q([x0, a0, w1], [x0, a0, w0], [x1, a1, w0], [x1, a1, w1]); } }
  face(at, u1, y0, y1); q([u0, y0, w0], [u0, y0, w1], [u0, y1, w1], [u0, y1, w0]); q([u1, y0, w1], [u1, y0, w0], [u1, y1, w0], [u1, y1, w1]); q([u0, y1, w1], [u1, y1, w1], [u1, y1, w0], [u0, y1, w0]);
}

function menai(renderer, scene) {
  const s = new Shape(), X = B.x, D = B.deck, W = B.w / 2, k = y => 1 - .25 * clamp(y / B.top, -.2, 1), trim = [1.08, 1.06, 1.02];
  for (const z of [B.near, B.far]) {
    const put = (u, y, w) => [X + u * k(y), y, z + w * k(y)], { hx, hz } = B.pier; s.box(X - hx * 1.08, -7, z - hz * 1.1, X + hx * 1.08, .9, z + hz * 1.1, [.9, .9, .9], .97, .96);
    arcade(s, put, -hx, hx, .9, B.top - .9, -hz, hz, [-2.25, 2.25].map(c => ({ c, half: 1.62, floor: D + .1, spring: D + 5.1 })), [1, 1, 1]);
    for (const [y, o, h] of [[D - 1.6, .28, .45], [D + 7.3, .16, .3], [B.top - .95, .42, .5], [B.top - .45, .2, .75]]) { const a = hx * k(y) + o, b = hz * k(y) + o; s.box(X - a, y, z - b, X + a, y + h, z + b, trim); }
    for (const c of [-1, 1]) s.box(X + c * 2.9 - .6, B.top + .3, z - 1.4, X + c * 2.9 + .6, B.top + 1, z + 1.4, trim, .8, .8);
  }
  // the approaches: arches from each tower to its bank, then a walled causeway into the land
  const run = (z0, z1, holes) => arcade(s, (u, y, w) => { const f = 1 + .05 * clamp((D - y) / D); return [X + w * f, y, u]; }, z0, z1, -5, D + .3, W, -W, holes.map(c => ({ c, half: 4.75, floor: -5, spring: D - 6.9 })), [.97, .97, .97]);
  run(-1.2, B.near - 2.6, [4.1, 15.6]); run(B.far + 2.6, 158.5, [134.4, 145.9]); run(-95, -1.2, []); run(158.5, 235, []);
  for (const [a, b] of [[-95, B.near - 2.4], [B.far + 2.4, 235]]) for (const x of [-W - .2, W - .25]) { s.box(X + x, D + .3, a, X + x + .45, D + 1.35, b, trim); s.box(X + x - (x < 0 ? .12 : -.02), D + .0, a, X + x + (x < 0 ? .4 : .57), D + .3, b, trim); }
  for (const z of [9.85, 140.15]) s.box(X - W * 1.09, -6, z - 1.35, X + W * 1.09, 1.1, z + 1.35, [.92, .92, .92], .985, .93);
  const stone = new THREE.Mesh(s.build(), stoneMaterial(renderer)); stone.castShadow = stone.receiveShadow = true; scene.add(stone);

  const m = new Shape(), iron = [.235, .255, .26], pale = [.33, .35, .35], mid = (B.near + B.far) / 2, half = (B.far - B.near) / 2, deck = z => D - .35 + .75 * (1 - ((z - mid) / half) ** 2);
  const chain = z => z < B.near ? B.top + .7 - (B.near - z) * .205 + .0011 * (B.near - z) * ((B.near - z) - 56) : z > B.far ? B.top + .7 - (z - B.far) * .205 + .0011 * (z - B.far) * ((z - B.far) - 56) : D + 2.1 + (B.top - 1.4 - D) * ((z - mid) / half) ** 2;
  const beam = (x, z0, z1, f, w, h, c) => { const a = f(z0), b = f(z1), q = (p, r, t, u) => m.quad(p, r, t, u, c); q([x + w, a - h, z1 > z0 ? z0 : z1], [x + w, a + h, z0], [x + w, b + h, z1], [x + w, b - h, z1]); q([x - w, a - h, z0], [x - w, b - h, z1], [x - w, b + h, z1], [x - w, a + h, z0]);
    q([x - w, a + h, z0], [x - w, b + h, z1], [x + w, b + h, z1], [x + w, a + h, z0]); q([x - w, a - h, z0], [x + w, a - h, z0], [x + w, b - h, z1], [x - w, b - h, z1]); };
  for (let z = B.near; z < B.far - .1; z += 3) { const n = Math.min(z + 3, B.far); beam(X, z, n, z => deck(z) + .06, W, .14, [.16, .16, .16]); for (const x of [-W, W]) { beam(X + x, z, n, z => deck(z) - .1, .09, .42, pale); beam(X + x, z, n, z => deck(z) + 1.35, .05, .06, pale); beam(X + x, z, n, z => deck(z) + .75, .02, .03, pale); }
    m.box(X - W, deck(z) - .75, z - .09, X + W, deck(z) - .1, z + .09, iron); }
  const from = B.near - 54, to = B.far + 54; for (const x of [-3.05, -2.6, 2.6, 3.05]) for (const o of [0, .62]) for (let z = from; z < to; z += 3) beam(X + x, z, z + 3, z => chain(z) - o, .06, .13, iron);
  for (let z = B.near + 1.5; z < B.far; z += 1.5) for (const x of [-2.82, 2.82]) { const a = deck(z), b = chain(z); if (b - a > .5) m.box(X + x - .045, a, z - .045, X + x + .045, b, z + .045, iron); }
  for (let z = B.near; z <= B.far; z += 1.5) for (const x of [-W, W]) m.box(X + x - .03, deck(z), z - .03, X + x + .03, deck(z) + 1.35, z + .03, pale);
  const metal = new THREE.Mesh(m.build(), frosted(dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .1, side: THREE.DoubleSide })), { snow: .95, frost: .12, edge: .42 })); metal.castShadow = metal.receiveShadow = true; scene.add(metal);
}

function distance(renderer, scene) {
  const s = new Shape(), X = -560, c = [.95, .93, .9], D = 30; const steel = [.30, .32, .33];
  for (const [z, h] of [[-6, 40], [38, 46], [92, 52], [146, 46], [176, 40]]) { s.box(X - 9, -4, z - 5, X + 9, h, z + 5, c, .86, .86); s.box(X - 8.6, h, z - 5, X + 8.6, h + 1.6, z + 5, c); }
  s.box(X - 6, D, -120, X + 6, D + 1.6, 300, steel); s.box(X - 7, D + 7, -120, X + 7, D + 8.2, 300, steel);
  for (const [a, b] of [[-1, 33], [43, 87], [97, 141]]) for (const x of [-5, 5]) { const N = 14, p = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1; p.push([X + x, 9 + (D - 10) * (1 - t * t), a + (b - a) * i / N, 1]); } s.tube(p, 4, steel); for (let i = 1; i < N; i++) s.box(X + x - .4, p[i][1], p[i][2] - .4, X + x + .4, D, p[i][2] + .4, steel); }
  for (let z = -110; z < -10; z += 14) s.box(X - 5, 0, z - 1.5, X + 5, D, z + 1.5, c); for (let z = 188; z < 300; z += 14) s.box(X - 5, 0, z - 1.5, X + 5, D, z + 1.5, c);
  // Gored Goch
  const G = { x: -215, z: 92 }, white = [.80, .79, .75], slate = [.10, .105, .12];
  const house = (x, z, l, w, h, y = 1.7) => { s.box(x - l, y - 1, z - w, x + l, y + h, z + w, white); const r = y + h + w * .85, o = .15; s.quad([x - l - o, y + h - .1, z + w + o], [x + l + o, y + h - .1, z + w + o], [x + l + o, r, z], [x - l - o, r, z], slate); s.quad([x + l + o, y + h - .1, z - w - o], [x - l - o, y + h - .1, z - w - o], [x - l - o, r, z], [x + l + o, r, z], slate);
    for (const e of [-1, 1]) { s.quad([x + e * l, y + h, z + w * e], [x + e * l, y + h, z - w * e], [x + e * l, r - .05, z], [x + e * l, r - .05, z], white); s.box(x + e * (l - .4) - .35, r - .6, z - .3, x + e * (l - .4) + .35, r + .9, z + .3, white); }
    for (let i = -1; i <= 1; i++) for (const e of [-1, 1]) s.box(x + i * l * .55 - .35, y + .8, z + e * w - .04, x + i * l * .55 + .35, y + 1.8, z + e * w + .04, [.04, .045, .05]); };
  house(G.x, G.z, 4.6, 2.3, 2.9); house(G.x - 8, G.z + 1, 2.6, 1.9, 2.2); s.box(G.x + 7, .4, G.z - 1.2, G.x + 9.6, 5.4, G.z + 1.4, white, .92, .92);
  const m = new THREE.Mesh(s.build(), frosted(dress(new THREE.MeshLambertMaterial({ vertexColors: true })), { snow: .9 })); m.frustumCulled = false; scene.add(m);
  const g = new Shape(), N = 40, L = 9; for (let i = 0; i <= N; i++) for (let j = 0; j <= L; j++) { const a = i % N / N * 6.283, t = j / L, r = 17 * (.75 + .5 * noise(Math.cos(a) * 1.5 + 5, Math.sin(a) * 1.5 + 5)), x = Math.cos(a) * r * t, z = Math.sin(a) * r * .6 * t; g.v(G.x + x, 1.9 * (1 - t ** 4) * (.8 + .5 * fbm(x * .4, 0, z * .4, 3)) - t ** 6 * .6, G.z + z, 0, 1, 0); }
  for (let i = 0; i < N; i++) for (let j = 0; j < L; j++) { const p = i * (L + 1) + j; g.i.push(p, p + L + 1, p + 1, p + 1, p + L + 1, p + L + 2); } scene.add(new THREE.Mesh(g.build(true), shoreMaterial(renderer, { turf: true })));
}
export function createBridge(renderer, scene) { menai(renderer, scene); distance(renderer, scene); return {}; }
