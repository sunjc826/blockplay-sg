import type { VerticalPlace, PlaceConnection, PlaceFixture, PlaceFloor } from './vertical-places';
import { MARINA_BRIDGE_PIERS } from './marina-water';
import { MARINA_HELIX, marinaHelixAt } from './marina-helix';

/**
 * Stairs here rise no steeper than 3 in 8: a wide walker stepping between a
 * flight and its landing has to stay within the 0.35 m step height.
 */
const STAIR_RUN = 8 / 3;

/**
 * Ground-level routes with a change of height, in game metres. The district's
 * base ground is flat; these are the places where a walk round the bay climbs,
 * crosses or looks down. Authored gameplay geometry inspired by the waterfront,
 * not surveyed levels.
 */

/** A footbridge over the bay's northern third, between the west quay and the museum side. Its line is marina-helix's. */
export { MARINA_HELIX };
const helix = MARINA_HELIX, deckColor = '#b9b5a8', steel = '#8f999c', railColor = '#506266';
const landingZ = (side: number) => side < 0 ? helix.west : helix.east, podX = 8, ARM_CHORDS = 6;
/** The swing from the middle out to each landing, as straight lengths of level deck. Each runs a little past its
 * ends, so the lengths overlap on the outside of the bend and nobody steps into a gap. */
const arms: PlaceConnection[] = [-1, 1].flatMap(side => Array.from({ length: ARM_CHORDS }, (_, i): PlaceConnection => {
  const at = (n: number) => marinaHelixAt(side * (helix.flat + (helix.landing - helix.flat) * n / ARM_CHORDS));
  const a = at(i), b = at(i + 1), length = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / length * .3, uz = (b.z - a.z) / length * .3;
  return { id: `${side < 0 ? 'west' : 'east'}-arm-${i}`, width: helix.width, rails: false, color: deckColor,
    from: { x: a.x - ux, y: helix.deck, z: a.z - uz }, to: { x: b.x + ux, y: helix.deck, z: b.z + uz } };
}));
/** The bridge's own balustrade, following its line on both sides. It opens at each stair head and where a pod joins. */
function helixRails(): PlaceFixture[] {
  // It stands a third of a metre outside the walking width, on an edge beam: round the swing a walker steps along
  // one axis at a time, and a rail hard against the deck would catch a shoulder there.
  const out: PlaceFixture[] = [], off = helix.width / 2 + .35, stair = [helix.stairX - helix.stairWidth / 2, helix.stairX + helix.stairWidth / 2];
  const open: Record<string, number[][]> = {
    '1': [[-stair[1], -stair[0]], stair, [-1.5, 1.5], [-podX - 3.5, -podX + 3.5], [podX - 3.5, podX + 3.5]],
    '-1': [stair],
  };
  const stations = new Set<number>([-helix.halfSpan, helix.halfSpan, ...Object.values(open).flat(2)]);
  for (let x = -helix.halfSpan + 2.5; x < helix.halfSpan; x += 2.5) if (![...stations].some(s => Math.abs(s - x) < .8)) stations.add(x);
  const xs = [...stations].sort((a, b) => a - b);
  const length = (a: { x: number; z: number }, b: { x: number; z: number }, post: boolean, beam = 0) => {
    const dx = b.x - a.x, dz = b.z - a.z, run = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    // One guard the height of the rail stops a walker; the bar and the post are what is seen.
    out.push({ x, y: helix.deck + .565, z, width: .12, height: 1.13, depth: run, yaw, render: false });
    out.push({ x, y: helix.deck + 1.08, z, width: .1, height: .1, depth: run + .06, yaw, color: railColor, solid: false });
    if (beam) out.push({ x: x - dz / run * beam * .07, y: helix.deck - .13, z: z + dx / run * beam * .07, width: .64, height: .26, depth: run + .1, yaw, color: deckColor, solid: false });
    out.push({ x: a.x, y: helix.deck + .54, z: a.z, width: .1, height: 1.08, depth: .1, color: railColor, solid: false });
    if (post) out.push({ x: b.x, y: helix.deck + .54, z: b.z, width: .1, height: 1.08, depth: .1, color: railColor, solid: false });
  };
  for (const side of [-1, 1]) {
    const edge = xs.map(x => { const p = marinaHelixAt(x); return { x: x - p.dz * side * off, z: p.z + p.dx * side * off }; });
    const shut = (i: number) => i < xs.length - 1 && !open[side].some(([from, to]) => (xs[i] + xs[i + 1]) / 2 > from && (xs[i] + xs[i + 1]) / 2 < to);
    for (let i = 0; i < xs.length - 1; i++) if (shut(i)) length(edge[i], edge[i + 1], !shut(i + 1), -side);
  }
  // Across each end of the deck.
  for (const side of [-1, 1]) { const x = side * (helix.halfSpan + .06), z = landingZ(side); length({ x, z: z - off }, { x, z: z + off }, true); }
  return out;
}
/** A little cover on the deck: four low planters on the swing, hard against the rail on alternate sides. Each hides
 * someone crouching and nobody standing, and they are a long run apart, so crossing by the bridge is still the
 * exposed way round the bay. */
