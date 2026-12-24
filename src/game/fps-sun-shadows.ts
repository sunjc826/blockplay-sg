import * as THREE from 'three';
import { isWaterObject } from './water';
import { createShadowCells } from './shadow-cells';

/**
 * Sun shadows for the first-person view. A district's sun was authored with a
 * frustum over the whole map, which at FPS distances is a few texels per
 * metre; here one 2048² map (4096² on Ultra, 1024² on Low) covers a square about 130 metres across
 * that follows the camera, so a lamp post, a railing or a soldier throws a
 * shadow you can read. The frustum is snapped to whole shadow texels in the
 * light's own frame, so walking does not make every edge crawl.
 *
 * Skipped on software renderers (SwiftShader, llvmpipe), where a second pass
 * over the district costs more than the whole frame should.
 */
export const SHADOW_SPAN = 64;
const SHADOW_MAP = 2048;
const MAX_MAP = 4096;
/** Smallest and largest shadow texture size the detail setting may ask for. */
const MIN_MAP = 512;
const RESCAN_SECONDS = 1;
/**
 * A loose part smaller than this (metres, radius) throws no sun shadow. The map has a texel every six
 * centimetres at best, so a bolt, a finger or a mirror stalk leaves a speck at most, and each one is a draw
 * of its own in the shadow pass; near a parked vehicle pool they were a quarter of that pass.
 */
const SMALLEST_CASTER = .2;
const scale = new THREE.Vector3();
function tiny(object: THREE.Mesh) {
  if (object instanceof THREE.InstancedMesh || object instanceof THREE.SkinnedMesh) return false;
  if (!object.geometry.boundingSphere) object.geometry.computeBoundingSphere();
  object.updateWorldMatrix(true, false); scale.setFromMatrixScale(object.matrixWorld);
  return object.geometry.boundingSphere!.radius * Math.max(scale.x, scale.y, scale.z) < SMALLEST_CASTER;
}

const software = new WeakMap<THREE.WebGLRenderer, boolean>();
/** Asked of the driver once: every question to it waits for whatever it is still drawing. */
export function softwareRenderer(renderer: THREE.WebGLRenderer) {
  const known = software.get(renderer); if (known !== undefined) return known;
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  const answer = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name); software.set(renderer, answer);
  return answer;
}

/** Whether a mesh should throw and take shadows: lit, opaque, solid scenery and figures. */
function shadowed(object: THREE.Object3D) {
  if (!(object instanceof THREE.Mesh) || object.userData.fpsEffect || isWaterObject(object)) return false;
  const materials = Array.isArray(object.material) ? object.material : [object.material];
  return materials.every(m => !m.transparent && !(m instanceof THREE.MeshBasicMaterial) && !(m instanceof THREE.ShaderMaterial));
}

