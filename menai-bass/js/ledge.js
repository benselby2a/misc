// The rock you stand on, and what lies on it: a wet mat with its rule, the landing net, a tackle bag, a flask. Origin: the top of the rock
// where your feet are, looking along -z.
import * as THREE from '../lib/three.module.min.js';
import { murk } from './murk.js';
import { clamp, lerp, mulberry, smooth } from './strait.js';
import { ball, canvasTexture, cushion, dataTexture, extend, lathe, noise, normalTexture, Parts, partsMaterial, place, sheet, tube, V } from './modelkit.js';

const CX = .02, CZ = -.38, RX = 1.95, RZ = 1.42, DROP = 2.1, SPAN = 5;       // the slab's middle, half sizes, depth, and metres its picture covers
const MAT = { x: .04, z: -.62, w: 1.16, d: .47, yaw: .045, h: .013 };
export const RULE = { nose: -.52, z: .165 };     // on the mat: where 0 is, and how far down the rule lies
const n1 = noise(2), n2 = noise(13), n3 = noise(29);
const fbm = (x, z) => n1(x, z) + .5 * n2(x * 2.1, z * 2.1) + .25 * n3(x * 4.3, z * 4.3);
const rim = a => { let r = 1 + .055 * Math.sin(a * 2 + .7) + .05 * Math.sin(a * 3 + 2.1) + .035 * Math.sin(a * 7 + 1) + .04 * n1(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9); const c = Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5; return r * c ** (-1 / 5) * .94; };
// cracks: distance to a few wandering joints in the rock, metres
const JOINTS = [[-1.9, -1.05, 2.2, -.12, .10, 1], [-.9, .9, -.62, -1.9, .07, 2], [1.15, -2.0, 1.42, 1.1, .08, 3], [-1.9, .42, 1.3, .62, .07, 4]].map(([x0, z0, x1, z1, w, s]) => ({ x0, z0, dx: x1 - x0, dz: z1 - z0, l: Math.hypot(x1 - x0, z1 - z0), w, s }));
function crack(x, z, quick) { let best = 9, side = 0; for (const j of JOINTS) { const t = ((x - j.x0) * j.dx + (z - j.z0) * j.dz) / (j.l * j.l), raw = ((x - j.x0) * j.dz - (z - j.z0) * j.dx) / j.l; if (quick && Math.abs(raw) > .3) continue; const o = raw + j.w * n1(t * 9 + j.s * 11, j.s * 5) + .02 * n2(t * 40, j.s * 9), d = Math.abs(o) + (t < 0 || t > 1 ? .3 : 0) + .012 * smooth(.2, .8, n3(t * 6 + 7, j.s * 3)); if (d < best) { best = d; side = Math.sign(o) * j.s; } } return [best, side]; }
const flat = (x, z) => smooth(.15, .55, Math.max(Math.abs(x - MAT.x) / .9, Math.abs(z - MAT.z) / .55) - .55);      // level under the mat
function height(x, z) { const [d, s] = crack(x, z), k = flat(x, z), feet = smooth(.12, .5, Math.hypot(x, z)); return (.030 * fbm(x * 1.6 + 5, z * 1.6) + .010 * n3(x * 7, z * 7)) * k * feet + .008 * (Math.sin(s * 2.4)) * k * feet - .034 * Math.exp(-((d / .011) ** 2)) * (.25 + .75 * k); }

