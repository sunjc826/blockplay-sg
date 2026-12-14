import { describe, expect, it } from 'vitest';
import { nearbyRangeSlots, rangeFieldPlan, reclaimRangeHull, RANGE_FIELD, type RangeFieldSetup } from './range-field';
import { createRangeDirector, RANGE_FIELD_RESTAND_SECONDS } from './range-drills';
import { buildDistrictWorld } from './district-world';
import { getFpsDistrict } from './fps-districts';
import { createVerticalMovement } from './vertical-movement';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { verticalVehicleObstacles } from './vertical-vehicle-obstacles';
import { sceneFlightObstacles } from './flight-obstacles';
import { clearVehicleSpawn } from './world-vehicles';
import { zoneSectors, type ZoneSector } from './zone-sectors';
import { WORLD_GATEWAYS, WORLD_ZONES } from './world-zones';

const sector = (id: string, x: number, z: number): ZoneSector => ({ id, name: id.toUpperCase(), bounds: { minX: x - 40, maxX: x + 40, minZ: z - 40, maxZ: z + 40 },
  cover: 'open' as ZoneSector['cover'], lootWeight: 1, anchors: [{ x, z }, { x: x + 20, z }, { x, z: z + 20 }, { x: x - 20, z: z - 20 }] });
const open: RangeFieldSetup = { sectors: [sector('near', 30, 0), sector('east', 300, 0), sector('north', 0, -300), sector('far', 300, -300)],
  spawn: { x: 0, z: 0 }, lane: [{ x: 0, z: -30 }], motorPool: [{ x: -10, z: 4 }, { x: 20, z: 0 }], keepOut: [], canStand: () => true, canPark: () => true };

describe('range field plan', () => {
  it('stands targets in every part of the district but the firing point', () => {
    const { targets } = rangeFieldPlan(open);
    expect(new Set(targets.map(t => t.sector))).toEqual(new Set(['NEAR', 'EAST', 'NORTH', 'FAR']));
    for (const t of targets) expect(Math.hypot(t.x, t.z)).toBeGreaterThanOrEqual(RANGE_FIELD.clearOfSpawn);
    expect(targets.length).toBeLessThanOrEqual(RANGE_FIELD.maxTargets);
  });
  it('parks the hulls far from where they start, clear of each other and of the targets', () => {
    const { pools, targets } = rangeFieldPlan(open);
    expect(pools.map(p => p.id).sort()).toEqual(['east', 'far', 'north']);
    for (const pool of pools) {
      expect(Math.hypot(pool.car!.x - pool.helicopter!.x, pool.car!.z - pool.helicopter!.z)).toBeGreaterThan(10);
      expect(Math.hypot(pool.car!.x - pool.helicopter!.x, pool.car!.z - pool.helicopter!.z)).toBeLessThan(20);
      for (const t of targets) { expect(Math.hypot(t.x - pool.car!.x, t.z - pool.car!.z)).toBeGreaterThan(6); expect(Math.hypot(t.x - pool.helicopter!.x, t.z - pool.helicopter!.z)).toBeGreaterThan(9); }
    }
  });
  it('leaves out ground a dummy or a hull does not fit on', () => {
    expect(rangeFieldPlan({ ...open, canStand: () => false, canPark: () => false })).toEqual({ targets: [], pools: [] });
    const { targets } = rangeFieldPlan({ ...open, keepOut: [{ x: 300, z: -300, radius: 60 }] });
    expect(targets.some(t => t.sector === 'FAR')).toBe(false);
  });
  it('draws the next targets from those nearest the player', () => {
    const targets = [{ x: 0, z: 2 }, { x: 0, z: 10 }, { x: 0, z: 400 }, { x: 0, z: 30 }];
    expect(nearbyRangeSlots(targets, { x: 0, z: 0 }, 0, 2)).toEqual([1, 3]);
    expect(nearbyRangeSlots(targets, { x: 0, z: 390 }, 0, 1)).toEqual([2]);
  });
  it('draws from every target within reach, not only the closest', () => {
    const targets = [{ x: 0, z: 2 }, { x: 0, z: 10 }, { x: 0, z: 400 }, { x: 0, z: 30 }, { x: 0, z: 170 }, { x: 0, z: 181 }];
    expect(nearbyRangeSlots(targets, { x: 0, z: 0 }, 180, 1)).toEqual([1, 3, 4]);
    expect(nearbyRangeSlots(targets, { x: 0, z: 0 }).length).toBe(5);
  });
  it('brings a hull left behind to the parking place nearest the player', () => {
    const home = { x: 0, z: 0 }, east = { x: 300, z: 0 }, places = [home, east];
    expect(reclaimRangeHull({ x: 280, z: 0 }, home, places)).toBe(east);
    expect(reclaimRangeHull({ x: 60, z: 0 }, home, places)).toBeNull();
    expect(reclaimRangeHull({ x: 200, z: 0 }, { x: 240, z: 30 }, places)).toBeNull();
    expect(reclaimRangeHull({ x: 300, z: 3 }, home, places)).toBeNull();
    expect(reclaimRangeHull({ x: 20, z: 0 }, null, places)).toBe(home);
  });
});

