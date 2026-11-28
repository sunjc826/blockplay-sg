import * as THREE from 'three';
import colorUrl from './textures/mossy-rock-color.webp';
import normalUrl from './textures/mossy-rock-normal.webp';
import roughnessUrl from './textures/mossy-rock-roughness.webp';

/** The three maps describe the same three-metre patch of rock. Both finishes share them. */
export function textureGardenRock(dry: THREE.MeshStandardMaterial, wet: THREE.MeshStandardMaterial) {
  // Navigation bakes and simulation workers also build this geometry.
  if (typeof Image === 'undefined') return () => {};
  const loader = new THREE.TextureLoader();
  const load = (url: string, pixel: number[]) => {
    // Release any uploaded 1x1 placeholder before Three allocates storage for the decoded image.
    const texture = loader.load(url, loaded => loaded.dispose());
    // The GPU can draw this material before the image has decoded, including on a slow first visit.
    texture.image = new ImageData(new Uint8ClampedArray([...pixel, 255]), 1, 1);
    texture.needsUpdate = true;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  };
  const map = load(colorUrl, [108, 107, 87]);
  const normalMap = load(normalUrl, [128, 128, 255]);
  const roughnessMap = load(roughnessUrl, [205, 205, 205]);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const material of [dry, wet]) {
    material.map = map;
    material.normalMap = normalMap;
    material.roughnessMap = roughnessMap;
    material.normalScale.setScalar(material === dry ? .85 : .65);
  }
  return () => { map.dispose(); normalMap.dispose(); roughnessMap.dispose(); };
}

/** Sloping fracture planes break up the rounded outline. One shape can face several ways along the path. */
export function ravineBoulder(seed: number) {
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const { position, uv } = geometry.attributes;
  const radial = new THREE.Vector3(), facet = new THREE.Vector3();
  const stain = new THREE.Color(), cool = new THREE.Color('#d7e0e9'), warm = new THREE.Color('#ffe2bd');
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    // Broad iron stains cross the fine lichen in the scan and vary between the three shapes.
    const warmth = THREE.MathUtils.clamp(.5 + .38 * Math.sin(seed * 1.4) + .28 * Math.sin(3 * x + y - z), 0, 1);
    stain.lerpColors(cool, warm, warmth).toArray(colors, i * 3);
    const chip = .96 + .07 * Math.sin(4 * x + 3 * z + seed) * Math.cos(5 * y - z + seed);
    position.setXYZ(i, Math.min(x * chip, .82 + .16 * y), Math.min(y * chip, .77 - .23 * x + .13 * z), z * chip);
    // Six whole repeats around an approximately six-metre-wide boulder close the UV seam.
    uv.setXY(i, uv.getX(i) * 6 + seed * .37, uv.getY(i) * 3 + seed * .23);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;
  for (let i = 0; i < normals.count; i++) {
    radial.fromBufferAttribute(position, i).normalize();
    facet.fromBufferAttribute(normals, i).lerp(radial, .45).normalize();
    normals.setXYZ(i, facet.x, facet.y, facet.z);
  }
  return geometry;
}

/** Worn ledge edges and a rippled face, with the same grain size on the long wall and the thin lip. */
export function waterfallRock(width: number, height: number, depth: number) {
  const geometry = new THREE.BoxGeometry(width, height, depth, Math.ceil(width), Math.ceil(height), Math.ceil(depth));
  const { position, normal, uv } = geometry.attributes;
  const half = new THREE.Vector3(width, height, depth).multiplyScalar(.5);
  const bevel = Math.min(.45, height * .36);
  const inner = half.clone().subScalar(bevel), min = inner.clone().negate();
  const point = new THREE.Vector3(), core = new THREE.Vector3(), outward = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    core.copy(point).clamp(min, inner);
    outward.subVectors(point, core).normalize();
    const wear = .5 + .25 * Math.sin(point.x * 1.2 + point.z) + .25 * Math.cos(point.x * .8 - point.y * 2.4);
    point.copy(core).addScaledVector(outward, bevel * (1 - .65 * wear));
    position.setXYZ(i, point.x, point.y, point.z);
    const end = normal.getX(i) !== 0, top = normal.getY(i) !== 0;
    uv.setXY(i, uv.getX(i) * (end ? depth : width) / 3, uv.getY(i) * (top ? depth : height) / 3);
  }
  geometry.computeVertexNormals();
  return geometry;
}
