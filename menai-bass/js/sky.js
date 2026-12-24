// The sky: worked out once for each time of day (gradient, glow, clouds), then used for the dome, the water's reflections and the light on things.
import * as THREE from '../lib/three.module.min.js';
import { air, AIR, bake, shared } from './air.js';
import { mulberry } from './strait.js';
import { lookOf } from './weather.js';

const C = () => new THREE.Color();


// where a direction falls on the baked dome: the upper half only, with most of its detail low down and to the south, where you look.
// its alpha is how much of the sun gets through the clouds there
export const DOME = `vec2 domeUv(vec3 d) { float t = atan(-d.x, d.z) / 3.14159265; return vec2(.5 + .5 * t * (1.4 - .4 * t * t), sqrt(clamp(d.y, 0., 1.))); }`;

const SKY = `
uniform sampler2D tNoise; uniform vec3 uSun, uLit, uShade, uGround; uniform float uCover, uSoft, uCirrus, uDome, uVeil; ${AIR}
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  vec2 rg = textureLod(tNoise, (i.xy + vec2(37., 17.) * i.z + f.xy + .5) / 256., 0.).yx; return mix(rg.x, rg.y, f.z); }
float fb(vec3 p, int n) { float a = .5, s = 0., t = 0.; for (int i = 0; i < 7; i++) { if (i >= n) break; s += a * n3(p); t += a; p = p * 2.07 + vec3(3.1, 1.7, 5.3); a *= .5; } return s / t; }
float dens(vec3 p, float h, int n) {                                     // h: 0 at the cloud's base, 1 at its top
  float big = n3(p * .33 + 9.), d = fb(p + vec3(0., 0., 4.), n);
  float puff = 1. - abs(n3(p * 3.1 + 2.) * 2. - 1.), curl = 1. - abs(n3(p * 7.7 + 5.) * 2. - 1.);      // round heads above, frayed below
  d += (puff - .55) * .085 + (curl - .55) * .05;
  float c = uCover + .19 * (.5 - big) + .23 * h * h;
  return smoothstep(c, c + uSoft, d) * smoothstep(0., .07, h) * (1. - smoothstep(.8, 1., h) * .6); }
vec4 clouds(vec3 d) {
  if (d.y < .012) return vec4(0.);
  float s = max(dot(d, uSun), 0.), T = 1.; vec3 c = vec3(0.);
  vec3 L = normalize(vec3(uSun.xz, max(uSun.y, .20) * 1.5)) * .22;
  float jig = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  float back = pow(s, 5.), rim = pow(s, 40.);                             // light coming on through thin edges
  for (int i = 0; i < 30; i++) {
    float h = (float(i) + jig) / 30.; vec3 p = vec3(d.xz / (d.y + .085) * (1. + h * .34) * 2.1, h * 1.35);
    float q = dens(p, h, 6); if (q < .01) continue;
    float lt = dens(p + L * .4, clamp(h + L.z * .4, 0., 1.), 5) * .7 + dens(p + L * 1.2, clamp(h + L.z * 1.2, 0., 1.), 3) * 1.1 + dens(p + L * 2.6, clamp(h + L.z * 2.6, 0., 1.), 2) * .8;
    float T1 = exp(-lt * 2.1), T2 = exp(-lt * .55), a = 1. - exp(-q * .52);
    vec3 dark = uShade * mix(.62, 1.35, smoothstep(0., .75, h)) + skyBase(vec3(d.x, .3, d.z), uSun) * .10;
    vec3 col = dark + uLit * (T1 * (.50 + .42 * h) + T2 * .10) + uGlow * (T2 * back * .16 + T1 * rim * 1.2);
    c += T * a * col; T *= 1. - a; if (T < .03) break; }
  return vec4(c, 1. - T); }
void main() {
  vec3 d;
  if (uDome > .5) { float u = v.x * 2. - 1., t = u / 1.4; for (int i = 0; i < 6; i++) t -= (t * (1.4 - .4 * t * t) - u) / max(1.4 - 1.2 * t * t, .12); t = clamp(t, -1., 1.);
    float a = t * 3.14159265, y = v.y * v.y, r = sqrt(max(1. - y * y, 0.)); d = vec3(-sin(a) * r, y, cos(a) * r); }
  else { float a = (v.x - .5) * 6.2831853, e = (v.y - .5) * 3.14159265; d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e)); }
  vec3 c = skyBase(d, uSun); float s = max(dot(d, uSun), 0.), sunny = 1.;
  c += uGlow * (pow(s, 60.) * .5 + pow(s, 700.) * 1.4);
  if (d.y > 0.) {
    vec2 q = d.xz / (d.y + .16); q = mat2(.8, -.6, .6, .8) * q;          // high thin cloud
    float w = fb(vec3(q * 1.1, 2.), 3), ci = fb(vec3(q.x * 1.3 + w * 2., q.y * 5.5 + w * 3., 7.), 6);
    ci = smoothstep(.48, .86, ci) * smoothstep(.02, .22, d.y) * uCirrus;
    vec3 low = skyBase(normalize(vec3(d.x, .06, d.z)), uSun);
    c = mix(c, mix(low, uLit, .55) * .85 + uGlow * pow(s, 14.) * .4, ci * .55); sunny *= 1. - ci * .4;
    float sheet = uVeil * (.55 + .9 * fb(vec3(q * vec2(.7, 1.6), 3.), 4)) * smoothstep(.02, .30, d.y);          // the grey sheet
    c = mix(c, mix(uShade * 1.7, low, .25) + uGlow * pow(s, 10.) * .3, clamp(sheet, 0., 1.)); sunny *= 1. - clamp(sheet, 0., 1.);
    vec4 k = clouds(d); float far = exp(-d.y * 11.), show = smoothstep(.0, .05, d.y);
    c = mix(c, c * (1. - k.a) + mix(k.rgb, low * k.a, far), show); sunny *= 1. - k.a * show;
    float m = 1. - exp(-uMist.x * uMist.y * exp(-2.55 / uMist.y) / max(d.y, .01)); c = mix(c, skyBase(normalize(vec3(d.x, max(d.y, .035), d.z)), uSun), m); }
  else c = mix(uHor * .7, uGround, smoothstep(0., .12, -d.y));
  gl_FragColor = vec4(min(c, vec3(24.)), sunny);
}`;

