// The bass itself: body with a mouth that opens, eyes, fins with spines. Shape and textures are shared; each fish has its own movement.
import * as THREE from '../lib/three.module.min.js';
import { murk, shared } from './murk.js';
import { clamp, lerp, smooth, mulberry } from './strait.js';
import { extend, flip, join, sheet, tube } from './modelkit.js';
import { END, EYE, EYE_UV, FIN_UV, H, MOUTH, MOUTH_UV, W, mouthY, paintFins, paintSkin, shape, skin, uvBody, vAt } from './bassskin.js';

const seam = s => s <= MOUTH.end ? vAt(s, mouthY(s)) : lerp(vAt(MOUTH.end, mouthY(MOUTH.end)), .42, smooth(0, .16, s - MOUTH.end));
const jaw = s => smooth(.185, .09, s);                    // how much of the lower jaw's swing the skin takes
const under = s => .0065 * smooth(.09, 0, s);              // the lower jaw sticks out a little
const attr = (g, name, fn) => { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = fn(p.getX(i), p.getY(i), p.getZ(i), i); g.setAttribute(name, new THREE.BufferAttribute(a, 1)); return g; };
const mirror = g => { const m = g.clone(), p = m.attributes.position, n = m.attributes.normal; for (let i = 0; i < p.count; i++) { p.setZ(i, -p.getZ(i)); n.setZ(i, -n.getZ(i)); } return flip(m); };

function buildBody(rings, around) {
  const list = [], at = t => { const f = .42; return t < f ? .00002 + .285 * (t / f) ** 1.55 : lerp(.2862, END, (t - f) / (1 - f)); };
  const half = (lower, n) => {
    const sv = (t, q) => { const s = at(t), e = seam(s); return [s, lower ? e * (1 - (1 - q)) : lerp(e, 1, q)]; };
    const g = sheet(rings, n, (t, q) => { const [s, v] = sv(t, q), p = skin(s, v); if (lower) { p[0] += under(s) * (1 - .4 * q); p[1] += under(s) * .36; } return p; }, { uv: (t, q) => uvBody(...sv(t, q)) });
    flip(g); { const no = g.attributes.normal; for (let i = 0; i < no.count; i++) no.setXYZ(i, -no.getX(i), -no.getY(i), -no.getZ(i)); }
    return attr(g, 'aJaw', (x, y, z, i) => { if (!lower) return 0; const s = at((i % (rings + 1)) / rings), q = Math.floor(i / (rings + 1)) / n; return jaw(s) * (s <= MOUTH.end ? 1 : lerp(1, smooth(0, .7, 1 - q), smooth(0, .012, s - MOUTH.end))); });
  };
  for (const g of [half(true, Math.round(around * .4)), half(false, Math.round(around * .6))]) list.push(g, mirror(g));
  // the lining of the mouth: a roof and a floor
  for (const lower of [false, true]) {
    const g = sheet(9, 10, (a, b) => { const s = .006 + a * .147, sm = Math.min(s, MOUTH.end), lip = skin(sm, seam(sm)), sh = shape(sm), th = b * Math.PI, deep = lower ? .62 * (lip[1] - (sh.mid - sh.h)) : .45 * (sh.mid + sh.h - lip[1]), shut = 1 - .75 * smooth(MOUTH.end, .153, s);
      return [.5 - s + (lower ? under(sm) : 0), lip[1] + (lower ? under(sm) * .36 - .0006 : .0006) + (lower ? -1 : 1) * deep * Math.sin(th) ** .7 * shut, lip[2] * .955 * Math.cos(th) * shut]; },
    { uv: (a, b) => [(MOUTH_UV.x + 6 + b * (MOUTH_UV.w - 12)) / W, (MOUTH_UV.y + (.02 + a * .96) * MOUTH_UV.h) / H] });
    if (lower) { flip(g); const no = g.attributes.normal; for (let i = 0; i < no.count; i++) no.setXYZ(i, -no.getX(i), -no.getY(i), -no.getZ(i)); }
    list.push(attr(g, 'aJaw', x => lower ? jaw(clamp(.5 - x, 0, 1)) : 0));
  }
  // eyes: a clear dome standing just proud of the head
  const eye = sheet(20, 6, (a, b) => { const r = b * 1.04, t = -a * Math.PI * 2, s = EYE.s - EYE.r * r * Math.cos(t) * -1, y = EYE.y + EYE.r * r * Math.sin(t), p = skin(s, vAt(s, y)); return [p[0], y, p[2] + .0062 * Math.sqrt(Math.max(0, 1 - r * r * .9)) - .0024]; },
    { uv: (a, b) => { const t = -a * Math.PI * 2, d = EYE_UV.d / 2 * .985; return [(EYE_UV.x + EYE_UV.d / 2 - d * b * Math.cos(t)) / W, (EYE_UV.y + EYE_UV.d / 2 + d * b * Math.sin(t)) / H]; }, closed: true });
  const facing = eye.attributes.normal; if (facing.getZ(facing.count >> 1) < 0) { flip(eye); for (let i = 0; i < facing.count; i++) facing.setXYZ(i, -facing.getX(i), -facing.getY(i), -facing.getZ(i)); }
  attr(eye, 'aJaw', () => 0); list.push(eye, mirror(eye));
  return join(list);
}

