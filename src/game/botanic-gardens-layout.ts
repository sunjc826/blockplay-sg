/**
 * The Botanic Gardens' plan as data: paths, buildings, garden rooms, groves and the places things stand. The proposal it
 * was drawn from is src/plans/botanic-gardens-rooms.ts; the hills, the valley, the lakes and the heights are in
 * botanic-gardens-ground.ts, and the town roads round the edge in botanic-gardens-streets.ts. North is -z.
 *
 * The landmarks stand where the November plan put them (docs/level-reviews/botanic-gardens-plan.json). Everything here is
 * drawn from general knowledge of the Gardens and compressed; nothing is surveyed (docs/BOTANIC-GARDENS.md).
 */
import { planPath, type PlanPoint } from './level-plan';
import { BOTANIC_PADS, GAZEBO_LANDING } from './botanic-gardens-ground';

export interface Rect { x: number; z: number; w: number; d: number }
/** `avenue` is a paved main walk, `garden` a narrower gravel one, `forest` trodden earth. */
export interface GardenPath { id: string; name?: string; kind: 'avenue' | 'garden' | 'forest'; width: number; path: readonly PlanPoint[] }

/**
 * Footpaths, each a smooth line through its points. The first three are the November plan's lanes between the two ends:
 * over the Orchid hill, down Palm Valley and through the Rain Forest. The rest go round, or join them.
 */