export const HELIX_COVER = [-36, -22, 22, 36].map((x, i) => ({ x, side: i % 2 ? -1 : 1 }));
function helixCover(): PlaceFixture[] {
  // Thin, and outside the walking width: the deck stays its full width for a wide walker.
  const width = .36, off = helix.width / 2 + .33 - width / 2;
  return HELIX_COVER.flatMap(({ x, side }) => {
    const p = marinaHelixAt(x), yaw = Math.atan2(p.dx, p.dz), at = { x: x - p.dz * side * off, z: p.z + p.dx * side * off };
    return [{ ...at, y: helix.deck + .4, width, height: .8, depth: 2, yaw, color: '#a9a69b' },
      { ...at, y: helix.deck + .92, width: width - .12, height: .24, depth: 1.85, yaw, color: '#4f7d3d' }];
  });
}
const helixBridge: VerticalPlace = {
  id: 'helix-bridge', name: 'Helix Bridge',
  note: 'Raised crossing that bows south over the bay, with two viewing pods; stairs climb to it from the quay on both shores, and one drops from the middle of the span to the Merlion terrace. The west landing has one stair, to the south: the river comes out north of it, and Mouth Bridge crosses that.',
  floors: [
    // The straight middle, and a landing over each quay. The swing between them is `arms`.
    { id: 'span', x: 0, z: helix.mid, y: helix.deck, width: helix.flat * 2, depth: helix.width, color: deckColor, supports: false, rails: false },
    ...[-1, 1].map((side): PlaceFloor => ({ id: `${side < 0 ? 'west' : 'east'}-landing`, x: side * (helix.landing + helix.halfSpan) / 2, z: landingZ(side), y: helix.deck,
      width: helix.halfSpan - helix.landing, depth: helix.width, color: deckColor, supports: false, rails: false })),
    ...[-podX, podX].map((x, i): PlaceFloor => ({ id: `pod-${i}`, x, z: helix.mid + helix.width / 2 + 1.5, y: helix.deck, width: 7, depth: 3, color: deckColor, supports: false })),
  ],
  connections: [
    ...arms,
    ...[-1, 1].flatMap(side => [-1, 1].filter(dir => side > 0 || dir > 0).map((dir): PlaceConnection => ({
      id: `${side < 0 ? 'west' : 'east'}-${dir < 0 ? 'north' : 'south'}-stair`, width: helix.stairWidth, stairs: true, color: '#aeb0aa',
      from: { x: side * helix.stairX, y: helix.deck, z: landingZ(side) + dir * helix.width / 2 },
      to: { x: side * helix.stairX, y: 0, z: landingZ(side) + dir * (helix.width / 2 + helix.stairRun) },
    }))),
    // From the middle of the span down to the Merlion terrace (marina-water's north landing), so the islet is reached on foot.
    { id: 'terrace-stair', width: 3, stairs: true, color: '#aeb0aa', from: { x: 0, y: helix.deck, z: helix.mid + helix.width / 2 }, to: { x: 0, y: 0, z: helix.mid + helix.width / 2 + helix.stairRun } },
  ],
  fixtures: [
    // Quay abutments and landing posts; the shore walk continues beneath the landing.
    ...[-1, 1].flatMap((side): PlaceFixture[] => [
      { x: side * 49.3, y: (helix.deck - .26) / 2, z: landingZ(side), width: 1, height: helix.deck - .26, depth: helix.width, color: '#a9a69b' },
      ...[-1, 1].map(end => ({ x: side * 54.6, y: (helix.deck - .26) / 2, z: landingZ(side) + end * (helix.width / 2 - .3), width: .4, height: helix.deck - .26, depth: .4, color: steel })),
    ]),
    // Piers stand in the water; boats steer round them (see `canPaddle`).
    ...MARINA_BRIDGE_PIERS.map((p): PlaceFixture => ({ x: (p.minX + p.maxX) / 2, y: (helix.deck - .26 - 1.9) / 2, z: (p.minZ + p.maxZ) / 2,
      width: p.maxX - p.minX, height: helix.deck - .26 + 1.9, depth: p.maxZ - p.minZ, color: '#a9a69b' })),
    // Pod benches: low cover facing the bay.
    ...[-podX, podX].map((x): PlaceFixture => ({ x, y: helix.deck + .25, z: helix.mid + helix.width / 2 + 2.2, width: 4, height: .5, depth: .6, color: '#766257' })),
    ...helixRails(), ...helixCover(),
  ],
};

