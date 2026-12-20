import { leafShape } from './tree-wind';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { registerFoliageDrift } from './ambient-drift';
import { BUKIT_TIMAH_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces, type VerticalPlace } from './vertical-places';
import { BUKIT_TIMAH_STATION_ACCESS, trailBench } from './bukit-thomson-rest-places';
import { stageTree } from './stage-props';
import { gridStreets } from './kerbed-streets';
import { gridKeepClear } from './grid-street-clearance';

// On the corridor verge, under the truss bridge, looking up at the ridge.
export const BUKIT_TIMAH_SPAWN = { x: 60, z: 16, yaw: Math.PI / 2 };
export { BUKIT_TIMAH_STAMPS } from '../data/region-stamps.ts';

const EW_ROADS = [-90, 40], NS_ROADS = [-120, 10, 130];
const EDGE_X = 230, EDGE_Z = 180;
/**
 * The roads at street level (docs/STREET-LEVEL.md), as a suburb's are. Bukit Timah Road, under the rail truss, is a
 * four-lane road with grass verges and tall trees; the road past the reserve, the east road and the outer roads have
 * grass verges and grey kerbs; the town road past the market and the road the shop terraces face have painted kerbs
 * and no verge, their shops' five-foot ways behind the footway. Zebras where the rail corridor's path crosses the two
 * roads, by the market, at the trailheads and in front of the north shop row.
 */
