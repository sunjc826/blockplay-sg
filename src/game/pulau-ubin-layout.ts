import { planOutline, planPath, type PlanPoint } from './level-plan';

/**
 * Pulau Ubin's ground, as numbers: the shore, the waters, the lanes, the decks over the water and where every house
 * stands (src/plans/pulau-ubin-kampong-island.ts is drawn from it; docs/PULAU-UBIN.md says what is real and what is
 * authored). North is -z. The heights are in pulau-ubin-ground.ts and the building in pulau-ubin-scene.ts.
 */
export interface Lot { x: number; z: number; w: number; d: number; yaw?: number }
export const UBIN_EXTENT = { minX: -270, maxX: 270, minZ: -220, maxZ: 225 };

/** A closed outline with its bends rounded. */
const ring = (outline: readonly PlanPoint[], steps = 4) => planOutline({ outline }, steps);
/** The shore, clockwise from the western point. The creek runs in from the south at x -130, a stream from the north at x 0,
 * and the shallow bay of the mangroves lies west of the visitor cottage's point. */
export const UBIN_SHORE = ring([
  [-250, -6], [-244, -50], [-228, -92], [-232, -126], [-206, -152], [-176, -146], [-156, -170], [-120, -184], [-86, -176], [-58, -190], [-30, -184], [-16, -166], [-11, -146], [-3, -132], [6, -146], [10, -166],
  [34, -178], [60, -192], [94, -186], [112, -168], [136, -162], [166, -174], [196, -160], [212, -130], [208, -104], [222, -82], [238, -56], [234, -24], [246, 4], [242, 34], [230, 54], [206, 62], [186, 62], [168, 74],
  [156, 92], [152, 112], [144, 130], [122, 142], [104, 156], [76, 166], [50, 161], [24, 165], [-24, 165], [-52, 161], [-80, 166], [-104, 157], [-120, 158], [-123, 132], [-129, 108], [-128, 84], [-133, 60], [-131, 38], [-137, 27], [-144, 38],
  [-148, 62], [-142, 86], [-145, 110], [-138, 134], [-136, 158], [-160, 166], [-190, 157], [-214, 134], [-216, 104], [-238, 84], [-234, 52], [-246, 26],
]);
/** The large quarry: the rim it was cut from, and the water in the northern half of its floor. */
export const UBIN_QUARRY = ring([[-160, -62], [-158, -88], [-140, -106], [-112, -112], [-86, -108], [-72, -90], [-74, -66], [-82, -46], [-110, -38], [-144, -40]]);
export const UBIN_QUARRY_WATER = ring([[-152, -78], [-150, -92], [-133, -101], [-110, -106], [-89, -102], [-78, -88], [-81, -74], [-102, -68], [-128, -69]]);
/** Pekan Quarry, the small one behind the village, with a ledge along its south and east sides. */
export const PEKAN_QUARRY = ring([[-101, 42], [-99, 64], [-86, 77], [-62, 79], [-46, 70], [-42, 48], [-54, 35], [-80, 32]]);
export const PEKAN_QUARRY_WATER = ring([[-97, 44], [-95, 59], [-82, 66], [-64, 67], [-53, 60], [-51, 48], [-58, 39], [-79, 36]]);
/** The old prawn ponds west of the creek, on ground banked up between them. */
export const UBIN_PONDS = [ring([[-206, 92], [-184, 90], [-182, 108], [-202, 110]]), ring([[-174, 94], [-155, 92], [-153, 116], [-172, 116]])];
/** Mown clearings with nothing growing on them, level with the sea's edge, where a helicopter can set down. */
export const UBIN_LANDINGS = [{ x: -174.7, z: 135.3, w: 18, d: 18 }, { x: -200, z: -20, w: 20, d: 20 }, { x: 218, z: -26, w: 18, d: 18 }, { x: 39.3, z: -162.7, w: 18, d: 18 }, { x: -95.5, z: 119.5, w: 13, d: 13 }, { x: 132, z: -152, w: 18, d: 17 }] as const;

