/** A bigger Shoppes for Marina Bay, drawn before anything is built: the mall comes forward onto Bayfront Road so it
 * fronts the promenade, with a covered street through it. A proposal; nothing here is built.
 * The arrangement is from three photographs of the Marina Bay Sands architectural model that the owner took and
 * sent on 2026-12-13 (not in the repository): three humped halls in a row, a lower glazed front along the water,
 * ways across between the halls, steps down into the bay and a glass pavilion standing in the water. */
import type { LevelPlan, PlanPoint } from '../game/level-plan';
import { MARINA_ESPLANADE_PLAN } from './marina-esplanade';

const base = MARINA_ESPLANADE_PLAN.ground!;
const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** North to south. The halls stand where the Shoppes stands today; the front row and the street take the road. */
export const SHOPPES = {
  minZ: -40, maxZ: 46,
  /** The glazed front row on the promenade, the covered street behind it, then the halls against the hotel. */
  front: { minX: 58, maxX: 63, height: 9 }, street: { minX: 63, maxX: 69 }, halls: { minX: 69, maxX: 81 },
  /** The two ways across, each in line with a ground door of the hotel atrium. */
  crossings: [{ minZ: -29, maxZ: -23 }, { minZ: 7, maxZ: 13 }],
  /** Hall heights, north to south. The hotel beside them is 66. */
  heights: [16, 22, 19],
};
const s = SHOPPES, [north, south] = s.crossings;
const spans: [number, number][] = [[s.minZ, north.minZ], [north.maxZ, south.minZ], [south.maxZ, s.maxZ]];
const names = ['north', 'middle', 'south'];
const road = base.streets.find(street => street.id === 'east-quay')!;

export const MARINA_SHOPPES_PLAN: LevelPlan = {
  id: 'shoppes', district: 'marina-bay', drawn: '2026-12-13',
  title: 'A deeper Shoppes on the water, with a street through it',
  summary: 'The Shoppes comes forward onto Bayfront Road, so it stands on the promenade the way the real one does and is about twice as deep. Three humped halls stand where the glass strip is now, a lower row of shopfronts faces the water, and a covered street bends between the two from the museum to the East court. Two ways cross it to the hotel doors. Steps go down into the bay and a glass pavilion stands in the water. Bayfront Road stops at the museum; vehicles go round by the boulevard.',
  threads: { sketch: 'marina-shoppes-1-layout', ground: 'marina-shoppes-1-layout', massing: 'marina-shoppes-1-layout', walk: 'marina-shoppes-1-layout' },
  change: {
    frame: { minX: 14, maxX: 134, minZ: -78, maxZ: 72 },
    adds: ['shoppes-street-place', 'bay-steps-place', 'pavilion-place', 'shoppes-street', 'crossing-north', 'crossing-south', 'pavilion-bridge',
      ...names.flatMap(n => [`shoppes-hall-${n}`, `shoppes-front-${n}`]), 'bay-steps', 'pavilion'],
    removes: [{ ...road, id: 'bayfront-road-south', path: [[62, 46], [63, 10], [62, -25], [60, -52]] }],
  },
  sketch: {
    places: [
      { id: 'lotus', name: 'ArtScience Museum', at: [81, -58], radius: 13, role: 'landmark' },
      { id: 'hotel', name: 'Hotel', at: [95, -6], radius: 16, role: 'landmark' },
      { id: 'sands', name: 'Sands garden', at: [128.4, 18], radius: 12, role: 'objective' },
      { id: 'east-court', name: 'East court', at: [88, 66], radius: 12, role: 'quarter' },
      { id: 'shoppes-street-place', name: 'Shoppes street', at: [66, -8], radius: 13, role: 'quarter', note: 'New. A covered street the length of the Shoppes, with shopfronts on both sides. It bends, so neither end is in view from the other.' },
      { id: 'bay-steps-place', name: 'Bay steps', at: [52, 10], radius: 8, role: 'quarter', note: 'New. Wide steps from the promenade down to the water, opposite the southern way across.' },
      { id: 'pavilion-place', name: 'Glass pavilion', at: [41, -14], radius: 8, role: 'landmark', note: 'New. A small glass building in the water, reached by a short bridge from the promenade.' },
    ],
    links: [
      { from: 'lotus', to: 'shoppes-street-place', kind: 'main', via: [[66, -42], [67, -26]] },
      { from: 'shoppes-street-place', to: 'east-court', kind: 'main', via: [[65, 20], [68, 48]] },
      { from: 'shoppes-street-place', to: 'bay-steps-place', kind: 'side', via: [[62, 10]] },
      { from: 'shoppes-street-place', to: 'hotel', kind: 'side', via: [[76, -26]] },
      { from: 'bay-steps-place', to: 'pavilion-place', kind: 'side', via: [[53, -10]] },
      { from: 'hotel', to: 'sands', kind: 'side' },
    ],
  },
  ground: {
    areas: [...base.areas],
    streets: [...base.streets.filter(street => street.id !== 'east-quay'),
      // Bayfront Road as it stands north of the museum. South of it the Shoppes takes the road.
      { ...road, path: [[60, -52], [58, -80], [64, -112], [70, -134]] },
      { id: 'shoppes-street', name: 'Shoppes street', kind: 'walk', width: 6, path: [[66, -44], [67, -26], [65, -8], [66, 10], [65, 28], [67, 50]] },
      { id: 'crossing-north', name: 'Way across', kind: 'walk', width: 6, smooth: false, path: [[57, -26], [82, -26]] },
      { id: 'crossing-south', name: 'Way across', kind: 'walk', width: 6, smooth: false, path: [[57, 10], [82, 10]] },
      { id: 'pavilion-bridge', kind: 'bridge', width: 3, deck: 1, smooth: false, path: [[50, -14], [45, -14]] }],
    blocks: [...base.blocks.filter(b => !['shoppes', 'esplanade-mall', 'centre-tower'].includes(b.id)),
      ...spans.flatMap(([z0, z1], i) => [
        { id: `shoppes-hall-${names[i]}`, ...(i === 1 ? { name: 'Shoppes halls' } : {}), smooth: false, height: s.heights[i], outline: box(s.halls.minX, z0, s.halls.maxX, z1) },
        { id: `shoppes-front-${names[i]}`, ...(i === 0 ? { name: 'Shopfronts' } : {}), smooth: false, height: s.front.height, outline: box(s.front.minX, z0, s.front.maxX, z1) }]),
      { id: 'bay-steps', name: 'Bay steps', smooth: false, height: 1, outline: [[57, 2], [57, 18], [49, 20], [47, 10], [49, 0]] },
      { id: 'pavilion', smooth: false, height: 8, outline: [[45, -19], [45, -9], [38, -11], [36, -15], [39, -19]] }],
  },
  walk: [
    { name: 'Coming off the Helix Bridge, down the promenade', at: [54, -38], look: [56, 10], note: 'The shopfronts on the left, the pavilion and the steps on the right.' },
    { name: 'In the Shoppes street, from the museum end', at: [66, -38], look: [66, -6], note: 'The massing has no roof, so this is brighter than the street would be. The bend hides the far end.' },
    { name: 'Out of a hotel door, across to the bay', at: [80, 10], look: [50, 10] },
  ],
};
