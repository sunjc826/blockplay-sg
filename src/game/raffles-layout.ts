/** Raffles Place as built, from the `streets` plan (src/plans/raffles-place-streets.ts; the owner said on 2026-12-15
 * to build it without a verdict on each level). The scene lays these out, the map draws them and collision reads
 * them; the plan file is the proposal and is not read by the game, so a later change to the drawing does not move a
 * built street. Where the build departs from the drawing is listed in docs/RAFFLES-PLACE.md. Data and plain geometry
 * only. Points are world metres, [x, z], north is -z. */
import { planRibbon, smoothPlanLine, type PlanPoint } from './level-plan';
import { KERB } from './block-module';
import { createRoadField, type RoadField } from './road-field';

/** The shore: the river's south bank from the west, round the Fullerton point, and down the bay's west side. Past
 * the district's edge at both ends. Land is always on the right hand of someone walking it in this order. */
const SHORE_POINTS: PlanPoint[] = [[-330, -112], [-290, -112], [-235, -99], [-170, -88], [-110, -92], [-50, -104], [20, -110], [100, -112], [165, -110], [216, -98], [248, -62], [258, 10], [256, 90], [266, 132], [290, 152], [330, 160]];
export const RAFFLES_SHORE: readonly PlanPoint[] = smoothPlanLine(SHORE_POINTS, false, 6);
/** How far the ground and the water are drawn past the playable bounds. */
export const RAFFLES_EXTENT = { minX: -330, maxX: 330, minZ: -190, maxZ: 290 };
/** Dry land as one outline: the shore, closed round the south and west. */
export const RAFFLES_LAND: readonly PlanPoint[] = [...RAFFLES_SHORE, [RAFFLES_EXTENT.maxX, RAFFLES_EXTENT.maxZ], [RAFFLES_EXTENT.minX, RAFFLES_EXTENT.maxZ]];
/** The water as one outline: the shore, closed round the north and east. */
export const RAFFLES_WATER: readonly PlanPoint[] = [...RAFFLES_SHORE, [RAFFLES_EXTENT.maxX, RAFFLES_EXTENT.minZ], [RAFFLES_EXTENT.minX, RAFFLES_EXTENT.minZ]];

const inside = (outline: readonly PlanPoint[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
export const insideRafflesWater = (x: number, z: number) => inside(RAFFLES_WATER, x, z);

/** Where the shore is nearest to a point, and how far: positive on land. */
export function shoreDistance(x: number, z: number) {
  let best = Infinity;
  for (let i = 1; i < RAFFLES_SHORE.length; i++) {
    const [ax, az] = RAFFLES_SHORE[i - 1], [bx, bz] = RAFFLES_SHORE[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return insideRafflesWater(x, z) ? -best : best;
}

/** Rows of rectangles that fill the water inside the playable bounds, for collision: a footprint has to be convex
 * and a shore is not. */
export function rafflesWaterRows(clip: { minX: number; maxX: number; minZ: number; maxZ: number }, step = 2) {
  const rows: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [], outline = RAFFLES_WATER;
  for (let z = Math.floor(clip.minZ / step) * step; z < clip.maxZ; z += step) {
    const mid = z + step / 2, crossings: number[] = [];
    outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (a[1] > mid !== b[1] > mid) crossings.push(a[0] + (b[0] - a[0]) * (mid - a[1]) / (b[1] - a[1])); });
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const from = Math.max(clip.minX, crossings[i]), to = Math.min(clip.maxX, crossings[i + 1]);
      if (to - from > .5) rows.push({ minX: Math.round(from * 10) / 10, maxX: Math.round(to * 10) / 10, minZ: z, maxZ: z + step });
    }
  }
  return rows;
}

/** A line resampled at even steps, so stations along it are metres. Each point carries the direction it runs in. */
export function stations(line: readonly PlanPoint[], step: number, from = 0) {
  const out: { x: number; z: number; yaw: number; at: number }[] = []; let walked = 0, next = from;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
    while (next <= walked + length) { const t = (next - walked) / length; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(-(bz - az), bx - ax), at: next }); next += step; }
    walked += length;
  }
  return out;
}

