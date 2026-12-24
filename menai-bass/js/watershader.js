// The surface of the sea. Two maps from tidemap.js say how the tide runs, boils, foams and heaps up at each place; repeating patterns from
// waterwaves.js are carried along by it. Q is the quality. Texture reads for each pixel: 18 at quality 1 (4 more while it rains).
import { AIR } from './air.js';
import { LAP } from './shallows.js';
import { DOME } from './sky.js';
import { BOX } from './tidemap.js';

export const RINGS = 14;
export const VERT = `varying vec3 vP; varying vec4 vR; uniform mat4 uTex;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vR = uTex * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const FRAG = `varying vec3 vP; varying vec4 vR;
uniform sampler2D tWave, tBoil, tSmooth, tRain, tFlow, tWake, tRefl, tSky; uniform vec3 uSun, uSunCol, uFoam, uMurk; uniform float uTime, uPower, uK; uniform vec4 uSea, uRing[${RINGS}]; uniform int uRings;
${AIR} ${DOME} ${LAP}
vec3 finish(vec3 c) {
#ifdef TONE_MAPPING
  c = toneMapping(c);
#endif
  return linearToOutputTexel(vec4(c, 1.)).rgb; }
float ph1, ph2, wgt; vec2 mv1, mv2;
vec4 fl(sampler2D t, vec2 q, vec2 s, vec2 wind) { q -= wind * uTime;                 // a pattern carried by the tide: two copies, each fading out as it wears thin
  return mix(texture2D(t, (q - mv1) * s + ph1), texture2D(t, (q - mv2) * s + ph2 + .37), wgt); }
// rings from drops of rain: each cell of the pattern has its own moment
vec2 drip(vec2 p, float t, float hard) { vec4 q = texture2D(tRain, p); float a = fract(q.g * 7. + t), x = (q.r - a) * 9.;
  return (q.ba - .5) * 2. * sin(x * 2.2) * exp(-x * x) * (1. - a) * (1. - smoothstep(.8, 1., q.r)) * step(fract(q.g * 13. + floor(q.g * 7. + t) * .618), hard); }
