/** The gardens east of the boulevard without their road: the next piece of the Marina Bay basin plan, drawn in
 * detail before it is built. A proposal; nothing here is built. Today the gardens are a lawn between two straight
 * roads with one straight path down them, and the strip beyond the east road is empty. The owner asked for this
 * plan on 2026-12-13, and asked the same day that grass be kept: the gardens stay lawn, and the paths are narrow.
 * The lake and the shelters are invented for the level; the domes and the three Supertrees stand where they do. */
import type { LevelPlan, PlanPoint } from '../game/level-plan';
import { MARINA_MUSEUM_PLAN } from './marina-museum';
import { MARINA_SHOPPES_PLAN } from './marina-shoppes';
import { MARINA_ARCADE } from '../game/marina-arcade';

const base = MARINA_MUSEUM_PLAN.ground!, unbuilt = new Set(MARINA_SHOPPES_PLAN.change!.adds), a = MARINA_ARCADE;
const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const oval = (x: number, z: number, r: number): PlanPoint[] => Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * r, z + Math.sin(i * Math.PI / 4) * r] as const);
const redrawn = new Set(['garden-lawn', 'garden-walk', 'supertree-walk']);
const hedge = (id: string, x0: number, z0: number, x1: number, z1: number) => ({ id, ...(id === 'hedge-domes' ? { name: 'Hedge' } : {}), smooth: false, height: 1.4, outline: box(x0, z0, x1, z1) });

