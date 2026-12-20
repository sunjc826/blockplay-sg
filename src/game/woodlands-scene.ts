import { roundMetalBars } from './metal-bar';
import { RAIL_ROUTES } from './rail-routes';
import { addRailTerminals } from './rail-stations';
import { registerFoliageDrift } from './ambient-drift';
import { WOODLANDS_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalRoutes } from './vertical-routes';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy } from './stage-props';
import { gridStreets } from './kerbed-streets';
import { gridKeepClear } from './grid-street-clearance';

// On the causeway approach, facing the checkpoint and the far shore.
export const WOODLANDS_SPAWN = { x: 0, z: -110, yaw: 0 };
export { WOODLANDS_STAMPS } from '../data/region-stamps.ts';

const EW_ROADS = [-60, 40], NS_ROADS = [-130, 40];
const EDGE_X = 235, EDGE_Z = 130;
/**
 * The strait runs the width of the district and is crossed in exactly two
 * places: the causeway, which is a road, and the jetty, which is not. Both are
 * gaps in the water rather than decks laid over it.
 */
const STRAIT = { nearZ: -200, farZ: -145 };
const STRAIT_SPANS: readonly (readonly [number, number])[] = [[-215, -20], [20, 106], [134, 215]];
const CAUSEWAY = { x: 0, fromZ: -130, toZ: -200 }, JETTY_X = 120;
/** The causeway's road runs on through the checkpoint's lanes to the town's first cross street. */
const CHECKPOINT_ROAD = { x: CAUSEWAY.x, fromZ: CAUSEWAY.toZ, toZ: EW_ROADS[0] - .5, width: 10 };
/**
 * The roads at street level (docs/STREET-LEVEL.md). The town centre road past Causeway Point and the civic square
 * has granite paving and no verge; the road between the mall and the precincts is a narrow two-lane road with painted
 * kerbs, the car park's decks reaching over its footway; the road along the strait is plain, with a narrow footway at
 * the sea wall; the park road, the estate roads and the outer roads have grass verges and concrete. The causeway is a
 * two-lane road with its footways on the embankment, running through the checkpoint's lanes, the booths on the islands
 * beside them. Zebras from the mall to the civic square, between the precincts, by the car park, from the jetty and in
 * the waterfront park.
 */
export const WOODLANDS_KERBED = gridStreets({ ew: EW_ROADS, ns: [...NS_ROADS, CHECKPOINT_ROAD.x], edgeX: EDGE_X, edgeZ: EDGE_Z }, {
  default: { kerb: 'plain', verge: 'grass', footway: 'concrete' },
  ew40: { kerb: 'plain', verge: 'none', footway: 'pavers' },
  ns40: { kerb: 'painted', verge: 'none', footway: 'concrete', width: 10 },
  'ring-z-': { kerb: 'plain', verge: 'none', footway: 'concrete', footwayWidth: 1.6 },
  'ring-z+': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  [`ns${CHECKPOINT_ROAD.x}`]: { kerb: 'plain', verge: 'none', footway: 'concrete', width: CHECKPOINT_ROAD.width, span: [CHECKPOINT_ROAD.fromZ, CHECKPOINT_ROAD.toZ] },
}, [['ew40', -45, 40], ['ew40', 100, 40], ['ns40', 40, 12], ['ring-z-', JETTY_X, -130], ['ew-60', -100, -60]]);
export const WOODLANDS_BOUNDS = { minX: -260, maxX: 260, minZ: -225, maxZ: 170, groundHeight: WOODLANDS_KERBED.height };
export const WOODLANDS_MAP_ROADS = [
  ...EW_ROADS.map(z => ({ points: [{ x: -EDGE_X, z }, { x: EDGE_X, z }] })),
  ...NS_ROADS.map(x => ({ points: [{ x, z: -EDGE_Z }, { x, z: EDGE_Z }] })),
  { points: [{ x: CHECKPOINT_ROAD.x, z: CHECKPOINT_ROAD.toZ }, { x: CHECKPOINT_ROAD.x, z: CHECKPOINT_ROAD.fromZ }] },
  { points: [{ x: -EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: -EDGE_Z }] },
];

