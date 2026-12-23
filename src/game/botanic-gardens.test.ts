import * as THREE from 'three';
import { afterAll, expect, it } from 'vitest';
import { getRegion } from './regions';
import { BOTANIC_PADS, STAGE_ISLET, WATERFALL_TOP } from './botanic-gardens-ground';
import { BOTANIC_GARDENS_PATHS, CANOPY_WALK, distanceToPaths } from './botanic-gardens-layout';
import { BOTANIC_GARDENS_BOUNDS } from './botanic-gardens-scene';
import { createVerticalMovement } from './vertical-movement';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';

const region = getRegion('botanic-gardens'), world = region.build(); world.scene.updateMatrixWorld(true);
afterAll(() => world.dispose());
const move = createVerticalMovement({ bounds: BOTANIC_GARDENS_BOUNDS, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
const ground = BOTANIC_GARDENS_BOUNDS.groundHeight;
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

it('goes up into the Botany Centre, over the forest walk by its bridge and down from the herbarium', () => {
  const u = 3.6;
  walk([[27, 0, 214], [28.6, 0, 214], [38, u, 214], [40, u, 214], [42, u, 212], [52, u, 212], [52.6, u, 208], [58, u, 208], [58, u, 214], [70, u, 214], [74.5, u, 211], [79, u, 211], [79, u, 216.2], [90, u, 216.2], [90, u, 206], [96, u, 206], [126, u, 206], [126, u, 198], [126, u, 187.6], [126, u, 178], [132, u, 178], [132, u, 160], [132, 0, 150.6], [132, 0, 149]]);
});
it('goes through the ground floor of the Botany Centre from room to room and out to the court', () => {
  walk([[50.4, 0, 225], [50.4, 0, 217.4], [51, 0, 214], [57, 0, 214], [66, 0, 214], [76, 0, 214], [80, 0, 214], [80.6, 0, 210.6], [81.6, 0, 208], [81.6, 0, 202], [81.6, 0, 199]]);
});
it('climbs Holttum Hall by the stair inside it', () => {
  walk([[52, 0, 185], [52, 0, 181], [57.3, 0, 181.2], [59.4, 0, 181.2], [59.4, 0, 180.2], [59.4, 3.3, 172.2], [59.4, 3.3, 171], [55, 3.3, 171], [50, 3.3, 173.6]]);
});
it('climbs Burkill Hall and the Corner House and walks through them upstairs and down', () => {
  for (const [f, side] of [[BOTANIC_PADS.burkill, 7], [BOTANIC_PADS.corner, -6]] as const) {
    const up = f.y + 3.3, head = f.z + (f.d + 5) / 2, x = f.x + side;
    walk([[x, 0, head + 9.6], [x, up, head], [x, up, head - 2], [f.x, up, head - 2], [f.x, up, f.z], [f.x, up, f.z - 3.4], [f.x + Math.sign(side) * (f.w - 2) / 4, up, f.z - 3.4], [f.x + Math.sign(side) * (f.w - 2) / 4, up, f.z - f.d / 2 - 1]]);
    walk([[f.x, f.y, f.z + f.d / 2 + 1], [f.x, f.y, f.z], [f.x, f.y, f.z - f.d / 2 - 1]]); walk([[f.x + f.w / 2 + 1, f.y, f.z], [f.x, f.y, f.z], [f.x - f.w / 2 - 1, f.y, f.z]]);
  }
});
it('takes the canopy walk from the valley to the forest trail', () => {
  const W = CANOPY_WALK, y = W.y;
  walk([[67.8, 0, W.lookout.z], [68.8, 0, W.lookout.z], [81, y, W.lookout.z], [90, y, W.west.z], [112, y, W.west.z], [140, y, W.west.z], [140, y, W.east.z], [171.6, y, W.east.z], [171.6, y, -27.5], [171.6, 0, -17.8], [171.6, 0, -16.6]]);
  walk([[112, y, W.west.z], [112, y, -11.5], [112, 0, -4.2], [112, 0, -3]]);
});
it('goes behind the Ginger Garden\'s water, and up the mound to the top of it', () => {
  const T = WATERFALL_TOP;
  walk([[-160.4, 0, 65], [-152, 0, 65], [-143.4, 0, 65]]); walk([[-155.6, 0, 42], [-155.6, 0, 50], [-155.6, T.y, 58], [-156, T.y, 66]]);
});
it('goes up the bank in the Cool House, and through it from end to end', () => {
  const y = ground(-128, -168), up = y + 3;
  walk([[-115, 0, -172.4], [-116.2, 0, -172.4], [-123.4, up, -172.4], [-126, up, -172.4], [-144, up, -172.4]]); walk([[-107, 0, -167], [-113, 0, -166.6], [-124, 0, -166], [-133, 0, -165.6], [-143, 0, -167], [-149, 0, -168]]);
});
it('climbs the Symphony Stage', () => {
  walk([[-17, 0, -181], [-17, 0, -181.8], [-17, STAGE_ISLET.y + .9, -184.3], [-12, STAGE_ISLET.y + .9, -188], [-7, STAGE_ISLET.y + .9, -184.3], [-7, 0, -181.8]]);
});
it('goes in at the Orchid Garden\'s ticket hall, and into the shop, the Mist House and the visitor centre', () => {
  walk([[-27, 0, 12.8], [-36, 0, 12.8], [-44, 0, 11.4]], [.38, .65]); walk([[42, 0, 15], [42, 0, 11], [42, 0, 7.8], [36, 0, 7.6], [31, 0, 7.6]]); walk([[-164, 0, -50], [-172, 0, -50], [-172, 0, -50.4]]);
  walk([[150, 0, -235], [150, 0, -214], [144, 0, -214], [139.4, 0, -214]]); walk([[150, 0, -214], [157.6, 0, -214], [167.6, 0, -213.8], [168, 0, -205]]);
});

it('leaves every path clear from one end to the other', () => {
  const blocked: string[] = [];
  for (const path of BOTANIC_GARDENS_PATHS) for (const p of path.points) if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].some(([dx, dz]) => region.canOccupy(p.x + dx, p.z + dz, .8, world.obstacles))) blocked.push(`${path.id} ${p.x.toFixed(0)},${p.z.toFixed(0)}`);
  expect(blocked).toEqual([]);
});
it('keeps bare lawn out of the open: nowhere off the range is more than a short run from something to get behind', () => {
  // What stops a shot at chest height, measured over the ground it stands on, which the district report cannot do on a hill.
  const solid = world.obstacles.filter(o => !o.water && (o.maxY === undefined || o.maxY - ground((o.minX + o.maxX) / 2, (o.minZ + o.maxZ) / 2) > .7) && (o.minY === undefined || o.minY - ground((o.minX + o.maxX) / 2, (o.minZ + o.maxZ) / 2) < 1));
  let far = 0, all = 0;
  for (let x = -185; x <= 185; x += 5) for (let z = -240; z <= 235; z += 5) {
    if (x < -112 && z < -190 || !region.canOccupy(x, z, .5, world.obstacles) || distanceToPaths(x, z) < 0) continue;
    all++; if (!solid.some(o => Math.hypot(Math.max(0, o.minX - x, x - o.maxX), Math.max(0, o.minZ - z, z - o.maxZ)) < 12)) far++;
  }
  expect(far / all).toBeLessThan(.04);
});

it('gives every piece a material of its own, not the plain white one a missing colour falls back to', () => {
  const plain: string[] = [];
  world.scene.traverse(o => {
    if (!(o instanceof THREE.Mesh) || o.name === 'street-lamps' || o.name === 'Tree crown cover') return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m instanceof THREE.MeshBasicMaterial && m.color.getHex() === 0xffffff && !m.map) plain.push(`${o.geometry.type} ${o.getWorldPosition(new THREE.Vector3()).toArray().map(v => v.toFixed(1))}`);
  });
  expect(plain).toEqual([]);
});
it('shows every low thing that stops a step: a bench, a kerb or a mat\'s basket is not laid flat by the ground cover', () => {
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
