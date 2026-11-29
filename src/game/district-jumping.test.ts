import { expect, it } from 'vitest';
import { getRegion, type RegionId } from './regions';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { createVerticalMovement } from './vertical-movement';
import { INFANTRY_GRAVITY, INFANTRY_JUMP_SPEED } from './fps-movement';

function inDistrict(id: RegionId, check: (movement: ReturnType<typeof createVerticalMovement>) => void) {
  const region = getRegion(id), world = region.build({ barricades: false });
  try {
    check(createVerticalMovement({ bounds: region.bounds, obstacles: world.obstacles,
      surfaces: getPhysicalWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) }));
  } finally {
    world.dispose();
  }
}

it('jumps from the central walkway onto either Raffles grass bed and can take off again', () => {
  inDistrict('raffles-place', move => {
    for (const side of [-1, 1]) {
      let feet = { x: side * 16.6, z: -33, y: 0, velocityY: INFANTRY_JUMP_SPEED };
      for (let frame = 0; frame < 60; frame++) {
        feet = move.move(feet, side * .065, 0, 1 / 60, .38, 1.8, [], INFANTRY_GRAVITY);
      }
      expect(side * feet.x).toBeGreaterThan(18);
      expect(feet.y).toBeCloseTo(.73);
      expect(move.move(feet, 0, 0, .1).grounded).toBe(true);
      expect(move.move({ ...feet, velocityY: INFANTRY_JUMP_SPEED }, 0, 0, .2).y).toBeGreaterThan(1.3);
      expect(move.supportHeight(side * 17.45, -33, 1)).toBeCloseTo(.635);
    }
  });
});

it('lands on the rotated Somerset rim without gaining support in an empty corner', () => {
  inDistrict('orchard', move => {
    const angle = 2 * Math.PI / 7;
    const x = -10 + Math.cos(angle) * 20, z = 92 + Math.sin(angle) * 14;
    expect(move.move({ x, z, y: 1.8, velocityY: -1 }, 0, 0, .6).y).toBeCloseTo(1.2);
    expect(move.supportHeight(x - 2.4, z + 2.4, 1.3, .05)).toBe(0);
  });
});

it('lands on every beach club lounger and the deck between rows', () => {
  inDistrict('sentosa', move => {
    expect(move.supportHeight(2, 56, 1)).toBeCloseTo(.9);
    expect(move.canOccupy(30, .9, 61)).toBe(false);
    for (const x of [4, 17, 30, 43, 56]) {
      for (const [z, top] of [[81, 1.42], [87, .90], [93, 1.42]]) {
        const landing = move.move({ x, z, y: 2.2, velocityY: -1 }, 0, 0, 1);
        expect(landing.grounded).toBe(true);
        expect(landing.y).toBeCloseTo(top);
      }
    }
  });
});

it('grounds a standing player on delivery pallets and on the seat of an estate bench', () => {
  inDistrict('tuas', move => {
    const landing = move.move({ x: 101, z: -173, y: 1, velocityY: -1 }, 0, 0, .8);
    expect(landing.grounded).toBe(true);
    expect(landing.y).toBeCloseTo(.4375);
  });
  inDistrict('orchard', move => {
    const landing = move.move({ x: -144.36, z: -22.24, y: 1.2, velocityY: -1 }, 0, 0, .8);
    expect(landing.grounded).toBe(true);
    expect(landing.y).toBeCloseTo(.5775);
  });
});
