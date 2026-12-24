// What everything in the scene shares: the colour of the sky low down, haze and mist, the baking of textures on the
// graphics chip, a mesh builder, and noise. dress() is murk() plus haze that takes the colour of the sky behind it.
import * as THREE from '../lib/three.module.min.js';
import { murk, shared } from './murk.js';

export const air = {
  uHor: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uTop: { value: new THREE.Color() },
  uGlow: { value: new THREE.Color() },               // the glow round the sun
  uHaze: { value: .0006 },                           // how much a metre of air hides
  uMist: { value: new THREE.Vector4(0, 1.5, 0, 0) }, // mist lying on the water: thickness, height, how far it has drifted, how patchy
};
export const AIR = `
uniform vec3 uHor, uMid, uTop, uGlow; uniform float uHaze; uniform vec4 uMist;
vec3 skyBase(vec3 d, vec3 sun) {
  float y = max(d.y, 0.), s = max(dot(d, sun), 0.);
  float g = dot(normalize(d.xz + 1e-4), normalize(sun.xz)) * .5 + .5;
  vec3 c = mix(mix(mix(uHor, uMid, .72) * 1.18, uHor, g * g * g * g), uMid, 1. - exp(-y * 5.));      // warm under the sun, cooler round the back
  c = mix(c, uTop, 1. - exp(-y * y * 3.4));
  return c * mix(.66, 1.1, mix(1., g, exp(-y * 2.5))) + uGlow * pow(s, 9.) * .5 * exp(-y * 2.4);
}
vec3 hazed(vec3 col, vec3 p, vec3 eye, vec3 sun) {
  vec3 v = p - eye; float l = length(v), dy = v.y; vec3 d = v / l;
  float e0 = exp(-max(eye.y, 0.) / uMist.y), m = abs(dy) > .02 ? uMist.y * (e0 - exp(-max(p.y, 0.) / uMist.y)) * l / dy : e0 * l;
  m *= 1. + uMist.w / (1. + l * l * 2e-5) * (.62 * sin(p.x * .021 + uMist.z + 1.6 * sin(p.z * .017 - uMist.z * .6)) + .38 * sin(p.x * .055 - uMist.z * 1.7 + p.y * .2));
  float k = 1. - exp(-(l * uHaze + max(m, 0.) * uMist.x));
  return mix(col, skyBase(normalize(vec3(d.x, max(d.y, .035), d.z)), sun), k);
}`;
export const NOISE = `
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float tn(vec2 p, float n) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h21(mod(i, n)), h21(mod(i + vec2(1, 0), n)), f.x), mix(h21(mod(i + vec2(0, 1), n)), h21(mod(i + 1., n)), f.x), f.y); }
float tfbm(vec2 p, float n) { float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * tn(p, n); p *= 2.; n *= 2.; a *= .5; } return s; }
vec3 cells(vec2 p, float n) { vec2 i = floor(p), f = fract(p); vec3 r = vec3(9., 9., 0.);   // nearest, second nearest, which
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(x, y), h = h22(mod(i + o, n)); float d = length(o + h - f);
    if (d < r.x) r = vec3(d, r.x, h.x); else if (d < r.y) r.y = d; } return r; }`;

// draws a fragment shader once into a texture. `v` runs 0..1 over it
export function bake(renderer, w, h, frag, uniforms = {}, opts = {}) {
  const rt = opts.target || new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: !!opts.mips, wrapS: THREE.RepeatWrapping,
    wrapT: opts.wrapT || THREE.RepeatWrapping, minFilter: opts.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, type: opts.type || THREE.UnsignedByteType });
  if (opts.aniso) rt.texture.anisotropy = opts.aniso;
  const mat = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v;' + frag });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const old = renderer.getRenderTarget(), need = renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate = false;
  renderer.setRenderTarget(rt); renderer.render(quad, new THREE.Camera()); renderer.setRenderTarget(old);
  renderer.shadowMap.needsUpdate = need;
  mat.dispose(); quad.geometry.dispose();
  return rt;
}

// murk() and haze. o.surf: GLSL once the colour is known (diffuseColor, vMurkPos, wn = world normal); o.rough; o.bump (normal);
// o.alpha; o.last (outgoingLight); o.soft: leaves keep the normal they were given, whichever side you see
export function dress(mat, o = {}) {
  // leaves with soft edges must not leave holes in the picture that the page behind shows through
  if (mat.alphaToCoverage) Object.assign(mat, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  murk(mat, { ...o, uniforms: { ...o.uniforms, ...air } });
  const first = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    first(s, r);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${AIR}\n${o.fragHead || ''}`);
    if (o.surf) f = f.replace('#include <color_fragment>', `#include <color_fragment>\nvec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix);\n${o.surf}`);
    if (o.rough) f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough}`);
    if (o.soft) f = f.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; float faceDirection = 1.;');
    if (o.bump) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.bump}`);
    if (o.alpha) f = f.replace('#include <alphatest_fragment>', `${o.alpha}\n#include <alphatest_fragment>`);
    if (o.last) f = f.replace('#include <opaque_fragment>', `${o.last}\n#include <opaque_fragment>`);
    s.fragmentShader = f.replace('#include <fog_fragment>', '')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = hazed(clamp(gl_FragColor.rgb, 0., 60.), vMurkPos, cameraPosition, uSun);\n#include <tonemapping_fragment>');
    s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', '');
  };
  const key = mat.customProgramCacheKey;
  mat.customProgramCacheKey = () => key() + [o.surf, o.rough, o.bump, o.alpha, o.last, o.soft, o.fragHead].join('|');
  return mat;
}

