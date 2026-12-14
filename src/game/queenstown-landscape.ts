import { QUEENSTOWN_TERRACES } from './queenstown-terrain';
import type { VerticalPlace } from './vertical-places';

/** Authored residential landscape, not surveyed present-day terrain. */
export const QUEENSTOWN_PATHS = [
  // Links from the outer sidewalks to the estate: deliberate junctions, not a
  // uniform paved grid. Existing roads supply the pedestrian crossings.
  // The third of these ran where the market square's south side is now.
  ...[-104, -4].map(z => ({ x: -188, z, width: 75, depth: 3.2 })),
  ...[-102, -6, 94].map(z => ({ x: 188, z, width: 75, depth: 3.2 })),
  { x: -139, z: -137, width: 80, depth: 3.2 },
  { x: -164, z: 145, width: 60, depth: 3.2 },
  ...[-119, -32].map(x => ({ x, z: -52, width: 3.2, depth: 120 })),
  ...[37, 120].map(x => ({ x, z: -40, width: 3.2, depth: 96 })),
  ...[-119, -32, 37, 120].map(x => ({ x, z: 109, width: 3.2, depth: 142 })),
  ...[-34, -73].map(z => ({ x: -75, z, width: 88, depth: 3.2 })),
  { x: -91, z: -143, width: 76, depth: 3.2 },
  { x: 78, z: 161, width: 84, depth: 3.2 },
  // East/west paths join the station, deck paths and civic court.
  { x: 0, z: -88, width: 240, depth: 3.2 },
  { x: 0, z: 58, width: 240, depth: 3.2 },
] as const;

// The old isolated four-sided banks have been replaced by connected terrain.
export { queenstownTerrainHeight, QUEENSTOWN_TERRACES } from './queenstown-terrain';

/** Contour promenade and estate approaches. Existing paths connect into these. */
export const QUEENSTOWN_HILLSIDE_PATHS = [
  { id: 'west-contour', width: 3.2, points: [[-218,4],[-204,-20],[-186,-42],[-184,-64],[-185,-100],[-171,-124],[-146,-138]] },
  { id: 'upper-approach', width: 3.2, points: [[-149,-104],[-130,-104],[-119,-101],[-119,-68],[-119,-59],[-119,-22],[-131,-6]] },
  { id: 'library-garden', width: 3.2, points: [[-4,-88],[-4,-81],[0,-76],[23,-76],[48,-85],[56,-104]] },
] as const;

/** Strathmore car park: two open decks and a roof garden between the two Strathmore blocks, with a stair stack on
 * each end so that nothing up there is a dead end. Authored, not a surveyed building. */
const carParkStairs = (side: -1 | 1, x: number) => {
  const id = side < 0 ? 'west' : 'east', inner = x + side * 1.9, outer = x + side * 5.5, face = x;
  return {
    floors: [
      { id: `${id}-landing-1`, x: face + side * 3.7, z: 114.5, y: 3.2, width: 7.6, depth: 3, rails: false, supports: true },
      { id: `${id}-landing-2`, x: face + side * 1.9, z: 101.5, y: 6.4, width: 4, depth: 3, rails: false, supports: true },
      { id: `${id}-landing-2-turn`, x: face + side * 5.5, z: 101.5, y: 6.4, width: 3.6, depth: 3, rails: false, supports: true },
      { id: `${id}-landing-3`, x: face + side * 3.7, z: 116.5, y: 9.6, width: 7.6, depth: 3, rails: false, supports: true },
    ],
    connections: [
      { id: `${id}-flight-1`, from: { x: outer, y: 0, z: 126 }, to: { x: outer, y: 3.2, z: 116 }, width: 3, stairs: true, rails: true, color: '#b9b5a6' },
      { id: `${id}-flight-2`, from: { x: inner, y: 3.2, z: 113 }, to: { x: inner, y: 6.4, z: 103 }, width: 3, stairs: true, rails: true, color: '#b9b5a6' },
      { id: `${id}-flight-3`, from: { x: outer, y: 6.4, z: 103 }, to: { x: outer, y: 9.6, z: 115 }, width: 3, stairs: true, rails: true, color: '#b9b5a6' },
    ],
  };
};
export const QUEENSTOWN_CAR_PARK: VerticalPlace = {
  id: 'queenstown-strathmore-car-park', name: 'Strathmore car park',
  note: 'Authored multi-storey car park with a roof garden; relative game levels.',
  floors: [
    ...[3.2, 6.4, 9.6].map((y, i) => ({ id: i === 2 ? 'roof-garden' : `deck-${i + 1}`, x: 80, z: 114, y, width: 52, depth: 26, rails: false, supports: true, color: i === 2 ? '#8fa67a' : '#b6b5a7' })),
    ...carParkStairs(-1, 54).floors, ...carParkStairs(1, 106).floors,
  ],
  connections: [...carParkStairs(-1, 54).connections, ...carParkStairs(1, 106).connections],
  // Concrete barriers on the two decks and planters on the roof: staggered, so every one has a way round it.
  fixtures: [3.2, 6.4, 9.6].flatMap((y, level) => [[64, 109], [80, 119], [96, 109], [72, 119], [88, 109]].map(([x, z], i) => level === 2
    ? { x, y: y + .45, z: z + (i % 2 ? -1 : 1), width: 5, height: .9, depth: 2, color: '#6f8f5c', solid: true, supportsTop: true }
    : { x, y: y + .55, z, width: i % 2 ? .5 : 7, height: 1.1, depth: i % 2 ? 7 : .5, color: '#a6a79f', solid: true, supportsTop: true })),
};

