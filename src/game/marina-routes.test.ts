import { afterAll, beforeAll, expect, it } from 'vitest';
import { buildDistrictWorld } from './district-world';
import { getWalkSurfaces, getTraversalObstacles, surfaceContains } from './vertical-routes';
import { createVerticalMovement } from './vertical-movement';
import { createVerticalNavigator } from './vertical-navigation';
import { createSwimmingMovement } from './swimming';
import { verticalVehicleObstacles } from './vertical-vehicle-obstacles';
import { overlapsObstacle } from './region-collision';
import { canPaddle, MARINA_BRIDGE_PIERS } from './marina-water';
import { MARINA_MAP_ROADS, MARINA_SPAWN } from './marina-scene';
import { MARINA_ESPLANADE, MARINA_HELIX, MARINA_LAWN } from './marina-routes';
import { marinaHelixAt, marinaHelixZ } from './marina-helix';
import { MARINA_COMBAT_ANCHORS } from './marina-combat';
import { MARINA_STAMPS } from '../data/region-stamps';
import { MARINA_KERBED } from './marina-streets';
import { getFpsDistrict } from './fps-districts';
import { REGION_SECTORS } from '../data/region-sectors';
import { WORLD_ZONES } from './world-zones';

let world: ReturnType<typeof buildDistrictWorld>, movement: ReturnType<typeof createVerticalMovement>, nav: ReturnType<typeof createVerticalNavigator>;
beforeAll(() => {
  world = buildDistrictWorld('marina-bay');
  const config = { bounds: world.bounds, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) };
  movement = createVerticalMovement(config); nav = createVerticalNavigator(config);
});
afterAll(() => world.dispose());

type Point = { x: number; y: number; z: number };
function walk(from: Point, ...legs: { x: number; z: number }[]) {
  let state = { ...from, velocityY: 0 };
  for (const to of legs) {
    const count = Math.max(1, Math.ceil(Math.hypot(to.x - state.x, to.z - state.z) / .1)), dx = (to.x - state.x) / count, dz = (to.z - state.z) / count;
    for (let i = 0; i < count; i++) state = movement.move(state, dx, dz, .025, .4, 1.8);
  }
  return state;
}

/** The bridge's centre line between two x values, as legs to walk. */
const along = (from: number, to: number) => Array.from({ length: 12 }, (_, i) => { const p = marinaHelixAt(from + (to - from) * (i + 1) / 12); return { x: p.x, z: p.z }; });
it('crosses the bay on the bowed Helix Bridge from quay to quay, on foot', () => {
  const h = MARINA_HELIX, run = h.width / 2 + h.stairRun + 1, west = { x: -h.stairX, y: 0, z: h.west + run };
  const end = walk(west, { x: -h.stairX, z: h.west }, ...along(-h.stairX, h.stairX), { x: h.stairX, z: h.east + run });
  expect(end.x).toBeCloseTo(h.stairX, 1); expect(end.z).toBeCloseTo(h.east + run, 1); expect(end.y).toBeCloseTo(0, 1);
  const top = walk(west, { x: -h.stairX, z: h.west }, ...along(-h.stairX, 0));
  expect(top.y).toBeCloseTo(h.deck, 2); expect(top.z).toBeCloseTo(h.mid, 1);
  // The bow is real: the middle is further south than either landing, and the east landing is further north than the west.
  expect(h.mid).toBeGreaterThan(h.west + 3); expect(h.west).toBeGreaterThan(h.east + 3);
  // Both stairs at the east landing work, and the shore walk continues under the landing.
  const north = walk({ x: h.stairX, y: h.deck, z: h.east }, { x: h.stairX, z: h.east - run });
  expect(north.y).toBeCloseTo(0, 1);
  const under = walk({ x: 55.5, y: 0, z: h.east + 6 }, { x: 55.5, z: h.east - 6 });
  expect(under.z).toBeCloseTo(h.east - 6, 1); expect(under.y).toBeCloseTo(0, 2);
});

it('rails the bowed deck all the way along, open only at the stairs and the pods', () => {
  const h = MARINA_HELIX;
  // Walking straight at either side of the deck, on the swing and on the straights, ends at the rail and still on the deck.
  for (const x of [-50, -38, -27, -18, 0, 16, 25, 33, 41, 48]) for (const side of [-1, 1]) {
    if (side > 0 && Math.abs(x) < 12) continue; // the terrace stair and the pods are on the south side of the middle
    if (Math.abs(x) > h.stairX - 3 && (side > 0 || x > 0)) continue; // stair heads
    const p = marinaHelixAt(x), out = walk({ x: p.x, y: h.deck, z: p.z }, { x: p.x - p.dz * side * 5, z: p.z + p.dx * side * 5 });
    expect(out.y, `${x} ${side}`).toBeCloseTo(h.deck, 2);
    expect(Math.hypot(out.x - p.x, out.z - p.z), `${x} ${side}`).toBeLessThan(h.width / 2);
  }
  // The ends are shut too.
  for (const side of [-1, 1]) expect(Math.abs(walk({ x: side * 53, y: h.deck, z: side < 0 ? h.west : h.east }, { x: side * 58, z: side < 0 ? h.west : h.east }).x)).toBeLessThan(h.halfSpan);
  // The stair to the Merlion terrace leaves from the middle of the south side.
  const down = walk({ x: 0, y: h.deck, z: h.mid }, { x: 0, z: h.mid + h.width / 2 + h.stairRun + .05 });
  expect(down.y).toBeCloseTo(0, 1);
});

