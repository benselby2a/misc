// The sky: worked out once for each time of day (gradient, glow, clouds), then used for the dome, the water's reflections and the light on things.
import * as THREE from '../lib/three.module.min.js';
import { air, AIR, bake, shared } from './air.js';
import { mulberry } from './strait.js';

const C = (r, g, b) => new THREE.Color(r, g, b), V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
// colours are linear light. cover: how much of the sky the clouds leave (higher = clearer)
export const TIMES = {
  dawn: { sun: V(.80, .165, .46), sunCol: C(1, .63, .37), power: 4.2, hor: C(.86, .65, .50), mid: C(.41, .47, .58), top: C(.12, .21, .37), glow: C(1.5, .76, .33),
    lit: C(1.35, .88, .64), shade: C(.33, .34, .43), cover: .55, soft: .16, cirrus: .5, haze: .0005, mist: [.0045, 1.6], murk: C(.010, .019, .0195),
    hemi: [C(.50, .55, .68), C(.16, .13, .09)], hemiPower: 1.15, env: .9, exposure: 1, foam: C(.72, .64, .60), disc: 40 },
  midday: { sun: V(-.38, .74, .52), sunCol: C(1, .95, .87), power: 4.6, hor: C(.62, .72, .81), mid: C(.27, .44, .68), top: C(.075, .18, .42), glow: C(.40, .38, .34),
    lit: C(1.45, 1.43, 1.38), shade: C(.50, .56, .64), cover: .545, soft: .10, cirrus: .35, haze: .00042, mist: [0, 1.5], murk: C(.0095, .029, .029),
    hemi: [C(.52, .65, .82), C(.18, .18, .11)], hemiPower: .8, env: .85, exposure: .92, foam: C(.86, .89, .91), disc: 60 },
  evening: { sun: V(-.74, .150, .52), sunCol: C(1, .55, .28), power: 4, hor: C(.92, .60, .39), mid: C(.42, .42, .49), top: C(.11, .16, .32), glow: C(1.8, .78, .27),
    lit: C(1.5, .78, .50), shade: C(.30, .285, .345), cover: .50, soft: .15, cirrus: .8, haze: .0005, mist: [.0010, 2.2], murk: C(.0095, .0135, .0135),
    hemi: [C(.55, .48, .58), C(.16, .12, .09)], hemiPower: 1.15, env: .9, exposure: 1, foam: C(.76, .61, .55), disc: 40 },
};
// where a direction falls on the baked dome: the upper half only, with most of its detail low down
export const DOME = 'vec2 domeUv(vec3 d) { return vec2(atan(d.z, d.x) / 6.2831853 + .5, sqrt(clamp(d.y, 0., 1.))); }';

