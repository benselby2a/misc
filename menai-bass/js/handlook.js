// What the hands and sleeves are made of: skin, a neoprene glove and wet waterproof cloth, worked out in the shader; and the
// shadows that rod, reel and hands throw on one another (they are too close to the eye for the scene's own shadow map).
import * as THREE from '../lib/three.module.min.js';
import { murk } from './murk.js';
import { BUMP, CLIMB, extend } from './modelkit.js';

// four capsules in the camera's space, xyz and radius: 0 the handle, 1 the reel, 2 the right hand, 3 the left hand
const four = () => ({ value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 9, 0)) });
export const caps = { uCapA: four(), uCapB: four() };
const CAPS = `uniform vec4 uCapA[4], uCapB[4], uFrom;
  float capShade(vec3 p, vec3 l, vec4 A, vec3 b) { vec3 ba = b - A.xyz, oa = p - A.xyz; float od = dot(oa, l), lb = dot(l, ba), bb = dot(ba, ba), ob = dot(oa, ba);
    vec2 t = vec2(lb * ob - od * bb, ob - od * lb) / max(bb - lb * lb, 1e-7); t.x = max(t.x, 1e-4); t.y = clamp(t.y, 0., 1.);
    float s = clamp((length(A.xyz + ba * t.y - p - l * t.x) - A.w) / t.x * 6.5 + .5, 0., 1.); return s * s * (3. - 2. * s); }`;
const SHADE = `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
  { vec3 p = -vViewPosition, l = directionalLights[0].direction; float k = 1.;
    for (int i = 0; i < 4; i++) k *= mix(1., capShade(p, l, uCapA[i], uCapB[i].xyz), uFrom[i]);
    reflectedLight.directDiffuse *= k; reflectedLight.directSpecular *= k; }
  #endif`;
