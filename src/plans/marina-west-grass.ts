/** Grass put back on the west bank of Marina Bay. A proposal; nothing here is built. An audit on 2026-12-13
 * (docs/MARINA-COMBAT.md, "Grass") found the west bank went from nearly two thirds grass to under a tenth when it
 * was rebuilt: it is paved from the quay to the edge of the district, with the street trees standing in paving. The
 * owner's point is that Singapore keeps grass in built-up places. This puts it where a city would: a verge under the
 * street trees, a green along the river, lawns behind and between the blocks. No street, lane or building moves.
 * The verges follow the built streets (marina-river.ts). The lawns are placed from an overhead render of the level
 * and are schematic: their exact edges are settled when they are built. */
import { planRibbon, type LevelPlan, type PlanArea, type PlanPoint } from '../game/level-plan';
import { MARINA_MUSEUM_PLAN } from './marina-museum';
import { MARINA_SHOPPES_PLAN } from './marina-shoppes';
import { MARINA_RIVER, MARINA_WEST_LANES, MARINA_WEST_STREETS, MARINA_CIVIC_SQUARE } from '../game/marina-river';

const base = MARINA_MUSEUM_PLAN.ground!, unbuilt = new Set(MARINA_SHOPPES_PLAN.change!.adds);
const near = (p: PlanPoint, line: readonly PlanPoint[], within: number) => line.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < within);
const lanes = MARINA_WEST_LANES.flatMap(l => [l.path[0], l.path[l.path.length - 1]]);
/** Where the street trees stand: the outer strip of each pavement, as lengths of grass that stop for the river,
 * the lanes and the street's two ends. */
function verges(): PlanArea[] {
  const out: PlanArea[] = [];
  for (const street of MARINA_WEST_STREETS) {
    const by = street.width / 2 + street.pavement - .8, path = street.path;
    // Raffles Quay has the promenade on its bay side, so only its landward pavement gets a verge.
    for (const side of street.id === 'raffles-quay' ? [1] : [-1, 1]) {
      let run: PlanPoint[] = [];
      const close = () => { if (run.length > 3) out.push({ id: `verge-${street.id}-${side < 0 ? 'a' : 'b'}-${out.length}`, kind: 'planting', smooth: false, outline: planRibbon(run, 1.8) }); run = []; };
      path.forEach((p, i) => {
        const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length;
        const at: PlanPoint = [p[0] - dz * side * by, p[1] + dx * side * by];
        const open = i > 4 && i < path.length - 5 && !near(at, MARINA_RIVER.centre, MARINA_RIVER.half + 7) && !near(at, lanes, 7);
        if (open) run.push(at); else close();
      });
      close();
    }
  }
  return out;
}
/** The south bank of the river from the west edge to the boulevard, stepped back from the water. */
const bank = MARINA_RIVER.south.filter(p => p[0] > -214 && p[0] < -158).map(([x, z]): PlanPoint => [x + 1.5, z + 4]);
const sq = MARINA_CIVIC_SQUARE, oval = (rx: number, rz: number): PlanPoint[] => Array.from({ length: 12 }, (_, i) => [sq.x + Math.cos(i * Math.PI / 6) * rx, sq.z + Math.sin(i * Math.PI / 6) * rz] as const);
const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const lawns: PlanArea[] = [
  { id: 'river-green', kind: 'planting', name: 'River green', smooth: false, outline: [...bank, [-152, -88], [-154, -48], [-214, -48]] },
  { id: 'shenton-lawn', kind: 'planting', name: 'Shenton lawn', smooth: false, outline: [[-214, -42], [-195, -42], [-193, 88], [-214, 88]] },
  { id: 'shenton-court-north', kind: 'planting', smooth: false, outline: box(-187, -4.5, -159, 1.5) },
  { id: 'shenton-court-south', kind: 'planting', smooth: false, outline: box(-186, 43.5, -158, 48.5) },
  { id: 'boat-quay-lawn', kind: 'planting', name: 'Boat Quay lawn', smooth: false, outline: [[-92, -125], [-72, -135], [-60, -134], [-60, -90], [-72, -86], [-80, -102]] },
  { id: 'civic-lawn', kind: 'planting', name: 'Civic lawn', smooth: false, outline: oval(sq.radiusX - 6, sq.radiusZ - 5.5) },
];
const strips = verges();

export const MARINA_WEST_GRASS_PLAN: LevelPlan = {
  id: 'west-grass', district: 'marina-bay', drawn: '2026-12-13',
  title: 'Grass back on the west bank',
  summary: 'The west bank is paved from the quay to the edge of the district. This puts grass back where a city would have it and moves nothing. The street trees on Marina Boulevard and Raffles Quay stand in a grass verge in place of paving. A green runs along the south bank of the river. A lawn lies behind the Shenton row at the edge of the district, with a strip of grass in each gap between its blocks. There is a lawn beside the Boat Quay shophouses and one in the middle of Civic square. Everything is walked on as before, and nothing is added to hide behind.',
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
