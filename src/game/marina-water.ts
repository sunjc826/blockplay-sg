import type { Obstacle } from './region-collision.ts';
import { MARINA_RIVER } from './marina-river.ts';
import { MARINA_BASIN, inMarinaBasin, marinaBasinPieces, marinaRimZ } from './marina-basin.ts';
import { marinaHelixZ } from './marina-helix.ts';

/** Gameplay metres, shared by rendering, authority and boat movement. The box round the bay; its true edge is MARINA_BASIN. */
export const MARINA_WATER = { ...MARINA_BASIN.bounds, surface: -.24, bed: -1.8 };
/** The south jetty runs out from wherever the rounded quay is at its berth. */
const JETTY_FOOT = marinaRimZ(-20.5) + .4;
export const DRAGON_BOATS = ['dragon-boat-red', 'dragon-boat-gold'] as const;
export type DragonBoatKind = typeof DRAGON_BOATS[number];
export const isDragonBoat = (kind: string): kind is DragonBoatKind => (DRAGON_BOATS as readonly string[]).includes(kind);
export const DRAGON_BOAT_SPAWNS = {
  'dragon-boat-red': { x: -17, z: 24, yaw: 0 },
  'dragon-boat-gold': { x: 17, z: -48, yaw: Math.PI },
};
const corner=6*(Math.SQRT2-1);
export const MARINA_ISLET = { x:0,z:-12,radius:6, footprint:[
  {x:-corner,z:-18},{x:corner,z:-18},{x:6,z:-12-corner},{x:6,z:-12+corner},
  {x:corner,z:-6},{x:-corner,z:-6},{x:-6,z:-12+corner},{x:-6,z:-12-corner},
] };
export const MARINA_CAMP_DECKS: readonly (Obstacle & {id:string})[] = [
  { id:'camp',minX:-6,maxX:6,minZ:-18,maxZ:-6,footprint:MARINA_ISLET.footprint },
  { id:'south-landing',minX:-2.4,maxX:2.4,minZ:-6,maxZ:-3 },
  // The Merlion terrace: a stone quay off the islet's north side, long enough to carry the foot of the stair from the Helix Bridge.
  { id:'north-landing',minX:-4,maxX:4,minZ:-30,maxZ:-18 },
  { id:'east-landing',minX:6,maxX:9,minZ:-14.4,maxZ:-9.6 },
  { id:'south-jetty',minX:-22,maxX:-19,minZ:18,maxZ:JETTY_FOOT },
  { id:'north-jetty',minX:19,maxX:22,minZ:-55,maxZ:-42 },
];
export const MARINA_CAMP_COVER = [
  {minX:-1.8,maxX:1.8,minZ:-13.8,maxZ:-10.2,maxY:4.5},
  {minX:-4.6,maxX:-3.3,minZ:-15.2,maxZ:-14.5,maxY:.9},
  {minX:3.3,maxX:4.6,minZ:-9.5,maxZ:-8.8,maxY:.9},
  // Two seat walls on the terrace, either side of the way down from the bridge.
  {minX:1.9,maxX:3.5,minZ:-22.4,maxZ:-21.7,maxY:.9},
  {minX:-3.5,maxX:-1.9,minZ:-26.4,maxZ:-25.7,maxY:.9},
];
export const MARINA_SWIM_EXITS = [
  {x:0,z:-3.6,dx:0,dz:1},{x:-3.4,z:-21,dx:-1,dz:0},{x:8.4,z:-12,dx:1,dz:0},
  {x:-21.4,z:24,dx:-1,dz:0},{x:21.4,z:-48,dx:1,dz:0},
];
/** Helix Bridge piers standing in the bay. Boats collide with them; the deck above is clear of the water. */
export const MARINA_BRIDGE_PIERS: readonly Obstacle[] = [-32, 32].map(x => ({ minX: x - .6, maxX: x + .6, minZ: marinaHelixZ(x) - 1.5, maxZ: marinaHelixZ(x) + 1.5 }));
const railLine = (minX: number, maxX: number, minZ: number, maxZ: number): Obstacle => ({ minX, maxX, minZ, maxZ, maxY: 2 });
/** Where the rail stands round the bowl: a third of a metre back from the water, in straight lengths, each a pair of
 * ends. It is cut to leave the south jetty's width open and nothing more. */
