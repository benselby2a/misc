// Shared by everything drawn that can be under water: the sea's own colour closes over it with depth (shallows.js has the look of it).
// Also: leaves and reeds lit from behind (glow), and a sway in the wind.
import * as THREE from '../lib/three.module.min.js';
import { BED, UNDER, WOBBLE } from './shallows.js';
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
export const shared = {
  uMurk: { value: new THREE.Color(.012, .055, .06) },       // colour of deep water (linear), set by the time of day
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(1, .3, 0).normalize() }, // towards the sun, in world space
  uSunCol: { value: new THREE.Color(1, .8, .6) },
  uSea: { value: new THREE.Vector4(1, 0, 0, 0) },           // how rough, how hard it rains, how glassy, the tide
  tNet: { value: black },                                   // light on the bed, and foam; baked by water.js
};
// Patches a built-in material (Lambert, Standard, Physical). opts.glow 0..1; opts.sway metres at the top of a 1 m plant;
// opts.vertex is GLSL run on `transformed` (declare its uniforms in opts.head and pass them in opts.uniforms)
export function murk(mat, { glow = 0, sway = 0, vertex = '', head = '', uniforms = {} } = {}) {
  const bed = 'uHor' in uniforms;                           // dress() makes the place itself; murk() alone is a lure or tackle, or a fish if it also bends itself
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime; uniform vec4 uSea; varying vec3 vMurkAt; ${WOBBLE} ${head}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${vertex}
      ${sway ? `{ vec3 at = vec3(0.);
        #ifdef USE_INSTANCING
          at = instanceMatrix[3].xyz;
        #endif
        float k = ${sway.toFixed(4)} * max(position.y, 0.) * max(position.y, 0.) / (1. + max(position.y, 0.));
        transformed.x += k * (sin(uTime * 1.1 + at.x * .4 + at.z * .3) + .4 * sin(uTime * 2.7 + at.x + position.y));
        transformed.z += k * .6 * cos(uTime * .9 + at.z * .5); }` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 mp = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          mp = instanceMatrix * mp;
        #endif
        mp = modelMatrix * mp; vMurkAt = mp.xyz;
        if (mp.y < 0.) { mp.xz += wobble(mp.xyz, uTime); gl_Position = projectionMatrix * viewMatrix * mp; } }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uMurk, uSun, uSunCol; uniform vec4 uSea; uniform float uTime; uniform sampler2D tNet; varying vec3 vMurkAt; vec3 vMurkPos; ${UNDER}`)
      .replace('void main() {', 'void main() { vMurkPos = vMurkAt; if (vMurkPos.y < 0.) vMurkPos.xz += ripplesOver(vMurkPos, uTime);')
      .replace('#include <opaque_fragment>', `
      ${glow ? `outgoingLight += diffuseColor.rgb * uSunCol * ${glow.toFixed(3)} * pow(max(dot(normalize(vMurkPos - cameraPosition), uSun), 0.), 3.);` : ''}
      if (vMurkPos.y < .12) outgoingLight = under(outgoingLight, vMurkPos, uTime, ${bed}, ${!bed && !!vertex});
      #include <opaque_fragment>`);
    if (bed) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `${BED}
#include <lights_physical_fragment>`);
  };
  mat.customProgramCacheKey = () => [glow, sway, bed, vertex, head].join('|');
  return mat;
}
