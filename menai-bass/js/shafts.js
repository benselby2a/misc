// Mist lying on the water in drifting banks, and soft beams of low sun coming through it past the trees and under the bridge. Two draw calls.
import * as THREE from '../lib/three.module.min.js';
import { air, AIR, shared } from './air.js';

const OUT = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
// where banks lie: rows across open water, clear of the island, the rocks and the bridge's towers, so that nothing cuts through them. Furthest first
const ROWS = [133, 117, 100, 84, 67, 51], LONG = 430, OUTWARD = 26, WIDE = 21;      // how far off the fan of beams is drawn, and how far it reaches

export function createShafts(scene, noise) {
  const pos = [], row = [], idx = []; ROWS.forEach((z, i) => { const b = i * 4; for (const [x, y] of [[-LONG, 0], [LONG, 0], [LONG, 1], [-LONG, 1]]) { pos.push(x, y, z); row.push(i); } idx.push(b, b + 2, b + 1, b, b + 3, b + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('row', new THREE.BufferAttribute(new Float32Array(row), 1)); g.setIndex(idx);
  const m = { tNoise: { value: noise }, uTime: shared.uTime, uSun: shared.uSun, uThick: { value: 0 }, uHigh: { value: 5 }, ...air };
  const banks = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: m,
    vertexShader: 'attribute float row; uniform float uHigh; varying vec3 P; varying vec2 q; void main() { P = position * vec3(1., uHigh, 1.); q = vec2(row, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }',
    fragmentShader: `varying vec3 P; varying vec2 q; uniform sampler2D tNoise; uniform float uTime, uThick; uniform vec3 uSun; ${AIR}
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return textureLod(tNoise, (i + f + .5) / 256., 0.).r; }
      void main() { float x = P.x + uTime * (.55 + .13 * q.x) + q.x * 71., big = n(vec2(x * .017, q.x * 3.7 + uTime * .006)), top = .30 + .70 * big;       // each bank has its own height along its length
        float wisp = n(vec2(x * .055 - P.y * .10, P.y * .22 + q.x * 5. - uTime * .02)) * .6 + n(vec2(x * .13 + P.y * .2, P.y * .5 + q.x * 9. - uTime * .03)) * .4;
        float h = q.y / top + (wisp - .5) * .55, a = (1. - smoothstep(.12, 1., h)) * smoothstep(.22, .62, big * .75 + wisp * .35) * smoothstep(0., .05, q.y) * (1. - smoothstep(.75, 1., q.y));
        a *= smoothstep(${LONG}., ${LONG - 160}., abs(P.x)) * smoothstep(14., 40., distance(P, cameraPosition)) * uThick; if (a < .004) discard;
        vec3 d = normalize(P - cameraPosition); float s = max(dot(d, uSun), 0.);
        gl_FragColor = vec4(skyBase(normalize(vec3(d.x, .035 + q.y * .12, d.z)), uSun) * (1.03 + .16 * q.y) + uGlow * pow(s, 5.) * .10, a);${OUT}` }));
  banks.frustumCulled = false; banks.renderOrder = 7; scene.add(banks);

  // beams: a fan spreading from the sun, drawn a little way in front of you, so that it lies over the bridge and the far trees but goes behind what is near
  const u = { tNoise: { value: noise }, uTime: shared.uTime, uSun: shared.uSun, uSunCol: shared.uSunCol, uShaft: { value: 0 } };
  const beams = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `uniform vec3 uSun; varying vec2 q; varying float high;
      void main() { vec3 a = normalize(cross(vec3(0., 1., 0.), uSun)), b = cross(uSun, a), P = cameraPosition + uSun * ${OUTWARD.toFixed(1)} + (a * position.x + b * position.y) * ${WIDE.toFixed(1)}; q = position.xy; high = P.y; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }`,
    fragmentShader: `varying vec2 q; varying float high; uniform sampler2D tNoise; uniform vec3 uSunCol; uniform float uTime, uShaft;
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return textureLod(tNoise, (i + f + .5) / 256., 0.).r; }
      void main() { float r = length(q); if (r > 1.) discard; vec2 a = q / max(r, .001);            // the same along each line out from the sun
        float s = n(a * 3.4 + 20. + uTime * .013) * .55 + n(a * 9. + 50. - uTime * .021) * .45, ray = smoothstep(.28, .86, s);
        float k = uShaft * ray * smoothstep(.04, .26, r) * (1. - r) * (1. - r) * smoothstep(.1, 2.2, high) * 2.4;
        gl_FragColor = vec4(uSunCol * k, 1.);${OUT}` }));
  beams.frustumCulled = false; beams.renderOrder = 14; beams.layers.set(1); scene.add(beams); let mist = 0, shaft = 0;
  return {
    set(k) { mist = Math.min(k.mist[0] * 42, .72); shaft = k.shaft * .06; m.uHigh.value = 1.6 + k.mist[1] * 1.5; beams.visible = shaft > 0; banks.visible = mist > .05; },
    weather(now) { m.uThick.value = mist * now.mist; u.uShaft.value = shaft * Math.max(0, now.sun * 1.4 - .4); },
  };
}
