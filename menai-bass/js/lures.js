// The five lures, close up. Nose along +x, true size (12 to 15 cm). Each moves as its real one does.
import * as THREE from '../lib/three.module.min.js';
import { murk } from './murk.js';
import { clamp, lerp, mulberry, smooth } from './strait.js';
import { BUMP, CLIMB, canvasTexture, extend, join, normalTexture, Parts, partsMaterial, place, sheet, tube, V } from './modelkit.js';

const STEEL = { color: 0x9aa0a4, rough: .22, metal: 1 }, DARK = { color: 0x4a4d50, rough: .28, metal: 1 };
const ring = (parts, r, wire, look, m) => parts.add(new THREE.TorusGeometry(r, wire, 6, 18), look, m);
// one bend of a hook, eye at the origin, hanging down -y, point turning towards +x. size: shank length
const bendOf = (size, gap) => { const pts = [[0, 0, 0], [0, -size * .3, 0], [0, -size * .62, 0]], r = gap / 2; for (let i = 1; i <= 7; i++) { const a = Math.PI * i / 7; pts.push([r - r * Math.cos(a), -size * .66 - r * 1.05 * Math.sin(a), 0]); } pts.push([gap * 1.02, -size * .52, 0], [gap * .97, -size * .36, 0]); return pts; };
function hook(parts, at, { size = .022, gap = .0088, wire = .00062, arms = 3, feather = false } = {}, look = DARK) {
  const m = at instanceof THREE.Matrix4 ? at : place(...at);
  for (let k = 0; k < arms; k++) {
    const turn = m.clone().multiply(place(0, 0, 0, 0, k * Math.PI * 2 / arms + .5, 0));
    parts.add(tube(bendOf(size, gap), t => wire * (t > .86 ? Math.max(.12, (1 - t) / .14) : 1), { seg: 6, smooth: 30, up: V(0, 0, 1) }), look, turn);
    parts.add(new THREE.ConeGeometry(wire * .8, size * .09, 4), look, turn.clone().multiply(place(gap * .86, -size * .45, 0, 0, 0, 2.5)));   // the barb
  }
  parts.add(tube([[0, 0, 0], [0, -size * .45, 0]], wire * 1.45, { seg: 7 }), look, m);
  ring(parts, wire * 2.6, wire * .8, look, m.clone().multiply(place(0, wire * 2.6, 0)));
  if (feather) { const r = mulberry(4); for (let i = 0; i < 46; i++) { const a = r() * 6.28, l = size * (1.1 + r() * .9), o = .0012 + r() * .0045; parts.add(tube([[0, -size * .22, 0], [Math.cos(a) * o * .6, -size * .22 - l * .5, Math.sin(a) * o * .6], [Math.cos(a) * o, -size * .22 - l, Math.sin(a) * o]], t => .00042 * (1 - t * .7), { seg: 3, smooth: 5, flat: 2.2 }), { color: i % 7 ? 0xe9e8df : 0xb8392c, rough: .75 }, m); }
    parts.add(tube([[0, -size * .12, 0], [0, -size * .34, 0]], .0015, { seg: 8 }), { color: 0xa32318, rough: .4 }, m); }
}
const split = (parts, x, y, z = 0, r = .0026, turn = 0) => { ring(parts, r, .00036, STEEL, place(x, y, z, 0, turn, 0)); ring(parts, r, .00036, STEEL, place(x, y, z + .0006, 0, turn, .8)); };
// eyes with depth: a printed disc under a clear dome is close enough to one glossy dome
const eyeLook = r => (x, y, z) => { const q = Math.hypot(x, y) / r, a = Math.atan2(y, x), c = new THREE.Color(q < .47 ? 0x030404 : q < .55 ? 0xc98a1e : q < .86 ? 0xa8924e : 0x101211); return q > .5 && q < .86 ? c.multiplyScalar(1.05 - .6 * smooth(.6, .88, q) + .16 * Math.sin(a * 13 + q * 9)) : c; };
function eyes(parts, x, y, z, r, tilt = 0) { for (const s of [1, -1]) parts.add(sheet(28, 16, (u, v) => { const a = -u * Math.PI * 2, q = r * v; return [q * Math.cos(a), q * Math.sin(a), r * .42 * Math.sqrt(1 - v * v * .98)]; }), { color: eyeLook(r), rough: .05 }, place(x, y, s * z, s < 0 ? Math.PI : 0, s * tilt * (s < 0 ? -1 : 1), 0)); }