describe('range director with a field', () => {
  it('counts only the lane in a classic drill and stands field targets back up', () => {
    const d = createRangeDirector('classic', 12, 7, 8);
    expect(d.view(0)).toMatchObject({ active: 12, goal: 8, cleared: 0 });
    expect(d.eliminate(10, d.slots[10].activation, 1)).toBe(true);
    expect(d.view(1).cleared).toBe(0); expect(d.laneCleared).toBe(false);
    d.step(4); expect(d.slots[10].phase).toBe('cooldown');
    d.step(1 + RANGE_FIELD_RESTAND_SECONDS, [0]); expect(d.slots[10].phase).toBe('cooldown');
    d.step(2 + RANGE_FIELD_RESTAND_SECONDS); expect(d.slots[10].phase).toBe('appearing');
    d.step(3 + RANGE_FIELD_RESTAND_SECONDS); expect(d.slots[10].phase).toBe('active');
    for (let i = 0; i < 8; i++) d.eliminate(i, d.slots[i].activation, 12);
    expect(d.laneCleared).toBe(true); expect(d.view(12).cleared).toBe(8);
    d.step(40); expect(d.slots.slice(0, 8).every(s => s.phase === 'inactive')).toBe(true);
  });
  it('raises continuous targets only among the eligible slots', () => {
    const d = createRangeDirector('continuous', 40, 7, 8);
    for (let time = .1; time < 30; time += .1) {
      d.step(time, [30, 31, 32, 33]);
      const i = d.slots.findIndex(s => s.phase === 'active'); if (i >= 0) d.eliminate(i, d.slots[i].activation, time);
    }
    expect(d.slots.every((s, i) => i < 8 || i >= 30 && i <= 33 || s.activation === 0)).toBe(true);
    expect(d.slots.slice(30, 34).every(s => s.activation > 0)).toBe(true);
    expect(d.view(30).cleared).toBeGreaterThan(5);
  });
  it('stands a target down without counting it when the shooter has moved on', () => {
    const d = createRangeDirector('continuous', 40, 7, 8), live = d.slots.findIndex(s => s.phase === 'appearing');
    expect(live).toBeLessThan(8);
    expect(d.retire(live, 1)).toBe(true); expect(d.retire(live, 1)).toBe(false);
    expect(d.view(1).cleared).toBe(0); expect(d.slots[live].phase).toBe('cooldown');
    d.step(1.1, [20, 21]); expect(d.slots[20].phase === 'appearing' || d.slots[21].phase === 'appearing').toBe(true);
    expect(createRangeDirector('classic', 8, 7).retire(0, 0)).toBe(false);
  });
});

describe('every district', () => {
  it.each(WORLD_ZONES.map(z => z.id))('%s has targets and parking across the map', id => {
    const world = buildDistrictWorld(id), district = getFpsDistrict(id);
    try {
      const terrain = { bounds: world.bounds, obstacles: world.obstacles, surfaces: getPhysicalWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) };
      const movement = createVerticalMovement(terrain), ground = (x: number, z: number) => world.bounds.groundHeight?.(x, z) ?? 0;
      const solid = [...world.obstacles, ...verticalVehicleObstacles(terrain)];
      const flight = [...world.obstacles.map(o => ({ ...o, minY: o.minY ?? 0, maxY: o.maxY ?? 2.5 })), ...getTraversalObstacles(world.scene), ...sceneFlightObstacles(world.scene)];
      const plan = rangeFieldPlan({ sectors: zoneSectors(id), spawn: district.spawn, lane: district.targets, motorPool: [district.vehicles.car, district.vehicles.helicopter],
        keepOut: [{ ...district.spawn, radius: 12 }, ...WORLD_GATEWAYS.filter(g => g.from === id).map(g => ({ ...g.position, radius: g.radius + 6 }))],
        canStand: (x, z) => movement.canOccupy(x, ground(x, z), z, .6, 2) && Math.abs((movement.supportHeight(x, z, ground(x, z) + .1, .5, 2) ?? 100) - ground(x, z)) < .05,
        canPark: (kind, spot) => clearVehicleSpawn(kind, spot, solid, flight, world.bounds) && Math.abs(ground(spot.x + 2, spot.z + 2) - ground(spot.x - 2, spot.z - 2)) < .5 });
      const reach = Math.max(0, ...plan.targets.map(t => Math.hypot(t.x - district.spawn.x, t.z - district.spawn.z)));
      expect(plan.targets.length, id).toBeGreaterThanOrEqual(16);
      expect(district.targets.length + plan.targets.length).toBeLessThanOrEqual(64);
      expect(reach, id).toBeGreaterThan(200);
      expect(plan.pools.filter(p => p.car).length, id).toBeGreaterThanOrEqual(2);
      expect(plan.pools.filter(p => p.helicopter).length, id).toBeGreaterThanOrEqual(2);
    } finally { world.dispose(); }
  }, 60000);
});
