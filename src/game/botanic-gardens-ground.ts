import * as THREE from 'three';
import { accelerateTerrainRaycast } from './terrain-raycast';
import { accelerateMeshRaycast } from './mesh-raycast';
import { behindFootways, clipToField, cutTerrainToKerb } from './terrain-kerb-cut';
import { lazyRaycast } from './heartland-street-ground';
import type { KerbedStreets } from './kerbed-streets';

/**
 * The Botanic Gardens' ground: two hills, a rain forest ridge and Palm Valley falling north between
 * them to Symphony Lake (docs/level-reviews/botanic-gardens-plan.json), with low folds in the lawns. Positions follow the plan;
 * every height is authored, since no official levels are published. One sampled grid serves the
 * drawn mesh and the height the game walks on, so the two cannot drift apart.
 */
export const BOTANIC_EXTENT = { minX: -215, maxX: 215, minZ: -265, maxZ: 265 };
/** Perimeter road centrelines; the ground is level from 8 m inside them outward. */
export const BOTANIC_EDGE = { x: 205, z: 258 };
/** Two of the edge roads bend into the gardens where another road joins them from outside (docs/PASSAGES.md): Bukit Timah
 * Road at Adam Road and Cluny Road at Nassim Road. Where each one's middle line runs, by x and by z. */
export const bukitTimahRoadZ = (x: number) => profile(x, [[14, -BOTANIC_EDGE.z], [66, -243], [94, -243], [146, -BOTANIC_EDGE.z]]);
export const clunyRoadX = (z: number) => profile(z, [[112, BOTANIC_EDGE.x], [158, 191], [178, 191], [224, BOTANIC_EDGE.x]]);
/** How far inside the four edge roads' middle lines a point lies, or less than nothing beyond them. */
export const insideBotanicEdge = (x: number, z: number) => Math.min(BOTANIC_EDGE.x + x, clunyRoadX(z) - x, z - bukitTimahRoadZ(x), BOTANIC_EDGE.z - z);
export const BOTANIC_RING = [{ x: -205, z: 34 }, { x: -70, z: 30 }, { x: 0, z: 36 }, { x: 70, z: 40 }, { x: 205, z: 36 }];

export interface Lake { cx: number; cz: number; rx: number; rz: number }
export interface LandDisc { x: number; z: number; r: number; y: number }
export const SWAN_LAKE: Lake = { cx: -105, cz: 188, rx: 60, rz: 40 };
export const SYMPHONY_LAKE: Lake = { cx: 24, cz: -206, rx: 56, rz: 32 };
/** Land standing in or against a lake: the stage islet, the gazebo landing and Swan Lake's island. */
export const STAGE_ISLET: LandDisc = { x: -12, z: -184, r: 15, y: .9 };
export const GAZEBO_LANDING: LandDisc = { x: -100, z: 226, r: 8, y: .4 };
export const SWAN_ISLAND: LandDisc = { x: -112, z: 176, r: 9, y: .8 };
/** Points of the bank that run out into the water, so that neither shore is a plain oval. */
const BANKS: readonly LandDisc[] = [{ x: -156, z: 158, r: 11, y: .4 }, { x: -58, z: 212, r: 10, y: .4 }, { x: -62, z: 156, r: 9, y: .4 }, { x: 70, z: -228, r: 11, y: .4 }, { x: 58, z: -178, r: 9, y: .4 }, { x: -20, z: -228, r: 10, y: .4 }];
const ISLETS: readonly LandDisc[] = [STAGE_ISLET, GAZEBO_LANDING, SWAN_ISLAND], DISCS = [...ISLETS, ...BANKS];