void main() {
  vec3 V = cameraPosition - vP; float L = length(V); V /= L; vec2 p = vP.xz; float rain = uSea.y, tide = uSea.w, near = exp(-L * .09);
  vec2 u = (p - vec2(${BOX.x}., ${BOX.z}.)) / vec2(${BOX.w}., ${BOX.d}.), e = min(u, 1. - u); float in1 = smoothstep(0., .05, e.x) * smoothstep(0., .08, e.y); u = clamp(u, .001, .999);
  vec4 n1 = texture2D(tSmooth, vec2(p.x * .0028 - uTime * .0025, p.y * .0069 + uTime * .0016)), n2 = texture2D(tSmooth, vec2(p.x * .0016 - uTime * tide * .0012, p.y * .021));
  vec4 fw = mix(vec4(tide * .8, 0., smoothstep(.5, .8, n2.g) * abs(tide) * .6, 0.), texture2D(tFlow, u), in1), wk = mix(vec4(.5, .5, .66, 1.), texture2D(tWake, u), in1);
  vec2 vel = fw.xy; float boil = fw.z, foamy = fw.w, edge = wk.w * 1.2, fast = min(length(vel), 1.2);
  float T = 7., c = uTime / T + .35 * n1.g; ph1 = floor(c) * .618; ph2 = floor(c + .5) * .618; float f1 = fract(c), f2 = fract(c + .5);
  wgt = abs(f1 - .5) * 2.; mv1 = vel * (f1 - .5) * T; mv2 = vel * (f2 - .5) * T;
  // calmer and rougher water: long cat's paws, slack behind rocks, sheltered edges, the smooth tops of boils
  float ruff = uSea.x * mix(.34, 1.25, smoothstep(.32, .68, n1.r)) * wk.z * 1.5 * (.75 + .4 * fast);
  vec4 w1 = fl(tWave, p, vec2(.115), vec2(.10, -.16)), w2 = fl(tWave, p.yx + 3., vec2(.41), vec2(-.12, .17)), w3 = texture2D(tWave, p * mat2(1.10, .82, -.82, 1.10) - vec2(.20, .11) * uTime);
  vec4 bo = fl(tBoil, p, vec2(.041), vec2(0.)), st = fl(tWave, p, vec2(.030, .17), vec2(0.));
  vec2 s = ((w1.xy - .5) * .30 + (w2.yx - .5) * .34 + (w3.xy - .5) * mix(.08, .32, near)) * ruff;
  float slick = 1. - .85 * bo.z * boil; s *= slick; ruff *= slick; s += (bo.xy - .5) * .34 * boil; s += (wk.xy - .5) * (.8 + .8 * w1.b);
  for (int i = 0; i < ${RINGS}; i++) { if (i >= uRings) break; vec4 r = uRing[i]; vec2 d = p - r.xy; float a = uTime - r.z, l = length(d) + .001, fr = a * .85;
    if (l > fr + .8) continue; float env = exp(-pow((l - fr * .72) / (.12 + fr * .24), 2.)) * r.w * exp(-a * .55) / (1. + fr * .35); s += d / l * cos((l - fr) * (15. - min(a, 4.) * 1.8)) * env * .55; }
  if (rain > .01) { float k = exp(-L * .07); s += (drip(p * .23, uTime * 1.1, rain) + drip(p.yx * .39 + .4, uTime * 1.5, rain)) * k * .85; s += (w3.yx - .5) * rain * .22; }

  // foam: carried lace, only where the tide or the shore makes it
  float froth = w1.a, fine = w2.a, streak = st.a, lace = froth * .45 + fine * .75;
  float lv = lapAt(p, uTime), wash = edge - lv * 4.5;                                    // the line creeps in and out as the water laps
  float fo = (1. - smoothstep(.0, .16, wash)) * smoothstep(.15, .9, fine + .25 * froth) * .62;
  fo += (1. - smoothstep(.15, 1.05, wash)) * smoothstep(.45, 1.1, lace) * .55;
  fo += smoothstep(1. - foamy * .9, 1.6 - foamy * .9, streak * .5 + lace) * smoothstep(0., .25, foamy) * .85;
  fo += boil * bo.a * smoothstep(.25, .8, lace) * .30 * fast;
  fo += smoothstep(.62, .78, n2.b) * smoothstep(.15, .7, fast) * smoothstep(.55, 1., streak * .6 + fine * .5) * .28;
  fo = clamp(fo, 0., 1.) * mix(1., .22, smoothstep(25., 110., L)) * (1. - .4 * rain);

  vec3 N = normalize(vec3(-s.x, 1., -s.y)); float rough = mix(.018, .085, smoothstep(3., 80., L)) * (.35 + .75 * ruff) + rain * .035;
  float nv = max(dot(N, V), .015), F = .02 + .98 * pow(1. - nv, 5. * exp(-2.69 * rough)) / (1. + 22.7 * pow(rough, 1.5));
  vec3 R = reflect(-V, N); R.y = abs(R.y) + rough * .8; R = normalize(R);
  vec3 sky = textureLod(tSky, domeUv(R), 1.5 + rough * 22.).rgb;
  vec2 away = -normalize(V.xz), sd = vec2(-away.y, away.x), nx = -s * mix(.62, 1., near); vec2 ruv = vR.xy / vR.w; float up = -dot(nx, away), side = dot(nx, sd);
  up = clamp(up, -.16, .2); ruv += vec2(side * .35, up * .8 + rough * .35) * uK;
  // the reflection is drawn out towards you: more reads up and down than across, their places jittered by the smallest waves
  float jit = (w3.b - .5) * .8; vec4 rf = vec4(0.); float sm = rough * uK * 1.6;
  for (int i = 0; i < TAPS; i++) { float o = (float(i) + .5 + jit) / float(TAPS) * 2. - 1.; rf += textureLod(tRefl, clamp(ruv + vec2(0., o * sm), .002, .998), 1. + rough * 16.); } rf /= float(TAPS);
  rf *= 1. - smoothstep(.93, 1., ruv.y); vec3 refl = sky * (1. - clamp(rf.a, 0., 1.)) + rf.rgb;
  refl = mix(refl, vec3(dot(refl, vec3(.3, .55, .15))) * .82, rain * .55);
  // the sun: how many of the little faces too small to see are turned just so; close to, single ones flash
  vec3 H = normalize(V + uSun); vec2 hs = -H.xz / H.y; float s2 = rough * rough * 1.1 + .00025; vec2 q = (hs - s * 1.35);
  float P = exp(-dot(q, q) / (2. * s2)) / (6.283 * s2), fh = .02 + .98 * pow(1. - max(dot(H, V), 0.), 5.);
  vec3 glit = uSunCol * uPower * min(P * fh / (4. * max(V.y, .09) * pow(H.y, 4.)) * .32, 9.) * (1. - smoothstep(.15, .9, rf.a)) * (1. - .85 * rain);
  float a = clamp(max(F, fo * .92), 0., 1.); vec3 C = refl * F * (1. - fo) + glit * (1. - fo) + uFoam * fo * (.70 + .5 * froth);
  // light scattered back out of the tops of the waves, and from the fine bubbles in a boil
  C += uSunCol * uMurk * (.35 * smoothstep(-.02, .12, up) * near + boil * bo.z * .5);
  // blended after tone mapping, so work out what this pixel should look like over deep water and hand over the difference
  vec3 deep = finish(hazed(uMurk, vP, cameraPosition, uSun)), all = finish(hazed(C + (1. - a) * uMurk, vP, cameraPosition, uSun)), own = finish(hazed(C, vP, cameraPosition, uSun));
  float k = clamp(1. - dot(all - own, vec3(1.)) / max(dot(deep, vec3(1.)), .02), a, 1.);
  gl_FragColor = vec4(max(all - (1. - k) * deep, 0.), k);
}`;