// from: how much each of the four shades this material
export function shaded(mat, from) {
  return extend(mat, 'caps', s => { Object.assign(s.uniforms, caps, { uFrom: { value: new THREE.Vector4(...from) } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CAPS}`).replace('#include <lights_fragment_end>', SHADE); });
}

// noise with its slope, so that bumps are smooth from pixel to pixel: x the value 0..1, yzw how it climbs
const NOISE = `float hsh(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  vec4 nsd(vec3 x) { vec3 i = floor(x), f = fract(x), u = f * f * (3. - 2. * f), d = 6. * f * (1. - f);
    float a = hsh(i), b = hsh(i + vec3(1,0,0)), c = hsh(i + vec3(0,1,0)), e = hsh(i + vec3(1,1,0)), g = hsh(i + vec3(0,0,1)), h = hsh(i + vec3(1,0,1)), j = hsh(i + vec3(0,1,1)), k = hsh(i + vec3(1));
    float k1 = b - a, k2 = c - a, k3 = g - a, k4 = a - b - c + e, k5 = a - c - g + j, k6 = a - b - g + h, k7 = -a + b + c - e + g - h - j + k;
    return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
      d * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y)); }
  ${CLIMB}
  #define ROUGHEN(n, f, amp) climb += (amp) * (f) * vec2(dot(n.yzw, ownX), dot(n.yzw, ownY))`;
const START = 'vec3 ownX = dFdx(vOwn), ownY = dFdy(vOwn); float px = length(fwidth(vOwn)) * 1000.;';     // px: millimetres to a pixel
const OPEN = 'reflectedLight.indirectDiffuse *= open; reflectedLight.indirectSpecular *= open * open;';

// aHand: how far past the glove's edge (in bones), millimetres from a joint, inside a nail, bones along. aMore: millimetres above the seam, along it, how open, along the last bone
export const handMaterial = from => extend(shaded(murk(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 })), from), 'hand', s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aHand, aMore; varying vec4 vHand, vMore; varying vec3 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHand = aHand; vMore = aMore; vOwn = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vHand, vMore; varying vec3 vOwn; float wetness, open, bare; ${NOISE}`)
    .replace('#include <color_fragment>', `${START}
      float w = max(fwidth(vHand.x), .004); bare = smoothstep(-w, w, vHand.x); open = vMore.z;
      vec4 broad = nsd(vOwn * 85.), mid = nsd(vOwn * 330.), fine = nsd(vOwn * 1150.); float see = clamp(1.3 - px * 1.6, 0., 1.);
      float upper = smoothstep(-3., 3., vMore.x), j = vHand.y + (mid.x - .5) * 1.1, deep = exp(-j * j * 3.), deep2 = exp(-(j - 1.9) * (j - 1.9) * 3.5) * .7, deep3 = exp(-(j - 3.9) * (j - 3.9) * 3.) * .4, crease = (deep + deep2 + deep3) * (.35 + .65 * upper);
      // skin: thin over the joints, blotched and pink with cold at the knuckles and tips
      vec3 skin = mix(vec3(.43, .235, .165), vec3(.53, .325, .245), broad.x); float cold = .50 * smoothstep(1.9, 2.8, vHand.w) + .42 * exp(-vHand.y * .22) * upper;
      skin = mix(skin, vec3(.55, .185, .145), cold * (.55 + .7 * mid.x)); skin = mix(skin, vec3(.36, .24, .215), .22 * smoothstep(.55, .85, broad.x + .3 * mid.x)); skin *= .93 + .14 * fine.x * see; skin *= mix(vec3(1.), vec3(.62, .42, .38), crease * .75);
      float nail = smoothstep(.0, .10, vHand.z), rim = smoothstep(-.16, -.01, vHand.z) * (1. - smoothstep(.0, .12, vHand.z)), moon = 1. - smoothstep(.50, .60, vMore.w), edge = smoothstep(1.02, 1.07, vMore.w);
      skin = mix(skin, mix(mix(vec3(.60, .36, .31), vec3(.66, .49, .44), moon * .7), vec3(.66, .60, .50), edge), nail * .85); skin *= 1. - .42 * rim;
      // the glove: a ribbed jersey face, its panels joined flat with zigzag stitching, the fingers' ends bound
      float smoothly = length(vec2(dFdx(vMore.x), dFdy(vMore.x))) / max(px, 1e-4), seam = (1. - smoothstep(1.1, 1.7, smoothly)) * step(vHand.x, -.24), h = vMore.x;
      float band = (1. - smoothstep(1.3, 1.6 + px, abs(h))) * seam, thread = smoothstep(.0, .5, sin((vMore.y + abs(h) * .9) * 4.2)) * band, gutter = exp(-h * h * 9.) * seam;
      float hem = smoothstep(-.215, -.205, vHand.x) * (1. - bare), row = exp(-pow((vHand.x + .165) * 60., 2.)) * smoothstep(-.1, .3, sin(vOwn.x * 2600. + vOwn.y * 1900. + vOwn.z * 1300.));
      vec3 cloth = mix(vec3(.018, .0195, .0215), vec3(.028, .031, .034), .65 * broad.x + .35 * mid.x); cloth = mix(vec3(.013, .0135, .0145), cloth, smoothstep(-.4, .4, h));     // the palm is another cloth
      cloth *= .82 + .36 * fine.x * see + .18 * (1. - see); cloth *= 1. - .38 * crease * step(.35, vHand.w); cloth = mix(cloth, vec3(.115, .122, .118), thread * .85); cloth *= 1. - .5 * gutter; cloth = mix(cloth, vec3(.012, .013, .014), hem * .75); cloth = mix(cloth, vec3(.15, .155, .145), row * hem * .8);
      diffuseColor.rgb = mix(cloth, skin, bare); diffuseColor.rgb *= 1. - .65 * exp(-pow(vHand.x * 22., 2.)) * bare;
      float glove = 1. - bare; ROUGHEN(broad, 85., .0007 * glove); ROUGHEN(mid, 330., mix(.00016, .00012 * (1. - nail), bare)); ROUGHEN(fine, 1150., mix(.00010, .000045, bare) * see * (1. - .8 * nail));
      float dig = -6. * j * deep - 7. * (j - 1.9) * deep2 - 6. * (j - 3.9) * deep3; RIDGE(vHand.y, -dig * mix(.00020 * step(.35, vHand.w), .00016, bare) * (.35 + .65 * upper) * clamp(vHand.y * 3., 0., 1.));
      RIDGE(vMore.x, (18. * h * exp(-h * h * 9.) * .00022 - smoothstep(1.0, 1.5, abs(h)) * (1. - smoothstep(1.5, 2.1, abs(h))) * sign(h) * .00045) * seam * glove);
      RIDGE(vHand.z, rim * .0012 * bare);
      wetness = mix(.66 + .16 * mid.x - .10 * thread, mix(.44 + .16 * fine.x, .20, nail), bare);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = wetness;').replace('#include <normal_fragment_maps>', BUMP)
    // light that soaks into skin comes back redder where it turns away; stretch cloth is paler edge on
    .replace('#include <opaque_fragment>', `{ float edgeOn = 1. - abs(dot(normal, normalize(vViewPosition))); outgoingLight += reflectedLight.indirectDiffuse * mix(vec3(1.4) * edgeOn * edgeOn * edgeOn, vec3(.40, .07, .03) * (.3 + edgeOn), bare) + bare * reflectedLight.directDiffuse * vec3(.14, .02, .0); }\n#include <opaque_fragment>`)
    .replace('#include <aomap_fragment>', OPEN);
});

