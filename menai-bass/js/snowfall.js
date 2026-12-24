// Falling snow: flakes drifting down round you and further off, and pale veils of it trailing across the hills. Each is one draw call and works itself out on the graphics chip.
import * as THREE from '../lib/three.module.min.js';
import { air, AIR, shared } from './air.js';
import { mulberry } from './strait.js';

const MOST = 3000, FAR = 395, HIGH = 210;
const OUT = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;

export function createSnowfall(scene, noise) {
  const r = mulberry(77), g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(MOST * 4).map(() => r()); let count = 450;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
  // each flake falls round and round in a box carried along in front of you: most in a small box, the rest in a large one behind it
  const u = { uTime: shared.uTime, uSun: shared.uSun, uSnow: { value: 0 }, uPx: { value: .002 }, uMid2: { value: new THREE.Vector3() }, ...air };
  const near = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `attribute vec4 seed; uniform float uTime, uSnow, uPx; uniform vec3 uMid2, uSun; varying vec2 q; varying vec4 col; ${AIR}
      void main() { float big = .6 + .8 * seed.w * seed.w, f = fract(seed.w * 7.13), wide = step(.55, fract(seed.w * 31.7)); vec3 B = mix(vec3(9., 6., 9.), vec3(38., 13., 38.), wide), mid = uMid2 + (uMid2 - cameraPosition) * wide * 2.; mid.y = uMid2.y + wide * 3.;
        vec3 v = vec3(.55 + .35 * sin(uTime * .21), -1.05 * (.75 + .4 * seed.w), .22), way = vec3(sin(uTime * (.9 + seed.x) + seed.y * 40.), 0., cos(uTime * (.7 + seed.z) + seed.x * 40.)) * .16;
        vec3 p = mod(seed.xyz * B + v * uTime + way - mid, B) - B * .5, at = p + mid; float D = distance(at, cameraPosition), size = .0068 * big, w = max(size, uPx * D * .85);
        vec3 e = abs(p) / (B * .5), look = normalize(at - cameraPosition); float edge = 1. - smoothstep(.7, 1., max(e.x, max(e.y, e.z)));
        vec3 light = skyBase(normalize(vec3(look.x, .30, look.z)), uSun); float s = max(dot(look, uSun), 0.);                 // lit by the whole sky, and a little by the sun through them
        col = vec4(light * 1.45 + uGlow * pow(s, 6.) * .12, edge * min(1., size / w * 1.9) * smoothstep(.5, 1.4, D) * smoothstep(.0, .25, at.y) * step(f, uSnow) * .85);
        q = vec2(position.x, position.y * 2. - 1.); vec4 E = viewMatrix * vec4(at, 1.); E.xy += q * w * vec2(1., 1.12) * 1.5; gl_Position = col.a > .004 ? projectionMatrix * E : vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying vec2 q; varying vec4 col; void main() { float r = dot(q, q); gl_FragColor = vec4(col.rgb, col.a * smoothstep(1., .15, r));${OUT}` }));
  near.frustumCulled = false; near.renderOrder = 15; near.layers.set(1); near.visible = false; scene.add(near);

  const N = 48, c = new THREE.BufferGeometry(), pos = [], idx = []; for (let i = 0; i <= N; i++) { const a = (i / N - .5) * 4.2; for (const y of [-4, HIGH]) pos.push(Math.sin(a) * FAR, y, Math.cos(a) * FAR); if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  c.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); c.setIndex(idx);
  const f = { tNoise: { value: noise }, uTime: shared.uTime, uSun: shared.uSun, uThick: { value: 0 }, ...air };
  const far = new THREE.Mesh(c, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: f,
    vertexShader: 'varying vec3 P; void main() { P = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 P; uniform sampler2D tNoise; uniform float uTime, uThick; uniform vec3 uSun; ${AIR}
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return textureLod(tNoise, (i + f + .5) / 256., 0.).r; }
      void main() { float y = P.y / ${HIGH}., x = atan(P.x, P.z) * ${FAR}. - uTime * 3. - y * 70. - y * y * 50.;            // it trails behind the cloud it falls from
        float cell = n(vec2(x * .0085, uTime * .012)) * .65 + n(vec2(x * .021 + 9., uTime * .02)) * .35, fall = n(vec2(x * .085, y * 1.4 + uTime * .06)) * .6 + n(vec2(x * .21, y * 2.2 + uTime * .15)) * .4;
        float a = smoothstep(.34, .70, cell) * (.72 + .36 * fall) * smoothstep(1., .42, y) * smoothstep(-.02, .10, y) * uThick;
        vec3 d = normalize(P - cameraPosition), s = skyBase(normalize(vec3(d.x, max(d.y, .05), d.z)), uSun);
        gl_FragColor = vec4(mix(s * .80, s, smoothstep(.40, .02, y)), clamp(a, 0., .9));${OUT}` }));
  far.frustumCulled = false; far.renderOrder = 6; far.visible = false; scene.add(far); let base = false; const ahead = new THREE.Vector3(), size = new THREE.Vector2();
  return {
    set(k) { base = k.snows; far.visible = base; },
    weather(now) { u.uSnow.value = now.snow; near.visible = now.snow > .02; f.uThick.value = base ? .40 + .55 * now.snow : 0; },
    quality(n) { count = [800, 1800, MOST][n]; g.instanceCount = count; },
    update(dt, t, camera) { if (!near.visible) return; camera.getWorldDirection(ahead); u.uMid2.value.copy(camera.position).addScaledVector(ahead, 4.2); u.uPx.value = 2 / (camera.projectionMatrix.elements[5] * Math.max(innerHeight, 1)); },
  };
}