/** Level ground under a building: its footprint and the height it stands at. */
export const BOTANIC_PADS = {
  burkill: { x: -130, z: -52, w: 22, d: 16, y: 11 },
  corner: { x: 106, z: -192, w: 20, d: 16, y: 4 },
  /** Level ground under the Corner House stair, which would otherwise start on a cross slope. */
  cornerStair: { x: 100, z: -176, w: 5, d: 12, y: 4 },
  bandstand: { x: -1, z: 89, w: 14, d: 14, y: 6 },
  plaza: { x: 11, z: 16, w: 82, d: 28, y: 6 },
  orchidGate: { x: -36, z: 13, w: 12, d: 18, y: 6 },
  /** The Orchid Garden's court on the lowest terrace, and the lawns the large arena's other two rings lie on. */
  orchidCourt: { x: -62, z: -42, w: 17, d: 15, y: 4.2 },
  valleyLawn: { x: 16, z: -46, w: 18, d: 14, y: 4.7 },
  forestLawn: { x: 100, z: -50, w: 23, d: 14, y: 6.3 },
  forestClearing: { x: 156, z: 63, w: 18, d: 13, y: 5 },
  /** The ring at the ravine's mouth (district-team-arenas.ts), where the valley's edge would otherwise lift one side a hair. */
  ravineMouth: { x: -92, z: -152, w: 16, d: 8, y: 0 },
  /** Level feet for two of the canopy walk's stairs. */
  valleyStairFoot: { x: 67.8, z: -13, w: 2, d: 3, y: 4.25 },
  walkStairFoot: { x: 112, z: -3.4, w: 3, d: 2, y: 6.05 },
  mistHouse: { x: -172, z: -50, w: 11, d: 17, y: 8 },
} as const;

/**
 * Low folds in the lawns: a rise you can sit behind, with grass on it. Each is an oval `rx` by `rz` metres from its
 * middle to its edge and `h` high, on ground that is otherwise level or an even slope.
 */
export const BOTANIC_FOLDS: readonly { x: number; z: number; rx: number; rz: number; h: number }[] = [
  { x: -4, z: 144, rx: 15, rz: 9, h: 1.7 }, { x: -20, z: 178, rx: 8, rz: 14, h: 1.3 }, { x: 44, z: 148, rx: 11, rz: 9, h: 1.6 }, { x: -2, z: 206, rx: 9, rz: 7, h: 1.2 },
  { x: 122, z: 134, rx: 13, rz: 9, h: 1.7 }, { x: 178, z: 184, rx: 11, rz: 10, h: 1.7 }, { x: 146, z: 168, rx: 7, rz: 13, h: 1.4 }, { x: 52, z: 124, rx: 12, rz: 7, h: 1.3 },
  { x: -22, z: -34, rx: 9, rz: 8, h: 1.4 }, { x: 40, z: -26, rx: 11, rz: 8, h: 1.5 }, { x: -40, z: -72, rx: 9, rz: 9, h: 1.3 }, { x: 56, z: -58, rx: 9, rz: 11, h: 1.4 }, { x: 16, z: -96, rx: 9, rz: 7, h: 1 },
  { x: -12, z: -102, rx: 11, rz: 8, h: 1.5 }, { x: 34, z: -92, rx: 12, rz: 7, h: 1.4 }, { x: 8, z: -114, rx: 10, rz: 6, h: 1.2 },
  { x: 6, z: -142, rx: 15, rz: 6, h: 1.1 }, { x: 34, z: -134, rx: 12, rz: 7, h: 1.4 }, { x: -44, z: -146, rx: 14, rz: 7, h: 1.4 }, { x: -46, z: -164, rx: 11, rz: 6, h: 1.1 },
  { x: -72, z: -198, rx: 10, rz: 9, h: 1.7 }, { x: -96, z: -224, rx: 11, rz: 12, h: 1.6 }, { x: -62, z: -124, rx: 8, rz: 9, h: 1.2 }, { x: -84, z: -128, rx: 8, rz: 12, h: 1.5 },
  { x: 128, z: -152, rx: 13, rz: 9, h: 1.7 }, { x: 172, z: -140, rx: 9, rz: 9, h: 1.4 }, { x: 88, z: -138, rx: 12, rz: 8, h: 1.5 },
];
/** Where the water of both lakes stands. */
export const LAKE_SURFACE = .08;
/** The mound behind the Ginger Garden's waterfall: up from the ring road, level at the top, and cut off behind the rock face. */
export const WATERFALL_TOP = { x: -152, z: 65, half: 10, y: 5.5, back: 56, crest: 58.4 } as const;

