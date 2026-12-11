/** Builds the rounded edge of Marina Bay from marina-basin.ts: the bowl's quay wall and coping, the boardwalk and
 * paved strip that follow it, its railing, and the palms, benches, lamps and planter seats along the promenade.
 * Called by marina-west-bank, whose ground sheets and street furniture it shares. Game metres throughout. */
import type * as THREE from 'three';
import { DETAIL, RAIL, snap } from './block-module';
import type { PlanPoint } from './level-plan';
import { MARINA_BASIN, marinaRimX, marinaRimZ } from './marina-basin';
import { MARINA_LAYOUT_SCALE } from './marina-layout';
import { MARINA_LAWN } from './marina-routes';
import { MARINA_CORNER_RAILS, MARINA_RIM_RAILS } from './marina-water';
import { MARINA_STAMPS } from '../data/region-stamps.ts';
import { getWorldZone } from './world-zones';
import type { WestBankKit } from './marina-west-bank';

type Mat = THREE.Material;
type P3 = readonly [number, number, number];
export interface BayEdgeTools {
  face(material: Mat, a: P3, b: P3, c: P3, d: P3, toward: P3): void;
  band(material: Mat, path: readonly PlanPoint[], width: number, y: number, skirt?: number): void;
  offset(path: readonly PlanPoint[], by: number): PlanPoint[];
  along(path: readonly PlanPoint[], step: number, start?: number): { x: number; z: number; dx: number; dz: number }[];
  turned(x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, material: Mat, shadow?: boolean): THREE.Mesh;
  lamp(x: number, z: number, yaw?: number): void;
  bench(x: number, z: number, yaw: number): void;
}
/** Places the promenade keeps clear: the helicopter pad, the stamps, the places patrols appear, the lawn steps and the practice range with the spawn behind it. */
const KEEP_CLEAR = [{ x: -47, z: 40, r: 8 }, ...[...MARINA_STAMPS, ...getWorldZone('marina-bay').encounterSpawns].map(s => ({ x: s.x, z: s.z, r: 3 }))];
const clear = (x: number, z: number) => KEEP_CLEAR.every(c => Math.hypot(c.x - x, c.z - z) > c.r) && !(x > MARINA_LAWN.minX - MARINA_LAWN.ramp - 2 && z > MARINA_LAWN.foot - 1.6)
  && !(z > 30 && x > -43 && x < -4)
  // The east quay is a narrow strip against the road, which keeps the row of palms it had.
  && x < 46;

export function buildMarinaBayEdge(k: WestBankKit, t: BayEdgeTools) {
  const { m } = k, rim = MARINA_BASIN.rim, bed = -1.8;
  // The wall drops from the quay to the bed and faces the water.
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i];
    t.face(m.quay, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], bed, b[1]], [a[0], bed, a[1]], [b[1] - a[1], 0, a[0] - b[0]]);
  }
  // The rounded north-east corner has the same wall. Its quay is plain paving, like the straight quays it joins.
  const corner = MARINA_BASIN.corner;
  for (let i = 1; i < corner.length; i++) {
    const a = corner[i - 1], b = corner[i];
    t.face(m.quay, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], bed, b[1]], [a[0], bed, a[1]], [a[1] - b[1], 0, b[0] - a[0]]);
  }
  // Coping, a timber boardwalk, a line of setts and a strip of slabs, all following the rim.
  t.band(m.cream, t.offset(rim, .2), .5, .14, .17);
  // All three lie within a few centimetres of the paving: the range's stands are on the boardwalk, and the ground
  // system expects whatever a stand or a wheel rests on to be the ground plane.
  t.band(m.wood, t.offset(rim, 1.3), 1.6, .022);
  t.band(m.sett, t.offset(rim, 2.4), .6, .019);
  t.band(m.slab, t.offset(rim, 4.2), 3, .016);

  // The rail keeps the bay's 0.7 m height, with its opening at the south jetty.
  const railHeight = snap(1.16 * MARINA_LAYOUT_SCALE), rails: THREE.Mesh[] = [];
  for (const run of [MARINA_RIM_RAILS, MARINA_CORNER_RAILS]) run.forEach(([a, b], i) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    for (const y of [railHeight - 3 * DETAIL + DETAIL / 2, railHeight - DETAIL / 2]) rails.push(t.turned(x, y, z, RAIL.rail, DETAIL, length + .04, yaw, m.steel));
    const posts = Math.max(1, Math.round(length / RAIL.spacing));
    for (let n = 0; n < posts; n++) rails.push(k.box(a[0] + dx * n / posts, railHeight / 2, a[1] + dz * n / posts, RAIL.post, railHeight, RAIL.post, m.steel));
    // A closing post where the next length does not carry on from this one: at the jetty and at the far end.
    const next = run[i + 1];
    if (!next || Math.hypot(next[0][0] - b[0], next[0][1] - b[1]) > .01) rails.push(k.box(b[0], railHeight / 2, b[1], RAIL.post, railHeight, RAIL.post, m.steel));
  });
  for (const rail of rails) rail.userData.rainContact = 'rail';

  // Everything that stands on the promenade keeps to one band two to four and a half metres back from the water,
  // so the boardwalk is clear in front of it and a lane wide enough for a car is clear behind.
  // Planter seats: one mass 1.2 m high and at least 2 m across is what the cover measure counts as something to
  // crouch behind. Two on the city side, two on the south promenade east of the range, the seat on the water side of each.
  const seats = [...[-4.5, 14].map(z => ({ x: marinaRimX(z, -1) - 3.1, z, alongX: false, toWater: 1 as const })), ...[4, 10].map(x => ({ x, z: marinaRimZ(x) + 3.1, alongX: true, toWater: -1 as const }))];
  const free = (x: number, z: number) => clear(x, z) && seats.every(s => Math.hypot(s.x - x, s.z - z) > 4.2);
  // Royal palms all the way round, as the promenade's row always had, with a bench or a lamp between each pair.
  t.along(t.offset(rim, 3.4), 7.5, 6).forEach((p, i) => {
    if (!free(p.x, p.z)) return;
    if (i % 2 === 0) { k.palm(p.x, p.z, 6.6); k.box(p.x, .07, p.z, 1.4, .14, 1.4, m.hedge); }
    else if (i % 4 === 1) t.bench(p.x, p.z, Math.atan2(-p.dz, p.dx)); else t.lamp(p.x, p.z, Math.atan2(p.dz, -p.dx));
  });

  const seat = (x: number, z: number, alongX: boolean, toWater: -1 | 1) => {
    const w = alongX ? 5 : 2.2, d = alongX ? 2.2 : 5;
    k.box(x, .6, z, w, 1.2, d, m.cream, k.scene, true); k.box(x, 1.35, z, w - .4, .3, d - .4, m.hedge);
    k.box(x + (alongX ? 0 : toWater * 1.35), .45, z + (alongX ? toWater * 1.35 : 0), alongX ? 5 : .5, .1, alongX ? .5 : 5, m.wood);
    k.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, maxY: 1.5 });
  };
  for (const s of seats) seat(s.x, s.z, s.alongX, s.toWater);
}