/**
 * An authored, compressed interpretation of Woodlands: the causeway and its
 * checkpoint running north across the strait, a waterfront park and jetty, a
 * mall and civic square, and the precincts and linkways behind them. Invented
 * for play; researched changes are logged in docs/NORTH-EAST-REVIEW.md.
 */
export function buildWoodlandsScene() {
  const kit = createSceneKit({ look: 'heartland',
    background: '#cbdae1', fogNear: 300, fogFar: 940,
    sun: { x: 140, y: 210, z: 120 }, shadow: { extent: 270, far: 700 },
    hemisphere: { sky: '#f3f9fb', ground: '#767a66', intensity: 1.84 },
  });
  const { scene, box, cylinder, blob, solid, sign, tree, walker, stampRings, mat } = kit;

  const asphalt = mat('#575d60'), white = mat('#eae8da'), paving = mat('#bcb7aa'), kerb = mat('#cfc9bb');
  const water = kit.water('#46849c'), lawn = mat('#8aa66c'), grass = mat('#7c9560');
  const concrete = mat('#adaca2'), pale = mat('#e5dfd1'), stone = mat('#b5b4ab'), dark = mat('#36434a');
  const glass = mat('#6f95a6', 0.22, 0.32), steel = roundMetalBars(mat('#b0b8bb', 0.28, 0.55)), wood = mat('#7b6148');
  const leaf = mat('#44703d'), fern = mat('#5b8a4c'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const teal = mat('#2f6b78'), rust = mat('#a8563a'), navy = mat('#2b4a6b'), safety = mat('#d8a02a');
  const ballast = mat('#8d8a80');
  const panels = ['#dcc98f', '#8fb6ae', '#c9a2a8', '#9db2c6', '#cfd3b6'].map(color => mat(color));

  // The streets a kerb below the grass, which stops at their kerbs; the causeway's road is one of them, its
  // embankment paved out to the parapets.
  const streets = kit.streetGrid({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z, asphalt, line: white, kerb,
    kerbed: { streets: WOODLANDS_KERBED, key: 'woodlands', land: [[-310, -250], [310, -250], [310, 230], [-310, 230]] } });
  streets.lay('base', grass, -310, -250, 310, 230);
  {
    const mid = (CAUSEWAY.fromZ + CAUSEWAY.toZ) / 2, run = Math.abs(CAUSEWAY.toZ - CAUSEWAY.fromZ);
    for (const side of [-1, 1]) streets.lay(`causeway-${side}`, concrete, CAUSEWAY.x + Math.min(side * 5, side * 16), CAUSEWAY.toZ, CAUSEWAY.x + Math.max(side * 5, side * 16), CAUSEWAY.fromZ - 9.6, .012);
    for (const side of [-1, 1]) {
      box(CAUSEWAY.x + side * 16, 0.7, mid, 1.6, 1.6, run, stone); solid(CAUSEWAY.x + side * 16, mid, 1.6, run);
      for (let z = CAUSEWAY.fromZ; z >= CAUSEWAY.toZ; z -= 10) cylinder(CAUSEWAY.x + side * 16, 1.4, z, 0.2, 1.6, stone);
    }
    // Rail alongside the road, on the embankment's western shoulder.
    // The shoulder and the track stop at the shore road's footway, where the route's buffers are (rail-routes).
    const railRoute = RAIL_ROUTES.woodlands, trackEnd = railRoute.max, railMid = (railRoute.min + trackEnd) / 2, railLength = trackEnd - railRoute.min;
    scene.userData.railRoute = railRoute;
    // A continuous raised railway shoulder connects both authored shuttle stops.
    box(railRoute.cross, -.1, railMid, 11, .5, railLength, stone);
    box(railRoute.cross, .4, railMid, 11, .5, railLength, ballast);
    for (let z = railRoute.min; z <= trackEnd; z += 4) box(railRoute.cross, .75, z, 9, .24, 1.4, wood);
    for (const dx of [-3, 3]) box(railRoute.cross + dx, .95, railMid, .5, .3, railLength, steel);
    addRailTerminals({ box, sign }, railRoute, { platform: pale, roof: steel, warning: white, dark }, ['FAR SHORE', 'CHECKPOINT']);
    for (let z = CAUSEWAY.fromZ - 14; z >= CAUSEWAY.toZ; z -= 26) { cylinder(CAUSEWAY.x + 18, 5, z, 0.18, 10, dark); box(CAUSEWAY.x + 15.4, 9.6, z, 5.4, 0.3, 0.8, pale); solid(CAUSEWAY.x + 18, z, 0.5, 0.5); }
  }

  // Strait: one pool per span.
  const midZ = (STRAIT.nearZ + STRAIT.farZ) / 2, depthZ = STRAIT.farZ - STRAIT.nearZ;
  for (const [fromX, toX] of STRAIT_SPANS) {
    const width = toX - fromX, cx = (fromX + toX) / 2;
    box(cx, -0.06, midZ, width, 0.4, depthZ, water);
    solid(cx, midZ, width, depthZ);
    box(cx, 0.5, STRAIT.farZ + 2.6, width, 1.2, 5, stone);
  }
  // Continue the far shore beneath the remote terminus, beyond infantry bounds.
  box(0, -.6, -310, 620, 1, 180, grass);
  box(18, .1, -325, 60, .4, 100, paving);
  box(18, 3, -350, 28, 6, 18, pale, scene, true);
  box(18, 6.3, -350, 31, .6, 21, teal);
  box(18, 3.5, -340.8, 22, 2, .2, glass);
  sign('SHUTTLE TERMINAL', 18, 5.2, -340.6, 22, 1.1);
  // Keep the background skyline clear of the actual railway corridor.
  for (let x = -210; x <= 210; x += 26) {
    if (Math.abs(x - RAIL_ROUTES.woodlands.cross) < 17) continue;
    const h = 14 + (Math.abs(Math.round(x)) % 5) * 6;
    box(x, h / 2, -214, 18, h, 20, panels[Math.abs(Math.round(x / 26)) % panels.length], scene, true);
    if (x !== 76 && x !== 180) solid(x, -214, 18, 20); // the jetty sector's anchors at (68, -206) and (172, -206) stand in those two towers' corners
    for (let y = 5; y < h; y += 4) box(x, y, -203.6, 15, 2.4, 0.5, glass);
  }
  for (let x = -200; x <= 200; x += 40) { cylinder(x, 16, -224, 1, 32, steel); box(x, 33, -224, 7, 1.4, 1.4, steel); solid(x, -224, 2, 2); }

  /** Checkpoint: booth rows either side of the open lanes, under a long canopy. */
  function checkpointComplex(z: number) {
    // Its paving stops at the causeway road's kerbs and the cross street's; the buildings and posts stand behind its
    // footway, and the booths on the islands beside the two lanes.
    streets.lay('checkpoint', paving, -30, z - 28, 30, z + 28, .012);
    for (const dx of [-7, 7]) for (const dz of [-14, 0, 14]) {
      box(dx, 1.8, z + dz, 4, 3.6, 8, pale, scene, true); solid(dx, z + dz, 4, 8);
      box(dx + (dx > 0 ? 2.1 : -2.1), 2.2, z + dz, 0.4, 1.6, 3.4, glass);
      box(dx, 3.9, z + dz, 4.6, 0.5, 8.6, teal);
    }
    for (const dx of [-24, 24]) { box(dx, 4, z - 2, 7, 8, 36, pale, scene, true); solid(dx, z - 2, 7, 36); }
    box(0, 9.4, z, 62, 0.8, 58, steel, scene, true);
    for (const dx of [-21, 21]) for (const dz of [-20, 0, 17]) { cylinder(dx, 4.7, z + dz, 0.6, 9.4, steel); solid(dx, z + dz, 1.3, 1.3); }
    for (const dz of [-26, 26]) { box(0, 11.4, z + dz, 60, 2.4, 1, navy); for (let dx = -20; dx <= 20; dx += 10) box(dx, 11.4, z + dz - 0.7, 6, 1.4, 0.4, white); }
    for (const dx of [-14, 0, 14]) box(dx, 6.4, z - 28, 7, 2.6, 0.5, safety);
    sign('WOODLANDS CHECKPOINT', 0, 13.4, z - 30, 40, 2.6, '#1f3f5e');
  }
  // The checkpoint belongs on the Singapore shore, not on the water span.
  checkpointComplex(-90);

  /** Waterfront jetty on piles, out through the gap left for it. */
  function jetty(x: number) {
    box(x, -0.15, -168, 16, 0.3, 58, concrete);
    for (let z = -140; z >= -196; z -= 4) {
      box(x, 0.02, z, 15.6, 0.06, 1.8, paving);
      for (const dx of [-7, 7]) { cylinder(x + dx, 0.15, z, 0.3, 1.1, wood); if (z % 16 > -4 && z % 16 <= 0) { cylinder(x + dx, 1.6, z, 0.18, 2.8, wood); solid(x + dx, z, 0.6, 0.6); } }
    }
    for (const dx of [-6.6, 6.6]) box(x + dx, 1.7, -168, 0.14, 0.9, 58, steel);
    for (const z of [-150, -186]) for (const dx of [-4, 4]) { cylinder(x + dx, 3.4, z, 0.16, 6.8, dark); box(x + dx, 6.6, z, 0.9, 0.35, 0.9, pale); solid(x + dx, z, 0.5, 0.5); }
    box(x, -0.15, -194, 20, 0.3, 8, concrete);
    sign('WOODLANDS WATERFRONT', x, 4.4, -138, 26, 2.2, '#2f6b78');
  }
  jetty(JETTY_X);

  /** Precinct: point blocks on void decks, an MSCP and the linkways between. */
  function precinct(x: number, z: number, blocks = 4) {
    for (const [dx, dz, h] of ([[-34, -16, 40], [22, -20, 46], [-10, 22, 36], [38, 18, 42]] as const).slice(0, blocks)) {
      for (const cx of [-9, 0, 9]) for (const cz of [-7, 7]) { box(x + dx + cx, 3, z + dz + cz, 2.2, 6, 2.2, concrete); solid(x + dx + cx, z + dz + cz, 2.6, 2.6); }
      box(x + dx, 6.4, z + dz, 26, 0.8, 20, concrete);
      box(x + dx, h / 2 + 7, z + dz, 22, h, 16, pale, scene, true); solid(x + dx, z + dz, 22, 16);
      for (let y = 9; y < h + 6; y += 3.2) {
        const band = panels[(Math.round(y / 3.2) + Math.abs(dx)) % panels.length];
        for (const side of [-1, 1]) {
          box(x + dx, y, z + dz + side * 8.3, 20, 2.2, 0.5, band);
          for (let ddx = -8; ddx < 10; ddx += 5) box(x + dx + ddx, y, z + dz + side * 8.6, 3, 1.5, 0.4, glass);
        }
      }
      box(x + dx, h + 8, z + dz, 25, 1.4, 19, stone);
      box(x + dx, h + 10, z + dz, 6, 2.6, 6, steel);
    }
  }
  /**
   * Multi-storey car park, placed on its own rather than hung off the precinct:
   * the blocks sit where the towers fit, and this needs its own clear ground.
   */
  function carPark(x: number, z: number) {
    // Open decks and circulation are authored below. Keep recognisable parking
    // markings and peripheral columns, without a sealed collision box.
    for (const dx of [-21, 21]) for (const dz of [-15,15]) {
      box(x+dx,6,z+dz,1.2,12,1.2,concrete); solid(x+dx,z+dz,1.2,1.2);
    }
    for (const y of [4,8,12]) for (let dx=-14;dx<=14;dx+=7) box(x+dx,y+.025,z-13, .12,.04,6,white);
  }
  /** Covered linkway: the roofed path that ties the blocks together. */
  function linkway(fromX: number, toX: number, z: number) {
    box((fromX + toX) / 2, 3.2, z, toX - fromX, 0.3, 5, pale, scene, true);
    for (let x = fromX + 3; x < toX; x += 8) for (const dz of [-2, 2]) { cylinder(x, 1.6, z + dz, 0.2, 3.2, pale); solid(x, z + dz, 0.55, 0.55); }
    for (let x = fromX + 4; x < toX; x += 16) box(x, 3.5, z, 3.4, 0.2, 5.4, teal);
  }

  /** Mall over the interchange, with a civic block and square beside it. */
  function mallCivic(x: number, z: number) {
    box(x, 15, z, 96, 30, 72, concrete, scene, true); solid(x, z, 96, 72);
    for (let y = 5; y < 30; y += 5.4) {
      for (let dx = -44; dx < 46; dx += 7) for (const side of [-1, 1]) box(x + dx, y, z + side * 36.4, 5.6, 3.4, 0.6, glass);
      for (let dz = -30; dz < 32; dz += 7) for (const side of [-1, 1]) box(x + side * 48.4, y, z + dz, 0.6, 3.4, 5.6, glass);
    }
    // Seven retail levels and a broad aluminium-clad crown, not an office slab.
    for (let y = 4; y <= 30; y += 4.3) {
      for (const side of [-1, 1]) {
        box(x, y, z + side * 36.8, 97, 0.9, 1.1, pale);
        box(x + side * 48.7, y, z, 1.1, 0.9, 72, pale);
      }
    }
    for (const side of [-1, 1]) {
      box(x + side * 36, 23, z + 36.9, 20, 13, 0.7, mat('#b7aa9a'));
      for (let dx = -8; dx <= 8; dx += 2) box(x + side * 36 + dx, 23, z + 37.4, 0.45, 13, 0.3, steel);
    }
    box(x, 31.6, z, 100, 2.2, 76, steel);
    for (let dx = -36; dx < 38; dx += 12) box(x + dx, 34, z, 5.4, 3.4, 60, concrete);
    box(x, 8.4, z + 40, 44, 0.8, 14, steel, scene, true);
    // The canopy reaches over the footway; its posts stand at the back of it, clear of the road.
    for (const dx of [-18, 18]) { cylinder(x + dx, 4.2, z + 38, 0.6, 8.4, steel); solid(x + dx, z + 38, 1.3, 1.3); }
    // February 2022 arcade crop: silver panel joints above a stone-tiled
    // raised edge and stainless handrail. Kept at the existing solid frontage.
    box(x, 4.8, z + 36.8, 88, 8.4, 0.5, mat('#c0c4c4'));
    for (const y of [1, 3.8, 7, 9]) box(x, y, z + 37.1, 88, 0.12, 0.15, dark);
    for (let dx = -40; dx <= 40; dx += 10) {
      box(x + dx, 3.4, z + 37.2, 1.3, 6.8, 0.8, pale);
      if (Math.abs(dx) >= 20) box(x + dx + 4, 3.1, z + 37.1, 6.6, 4.6, 0.3, glass);
    }
    box(x, 0.4, z + 36.8, 88, 0.8, 0.7, stone);
    for (const dx of [-32, 32]) {
      box(x + dx, 1.6, z + 37.4, 19, 0.13, 0.13, steel);
      box(x + dx, 0.9, z + 37.4, 19, 0.1, 0.13, steel);
      for (const offset of [-9, 0, 9]) cylinder(x + dx + offset, 1, z + 37.4, 0.09, 1.8, steel);
    }
    sign('CAUSEWAY POINT', x, 11.6, z + 40.4, 32, 2.4, '#2f4a56');
    // Civic block sits in the band north of the mall rather than beside it:
    // alongside, it straddled the cross street.
    box(x, 7, z + 95, 40, 14, 44, pale, scene, true); solid(x, z + 95, 40, 44);
    for (let dz = -18; dz < 20; dz += 6) box(x - 19.6, 7, z + 95 + dz, 0.5, 9, 4.4, glass);
    for (const side of [-1, 1]) { const roof = box(x, 15, z + 95 + side * 11, 44, 0.6, 24, steel, scene, true); roof.rotation.x = side * 0.14; }
    box(x, 0.2, z + 69, 48, 0.4, 16, paving);
    for (const dx of [-16, -8, 0, 8, 16]) { cylinder(x + dx, 6, z + 67, 0.18, 12, steel); box(x + dx + 1.4, 10.4, z + 67, 2.6, 1.8, 0.14, rust); solid(x + dx, z + 67, 0.5, 0.5); }
    sign('CIVIC SQUARE', x, 10.4, z + 72.6, 24, 2.2, '#3a4a55');
  }

  /** Elevated line on piers, with a station box over the eastern approach. */
  function railStation(x: number, z: number) {
    for (let dz = -90; dz <= 90; dz += 30) { cylinder(x, 6, z + dz, 1.7, 12, concrete); solid(x, z + dz, 3.6, 3.6); }
    box(x, 12.8, z, 9, 1.6, 200, concrete);
    for (const side of [-1, 1]) box(x + side * 4.2, 14.3, z, 0.8, 1.6, 200, pale);
    box(x, 19, z, 28, 11, 54, pale, scene, true);
    for (let dz = -22; dz < 24; dz += 6) for (const side of [-1, 1]) box(x + side * 14.4, 19, z + dz, 0.5, 7, 4.4, glass);
    for (const side of [-1, 1]) { const roof = box(x, 25.4, z + side * 13, 32, 0.6, 28, steel, scene, true); roof.rotation.x = side * 0.15; }
    box(x - 12, 8, z - 32, 8, 16, 7, concrete); solid(x - 12, z - 32, 8, 7);
    sign('NS9  WOODLANDS', x, 15.4, z - 28, 22, 2.1, '#b8342c');
  }

  mallCivic(-45, -10);
  precinct(137, -10);
  // The west precinct has room for three blocks between the outer road and the park road.
  precinct(-182, 85, 3);
  carPark(68, -10);
  carPark(-182, -10);
  railStation(200, -10);
  linkway(-118, -98, 26);
  linkway(60, 140, 26);
  linkway(-200, -143, 28);

  // Waterfront park along the near shore, and the woods to the west.
  streets.lay('waterfront-park', lawn, -145, -118, 55, -93, 0);
  for (let x = -130; x <= 40; x += 24) {
    if ([...NS_ROADS, CHECKPOINT_ROAD.x].some(road => Math.abs(x - road) < 12)) continue;
    tree(x, -100, 9, wood, leaf);
    if (Math.round((x + 130) / 24) % 3 === 1) { kit.standOn(box(x, 0.85, -116, 3.4, 0.22, 1.2, wood)); }
  }
  for (let x = -214; x <= -150; x += 11) for (let z = -120; z <= -10; z += 11) {
    if ((Math.round(x) + Math.round(z)) % 3 === 0 || Math.abs(z + 60) < 18 || (z > -35 && x < -150)) continue;
    cylinder(x, 5, z, 0.42, 10, wood); solid(x, z, 0.9, 0.9);
    for (let layer = 0; layer < 2; layer++) registerFoliageDrift(blob(x + (layer ? 1.4 : -1.4), 9.4 + layer * 1.8, z, 4, 1.8, 4, layer ? fern : leaf), 0);
  }
  sign('ADMIRALTY PARK', -182, 6.4, 28, 28, 2.3, '#2f5140');

  // East park carries the range; a school field closes the south-east block.
  box(137, 0.18, 85.5, 130, 0.35, 65, lawn);
  for (const z of [62, 112]) { tree(80, z, 9, wood, leaf); tree(194, z - 6, 8, wood, fern); }
  for (const z of [70, 106]) { kit.standOn(box(190, 0.85, z, 3.4, 0.22, 1.2, wood)); }
  for (let x = -214; x <= 214; x += 32) tree(x, EDGE_Z + 18, 8, wood, leaf);
  for (const x of [-EDGE_X - 16, EDGE_X + 16]) for (let z = -100; z <= 110; z += 28) tree(x, z, 8, wood, fern);

  const pedestrians = ['#eae8da', '#6f95a6', '#a8563a', '#8fb6ae'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-60 + index * 22, -112, shirt, skin, dark), walker(JETTY_X, -150 - index * 9, shirt, skin, dark)]);
  const car = kit.car(mat('#7f9aa8'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(WOODLANDS_STAMPS, orange);
  // Trees in the grass verges, bollards at the zebras.
  streets.furnish({ clear: gridKeepClear('woodlands', [WOODLANDS_SPAWN, ...WOODLANDS_STAMPS]), tree: (x, z, species) => tree(x, z, [9, 8, 9][species], wood, [leaf, fern, leaf][species]) });
  scene.userData.districtFeatures = ['causeway-embankment', 'rail-alongside-road', 'checkpoint-booth-rows', 'overhead-lane-gantries', 'concrete-waterfront-jetty', 'seven-level-retail-bands', 'far-shore-read', 'point-block-void-decks', 'multi-storey-car-park-ramp', 'covered-linkways', 'civic-flag-row'];
  scene.userData.referenceFeatures = ['causeway-point-outdoor02-0:silver-clad-arcade-stone-edge-and-rail-only'];

  // Levolution (docs/LEVOLUTION.md): A shelter on the lawn north-west of the central crossing, clear of the practice range's line of fire.
  stageCanopy(kit, 'lawn-shelter', 112, 74, 12, 6);
  return withVerticalPlaces(withVerticalRoutes(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = -190 + ((time * 1.1 + index * 13) % 46); person.rotation.y = Math.PI; }
        else { person.position.x = -120 + ((time * 1.3 + index * 27) % 160); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [
    { id: 'jetty-raised-walk', name: 'Jetty raised walk', width: 5, color: '#bcb7aa', railColor: '#b0b8bb',
      points: [{ x: 120, z: -140, y: 0 }, { x: 120, z: -154, y: 2.8 }, { x: 120, z: -180, y: 2.8 }, { x: 120, z: -194, y: 0 }],
      note: 'A raised central route on the existing concrete jetty, with the broad lower deck retained alongside; game adaptation, not a real jetty survey.' },
  ]), [{
    id: 'woodlands-precinct-car-parks', name: 'Precinct multi-storey car parks',
    note: 'The two formerly sealed MSCPs become open parking floors with central ramp wells, two stairs and usable undercroft; dimensions are authored.',
    floors: [-182, 68].flatMap(x => [4, 8, 12].flatMap(y => [
      { id: `${x}-north-${y}`, x, z: -23, y, width: 46, depth: 8 },
      { id: `${x}-south-${y}`, x, z: 3, y, width: 46, depth: 8 },
      { id: `${x}-west-${y}`, x: x-19, z: -10, y, width: 8, depth: 18 },
      { id: `${x}-east-${y}`, x: x+19, z: -10, y, width: 8, depth: 18 },
    ])),
    connections: [-182, 68].flatMap(x => [
      // The east car park's west side stands over the town road's footway: it is entered from the south.
      ...(x === 68 ? [] : [{ id: `${x}-entry-west`, from: { x: x-35, z: -10, y: 0 }, to: { x: x-23, z: -10, y: 4 }, width: 5, stairs: true }]),
      { id: `${x}-entry-south`, from: { x, z: 21, y: 0 }, to: { x, z: 7, y: 4 }, width: 5, stairs: true },
      ...[4, 8].flatMap(y => [
        { id: `${x}-east-rise-${y}`, from: { x: x-15, z: -15, y }, to: { x: x+15, z: -15, y: y+4 }, width: 5, stairs: true },
        { id: `${x}-west-rise-${y}`, from: { x: x+15, z: -5, y }, to: { x: x-15, z: -5, y: y+4 }, width: 5, stairs: true },
      ]),
    ]),
    fixtures: [-182,68].flatMap(x => [4,8,12].flatMap(y => [-23,3].map(z => ({ x:x-9,z,y:y+.8,width:7,depth:3,height:1.6,color:'#607783' })))),
  }]);
}