/** A direct stair shortcut connects the two residential forecourts. */
export const QUEENSTOWN_LANDSCAPE_PLACES: VerticalPlace[] = [{
  id: 'queenstown-stirling-terrace-stairs', name: 'Stirling forecourt steps',
  note: 'Authored connection between lower and upper residential terraces; relative game levels.',
  floors: [{id:'lower-landing',x:-65,z:-58,y:3.6,width:4,depth:2,rails:false,supports:false},{id:'upper-landing',x:-65,z:-69,y:6.4,width:4,depth:2,rails:false,supports:false}],
  fixtures: QUEENSTOWN_TERRACES.slice(0,3).flatMap(p=>[
    {x:p.x+p.width/2+.12,y:p.y-.2,z:p.z,width:.24,height:2.2,depth:20,color:'#a8a695'},
    {x:p.x+p.width/2+.12,y:p.y+.94,z:p.z,width:.4,height:.08,depth:20.2,color:'#d6cfbb'},
  ]),
  connections: [{ id:'garden-steps', from:{x:-65,y:3.6,z:-59},to:{x:-65,y:6.4,z:-68},width:4,stairs:true,rails:true,color:'#c5beaa' }],
}];

// Supplemental shade trees at path junctions and the edges of large lawns.
// Mature trunks offer local cover; high crowns leave the walking view open.
export const QUEENSTOWN_SHADE_TREES = [
  [-218,-109],[-176,-109],[-218,-6],[-174,-6],[-218,80],[-173,80],
  [160,-106],[210,-106],[160,-6],[216,-6],[156,94],[216,94],
  [-126,-102],[-39,-101],[-126,-16],[-39,-16],[-126,53],[-39,53],
  [44,-84],[127,-84],[44,5],[127,5],[44,97],[127,97],[44,171],[127,171],
  [-220,159],[-166,159],[156,167],[218,167],[-50,-177],[47,-177],
  [-225,-157],[-164,-155],[172,-176],[216,-176],
  [-97,-25],[-65,-25],[62,61],[94,61],
] as const;

/** Broken beds, 0.85–1.5m high, deliberately below standing eye height.
 * Keep several metres between beds so paths have frequent lateral exits. */
export const QUEENSTOWN_SHRUB_BEDS = [
  ...[-104, -4, 84].flatMap(z => [-212,-196,-180].map((x, i) => ({ x, z: z + 3.6, width: 7, depth: 2.2, height: i % 2 ? 1.4 : .9 }))),
  ...[-102, -6, 94].flatMap(z => [168,184,200,216].map((x, i) => ({ x, z: z + 3.6, width: 7, depth: 2.2, height: i % 2 ? 1.45 : .85 }))),
  ...[-108,-92,-60,-28,4,44,60,100,132,172].flatMap((z, i) => [-124,125].map(x => ({ x, z, width: 2.2, depth: 7, height: i % 3 ? 1.35 : .9 }))),
  ...[-104,-84,-64,-44,48,68,88,108].map((x, i) => ({ x, z: 62, width: 7, depth: 2.2, height: i % 2 ? 1.4 : .9 })),
  ...[-106,-90,-74,-58,-42].map((x,i) => ({x,z:-28,width:7,depth:2.2,height:i%2?1.35:.85})),
  ...[-103,-87,-71,-55].map((x,i) => ({x,z:-69,width:6,depth:1.8,height:i%2?.9:1.35})),
] as const;