export const BUKIT_TIMAH_KERBED = gridStreets({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z }, {
  default: { kerb: 'plain', verge: 'grass', footway: 'concrete' },
  ew40: { kerb: 'plain', verge: 'grass', footway: 'concrete', lanes: 4 },
  'ew-90': { kerb: 'painted', verge: 'grass', footway: 'concrete' },
  ns10: { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'ring-z+': { kerb: 'painted', verge: 'none', footway: 'concrete' },
}, [['ew40', 60, 40], ['ew-90', 60, -90], ['ns10', 10, -25], ['ew40', -175, 40], ['ring-z+', -60, 180]]);
export const BUKIT_TIMAH_BOUNDS = { minX: -255, maxX: 255, minZ: -210, maxZ: 210, groundHeight: BUKIT_TIMAH_KERBED.height };
/**
 * Storm canal, trapezoidal and deep. It runs only east of the town centre, so
 * the ridge is never cut by it, and is gapped at each street it meets.
 */
const CANAL = { nearZ: -56, farZ: -32 };
const CANAL_SPANS: readonly (readonly [number, number])[] = [[30, 118], [142, 215]];
/** The old rail alignment: a green strip, bridged where it meets the road. */
const CORRIDOR_X = 60;
export const BUKIT_TIMAH_MAP_ROADS = [
  ...EW_ROADS.map(z => ({ points: [{ x: -EDGE_X, z }, { x: EDGE_X, z }] })),
  ...NS_ROADS.map(x => ({ points: [{ x, z: -EDGE_Z }, { x, z: EDGE_Z }] })),
  { points: [{ x: -EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: -EDGE_Z }] },
];

/**
 * An authored, compressed interpretation of Bukit Timah: a forested ridge over
 * the western half, the old rail corridor crossing the road on a steel truss,
 * black-and-white bungalows on their piers, a market hall at the junction and
 * the storm canal behind. Compressed for play; see docs/WEST-DISTRICT-REVIEW.md for researched
 * corrections. Hindhede approach Street View is reviewed; railway facade uses URA photography.
 */
// Contours taper and change direction instead of forming four rectangular decks.
// Each band shares its exact edge with the next; the terrain mesh is the walking plane.
const HILL_ROWS = [
  { z:30, y:0, left:-201, right:-143 }, { z:20, y:4, left:-207, right:-148 },
  { z:0, y:12, left:-199, right:-146 }, { z:-10, y:12, left:-205, right:-154 },
  { z:-30, y:20, left:-197, right:-153 }, { z:-40, y:20, left:-191, right:-145 },
  { z:-60, y:28, left:-190, right:-156 }, { z:-70, y:28, left:-181, right:-156 },
];
const bandOutline = (a: typeof HILL_ROWS[number], b: typeof a) => [
  {x:a.left,z:a.z}, {x:a.right,z:a.z}, {x:b.right,z:b.z}, {x:b.left,z:b.z},
];
const BUKIT_TIMAH_HILL: VerticalPlace = {
  id:'bukit-timah-climb', name:'Bukit Timah winding ridge trails',
  note:'Irregular earth-backed contours, branching footpaths and open clearings. Compressed gameplay terrain, not surveyed topography.',
  floors: [2,4,6].map(i => {
    const a=HILL_ROWS[i],b=HILL_ROWS[i+1],left=Math.min(a.left,b.left),right=Math.max(a.right,b.right);
    return {id:`hill-contour-${a.y}`,x:(left+right)/2,z:(a.z+b.z)/2,y:a.y,width:right-left,depth:a.z-b.z,foundation:'solid',rails:false,color:i===6?'#9b9c71':'#7e9a5e',outline:bandOutline(a,b)};
  }),
  connections: [
    ...[-193,-157].map((x,i)=>({id:i?'east-trailhead':'west-trailhead',from:{x,y:0,z:31.6},to:{x,y:0,z:30},width:5,foundation:'solid' as const,rails:false,color:'#c2b599'})),
    {id:'broad-hill-foot',from:{x:-175,y:0,z:30},to:{x:-175,y:4,z:20},width:5,foundation:'solid',rails:false,color:'#779257',outline:bandOutline(HILL_ROWS[0],HILL_ROWS[1])},
    ...[1,3,5].map((i,n)=>{
      const a=HILL_ROWS[i],b=HILL_ROWS[i+1];
      return {id:`continuous-earth-slope-${n}`,from:{x:-175,y:a.y,z:a.z},to:{x:-175,y:b.y,z:b.z},width:5,foundation:'solid' as const,rails:false,color:n%2?'#718e53':'#779257',outline:bandOutline(a,b)};
    }),
  ],
  fixtures:[
    ...trailBench(-175,-5,12),...trailBench(-174,-35,20),
    {x:-175,y:29.5,z:-65,width:5,height:3,depth:5,color:'#adaca2'},
    ...[[-200,23,2.8],[-149,26,1.6],[-199,-6,12],[-151,-2,12],[-191,-32,20],[-149,-39,20],[-183,-63,28]].map(([x,z,y])=>({x,z,y:y+5,width:.8,height:10,depth:.8,color:'#6f5740'})),
    ...[[-199,13,6.8],[-149,1,11.6],[-199,-16,14.4],[-151,-34,20],[-186,-53,25.2]].map(([x,z,y])=>({x,z,y:y+.6,width:2.7,height:1.6,depth:3,color:'#b3b2a8'})),
  ],
};

export function buildBukitTimahScene() {
  const kit = createSceneKit({ look: 'nature',
    background: '#c9dad6', fogNear: 280, fogFar: 880,
    sun: { x: -140, y: 200, z: -110 }, shadow: { extent: 260, far: 670 },
    hemisphere: { sky: '#f2f8f6', ground: '#6f7458', intensity: 1.76 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, tree, walker, stampRings, mat, geo } = kit;

  const asphalt = mat('#565c5a'), white = mat('#e9e7d8'), paving = mat('#bab5a6'), kerb = mat('#cdc7b7');
  const water = kit.water('#4d8490'), lawn = mat('#87a568'), grass = mat('#79935c');
  const concrete = mat('#a9a89d'), pale = mat('#efeade'), stone = mat('#b3b2a8'), dark = mat('#333f42');
  const glass = mat('#6d92a0', 0.24, 0.3), steel = roundMetalBars(mat('#9aa4a6', 0.3, 0.6)), wood = mat('#6f5740'), timber = mat('#3a2f26');
  const leaf = mat('#3d6b38'), fern = mat('#548245'), deep = mat('#2c5230'), moss = mat('#6b8f4c');
  const terra = mat('#a9604a'), rust = mat('#8f4a32'), orange = mat('#f0a044'), skin = mat('#b18c71'), teal = mat('#2f7b7b');
  const ballast = mat('#8b8880'), bands = ['#e8e2d4', '#cfd6cc', '#ded4bd'].map(color => mat(color));

  // The streets a kerb below the grass, which stops at their kerbs.
  const streets = kit.streetGrid({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z, asphalt, line: white, kerb,
    kerbed: { streets: BUKIT_TIMAH_KERBED, key: 'bukit-timah', land: [[-305, -255], [305, -255], [305, 255], [-305, 255]] } });
  streets.lay('base', grass, -305, -255, 305, 255);

  // Storm canal: sloped concrete flanks, a low-flow invert and a rail either
  // side. Segments stop at each street, and so does everything drawn on them.
  const midZ = (CANAL.nearZ + CANAL.farZ) / 2, depthZ = CANAL.farZ - CANAL.nearZ;
  for (const [fromX, toX] of CANAL_SPANS) {
    const width = toX - fromX, cx = (fromX + toX) / 2;
    box(cx, -0.06, midZ, width, 0.4, depthZ - 10, water);
    solid(cx, midZ, width, depthZ);
    for (const side of [-1, 1]) {
      const flank = box(cx, -0.8, midZ + side * (depthZ / 2 - 3), width, 4.4, 9, concrete);
      flank.rotation.x = side * 0.42;
      box(cx, 1.3, midZ + side * (depthZ / 2 + 0.6), width, 0.5, 1.2, stone);
      for (let x = fromX + 4; x < toX; x += 8) cylinder(x, 1.9, midZ + side * (depthZ / 2 + 0.6), 0.1, 1.2, steel);
    }
  }
  // The streets carry on over the canal at their own level, with a parapet at the back of each footway.
  for (const x of NS_ROADS) {
    if (!CANAL_SPANS.some(([from, to]) => x > from - 26 && x < to + 26)) continue;
    for (const side of [-1, 1]) { box(x + side * 11.6, 1.3, midZ, 1.2, 2, depthZ + 14, stone); solid(x + side * 11.6, midZ, 1.2, depthZ + 14); }
  }

  /** Forested ridge: terraces stepping up under dense canopy, to a marker. */
  function ridge() {
    // Staggered canopy and rock outcrops frame alternating views up the climb.
    for (const [x,z,y] of [[-200,23,2.8],[-149,26,1.6],[-199,-6,12],[-151,-2,12],[-191,-32,20],[-149,-39,20],[-183,-63,28]]) {
      cylinder(x,y+5,z,.5,10,wood);
      registerFoliageDrift(blob(x,y+11,z,5,3,5,leaf), y);
    }
    // Two meandering paths cross broad traversable slopes; their edges are not fences.
    const trails=[[-193,-191,-187,-191,-184,-182,-180,-175],[-157,-160,-159,-164,-162,-155,-163,-169]];
    for(const xs of trails) for(let i=0;i<HILL_ROWS.length-1;i++) {
      const a=HILL_ROWS[i],b=HILL_ROWS[i+1],ax=xs[i],bx=xs[i+1],half=1.65;
      const g=geo(new THREE.BufferGeometry());
      g.setAttribute('position',new THREE.Float32BufferAttribute([
        ax-half,a.y+.045,a.z, ax+half,a.y+.045,a.z,
        bx+half,b.y+.045,b.z, bx-half,b.y+.045,b.z,
      ],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
      const trail=new THREE.Mesh(g,paving);trail.receiveShadow=true;scene.add(trail);
    }
    for(const [x,z,y] of [[-199,13,6.8],[-149,1,11.6],[-199,-16,14.4],[-151,-34,20],[-186,-53,25.2]]) {
      blob(x,y+.8,z,2.2,1.4,2.5,stone);
    }
    const marker = new THREE.Mesh(geo(new THREE.ConeGeometry(1.8, 4.4, 4)), pale);
    marker.position.set(-175,34.6,-65);marker.castShadow=true;scene.add(marker);
    sign('SUMMIT / RIDGE TRAILS', -175, 5.8, 32, 19, 1.5, '#2f5140');
    sign('BUKIT TIMAH SUMMIT', -175, 36, -53, 26, 2.2, '#2f5140');
  }

  /** Rail corridor: ballast, sleepers and rails, under a keeping of tall grass. */
  function corridor(x: number) {
    // The corridor and its path stop at the kerbs of the roads they cross, which have zebras for the path.
    streets.lay('corridor', lawn, x - 11, -200, x + 11, 200, 0);
    streets.lay('corridor-path', paving, x - 4, -200, x + 4, 200, .012);
    // Rails survive at the heritage node; the rest is a green walking corridor.
    box(x, 0.48, 130, 16, 0.04, 70, ballast);
    for (let z = 97; z <= 163; z += 4) box(x, 0.5, z, 12, 0.2, 1.6, timber);
    for (const dx of [-3.4, 3.4]) box(x + dx, 0.68, 130, 0.5, 0.26, 70, steel);
    for (let z = -190; z <= 190; z += 7) for (const dx of [-10, 10]) {
      if (Math.abs(z - 40) < 22) continue;
      for (let r = 0; r < 3; r++) leafShape(blob(x + dx + r * 0.7, 1.1, z, 0.6, 2.2, 0.5, moss));
    }
    for (let z = -170; z <= 170; z += 34) { if (Math.abs(z - 40) < 26) continue; box(x + 13, 1.4, z, 1, 2.8, 0.6, rust); solid(x + 13, z, 1.2, 1.2); }
  }

  /** Through-truss bridge: abutments either side of the road, web overhead. */
  function trussBridge(x: number, z: number) {
    const bridgeSteel = mat('#263431');
    // July 2024 public-road preview shows a dark open truss, not solid side panels.
    for (const side of [-1, 1]) {
      box(x, 3.4, z + side * 12, 24, 6.8, 8, stone, scene, true); solid(x, z + side * 12, 24, 8);
      for (let dx = -9; dx <= 9; dx += 6) box(x + dx, 3.4, z + side * 16.2, 4.4, 5.4, 0.5, concrete);
    }
    box(x, 7.4, z, 13, 0.7, 26, timber, scene, true);
    for (const dx of [-6, 6]) {
      box(x + dx, 9, z, 0.5, 0.45, 26, bridgeSteel);
      box(x + dx, 13.4, z, 0.5, 0.5, 26, bridgeSteel);
      // Warren web: alternating diagonals between the top and bottom chords.
      for (let n = 0; n < 8; n++) {
        const z0 = z - 13 + n * 3.25, z1 = z0 + 3.25;
        beam(new THREE.Vector3(x + dx, 9.6, n % 2 ? z0 : z1), new THREE.Vector3(x + dx, 13, n % 2 ? z1 : z0), 0.16, bridgeSteel);
        cylinder(x + dx, 11.4, z0, 0.14, 4, bridgeSteel);
      }
    }
    for (let dz = -12; dz <= 12; dz += 4) box(x, 13.9, z + dz, 12.6, 0.4, 0.4, bridgeSteel);
    sign('RAIL CORRIDOR', x, 16, z - 15, 20, 2, '#4a5a3a');
  }

  /** Conserved red-brick station beside its retained track and low platform.
   * URA's 2022 restoration photographs establish the tiled roof, pale banding,
   * sign and token poles. This is a compressed heritage node, not surveyed scale.
   */
  function railwayStation() {
    const x = 98, z = 130;
    // Public apron/waiting surfaces belong to STATION_ACCESS; no duplicate slab.
    for (const dz of [-15,15]) box(x+1,0.25,z+dz,20,0.5,18,stone);
    // Photo review: an open waiting shelter separates the pale service room
    // and brick station-master's room. It is not a solid brick hall.
    box(x, 3.2, z - 12, 18, 6, 12, pale, scene, true); solid(x, z - 12, 18, 12);
    box(x, 3.2, z + 12, 18, 6, 12, rust, scene, true); solid(x, z + 12, 18, 12);
    for (const dz of [-17, -7, 7, 17]) {
      box(x - 9.3, 3.2, z + dz, 0.8, 6, 0.8, pale);
      solid(x - 9.3, z + dz, 0.8, 0.8);
    }
    // Low brick wall at the back of the open shelter.
    box(x + 8.5, 1.2, z, 0.7, 2, 12, rust); solid(x + 8.5, z, 0.7, 12);
    for (const side of [-1, 1]) {
      const roof = box(x + side * 5.4, 7.6, z, 12, 0.5, 44, terra, scene, true);
      roof.rotation.z = -side * 0.36;
    }
    box(x, 9.5, z, 0.7, 0.5, 44, terra);
    for (const dz of [9, 15]) box(x - 9.2, 3.1, z + dz, 0.3, 4.6, 2.2, timber);
    box(x - 9.2, 2.8, z - 12, 0.3, 4.8, 5, dark);
    for (const y of [1.3, 5.6]) box(x - 9.4, y, z + 12, 0.35, 0.3, 12, pale);
    const stationSign = sign('BUKIT TIMAH', x - 9.8, 5.3, z - 12, 9, 1.2, '#f1edda', '#252d2d');
    if (stationSign) stationSign.rotation.y = -Math.PI / 2;
    for (const dz of [-5, 4]) cylinder(78, 3.8, z + dz, 0.1, 7.6, pale);
    // The conserved track and station node stay at the existing street datum.
  }

  /** Black-and-white bungalow: raised on piers, deep verandah, hipped roof. */
  function bungalow(x: number, z: number, facing: 1 | -1 = 1) {
    for (const dx of [-11, 0, 11]) for (const dz of [-8, 8]) { box(x + dx, 1.1, z + dz, 1.6, 2.2, 1.6, stone); solid(x + dx, z + dz, 2, 2); }
    box(x, 2.4, z, 26, 0.6, 20, pale); solid(x, z, 26, 20);
    box(x, 5.4, z, 22, 5.4, 16, pale, scene, true);
    // Exposed timbers on the render, the district's read at a glance.
    for (const dx of [-10.6, 10.6]) box(x + dx, 5.4, z, 0.5, 5.6, 16.4, timber);
    for (const dz of [-8.2, 8.2]) box(x, 5.4, z + dz, 22.4, 0.5, 0.5, timber);
    for (let dx = -8; dx <= 8; dx += 5.3) { box(x + dx, 5.4, z + facing * 8.2, 0.45, 5.4, 0.45, timber); box(x + dx, 4.4, z + facing * 8.3, 3.4, 2.6, 0.3, glass); }
    box(x, 8.4, z, 23, 0.5, 17, timber);
    // Verandah: posts and balustrade under the overhang, then the hipped roof.
    box(x, 7.4, z + facing * 12, 24, 0.5, 8, pale, scene, true);
    for (const dx of [-10, -3.4, 3.4, 10]) { cylinder(x + dx, 4.9, z + facing * 15, 0.3, 5, pale); solid(x + dx, z + facing * 15, 0.8, 0.8); }
    for (const dx of [-10, -3.4, 3.4, 10]) box(x + dx, 3.4, z + facing * 15, 0.4, 1.4, 0.4, timber);
    box(x, 3.6, z + facing * 15.4, 24, 1.1, 0.3, pale);
    for (let s = 0; s < 4; s++) box(x, 1.2 + s * 0.35, z + facing * (18 + s * 0.9), 7, 0.35, 1, stone);
    for (const side of [-1, 1]) { const pitch = box(x, 10.4, z + side * 5, 24, 0.6, 12, terra, scene, true); pitch.rotation.x = side * 0.46; }
    for (const side of [-1, 1]) { const hip = box(x + side * 10, 10.4, z, 8, 0.6, 18, terra, scene, true); hip.rotation.z = side * 0.5; }
    box(x, 13, z, 9, 0.7, 2.4, terra);
    cylinder(x - 7, 14.4, z - 3, 0.9, 3.4, rust);
  }

  /** Market hall with a raised clerestory over its aisles. */
  function marketHall(x: number, z: number) {
    box(x, 0.2, z, 78, 0.4, 58, paving);
    box(x, 4.6, z, 64, 9.2, 46, bands[0], scene, true); solid(x, z, 64, 46);
    for (const side of [-1, 1]) { const roof = box(x, 10.6, z + side * 12, 68, 0.5, 28, terra, scene, true); roof.rotation.x = side * 0.2; }
    box(x, 13.4, z, 40, 4.4, 14, bands[1]);
    for (let dx = -17; dx < 19; dx += 5) box(x + dx, 13.4, z, 3.4, 3, 15, glass);
    for (const side of [-1, 1]) { const clere = box(x, 16.2, z + side * 7, 42, 0.4, 16, terra, scene, true); clere.rotation.x = side * 0.28; }
    for (const side of [-1, 1]) for (let dx = -28; dx < 30; dx += 7.5) {
      box(x + dx, 3.2, z + side * 23.2, 5.4, 5.8, 0.5, dark);
      box(x + dx, 6.8, z + side * 23.6, 6, 1.2, 0.9, [teal, rust, orange][Math.abs(Math.round(dx / 7.5)) % 3]);
    }
    for (const dz of [-12, 4]) for (let dx = -20; dx < 22; dx += 13) { box(x + dx, 0.85, z + dz, 4.4, 0.16, 4.4, stone); cylinder(x + dx, 0.45, z + dz, 0.34, 0.9, dark); solid(x + dx, z + dz, 4.6, 4.6); }
    sign('BEAUTY WORLD MARKET', x, 8.6, z - 25.4, 30, 2.3, '#8f4a32');
  }

  /** Low shop terrace along the main road, with a covered five-foot way. */
  function shopRow(startX: number, z: number, count: number, facing: 1 | -1, width = 14) {
    for (let i = 0; i < count; i++) {
      const x = startX + i * width, front = z + facing * 7;
      box(x, 5, z, width - 0.4, 10, 14, bands[i % bands.length], scene, true); solid(x, z, width, 14);
      box(x, 10.4, z, width, 0.8, 15, pale);
      for (const dx of [-3.2, 3.2]) { box(x + dx, 7.4, front + facing * 0.14, 2.4, 3.2, 0.24, glass); box(x + dx, 9.4, front + facing * 0.3, 2.8, 0.4, 0.4, timber); }
      box(x, 2.2, front + facing * 0.16, 3.6, 4.4, 0.22, wood);
      box(x, 4.6, front + facing * 2.2, width, 0.4, 4.6, pale, scene, true);
      for (const dx of [-width / 2 + 1.5, width / 2 - 1.5]) { cylinder(x + dx, 2.3, front + facing * 4, 0.3, 4.6, pale); solid(x + dx, front + facing * 4, 0.8, 0.8); }
      box(x, 0.26, front + facing * 2.3, width, 0.3, 4.8, paving);
    }
  }

  ridge();
  corridor(CORRIDOR_X);
  railwayStation();
  trussBridge(CORRIDOR_X, 40);
  marketHall(-55, -25);
  bungalow(-88, 85); bungalow(-52, 85); bungalow(-16, 85, -1);
  shopRow(146, -25, 5, 1);
  shopRow(-88, 150, 5, 1); shopRow(24, 150, 2, 1); shopRow(146, 150, 4, 1);

  // Reserve floor west of the ridge, and the corridor's flanking scrub.
  for (let x = -222; x <= -152; x += 10) for (let z = -158; z <= -104; z += 10) {
    if ((Math.round(x) + Math.round(z)) % 3 === 0) continue;
    // July 2024 Hindhede approach: tall forked trees and overlapping crowns.
    const height = 15 + Math.abs(Math.round(x + z)) % 6;
    cylinder(x, height / 2, z, 0.45, height, wood); solid(x, z, 0.9, 0.9);
    for (const side of [-1, 1]) {
      beam(new THREE.Vector3(x, height * 0.5, z), new THREE.Vector3(x + side * 4, height, z + side * 2), 0.24, wood);
      registerFoliageDrift(blob(x + side * 4, height + 1.7, z + side * 2, 6.4, 3.8, 6.4, side < 0 ? fern : deep), 0);
    }
  }
  sign('NATURE RESERVE', -187, 7.4, -96, 26, 2.3, '#2f5140');

  // East field carries the range; planting stays on its margins.
  box(175, 0.18, 85, 64, 0.35, 56, lawn);
  for (const z of [62, 106]) { tree(148, z, 9, wood, leaf); tree(202, z - 4, 8, wood, fern); }
  for (const z of [68, 100]) { kit.standOn(box(204, 0.85, z, 3.4, 0.22, 1.2, wood)); }
  for (const x of [-EDGE_X - 16, EDGE_X + 16]) for (let z = -150; z <= 150; z += 26) tree(x, z, 8, wood, fern);
  for (let x = -200; x <= 200; x += 30) { if (Math.abs(x - CORRIDOR_X) < 18) continue; tree(x, -EDGE_Z - 16, 8, wood, leaf); tree(x, EDGE_Z + 16, 8, wood, leaf); }

  const pedestrians = ['#e9e7d8', '#6d92a0', '#8f4a32', '#548245'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(CORRIDOR_X, -40 + index * 20, shirt, skin, dark), walker(-90 + index * 20, 14, shirt, skin, dark)]);
  const car = kit.car(mat('#7e9488'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(BUKIT_TIMAH_STAMPS, orange);
  // Trees in the grass verges, bollards at the zebras.
  streets.furnish({ clear: gridKeepClear('bukit-timah', [BUKIT_TIMAH_SPAWN, ...BUKIT_TIMAH_STAMPS]), tree: (x, z, species) => tree(x, z, [9, 11, 8][species], wood, [leaf, deep, fern][species]) });
  scene.userData.districtFeatures = ['terraced-forest-ridge', 'trig-marker-summit', 'green-corridor-retained-heritage-track', 'red-brick-railway-station', 'warren-truss-web', 'timber-banded-render', 'bungalow-pier-undercroft', 'deep-verandah-posts', 'clerestory-market-roof', 'trapezoidal-storm-canal', 'canal-street-bridges'];
  scene.userData.referenceFeatures = ['hindhede-2024-tall-forked-entrance-canopy', 'bukit-timah-road-2024-dark-open-rail-truss'];
  scene.userData.groundDesign = { type:'reserve-hill-foot-and-level-heritage-apron', surveyed:false,
    sources:['docs/BUKIT-TIMAH-THOMSON-GROUND-DESIGN.md'] };

  // Levolution (docs/LEVOLUTION.md): A rain tree at the edge of the open middle of the arena: it comes down south across that long east-west sightline.
  stageTree(kit, 'corridor-tree', 90, 56, 0, 14);
  return withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -110 + ((time * 1.2 + index * 19) % 120); person.rotation.y = -Math.PI / 2; }
        else { person.position.z = -60 + ((time * 1.1 + index * 23) % 150); person.rotation.y = Math.PI; }
        // Down on the road where the walk crosses it.
        person.position.y = BUKIT_TIMAH_KERBED.height(person.position.x, person.position.z);
      });
    },
  }), [BUKIT_TIMAH_HILL, BUKIT_TIMAH_STATION_ACCESS]);
}