const SKY = `
uniform sampler2D tNoise; uniform vec3 uSun, uLit, uShade, uGround; uniform float uCover, uSoft, uCirrus, uDome; ${AIR}
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  vec2 rg = textureLod(tNoise, (i.xy + vec2(37., 17.) * i.z + f.xy + .5) / 256., 0.).yx; return mix(rg.x, rg.y, f.z); }
float fb(vec3 p, int n) { float a = .5, s = 0., t = 0.; for (int i = 0; i < 7; i++) { if (i >= n) break; s += a * n3(p); t += a; p = p * 2.07 + vec3(3.1, 1.7, 5.3); a *= .52; } return s / t; }
float dens(vec3 p, float h, int n) {                                     // h: 0 at the cloud's base, 1 at its top
  float big = n3(p * .33 + 9.), d = fb(p + vec3(0., 0., 4.), n); d += (.5 - abs(n3(p * 5.3 + 2.) - .5) * 2.) * .10 * (1. - h) + (n3(p * 11.) - .5) * .05;
  float c = uCover + .16 * (.5 - big) + .20 * h * h;
  return smoothstep(c, c + uSoft, d) * smoothstep(0., .12, h) * (1. - smoothstep(.75, 1., h) * .6); }
vec4 clouds(vec3 d) {
  if (d.y < .012) return vec4(0.);
  float s = max(dot(d, uSun), 0.), T = 1.; vec3 c = vec3(0.);
  vec3 L = normalize(vec3(uSun.xz, max(uSun.y, .22) * 1.6)) * .22;
  float jig = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  for (int i = 0; i < 26; i++) {
    float h = (float(i) + jig) / 26.; vec3 p = vec3(d.xz / (d.y + .085) * (1. + h * .30) * 2.1, h * 1.25);
    float q = dens(p, h, 6); if (q < .01) continue;
    float lt = dens(p + L * .5, clamp(h + L.z * .5, 0., 1.), 5) * .8 + dens(p + L * 1.3, clamp(h + L.z * 1.3, 0., 1.), 3) * .9;
    float T1 = exp(-lt * 1.9), a = 1. - exp(-q * .46);
    vec3 col = mix(uShade * (.62 + .5 * h), uLit, T1 * (.55 + .45 * h)) + uGlow * T1 * (pow(s, 12.) * .45 + pow(s, 90.) * 1.4);
    c += T * a * col; T *= 1. - a; if (T < .03) break; }
  return vec4(c, 1. - T); }
void main() {
  vec3 d;
  if (uDome > .5) { float a = (v.x - .5) * 6.2831853, y = v.y * v.y, r = sqrt(max(1. - y * y, 0.)); d = vec3(cos(a) * r, y, sin(a) * r); }
  else { float a = (v.x - .5) * 6.2831853, e = (v.y - .5) * 3.14159265; d = vec3(cos(a) * cos(e), sin(e), sin(a) * cos(e)); }
  vec3 c = skyBase(d, uSun); float s = max(dot(d, uSun), 0.);
  c += uGlow * (pow(s, 60.) * .4 + pow(s, 700.) * 1.2);
  if (d.y > 0.) {
    vec2 q = d.xz / (d.y + .16); q = mat2(.8, -.6, .6, .8) * q;          // high thin cloud
    float w = fb(vec3(q * 1.1, 2.), 3), ci = fb(vec3(q.x * 1.3 + w * 2., q.y * 5.5 + w * 3., 7.), 6);
    ci = smoothstep(.48, .86, ci) * smoothstep(.02, .22, d.y) * uCirrus;
    c = mix(c, uLit * .8 + uGlow * pow(s, 14.) * .4, ci * .65);
    vec4 k = clouds(d); float far = exp(-d.y * 13.);
    c = mix(c, c * (1. - k.a) + mix(k.rgb, skyBase(normalize(vec3(d.x, .05, d.z)), uSun) * k.a, far), smoothstep(.0, .05, d.y)); }
  else c = mix(uHor * .7, uGround, smoothstep(0., .12, -d.y));
  gl_FragColor = vec4(min(c, vec3(24.)), 1.);
}`;

export function createSky(renderer, scene) {
  const r = mulberry(7), a = new Uint8Array(256 * 256 * 4), R = Array.from({ length: 65536 }, () => r() * 255);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = y * 256 + x; a[i * 4] = R[i]; a[i * 4 + 1] = R[(y - 17 & 255) * 256 + (x - 37 & 255)]; a[i * 4 + 3] = 255; }
  const noise = new THREE.DataTexture(a, 256, 256); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = noise.minFilter = THREE.LinearFilter; noise.needsUpdate = true;
  const u = { tNoise: { value: noise }, uSun: shared.uSun, uLit: { value: C() }, uShade: { value: C() }, uGround: { value: C() }, uCover: { value: .5 }, uSoft: { value: .2 }, uCirrus: { value: .5 }, uDome: { value: 1 }, ...air };
  let dome, width = 0, small, env; const pm = new THREE.PMREMGenerator(renderer), tex = { value: null };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { tSky: tex, uSun: shared.uSun, uSunCol: shared.uSunCol, uDisc: { value: 40 }, ...air },
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww; gl_Position.z *= .999999; }',
    fragmentShader: `varying vec3 d; uniform sampler2D tSky; uniform vec3 uSun, uSunCol; uniform float uDisc; ${AIR} ${DOME}
      void main() { vec3 n = normalize(d); vec3 c = textureLod(tSky, domeUv(n), 0.).rgb;
        c = mix(skyBase(normalize(vec3(n.x, .035, n.z)), uSun), c, smoothstep(0., .04, n.y));
        float s = dot(n, uSun), veil = 1. - smoothstep(.9, 2.4, dot(c, vec3(.33))) * .3;
        c += uSunCol * uDisc * smoothstep(.99985, .99992, s) * veil;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), mat); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.layers.set(1); scene.add(mesh);
  return {
    texture: tex,
    set(time, quality) {
      const t = TIMES[time], w = [1536, 2048, 4096][quality];
      air.uHor.value.copy(t.hor); air.uMid.value.copy(t.mid); air.uTop.value.copy(t.top); air.uGlow.value.copy(t.glow); air.uHaze.value = t.haze; air.uMist.value.fromArray(t.mist);
      shared.uSun.value.copy(t.sun); shared.uSunCol.value.copy(t.sunCol); shared.uMurk.value.copy(t.murk);
      u.uLit.value.copy(t.lit); u.uShade.value.copy(t.shade); u.uGround.value.copy(t.murk).multiplyScalar(1.6); u.uCover.value = t.cover; u.uSoft.value = t.soft; u.uCirrus.value = t.cirrus;
      mat.uniforms.uDisc.value = t.disc;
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
