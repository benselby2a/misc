// Winter lying on things: snow where a surface faces the sky, with a broken edge, a rime of frost over the rest, and a glint here and there.
// frosted(material, { snow, frost, above, edge, scale }) works on any material made by dress() or murk(). Call it last.
//   snow 0..1: how thickly it lies; frost 0..1: how white the rest is; above: metres over the water where it starts (the tide and spray keep lower down clear)
//   edge 0..1: how steep a surface still holds snow (.5 is usual; higher holds less); scale: size of the broken patches (1: about half a metre)
//   by: GLSL that thins the snow from place to place (0..1)
import { shared } from './murk.js';

export const winter = { uSnow: { value: 1 } };       // how much of all this there is, everywhere at once
export const FROST = `
uniform float uSnow;
float frH(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float frN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(frH(i), frH(i + vec2(1., 0.)), f.x), mix(frH(i + vec2(0., 1.)), frH(i + 1.), f.x), f.y); }`;
export function frosted(mat, { snow = .8, frost = .15, above = 1.3, edge = .5, scale = 1, by = '1.' } = {}) {
  const first = mat.onBeforeCompile, key = mat.customProgramCacheKey, n = v => (+v).toFixed(4);
  mat.onBeforeCompile = (s, r) => {
    first.call(mat, s, r); s.uniforms.uSnow = winter.uSnow; s.uniforms.uSunCol ||= shared.uSunCol;
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${FROST}\nvoid main() {`)
      .replace('#include <alphatest_fragment>', `float frLie = 0., frGlint = 0.; {
        vec3 fp = vMurkPos, fn = normalize(normalize(vNormal) * mat3(viewMatrix)); float fd = distance(fp, cameraPosition), fine = 1. - smoothstep(12., 70., fd);
        vec2 fq = (fp.xz + fp.y * vec2(.37, .61)) * ${n(1.9 / scale)}; float fz = frN(fq) * .55 + frN(fq * 3.1 + 7.) * .30 + mix(.5, frN(fq * 9.7 + 3.), fine) * .15;
        float high = smoothstep(${n(above)}, ${n(above + .9)}, fp.y + (fz - .5) * 1.1), up = fn.y + (fz - .5) * .75;
        frLie = smoothstep(${n(edge)}, ${n(edge + .22)}, up) * ${n(snow)} * high * uSnow * (${by});
        float rime = ${n(frost)} * uSnow * high * (.45 + .75 * smoothstep(.35, .7, fz)) * (.55 + .45 * max(fn.y, 0.));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60, .655, .72), clamp(rime, 0., 1.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .845, .90) * (.9 + .16 * fz), frLie);
        vec2 gq = fp.xz * 95.; float gp = max(fwidth(gq.x), fwidth(gq.y)); if (fine > 0.) frGlint = step(.988, frH(floor(gq) + floor(dot(normalize(cameraPosition - fp), vec3(37., 11., 23.))))) * (1. - smoothstep(.5, 1.6, gp)) * max(frLie, rime * .5); }
      #include <alphatest_fragment>`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .88, frLie);')
      .replace('#include <opaque_fragment>', 'outgoingLight += uSunCol * frGlint * dot(outgoingLight, vec3(.8));\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => key.call(mat) + ['frost', snow, frost, above, edge, scale, by].join('|');
  mat.needsUpdate = true; return mat;
}
