import * as THREE from 'three';
import { accelerateTerrainRaycast } from './terrain-raycast';
import { planPath, type PlanPoint } from './level-plan';
import { BUKIT_TIMAH_BANK_SLOPE, BUKIT_TIMAH_HILL_FOOT, BUKIT_TIMAH_HILL_PADS, BUKIT_TIMAH_QUARRY, BUKIT_TIMAH_RAIL_LEVEL, BUKIT_TIMAH_STATION_YARD, BUKIT_TIMAH_STREETS, BUKIT_TIMAH_SUMMIT, BUKIT_TIMAH_TRUSS, insideOutline, lineDistance, ringDistance } from './bukit-timah-layout';

/**
 * Bukit Timah's ground off the level town: the hill, which rises from its foot (`BUKIT_TIMAH_HILL_FOOT`) to the summit
 * with the quarry cut into its western side, and the railway's bank, which carries the Rail Corridor up to the truss
 * over Bukit Timah Road and holds the old station's yard at the same level south of the canal. Every height is
 * authored: the hill is about a fifth of its real height and nothing was surveyed. One sampled grid for each serves
 * the drawn mesh and the height the game walks on, so the two cannot drift apart. Everywhere else the town is level.
 */
const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const S = BUKIT_TIMAH_SUMMIT;

/** The hill before its stopping places are levelled: nothing within three metres of its foot, then up to the summit's
 * clearing, with the quarry's floor and face cut out of it. */
function slope(x: number, z: number) {
  if (!insideOutline(BUKIT_TIMAH_HILL_FOOT, x, z)) return 0;
  const edge = Math.max(0, ringDistance(BUKIT_TIMAH_HILL_FOOT, x, z) - 3), top = Math.max(0, Math.hypot(x - S.x, z - S.z) - S.clearing);
  if (edge <= 0) return 0;
  let h = S.height * Math.pow(edge / (edge + top * .92), 1.12);
  // The ground is not a cone: low swells and gullies across it, dying out at the foot and at the top.
  h += (Math.sin(x * .11 + 1.3) * Math.cos(z * .09 + .4) + .5 * Math.sin(x * .23 - z * .19)) * 1.2 * smooth(h / 8) * (1 - smooth((h - S.height + 7) / 5));
  // The quarry: level round the water, and the face rising from eight metres off its bank.
  const quarry = insideOutline(BUKIT_TIMAH_QUARRY, x, z) ? 0 : ringDistance(BUKIT_TIMAH_QUARRY, x, z);
  // Behind the face the ground stands higher than the slope alone would put it: the quarry was cut into a spur. The
  // west bank, towards the corridor, stays low.
  const spur = 11 * smooth((quarry - 3) / 9) * (1 - smooth((quarry - 24) / 26)) * smooth((x + 98) / 26) * smooth(edge / 16);
  return (Math.max(0, h) + spur) * smooth((quarry - 3) / 6);
}
const padLevels = BUKIT_TIMAH_HILL_PADS.map(pad => ({ ...pad, y: Math.round(slope(pad.x, pad.z) * 10) / 10 }));
/** The height each stopping place is levelled at. */
export const BUKIT_TIMAH_PAD_LEVELS: readonly { id: string; name: string; x: number; z: number; r: number; y: number; shelter: boolean }[] = padLevels;
function hill(x: number, z: number) {
  let h = slope(x, z);
  if (h <= 0) return 0;
  for (const pad of padLevels) { const d = Math.hypot(x - pad.x, z - pad.z); if (d < pad.r + 16) h += (pad.y - h) * (1 - smooth((d - pad.r) / 16)); }
  return h;
}

const bankLine = planPath(BUKIT_TIMAH_STREETS.find(s => s.id === 'rail-corridor-bank')!, 8), yardLine = planPath(BUKIT_TIMAH_STREETS.find(s => s.id === 'rail-corridor-station')!, 8);
const bankLength = bankLine.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - bankLine[i][0], p[1] - bankLine[i][1]), 0);
/** Half the level top of the bank, where the path runs. */
const BANK_TOP = 5;
/** How far along a line the point nearest to `x, z` is, and how far off the line that point is. */
function onLine(line: readonly PlanPoint[], x: number, z: number) {
  let best = Infinity, arc = 0, run = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; arc = run + l * t; }
    run += l;
  }
  return { off: best, arc };
}
const ridge = (level: number, off: number) => Math.max(0, Math.min(level, (BANK_TOP + level / BUKIT_TIMAH_BANK_SLOPE - off) * BUKIT_TIMAH_BANK_SLOPE));
/** The railway's bank: nothing between the abutments (the road and the canal pass there), the bank climbing to the
 * truss north of them and the station's yard south of them. */