const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
/** Piecewise profile with eased joins, so a terrace meets its bank without a crease. */
function profile(n: number, points: readonly (readonly [number, number])[]) {
  if (n <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) if (n <= points[i][0]) {
    const [a, h] = points[i - 1], [b, k] = points[i]; return h + (k - h) * smooth((n - a) / (b - a));
  }
  return points.at(-1)![1];
}
function distanceToPath(x: number, z: number, points: readonly { x: number; z: number }[]) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz));
  }
  return best;
}
export const distanceToRing = (x: number, z: number) => distanceToPath(x, z, BOTANIC_RING);
/** The ring road's own grade: level in the west, over the saddle at Orchid Plaza, along the forest ridge and down to Cluny Road. */
const ringHeight = (x: number) => profile(x, [[-200, 0], [-105, 0], [-45, 6], [95, 6], [150, 5], [193, 0]]);

function authored(x: number, z: number) {
  // Bandstand hill: a broad dome with a level crown.
  let h = 6 * smooth((1 - Math.hypot((x - 5) / 56, (z - 95) / 46)) / .68);
  // Orchid hill: three terraces at 4, 8 and 11 m.
  h = Math.max(h, profile(Math.hypot((x + 125) / 78, (z + 50) / 72), [[.3, 11], [.44, 8], [.58, 8], [.72, 4], [.84, 4], [1, 0]]));
  // Rain forest ridge: highest along its west rim, above the valley.
  const ridge = profile(x, [[70, 0], [90, 1], [178, 1], [197, 0]]) * profile(z, [[-124, 0], [-100, 1], [100, 1], [124, 0]]);
  h = Math.max(h, ridge * (6.5 - 1.5 * smooth((x - 90) / 60)));
  // Palm Valley: from the plaza saddle down to the lake, with one step in the lawn at z = -62.
  const floor = profile(z, [[-168, .5], [-150, 1], [-66, 3], [-60, 4.5], [2, 6]]);
  const t = Math.max(0, Math.min(1, (8 - z) / 158)), west = -42 - 20 * t, east = 58 + 20 * t;
  const outside = Math.max(0, west - x, x - east, z - 44, -168 - z);
  h = Math.max(h, floor * (1 - smooth(outside / 24)));
  // Corner House slope.
  h = Math.max(h, 4 * smooth((1 - Math.hypot((x - 106) / 34, (z + 192) / 30)) / .4));
  for (const fold of BOTANIC_FOLDS) h += fold.h * smooth(1 - Math.hypot((x - fold.x) / fold.rx, (z - fold.z) / fold.rz));
  {
    const T = WATERFALL_TOP, side = Math.max(0, Math.abs(x - T.x) - T.half), up = smooth((z - 41) / (T.back - 41)), cut = z <= T.crest ? 1 : Math.max(0, 1 - (z - T.crest) / 2.6);
    h = Math.max(h, T.y * up * (1 - smooth(side / 12)) * cut);
  }
  for (const pad of Object.values(BOTANIC_PADS)) {
    const d = Math.max(0, Math.abs(x - pad.x) - pad.w / 2 - 2, Math.abs(z - pad.z) - pad.d / 2 - 2);
    if (d < 7) h += (pad.y - h) * (1 - smooth(d / 7));
  }
  const road = distanceToRing(x, z);
  if (road < 20) h += (ringHeight(x) - h) * (1 - smooth((road - 7) / 13));
  for (const disc of ISLETS) h = Math.max(h, disc.y * (1 - smooth((Math.hypot(x - disc.x, z - disc.z) - disc.r + 3) / 3)));
  // A bank slopes evenly into the water, so that its edge is a line and not the steps of the grid.
  for (const disc of BANKS) h = Math.max(h, Math.min(disc.y, (disc.r - .3 - Math.hypot(x - disc.x, z - disc.z)) * .09));
  return h * smooth((insideBotanicEdge(x, z) - 8) / 16);
}
/** How deep the lakes are cut, and how far in from a shore or an islet the bed stays level before it falls away. */
export const LAKE_BASIN = { depth: 1.5, margin: 3.2, slope: 5 };
/**
 * The lake beds, as a depth below the authored ground: drawn, so the water can be seen into, and never
 * walked on. The margin keeps every grid cell that straddles a shore level, so no lawn dips beside the water.
 */