function rockTextures() {
  const N = 1024, col = new Uint8Array(N * N * 4), r = mulberry(41), lich = [];
  for (let i = 0; i < 150; i++) { const a = r() * 6.28, q = Math.sqrt(r()), big = r() ** 3; lich.push({ x: CX + Math.cos(a) * q * 2, z: CZ + Math.sin(a) * q * 1.6, r: .012 + big * .085, k: r(), p: r() * 60 }); }
  const cell = .25, near = new Map(); lich.forEach(l => { for (let i = Math.floor((l.x - l.r * 1.4) / cell); i <= (l.x + l.r * 1.4) / cell; i++) for (let j = Math.floor((l.z - l.r * 1.4) / cell); j <= (l.z + l.r * 1.4) / cell; j++) { const k = i * 97 + j; (near.get(k) || near.set(k, []).get(k)).push(l); } });
  const mix = (p, q, t) => { for (let i = 0; i < 3; i++) p[i] += (q[i] - p[i]) * t; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = CX + (i / N - .5) * SPAN, z = CZ - (j / N - .5) * SPAN, a = fbm(x * 2.2, z * 2.2), b = n2(x * 13, z * 13), c = n3(x * 47, z * 47), e = n1(x * 110, z * 110), [d] = crack(x, z, true);
    // schist: grey-green, banded, rusty where water sits
    const band = Math.sin((x * .5 + z * 1.9) * 26 + a * 3 + b * 1.2), p = [98 + a * 13 + b * 9 + band * 6, 98 + a * 12 + b * 9 + band * 6, 91 + a * 9 + b * 8 + band * 5]; let rough = .74 + .08 * b;
    mix(p, [122, 94, 64], .38 * smooth(.25, 1, n1(x * 1.7 + 20, z * 1.7 + 8) + .3 * b)); mix(p, [172, 170, 158], .55 * smooth(.80, .95, Math.abs(Math.sin((x * 1.4 - z * .55) * 2.3 + a * .9 + b * .10))** 24));   // quartz veins
    const sp = 1 + c * .14 + e * .13; for (let k = 0; k < 3; k++) p[k] *= sp;
    // wet hollows: darker and shiny
    const wet = smooth(-.05, .55, -fbm(x * 1.6 + 5, z * 1.6) * .8 + .25 * b - .1 + .5 * smooth(.95, .5, Math.hypot((x - MAT.x) / .95, (z - MAT.z) / .6))); for (let k = 0; k < 3; k++) p[k] *= 1 - .42 * wet; rough = lerp(rough, .20 + .1 * c * .5, wet);
    for (const l of near.get(Math.floor(x / cell) * 97 + Math.floor(z / cell)) || []) { const dx = x - l.x, dz = z - l.z, an = Math.atan2(dz, dx), q = Math.hypot(dx, dz) / (l.r * (1 + .22 * n1(an * 2.2 + l.p, 3) + .16 * n2(an * 6 + l.p, 5))); if (q < 1.05) { const on = smooth(1.03, .93, q) * (.55 + .45 * smooth(-.5, .2, c + b * .6)) * (l.r > .05 ? lerp(.45, 1, smooth(.3, .75, q)) : 1), tone = l.k < .36 ? [176, 128, 42] : l.k < .5 ? [186, 156, 74] : l.k < .86 ? [150, 158, 142] : [52, 54, 50], w = 1 + .16 * e + .1 * c; mix(p, [tone[0] * w, tone[1] * w, tone[2] * w], on * (l.k < .5 ? .85 : .62)); rough = lerp(rough, .92, on); } }
    if (d < .2) { const cr = Math.exp(-((d / .010) ** 2)), edge = Math.exp(-((d / .045) ** 2)); for (let k = 0; k < 3; k++) p[k] *= 1 - .80 * cr - .14 * edge; mix(p, [52, 60, 30], .4 * edge * smooth(-.1, .5, b + a * .4)); }
    const q = (j * N + i) * 4; col[q] = clamp(p[0], 0, 255); col[q + 1] = clamp(p[1], 0, 255); col[q + 2] = clamp(p[2], 0, 255); col[q + 3] = clamp(rough) * 255;
  }
  // close grain, repeating every 60 cm: height in alpha, for the shader to darken pits with
  const M = 512, h = new Float32Array(M * M), g = (x, y, f) => noise0[f](x * f * 8 / M, y * f * 8 / M), noise0 = {}; for (const f of [1, 2, 4, 8, 16]) noise0[f] = noise(70 + f, f * 8); const noise32 = noise(107, 256);
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const a = g(x, y, 4), b = g(x, y, 8), c = g(x, y, 16), e = noise32(x * .5, y * .5), chip = Math.abs(g(x, y, 2) + .35 * b);
    h[y * M + x] = g(x, y, 1) * 1.6 + g(x, y, 2) * 1.3 + a * 1.2 + b * .9 + c * .62 + e * .5 + (Math.floor((g(x, y, 2) + .5 * a) * 3.2 + .12 * c) * .38) - .9 * smooth(.09, 0, chip) * smooth(-.2, .5, g(x, y, 1)) - 1.4 * smooth(.42, .8, c * .7 + e * .5); }
  const fine = normalTexture(h, M, M, .85, { wrap: true }), D = fine.image.data; for (let i = 0; i < h.length; i++) D[i * 4 + 3] = clamp(.62 + h[i] * .085) * 255; fine.anisotropy = 8;
  return { map: dataTexture(col, N, N, { srgb: true }), fine };
}
function buildRock() {
  const A = 120, TOP = 34, SIDE = 20, pos = [], uv = [], idx = [], shade = [], r = V();
  const edge = a => [CX + Math.cos(a) * RX * rim(a), CZ + Math.sin(a) * RZ * rim(a)];
  for (let k = 0; k <= TOP + SIDE; k++) for (let i = 0; i <= A; i++) {
    const a = i / A * Math.PI * 2, [ex, ez] = edge(a);
    if (k <= TOP) { const t = (k / TOP) ** .85, x = lerp(CX, ex, t), z = lerp(CZ, ez, t); r.set(x, height(x, z) * (1 - .5 * smooth(.9, 1, t)) - .05 * smooth(.93, 1, t) ** 2, z); uv.push((x - CX) / SPAN + .5, .5 - (z - CZ) / SPAN); shade.push(1); }
    else { const d = (k - TOP) / SIDE, y = -.05 - d ** 1.15 * DROP, cx = Math.cos(a), cz = Math.sin(a), step = Math.floor((-y + .15 * n1(a * 3, 4)) / .36), ledgey = .10 * (n2(a * 5 + step * 7.3, step * 3.1)) + .07 * n1(a * 9 + 3, y * 4) + .035 * n3(a * 26, y * 11), out = .05 * smooth(0, .06, d) + ledgey * smooth(0, .12, d) + .30 * d ** 1.4;
      r.set(ex + cx * out, y, ez + cz * out * .8); const o = -y * .8; uv.push((ex + cx * o - CX) / SPAN + .5, .5 - (ez + cz * o - CZ) / SPAN); shade.push(lerp(.9, .62, smooth(0, .25, d))); }
    pos.push(r.x, r.y, r.z); if (k < TOP + SIDE && i < A) { const p = k * (A + 1) + i, q = p + A + 1; idx.push(p, q + 1, q, p, p + 1, q + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aShade', new THREE.Float32BufferAttribute(shade, 1)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let k = 0; k <= TOP + SIDE; k++) { const p = k * (A + 1), q = p + A; r.set(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize(); if (!k) r.set(0, 1, 0); n.setXYZ(p, r.x, r.y, r.z); n.setXYZ(q, r.x, r.y, r.z); } for (let i = 0; i <= A; i++) n.setXYZ(i, 0, 1, 0);
  const { map, fine } = rockTextures(); fine.repeat.set(SPAN / .6, SPAN / .6); fine.wrapS = fine.wrapT = THREE.RepeatWrapping;
  const mat = extend(murk(new THREE.MeshStandardMaterial({ map, normalMap: fine, normalScale: new THREE.Vector2(1, 1), roughness: 1, metalness: 0 })), 'rock', s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShade; varying float vShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = aShade;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vShade; float rockRough;').replace('#include <map_fragment>', `
      vec4 big = texture2D(map, vMapUv); float pit = texture2D(normalMap, vNormalMapUv).a, pit2 = texture2D(normalMap, vNormalMapUv * .23 + .37).a;
      diffuseColor.rgb *= big.rgb * mix(.45, 1.30, pit) * mix(.72, 1.22, pit2) * vShade; rockRough = big.a + (pit - .6) * .25;
      // the tide's mark: black and wet, then green, barnacles at the line
      float y = vMurkPos.y + (pit2 - .6) * .35, tide = smoothstep(.62, .22, y), slime = smoothstep(.30, .02, y);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.42, .43, .40), tide); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .055, .018) * (.5 + pit), slime * .7);
      float speck = texture2D(normalMap, vNormalMapUv * 3.7).a, shell = smoothstep(.66, .76, speck) * smoothstep(.5, .7, pit2) * smoothstep(.05, .18, y) * smoothstep(.55, .38, y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .41, .36), shell * .7); rockRough = mix(rockRough, .24 + .25 * pit, tide);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rockRough, .1, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(nonPerturbedNormal, normal, mix(.45, 1., smoothstep(.2, .6, rockRough))));');
  });
  return new THREE.Mesh(g, mat);
}
// bladder wrack hanging off the sides at the water's edge
function buildWeed() {
  const r = mulberry(88), p = new Parts(), one = new THREE.Color();
  for (let i = 0; i < 190; i++) {
    const a = r() * Math.PI * 2, k = rim(a), bx = CX + Math.cos(a) * RX * k, bz = CZ + Math.sin(a) * RZ * k, top = -.60 - r() * .55, n = 5 + Math.floor(r() * 4), tone = [0x2e2f12, 0x3b3414, 0x262b10, 0x463818][Math.floor(r() * 4)];
    for (let j = 0; j < n; j++) { const l = .22 + r() * .38, w = .008 + r() * .010, sx = (r() - .5) * .22, turn = a + (r() - .5) * 1.4, o = .13 + r() * .06, c = Math.cos(a), s = Math.sin(a), tx = -Math.sin(turn), tz = Math.cos(turn);
      p.add(sheet(1, 5, (u, v) => { const wd = w * (1 - .55 * v) * (1 + .35 * Math.sin(v * 19 + i)), out = o + .10 * Math.sin(v * 2.4) + .05 * v; return [bx + c * out + -s * (sx + v * .06 * Math.sin(i + j)) + tx * (u - .5) * 2 * wd, top - l * v * (1 - .25 * v) + .003 * Math.cos((u - .5) * 6), bz + s * out + c * (sx + v * .06 * Math.sin(i + j)) + tz * (u - .5) * 2 * wd]; }), { color: one.set(tone).clone(), rough: .28 });
      if (j % 2) for (const f of [.45, .72]) p.add(new THREE.OctahedronGeometry(.0085 + r() * .003), { color: one.set(0x4d4a1c).clone(), rough: .25 }, [bx + c * (o + .10 * Math.sin(f * 2.4) + .05 * f) - s * sx + tx * w * .4, top - l * f * (1 - .25 * f), bz + s * (o + .10 * Math.sin(f * 2.4) + .05 * f) + c * sx + tz * w * .4]); }
  }
  const m = new THREE.Mesh(p.build(), partsMaterial({ side: THREE.DoubleSide }, { glow: .12 })); return m;
}
function buildMat() {
  const { w, d, h } = MAT, W = 2048, H = Math.round(W * d / w), px = W / w, X = m => (m + w / 2) * px, Y = m => (m + d / 2) * px, g0 = RULE.nose, y0 = RULE.z;
  const map = canvasTexture(W, H, (c) => {
    c.fillStyle = '#25343a'; c.fillRect(0, 0, W, H); const r = mulberry(3);
    for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? 'rgba(12,18,20,.10)' : 'rgba(120,150,150,.05)'; const q = 4 + r() * 40; c.beginPath(); c.ellipse(r() * W, r() * H, q, q * (.3 + r() * .5), r() * 3, 0, 7); c.fill(); }
    c.fillStyle = '#e4e6dc'; c.fillRect(X(g0) - 22, Y(y0 - .012), (.012 + 1.08) * px, .052 * px); c.fillStyle = '#14191b'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let q = 0; q <= 1050; q += 1) { const x = X(g0 + q / 1000); if (q % 5) continue; const l = q % 100 === 0 ? .016 : q % 50 === 0 ? .0135 : q % 10 === 0 ? .010 : .0055; c.fillRect(x - (q % 100 ? .9 : 1.8), Y(y0 - .012), q % 100 ? 1.8 : 3.6, l * px); }
    c.font = `700 ${Math.round(.0115 * px)}px Arial, Helvetica, sans-serif`; for (let q = 5; q <= 105; q += 5) c.fillText(q, X(g0 + q / 100), Y(y0 + .0105));
    for (let q = 0; q <= 41 * 4; q++) { const x = X(g0 + q * .0254 / 4), l = q % 4 === 0 ? .010 : q % 2 ? .004 : .0065; c.fillRect(x - .9, Y(y0 + .040) - l * px, 1.8, l * px); }
    c.font = `600 ${Math.round(.0085 * px)}px Arial, Helvetica, sans-serif`; for (let q = 1; q <= 41; q++) c.fillText(q, X(g0 + q * .0254), Y(y0 + .0245)); c.font = `600 ${Math.round(.007 * px)}px Arial, Helvetica, sans-serif`; c.fillText('cm', X(g0) + 26, Y(y0 + .0065)); c.fillText('in', X(g0) + 22, Y(y0 + .0245));
    // the legal limit, and what we are here for
    const flag = (cm, text, col, ink) => { const x = X(g0 + cm / 100); c.fillStyle = col; c.fillRect(x - 2.5, Y(y0 - .034), 5, .074 * px); c.font = `700 ${Math.round(.0098 * px)}px Arial, Helvetica, sans-serif`; const tw = c.measureText(text).width + 20; c.fillRect(x, Y(y0 - .034), tw, .0165 * px); c.fillStyle = ink; c.textAlign = 'left'; c.fillText(text, x + 10, Y(y0 - .0252)); c.textAlign = 'center'; };
    flag(42, '42 cm  LEGAL MINIMUM', '#b8352a', '#fff'); flag(70, '70 cm  LUNKER', '#d9a02c', '#1a1a14');
    for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(20,26,28,${.05 + r() * .14})`; c.lineWidth = .8 + r() * 1.6; const x = r() * W, y = r() * H, q = r() * 6.28, l = 30 + r() * 170; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(q) * l * .5 + 12, y + Math.sin(q) * l * .5, x + Math.cos(q) * l, y + Math.sin(q) * l); c.stroke(); }
  }); map.anisotropy = 8;
  // water standing on it in beads
  const nw = 1024, nh = 416, hh = new Float32Array(nw * nh), r = mulberry(77); for (let i = 0; i < 1500; i++) { const x = r() * nw, y = r() * nh, q = 1.4 + r() ** 5 * 9, e = .75 + r() * .5; for (let b = Math.max(0, y - q | 0); b < Math.min(nh, y + q); b++) for (let a = Math.max(0, x - q * 1.4 | 0); a < Math.min(nw, x + q * 1.4); a++) { const t = 1 - ((a - x) / e / q) ** 2 - ((b - y) / q) ** 2; if (t > 0) hh[b * nw + a] = Math.max(hh[b * nw + a], Math.sqrt(t) * q * .55); } }
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) hh[y * nw + x] += .10 * n3(x * .5, y * .5) + .8 * n1(x * .012, y * .012) * 2;
  const geo = sheet(76, 34, (u, v) => { const x = (u - .5) * w, z = (.5 - v) * d, ex = w / 2 - Math.abs(x), ez = d / 2 - Math.abs(z), e = Math.min(ex, ez), c = .045, round = ex < c && ez < c ? c - Math.hypot(c - ex, c - ez) : e; let X1 = x, Z1 = z; if (ex < c && ez < c) { const q = Math.hypot(c - ex, c - ez), m = Math.max(c - ex, c - ez), k = m / (q || 1); X1 = Math.sign(x) * (w / 2 - c + (c - ex) * k); Z1 = Math.sign(z) * (d / 2 - c + (c - ez) * k); }
    const f = Math.min(e, ex < c && ez < c ? c - Math.max(c - ex, c - ez) : e); return [X1, h * smooth(0, .010, f) + .0055 * Math.exp(-(((f - .013) / .007) ** 2)) + .0022 * n1(x * 5, z * 5) * smooth(.03, .1, f) - .003 * smooth(.012, 0, f), Z1]; });
  const mat = murk(new THREE.MeshPhysicalMaterial({ map, normalMap: normalTexture(hh, nw, nh, .7), roughness: .34, metalness: 0, clearcoat: .55, clearcoatRoughness: .16 })); mat.clearcoatNormalMap = mat.normalMap;
  const m = new THREE.Mesh(geo, mat); m.position.set(MAT.x, 0, MAT.z); m.rotation.y = MAT.yaw; return m;
}
function buildProps() {
  const p = new Parts(), n = noise(61), at = (x, y, z, yaw = 0) => (...m) => place(x, y, z, 0, yaw, 0).multiply(place(...m));
  // the bag: waxed canvas with leather straps
  { const m = at(.98, .002, -1.22, -.42), cloth = (x, y, z) => new THREE.Color(0x4d4a33).multiplyScalar(.86 + .22 * n(x * 24 + 9, y * 24 + z * 20) + .10 * n(x * 90, y * 90 + z * 70)), canvas = { color: cloth, rough: .86, grain: .16 }, hide = { color: (x, y, z) => new THREE.Color(0x4a2c18).multiplyScalar(.85 + .3 * n(x * 60 + 4, y * 60 + z * 60)), rough: .48 }, brass = { color: 0xa98442, rough: .3, metal: 1 };
    const lumpy = (a, b) => v => { const k = b * (n(v.x * 9 + a, v.y * 9 + v.z * 7) + .5 * n(v.x * 22 + a, v.z * 22 + v.y * 18)); v.x += k * Math.sign(v.x) * .7; v.z += k * Math.sign(v.z); v.y += k * .8 - .10 * Math.max(0, v.y) * (v.x / .2) ** 2 * .6; };
    p.add(cushion(.44, .27, .21, .055, 9, lumpy(3, .012)), canvas, m(0, .135, 0)); p.add(cushion(.425, .035, .235, .017, 8, v => { v.y -= .9 * Math.max(0, v.z - .02) ** 1.6 * 4 + .09 * (v.x / .2) ** 2 * .3; lumpy(8, .006)(v); }), canvas, m(0, .272, .012));
    p.add(cushion(.425, .15, .016, .007, 7, lumpy(11, .006)), canvas, m(0, .205, .122, .10)); for (const s of [-1, 1]) p.add(cushion(.165, .13, .05, .02, 6, lumpy(17 + s, .007)), canvas, m(s * .100, .075, .118));
    for (const s of [-1, 1]) { p.add(tube([[s * .115, .283, -.10], [s * .115, .294, 0], [s * .115, .283, .105], [s * .115, .225, .140], [s * .115, .14, .140], [s * .115, .095, .150]], .014, { seg: 8, smooth: 24, flat: .16, up: V(1, 0, 0) }), hide, m(0, 0, 0)); p.add(new THREE.TorusGeometry(.014, .0022, 6, 4), brass, m(s * .115, .135, .146, 0, 0, Math.PI / 4)); }
    p.add(tube([[-.215, .23, -.02], [-.30, .13, .06], [-.33, .02, .16], [-.20, .010, .27], [.02, .008, .29], [.20, .010, .25], [.31, .03, .13], [.29, .14, .04], [.215, .23, -.02]], .017, { seg: 8, smooth: 70, flat: .14, up: V(0, 1, 0) }), { color: 0x3a3826, rough: .9, grain: .25 }, m(0, 0, 0));
    p.add(tube([[-.05, .285, 0], [-.04, .325, 0], [.04, .325, 0], [.05, .285, 0]], .008, { seg: 7, smooth: 16 }), hide, m(0, .004, 0)); }
  // a steel flask, dented by years of service
  { const m = at(.63, .004, -1.17, .3), steel = { color: 0x9da3a5, rough: .30, metal: 1 }; p.add(lathe([[0, 0], [.036, 0], [.0385, .003], [.0385, .012], [.0375, .015], [.0375, .185], [.036, .196], [.029, .210], [.0285, .214]], 34), { color: (x, y) => new THREE.Color(y > .015 && y < .186 ? 0x24483c : 0xa2a7a8), rough: .34, metal: .55 }, m(0, 0, 0)); p.add(lathe([[.0295, .212], [.0310, .214], [.0310, .262], [.0290, .268], [0, .269]], 30), steel, m(0, 0, 0)); p.add(lathe([[.0312, .219], [.0318, .220], [.0318, .223], [.0312, .224]], 30), steel, m(0, 0, 0)); }
  // spare lures in an open box
  { const m = at(-.02, .003, -1.12, .22), box = { color: 0x23292c, rough: .5 }; p.add(cushion(.24, .006, .15, .0025, 2), box, m(0, .003, 0)); for (const s of [-1, 1]) { p.add(cushion(.24, .030, .005, .002, 2), box, m(0, .017, s * .0735)); p.add(cushion(.005, .030, .15, .002, 2), box, m(s * .119, .017, 0)); } for (const z of [-.025, .025]) p.add(cushion(.23, .024, .003, .0014, 2), box, m(0, .015, z));
    p.add(cushion(.24, .006, .15, .0025, 2), { color: 0x3b474a, rough: .22 }, m(0, .092, -.112, 1.25)); const hues = [[0x2f6b86, 0xe8e6da], [0xc7502a, 0xf0dfb0], [0x5b7a3a, 0xe9ead8], [0x9aa3a8, 0xdfe3e4], [0xb08a2e, 0xf0e6c4], [0x31363a, 0xb9bcb6]];
    hues.forEach(([a, b], i) => p.add(new THREE.SphereGeometry(1, 16, 12), { color: (x, y) => new THREE.Color(a).lerp(new THREE.Color(b), smooth(.35, -.1, y)), rough: .16, metal: .3 }, m((i % 2 - .5) * .112, .016, (Math.floor(i / 2) - 1) * .049 + .003, 0, .12 * Math.sin(i * 5), 0, [.046, .0085, .0068]))); }
  // the net's frame and handle, lying to the left
  const net = place(-1.30, .02, -.42, 0, 1.12, 0), alloy = { color: 0x70777b, rough: .34, metal: 1 }, black = { color: 0x141617, rough: .7 };
  const hoop = Array.from({ length: 49 }, (_, i) => hoopAt(i / 48)); p.add(tube(hoop, .0062, { seg: 9 }), alloy, net); p.add(cushion(.085, .026, .046, .010, 3), black, net.clone().multiply(place(.03, .010, 0)));
  p.add(tube([[.06, .012, 0], [.78, .016, 0]], .0105, { seg: 14 }), alloy, net); p.add(tube([[.48, .0145, 0], [.80, .016, 0]], .0145, { seg: 14 }), { ...black, rough: .92, grain: .2 }, net); p.add(ball(.0155, 14, 10), black, net.clone().multiply(place(.80, .016, 0)));
  return p.build();
}
const hoopAt = t => { const a = t * Math.PI * 2, x = -.29 - .29 * Math.cos(a), w = .235 * Math.sin(a) * (1 + .22 * Math.cos(a + Math.PI)); return [x, .010 + .012 * smooth(.5, 0, Math.abs(x)), w]; };
function buildNetting() {
  const map = canvasTexture(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.lineCap = 'round'; for (const [col, lw] of [['rgba(14,18,18,1)', 26], ['rgba(58,68,66,1)', 10]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (const o of [-1, 0, 1]) { g.moveTo(o * w - w / 2, -h / 2); g.lineTo((o + 1.5) * w, h * 1.5); g.moveTo((o + 1) * w + w / 2, -h / 2); g.lineTo((o - .5) * w, h * 1.5); } g.stroke(); } });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(26, 24);
  // rubber mesh gathered in folds inside the hoop, spilling a little over its edge
  const geo = sheet(40, 26, (u, v) => { const [hx, hy, hz] = hoopAt(u), k = v, x = lerp(hx, -.33 + .10 * Math.sin(u * 13), k), z = lerp(hz, .05 * Math.cos(u * 17), k); return [x, Math.max(.004, hy * (1 - k) + .030 * Math.sin(k * 3.14) * (.55 + .45 * Math.sin(u * 44 + k * 5)) + .012 * n2(x * 22, z * 22)), z]; }, { uv: (u, v) => { const [hx, , hz] = hoopAt(u); return [lerp(hx, -.29, v) * 1.7 + .1 * v, lerp(hz, 0, v) * 1.7 + .12 * Math.sin(u * 6.28) * v]; } });
  const m = new THREE.Mesh(geo, murk(new THREE.MeshStandardMaterial({ map, alphaTest: .45, side: THREE.DoubleSide, roughness: .48 }))); m.applyMatrix4(place(-1.30, .02, -.42, 0, 1.12, 0)); m.material.map.anisotropy = 8; return m;
}
// soft darkness where things touch the rock; one picture, one mesh. kinds: rectangles with blurred edges
function shadowPatch(list) {
  const map = canvasTexture(128, 128, (g, w) => { const im = g.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const q = Math.hypot(Math.max(0, Math.abs(x / w * 2 - 1) - .5), Math.max(0, Math.abs(y / w * 2 - 1) - .5)) / .5; im.data[(y * w + x) * 4 + 3] = 255 * smooth(1, 0, q) ** 1.3; } g.putImageData(im, 0, 0); });
  const mat = new THREE.MeshBasicMaterial({ map, color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: .72 });
  const pos = [], uv = [], idx = []; for (const [x, z, w, d, yaw, y = .004, over] of list) { const N = 8, b = pos.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = (i / N - .5) * w, c = (j / N - .5) * d, X = x + a * Math.cos(yaw) + c * Math.sin(yaw), Z = z - a * Math.sin(yaw) + c * Math.cos(yaw); pos.push(X, over ? y : height(X, Z) + y, Z); uv.push(i / N, j / N); if (i < N && j < N) { const k = b + j * (N + 1) + i; idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.renderOrder = -2; return m;
}
export function createLedge() {
  const group = new THREE.Group(), rock = buildRock(), weed = buildWeed(), mat = buildMat(), props = new THREE.Mesh(buildProps(), partsMaterial()), net = buildNetting();
  for (const m of [rock, mat, props, net]) { m.castShadow = m !== rock; m.receiveShadow = true; }
  const under = shadowPatch([[MAT.x, MAT.z, MAT.w * 1.12, MAT.d * 1.28, MAT.yaw], [.98, -1.22, .74, .52, -.42], [.63, -1.17, .16, .16, 0], [-.02, -1.12, .36, .27, .22], [-1.42, -.16, .74, .60, 1.12], [-1.11, -.81, .95, .075, 1.12]]);
  const contact = shadowPatch([[0, 0, 1, .34, 0, 0, true]]); contact.visible = false; contact.material.opacity = .8;
  group.add(rock, weed, mat, props, net, under, contact);
  const matPos = V(MAT.x, MAT.h, MAT.z), matYaw = MAT.yaw, turn = new THREE.Quaternion(), flatOut = new THREE.Matrix4();
  return { group, matPos, matYaw,
    // puts a bass (from createBass) on its side on the mat, its nose to the rule's 0, back away from you. Adds it to the ledge
    lay(bass) {
      group.add(bass.group); const L = bass.length, c = Math.cos(matYaw), s = Math.sin(matYaw), x = RULE.nose + L / 2 + .012 * L, z = RULE.z - .075 - .112 * L;
      bass.group.position.set(MAT.x + x * c + z * s, MAT.h + .0590 * L * lerp(.97, 1.26, smooth(1, 14, (L / .35) ** 3)) + .003, MAT.z - x * s + z * c);
      turn.setFromRotationMatrix(flatOut.makeBasis(V(-1, 0, 0), V(0, 0, -1), V(0, -1, 0))); bass.group.quaternion.setFromAxisAngle(V(0, 1, 0), matYaw).multiply(turn);
      contact.visible = true; contact.position.set(bass.group.position.x, MAT.h + .0025, bass.group.position.z).addScaledVector(V(c, 0, -s), -.04 * L); contact.rotation.y = matYaw; contact.scale.set(L * 1.06, 1, L); group.updateMatrixWorld(true);
    },
    clear() { contact.visible = false; },
    dispose() { group.traverse(m => { m.geometry?.dispose(); if (m.material) { m.material.map?.dispose(); m.material.normalMap?.dispose(); m.material.dispose(); } }); },
  };
}
