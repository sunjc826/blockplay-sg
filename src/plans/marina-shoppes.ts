/** A bigger Shoppes for Marina Bay: the mall brought forward onto Bayfront Road so it fronts the promenade, with a
 * covered street through it. The owner agreed it in conversation on 2026-12-13 and the halls, shopfronts, street
 * and squares were built that day. The steps into the bay and the glass pavilion are not built.
 * The arrangement is from three photographs of the Marina Bay Sands architectural model that the owner took and
 * sent on 2026-12-13 (not in the repository): three humped halls in a row, a lower glazed front along the water,
 * ways across between the halls, steps down into the bay and a glass pavilion standing in the water. */
import type { LevelPlan, PlanPoint } from '../game/level-plan';
import { MARINA_ESPLANADE_PLAN } from './marina-esplanade';
import { MARINA_SHOPPES, shoppesLengths } from '../game/marina-shoppes';

const base = MARINA_ESPLANADE_PLAN.ground!;
const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** The halls, the shopfront row, the street and the two squares are built (src/game/marina-shoppes.ts) and are drawn
 * here from the built data, as standing today. The steps into the bay and the pavilion are still only proposed. */
const s = MARINA_SHOPPES, lengths = shoppesLengths(), names = ['north', 'middle', 'south'];
const [north, south] = s.crossings.map(c => (c.minZ + c.maxZ) / 2);
const road = base.streets.find(street => street.id === 'east-quay')!;

export const MARINA_SHOPPES_PLAN: LevelPlan = {
  id: 'shoppes', district: 'marina-bay', drawn: '2026-12-13',
  title: 'A deeper Shoppes on the water, with a street through it',
  summary: 'The Shoppes stands on the promenade where Bayfront Road was, about twice as deep as before: three humped halls against the hotel, a lower row of shopfronts on the water, and a covered street between the two that steps sideways at two squares, each opening on a hotel door. That much is built. Still proposed: steps down into the bay opposite the southern square, and a glass pavilion in the water.',
  threads: { sketch: 'marina-shoppes-1-layout', ground: 'marina-shoppes-1-layout', massing: 'marina-shoppes-1-layout', walk: 'marina-shoppes-1-layout' },
  change: {
    frame: { minX: 14, maxX: 134, minZ: -78, maxZ: 72 },
    adds: ['bay-steps-place', 'pavilion-place', 'pavilion-bridge', 'bay-steps', 'pavilion'],
  },
  sketch: {
    places: [
      { id: 'lotus', name: 'ArtScience Museum', at: [81, -58], radius: 13, role: 'landmark' },
      { id: 'hotel', name: 'Hotel', at: [95, -6], radius: 16, role: 'landmark' },
      { id: 'sands', name: 'Sands garden', at: [128.4, 18], radius: 12, role: 'objective' },
      { id: 'east-court', name: 'East court', at: [88, 66], radius: 12, role: 'quarter' },
      { id: 'shoppes-street-place', name: 'Shoppes street', at: [66, 2], radius: 13, role: 'quarter', note: 'Built. A covered street the length of the Shoppes. It steps sideways at each square and a kiosk stands in the gap, so neither end is in view from the other.' },
      { id: 'bay-steps-place', name: 'Bay steps', at: [52, 17], radius: 8, role: 'quarter', note: 'New. Wide steps from the promenade down to the water, opposite the southern square.' },
      { id: 'pavilion-place', name: 'Glass pavilion', at: [41, -14], radius: 8, role: 'landmark', note: 'New. A small glass building in the water, reached by a short bridge from the promenade.' },
    ],
    links: [
      { from: 'lotus', to: 'shoppes-street-place', kind: 'main', via: [[66, -42], [67, -26]] },
      { from: 'shoppes-street-place', to: 'east-court', kind: 'main', via: [[65, 20], [68, 48]] },
      { from: 'shoppes-street-place', to: 'bay-steps-place', kind: 'side', via: [[60, 17]] },
      { from: 'shoppes-street-place', to: 'hotel', kind: 'side', via: [[76, -13]] },
      { from: 'bay-steps-place', to: 'pavilion-place', kind: 'side', via: [[53, -10]] },
      { from: 'hotel', to: 'sands', kind: 'side' },
    ],
  },
  ground: {
    areas: [...base.areas],
    streets: [...base.streets.filter(street => street.id !== 'east-quay'),
      // Bayfront Road as it stands: from the boulevard down to Esplanade Drive. South of that the Shoppes took it.
      { ...road, path: [[60, -64], [58, -80], [64, -112], [70, -134]] },
      { id: 'shoppes-street', name: 'Shoppes street', kind: 'walk', width: s.streetWidth, smooth: false, path: [[65, -46], [65, north - 2], [68, north + 2], [68, south - 2], [65, south + 2], [65, 50]] },
      { id: 'crossing-north', name: 'Square', kind: 'walk', width: 8, smooth: false, path: [[57, north], [82, north]] },
      { id: 'crossing-south', name: 'Square', kind: 'walk', width: 8, smooth: false, path: [[57, south], [82, south]] },
      { id: 'pavilion-bridge', kind: 'bridge', width: 3, deck: 1, smooth: false, path: [[50, -14], [45, -14]] }],
    blocks: [...base.blocks.filter(b => !['shoppes', 'esplanade-mall', 'centre-tower'].includes(b.id)),
      ...lengths.flatMap((l, i) => [
        { id: `shoppes-hall-${names[i]}`, ...(i === 1 ? { name: 'Shoppes halls' } : {}), keep: true, smooth: false, height: l.height, outline: box(l.hall.minX, l.minZ, l.hall.maxX, l.maxZ) },
        { id: `shoppes-front-${names[i]}`, ...(i === 0 ? { name: 'Shopfronts' } : {}), keep: true, smooth: false, height: s.frontHeight, outline: box(l.front.minX, l.minZ, l.front.maxX, l.maxZ) }]),
      { id: 'bay-steps', name: 'Bay steps', smooth: false, height: 1, outline: [[57, south - 8], [57, south + 8], [49, south + 10], [47, south], [49, south - 10]] },
      { id: 'pavilion', smooth: false, height: 8, outline: [[45, -19], [45, -9], [38, -11], [36, -15], [39, -19]] }],
  },
  walk: [
    { name: 'Coming off the Helix Bridge, down the promenade', at: [54, -38], look: [56, 10], note: 'The shopfronts on the left are built. The pavilion and the steps on the right are not.' },
    { name: 'On the promenade at the southern square', at: [55, south + 14], look: [50, south], note: 'Where the steps would go down into the bay.' },
    { name: 'Out of a hotel door, across to the bay', at: [80, south], look: [50, south] },
  ],
};