// a hard lure's shell. shape(t) -> [mid height, half height, half width]; paint(ctx, w, h): left to right is nose to tail, top is the back
function shell(L, shape, nu = 44, nv = 26) {
  return sheet(nu, nv, (u, v) => { const t = clamp(.5 - .5 * Math.cos(Math.PI * u), .0004, .9996), [y, h, w] = shape(t), a = v * Math.PI * 2; return [L * (.5 - t), y + h * Math.cos(a), w * Math.sin(a)]; },
    { uv: (u, v) => [.5 - .5 * Math.cos(Math.PI * u), .5 + .5 * Math.cos(v * Math.PI * 2)] });
}
const fixOut = g => { const p = g.attributes.position, n = g.attributes.normal, i = Math.floor(p.count * .37); let s = 0; for (let k = 0; k < p.count; k += 7) s += n.getZ(k) * p.getZ(k); if (s < 0) { const a = g.index.array; for (let k = 0; k < a.length; k += 3) { const t = a[k]; a[k] = a[k + 1]; a[k + 1] = t; } for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); } return g; };
const blend = (g, w, h, stops) => { const m = g.createLinearGradient(0, 0, 0, h); stops.forEach(([t, c]) => m.addColorStop(t, c)); g.fillStyle = m; g.fillRect(0, 0, w, h); };
// a net of printed scales, fading out towards the belly
function scales(g, w, h, y0, y1, size, dark, light) { let row = 0; for (let y = y0 * h; y < y1 * h; y += size * .5, row++) for (let x = (row & 1) * size * .5; x < w * .93; x += size) { if (x < w * .2) continue; const fade = 1 - (y / h - y0) / (y1 - y0);
  g.strokeStyle = `rgba(${dark},${.35 * fade})`; g.lineWidth = 1; g.beginPath(); g.arc(x, y, size * .52, -1.3, 1.3); g.stroke(); g.fillStyle = `rgba(${light},${.16 * fade})`; g.fill(); } }
const gillMark = (g, x, h, c) => { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.ellipse(x - 26, h * .5, 30, h * .23, 0, -1.25, 1.25); g.stroke(); };
const speck = (g, w, h, n, seed, fn) => { const r = mulberry(seed); for (let i = 0; i < n; i++) fn(r() * w, r() * h, r()); };
// moulded plastic under lacquer: scales pressed into it, and foil behind the paint whose facets each flash their own colour as the lure turns.
// size: scales along and round; foil: how strong; flat: no scales
const holo = (mat, { size = [58, 26], foil = 1, press = 1 } = {}) => extend(mat, 'holo' + [size, foil, press], s => {
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CLIMB}
      vec3 h32(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 net = vMapUv * vec2(${size.map(v => v.toFixed(1)).join()}); net.x += .5 * mod(floor(net.y), 2.); vec2 way = fract(net) - vec2(.18, .5); vec3 mine = h32(floor(net)), wide = h32(floor(vMapUv * vec2(26., 9.) + vec2(vMapUv.y * 7., 0.)));
      float see = clamp(1.5 - 2.6 * length(fwidth(vMapUv * vec2(${size.map(v => v.toFixed(1)).join()}))), 0., 1.) * ${press.toFixed(2)} * smoothstep(.17, .24, vMapUv.x) * (1. - smoothstep(.90, .96, vMapUv.x)), r = length(way * vec2(.95, 1.25)), lip = smoothstep(.40, .56, r) * (1. - smoothstep(.56, .70, r));
      vec2 sx = dFdx(vMapUv) * vec2(${size.map(v => v.toFixed(1)).join()}), sy = dFdy(vMapUv) * vec2(${size.map(v => v.toFixed(1)).join()}); climb += see * vec2(dot(way, sx), dot(way, sy)) * (-.00050 + .0009 * lip);
      diffuseColor.rgb *= 1. - .40 * see * lip * smoothstep(.12, .5, vMapUv.y); float flank = smoothstep(.10, .38, vMapUv.y) * (1. - smoothstep(.70, .90, vMapUv.y)) * smoothstep(.06, .2, vMapUv.x);`)
    .replace('#include <normal_fragment_maps>', BUMP)
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 E = normalize(vViewPosition), n1 = normalize(normal + .34 * (mix(wide, mine, see * .6) - .5)); float turn = dot(n1, E); vec3 hue = .55 + .45 * cos(6.283 * (turn * 2.6 + wide.x * .7 + vMapUv.x * 1.5 + vec3(0., .33, .67)));
        vec3 around = reflectedLight.indirectSpecular + reflectedLight.indirectDiffuse * .5; reflectedLight.indirectSpecular += dot(around, vec3(.333)) * hue * flank * ${(foil * .85).toFixed(2)} * (.35 + 1.1 * mine.y * mine.y);
        #if NUM_DIR_LIGHTS > 0
          vec3 H = normalize(E + directionalLights[0].direction); reflectedLight.directSpecular += directionalLights[0].color * (.25 + hue) * flank * ${foil.toFixed(2)} * (pow(max(dot(n1, H), 0.), 50.) * .30 + pow(max(dot(n1, H), 0.), 500.) * .9);
        #endif
      }`);
});
const lacquer = (map, o, h) => holo(murk(new THREE.MeshPhysicalMaterial({ map, roughness: .3, metalness: .35, clearcoat: 1, clearcoatRoughness: .04, ...o })), h);

