// What the water reflects: the scene drawn from below the surface, at a lower resolution. Layer 0 only, and no sky.
import * as THREE from '../lib/three.module.min.js';

// -> { reflect(camera), scale (of the screen), texture, matrix (world to where it falls in the picture), k (how zoomed the picture is) }
export function createMirror(renderer, scene) {
  let rt = null; const out = { scale: .5, texture: null, matrix: new THREE.Matrix4(), k: 1, size: new THREE.Vector2() };
  const eye = new THREE.PerspectiveCamera(), pos = new THREE.Vector3(), to = new THREE.Vector3(), rot = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), size = out.size, col = new THREE.Color();
  function reflect(camera) {
    camera.updateMatrixWorld(); renderer.getDrawingBufferSize(size);
    const W = Math.max(64, Math.round(size.x * out.scale)), Ht = Math.max(64, Math.round(size.y * out.scale));
    if (!rt) { rt = new THREE.WebGLRenderTarget(W, Ht, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); out.texture = rt.texture; } else if (rt.width !== W || rt.height !== Ht) rt.setSize(W, Ht);
    pos.setFromMatrixPosition(camera.matrixWorld); rot.extractRotation(camera.matrixWorld); to.set(0, 0, -1).applyMatrix4(rot).add(pos); eye.up.set(0, 1, 0).applyMatrix4(rot); eye.up.y *= -1;
    // a mirror turns left and right about: the picture is taken with the mirrored view and looked up by where each point falls in it
    eye.up.multiplyScalar(-1); eye.position.set(pos.x, -pos.y, pos.z); eye.lookAt(to.x, -to.y, to.z); eye.far = camera.far; eye.near = camera.near; eye.updateMatrixWorld(); eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
    eye.projectionMatrix.copy(camera.projectionMatrix); eye.projectionMatrix.elements[0] *= .9; eye.projectionMatrix.elements[5] *= .76; out.k = eye.projectionMatrix.elements[5];   // a little wider than the view: waves look past its edges
    out.matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(to.set(0, 1, 0), pos.set(0, -.03, 0)).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const P = eye.projectionMatrix.elements; q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); clip.multiplyScalar(2 / clip.dot(q));
    P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1; P[14] = clip.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); eye.layers.set(0);
    const before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), auto = renderer.autoClear, back = scene.background; renderer.getClearColor(col); scene.background = null;
    renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.render(scene, eye); renderer.setRenderTarget(before); renderer.setClearColor(col, alpha); renderer.autoClear = auto; scene.background = back;
  }
  out.reflect = reflect; return out;
}