function basin(x: number, z: number) {
  let depth = 0;
  for (const lake of [SWAN_LAKE, SYMPHONY_LAKE]) {
    const inside = (1 - Math.hypot((x - lake.cx) / lake.rx, (z - lake.cz) / lake.rz)) * Math.min(lake.rx, lake.rz);
    if (inside <= LAKE_BASIN.margin) continue;
    let fall = smooth((inside - LAKE_BASIN.margin) / LAKE_BASIN.slope);
    for (const disc of DISCS) fall *= smooth((Math.hypot(x - disc.x, z - disc.z) - disc.r - LAKE_BASIN.margin) / LAKE_BASIN.slope);
    depth = Math.max(depth, LAKE_BASIN.depth * fall);
  }
  return depth;
}

const COLUMNS = 145, ROWS = 178;
const stepX = (BOTANIC_EXTENT.maxX - BOTANIC_EXTENT.minX) / (COLUMNS - 1), stepZ = (BOTANIC_EXTENT.maxZ - BOTANIC_EXTENT.minZ) / (ROWS - 1);
const heights = new Float32Array(COLUMNS * ROWS);
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLUMNS; i++) {
  const x = BOTANIC_EXTENT.minX + i * stepX, z = BOTANIC_EXTENT.minZ + j * stepZ;
  heights[j * COLUMNS + i] = authored(x, z) - basin(x, z);
}

/** Height of the drawn ground, read off the same triangles the mesh draws. A lake bed counts as the level ground it is cut from. */
export function botanicGroundHeight(x: number, z: number) {
  const u = (x - BOTANIC_EXTENT.minX) / stepX, v = (z - BOTANIC_EXTENT.minZ) / stepZ;
  if (!(u > 0 && v > 0 && u < COLUMNS - 1 && v < ROWS - 1)) return 0;
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, n = j * COLUMNS + i;
  const a = heights[n], b = heights[n + 1], c = heights[n + COLUMNS], d = heights[n + COLUMNS + 1];
  return Math.max(0, fu + fv <= 1 ? a + (b - a) * fu + (c - a) * fv : d + (c - d) * (1 - fu) + (b - d) * (1 - fv));
}

export const inLake = (lake: Lake, x: number, z: number, margin = 0) => Math.hypot((x - lake.cx) / (lake.rx + margin), (z - lake.cz) / (lake.rz + margin)) < 1;
/**
 * A lake as collision: rows of rectangles under the ellipse, parted around any land standing in it.
 * Rows are inset to the narrower of their two edges so no rectangle reaches past the drawn shore.
 */