/**
 * The theatres stand on a concourse 2.4 m above the waterfront road, reached by
 * two tiers of steps broken by planted blocks, with side and rear stairs. The
 * concourse runs back almost to Marina Boulevard, deep enough for the two shells
 * (marina-esplanade-shells) and the lane between them.
 */
export const MARINA_ESPLANADE = {
  minX: -52, maxX: 22, plazaZ: -72.2, foot: -82, terrace: { y: 1.2, minZ: -85.2, maxZ: -91 }, concourse: { y: 2.4, minZ: -94.2, maxZ: -130 },
  lowerFlights: [[-52, -32], [-26, -4], [2, 22]], lowerBlocks: [[-32, -26], [-4, 2]],
  upperFlights: [[-50, -40], [-25, -5], [10, 20]], upperBlocks: [[-52, -50], [-40, -25], [-5, 10], [20, 22]],
  seatWalls: [-33, 2.5],
} as const;
const esp = MARINA_ESPLANADE, stone = '#c6c2b5', paving = '#bcb8ab';
const terrace = (id: string, y: number, minZ: number, maxZ: number, color: string): PlaceFloor =>
  ({ id, x: (esp.minX + esp.maxX) / 2, z: (minZ + maxZ) / 2, y, width: esp.maxX - esp.minX, depth: Math.abs(maxZ - minZ), color, foundation: 'solid', rails: false, supports: false });
const flight = (id: string, [from, to]: readonly [number, number], y0: number, z0: number, y1: number, z1: number): PlaceConnection =>
  ({ id, from: { x: (from + to) / 2, y: y0, z: z0 }, to: { x: (from + to) / 2, y: y1, z: z1 }, width: to - from, stairs: true, rails: false, color: stone });
