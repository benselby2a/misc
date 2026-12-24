// The sea: puts together its patterns (waterwaves.js), the run of the tide (tidemap.js), what it reflects (mirror.js), its surface
// (watershader.js) ; what is thrown up is spray.js. How it looks over rocks and the bed is shallows.js, by way of murk.js.
import * as THREE from '../lib/three.module.min.js';
import { air, shared } from './air.js';
import { createMirror } from './mirror.js';
import { createTideMap } from './tidemap.js';
import { FRAG, RINGS, VERT } from './watershader.js';
import { bakeWaves } from './waterwaves.js';

export function createWater(renderer, scene, sky) {
  const waves = bakeWaves(renderer), mirror = createMirror(renderer, scene), map = createTideMap(renderer, scene), rings = Array.from({ length: RINGS }, () => new THREE.Vector4()), old = [];
  shared.tNet.value = waves.net;
  const v = value => ({ value }), U = { tWave: v(waves.wave), tBoil: v(waves.boil), tSmooth: v(waves.smooth), tRain: v(waves.rain), tFlow: v(null), tWake: v(null), tRefl: v(null), tSky: sky.texture,
    uTex: v(mirror.matrix), uFoam: v(new THREE.Color()), uPower: v(3), uK: v(1), uRing: v(rings), uRings: v(0), uTime: shared.uTime, uSun: shared.uSun, uSunCol: shared.uSunCol, uMurk: shared.uMurk, uSea: shared.uSea, ...air };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, defines: { TAPS: 4 }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3000, 260, 24, 8).rotateX(-Math.PI / 2).translate(0, 0, 100), mat);
  mesh.layers.set(1); mesh.renderOrder = 10; mesh.frustumCulled = false; scene.add(mesh);
  const ripple = (x, z, k = .5) => { old.unshift([x, z, shared.uTime.value, k]); if (old.length > RINGS) old.length = RINGS; };
  return { mesh, ripple, foam: U.uFoam,
    // k: the time of day, from sky.js. k.rain and k.calm (0..1) may be left out
    // the weather moving on, between one sky and the next
    weather(rain, calm) { const s = shared.uSea.value; s.set((.55 + .45 * Math.abs(s.w)) * (1 - .72 * calm) * (1 + .35 * rain), rain, calm, s.w); },
    set(k, tide) {
      const rain = k.rain || 0, calm = k.calm || 0; U.uPower.value = k.power; U.uFoam.value.copy(k.foam);
      shared.uSea.value.set((.55 + .45 * Math.abs(tide)) * (1 - .72 * calm) * (1 + .35 * rain), rain, calm, tide); if (map.tide !== tide) map.set(tide);
    },
    // call after rock or your ledge has moved: finds again where the water meets it
    measure: map.measure,
    quality(n) { mirror.scale = [.3, .42, .6][n]; mat.defines.TAPS = [3, 4, 5][n]; mat.needsUpdate = true; },
    update(camera) {
      const now = shared.uTime.value; while (old.length && now - old[old.length - 1][2] > 9) old.pop();
      old.forEach((r, i) => rings[i].fromArray(r)); U.uRings.value = old.length; map.ready(); U.tFlow.value = map.flow; U.tWake.value = map.wake;
      mirror.reflect(camera); U.tRefl.value = mirror.texture; U.uK.value = mirror.k;
    } };
}
