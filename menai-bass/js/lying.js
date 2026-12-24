// Snow settled on rock, where the beds and hollows decide where it stays, and on the moored boats, where it has to travel with them.
// Everything else uses frosted() from frost.js; the white here is the same. Never below the high water mark.
import { winter } from './frost.js';
import { rockPictures, rockU } from './rock.js';

export const HIGH = .90;                                          // metres: nothing white below this
// lie: 0 bare .. 1 deep, from how much settles here (want, about 0..1), with drifts, hollows and thin places from the rock's own picture
export const SNOW = `uniform float uSnow;
const vec3 SNOWY = vec3(.80, .845, .90);
float lying(float want, float drift, float fine) { float d = want * uSnow + (drift - .5) * .9 + (fine - .5) * .45; return smoothstep(.46, .60, d) * .86 + smoothstep(.34, .50, d) * .14; }`;
// on something that moves, by its own shape. from: lowest height on it
export function snowy(renderer, mat, { want = .86, from = .10 } = {}) {
  const first = mat.onBeforeCompile, key = mat.customProgramCacheKey; rockPictures(renderer);
  mat.onBeforeCompile = (s, r) => { first(s, r); s.uniforms.tSnow = rockU.tRock; s.uniforms.uSnow = winter.uSnow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLie;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLie = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLie; uniform sampler2D tSnow; float lie; ${SNOW}`)
      .replace('#include <alphatest_fragment>', `{ vec3 sn = normalize(vNormal * mat3(viewMatrix)) * (gl_FrontFacing ? 1. : -1.); vec2 g = vLie.xz + vLie.y * .37; vec4 d1 = texture2D(tSnow, g * .16 + .3), d2 = texture2D(tSnow, g * .85);
        lie = lying(${want.toFixed(3)} * smoothstep(.35, .75, sn.y + (d2.b - .5) * .10), d1.g, d2.b) * smoothstep(${from.toFixed(3)}, ${(from + .1).toFixed(3)}, vLie.y); diffuseColor.rgb = mix(diffuseColor.rgb, SNOWY * (.90 + .16 * d2.b), lie); }
      #include <alphatest_fragment>`)
      .replace('#include <metalnessmap_fragment>', 'roughnessFactor = mix(roughnessFactor, .86, lie);\n#include <metalnessmap_fragment>'); };
  mat.customProgramCacheKey = () => `${key.call(mat)}|snowy ${want} ${from}`;
  return mat;
}
