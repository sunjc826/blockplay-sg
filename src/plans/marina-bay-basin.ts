/** Marina Bay redrawn around a real basin: a rounded bay, a river entering from the north-west, a ring of
 * quay streets, and towers standing on street blocks. A proposal for review; nothing here is built.
 * Landmarks that stand today (`keep`) are drawn where they are so the plan reads whole. */
import { planRibbon, smoothPlanLine, type LevelPlan, type PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const oval = (x: number, z: number, rx: number, rz: number): PlanPoint[] => Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * rx, z + Math.sin(i * Math.PI / 4) * rz] as const);
const RIVER: PlanPoint[] = [[-203, -130], [-165, -116], [-128, -90], [-96, -74], [-72, -58], [-52, -46]];

export const MARINA_BASIN_PLAN: LevelPlan = {
  id: 'basin', district: 'marina-bay', drawn: '2026-12-10',
  title: 'A real basin, a river and quay streets',
  summary: 'The bay gets a rounded edge and a river running in from the north-west. One ring of streets follows the water, and the western towers stand on street blocks with two bent lanes through them. The landmarks stay where they are.',
  threads: { sketch: 'marina-basin-1-sketch', ground: 'marina-basin-2-ground', massing: 'marina-basin-3-massing', walk: 'marina-basin-4-walk' },
  sketch: {
    places: [
      { id: 'civic', name: 'Civic square', at: [-117, 63], radius: 16, role: 'spawn', note: 'Civic team starts here, in a small square behind the quay blocks.' },
      { id: 'forecourt', name: 'Flyer forecourt', at: [126, -108], radius: 16, role: 'spawn', note: 'Flyer team starts here, where the boulevard turns south.' },
      { id: 'steps', name: 'Esplanade steps', at: [-24, -78], radius: 14, role: 'objective' },
      { id: 'court', name: 'Garden court', at: [18, 81.6], radius: 14, role: 'objective' },
      { id: 'sands', name: 'Sands garden', at: [128.4, 18], radius: 14, role: 'objective' },
      { id: 'raffles', name: 'Raffles Quay', at: [-110, -12], radius: 34, role: 'quarter', note: 'The towers, on three street blocks that front the water. Two bent lanes cut through to the quay.' },
      { id: 'boat-quay', name: 'Boat Quay', at: [-124, -106], radius: 24, role: 'quarter', note: 'New. The river, a walk along its north bank and a row of low shophouses.' },
      { id: 'padang', name: 'Padang', at: [-128, -170], radius: 24, role: 'quarter', note: 'New. An open lawn with one long civic building behind it. The lawn is meant to be open.' },
      { id: 'centre', name: 'Marina Centre', at: [66, -170], radius: 26, role: 'quarter', note: 'Two large blocks on the far side of the boulevard.' },
      { id: 'gardens', name: 'Gardens', at: [184, -10], radius: 38, role: 'quarter', note: 'No road. One winding walk past the domes and a second through the Supertrees to the Sands garden.' },
      { id: 'gallery', name: 'Civic gallery', at: [0, 126], radius: 24, role: 'quarter' },
      { id: 'merlion', name: 'Merlion terrace', at: [0, -8], radius: 11, role: 'landmark', note: 'The island, grown into a stepped terrace and reached from the bridge.' },
      { id: 'hotel', name: 'Hotel and Shoppes', at: [86, -4], radius: 22, role: 'landmark' },
      { id: 'flyer', name: 'Flyer', at: [168, -158], radius: 18, role: 'landmark' },
    ],
    links: [
      { from: 'civic', to: 'steps', kind: 'main', via: [[-84, 22], [-78, -14], [-68, -52]] },
      { from: 'civic', to: 'court', kind: 'main', via: [[-70, 78]] },
      { from: 'civic', to: 'raffles', kind: 'side' },
      { from: 'raffles', to: 'boat-quay', kind: 'side', via: [[-140, -60]] },
      { from: 'boat-quay', to: 'steps', kind: 'side', via: [[-88, -84]] },
      { from: 'boat-quay', to: 'padang', kind: 'side' },
      { from: 'padang', to: 'centre', kind: 'side', via: [[-30, -148]] },
      { from: 'centre', to: 'forecourt', kind: 'side' },
      { from: 'forecourt', to: 'steps', kind: 'main', via: [[66, -104], [40, -64]] },
      { from: 'forecourt', to: 'sands', kind: 'main', via: [[146, -50]] },
      { from: 'forecourt', to: 'gardens', kind: 'side', via: [[196, -112]] },
      { from: 'gardens', to: 'sands', kind: 'side', via: [[170, 24]] },
      { from: 'sands', to: 'court', kind: 'main', via: [[110, 84]] },
      { from: 'court', to: 'gallery', kind: 'side' },
      { from: 'raffles', to: 'sands', kind: 'water', via: [[-60, -36], [0, -28], [60, -42], [100, 30]] },
    ],
  },
  ground: {
    areas: [
      { id: 'padang-lawn', kind: 'planting', name: 'Padang', smooth: false, outline: [[-196, -152], [-120, -154], [-60, -164], [-58, -174], [-196, -174]] },
      { id: 'garden-lawn', kind: 'planting', name: 'Gardens', outline: [[160, -128], [204, -114], [212, -40], [210, 40], [196, 96], [152, 110], [153, 60], [157, 0], [158, -70]] },
      { id: 'sands-strip', kind: 'pavement', name: 'Sands strip', smooth: false, outline: box(121, -95, 134, 90) },
      { id: 'quay', kind: 'plaza', name: 'Bay promenade', outline: [[-62, -54], [-20, -60], [20, -60], [56, -54], [58, -20], [57, 14], [46, 40], [5, 50], [-34, 47], [-62, 28], [-70, -8], [-68, -36]] },
      { id: 'esplanade-steps', kind: 'plaza', name: 'Esplanade steps', smooth: false, outline: box(-55, -84, 23, -70) },
      { id: 'court-west', kind: 'plaza', name: 'Garden court', smooth: false, outline: box(-55, 62, 55, 95) },
      { id: 'court-east', kind: 'plaza', name: 'East court', smooth: false, outline: box(67, 62, 110, 95) },
      { id: 'civic-square', kind: 'plaza', name: 'Civic square', outline: oval(-117, 63, 17, 15) },
      { id: 'forecourt-square', kind: 'plaza', name: 'Flyer forecourt', outline: oval(124, -106, 15, 13) },
      { id: 'basin', kind: 'water', name: 'The bay', outline: [[-48, -52], [-20, -55], [20, -55], [48, -49], [52, -20], [50, 12], [40, 32], [5, 38], [-30, 35], [-52, 22], [-60, -8], [-56, -34]] },
      { id: 'river', kind: 'water', name: 'The river', smooth: false, outline: planRibbon(smoothPlanLine(RIVER, false), 18) },
    ],
    streets: [
      { id: 'boulevard', name: 'Marina Boulevard', kind: 'road', width: 12, path: [[0, 103], [-60, 100], [-112, 94], [-140, 62], [-147, 4], [-141, -50], [-136, -95], [-120, -130], [-72, -149], [-10, -146], [50, -139], [100, -128], [140, -118], [147, -70], [146, -10], [144, 45], [130, 96], [112, 104], [60, 100], [0, 103]] },
      { id: 'quay-street', name: 'Raffles Quay', kind: 'road', width: 9, path: [[-76, -40], [-78, -10], [-72, 22], [-52, 50], [-20, 58], [20, 58], [50, 54], [62, 46]] },
      { id: 'east-quay', name: 'Bayfront Road', kind: 'road', width: 8, path: [[62, 46], [63, 10], [62, -25], [60, -52], [58, -80], [64, -112], [70, -134]] },
      { id: 'esplanade-drive', name: 'Esplanade Drive', kind: 'road', width: 8, path: [[60, -62], [10, -65], [-30, -65], [-60, -64]] },
      { id: 'mouth-bridge', name: 'Mouth Bridge', kind: 'bridge', width: 10, deck: 2.4, smooth: false, path: [[-60, -64], [-76, -40]] },
      { id: 'helix', name: 'Helix Bridge', kind: 'bridge', width: 6, deck: 3.6, path: [[-60, -36], [-22, -28], [22, -28], [60, -42]] },
      { id: 'terrace-stair', name: 'Terrace stair', kind: 'walk', width: 4, smooth: false, path: [[0, -27], [0, -16]] },
      { id: 'battery-lane', name: 'Battery Lane', kind: 'walk', width: 7, path: [[-138, -26], [-112, -18], [-86, -17]] },
      { id: 'change-alley', name: 'Change Alley', kind: 'walk', width: 6, path: [[-116, 56], [-104, 34], [-84, 24]] },
      { id: 'boat-quay-walk', name: 'Boat Quay', kind: 'walk', width: 6, path: [[-188, -136], [-158, -126], [-122, -100], [-90, -84], [-72, -71], [-60, -64]] },
      { id: 'garden-walk', name: 'Garden walk', kind: 'walk', width: 5, path: [[152, -122], [196, -112], [204, -70], [198, -20], [202, 24], [192, 78], [150, 104]] },
      { id: 'supertree-walk', name: 'Supertree walk', kind: 'walk', width: 5, path: [[136, 18], [156, 16], [170, 24], [200, 22]] },
    ],
    blocks: [
      // Raffles Quay: three street blocks with a tower on each.
      { id: 'quay-block-north', name: 'Quay block, north', smooth: false, height: 20, outline: [[-88, -46], [-92, -24], [-132, -31], [-134, -70], [-110, -60]] },
      { id: 'quay-tower-north', name: 'North tower', smooth: false, base: 20, height: 70, outline: [[-104, -52], [-106, -36], [-124, -38], [-124, -56]] },
      { id: 'quay-block-mid', name: 'Quay block, middle', smooth: false, height: 16, outline: [[-92, -10], [-88, 16], [-110, 22], [-132, 26], [-134, -18], [-112, -12]] },
      { id: 'quay-tower-mid', name: 'Middle tower', smooth: false, base: 16, height: 55, outline: [[-100, -6], [-98, 10], [-116, 12], [-118, -6]] },
      { id: 'quay-block-south', name: 'Quay block, south', smooth: false, height: 14, outline: [[-84, 30], [-70, 48], [-88, 62], [-104, 44]] },
      { id: 'quay-tower-south', name: 'South tower', smooth: false, base: 14, height: 40, outline: [[-86, 38], [-78, 48], [-88, 56], [-96, 46]] },
      { id: 'clifford', name: 'Clifford block', smooth: false, height: 22, outline: [[-96, 68], [-66, 64], [-63, 88], [-94, 90]] },
      // Across the boulevard to the west.
      { id: 'shenton-north', name: 'Shenton row, north', smooth: false, height: 34, outline: [[-160, -40], [-156, -8], [-186, -6], [-190, -42]] },
      { id: 'shenton-mid', name: 'Shenton row, middle', smooth: false, height: 26, outline: [[-158, 4], [-154, 40], [-184, 44], [-188, 6]] },
      { id: 'shenton-south', name: 'Shenton row, south', smooth: false, height: 20, outline: [[-158, 50], [-148, 78], [-176, 92], [-188, 58]] },
      // Boat Quay and the Padang.
      { id: 'shophouses-east', name: 'Shophouse row', smooth: false, height: 10, outline: [[-118, -104], [-92, -91], [-87, -103], [-113, -116]] },
      { id: 'shophouses-west', name: 'Shophouse row, west', smooth: false, height: 10, outline: [[-168, -135], [-146, -123], [-139, -134], [-161, -146]] },
      { id: 'city-hall', name: 'City Hall', smooth: false, height: 16, outline: box(-190, -192, -64, -178) },
      // North and north-east.
      { id: 'esplanade-mall', name: 'Esplanade Mall', smooth: false, height: 16, outline: [[30, -122], [52, -118], [50, -74], [30, -72]] },
      { id: 'centre-tower', name: 'Centre tower', smooth: false, height: 45, outline: [[72, -118], [104, -112], [100, -84], [70, -86]] },
      { id: 'centre-west', name: 'Marina Centre, west', smooth: false, height: 40, outline: box(10, -190, 60, -160) },
      { id: 'centre-east', name: 'Marina Centre, east', smooth: false, height: 55, outline: [[76, -188], [120, -188], [120, -156], [76, -158]] },
      // The island.
      { id: 'merlion-terrace', name: 'Merlion terrace', height: 5, outline: [[-13, -12], [-4, -16], [8, -15], [14, -8], [10, -1], [-2, 1], [-12, -3]] },
      // Standing today, unchanged.
      { id: 'esplanade', name: 'Esplanade theatres', keep: true, smooth: false, height: 14, outline: box(-57, -125, 23, -84) },
      { id: 'museum', name: 'ArtScience Museum', keep: true, height: 20, outline: oval(81, -58, 13, 13) },
      { id: 'shoppes', name: 'The Shoppes', keep: true, smooth: false, height: 18, outline: box(68, -45, 80, 35) },
      { id: 'hotel-towers', name: 'Hotel', keep: true, smooth: false, height: 66, outline: box(84, -50, 98, 45) },
      { id: 'flower-dome', name: 'Flower Dome', keep: true, height: 12, outline: oval(172, -100, 13, 19) },
      { id: 'cloud-dome', name: 'Cloud dome', keep: true, height: 9, outline: oval(173, -57, 15, 15.5) },
      { id: 'supertree-north', name: 'Supertree', keep: true, height: 14, outline: oval(175, 8, 6, 6) },
      { id: 'supertree-mid', name: 'Supertree', keep: true, height: 14, outline: oval(182, 39, 6, 6) },
      { id: 'supertree-south', name: 'Supertree', keep: true, height: 14, outline: oval(173, 70, 6, 6) },
      { id: 'flyer-terminal', name: 'Flyer terminal', keep: true, smooth: false, height: 12, outline: box(135, -178, 200, -140) },
      { id: 'gallery-west', name: 'Civic gallery, west wing', keep: true, smooth: false, height: 5, outline: box(-123, 112, -37, 140) },
      { id: 'gallery-east', name: 'Civic gallery, east wing', keep: true, smooth: false, height: 5, outline: box(28, 112, 114, 140) },
    ],
  },
  walk: [
    { name: 'Leaving Civic square by Change Alley', at: [-114, 56], look: [-84, 24], note: 'The lane bends, so the quay is not in view from the square.' },
    { name: 'Coming out onto the quay', at: [-84, 23], look: [0, -8], note: 'First sight of the water and the Merlion terrace.' },
    { name: 'Mouth Bridge, towards the Esplanade', at: [-75, -42], look: [-24, -78] },
    { name: 'Boat Quay, looking down the river', at: [-122, -100], look: [-72, -60] },
    { name: 'The boulevard past the Padang', at: [-100, -143], look: [-10, -146] },
    { name: 'Flyer forecourt, towards the Esplanade', at: [124, -106], look: [64, -104] },
    { name: 'Sands garden, looking into the Supertrees', at: [128, 18], look: [200, 22] },
    { name: 'Raffles Quay, towards the garden court', at: [-44, 54], look: [18, 81] },
  ],
};