export const MARINA_GARDENS_PLAN: LevelPlan = {
  id: 'gardens', district: 'marina-bay', drawn: '2026-12-13',
  title: 'The gardens without their road',
  summary: 'The road down the east side of the gardens goes, and so does the straight path beside it. The lawn runs out to the edge of the district and stays lawn. One walk winds from the Flyer forecourt past both domes, along a new lake and through the Supertrees to the south. A second walk comes over from the Sands garden into the Supertrees, and a third crosses between the two domes. A boardwalk cuts straight across the lake: it is the short way and the open one. Two shelters, four hedges and two more Supertrees give the walks cover.',
  threads: { sketch: 'marina-gardens-1-layout', ground: 'marina-gardens-1-layout', massing: 'marina-gardens-1-layout', walk: 'marina-gardens-1-layout' },
  change: {
    frame: { minX: 116, maxX: 250, minZ: -140, maxZ: 112 },
    adds: ['dome-gardens', 'lake', 'garden-lake', 'garden-walk', 'supertree-walk', 'dome-walk', 'lake-walk', 'lake-boardwalk',
      'shelter-flower', 'shelter-lake', 'supertree-east', 'supertree-far', 'hedge-domes', 'hedge-cloud', 'hedge-grove', 'hedge-south'],
    removes: [
      { id: 'gardens-drive', name: 'Gardens Drive', kind: 'road', width: 10, smooth: false, path: [[210, -131], [210, 98]] },
      { id: 'conservatory-avenue', name: 'Conservatory Avenue', kind: 'walk', width: 6, smooth: false, path: [[194, -124], [194, 96]] },
    ],
  },
  sketch: {
    places: [
      { id: 'forecourt', name: 'Flyer forecourt', at: [124, -106], radius: 14, role: 'spawn', note: 'Flyer team starts here.' },
      { id: 'sands', name: 'Sands garden', at: [128.4, 18], radius: 12, role: 'objective' },
      { id: 'dome-gardens', name: 'Dome gardens', at: [196, -92], radius: 22, role: 'quarter', note: 'New. The walk bends round the back of the Flower Dome and comes in again past the Cloud Forest, with a shelter and a hedge on the way.' },
      { id: 'lake', name: 'Garden lake', at: [224, -22], radius: 20, role: 'quarter', note: 'New. A lake where the road and the empty strip were. A walk goes round it and a boardwalk goes straight across.' },
      { id: 'grove', name: 'Supertree Grove', at: [188, 40], radius: 24, role: 'landmark', note: 'The three Supertrees that stand today, and two more.' },
      { id: 'south-gate', name: 'South gate', at: [152, 100], radius: 9, role: 'quarter' },
    ],
    links: [
      { from: 'forecourt', to: 'dome-gardens', kind: 'main', via: [[150, -124], [176, -127]] },
      { from: 'dome-gardens', to: 'lake', kind: 'main', via: [[208, -70], [204, -48]] },
      { from: 'lake', to: 'grove', kind: 'main', via: [[202, 6]] },
      { from: 'grove', to: 'south-gate', kind: 'main', via: [[198, 72], [176, 98]] },
      { from: 'grove', to: 'sands', kind: 'side', via: [[162, 22]] },
      { from: 'dome-gardens', to: 'sands', kind: 'side', via: [[186, -77], [140, -77], [130, -30]] },
    ],
  },
  ground: {
    areas: [...base.areas.filter(area => !redrawn.has(area.id) && !unbuilt.has(area.id)),
      { id: 'garden-lawn', kind: 'planting', name: 'Gardens', smooth: false, outline: [[152, -128], [214, -128], [244, -112], [246, -20], [244, 60], [236, 97], [152, 97]] },
      { id: 'garden-lake', kind: 'water', name: 'Lake', outline: [[214, -44], [230, -48], [239, -30], [238, -8], [226, 4], [212, 0], [208, -20]] }],
    streets: [...base.streets.filter(street => !redrawn.has(street.id) && !unbuilt.has(street.id)),
      { id: 'garden-walk', name: 'Garden walk', kind: 'walk', width: 5, path: [[150, -124], [170, -128], [192, -122], [206, -108], [210, -84], [204, -60], [203, -30], [204, -6], [200, 14], [190, 26], [192, 50], [200, 70], [190, 90], [160, 99], [150, 99]] },
      { id: 'supertree-walk', name: 'Supertree walk', kind: 'walk', width: 4, path: [[134, 18], [150, 18], [162, 22], [176, 24], [190, 26]] },
      { id: 'dome-walk', name: 'Dome walk', kind: 'walk', width: 4, path: [[134, -77], [160, -77], [188, -77], [207, -72]] },
      { id: 'lake-walk', kind: 'walk', width: 3.5, path: [[204, -52], [222, -57], [242, -42], [245, -10], [238, 16], [222, 20], [203, 10]] },
      { id: 'lake-boardwalk', name: 'Boardwalk', kind: 'bridge', width: 3, deck: .8, smooth: false, path: [[205, -26], [243, -26]] }],
    blocks: [...base.blocks.filter(block => !unbuilt.has(block.id)),
      ...([[a.minZ, a.passage.minZ, 'north'], [a.passage.maxZ, a.maxZ, 'south']] as const).map(([z0, z1, name]) => ({ id: `esplanade-mall-${name}`, ...(name === 'south' ? { name: 'Esplanade Mall' } : {}), keep: true, smooth: false, height: a.eave, outline: box(a.minX + a.walk, z0, a.maxX, z1) })),
      { id: 'shelter-flower', name: 'Shelter', smooth: false, height: 4.5, outline: box(194, -104, 201, -97) },
      { id: 'shelter-lake', smooth: false, height: 4.5, outline: box(222, 8, 231, 14) },
      { id: 'supertree-east', name: 'New Supertree', height: 11, outline: oval(204, 32, 5) },
      { id: 'supertree-far', height: 11, outline: oval(184, 62, 5) },
      hedge('hedge-domes', 213, -96, 214.5, -84), hedge('hedge-cloud', 196, -46, 197.5, -34), hedge('hedge-grove', 197, 42, 207, 43.5), hedge('hedge-south', 176, 84, 188, 85.5)],
  },
  walk: [
    { name: 'Leaving the Flyer forecourt, into the gardens', at: [146, -122], look: [196, -116] },
    { name: 'Between the two domes', at: [152, -77], look: [205, -72], note: 'Today this is lawn with the straight path across the end of it.' },
    { name: 'On the walk, coming to the lake', at: [205, -58], look: [224, -22], note: 'The road runs through here today.' },
    { name: 'On the boardwalk', at: [209, -26], look: [243, -26], note: 'Nothing on it to hide behind. The walk round the shore is longer and has the shelter.' },
    { name: 'Sands garden, across to the Supertrees', at: [134, 18], look: [190, 26] },
    { name: 'Under the Supertrees, looking south', at: [191, 30], look: [196, 72] },
  ],
};