// base and tip: fn(u) -> [s, y]; z: fn(u, v); uv tile from FIN_UV
function fin(nu, nv, base, tip, tile, { z = () => 0, bow = 0, flex = () => 0, flipU = false } = {}) {
  const g = sheet(nu, nv, (u, v) => { const a = base(u), b = tip(u), k = v + bow * v * (1 - v); return [.5 - lerp(a[0], b[0], v), lerp(a[1], b[1], k), z(u, v)]; },
    { uv: (u, v) => [tile[0] + (.012 + (flipU ? 1 - u : u) * .976) * tile[2], tile[1] + (.004 + v * .985) * tile[3]] });
  attr(g, 'aJaw', () => 0); return attr(g, 'aFlex', (x, y, zz, i) => flex((i % (nu + 1)) / nu, Math.floor(i / (nu + 1)) / nv));
}
const topAt = s => shape(s).mid + shape(s).h, lowAt = s => shape(s).mid - shape(s).h;
const SPINES = [.030, .062, .083, .090, .087, .079, .068, .055, .040];
function buildFins(fine) {
  const list = [], n = fine ? 2 : 1, wave = (a, f) => (u, v) => a * v * Math.sin(u * f + v * 2);
  const tail = fin(12 * n, 7 * n, u => { const e = 2 * u - 1; return [.800 + .022 * (1 - e * e), shape(.81).mid + shape(.81).h * .985 * e]; }, u => { const e = Math.abs(2 * u - 1); return [.942 + .058 * e ** 1.25 - .012 * smooth(.93, 1, e), lerp(-.112, .114, u)]; }, FIN_UV.tail, { z: (u, v) => { const e0 = Math.abs(2 * u - 1), s = lerp(.800 + .022 * (1 - e0 * e0), .930 + .058 * e0 ** 1.25, v), w = shape(Math.min(s, .88)).w, e = 2 * u - 1; return .0007 + (s < .878 ? w * Math.sqrt(Math.max(0, 1 - (e * .97) ** 2)) ** .9 * 1.04 : 0) * smooth(.80, .44, v); }, bow: -.16, flex: (u, v) => v * v });
  { const m = mirror(tail); list.push(tail, m); }
  // first dorsal: spines with skin slung between them
  const sx = i => .335 + i * .0225, spine = i => { const s = sx(i), b = topAt(s) - .004; return [[s, b], [s + .022 + SPINES[i] * .42, b + SPINES[i]]]; };
  const pick = (u, k) => { const t = clamp(u) * 8, i = Math.min(7, Math.floor(t)), f = t - i, a = spine(i)[k], b = spine(i + 1)[k], c = spine(i)[0], d = spine(i + 1)[0], sag = k ? .24 * Math.sin(f * Math.PI) ** .8 + .06 : 0, x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f); return [lerp(x, lerp(c[0], d[0], f), sag), lerp(y, lerp(c[1], d[1], f), sag)]; };
  list.push(fin(16 * n * (fine ? 2 : 1), 3 * n, u => pick(u, 0), u => pick(u, 1), FIN_UV.spiny, { z: (u, v) => .0035 * v * Math.sin(u * 8 * Math.PI) * .5, flex: (u, v) => v }));
  if (fine) for (let i = 0; i < 9; i++) { const [a, b] = spine(i), m = [lerp(a[0], b[0], .5) - .0035, lerp(a[1], b[1], .5) + .001];
    const g = tube([a, m, b].map(p => [.5 - p[0], p[1], 0]), t => .00185 * (1 - t * .86), { seg: 5, smooth: 6 }), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, .75 + .125 + .010, .5 + .1);
    attr(g, 'aJaw', () => 0); list.push(attr(g, 'aFlex', (x, y) => clamp((y - a[1]) / SPINES[i]))); }
  const back = (s0, s1, h0, h1, lean, dir, edge) => [u => { const s = lerp(s0, s1, u); return [s, dir * -.004 + edge(s)]; }, u => { const s = lerp(s0, s1, u), h = lerp(h0, h1, u ** .62) * smooth(-.14, .10, u) * (1 + .10 * smooth(.85, 1, u)); return [s + lean * (.45 + .55 * h / h0), edge(s) + dir * h]; }];
  list.push(fin(12 * n, 4 * n, ...back(.562, .735, .080, .030, .058, 1, topAt), FIN_UV.soft, { z: wave(.005, 9), bow: .12, flex: (u, v) => v }));
  list.push(fin(10 * n, 4 * n, ...back(.60, .715, .072, .032, .058, -1, lowAt), FIN_UV.soft, { z: wave(.004, 8), bow: .12, flex: (u, v) => v }));
  // paired fins: the pectoral folded back along the flank, the pelvic under the belly
  const pec = fin(8 * n, 5 * n, u => [.284 + .006 * u, lerp(-.014, -.036, u)], u => { const a = lerp(.10, -.92, u), r = lerp(.128, .072, u ** 1.3) * (1 - .16 * smooth(.12, 0, u)); return [.284 + r * Math.cos(a), -.022 + r * Math.sin(a)]; }, FIN_UV.pec, { z: (u, v) => skin(.286, .4)[2] + .0015 + .020 * v + .006 * Math.sin(v * 3) * (1 - u), flex: (u, v) => v * 1.6 });
  const pel = fin(7 * n, 4 * n, u => [.325 + .022 * u, lowAt(.33) + .007 + .003 * u], u => [.418 + .006 * u - .036 * u * u, lowAt(.33) - lerp(.052, .004, u)], FIN_UV.pale, { z: (u, v) => .020 + .016 * v * (1 - .5 * u), flex: (u, v) => v * .7 });
  for (const g of [pec, pel]) { const m = mirror(g), f = m.attributes.aFlex.array; for (let i = 0; i < f.length; i++) f[i] *= -1; list.push(g, m); }
  return join(list);
}

