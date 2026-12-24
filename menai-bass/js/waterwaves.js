// The repeating patterns the water's surface is made of, drawn once: waves with froth, boils, smooth noise, and rings from rain.
import { NOISE, bake } from './air.js';
import { NET } from './shallows.js';

// slopes in rg, height in b, froth in a. Many small waves of whole numbers of lengths across the tile, bent by noise
const WAVES = `${NOISE}
vec3 field(vec2 q) { vec2 b = q + (vec2(tfbm(q * 5., 5.), tfbm(q * 5. + 31., 5.)) - .5) * .075; vec3 s = vec3(0.);
  for (int i = 0; i < 54; i++) { vec2 h = h22(vec2(float(i) * 3.7 + 1., 8.3)); float m = 3. + float(i) * .66, a = (h.x - .5) * 4.4 + .5;
    vec2 k = floor(vec2(cos(a), sin(a)) * m + .5); float l = max(length(k), 1.), f = dot(k, b) * 6.2831853 + h.y * 6.28, A = pow(l, -1.25);
    float c = sin(f); s.z += A * (1. - pow(abs(c), .8) * 2.) * .5 + A * c * .5; } return s; }
void main() { float e = 1. / 512.; float h = field(v).z, hx = field(v + vec2(e, 0.)).z, hy = field(v + vec2(0., e)).z;
  vec3 a = cells(v * 9. + (tfbm(v * 8., 8.) - .5) * 1.6, 9.), b = cells(v * 26. + (tfbm(v * 16., 16.) - .5) * 2., 26.);
  float froth = (1. - smoothstep(.0, .22, a.y - a.x)) * .65 + (1. - smoothstep(.0, .3, b.y - b.x)) * .6; froth *= .35 + 1.1 * tfbm(v * 6. + 9., 6.);
  gl_FragColor = vec4(clamp(vec2(hx - h, hy - h) / e * .012 + .5, 0., 1.), h * .25 + .5, froth); }`;
// boils: water welling up in smooth round lenses with a rim. Slope in rg, smoothness in b, the scum line at the rim in a
const BOILS = `${NOISE}
void main() { vec2 p = v * 5. + (vec2(tfbm(v * 10., 10.), tfbm(v * 10. + 5., 10.)) - .5) * .9, i = floor(p), f = fract(p); vec4 r = vec4(0.);
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(x, y), h = h22(mod(i + o, 5.)), d = o + h - f; float R = .22 + .34 * h.x, l = length(d) + 1e-4, q = l / R;
    float rim = exp(-pow((q - 1.) * 5., 2.)), in1 = 1. - smoothstep(.55, 1., q); float a = atan(d.y, d.x), sp = sin(a * 2. + log(l) * 5. + h.y * 6.);
    r.xy += -d / l * rim * sign(q - 1. + .001) * .8 + vec2(-d.y, d.x) / l * in1 * sp * .22; r.z = max(r.z, in1); r.w = max(r.w, rim * (.5 + .5 * sin(a + h.y * 9.)) + in1 * .35 * smoothstep(.75, 1., sp)); }
  gl_FragColor = vec4(r.xy * .4 + .5, r.zw); }`;

// smooth noise: r for breezes, g to stagger the carried patterns, b for long lanes
const SMOOTH = `${NOISE} void main() { gl_FragColor = vec4(tn(v * 8., 8.) * .65 + tn(v * 24. + 5., 24.) * .35, tn(v * 8. + 40., 8.), tn(v * 8. + 90., 8.), 1.); }`;
// each cell is one drop's ring. r: how far out, g: when it falls, ba: which way is out
const RAIN = `${NOISE}
void main() { vec2 p = v * 8., i = floor(p), h = h22(i + 3.), c = .5 + (h - .5) * .3, d = fract(p) - c; float l = length(d);
  gl_FragColor = vec4(min(l / .35, 1.), h21(i + 11.), d / max(l, .001) * .5 + .5); }`;

export function bakeWaves(renderer) {
  const o = { mips: true, aniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()) }, one = (n, frag, opts = o) => bake(renderer, n, n, frag, {}, opts).texture;
  return { wave: one(512, WAVES), boil: one(512, BOILS), smooth: one(256, SMOOTH, { mips: true }), rain: one(512, RAIN, { mips: true }), net: one(512, NOISE + NET) };
}
