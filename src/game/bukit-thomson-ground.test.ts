import { afterAll, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildUpperThomsonScene, UPPER_THOMSON_BOUNDS } from './upper-thomson-scene';
import { insideUpperThomsonForest, UPPER_THOMSON_KERBED, UPPER_THOMSON_STREETS, UPPER_THOMSON_TOWER } from './upper-thomson-layout';
import { planPath } from './level-plan';
import { getVerticalPlaces } from './vertical-places';
import { buildBukitTimahScene, BUKIT_TIMAH_BOUNDS } from './bukit-timah-scene';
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

it('connects both low station approaches to the public waiting shelter', () => {
  walk(bm,[{x:84,y:0,z:100},{x:84,y:0,z:102},{x:84,y:.5,z:114},
    {x:84,y:.5,z:130},{x:100,y:.5,z:130},{x:84,y:.5,z:130},
    {x:84,y:.5,z:146},{x:84,y:0,z:158},{x:84,y:0,z:160}]);
  for (const [x,z] of [[96.13,130.21],[87.27,118.13],[87.27,141.13]]) {
    const ray=new THREE.Raycaster(new THREE.Vector3(x,.8,z),new THREE.Vector3(0,-1,0),0,.4);
    const floor=ray.intersectObject(timah.scene,true).filter(hit=>hit.face!.normal.y>.99);
    expect(floor).toHaveLength(1); expect(floor[0].point.y).toBeCloseTo(.5);
  }
});

it('keeps the steep reserve hill beyond the road instead of ramping up its carriageway', () => {
  // The carriageway lies a kerb below the pavement (docs/STREET-LEVEL.md), and the trailhead starts at the footway.
  expect(bm.supportHeight(-175,40,4)).toBeCloseTo(-.2);
  walk(bm,[{x:-157,y:-.2,z:42},{x:-157,y:0,z:30},{x:-157,y:2,z:25},{x:-157,y:4,z:20}]);
  expect(bm.canOccupy(-175,1,25)).toBe(false);
});