export function createSunShadows(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  let sun: THREE.DirectionalLight | null = null;
  scene.traverse(object => { if (!sun && object instanceof THREE.DirectionalLight) sun = object; });
  const light = sun as THREE.DirectionalLight | null;
  const supported = !!light && !softwareRenderer(renderer);
  if (light) {
    if (!light.target.parent) scene.add(light.target);
    light.castShadow = false;
    light.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    Object.assign(light.shadow.camera, { left: -SHADOW_SPAN, right: SHADOW_SPAN, top: SHADOW_SPAN, bottom: -SHADOW_SPAN, near: 1, far: 600 });
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.bias = -.0004; light.shadow.normalBias = .04;
  }
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const flagged = new WeakSet<THREE.Object3D>();
  // Three draws every caster with one shared depth material, so alternating
  // instanced and plain casters rebuilds its shader key several times a frame.
  // Instanced casters get their own, split by whether they carry colours.
  const instancedDepth = [false, true].map(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  // The batches that stand still are drawn into the map as a few merged squares instead of one by one. A batch with
  // a depth material of its own (trees, which sway) keeps casting for itself.
  const cells = createShadowCells(scene, () => renderer.shadowMap.enabled && (renderer.shadowMap.autoUpdate || renderer.shadowMap.needsUpdate),
    mesh => !mesh.customDepthMaterial || instancedDepth.includes(mesh.customDepthMaterial as THREE.MeshDepthMaterial));
  let enabled = false, rescan = 0, casters = 0, mapSize = SHADOW_MAP;
  const forward = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), toward = new THREE.Vector3(), center = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);
  function scan() {
    scene.traverse(object => {
      if (flagged.has(object)) return;
      flagged.add(object);
      if (object.userData.noShadowCast) { object.castShadow = false; return; }
      if (!shadowed(object)) return;
      if (tiny(object as THREE.Mesh)) { object.castShadow = false; object.receiveShadow = true; return; }
      object.castShadow = true; object.receiveShadow = true; casters++;
      if (object instanceof THREE.InstancedMesh && !object.customDepthMaterial) object.customDepthMaterial = instancedDepth[object.instanceColor ? 1 : 0];
    });
  }
  return {
    get enabled() { return enabled; },
    /** Meshes flagged to throw and take shadows so far. */
    get casters() { return casters; },
    /** Instanced batches whose shadows are drawn by merged squares, and how many squares there are. */
    get cells() { return { merged: cells.merged, squares: cells.squares }; },
    /** Flags casters added since the last periodic rescan, for a caller about to draw them. */
    scan() { if (enabled) scan(); },
    /**
     * Turns shadows on or off and centres the frustum a little ahead of the
     * camera. `direction` points towards the light. Call once a frame, before
     * anything renders the scene.
     */
    get mapSize() { return mapSize; },
    update(want: boolean, camera: THREE.Camera, direction: { x: number; y: number; z: number }, dt: number, size = SHADOW_MAP) {
      const on = supported && want && !!light;
      size = Math.max(MIN_MAP, Math.min(MAX_MAP, renderer.capabilities.maxTextureSize, size));
      if (light && size !== mapSize) {
        // three.js allocates the map at its first shadow render; dropping it makes the next render allocate at the new size.
        mapSize = size; light.shadow.mapSize.set(size, size);
        light.shadow.map?.dispose(); light.shadow.map = null;
      }
      if (on !== enabled) {
        enabled = on; renderer.shadowMap.enabled = on;
        if (light) light.castShadow = on;
        // Programs compiled without the shadow map need rebuilding to sample it.
        scene.traverse(object => { if (object instanceof THREE.Mesh) (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => { m.needsUpdate = true; }); });
      }
      if (!on || !light) return;
      if ((rescan -= dt) <= 0) { rescan = RESCAN_SECONDS; scan(); cells.update(); }
      toward.set(direction.x, direction.y, direction.z).normalize();
      // The light's frame: looking down -toward, with right and up across it.
      forward.copy(toward).negate();
      right.crossVectors(forward, Math.abs(forward.y) > .999 ? right.set(0, 0, 1) : worldUp).normalize();
      up.crossVectors(right, forward);
      camera.getWorldDirection(center); center.y = 0;
      if (center.lengthSq() > 1e-6) center.normalize();
      center.multiplyScalar(SHADOW_SPAN * .35).add(camera.getWorldPosition(new THREE.Vector3()));
      const texel = SHADOW_SPAN * 2 / mapSize;
      const along = center.dot(forward), x = Math.round(center.dot(right) / texel) * texel, y = Math.round(center.dot(up) / texel) * texel;
      light.target.position.copy(right.multiplyScalar(x)).addScaledVector(up, y).addScaledVector(forward, along);
      light.target.updateMatrixWorld();
      renderer.shadowMap.needsUpdate = true;
    },
    /** `leaveRenderer`: the renderer is drawing another world by now, which has set its own shadows. */
    dispose(leaveRenderer = false) {
      if (!leaveRenderer) renderer.shadowMap.enabled = false;
      if (light) { light.castShadow = false; light.shadow.map?.dispose(); light.shadow.map = null; }
      cells.dispose();
      instancedDepth.forEach(m => m.dispose());
    },
  };
}