export type LaneKind = 'concrete' | 'laterite' | 'trail' | 'rock';
export interface Lane { id: string; name?: string; kind: LaneKind; width: number; points: PlanPoint[]; /** Height at each point it was drawn through, where the ground's own will not do. */ levels?: readonly (number | null)[]; /** Metres it is worn into the ground. */ sunk?: number; control: readonly PlanPoint[] }
const lane = (id: string, kind: LaneKind, width: number, path: readonly PlanPoint[], extra: { name?: string; levels?: readonly (number | null)[]; sunk?: number } = {}): Lane => ({ id, kind, width, control: path, points: planPath({ path }, 6), ...extra });
export const UBIN_LANES: readonly Lane[] = [
  lane('jetty-road', 'concrete', 6.5, [[0, 164], [0, 146], [-3, 126], [-6, 106]], { name: 'Jetty road' }),
  lane('village-street', 'concrete', 6, [[-104, 96], [-84, 105], [-60, 107], [-34, 102], [-6, 106], [22, 108], [48, 102], [72, 105], [94, 98]], { name: 'Village street' }),
  lane('quarry-road', 'laterite', 5.5, [[-34, 102], [-31, 84], [-25, 62], [-28, 40], [-18, 20], [-28, -4], [-56, -18], [-90, -24], [-128, -22], [-164, -26], [-190, -34], [-208, -42]], { name: 'Quarry road' }),
  lane('kampong-lane', 'concrete', 5, [[22, 108], [32, 88], [42, 66], [34, 44], [40, 22], [36, 0], [44, -26], [38, -56], [48, -84], [38, -112], [30, -136]], { name: 'Kampong lane', sunk: .9 }),
  lane('durian-road', 'laterite', 5.5, [[94, 98], [112, 84], [124, 62], [146, 48], [170, 44], [196, 38], [212, 32]], { name: 'Durian road' }),
  lane('west-road', 'laterite', 5.5, [[-104, 96], [-118, 92], [-135, 92], [-152, 82], [-174, 76], [-198, 72], [-214, 56], [-218, 28], [-206, 4], [-212, -20], [-208, -42]], { name: 'Ketam road', sunk: .5 }),
  lane('north-road', 'laterite', 5.5, [[-208, -42], [-214, -66], [-206, -98], [-186, -120], [-152, -134], [-116, -138], [-80, -148], [-44, -144], [-20, -130], [-2, -117], [14, -124], [30, -136], [52, -150], [84, -148], [108, -134], [140, -132], [176, -118]], { name: 'North road', sunk: .8 }),
  lane('east-road', 'laterite', 5.5, [[176, -118], [190, -88], [206, -58], [200, -26], [206, 4], [205, 26], [212, 32]], { name: 'East road', sunk: .6 }),
  lane('inland-road', 'laterite', 5, [[124, 62], [122, 34], [136, 8], [130, -20], [144, -48], [164, -62], [180, -86], [176, -118]], { name: 'Inland road', sunk: 1.1 }),
  lane('ridge-path', 'trail', 3.4, [[42, -34], [62, -54], [88, -62], [116, -58], [144, -48]]), lane('campsite-path', 'trail', 3.2, [[47, -80], [66, -96], [72, -122], [84, -148]]), lane('east-ridge-path', 'trail', 3.2, [[116, -58], [118, -88], [134, -108], [140, -132]]),
  lane('well-path', 'concrete', 3.4, [[-26, 54], [-8, 50], [14, 57], [38, 54]]), lane('orchard-path', 'trail', 3.4, [[-18, 20], [2, 14], [20, 19], [40, 20]]), lane('back-lane', 'concrete', 3.4, [[-31, 84], [-12, 80], [10, 81], [33, 85]]), lane('lower-path', 'trail', 3.2, [[-28, -4], [-6, -14], [14, -8], [36, -4]]),
  lane('plantation-path', 'trail', 3.4, [[72, 105], [80, 84], [76, 62], [84, 44], [104, 40], [122, 34]]), lane('field-path', 'trail', 3.2, [[42, 66], [58, 58], [76, 62]]),
  lane('shore-path', 'trail', 3.4, [[14, 150], [44, 148], [72, 150], [98, 140], [120, 128], [138, 112], [146, 88], [146, 66], [146, 48]]), lane('south-lane', 'concrete', 3.4, [[72, 105], [76, 124], [72, 150]]), lane('mangrove-path', 'trail', 3.4, [[146, 88], [158, 72], [176, 54], [170, 44]]),
  lane('court-path', 'concrete', 4, [[-84, 105], [-82, 122], [-78, 138], [-56, 152], [-30, 148], [-14, 150]]), lane('mouth-path', 'trail', 3.4, [[-82, 122], [-104, 128], [-130, 132], [-150, 138], [-162, 148], [-188, 148], [-206, 126], [-210, 98], [-198, 72]]), lane('bund-path', 'trail', 3.4, [[-150, 138], [-164, 122], [-177, 112], [-178, 92], [-174, 76]]), lane('pond-path', 'trail', 3.2, [[-177, 112], [-192, 115], [-207, 116]]),
  lane('pekan-rim', 'trail', 3.4, [[-104, 96], [-111, 72], [-108, 44], [-98, 25], [-70, 22], [-46, 27], [-28, 40]]), lane('pekan-ledge', 'rock', 3.4, [[-31, 84], [-42, 78], [-54, 71], [-74, 71.5], [-91, 67], [-111, 72]], { levels: [null, null, 0, 0, .2, null] }),
  lane('creek-head', 'trail', 3.4, [[-98, 25], [-116, 14], [-137, 12], [-154, 18], [-172, 14], [-188, -2], [-206, 4]]), lane('durian-hollow', 'trail', 3.2, [[-137, 12], [-140, -6], [-128, -22]]),
  lane('ketam-loop', 'trail', 3.4, [[-218, 28], [-234, 4], [-232, -32], [-224, -56], [-214, -66]]), lane('ketam-trail', 'trail', 3.2, [[-208, -42], [-190, -58], [-194, -84], [-206, -98]]), lane('ketam-berms', 'trail', 3.2, [[-188, -2], [-184, -18], [-190, -34]]),
  lane('puaka-south', 'trail', 3.4, [[-28, -4], [-36, -26], [-20, -46], [-26, -68], [-44, -76], [-47, -88]]), lane('puaka-east', 'trail', 3.4, [[42, -38], [20, -50], [10, -74], [-8, -90], [-28, -102], [-47, -92]]), lane('puaka-north', 'trail', 3.4, [[-44, -144], [-62, -130], [-44, -118], [-28, -102]]),
  lane('rim-path', 'trail', 3.4, [[-62, -130], [-90, -121], [-124, -121], [-156, -112], [-172, -88], [-172, -58], [-168, -40], [-164, -26]]),
  lane('west-ramp', 'laterite', 5, [[-164, -26], [-166, -42], [-154, -55], [-138, -56]], { levels: [null, 4, .8, 0] }), lane('east-ramp', 'laterite', 5, [[-90, -24], [-73, -34], [-82, -53], [-98, -56]], { levels: [null, 4.2, .8, 0] }), lane('works-floor', 'laterite', 5, [[-138, -56], [-118, -58], [-98, -56]], { levels: [0, 0, 0] }),
  lane('beach-path', 'trail', 3.2, [[52, -150], [60, -172], [90, -172], [104, -152], [108, -134]]), lane('point-path', 'trail', 3.2, [[140, -132], [150, -152], [178, -152], [194, -134], [176, -118]]), lane('west-point-path', 'trail', 3.2, [[-206, -98], [-214, -122], [-198, -138], [-186, -120]]), lane('north-point-path', 'trail', 3.2, [[-116, -138], [-110, -162], [-84, -164], [-80, -148]]), lane('stream-path', 'trail', 3.2, [[-44, -144], [-42, -168], [-24, -160], [-20, -130]]),
  lane('glade-path', 'trail', 3.4, [[136, 8], [154, 13], [172, 9], [190, 12], [206, 4]]), lane('cottage-path', 'concrete', 3.4, [[212, 32], [224, 40], [216, 54]]), lane('tower-path', 'trail', 3.2, [[176, 54], [186, 56]]),
];
/** Everything over the water: level decks at the height of the shore, cut out of the water's collision. */
export interface Deck { id: string; name?: string; width: number; line: readonly PlanPoint[]; rails?: boolean }
const deck = (id: string, width: number, path: readonly PlanPoint[], extra: { name?: string; rails?: boolean } = {}): Deck => ({ id, width, line: planPath({ path }, 5), ...extra });
export const UBIN_DECKS: readonly Deck[] = [
  { id: 'jetty', name: 'Ubin Jetty', width: 14, line: [[0, 160], [0, 211]] }, { id: 'west-boards', width: 4, line: [[-20, 171], [-6, 171]] }, { id: 'east-boards', width: 4, line: [[6, 171], [22, 171]] },
  deck('coastal-boards', 5.6, [[216, 52], [218.5, 74], [222, 89.5], [235, 97.5], [238, 112], [237, 128], [232, 142], [213, 149.5], [190, 152], [168, 140], [150, 122], [138, 113]], { name: 'Coastal boardwalk', rails: true }),
  deck('mangrove-boards', 5.6, [[185, 54], [186, 74], [196, 92], [194, 105], [183, 111.5], [166, 112], [148, 106]], { name: 'Mangrove boardwalk', rails: true }), deck('link-boards', 5.6, [[196, 92], [214, 97.5], [237, 103]], { rails: true }),
  deck('grove-boards', 5.6, [[153, 89], [164, 96], [178, 93]], { rails: true }), deck('tower-boards', 5.6, [[219, 70], [211.5, 74], [210, 83], [202, 88]], { rails: true }),
  { id: 'cottage-jetty', width: 4, line: [[236, 24], [262, 24]], rails: true },
  { id: 'west-bridge', width: 7, line: [[-119, 92], [-152, 90]], rails: true }, { id: 'mouth-bridge', width: 4, line: [[-116, 130], [-146, 134.6]], rails: true },
];
/** Platforms standing in the water: eating places, and the boardwalks' resting places. */
export const UBIN_PLATFORMS = {
  westKitchen: { x: -34, z: 164, w: 28, d: 18 }, eastKitchen: { x: 36, z: 165, w: 28, d: 18 },
  tower: { x: 190, z: 90, w: 30, d: 15 }, seaShelter: { x: 236, z: 114, w: 12, d: 12 }, coveShelter: { x: 190, z: 152, w: 14, d: 10 }, mangroveShelter: { x: 166, z: 113, w: 12, d: 9 }, southBay: { x: 230.5, z: 142.5, w: 10, d: 13 }, bendBay: { x: 193, z: 104, w: 9, d: 9 },
} as const satisfies Record<string, Lot>;
export const UBIN_BUILDINGS = {
  // The village: rows of shops under one long verandah each, the corner shophouse with rooms upstairs, the stage, the temple.
  northWest: { x: -61, z: 92.5, w: 28, d: 11 }, north: { x: -7, z: 91.6, w: 30, d: 11 }, northEast: { x: 57, z: 88.4, w: 28, d: 11 },
  southWest: { x: -40, z: 118.4, w: 28, d: 11 }, corner: { x: 21, z: 124, w: 20, d: 14 }, southEast: { x: 53, z: 119, w: 26, d: 11 },
  stage: { x: -58, z: 137.5, w: 12, d: 13 }, temple: { x: -97, z: 142, w: 11, d: 10 }, post: { x: 16, z: 143, w: 8, d: 6 }, ferryShelter: { x: -14, z: 157.4, w: 12, d: 6 },
  hireShed: { x: -36, z: 139, w: 14, d: 7 }, cottage: { x: 223, z: 15, w: 18, d: 13 }, engineHouse: { x: -121, z: -47, w: 12, d: 9 },
} as const satisfies Record<string, Lot>;
/** Kampong houses: the front, with its verandah, faces the way `yaw` turns +z. */
export const UBIN_HOUSES: readonly (Lot & { id: string; raised?: boolean })[] = [
  { id: 'well-house', x: -9, z: 65, w: 12, d: 9, yaw: .08 }, { id: 'lane-house', x: 16, z: 69, w: 11, d: 9, yaw: -.14 }, { id: 'fruit-house', x: -8, z: 34, w: 12, d: 9, yaw: 0, raised: true }, { id: 'stump-house', x: 16, z: 37, w: 11, d: 9, yaw: Math.PI / 2 - .1 },
  { id: 'corner-house', x: 58, z: 72, w: 11, d: 9, yaw: -Math.PI / 2 }, { id: 'field-house', x: 58, z: 41, w: 12, d: 9, yaw: -Math.PI / 2 + .12 }, { id: 'lower-house', x: 8, z: 1, w: 12, d: 9, yaw: Math.PI, raised: true },
  { id: 'durian-house', x: 104, z: 66, w: 11, d: 9, yaw: 2.3 }, { id: 'shore-house', x: 98, z: 122, w: 12, d: 9, yaw: 0, raised: true }, { id: 'road-house', x: 152, z: 30, w: 11, d: 9, yaw: 0 }, { id: 'pond-house', x: -196, z: 52, w: 11, d: 9, yaw: .3 }, { id: 'creek-house', x: -160, z: 60, w: 12, d: 9, yaw: 0, raised: true },
  { id: 'north-house', x: 60, z: -126, w: 11, d: 9, yaw: 2.9 }, { id: 'ketam-house', x: -188, z: 20, w: 11, d: 9, yaw: Math.PI / 2 },
];
export const UBIN_SHELTERS: readonly Lot[] = [{ x: -188, z: -108, w: 7, d: 5 }, { x: 74, z: -164, w: 8, d: 6 }, { x: 164, z: -144, w: 8, d: 6 }, { x: 190, z: -40, w: 7, d: 5 }, { x: 132, z: -76, w: 6, d: 5 }, { x: -226, z: 40, w: 6, d: 5 }, { x: -80, z: 15, w: 7, d: 5 }, { x: 155, z: 57, w: 7, d: 5 }];
/** The practice range, on the old plantation's grass. */
export const UBIN_RANGE = { x: 84, z: 18, halfX: 20, far: -34 };
export const PUAKA_TOP = { x: -47, z: -90, y: 22 };

