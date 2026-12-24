// Water thrown about: the crown a fish or lure throws up, drops that stretch as they fly, hanging mist, and the froth left behind.
import * as THREE from '../lib/three.module.min.js';
import { shared } from './murk.js';

const DROPS = 420, POOL = 5;
const HEAD = `uniform float uTime; uniform vec3 uFoam, uSunCol; uniform vec3 uSun;
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
float fb(vec2 p) { return n2(p) * .5 + n2(p * 2.1 + 3.) * .3 + n2(p * 4.3 + 7.) * .2; }`;
const TAIL = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

export function createSpray(scene, foam) {
  const U = { uTime: shared.uTime, uSun: shared.uSun, uSunCol: shared.uSunCol, uFoam: foam }, rnd = Math.random;
  const show = (m, order) => { m.frustumCulled = false; m.layers.set(1); m.renderOrder = order; m.visible = false; scene.add(m); return m; };

  // drops and mist: quads that turn to face you, stretched along the way they are going
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), at = new Float32Array(DROPS * 4), vel = new Float32Array(DROPS * 4); let next = 0, until = -1;
  at.fill(-99); const aAt = new THREE.InstancedBufferAttribute(at, 4), aVel = new THREE.InstancedBufferAttribute(vel, 4); g.setAttribute('at', aAt); g.setAttribute('vel', aVel); g.instanceCount = DROPS;
  const drops = show(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `attribute vec4 at, vel; uniform float uTime; varying vec2 q; varying float a, soft, seed;
      void main() { float t = uTime - at.w, size = abs(vel.w); soft = step(vel.w, 0.); q = position.xy * 2.; seed = fract(at.x * 7.3 + at.z * 3.1 + vel.x);
        float k = mix(.35, 2.6, soft), g = mix(9.8, .5, soft); vec3 u = vel.xyz, p = at.xyz + u * (1. - exp(-k * t)) / k; p.y -= .5 * g * t * t; vec3 v = u * exp(-k * t); v.y -= g * t;
        float life = mix(2.4, 1.5, soft); a = step(0., t) * step(t, life) * mix(step(-.02, p.y), smoothstep(0., .1, t) * (1. - t / life), soft);
        vec4 e = viewMatrix * vec4(p, 1.); vec2 w = (viewMatrix * vec4(v, 0.)).xy; float sp = length(w); vec2 d = sp > .01 ? w / sp : vec2(0., 1.);
        float len = mix(size * (1. + min(sp * .55, 4.)), size * (1. + t * 1.6), soft), wide = mix(size, len, soft); wide = max(wide, -e.z * .0011);
        e.xy += d * position.y * len + vec2(-d.y, d.x) * position.x * wide; gl_Position = a > 0. ? projectionMatrix * e : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `${HEAD} varying vec2 q; varying float a, soft, seed;
      void main() { float r = length(q); if (r > 1.) discard; vec3 c; float k;
        if (soft > .5) { k = (1. - r) * (1. - r) * smoothstep(.25, .75, fb(q * 2.2 + seed * 40.)) * .34; c = uFoam * 1.05; }
        else { float edge = smoothstep(.35, 1., r), spark = smoothstep(.45, 0., length(q - vec2(-.25, .4))); k = .28 + .4 * edge + spark; c = uFoam * (.55 + .5 * (q.y * .5 + .5)) + uSunCol * spark * .5; k *= 1. - smoothstep(.8, 1., r); }
        gl_FragColor = vec4(c, clamp(k, 0., 1.) * a); ${TAIL} }` })), 13);
  function drop(x, y, z, vx, vy, vz, size, late = 0) { const j = next++ % DROPS * 4; at[j] = x; at[j + 1] = y; at[j + 2] = z; at[j + 3] = shared.uTime.value + late; vel[j] = vx; vel[j + 1] = vy; vel[j + 2] = vz; vel[j + 3] = size; }

  // the crown: a thin torn sheet of water, standing up and falling back
  const cup = new THREE.CylinderGeometry(1, 1, 1, 40, 10, true).translate(0, .5, 0), flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const crowns = Array.from({ length: POOL }, () => show(new THREE.Mesh(cup, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uB: { value: new THREE.Vector3(-99, .5, 0) } },
    vertexShader: `${HEAD} uniform vec3 uB; varying vec2 q; varying float t;
      void main() { t = (uTime - uB.x) / (.34 + .4 * uB.y); float y = position.y, an = atan(position.z, position.x), rag = .45 + .9 * n2(vec2(an * 2.2 + uB.z, uB.z)) + .25 * n2(vec2(an * 7. + uB.z, 3.));
        q = vec2(an, y); float up = sin(clamp(t, 0., 1.) * 3.14159) * rag * uB.y * .85, r = uB.y * (.16 + .55 * sqrt(clamp(t, 0., 1.))) * (1. + y * y * .55 * (1. - t * .3));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * r, y * up, position.z * r, 1.); }`,
    fragmentShader: `${HEAD} uniform vec3 uB; varying vec2 q; varying float t;
      void main() { if (t < 0. || t > 1.) discard; float n = fb(vec2(q.x * 5. + uB.z, q.y * 2.6 - t * 1.5)), tear = smoothstep(q.y * .75 + t * .25, q.y * .75 + t * .25 + .22, n + .12);
        float k = tear * (.35 + .5 * smoothstep(.45, .8, n) + .3 * q.y) * (1. - smoothstep(.65, 1., t)); gl_FragColor = vec4(uFoam * (.55 + .7 * n) + uSunCol * .10 * n, clamp(k, 0., .85)); ${TAIL} }` })), 12));
  // the froth and bubbles it leaves lying on the water
  const froth = Array.from({ length: POOL }, () => show(new THREE.Mesh(flat, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uB: { value: new THREE.Vector3(-99, .5, 0) } },
    vertexShader: 'varying vec2 q; void main() { q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `${HEAD} uniform vec3 uB; varying vec2 q;
      void main() { float t = (uTime - uB.x) / (1.6 + 2.4 * uB.y); if (t > 1.) discard; vec2 w = q + (vec2(n2(q * 3. + uB.z), n2(q * 3. + uB.z + 9.)) - .5) * .5; float r = length(w), open = sqrt(t);
        float ring = exp(-pow((r - .25 - .5 * open) * 4.5, 2.)), n = fb(q * 5. + uB.z), fine = fb(q * uB.y * 46. + uB.z * 3.), thin = abs(fine - .5) * 2., lace = smoothstep(.30 + t * .4, .75 + t * .3, n * .75 + (1. - thin) * .45 + ring * .12) * (.35 + .65 * smoothstep(.55, .0, thin));
        gl_FragColor = vec4(uFoam * (.7 + .4 * n), lace * (ring + .35 * (1. - smoothstep(.2, .9, r))) * (1. - t) * (1. - smoothstep(.8, 1., length(q))) * .8); ${TAIL} }` })), 11));
  let turn = 0;

  return {
    // k: 0 a lure dropping in, 1 a big bass coming down. way: the heading it was thrown along, if any
    splash(x, z, k = .5, way = null) {
      const t = shared.uTime.value, i = turn++ % POOL, size = .18 + k * .66, n = Math.round(14 + k * 120), s = rnd() * 50; until = Math.max(until, t + 4.2);
      for (const m of [crowns[i], froth[i]]) { m.position.set(x, .015, z); m.material.uniforms.uB.value.set(t, size, s); m.visible = true; } froth[i].scale.setScalar(size * 1.5); crowns[i].visible = froth[i].visible = k > .1;
      for (let j = 0; j < n; j++) {
        const a = way === null ? rnd() * 6.283 : way + (rnd() - .5) * 2.4, r = rnd(), out = (.3 + 1.2 * r) * (.5 + k * 1.5), v = (1.1 + 1.9 * rnd() * (1.15 - r * .6)) * (.75 + k * 1.35), rim = size * .22;
        drop(x + Math.cos(a) * rim, .02, z + Math.sin(a) * rim, Math.cos(a) * out, v, Math.sin(a) * out, (.005 + .017 * rnd() ** 3) * (1 + k), rnd() * .09);
      }
      for (let j = 0; j < Math.round(k * 7 - .8); j++) { const a = rnd() * 6.283; drop(x + Math.cos(a) * size * .3, .08 + rnd() * .2, z + Math.sin(a) * size * .3, Math.cos(a) * .7, .8 + rnd() * k, Math.sin(a) * .7, -(.25 + k * .55), rnd() * .1); }
      aAt.needsUpdate = aVel.needsUpdate = true;
    },
    // water running off something held above the surface: a few drops from about there
    drip(x, y, z, n = 1, wide = .1) { until = Math.max(until, shared.uTime.value + 2.6); for (; n > 0; n--) drop(x + (rnd() - .5) * wide, y, z + (rnd() - .5) * wide, (rnd() - .5) * .3, -.2, (rnd() - .5) * .3, .004 + rnd() * .006, rnd() * .06); aAt.needsUpdate = aVel.needsUpdate = true; },
    update() {
      const t = shared.uTime.value; drops.visible = t < until;
      for (const m of crowns) if (m.visible && t - m.material.uniforms.uB.value.x > 1.2) m.visible = false; for (const m of froth) if (m.visible && t - m.material.uniforms.uB.value.x > 5) m.visible = false;
    },
  };
}
