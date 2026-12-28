import * as THREE from 'three';

/**
 * How leafy each place of a district is, seen from above: the share of the ground within some metres of it that has
 * a tree's leaves over it. A lone street tree scores little, an avenue more, a wood nearly all. `volumetrics.ts`
 * hangs its sunbeams by this, since one tree throws the same broken shade as a forest does.
 */
export interface CanopyMap { data: Uint8Array; width: number; depth: number; /** World place of the map's corner, and metres to a cell. */ x: number; z: number; cell: number }
/** Metres to a cell, metres a place looks round itself, and the lowest tree that counts. */
const CELL = 2, AROUND = 9, SHORTEST = 4, MOST_CELLS = 512;
/** Leaves are ragged: a crown covers about this much of the circle round it. */
const FILL = .85;

/** Everything `batchTrees` left in the scene that has leaves: where each crown stands, and how far it spreads. */
export function treeCrowns(scene: THREE.Object3D) {
  const crowns: { x: number; z: number; radius: number }[] = [], place = new THREE.Matrix4(), at = new THREE.Vector3(), size = new THREE.Vector3(), scale = new THREE.Vector3();
  const visit = (object: THREE.Object3D) => {
    // The near leaves of a tree are a second set of the same ones; scenery past the edge is never walked under.
    if (object.userData.boundaryScenery || object.name === 'Near leaves') return;
    if (object instanceof THREE.InstancedMesh) {
      const roots = object.geometry.getAttribute('treeRootHeight') as THREE.BufferAttribute | undefined, flutter = object.geometry.getAttribute('treeFlutter') as THREE.BufferAttribute | undefined;
      if (roots && flutter) {
        if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
        const box = object.geometry.boundingBox!; object.updateWorldMatrix(true, false);
        for (let i = 0; i < object.count; i++) {
          if (flutter.getX(i) <= 0 || roots.getW(i) < SHORTEST) continue;
          object.getMatrixAt(i, place); place.premultiply(object.matrixWorld);
          box.getCenter(at).applyMatrix4(place); box.getSize(size); scale.setFromMatrixScale(place);
          crowns.push({ x: at.x, z: at.z, radius: (size.x * scale.x + size.z * scale.z) / 4 * FILL });
        }
      }
    }
    object.children.forEach(visit);
  };
  visit(scene); return crowns;
}

export function canopyMap(crowns: readonly { x: number; z: number; radius: number }[]): CanopyMap | null {
  if (!crowns.length) return null;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const c of crowns) { x0 = Math.min(x0, c.x - c.radius); x1 = Math.max(x1, c.x + c.radius); z0 = Math.min(z0, c.z - c.radius); z1 = Math.max(z1, c.z + c.radius); }
  // A clear rim all round, so that a place past the edge of the map reads as open.
  const cell = Math.max(CELL, (Math.max(x1 - x0, z1 - z0) + AROUND * 4) / MOST_CELLS), rim = AROUND + cell * 2, x = x0 - rim, z = z0 - rim;
  const width = Math.ceil((x1 + rim - x) / cell), depth = Math.ceil((z1 + rim - z) / cell);
  // Sums over every cell before and above, so any square is four reads.
  const leaves = new Uint8Array(width * depth), sums = new Uint32Array((width + 1) * (depth + 1));
  for (const c of crowns) {
    const i0 = Math.max(0, Math.floor((c.x - c.radius - x) / cell)), i1 = Math.min(width - 1, Math.floor((c.x + c.radius - x) / cell));
    for (let k = Math.max(0, Math.floor((c.z - c.radius - z) / cell)), end = Math.min(depth - 1, Math.floor((c.z + c.radius - z) / cell)); k <= end; k++) for (let i = i0; i <= i1; i++)
      if (Math.hypot(x + (i + .5) * cell - c.x, z + (k + .5) * cell - c.z) <= c.radius) leaves[k * width + i] = 1;
  }
  for (let k = 0; k < depth; k++) for (let i = 0, row = 0; i < width; i++) { row += leaves[k * width + i]; sums[(k + 1) * (width + 1) + i + 1] = sums[k * (width + 1) + i + 1] + row; }
  const data = new Uint8Array(width * depth), reach = Math.max(1, Math.round(AROUND / cell)), whole = (reach * 2 + 1) ** 2;
  for (let k = 0; k < depth; k++) for (let i = 0; i < width; i++) {
    const a = Math.max(0, i - reach), b = Math.min(width, i + reach + 1), c = Math.max(0, k - reach) * (width + 1), d = Math.min(depth, k + reach + 1) * (width + 1);
    data[k * width + i] = Math.round(255 * (sums[d + b] - sums[c + b] - sums[d + a] + sums[c + a]) / whole);
  }
  return { data, width, depth, x, z, cell };
}

/** The share at a place, 0 to 1; the shader reads the same map as a texture. */
export function canopyAt(map: CanopyMap | null, x: number, z: number) {
  if (!map) return 0;
  const i = Math.floor((x - map.x) / map.cell), k = Math.floor((z - map.z) / map.cell);
  return i < 0 || k < 0 || i >= map.width || k >= map.depth ? 0 : map.data[k * map.width + i] / 255;
}
