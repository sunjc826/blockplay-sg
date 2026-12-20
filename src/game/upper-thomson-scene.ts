import { leafShape } from './tree-wind';
import { roundMetalBars } from './metal-bar';
import { registerFoliageDrift } from './ambient-drift';
import { UPPER_THOMSON_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalRoutes } from './vertical-routes';
import { withVerticalPlaces } from './vertical-places';
import { buildUpperThomsonForestGround, upperThomsonGroundHeight } from './upper-thomson-ground';
import { THOMSON_FOREST_REST, THOMSON_PLAZA_ACCESS } from './bukit-thomson-rest-places';
import { stageTree } from './stage-props';
import { gridStreets } from './kerbed-streets';
import { gridKeepClear } from './grid-street-clearance';

// On the eating strip's five-foot way, looking west toward the reservoir.
export const UPPER_THOMSON_SPAWN = { x: -50, z: -12, yaw: Math.PI / 2 };
export { UPPER_THOMSON_STAMPS } from '../data/region-stamps.ts';

const EW_ROADS = [-140, 0, 140], NS_ROADS = [-120, 20, 150];
const EDGE_X = 235, EDGE_Z = 195;
/**
 * The roads at street level (docs/STREET-LEVEL.md), as a suburb's are. Upper Thomson Road, past the eating strip
 * and over the reservoir causeway, has four lanes, painted kerbs and a plain footway in front of the shops' parking;
 * the road past Thomson Plaza and the station has a clipped verge and granite paving; the food centre's road has
 * painted kerbs and its bus stop; the estate roads past the landed houses and the outer roads have grey kerbs and grass
 * verges, except along the reservoir. Zebras where the nature trail crosses, from the eating strip to the houses, from
 * the station to the plaza, between the shops and the mall, and at the bus stop.
 */
