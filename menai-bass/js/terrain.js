// The land: both banks, the bed of the strait, the island's ground, and the hills and mountains behind.
// shoreMaterial() is the look of everything at the tide's edge: weed, wet rock, barnacles, lichen, then turf, by height.
import * as THREE from '../lib/three.module.min.js';
import { Shape, NOISE, bake, dress, fbm, noise } from './air.js';
import { ISLAND, SPOTS, bankZ, clamp, farZ, ground, islandDist, shore, smooth } from './strait.js';

// r: broad mottle, g: broken rock (height), b: barnacles and grit, a: fine grain
const DETAIL = `${NOISE}
float rid(vec2 p, float n) { float a = .5, s = 0.; for (int i = 0; i < 6; i++) { float q = 1. - abs(tn(p, n) * 2. - 1.); s += a * q * q; p *= 2.; n *= 2.; a *= .52; } return s; }
void main() { vec2 w = vec2(tfbm(v * 4., 4.), tfbm(v * 4. + 17., 4.)) - .5;
  vec3 c = cells(v * 7. + w * 2.6, 7.), k = cells(v * 23. + w * 5., 23.), b = cells(v * 64., 64.);
  float plate = c.z * .34 + k.z * .16, crack = smoothstep(.0, .09, c.y - c.x) * .6 + smoothstep(0., .14, k.y - k.x) * .4;
  float g = plate + crack * .28 + rid(v * 6. + w, 6.) * .26 + tfbm(v * 40., 40.) * .16;
  float barn = (1. - smoothstep(.12, .42, b.x)) * step(.42, b.z) * smoothstep(.40, .56, tfbm(v * 9. + 3., 9.));
  gl_FragColor = vec4(tfbm(v * 5. + w * 1.4, 5.), g, barn, tfbm(v * 72., 72.)); }`;
// how steeply g (rg here) and the grain (ba) rise across it
const SLOPE = `uniform sampler2D t; vec2 at(vec2 o) { return texture2D(t, v + o / 1024.).ga; }
void main() { vec2 x = at(vec2(1., 0.)) - at(vec2(-1., 0.)), y = at(vec2(0., 1.)) - at(vec2(0., -1.)); gl_FragColor = vec4(x.x, y.x, x.y, y.y) * 512. / 60. * .5 + .5; }`;
let detail = null, slope = null;
export function detailTexture(renderer) {
  const o = { mips: true, aniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()) };
  detail ||= bake(renderer, 1024, 1024, DETAIL, {}, o).texture; slope ||= bake(renderer, 1024, 1024, SLOPE, { t: { value: detail } }, o).texture; return detail;
}

