import * as THREE from 'three';
import { afterAll, expect, it } from 'vitest';
import { getRegion } from './regions';
import { PUAKA_TOP, UBIN_BUILDINGS, UBIN_DECKS, UBIN_HOUSES, UBIN_LANES, UBIN_PLATFORMS, UBIN_RANGE, distanceToLanes, inland, insidePit, insideWater, lineDistance, onDeck } from './pulau-ubin-layout';
import { ubinPadLevel, ubinSlope } from './pulau-ubin-ground';
import { PULAU_UBIN_BOUNDS } from './pulau-ubin-scene';
import { createVerticalMovement } from './vertical-movement';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { getVerticalPlaces } from './vertical-places';

const region = getRegion('pulau-ubin'), world = region.build(); world.scene.updateMatrixWorld(true);
afterAll(() => world.dispose());
const move = createVerticalMovement({ bounds: PULAU_UBIN_BOUNDS, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
const ground = PULAU_UBIN_BOUNDS.groundHeight;
interface Step { x: number; y: number; z: number }
/** Walks a route there and back in short steps, and expects to arrive at every point of it at its height (nought: the ground's). */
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

it('goes through the coffee shop, up its stair, round the rooms and out on the gallery over the jetty road', () => {
  const { x, z } = UBIN_BUILDINGS.corner, up = 3.6;
  walk([[x - 12, 0, z + 2.6], [x - 8.6, 0, z + 2.8], [x - 8.4, 0, z + 5.5], [x - 7.4, 0, z + 5.5], [x + 1.2, up, z + 5.5], [x + 3.2, up, z + 5.5], [x + 3.2, up, z + 2], [x + .6, up, z + 2], [x - 4, up, z - 1], [x - 7.8, up, z - 1], [x - 8, up, z - 4], [x - 11.4, up, z - 4], [x - 11.4, up, z + 2]]);
});
it('climbs the wayang stage by both its steps', () => {
  const { x, z, d } = UBIN_BUILDINGS.stage; walk([[x + 3.4, 0, z - d / 2 - 2.6], [x + 3.4, 0, z - d / 2 - 1.9], [x + 3.4, 1.1, z - d / 2 + 1], [x + 3.4, 1.1, z], [x + 3.4, 1.1, z + d / 2 - 1], [x + 3.4, 0, z + d / 2 + 1.9]]);
});
it('goes into the visitor cottage, up to its rooms and out on the balcony', () => {
  const { x, z, d } = UBIN_BUILDINGS.cottage, y = ubinPadLevel(x, z)!, up = y + 3.6;
  walk([[x, 0, z + d / 2 + 2], [x, y, z + d / 2 - 1.4], [x - 1, y, z - 2], [x - 8, y, z - 3], [x - 8.1, y, z - d / 2 + 1.5], [x - 7.2, y, z - d / 2 + 1.5], [x + 1.3, up, z - d / 2 + 1.5], [x + 2.4, up, z - d / 2 + 1.5], [x + 2.4, up, z + 1], [x, up, z + d / 2 - 1.4], [x, up, z + d / 2 + 1.2]]);
});
it('climbs the viewing tower to its deck', () => {
  const x = UBIN_PLATFORMS.tower.x + 6, z = UBIN_PLATFORMS.tower.z, a = z - 3.2, b = z - .1, w = x - 4.5, e = x + 3;
  walk([[w - 1.4, 0, a], [w, 0, a], [e, 3, a], [e + 1.4, 3, a], [e + 1.4, 3, b], [e, 3, b], [w, 6, b], [w - 1.4, 6, b], [w - 1.4, 6, a], [w, 6, a], [e, 9, a], [e + 1.4, 9, a], [e + 1.4, 9, b], [e, 9, b], [w, 12, b], [w - 1.4, 12, b], [w - 1.4, 12, z + 3.4], [x + 3, 12, z + 3.4]]);
});
it('takes the steps down the quarry face and the lookout over its west rim', () => {
  for (const [place, id] of [['quarry-steps', 'steps'], ['ubin-quarry-lookout', 'stairs']] as const) { const c = getVerticalPlaces(world.scene).find(p => p.id === place)!.connections.find(c => c.id === id)!; walk([[c.from.x, c.from.y, c.from.z], [c.to.x, c.to.y, c.to.z], [c.to.x, c.to.y, c.to.z + Math.sign(c.to.z - c.from.z) * 1.2]]); }
});
it('lets a walker into every kampong house by the front, and through to the back', () => {
  for (const [n, h] of UBIN_HOUSES.entries()) {
    const at = (u: number, v: number, y: number): readonly [number, number, number] => [h.x + u * Math.cos(h.yaw ?? 0) + v * Math.sin(h.yaw ?? 0), y, h.z - u * Math.sin(h.yaw ?? 0) + v * Math.cos(h.yaw ?? 0)], w = h.w / 2, y = ubinPadLevel(h.x, h.z)! + (h.raised ? .9 : 0), front = h.d / 2 - 2.5, door = n % 2 ? -w * .3 : w * .4, step = -w * .05;
    walk(h.raised ? [at(step, h.d / 2 + 2.9, 0), at(step, h.d / 2 - .4, y), at(door, front + 1, y), at(door, front - 1, y)] : [at(step, h.d / 2 + 1, 0), at(step, h.d / 2 - .4, y), at(door, front + 1, y), at(door, front - 1, y)], [.38]);
  }
});

it('leaves every lane and every boardwalk clear from one end to the other', () => {
  const blocked: string[] = [], tries = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]];
  for (const l of [...UBIN_LANES.map(l => ({ id: l.id, points: l.points })), ...UBIN_DECKS.map(d => ({ id: d.id, points: d.line }))]) for (const [x, z] of l.points) if (l.id !== 'jetty' && !tries.some(([dx, dz]) => region.canOccupy(x + dx, z + dz, .7, world.obstacles))) blocked.push(`${l.id} ${x.toFixed(0)},${z.toFixed(0)}`);
  expect(blocked).toEqual([]);
});
it('keeps every lane within a walk, and Puaka Hill the highest ground', () => {
  for (const l of UBIN_LANES) for (const [x, z] of l.points) expect(ubinSlope(x, z), `${l.id} ${x.toFixed(0)},${z.toFixed(0)}`).toBeLessThan(.95);
  for (let x = -260; x <= 260; x += 10) for (let z = -210; z <= 220; z += 10) expect(ground(x, z)).toBeLessThanOrEqual(ground(PUAKA_TOP.x, PUAKA_TOP.z) + .01);
});
it('gives every deck a way off at both ends, so that no boardwalk is a trap', () => {
  const firm = (x: number, z: number, except: string) => !insideWater(x, z) || UBIN_DECKS.some(d => d.id !== except && lineDistance(d.line, x, z) < d.width / 2 + 2) || Object.values(UBIN_PLATFORMS).some(p => Math.abs(x - p.x) < p.w / 2 + 2 && Math.abs(z - p.z) < p.d / 2 + 2);
  for (const d of UBIN_DECKS) if (d.id !== 'jetty' && d.id !== 'cottage-jetty') for (const end of [d.line[0], d.line.at(-1)!]) { let near = false; for (let a = 0; a < 16; a++) near ||= firm(end[0] + Math.cos(a * Math.PI / 8) * 3, end[1] + Math.sin(a * Math.PI / 8) * 3, d.id); expect(near, `${d.id} ${end}`).toBe(true); }
});
it('keeps bare ground out of the open: nowhere off the field is more than a short run from something to get behind', () => {
  // What stops a shot at chest height, measured over the ground it stands on, which the district report cannot do on a hill.
  const solid = world.obstacles.filter(o => o.maxY !== .2 && (o.maxY === undefined || o.maxY - ground((o.minX + o.maxX) / 2, (o.minZ + o.maxZ) / 2) > .7) && (o.minY === undefined || o.minY - ground((o.minX + o.maxX) / 2, (o.minZ + o.maxZ) / 2) < 1));
  let far = 0, all = 0;
  for (let x = -245; x <= 245; x += 5) for (let z = -195; z <= 165; z += 5) {
    if (inland(x, z) < 1 || insidePit(x, z) || onDeck(x, z) || distanceToLanes(x, z) < 0 || Math.abs(x - UBIN_RANGE.x) < UBIN_RANGE.halfX + 6 && z > -40 && z < 36 || !region.canOccupy(x, z, .5, world.obstacles)) continue;
    all++; if (!solid.some(o => Math.hypot(Math.max(0, o.minX - x, x - o.maxX), Math.max(0, o.minZ - z, z - o.maxZ)) < 12)) far++;
  }
  expect(far / all).toBeLessThan(.04);
});
it('grows no grass in the water, on the quarries\' stone or on the sand', () => {
  const bare = world.scene.userData.bareGround as (x: number, z: number) => boolean;
  for (const [x, z] of [[222, 112], [-110, -88], [-120, -60], [-72, 50], [-134, 60], [PUAKA_TOP.x, PUAKA_TOP.z]]) expect(bare(x, z), `${x}, ${z}`).toBe(true);
  for (const [x, z] of [[4, 60], [84, 0], [-30, 88], [110, -60]]) expect(bare(x, z), `${x}, ${z}`).toBe(false);
});
it('gives every piece a material of its own, not the plain white one a missing colour falls back to', () => {
  const plain: string[] = [];
  world.scene.traverse(o => {
    if (!(o instanceof THREE.Mesh) || o.name === 'street-lamps' || o.name === 'Tree crown cover') return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m instanceof THREE.MeshBasicMaterial && m.color.getHex() === 0xffffff && !m.map) plain.push(`${o.geometry.type} ${o.getWorldPosition(new THREE.Vector3()).toArray().map(v => v.toFixed(1))}`);
  });
  expect(plain).toEqual([]);
});
it('shows every low thing that stops a step: a bench, a pot or a sill is not laid flat by the ground cover', () => {
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), unseen: string[] = [];
  const low = world.obstacles.filter(o => { const y = ground((o.minX + o.maxX) / 2, (o.minZ + o.maxZ) / 2); return !o.water && o.maxY !== undefined && (o.minY ?? 0) < y + .05 && o.maxY > y + .25 && o.maxY < y + .7; });
  expect(low.length).toBeGreaterThan(20);
  for (const o of low) {
    const cx = (o.minX + o.maxX) / 2, cz = (o.minZ + o.maxZ) / 2, hit = [[0, 0], [.05, .05], [.3, .3], [-.3, -.3], [.3, -.3], [-.3, .3]].some(([fx, fz]) => {
      ray.set(new THREE.Vector3(cx + fx * (o.maxX - o.minX), o.maxY! + .15, cz + fz * (o.maxZ - o.minZ)), down); ray.far = .4; return ray.intersectObjects(world.scene.children, true).length > 0;
    });
    if (!hit) unseen.push(`${cx.toFixed(1)}, ${cz.toFixed(1)}, ${o.maxY}`);
  }
  expect(unseen).toEqual([]);
});
