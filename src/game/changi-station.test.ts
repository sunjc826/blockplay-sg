import { beforeAll, expect, it } from 'vitest';
import { STATION_LEVELS as L, STATION_STAIRS } from './changi-station-layout';
import { getRegion } from './regions';
import { getTraversalObstacles, getWalkSurfaces } from './vertical-routes';
import { createVerticalMovement, type VerticalState } from './vertical-movement';
import { createVerticalNavigator } from './vertical-navigation';
import { createSceneCover } from './scene-cover';
import { cellarLightAt } from './cellar-light';

let world: ReturnType<ReturnType<typeof getRegion>['build']>, body: ReturnType<typeof createVerticalMovement>, navigator: ReturnType<typeof createVerticalNavigator>;
beforeAll(() => {
  world = getRegion('changi').build(); const input = { bounds: getRegion('changi').bounds, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) };
  body = createVerticalMovement(input); navigator = createVerticalNavigator(input, []);
}, 300_000);
/** Walks in straight lines between places, falling where there is nothing underfoot. */
function walk(from: [number, number, number], ...to: [number, number][]): VerticalState & { stuck?: [number, number] } {
  let s: VerticalState = { x: from[0], y: from[1], z: from[2], velocityY: 0 };
  for (const [x, z] of to) {
    for (let i = 0; Math.hypot(x - s.x, z - s.z) > .1; i++) { const d = Math.hypot(x - s.x, z - s.z), step = Math.min(.1, d); s = body.move(s, (x - s.x) / d * step, (z - s.z) / d * step, 1 / 60); if (i > 3000) return { ...s, stuck: [x, z] }; }
    for (let i = 0; i < 120; i++) s = body.move(s, 0, 0, 1 / 60);
  }
  return s;
}
const route = (from: [number, number, number], to: [number, number, number]) => { const plan = navigator.plan({ x: from[0], y: from[1], z: from[2] }, { x: to[0], y: to[1], z: to[2] }); let step = plan.next(); while (!step.done) step = plan.next(); return step.value; };

it('goes down from the street to the hall, the platform, the track and the train, and back up', () => {
  const down = walk([-93, 0, 184], [-93, 190], [-110, 190]); expect(down).toMatchObject({ y: L.hall }); expect(down.stuck).toBeUndefined();
  const platform = walk([-94, L.hall, 184.3], [-76, 184.3]); expect(platform.stuck).toBeUndefined(); expect(platform.y).toBeCloseTo(L.platform);
  const train = walk([-74.4, L.platform, 195], [-74.4, 199.75], [-90, 199.75], [-100, 199.75]); expect(train.stuck).toBeUndefined(); expect(train.y).toBeCloseTo(L.platform);
  const track = walk([-124, L.platform, 184], [-131, 184]); expect(track.stuck).toBeUndefined(); expect(track.y).toBeCloseTo(L.track);
  const up = walk([-131, L.track, 196], [-124.5, 196]); expect(up.stuck).toBeUndefined(); expect(up.y).toBeCloseTo(L.platform);
  const street = walk([-110, L.hall, 190], [-94, 190]); expect(street.stuck).toBeUndefined(); expect(street.y).toBeCloseTo(L.street);
});
it('climbs and comes down every stair of it', () => {
  for (const s of STATION_STAIRS) {
    const way = Math.sign(s.to.x - s.from.x), z = s.width >= 6 ? s.z - 2 : s.z, a: [number, number] = [s.from.x - way * .6, z], b: [number, number] = [s.to.x + way * .6, z];
    expect(walk([a[0], s.from.y, a[1]], b), `${s.id} down`).toMatchObject({ y: expect.closeTo(s.to.y, 2) }); expect(walk([b[0], s.to.y, b[1]], a), `${s.id} up`).toMatchObject({ y: expect.closeTo(s.from.y, 2) });
  }
});
it('leaves the street over it a street, and drops a body only where it is open', () => {
  for (const [x, z] of [[-120, 180], [-70, 180], [-20, 205], [-70, 150]] as const) expect(walk([x, 0, z], [x + 1, z]).y, `${x},${z}`).toBeCloseTo(0);
  expect(body.canOccupy(-120, -.3, 180)).toBe(false); expect(body.canOccupy(-70, -6, 150)).toBe(false);
  // Over the gallery's guard, down past the hall to the north track.
  expect(walk([-82, L.hall + 1.2, 175.8], [-82, 178.6]).y).toBeCloseTo(L.track);
});
it('is a place bots can find their way about, from the street to every part of it', () => {
  const start: [number, number, number] = [-70, 0, 146];
  for (const [name, at] of Object.entries({ 'west hall': [-125, L.hall, 181], 'east hall': [-15, L.hall, 181], bridge: [-74, L.hall, 188], shops: [-82, L.hall, 172.5], platform: [-88, L.platform, 188], 'east platform': [-52, L.platform, 192], train: [-60, L.platform, 199.75], 'north track': [-86, L.track, 179.4], 'staff corridor': [-104, L.platform, 174.6], 'south track': [-128, L.track, 200] } as Record<string, [number, number, number]>)) {
    expect(body.canOccupy(...at, .4, 1.8), `${name} has room to stand`).toBe(true); expect(route(start, at).length, `to the ${name}`).toBeGreaterThan(0); expect(route(at, start).length, `from the ${name}`).toBeGreaterThan(0);
  }
}, 300_000);
it('stops a round with its floors and walls, and not with its glass', () => {
  const cover = createSceneCover(world.scene), far = (from: [number, number, number], to: [number, number, number]) => { const d = to.map((v, i) => v - from[i]), long = Math.hypot(...d); return cover.distance({ x: from[0], y: from[1], z: from[2] }, { x: d[0] / long, y: d[1] / long, z: d[2] / long }, long) >= long - .01; };
  expect(far([-120, 1.5, 180], [-120, -4, 180]), 'through the street').toBe(false); expect(far([-100, -4.5, 200], [-100, -11.5, 200]), 'through the hall floor').toBe(false);
  expect(far([-72, -4.4, 184], [-72, -11.4, 177.6]), 'over the deck’s glass').toBe(true); expect(far([-90, L.platform + 1.5, 188], [-90, L.platform + 1.5, 197]), 'to the screens').toBe(true);
});
it('has its own light, day and night, and none of it above ground', () => {
  const light = world.scene.userData.cellarLight; expect(cellarLightAt(light, -70, 1.7, 190)).toBeNull(); expect(cellarLightAt(light, -70, -4, 100)).toBeNull();
  const hall = cellarLightAt(light, -120, -4.3, 185)!, staff = cellarLightAt(light, -100, -11.3, 173)!, track = cellarLightAt(light, -100, -12.5, 180)!; expect(hall.level).toBeGreaterThan(2); expect(staff.level).toBeLessThan(hall.level * .6); expect(track.level).toBeLessThan(hall.level * .6); expect(cellarLightAt(light, -70, -11, 190)!.well).toBe(true);
});