export function shoreMaterial(renderer, { turf = false, tri = false } = {}) {
  const T = tri ? `vec4 tx(vec3 p, vec3 w, float s) { return texture2D(tDet, p.zy * s) * w.x + texture2D(tDet, p.xz * s + .3) * w.y + texture2D(tDet, p.xy * s + .6) * w.z; }
    vec3 rise(vec3 p, vec3 w, float s, vec2 k) { vec4 a = (texture2D(tSlope, p.zy * s) - .5) * w.x, b = (texture2D(tSlope, p.xz * s + .3) - .5) * w.y, c = (texture2D(tSlope, p.xy * s + .6) - .5) * w.z;
      return s * 120. * (k.x * vec3(b.x + c.x, a.y + c.y, a.x + b.y) + k.y * vec3(b.z + c.z, a.w + c.w, a.z + b.w)); }`
    : `vec4 tx(vec3 p, vec3 w, float s) { return texture2D(tDet, p.xz * s); }
    vec3 rise(vec3 p, vec3 w, float s, vec2 k) { vec4 b = texture2D(tSlope, p.xz * s) - .5; return s * 120. * (k.x * vec3(b.x, 0., b.y) + k.y * vec3(b.z, 0., b.w)); }`;
  return dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), {
    uniforms: { tDet: { value: detailTexture(renderer) }, tSlope: { value: slope } }, fragHead: `uniform sampler2D tDet, tSlope; ${T}`,
    surf: `vec3 P = vMurkPos, tw = pow(abs(wn), vec3(4.)); tw /= tw.x + tw.y + tw.z; float far = distance(P, cameraPosition), nr = 1. - smoothstep(14., 60., far);
      vec4 a = tx(P, tw, .057), b = tx(P, tw, .29), c = tx(P, tw, 1.31), e = tx(P, tw, .0113); vec3 tint = diffuseColor.rgb;
      float h = P.y + (a.r - .5) * .8 + (b.r - .5) * .35, rg = .82; vec3 rb = rise(P, tw, .29, vec2(.078, .004)), rc = rise(P, tw, 1.31, vec2(.020, .004)), steep = rb + rc;
      float face = smoothstep(.2, .85, b.g * .55 + c.g * .45);
      vec3 col = mix(vec3(.044, .042, .038), vec3(.165, .155, .138), face) * (.72 + .55 * a.r) * mix(vec3(1.), vec3(1.10, .98, .84), smoothstep(.45, .7, e.r + a.a * .2));
      col *= mix(.45, 1.1, smoothstep(.12, .5, b.g)) ;                                              // dark in the cracks
      float li = smoothstep(.52, .66, a.r * .6 + c.r * .45) * smoothstep(.7, 1.3, h); col = mix(col, vec3(.33, .33, .28) * (.7 + .5 * c.g), li * .35);
      float och = smoothstep(.60, .70, b.r) * smoothstep(.55, .9, h) * (1. - smoothstep(1.3, 2.1, h)); col = mix(col, vec3(.30, .19, .045), och * .5);
      float bz = smoothstep(.12, .4, h) * (1. - smoothstep(.62, 1.0, h)); float barn = bz * smoothstep(.15, .6, mix(b.b, c.b, .7 * nr) + .22 * (1. - nr)); col = mix(col, vec3(.36, .335, .29) * (.65 + .5 * c.a), barn * .75); steep += rc * barn * .5;
      float wet = 1. - smoothstep(.22, .62, h + (c.r - .5) * .2);
      float wr = (1. - smoothstep(.05, .42, h - (b.g - .5) * .5)) * smoothstep(.34, .46, b.r * .6 + a.r * .4 + .06);         // wrack
      vec3 wc = mix(vec3(.020, .016, .006), vec3(.105, .074, .022), smoothstep(.3, .85, c.g * .75 + c.a * .3)); col = mix(col * mix(1., .42, wet), wc, wr); steep += rc * wr * 1.2;
      rg = mix(rg, .50, wet); rg = mix(rg, .48, wr * wet); rg = mix(rg, max(rg, .62), far / (far + 14.));
      ${turf ? `float tf = smoothstep(.72, 1.12, h + (b.g - .5) * .3) * smoothstep(.62, .86, wn.y + b.r * .12);
      vec3 gr = mix(vec3(.050, .066, .018), vec3(.088, .102, .030), smoothstep(.3, .7, a.r * .5 + c.a * .5)); gr = mix(gr, vec3(.112, .095, .045), smoothstep(.5, .72, e.r * .4 + b.r * .6) * .7); gr *= .62 + .75 * c.g * nr + .35 * (1. - nr);
      col = mix(col, gr * tint, tf); rg = mix(rg, .95, tf); steep = mix(steep, rc * .3 + rb * .06, tf);
      if (P.y < 0.) { float sand = smoothstep(.45, .6, a.r); col = mix(col, vec3(.13, .115, .08) * (.7 + .5 * c.a), sand * .6) * mix(1., .28, smoothstep(-.1, -1.6, P.y)); }` : 'col *= tint;'}
      diffuseColor.rgb = col;`,
    rough: 'roughnessFactor = clamp(rg + (c.a - .5) * .2, .12, 1.);',
    bump: 'steep -= wn * dot(steep, wn); normal = normalize((viewMatrix * vec4(normalize(wn - steep), 0.)).xyz);',
  });
}

