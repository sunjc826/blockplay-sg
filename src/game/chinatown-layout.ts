/** Chinatown's streets and open ground as built, from the agreed `lanes` plan (src/plans/chinatown-lanes.ts, agreed
 * 2026-12-14). The scene lays these out and the map draws them; the plan file is the proposal and is not read by the
 * game, so a later change to the drawing does not move a built street. Not built from the plan: the footbridge
 * over New Bridge Road, and any height on Ann Siang Hill. */
import { planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import { planKerbedStreets, type PlanStreetFinish } from './plan-kerbed-streets';
import type { KerbedStreets } from './kerbed-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export const CHINATOWN_AREAS: readonly PlanArea[] = [
  { id: 'hill', kind: 'planting', name: 'Ann Siang Hill', outline: [[182, -100], [200, -110], [232, -100], [247, -60], [247, 8], [232, 22], [212, -6], [190, -26], [180, -50]] },
  { id: 'hong-lim-lawn', kind: 'planting', name: 'Hong Lim Park', outline: [[24, -204], [126, -204], [131, -158], [26, -153]] },
  { id: 'ann-siang-green', kind: 'planting', outline: [[176, 42], [198, 50], [203, 70], [190, 88], [174, 84]] },
  { id: 'duxton-plain', kind: 'planting', name: 'Duxton Plain', outline: [[-164, 182], [-148, 184], [-122, 198], [-104, 207], [-166, 207]] },
  { id: 'complex-floor', kind: 'plaza', smooth: false, outline: box(-162, -49, -78, 13) },
  { id: 'kreta-ayer-square', kind: 'plaza', name: 'Kreta Ayer square', smooth: false, outline: box(-162, 49, -86, 107) },
  { id: 'mosque-court', kind: 'plaza', smooth: false, outline: box(48, -54, 130, -30) },
  { id: 'mariamman-court', kind: 'plaza', smooth: false, outline: box(48, -1, 132, 26) },
  { id: 'tooth-forecourt', kind: 'plaza', smooth: false, outline: box(56, 126, 128, 170) },
  { id: 'maxwell-apron', kind: 'plaza', smooth: false, outline: [[156, 148], [232, 144], [236, 196], [154, 196]] },
  { id: 'park-podium-court', kind: 'plaza', smooth: false, outline: [[-248, -156], [-180, -156], [-192, -66], [-248, -66]] },
];

export const CHINATOWN_STREETS: readonly PlanStreet[] = [
  { id: 'new-bridge-road', name: 'New Bridge Road', kind: 'road', width: 14, pavement: 4, path: [[-152, -237], [-152, -220], [-152, -212], [-152, -207], [-152, -203], [-152.1, -199.5], [-153, -194], [-155.6, -185], [-161, -168], [-167.4, -150], [-180, -80], [-184, -10], [-180, 60], [-170, 120], [-176, 170], [-190, 210]] },
  { id: 'south-bridge-road', name: 'South Bridge Road', kind: 'road', width: 12, pavement: 4, path: [[140, -237], [140, -220], [140, -212], [140, -207], [140, -203], [140.1, -199.5], [140.9, -194], [142.8, -185], [145.6, -170], [147, -150], [152, -80], [150, -10], [142, 60], [138, 130], [141, 158], [148, 178], [152.6, 188], [156.4, 195.4], [157.8, 200], [158, 203.5], [158, 207], [158, 212], [158, 220], [158, 237]] },
  { id: 'upper-cross', name: 'Upper Cross Street', kind: 'road', width: 9, path: [[-250, -158], [-168, -150], [-100, -141], [0, -137], [80, -141], [146, -148], [196, -146], [250, -150]] },
  { id: 'mosque-st', name: 'Mosque Street', kind: 'road', width: 7, path: [[-179, -64], [-120, -60], [-70, -60], [40, -60], [150, -58]] },
  { id: 'kreta-ayer-road', name: 'Kreta Ayer Road', kind: 'road', width: 8, path: [[-170, 120], [-120, 124], [-84, 138], [-72, 158], [-52, 171], [20, 172], [90, 180], [138, 174]] },
  { id: 'keong-saik-road', name: 'Keong Saik Road', kind: 'road', width: 8, path: [[-122, 124], [-126, 150], [-112, 176], [-88, 194], [-76, 210]] },
  { id: 'teck-lim-road', name: 'Teck Lim Road', kind: 'road', width: 6, pavement: 2, path: [[-126, 150], [-150, 166], [-172, 168]] },
  { id: 'club-st', name: 'Club Street', kind: 'road', width: 7, pavement: 2, path: [[146, 112], [172, 122], [200, 116], [222, 96], [230, 66], [212, 38]] },
  { id: 'ann-siang-road', name: 'Ann Siang Road', kind: 'road', width: 6, pavement: 2, path: [[154, -8], [176, 0], [196, 16], [212, 38]] },
  { id: 'bukit-pasoh-road', name: 'Bukit Pasoh', kind: 'road', width: 6, pavement: 2, smooth: false, path: [[-250, 156], [-186, 156]] },
  { id: 'pagoda-lane', name: 'Pagoda Street', kind: 'walk', width: 12, smooth: false, path: [[-66, -15], [28, -15], [138, -16]] },
  { id: 'temple-st', name: 'Temple Street', kind: 'walk', width: 8, path: [[-178, 34], [-120, 31], [-70, 30], [40, 30], [140, 28]] },
  { id: 'smith-lane', name: 'Smith Street', kind: 'walk', width: 12, smooth: false, path: [[-66, 80], [28, 80], [134, 80]] },
  { id: 'sago-st', name: 'Sago Street', kind: 'walk', width: 7, smooth: false, path: [[-66, 120], [40, 120], [132, 121]] },
  { id: 'hokien-lane', name: 'Hokien Street', kind: 'walk', width: 5, path: [[-170, -98], [-70, -100], [40, -100], [142, -102]] },
  { id: 'trengganu', name: 'Trengganu Street', kind: 'walk', width: 9, path: [[-66, -176], [-70, -138], [-68, -60], [-71, 30], [-69, 100], [-72, 156]] },
  { id: 'back-lane', kind: 'walk', width: 7, path: [[38, -134], [40, -60], [37, 30], [39, 120], [38, 168]] },
  { id: 'pickering-walk', kind: 'walk', width: 6, path: [[-140, -178], [-66, -176], [-10, -180], [24, -178]] },
  { id: 'nankin-lane', name: 'Nankin Street', kind: 'walk', width: 6, smooth: false, path: [[156, -181], [250, -181]] },
  { id: 'hill-steps', name: 'Hill steps', kind: 'walk', width: 4, path: [[212, 38], [208, 6], [216, -36], [208, -84], [192, -116], [190, -142]] },
  { id: 'hill-front-steps', kind: 'walk', width: 4, path: [[160, -52], [186, -46], [215, -38]] },
];

