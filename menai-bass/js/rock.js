// Schist, close to: the pictures it is made of (drawn once on the graphics chip) and the shader code that lays them on rock of any shape.
// The rock splits along its beds. BED turns the world into the rock's own frame: x along the beds, y across them, z down their slope. Faces that
// cut across the beds show their broken edges, layer on layer; faces along them show a sheet with cracks and torn plates.
import { NOISE, bake } from './air.js';

export const DIP = .30, DOWN = [.86, .51];           // how steeply the beds lean, and which way (x, z): the same all along the strait
const f = v => v.toFixed(5);
export const bedMatrix = ([dx, dz], dip) => { const l = Math.hypot(1, dip); return `mat3(${[-dz, dip * dx / l, dx / l, 0, 1 / l, -dip / l, dx, dip * dz / l, dz / l].map(f)})`; };

// height of: r broken bed edges (beds lie along u), g a sheet's face; b: crust and grain; a: barnacles
const HEIGHT = `${NOISE}
vec2 beds(vec2 p, vec2 n, float s, float gap) { p *= n; float r = floor(p.y), x = p.x + floor(h21(vec2(mod(r, n.y), s)) * 64.) / 64.; vec2 id = vec2(mod(floor(x), n.x), mod(r, n.y)), f = vec2(fract(x), fract(p.y));
  return vec2(h21(id * 1.7 + s), smoothstep(0., gap, f.y) * smoothstep(0., gap * .7, 1. - f.y) * smoothstep(0., gap * .10, min(f.x, 1. - f.x))); }
float t2(vec2 p, vec2 n) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(mod(i, n)), h21(mod(i + vec2(1, 0), n)), f.x), mix(h21(mod(i + vec2(0, 1), n)), h21(mod(i + 1., n)), f.x), f.y); }
void main() { vec2 w = vec2(tfbm(v * 4., 4.), tfbm(v * 4. + 17., 4.)) - .5, w2 = vec2(tfbm(v * 16. + 5., 16.), tfbm(v * 16. + 29., 16.)) - .5;
  vec2 p = v + vec2(w.x * .10, w.y * .07 + w2.y * .008); p.y += .022 * sin(6.28318 * v.x + 2.) + .016 * sin(18.8496 * v.y) + .007 * sin(43.982 * v.y + 1.);   // folds, and beds of uneven thickness
  vec2 A = beds(p, vec2(3., 9.), 1., .10), B = beds(p, vec2(4., 31.), 5., .20), C = beds(p + w2 * .006, vec2(7., 104.), 9., .4);
  float fine = tfbm(v * 40., 40.), e = (.10 + .40 * A.x) * mix(.45, 1., A.y) + (.05 + .24 * B.x) * mix(.3, 1., B.y) + .13 * C.x * C.y + (fine - .5) * .16;
  float t = (tfbm(v * 3. + w * 1.6, 3.) * .72 + tfbm(v * 12. + 7., 12.) * .28) * 13., st = floor(t) + smoothstep(0., .16, fract(t)) * .9 + .1 * fract(t);     // plates torn off, sheet by sheet
  vec3 c = cells(vec2(v.x * 5. + v.y * 5., v.y * 5.) + w * 1.1 + w2 * .16, 5.), k = cells(vec2(v.x * 17., v.y * 17. - v.x * 17.) + w * 3. + w2 * .5, 17.);
  float open = smoothstep(.50, .62, tn(v * 4. + 9., 4.)), hair = smoothstep(.62, .74, tn(v * 7. + 3., 7.)), crack = (1. - smoothstep(.0, .028, c.y - c.x)) * open + (1. - smoothstep(0., .06, k.y - k.x)) * hair * .35;
  vec2 y = v + vec2(0., .10 * w.y + .006 * w2.y + .02 * sin(6.28318 * v.x + 1.)); float grain = (t2(y * vec2(5., 46.), vec2(5., 46.)) - .5) * .8 + (t2(y * vec2(11., 118.) + 3., vec2(11., 118.)) - .5) * .7 + (t2(y * vec2(26., 300.) + 9., vec2(26., 300.)) - .5) * .5;   // the grain of the sheet: mica drawn out in lines
  float g = st / 13. * .92 + (c.z - .5) * .08 * open - crack * .26 + grain * .08 + (fine - .5) * .10 + (tn(v * 170., 170.) - .5) * .03;
  vec3 a = cells(v * 170. + w2 * 6., 170.), b = cells(v * 88. + w2 * 2., 88.); float crust = (1. - smoothstep(.05, .62, a.x)) * (.55 + .45 * a.z) * .7 + tfbm(v * 64., 64.) * .35;
  float barn = smoothstep(.50, .30, b.x) * (.62 + .38 * smoothstep(.34, .16, b.x)) * (1. - .85 * smoothstep(.13, .07, b.x)) * step(.30, b.z);
  gl_FragColor = vec4(clamp(e, 0., 1.), clamp(g, 0., 1.), crust, barn); }`;
