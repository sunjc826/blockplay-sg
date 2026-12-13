/** A finish for the Shoppes, drawn after the owner called the built one ugly on 2026-12-13: "Even normal,
 * non-landmark building windows have interiors, but the shoppes are just a bunch of solid blocks." The owner
 * agreed it the same day ("Looks good! Not quite like the actual shoppes, but this works") and it was built
 * (src/game/marina-shoppes.ts). The halls, the shopfront row, the street and the squares stayed where they were; what
 * changed is what they look like. While it was a proposal the walk stood the finished piece in the level beside
 * today (`corner.replaces`); now the level is the finished piece, so the walk and the corner show what stands. */
import type { LevelPlan } from '../game/level-plan';
import { MARINA_SHOPPES_PLAN } from './marina-shoppes';
import { MARINA_SHOPPES } from '../game/marina-shoppes';

const base = MARINA_SHOPPES_PLAN.ground!, s = MARINA_SHOPPES, [north, south] = s.crossings.map(c => (c.minZ + c.maxZ) / 2);
const built = new Set(MARINA_SHOPPES_PLAN.change!.adds);

export const MARINA_SHOPPES_LOOK_PLAN: LevelPlan = {
  id: 'shoppes-look', district: 'marina-bay', drawn: '2026-12-13',
  title: 'Shop windows and faces for the Shoppes',
  summary: 'Built. The Shoppes keeps its shape and has faces. Every wall of glass is a row of shops you can see into, the same kind of shop window Orchard Road has, between stone piers and under a sign for each shop. The row on the water has two floors of shops and awnings over the promenade. The halls have two or three floors under their roofs. The street has lanterns, hanging signs, trees and seats at its planters, and the squares have a proper kiosk and tables. Nobody goes into the shops, and nothing a walker or a shot meets moved except the tables, which are low cover.',
  threads: { walk: 'marina-shoppes-2-look', corner: 'marina-shoppes-2-look' },
  change: { frame: { minX: 30, maxX: 110, minZ: -60, maxZ: 64 }, adds: ['shop-windows-place'] },
  sketch: {
    places: [
      { id: 'hotel', name: 'Hotel', at: [95, -6], radius: 16, role: 'landmark' },
      { id: 'shop-windows-place', name: 'Shoppes street', at: [66, 2], radius: 13, role: 'quarter', note: 'The same street and squares, with shop windows on every face. See the walk and the corner.' },
    ],
    links: [{ from: 'shop-windows-place', to: 'hotel', kind: 'side', via: [[76, north]] }],
  },
  // Today's ground, without the bay steps and the pavilion the other Shoppes plan still proposes.
  ground: { areas: base.areas, streets: base.streets.filter(street => !built.has(street.id)), blocks: base.blocks.filter(block => !built.has(block.id)) },
  walk: [
    { name: 'On the promenade, along the shopfronts', at: [55, -24], look: [58.5, 0], note: 'Two floors of shops with awnings, where there was a glass box.' },
    { name: 'Into the street from the museum end', at: [65, -44], look: [65.4, -20] },
    { name: 'In the street, in front of a shop', at: [66.6, -31], look: [61.5, -28.5], note: 'What is behind the glass is drawn by the engine, as on Orchard Road. It is not a room you can enter.' },
    { name: 'The northern square', at: [58.8, north + .4], look: [72, north - 1.2], note: 'The kiosk, the tables and the ends of the halls.' },
    { name: 'The middle of the street, looking south', at: [68.4, -5], look: [68, 12] },
    { name: 'The south entrance', at: [66, s.maxZ + 13], look: [66.5, s.maxZ - 4] },
    { name: 'Out of a hotel door into the southern square', at: [80.5, south], look: [60, south] },
  ],
  corner: {
    name: 'The Shoppes, finished', at: [68, 2], span: 62, yaw: 3.9,
    note: 'The whole Shoppes as built. Turn it and come down low to look into the shops.',
    build: () => import('./marina-shoppes-corner').then(c => c.buildShoppesCorner()),
  },
};
