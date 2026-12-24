// The land: both banks, the bed of the strait, the island's ground, and the hills and mountains behind.
// shoreMaterial() is the look of everything at the tide's edge: weed, wet rock, barnacles, lichen, then turf, by height.
import * as THREE from '../lib/three.module.min.js';
import { Shape, NOISE, bake, dress, fbm, noise } from './air.js';
import { DIP, DOWN, ROCK, rockPictures } from './rock.js';
import { winter } from './frost.js';
import { HIGH, SNOW } from './lying.js';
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
let detail = null;
export function detailTexture(renderer) {
  const o = { mips: true, aniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()) };
  detail ||= bake(renderer, 1024, 1024, DETAIL, {}, o).texture; return detail;
}

// tri: for rock that stands up in the water or on the shore, which needs its pictures from three sides; the ground makes do with two
export function shoreMaterial(renderer, { turf = false, tri = false } = {}) {
  const k = tri ? '' : '2';
  return dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), {
    uniforms: { tDet: { value: detailTexture(renderer) }, ...rockPictures(renderer), uSnow: winter.uSnow }, fragHead: `uniform sampler2D tDet; ${ROCK} ${SNOW}`,
    surf: `vec3 P = vMurkPos; float far = distance(P, cameraPosition), nr = 1. - smoothstep(16., 55., far);
      vec4 a = texture2D(tDet, P.xz * .057 + P.y * .031), e = texture2D(tDet, P.xz * .0113), m = texture2D(tDet, P.xz * .23 + P.y * .17); vec3 tint = diffuseColor.rgb;
      vec3 q = BED * P, nb = BED * wn, w = rockW(nb); q.y += (a.r - .5) * .9;
      vec3 c = rockH${k}(q, w, .80), b = rockH2(q, w, ${turf ? '.23' : '.17'}), sc = rockN${k}(q, w, .80), sb = rockN2(q, w, ${turf ? '.23' : '.17'}), steep = sb * ${turf ? '.6' : '.55'} + sc * (.75 * nr + .15);
      float h = P.y + (a.r - .5) * .55 + (b.x - .45) * .30, up = smoothstep(.1, .8, wn.y), cut = 1. - w.y, rg = .86;
      // the stone itself: silver grey to grey green, the beds each a little different, rust where water seeps, white quartz
      vec3 col = mix(vec3(.070, .074, .066), vec3(.200, .202, .182), smoothstep(.12, .72, c.x * .55 + b.x * .45)) * (.70 + .60 * a.r);
      col *= mix(vec3(1.), vec3(1.16, .96, .74), smoothstep(.44, .68, e.r * .5 + m.r * .5) * .8); col *= .72 + .55 * c.y;
      float vein = q.y * .62 + (m.r - .5) * .55 + (b.x - .45) * .10, vd = abs(fract(vein) - .5); col = mix(col, vec3(.46, .45, .42) * (.8 + .4 * c.y), (1. - smoothstep(.0, .030, vd - .018 * smoothstep(.45, .7, a.g + m.g * .4))) * smoothstep(.40, .60, m.r) * .75);
      col *= mix(.55, 1.05, smoothstep(.10, .36, c.x)) * mix(.72, 1.05, smoothstep(.12, .40, b.x));                     // dark in the cracks and under the beds
      // dry and pale above the tide, with lichens; then the black band; barnacles; weed
      float dry = smoothstep(.62, 1.0, h); col *= mix(1., 1.08, dry);
      float crust = c.y * .5 + m.r * .5, pale = smoothstep(.50, .56, m.r * .62 + a.r * .22 + c.y * .16) * dry; col = mix(col, mix(vec3(.36, .37, .33), vec3(.24, .27, .19), smoothstep(.45, .6, e.r * .4 + a.r * .6)) * (.55 + .75 * c.y), pale * .5);
      float och = smoothstep(.58, .62, m.g * .26 + a.b * .06 + m.r * .22 + b.x * .16 + c.y * .22 + c.x * .12) * smoothstep(.68, .95, h) * (1. - smoothstep(1.7, 2.6, h)); col = mix(col, vec3(.29, .165, .030) * (.45 + .95 * c.y), och * .74);
      float blk = smoothstep(.36, .56, h + (m.r - .5) * .22) * (1. - smoothstep(.66, .88, h - (m.r - .5) * .35)); col = mix(col, vec3(.026, .027, .025) * (.7 + .8 * c.y), blk * smoothstep(.30, .52, m.r * .7 + c.x * .3 + .06) * .86); rg = mix(rg, .62, blk);
      float bz = smoothstep(.10, .30, h) * (1. - smoothstep(.44, .66, h)), barn = bz * smoothstep(.36, .50, m.r + (b.x - .45) * .3) * mix(.45, .25 + .75 * smoothstep(.12, .6, c.z), nr); col = mix(col, vec3(.300, .285, .245) * (.6 + .6 * c.y), barn * .8);
      float wet = 1. - smoothstep(.18, .46, h); col *= mix(1., .40, wet * (1. - barn * .5)); rg = mix(rg, .30, wet); rg = mix(rg, .8, barn);
      float wr = (1. - smoothstep(.10, .30, h)) * smoothstep(.42, .54, m.r * .6 + a.r * .25 + c.y * .15), green = (1. - smoothstep(.10, .24, h)) * smoothstep(.56, .64, m.r * .5 + e.r * .2 + a.r * .3) * (1. - wr);
      col = mix(col, mix(vec3(.016, .014, .005), vec3(.095, .068, .020), smoothstep(.25, .8, c.y)), wr * .92); col = mix(col, vec3(.050, .088, .012) * (.5 + .9 * c.y), green * .7 * smoothstep(-.35, -.05, P.y)); steep *= 1. - .5 * wr; rg = mix(rg, .34, wr);
      rg = mix(rg, max(rg, .60), far / (far + 16.)); steep = steep * BED;
      ${turf ? `float tf = smoothstep(.88, 1.02, h + (b.x - .45) * .3 + (c.y - .5) * .30) * smoothstep(.76, .86, wn.y + (m.r - .5) * .2 + (c.y - .5) * .1 + .04);
      vec3 gr = mix(vec3(.070, .068, .030), vec3(.128, .116, .058), smoothstep(.3, .7, a.r * .5 + c.y * .5)); gr = mix(gr, vec3(.165, .130, .070), smoothstep(.5, .72, e.r * .4 + m.r * .6) * .7); gr *= .55 + (.55 * c.y + .35 * c.x) * nr + .42 * (1. - nr);
      col = mix(col, gr * tint, tf); rg = mix(rg, .95, tf); steep *= 1. - .82 * tf;
      if (P.y < 0.) { float sand = max(smoothstep(.45, .6, a.r), smoothstep(-.15, -.9, P.y) * .85) * 1.4; col = mix(col, vec3(.095, .088, .062) * (.7 + .5 * c.y), min(sand * .7, 1.)) * mix(.85, .20, smoothstep(-.1, -1.6, P.y)); }` : 'col *= tint;'}
      // snow: deep on the turf with the grass coming through, on rock only where it is level, in the hollows and the lee
      float want = smoothstep(${HIGH.toFixed(2)}, ${(HIGH + .20).toFixed(2)}, P.y + (a.r - .5) * .25 + (b.x - .45) * .15) * ${turf ? 'mix(smoothstep(.62, .95, wn.y) * .72, smoothstep(.50, .92, wn.y) * .80, tf)' : 'smoothstep(.62, .94, wn.y) * .84'};
      float lie = lying(want - (c.x - .42) * .38 - (b.x - .45) * .35, a.r * .6 + m.r * .4, c.y); lie *= step(${HIGH.toFixed(2)}, P.y); col = mix(col, SNOWY * (.74 + .16 * c.y + .14 * a.r + .10 * b.x), lie * .96); rg = mix(rg, .84, lie); steep *= 1. - .80 * lie;
      diffuseColor.rgb = col;`,
    rough: 'roughnessFactor = clamp(rg + (c.y - .5) * .2, .12, 1.);',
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

// broken ledges on the foreshore, on top of strait.js's ground: the edges of beds that lean, stepping down to the water. Nothing under your own feet
export function crag(x, z) {
  const s = shore(x, z), b = -s; if (b < -4 || b > 9 || z > 60) return 0;
  const r = 1 - Math.abs(2 * fbm(x * .22 + z * .07, 3, z * .34, 4) - 1), step = Math.floor(noise(x * .16, 7, z * .3) * 4) / 4, k = smooth(-3, .4, b) * (1 - smooth(4, 8, b)) * smooth(2.4, 6, nearSpot(x, z));
  if (!k) return 0;
  const y = (r * .55 + step * .5 - .42) * k, g = ground(x, z) + y, w = (x * DOWN[0] + z * DOWN[1]) * DIP + .5 * fbm(x * .5, 6, z * .5, 3), T = .30, t = (g + w) / T, n = Math.floor(t), lift = (n + smooth(.55, .95, t - n)) * T - w;
  return y + (lift - g) * k * .85;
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
  const put = (s, layer = 0) => { const g = s.build(true), m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.rock = true; m.layers.set(layer); scene.add(m); out.push(m); return m; };
  const wood = (x, z, y) => { const n = fbm(x * .05, 0, z * .05, 3), k = z > 75 ? .55 + .7 * n : .45 + .9 * n; return [k * 1.02, k, k * .92]; };
  const nearT = [-62, -48, -37, -28, -21, -16, -12.5, -10, -8, -6.6, -5.6, -4.8, -4.1, -3.5, -3, -2.6, -2.25, -1.95, -1.65, -1.4, -1.15, -.92, -.7, -.5, -.3, -.1, .1, .35, .7, 1.2, 1.9, 2.8, 4, 6, 9, 13, 18, 26, 38];
  // the near bank in three lengths, then coarser away to either side
  for (const [a, b, st] of [[-108, -45, .85], [-45, 14, .6], [14, 84, .7]]) { const s = new Shape(), xs = range(a, b, st).flatMap((x, i, all) => { const n = all[i + 1], d = Math.min(...SPOTS.map(p => Math.abs(x - p.x))); return n === undefined ? [x] : d < 13 ? [x, (x + n) / 2] : [x]; }); bank(s, xs, nearT, bankZ, 1, land, wood); put(s); }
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