// how steeply r (rg here) and g (ba) rise across it
const RISE = `uniform sampler2D t; vec2 at(vec2 o) { return textureLod(t, v + o / 1024., 0.).rg; }
void main() { vec2 x = at(vec2(1., 0.)) - at(vec2(-1., 0.)), y = at(vec2(0., 1.)) - at(vec2(0., -1.)); gl_FragColor = vec4(x.x, y.x, x.y, y.y) * 1.6 + .5; }`;
const SLOPE = f(1024 / 2 / 1.6 * .045);              // from that picture to a slope, for rock whose relief is 45 mm deep on a 1 m tile

export const rockU = { tRock: { value: null }, tRise: { value: null } };
export function rockPictures(renderer) {
  if (!rockU.tRock.value) { const o = { mips: true, aniso: Math.min(4, renderer.capabilities.getMaxAnisotropy()) };
    rockU.tRock.value = bake(renderer, 1024, 1024, HEIGHT, {}, o).texture; rockU.tRise.value = bake(renderer, 1024, 1024, RISE, { t: rockU.tRock }, o).texture; }
  return rockU;
}
// q: a place in the rock's frame. w: how much each of its three faces shows (planes x, y, z). s: repeats a metre
// rockH: x height, y crust, z barnacles. rockN: slope, in the rock's frame. The 2s are for ground and the 1s for the slab underfoot: one plane of bed edges in place of two
export const ROCK = `uniform sampler2D tRock, tRise;
const mat3 BED = ${bedMatrix(DOWN, DIP)};
vec3 rockW(vec3 n) { vec3 w = abs(n); w *= w; w *= w; return w / (w.x + w.y + w.z); }
vec3 rockH(vec3 q, vec3 w, float s) { vec4 a = texture2D(tRock, q.xy * s), b = texture2D(tRock, q.zy * s + .37), c = texture2D(tRock, q.xz * s + .61); return a.rba * w.z + b.rba * w.x + c.gba * w.y; }
vec3 rockN(vec3 q, vec3 w, float s) { vec4 a = texture2D(tRise, q.xy * s) - .5, b = texture2D(tRise, q.zy * s + .37) - .5, c = texture2D(tRise, q.xz * s + .61) - .5; return ${SLOPE} * (vec3(a.x, a.y, 0.) * w.z + vec3(0., b.y, b.x) * w.x + vec3(c.z, 0., c.w) * w.y); }
vec3 rockH2(vec3 q, vec3 w, float s) { vec4 a = texture2D(tRock, vec2((q.z - q.x) * .73, q.y) * s), c = texture2D(tRock, q.xz * s + .61); return a.rba * (1. - w.y) + c.gba * w.y; }
vec3 rockN2(vec3 q, vec3 w, float s) { vec4 a = texture2D(tRise, vec2((q.z - q.x) * .73, q.y) * s) - .5, c = texture2D(tRise, q.xz * s + .61) - .5; return ${SLOPE} * (vec3(-a.x * .73, a.y, a.x * .73) * (1. - w.y) + vec3(c.z, 0., c.w) * w.y); }
vec3 rockH1(vec3 q, vec3 w, float s) { vec4 a = texture2D(tRock, q.xy * s), c = texture2D(tRock, q.xz * s + .61); return a.rba * (1. - w.y) + c.gba * w.y; }
vec3 rockN1(vec3 q, vec3 w, float s) { vec4 a = texture2D(tRise, q.xy * s) - .5, c = texture2D(tRise, q.xz * s + .61) - .5; return ${SLOPE} * (vec3(a.x, a.y, 0.) * (1. - w.y) + vec3(c.z, 0., c.w) * w.y); }`;