// a sheet over columns xs and distances ts from an edge: + is into the water
function bank(shape, xs, ts, edge, dir, lift, tint) {
  const base = shape.count, W = ts.length;
  for (const x of xs) for (const t of ts) { const z = edge(x) + t * dir, y = lift(x, z, t), c = tint(x, z, y); shape.v(x, y, z, 0, 1, 0, 0, 0, c); }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < W - 1; j++) { const k = base + i * W + j;
    if (dir > 0) shape.i.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); else shape.i.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
}
const range = (a, b, step) => { const n = Math.round((b - a) / step); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
const nearSpot = (x, z) => Math.min(...SPOTS.map(s => Math.hypot(x - s.x, z - s.z)));

// broken ledges on the foreshore, on top of strait.js's ground: nothing under your own feet
export function crag(x, z) {
  const s = shore(x, z), b = -s; if (b < -4 || b > 9 || z > 60) return 0;
  const r = 1 - Math.abs(2 * fbm(x * .22 + z * .07, 3, z * .34, 4) - 1), step = Math.floor(noise(x * .16, 7, z * .3) * 4) / 4;
  return (r * .55 + step * .5 - .42) * smooth(-3, .4, b) * (1 - smooth(4, 8, b)) * smooth(2.4, 6, nearSpot(x, z));
}
// the ground made up to the back and sides of the slab you stand on
function berth(x, z, y) {
  for (const s of SPOTS) { const dx = x - s.x, dz = z - s.z; if (Math.abs(dx) + Math.abs(dz) > 14) continue; const c = Math.cos(s.yaw), q = Math.sin(s.yaw), lat = Math.abs(dx * c - dz * q), back = dx * q + dz * c, k = smooth(-.2, .95, back) * (1 - smooth(4, 8, back)) * (1 - smooth(1.9, 4.6, lat));
    y += (Math.max(y, .90 + .10 * (fbm(x * 1.3, 2, z * 1.3, 3) - .5)) - y) * k; if (lat < 1.9 && back < .9) y = Math.min(y, .55); }
  return y;
}
export const land = (x, z) => berth(x, z, ground(x, z) + crag(x, z));

export function createTerrain(renderer, scene) {
  const mat = shoreMaterial(renderer, { turf: true }), out = [];
  const put = (s, layer = 0) => { const g = s.build(true), m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.layers.set(layer); scene.add(m); out.push(m); return m; };
  const wood = (x, z, y) => { const n = fbm(x * .05, 0, z * .05, 3), k = z > 75 ? .55 + .7 * n : .45 + .9 * n; return [k * 1.02, k, k * .92]; };
  const nearT = [-62, -48, -37, -28, -21, -16, -12.5, -10, -8, -6.6, -5.4, -4.4, -3.6, -2.9, -2.3, -1.8, -1.35, -.95, -.6, -.3, 0, .3, .7, 1.2, 1.9, 2.8, 4, 6, 9, 13, 18, 26, 38];
  // the near bank in three lengths, then coarser away to either side
  for (const [a, b, st] of [[-108, -45, .85], [-45, 14, .6], [14, 84, .7]]) { const s = new Shape(); bank(s, range(a, b, st), nearT, bankZ, 1, land, wood); put(s); }
  { const s = new Shape(), ts = [-70, -45, -28, -16, -9, -4, -1.5, 0, 2, 6, 14, 40]; for (const [a, b] of [[-900, -108], [84, 900]]) bank(s, range(a, b, 6), ts, bankZ, 1, ground, wood); put(s); }
  // the bed, out of reach of the light: a plain floor, dipping under the island's own mesh
  { const s = new Shape(); bank(s, range(-160, 120, 5), range(20, 134, 6), () => 0, 1, (x, z) => { const d = islandDist(x, z); return d < 5 ? -5.6 : ground(x, z); }, () => [1, 1, 1]); put(s, 1);
    const f = new Shape(); f.quad([-900, -4.6, 160], [900, -4.6, 160], [900, -4.6, -4], [-900, -4.6, -4], [1, 1, 1]); put(f, 1); }
  { const s = new Shape(), N = 132, rs = [0, 2.5, 5, 7.5, 9.5, 11, 12.2, 13.2, 14, 14.8, 15.5, 16.1, 16.7, 17.2, 17.7, 18.2, 18.8, 19.6, 20.6, 22, 24];
    for (let i = 0; i <= N; i++) for (const r of rs) { const t = i / N * 6.28318, x = ISLAND.x + Math.cos(t) * r, z = ISLAND.z + Math.sin(t) * r; s.v(x, land(x, z), z, 0, 1, 0, 0, 0, [.95, 1.05, .9]); }
    const W = rs.length; for (let i = 0; i < N; i++) for (let j = 0; j < W - 1; j++) { const k = i * W + j; s.i.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); } put(s); }
  // the mainland: t runs back from its edge
  { const ts = [-8, -3, -1, 0, .8, 1.8, 3, 5, 8, 12, 17, 24, 32, 42, 54, 68, 84, 105, 130], rock = (x, z) => { const b = z - farZ(x); return ground(x, z) + 1.6 * (fbm(x * .16, 4, z * .3, 3) - .38) * smooth(-.5, 1.5, b) * (1 - smooth(5, 11, b)); };
    const s = new Shape(); bank(s, range(-260, 260, 2.6), ts, farZ, 1, rock, wood); put(s);
    const e = new Shape(); for (const [a, b] of [[-900, -260], [260, 900]]) bank(e, range(a, b, 9), ts.filter((_, i) => i % 2 === 1), farZ, 1, ground, wood); put(e); }
  mountains(scene, renderer);
  return { material: mat, meshes: out };
}

