import { afterAll, expect, it } from 'vitest';
import { buildUpperThomsonScene, UPPER_THOMSON_BOUNDS } from './upper-thomson-scene';
import { insideUpperThomsonForest, UPPER_THOMSON_KERBED, UPPER_THOMSON_STREETS, UPPER_THOMSON_TOWER } from './upper-thomson-layout';
import { planPath } from './level-plan';
import { getVerticalPlaces } from './vertical-places';
import { buildBukitTimahScene, BUKIT_TIMAH_BOUNDS } from './bukit-timah-scene';
import { offsetRing, BUKIT_TIMAH_QUARRY, BUKIT_TIMAH_RAIL_LEVEL, BUKIT_TIMAH_STREETS, BUKIT_TIMAH_SUMMIT, BUKIT_TIMAH_TRUSS } from './bukit-timah-layout';
import { bukitTimahGroundHeight } from './bukit-timah-ground';
import { createVerticalMovement } from './vertical-movement';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { sceneFlightObstacles } from './flight-obstacles';
import { canFly } from './vehicle-rules';
import { UPPER_THOMSON_STAMPS } from '../data/region-stamps';

const thomson = buildUpperThomsonScene(), timah = buildBukitTimahScene();
const movement = (world: typeof thomson, bounds: typeof BUKIT_TIMAH_BOUNDS) => createVerticalMovement({
  bounds, obstacles:world.obstacles,surfaces:getWalkSurfaces(world.scene),traversalObstacles:getTraversalObstacles(world.scene),
});
const tm = movement(thomson,UPPER_THOMSON_BOUNDS), bm = movement(timah,BUKIT_TIMAH_BOUNDS);
thomson.scene.updateMatrixWorld(true); timah.scene.updateMatrixWorld(true);
afterAll(() => { thomson.dispose(); timah.dispose(); });
function walk(m: typeof tm, points: {x:number;y:number;z:number}[]) {
  for (const radius of [.38,.65]) for (const path of [points,[...points].reverse()]) {
    let state = {...path[0],velocityY:0};
    for (const p of path.slice(1)) {
      const next = m.move(state,p.x-state.x,p.z-state.z,0,radius,1.8);
      expect(Math.hypot(next.x-p.x,next.z-p.z),JSON.stringify({state,p,radius})).toBeLessThan(.03);
      expect(next.y).toBeCloseTo(p.y,4); expect(next.grounded).toBe(true); state=next;
    }
  }
}

it('walks Windsor Nature Park\'s trails on level ground and climbs the lookout tower by its one stair', () => {
  // The district is flat off its streets: the forest's rise went with the December 2026 rebuild (docs/UPPER-THOMSON.md).
  // A walk that ends at a zebra stands on its dropped kerb there.
  for (const street of UPPER_THOMSON_STREETS) if (street.kind === 'walk') for (const [x, z] of planPath(street, 3)) if (!UPPER_THOMSON_KERBED.crossingAt(x, z, 1)) expect(UPPER_THOMSON_BOUNDS.groundHeight(x, z), `${street.id} ${x},${z}`).toBeCloseTo(0, 6);
  const t = UPPER_THOMSON_TOWER;
  walk(tm,[{x:t.stairFromX+2,y:0,z:t.z},{x:t.stairFromX,y:0,z:t.z},{x:t.x+t.size/2,y:t.deck,z:t.z},{x:t.x,y:t.deck,z:t.z}]);
  const flight=sceneFlightObstacles(thomson.scene);
  expect(canFly(-200,14,-8,flight,UPPER_THOMSON_BOUNDS)).toBe(true);
});

it('keeps the trails\' rest benches on the ground beside them, clear of the walks', () => {
  const place = getVerticalPlaces(thomson.scene).find(p => p.id === 'thomson-forest-rest-stops')!;
  expect(place.fixtures!.length).toBeGreaterThan(0);
  for (const f of place.fixtures!) { expect(f.y).toBeLessThan(1.2); expect(insideUpperThomsonForest(f.x, f.z), `${f.x},${f.z}`).toBe(true); }
  for (const stamp of UPPER_THOMSON_STAMPS) for (const radius of [.38,.65]) expect(tm.canOccupy(stamp.x,stamp.name === 'Fishing jetty' || stamp.name === 'Boardwalk bay' ? 0 : UPPER_THOMSON_BOUNDS.groundHeight(stamp.x, stamp.z),stamp.z,radius,1.8), stamp.name).toBe(true);
});

it('carries the Rail Corridor up its bank, over the truss and onto the station\'s yard at one level', () => {
  const ground = (x: number, z: number) => BUKIT_TIMAH_BOUNDS.groundHeight(x, z), T = BUKIT_TIMAH_TRUSS, level = BUKIT_TIMAH_RAIL_LEVEL;
  const bank = planPath(BUKIT_TIMAH_STREETS.find(street => street.id === 'rail-corridor-bank')!, 8).filter((_, i) => i % 2 === 0).map(([x, z]) => ({ x, y: ground(x, z), z }));
  // The bank starts at the town's level and is level with the truss for its last stretch.
  expect(bank[0].y).toBeCloseTo(0, 6); expect(ground(T.x, T.northZ - 4)).toBeCloseTo(level, 6);
  walk(bm, [...bank.slice(0, -1), { x: T.x, y: level, z: T.northZ - 2 }, { x: T.x, y: level, z: T.northZ + 4 }, { x: T.x, y: level, z: (T.northZ + T.southZ) / 2 }, { x: T.x, y: level, z: T.southZ - 4 }, { x: T.x, y: level, z: T.southZ + 3 }, { x: T.x + 1, y: level, z: 150 }]);
  // Under the deck the road is a kerb below its pavements, and a body on it has the deck over its head.
  expect(ground(T.x, 100)).toBeCloseTo(-.2); expect(bm.canOccupy(T.x, ground(T.x, 100), 100)).toBe(true);
  expect(bm.supportHeight(T.x, 100, 3)).toBeCloseTo(-.2);
  // The platform, the waiting shelter between the station's two rooms and the yard behind it are one level.
  walk(bm, [{ x: 117, y: level, z: 158 }, { x: 128, y: level, z: 158 }, { x: 142, y: level, z: 158 }]);
});

it('keeps every road on the level town and stands the summit over it', () => {
  for (const street of BUKIT_TIMAH_STREETS) if (street.kind === 'road') for (const [x, z] of planPath(street, 3)) expect(bukitTimahGroundHeight(x, z), `${street.id} ${x},${z}`).toBe(0);
  expect(bukitTimahGroundHeight(BUKIT_TIMAH_SUMMIT.x, BUKIT_TIMAH_SUMMIT.z)).toBeCloseTo(BUKIT_TIMAH_SUMMIT.height, 3);
  // Nobody stands inside the hill, and the ground carries a body wherever it is.
  expect(bm.canOccupy(20, 2, -120)).toBe(false);
  expect(bm.supportHeight(20, -120, 40)).toBeCloseTo(bukitTimahGroundHeight(20, -120), 4);
  // The quarry's face is shut along its foot: nobody walks up it from the bank.
  const face = offsetRing(BUKIT_TIMAH_QUARRY, 4.2).filter(([x, z]) => x > -60 && z < -150);
  expect(face.length).toBeGreaterThan(3);
  for (const [x, z] of face) expect(bm.canOccupy(x, bukitTimahGroundHeight(x, z), z), `${x},${z}`).toBe(false);
});
