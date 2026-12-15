import * as THREE from 'three';

/**
 * Fade authored trim once its width falls below a drawing-buffer pixel.
 * Derivatives follow camera zoom, resolution and instance scale without CPU
 * per-object updates. Only decorative trim uses this; collision stays intact.
 * Solid facade trim blends toward its backing colour; free-standing wires
 * blend coverage and do not write an invisible depth silhouette.
 *
 * The width and the backing colour are handed in as uniforms, so every trim of one kind shares a shader however
 * wide it is: a shader per width was four programs in Marina Bay alone (docs/PIPELINE-BUDGET.md).
 */
export function filterThinDetail(source: THREE.MeshStandardMaterial, width: number, backing?: THREE.Color) {
  const material = source.clone();
  material.name = `${source.name || 'Marina trim'} filtered ${width}`;
  material.userData.thinDetail = { width, backing: backing?.getHex() ?? null };
  if (!backing) { material.transparent = true; material.depthWrite = false; }
  const before = source.onBeforeCompile, key = source.customProgramCacheKey();
  const colour = backing ? 'diffuseColor.rgb = mix(thinDetailBacking, diffuseColor.rgb, detailCoverage);' : 'diffuseColor.a *= detailCoverage;';
  const uniforms = { thinDetailWidth: { value: width }, thinDetailBacking: { value: backing?.clone() ?? new THREE.Color() } };
  material.onBeforeCompile = function(shader, renderer) {
    before.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float thinDetailWidth; uniform vec3 thinDetailBacking;').replace('#include <color_fragment>', `#include <color_fragment>
      // Remove depth variation along the surface: a grazing wire must not fade as if it were farther away.
      vec2 detailRay = vViewPosition.xy / max(vViewPosition.z, 0.00001);
      vec2 detailDx = dFdx(vViewPosition.xy) - detailRay * dFdx(vViewPosition.z);
      vec2 detailDy = dFdy(vViewPosition.xy) - detailRay * dFdy(vViewPosition.z);
      float detailFootprint = max(length(detailDx), length(detailDy));
      float detailCoverage = smoothstep(0.35, 1.5, thinDetailWidth / max(detailFootprint, 0.00001));
      ${colour}
    `);
  };
  material.customProgramCacheKey = () => `${key}|thin-detail-v2|${backing ? 'backing' : 'coverage'}`;
  return material;
}
