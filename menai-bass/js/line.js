// The line: through the rod's rings, then away to the lure. It sags when slack, goes dead straight when it is loaded, glints where the sun
// strikes along it, and sheds a few drops of water when it snaps tight or the lure comes out of the sea.
import * as THREE from '../lib/three.module.min.js';
import { shared } from './murk.js';
import { clamp, mulberry } from './strait.js';
import { V } from './modelkit.js';

const FAR = 36, DROPS = 36, WET = 3.5;        // points from the tip to the lure; drops at once; seconds a lure drips for
export function createLine(scene, front) {     // front: how many points lie between the reel and the rod's tip
  const n = front + FAR, at = new Float32Array(n * 4), idx = []; for (let i = 0; i < n; i++) { at.set([i, -1, i, 1], i * 4); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('aAt', new THREE.BufferAttribute(at, 2)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setIndex(idx);
  const u = { uPts: { value: Array.from({ length: front }, () => V()) }, uTo: { value: V() }, uSag: { value: 0 }, uHum: { value: V() }, uView: { value: V(800, 400, 1) }, uColor: { value: new THREE.Color(.92, .96, .76) }, uSunCol: shared.uSunCol, uSun: shared.uSun };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `attribute vec2 aAt; uniform vec3 uPts[${front}]; uniform vec3 uTo, uView, uHum; uniform float uSag; varying float vSide, vFade, vFar, vRun; varying vec3 vWay, vAt;
      vec3 spot(float i) { if (i < ${front}. - .5) return uPts[int(i)];
        float t = clamp((i - ${front - 1}.) / ${FAR}., 0., 1.); t = 1. - pow(1. - t, 1.35); vec3 p = mix(uPts[${front - 1}], uTo, t);
        float straight = p.y; p.y -= uSag * 4. * t * (1. - t); p += uHum * sin(t * 9.42) * (1. - t); p.y = max(p.y, min(straight, .006)); return p; }
      void main() { vec3 p = spot(aAt.x), p0 = spot(max(aAt.x - 1., 0.)), p1 = spot(aAt.x + 1.); vec4 c = projectionMatrix * viewMatrix * vec4(p, 1.);
        vec4 a = projectionMatrix * viewMatrix * vec4(p0, 1.), b = projectionMatrix * viewMatrix * vec4(p1, 1.);
        vec2 d = (b.xy / max(b.w, .01) - a.xy / max(a.w, .01)) * uView.xy; d = length(d) < 1e-5 ? vec2(0., 1.) : normalize(d);
        vWay = p1 - p0; vAt = p; vRun = dot(p, normalize(uTo - uPts[0] + 1e-5));
        float wide = 1.05 + 1. / uView.z; vFar = c.w; vSide = aAt.y; vFade = wide / 1.05;
        c.xy += vec2(-d.y, d.x) * aAt.y * wide / uView.xy * c.w; gl_Position = c; }`,
    // a thread shines where it lies square to halfway between eye and sun; the braid's twist breaks that into glints
    fragmentShader: `uniform vec3 uColor, uSunCol, uSun; varying float vSide, vFade, vFar, vRun; varying vec3 vWay, vAt;
      void main() { float a = 1. - smoothstep(2. - vFade - .25, 1., abs(vSide)); vec3 T = normalize(vWay), E = normalize(cameraPosition - vAt), H = normalize(E + uSun);
        float s = dot(T, H), l = dot(T, uSun), twist = .5 + .5 * sin(vRun * 61. + sin(vRun * 23.) * 2.), shine = exp(-s * s * 60.) * mix(.25, 1., twist * twist) + exp(-s * s * 900.) * 2.2 * twist;
        vec3 lit = uColor * (.34 + .56 * uSunCol * sqrt(max(1. - l * l, 0.))) * (.90 + .10 * vSide) + uSunCol * shine * .55;
        gl_FragColor = vec4(lit, a * min(1., mix(.94, .84, smoothstep(3., 30., vFar)) + .35 * shine));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, mat), size = new THREE.Vector2(); mesh.frustumCulled = false; mesh.renderOrder = 5;
  mesh.onBeforeRender = r => { r.getSize(size); u.uView.value.set(size.x, size.y, r.getPixelRatio()); mat.uniformsNeedUpdate = true; };

  // drops: where each began, how fast, and when; the shader lets them fall
  const from = new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3), way = new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3), born = new THREE.BufferAttribute(new Float32Array(DROPS * 2).fill(-99), 2), dg = new THREE.BufferGeometry();
  dg.setAttribute('position', from); dg.setAttribute('aWay', way); dg.setAttribute('aBorn', born); const du = { uNow: { value: 0 }, uTall: { value: 800 }, uSunCol: shared.uSunCol };
  const dropMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: du,
    vertexShader: `attribute vec3 aWay; attribute vec2 aBorn; uniform float uNow, uTall; varying float vShow;
      void main() { float t = uNow - aBorn.x; vec3 p = position + aWay * t - vec3(0., 4.9 * t * t, 0.); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v;
        float px = aBorn.y * projectionMatrix[1][1] * uTall / max(-v.z, .1); gl_PointSize = clamp(px, 1.6, 7.); vShow = (t >= 0. && t < 1.4 && p.y > 0.) ? clamp(px / 1.6, .25, 1.) : 0.; if (vShow == 0.) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `uniform vec3 uSunCol; varying float vShow;
      void main() { vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p), hot = exp(-dot(p - vec2(-.25, -.4), p - vec2(-.25, -.4)) * 9.); if (r > 1.) discard;
        gl_FragColor = vec4(mix(vec3(.38, .44, .46), vec3(.95, 1., 1.02), .5 + .5 * p.y) + uSunCol * hot * 1.3, vShow * (1. - r * r) * (.75 + .25 * hot));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const drops = new THREE.Points(dg, dropMat), r = mulberry(77); drops.frustumCulled = false; drops.renderOrder = 6; drops.visible = false;
  drops.onBeforeRender = q => { q.getDrawingBufferSize(size); du.uTall.value = size.y; dropMat.uniformsNeedUpdate = true; };
  let next = 0, now = 0, last = -99;
  function shed(p, spread, push = 0, fat = .0065) {
    const k = next++ % DROPS; from.setXYZ(k, p.x + (r() - .5) * spread, p.y + (r() - .5) * spread, p.z + (r() - .5) * spread); way.setXYZ(k, (r() - .5) * push, r() * push * .5, (r() - .5) * push); born.setXY(k, now, fat * (.6 + r() * .8));
    from.needsUpdate = way.needsUpdate = born.needsUpdate = true; last = now;
  }
  scene.add(mesh, drops);
  const tip = u.uPts.value[front - 1], p = V(), q = V(); let slack = .5, under = false, wet = 0, hum = 0, drip = 0;
  return { points: u.uPts.value, color: u.uColor.value,
    // once `points` are set, in the world. to: the far end; load 0..1: how hard it is pulled; calm: no surprises on this frame
    update(dt, to, loose, load, calm) {
      now += dt; const far = tip.distanceTo(to); u.uTo.value.copy(to);
      const was = slack, k = Math.max(0, loose - .05); slack += (loose - slack) * (1 - Math.exp(-dt * 10)); if (calm) slack = loose;
      // a cast line hardly dips: seen from the rod, any deep belly looks as if it drops straight into the sea at your feet
      u.uSag.value = Math.max(0, slack - .05) ** 1.7 * 1.1 * (far < 1.5 ? .12 + far * .16 : .36 * 1.5 / far + far * .022) * (1 - clamp(load * 3 - .6));
      // it snaps tight: a hum, and what water it was carrying flies off
      const snap = dt > 0 && !calm ? (was - slack) / dt : 0; if (snap > .9 && far > 2 && hum < .3) { hum = 1; for (let i = 0; i < 12; i++) { p.lerpVectors(tip, to, (.02 + .5 * r() * r())); if (p.y > .03) shed(p, .02, .5, .0055); } }
      hum *= Math.exp(-dt * 5); q.subVectors(to, tip); u.uHum.value.set(q.z, 0, -q.x).normalize().multiplyScalar(.022 * hum * hum * Math.cos(now * 71)); u.uHum.value.y = .012 * hum * hum * Math.sin(now * 63);
      // the lure comes out dripping
      if (to.y < .03) under = true; else if (under && (to.y > .06 || far < 1)) { under = false; if (!calm) { wet = WET; for (let i = 0; i < 10; i++) shed(to, .06, .7); } }
      wet = Math.max(0, wet - dt); if (wet && far < 1.2 && (drip += dt * (1 + 7 * (wet / WET) ** 2)) > 1) { drip = r() * .4; p.copy(to); p.y -= .13; shed(p, .012, .04, .0070); }
      du.uNow.value = now; drops.visible = mesh.visible && now - last < 1.5; if (now > 600 && !drops.visible) { now = 0; last = -99; born.array.fill(-99); born.needsUpdate = true; }
    },
    setVisible(b) { mesh.visible = b; if (!b) { drops.visible = false; under = false; wet = 0; } },
    each(fn) { fn(mesh); fn(drops); },
    dispose() { for (const m of [mesh, drops]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } } };
}