const inRing = (outline: readonly PlanPoint[], x: number, z: number) => { let hit = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; } return hit; };
export const insideRing = inRing;
export function lineDistance(line: readonly PlanPoint[], x: number, z: number, closed = false) {
  let best = Infinity;
  for (let i = closed ? 0 : 1; i < line.length; i++) { const a = line[(i || line.length) - 1], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, (x - a[0] - t * dx) ** 2 + (z - a[1] - t * dz) ** 2); }
  return Math.sqrt(best);
}
/** Metres inland of the shore; less than nothing out in the water. */
export const inland = (x: number, z: number) => lineDistance(UBIN_SHORE, x, z, true) * (inRing(UBIN_SHORE, x, z) ? 1 : -1);
export const insidePit = (x: number, z: number) => inRing(UBIN_QUARRY, x, z) || inRing(PEKAN_QUARRY, x, z);
export const insideWater = (x: number, z: number) => !inRing(UBIN_SHORE, x, z) || inRing(UBIN_QUARRY_WATER, x, z) || inRing(PEKAN_QUARRY_WATER, x, z) || UBIN_PONDS.some(p => inRing(p, x, z));
/** Every lane's points in a grid of cells, so that the nearest is found quickly. */
const CELL = 12, cells = new Map<string, { ax: number; az: number; bx: number; bz: number; lane: Lane; at: number }[]>();
for (const l of UBIN_LANES) for (let i = 1; i < l.points.length; i++) {
  const [ax, az] = l.points[i - 1], [bx, bz] = l.points[i];
  for (let cx = Math.floor((Math.min(ax, bx) - CELL) / CELL); cx <= Math.floor((Math.max(ax, bx) + CELL) / CELL); cx++) for (let cz = Math.floor((Math.min(az, bz) - CELL) / CELL); cz <= Math.floor((Math.max(az, bz) + CELL) / CELL); cz++) { const key = `${cx},${cz}`, row = cells.get(key), piece = { ax, az, bx, bz, lane: l, at: i - 1 }; if (row) row.push(piece); else cells.set(key, [piece]); }
}
/** The lane pieces within twelve metres or so of a point, each with its distance and how far along it is. */
export function lanesNear(x: number, z: number) {
  return (cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).map(s => { const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); return { lane: s.lane, at: s.at + t, distance: Math.hypot(x - s.ax - t * dx, z - s.az - t * dz) }; });
}
/** Metres from the edge of the nearest lane; less than nothing on it, and never more than twelve. */
export const distanceToLanes = (x: number, z: number) => Math.min(12, ...lanesNear(x, z).map(s => s.distance - s.lane.width / 2));
export const inLot = (f: Lot, x: number, z: number, grow = 0) => { const c = Math.cos(f.yaw ?? 0), s = Math.sin(f.yaw ?? 0), dx = x - f.x, dz = z - f.z; return Math.abs(dx * c - dz * s) < f.w / 2 + grow && Math.abs(dx * s + dz * c) < f.d / 2 + grow; };
export const onDeck = (x: number, z: number, grow = 0) => UBIN_DECKS.some(d => lineDistance(d.line, x, z) < d.width / 2 + grow) || Object.values(UBIN_PLATFORMS).some(p => inLot(p, x, z, grow));

