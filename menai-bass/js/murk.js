// Shared by everything drawn that can be under water: the sea's own colour closes over it with depth.
// Also: leaves and reeds lit from behind (glow), and a sway in the wind.
import * as THREE from '../lib/three.module.min.js';
export const shared = {
  uMurk: { value: new THREE.Color(.012, .055, .06) },       // colour of deep water (linear), set by the time of day
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(1, .3, 0).normalize() }, // towards the sun, in world space
  uSunCol: { value: new THREE.Color(1, .8, .6) },
};
// Patches a built-in material (Lambert, Standard, Physical). opts.glow 0..1; opts.sway metres at the top of a 1 m plant;
// opts.vertex is GLSL run on `transformed` (declare its uniforms in opts.head and pass them in opts.uniforms)
export function murk(mat, { glow = 0, sway = 0, vertex = '', head = '', uniforms = {} } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime; varying vec3 vMurkPos; ${head}`)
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
        vMurkPos = (modelMatrix * mp).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uMurk, uSun, uSunCol; varying vec3 vMurkPos;`)
      .replace('#include <opaque_fragment>', `
      ${glow ? `outgoingLight += diffuseColor.rgb * uSunCol * ${glow.toFixed(3)} * pow(max(dot(normalize(vMurkPos - cameraPosition), uSun), 0.), 3.);` : ''}
      if (vMurkPos.y < 0.) outgoingLight = mix(uMurk, outgoingLight * vec3(.75, .92, .88), exp(vMurkPos.y * vec3(1.5, .75, .85)));
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => [glow, sway, vertex, head].join('|');
  return mat;
}