it('gives bots the bridge as a route between the shores', () => {
  const h = MARINA_HELIX, route = nav.route({ x: -h.stairX, y: 0, z: h.west + 13 }, { x: 8, y: h.deck, z: h.mid + h.width / 2 + 1.5 });
  expect(route.length).toBeGreaterThan(1);
  expect(route.at(-1)!.y).toBeCloseTo(h.deck);
  // And all the way over: up one shore's stair, round the bow and down the other's.
  const over = nav.route({ x: -h.stairX, y: 0, z: h.west + 13 }, { x: h.stairX, y: 0, z: h.east + 13 });
  expect(over.length).toBeGreaterThan(3); expect(Math.max(...over.map(p => p.y))).toBeCloseTo(h.deck);
});

it('keeps boats off the bridge piers and lets them pass under the deck', () => {
  for (const pier of MARINA_BRIDGE_PIERS) expect(canPaddle((pier.minX + pier.maxX) / 2, (pier.minZ + pier.maxZ) / 2, 0)).toBe(false);
  for (const x of [-12, 11, 44]) expect(canPaddle(x, marinaHelixZ(x), 0), `${x}`).toBe(true);
});

it('climbs the Esplanade steps tier by tier, and is stopped by the planted blocks', () => {
  const e = MARINA_ESPLANADE;
  const terrace = walk({ x: -15, y: 0, z: e.foot + 4 }, { x: -15, z: -88 });
  expect(terrace.y).toBeCloseTo(e.terrace.y, 2);
  const concourse = walk({ x: -15, y: 0, z: e.foot + 4 }, { x: -15, z: -98 });
  expect(concourse.y).toBeCloseTo(e.concourse.y, 2); expect(concourse.z).toBeCloseTo(-98, 1);
  const route = nav.route({ x: -24, y: 0, z: e.plazaZ - 4 }, { x: -15, y: e.concourse.y, z: -98 });
  expect(route.length).toBeGreaterThan(0); expect(route.at(-1)!.y).toBeCloseTo(e.concourse.y);
  const [from, to] = e.lowerBlocks[0], blocked = walk({ x: (from + to) / 2, y: 0, z: e.foot + 4 }, { x: (from + to) / 2, z: -88 });
  expect(blocked.z).toBeGreaterThan(e.foot); expect(blocked.y).toBeCloseTo(0, 2);
  for (const [x, z] of [[e.minX - 7, -108], [e.maxX + 7, -108], [-15, e.concourse.maxZ - 8]]) {
    const up = walk({ x, y: 0, z }, { x: x < e.minX ? e.minX + 2 : x > e.maxX ? e.maxX - 2 : x, z: Math.max(z, e.concourse.maxZ + 2) });
    expect(up.y, `${x},${z}`).toBeCloseTo(e.concourse.y, 2);
  }
});

it('raises the east promenade lawn above the boardwalk, with steps and ramps', () => {
  // Walk behind the palms, which stand along the middle of the lawn.
  const l = MARINA_LAWN, z = l.maxZ - 1.4;
  expect(walk({ x: 29, y: 0, z: l.foot - 2 }, { x: 29, z }).y).toBeCloseTo(l.y, 2);
  const across = walk({ x: l.minX - l.ramp - 2, y: 0, z }, { x: l.maxX + l.ramp + 2, z: z });
  expect(across.x).toBeCloseTo(l.maxX + l.ramp + 2, 1); expect(across.y).toBeCloseTo(0, 2);
  // From the road side it is a wall.
  expect(walk({ x: 30, y: 0, z: l.maxZ + 1.4 }, { x: 30, z }).z).toBeGreaterThan(l.maxZ);
});

it('boards the Flyer from the forecourt and walks the ring round the wheel', () => {
  const ring = walk({ x: 154.8, y: 0, z: -141 }, { x: 154.8, z: -152.5 }, { x: 141, z: -152.5 }, { x: 141, z: -167.6 }, { x: 172, z: -167.6 }, { x: 172, z: -155.5 }, { x: 177, z: -156 });
  expect(ring.y).toBeCloseTo(3, 2); expect(ring.x).toBeCloseTo(177, 1);
  expect(walk({ x: 129.5, y: 0, z: -160.25 }, { x: 141, z: -160.25 }).y).toBeCloseTo(3, 2);
  // The undercroft stays open at ground level, through to the stamp under the wheel.
  const stamp = MARINA_STAMPS.find(s => s.name === 'Observation wheel')!;
  const under = walk({ x: 142, y: 0, z: -146 }, { x: 142, z: -160 }, { x: stamp.x, z: stamp.z });
  expect(Math.hypot(under.x - stamp.x, under.z - stamp.z)).toBeLessThan(.5); expect(under.y).toBeCloseTo(0, 2);
  const route = nav.route({ x: 154.8, y: 0, z: -141 }, { x: 168, y: 9, z: -153.5 });
  expect(route.length).toBeGreaterThan(1);
});

