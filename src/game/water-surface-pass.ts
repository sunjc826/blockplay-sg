import * as THREE from 'three';
import { waterSurfaceMaterials } from './water';
import { createWaterFocus, type WaterFocus } from './water-focus';
import { createWaterCaustics } from './water-caustics';

/** Ultra's opaque snapshot. Each material is drawn once; only colour/depth are
 * copied, never sampled while attached to the framebuffer being written.
 * Refraction and caustics need something under the surface, so the snapshot is
 * taken only for water over a modelled bed: it is the whole picture, so every
 * such water refracts from the one copy, and the caustics are the focused
 * water's (water-focus). Solid slabs get the Ultra wave detail and report when
 * they are in view, and nothing more here. */
export function createWaterSurfacePass(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, shared?: WaterFocus) {
  const focus = shared ?? createWaterFocus(scene, camera);
  const caustics=createWaterCaustics(renderer,camera,focus.bodies[0]?.material);
  const surfaces = [...waterSurfaceMaterials(scene)].filter(m => m.uniforms.uUltra);
  let visible = false;
  const opaque = new Set<THREE.Material>(), transparent = new Set<THREE.Material>();
  let snapshot: THREE.WebGLRenderTarget | undefined;
  let active = false;
  let rendered = false;
  function release() {
    caustics.release();
    snapshot?.depthTexture?.dispose(); snapshot?.dispose(); snapshot = undefined;
    for (const { uniforms } of surfaces) { uniforms.uRefractionReady.value = 0; uniforms.uSceneColor.value = null; uniforms.uSceneDepth.value = null; }
  }
  return {
    get enabled() { return rendered; },
    /** Whether any water worth the passes is on screen at Ultra, with or without a snapshot. */
    get visible() { return visible; },
    get caustics() { return caustics; },
    prepare(enabled: boolean) {
      active = false; rendered = false; visible = false;
      for (const m of surfaces) { m.uniforms.uUltra.value = enabled ? 1 : 0; m.uniforms.uRefractionReady.value = 0; }
      if (!enabled) { release(); return false; }
      if (!shared) focus.update();
      visible = !!focus.current;
      active = visible && surfaces.some(m => m.transparent);
      return active;
    },
    /** `between` runs once the solid scenery is drawn and its depth can be read, before anything see-through: smoke is worked out there (volumetrics.ts). */
    render(target: THREE.WebGLRenderTarget, between?: () => void) {
      if (!active && !between || !target.depthTexture) {
        renderer.render(scene, camera); return;
      }
      if (active) {
        if (!snapshot) snapshot = new THREE.WebGLRenderTarget(target.width, target.height, {
          type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(target.width, target.height),
        });
        if (snapshot.width !== target.width || snapshot.height !== target.height) snapshot.setSize(target.width, target.height);
      }
      opaque.clear(); transparent.clear();
      scene.traverseVisible(object => {
        const m = (object as THREE.Mesh).material;
        for (const entry of Array.isArray(m) ? m : m ? [m] : []) {
          if (entry.visible) (entry.transparent ? transparent : opaque).add(entry);
        }
      });
      const background = scene.background, autoClear = renderer.autoClear;
      const shadowUpdate = renderer.shadowMap.autoUpdate, seenInto = active ? surfaces.filter(m => m.transparent) : [], depthWrites = seenInto.map(m => m.depthWrite);
      try {
        transparent.forEach(m => { m.visible = false; });
        renderer.render(scene, camera); // Resolves the multisampled opaque colour and depth.
        if (active) {
          renderer.resetState();
          renderer.initRenderTarget(snapshot!);
          renderer.copyTextureToTexture(target.texture, snapshot!.texture);
          renderer.copyTextureToTexture(target.depthTexture, snapshot!.depthTexture!);
          // Copying binds read/draw framebuffers internally; explicitly restore our target.
          renderer.setRenderTarget(target);
          caustics.follow(focus.current?.material);
          if(caustics.render(snapshot!,target)) {
            // Refraction sees the same lit receivers as the above-water view.
            // r180 can leave another texture unit active when the destination
            // is already cached on unit zero after the receiver pass.
            renderer.resetState();
            renderer.copyTextureToTexture(target.texture,snapshot!.texture);
            renderer.setRenderTarget(target);
          }
        }
        if (between) { between(); renderer.setRenderTarget(target); }
        for (const { uniforms: u } of seenInto) {
          u.uSceneColor.value = snapshot!.texture; u.uSceneDepth.value = snapshot!.depthTexture;
          u.uViewport.value.set(target.width, target.height);
          u.uCameraRange.value.set(camera.near, camera.far);
          u.uInverseViewProjection.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
          u.uRefractionReady.value = 1;
        }
        opaque.forEach(m => { m.visible = false; });
        transparent.forEach(m => { m.visible = true; });
        // Retain opaque depth testing and write the water depth for subsequent world effects.
        for (const m of seenInto) m.depthWrite = true;
        scene.background = null; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
        renderer.render(scene, camera);
        rendered = active;
      } finally {
        // A later scope/optic camera must not sample this camera's screen buffers.
        for (const m of seenInto) m.uniforms.uRefractionReady.value = 0;
        opaque.forEach(m => { m.visible = true; }); transparent.forEach(m => { m.visible = true; });
        scene.background = background; renderer.autoClear = autoClear;
        renderer.shadowMap.autoUpdate = shadowUpdate; seenInto.forEach((m, i) => { m.depthWrite = depthWrites[i]; });
      }
    },
    dispose() { active = false; rendered = false; visible = false; release(); for (const m of surfaces) m.uniforms.uUltra.value = 0; },
  };
}
