import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { readdirSync, readFileSync } from 'node:fs';
import { getRegion, regionObjective, regionResetLabel, REGION_IDS, REGIONS, type RegionDefinition } from './regions';
import { locations } from '../data/locations';
import { getFpsDistrict } from './fps-districts';
import { ZONE_LOOT_RULES } from './expedition-loot';
import { getWorldZone } from './world-zones';
import type { Obstacle } from './region-collision';
import { LOOK_PRESETS, MARINA_LOOK, type DistrictLook } from './district-look';

const CAR_RADIUS = 1.35;

/** Collision-aware flood fill from the spawn, on the car's wider clearance. */
function reachable(region: RegionDefinition, obstacles: readonly Obstacle[], targets: readonly { x: number; z: number }[]) {
  const queue = [{ x: region.spawn.x, z: region.spawn.z }], seen = new Set([`${region.spawn.x},${region.spawn.z}`]);
  const pending = new Set(targets);
  for (let i = 0; i < queue.length && pending.size; i++) {
    const point = queue[i];
    for (const target of pending) if (Math.hypot(point.x - target.x, point.z - target.z) < 3) pending.delete(target);
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
      const x = point.x + dx, z = point.z + dz, key = `${x},${z}`;
      if (seen.has(key) || !region.canOccupy(x, z, CAR_RADIUS, obstacles)) continue;
      const end = region.move(point, dx, dz, CAR_RADIUS, obstacles);
      if (Math.hypot(end.x - x, end.z - z) > 0.01) continue;
      seen.add(key); queue.push({ x, z });
    }
  }
  return pending;
}

it('registers every playable district exactly once, in picker order', () => {
  expect(REGIONS.map(region => region.id)).toEqual([...REGION_IDS]);
  expect(locations.map(location => location.id)).toEqual([...REGION_IDS]);
  expect(new Set(REGIONS.map(region => region.className)).size).toBe(REGIONS.length);
  expect(new Set(REGIONS.map(region => region.modeName)).size).toBe(REGIONS.length);
  for (const region of REGIONS) {
    expect(getWorldZone(region.id).spawn).toMatchObject(region.spawn);
    expect(ZONE_LOOT_RULES[region.id], region.id).toBeDefined();
    expect(getFpsDistrict(region.id).targets.length, region.id).toBe(8);
    expect(regionResetLabel(region)).toContain(region.shortName);
    expect(regionObjective(region, 0)).toContain(String(region.stamps.length));
    expect(regionObjective(region, region.stamps.length)).toContain('Shiok');
  }
});

/**
 * The provenance split is the project's load-bearing claim about these scenes,
 * so it is asserted from the built scenes rather than left to prose that goes
 * stale every time a district lands. Original districts retain their reviewed features; newer feature claims must
 * have accepted image evidence. Capturing an image alone does not qualify.
 */
const ORIGINAL_REFERENCE_REGIONS = ['marina-bay', 'raffles-place', 'queenstown'];

it('backs newly reference-informed scene features with accepted image reviews', () => {
  for (const region of REGIONS) {
    const world = region.build();
    try {
      const features = world.scene.userData.referenceFeatures;
      expect(Array.isArray(features), `${region.id} records referenceFeatures`).toBe(true);
      if (ORIGINAL_REFERENCE_REGIONS.includes(region.id)) {
        expect(features.length, `${region.id} retains reviewed features`).toBeGreaterThan(0);
      } else if (features.length) {
        const dir = new URL(`../../reconstruction/${region.id}/references/`, import.meta.url);
        const reviewed = readdirSync(dir).filter(name => name.endsWith('.json')).map(name =>
          JSON.parse(readFileSync(new URL(name, dir), 'utf8')),
        ).filter(item => item.sha256 && item.visualReview?.status === 'accepted');
        expect(reviewed.length, `${region.id} has an accepted image, not just a capture plan`).toBeGreaterThan(0);
      }
      // Source-linked learning catalogs are separate from geometric reference coverage.
      expect(region.hasGuide, `${region.id} hasGuide`).toBe(['raffles-place', 'queenstown'].includes(region.id));
    } finally { world.dispose(); }
  }
  // Every district's first build: those at street level cut their street ground then (docs/STREET-LEVEL.md).
}, 180000);

