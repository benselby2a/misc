// Everything that grows low: grass and bracken above the rocks, wrack hung on them, and the weed beds that stream on the tide.
import * as THREE from '../lib/three.module.min.js';
import { Shape, dress, fbm } from './air.js';
import { frosted } from './frost.js';
import { ISLAND, ROCKS, SPOTS, WEED, bankZ, clamp, islandDist, mulberry } from './strait.js';
import { land } from './terrain.js';
import { rockAt } from './slabs.js';

const S = 1024;
let picture = null;
const atlas = () => picture ||= draw();
function draw() {          // grass | bracken over wrack | kelp
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), r = mulberry(8), R = (a, b) => a + (b - a) * r();
  const cell = (x, y, f) => { g.save(); g.beginPath(); g.rect(x, y, 512, 512); g.clip(); g.translate(x, y); f(); g.restore(); };
  cell(0, 0, () => { for (let i = 0; i < 190; i++) { const x = R(150, 362), l = R(150, 490) * (1 - Math.abs(x - 256) / 330), b = R(-150, 150), w = R(2.5, 6), v = .45 + .7 * i / 190 * R(.8, 1.2), dry = r() < .72; g.fillStyle = dry ? `rgb(${176 * v | 0},${152 * v | 0},${106 * v | 0})` : `rgb(${112 * v | 0},${110 * v | 0},${62 * v | 0})`;
    g.beginPath(); g.moveTo(x - w, 512); g.quadraticCurveTo(x - w * .6 + b * .2, 512 - l * .6, x + b, 512 - l); g.quadraticCurveTo(x + w + b * .2, 512 - l * .6, x + w, 512); g.fill(); } });
  cell(512, 0, () => { g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const k = i / 26, y = 500 - k * 480, len = 225 * Math.sin(Math.PI * Math.min(1, .16 + k * .86)) ** .8 * (1 - k * .25); for (const s of [-1, 1]) { const x1 = 256 + s * len, y1 = y - len * .32; g.strokeStyle = 'rgb(98,62,34)'; g.lineWidth = 2; g.beginPath(); g.moveTo(256, y); g.lineTo(x1, y1); g.stroke();
    for (let j = 1; j < 20; j++) { const q = j / 20, px = 256 + s * len * q, py = y - len * .32 * q, h = 15 * (1 - q * .7) * (len / 225 * .6 + .4), v = R(.7, 1.15), br = r() < .06; g.fillStyle = br ? `rgb(${168 * v | 0},${120 * v | 0},${70 * v | 0})` : `rgb(${142 * v | 0},${84 * v | 0},${42 * v | 0})`; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(px + s * 2, py + e * h * .5, h * .5, 2.5, e * 1.2 * s, 0, 7); g.fill(); } } } } });
  // bladder wrack: a stalk that forks and forks, flat, with pairs of bladders
  const wrack = (x, y, a, l, w, n) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l, v = R(.6, 1.25); g.strokeStyle = `rgb(${88 * v | 0},${66 * v | 0},${26 * v | 0})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .2) * l * .5, y + Math.sin(a + .2) * l * .5, x1, y1); g.stroke(); g.strokeStyle = 'rgba(30,20,8,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke();
    if (n < 5) for (const e of [-1, 1]) { g.fillStyle = `rgb(${120 * v | 0},${94 * v | 0},${40 * v | 0})`; g.beginPath(); g.ellipse((x + x1) / 2 - Math.sin(a) * e * w * .42, (y + y1) / 2 + Math.cos(a) * e * w * .42, 7, 5, a, 0, 7); g.fill(); }
    if (!n) { g.fillStyle = `rgb(${138 * v | 0},${112 * v | 0},${46 * v | 0})`; g.beginPath(); g.ellipse(x1, y1, w * .9, w * .55, a, 0, 7); g.fill(); return; } for (const e of [-1, 1]) wrack(x1, y1, a + e * R(.10, .36), l * R(.78, 1), Math.max(6, w * .9), n - 1); };
  g.lineCap = 'round'; cell(0, 512, () => { for (let i = 0; i < 6; i++) wrack(6, 256 + (i - 2.5) * 34, (i - 2.5) * .13 + R(-.08, .08), R(84, 98), 11, 5); });
  cell(512, 512, () => { for (let i = 0; i < 7; i++) { const y0 = 256 + (i - 3) * 22, y1 = 256 + (i - 3) * 70 + R(-15, 15), v = .6 + .09 * i; const wv = R(0, 6); for (let k = 0; k < 100; k++) { const t = k / 100, x = 6 + t * R(480, 500), y = y0 + (y1 - y0) * t + 9 * Math.sin(t * 9 + wv), h = (7 + 30 * Math.sin(Math.min(1, t * 1.04) * Math.PI) ** .6) * (1 + .12 * Math.sin(t * 60 + i)); g.fillStyle = `rgb(${(94 + 30 * t) * v | 0},${(76 + 18 * t) * v | 0},${32 * v | 0})`; g.fillRect(6 + t * 494, y - h / 2, 6.5, h); } } });
  const d = g.getImageData(0, 0, S, S).data, px = new Uint8Array(d.buffer.slice(0)); for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 30) { const low = (i / 4 / S | 0) >= 512; px[i] = low ? 72 : 140; px[i + 1] = low ? 54 : 108; px[i + 2] = low ? 22 : 66; }
  const t = new THREE.DataTexture(px, S, S); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const KEEP = `{ vec2 mx = dFdx(vMapUv) * ${S}., my = dFdy(vMapUv) * ${S}.; diffuseColor.a *= 1. + max(0., .5 * log2(max(dot(mx, mx), dot(my, my)) + 1e-6)) * .07; }`;

// a branch of bladder wrack, 1 m long, lying along +x with its face to +y. Where it is near the water the swell lifts it and lets it down
export function wrackShape() {
  const s = new Shape(), N = 5; for (let k = 0; k <= N; k++) for (const e of [-1, 0, 1]) s.v(k / N, .05 * Math.sin(k / N * 3.14) + (e ? 0 : .04) + .016 * Math.sin(k * 2.4 + e * 2) - .02 * (k === N ? 1 : 0), e * .36, 0, 1, e * .3, .002 + .496 * k / N, .75 + e * .246, [1, 1, 1]);
  for (let k = 0; k < N; k++) for (let e = 0; e < 2; e++) { const p = k * 3 + e; s.i.push(p, p + 1, p + 3, p + 1, p + 4, p + 3); } return s.build();
}
export const wrackMaterial = () => dress(new THREE.MeshStandardMaterial({ map: atlas(), vertexColors: true, side: THREE.DoubleSide, alphaTest: .4, alphaToCoverage: true, roughness: .36 }), { soft: true, alpha: KEEP,
  vertex: `{ vec4 o = modelMatrix * instanceMatrix[3], tip = modelMatrix * instanceMatrix * vec4(position, 1.); float q = position.x * position.x, afloat = 1. - smoothstep(-.05, .32, tip.y), ph = uTime * .95 + o.x * 1.7 + o.z * 2.3;
    transformed.z += q * afloat * (.17 * sin(ph) + .08 * sin(ph * 2.3 + position.x * 3.)); transformed.y += q * afloat * (.06 + .07 * sin(ph * 1.1 + 1.)); }` });

export function createPlants(renderer, scene) {
  const map = atlas(), r = mulberry(77), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = new THREE.Vector3(), col = new THREE.Color(), all = [];
  const uTide = { value: 1 }, near = (x, z) => Math.min(...SPOTS.map(s => Math.hypot(x - s.x, z - s.z)));
  const put = (geo, mat, list, layer, cast) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((t, i) => { m.setMatrixAt(i, t.m); m.setColorAt(i, t.c); }); m.userData.full = list.length; m.receiveShadow = true; m.castShadow = !!cast; m.computeBoundingSphere(); m.boundingSphere.radius += 2; m.layers.set(layer); scene.add(m); all.push(m); };
  const at = (x, y, z, rot, s, c) => ({ m: new THREE.Matrix4().compose(P.set(x, y, z), rot, typeof s === 'number' ? Z.setScalar(s) : Z.set(...s)), c: new THREE.Color(...c) }), spin = (x, y, z) => Q.setFromEuler(E.set(x, y, z)).clone();
  const leaf = frosted(dress(new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: .4, alphaToCoverage: true }), { glow: .5, sway: .09, soft: true, alpha: KEEP }), { snow: .16, frost: .24, above: .8, edge: .95, scale: .5 });

  const tuft = new Shape(); for (let i = 0; i < 3; i++) { const a = i * 1.047, c = Math.cos(a) * .42, s = Math.sin(a) * .42, d = .55, n = [0, 1, 0]; tuft.quad([-c, -.05, -s], [c, -.05, s], [c * 1.1 + s * .2, .62, s * 1.1 - c * .2], [-c * 1.1 + s * .2, .62, -s * 1.1 - c * .2], [1, 1, 1], [.002, .498, .498, .01], n); for (let k = 0; k < 2; k++) for (let q = 0; q < 3; q++) tuft.c[(tuft.count - 4 + k) * 3 + q] = d; }
  const fern = new Shape(); for (let i = 0; i < 7; i++) { const a = i * .898 + (i % 2) * .3, L = .95 + .25 * (i % 3), c = Math.cos(a), s = Math.sin(a), b = fern.count; for (let k = 0; k <= 4; k++) { const t = k / 4, out = L * (.12 + .95 * t ** 1.25), y = L * (1.05 * t - .62 * t * t) * 1.15, w = .36 * L; for (const e of [-1, 1]) fern.v(c * out - s * e * w, y - .05 * Math.abs(e), s * out + c * e * w, c * .35, .9, s * .35, e < 0 ? .504 : .996, .496 - .488 * t, [.45 + .6 * t, .45 + .6 * t, .45 + .6 * t]); } for (let k = 0; k < 4; k++) { const p = b + k * 2; fern.i.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } }
  const grass = { a: [], b: [], i: [] }, ferns = { a: [], b: [], i: [] };
  for (let i = 0; i < 3900; i++) { const s = SPOTS[i % 3], x = clamp(s.x + (r() - .5) * 76, -106, 82), b = 1.7 + 8 * r() ** 1.5, z = bankZ(x) - b, y = land(x, z); if (y < 1.02 + .25 * r() || near(x, z) < 2.6) continue; const k = .8 + .5 * r(), dry = fbm(x * .2, 0, z * .2, 2) > .52 ? 1 : 0; grass[x < -18 ? 'a' : 'b'].push(at(x, y, z, spin((r() - .5) * .2, r() * 6.283, (r() - .5) * .2), [.8 + .6 * r(), .45 + .75 * r(), .8 + .6 * r()], [k * (1 + .35 * dry), k * (1 + .08 * dry), k * .9])); }
  for (let i = 0; i < 1500; i++) { const x = -106 + 188 * r(), b = 4.2 + 9 * r(), z = bankZ(x) - b, y = land(x, z); if (y < 1.3 || near(x, z) < 4.6 || fbm(x * .13, 3, z * .13, 2) < .46) continue; const k = .7 + .5 * r(), br = r() < .16; ferns[x < -18 ? 'a' : 'b'].push(at(x, y - .05, z, spin((r() - .5) * .3, r() * 6.283, (r() - .5) * .3), (.5 + .5 * r()), br ? [k * 1.2, k * .95, k * .75] : [k, k, k * .95])); }
  for (let i = 0; i < 3000; i++) { const a = r() * 6.283, d = 17 * Math.sqrt(r()), x = ISLAND.x + Math.cos(a) * d, z = ISLAND.z + Math.sin(a) * d, y = land(x, z); if (y < 1.1 || islandDist(x, z) > -1.8) continue; const lawn = Math.hypot(x - ISLAND.x - 1, z - ISLAND.z) < 8.5; if (lawn && r() < .5) continue; const k = .8 + .45 * r();
    if (!lawn && r() < .25) ferns.i.push(at(x, y, z, spin(0, r() * 6.283, 0), .4 + .45 * r(), [k, k, k * .85])); else grass.i.push(at(x, y, z, spin(0, r() * 6.283, 0), [1, lawn ? .35 : .5 + .7 * r(), 1], [k * 1.05, k, k * .9])); }
  for (let i = 0; i < 2600; i++) { const s = SPOTS[i % 3], a = r() * 6.283, d = 2 + 6.5 * r(), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d, y = land(x, z); if (z > bankZ(x) - 1.05 || y < .84 || fbm(x * .8, 4, z * .8, 2) < .44) continue; const k = .85 + .5 * r(); grass[x < -18 ? 'a' : 'b'].push(at(x, y, z, spin((r() - .5) * .3, r() * 6.283, (r() - .5) * .3), [.45 + .4 * r(), .20 + .26 * r() ** 2, .45 + .4 * r()], [k * 1.5, k * 1.35, k * 1.1])); }
  const tg = tuft.build(), fg = fern.build(); for (const k of 'abi') { if (grass[k].length) put(tg, leaf, grass[k], 1); if (ferns[k].length) put(fg, leaf, ferns[k], 1); }

  // wrack lying on rock, hanging down the slope
  const hang = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), W = new THREE.Vector3(), B = new THREE.Matrix4(), lay = (p, q, n, s) => { X.subVectors(q, p).normalize(); W.crossVectors(X, n).normalize(); Y.crossVectors(W, X); const k = .30 + .42 * r(); hang.push(at(p.x + Y.x * .03, p.y + Y.y * .03, p.z + Y.z * .03, new THREE.Quaternion().setFromRotationMatrix(B.makeBasis(X, Y, W)), [s, s * .9, s * (.8 + .5 * r())], [k * .84, k * .92, k * .72])); };
  const on = (k, a, y) => { const d = rockAt(k, a, y); return new THREE.Vector3(k.x + Math.cos(a) * d, y, k.z + Math.sin(a) * d); };
  for (const k of ROCKS) if (k.h > 0) for (let i = 0; i < 34 * k.r; i++) { const a = r() * 6.283, y = Math.min(k.h * .7, .24) * r() + .04, p = on(k, a, y), q = on(k, a + (r() - .5) * .3, y - .3), n = new THREE.Vector3(Math.cos(a), .7, Math.sin(a)); lay(p, q, n, .3 + .25 * r()); }
  for (let i = 0; i < 3600; i++) { const isl = i % 5 === 0, x = isl ? 0 : clamp(SPOTS[i % 3].x + (r() - .5) * 70, -106, 82), a = r() * 6.283, d = 15 + 4.4 * r(); const px = isl ? ISLAND.x + Math.cos(a) * d : x, pz = isl ? ISLAND.z + Math.sin(a) * d : bankZ(x) + .9 - 3 * r(), y = land(px, pz); if (y < -.35 || y > .34 + .22 * r()) continue; if (near(px, pz) < 1.6) continue;
    const e = .3, gx = (land(px + e, pz) - land(px - e, pz)) / (2 * e), gz = (land(px, pz + e) - land(px, pz - e)) / (2 * e), l = Math.hypot(gx, gz) || 1, t = Math.atan2(-gz / l, -gx / l) + (r() - .5) * 1.2, p = new THREE.Vector3(px, y, pz), q = new THREE.Vector3(px + Math.cos(t) * .5, 0, pz + Math.sin(t) * .5); q.y = land(q.x, q.z); lay(p, q, new THREE.Vector3(-gx, 1, -gz).normalize(), .45 + .45 * r()); }
  put(wrackShape(), wrackMaterial(), hang, 1);

  // weed beds: each frond rises from the bottom, then lies along the surface down-tide
  const strip = new Shape(), N = 4; for (let k = 0; k <= N; k++) for (const e of [-1, 1]) strip.v(k / N, 0, e * .5, 0, 1, 0, k / N, .5 + e * .5, [1, 1, 1]); for (let k = 0; k < N; k++) { const p = k * 2; strip.i.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
  const sea = dress(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .52, envMapIntensity: .35 }), { soft: true, uniforms: { uTide }, head: 'uniform float uTide; attribute vec4 frond;',
    // root at its holdfast; each strap has its own length, bend and roll, and weaves in and out of the surface
    vertex: `{ float q = position.x, way = clamp(uTide * 3., -1., 1.), run = frond.x * (.5 + .5 * min(1., abs(uTide) * 2.)), ph = frond.z * 6.28, id = fract(frond.z * 57.3), side = (id - .5) * 2.;
      float rise = smoothstep(0., .22, q), snake = sin(uTime * .6 * (1. + abs(uTide)) - q * (3.5 + 2.5 * id) * sign(way + .001) + ph), wide = frond.y * (.55 + .7 * sin(3.14 * min(q * 1.05, 1.))) * (1. + .45 * sin(q * 31. + ph) * step(.5, id));
      transformed = vec3(q * run * mix(cos(ph), way, abs(way)), mix(-.5, frond.w, rise) + (.020 * sin(q * 8. + ph * 3. - uTime * .9) + .012 * sin(uTime * 1.5 + ph + q * 3.) + .035 * step(.82, id) * smoothstep(.7, 1., q)) * rise,
        position.z * wide + (side * .42 + snake * .10) * q * run + sin(ph) * q * run * (1. - abs(way)) * .8);
      vNormal = normalize(normalMatrix * vec3(.35 * cos(q * 8. + ph * 3.), 1., side * .3 + .25 * snake + position.z * .7)); vColor.rgb *= mix(.55, 1.5, q * q) * (.45 + 1.1 * fract(id * 7.3)); }`,
    surf: 'if (vMurkPos.y < -.16) discard;' });
  const beds = [], olive = [.062, .046, .013]; for (const w of WEED) for (let i = 0; i < 28 * w.r; i++) { const a = r() * 6.283, edge = r() < .22, d = w.r * (edge ? .85 + .75 * r() : Math.sqrt(r()) * .9), px = w.x + Math.cos(a) * d, pz = w.z + Math.sin(a) * d;     // a plant, and its straps: few on the outliers
    for (let n = edge ? 2 : 6 + 5 * r(); n > 0; n--) { const k = .6 + .8 * r(), g = r() < .2; beds.push(at(px + (r() - .5) * .35, 0, pz + (r() - .5) * .35, Q.identity(), 1, [olive[0] * k * (g ? .75 : 1.1), olive[1] * k, olive[2] * k])); beds[beds.length - 1].f = [.6 + 1.3 * r(), .028 + .045 * r(), r(), -.030 + .036 * r()]; } }
  // thongweed: long narrow straps round the feet of the rocks, and either side of where you stand
  const thong = (x, z) => { const k = .7 + .8 * r(); beds.push(at(x, 0, z, Q.identity(), 1, [.080 * k, .068 * k, .017 * k])); beds[beds.length - 1].f = [.45 + .95 * r() ** 1.4, .011 + .012 * r(), r(), -.028 + .034 * r()]; };
  for (const k of ROCKS) if (k.h > 0) for (let i = 0; i < 20 * k.r; i++) { const a = r() * 6.283, d = rockAt(k, a, .02) + .02; thong(k.x + Math.cos(a) * d, k.z + Math.sin(a) * d); }
  for (const s of SPOTS) for (let i = 0; i < 64; i++) { const a = (i % 2 ? 1 : -1) * (.95 + 1.0 * r()), d = 2.05 - .15 * Math.abs(Math.cos(a)) + .2 * r(), lat = Math.sin(a) * d * 1.06, back = -.38 - Math.cos(a) * d * .82, c = Math.cos(s.yaw), q = Math.sin(s.yaw); thong(s.x + c * lat + q * back, s.z - q * lat + c * back); }
  const kelp = strip.build();
  put(kelp, sea, beds, 1); const f = new Float32Array(beds.length * 4); beds.forEach((b, i) => f.set(b.f, i * 4)); kelp.setAttribute('frond', new THREE.InstancedBufferAttribute(f, 4)); all[all.length - 1].frustumCulled = false; all[all.length - 1].userData.keep = true;
  return { set(k, tide) { uTide.value = tide; }, quality(n) { for (const m of all) m.count = Math.round(m.userData.full * (m.userData.keep ? [.45, .65, 1] : [.25, .4, 1])[n]); } };
}