export function createSky(renderer, scene) {
  const r = mulberry(7), a = new Uint8Array(256 * 256 * 4), R = Array.from({ length: 65536 }, () => r() * 255);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = y * 256 + x; a[i * 4] = R[i]; a[i * 4 + 1] = R[(y - 17 & 255) * 256 + (x - 37 & 255)]; a[i * 4 + 3] = 255; }
  const noise = new THREE.DataTexture(a, 256, 256); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = noise.minFilter = THREE.LinearFilter; noise.needsUpdate = true;
  const u = { tNoise: { value: noise }, uSun: shared.uSun, uLit: { value: C() }, uShade: { value: C() }, uGround: { value: C() }, uCover: { value: .5 }, uSoft: { value: .2 }, uCirrus: { value: .5 }, uVeil: { value: 0 }, uDome: { value: 1 }, ...air };
  let dome, width = 0, small, env, drawn = ''; const pm = new THREE.PMREMGenerator(renderer), tex = { value: null };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { tSky: tex, uSun: shared.uSun, uSunCol: shared.uSunCol, uDisc: { value: 40 }, ...air },
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww; gl_Position.z *= .999999; }',
    fragmentShader: `varying vec3 d; uniform sampler2D tSky; uniform vec3 uSun, uSunCol; uniform float uDisc; ${AIR} ${DOME}
      void main() { vec3 n = normalize(d); vec4 k = textureLod(tSky, domeUv(n), 0.); vec3 c = k.rgb;
        c = mix(skyBase(normalize(vec3(n.x, .035, n.z)), uSun), c, smoothstep(0., .04, n.y));
        float s = dot(n, uSun);
        c += uSunCol * uDisc * smoothstep(.99985, .99992, s) * k.a * k.a;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.layers.set(1); scene.add(mesh);
  return {
    texture: tex, noise,
    set(time, quality, weather) {
      const t = lookOf(time, weather), w = [1536, 2560, 4096][quality];
      air.uHor.value.copy(t.hor); air.uMid.value.copy(t.mid); air.uTop.value.copy(t.top); air.uGlow.value.copy(t.glow); air.uHaze.value = t.haze; air.uMist.value.set(t.mist[0], t.mist[1], 0, t.mist[2]);
      shared.uSun.value.copy(t.sun); shared.uSunCol.value.copy(t.sunCol); shared.uMurk.value.copy(t.murk);
      u.uLit.value.copy(t.lit); u.uShade.value.copy(t.shade); u.uGround.value.copy(t.murk).multiplyScalar(1.6); u.uCover.value = t.cover; u.uSoft.value = t.soft; u.uCirrus.value = t.cirrus; u.uVeil.value = t.veil;
      mat.uniforms.uDisc.value = t.disc; const key = [time, weather || 'fair', quality].join(); if (key === drawn) return t; drawn = key;      // the same sky again: nothing to draw
      if (w !== width) { dome?.dispose(); dome = null; width = w; }
      u.uDome.value = 1; dome = bake(renderer, w, w / 4, SKY, u, { type: THREE.HalfFloatType, wrapT: THREE.ClampToEdgeWrapping, mips: true, target: dome });
      u.uDome.value = 0; small = bake(renderer, 512, 256, SKY, u, { type: THREE.HalfFloatType, wrapT: THREE.ClampToEdgeWrapping, target: small });
      tex.value = dome.texture; small.texture.mapping = THREE.EquirectangularReflectionMapping;
      const next = pm.fromEquirectangular(small.texture); env?.dispose(); env = next;
      scene.environment = env.texture; scene.environmentIntensity = t.env;
      return t;
    },
  };
}