type RailLength = readonly [readonly [number, number], readonly [number, number]];
const setBack = (edge: readonly (readonly [number, number])[]) => edge.map((p, i) => {
  const a = edge[Math.max(0, i - 1)], b = edge[Math.min(edge.length - 1, i + 1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] - (b[1] - a[1]) / length * .36, p[1] + (b[0] - a[0]) / length * .36] as const;
});
export const MARINA_RIM_RAILS: readonly RailLength[] = (() => {
  const line = setBack(MARINA_BASIN.rim);
  const gap = [-22.15, -18.85], out: RailLength[] = [];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], at = (x: number) => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])] as const;
    // Only the south side runs west to east, so only there can a length cross the jetty.
    if (a[1] < 30 || b[0] <= gap[0] || a[0] >= gap[1]) { out.push([a, b]); continue; }
    if (a[0] < gap[0]) out.push([a, at(gap[0])]);
    if (b[0] > gap[1]) out.push([at(gap[1]), b]);
  }
  return out;
})();
/** The rail round the north-east corner, east quay to north quay. Its ends meet the straight rails exactly. */
export const MARINA_CORNER_RAILS: readonly RailLength[] = (() => {
  const edge = [...MARINA_BASIN.corner].reverse(), line = setBack(edge).map((p, i, all) => i === 0 ? [48.36, edge[0][1]] as const : i === all.length - 1 ? [edge[i][0], -54.36] as const : p);
  return line.slice(1).map((b, i): RailLength => [line[i], b]);
})();
const rimRails: Obstacle[] = [...MARINA_RIM_RAILS, ...MARINA_CORNER_RAILS].map(([a, b]): Obstacle => {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / length * .03, nz = (b[0] - a[0]) / length * .03;
  const footprint = [{ x: a[0] - nx, z: a[1] - nz }, { x: b[0] - nx, z: b[1] - nz }, { x: b[0] + nx, z: b[1] + nz }, { x: a[0] + nx, z: a[1] + nz }];
  return { minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), maxY: 2, footprint };
});
/** The rendered quay railing, open only where a jetty meets the promenade. Taller than a jump. */
export const MARINA_QUAY_RAILS: readonly Obstacle[] = [
  railLine(-48.36, 19, -54.38, -54.34), railLine(22, MARINA_BASIN.corner[0][0], -54.38, -54.34),
  // The west rail is open where the river comes out. Both side rails end where the bowl's rail takes over, and the
  // north and east rails where the corner's does.
  railLine(-48.38, -48.34, -54.38, MARINA_RIVER.mouth.north - .2), railLine(-48.38, -48.34, MARINA_RIVER.mouth.south + .2, MARINA_BASIN.chord), railLine(48.34, 48.38, MARINA_BASIN.corner[8][1], MARINA_BASIN.chord),
  ...rimRails,
];
const overlaps = (a: Obstacle, b: Obstacle) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
/** Remove walkable deck rectangles from the water blocker, preserving every remaining patch. */
export function marinaWaterObstacles(): Obstacle[] {
  let rects: Obstacle[] = [{ ...MARINA_BASIN.bounds }];
  for (const cut of MARINA_CAMP_DECKS) rects = rects.flatMap(p => {
    if (!overlaps(p, cut)) return [p];
    const x0 = Math.max(p.minX, cut.minX), x1 = Math.min(p.maxX, cut.maxX), z0 = Math.max(p.minZ, cut.minZ), z1 = Math.min(p.maxZ, cut.maxZ);
    return [ { ...p, maxX: x0 }, { ...p, minX: x1 }, { ...p, minX: x0, maxX: x1, maxZ: z0 }, { ...p, minX: x0, maxX: x1, minZ: z1 } ].filter(r => r.maxX > r.minX && r.maxZ > r.minZ);
  });
  // Each patch keeps only its share of the bay: square at the north end, cut to the rim round the bowl.
  const pieces: Obstacle[] = rects.flatMap(r => marinaBasinPieces(r)).map(p => ({ ...p, maxY: 2, water: true }));
  // The four clipped corners remain water, matching the octagonal decking.
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=sx*6,z=-12+sz*6;
    const footprint=[{x,z},{x:sx*corner,z},{x,z:-12+sz*corner}];
    pieces.push({minX:Math.min(...footprint.map(p=>p.x)),maxX:Math.max(...footprint.map(p=>p.x)),minZ:Math.min(...footprint.map(p=>p.z)),maxZ:Math.max(...footprint.map(p=>p.z)),maxY:2,water:true,footprint});
  }
  return pieces;
}
/** Exact oriented hull corners, rather than an overlarge box at diagonal headings. */
export function canPaddle(x: number, z: number, yaw: number, otherHulls: readonly Obstacle[] = []) {
  const c = Math.cos(yaw), s = Math.sin(yaw), corners = [-1, 1].flatMap(side => [-1, 1].map(end => ({ x: x + c * side * .95 + s * end * 4.5, z: z - s * side * .95 + c * end * 4.5 })));
  // The hull's corners and the middle of each side stay a hand's width off the quay, round the bowl as along the square end.
  if ([...corners, { x: x + c * .95, z: z - s * .95 }, { x: x - c * .95, z: z + s * .95 }].some(p => !inMarinaBasin(p.x, p.z, .3))) return false;
  // Separating axes for a rotated boat against each axis-aligned deck/hull.
  return ![...MARINA_CAMP_DECKS, ...MARINA_BRIDGE_PIERS, ...otherHulls].some(o => {
    if(o.footprint){
      const points=o.footprint,axes=[{x:c,z:-s},{x:s,z:c},...points.map((p,i)=>({x:p.z-points[(i+1)%points.length].z,z:points[(i+1)%points.length].x-p.x}))];
      return axes.every(axis=>{const hull=corners.map(p=>p.x*axis.x+p.z*axis.z),deck=points.map(p=>p.x*axis.x+p.z*axis.z);return Math.min(...hull)<Math.max(...deck)&&Math.max(...hull)>Math.min(...deck);});
    }
    const dx = (o.minX + o.maxX) / 2 - x, dz = (o.minZ + o.maxZ) / 2 - z, hx = (o.maxX - o.minX) / 2, hz = (o.maxZ - o.minZ) / 2;
    return Math.abs(dx) < Math.abs(c) * .95 + Math.abs(s) * 4.5 + hx && Math.abs(dz) < Math.abs(s) * .95 + Math.abs(c) * 4.5 + hz &&
      Math.abs(c * dx - s * dz) < .95 + Math.abs(c) * hx + Math.abs(s) * hz && Math.abs(s * dx + c * dz) < 4.5 + Math.abs(s) * hx + Math.abs(c) * hz;
  });
}