export const UPPER_THOMSON_KERBED = gridStreets({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z }, {
  default: { kerb: 'plain', verge: 'grass', footway: 'concrete' },
  ew0: { kerb: 'painted', verge: 'none', footway: 'concrete', lanes: 4 },
  ns20: { kerb: 'plain', verge: 'hedge', footway: 'pavers' },
  ns150: { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'ring-x-': { kerb: 'plain', verge: 'none', footway: 'concrete' },
}, [['ew0', -146, 0], ['ew0', -50, 0], ['ew0', 65, 0], ['ns20', 20, -70], ['ns150', 150, -40]]);
export const UPPER_THOMSON_BOUNDS = { minX: -260, maxX: 260, minZ: -220, maxZ: 220,
  groundHeight: (x: number, z: number) => upperThomsonGroundHeight(x, z) + UPPER_THOMSON_KERBED.height(x, z) };
/**
 * The reservoir is two pools, not one: the z = 0 road runs between them on a
 * causeway, so the water never cuts the district in half. Collision and
 * geometry read these same extents.
 */
const WATER = { minX: -215, maxX: -168, nearZ: -120, farZ: 120, gap: 14 };
const SHORE = -166.5, FOREST = { minX: -158, maxX: -132, step: 6.5 }, BRIDGE_X = -146;
export const UPPER_THOMSON_MAP_ROADS = [
  ...EW_ROADS.map(z => ({ points: [{ x: -EDGE_X, z }, { x: EDGE_X, z }] })),
  ...NS_ROADS.map(x => ({ points: [{ x, z: -EDGE_Z }, { x, z: EDGE_Z }] })),
  { points: [{ x: -EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: -EDGE_Z }] },
];

/**
 * An authored, compressed interpretation of the Upper Thomson stretch: a
 * low-rise eating strip and its five-foot ways, a neighbourhood mall under a
 * rooftop car park, terrace housing, and the reservoir edge behind it —
 * boardwalk, secondary forest and a forest trail. The reserve and shopping
 * belt remain compressed; source notes in docs/NORTH-CENTRAL-REVIEW.md.
 */
export function buildUpperThomsonScene() {
  const kit = createSceneKit({ look: 'nature',
    background: '#c7dae0', fogNear: 290, fogFar: 880,
    sun: { x: 150, y: 210, z: -120 }, shadow: { extent: 260, far: 660 },
    hemisphere: { sky: '#f3f9fb', ground: '#6f7360', intensity: 1.82 },
  });
  const { scene, box, cylinder, blob, solid, sign, tree, walker, stampRings, mat } = kit;

  const asphalt = mat('#575d5f'), white = mat('#e9e7d8'), paving = mat('#bab5a8'), kerb = mat('#cdc7b9');
  const water = kit.water('#4f8496'), grass = mat('#87a06c'), lawn = mat('#93ac74');
  const plaster = mat('#e6dfcd'), stone = mat('#b4b3aa'), concrete = mat('#a8a79d'), dark = mat('#36434a');
  const wood = mat('#7a6046'), plank = mat('#9a7a55'), zinc = mat('#9fa6a4', 0.34, 0.5), steel = roundMetalBars(mat('#adb5b8', 0.3, 0.55));
  const glass = mat('#6d90a0', 0.24, 0.3), leaf = mat('#3f6b3a'), fern = mat('#57854a'), deep = mat('#2f5a38');
  const orange = mat('#f0a044'), skin = mat('#b18c71'), tealSign = mat('#2f6b6b'), rust = mat('#a8563a');
  const shopColors = ['#e0d3ae', '#a9c2b4', '#d9bfa2', '#9fb4c6', '#cfa79b', '#d8cf9e'].map(color => mat(color));

  // The streets a kerb below the grass, which stops at their kerbs. The forest's rise lies clear of them.
  const streets = kit.streetGrid({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z, asphalt, line: white, kerb,
    kerbed: { streets: UPPER_THOMSON_KERBED, key: 'upper-thomson', land: [[-310, -270], [310, -270], [310, 270], [-310, 270]] } });
  streets.lay('base', grass, -310, -270, 310, 270);
  const forestGround = buildUpperThomsonForestGround(); scene.add(forestGround.mesh);

  // Reservoir: surface, and the two collision pools.
  const pools: [number, number][] = [[WATER.nearZ, -WATER.gap], [WATER.gap, WATER.farZ]];
  for (const [minZ, maxZ] of pools) {
    box((WATER.minX + WATER.maxX) / 2, -0.06, (minZ + maxZ) / 2, WATER.maxX - WATER.minX, 0.36, maxZ - minZ, water);
    solid((WATER.minX + WATER.maxX) / 2, (minZ + maxZ) / 2, WATER.maxX - WATER.minX, maxZ - minZ);
    // Bund along the near shore, parted at the causeway so it is never a wall
    // across the only crossing.
    box(SHORE, 0.7, (minZ + maxZ) / 2, 1.8, 1.4, maxZ - minZ, stone);
    solid(SHORE, (minZ + maxZ) / 2, 1.8, maxZ - minZ);
  }

  // Causeway: a low deck across the water with parapets clear of both lanes.
  // The causeway's paving either side of the road, behind its parapets.
  for (const side of [-1, 1]) box((WATER.minX + WATER.maxX) / 2, 0.2, side * 10.5, WATER.maxX - WATER.minX + 8, 0.4, 5, paving);
  for (const side of [-1, 1]) {
    box((WATER.minX + WATER.maxX) / 2, 1.1, side * 11, WATER.maxX - WATER.minX + 8, 1.5, 0.7, stone);
    solid((WATER.minX + WATER.maxX) / 2, side * 11, WATER.maxX - WATER.minX + 8, 0.7);
    for (let x = WATER.minX; x <= WATER.maxX + 4; x += 6) cylinder(x, 0.9, side * 11, 0.2, 1.8, stone);
  }

  /** Boardwalk on piles, hugging the shore between the two pools' runs. */
  function boardwalk(fromZ: number, toZ: number) {
    box(-162, 0.42, (fromZ + toZ) / 2, 8, 0.24, toZ - fromZ, plank);
    for (let z = fromZ; z <= toZ; z += 4) {
      box(-162, 0.56, z, 7.6, 0.06, 1.6, wood);
      for (const dx of [-3.4, 3.4]) cylinder(-162 + dx, 0.2, z, 0.22, 0.9, wood);
    }
    for (let z = fromZ; z <= toZ; z += 8) {
      cylinder(-158.6, 1.1, z, 0.16, 2.2, wood); solid(-158.6, z, 0.5, 0.5);
      if (z + 8 <= toZ) box(-158.6, 1.5, z + 4, 0.1, 0.9, 8, wood);
    }
  }
  // North boardwalk is replaced by the supported low rise below.
  boardwalk(20, 116);
  for (const z of [-64, 68]) {
    box(-172, 0.42, z, 20, 0.24, 9, plank); solid(-176, z, 12, 9);
    for (const dz of [-4, 4]) for (const dx of [-8, 0, 8]) cylinder(-172 + dx, 0.2, z + dz, 0.24, 0.9, wood);
    box(-172, 1.1, z + 4.4, 20, 1.2, 0.2, wood);
    // The fence's shore end, beyond the platform solid; low enough to pass under the raised boardwalk.
    solid(-164, z + 4.4, 4, 0.3); kit.obstacles.at(-1)!.maxY = 1.7;
  }

  /** Secondary forest: bare trunks under a layered canopy, thinning at the road. */
  function forestTree(x: number, z: number, height: number, base = 0) {
    // Shore-side crowns must clear the full raised deck, not only its centreline.
    // Lowest crown bottom is height - 6.7; 13m leaves 2.1m above standing heads.
    if (x === FOREST.minX && z >= -116 && z <= -20) height = Math.max(height, 13);
    cylinder(x, base + height / 2, z, 0.42, height, wood); solid(x, z, 0.9, 0.9);
    const trunk=kit.obstacles.at(-1)!; trunk.minY=base; trunk.maxY=base+height;
    for (let layer = 0; layer < 3; layer++) {
      const y = base + height - layer * 2.6, spread = 4.4 - layer * 0.9;
      registerFoliageDrift(blob(x + (layer % 2 ? 1.2 : -1.2), y, z + (layer % 2 ? -1 : 1), spread, 1.5, spread, [leaf, fern, deep][layer % 3]), base);
    }
  }
  for (let x = FOREST.minX; x <= FOREST.maxX; x += FOREST.step) for (let z = -132; z <= 132; z += 9) {
    if (Math.abs(z) < 24 || Math.abs(x - BRIDGE_X) < 7 || (z >= 16 && z <= 156)) continue;
    forestTree(x, z, 11 + ((Math.round(x) + Math.round(z)) % 5));
  }

  // A narrow forest route has planted edges, not three ornamental trees on
  // isolated grass platforms. Crowns clear standing heads on the upper bank.
  for (const [i,[x,z]] of [[-155,26],[-133,44],[-155,67],[-133,91],[-155,114],[-133,128]].entries())
    forestTree(x,z,13+i%3,upperThomsonGroundHeight(x,z));
  for (const [x,z] of [[-155,40],[-154,80],[-155,106],[-132,30],[-133,62],[-132,109]]) {
    const y=upperThomsonGroundHeight(x,z);
    leafShape(blob(x,y+.65,z,1.3,.65,2,fern));
  }

  // The TreeTop Walk is a separate forest excursion, several kilometres from
  // the eating strip. A trail junction replaces the invented roadside span.
  streets.lay('nature-trail', paving, BRIDGE_X - 2.5, -66, BRIDGE_X + 2.5, 16, .012);
  sign('NATURE TRAIL', BRIDGE_X, 3.5, -64, 16, 1.8, '#2f5140');

  /** Two-storey shop terrace: zinc awning, five-foot way, tiled upper facade. */
  function shopRow(startX: number, z: number, count: number, facing: 1 | -1, width = 15) {
    for (let i = 0; i < count; i++) {
      const x = startX + i * width, body = shopColors[(i + (z > 0 ? 3 : 0)) % shopColors.length];
      box(x, 5.4, z, width - 0.5, 10.8, 16, body, scene, true); solid(x, z, width, 16);
      const front = z + facing * 8;
      box(x, 11.2, z, width, 0.7, 17, plaster);
      // August 2024 exterior: red pitched roofs, not a flat parapet skyline.
      for (const side of [-1, 1]) {
        const roof = box(x, 12.1, z + side * 4.3, width, 0.35, 9.6, rust, scene, true);
        roof.rotation.x = side * 0.23;
      }
      box(x, 13.1, z, width, 0.25, 0.5, rust);
      for (let dx = -width / 2 + 2; dx < width / 2 - 1; dx += 3.4) box(x + dx, 7.9, front + facing * 0.14, 2.4, 3.6, 0.24, glass);
      box(x, 10.2, front + facing * 0.3, width - 1, 1.5, 0.5, i % 2 ? tealSign : rust);
      // Zinc awning over the walkway, on slender posts set back from the kerb.
      const awn = box(x, 5.1, front + facing * 2.2, width, 0.22, 5, zinc, scene, true);
      awn.rotation.x = -facing * 0.13;
      for (const dx of [-width / 2 + 1.6, width / 2 - 1.6]) { cylinder(x + dx, 2.4, front + facing * 4.3, 0.22, 4.8, zinc); solid(x + dx, front + facing * 4.3, 0.6, 0.6); }
      box(x, 0.26, front + facing * 2.4, width, 0.3, 5.2, paving);
      box(x, 2.2, front + facing * 0.16, 4.4, 4.4, 0.22, glass);
      for (const dx of [-width / 2 + 2.6, width / 2 - 2.6]) cylinder(x + dx, 3.3, front + facing * 3.6, 0.3, 0.7, i % 3 ? rust : tealSign);
    }
  }

  /** Open-sided kopitiam: tiled floor, square columns, round tables and fans. */
  function coffeeShop(x: number, z: number) {
    box(x, 0.24, z, 46, 0.4, 34, paving);
    for (let dx = -20; dx <= 20; dx += 5) for (let dz = -14; dz <= 14; dz += 5) if ((Math.round(dx) + Math.round(dz)) % 10 === 0) box(x + dx, 0.46, z + dz, 4.6, 0.02, 4.6, plaster);
    box(x, 4.6, z - 13, 46, 9.2, 8, plaster, scene, true); solid(x, z - 13, 46, 8);
    for (let dx = -18; dx < 20; dx += 7.5) { box(x + dx, 3.2, z - 9.2, 6, 5.2, 0.5, dark); box(x + dx, 6.6, z - 8.8, 6.6, 1.5, 0.9, [tealSign, rust, orange][Math.abs(Math.round(dx / 7.5)) % 3]); }
    for (const dx of [-21, -7, 7, 21]) for (const dz of [-14, 14]) { box(x + dx, 3.6, z + dz, 1.1, 7.2, 1.1, plaster); solid(x + dx, z + dz, 1.4, 1.4); }
    for (const side of [-1, 1]) { const roof = box(x, 7.6, z + side * 8, 48, 0.4, 20, zinc, scene, true); roof.rotation.x = side * 0.1; }
    for (const dx of [-14, 0, 14]) for (const dz of [-7, 7]) {
      cylinder(x + dx, 6.9, z + dz, 0.12, 0.8, steel);
      for (let b = 0; b < 3; b++) { const blade = box(x + dx, 6.4, z + dz, 4.4, 0.08, 0.7, steel); blade.rotation.y = b * 2.1; }
    }
    for (const dx of [-16, -4, 8, 20]) for (const dz of [-8, 4]) {
      cylinder(x + dx, 0.75, z + dz, 1.5, 1.5, plaster); solid(x + dx, z + dz, 3.2, 3.2);
      for (let s = 0; s < 4; s++) { const angle = s * Math.PI / 2; cylinder(x + dx + Math.cos(angle) * 2.4, 0.5, z + dz + Math.sin(angle) * 2.4, 0.4, 1, rust); }
    }
    sign('THOMSON COFFEE SHOP', x, 9.4, z - 17.4, 30, 2.2, '#2f6b6b');
  }

  /** Squat mall with a glazed frontage and a rooftop car-park deck. */
  function neighbourhoodMall(x: number, z: number) {
    box(x, 9, z, 88, 18, 96, concrete, scene, true); solid(x, z, 88, 96);
    for (let y = 4; y < 18; y += 5) {
      for (let dx = -40; dx < 42; dx += 7) for (const side of [-1, 1]) box(x + dx, y, z + side * 48.4, 5.6, 3.4, 0.6, glass);
      for (let dz = -42; dz < 44; dz += 7) for (const side of [-1, 1]) box(x + side * 44.4, y, z + dz, 0.6, 3.4, 5.6, glass);
    }
    // Car-park deck: parapet, ranked bays and ranked parking bays.
    box(x, 18.6, z, 92, 1.2, 100, stone);
    for (const side of [-1, 1]) box(x, 20.2, z + side * 49, 92, 2.2, 1.4, concrete);
    for (const side of [-1, 1]) box(x + side * 45.6, 20.2, z, 1.4, 2.2, 100, concrete);
    for (let dz = -44; dz < 46; dz += 6) for (const side of [-1, 1]) box(x + side * 30, 19.3, z + dz, 26, 0.04, 0.3, white);
    // August 2024 Soo Chow Garden Road view: mostly blank white cladding,
    // with a small offset cluster of blue-framed squares at the corner.
    const frameBlue = mat('#45769b');
    box(x, 13.4, z + 49.1, 88, 9.2, 0.4, plaster);
    for (let dx = -40; dx <= 40; dx += 8) box(x + dx, 13.4, z + 49.35, 0.06, 9.2, 0.05, stone);
    for (const y of [9, 12, 15, 18]) box(x, y, z + 49.35, 88, 0.06, 0.05, stone);
    for (const [dx, y, colour] of [[28, 11.5, '#6ea6ca'], [28, 15.5, '#c7d498'], [36, 15.5, '#d5dddd']] as const) {
      box(x + dx, y, z + 49.8, 7, 3.7, 0.3, mat(colour));
      for (const side of [-1, 1]) {
        box(x + dx + side * 3.6, y, z + 50, 0.3, 4, 0.4, frameBlue);
        box(x + dx, y + side * 2, z + 50, 7.5, 0.3, 0.4, frameBlue);
      }
    }
    box(x, 6.4, z + 53, 34, 0.7, 12, steel, scene, true);
    for (const dx of [-14, 14]) { cylinder(x + dx, 3.2, z + 58, 0.5, 6.4, steel); solid(x + dx, z + 58, 1.1, 1.1); }
    sign('THOMSON PLAZA', x - 16, 8.2, z + 50, 28, 1.9, '#a8322d');
  }

  /** Terrace houses: pitched tile roof, a porch, a gate and a clipped hedge. */
  function landedRow(startX: number, z: number, count: number, facing: 1 | -1, width = 13) {
    for (let i = 0; i < count; i++) {
      const x = startX + i * width, front = z + facing * 9;
      box(x, 4.6, z, width - 0.6, 9.2, 18, i % 2 ? plaster : shopColors[i % shopColors.length], scene, true);
      solid(x, z, width, 18);
      for (const side of [-1, 1]) { const roof = box(x, 10.4, z + side * 4.8, width, 0.5, 11, rust, scene, true); roof.rotation.x = side * 0.3; }
      box(x, 12.2, z, width + 0.6, 0.5, 1.6, rust);
      for (const dx of [-3.2, 3.2]) box(x + dx, 7.2, front + facing * 0.16, 2.6, 2.8, 0.22, glass);
      box(x, 2.6, front + facing * 0.18, 3, 5.2, 0.24, wood);
      box(x, 5.6, front + facing * 2.4, width - 2, 0.3, 5, concrete, scene, true);
      for (const dx of [-width / 2 + 2, width / 2 - 2]) { cylinder(x + dx, 2.8, front + facing * 4.6, 0.26, 5.6, plaster); solid(x + dx, front + facing * 4.6, 0.7, 0.7); }
      for (let dx = -width / 2 + 1; dx < width / 2; dx += 1.6) box(x + dx, 1.1, front + facing * 7.4, 0.14, 2.2, 0.14, dark);
      box(x, 2.3, front + facing * 7.4, width - 0.6, 0.18, 0.18, dark);
      leafShape(blob(x, 0.9, front + facing * 8.6, width / 2 - 0.4, 0.9, 0.8, fern));
    }
  }

  /** Street-level station entrance under a folded canopy. */
  function stationEntrance(x: number, z: number) {
    box(x, 1.6, z, 15, 3.2, 9, dark); solid(x, z, 15, 9);
    for (const side of [-1, 1]) { const fold = box(x, 4.2, z + side * 3, 17, 0.4, 7, steel, scene, true); fold.rotation.x = side * 0.16; }
    for (const dx of [-7, 7]) { cylinder(x + dx, 2.1, z + 4.6, 0.3, 4.2, steel); solid(x + dx, z + 4.6, 0.8, 0.8); }
    box(x, 1.8, z + 4.7, 14, 3.1, 0.14, glass);
    sign('TE8  UPPER THOMSON', x, 5.4, z + 5.6, 14, 1.4, '#7b2b8f');
  }

  // Parallel parking lines remain flat so they do not obstruct the five-foot way; the parking lane they mark is tarmac,
  // between the five-foot way and the road's footway.
  box(-57.75, 0.1, -15.4, 90.5, 0.2, 6.8, asphalt);
  for (let x = -103; x <= -17; x += 17) box(x, 0.14, -15.5, 0.25, 0.03, 4.8, white);
  shopRow(-95, -32, 6, 1);
  shopRow(-95, -108, 6, -1);
  coffeeShop(-86, -70);
  neighbourhoodMall(85, -70);
  landedRow(-96, 40, 6, -1);
  landedRow(-96, 100, 6, 1);
  stationEntrance(85, 24);

  // Block D: a food centre, its forecourt and a bus bay off the cross street, all behind the cross street's footway.
  const HX = 98;
  box(HX - 5, 0.2, 86, 86, 0.4, 72, paving);
  box(HX, 5, 92, 74, 10, 48, plaster, scene, true); solid(HX, 92, 74, 48);
  for (const side of [-1, 1]) { const roof = box(HX, 11.4, 92 + side * 12, 78, 0.6, 28, zinc, scene, true); roof.rotation.x = side * 0.17; }
  box(HX, 13.2, 92, 78, 1, 9, zinc);
  for (let dx = -30; dx < 32; dx += 6.5) { box(HX + dx, 14.2, 92, 3.4, 1.3, 7, stone); box(HX + dx, 15.1, 92, 4, 0.35, 8, dark); }
  for (const side of [-1, 1]) for (let dx = -32; dx < 34; dx += 8) {
    box(HX + dx, 3.4, 92 + side * 24.2, 6, 6.2, 0.5, dark);
    box(HX + dx, 7.2, 92 + side * 24.6, 6.8, 1.3, 0.8, [tealSign, rust, orange][Math.abs(Math.round(dx / 8)) % 3]);
  }
  for (const dz of [-8, 6]) for (let dx = -24; dx < 26; dx += 12) { box(HX + dx, 0.8, 60 + dz, 4.4, 0.16, 4.4, stone); cylinder(HX + dx, 0.42, 60 + dz, 0.34, 0.85, dark); solid(HX + dx, 60 + dz, 4.6, 4.6); }
  sign('THOMSON FOOD CENTRE', HX, 9.4, 67.4, 32, 2.2, '#a8563a');
  // The bus bay is the road's own kerbside lane.
  for (const dz of [-22, 0, 22]) { box(158, 2.8, -40 + dz, 3.4, 0.3, 14, zinc, scene, true); for (const dd of [-6, 6]) { cylinder(158 + 1.4, 1.4, -40 + dz + dd, 0.16, 2.8, steel); solid(159.4, -40 + dz + dd, 0.5, 0.5); } }

  // East lawn: open ground for the range, with planting kept to its margins.
  streets.lay('east-lawn', lawn, 169, -150, 215, 150, 0);
  for (const z of [-112, -84, 90, 112]) { tree(178, z, 9, wood, leaf); tree(208, z + 14, 8, wood, leaf); }
  for (const z of [-120, 110]) { kit.standOn(box(200, 0.85, z, 3.4, 0.22, 1.2, wood)); }
  for (let step = 0; step < 3; step++) box(192, 0.4 + step * 0.4, -100, 22 - step * 6, 0.9 + step * 0.3, 14 - step * 4, step % 2 ? stone : concrete);
  solid(192, -100, 24, 16);

  // A planted masonry base makes the low green terrace a landscape feature,
  // rather than an unexplained flyover. Its ramps stop clear of perimeter road.
  for (const z of [34, 46]) {
    box(198, 0.3, z, 20, 0.6, 1.5, stone);
    box(198, 0.72, z, 19, 0.3, 1.1, fern);
  }

  // Perimeter: planting strips, a reservoir sign and the far shore's tree line.
  for (let z = -180; z <= 180; z += 26) {
    if (Math.abs(z) < 20) continue;
    tree(-221, z, 9, wood, leaf); forestTree(-217, z + 13, 12);
  }
  for (let x = -210; x <= 210; x += 30) { tree(x, -EDGE_Z - 16, 8, wood, leaf); tree(x, EDGE_Z + 16, 8, wood, leaf); }
  for (const x of [-60, 60]) for (const z of [-170, 170]) tree(x, z, 9, wood, leaf);
  sign('MACRITCHIE RESERVOIR', -190, 6.4, 19, 34, 2.4, '#2f5140');

  const pedestrians = ['#e9e7d8', '#6d90a0', '#a8563a', '#57854a'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-90 + index * 22, -18, shirt, skin, dark), walker(-164, -40 + index * 18, shirt, skin, dark)]);
  const car = kit.car(mat('#7f9488'), glass, mat('#d9d4c4'), dark);
  const stamps = stampRings(UPPER_THOMSON_STAMPS, orange);
  // Trees in the grass verges, bollards at the zebras.
  streets.furnish({ clear: gridKeepClear('upper-thomson', [UPPER_THOMSON_SPAWN, ...UPPER_THOMSON_STAMPS]), tree: (x, z, species) => tree(x, z, [9, 8, 10][species], wood, [leaf, fern, deep][species]) });
  scene.userData.districtFeatures = ['zinc-awning-five-foot-way', 'open-sided-kopitiam', 'ceiling-fan-bays', 'rooftop-car-park-deck', 'blue-framed-plaza-facade', 'terrace-house-porches', 'reservoir-causeway', 'pile-boardwalk', 'layered-secondary-forest', 'forest-trail-junction'];
  scene.userData.referenceFeatures = ['thomson-shops-road-0:two-storey-pitched-roof-terrace', 'thomson-shops-road-0:continuous-low-awning', 'thomson-plaza-outdoor02-0:white-clad-facade-with-offset-blue-squares'];

  // Levolution (docs/LEVOLUTION.md): A rain tree on the north kerb of the cross street: it comes down across the carriageway.
  stageTree(kit, 'street-tree', -46, 19, 0, 11);
  const world = withVerticalPlaces(withVerticalRoutes(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = -60 + ((time * 1.1 + index * 23) % 120); person.rotation.y = Math.PI; }
        else { person.position.x = -100 + ((time * 1.3 + index * 19) % 150); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [
    { id: 'reservoir-boardwalk', name: 'Reservoir boardwalk rise', width: 5, color: '#9a7a55', railColor: '#7a6046',
      points: [{ x: -162, z: -116, y: 0 }, { x: -162, z: -104, y: 2.4 }, { x: -162, z: -32, y: 2.4 }, { x: -162, z: -20, y: 0 }],
      note: 'Authored low boardwalk rise replaces the existing north shore deck; not the distant TreeTop Walk.' },

  ]), [THOMSON_FOREST_REST,THOMSON_PLAZA_ACCESS]);
  scene.userData.groundDesign = { type:'low-connected-forest-shoulder', maximumRelativeHeight:2,
    surveyed:false, sources:['docs/BUKIT-TIMAH-THOMSON-GROUND-DESIGN.md'] };
  const dispose = world.dispose; let disposed = false;
  world.dispose = () => { if (disposed) return; disposed=true; forestGround.dispose(); dispose(); };
  return world;
}