export const BOTANIC_PATHS: readonly GardenPath[] = [
  { id: 'lane-hill', name: 'Hill walk', kind: 'avenue', width: 5, path: [[56, 244], [34, 233], [6, 217], [-22, 201], [-33, 181], [-36, 161], [-50, 143], [-76, 133], [-88, 116], [-86, 92], [-90, 66], [-98, 46], [-100, 24], [-115, 8], [-111, -11], [-93, -22], [-84, -44], [-88, -68], [-101, -85], [-99, -104], [-105, -126], [-98, -146], [-91, -166], [-94, -188], [-108, -207]] },
  { id: 'lane-valley', name: 'Valley walk', kind: 'avenue', width: 6, path: [[56, 244], [32, 239], [15, 224], [12, 200], [20, 178], [26, 156], [17, 134], [22, 112], [21, 92], [16, 72], [6, 56], [9, 40], [14, 22], [6, 2], [-7, -18], [-10, -38], [3, -60], [17, -80], [11, -103], [-7, -122], [-18, -144], [-12, -164], [-12, -173]] },
  { id: 'lane-forest', name: 'Forest walk', kind: 'avenue', width: 5, path: [[56, 244], [82, 239], [104, 231], [111, 215], [106, 196], [104, 176], [97, 156], [101, 136], [116, 120], [131, 104], [144, 86], [147, 64], [138, 46], [140, 26], [134, 2], [120, -18], [118, -40], [126, -60], [112, -80], [90, -92], [72, -105], [52, -125], [30, -146], [8, -161], [-12, -168]] },
  { id: 'orchid', kind: 'garden', width: 4, path: [[-30, 14], [-44, 11], [-57, -5], [-64, -24], [-63, -42], [-68, -62], [-79, -77], [-101, -85]] },
  { id: 'orchid-steps', kind: 'garden', width: 4.5, path: [[-63, -42], [-84, -44], [-102, -42], [-114, -36], [-128, -33]] },
  { id: 'burkill-walk', kind: 'garden', width: 3.5, path: [[-111, -11], [-117, -22], [-128, -33], [-148, -40], [-150, -58], [-138, -72], [-116, -72], [-101, -85]] },
  { id: 'mist-walk', name: 'Mist House walk', kind: 'garden', width: 3, path: [[-115, 8], [-138, 4], [-160, -8], [-166, -28], [-165, -46], [-160, -72], [-142, -86], [-120, -90], [-101, -85]] },
  { id: 'swan-lake', name: 'Swan Lake walk', kind: 'garden', width: 4, path: [[-22, 201], [-36, 218], [-60, 236], [-100, 240], [-142, 236], [-168, 216], [-176, 189], [-167, 161], [-141, 143], [-106, 138], [-76, 133]] },
  { id: 'tyersall-walk', kind: 'garden', width: 3, path: [[-176, 189], [-187, 168], [-186, 142], [-180, 124], [-185, 100], [-186, 72], [-181, 48], [-181, 30], [-187, 6], [-191, -24], [-191, -56], [-187, -88], [-180, -118], [-184, -146], [-180, -166], [-171, -180], [-155, -184]] },
  { id: 'ginger', kind: 'garden', width: 3.5, path: [[-86, 98], [-107, 100], [-124, 88], [-144, 77], [-164, 81], [-174, 98], [-162, 115], [-138, 119], [-112, 116], [-88, 118]] },
  { id: 'sundial', kind: 'garden', width: 3.5, path: [[-50, 143], [-58, 128], [-60, 113], [-60, 98], [-60, 83], [-66, 70], [-90, 66]] },
  { id: 'sundial-bandstand', kind: 'garden', width: 3.5, path: [[-86, 98], [-60, 98], [-40, 98], [-22, 95], [-8, 90]] },
  { id: 'maranta', name: 'Maranta Avenue', kind: 'garden', width: 4, path: [[21, 92], [42, 82], [62, 72], [72, 56], [66, 39]] },
  { id: 'rockery-walk', kind: 'garden', width: 3.5, path: [[22, 112], [46, 114], [66, 106], [74, 90], [62, 72]] },
  { id: 'east-walk', name: 'East lawn walk', kind: 'garden', width: 3.5, path: [[111, 215], [134, 210], [154, 200], [160, 178], [168, 154], [160, 130], [162, 106], [166, 88]] },
  { id: 'forest-east', name: 'Forest trail', kind: 'forest', width: 3, path: [[144, 86], [166, 88], [181, 70], [174, 50], [176, 30], [181, 4], [175, -24], [182, -54], [172, -84], [150, -98]] },
  { id: 'flank', name: 'Nassim walk', kind: 'garden', width: 4, path: [[126, -60], [140, -76], [150, -98], [157, -124], [152, -150], [150, -174], [136, -192], [126, -210], [120, -230], [96, -240], [60, -245], [20, -246], [-20, -244], [-46, -230], [-54, -208], [-44, -188], [-30, -176], [-12, -168]] },
  { id: 'corner-walk', kind: 'garden', width: 4, path: [[136, -192], [126, -174], [102, -166], [80, -156], [52, -125]] },
  { id: 'cool-walk', kind: 'garden', width: 4, path: [[-44, -188], [-64, -178], [-80, -180], [-94, -188]] },
  { id: 'healing', kind: 'garden', width: 3.5, path: [[-105, -126], [-122, -133], [-138, -136], [-156, -136], [-174, -136], [-184, -146]] },
  { id: 'cool-west', kind: 'garden', width: 3.5, path: [[-156, -136], [-156, -152], [-154, -168], [-155, -184], [-144, -184], [-132, -184], [-121, -188], [-113, -197], [-108, -207]] },
  { id: 'nassim-gate', kind: 'avenue', width: 5, path: [[150, -250], [150, -236], [150, -214], [150, -196], [150, -174]] },
  { id: 'fragrant', kind: 'garden', width: 3, path: [[152, -172], [163, -168], [176, -168], [178, -184], [172, -198]] },
];
/** Paths as the scene, the map and planting read them: smooth lines, a point every couple of metres. */
export const BOTANIC_GARDENS_PATHS = BOTANIC_PATHS.map(p => ({ id: p.id, kind: p.kind, width: p.width, points: planPath(p, 6).map(([x, z]) => ({ x, z })) }));

/** Building footprints (centre, width, depth). The map draws them and planting keeps off them. */
export const BOTANIC_GARDENS_BUILDINGS = {
  botanyCentre: { x: 66, z: 214, w: 56, d: 24 }, botanyNorth: { x: 132, z: 180, w: 24, d: 40 }, holttum: { x: 52, z: 176, w: 18, d: 14 },
  gallery: { x: 80, z: 176, w: 22, d: 9 }, pottingShed: { x: 170, z: 234, w: 12, d: 7 }, shadeHouse: { x: 176, z: 216, w: 18, d: 10 },
  bandstand: BOTANIC_PADS.bandstand, burkill: BOTANIC_PADS.burkill, corner: BOTANIC_PADS.corner, mistHouse: { x: -172, z: -50, w: 10, d: 16 },
  gingerCafe: { x: -101, z: 80, w: 14, d: 10 }, orchidGate: { x: -36, z: 13, w: 8, d: 16 }, gardenShop: { x: 42, z: 7.5, w: 16, d: 9 },
  coolHouse: { x: -128, z: -168, w: 38, d: 20 }, stage: { x: -12, z: -189, w: 22, d: 10 }, visitorCentre: { x: 158, z: -214, w: 50, d: 22 },
  gazebo: { x: GAZEBO_LANDING.x, z: GAZEBO_LANDING.z, w: 9, d: 9 }, waterfall: { x: -152, z: 65, w: 20, d: 8 },
} as const satisfies Record<string, Rect>;

