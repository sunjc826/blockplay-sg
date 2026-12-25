// What is seen of a district over the banks from the road beyond its border: its tall buildings as plain blocks, and its
// trees near the road. Reads them off the district as built and writes src/game/passage-views.ts (docs/PASSAGES.md).
//   node scripts/passage-views.mjs            every road
//   node scripts/passage-views.mjs changi     the roads out of these districts; the others keep what they have
import fs from 'node:fs';
import { createServer } from 'vite';
import * as THREE from 'three';

const only = process.argv.slice(2), FILE = new URL('../src/game/passage-views.ts', import.meta.url);
const server = await createServer({ configFile: false, cacheDir: '.cache/baked-maps', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = path => server.ssrLoadModule(path);
const { getRegion } = await load('/src/game/regions.ts'), { passagesOf, passageStations, reverseGateway } = await load('/src/game/passages.ts'), { REGION_IDS } = await load('/src/game/region-ids.ts'), { onLine } = await load('/src/game/kerbed-streets.ts');
const before = await load('/src/game/passage-views.ts').then(m => m.PASSAGE_VIEWS, () => ({}));
const views = { ...before };
/** Metres a cell of the plan is across, how far off a building may stand, and how tall one has to be. */
const CELL = 2, FAR = 230, TALL = 8, round = (n, by = 1) => Math.round(n / by) * by;

/** The smallest rectangle, at any turn, round some points: its middle, length, depth and turn in degrees. */
function around(points) {
  let best = null;
  for (let turn = 0; turn < 90; turn += 2) {
    const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180); let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, z] of points) { const a = x * c + z * s, b = -x * s + z * c; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const w = a1 - a0 + CELL * .7, d = b1 - b0 + CELL * .7, a = (a0 + a1) / 2, b = (b0 + b1) / 2;
    if (!best || w * d < best.w * best.d) best = { x: a * c - b * s, z: a * s + b * c, w, d, turn, split: (x, z) => w >= d ? x * c + z * s < a : -x * s + z * c < b };
  }
  return best;
}