function rail(x: number, z: number) {
  const T = BUKIT_TIMAH_TRUSS, level = BUKIT_TIMAH_RAIL_LEVEL;
  if (z > T.northZ && z < T.southZ) return 0;
  if (z <= T.northZ) {
    if (x < 30 || x > 132 || z < 30) return 0;
    const { off, arc } = onLine(bankLine, x, z);
    // Level for the last fourteen metres before the bridge; before that it climbs from the ground.
    return ridge(level * Math.min(1, arc / (bankLength - 14)), arc <= 0 ? Infinity : off);
  }
  if (x < 84 || x > 184) return 0;
  const yard = insideOutline(BUKIT_TIMAH_STATION_YARD, x, z) ? Math.min(level, ringDistance(BUKIT_TIMAH_STATION_YARD, x, z) * BUKIT_TIMAH_BANK_SLOPE) : 0;
  return Math.max(yard, z < 150 ? ridge(level, lineDistance(yardLine, x, z)) : 0);
}

interface Grid { minX: number; minZ: number; step: number; columns: number; rows: number; authored: (x: number, z: number) => number; heights?: Float32Array }
const grid = (minX: number, maxX: number, minZ: number, maxZ: number, step: number, authored: Grid['authored']): Grid => ({ minX, minZ, step, columns: (maxX - minX) / step + 1, rows: (maxZ - minZ) / step + 1, authored });
const HILL = grid(-136, 154, -208, -28, 2, hill), RAIL = grid(30, 186, 30, 208, 1, rail);
function heights(g: Grid) {
  if (g.heights) return g.heights;
  g.heights = new Float32Array(g.columns * g.rows);
  for (let j = 0; j < g.rows; j++) for (let i = 0; i < g.columns; i++) g.heights[j * g.columns + i] = Math.round(g.authored(g.minX + i * g.step, g.minZ + j * g.step) * 1000) / 1000;
  return g.heights;
}
/** The height on a grid: the same diagonal split and samples as the drawn ground. */
function sample(g: Grid, x: number, z: number) {
  const fx = (x - g.minX) / g.step, fz = (z - g.minZ) / g.step;
  if (fx <= 0 || fz <= 0 || fx >= g.columns - 1 || fz >= g.rows - 1) return 0;
  const h = heights(g), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = h[j * g.columns + i], b = h[j * g.columns + i + 1], c = h[(j + 1) * g.columns + i], d = h[(j + 1) * g.columns + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** The ground's height over the town's level: the hill, the railway's bank, and nothing anywhere else. */
export function bukitTimahGroundHeight(x: number, z: number) {
  return z < -28 ? sample(HILL, x, z) : z > 30 && x > 30 ? sample(RAIL, x, z) : 0;
}

/**
 * The two pieces of ground as meshes, painted vertex by vertex: leaf litter on the hill, darker under the summit and
 * bare rock where the quarry's face is too steep to hold soil; grass on the railway's bank. A vertex at the town's
 * level lies a little under the town's own ground, which covers the join.
 */
export function buildBukitTimahGround() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96 });
  const litter = new THREE.Color('#6f7f52'), deep = new THREE.Color('#5d7048'), rock = new THREE.Color('#a39c8d'), grass = new THREE.Color('#87a06c');
  const undo: (() => void)[] = [], geometries: THREE.BufferGeometry[] = [];
  const meshes = ([[HILL, 'Bukit Timah Hill'], [RAIL, 'Railway bank']] as const).map(([g, name]) => {
    const h = heights(g), positions: number[] = [], colors: number[] = [], indices: number[] = [], color = new THREE.Color();
    for (let j = 0; j < g.rows; j++) for (let i = 0; i < g.columns; i++) {
      const x = g.minX + i * g.step, z = g.minZ + j * g.step, y = h[j * g.columns + i];
      positions.push(x, y > 0 ? y : -.06, z);
      if (g === HILL) {
        const east = h[j * g.columns + Math.min(g.columns - 1, i + 1)], south = h[Math.min(g.rows - 1, j + 1) * g.columns + i], steep = Math.hypot(east - y, south - y) / g.step;
        const speckle = Math.sin(x * 1.7 + z * 2.3) * .5 + .5;
        color.copy(litter).lerp(deep, Math.min(1, y / S.height) * .7 + speckle * .2).lerp(rock, smooth((steep - .95) / .4));
        if (y <= 0) color.copy(grass);
      } else color.copy(grass);
      colors.push(color.r, color.g, color.b);
      if (i < g.columns - 1 && j < g.rows - 1) {
        const n = j * g.columns + i;
        // Squares that lie wholly at the town's level are left to the town's own ground.
        if (y > 0 || h[n + 1] > 0 || h[n + g.columns] > 0 || h[n + g.columns + 1] > 0) indices.push(n, n + g.columns, n + 1, n + g.columns + 1, n + 1, n + g.columns);
      }
    }
    const geometry = new THREE.BufferGeometry(); geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material); mesh.name = name; mesh.receiveShadow = true;
    mesh.userData.groundSurface = mesh.userData.terrain = true;
    undo.push(accelerateTerrainRaycast(mesh, g.columns, g.rows)); geometries.push(geometry);
    return mesh;
  });
  return { meshes, dispose() { undo.forEach(u => u()); geometries.forEach(g => g.dispose()); material.dispose(); } };
}
