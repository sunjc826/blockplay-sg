/**
 * Every district whose streets are laid at street level (street-ground.ts): the carriageway a kerb below the
 * pavements, where the ground's height, the drawn surface, the grass and a walker all agree. A district joins by
 * adding its entry to `DISTRICTS`. Raffles Place has its own, longer test (raffles-kerbs.test.ts).
 */
import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { getRegion } from './regions';
import type { RegionId } from './region-ids';
import { CROSSING, halfWidth, type KerbedStreets } from './kerbed-streets';
import { createVerticalMovement } from './vertical-movement';
import { getTraversalObstacles, getWalkSurfaces, surfaceContains, surfaceHeight } from './vertical-routes';
import type { RegionBounds } from './region-collision';
import { ORCHARD_KERBED } from './orchard-layout';
import { ORCHARD_BOUNDS } from './orchard-scene';
import { TUAS_BOUNDS, TUAS_KERBED } from './tuas-scene';
import { CHANGI_BOUNDS, CHANGI_KERBED } from './changi-scene';
import { BUKIT_TIMAH_BOUNDS, BUKIT_TIMAH_KERBED } from './bukit-timah-scene';
import { JURONG_LAKE_BOUNDS, JURONG_LAKE_KERBED } from './jurong-lake-scene';
import { UPPER_THOMSON_BOUNDS, UPPER_THOMSON_KERBED } from './upper-thomson-scene';
import { SENTOSA_BOUNDS, SENTOSA_KERBED } from './sentosa-scene';
import { HARBOURFRONT_BOUNDS, HARBOURFRONT_KERBED } from './harbourfront-scene';
import { WOODLANDS_BOUNDS, WOODLANDS_KERBED } from './woodlands-scene';
import { CHINATOWN_KERBED } from './chinatown-layout';
import { CHINATOWN_BOUNDS } from './chinatown-scene';
import { KAMPONG_GLAM_KERBED } from './kampong-glam-layout';
import { KAMPONG_GLAM_BOUNDS } from './kampong-glam-scene';
import { LITTLE_INDIA_KERBED } from './little-india-layout';
import { LITTLE_INDIA_BOUNDS } from './little-india-scene';
import { GEYLANG_KERBED } from './geylang-layout';
import { GEYLANG_BOUNDS } from './geylang-scene';
import { KATONG_KERBED } from './katong-joo-chiat-layout';
import { KATONG_JOO_CHIAT_BOUNDS } from './katong-joo-chiat-scene';
import { YISHUN_KERBED } from './yishun-layout';
import { YISHUN_BOUNDS } from './yishun-scene';
import { PUNGGOL_KERBED } from './punggol-layout';
import { PUNGGOL_BOUNDS } from './punggol-scene';
import { TOA_PAYOH_KERBED } from './toa-payoh-layout';
import { TOA_PAYOH_BOUNDS } from './toa-payoh-scene';
import { TAMPINES_KERBED } from './tampines-layout';
import { TAMPINES_BOUNDS } from './tampines-scene';
import { BISHAN_KERBED } from './bishan-layout';
import { BISHAN_BOUNDS } from './bishan-scene';
import { bishanGroundHeight } from './bishan-ground';
import { QUEENSTOWN_KERBED } from './queenstown-roads';
import { QUEENSTOWN_BOUNDS } from './queenstown-collision';
import { queenstownTerrainHeight } from './queenstown-terrain';
import { BOTANIC_KERBED } from './botanic-gardens-streets';
import { BOTANIC_GARDENS_BOUNDS } from './botanic-gardens-scene';
import { botanicGroundHeight } from './botanic-gardens-ground';
import { MARINA_KERBED } from './marina-streets';
import { MARINA_BOUNDS } from './marina-collision';

