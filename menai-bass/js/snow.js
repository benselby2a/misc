// Snow on Snowdonia, laid over the mountains' own material: deep on the tops, thinning to broken patches on the low slopes, blown off the crags.
export function snow(scene) {
  scene.traverse(m => {
    const mat = m.material; if (!m.isMesh || mat.snow || !(m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)).radius || m.geometry.boundingSphere.radius < 2000) return;
    const first = mat.onBeforeCompile, key = mat.customProgramCacheKey; mat.snow = true;
    mat.onBeforeCompile = (s, r) => { first(s, r); if (!s.fragmentShader.includes('tDet')) return;
      s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `{ vec3 sp = vMurkPos; vec4 n1 = texture2D(tDet, sp.xz * .0021 + .4), n2 = texture2D(tDet, sp.xz * .011 + sp.y * .002), n3 = texture2D(tDet, vec2(sp.x * .017 + sp.z * .011, sp.y * .024));
        float lie = smoothstep(8., 120., sp.y + (n1.r - .5) * 90. + (n2.g - .5) * 60.), flat1 = smoothstep(.48, .66, normalize(vNormal * mat3(viewMatrix)).y + (n2.r - .5) * .45 + (n3.g - .5) * .95);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .90, .96), lie * mix(.20, .97, flat1)); }
      #include <alphatest_fragment>`)
      // the material's own haze is made for dark moor: let the white through it
      .replace('1. - exp(-distance(vMurkPos, cameraPosition) * .00042)', '1. - exp(-distance(vMurkPos, cameraPosition) * .00008)'); };
    mat.customProgramCacheKey = () => key.call(mat) + 'snow';
  });
}
