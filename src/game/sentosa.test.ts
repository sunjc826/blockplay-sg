import * as THREE from 'three';
import { afterAll, expect, it } from 'vitest';
import { getRegion } from './regions';
import { SENTOSA_BATTERY, SENTOSA_ISLETS, SENTOSA_LOOKOUT, SENTOSA_PLATFORM, SENTOSA_SKYWALK, SENTOSA_STATIONS, SENTOSA_STATION_BRIDGE, SENTOSA_STREETS, SENTOSA_TUNNEL } from './sentosa-layout';
import { sentosaGroundHeight } from './sentosa-ground';
import { SENTOSA_BOUNDS } from './sentosa-scene';
import { planPath } from './level-plan';
import { createVerticalMovement } from './vertical-movement';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';

const world = getRegion('sentosa').build(); world.scene.updateMatrixWorld(true);
afterAll(() => world.dispose());
const move = createVerticalMovement({ bounds: SENTOSA_BOUNDS, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
const ground = SENTOSA_BOUNDS.groundHeight;
interface Step { x: number; y: number; z: number }
/** Walks a route there and back in short steps, and expects to arrive at every point of it at its height. */
function walk(route: readonly Step[], radii = [.38, .65]) {
  for (const radius of radii) for (const path of [route, [...route].reverse()]) {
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
const on = (x: number, z: number): Step => ({ x, y: ground(x, z), z });
const path = (id: string) => planPath(SENTOSA_STREETS.find(s => s.id === id)!, 12).map(([x, z]) => on(x, z));

it('keeps Sentosa\'s roads level and its two hills high over the beaches', () => {
  for (const street of SENTOSA_STREETS) if (street.kind === 'road') for (const [x, z] of planPath(street, 3)) if (Math.abs(x) < 250) expect(sentosaGroundHeight(x, z), `${street.id} ${x},${z}`).toBe(0);
  expect(ground(SENTOSA_LOOKOUT.x, SENTOSA_LOOKOUT.z)).toBeCloseTo(SENTOSA_LOOKOUT.height, 2);
  expect(ground(SENTOSA_BATTERY.x, SENTOSA_BATTERY.z - 8)).toBeCloseTo(SENTOSA_BATTERY.height, 2);
});

it('climbs Imbiah from Artillery Avenue, by the trails and up to the lookout\'s deck', () => {
  for (const id of ['imbiah-road', 'hilltop-walk', 'nature-trail', 'beach-trail']) walk(path(id), [.38]);
});

it('goes through Fort Siloso\'s tunnel under the battery and over its roof', () => {
  const T = SENTOSA_TUNNEL;
  walk([[-174, T.z], [-184, T.z], [-196, T.z + .6], [-204, T.z], [-211, T.z - .6], [-226, T.z], [-236, T.z]].map(([x, z]) => on(x, z)));
  walk([{ x: -204, y: SENTOSA_BATTERY.height, z: T.z - 8 }, { x: -204, y: SENTOSA_BATTERY.height, z: T.z }, { x: -204, y: SENTOSA_BATTERY.height, z: T.z + 8 }]);
  expect(move.canOccupy(-204, T.level, T.z + T.half + 1, .38, 1.8)).toBe(false);
});

it('climbs the Sentosa Skywalk\'s tower and crosses its deck to the battery', () => {
  const W = SENTOSA_SKYWALK, a = W.x - 2.6, b = W.x + 2.6;
  walk([{ x: a, y: 0, z: -25.4 }, { x: a, y: 0, z: -23 }, { x: a, y: 4.25, z: -12.5 }, { x: a, y: 4.25, z: -10.9 }, { x: b, y: 4.25, z: -10.9 }, { x: b, y: 8.5, z: -23 }, { x: b, y: 8.5, z: -24.6 }, { x: a, y: 8.5, z: -24.6 },
    { x: a, y: 12.75, z: -12.5 }, { x: a, y: 12.75, z: -10.9 }, { x: b, y: 12.75, z: -10.9 }, { x: b, y: 17, z: -23 }, { x: b, y: 17, z: -24.6 }, { x: W.x, y: 17, z: -24.6 }, { x: W.x, y: 17, z: -60 }, { x: W.x, y: 17, z: -102 }, on(W.x, -108)]);
});

it('takes a Sentosa Express passenger up to each platform and over the footbridge to the hill', () => {
  const P = SENTOSA_PLATFORM, B = SENTOSA_STATION_BRIDGE;
  for (const s of SENTOSA_STATIONS) { const [from, to] = s.stair, dir = Math.sign(to - from); walk([{ x: 42.2, y: 0, z: from - dir }, { x: 42.2, y: 0, z: from }, { x: 42.2, y: P.level, z: to }, { x: 42.2, y: P.level, z: to + dir * 1.8 }, { x: 47, y: P.level, z: to + dir * 1.8 }]); }
  walk([{ x: 47, y: P.level, z: B.z }, { x: 30, y: P.level, z: B.z }, { x: B.toX, y: P.level, z: B.z }, { x: B.hillX, y: ground(B.hillX, B.z), z: B.z }]);
});

it('crosses Sentosa\'s suspension bridge to Palawan\'s islet and climbs both lookouts', () => {
  const islet = SENTOSA_ISLETS[0];
  walk([on(0, 136), on(0, 137.2), { x: 0, y: 2.6, z: 143 }, { x: 0, y: 2.6, z: 173.4 }, on(0, 181.4), on(0, islet.z)]);
  for (const s of [-1, 1]) walk([on(s * .6, islet.z), on(s * 3, islet.z + 1.7), on(s * 5, islet.z + 1.7), { x: s * 12.9, y: 4.5, z: islet.z + 1.7 }, { x: s * 16, y: 4.5, z: islet.z + 1.7 }]);
});

it('gives every piece a material of its own, not the plain white one a missing colour falls back to', () => {
  const plain: string[] = [];
  world.scene.traverse(o => {
    if (!(o instanceof THREE.Mesh) || o.name === 'street-lamps') return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m instanceof THREE.MeshBasicMaterial && m.color.getHex() === 0xffffff && !m.map && !m.vertexColors && m.visible) plain.push(`${o.geometry.type} ${o.getWorldPosition(new THREE.Vector3()).toArray().map(v => v.toFixed(1))}`);
  });
  expect(plain).toEqual([]);
});

it('shows every low thing that stops a step: a bench, a lounger or a pool is not laid flat by the ground cover', () => {
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), unseen: string[] = [];
  const low = world.obstacles.filter(o => o.supportsTop && (o.minY ?? 0) < .01 && o.maxY !== undefined && o.maxY > .4 && o.maxY < .61 && Math.abs(ground((o.minX + o.maxX) / 2, (o.minZ + o.maxZ) / 2)) < .02);
  expect(low.length).toBeGreaterThan(60);
  for (const o of low) {
    const x = (o.minX + o.maxX) / 2 + .05, z = (o.minZ + o.maxZ) / 2 + .05;
    ray.set(new THREE.Vector3(x, o.maxY! + .1, z), down); ray.far = .3;
    if (!ray.intersectObjects(world.scene.children, true).length) unseen.push(`${x.toFixed(1)}, ${z.toFixed(1)}, ${o.maxY}`);
  }
  expect(unseen).toEqual([]);
});