/** A row of shophouses: its middle, its length along the street, its depth, its turn in degrees off the x axis
 * (clockwise on the map, as the plan's `slab` turns), and the side its five-foot way and shop fronts face, along its
 * own depth axis: -1 is the side that is north when the row is not turned. */
export interface ShophouseRow { id: string; x: number; z: number; long: number; deep: number; turn: number; front: 1 | -1; name?: string }
export const RAFFLES_ROWS: readonly ShophouseRow[] = [
  { id: 'bq-1', x: -253, z: -89, long: 30, deep: 14, turn: 16, front: -1, name: 'BOAT QUAY' },
  { id: 'bq-2', x: -218, z: -80.5, long: 30, deep: 14, turn: 11, front: -1 },
  { id: 'bq-3', x: -185, z: -75, long: 26, deep: 14, turn: 7, front: -1 },
  { id: 'bq-4', x: -161, z: -73.5, long: 12, deep: 14, turn: -2, front: -1 },
  { id: 'cr-1', x: -246, z: -47, long: 36, deep: 12, turn: 13, front: -1, name: 'CIRCULAR ROAD' },
  { id: 'cr-2', x: -204, z: -40, long: 32, deep: 12, turn: 10, front: -1 },
  // Far East Square: two low rows round a court on the north side of Chulia Street.
  { id: 'fe-north', x: -250, z: -14, long: 46, deep: 13, turn: 8, front: 1, name: 'FAR EAST SQUARE' },
  { id: 'fe-east', x: -224, z: 12, long: 28, deep: 12, turn: 94, front: 1 },
  // Change Alley: shop rows face each other across a passage from Battery Road to the quay.
  { id: 'alley-n1', x: 123, z: 13, long: 62, deep: 18, turn: 0, front: 1, name: 'CHANGE ALLEY' },
  { id: 'alley-s1', x: 123, z: 48, long: 62, deep: 20, turn: 0, front: -1 },
  { id: 'alley-n2', x: 198, z: 16, long: 56, deep: 12, turn: 0, front: 1 },
  { id: 'fe-west', x: -266, z: 88, long: 50, deep: 12, turn: 90, front: -1 },
  // Telok Ayer Street: a row down each side, turned as the street turns along the old shore.
  { id: 'ta-w1', x: -199, z: 134, long: 30, deep: 14, turn: 103, front: -1, name: 'TELOK AYER' },
  { id: 'ta-w2', x: -193, z: 182, long: 30, deep: 14, turn: 68, front: -1 },
  { id: 'ta-s', x: -156, z: 225, long: 36, deep: 14, turn: 29, front: -1 },
  { id: 'ta-e1', x: -164, z: 139, long: 28, deep: 13, turn: 103, front: 1 },
  { id: 'ta-e2', x: -163, z: 172, long: 22, deep: 12, turn: 68, front: 1 },
];
/** Towers turned to stand on the blocks between Robinson Road and Shenton Way. Framed like a row. */
export interface SlantTower { id: string; name: string; x: number; z: number; long: number; deep: number; turn: number; height: number }
export const RAFFLES_SLANT_TOWERS: readonly SlantTower[] = [
  { id: 'shenton-1', name: 'SHENTON WAY', x: 206, z: 128, long: 30, deep: 26, turn: -52, height: 110 },
  { id: 'shenton-2', name: 'OCEAN FINANCIAL', x: 182, z: 160, long: 34, deep: 28, turn: -54, height: 95 },
  { id: 'shenton-3', name: 'SGX CENTRE', x: 154, z: 196, long: 34, deep: 28, turn: -47, height: 120 },
  { id: 'robinson-tower', name: 'ROBINSON ROAD', x: 114, z: 152, long: 30, deep: 28, turn: -50, height: 104 },
];
/** Grass, as outlines, each with the trees that stand on it: [x, z, species, height]. */
export interface RafflesGreen { id: string; name?: string; outline: readonly PlanPoint[]; trees: readonly (readonly [number, number, 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelutong-young', number])[] }
export const RAFFLES_GREENS: readonly RafflesGreen[] = [
  { id: 'green', name: 'Telok Ayer Green', outline: [[-146, 152], [-92, 150], [-86, 200], [-140, 204]], trees: [[-126, 184, 'tembusu', 9], [-104, 168, 'yellow-rain-tree', 9]] },
  { id: 'telok-park', name: 'Telok Ayer Park', outline: [[-288, 182], [-240, 176], [-216, 204], [-192, 240], [-202, 263], [-288, 263]], trees: [[-270, 196, 'rain-tree', 11], [-248, 206, 'tembusu', 9], [-272, 228, 'rain-tree', 11], [-244, 246, 'jelutong-young', 10], [-222, 228, 'tembusu', 9], [-262, 254, 'yellow-rain-tree', 9], [-214, 252, 'rain-tree', 10]] },
  { id: 'corner-park', name: 'Shenton park', outline: [[238, 152], [262, 146], [287, 166], [287, 252], [200, 254], [178, 236], [206, 198]], trees: [[252, 166, 'rain-tree', 11], [272, 190, 'tembusu', 9], [236, 196, 'yellow-rain-tree', 9], [262, 222, 'rain-tree', 11], [226, 222, 'tembusu', 9], [206, 240, 'jelutong-young', 10], [276, 244, 'yellow-rain-tree', 9]] },
  { id: 'river-verge', outline: [[86, -108], [140, -108], [140, -104.5], [86, -104.5]], trees: [] },
];
/** The temple on Telok Ayer Street: a hall in a walled court, with a gate on the lane to the street and a gap in the
 * court's north wall. */
export const RAFFLES_TEMPLE = { hall: { minX: -238, maxX: -218, minZ: 141, maxZ: 157 }, court: { minX: -246, maxX: -208, minZ: 134, maxZ: 170 }, gateZ: 164, gapX: -214 };
/** The roofed stretch of Change Alley, between its two western rows. */
export const RAFFLES_ALLEY_ROOF = { minX: 92, maxX: 154, minZ: 22, maxZ: 38, height: 8.6 };
export const RAFFLES_FAR_EAST_COURT = { minX: -274, maxX: -230, minZ: -6, maxZ: 30 };
/** World position of a point given along a row's length (`u`) and across its depth (`v`). */
export function rowPoint(row: { x: number; z: number; turn: number }, u: number, v: number): PlanPoint {
  const c = Math.cos(row.turn * Math.PI / 180), s = Math.sin(row.turn * Math.PI / 180);
  return [Math.round((row.x + u * c - v * s) * 100) / 100, Math.round((row.z + u * s + v * c) * 100) / 100];
}
/** The five-foot way: the front of a row's ground floor is open under the floor above, between posts. */
export const FIVE_FOOT_WAY = 2.6;

/** Paved walks, by their centre line and width. Boat Quay runs along the water; Circular Road is the curved street
 * behind the quay's row; the lanes between the row's blocks bend, so the river shows only from the quay. */
export interface RafflesWalk { id: string; name?: string; width: number; path: readonly PlanPoint[] }
export const RAFFLES_WALKS: readonly RafflesWalk[] = [
  { id: 'boat-quay', name: 'Boat Quay', width: 6, path: [[-286, -104], [-235, -91], [-170, -80], [-112, -84], [-52, -96], [18, -102], [76, -104], [146, -102], [166, -106], [207, -97.5], [222, -84], [228, -64]] },
  { id: 'circular-road', name: 'Circular Road', width: 6, path: [[-284, -74], [-240, -66], [-200, -58], [-166, -55], [-156, -40], [-158, -8], [-164, 26]] },
  { id: 'quay-lane-1', width: 4, path: [[-236, -92], [-232, -80], [-238, -67]] },
  { id: 'quay-lane-2', width: 4, path: [[-201, -85], [-204, -72], [-199, -60]] },
  { id: 'quay-lane-3', width: 4, path: [[-171, -81], [-168, -68], [-172, -56]] },
  { id: 'steps-walk', width: 5, path: [[-22, -66], [-26, -84], [-28, -100]] },
  { id: 'change-alley', name: 'Change Alley', width: 10, path: [[86, 30], [120, 29], [160, 31], [200, 29], [234, 32]] },
  { id: 'flint-street', width: 5, path: [[160, -58], [158, -20], [161, 28]] },
  { id: 'satay-street', name: 'Satay street', width: 7, path: [[62, 154], [61, 190], [62, 216]] },
  { id: 'temple-lane', width: 4, path: [[-186, 162], [-200, 164], [-208, 164]] },
  { id: 'green-walk', width: 4, path: [[-150, 178], [-120, 172], [-94, 178], [-80, 172]] },
  { id: 'far-east-lane', width: 4, path: [[-250, 52], [-252, 76], [-249, 116], [-236, 124], [-208, 122]] },
  { id: 'shenton-lane-1', width: 4, path: [[166, 130], [190, 144], [218, 168]] },
  { id: 'shenton-lane-2', width: 4, path: [[136, 172], [166, 178], [190, 208]] },
];

/** The river landing: a timber stage out over the water where the quay meets the square's north side. The plan draws
 * steps down to the river; the district's ground is one level, so it is a landing at quay height. */
export const RAFFLES_LANDING = { x: -28, z: -110.5, width: 26, depth: 9 };

/** Clifford Pier: a roofed hall on a deck out over the bay, and a boardwalk from its south side back to the quay,
 * so the pier has a second way off it. */
export const RAFFLES_PIER = { minX: 250, maxX: 284, minZ: 24, maxZ: 44, eaves: 6.5, ridge: 10 };
export const RAFFLES_BOARDWALK = { minX: 254, maxX: 266, minZ: 44, maxZ: 58 };
/** Every place the ground goes out over the water. The shore's rail is left open where one of these meets it, the
 * water under them can be walked over, and their own edges are railed where they face open water. */
export interface RafflesDeck { id: string; minX: number; maxX: number; minZ: number; maxZ: number }
export const RAFFLES_DECKS: readonly RafflesDeck[] = [
  { id: 'landing', minX: RAFFLES_LANDING.x - RAFFLES_LANDING.width / 2, maxX: RAFFLES_LANDING.x + RAFFLES_LANDING.width / 2, minZ: RAFFLES_LANDING.z - RAFFLES_LANDING.depth / 2, maxZ: RAFFLES_LANDING.z + RAFFLES_LANDING.depth / 2 + 1.5 },
  { id: 'pier', ...RAFFLES_PIER }, { id: 'boardwalk', ...RAFFLES_BOARDWALK },
];
export const onRafflesDeck = (x: number, z: number, margin = 0) => RAFFLES_DECKS.some(deck => x > deck.minX - margin && x < deck.maxX + margin && z > deck.minZ - margin && z < deck.maxZ + margin);

/** Streets laid as bent ribbons, as the plan draws them. The straight streets of the old grid are not in this list. */
/**
 * How a street's edges are finished, as the CBD's are (Robinson Road and Raffles Place photographs, 2024 and 2026):
 * a kerb painted in black and white blocks or left grey, a planted verge of shrubs and trees behind it or none, and
 * a footway of granite pavers or plain concrete.
 */
export interface RafflesStreetFinish { kerb: 'painted' | 'plain'; verge: boolean; footway: 'pavers' | 'concrete' }
export interface RafflesRoad extends RafflesStreetFinish { id: string; name: string; width: number; path: readonly PlanPoint[] }
export const RAFFLES_ROADS: readonly RafflesRoad[] = [
  { id: 'raffles-quay', name: 'Raffles Quay', width: 11, kerb: 'plain', verge: true, footway: 'pavers', path: [[230, -58], [238, -14], [240, 40], [238, 84], [244, 110]] },
  { id: 'fullerton-road', name: 'Fullerton Road', width: 10, kerb: 'painted', verge: false, footway: 'concrete', path: [[170, -57], [200, -56], [230, -58]] },
  // The streets round the square, and on south past the market to Cross Street.
  { id: 'chulia', name: 'Chulia Street', width: 11, kerb: 'painted', verge: false, footway: 'pavers', path: [[-290, 45], [-246, 45], [-205, 38], [-164, 26], [-118, 20], [-86, 28], [-72, 46]] },
  { id: 'cecil', name: 'Cecil Street', width: 11, kerb: 'plain', verge: true, footway: 'pavers', path: [[-70, -84], [-73, -40], [-70, 4], [-72, 46], [-70, 92], [-73, 134], [-71, 170], [-64, 226]] },
  { id: 'battery', name: 'Battery Road', width: 11, kerb: 'painted', verge: false, footway: 'pavers', path: [[76, -92], [79, -40], [76, 4], [78, 46], [73, 92], [76, 134], [78, 170], [66, 226]] },
  { id: 'market-street', name: 'Market Street', width: 11, kerb: 'plain', verge: false, footway: 'pavers', path: [[-72, 46], [0, 50], [78, 46]] },
  { id: 'river-road', name: 'River road', width: 10, kerb: 'plain', verge: false, footway: 'concrete', path: [[76, -92], [112, -95], [146, -93]] },
  // The south. Telok Ayer Street follows the old shore; Robinson Road and Shenton Way run on the slant.
  { id: 'telok-ayer', name: 'Telok Ayer Street', width: 10, kerb: 'painted', verge: false, footway: 'concrete', path: [[-164, 26], [-168, 66], [-176, 112], [-186, 156], [-170, 196], [-126, 220], [-64, 226]] },
  { id: 'cross-street', name: 'Cross Street', width: 11, kerb: 'plain', verge: true, footway: 'pavers', path: [[-64, 226], [0, 232], [66, 226]] },
  { id: 'robinson-road', name: 'Robinson Road', width: 11, kerb: 'painted', verge: true, footway: 'pavers', path: [[238, 84], [212, 92], [184, 110], [156, 144], [122, 184], [94, 214], [66, 226]] },
  { id: 'shenton-way', name: 'Shenton Way', width: 11, kerb: 'plain', verge: true, footway: 'pavers', path: [[244, 110], [228, 146], [200, 188], [168, 222], [124, 238], [66, 226]] },
];
export const rafflesRoadLine = (road: RafflesRoad, steps = 6) => smoothPlanLine(road.path, false, steps);
/**
 * Each street's carriageway, kerb to kerb: the outline its tarmac is laid to. Where a street ends on another (a bend
 * or a T), it runs on half its width past the end, so the two overlap and no sliver of ground is left between their
 * square ends to be kerbed in the middle of the junction.
 */
export const rafflesCarriageway = (road: RafflesRoad) => {
  const line = [...rafflesRoadLine(road)];
  const meets = (p: PlanPoint) => RAFFLES_ROADS.some(other => other !== road && rafflesRoadLine(other).some((q, i, all) => {
    if (!i) return false;
    const [ax, az] = all[i - 1], dx = q[0] - ax, dz = q[1] - az, t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(p[0] - ax - dx * t, p[1] - az - dz * t) < 1;
  }));
  const extend = (end: PlanPoint, before: PlanPoint): PlanPoint => {
    const dx = end[0] - before[0], dz = end[1] - before[1], l = Math.hypot(dx, dz);
    return [end[0] + dx / l * road.width / 2, end[1] + dz / l * road.width / 2];
  };
  if (meets(line[0])) line.unshift(extend(line[0], line[1]));
  if (meets(line[line.length - 1])) line.push(extend(line[line.length - 1], line[line.length - 2]));
  return planRibbon(line, road.width);
};
let carriageway: RoadField | undefined;
/** Where the carriageway is, all streets together. Built on first use. */
export const rafflesCarriageways = () => carriageway ??= createRoadField(RAFFLES_ROADS.map(rafflesCarriageway));
/** The carriageway lies a kerb below the pavements; everything else is at the ground's own level. */
export const RAFFLES_ROAD_DROP = KERB.height;

/** Where a walk or the square meets a street, a zebra crossing: a point near the street's line, snapped onto it. */
const CROSSING_POINTS: readonly [string, number, number][] = [
  ['market-street', 0, 50], ['cecil', -72, -25], ['battery', 78, -25], ['battery', 77, 30], ['raffles-quay', 240, 32],
  ['cross-street', -10, 232], ['telok-ayer', -176, 112], ['robinson-road', 160, 140], ['shenton-way', 200, 188], ['chulia', -240, 45],
  ['cecil', -71, 110],
];
/** Half the width of a crossing along the street, the flared kerb either side, how far a dropped kerb reaches into
 * the footway, and the level landing at its foot. */
export const CROSSING = { half: 2.5, flare: 1.5, reach: 2.4, landing: .6 } as const;
export interface RafflesCrossing { road: string; x: number; z: number; /** Unit direction of the street here. */ tx: number; tz: number; /** Half the carriageway. */ half: number }
export const RAFFLES_CROSSINGS: readonly RafflesCrossing[] = CROSSING_POINTS.map(([id, px, pz]) => {
  const road = RAFFLES_ROADS.find(r => r.id === id)!, line = rafflesRoadLine(road);
  let best = { d: Infinity, x: 0, z: 0, tx: 1, tz: 0 };
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (l * l))), x = ax + dx * t, z = az + dz * t, d = Math.hypot(px - x, pz - z);
    if (d < best.d) best = { d, x, z, tx: dx / l, tz: dz / l };
  }
  return { road: id, x: best.x, z: best.z, tx: best.tx, tz: best.tz, half: road.width / 2 };
});
/** A point's place in a crossing's frame: along the street from its middle, and across it from the street's line. */
export const crossingFrame = (c: RafflesCrossing, x: number, z: number) => ({ along: (x - c.x) * c.tx + (z - c.z) * c.tz, across: (x - c.x) * -c.tz + (z - c.z) * c.tx });
/** The crossing, if any, whose dropped kerbs or approach markings take in this point (within `margin` of them). */
export const rafflesCrossingAt = (x: number, z: number, margin = 0) => RAFFLES_CROSSINGS.find(c => {
  const { along, across } = crossingFrame(c, x, z);
  return Math.abs(along) <= CROSSING.half + CROSSING.flare + margin && Math.abs(across) <= c.half + CROSSING.reach + margin;
});
/**
 * How far below the pavement the ground lies at a crossing's dropped kerb: down to the road at the landing, back
 * up across the footway and up the flares either side. Zero away from crossings.
 */
export function rafflesKerbDrop(x: number, z: number) {
  const c = rafflesCrossingAt(x, z); if (!c) return 0;
  // Points on the kerb line itself come down with the landing, on whichever side of it a cut put them.
  const { along } = crossingFrame(c, x, z), depth = Math.max(0, rafflesCarriageways().signed(x, z));
  const up = Math.min(1, Math.max(0, (depth - CROSSING.landing) / (CROSSING.reach - CROSSING.landing)));
  const flare = Math.min(1, Math.max(0, (Math.abs(along) - CROSSING.half) / CROSSING.flare));
  return -RAFFLES_ROAD_DROP * (1 - Math.max(up, flare));
}
export const rafflesGroundHeight = (x: number, z: number) => rafflesCarriageways().inside(x, z) ? -RAFFLES_ROAD_DROP : rafflesKerbDrop(x, z);

/** Fullerton: one stone block on the point where the river meets the bay. Its ground floor is set back on every
 * side behind a row of columns, so there is a covered walk all the way round it. Framed like a shophouse row: a
 * middle, a length, a depth and a turn. */
export const RAFFLES_FULLERTON = { x: 184, z: -83.5, long: 42, deep: 30, turn: 10, height: 28, colonnade: 4, storey: 7 };
