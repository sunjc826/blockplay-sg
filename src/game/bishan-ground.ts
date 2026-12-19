import * as THREE from 'three';
import type { SceneKit } from './scene-kit';
import { accelerateTerrainRaycast } from './terrain-raycast';
import { planPath, streetPavement, type PlanPoint } from './level-plan';
import { BISHAN_HILL, BISHAN_PARK_BAND, BISHAN_POND, BISHAN_RIVER_LINE, BISHAN_STREETS, BISHAN_VALLEY } from './bishan-layout';

/**
 * Bishan-Ang Mo Kio Park's ground: the river's valley, cut half a metre below the town with banks that shelve to a bed
 * shallow enough to wade, the lotus pond, and Recycle Hill. Positions follow the `river-town` plan; every height is
 * authored, since no levels were surveyed. One sampled grid serves the drawn mesh and the height the game walks on,
 * so the two cannot drift apart. Outside the park's band the town is level.
 */
const STEP = 2;
const COLUMNS = (BISHAN_PARK_BAND.maxX - BISHAN_PARK_BAND.minX) / STEP + 1, ROWS = (BISHAN_PARK_BAND.maxZ - BISHAN_PARK_BAND.minZ) / STEP + 1;
const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
/** How much of the valley's depth is reached across a bank, from the bed (0) to the bank's top (1): a gentle grass
 * slope down from the lawn, a short steeper lip at the water's edge, and a shelving margin to the bed. Most of the
 * water then lies deep enough over its bed to be seen into (water-beds). */
const bankProfile = (t: number) => t <= 0 ? 1 : t >= 1 ? 0 : t <= .45 ? 1 - .12 * t / .45 : t <= .62 ? .88 - .66 * smooth((t - .45) / .17) : .22 * (1 - smooth((t - .62) / .38));
function distanceTo(line: readonly PlanPoint[], x: number, z: number) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
export const distanceToBishanRiver = (x: number, z: number) => distanceTo(BISHAN_RIVER_LINE, x, z);
/** The roads that cross the park on causeways: the valley closes up to them. */
const causeways = BISHAN_STREETS.filter(street => street.id === 'marymount-road' || street.id === 'bishan-road')
  .map(street => ({ half: street.width / 2 + streetPavement(street) + 1.5, line: planPath(street, 4).filter(([, z]) => z > BISHAN_PARK_BAND.minZ - 30 && z < BISHAN_PARK_BAND.maxZ + 30) }));

function authored(x: number, z: number) {
  if (z <= BISHAN_PARK_BAND.minZ || z >= BISHAN_PARK_BAND.maxZ) return 0;
  const river = distanceToBishanRiver(x, z), reach = BISHAN_VALLEY.bed(x) + BISHAN_VALLEY.bank(x);
  let low = 0;
  if (river < reach) {
    const road = Math.min(...causeways.map(c => distanceTo(c.line, x, z) - c.half));
    low = -BISHAN_VALLEY.depth * bankProfile((river - BISHAN_VALLEY.bed(x)) / BISHAN_VALLEY.bank(x)) * smooth(road / 5);
  }
  const pond = Math.hypot(x - BISHAN_POND.x, z - BISHAN_POND.z);
  if (pond < BISHAN_POND.radius + BISHAN_POND.bank) low = Math.min(low, -BISHAN_POND.depth * (1 - smooth((pond - BISHAN_POND.radius) / BISHAN_POND.bank)));
  const hill = Math.hypot(x - BISHAN_HILL.x, z - BISHAN_HILL.z);
  return low + (hill < BISHAN_HILL.radius ? BISHAN_HILL.height * (1 - smooth((hill - BISHAN_HILL.top) / (BISHAN_HILL.radius - BISHAN_HILL.top))) : 0);
}
let grid: Float32Array | undefined;
function heights() {
  if (grid) return grid;
  grid = new Float32Array(COLUMNS * ROWS);
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLUMNS; i++) grid[j * COLUMNS + i] = Math.round(authored(BISHAN_PARK_BAND.minX + i * STEP, BISHAN_PARK_BAND.minZ + j * STEP) * 1000) / 1000;
  return grid;
}

