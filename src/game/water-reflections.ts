import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { SCENE_SAMPLES } from './scene-target';
import { isWaterObject, waterSurfaceMaterials } from './water';
import { createWaterFocus, type WaterFocus } from './water-focus';

/** One bounded planar capture at the height of the water the player is at (water-focus),
 * shown by every water material whose surface lies at that height.
 * A mirrored camera can include scenery outside the main view, unlike pavement SSR. */
/** Metres. Nothing thinner than this is drawn into the water's picture: at the size the picture is taken, and under
 * the ripples, a railing, a lamp post, a parked car's wheel or a racked rifle is not there to see, and each one is a
 * draw the frame pays for a second time. Thickness is the middle of a thing's three sizes, so a wall panel stays
 * (thin one way only) and a rail goes (thin two ways), however long it is. */
export const SMALLEST_REFLECTED = 1.2;
const sizes = new WeakMap<THREE.Object3D, number>(), part = new THREE.Matrix4(), scale = new THREE.Vector3(), own = new THREE.Vector3(), box = new THREE.Vector3();
const middle = (v: THREE.Vector3) => v.x + v.y + v.z - Math.max(v.x, v.y, v.z) - Math.min(v.x, v.y, v.z);
/** Thickness of a mesh, or of the thickest single piece of a batch. Measured once: things move, they do not grow. */
export function reflectedSize(object: THREE.Object3D) {
  let size = sizes.get(object);
  if (size !== undefined) return size;
  const mesh = object as THREE.Mesh, batch = object as THREE.InstancedMesh;
  if (!mesh.isMesh || !mesh.geometry || (object as THREE.SkinnedMesh).isSkinnedMesh) size = Infinity;
  else {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    object.updateWorldMatrix(true, false); own.setFromMatrixScale(object.matrixWorld);
    mesh.geometry.boundingBox!.getSize(box).multiply(own);
    if (!batch.isInstancedMesh) size = middle(box);
    else {
      size = 0;
      for (let i = 0; i < batch.count; i++) { batch.getMatrixAt(i, part); size = Math.max(size, middle(scale.setFromMatrixScale(part).multiply(box))); }
    }
  }
  sizes.set(object, size);
  return size;
}

export function createWaterReflections(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, shared?: WaterFocus) {
  const focus = shared ?? createWaterFocus(scene, camera);
  const materials = [...waterSurfaceMaterials(scene)].filter(m => m.uniforms.uReflectionReady);
  let reflector: Reflector | undefined;
  const size = new THREE.Vector2(), hidden: THREE.Object3D[] = [], matrix = new THREE.Matrix4();
  return {
    render(enabled: boolean, ultra = false) {
      for (const m of materials) m.uniforms.uReflectionReady.value = 0;
      if (enabled && !shared) focus.update();
      const water = focus.current;
      if (!enabled || !water) return false;
      const level = water.height, material = water.material;
      if (!reflector) {
        // The same sample count as the main scene target (world-occlusion), so the mirrored scenery reuses its
        // pipelines; see docs/PIPELINE-BUDGET.md.
        reflector = new Reflector(new THREE.PlaneGeometry(1,1), { textureWidth: 512, textureHeight: 512, multisample: SCENE_SAMPLES, clipBias: .003 });
        reflector.rotation.x = -Math.PI/2;
      }
      if (reflector.position.y !== level || !reflector.matrixWorld.elements[13]) { reflector.position.y = level; reflector.updateMatrixWorld(true); }
      renderer.getDrawingBufferSize(size);
      const scale=Math.min(.5,(ultra ? 1024 : 768)/Math.max(size.x,size.y)), target=reflector.getRenderTarget();
      // Reflector's HDR target generates the filtered levels after its scene draw.
      const filter = ultra ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
      if (target.texture.minFilter !== filter) {
        target.texture.minFilter = filter; target.texture.generateMipmaps = ultra;
        target.texture.needsUpdate = true;
      }
      const width=Math.max(64,Math.ceil(size.x*scale)),height=Math.max(64,Math.ceil(size.y*scale));
      if(target.width!==width||target.height!==height)target.setSize(width,height);
      hidden.length=0;
      scene.traverse(o=>{if(o.visible&&(isWaterObject(o)||o.name==='rain-effects'||o.name==='water-ripple-crests'||o.userData.shadowProxy||reflectedSize(o)<SMALLEST_REFLECTED)){hidden.push(o);o.visible=false;}});
      // three draws a pending shadow map with whichever render comes first. Leave the frame's update to the main
      // view: drawn here, the map would be missing everything hidden above, the merged shadow squares included.
      const shadowsPending = renderer.shadowMap.needsUpdate;
      try {
        renderer.shadowMap.needsUpdate = false;
        // Reflector supplies the mirrored camera and oblique plane clipping.
        reflector.onBeforeRender(renderer,scene,camera,reflector.geometry,reflector.material as THREE.Material,null!);
        material.uniforms.uReflectionMap.value=target.texture;
        material.uniforms.uReflectionMatrix.value.copy((reflector.material as THREE.ShaderMaterial).uniforms.textureMatrix.value);
        // Reflector's matrix expects local plane coordinates. Water uses world coordinates.
        material.uniforms.uReflectionMatrix.value.multiply(matrix.copy(reflector.matrixWorld).invert());
        material.uniforms.uReflectionHeight.value=level;
        material.uniforms.uReflectionReady.value=1;
        for (const m of materials) if (m !== material) {
          m.uniforms.uReflectionMap.value=target.texture; m.uniforms.uReflectionMatrix.value.copy(material.uniforms.uReflectionMatrix.value);
          m.uniforms.uReflectionHeight.value=level; m.uniforms.uReflectionReady.value=1;
        }
      } finally { hidden.forEach(o=>{o.visible=true;}); renderer.shadowMap.needsUpdate = shadowsPending; }
      return true;
    },
    dispose() { for(const m of materials)m.uniforms.uReflectionReady.value=0;reflector?.geometry.dispose();reflector?.dispose(); },
  };
}
