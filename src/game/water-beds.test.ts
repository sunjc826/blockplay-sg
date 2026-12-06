import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createDistrictWater, createWaterMaterial, primaryWaterSurface, waterSurfaceLevel } from './water';
import { withWaterBeds, WATER_BED } from './water-beds';
import { REGIONS, type RegionWorld } from './regions';

const sun = new THREE.Vector3(0, 1, 0);
function district(build: (scene: THREE.Scene, slab: (material: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => THREE.Mesh) => void) {
  const scene = new THREE.Scene(), geometry = new THREE.BoxGeometry(1, 1, 1);
  build(scene, (material, x, y, z, w, h, d) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); scene.add(mesh); return mesh; });
  let disposed = false;
  const world = { scene, obstacles: [], car: new THREE.Group(), stamps: [], animate() {}, dispose() { disposed = true; } } as RegionWorld;
  return { world: withWaterBeds(world), scene, get disposed() { return disposed; } };
}
const bedsOf = (scene: THREE.Scene) => scene.children.filter((object): object is THREE.Mesh => object.name === 'water-bed');
const bedHeight = (scene: THREE.Scene, x: number, z: number) => {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 50, z), new THREE.Vector3(0, -1, 0)), hits: THREE.Intersection[] = [];
  for (const bed of bedsOf(scene)) THREE.Mesh.prototype.raycast.call(bed, ray, hits);
  return hits.length ? Math.max(...hits.map(hit => hit.point.y)) : undefined;
};

describe('water beds', () => {
  it('lays a shelf and floor under slab water and makes it the bay\'s translucent surface', () => {
    const lake = createDistrictWater('#5d93a4', { sun, background: '#b9dcea' });
    // Two spans of one lake with a 4 m bridge gap between them.
    const d = district((_, slab) => { slab(lake, -32, -.06, 0, 60, .36, 60); slab(lake, 32, -.06, 0, 60, .36, 60); });
    expect([lake.transparent, lake.depthWrite, lake.uniforms.uClarity.value, lake.userData.bedded]).toEqual([true, false, WATER_BED.clarity, true]);
    const floor = .12 - WATER_BED.depth;
    expect(bedHeight(d.scene, -32, 0)).toBeCloseTo(floor, 5);
    // Every bank, the bridge gap included, shelves up to just under the surface, and never through it.
    for (const [x, z] of [[-61.9, 0], [-2.1, 0], [2.1, 0], [-32, 29.9]]) {
      const y = bedHeight(d.scene, x, z)!;
      expect(y).toBeLessThan(.12); expect(y).toBeGreaterThan(.12 - WATER_BED.edge - .15);
    }
    expect(bedHeight(d.scene, -32, 26)!).toBeGreaterThan(floor + .3);
    expect(bedHeight(d.scene, 0, 0)).toBeUndefined();
    const bed = d.scene.getObjectByName('water-bed') as THREE.Mesh;
    bed.geometry.computeBoundingBox(); expect(bed.geometry.boundingBox!.max.y).toBeLessThan(.12);
    // Looked at, never struck: a round stops at the surface above it.
    expect(new THREE.Raycaster(new THREE.Vector3(-32, 5, 0), new THREE.Vector3(0, -1, 0)).intersectObject(bed)).toEqual([]);
    // It is still the district's primary surface, now one the refraction snapshot is taken for.
    expect(primaryWaterSurface(d.scene)!.material).toBe(lake); expect(waterSurfaceLevel(primaryWaterSurface(d.scene)!).height).toBeCloseTo(.12, 6);
    d.world.dispose();
    expect([d.disposed, lake.transparent, lake.depthWrite, lake.uniforms.uClarity.value, d.scene.getObjectByName('water-bed')]).toEqual([true, false, true, 1, undefined]);
    lake.dispose();
  });
  it('joins water at different heights on one floor, and gives a raised pool a shallow basin', () => {
    const sea = createDistrictWater('#3f7e95', { sun, background: '#b9dcea' });
    const d = district((_, slab) => { slab(sea, 0, .04, 0, 40, .2, 40); slab(sea, 40, -.22, 0, 40, .2, 40); slab(sea, 0, 21.9, 80, 8, .2, 8); });
    const floor = -.12 - WATER_BED.depth;
    expect(bedHeight(d.scene, 0, 0)).toBeCloseTo(floor, 5); expect(bedHeight(d.scene, 40, 0)).toBeCloseTo(floor, 5);
    // No bank where the strait meets the sea beyond it.
    expect(bedHeight(d.scene, 19, 0)!).toBeLessThan(floor + .05);
    expect(bedHeight(d.scene, 0, 80)).toBeCloseTo(22 - WATER_BED.poolDepth, 5);
    // The rooftop pool's basin is its own mesh, so nothing spans from the sea floor to the roof.
    const heights = bedsOf(d.scene).map(bed => new THREE.Box3().setFromObject(bed)).map(box => +(box.max.y - box.min.y).toFixed(2)).sort((a, b) => a - b);
    expect(heights).toHaveLength(2); expect(heights[1]).toBeLessThan(WATER_BED.depth + .6);
    d.world.dispose(); sea.dispose();
  });
  it('leaves falls, surfaceless sheets, water drawn onto ground and the bay itself as they were', () => {
    const falls = createDistrictWater('#86b6c6', { sun, background: '#b9dcea', falls: true }), flood = createDistrictWater('#4b8b92', { sun, background: '#b9dcea' });
    const pond = createDistrictWater('#5d8f86', { sun, background: '#b9dcea' }), bay = createWaterMaterial({ deep: '#1d4750', shallow: '#3d7c84', sky: '#8db6d4', horizon: '#557788', sun });
    const lawn = new THREE.MeshStandardMaterial();
    const d = district((scene, slab) => {
      slab(falls, 0, 0, 0, 30, .2, 30); slab(pond, 100, .04, 0, 30, .08, 30); slab(lawn, 100, -.05, 0, 60, .1, 60); slab(bay, -100, 0, 0, 30, .2, 30);
      const sheet = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)), flood); scene.add(sheet);
    });
    expect([falls.transparent, flood.transparent, pond.transparent, bay.transparent]).toEqual([false, false, false, true]);
    expect([pond.userData.bedded, bay.userData.bedded, bay.uniforms.uClarity.value]).toEqual([undefined, undefined, .62]);
    expect(d.scene.getObjectByName('water-bed')).toBeUndefined();
    d.world.dispose(); for (const m of [falls, flood, pond, bay, lawn]) m.dispose();
  });
  it('beds the open water of every district that has room for one', () => {
    const bedded: string[] = [];
    for (const region of REGIONS) {
      const world = region.build(), primary = primaryWaterSurface(world.scene), beds = bedsOf(world.scene);
      if (beds.length && primary?.material.userData.bedded) {
        bedded.push(region.id);
        expect(primary.material.transparent).toBe(true);
        expect(beds.reduce((sum, bed) => sum + bed.geometry.index!.count / 3, 0)).toBeLessThan(40_000);
      }
      world.dispose();
    }
    expect(bedded).toEqual(['raffles-place', 'jurong-lake', 'changi', 'upper-thomson', 'punggol', 'harbourfront', 'geylang', 'tuas', 'woodlands', 'tampines', 'toa-payoh', 'bukit-timah', 'bishan', 'yishun', 'pulau-ubin']);
  }, 120_000);
});