/** Garden rooms: hedged on every side, open where the paths come in. */
export const BOTANIC_ROOMS = {
  sundial: { x: -60, z: 98, w: 36, d: 30 }, healing: { x: -156, z: -136, w: 36, d: 26 }, fragrant: { x: 176, z: -168, w: 24, d: 32 },
} as const satisfies Record<string, Rect>;
/** The rockery's gravel, west of the forest ridge. */
export const SUN_ROCKERY: Rect = { x: 66, z: 98, w: 34, d: 32 };
/** Open shelters: four posts under a pitched roof with a bench. */
export const BOTANIC_SHELTERS: readonly (Rect & { id: string })[] = [
  { id: 'lake-west', x: -182, z: 226, w: 9, d: 7 }, { id: 'east-lawn', x: 178, z: 160, w: 9, d: 7 }, { id: 'forest', x: 158, z: 64, w: 8, d: 7 },
  { id: 'valley-west', x: -46, z: -112, w: 9, d: 7 }, { id: 'foliage', x: -76, z: -214, w: 9, d: 7 },
];
/** Two roofs that come down in a match (levolution-bindings.ts): over the gallery court, and on the valley's east lawn. */
export const COURT_AWNING: Rect = { x: 64, z: 193, w: 9, d: 6 };
export const VALLEY_SHELTER: Rect = { x: 60, z: -71, w: 10, d: 6 };
/** The marquee on the lawn behind Holttum Hall, laid for a wedding, and the sound desk's tent on Symphony lawn. */
export const WEDDING_TENT: Rect = { x: 74, z: 136, w: 14, d: 9 };
export const SOUND_TENT: Rect = { x: 14, z: -128, w: 7, d: 5 };

/** The canopy walk through the Rain Forest: decks at one height, a lookout at the west rim and three ways down. */
export const CANOPY_WALK = { y: 8.9, half: 1.5, lookout: { x: 86, z: -13, w: 10, d: 10 }, west: { z: -13, from: 91, to: 141.5 }, link: { x: 140, from: -11.5, to: -30.5 }, east: { z: -29, from: 141.5, to: 173.5 } } as const;

/** Island beds of palms on Palm Valley's lawn, each about seven metres across, placed so that no line runs clear down the valley. */
export const PALM_PLOTS = [
  { x: 26, z: -14, mix: ['footstool', 'sealing-wax'] }, { x: -30, z: -12, mix: ['royal'] }, { x: 42, z: -44, mix: ['coconut', 'footstool'] },
  { x: -28, z: -54, mix: ['sealing-wax', 'royal'] }, { x: -8, z: -82, mix: ['footstool'] }, { x: 38, z: -74, mix: ['royal', 'footstool'] },
  { x: -34, z: -92, mix: ['coconut', 'royal'] }, { x: 34, z: -110, mix: ['coconut', 'sealing-wax'] }, { x: -30, z: -128, mix: ['royal'] },
  { x: 62, z: -44, mix: ['royal', 'sealing-wax'] }, { x: -48, z: -16, mix: ['coconut', 'footstool'] }, { x: -46, z: -74, mix: ['footstool', 'royal'] }, { x: 46, z: -92, mix: ['footstool', 'sealing-wax'] },
] as const;