// the sleeve. aPbr: roughness, how open, which cloth (0 shell, 1 loop pile, 2 moulded rubber, 3 trim); uv in millimetres round and along
export const sleeveMaterial = from => extend(shaded(murk(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })), from), 'sleeve', s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPbr; varying vec3 vPbr, vOwn; varying vec2 vMm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr; vOwn = position; vMm = uv;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPbr, vOwn; varying vec2 vMm; float wetness, open; ${NOISE}
      vec3 h32(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n${START}
      open = vPbr.y; float shell = 1. - step(.5, vPbr.z), pile = step(.5, vPbr.z) * step(vPbr.z, 1.5), see = clamp(1.4 - px * 1.6, 0., 1.);
      vec4 broad = nsd(vOwn * vec3(38., 38., 24.)), mid = nsd(vOwn * 150.), fine = nsd(vOwn * mix(640., 1500., pile));
      // a taped seam with two rows of stitching runs up the sleeve; the hem has its own
      float a = vMm.x - 34. - .5 * sin(vMm.y * .07), b = abs(a) - 2.6, c = min(abs(vMm.y - 3.6), abs(vMm.y - 32.)); vec2 mm = fwidth(vMm);
      float rows = (1. - smoothstep(.22, .3 + mm.x, abs(b))) * smoothstep(-.35, .0, sin(vMm.y * 2.3)) * step(36., vMm.y), rows2 = (1. - smoothstep(.22, .3 + mm.y, c)) * smoothstep(-.35, .0, sin(vMm.x * 2.3)), join1 = exp(-a * a * 5.) * step(36., vMm.y), pucker = exp(-b * b * .35) * step(36., vMm.y);
      diffuseColor.rgb *= .88 + .18 * broad.x + .10 * mid.x; diffuseColor.rgb *= mix(1., .93 + .14 * fine.x, see); diffuseColor.rgb *= 1. - shell * (.45 * join1 + .10 * pucker); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15, .165, .105), shell * .8 * max(rows, rows2));
      diffuseColor.rgb *= 1. - .22 * smoothstep(.52, .8, broad.x) * shell;                                                     // where it has wetted through
      ROUGHEN(broad, 38., .0018 * shell); ROUGHEN(mid, 150., .00042 * shell); ROUGHEN(fine, 640., mix(.00006, .0005, pile) * see);
      RIDGE(vMm.x, shell * step(36., vMm.y) * (10. * a * exp(-a * a * 5.) * .00035 + 1.6 * b * sign(a) * exp(-b * b * .8) * .0003)); RIDGE(vMm.y, shell * pucker * .00028 * cos(vMm.y * 1.1 + 2. * mid.x));
      wetness = vPbr.x + .16 * (mid.x - .5) - .10 * smoothstep(.5, .8, broad.x) * shell;
      // rain and spray stand on it in beads
      vec2 cell = vMm / 6.5; vec3 r = h32(floor(cell)); vec2 to = (fract(cell) - .5 - (r.xy - .5) * .6) * 6.5; float size = .45 + 1.1 * r.z * r.z, d = dot(to, to) / (size * size), bead = step(r.x + r.y * .37 + broad.x * .55, .62) * shell * clamp(1.6 - px * 1.7, 0., 1.) * (1. - smoothstep(1.35, 1.7, length(mm) / px)) * smoothstep(.6, .75, length(mm) / px);
      if (d < 1. && bead > 0.) { climb += bead * vec2(dot(to, dFdx(vMm)), dot(to, dFdy(vMm))) * -.0011 / size; wetness = mix(wetness, .06, bead); diffuseColor.rgb *= mix(1., .80, bead); }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(wetness, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;').replace('#include <normal_fragment_maps>', BUMP)
    .replace('#include <opaque_fragment>', `{ float e = 1. - abs(dot(normal, normalize(vViewPosition))); outgoingLight += reflectedLight.indirectDiffuse * .9 * e * e * e; }\n#include <opaque_fragment>`)
    .replace('#include <aomap_fragment>', OPEN);
});
