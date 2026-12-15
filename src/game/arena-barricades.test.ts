import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TDM_AREAS } from './arena-match';
import { BOUNDARY_SIDES, boundaryFrame } from './district-boundaries';
import { buildDistrictWorld } from './district-world';
import { buildHardpointWorld } from './hardpoint-world';
import { createSceneCover } from './scene-cover';
import { buildTeamDeathmatchWorld } from './team-deathmatch-world';

describe.each([
  { name: 'Hardpoint', build: buildHardpointWorld },
  { name: 'Free for All', build: () => buildDistrictWorld('marina-bay', undefined, { barricades: true }) },
  ...TDM_AREAS.map(area => ({ name: area.name, build: () => buildTeamDeathmatchWorld(area.id) })),
])('$name perimeter', ({ build }) => {
  it('places solid, depth-tested barricades just beyond each movement limit', () => {
    const world = build();
    const barricades = world.scene.getObjectByName('Arena barricades')!;
    try {
      expect(barricades).toBeDefined();
      expect(world.scene.getObjectByName('Team combat perimeter')).toBeUndefined();
      barricades.traverse(object => {
        if (object instanceof THREE.Mesh) {
          expect(object.material.depthTest).toBe(true);
          expect(object.material.transparent).toBe(false);
        }
      });
      // Isolate the perimeter to exercise the same cover trace used by arena combat.
      const scene = new THREE.Scene();
      scene.add(barricades);
      const cover = createSceneCover(scene);
      const backdrop = world.scene.getObjectByName('district-boundaries')!;
      world.scene.updateMatrixWorld(true);
      const backdropRay = new THREE.Raycaster(undefined, undefined, 0, 3);
      for (const side of BOUNDARY_SIDES) {
        const { axis, direction, fixed, min, max } = boundaryFrame(world.bounds, side);
        const heading = { x: axis === 'x' ? direction : 0, y: 0, z: axis === 'z' ? direction : 0 };
        for (let along = min + .25; along < max; along += .5) {
          // At eye height over the footing of the panel there: on a hillside (Queenstown) each six-metre panel
          // stands on the ground at its own middle, as addPerimeterBarricades places it.
          const count = Math.ceil((max - min) / 6), length = (max - min) / count, middle = min + (Math.floor((along - min) / length) + .5) * length;
          const footing = axis === 'x' ? world.bounds.groundHeight?.(fixed, middle) : world.bounds.groundHeight?.(middle, fixed);
          const start = { x: axis === 'x' ? fixed - direction : along, y: (footing ?? 0) + 1.7, z: axis === 'z' ? fixed - direction : along };
          const distance = cover.distance(start, heading, 2);
          expect(distance).toBeGreaterThanOrEqual(1);
          expect(distance).toBeLessThan(1.25);
        }
        const mid = (min + max) / 2;
        const start = { x: axis === 'x' ? fixed - direction : mid, z: axis === 'z' ? fixed - direction : mid };
        backdropRay.ray.origin.set(start.x, (world.bounds.groundHeight?.(start.x, start.z) ?? 0) + 1.7, start.z);
        backdropRay.ray.direction.set(heading.x, 0, heading.z);
        expect(backdropRay.intersectObject(backdrop)).toHaveLength(0);
        const end = world.move(start, heading.x * 2, heading.z * 2, .4, []);
        expect(end[axis]).toBeCloseTo(fixed - direction * .6);
      }
    } finally {
      world.dispose();
    }
    expect(barricades.parent).toBeNull();
  });
});