/** The water as collision: rows of rectangles over the sea, the quarries' water and the ponds, with the decks cut out. */
export function ubinWaterRows() {
  const E = UBIN_EXTENT, rows: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [], r = (n: number) => Math.round(n * 10) / 10;
  const spans = (outline: readonly PlanPoint[], z: number) => { const at: number[] = []; outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (a[1] > z !== b[1] > z) at.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); }); at.sort((a, b) => a - b); return at; };
  const cut = (from: number, to: number, z: number) => {
    let pieces: [number, number][] = [[from, to]];
    if (z > 45 || z > 10 && to > 230) for (const d of UBIN_DECKS) {
      // A deck's edges on this row, walked at a quarter of a metre.
      let start = NaN; const xs = d.line.map(p => p[0]), lo = Math.max(from, Math.min(...xs) - d.width), hi = Math.min(to, Math.max(...xs) + d.width); if (hi <= lo || Math.min(...d.line.map(p => p[1])) - d.width > z || Math.max(...d.line.map(p => p[1])) + d.width < z) continue;
      const ends = (x: number) => { const [a, b] = [d.line[0], d.line.at(-1)!]; return d.id !== 'jetty' || z <= b[1] && z >= a[1] ? lineDistance(d.line, x, z) < d.width / 2 + .35 : false; };
      for (let x = lo; x <= hi + .25; x += .25) { const on = x <= hi && ends(x); if (on && Number.isNaN(start)) start = x; if (!on && !Number.isNaN(start)) { const a = start, b = x - .25; pieces = pieces.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, b), q]].filter(([u, v]) => v - u > .3) as [number, number][]); start = NaN; } }
    }
    for (const p of Object.values(UBIN_PLATFORMS)) if (Math.abs(z - p.z) < p.d / 2) pieces = pieces.flatMap(([a, b]) => [[a, Math.min(b, p.x - p.w / 2)], [Math.max(a, p.x + p.w / 2), b]].filter(([u, v]) => v - u > .3) as [number, number][]);
    return pieces;
  };
  // Half a metre deep where the boardwalks bend, so that the water keeps to their edges.
  for (let z = E.minZ, step = 1; z < E.maxZ; z += step) {
    step = z >= 45 && z < 160 ? .5 : 1; const mid = z + step / 2, shore = spans(UBIN_SHORE, mid), edges = [E.minX, ...shore, E.maxX];
    for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > .3) for (const [a, b] of cut(edges[i], edges[i + 1], mid)) rows.push({ minX: r(a), maxX: r(b), minZ: z, maxZ: z + step });
    for (const water of [UBIN_QUARRY_WATER, PEKAN_QUARRY_WATER, ...UBIN_PONDS]) { const at = spans(water, mid); for (let i = 0; i + 1 < at.length; i += 2) if (at[i + 1] - at[i] > .3) rows.push({ minX: r(at[i]), maxX: r(at[i + 1]), minZ: z, maxZ: z + step }); }
  }
  // Rows one under the other that differ by less than half a metre are one rectangle, as wide as the narrower.
  const merged: typeof rows = [], open = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const above = [...open.values()].find(o => o.maxZ === row.minZ && Math.abs(o.minX - row.minX) < .5 && Math.abs(o.maxX - row.maxX) < .5 && o.maxZ - o.minZ < 24);
    if (above) { above.minX = Math.max(above.minX, row.minX); above.maxX = Math.min(above.maxX, row.maxX); above.maxZ = row.maxZ; continue; }
    const made = { ...row }; merged.push(made); open.set(`${row.minX},${row.minZ}`, made); for (const [key, o] of open) if (o.maxZ < row.minZ) open.delete(key);
  }
  return merged;
}
/** An outline as level bands `step` metres deep, for the flat map, which draws rectangles. */
export function outlineBands(outline: readonly PlanPoint[], step: number) {
  const zs = outline.map(p => p[1]), bands: { x: number; z: number; width: number; depth: number }[] = [];
  for (let z = Math.floor(Math.min(...zs) / step) * step; z < Math.max(...zs); z += step) {
    const at: number[] = [], mid = z + step / 2; outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (a[1] > mid !== b[1] > mid) at.push(a[0] + (b[0] - a[0]) * (mid - a[1]) / (b[1] - a[1])); }); at.sort((a, b) => a - b);
    for (let i = 0; i + 1 < at.length; i += 2) bands.push({ x: Math.round(at[i]), z, width: Math.max(1, Math.round(at[i + 1] - at[i])), depth: step + .2 });
  }
  return bands;
}