const esplanadeTerraces: VerticalPlace = {
  id: 'esplanade-terraces', name: 'Esplanade waterfront steps and theatre concourse',
  note: 'Stepped forecourt from the waterfront road up to the theatres. Planted blocks split the steps into separate flights and give cover on the way up.',
  floors: [
    terrace('terrace', esp.terrace.y, esp.terrace.minZ, esp.terrace.maxZ, paving),
    terrace('concourse', esp.concourse.y, esp.concourse.minZ, esp.concourse.maxZ, stone),
  ],
  connections: [
    ...esp.lowerFlights.map((span, i) => flight(`lower-steps-${i}`, span, 0, esp.foot, esp.terrace.y, esp.terrace.minZ)),
    ...esp.upperFlights.map((span, i) => flight(`upper-steps-${i}`, span, esp.terrace.y, esp.terrace.maxZ, esp.concourse.y, esp.concourse.minZ)),
    { id: 'west-stair', from: { x: esp.minX, y: esp.concourse.y, z: -108 }, to: { x: esp.minX - 2.4 * STAIR_RUN, y: 0, z: -108 }, width: 6, stairs: true, color: stone },
    { id: 'east-stair', from: { x: esp.maxX, y: esp.concourse.y, z: -108 }, to: { x: esp.maxX + 2.4 * STAIR_RUN, y: 0, z: -108 }, width: 6, stairs: true, color: stone },
    // Between the two shells, down to the ring road behind.
    { id: 'north-stair', from: { x: -15, y: esp.concourse.y, z: esp.concourse.maxZ }, to: { x: -15, y: 0, z: esp.concourse.maxZ - 2.4 * STAIR_RUN }, width: 8, stairs: true, color: stone },
  ],
  fixtures: [
    ...esp.lowerBlocks.map(([from, to]): PlaceFixture => ({ x: (from + to) / 2, y: esp.terrace.y / 2, z: (esp.foot + esp.terrace.minZ) / 2,
      width: to - from, height: esp.terrace.y, depth: esp.foot - esp.terrace.minZ, color: stone, supportsTop: true })),
    ...esp.upperBlocks.map(([from, to]): PlaceFixture => ({ x: (from + to) / 2, y: esp.concourse.y / 2, z: (esp.terrace.maxZ + esp.concourse.minZ) / 2,
      width: to - from, height: esp.concourse.y, depth: esp.terrace.maxZ - esp.concourse.minZ, color: stone, supportsTop: true })),
    // Seat walls on the middle terrace, off the axes of the flights: crouch-height cover halfway up.
    ...esp.seatWalls.map((x): PlaceFixture => ({ x, y: esp.terrace.y + .45, z: -88.5, width: 8, height: .9, depth: .8, color: '#a9a69b', supportsTop: true })),
  ],
};

/**
 * The east half of the south promenade steps up to a planted lawn between the
 * boardwalk and the road: high ground over the bay, a wall to the road, ramps at
 * both ends. The west half stays level for the firing range and vehicle bays.
 */
export const MARINA_LAWN = { minX: 22.4, maxX: 52, minZ: 42.8, maxZ: 47.6, y: 1.2, foot: 39.6, flights: [[22.4, 35], [39, 52]], block: [35, 39], ramp: 4.8 } as const;
const lawn = MARINA_LAWN, lawnZ = (lawn.minZ + lawn.maxZ) / 2, lawnDepth = lawn.maxZ - lawn.minZ;
const promenadeLawn: VerticalPlace = {
  id: 'promenade-lawn', name: 'Promenade lawn terrace',
  note: 'Raised lawn with bay-side steps and a ramp at each end.',
  floors: [{ id: 'lawn', x: (lawn.minX + lawn.maxX) / 2, z: lawnZ, y: lawn.y, width: lawn.maxX - lawn.minX, depth: lawnDepth, color: '#7c8f5c', foundation: 'solid', rails: false, supports: false }],
  connections: [
    ...lawn.flights.map((span, i) => flight(`bay-steps-${i}`, span, 0, lawn.foot, lawn.y, lawn.minZ)),
    { id: 'west-ramp', from: { x: lawn.minX - lawn.ramp, y: 0, z: lawnZ }, to: { x: lawn.minX, y: lawn.y, z: lawnZ }, width: lawnDepth, foundation: 'solid', rails: false, color: paving },
    { id: 'east-ramp', from: { x: lawn.maxX, y: lawn.y, z: lawnZ }, to: { x: lawn.maxX + lawn.ramp, y: 0, z: lawnZ }, width: lawnDepth, foundation: 'solid', rails: false, color: paving },
  ],
  fixtures: [{ x: (lawn.block[0] + lawn.block[1]) / 2, y: lawn.y / 2, z: (lawn.foot + lawn.minZ) / 2, width: lawn.block[1] - lawn.block[0], height: lawn.y, depth: lawn.minZ - lawn.foot, color: stone, supportsTop: true }],
};

export const MARINA_ROUTE_PLACES: readonly VerticalPlace[] = [helixBridge, esplanadeTerraces, promenadeLawn];