export function lakeSpans(lake: Lake, row = 5) {
  const spans: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
  for (let minZ = lake.cz - lake.rz; minZ < lake.cz + lake.rz - 1e-6; minZ += row) {
    const maxZ = Math.min(minZ + row, lake.cz + lake.rz), far = Math.max(Math.abs(minZ - lake.cz), Math.abs(maxZ - lake.cz));
    const half = lake.rx * Math.sqrt(Math.max(0, 1 - (far / lake.rz) ** 2));
    if (half < 2) continue;
    let pieces: [number, number][] = [[lake.cx - half, lake.cx + half]];
    for (const disc of DISCS) {
      const near = Math.max(0, minZ - disc.z, disc.z - maxZ);
      if (near >= disc.r) continue;
      const chord = Math.sqrt(disc.r ** 2 - near ** 2);
      pieces = pieces.flatMap(([a, b]) => [[a, Math.min(b, disc.x - chord)], [Math.max(a, disc.x + chord), b]].filter(([from, to]) => to - from > 1) as [number, number][]);
    }
    for (const [minX, maxX] of pieces) spans.push({ minX, maxX, minZ, maxZ });
  }
  return spans;
}

/** A ribbon laid on the ground: a path, the ring road, or (with `square`) a paved floor exactly `width` deep. Later ribbons lie over earlier ones. */
export interface GroundRibbon { points: readonly { x: number; z: number }[]; width: number; color: string; square?: boolean; /** Ends in half rounds. */ round?: boolean; /** Metres over the ground, where the usual one will not do. */ lift?: number }

/** The ground and everything paved on it. With `streets` (the town roads at its edge, botanic-gardens-streets.ts), the
 * grid is cut back to their kerbs, its cells by the kerbs a second mesh of the same ground (terrain-kerb-cut), and the
 * paths, the ring road and the floors stop behind their footways. */
