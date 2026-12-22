import * as THREE from 'three';
import { afterAll, expect, it } from 'vitest';
import { SENTOSA_BOUNDS } from './sentosa-scene';
import { SENTOSA_BEACH, sentosaBeachHeight } from './sentosa-beach';
import { SENTOSA_LANES } from './sentosa-ground';
import { SENTOSA_LANDING_SITES } from './naval-landing-sites';
import { seaDistance } from './sentosa-layout';
import { createVerticalMovement } from './vertical-movement';
import { createArena } from './arena-rules';
import { createRegionMovement } from './region-collision';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { isWaterObject, primaryWaterSurface } from './water';
import { getRegion } from './regions';
import { createRainReceivers } from './rain-receivers';

/** How far south the sea's edge is at `x`. */
const SHORE = (x: number) => { let z = 120; while (seaDistance(x, z) < 0) z += .1; return z; };
const world = getRegion('sentosa').build(); world.scene.updateMatrixWorld(true);
afterAll(() => world.dispose());
const movement = createVerticalMovement({ bounds: SENTOSA_BOUNDS, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });

it('renders exactly the same sand profile used for walking, with no opaque fill above the shelf', () => {
  for (const [x, z] of [[-146, 152], [8, 150], [2.7, 163.4], [-52.4, 166.6], [100, 172], [-178, 164], [124, 172], [-26, 200]]) {
    const y = sentosaBeachHeight(x, z)!;
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 8, z), new THREE.Vector3(0, -1, 0));
    const solid = ray.intersectObject(world.scene, true).filter(h => !isWaterObject(h.object));
    expect(solid[0]?.object.name, `${x},${z}`).toBe('sentosa-sandy-shelf');
    expect(solid[0]?.point.y).toBeCloseTo(y, 5);
    expect(SENTOSA_BOUNDS.groundHeight(x, z)).toBeCloseTo(y, 5);
  }
});

it('offers 20–60 cm shallows and a continuous walk from dry sand into the shelf and back', () => {
  // Three metres out from the edge the water is over the ankles, and at the end of the shelf up to the thighs.
  const deep = (x: number, out: number) => SENTOSA_BEACH.surface - sentosaBeachHeight(x, SHORE(x) + out);
  for (const x of [-140, -36, 44]) { expect(deep(x, 3)).toBeGreaterThan(.12); expect(deep(x, 3)).toBeLessThan(.4); }
  // Palawan's lagoon can be waded from side to side.
  for (let z = SHORE(-8) + 1; z < 182; z += 1) expect(sentosaBeachHeight(-8, z), `lagoon ${z}`).toBeGreaterThan(-.5);
  for (const x of [-140, -36, 44]) for (const radius of [.38, .65]) {
    const dry = SHORE(x) - 4;
    let state = { x, y: sentosaBeachHeight(x, dry), z: dry, velocityY: 0 };
    for (const direction of [1, -1]) for (let i = 0; i < 52; i++) {
      const target = state.z + direction * .25;
      state = movement.move(state, 0, direction * .25, 1 / 30, radius, 1.8);
      expect(state.z).toBeCloseTo(target, 5);
      // Small downhill drops settle under gravity without entering the ground.
      state = movement.move(state, 0, 0, .2, radius, 1.8);
      expect(state.y).toBeCloseTo(sentosaBeachHeight(x, state.z), 3);
    }
    expect(state.z).toBeCloseTo(dry);
  }
});

it('keeps deep water and both landing channels blocked while their dry ramp endpoints stay supported', () => {
  // The landing sites are plain numbers for the server's sake: they must sit where the drawn shore is.
  expect(SENTOSA_LANDING_SITES.map(site => ({ x: site.berth.x, shore: site.water.minZ }))).toEqual(SENTOSA_LANES);
  for (const { x, shore } of SENTOSA_LANES) {
    expect(sentosaBeachHeight(x, shore + 5)).toBeLessThan(-2);
    expect(movement.canOccupy(x, 0, shore + 5)).toBe(false);
    expect(movement.supportHeight(x, shore - 4, .5)).toBeCloseTo(.33);
  }
  // Between the bays and in the marina it is too deep to stand; on a pontoon it is not.
  expect(movement.canOccupy(-80, -.6, 205)).toBe(false);
  expect(movement.canOccupy(226, -1, 100)).toBe(false);
  expect(movement.canOccupy(218.5, SENTOSA_BOUNDS.groundHeight(218.5, 150), 150)).toBe(true);
});

it('selects and animates Sentosa water for the same Ultra pipeline as Marina', () => {
  const sea = primaryWaterSurface(world.scene)!;
  expect(sea.name).toBe('sentosa-beach-water'); expect(isWaterObject(sea)).toBe(true);
  world.animate(7.5); expect(sea.material.uniforms.uTime.value).toBe(7.5);
  expect(sea.position.y).toBe(SENTOSA_BEACH.surface);
  expect(sea.renderOrder).toBe(1);
});

it('keeps grass and rain ripples off dry sand in the registered district', () => {
  const cover = world.scene.userData.groundCover, rain = createRainReceivers(world.scene);
  const x = -30, shore = SHORE(x);
  for (const z of [shore - 6, shore + 2, shore + 6, shore + 9]) {
    expect(cover.sample(x, z).grass).toBe(false);
    expect(cover.sample(x, z).y).toBeCloseTo(sentosaBeachHeight(x, z), 4);
  }
  expect(rain.water(x, shore - 6)).toBeNull();
  expect(rain.water(x, shore + 6)).toBeGreaterThan(0);
});

it('lands a jump back on the submerged sand instead of hovering at world zero', () => {
  const x = -30, z = SHORE(x) + 6, y = sentosaBeachHeight(x, z);
  let state = { x, z, y, velocityY: 5.2 };
  for (let i = 0; i < 120; i++) state = movement.move(state, 0, 0, 1 / 60);
  expect(state.y).toBeCloseTo(y); expect(state.velocityY).toBe(0);
});

it('accepts supported wading and prone height below world zero on the shared-game authority', () => {
  const x = -30, dry = SHORE(x) - 4;
  const terrain = { bounds: SENTOSA_BOUNDS, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) };
  const arena = createArena(world.obstacles, 0, 'mixed', { bounds: SENTOSA_BOUNDS, move: createRegionMovement(SENTOSA_BOUNDS).move, spawns: [{ x, z: dry }], playerSpawn: { x, z: dry } }, undefined, terrain);
  arena.addPlayer('wader', 'Wader', 0, 0, undefined, undefined, true);
  let state = { x, z: dry, y: sentosaBeachHeight(x, dry), velocityY: 0 };
  for (let i = 0; i < 160; i++) {
    state = movement.move(state, 0, .08, .025);
    arena.step(.025);
    arena.setInput('wader', { x: state.x, y: state.y + 1.75, z: state.z, yaw: 0, pitch: 0, weapon: 0, playing: true });
  }
  let actor = arena.snapshot().actors[0];
  expect(actor.z).toBeCloseTo(dry + 12.8); expect(actor.y).toBeCloseTo(state.y + 1.75);
  arena.setInput('wader', { ...actor, y: state.y + .55, prone: true, playing: true });
  actor = arena.snapshot().actors[0];
  expect(actor.prone).toBe(true); expect(actor.y).toBeCloseTo(state.y + .55);
});