/** Woods on the lawns: trees a few metres apart with undergrowth between them. `rx`, `rz` are half its size. */
export const BOTANIC_GROVES: readonly { id: string; x: number; z: number; rx: number; rz: number; trees: readonly ('tembusu' | 'rain-tree' | 'kapur' | 'jelutong-young')[] }[] = [
  { id: 'gate-west', x: -18, z: 232, rx: 18, rz: 9, trees: ['tembusu', 'rain-tree'] }, { id: 'lake-south-west', x: -164, z: 238, rx: 16, rz: 7, trees: ['kapur', 'tembusu'] },
  { id: 'lake-north', x: -124, z: 129, rx: 24, rz: 7, trees: ['tembusu', 'jelutong-young'] }, { id: 'lawn-west', x: -52, z: 170, rx: 9, rz: 14, trees: ['rain-tree', 'tembusu'] },
  { id: 'hill-foot', x: -24, z: 128, rx: 16, rz: 8, trees: ['tembusu', 'kapur'] }, { id: 'centre-east', x: 130, z: 144, rx: 16, rz: 11, trees: ['kapur', 'rain-tree'] },
  { id: 'east-lawn', x: 184, z: 134, rx: 9, rz: 14, trees: ['tembusu', 'rain-tree'] }, { id: 'east-gate', x: 144, z: 232, rx: 14, rz: 9, trees: ['rain-tree', 'tembusu'] },
  { id: 'bandstand-north', x: -34, z: 62, rx: 16, rz: 10, trees: ['tembusu', 'kapur'] }, { id: 'ring-west', x: -128, z: 46, rx: 14, rz: 5, trees: ['tembusu', 'jelutong-young'] },
  { id: 'hill-east', x: -78, z: 6, rx: 12, rz: 9, trees: ['tembusu', 'rain-tree'] }, { id: 'hill-west', x: -166, z: 16, rx: 14, rz: 7, trees: ['kapur', 'tembusu'] },
  { id: 'valley-rim', x: -64, z: -104, rx: 11, rz: 14, trees: ['rain-tree', 'tembusu'] }, { id: 'lake-west', x: -74, z: -150, rx: 13, rz: 16, trees: ['tembusu', 'jelutong-young'] },
  { id: 'foliage', x: -76, z: -236, rx: 16, rz: 9, trees: ['tembusu', 'kapur'] }, { id: 'corner', x: 78, z: -186, rx: 9, rz: 14, trees: ['rain-tree', 'tembusu'] },
  { id: 'forest-foot', x: 112, z: -138, rx: 26, rz: 10, trees: ['jelutong-young', 'tembusu'] }, { id: 'nassim', x: 184, z: -126, rx: 9, rz: 10, trees: ['tembusu', 'rain-tree'] },
  { id: 'ring-east', x: 84, z: 50, rx: 14, rz: 8, trees: ['tembusu', 'kapur'] }, { id: 'terrace-west', x: -180, z: -106, rx: 9, rz: 12, trees: ['kapur', 'tembusu'] }, { id: 'stage-west', x: -42, z: -206, rx: 9, rz: 9, trees: ['tembusu', 'rain-tree'] },
  { id: 'centre-lawn', x: 34, z: 142, rx: 10, rz: 12, trees: ['rain-tree', 'tembusu'] }, { id: 'east-walk', x: 122, z: 122, rx: 9, rz: 7, trees: ['kapur', 'tembusu'] }, { id: 'ravine-foot', x: -62, z: -186, rx: 9, rz: 9, trees: ['jelutong-young', 'tembusu'] },
];
/** Outcrops of rock on the open lawns, each a few boulders with planting at their feet. */
export const BOTANIC_OUTCROPS: readonly (readonly [x: number, z: number])[] = [
  [-34, -34], [52, -24], [-14, -66], [22, -66], [-48, -92], [-2, -100], [24, -98], [-46, -114], [48, -128], [-6, -134], [-56, -60], [4, -28], [34, -28], [74, -76],
  [-44, -178], [-108, -216], [-98, -196], [72, -146], [128, -178], [136, -146], [160, -146], [-182, -84], [-142, -100], [-98, -38], [-176, -18], [-146, -6], [-96, -8],
  [-26, 150], [-24, 194], [38, 122], [58, 124], [44, 160], [28, 204], [112, 160], [90, 132], [112, 138], [166, 168], [174, 172], [150, 118], [172, 196], [152, 194], [60, 60], [-20, 46], [-74, 60], [-108, 60], [-184, 70], [-30, 110], [-34, 146], [-92, 128], [28, 58], [118, 212], [-60, 230], 
  [68, -10], [66, 8], [82, -108], [74, -120], [90, -120], [66, -136], [-128, 233], [-22, 186], [-28, 172], [60, -212], [26, -170], [-62, -168], [168, -172], [14, 166],
];
/** The north-west lawn: the practice range, kept clear of planting. */
export const BOTANIC_RANGE = { minX: -184, maxX: -116, minZ: -252, maxZ: -198 };

const segments = BOTANIC_GARDENS_PATHS.flatMap(p => p.points.slice(1).map((b, i) => ({ a: p.points[i], b, half: p.width / 2 })));
/** Metres from the edge of the nearest path; less than nothing on one. */
export function distanceToPaths(x: number, z: number) {
  let best = Infinity;
  for (const { a, b, half } of segments) {
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz) - half);
  }
  return best;
}
export const inRect = (r: Rect, x: number, z: number, margin = 0) => Math.abs(x - r.x) < r.w / 2 + margin && Math.abs(z - r.z) < r.d / 2 + margin;