const MAKE = {
  surface() {      // a cigar that walks from side to side: mullet colours, feathered tail
    const L = .128, shape = t => { const r = .0098 * Math.pow(clamp(t / .30), .46) * (1 - .60 * smooth(.42, 1, t)) * Math.sqrt(clamp((1 - t) / .03)); return [-.0012 * Math.sin(t * Math.PI) + .0025 * smooth(.6, 1, t), r * 1.10, r]; };
    const map = canvasTexture(1024, 256, (g, w, h) => {
      blend(g, w, h, [[0, '#0f2230'], [.16, '#1f4a5f'], [.32, '#6d97a3'], [.42, '#c9d6d3'], [.62, '#e6e6dc'], [1, '#f6f1e6']]);
      scales(g, w, h, .05, .66, 17, '18,40,52', '220,245,250'); speck(g, w, h * .3, 260, 3, (x, y, r) => { g.fillStyle = `rgba(6,16,24,${.2 + r * .3})`; g.beginPath(); g.arc(x, y, 1 + r * 2.5, 0, 7); g.fill(); });
      const m = g.createLinearGradient(0, h * .6, 0, h); m.addColorStop(0, 'rgba(196,40,28,0)'); m.addColorStop(1, 'rgba(190,30,24,.95)'); g.fillStyle = m; g.beginPath(); g.ellipse(w * .15, h, w * .075, h * .42, 0, 0, 7); g.fill(); gillMark(g, w * .19, h, 'rgba(20,32,38,.55)');
    });
    const b = new Parts(); eyes(b, L * .5 - .0145, .0018, .0068, .0036, .28); ring(b, .0017, .0005, STEEL, place(L / 2 + .0012, .0003, 0, 0, 0, 0));
    ring(b, .0017, .0005, STEEL, place(.021, -.0123, 0, 0, Math.PI / 2, 0)); ring(b, .0017, .0005, STEEL, place(-L / 2 - .0008, .0024, 0)); split(b, .021, -.0158); split(b, -L / 2 - .0042, .0018, 0, .0026, Math.PI / 2);
    const belly = new Parts(); hook(belly, [0, 0, 0], { size: .024, gap: .0095 }); const tail = new Parts(); hook(tail, [0, 0, 0], { size: .021, gap: .0085, feather: true });
    return { L, shells: [[fixOut(shell(L, shape)), lacquer(map)]], fixed: b, hooks: [[belly, .021, -.018, .15], [tail, -L / 2 - .0062, .0014, -1.25]], act(o, dt, s, m) {
      o.side = o.side || 1; if (s.twitch) { o.side *= -1; o.kick = 1; } o.kick = (o.kick || 0) * Math.exp(-dt * 2.6);   // each twitch throws the nose over
      const go = .25 + .75 * s.action; m.rotation.y += (o.side * .75 * o.kick * go + .10 * Math.sin(o.t * 5) * clamp(s.speed) - m.rotation.y) * (1 - Math.exp(-dt * 11));
      m.rotation.z = -.0 + .16 - .13 * clamp(s.speed * 1.4) + .03 * Math.sin(o.t * 2.1); m.rotation.x = m.rotation.y * -.35; m.position.z = m.rotation.y * .012; m.position.y = .0035 * Math.sin(o.t * 2.3) - .003; } };
  },
  minnow() {       // slim, with a clear diving lip: green back, holographic flank, orange throat
    const L = .138, shape = t => { const r = Math.pow(clamp(t / .24), .5) * (1 - .74 * smooth(.34, .97, t)) * Math.sqrt(clamp((1 - t) / .02)); return [.0016 * Math.sin(t * 3.1) + .0012 * smooth(.6, 1, t), .0102 * r, .0068 * r]; };
    const map = canvasTexture(1024, 256, (g, w, h) => {
      blend(g, w, h, [[0, '#0d1b12'], [.13, '#24462c'], [.27, '#5f8a4d'], [.37, '#b7cdb0'], [.6, '#dfe6e4'], [.84, '#f0ece0'], [1, '#e9d9bf']]);
      scales(g, w, h, .06, .8, 15, '20,40,30', '235,255,245'); const r = mulberry(8); for (let i = 0; i < 9; i++) { const x = w * (.28 + i * .072); g.fillStyle = 'rgba(14,30,20,.42)'; g.beginPath(); g.ellipse(x + r() * 8, h * .2, 7 + r() * 6, h * (.15 + r() * .06), .15, 0, 7); g.fill(); }
      const m = g.createLinearGradient(0, h * .66, 0, h); m.addColorStop(0, 'rgba(226,104,30,0)'); m.addColorStop(1, 'rgba(222,92,24,.95)'); g.fillStyle = m; g.beginPath(); g.ellipse(w * .17, h, w * .17, h * .5, 0, 0, 7); g.fill(); gillMark(g, w * .2, h, 'rgba(18,30,22,.6)'); g.fillStyle = 'rgba(12,16,14,.75)'; g.beginPath(); g.arc(w * .235, h * .45, 9, 0, 7); g.fill();
    });
    const b = new Parts(); eyes(b, L / 2 - .0125, .002, .0046, .0037, .3); ring(b, .0016, .00048, STEEL, place(L / 2 + .0012, .0006, 0));
    const belly = [.024, -.022]; for (const x of belly) { ring(b, .0016, .00048, STEEL, place(x, x > 0 ? -.0098 : -.0088, 0, 0, Math.PI / 2, 0)); split(b, x, x > 0 ? -.0132 : -.0120); } ring(b, .0016, .00048, STEEL, place(-L / 2 - .001, .0012, 0)); split(b, -L / 2 - .0042, .0008, 0, .0024, Math.PI / 2);
    const h1 = new Parts(), h2 = new Parts(), h3 = new Parts(); hook(h1, [0, 0, 0], { size: .021, gap: .0085 }); hook(h2, [0, 0, 0], { size: .021, gap: .0085 }); hook(h3, [0, 0, 0], { size: .018, gap: .0076 });
    // the lip: a clear spoon-shaped plate leaning forward under the chin
    const lip = sheet(12, 10, (u, v) => { const w = .0068 * Math.sin(Math.PI * clamp(.16 + v * .74)) ** .6 * (v > .82 ? Math.sqrt(clamp(1 - ((v - .82) / .19) ** 2)) : 1); return [v * .0185, .0012 * (4 * (u - .5) ** 2) - .0009 * Math.sin(v * 3), (u * 2 - 1) * w]; }), under = lip.clone(); under.translate(0, -.0007, 0);
    const plate = join([lip, under]); plate.applyMatrix4(place(L / 2 - .0075, -.0048, 0, 0, 0, -.78));
    const clear = murk(new THREE.MeshPhysicalMaterial({ color: 0xdfeeee, roughness: .06, metalness: 0, transparent: true, opacity: .34, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: .03 }));
    return { L, shells: [[fixOut(shell(L, shape)), lacquer(map)], [plate, clear]], fixed: b, hooks: [[h1, .024, -.0154, .2], [h2, -.022, -.0142, .2], [h3, -L / 2 - .0062, .0006, -1.2]], act(o, dt, s, m) {
      o.phase = (o.phase || 0) + dt * (4 + 30 * clamp(s.speed, 0, 1.4)); const a = clamp(s.speed * 1.6) * (.6 + .4 * s.action), w = Math.sin(o.phase);
      m.rotation.x = .38 * a * w; m.rotation.y = .13 * a * Math.sin(o.phase - .9) + (o.dart = (o.dart || 0) * Math.exp(-dt * 5) + (s.twitch ? .55 * (Math.random() < .5 ? -1 : 1) : 0)); m.position.z = -.004 * a * w; m.rotation.z += ((s.speed > .05 ? -.16 * a : .10) - m.rotation.z) * (1 - Math.exp(-dt * 3)); } };
  },
  metal() {        // a cast spoon, hammered, blue over silver
    const L = .118, W = 512, H = 112, hgt = new Float32Array(W * H), r = mulberry(12), dents = Array.from({ length: 190 }, () => [r() * W, r() * H, 9 + r() * 8]);
    hgt.fill(0); for (const [x, y, q] of dents) for (let j = Math.max(0, y - q | 0); j < Math.min(H, y + q); j++) for (let i = Math.max(0, x - q | 0); i < Math.min(W, x + q); i++) { const d = Math.hypot(i - x, j - y) / q; if (d < 1) hgt[j * W + i] = Math.min(hgt[j * W + i], -(1 - d * d) * q * .20); }
    const normal = normalTexture(hgt, W, H, .80), map = canvasTexture(W, H, (g, w, h) => { blend(g, w, h, [[0, '#103a63'], [.2, '#2b6c9d'], [.36, '#8fb0c2'], [.5, '#cfd3d3'], [1, '#c4c7c6']]); g.lineWidth = 1; speck(g, w, h, 150, 5, (x, y, q) => { g.strokeStyle = q > .5 ? 'rgba(255,255,255,.16)' : 'rgba(40,46,52,.16)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + q * 20, y + (q - .5) * 7); g.stroke(); }); });
    const wide = t => .0125 * Math.sin(Math.PI * Math.pow(t, .80)) ** .72 + .0016 * (t > .02 && t < .98 ? 1 : 0), line = t => .0105 * Math.sin((t - .06) * Math.PI * 1.85) * (1 - .15 * t);
    const face = s => sheet(48, 16, (u, v) => { const t = clamp(.5 - .5 * Math.cos(Math.PI * u), .001, .999), q = v * 2 - 1; return [L * (.5 - t), -q * wide(t), line(t) + .0052 * q * q * Math.sin(Math.PI * t) + s * .0011 * Math.sqrt(1 - q * q * .98)]; }, { uv: (u, v) => [.5 - .5 * Math.cos(Math.PI * u), s > 0 ? v : v] });
    const front = face(1), back = face(-1); { const n = front.attributes.normal, k = n.count >> 1; const [bad] = [n.getZ(k) < 0 ? front : back], a = bad.index.array, m = bad.attributes.normal; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } for (let i = 0; i < m.count; i++) m.setXYZ(i, -m.getX(i), -m.getY(i), -m.getZ(i)); }
    const b = new Parts(); split(b, L / 2 + .0012, 0, line(.01), .0031); split(b, -L / 2 - .0015, 0, line(.99), .0033); ring(b, .0021, .0007, STEEL, place(L / 2 + .0062, 0, line(.01), Math.PI / 2, 0, 0));
    const h1 = new Parts(); hook(h1, [0, 0, 0], { size: .026, gap: .0105, wire: .00072 }); h1.add(tube([[0, -.005, 0], [0, -.012, 0]], .0024, { seg: 10 }), { color: 0xb3221a, rough: .2 });
    return { L, shells: [[join([front, back]), murk(new THREE.MeshPhysicalMaterial({ map, normalMap: normal, metalness: .96, roughness: .13, clearcoat: .5, clearcoatRoughness: .05 }))]], fixed: b, hooks: [[h1, -L / 2 - .0045, 0, -1.35, line(.99)]], act(o, dt, s, m) {
      o.phase = (o.phase || 0) + dt * (3 + 17 * clamp(s.speed, 0, 1.6)); o.over = (o.over || 0) + dt * 9 * smooth(1.0, 1.5, s.speed) + (s.twitch ? .9 : 0);     // swings, and spins right over when hurried
      const a = .25 + .75 * clamp(s.speed * 1.3); m.rotation.x = 1.0 * a * Math.sin(o.phase) + o.over; m.rotation.y = .30 * a * Math.cos(o.phase * .98); m.position.z = .007 * a * Math.sin(o.phase + .6); m.rotation.z = lerp(-.5, -.04, clamp(s.speed * 2)) + .06 * a * Math.cos(o.phase); } };
  },
  shad: () => MAKE.soft(true),      // the same, short and deep, on a lead head with its point up through its back
  soft(fat) {         // a sandeel in soft plastic on a weighted single hook, its paddle tail wagging
    const L = fat ? .118 : .148, tall = fat ? 1.62 : 1, broad = fat ? 1.5 : 1, shape = t => { const nose = Math.pow(clamp(t / .16), .55), thin = lerp(1, .22, smooth(.40, .86, t)), foot = smooth(.86, .93, t) * Math.sqrt(clamp((1 - t) / .03)); return [.0004 - .0030 * smooth(.84, 1, t), .0083 * tall * nose * thin + (fat ? .0092 : .0066) * foot, .0056 * broad * nose * thin * (1 - .55 * smooth(.84, .93, t)) * (t > .97 ? Math.sqrt((1 - t) / .03) : 1)]; };
    const map = canvasTexture(1024, 256, (g, w, h) => {
      blend(g, w, h, fat ? [[0, '#16353c'], [.16, '#2d6468'], [.32, '#7fb3a8'], [.43, '#d6e2d6'], [.62, '#eeeee4'], [1, '#fbf8ee']] : [[0, '#2f3a26'], [.14, '#4f5f38'], [.3, '#8e9a6c'], [.42, '#ccd0b4'], [.6, '#dcdccf'], [1, '#eee9df']]);
      speck(g, w, h, 900, 7, (x, y, r) => { g.fillStyle = r < .3 ? 'rgba(20,26,18,.55)' : r < .65 ? 'rgba(255,255,255,.75)' : r < .85 ? 'rgba(150,220,235,.6)' : 'rgba(245,200,225,.55)'; g.fillRect(x, y, 1.5 + r * 2.5, 1.5 + (r * 7 % 1) * 2); });
      g.strokeStyle = 'rgba(60,72,46,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * .16, h * .43); g.lineTo(w * .86, h * .47); g.stroke(); gillMark(g, w * .15, h, 'rgba(50,60,44,.5)');
      for (let x = w * .45; x < w * .85; x += 11) { g.strokeStyle = 'rgba(40,50,34,.16)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 5, h); g.stroke(); }
    });
    const uTail = { value: new THREE.Vector4() }, bend = 'uniform vec4 uTail;', move = `{ float s = clamp((.03 - position.x) / .104, 0., 1.), w = s * s; float a = uTail.y * w * sin(uTail.x - s * 2.6);
      transformed.z += .017 * a; float r = 1.1 * uTail.y * smoothstep(.75, 1., s) * sin(uTail.x - 3.5); transformed.z += r * (-.066 - position.x) * .8; transformed.y -= w * uTail.z * .012; }`;
    const body = shell(L, shape, 60, 20), rubber = murk(new THREE.MeshPhysicalMaterial({ map, roughness: .32, metalness: .05, clearcoat: .7, clearcoatRoughness: .2, sheen: .4, sheenColor: new THREE.Color(.7, .8, .7), transparent: true, opacity: .95 }), { vertex: move, head: bend, uniforms: { uTail }, glow: .8 }); holo(rubber, { size: [150, 60], foil: .35, press: 0 });
    const b = new Parts(); eyes(b, L / 2 - .0125, .0014, fat ? .0066 : .0040, fat ? .0036 : .0027, .28); ring(b, .0016, .00055, STEEL, place(L / 2 + .0008, .0036, 0));
    b.add(tube([[L / 2 - .001, .003, 0], [L / 2 - .008, .001, 0]], .0006, { seg: 6 }), DARK);
    if (fat) {      // the hook stands up out of its back
      b.add(tube([[.020, .010, 0], [.004, .0118, 0], [-.012, .0150, 0], [-.020, .0205, 0], [-.0175, .0268, 0], [-.008, .0275, 0], [.001, .0245, 0]], t => .0010 * (t > .88 ? Math.max(.15, (1 - t) / .12) : 1), { seg: 7, smooth: 40, up: V(0, 0, 1) }), DARK);
      ring(b, .0020, .0006, STEEL, place(L / 2 - .016, .0135, 0));
    } else {
    // the hook's bend shows below the belly; its point lies along the back, out of the weed
    b.add(tube([[.030, -.0068, 0], [.012, -.0100, 0], [-.002, -.0118, 0], [-.012, -.0092, 0], [-.0165, -.001, 0], [-.012, .0066, 0], [-.002, .0086, 0], [.008, .0090, 0]], t => .00085 * (t > .88 ? Math.max(.15, (1 - t) / .12) : 1), { seg: 7, smooth: 40, up: V(0, 0, 1) }), DARK);
    b.add(tube([[.038, -.0064, 0], [.030, -.0092, 0], [.018, -.0100, 0], [.010, -.0092, 0]], t => .0032 * Math.sin(Math.PI * clamp(t, .03, .97)) ** .6, { seg: 12, smooth: 16 }), { color: 0x54575a, rough: .42, metal: .9 });
    }
    return { L, shells: [[fixOut(body), rubber]], fixed: b, hooks: [], act(o, dt, s, m) {
      o.phase = (o.phase || 0) + dt * (5 + 26 * clamp(s.speed, 0, 1.5)); o.hop = (o.hop || 0) * Math.exp(-dt * 3.5) + (s.twitch ? .55 : 0);
      uTail.value.set(o.phase, .22 + .78 * clamp(s.speed * 1.5 + o.hop), o.hop, 0); m.rotation.x = .16 * clamp(s.speed * 1.4) * Math.sin(o.phase + 1); m.rotation.y = .05 * Math.sin(o.phase + 2.4) * clamp(s.speed * 2); m.rotation.z += (lerp(-.42, .02, clamp(s.speed * 2)) + o.hop - m.rotation.z) * (1 - Math.exp(-dt * 6)); } };
  },
};
export function createLure(id) {
  const made = MAKE[id](), group = new THREE.Group(), body = new THREE.Group(), metal = partsMaterial(), used = [metal]; group.add(body);
  const add = (geo, mat, to = body) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; to.add(m); return m; };
  for (const [geo, mat] of made.shells) { add(geo, mat); used.push(mat); }
  add(made.fixed.build(), metal);
  const hooks = made.hooks.map(([parts, x, y, rest, z = 0]) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.z = rest; add(parts.build(), metal, p); body.add(p); return { p, rest, v: 0, a: 0 }; });
  const o = { t: 0 }; let hang = 0;
  return { group, length: made.L, nose: V(made.L / 2 + .003, 0, 0),
    update(dt, { speed = 0, action = 0, twitch = false, depth = 0 } = {}) {
      dt = Math.min(dt, .05); o.t += dt; made.act(o, dt, { speed, action: clamp(action), twitch, depth }, body);
      for (const h of hooks) {   // trebles trail and rattle about a little
        const want = lerp(0, h.rest < -.5 ? -.1 : -.75, clamp(speed)) + .22 * body.rotation.x + .3 * body.rotation.y; h.v += ((want - h.a) * 160 - h.v * 9) * dt; h.a += h.v * dt; h.p.rotation.z = h.rest + h.a; h.p.rotation.x = -.5 * body.rotation.x + .3 * h.a; }
      hang += ((depth < -.3 ? 1 : 0) - hang) * (1 - Math.exp(-dt * 3)); body.rotation.x += hang * (.9 * Math.sin(o.t * .8) + .35 * Math.sin(o.t * 1.9 + 1));      // hung from the rod it turns this way and that
    },
    dispose() { group.traverse(m => m.geometry?.dispose()); for (const m of used) { m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); } },
  };
}
