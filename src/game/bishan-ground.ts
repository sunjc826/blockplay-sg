import * as THREE from 'three';
import type { SceneKit } from './scene-kit';
import { accelerateTerrainRaycast } from './terrain-raycast';
import { lazyRaycast } from './heartland-street-ground';
import { cutBands, subdivide } from './kerbed-ground';
import { createRoadField } from './road-field';
import type { KerbedStreets } from './kerbed-streets';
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

/**
 * The ground's cells cut back to the kerb where a street crosses the park (kerbed-streets): what is left keeps the
 * grid's own surface, colour and shading, and comes down with the dropped kerbs at the crossings. Each cell clear of
 * the carriageway is kept whole.
 */
let offStreetsKept: Float32Array[] | undefined;
function offStreets(source: THREE.BufferGeometry, streets: KerbedStreets) {
  // The same every build, so worked out once.
  if (offStreetsKept) { const kept = new THREE.BufferGeometry(); (['position', 'color', 'normal'] as const).forEach((name, n) => kept.setAttribute(name, new THREE.Float32BufferAttribute(offStreetsKept![n].slice(), 3))); return kept; }
  // Under the streets' footways the ground lies as far below them as the town's does, so the two do not flicker.
  const wide = createRoadField(streets.streets.map((_, i) => streets.carriageway(i)), { reach: 6 });
  const under = (x: number, z: number) => { const s = wide.signed(x, z); return s < 3.4 ? .02 : s < 5.4 ? .02 * (5.4 - s) / 2 : 0; };
  const field = streets.field(), names = ['position', 'color', 'normal'] as const, attributes = names.map(name => source.getAttribute(name)), index = source.index!;
  const out: number[][] = names.map(() => []);
  for (let t = 0; t < index.count; t += 3) {
    const corners = [0, 1, 2].map(k => index.getX(t + k)), xz = corners.flatMap(i => [attributes[0].getX(i), attributes[0].getZ(i)]);
    const push = (i: number) => attributes.forEach((a, n) => out[n].push(a.getX(i), a.getY(i) - (n ? 0 : under(a.getX(i), a.getZ(i))), a.getZ(i)));
    const crossing = !!streets.crossingAt((xz[0] + xz[2] + xz[4]) / 3, (xz[1] + xz[3] + xz[5]) / 3, 3);
    if (!crossing && corners.every((_, k) => field.signed(xz[k * 2], xz[k * 2 + 1]) > 1.5)) { corners.forEach(push); continue; }
    // Each piece's corners take the cell's own surface, colour and normal where they fall in it.
    const [ax, az, bx, bz, cx, cz] = xz, area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    // Fine at a crossing, so the ground follows its dropped kerbs.
    const pieces = cutBands(crossing ? subdivide(xz, .5) : xz, field, [0], { maxEdge: 1 }).bands[1].triangles;
    for (let p = 0; p < pieces.length; p += 2) {
      const x = pieces[p], z = pieces[p + 1];
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area, w = [1 - u - v, u, v];
      attributes.forEach((a, n) => {
        const value = [0, 1, 2].map(axis => corners.reduce((sum, i, k) => sum + w[k] * a.getComponent(i, axis), 0));
        if (n === 0) { value[0] = x; value[2] = z; value[1] += streets.kerbDrop(x, z) - under(x, z); }
        out[n].push(...value);
      });
    }
  }
  offStreetsKept = out.map(values => new Float32Array(values));
  return offStreets(source, streets);
}

/** The park's ground and the water lying in it. The water is one sheet at the river's level, cut to the grid's cells
 * that dip under it: its edge is hidden under the bank, which rises through it. With `streets`, the ground is cut back
 * to their kerbs where they cross the park. */
export function buildBishanGround(kit: SceneKit, water: THREE.Material, streets?: KerbedStreets) {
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
  const grid = new THREE.BufferGeometry(); grid.setIndex(indices);
  grid.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  grid.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); grid.computeVertexNormals();
  const geometry = kit.geo(streets ? offStreets(grid, streets) : grid);
  if (streets) grid.dispose();
  const turf = kit.mat('#ffffff', .96); turf.vertexColors = true;
  const ground = new THREE.Mesh(geometry, turf); ground.name = 'bishan-river-park-ground'; ground.userData.waterBed = BISHAN_VALLEY.water; ground.receiveShadow = true;
  ground.userData.groundSurface = ground.userData.terrain = true; kit.scene.add(ground);
  const disposeRaycast = streets ? lazyRaycast(ground) : accelerateTerrainRaycast(ground, COLUMNS, ROWS);
  const sheetGeometry = kit.geo(new THREE.BufferGeometry());
  sheetGeometry.setAttribute('position', new THREE.Float32BufferAttribute(wet, 3)); sheetGeometry.computeVertexNormals();
  const sheet = new THREE.Mesh(sheetGeometry, water); sheet.name = 'bishan-river-water'; sheet.receiveShadow = true; sheet.renderOrder = 1;
  sheet.userData.rainContact = 'water'; sheet.userData.waterFloor = bishanGroundHeight; kit.scene.add(sheet);
  return { ground, sheet, dispose() { disposeRaycast(); } };
}
