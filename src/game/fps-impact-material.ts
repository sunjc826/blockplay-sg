import * as THREE from 'three';
import { blankDecals, DECAL_ATLAS, paintDecals, type DecalTile, type PaintedDecals } from './decal-painters';

/** The marks as painted, for the whole page: they are the same every time. */
let painted: Promise<PaintedDecals> | undefined;
function paintedDecals() {
  return painted ??= new Promise<PaintedDecals>((resolve, reject) => {
    const worker = new Worker(new URL('./decal-atlas.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<PaintedDecals>) => { worker.terminate(); resolve(event.data); };
    worker.onerror = event => { worker.terminate(); reject(new Error(event.message)); };
  }).catch(() => paintDecals()); // No worker to be had: the page waits for it instead.
}
/**
 * The marks' colour (sRGB) and their normal and cavity maps (linear). They start blank and are filled in when the worker
 * has painted them, well before a map has loaded. Where there are no workers there is no screen either (tests), and they stay blank.
 */
export function createDecalAtlas(made?: PaintedDecals) {
  const start = made ?? blankDecals(), texture = (bytes: Uint8Array<ArrayBuffer>, colourSpace: THREE.ColorSpace) => {
    const map = new THREE.DataTexture(bytes, start.width, start.height, THREE.RGBAFormat);
    map.colorSpace = colourSpace;
    map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true; map.needsUpdate = true;
    return map;
  };
  const map = texture(start.colour, THREE.SRGBColorSpace), normalMap = texture(start.normal, THREE.NoColorSpace);
  const ready = made || typeof Worker === 'undefined' ? Promise.resolve() : paintedDecals().then(({ colour, normal }) => {
    map.image.data = colour; normalMap.image.data = normal; map.needsUpdate = normalMap.needsUpdate = true;
  });
  return { map, normalMap, ready };
}
/** A tile as the material reads it: left, bottom, width and height of the atlas, turned about left to right when `mirrored`. */
export function decalRect(tile: DecalTile, mirrored: boolean, target: THREE.Vector4) {
  const w = tile.size / DECAL_ATLAS.columns, h = tile.size / DECAL_ATLAS.rows, x = tile.x / DECAL_ATLAS.columns, y = tile.y / DECAL_ATLAS.rows;
  return mirrored ? target.set(x + w, y, -w, h) : target.set(x, y, w, h);
}

/** The pool can fade each decal/puff without changing the opacity of its neighbours. */
export function withInstanceOpacity<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float effectOpacity; varying float vEffectOpacity;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEffectOpacity = effectOpacity;');
    shader.fragmentShader = 'varying float vEffectOpacity;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vEffectOpacity;');
  };
  material.customProgramCacheKey = () => 'impact-opacity-v1';
  return material;
}

/** Reads each instance's own tile of the atlas from its `decalTile` attribute: where it starts, and its width and height (`decalRect`). */
export function createBulletHoleMaterial(textures: { map: THREE.Texture; normalMap: THREE.Texture }) {
  const material = withInstanceOpacity(new THREE.MeshStandardMaterial({
    map: textures.map, normalMap: textures.normalMap, color: '#ffffff', roughness: .95, metalness: 0,
    transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  const opacityPatch = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    opacityPatch.call(material, shader, renderer);
    shader.vertexShader = 'attribute float impactDepth; varying float vImpactDepth;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvImpactDepth = impactDepth;');
    shader.vertexShader = 'attribute vec4 decalTile;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vMapUv = decalTile.xy + vMapUv * decalTile.zw;
      vNormalMapUv = decalTile.xy + vNormalMapUv * decalTile.zw;`);
    shader.fragmentShader = 'varying float vImpactDepth;\n' + shader.fragmentShader;
    // Stock lighting, tangent basis and shadows, with per-instance normal strength.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',
      THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * vImpactDepth;'));
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float cavity = texture2D(normalMap, vNormalMapUv).a;
      diffuseColor.rgb *= mix(1.0, 1.0 / (1.0 + vImpactDepth * .55), cavity);`);
  };
  material.customProgramCacheKey = () => 'impact-crater-v3';
  return material;
}
