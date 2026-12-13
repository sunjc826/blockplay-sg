/** The gardens east of the boulevard without their road: a piece of the Marina Bay basin plan drawn in detail. The
 * owner agreed it on the review board on 2026-12-13 ("This looks good", and asked for more plants, as the real
 * Gardens by the Bay has a lot of greenery) and it was built the same day (src/game/marina-gardens.ts); the plan now
 * draws the built gardens. Before, the gardens were a lawn between two straight roads with one straight path down
 * them, and the strip beyond the east road was empty. The lake and the shelters are invented for the level; the
 * domes and the three Supertrees stand where they did. The trees, shrubs and flower beds are not drawn here. */
import type { LevelPlan, PlanPoint } from '../game/level-plan';
import { MARINA_MUSEUM_PLAN } from './marina-museum';
import { MARINA_SHOPPES_PLAN } from './marina-shoppes';
import { MARINA_ARCADE } from '../game/marina-arcade';
import { MARINA_GARDENS } from '../game/marina-gardens';

const base = MARINA_MUSEUM_PLAN.ground!, unbuilt = new Set(MARINA_SHOPPES_PLAN.change!.adds), a = MARINA_ARCADE;
const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const oval = (x: number, z: number, r: number): PlanPoint[] => Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4) * r, z + Math.sin(i * Math.PI / 4) * r] as const);
const redrawn = new Set(['garden-lawn', 'garden-walk', 'supertree-walk']);
const built = MARINA_GARDENS, board = built.boardwalk;

export const MARINA_GARDENS_PLAN: LevelPlan = {
  id: 'gardens', district: 'marina-bay', drawn: '2026-12-13',
  title: 'The gardens without their road',
  summary: 'Built. The road down the east side of the gardens is gone, and so is the straight path beside it. The lawn runs out to the edge of the district and stays lawn, planted with trees, shrubs and flower beds. One walk winds from the Flyer forecourt past both domes, along a new lake and through the Supertrees to the south. A second walk comes over from the Sands garden into the Supertrees, and a third crosses between the two domes. A boardwalk cuts straight across the lake: it is the short way and the open one. Two shelters, four hedges and two more Supertrees give the walks cover.',
  threads: { sketch: 'marina-gardens-1-layout', ground: 'marina-gardens-1-layout', massing: 'marina-gardens-1-layout', walk: 'marina-gardens-1-layout' },
  change: {
    frame: { minX: 116, maxX: 250, minZ: -140, maxZ: 112 },
    adds: ['dome-gardens', 'lake', 'garden-lake', 'garden-walk', 'supertree-walk', 'dome-walk', 'lake-walk', 'lake-boardwalk',
      'shelter-flower', 'shelter-lake', 'supertree-east', 'supertree-far', 'hedge-domes', 'hedge-cloud', 'hedge-grove', 'hedge-south'],
  },
  sketch: {
    places: [
      { id: 'forecourt', name: 'Flyer forecourt', at: [124, -106], radius: 14, role: 'spawn', note: 'Flyer team starts here.' },
      { id: 'sands', name: 'Sands garden', at: [128.4, 18], radius: 12, role: 'objective' },
      { id: 'dome-gardens', name: 'Dome gardens', at: [196, -92], radius: 22, role: 'quarter', note: 'New. The walk bends round the back of the Flower Dome and comes in again past the Cloud Forest, with a shelter and a hedge on the way.' },
      { id: 'lake', name: 'Garden lake', at: [218, -22], radius: 18, role: 'quarter', note: 'New. A lake where the road and the empty strip were. A walk goes round it and a boardwalk goes straight across.' },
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
      { id: 'garden-lake', kind: 'water', name: 'Lake', outline: built.lake }],
    streets: [...base.streets.filter(street => !redrawn.has(street.id) && !unbuilt.has(street.id)),
      ...built.walks.map(w => ({ id: w.id, ...(w.name ? { name: w.name } : {}), kind: 'walk' as const, width: w.width, path: w.path })),
      { id: 'lake-boardwalk', name: 'Boardwalk', kind: 'bridge', width: board.width, deck: .2, smooth: false, path: [[board.minX, board.z], [board.maxX, board.z]] }],
    blocks: [...base.blocks.filter(block => !unbuilt.has(block.id)),
      ...([[a.minZ, a.passage.minZ, 'north'], [a.passage.maxZ, a.maxZ, 'south']] as const).map(([z0, z1, name]) => ({ id: `esplanade-mall-${name}`, ...(name === 'south' ? { name: 'Esplanade Mall' } : {}), keep: true, smooth: false, height: a.eave, outline: box(a.minX + a.walk, z0, a.maxX, z1) })),
      ...built.shelters.map((s, i) => ({ id: s.id, ...(i ? {} : { name: 'Shelter' }), smooth: false, height: built.shelterHeight, outline: box(s.minX, s.minZ, s.maxX, s.maxZ) })),
      ...built.supertrees.map((s, i) => ({ id: s.id, ...(i ? {} : { name: 'New Supertree' }), height: s.height, outline: oval(s.x, s.z, s.radius) })),
      ...built.hedges.map((h, i) => ({ id: h.id, ...(i ? {} : { name: 'Hedge' }), smooth: false, height: built.hedgeHeight, outline: box(h.minX, h.minZ, h.maxX, h.maxZ) }))],
  },
  walk: [
    { name: 'Leaving the Flyer forecourt, into the gardens', at: [146, -122], look: [196, -116] },
    { name: 'Between the two domes', at: [152, -74], look: [205, -70] },
    { name: 'On the walk, coming to the lake', at: [205, -58], look: [220, -24], note: 'The road ran through here.' },
    { name: 'On the boardwalk', at: [207, -26], look: [229, -26], note: 'Nothing on it to hide behind. The walk round the shore is longer and has the shelter.' },
    { name: 'Sands garden, across to the Supertrees', at: [134, 18], look: [196, 26] },
    { name: 'Under the Supertrees, looking south', at: [196.5, 30], look: [200, 70] },
  ],
};