interface District {
  region: RegionId;
  streets: KerbedStreets;
  bounds: RegionBounds;
  /** The pavement's level the street ground was laid at. */
  pave: number;
  /** The ground's own height off the streets, for a district that is not flat. */
  base?: (x: number, z: number) => number;
}
const DISTRICTS: District[] = [
  { region: 'orchard', streets: ORCHARD_KERBED, bounds: ORCHARD_BOUNDS, pave: -0.018 },
  { region: 'tuas', streets: TUAS_KERBED, bounds: TUAS_BOUNDS, pave: .006 },
  { region: 'changi', streets: CHANGI_KERBED, bounds: CHANGI_BOUNDS, pave: .006 },
  { region: 'bukit-timah', streets: BUKIT_TIMAH_KERBED, bounds: BUKIT_TIMAH_BOUNDS, pave: -0.006 },
  { region: 'jurong-lake', streets: JURONG_LAKE_KERBED, bounds: JURONG_LAKE_BOUNDS, pave: .006 },
  { region: 'upper-thomson', streets: UPPER_THOMSON_KERBED, bounds: UPPER_THOMSON_BOUNDS, pave: -0.006 },
  { region: 'sentosa', streets: SENTOSA_KERBED, bounds: SENTOSA_BOUNDS, pave: -0.006 },
  { region: 'harbourfront', streets: HARBOURFRONT_KERBED, bounds: HARBOURFRONT_BOUNDS, pave: .006 },
  { region: 'woodlands', streets: WOODLANDS_KERBED, bounds: WOODLANDS_BOUNDS, pave: .006 },
  { region: 'chinatown', streets: CHINATOWN_KERBED, bounds: CHINATOWN_BOUNDS, pave: -0.018 },
  { region: 'kampong-glam', streets: KAMPONG_GLAM_KERBED, bounds: KAMPONG_GLAM_BOUNDS, pave: -0.018 },
  { region: 'little-india', streets: LITTLE_INDIA_KERBED, bounds: LITTLE_INDIA_BOUNDS, pave: -0.018 },
  { region: 'geylang', streets: GEYLANG_KERBED, bounds: GEYLANG_BOUNDS, pave: -0.018 },
  { region: 'katong-joo-chiat', streets: KATONG_KERBED, bounds: KATONG_JOO_CHIAT_BOUNDS, pave: -0.018 },
  { region: 'yishun', streets: YISHUN_KERBED, bounds: YISHUN_BOUNDS, pave: .006 },
  { region: 'punggol', streets: PUNGGOL_KERBED, bounds: PUNGGOL_BOUNDS, pave: .006 },
  { region: 'toa-payoh', streets: TOA_PAYOH_KERBED, bounds: TOA_PAYOH_BOUNDS, pave: .006 },
  { region: 'tampines', streets: TAMPINES_KERBED, bounds: TAMPINES_BOUNDS, pave: .006 },
  { region: 'bishan', streets: BISHAN_KERBED, bounds: BISHAN_BOUNDS, pave: .006, base: bishanGroundHeight },
  { region: 'queenstown', streets: QUEENSTOWN_KERBED, bounds: QUEENSTOWN_BOUNDS, pave: .006, base: queenstownTerrainHeight },
  { region: 'botanic-gardens', streets: BOTANIC_KERBED, bounds: BOTANIC_GARDENS_BOUNDS, pave: .006, base: botanicGroundHeight },
  { region: 'marina-bay', streets: MARINA_KERBED, bounds: MARINA_BOUNDS, pave: .006 },
];

