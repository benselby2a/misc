// What makes each bass itself: build, colour and wear from its weight, its id and (for the named ones) its name; the shaders that draw it; and the fins' picture.
import * as THREE from '../lib/three.module.min.js';
import { murk } from './murk.js';
import { clamp, lerp, smooth, mulberry } from './strait.js';
import { canvasTexture, extend } from './modelkit.js';
import { EYE, GILL, MOUTH, PATCH, PLAIN } from './bassskin.js';

// ---- looks ----
const rgb = (r, g, b) => new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
const three = (a, b, c, small, big) => a.clone().lerp(b, 1 - small).lerp(c, big);      // schoolie, middling, lunker
const COAT = {
  back: [rgb(66, 84, 88), rgb(48, 58, 54), rgb(44, 47, 36)], upper: [rgb(122, 138, 142), rgb(98, 110, 104), rgb(88, 90, 72)],
  flank: [rgb(206, 212, 215), rgb(184, 189, 186), rgb(168, 166, 150)], belly: [rgb(232, 234, 233), rgb(220, 218, 210), rgb(206, 200, 184)],
};
// half the thickness of a fish of this weight lying on the mat, for its length (ledge.js puts the middle of the fish at this height)
export const restOf = lb => .0586 * lerp(.97, 1.26, smooth(1, 14, lb));
const seedOf = (id, name, lb) => { let h = Math.round(lb * 977) + 3; for (const c of `${id}|${name}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export function lookOf(lb, id = 0, name = '') {
  const r = mulberry(seedOf(id, name, lb)), wob = k => (r() * 2 - 1) * k, small = 1 - smooth(1, 4.5, lb), big = smooth(4.5, 17, lb), V4 = (...a) => new THREE.Vector4(...a);
  const deep = wob(.035), tone = 1 + wob(.06), warm = wob(.035), dark = 1 + wob(.16);
  const [back, upper, flank, belly] = ['back', 'upper', 'flank', 'belly'].map((k, i) => { const c = three(...COAT[k], small, big), m = i < 2 ? dark : tone; return c.set(c.r * m * (1 + warm), c.g * m, c.b * m * (1 - warm)); });
  const look = {
    // deeper above and below, thicker, blunter in the head; eye, fins, size of belly, spread of tail
    form: V4(-.11 * small + .17 * big + deep, -.13 * small + .20 * big + deep, -.09 * small + .27 * big + wob(.03), -.05 * small + .11 * big),
    parts: V4(1 + .17 * small - .19 * big, 1 + .05 * small - .13 * big, .02 * big, 1 + .02 * small - .05 * big), back, upper, flank, belly,
    // scales: how proud, how untidy, brass, specks
    scale: V4(.42 + .50 * big - .10 * small, .10 + .55 * big + r() * .25, .10 + .55 * big + wob(.08), small * .9), wear: V4(.012 + .026 * big + r() * .015, 0, r() * 50, 0),
    spots: [], nicks: [], scar: V4(0, 0, 0, 0), fin: rgb(255, 255, 255).lerp(rgb(214, 204, 178), big * .8),
  };
  const spot = (s, v, size, kind) => look.spots.push(V4(s, v, size, kind)), nick = (fin, u, wide, depth) => look.nicks.push(V4(fin, u, wide, depth));
  // kinds: 1 scales gone or grown back, 2 a sea louse. fins: 0 tail (u from the lower tip to the upper), 1 spiny, 2 soft, 3 anal
  const patches = Math.floor(r() * (1.4 + big * 3)); for (let i = 0; i < patches && i < 4; i++) spot(.32 + r() * .44, .30 + r() * .42, .006 + r() * (.006 + .008 * big), 1);
  if (r() < .22) spot(.60 + r() * .16, .24 + r() * .3, .0062 / Math.cbrt(Math.max(lb, 1) / 3), 2);
  const nicks = Math.floor(r() * (1.2 + big * 4.5)); for (let i = 0; i < nicks && i < 5; i++) nick([0, 0, 2, 3, 1][Math.floor(r() * 5)], .12 + r() * .76, .02 + r() * .04, .08 + r() * .2);
  if (!name && r() < .05 + .22 * big) { const s = .36 + r() * .3, v = .34 + r() * .3; look.scar.set(s, v, s + .03 + r() * .05, v + wob(.1)); }
  if (name === 'Old Telford') {
    look.back = rgb(24, 27, 23); look.upper = rgb(60, 64, 52); look.flank = rgb(178, 176, 160); look.scar.set(.385, .50, .60, .36); look.wear.y = 1; look.wear.x = .05; look.nicks = [V4(0, .80, .045, .42), V4(0, .93, .05, .30), V4(2, .55, .05, .28), V4(1, .70, .06, .3)]; look.form.x += .04;
  } else if (name === 'The Ferryman') { look.scale.z = .85; look.flank = rgb(196, 189, 160); look.upper = rgb(108, 104, 74); look.nicks = [V4(1, .47, .135, .92), V4(0, .22, .03, .16)]; look.scar.set(0, 0, 0, 0);
  } else if (name === 'The Grey Lady') {
    look.back = rgb(112, 122, 124); look.upper = rgb(164, 172, 173); look.flank = rgb(232, 235, 235); look.belly = rgb(248, 247, 243); look.scale.z = .04; look.scale.w = 0; look.form.y = .34; look.form.x = .17; look.form.z = .34; look.parts.z = .10; look.wear.w = 1; look.wear.x = .02; look.fin = rgb(236, 238, 234); look.scar.set(0, 0, 0, 0);
  }
  while (look.spots.length < 5) look.spots.push(V4(0, 0, 0, 0)); while (look.nicks.length < 5) look.nicks.push(V4(-9, 0, 1, 0));
  return look;
}
export function uniformsOf(look, lb) {
  const u = v => ({ value: v });
  return { uSwim: u(new THREE.Vector4()), uLie: u(new THREE.Vector4(0, 0, 1, 0)), uRest: u(restOf(lb)), uForm: u(look.form), uParts: u(look.parts), cBack: u(look.back), cUpper: u(look.upper), cFlank: u(look.flank), cBelly: u(look.belly),
    uScale: u(look.scale), uWear: u(look.wear), uSpots: u(look.spots), uNicks: u(look.nicks), uScar: u(look.scar), cFin: u(look.fin), tData: u(null), tScales: u(null) };
}

// ---- the moving, growing shape ----
// aBase: where a fin's ray is rooted (a body point is its own root); aFin: which fin, across it 0..1, out along it 0..1, how freely it bends
const HEAD = `attribute float aJaw; attribute vec3 aBase; uniform vec4 uSwim, uLie, uForm, uParts; uniform float uRest;
  vec3 bassGrow(float s) { float a = (s - .30) / .19, b = (s - .40) / .21, h = smoothstep(.25, .03, s); a = exp(-a * a); b = exp(-b * b);
    return vec3(1. + uForm.x * (.25 + .75 * a) + uForm.w * h, 1. + uForm.y * (.25 + .75 * b) + uForm.w * .8 * h + uParts.z * b, 1. + uForm.z * (.4 + .6 * a) + uForm.w * h + uParts.z * .6 * b); }
  vec3 bassForm(vec3 p) { vec3 k = bassGrow(.5 - p.x); return vec3(p.x, p.y * mix(k.y, k.x, smoothstep(-.03, .03, p.y)), p.z * k.z); }
  float bassBend(float s) { float a = uSwim.y, k = s - .38;
    float z = a * (.010 + .095 * s * s) * sin(6.2 * s - uSwim.x) + uSwim.z * .42 * k * k * (s < .38 ? .8 : 1.);
    z -= uLie.x * uLie.z * uRest * (.80 * smoothstep(.48, .92, s) + .22 * smoothstep(.22, 0., s));
    return z + uLie.y * uLie.z * (s > .38 ? .95 * k * k : 1.05 * k * k); }
`, FINS = 'attribute vec4 aFin; varying vec4 vFin;', SKIN = 'attribute vec4 aSkin; attribute vec2 aCell; varying vec4 vSkin; varying vec2 vCell; varying vec3 vBack;';
const place = (fins, shadow) => `{
    float ja = uSwim.w * .48 * aJaw; vec2 pv = vec2(${(.5 - MOUTH.hinge[0]).toFixed(4)}, ${MOUTH.hinge[1].toFixed(4)}), q = transformed.xy - pv;
    transformed.xy = pv + vec2(q.x * cos(ja) + q.y * sin(ja), q.y * cos(ja) - q.x * sin(ja));
    float gx = (.5 - position.x - .235) / .045; transformed.z += sign(position.z) * uSwim.w * .013 * exp(-gx * gx) * smoothstep(0., .03, abs(position.z));
    ${fins ? `vec3 o = transformed - aBase; float id = aFin.x, up = uLie.z, down = uLie.x, shown = step(0., position.z * up), out_ = sign(position.z);
      float turn = id < .5 ? 0. : id < 1.5 ? .40 * down * (1. - .8 * uLie.y) * (.75 + .5 * aFin.y) : id < 2.5 ? .30 * down : id < 3.5 ? -.26 * down : id < 4.5 ? -.10 * down * shown : -.18 * down;
      o.xy = vec2(o.x * cos(turn) - o.y * sin(turn), o.x * sin(turn) + o.y * cos(turn)); o *= id < .5 ? vec3(1., uParts.w, 1.) : vec3(uParts.y);
      if (id > 3.5 && id < 4.5) o.z = o.z * (1. - .85 * down) + out_ * smoothstep(0., .35, aFin.z) * (.0062 * down + abs(aBase.z) * max(0., bassGrow(.5 - aBase.x - o.x).z - bassGrow(.5 - aBase.x).z)); // folded, it lies along the flank
      transformed = bassForm(aBase) + o; float e = aFin.w;
      transformed.z += e * (.006 * sin(uLie.w * 2.6 + position.x * -22.) * (1. - down) + (id > 3.5 ? out_ * .012 * (1. - down) * (1. + sin(uLie.w * 1.7)) : 0.));
      transformed.z -= down * up * (id < .5 ? .016 * e : id < 3.5 ? .046 * e * e + .004 * sin(aFin.y * 11. + 1.) * e : id < 4.5 ? -.004 * e * shown : .05 * e * e); vFin = aFin;`
    : `vec2 ey = vec2(.5 - transformed.x - ${EYE.s.toFixed(4)}, transformed.y - ${EYE.y.toFixed(4)}); float er = length(ey) / ${EYE.r.toFixed(4)}; if (er < 2.7) transformed.xy += (mix(uParts.x, 1., smoothstep(1.2, 2.7, er)) - 1.) * vec2(-ey.x, ey.y);
      transformed = bassForm(transformed);`}
    float s = .5 - transformed.x, z0 = bassBend(s), d = (bassBend(s + .01) - z0) / .01, l = inversesqrt(1. + d * d), zz = transformed.z;
    transformed.x += zz * d * l; transformed.z = z0 + zz * l;
    float bed = uRest - .0003 * ${fins ? '(1. + aFin.z * 2.)' : '0.'}, low = -transformed.z * uLie.z; // it lies on the mat, spreading a little where it is pressed
    if (low > bed) transformed.z = mix(transformed.z, -bed * uLie.z, uLie.x * (1. - step(.001, uLie.y)));
    ${shadow ? '' : `vec3 k0 = bassGrow(.5 - position.x), k1 = bassGrow(.506 - position.x), n = objectNormal; float up0 = smoothstep(-.03, .03, position.y), ky = mix(k0.y, k0.x, up0), dy = (mix(k1.y, k1.x, up0) - ky) / .006, dz = (k1.z - k0.z) / .006;
      n = vec3(n.x + n.y * position.y * dy / ky + n.z * position.z * dz / k0.z, n.y / ky, n.z / k0.z); n = normalize(vec3(n.x + n.z * d, n.y, n.z - n.x * d)); vNormal = normalize(normalMatrix * n); transformedNormal = vNormal;
      ${fins ? '' : 'vSkin = aSkin; vCell = aCell; vBack = normalMatrix * vec3(-1., 0., d);'}`}
  }`;

// ---- the skin ----
const SKIN_HEAD = `uniform sampler2D tData, tScales; uniform vec3 cBack, cUpper, cFlank, cBelly; uniform vec4 uScale, uWear, uSpots[5], uScar, uLie; varying vec4 vSkin; varying vec2 vCell; varying vec3 vBack;
  float bassRough, bassMetal, bassId, bassScaled; vec3 bassN; vec3 bassCoat = vec3(0.);`;
const skinColour = near => `
  vec4 tx = texture2D(map, vMapUv), dt = texture2D(tData, vMapUv); bassN = vec3(dt.rg * 2. - 1., 0.); bassRough = dt.b; bassMetal = dt.a; bassId = .5; bassScaled = 0.; diffuseColor.rgb *= tx.rgb;
  if (vSkin.z < .5) {
    float s = vSkin.x, v = vSkin.y, line = vCell.y, row = v > line ? (v - line) / (1. - line) * 15. : (v - line) / line * 22., on = tx.a, col = vCell.x;
    vec2 cell = vec2(col, row) + uScale.y * .22 * vec2(sin(row * 1.7 + col * .31 + uWear.z), sin(col * 1.3 + row * .5));
    vec4 sc = textureGrad(tScales, cell / ${PATCH.toFixed(1)}, dFdx(vec2(col, row)) / ${PATCH.toFixed(1)}, dFdy(vec2(col, row)) / ${PATCH.toFixed(1)});
    float slow = textureLod(tScales, vec2(s * .60, v * .19) + uWear.z * .137, 5.).a, slow2 = textureLod(tScales, vec2(s * 2.1, v * .66) + uWear.z * .071, 5.).a;
    float id = sc.a, shade = sc.b, detail = smoothstep(.75, .12, max(length(dFdx(cell)), length(dFdy(cell)))), lost = 0.; vec2 slope = sc.rg * 2. - 1.;
    ${near ? `vec3 mark = vec3(1.); float dull = 0.;
    for (int i = 0; i < 5; i++) { vec4 p = uSpots[i]; if (p.w < .5) continue; vec2 g = vec2(s - p.x, (v - p.y) * .27); 
      if (p.w < 1.5) { float r = length(g * vec2(.8, 1.)) / p.z + (id - .5) * .7; lost = max(lost, smoothstep(1.02, .94, r)); }
      else { vec2 e = g / p.z; float body = smoothstep(1., .82, length(e * vec2(.8, 1.25))), strings = smoothstep(1., .6, abs(abs(e.y) - .28) / .14) * step(1.0, e.x) * smoothstep(3.3, 3.1, e.x); float m = max(body, strings);
        mark = mix(mark, mix(vec3(.30, .20, .12), vec3(.46, .38, .28), strings) * (.75 + .5 * smoothstep(.6, .1, length(e - vec2(-.2, .1)))), m); dull = max(dull, m); slope = mix(slope, e * .7 * body, m); } }
    if (uScar.z > 0.) { vec2 a = uScar.xy * vec2(1., .27), ab = uScar.zw * vec2(1., .27) - a, g = vec2(s, v * .27) - a; float t = clamp(dot(g, ab) / dot(ab, ab), 0., 1.), side = (g.x * ab.y - g.y * ab.x) / length(ab), wide = .0046 * (.35 + sin(t * 3.14) * .65) * (.8 + .7 * slow2);
      float away = length(g - ab * t - vec2(0., .0035 * sin(t * 6. + 1.))) / wide, sc1 = smoothstep(1.25, .7, away + (id - .5) * .5), edge = smoothstep(.7, 1.3, away) * smoothstep(2.6, 1.3, away + (id - .5) * .8);
      lost = max(lost, sc1); mark *= mix(vec3(1.), vec3(.60, .57, .56), edge * .8); mark = mix(mark, vec3(1.02, .93, .90), sc1 * .8); slope += vec2(0., .22 * sin(away * 2.5) * sign(side)) * sc1; dull = max(dull, sc1 * .6); }
    slope *= 1. - lost * .6; shade = mix(shade, .60 + .06 * id, lost * .6);` : ''}
    // dark above, silver on the side, white below; the edge between them wanders from scale to scale
    float k = v + (slow - .5) * .07 + (slow2 - .5) * .045 + (id - .5) * .055 * on * detail, high = smoothstep(.50, .76, k);
    vec3 c = mix(cBelly, cFlank, smoothstep(.09, .33, k)); c = mix(c, cUpper, smoothstep(.49, .69, k)); c = mix(c, cBack, smoothstep(.64, .85, k)); c = mix(c, vec3(.17, .185, .165), .8 * smoothstep(.815, .865, s));
    c *= mix(vec3(1.), vec3(1.10, .97, .66), clamp(uScale.z * (.62 * smoothstep(.27, .20, s) * smoothstep(.15, .45, v) + .38 * smoothstep(.25, .5, v) * smoothstep(.85, .6, v)) * (.65 + .7 * slow), 0., 1.));
    float rim = mix(1., shade / .62, on * mix(.26, .62, high));
    c *= rim * (1. + on * detail * (id - .5) * mix(.20, .42, high)); c *= 1. - on * .20 * high * smoothstep(.96, .80, k) * detail * (.5 + .5 * cos(6.2832 * row));
    // the lateral line, one tubed scale after another
    float ll = exp(-row * row * 16.) * smoothstep(${GILL.toFixed(3)}, ${(GILL + .006).toFixed(3)}, s) * smoothstep(.875, .85, s), tube = .55 + .45 * cos(6.2832 * (col - .45)); c *= 1. - ll * mix(.30, .30 + .42 * tube, detail); slope.y += ll * detail * tube * -row * 1.6;
    c *= 1. - uScale.w * step(.935, id) * on * detail * smoothstep(.60, .72, k) * .55;
    ${near ? 'c *= mark * (1. - lost * mix(.10, .03, high));' : ''}
    diffuseColor.rgb *= c * ${(1 / Math.pow((PLAIN / 255 + .055) / 1.055, 2.4)).toFixed(3)};
    bassMetal *= .88 * smoothstep(.06, .30, k) * (1. - .72 * smoothstep(.60, .86, k)) ${near ? '* (1. - .35 * lost) * (1. - dull)' : ''};
    bassRough += -.045 + on * ((id - .5) * .16 * detail + (1. - detail) * .06 + .07 * (1. - shade)); bassN.xy += slope * on * uScale.x; bassId = id; bassScaled = on * detail; bassCoat = vec3(k, slow, high);
  } else if (vSkin.z < 1.5) { // the eye; one fish has a blind, milky one on the side that shows
    float blind = uWear.w * step(vSkin.w, 0.), r = length(vCell); vec3 milk = mix(vec3(.36, .42, .44), vec3(.20, .24, .26), smoothstep(.62, .35, length(vCell + vec2(.06, -.03)))) * (.9 + .25 * texture2D(tScales, vCell * .05).a); milk = mix(milk, vec3(.05), smoothstep(.86, 1., r));
    diffuseColor.rgb = mix(diffuseColor.rgb, milk, blind * .92); bassMetal *= 1. - blind;
  }`;
const SKIN_NORMAL = `
  vec3 bT = normalize(vBack - normal * dot(normal, vBack)), bB = cross(bT, normal) * vSkin.w, bassSmooth = normal; normal = normalize(normal + bT * bassN.x + bB * bassN.y);
  vec3 toEye = normalize(vViewPosition);
  if (vSkin.z < .5) { // thin layers in the scales throw back blue, violet or gold as the angle changes
    float f = dot(normal, toEye); vec3 film = .5 + .5 * cos(6.2832 * (vec3(0., .30, .62) + f * 1.7 + bassId * .32 + bassCoat.y * .22)); diffuseColor.rgb *= 1. + (film - .5) * (.08 + .10 * bassScaled) * (.35 + bassMetal);
    diffuseColor.rgb *= 1. + bassScaled * bassMetal * .55 * pow(bassId, 6.);
  }`;
// the wet coat: slime that half follows the scales, beads of water once it is out of the sea, and the eye's clear dome
const COAT_NORMAL = `
  if (vSkin.z > .5 && vSkin.z < 1.5) clearcoatNormal = normalize(bassSmooth + (bT * vCell.x + bB * vCell.y) * .85);
  else { clearcoatNormal = normalize(mix(bassSmooth, normal, .42)); 
    if (uLie.x > .01 && vSkin.z < .5) for (int i = 0; i < 2; i++) { vec2 g = vec2(vSkin.x, vSkin.y * .27) * (i == 0 ? 36. : 95.) + float(i) * 7.3, c = floor(g); vec3 h = fract(sin(vec3(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)), dot(c, vec2(419.2, 371.9)))) * 43758.5453);
      float size = .10 + .20 * h.z * h.z; vec2 e = (g - c - .32 - .36 * h.xy) / size; e.x *= .82; float r = dot(e, e), px = fwidth(g.x) / size; if (h.z > .42 && r < 1. && px < .8) { float a = uLie.x * smoothstep(.35, .7, dot(bassSmooth, toEye)) * smoothstep(1., .75, r) * smoothstep(.8, .3, px); vec3 bead = normalize(bassSmooth + (bT * e.x + bB * e.y) * .62);
        clearcoatNormal = normalize(mix(clearcoatNormal, bead, a)); normal = normalize(mix(normal, bassSmooth, a * .6)); diffuseColor.rgb *= 1. + a * (.22 * (e.y * -.8 + e.x * .3) - .05 * smoothstep(.4, 1., r)); } } }`;
export function skinMaterial(maps, uniforms, near) {
  uniforms.tData.value = maps.data; uniforms.tScales.value = maps.scales;
  const m = near ? new THREE.MeshPhysicalMaterial({ map: maps.map, roughness: 1, metalness: 1, clearcoat: .8, clearcoatRoughness: .09 }) : new THREE.MeshStandardMaterial({ map: maps.map, roughness: 1, metalness: 1 });
  return extend(murk(m, { vertex: place(false, false), head: HEAD + SKIN, uniforms }), near ? 'bass' : 'bassfar', s => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SKIN_HEAD).replace('#include <map_fragment>', skinColour(near))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(bassRough, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(bassMetal, 0., 1.);')
      .replace('#include <normal_fragment_maps>', SKIN_NORMAL).replace('#include <clearcoat_normal_fragment_maps>', near ? COAT_NORMAL : '');
  });
}
// ---- the fins ----
const FIN_CUT = `{ float id = vFin.x, u = vFin.y, v = vFin.z, e = 1.;
  float torn = .5 + .3 * sin(u * 61. + uWear.z) + .2 * sin(u * 143. + uWear.z * 2.3); e -= uWear.x * torn * torn * 1.6;
  if (id < .5) e -= uWear.y * smoothstep(.60, .86, u) * (.10 + .34 * pow(.5 + .5 * sin(u * 88. + 1.), 2.) + .16 * sin(u * 37.));
  for (int i = 0; i < 5; i++) { vec4 n = uNicks[i]; if (abs(id - n.x) < .5) { float w = abs(u - n.y + .012 * sin(v * 23. + n.y * 40.)) / n.z; e = min(e, 1. - n.w * (1. - w * w * w)* step(w, 1.)); } }
  diffuseColor.a *= clamp((e - v) / max(fwidth(v), 1e-4) + .5, 0., 1.); diffuseColor.rgb *= cFin; }`;
export function finMaterial(map, uniforms, shadow) {
  const o = { map, side: THREE.DoubleSide, alphaTest: shadow ? .3 : .06 };
  const m = shadow ? new THREE.MeshDepthMaterial({ ...o, depthPacking: THREE.RGBADepthPacking }) : new THREE.MeshStandardMaterial({ ...o, bumpMap: map, bumpScale: .5, roughness: .30, metalness: .04, transparent: true });
  return extend(murk(m, { vertex: place(true, shadow), head: HEAD + FINS, uniforms, glow: shadow ? 0 : .5 }), shadow ? 'finshadow' : 'fin', s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uNicks[5], uWear; uniform vec3 cFin; varying vec4 vFin;').replace('#include <map_fragment>', '#include <map_fragment>\n' + FIN_CUT); });
}
export const skinShadow = uniforms => murk(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { vertex: place(false, true), head: HEAD, uniforms });

// across is along the base, upwards is out along the rays
export const FIN_UV = { tail: [0, 0, .5, .5], soft: [.5, 0, .25, .5], anal: [.75, 0, .25, .5], spiny: [0, .5, .5, .5], pec: [.5, .5, .25, .5], pale: [.75, .5, .25, .5] };
export function paintFins() {
  return canvasTexture(2048, 1024, (g, SX, SY) => {
    const r = mulberry(17), tile = ([x, y, w, h], fn) => { g.save(); g.translate(x * SX, (1 - y) * SY); g.scale(1, -1); g.beginPath(); g.rect(3, 0, w * SX - 6, h * SY - 3); g.clip(); fn(w * SX, h * SY); g.restore(); };
    // each ray splits in two, and in two again; its joints show as fine bars. The skin between is thin, cloudy and speckled, and frays a little at the edge
    const rays = (w, h, n, ray, skin, { split = [.30, .62], thick = .30, ragged = .04, edge = null, first = 0, fade = 0, mottle = '40,46,44' } = {}) => {
      const step = w / n, rough = Array.from({ length: n * 8 + 2 }, (_, i) => 1 - ragged * (r() * .55 + (i % 8 === 0 ? .9 * r() : 0))), at = x => { const k = clamp(x / w) * n * 8, i = Math.floor(k); return lerp(rough[i], rough[i + 1], k - i); };
      const m = g.createLinearGradient(0, 0, 0, h); skin.forEach(([t, a, c]) => m.addColorStop(t, `rgba(${c},${a})`)); g.fillStyle = m; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w; x += 2) g.lineTo(x, h * .985 * at(x)); g.lineTo(w, 0); g.fill();
      g.globalCompositeOperation = 'source-atop'; for (let k = 0; k < 420; k++) { const x = r() * w, y = r() * h, q = 2 + r() * 11; g.fillStyle = `rgba(${r() < .55 ? mottle : '225,225,212'},${.03 + r() * .07})`; g.beginPath(); g.ellipse(x, y, q * .4, q * 1.8, 0, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
      const N = 64, line = (x, y, x1, y1, w0, t) => { g.strokeStyle = `rgba(${ray},${lerp(.96, .60, t) * smooth(0, fade, t)})`; g.lineWidth = Math.max(1, w0); g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); };
      for (let i = 0; i < n; i++) {
        const x0 = (i + .5) * step, s1 = split[0] * (.8 + r() * .4), s2 = split[1] * (.9 + r() * .2), unbranched = i < first, sway = (r() - .5) * step * .16;
        for (let b = 0; b < (unbranched ? 1 : 4); b++) {
          const o1 = unbranched ? 0 : (b < 2 ? -1 : 1) * step * .24, o2 = unbranched ? 0 : (b % 2 ? 1 : -1) * step * .115; let px = x0, py = 0;
          for (let q = 1; q <= N; q++) { const t = q / N, x = x0 + sway * Math.sin(t * 3.1) + o1 * smooth(s1, 1.05, t) * 1.05 + o2 * smooth(s2, 1.1, t) * 1.2, y = t * h * .985 * at(x), wide = step * thick * (1 - .66 * t) * (unbranched ? 1.2 : t > s2 ? .42 : t > s1 ? .62 : 1);
            if (b % 2 === 0 || t > s2 - .04) if (b < 2 || t > s1 - .04) { line(px, py, x, y, wide, t); g.strokeStyle = `rgba(24,28,26,${.30 * (1 - t * .5) * smooth(0, fade, t)})`; g.lineWidth = Math.max(.7, wide * .24); g.beginPath(); g.moveTo(px + wide * .52, py); g.lineTo(x + wide * .52, y); g.stroke();
              if (t > .22 && !unbranched) { g.strokeStyle = 'rgba(40,44,40,.30)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - wide * .5, y); g.lineTo(x + wide * .5, y); g.stroke(); } }
            px = x; py = y; }
        }
      }
      if (edge) { const e = g.createLinearGradient(0, h * edge[0], 0, h); e.addColorStop(0, `rgba(${edge[1]},0)`); e.addColorStop(1, `rgba(${edge[1]},${edge[2]})`); g.globalCompositeOperation = 'source-atop'; g.fillStyle = e; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
    };
    tile(FIN_UV.tail, (w, h) => rays(w, h, 17, '122,128,118', [[0, 0, '122,128,120'], [.14, .1, '120,126,118'], [.34, .96, '112,118,112'], [.65, .84, '92,98,94'], [1, .70, '70,76,74']], { edge: [.62, '30,34,34', .55], split: [.16, .45], thick: .34, ragged: .05, fade: .34 }));
    tile(FIN_UV.soft, (w, h) => rays(w, h, 13, '142,146,132', [[0, .96, '124,130,122'], [.35, .66, '126,132,124'], [1, .46, '104,110,104']], { thick: .22, ragged: .06, first: 1, edge: [.6, '46,52,50', .4] }));
    tile(FIN_UV.anal, (w, h) => rays(w, h, 12, '206,202,186', [[0, .96, '214,212,200'], [.35, .66, '198,197,184'], [1, .46, '180,180,166']], { thick: .24, ragged: .06, first: 1, mottle: '90,92,84' }));
    tile(FIN_UV.spiny, (w, h) => { const m = g.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(120,126,116,.88)'); m.addColorStop(.45, 'rgba(136,142,130,.52)'); m.addColorStop(1, 'rgba(78,84,80,.62)'); g.fillStyle = m; g.fillRect(0, 0, w, h); // skin slung between spines, creased along its folds
      for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(${r() < .6 ? '46,52,48' : '218,220,206'},${.04 + r() * .10})`; g.lineWidth = .6 + r() * 1.8; const x = r() * w, y = r() * h, l = 20 + r() * 110; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * 14, y + l * .5, x + (r() - .5) * 26, y + l); g.stroke(); }
      for (let i = 0; i < 9; i++) { const x = i / 8 * w * .976 + .012 * w, s = g.createLinearGradient(x - 26, 0, x + 26, 0); s.addColorStop(0, 'rgba(150,154,142,0)'); s.addColorStop(.5, 'rgba(150,154,142,.6)'); s.addColorStop(1, 'rgba(150,154,142,0)'); g.fillStyle = s; g.fillRect(x - 26, 0, 52, h); }
      g.fillStyle = 'rgb(206,206,190)'; g.fillRect(w * .0585, h * .30, w * .008, h * .4); });
    tile(FIN_UV.pec, (w, h) => rays(w, h, 15, '186,180,154', [[0, 1, '176,174,154'], [.16, .90, '168,164,142'], [.5, .70, '158,154,132'], [1, .52, '142,140,122']], { split: [.26, .6], thick: .24, ragged: .05, first: 1, mottle: '96,92,74' }));
    tile(FIN_UV.pale, (w, h) => rays(w, h, 6, '226,222,208', [[0, .97, '232,230,220'], [.5, .74, '220,217,204'], [1, .5, '208,205,192']], { split: [.3, .6], thick: .26, ragged: .06, first: 1, mottle: '120,118,106' }));
  });
}