// collects shapes into one mesh
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();
export class Shape {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, u = 0, w = 0, c = [1, 1, 1]) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, w); this.c.push(c[0], c[1], c[2]); return this.count - 1; }
  // four corners, anticlockwise seen from outside
  quad(a, b, c, d, col, uv = [0, 0, 1, 1], n) {
    if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); }
    const k = this.v(...a, ...n, uv[0], uv[1], col); this.v(...b, ...n, uv[2], uv[1], col); this.v(...c, ...n, uv[2], uv[3], col); this.v(...d, ...n, uv[0], uv[3], col);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // a box between two corners, its top scaled about its middle by (tx, tz)
  box(x0, y0, z0, x1, y1, z1, col, tx = 1, tz = 1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = cx + (x0 - cx) * tx, b = cx + (x1 - cx) * tx, c = cz + (z0 - cz) * tz, d = cz + (z1 - cz) * tz;
    this.quad([x0, y0, z1], [x1, y0, z1], [b, y1, d], [a, y1, d], col); this.quad([x1, y0, z0], [x0, y0, z0], [a, y1, c], [b, y1, c], col);
    this.quad([x1, y0, z1], [x1, y0, z0], [b, y1, c], [b, y1, d], col); this.quad([x0, y0, z0], [x0, y0, z1], [a, y1, d], [a, y1, c], col);
    this.quad([a, y1, d], [b, y1, d], [b, y1, c], [a, y1, c], col); this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
  }
  // a pipe through points [x, y, z, radius]
  tube(pts, sides, col, uv = [0, 0, 1, 1]) {
    const base = this.count, up = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let run = 0;
    pts.forEach((p, k) => {
      const q = pts[Math.min(k + 1, pts.length - 1)], o = pts[Math.max(k - 1, 0)]; up.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
      a.set(Math.abs(up.x) > .8 ? 0 : 1, 0, Math.abs(up.x) > .8 ? 1 : 0).cross(up).normalize(); b.crossVectors(up, a);
      if (k) run += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1], p[2] - pts[k - 1][2]);
      for (let s = 0; s <= sides; s++) { const t = s / sides * Math.PI * 2, c = Math.cos(t), d = Math.sin(t), nx = a.x * c + b.x * d, ny = a.y * c + b.y * d, nz = a.z * c + b.z * d;
        this.v(p[0] + nx * p[3], p[1] + ny * p[3], p[2] + nz * p[3], nx, ny, nz, uv[0] + (uv[2] - uv[0]) * s / sides, uv[1] + (uv[3] - uv[1]) * (.5 + .5 * Math.cos(run * 1.3)), typeof col === 'function' ? col(p) : col); }
      if (k) for (let s = 0; s < sides; s++) { const i = base + (k - 1) * (sides + 1) + s, j = i + sides + 1; this.i.push(i, i + 1, j, i + 1, j + 1, j); }
    });
  }
  add(geo, matrix = new THREE.Matrix4(), col = [1, 1, 1]) {
    const base = this.count, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv; _m3.getNormalMatrix(matrix);
    for (let k = 0; k < P.count; k++) { _v.fromBufferAttribute(P, k).applyMatrix4(matrix); _n.fromBufferAttribute(N, k).applyMatrix3(_m3).normalize();
      this.v(_v.x, _v.y, _v.z, _n.x, _n.y, _n.z, U ? U.getX(k) : 0, U ? U.getY(k) : 0, col); }
    if (geo.index) for (const k of geo.index.array) this.i.push(base + k); else for (let k = 0; k < P.count; k++) this.i.push(base + k);
  }
  build(smoothed) {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3));
    g.setIndex(this.count > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    if (smoothed) g.computeVertexNormals(); return g;
  }
}

const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y = 0, z = 0) {       // 0..1
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z), m = (p, q, t) => p + (q - p) * t;
  const f = k => m(m(hash(X, Y, Z + k), hash(X + 1, Y, Z + k), a), m(hash(X, Y + 1, Z + k), hash(X + 1, Y + 1, Z + k), a), b);
  return m(f(0), f(1), c);
}
export function fbm(x, y, z, n = 4) { let s = 0, a = .5, t = 0; for (let k = 0; k < n; k++) { s += a * noise(x, y, z); t += a; x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s / t; }
export { shared };