const HEAD = `attribute float aJaw; attribute float aFlex; uniform vec4 uSwim, uLie;
  float bassBend(float s) { float a = uSwim.y, k = s - .38;
    float z = a * (.010 + .095 * s * s) * sin(6.2 * s - uSwim.x) + uSwim.z * .42 * k * k * (s < .38 ? .8 : 1.);
    z -= uLie.x * uLie.z * (.046 * smoothstep(.48, .92, s) + .012 * smoothstep(.22, 0., s));
    return z + uLie.y * uLie.z * (s > .38 ? .95 * k * k : 1.05 * k * k); }`;
const move = flex => `{ float s = .5 - position.x;
    float ja = uSwim.w * .56 * aJaw; vec2 pv = vec2(${(.5 - MOUTH.hinge[0]).toFixed(4)}, ${MOUTH.hinge[1].toFixed(4)}), q = transformed.xy - pv;
    transformed.xy = pv + vec2(q.x * cos(ja) + q.y * sin(ja), q.y * cos(ja) - q.x * sin(ja));
    float gx = (s - .235) / .045; transformed.z += sign(position.z) * uSwim.w * .013 * exp(-gx * gx) * smoothstep(0., .03, abs(position.z));
    ${flex ? `transformed.z += aFlex * (.006 * sin(uLie.w * 2.6 + s * 22.) * (1. - uLie.x) + (abs(position.z) > .012 ? .012 * (1. - uLie.x) * (1. + sin(uLie.w * 1.7)) : -.030 * uLie.x * uLie.z * (s < .8 ? 1. : .5)));` : ''}
    float z0 = bassBend(s), d = (bassBend(s + .01) - z0) / .01, l = inversesqrt(1. + d * d), zz = transformed.z;
    transformed.x += zz * d * l; transformed.z = z0 + zz * l;
    transformed.z = mix(transformed.z, uLie.z * max(transformed.z * uLie.z, -.0585), uLie.x * (1. - step(.001, uLie.y)));
    vec3 n = normalize(vec3(objectNormal.x + objectNormal.z * d, objectNormal.y, objectNormal.z - objectNormal.x * d)); vNormal = normalize(normalMatrix * n);
    #ifdef DOUBLE_SIDED
      vNormal = normalize(normalMatrix * n);
    #endif
  }`;

