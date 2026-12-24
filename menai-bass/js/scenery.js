// Puts the whole place together, and is all the rest of the game sees of it.
import * as THREE from '../lib/three.module.min.js';
import { air, shared } from './air.js';
import { createSky } from './sky.js';
import { createWater } from './water.js';
import { createTerrain } from './terrain.js';
import { createTrees } from './trees.js';
import { createProps } from './props.js';
import { createPlants } from './plants.js';
import { createBridge } from './bridge.js';
import { createIsland } from './island.js';
import { createGrass } from './grass.js';
import { TIDE } from './strait.js';
import { createSpray } from './spray.js';
import { drift } from './weather.js';
import { createSnowfall } from './snowfall.js';
import { createShafts } from './shafts.js';
import { snow } from './snow.js';

export { WEATHERS } from './weather.js';

export function buildScenery({ renderer, scene, camera, quality = 1 }) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  camera.far = Math.max(camera.far, 3400); camera.layers.enable(1); camera.updateProjectionMatrix();
  scene.fog = new THREE.FogExp2(0xffffff, .001);
  const sun = new THREE.DirectionalLight(0xffffff, 3), sky = createSky(renderer, scene), hemi = new THREE.HemisphereLight(); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .2;
  Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 60, bottom: -60, near: 10, far: 420 });
  const water = createWater(renderer, scene, sky), spray = createSpray(scene, water.foam), parts = [];
  createTerrain(renderer, scene); parts.push(createTrees(renderer, scene), createProps(renderer, scene), createPlants(renderer, scene), createBridge(renderer, scene), createIsland(renderer, scene), createGrass(scene, quality), createSnowfall(scene, sky.noise), createShafts(scene, sky.noise)); snow(scene);
  let time = 'dawn', weather = 'fair', phase = .25, age = 0, told = 0, look = null, k = null, q = quality; const now = {};
  const api = {
    sun,
    // a weather is one of WEATHERS whose times include this one. at: 0..1, where in its slow round the weather starts
    setTime(t, w = 'fair', at = .25) {
      time = t; weather = w; phase = at; age = 0; told = 0; look = sky.set(t, q, w); drift(look, w, 0, at, now); k = { ...look, rain: now.rain, snow: now.snow, calm: now.calm, snows: look.snow > 0 }; water.set(k, TIDE[t]); renderer.toneMappingExposure = k.exposure;
      sun.color.copy(k.sunCol); sun.intensity = k.power; hemi.color.copy(k.hemi[0]); hemi.groundColor.copy(k.hemi[1]); hemi.intensity = k.hemiPower;
      sun.target.position.set(-8, 0, 14); sun.position.copy(sun.target.position).addScaledVector(k.sun, 210); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
      scene.fog.color.copy(k.hor).lerp(k.mid, .3); scene.fog.density = Math.sqrt(k.haze) * .08; for (const p of parts) p.set?.(k, TIDE[t], t); renderer.shadowMap.needsUpdate = true; api.drift(0);
    },
    // the weather moves on a little: numbers only, nothing is drawn again
    drift(dt) {
      drift(look, weather, age += dt, phase, now); sun.intensity = k.power * now.sun; shared.uSunCol.value.copy(k.sunCol).multiplyScalar(Math.min(now.sun, 1.1) * now.glint); hemi.intensity = k.hemiPower * (.92 + .08 * now.sun);
      air.uHaze.value = k.haze * now.haze; air.uMist.value.x = k.mist[0] * now.mist; air.uMist.value.z += dt * .035;
      if ((told -= dt) <= 0) { told = .4; water.weather?.(now.rain, now.calm); } for (const p of parts) p.weather?.(now);
    },
    setQuality(n) { const was = q; q = n; water.quality(n); for (const p of parts) p.quality?.(n); if (was !== n && k) { const a = age; api.setTime(time, weather, phase); age = a; } },
    refreshShadows() { renderer.shadowMap.needsUpdate = true; water.measure(); },       // call after moving something large that stands still, such as your ledge
    ripple: water.ripple, splash(x, z, k = .5, way) { water.ripple(x, z, .5 + k * .5); if (k > .35) water.ripple(x + .1, z, k * .6); spray.splash(x, z, k, way); }, drip: spray.drip,
    update(dt, t) { shared.uTime.value = t; api.drift(dt); for (const p of parts) p.update?.(dt, t, camera); spray.update(); water.update(camera); },
  };
  api.setQuality(q); api.setTime('dawn');
  return api;
}