const PEAKS = [ // bearing (degrees from south, + to the east), distance, height, breadth in degrees
  [50, 2150, 395, 15], [36, 2350, 470, 11], [23, 2500, 420, 10], [11, 2300, 330, 10], [1, 2500, 390, 9], [-9, 2400, 300, 10], [-21, 2250, 215, 13], [-38, 2100, 130, 18], [66, 2000, 260, 16], [84, 1900, 150, 20], [44, 1450, 200, 17], [15, 1500, 165, 17], [-12, 1450, 120, 20]];
function mountains(scene, renderer) {
  const s = new Shape(), N = 420, rs = []; for (let r = 420; r < 3000; r *= 1.068) rs.push(r);
  const high = (az, r) => { const a = az * Math.PI / 180, x = Math.sin(a) * r, z = Math.cos(a) * r;
    const open = smooth(60, 330, Math.abs(z - 75) + Math.max(0, r - 900) * .5); let e = 0; for (const p of PEAKS) { let d = Math.abs(az - p[0]); if (d > 180) d = 360 - d; const q = Math.hypot(d / p[3], (r - p[1]) / 640); const g = p[2] * Math.exp(-1.25 * q * q); e = Math.max(e, g) + .25 * Math.min(e, g); }
    const rid = 1 - Math.abs(2 * fbm(x * .0021, 2, z * .0021, 6) - 1), hill = 20 + 42 * fbm(x * .0042, 9, z * .0042, 4);
    return (hill * smooth(380, 800, r) + 9 + 12) * open - 12 + e * (.46 + .66 * rid * rid) + e * .10 * (fbm(x * .012, 5, z * .012, 4) - .5); };
  for (let i = 0; i <= N; i++) { const az = i / N * 360 - 180, a = az * Math.PI / 180;
    for (const r of rs) { const y = high(az, r); s.v(Math.sin(a) * r, y, Math.cos(a) * r, 0, 1, 0, 0, 0, [1, 1, 1]); } }
  // fine columns to the south, where you look; every third elsewhere
  const W = rs.length, cols = []; for (let i = 0; i <= N; i++) { const az = i / N * 360 - 180; if (Math.abs(az - 18) < 72 || i % 4 === 0 || i === N) cols.push(i); }
  for (let c = 0; c < cols.length - 1; c++) for (let j = 0; j < W - 1; j++) { const p = cols[c] * W + j, q = cols[c + 1] * W + j; s.i.push(p, p + 1, q, p + 1, q + 1, q); }
  const mat = dress(new THREE.MeshLambertMaterial({ color: 0xffffff }), { uniforms: { tDet: { value: detailTexture(renderer) } }, fragHead: 'uniform sampler2D tDet;',
    surf: `vec3 P = vMurkPos; vec4 a = texture2D(tDet, P.xz * .0011), b = texture2D(tDet, P.xz * .0067 + P.y * .003); float steep = 1. - smoothstep(.70, .93, wn.y + (b.r - .5) * .12), up = smoothstep(60., 210., P.y + (a.r - .5) * 120.);
      vec3 low = mix(vec3(.030, .040, .016), vec3(.095, .105, .040), smoothstep(.45, .6, b.r * .55 + a.r * .45)), moor = mix(vec3(.085, .080, .040), vec3(.095, .060, .045), smoothstep(.4, .6, a.r)), rk = vec3(.115, .110, .105) * (.6 + .7 * b.g);
      diffuseColor.rgb = mix(mix(low, moor * (.7 + .6 * b.g), up), rk, steep * up);`,
    last: 'outgoingLight = mix(outgoingLight, uMid * vec3(.36, .42, .52), 1. - exp(-distance(vMurkPos, cameraPosition) * .00042));' });
  const m = new THREE.Mesh(s.build(true), mat); m.frustumCulled = false; m.layers.set(0); scene.add(m);
}