it('leaves every road, spawn, stamp, range target and combat anchor on open ground', () => {
  const surfaces = getWalkSurfaces(world.scene), vehicle = verticalVehicleObstacles({ surfaces, traversalObstacles: getTraversalObstacles(world.scene) });
  const routes = new Set(['helix-bridge', 'esplanade-terraces', 'promenade-lawn', 'flyer-terminal']);
  const raised = surfaces.filter(s => routes.has(s.routeId));
  expect(raised.length).toBeGreaterThan(20);
  for (const road of MARINA_MAP_ROADS) for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1], b = road.points[i], count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2);
    for (let n = 0; n <= count; n++) {
      const x = a.x + (b.x - a.x) * n / count, z = a.z + (b.z - a.z) * n / count;
      expect(vehicle.some(o => overlapsObstacle(o, x, z, 1.35)), `road ${x},${z}`).toBe(false);
    }
  }
  const district = getFpsDistrict('marina-bay');
  for (const p of [MARINA_SPAWN, district.spawn, ...district.targets, ...MARINA_STAMPS]) {
    expect(movement.canOccupy(p.x, 0, p.z, .4, 1.8), JSON.stringify(p)).toBe(true);
    // A stamp over a road (Bay crossing, on Esplanade Drive) has the carriageway under it, a kerb down.
    expect(movement.supportHeight(p.x, p.z, .01, .4, 1.8), JSON.stringify(p)).toBeCloseTo(MARINA_KERBED.height(p.x, p.z), 6);
  }
  // Authored ground points are placed at y = 0: none may sit inside a terrace or on a stair.
  const zone = WORLD_ZONES.find(z => z.id === 'marina-bay')!;
  const ground = [...MARINA_COMBAT_ANCHORS, ...REGION_SECTORS['marina-bay'].flatMap(s => s.anchors), ...zone.encounterSpawns, ...Object.values(district.vehicles)];
  for (const p of ground) for (const s of raised)
    expect(Math.max(s.startHeight, s.endHeight) < 2.2 && surfaceContains(s, p.x, p.z, .5), `${JSON.stringify(p)} in ${s.id}`).toBe(false);
  // Sector anchors and encounter spawns must also clear stair feet and their low headroom.
  for (const p of [...REGION_SECTORS['marina-bay'].flatMap(s => s.anchors), ...zone.encounterSpawns])
    expect(movement.canOccupy(p.x, 0, p.z, .4, 1.8), JSON.stringify(p)).toBe(true);
});

it('walks the bridge deck at full speed in the player movement that knows about water', () => {
  const swim = createSwimmingMovement({ bounds: world.bounds, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
  const h = MARINA_HELIX;
  // One second of 5 m/s walking in 60 frames along the swing, over open water all the way.
  const from = marinaHelixAt(-30);
  let state = { x: from.x, y: h.deck, z: from.z, velocityY: 0 }, swimming = false;
  for (let i = 0; i < 60; i++) { const at = marinaHelixAt(state.x), next = swim.move(state, at.dx * 5 / 60, at.dz * 5 / 60, 1 / 60); swimming ||= next.swimming; state = next; }
  expect(Math.hypot(state.x - from.x, state.z - from.z)).toBeCloseTo(5, 0); expect(state.y).toBeCloseTo(h.deck, 2); expect(swimming).toBe(false);
  expect(Math.abs(state.z - marinaHelixZ(state.x))).toBeLessThan(.3);
  // Jumping the rail still ends in the bay.
  const edge = marinaHelixAt(24);
  let fall = { x: edge.x, y: h.deck + 1.3, z: edge.z + h.width / 2 + .8, velocityY: 0 }, wet = false;
  for (let i = 0; i < 120 && !wet; i++) { const next = swim.move(fall, 0, .02, 1 / 60); wet = next.swimming; fall = next; }
  expect(wet).toBe(true);
});

it('gives the Helix Bridge a little cover and leaves most of the deck open', async () => {
  const { HELIX_COVER } = await import('./marina-routes');
  // Low planters only, on alternate sides, with a long open run between any two.
  expect(HELIX_COVER.length).toBeLessThanOrEqual(4);
  const xs = HELIX_COVER.map(c => c.x).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(12);
  expect(new Set(HELIX_COVER.map(c => c.side)).size).toBe(2);
  // Clear of the middle, where the terrace stair and the pods leave the deck, and of the landings.
  for (const x of xs) { expect(Math.abs(x)).toBeGreaterThan(MARINA_HELIX.flat + 4); expect(Math.abs(x)).toBeLessThan(MARINA_HELIX.landing - 4); }
});