let kit = null;
function shareKit() {
  if (kit) return kit;
  const skins = paintSkin(), fins = paintFins();
  return kit = { skins, fins, near: [buildBody(92, 44), buildFins(true)], far: [buildBody(26, 14), buildFins(false)] };
}
export const lengthOf = lb => .35 * Math.cbrt(lb);
export function createBass(lb) {
  const { skins, fins, near, far } = shareKit(), length = lengthOf(lb), group = new THREE.Group(), rand = mulberry(Math.round(lb * 977) + 3);
  const uSwim = { value: new THREE.Vector4(rand() * 6, 0, 0, 0) }, uLie = { value: new THREE.Vector4(0, 0, 1, 0) }, uniforms = { uSwim, uLie };
  const tint = new THREE.Color().setHSL(.12 + rand() * .3, .06, .97 - rand() * .06);
  const skinMat = (Kind, o) => murk(new Kind({ map: skins.map, normalMap: skins.normal, aoMap: skins.orm, roughnessMap: skins.orm, metalnessMap: skins.orm, roughness: 1, metalness: 1, color: tint, ...o }), { vertex: move(false), head: HEAD, uniforms });
  const wet = skinMat(THREE.MeshPhysicalMaterial, { clearcoat: .55, clearcoatRoughness: .10, iridescence: .15, iridescenceIOR: 1.4, iridescenceThicknessRange: [220, 380] }), dull = skinMat(THREE.MeshStandardMaterial, {});
  const finMat = murk(new THREE.MeshStandardMaterial({ map: fins, bumpMap: fins, bumpScale: .6, roughness: .34, metalness: .05, side: THREE.DoubleSide, transparent: true, alphaTest: .06 }), { vertex: move(true), head: HEAD, uniforms, glow: .5 });
  const lod = new THREE.LOD();
  [[near, wet, 0], [far, dull, 3.4]].forEach(([geo, mat, d]) => { const g = new THREE.Group(), b = new THREE.Mesh(geo[0], mat), f = new THREE.Mesh(geo[1], finMat); f.renderOrder = -1;
    for (const m of [b, f]) { m.castShadow = true; m.frustumCulled = true; } b.receiveShadow = true; g.add(b, f); lod.addLevel(g, d); });
  // big fish are deeper and thicker for their length
  const deep = lerp(.95, 1.24, smooth(1, 14, lb)); lod.scale.set(length, length * deep, length * deep * 1.02); group.add(lod);
  let t = rand() * 9, tail = 0, turn = 0, mouth = 0, beat = 0;
  return {
    group, length,
    update(dt, { speed = 0, turn: turning = 0, mouth: open = 0, limp = 0, flap = 0 } = {}) {
      dt = Math.min(dt, .1); t += dt; const ease = k => 1 - Math.exp(-dt * k);
      tail += (clamp(.32 + speed * .55, 0, 1.5) * (1 - limp) - tail) * ease(6); turn += (clamp(turning, -1.5, 1.5) * (1 - limp) - turn) * ease(5); mouth += (open - mouth) * ease(18);
      uSwim.value.x = (uSwim.value.x + dt * (2.4 + 9 * speed / Math.sqrt(length))) % (Math.PI * 200);
      beat += dt * 15; const lift = flap * Math.max(0, Math.sin(beat)) ** 1.5;
      uSwim.value.y = tail; uSwim.value.z = turn; uSwim.value.w = clamp(mouth + (1 - mouth) * .012 * (1 + Math.sin(t * 2.2)), 0, 1);
      const up = group.matrixWorld.elements[9] >= 0 ? 1 : -1; uLie.value.set(limp, lift, up, t);
    },
    dispose() { wet.dispose(); dull.dispose(); finMat.dispose(); },
  };
}