/** The height walked on: the same diagonal split and samples as the drawn ground. */
export function bishanGroundHeight(x: number, z: number) {
  if (z <= BISHAN_PARK_BAND.minZ || z >= BISHAN_PARK_BAND.maxZ || x <= BISHAN_PARK_BAND.minX || x >= BISHAN_PARK_BAND.maxX) return 0;
  const h = heights(), fx = (x - BISHAN_PARK_BAND.minX) / STEP, fz = (z - BISHAN_PARK_BAND.minZ) / STEP;
  const i = Math.min(COLUMNS - 2, Math.floor(fx)), j = Math.min(ROWS - 2, Math.floor(fz)), u = fx - i, v = fz - j;
  const a = h[j * COLUMNS + i], b = h[j * COLUMNS + i + 1], c = h[(j + 1) * COLUMNS + i], d = h[(j + 1) * COLUMNS + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** Whether water stands here: in the river or the pond. */
export const insideBishanWater = (x: number, z: number) => bishanGroundHeight(x, z) < BISHAN_VALLEY.water - .02;

/** The park's ground and the water lying in it. The water is one sheet at the river's level, cut to the grid's cells
 * that dip under it: its edge is hidden under the bank, which rises through it. */
export function buildBishanGround(kit: SceneKit, water: THREE.Material) {
  const h = heights(), positions: number[] = [], colors: number[] = [], indices: number[] = [], wet: number[] = [];
  const park = new THREE.Color('#8fae6c'), town = new THREE.Color('#7d9661'), bank = new THREE.Color('#7d9a58'), silt = new THREE.Color('#a8926a'), bed = new THREE.Color('#8f8a72'), crown = new THREE.Color('#84a561');
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLUMNS; i++) {
    const x = BISHAN_PARK_BAND.minX + i * STEP, z = BISHAN_PARK_BAND.minZ + j * STEP, y = h[j * COLUMNS + i];
    // The park's lawn is a shade lighter than the town's and fades into it at the band's edges, so no seam shows.
    const lawn = town.clone().lerp(park, smooth(Math.min(z - BISHAN_PARK_BAND.minZ, BISHAN_PARK_BAND.maxZ - z) / 12));
    // Grass to the water's edge, a line of silt where the water laps, pebbles under it.
    const color = y > .05 ? lawn.clone().lerp(crown, Math.min(1, y / BISHAN_HILL.height)) : y > BISHAN_VALLEY.water + .05 ? lawn.clone().lerp(bank, Math.min(1, -y / .1))
      : y > BISHAN_VALLEY.water - .07 ? silt.clone() : silt.clone().lerp(bed, Math.min(1, (BISHAN_VALLEY.water - y) / .3));
    color.multiplyScalar(.97 + .03 * Math.sin(x * .37 + z * .6) * Math.sin(z * 1.2));
    positions.push(x, y, z); colors.push(color.r, color.g, color.b);
    if (i < COLUMNS - 1 && j < ROWS - 1) {
      const n = j * COLUMNS + i; indices.push(n, n + COLUMNS, n + 1, n + COLUMNS + 1, n + 1, n + COLUMNS);
      if (Math.min(y, h[n + 1], h[n + COLUMNS], h[n + COLUMNS + 1]) < BISHAN_VALLEY.water) wet.push(x, BISHAN_VALLEY.water, z, x, BISHAN_VALLEY.water, z + STEP, x + STEP, BISHAN_VALLEY.water, z, x + STEP, BISHAN_VALLEY.water, z + STEP, x + STEP, BISHAN_VALLEY.water, z, x, BISHAN_VALLEY.water, z + STEP);
    }
  }
  const geometry = kit.geo(new THREE.BufferGeometry()); geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geometry.computeVertexNormals();
  const turf = kit.mat('#ffffff', .96); turf.vertexColors = true;
  const ground = new THREE.Mesh(geometry, turf); ground.name = 'bishan-river-park-ground'; ground.receiveShadow = true;
  ground.userData.groundSurface = ground.userData.terrain = true; kit.scene.add(ground);
  const disposeRaycast = accelerateTerrainRaycast(ground, COLUMNS, ROWS);
  const sheetGeometry = kit.geo(new THREE.BufferGeometry());
  sheetGeometry.setAttribute('position', new THREE.Float32BufferAttribute(wet, 3)); sheetGeometry.computeVertexNormals();
  const sheet = new THREE.Mesh(sheetGeometry, water); sheet.name = 'bishan-river-water'; sheet.receiveShadow = true; sheet.renderOrder = 1;
  sheet.userData.rainContact = 'water'; sheet.userData.waterFloor = bishanGroundHeight; kit.scene.add(sheet);
  return { ground, sheet, dispose() { disposeRaycast(); } };
}