describe.each(REGIONS.map(region => [region.id] as const))('%s', id => {
  const region = getRegion(id);

  it('keeps the spawn, stamps, checkpoints and FPS range drivable and connected', () => {
    const world = region.build();
    try {
      expect(region.stamps.length).toBeGreaterThanOrEqual(8);
      expect(new Set(region.stamps.map(stamp => stamp.name)).size).toBe(region.stamps.length);
      expect(world.stamps).toHaveLength(region.stamps.length);
      expect(region.canOccupy(region.spawn.x, region.spawn.z, CAR_RADIUS, world.obstacles)).toBe(true);
      const district = getFpsDistrict(id), zone = getWorldZone(id);
      const targets = [...region.stamps, ...zone.encounterSpawns, district.spawn, ...Object.values(district.vehicles)];
      for (const target of targets) expect(region.canOccupy(target.x, target.z, CAR_RADIUS, world.obstacles), JSON.stringify(target)).toBe(true);
      expect([...reachable(region, world.obstacles, targets)], 'unreachable positions').toEqual([]);
      world.animate(12);
      expect(world.stamps.every(stamp => Number.isFinite(stamp.position.y))).toBe(true);
    } finally { world.dispose(); }
  }, 45000);

  it('keeps every displayed road drivable along its whole length', () => {
    const world = region.build();
    try {
      for (const road of region.mapRoads) for (let i = 1; i < road.points.length; i++) {
        const a = road.points[i - 1], b = road.points[i];
        const length = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.ceil(length / 2);
        // Perpendicular offsets allow a central median (viaduct piers, planting)
        // while still proving a car can follow the street from end to end.
        const nx = -(b.z - a.z) / length, nz = (b.x - a.x) / length;
        for (let n = 0; n <= steps; n++) {
          const x = a.x + (b.x - a.x) * n / steps, z = a.z + (b.z - a.z) * n / steps;
          const lane = [0, 4, -4, 6, -6].some(offset => region.canOccupy(x + nx * offset, z + nz * offset, CAR_RADIUS, world.obstacles));
          expect(lane, JSON.stringify({ x, z })).toBe(true);
        }
      }
    } finally { world.dispose(); }
  });

  it('batches its authored geometry and disposes without leaking draw calls', () => {
    const world = region.build();
    try {
      const drawn = world.scene.children.reduce((total, child) =>
        total + (child instanceof THREE.InstancedMesh ? child.count : child instanceof THREE.Mesh ? 1 : 0), 0);
      expect(drawn).toBeGreaterThan(400);
      // Every district shares the look's lighting language through a named preset (docs/DISTRICTS.md).
      const look = world.scene.userData.districtLook as DistrictLook | undefined;
      expect(look?.preset, `${id} picks a look preset`).toBeDefined();
      expect(LOOK_PRESETS[look!.preset!], `${id} preset exists`).toBeDefined();
      if (id === 'marina-bay') expect(look).toBe(MARINA_LOOK); else expect(look!.skyTint, `${id} keeps its own sky hue`).toHaveLength(3);
      // Draw-call guard. Marina, the largest district, sits near 265 children since its west bank became
      // city blocks, a river and curved streets (marina-west-bank); it was near 250 before. Planting its gardens
      // with the island's species (plant-models, palm-models; marina-gardens) added about twenty batches.
      expect(world.scene.children.filter(child => child.name !== 'Near leaves' && child.name !== 'district-passages' && child.name !== 'Live prop cover').length).toBeLessThan(292);
      // The roads into the next districts are one group of their own, not counted here.
      // Trees close by draw one batch more for each shape of tree (leaf-near.ts), counted here on their own.
      expect(world.scene.getObjectByName('Near leaves')?.children.length ?? 0).toBeLessThan(26);
      expect(region.bounds.maxX).toBeGreaterThan(region.bounds.minX);
      expect(region.bounds.maxZ).toBeGreaterThan(region.bounds.minZ);
      for (const stamp of region.stamps) {
        expect(stamp.x, stamp.name).toBeGreaterThan(region.bounds.minX);
        expect(stamp.x, stamp.name).toBeLessThan(region.bounds.maxX);
        expect(stamp.z, stamp.name).toBeGreaterThan(region.bounds.minZ);
        expect(stamp.z, stamp.name).toBeLessThan(region.bounds.maxZ);
      }
    } finally { world.dispose(); }
  });
});