export function buildBotanicGround(ribbons: readonly GroundRibbon[], streets?: KerbedStreets) {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const lawn = new THREE.Color('#7f9c5c'), high = new THREE.Color('#6c8a50'), forest = new THREE.Color('#5d7446'), bed = new THREE.Color('#75775a'), silt = new THREE.Color('#3d4b43');
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLUMNS; i++) {
    const x = BOTANIC_EXTENT.minX + i * stepX, z = BOTANIC_EXTENT.minZ + j * stepZ, y = heights[j * COLUMNS + i];
    // The leaf litter under the forest gives way to lawn along a ragged line.
    const ragged = Math.sin(x * .23 + z * .11) * 3 + Math.sin(z * .31 - x * .07) * 2.6, shaded = smooth((Math.min(x - 84, 198 - x, 112 - Math.abs(z)) + ragged) / 9) * smooth((distanceToRing(x, z) - 7) / 5);
    const wet = inLake(SWAN_LAKE, x, z, 2) || inLake(SYMPHONY_LAKE, x, z, 2);
    const color = wet && y < .3 ? bed.clone().lerp(silt, Math.min(1, -y / LAKE_BASIN.depth)) : lawn.clone().lerp(high, Math.min(1, y / 11)).lerp(forest, shaded);
    positions.push(x, y, z); colors.push(color.r, color.g, color.b);
    if (i < COLUMNS - 1 && j < ROWS - 1) { const n = j * COLUMNS + i; indices.push(n, n + COLUMNS, n + 1, n + COLUMNS + 1, n + 1, n + COLUMNS); }
  }
  const source = new THREE.BufferGeometry(); source.setIndex(indices);
  source.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  source.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); source.computeVertexNormals();
  const cut = streets && cutTerrainToKerb(source, streets, { key: 'botanic-gardens' });
  if (cut) source.dispose();
  const geometry = cut?.grid ?? source;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97 });
  const ground = (geometry: THREE.BufferGeometry, name: string) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.name = name;
    mesh.receiveShadow = true; mesh.userData.groundSurface = mesh.userData.terrain = true; return mesh;
  };
  const mesh = ground(geometry, 'Botanic Gardens ground'); mesh.userData.waterBed = LAKE_SURFACE;
  const disposeRaycast = accelerateTerrainRaycast(mesh, COLUMNS, ROWS);
  // Ground cut back to the kerb: laid ground, which the surface ownership pass leaves alone (map-surface-audit.ts).
  if (cut) cut.pieces.userData.laidGround = true;
  const kerbside = cut && ground(cut.pieces, 'Botanic Gardens ground by the kerbs');
  const disposeKerbside = kerbside ? lazyRaycast(kerbside) : () => {};

  // Paths and the ring road are draped a hand's width above the ground, sampled every metre so they follow it.
  const at: number[] = [], tint: number[] = [], faces: number[] = [];
  ribbons.forEach((ribbon, order) => {
    const color = new THREE.Color(ribbon.color), lift = ribbon.lift ?? (ribbon.square ? .14 : order ? .1 : .06), across = Math.max(4, Math.ceil(ribbon.width / 1.5));
    // One strip along the whole line, a row of points every metre or so square to it, so that a bend has no notch in it.
    const rows: [x: number, z: number, nx: number, nz: number][] = [];
    ribbon.points.forEach((p, s) => {
      const a = ribbon.points[Math.max(0, s - 1)], c = ribbon.points[Math.min(ribbon.points.length - 1, s + 1)], turn = Math.hypot(c.x - a.x, c.z - a.z) || 1, nx = -(c.z - a.z) / turn, nz = (c.x - a.x) / turn;
      const last = rows.at(-1);
      if (last) for (let n = 1, steps = Math.max(1, Math.ceil(Math.hypot(p.x - last[0], p.z - last[1]))), [x, z, lx, lz] = last; n <= steps; n++) {
        const t = n / steps, ux = lx + (nx - lx) * t, uz = lz + (nz - lz) * t, unit = Math.hypot(ux, uz) || 1;
        rows.push([x + (p.x - x) * t, z + (p.z - z) * t, ux / unit, uz / unit]);
      } else rows.push([p.x, p.z, nx, nz]);
    });
    // A path ends in a half round, a floor or a road square.
    if (ribbon.round) for (const end of [0, 1]) {
      const [x, z, nx, nz] = end ? rows.at(-1)! : rows[0], out = end ? 1 : -1, half = ribbon.width / 2;
      const cap = [.35, .65, .87, .98].map(t => [x + nz * out * half * t, z - nx * out * half * t, nx * Math.sqrt(1 - t * t), nz * Math.sqrt(1 - t * t)] as [number, number, number, number]);
      if (end) rows.push(...cap); else rows.unshift(...cap.reverse());
    }
    const first = at.length / 3;
    rows.forEach(([x, z, nx, nz], n) => {
      for (let k = 0; k <= across; k++) {
        const side = (k / across - .5) * ribbon.width, px = x + nx * side, pz = z + nz * side;
        at.push(px, botanicGroundHeight(px, pz) + lift, pz); tint.push(color.r, color.g, color.b);
        if (n < rows.length - 1 && k < across) { const v = first + n * (across + 1) + k; faces.push(v, v + 1, v + across + 1, v + 1, v + across + 2, v + across + 1); }
      }
    });
  });
  const drawn = new THREE.BufferGeometry(); drawn.setIndex(faces);
  drawn.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  drawn.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); drawn.computeVertexNormals();
  const pathGeometry = streets ? clipToField(drawn, behindFootways(streets)) : drawn;
  if (streets) drawn.dispose();
  const pathMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const paths = new THREE.Mesh(pathGeometry, pathMaterial); paths.name = 'Botanic Gardens paths'; paths.receiveShadow = true;
  // Ground cover reads this flag: grass stops at the edge of anything paved.
  paths.userData.groundSurface = paths.userData.groundPaving = true;
  const disposePathRaycast = accelerateMeshRaycast(paths);
  return { mesh, kerbside, paths, dispose() { disposeRaycast(); disposeKerbside(); disposePathRaycast(); geometry.dispose(); cut?.pieces.dispose(); material.dispose(); pathGeometry.dispose(); pathMaterial.dispose(); } };
}