for (const zone of REGION_IDS) {
  const passages = passagesOf(zone); if (!passages.length || only.length && !only.includes(zone)) continue;
  const world = getRegion(zone).build(); world.scene.updateMatrixWorld(true);
  // The buildings from above: for each cell the top of the highest thing over it, and the lowest wall there.
  const cells = new Map(), feet = new Map(), trees = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = new THREE.Matrix4(), tint = new THREE.Color(), n = new THREE.Vector3();
  world.scene.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return;
    for (let up = mesh; up; up = up.parent) if (up.name === 'district-passages' || up.name === 'district-boundaries' || up.userData.boundaryScenery || !up.visible) return;
    const roots = mesh.geometry.getAttribute('treeRootHeight');
    if (roots) {
      for (let i = 0; i < roots.count; i++) if (roots.getW(i) >= 6) {
        const v = new THREE.Vector3(roots.getX(i), roots.getY(i), roots.getZ(i)).applyMatrix4(mesh.matrixWorld), key = `${v.x.toFixed(1)},${v.z.toFixed(1)}`;
        if (!trees.has(key) || mesh.userData.species) trees.set(key, { x: v.x, y: v.y, z: v.z, height: roots.getW(i), species: mesh.userData.species });
      }
      return;
    }
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (mesh.userData.groundSurface || mesh.userData.treePart || material.transparent || material.userData.impactSurface === 'foliage' || !mesh.geometry.getAttribute('position')) return;
    const p = mesh.geometry.getAttribute('position'), index = mesh.geometry.index, colors = mesh.geometry.getAttribute('color'), count = index ? index.count : p.count;
    for (let k = 0; k < (mesh instanceof THREE.InstancedMesh ? mesh.count : 1); k++) {
      at.copy(mesh.matrixWorld); if (mesh instanceof THREE.InstancedMesh) { mesh.getMatrixAt(k, at); at.premultiply(mesh.matrixWorld); }
      for (let i = 0; i < count; i += 3) {
        const v = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
        a.fromBufferAttribute(p, v[0]).applyMatrix4(at); b.fromBufferAttribute(p, v[1]).applyMatrix4(at); c.fromBufferAttribute(p, v[2]).applyMatrix4(at);
        const top = Math.max(a.y, b.y, c.y), low = Math.min(a.y, b.y, c.y); if (top < 2.5) continue;
        n.subVectors(b, a).cross(c.clone().sub(a)); const area = n.length() / 2, wall = Math.abs(n.y) < area * 1.2; if (top < TALL && !wall) continue;
        tint.copy(material.color ?? new THREE.Color('#ccc')); if (colors && material.vertexColors) tint.multiply(new THREE.Color(colors.getX(v[0]), colors.getY(v[0]), colors.getZ(v[0])));
        if (mesh.instanceColor) { const own = new THREE.Color(); mesh.getColorAt(k, own); tint.multiply(own); }
        const steps = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / CELL));
        for (let s = 0; s <= steps; s++) for (let t = 0; t <= steps - s; t++) {
          const u = s / steps, w = t / steps, x = a.x + (b.x - a.x) * u + (c.x - a.x) * w, z = a.z + (b.z - a.z) * u + (c.z - a.z) * w, i0 = Math.round(x / CELL), j0 = Math.round(z / CELL), key = `${i0},${j0}`;
          if (wall) feet.set(key, Math.min(feet.get(key) ?? Infinity, low)); if (top < TALL) continue;
          let cell = cells.get(key); if (!cell) cells.set(key, cell = { i: i0, j: j0, top: 0, colors: [] });
          cell.top = Math.max(cell.top, top); if (wall && s === 0 && t === 0) cell.colors.push([tint.r, tint.g, tint.b, area]);
        }
      }
    }
  });
  // One that stands on the ground keeps off the streets and their footways: the upper floor of a shophouse lies over its
  // covered walk, and a rectangle round a bent row reaches into the road.
  const roadside = (x, z, room) => passages[0].streets.streets.some(street => onLine(street.line, x, z).d < street.width / 2 + room);
  for (const [key, cell] of cells) if (feet.get(key) < 6 && roadside(cell.i * CELL, cell.j * CELL, 3)) cells.delete(key);
  const intrudes = q => { const c = Math.cos(q.turn * Math.PI / 180), k = Math.sin(q.turn * Math.PI / 180), n = Math.ceil(q.w / 3), m = Math.ceil(q.d / 3);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = (i / n - .5) * q.w, v = (j / m - .5) * q.d; if (roadside(q.x + u * c - v * k, q.z + u * k + v * c, 1.6)) return true; } return false; };
  // Cells side by side and about as high belong to one building; a shape its rectangle fits badly is halved.
  const blocks = [], done = new Set();
  for (const start of cells.values()) {
    if (done.has(start)) continue; done.add(start); const group = [start];
    for (let g = 0; g < group.length; g++) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const next = cells.get(`${group[g].i + di},${group[g].j + dj}`); if (next && !done.has(next) && Math.abs(next.top - group[g].top) < 5) { done.add(next); group.push(next); }
    }
    const fit = (part, depth) => {
      if (part.length * CELL * CELL < 45) return;
      const r = around(part.map(q => [q.i * CELL, q.j * CELL])), lows = part.map(q => feet.get(`${q.i},${q.j}`)).filter(low => low !== undefined).sort((x, y) => x - y), low = lows[Math.floor(lows.length * .3)] ?? 0;
      if (part.length * CELL * CELL < r.w * r.d * .68 && depth < 4 || low < 6 && depth < 6 && intrudes(r)) { fit(part.filter(q => r.split(q.i * CELL, q.j * CELL)), depth + 1); fit(part.filter(q => !r.split(q.i * CELL, q.j * CELL)), depth + 1); return; }
      // How high it stands is read off its walls: the middle of a wide roof has nothing under it.
      const tops = part.map(q => q.top).sort((x, y) => x - y), sum = [0, 0, 0, 0];
      for (const q of part) for (const [x, y, z, area] of q.colors) { sum[0] += x * area; sum[1] += y * area; sum[2] += z * area; sum[3] += area; }
      blocks.push({ ...r, top: tops[Math.floor(tops.length * .7)], low, color: sum[3] ? `#${new THREE.Color(sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]).getHexString()}` : '#c8c4b8' });
    };
    fit(group, 0);
  }
  for (const passage of passages) {
    const { gateway } = passage, { axis, direction } = gateway.border, { x: gx, z: gz } = gateway.position;
    const inwards = q => (axis === 'x' ? gx - q.x : gz - q.z) * direction, aside = q => Math.abs(axis === 'x' ? q.z - gz : q.x - gx), distance = q => Math.hypot(q.x - gx, q.z - gz);
    const [seam] = passageStations(passage, 0, 1, 1, 1), ground = getRegion(zone).bounds.groundHeight?.(seam.x + seam.nx * (seam.edge - .5), seam.z + seam.nz * (seam.edge - .5)) ?? 0;
    // A crown on its own is no building, nor is a hut up on a hill or the top of a mast.
    const solid = q => (q.low > 6 || !intrudes(q)) && (Math.max(q.w, q.d) >= 15 || q.low - ground < 6 && ![...trees.values()].some(t => Math.hypot(t.x - q.x, t.z - q.z) < 5));
    // Where that district has another road out nearby, each keeps to its own part of the view: what stands closer to the
    // other's border would be on that road. A roof slab high on a tower is left out, or it would hang there.
    const back = reverseGateway(gateway), others = passagesOf(gateway.to).map(p => p.gateway).filter(g => g !== back).map(g => ({ x: g.position.x - back.position.x + gx, z: g.position.z - back.position.z + gz }));
    const mine = (x, z) => others.every(o => Math.hypot(x - gx, z - gz) < Math.hypot(x - o.x, z - o.z));
    const clear = q => [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].every(([s, t]) => { const c = Math.cos(q.turn * Math.PI / 180), k = Math.sin(q.turn * Math.PI / 180), u = s * q.w / 2, v = t * q.d / 2; return mine(q.x + u * c - v * k, q.z + u * k + v * c); });
    const slab = q => q.top - q.low < 4 && q.low - ground > 20;
    const seen = blocks.filter(q => solid(q) && clear(q) && !slab(q) && inwards(q) > 6 && distance(q) < FAR && (q.top - ground - 3) / distance(q) > .035).map(q => ({ ...q, size: (q.top - ground) * Math.max(q.w, q.d) / distance(q) ** 2 })).sort((p, q) => q.size - p.size).slice(0, 32);
    const near = [...trees.values()].filter(q => inwards(q) > 5 && inwards(q) < 95 && aside(q) < 62 && mine(q.x, q.z) && !q.species?.palm).sort((p, q) => distance(p) - distance(q)).slice(0, 34);
    views[gateway.id] = {
      blocks: seen.map(q => [round(q.x), round(q.z), round(q.w), round(q.d), round(q.top - ground), q.turn, q.color, q.low - ground > 2.5 ? round(q.low - ground) : 0]),
      trees: near.map(q => [+q.x.toFixed(2), +q.z.toFixed(2), +q.height.toFixed(1), q.species?.plant ?? 'rain-tree', +(q.y - ground).toFixed(1)]),
    };
    console.log(`${gateway.id}: ${seen.length} blocks, ${near.length} trees`);
  }
  world.dispose();
}
await server.close();
const rows = list => list.map(row => JSON.stringify(row)).join(', ');
fs.writeFileSync(FILE, `/**
 * What is seen of each district over the banks from the road beyond its border (docs/PASSAGES.md). Written by
 * \`node scripts/passage-views.mjs\` from the districts as built; run it again when one changes by a road out of it.
 */
import type { PlantSpecies } from './plant-species';

export interface PassageView {
  /** Buildings as plain blocks: middle, length, depth, height, degrees off the x axis, colour, and how high their underside is. */
  blocks: readonly (readonly [x: number, z: number, w: number, d: number, h: number, turn: number, color: string, low: number])[];
  /** Trees near the road, as the district plants them. */
  trees: readonly (readonly [x: number, z: number, height: number, species: PlantSpecies, y: number])[];
}
export const PASSAGE_VIEWS: Readonly<Record<string, PassageView>> = {
${Object.entries(views).sort(([p], [q]) => p.localeCompare(q)).map(([id, v]) => `  '${id}': {\n    blocks: [${rows(v.blocks)}],\n    trees: [${rows(v.trees)}],\n  },`).join('\n')}
};
`);
