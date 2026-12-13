/** Grass put back on the west bank of Marina Bay. The owner agreed it on the review board on 2026-12-13 and it
 * is built (marina-river.ts, marina-west-bank.ts); the plan now draws the built grass. An audit on 2026-12-13
 * (docs/MARINA-COMBAT.md, "Grass") found the west bank went from nearly two thirds grass to under a tenth when it
 * was rebuilt: it is paved from the quay to the edge of the district, with the street trees standing in paving. The
 * owner's point is that Singapore keeps grass in built-up places. This puts it where a city would: a verge under the
 * street trees, a green along the river, lawns behind and between the blocks. No street, lane or building moves.
 * The lawn in Civic square was built as a ring round the setts in the middle, where the command post camps. */
import { planRibbon, type LevelPlan, type PlanArea, type PlanPoint } from '../game/level-plan';
import { MARINA_MUSEUM_PLAN } from './marina-museum';
import { MARINA_SHOPPES_PLAN } from './marina-shoppes';
import { MARINA_CIVIC_LAWN, MARINA_CIVIC_SQUARE, MARINA_VERGE_WIDTH, MARINA_WEST_LAWNS, marinaWestVerges } from '../game/marina-river';

const base = MARINA_MUSEUM_PLAN.ground!, unbuilt = new Set(MARINA_SHOPPES_PLAN.change!.adds);
const sq = MARINA_CIVIC_SQUARE, lawn = MARINA_CIVIC_LAWN;
const oval = (share: number): PlanPoint[] => Array.from({ length: 16 }, (_, i) => [sq.x + Math.cos(i * Math.PI / 8) * sq.radiusX * share, sq.z + Math.sin(i * Math.PI / 8) * sq.radiusZ * share] as const);
/** Drawn from the built data (marina-river.ts). The lawn in Civic square is a ring; its outer edge is drawn. */
const lawns: PlanArea[] = [...MARINA_WEST_LAWNS.map((l): PlanArea => ({ id: l.id, kind: 'planting', ...(l.name ? { name: l.name } : {}), smooth: false, outline: l.outline })),
  { id: 'civic-lawn', kind: 'planting', name: 'Civic lawn', smooth: false, outline: oval(lawn.outer) }];
const strips: PlanArea[] = marinaWestVerges().map(v => ({ id: v.id, kind: 'planting', smooth: false, outline: planRibbon(v.line, MARINA_VERGE_WIDTH) }));


export const MARINA_WEST_GRASS_PLAN: LevelPlan = {
  id: 'west-grass', district: 'marina-bay', drawn: '2026-12-13',
  title: 'Grass back on the west bank',
  summary: 'Built. The west bank was paved from the quay to the edge of the district. This puts grass back where a city would have it and moves nothing. The street trees on Marina Boulevard and Raffles Quay stand in a grass verge in place of paving. A green runs along the south bank of the river. A lawn lies behind the Shenton row at the edge of the district, with a strip of grass in each gap between its blocks. There is a lawn beside the Boat Quay shophouses and one in the middle of Civic square. Everything is walked on as before, and nothing is added to hide behind.',
  threads: { sketch: 'marina-west-grass-1-layout', ground: 'marina-west-grass-1-layout' },
  change: { frame: { minX: -220, maxX: -40, minZ: -160, maxZ: 104 }, adds: ['river-green-place', 'shenton-green-place', ...lawns.map(l => l.id), ...strips.map(s => s.id)] },
  sketch: {
    places: [
      { id: 'civic', name: 'Civic square', at: [sq.x, sq.z], radius: 16, role: 'spawn', note: 'Civic team starts here. A lawn in the middle of it.' },
      { id: 'raffles', name: 'Raffles Quay', at: [-110, -12], radius: 30, role: 'quarter', note: 'The towers stay on paving. The trees along both streets stand in grass.' },
      { id: 'river-green-place', name: 'River green', at: [-184, -78], radius: 26, role: 'quarter', note: 'New. Grass from the river bank back to the Shenton row, where there is bare paving.' },
      { id: 'shenton-green-place', name: 'Shenton lawn', at: [-204, 24], radius: 22, role: 'quarter', note: 'New. A lawn behind the row, out to the edge of the district.' },
      { id: 'boat-quay', name: 'Boat Quay', at: [-110, -106], radius: 20, role: 'quarter' },
    ],
    links: [
      { from: 'civic', to: 'raffles', kind: 'main', via: [[-104, 34]] },
      { from: 'raffles', to: 'boat-quay', kind: 'main', via: [[-138, -60], [-134, -96]] },
      { from: 'raffles', to: 'river-green-place', kind: 'side', via: [[-150, -40]] },
      { from: 'river-green-place', to: 'shenton-green-place', kind: 'side' },
      { from: 'shenton-green-place', to: 'civic', kind: 'side', via: [[-190, 80], [-150, 86]] },
    ],
  },
  ground: {
    areas: [...base.areas.filter(area => !unbuilt.has(area.id)), ...lawns, ...strips],
    streets: base.streets.filter(street => !unbuilt.has(street.id)),
    blocks: base.blocks.filter(block => !unbuilt.has(block.id)),
  },
};