for (const d of DISTRICTS) describe(`${d.region} streets a kerb below their pavements`, () => {
  const world = getRegion(d.region).build();
  world.scene.updateMatrixWorld(true);
  afterAll(() => world.dispose());
  const field = d.streets.field(), base = d.base ?? (() => 0), height = d.bounds.groundHeight!;
  const { minX, maxX, minZ, maxZ } = d.bounds;
  /** Points across each street, kept clear of its ends, where a dead end or a joining street has its own kerb. */
  const across = function* (offsets: (width: number) => number[]) {
    for (const street of d.streets.streets) for (let i = 2; i < street.line.length - 2; i += 2) {
      const [x0, z0] = street.line[i], [x1, z1] = street.line[i + 1], l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l;
      for (const off of offsets(2 * halfWidth(street, x0, z0))) {
        const x = x0 + nx * off, z = z0 + nz * off;
        if (x < minX + 2 || x > maxX - 2 || z < minZ + 2 || z > maxZ - 2) continue;
        yield { road: street.id, x, z, off };
      }
    }
  };
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  ray.far = 3;
  /** The ground under a point: the first surface a ray finds below knee height, past anything standing there. */
  const look = (x: number, z: number) => { ray.set(new THREE.Vector3(x, base(x, z) + 1.5, z), down); return ray.intersectObjects(world.scene.children, true).find(hit => hit.point.y < base(x, z) + .4); };

  it('reads the carriageway a kerb down for everything that stands on the ground', () => {
    expect(d.streets.drop).toBeCloseTo(.2);
    for (const p of across(w => [0, w / 2 - .3])) expect(height(p.x, p.z) - base(p.x, p.z), JSON.stringify(p)).toBeCloseTo(-d.streets.drop, 6);
  });
  it('shows the tarmac where the carriageway is and the pavement beside it, all along every street', () => {
    const misses: string[] = [], road = d.pave - d.streets.drop;
    for (const p of across(w => [0, w / 2 - .25, -(w / 2 - .25)])) {
      // A bus standing at its stop has its own underside over the road.
      if (world.obstacles.some(o => !o.water && (o.minY ?? 0) < 1 && p.x > o.minX && p.x < o.maxX && p.z > o.minZ && p.z < o.maxZ)) continue;
      const hit = look(p.x, p.z);
      if (!hit || Math.abs(hit.point.y - base(p.x, p.z) - road) > .015) misses.push(`${p.road} ${p.x.toFixed(1)},${p.z.toFixed(1)} ${hit?.point.y} ${hit?.object.name}`);
    }
    for (const p of across(w => [w / 2 + .15, -(w / 2 + .15), w / 2 + 1])) {
      // Clear of every kerb, this street's or one it meets, and of the crossings' dropped kerbs.
      if (field.signed(p.x, p.z) < .1 || d.streets.crossingAt(p.x, p.z, .5)) continue;
      const hit = look(p.x, p.z);
      if (!hit || hit.point.y - base(p.x, p.z) < d.pave - .03) misses.push(`${p.road} pavement ${p.x.toFixed(1)},${p.z.toFixed(1)} ${hit?.point.y}`);
    }
    expect(misses).toEqual([]);
  });
  it('drops the kerb at each crossing, against its own street', () => {
    for (const c of d.streets.crossings) {
      const road = d.streets.streets.findIndex(s => s.id === c.road), nx = -c.tz, nz = c.tx;
      for (const side of [-1, 1]) {
        for (const u of [-CROSSING.half - CROSSING.flare, 0, CROSSING.half + CROSSING.flare]) {
          const x = c.x + c.tx * u + nx * side * (c.half + .1), z = c.z + c.tz * u + nz * side * (c.half + .1);
          expect(field.nearest(x, z), `${c.road} at ${c.x.toFixed(0)},${c.z.toFixed(0)}: ${u}`).toBe(road);
        }
        for (const [depth, drop] of [[.3, -.2], [CROSSING.reach + .3, 0]] as const) {
          const x = c.x + nx * side * (c.half + depth), z = c.z + nz * side * (c.half + depth);
          expect(height(x, z) - base(x, z), `${c.road} ${depth}`).toBeCloseTo(drop, 1);
          const hit = look(x, z);
          expect(hit && hit.point.y - base(x, z) - (d.pave + d.streets.kerbDrop(x, z)), `${c.road} ${depth}`).toBeGreaterThan(-.03);
        }
      }
    }
  });
  it('grows no grass on the carriageway', () => {
    const sample = world.scene.userData.groundCover.sample as (x: number, z: number) => { y: number; grass: boolean };
    const grassy: string[] = [], decks = getWalkSurfaces(world.scene);
    // Where a bridge carries a walk over the road (Bukit Timah's rail truss) the ground cover reads the deck, not the road under it.
    const bridged = (x: number, z: number) => decks.some(s => surfaceContains(s, x, z) && surfaceHeight(s, x, z) > base(x, z) + 2);
    for (const p of across(w => [0, w / 2 - .5, -(w / 2 - .5)])) { if (bridged(p.x, p.z)) continue; const s = sample(p.x, p.z); if (s.grass || s.y - base(p.x, p.z) > -.15) grassy.push(`${p.road} ${p.x.toFixed(1)},${p.z.toFixed(1)} ${s.y.toFixed(3)} ${s.grass}`); }
    expect(grassy).toEqual([]);
  });
  it('lets a player step down off a kerb, across a street and up again', () => {
    const movement = createVerticalMovement({ bounds: d.bounds, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
    // Across each street somewhere in its middle, where nothing stands in the way.
    let crossed = 0;
    for (const street of d.streets.streets) {
      const i = Math.floor(street.line.length / 2), [x0, z0] = street.line[i], [x1, z1] = street.line[i + 1], l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l;
      const span = street.width + 2, steps = Math.ceil(span / .25);
      let state = { x: x0 - nx * span / 2, y: height(x0 - nx * span / 2, z0 - nz * span / 2), z: z0 - nz * span / 2, velocityY: 0 }, blocked = false;
      const heights = new Set<number>();
      for (let s = 0; s < steps; s++) {
        const next = movement.move(state, nx * span / steps, nz * span / steps, 1 / 60, .38, 1.8);
        if (Math.hypot(next.x - state.x - nx * span / steps, next.z - state.z - nz * span / steps) > 1e-3) { blocked = true; break; }
        heights.add(+(next.y - base(next.x, next.z)).toFixed(2)); state = { ...next, velocityY: 0 };
      }
      if (blocked) continue;
      crossed++;
      expect([...heights].filter(h => Math.abs(h) > .01 && Math.abs(h + d.streets.drop) > .01), street.id).toEqual([]);
      expect(heights.has(-+d.streets.drop.toFixed(2)), street.id).toBe(true);
    }
    expect(crossed).toBeGreaterThan(0);
  });
});
