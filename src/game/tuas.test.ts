import * as THREE from 'three';
import { afterAll, expect, it } from 'vitest';
import { getRegion } from './regions';
import { TUAS_BUND, TUAS_DOCK, TUAS_HULL, TUAS_LINK, TUAS_QUAY_CRANES, TUAS_STREETS } from './tuas-layout';
import { TUAS_BOUNDS } from './tuas-scene';
import { planPath } from './level-plan';
import { createVerticalMovement } from './vertical-movement';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';

const region = getRegion('tuas'), world = region.build(); world.scene.updateMatrixWorld(true);
afterAll(() => world.dispose());
const move = createVerticalMovement({ bounds: TUAS_BOUNDS, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
const ground = TUAS_BOUNDS.groundHeight;
interface Step { x: number; y: number; z: number }
/** Walks a route there and back in short steps, and expects to arrive at every point of it at its height. */
function walk(route: readonly (readonly [number, number, number])[], radii = [.38, .65]) {
  const steps: Step[] = route.map(([x, y, z]) => ({ x, y: y || ground(x, z), z }));
  for (const radius of radii) for (const path of [steps, [...steps].reverse()]) {
    let state = { ...path[0], velocityY: 0 };
    for (const p of path.slice(1)) {
      const n = Math.max(1, Math.ceil(Math.hypot(p.x - state.x, p.z - state.z) / .2)), dx = (p.x - state.x) / n, dz = (p.z - state.z) / n;
      for (let i = 0; i < n; i++) state = move.move(state, dx, dz, 1 / 30, radius, 1.8);
      for (let i = 0; i < 8; i++) state = move.move(state, 0, 0, 1 / 30, radius, 1.8);
      expect(Math.hypot(state.x - p.x, state.z - p.z), JSON.stringify({ state, p, radius })).toBeLessThan(.05);
      expect(Math.abs(state.y - p.y), JSON.stringify({ state, p, radius })).toBeLessThan(.12);
    }
  }
}

it('climbs a dockside, crosses the ship by both gangways and comes down to walk under her on the dock\'s floor', () => {
  const L = TUAS_DOCK.level, deck = TUAS_HULL.deck;
  walk([[141, 0, 85], [141, 0, 87.6], [141, L, 98], [140.6, L, 102], [140.6, L, 130], [140.6, L, 151], [147, L, 151], [156.2, deck, 151], [159, deck, 151], [159, deck, 137], [172.6, deck, 137], [172.6, deck, 123], [173.8, deck, 123], [183, L, 123],
    [189.4, L, 123], [189.4, L, 178], [183, L, 178], [172.6, 0, 178], [168, 0, 178], [168, 0, 135], [168, 0, 104], [168, 0, 96]]);
});

it('goes under both docksides and the ship from one side of the yard to the other', () => {
  walk([[125, 0, 130], [140, 0, 130], [165, 0, 130], [190, 0, 130], [201, 0, 129]]);
});

it('walks the bund, the pipe bridge and the process plant\'s two levels down to the yard', () => {
  const B = TUAS_BUND, b = B.level, z = B.cross + 1;
  walk([[-147, 0, B.lot.minZ - 5], [-147, 0, B.lot.minZ - 3.8], [-147, b, B.lot.minZ], [-147, b, z], [-123.3, b, z], [-113, 6, z], [-84, 6, z], [-82.8, 6, 13], [-82.8, 6, 9.7], [-81.9, 6, 9.7], [-68, 12, 9.7], [-62, 12, 9.7], [-47.6, 12, 11], [-47.6, 12, 18], [-47.6, 6, 32], [-47.6, 6, 40.6], [-80, 6, 40.6], [-80, 6, 42], [-80, 0, 56], [-80, 0, 58]]);
});

it('takes a passenger up to Tuas Link\'s platforms, over its concourse and down to the expressway', () => {
  const p = TUAS_LINK.platform, c = TUAS_LINK.concourse;
  walk([[-55.5, 0, -84.4], [-55.5, 0, -86.2], [-55.5, p, -112], [-55.5, p, -118], [-55.5, c, -132], [-55.5, c, -134], [-37.4, c, -134], [-37.4, c, -112], [-37.4, p, -98], [-37.4, p, -96], [-35, p, -96], [-35, p, -116], [-35, p, -134], [-36.5, p, -141], [-36.5, p, -143], [-36.5, 0, -168.7]]);
});

it('climbs to the workshop offices and each quay crane\'s deck', () => {
  walk([[26, 0, -78.8], [24.4, 0, -78.8], [15.2, 4, -78.8], [12, 4, -80]]); walk([[82, 0, -41.2], [83.6, 0, -41.2], [92.8, 4, -41.2], [95, 4, -40]]);
  TUAS_QUAY_CRANES.xs.forEach((x, i) => { const out = i ? 1 : -1; walk([[x + out * 20.4, 0, 163.8], [x + out * 19.3, 0, 163.8], [x + out * 7.5, 5, 163.8], [x - out * 4, 5, 163.8], [x - out * 4, 5, 165.4], [x - out * 4, 0, 177.2]]); });
});

it('leaves every road and walk clear from one end to the other', () => {
  for (const street of TUAS_STREETS) for (const [x, z] of planPath(street, 4)) if (x > -232 && x < 250 && Math.abs(z) < 205) expect([0, 2, -2, 4, -4].some(d => region.canOccupy(x + d, z, .8, world.obstacles) || region.canOccupy(x, z + d, .8, world.obstacles)), `${street.id} ${x},${z}`).toBe(true);
});

it('gives every piece a material of its own, not the plain white one a missing colour falls back to', () => {
  const plain: string[] = [];
  world.scene.traverse(o => {
    if (!(o instanceof THREE.Mesh) || o.name === 'street-lamps') return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m instanceof THREE.MeshBasicMaterial && m.color.getHex() === 0xffffff && !m.map && !m.vertexColors && m.visible) plain.push(`${o.geometry.type} ${o.getWorldPosition(new THREE.Vector3()).toArray().map(v => v.toFixed(1))}`);
  });
  expect(plain).toEqual([]);
});

it('shows every low thing that stops a step: a coping, a pump\'s island or a pile of plate is not laid flat by the ground cover', () => {
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), unseen: string[] = [];
  const low = world.obstacles.filter(o => o.maxY !== undefined && (o.minY ?? 0) < .05 && o.maxY > .25 && o.maxY < .7);
  expect(low.length).toBeGreaterThan(20);
  for (const o of low) {
    const cx = (o.minX + o.maxX) / 2, cz = (o.minZ + o.maxZ) / 2, hit = [[.05, .05], [.3, .3], [-.3, -.3], [.3, -.3], [-.3, .3]].some(([fx, fz]) => {
      ray.set(new THREE.Vector3(cx + fx * (o.maxX - o.minX), o.maxY! + .1, cz + fz * (o.maxZ - o.minZ)), down); ray.far = .3; return ray.intersectObjects(world.scene.children, true).length > 0;
    });
    if (!hit) unseen.push(`${cx.toFixed(1)}, ${cz.toFixed(1)}, ${o.maxY}`);
  }
  expect(unseen).toEqual([]);
});