/** The streets a map, the lamps and the street furniture follow: every road, and the four lanes wide enough to read. */
const MAP_STREETS = ['temple-st', 'sago-st', 'trengganu', 'back-lane'];
export const CHINATOWN_MAP_ROADS = CHINATOWN_STREETS.filter(street => street.kind === 'road' || MAP_STREETS.includes(street.id))
  .map(street => ({ points: planPath(street, 3)
    // The plan draws its roads out to the district's edge; a car cannot stand on the edge, so the map's line stops short of it.
    .map(([x, z]) => ({ x: Math.round(Math.max(-244, Math.min(244, x)) * 10) / 10, z: Math.round(Math.max(-204, Math.min(204, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));
export const chinatownStreet = (id: string) => CHINATOWN_STREETS.find(street => street.id === id)!;

/**
 * How each road's edges are finished (kerbed-streets), within the pavement the plan gives it. New Bridge Road is the
 * wide main road, with a clipped verge and trees between the traffic and a granite footway; South Bridge Road's
 * shophouses and temples come to the kerb, so it has granite and no verge; Upper Cross Street has a verge past the
 * park. The shophouse streets are narrow: granite and grey kerbs on the done-up ones (Keong Saik Road, Club Street,
 * Ann Siang Road), painted kerbs and plain concrete on the working ones. On Keong Saik Road, Ann Siang Road, Teck Lim
 * Road, Bukit Pasoh and Kreta Ayer Road the five-foot ways come out to the kerb, and the carriageway is the street
 * left between them: a single lane on the one-way ones (Keong Saik, Ann Siang and Teck Lim) and on Bukit Pasoh.
 */
const FINISH: Record<string, PlanStreetFinish> = {
  'new-bridge-road': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers', outs: [roadOut('chinatown-to-orchard')] },
  'south-bridge-road': { kerb: 'plain', verge: 'none', footway: 'pavers', outs: [roadOut('chinatown-to-raffles'), roadOut('chinatown-to-kampong-glam')] },
  'upper-cross': { kerb: 'painted', verge: 'hedge', vergeWidth: 1.1, footway: 'concrete' },
  'mosque-st': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'kreta-ayer-road': { kerb: 'painted', verge: 'none', footway: 'concrete', width: 6.4, centre: true },
  'keong-saik-road': { kerb: 'plain', verge: 'none', footway: 'pavers', width: 5.6 },
  'teck-lim-road': { kerb: 'painted', verge: 'none', footway: 'concrete', width: 4.2 },
  'club-st': { kerb: 'plain', verge: 'none', footway: 'pavers', width: 6.6 },
  'ann-siang-road': { kerb: 'plain', verge: 'none', footway: 'pavers', width: 5.6 },
  'bukit-pasoh-road': { kerb: 'painted', verge: 'none', footway: 'concrete', width: 3.4 },
};
/** Where the district ends; the scene's bounds are these. */
export const CHINATOWN_EDGE = { minX: -250, maxX: 250, minZ: -210, maxZ: 210 };
/**
 * The roads at street level: carriageways a kerb below the pavements, and zebras where the walking streets come out
 * onto a road. Pagoda Street, Temple Street, Smith Street, Sago Street, Trengganu Street and the lanes are walks, at
 * the pavement's level.
 */
export const CHINATOWN_KERBED: KerbedStreets = planKerbedStreets(CHINATOWN_STREETS, FINISH, CHINATOWN_EDGE, [
  // Trengganu Street over Upper Cross Street; the back lane over Mosque Street and Kreta Ayer Road.
  ['upper-cross', -70, -138], ['mosque-st', 40, -60], ['kreta-ayer-road', 38, 172],
  // Hokien Street, Temple Street and Smith Street out onto South Bridge Road.
  ['south-bridge-road', 152, -101], ['south-bridge-road', 146, 31], ['south-bridge-road', 141, 80],
  // Hokien Street and Temple Street out onto New Bridge Road.
  ['new-bridge-road', -178, -98], ['new-bridge-road', -183, 34],
]);
