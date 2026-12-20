import { leafShape } from './tree-wind';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { registerFoliageDrift } from './ambient-drift';
import { JURONG_LAKE_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageTree } from './stage-props';
import { gridStreets } from './kerbed-streets';
import { gridKeepClear } from './grid-street-clearance';

export const JURONG_LAKE_SPAWN = { x: -20, z: 20, yaw: Math.PI / 2 };
export { JURONG_LAKE_STAMPS } from '../data/region-stamps.ts';

const EW_ROADS = [-130, 170], NS_ROADS = [10, 120];
const EDGE_X = 245, EDGE_Z = 200;
/** The interchange road stops at the pond garden, which closes its west end. */
const INTERCHANGE_ROAD_FROM = -145;
/**
 * The roads at street level (docs/STREET-LEVEL.md). The road between the malls and IMM is the town centre's, with
 * a clipped verge and granite paving; the lake road, the science centre's road and the outer roads have grass verges
 * and concrete; the interchange road and the one behind it have painted kerbs and no verge, the buses at their berths
 * on the road. Zebras from the boardwalk to the malls, between the malls, at the interchange and from the southern
 * gardens.
 */
export const JURONG_LAKE_KERBED = gridStreets({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z }, {
  default: { kerb: 'plain', verge: 'grass', footway: 'concrete' },
  ns120: { kerb: 'plain', verge: 'hedge', footway: 'pavers' },
  ew170: { kerb: 'painted', verge: 'none', footway: 'concrete', span: [INTERCHANGE_ROAD_FROM, EDGE_X - .5] },
  'ring-z+': { kerb: 'painted', verge: 'none', footway: 'concrete' },
}, [['ns10', 10, 20], ['ns120', 120, -12], ['ew170', 65, 170], ['ew-130', -60, -130], ['ew-130', 170, -130]]);
export const JURONG_LAKE_BOUNDS = { minX: -270, maxX: 270, minZ: -230, maxZ: 230, groundHeight: JURONG_LAKE_KERBED.height };
/** Lake, island and causeway share these extents with the collision rectangles. */
const LAKE = { minX: -230, maxX: -30, minZ: -80, maxZ: 120 };
const ISLAND = { minX: -175, maxX: -110, minZ: -25, maxZ: 65 };
const CAUSEWAY = { minZ: 12, maxZ: 28 };
export const JURONG_LAKE_MAP_ROADS = [
  ...EW_ROADS.map(z => ({ points: [{ x: z === 170 ? INTERCHANGE_ROAD_FROM : -EDGE_X, z }, { x: EDGE_X, z }] })),
  ...NS_ROADS.map(x => ({ points: [{ x, z: -EDGE_Z }, { x, z: EDGE_Z }] })),
  { points: [{ x: -EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: -EDGE_Z }] },
];

/**
 * An authored, compressed interpretation of the Jurong Lake district: a garden
 * lake with a tiered pagoda on a causeway island, a lakeside promenade, and the
 * mall, science-hall and interchange cluster on the eastern shore. Compressed for play; researched landmark corrections are documented in
 * docs/WEST-DISTRICT-REVIEW.md. Garden-path Street View is reviewed; pagoda imagery remains unverified.
 */
export function buildJurongLakeScene() {
  const kit = createSceneKit({ look: 'nature',
    background: '#c6d9e2', fogNear: 300, fogFar: 900,
    sun: { x: 140, y: 210, z: 120 }, shadow: { extent: 260, far: 660 },
    hemisphere: { sky: '#f2f8fb', ground: '#74795f', intensity: 1.85 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, tree, walker, stampRings, mat, geo } = kit;

  const asphalt = mat('#575e62'), white = mat('#e9e7d8'), paving = mat('#bdb9ac'), kerb = mat('#cec9ba');
  const water = kit.water('#5d93a4'), grass = mat('#87a06c'), lawn = mat('#93ac74');
  const stone = mat('#b6b5ac'), pale = mat('#ded8c8'), dark = mat('#39464a'), wood = mat('#7c6046');
  const lacquer = mat('#a8402f'), gold = mat('#c59a34', 0.42, 0.55);
  const leaf = mat('#4e7444'), willow = mat('#6f9153'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const glass = mat('#6d90a0', 0.24, 0.3), steel = roundMetalBars(mat('#adb5b8', 0.3, 0.55)), concrete = mat('#a8a79d');

  // The streets a kerb below the grass, which stops at their kerbs.
  const streets = kit.streetGrid({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z, asphalt, line: white, kerb,
    kerbed: { streets: JURONG_LAKE_KERBED, key: 'jurong-lake', land: [[-310, -270], [310, -270], [310, 270], [-310, 270]] } });
  streets.lay('base', grass, -310, -270, 310, 270);
  const nearCrossStreet = (x: number, room: number) => [...NS_ROADS, -EDGE_X, EDGE_X].some(road => Math.abs(x - road) < room);

  // Lake surface, then the five water rectangles that leave the causeway and
  // the garden island walkable. Collision and geometry read the same extents.
  box((LAKE.minX + LAKE.maxX) / 2, -0.06, (LAKE.minZ + LAKE.maxZ) / 2, LAKE.maxX - LAKE.minX, 0.36, LAKE.maxZ - LAKE.minZ, water);
  const pools: [number, number, number, number][] = [
    [LAKE.minX, ISLAND.minX, LAKE.minZ, LAKE.maxZ],
    [ISLAND.minX, ISLAND.maxX, LAKE.minZ, ISLAND.minZ],
    [ISLAND.minX, ISLAND.maxX, ISLAND.maxZ, LAKE.maxZ],
    [ISLAND.maxX, LAKE.maxX, LAKE.minZ, CAUSEWAY.minZ],
    [ISLAND.maxX, LAKE.maxX, CAUSEWAY.maxZ, LAKE.maxZ],
  ];
  for (const [minX, maxX, minZ, maxZ] of pools) solid((minX + maxX) / 2, (minZ + maxZ) / 2, maxX - minX, maxZ - minZ);

  // Island platform, causeway deck and the shoreline edging around both.
  box((ISLAND.minX + ISLAND.maxX) / 2, 0.14, (ISLAND.minZ + ISLAND.maxZ) / 2, ISLAND.maxX - ISLAND.minX, 0.44, ISLAND.maxZ - ISLAND.minZ, lawn);
  box((ISLAND.minX + ISLAND.maxX) / 2, 0.18, (ISLAND.minZ + ISLAND.maxZ) / 2, ISLAND.maxX - ISLAND.minX + 4, 0.3, ISLAND.maxZ - ISLAND.minZ + 4, stone);
  box((ISLAND.maxX + LAKE.maxX) / 2, 0.18, (CAUSEWAY.minZ + CAUSEWAY.maxZ) / 2, LAKE.maxX - ISLAND.maxX, 0.36, CAUSEWAY.maxZ - CAUSEWAY.minZ, paving);
  for (const z of [CAUSEWAY.minZ + 0.8, CAUSEWAY.maxZ - 0.8]) {
    box((ISLAND.maxX + LAKE.maxX) / 2, 1.05, z, LAKE.maxX - ISLAND.maxX, 0.4, 0.6, pale);
    for (let x = ISLAND.maxX + 3; x < LAKE.maxX; x += 5) cylinder(x, 0.6, z, 0.16, 1.2, pale);
  }
  // The playable raised causeway now supplies the upper deck and continuous
  // rails. Remove the old disconnected arch blocks outside its footprint.

  /** Cloud Pagoda: seven octagonal storeys, pale galleries and tiled eaves.
   * Form follows NParks' Cloud Pagoda description; see WEST-DISTRICT-REVIEW.md.
   * The footprint remains compressed within the existing walkable island.
   */
  function pagoda(x: number, z: number) {
    box(x, 0.3, z, 34, 0.6, 34, stone); solid(x, z, 24, 24);
    const roofTile = mat('#b98b39'), plaster = mat('#f0ebdc');
    function octagon(y: number, radius: number, height: number, material: THREE.Material, top = radius) {
      const mesh = new THREE.Mesh(geo(new THREE.CylinderGeometry(top, radius, height, 8)), material);
      mesh.position.set(x, y, z); mesh.rotation.y = Math.PI / 8;
      mesh.castShadow = true; scene.add(mesh);
    }
    for (let tier = 0; tier < 7; tier++) {
      const r = 10.8 - tier * 0.82, y = 3.7 + tier * 6.2;
      octagon(y, r, 5.8, plaster);
      octagon(y + 2.6, r + 2.2, 0.45, plaster);
      octagon(y + 3.7, r + 3.2, 1.5, roofTile, r - 0.6);
      // Eight repeated recessed openings and open gallery balustrades.
      for (let face = 0; face < 8; face++) {
        const angle = face * Math.PI / 4, nx = Math.sin(angle), nz = Math.cos(angle);
        const opening = box(x + nx * r * 0.925, y, z + nz * r * 0.925, 2.5, 3.6, 0.2, dark);
        opening.rotation.y = angle;
        const rail = box(x + nx * (r + 1.6), y + 1.8, z + nz * (r + 1.6), r * 0.8, 0.3, 0.35, plaster);
        rail.rotation.y = angle;
        for (const offset of [-0.25, 0, 0.25]) {
          cylinder(x + nx * (r + 1.6) + Math.cos(angle) * r * offset, y + 1.2,
            z + nz * (r + 1.6) - Math.sin(angle) * r * offset, 0.12, 1.3, plaster);
        }
      }
    }
    cylinder(x, 47.5, z, 0.55, 6, gold);
    sign('CLOUD PAGODA', x, 3, z + 18, 17, 1.5, '#4c5543');
  }

  /** Moon gate, guardian plinths and stone lanterns at the causeway landing. */
  function gardenGate(x: number, z: number) {
    const ringGeo = geo(new THREE.TorusGeometry(5.4, 1.1, 6, 22));
    const gate = new THREE.Mesh(ringGeo, lacquer); gate.position.set(x, 6.4, z); gate.rotation.y = Math.PI / 2; scene.add(gate);
    for (const side of [-1, 1]) { box(x, 3, z + side * 6.6, 2.6, 6, 2.6, pale); solid(x, z + side * 6.6, 2.8, 2.8); }
    for (const side of [-1, 1]) {
      const px = x - 14, pz = z + side * 9;
      box(px, 0.9, pz, 2.4, 1.8, 2.4, stone); solid(px, pz, 2.6, 2.6);
      cylinder(px, 2.4, pz, 0.5, 1.6, stone); cylinder(px, 3.6, pz, 1.5, 1.2, pale);
      const cap = new THREE.Mesh(geo(new THREE.ConeGeometry(1.7, 1.5, 6)), stone); cap.position.set(px, 4.9, pz); scene.add(cap);
    }
  }

  // Reviewed June 2016 garden preview: unmarked asphalt, shallow drain and
  // disc-top lamps. It does not show the pagoda or the redeveloped garden.
  box(-142, 0.36, 54, 55, 0.08, 6, asphalt);
  box(-169, 0.36, 17, 5, 0.08, 74, asphalt);
  box(-173, 0.39, 2, 0.7, 0.15, 34, dark);
  for (const z of [-18, 54]) {
    cylinder(-162, 3.1, z, 0.11, 6.2, dark); solid(-162, z, 0.25, 0.25);
    cylinder(-162, 6.3, z, 0.9, 0.12, dark);
    cylinder(-162, 6.05, z, 0.25, 0.45, white);
  }
  pagoda(-142, 20);
  gardenGate(-32, 20);
  for (const x of [-168, -118]) for (const z of [-14, 48]) {
    cylinder(x, 4, z, 0.5, 8, wood); solid(x, z, 1, 1);
    for (let i = 0; i < 5; i++) registerFoliageDrift(blob(x + (i - 2) * 1.5, 8.6 - Math.abs(i - 2) * 0.6, z, 2.2, 2.6, 2.2, willow), 0);
  }
  for (const z of [-18, 56]) { kit.standOn(box(-142, 0.85, z, 7, 0.22, 2.4, wood)); }

  // Eastern shore: seawall, boardwalk, lamps, benches and viewing platforms.
  // The wall runs only as far as the lake, so the cross streets stay open.
  box(-22, 0.16, 20, 16, 0.36, 210, paving);
  // Two runs, parted at the causeway mouth so the island stays reachable.
  for (const [from, to] of [[-85, CAUSEWAY.minZ], [CAUSEWAY.maxZ, 125]] as const) {
    box(-30.6, 0.6, (from + to) / 2, 1.6, 1.2, to - from, stone);
    solid(-30.6, (from + to) / 2, 1.6, to - from);
  }
  for (let z = -84; z < 124; z += 9) box(-22, 0.36, z, 15, 0.06, 6.4, wood);
  for (let z = -80; z < 120; z += 26) { box(-14, 3.6, z, 0.18, 7.2, 0.18, dark); box(-14, 6.9, z - 1, 0.24, 0.3, 2.2, white); solid(-14, z, 0.4, 0.4); }
  for (const z of [-60, 40, 100]) { kit.standOn(box(-20, 0.85, z, 3.4, 0.22, 1.1, wood)); kit.standOn(box(-20, 1.3, z + 0.5, 3.4, 0.9, 0.12, wood)); }
  for (let z = -80; z < 120; z += 30) tree(-8, z, 8, wood, leaf);

  /** Glass retail box over a banded podium, with a canopied entrance. */
  function mall(x: number, z: number, w: number, d: number, label: string, height = 30) {
    if (label === 'IMM') { box(x, height / 2, z, w, height, d, concrete, scene, true); solid(x, z, w, d); }
    else {
      // The retail envelope now contains an open atrium, not a solid collision box.
      for (const dx of [-w / 2 + 1, w / 2 - 1]) for (const dz of [-d / 2 + 1, d / 2 - 1]) { box(x + dx, height / 2, z + dz, 2, height, 2, concrete); solid(x + dx, z + dz, 2, 2); }
    }
    for (let y = 4; y < height; y += 5.4) for (let dx = -w / 2 + 4; dx < w / 2 - 2; dx += 7) {
      // Open real facade bays where the two inhabited inter-mall links arrive.
      if (label !== 'IMM' && ((Math.abs(dx + 30) < 7 && y < 12) || (Math.abs(dx - 30) < 7 && y > 9 && y < 17))) continue;
      box(x + dx, y, z - d / 2 - 0.3, 6, 3.4, 0.5, glass);
      box(x + dx, y, z + d / 2 + 0.3, 6, 3.4, 0.5, glass);
    }
    if (label === 'IMM') for (let dz = -d / 2 + 4; dz < d / 2 - 2; dz += 7) for (const side of [-1, 1]) box(x + side * (w / 2 + 0.3), 12, z + dz, 0.5, 20, 6, glass);
    if (label !== 'IMM') {
      // Actual facade framing keeps the opened atrium from reading as floating
      // window strips. Leave full-height bays clear at the inter-mall portals.
      const count = Math.ceil(w / 7), span = w / count;
      for (let n = 0; n < count; n++) {
        const dx = -w / 2 + (n + .5) * span;
        const portal = Math.abs(dx + 30) < 7 || Math.abs(dx - 30) < 7;
        for (const side of [-1, 1]) {
          const low = portal ? 18 : 0;
          box(x + dx, (height + low) / 2, z + side * (d / 2 + .4), .35, height - low, .8, concrete);
          for (const y of [0.6, 6, 12, 18, 24]) {
            if (y > height || (portal && y < 18) || (y < 1 && label === 'JEM' && side === -1 && Math.abs(dx) < span)) continue; // JEM's front doorway
            box(x + dx, y, z + side * (d / 2 + .4), span, .65, .8, concrete);
          }
        }
      }
    }
    box(x, height + 1.4, z, w + 3, 2.2, d + 3, steel);
    for (let dx = -w / 2 + 6; dx < w / 2 - 4; dx += 9) box(x + dx, height + 4, z, 3, 3.4, d - 10, concrete);
    box(x, 6.4, z - d / 2 - 5, w * 0.5, 0.6, 10, steel, scene, true);
    for (const dx of [-w * 0.22, w * 0.22]) { cylinder(x + dx, 3.2, z - d / 2 - 8, 0.5, 6.4, steel); solid(x + dx, z - d / 2 - 8, 1.1, 1.1); }
    if (label === 'JEM') {
      // March 2025 exterior preview: broad white overhangs, recessed glazing
      // and a planted balcony give JEM a distinct frontage from the other malls.
      const facadeWhite = mat('#edece6'), terraceLeaf = mat('#537746');
      const front = z - d / 2;
      // The glazing parts for a two-bay doorway under the canopy: the atrium and its stair are entered here.
      const door = w / 12, pane = w / 2 - 2 - door;
      for (const side of [-1, 1]) {
        box(x + side * (door + pane / 2), 6, front - 0.7, pane, 11, 0.6, glass);
        solid(x + side * (door + pane / 2), front - 0.5, pane, 1);
      }
      for (let dx = -w / 2 + 4; dx < w / 2; dx += 8) if (Math.abs(dx) > door) box(x + dx, 6, front - 1.1, 0.3, 11, 0.3, dark);
      box(x, 14, front - 2, w + 2, 5, 7, facadeWhite, scene, true);
      box(x + 17, 23, front - 1, w * 0.46, 12, 3, facadeWhite, scene, true);
      box(x - 22, 21, front - 0.5, w * 0.38, 7, 0.6, glass);
      for (let dx = -32; dx <= 32; dx += 8) leafShape(blob(x + dx, 17.4, front - 2.4, 4, 0.8, 1.4, terraceLeaf));
      box(x, 8.4, front - 5.5, w - 8, 0.3, 8, steel);
    }
    sign(label, x, 8.4, z - d / 2 - 5.4, w * 0.45, 2.4, '#2f4a56');
  }

  mall(65, -60, 80, 70, 'JEM');
  mall(65, 60, 80, 70, 'WESTGATE', 26);
  mall(172, 80, 80, 80, 'IMM', 22);

  /** Faceted science hall: a stepped drum beside a long exhibition block. */
  function scienceHall(x: number, z: number) {
    box(x, 8, z, 80, 16, 60, pale, scene, true); solid(x, z, 80, 70);
    for (let n = 0; n < 5; n++) {
      const facet = box(x - 6 + n * 3, 17 + n * 2.6, z, 78 - n * 12, 2.8, 58 - n * 9, n % 2 ? steel : pale, scene, true);
      facet.rotation.y = n * 0.06;
    }
    for (let dx = -34; dx < 36; dx += 8) { box(x + dx, 8, z - 31, 5.4, 12, 0.6, glass); box(x + dx, 15, z - 31.4, 6.4, 1, 1.2, steel); }
    cylinder(x + 30, 14, z + 26, 13, 28, steel); solid(x + 30, z + 26, 27, 27);
    for (let ring = 0; ring < 6; ring++) cylinder(x + 30, 28 + ring * 1.7, z + 26, 12.4 * Math.cos(ring / 6 * Math.PI / 2.1), 1.8, glass);
    for (let dz = -10; dz <= 10; dz += 5) box(x - 41, 6, z + dz, 0.6, 12, 3.4, glass);
    solid(x - 41, z, 0.6, 23.4);
    // The forecourt stops at the east road's footway.
    box(x + 4, 0.2, z - 38, 84, 0.4, 20, paving);
    sign('SCIENCE CENTRE', x, 6.4, z - 31.6, 30, 2.3, '#2f4a56');
  }
  scienceHall(170, -70);

  // Elevated rail: viaduct deck on piers, with a station over the east road.
  for (let x = -240; x <= 240; x += 30) { if (nearCrossStreet(x, 11)) continue; cylinder(x, 6, 140, 1.7, 12, concrete); solid(x, 140, 3.6, 3.6); }
  box(0, 12.6, 140, 500, 1.6, 11, concrete);
  for (const side of [-1, 1]) box(0, 14.2, 140 + side * 5, 500, 1.6, 1, pale);
  for (let x = -238; x < 240; x += 6) box(x, 13.6, 140, 1.2, 0.4, 9, dark);
  box(65, 18, 140, 62, 9, 24, pale, scene, true); solid(65, 140, 40, 16);
  for (let dx = -28; dx < 30; dx += 6) box(65 + dx, 18, 128, 4.6, 6.4, 0.5, glass);
  for (const side of [-1, 1]) { const roof = box(65, 23.6, 140 + side * 7, 64, 0.6, 16, steel, scene, true); roof.rotation.x = side * 0.16; }
  box(52, 6.5, 128, 8, 13, 5, concrete); solid(52, 128, 8, 5);
  sign('EW24 / NS1  JURONG EAST', 65, 14.6, 127.4, 26, 2.2, '#1c6b4f');

  // Bus interchange: sawtooth berths under a long shelter.
  // The berths are the road's kerbside lane: the buses stand on it, the shelter's posts on the paved island behind.
  streets.lay('interchange', paving, -10, 172, 140, 202, .012);
  box(65, 4.6, 187, 70, 0.5, 16, steel, scene, true); solid(65, 187, 70, 16);
  for (let dx = -30; dx < 32; dx += 10) { cylinder(65 + dx, 2.3, 186, 0.35, 4.6, steel); solid(65 + dx, 186, 0.8, 0.8); }
  for (let dx = -32; dx < 34; dx += 11) { box(65 + dx, 1.3, 174.5, 9, 3, 3.4, mat(['#c4d0cf', '#5f8f7c', '#c98a4a'][Math.abs(Math.round(dx / 11)) % 3])); solid(65 + dx, 174.5, 9, 3.4); }
  sign('JURONG EAST INTERCHANGE', 65, 6, 195.4, 36, 2.2, '#2f4a56');

  /** Small pond garden: raked gravel, a red arched bridge and stone lanterns. */
  function pondGarden(x: number, z: number) {
    streets.lay('pond-garden', lawn, x - 48, z - 38, x + 48, z + 38, 0);
    box(x, 0.02, z + 8, 60, 0.4, 30, water); solid(x - 22, z + 8, 16, 30); solid(x + 22, z + 8, 16, 30);
    // The bridge and the water north of it. The pocket south of the bridge stays open: the garden's stamp sits in it.
    solid(x, z + 13.75, 28, 18.5);
    for (let n = 0; n <= 12; n++) {
      const angle = Math.PI * n / 12, bx = x + Math.cos(angle) * 11;
      box(bx, 0.8 + Math.sin(angle) * 2.6, z + 8, 2.4, 0.5, 7, lacquer);
      for (const side of [-1, 1]) box(bx, 1.9 + Math.sin(angle) * 2.6, z + 8 + side * 3.2, 2.3, 1.1, 0.3, lacquer);
    }
    // The raked gravel stops at the perimeter road's footway.
    for (let gx = -40; gx < 42; gx += 4) if (x + gx - 1.7 > -233) box(x + gx, 0.38, z - 24, 3.4, 0.03, 22, pale);
    for (const dx of [-34, 34]) for (const dz of [-26, 24]) {
      box(x + dx, 0.8, z + dz, 2.2, 1.6, 2.2, stone); cylinder(x + dx, 2.2, z + dz, 0.45, 1.4, stone);
      cylinder(x + dx, 3.3, z + dz, 1.4, 1.1, pale); solid(x + dx, z + dz, 2.4, 2.4);
      const cap = new THREE.Mesh(geo(new THREE.ConeGeometry(1.6, 1.4, 6)), stone); cap.position.set(x + dx, 4.5, z + dz); scene.add(cap);
    }
    for (const dx of [-42, -14, 14, 42]) tree(x + dx, z + 32, 8, wood, willow);
    sign('JAPANESE GARDEN', x, 5.2, z - 36.4, 28, 2.1, '#2e6b52');
  }
  pondGarden(-200, 150);

  // Southern park: open lawn, a pavilion, planting beds and a playing field.
  streets.lay('south-lawn', lawn, -150, -195, 30, -125, 0);
  solid(-130, -160, 2, 2);

  for (const x of [-148, -126, 26]) for (const z of [-186, -166, -146]) tree(x, z, 8, wood, leaf);
  // The Lone Tree is a recycled-iron sculpture, not a leafy living tree.
  // A small garden counterpart replaces the anonymous shelter silhouette.
  const iron = mat('#544a40');
  cylinder(-130, 8, -160, 0.6, 16, iron);
  for (const [dx, dz, height] of [[-9, -3, 15], [8, 2, 17], [-5, 7, 19], [5, -7, 20]]) {
    beam(new THREE.Vector3(-130, 8, -160), new THREE.Vector3(-130 + dx, height, -160 + dz), 0.25, iron);
    beam(new THREE.Vector3(-130 + dx, height, -160 + dz), new THREE.Vector3(-130 + dx * 1.3, height + 3, -160 + dz * 1.2), 0.12, iron);
  }
  for (const z of [-186, -136]) { box(-108, 0.85, z, 8, 0.22, 2.4, wood); solid(-108, z, 8, 2.4); }
  for (const x of [-20, -10, 30]) box(x, 0.4, -160, 8, 0.15, 44, grass);
  for (const x of [-EDGE_X - 16, EDGE_X + 16]) for (let z = -190; z < 200; z += 30) tree(x, z, 7, wood, leaf);
  for (let x = -230; x < 240; x += 34) tree(x, EDGE_Z + 16, 7, wood, leaf);

  const pedestrians = ['#e9e7d8', '#6d90a0', '#c98a4a', '#5f8f7c'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-20, 40 + index * 18, shirt, skin, dark), walker(-100 + index * 16, 20, shirt, skin, dark)]);
  const car = kit.car(mat('#7f9aa4'), glass, mat('#d9d4c4'), dark);
  const stamps = stampRings(JURONG_LAKE_STAMPS, orange);
  // Trees in the grass verges, bollards at the zebras.
  streets.furnish({ clear: gridKeepClear('jurong-lake', [JURONG_LAKE_SPAWN, ...JURONG_LAKE_STAMPS]), tree: (x, z) => tree(x, z, 8, wood, leaf) });
  scene.userData.districtFeatures = ['seven-tier-octagonal-pagoda', 'pale-gallery-balustrades', 'raised-garden-causeway', 'moon-gate', 'stone-lanterns', 'lake-boardwalk', 'faceted-science-drum', 'elevated-viaduct', 'sawtooth-interchange', 'raked-gravel-garden'];
  scene.userData.referenceFeatures = ['chinese-garden-2016-asphalt-path-drain-disc-lamps', 'jem-2025-white-overhang-recessed-glazing-planted-ledge'];

  // Levolution (docs/LEVOLUTION.md): A rain tree by the north wall: it comes down across the north path between the two teams.
  stageTree(kit, 'garden-tree', -90, -186, 0, 12);
  return withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -104 + ((time * 1.2 + index * 21) % 76); person.rotation.y = -Math.PI / 2; }
        else { person.position.z = -40 + ((time * 1.4 + index * 27) % 150); person.rotation.y = Math.PI; }
      });
    },
  }), [
  {
    "id": "jurong-retail-atriums",
    "name": "JEM and Westgate connected galleries",
    "note": "Playable compressed retail atriums inhabit the original mall envelopes; paired links and opposing stairs make a loop through both buildings. Interior layout and levels are authored.",
    "floors": [
      {
        "id": "jem6-west",
        "x": 31.0,
        "z": -60,
        "y": 6,
        "width": 12,
        "depth": 70,
        "color": "#deddd2"
      },
      {
        "id": "jem6-east",
        "x": 99.0,
        "z": -60,
        "y": 6,
        "width": 12,
        "depth": 70,
        "color": "#deddd2"
      },
      {
        "id": "jem6-north",
        "x": 65,
        "z": -89.0,
        "y": 6,
        "width": 56,
        "depth": 12,
        "color": "#deddd2"
      },
      {
        "id": "jem6-south",
        "x": 65,
        "z": -31.0,
        "y": 6,
        "width": 56,
        "depth": 12,
        "color": "#deddd2"
      },
      {
        "id": "jem12-west",
        "x": 31.0,
        "z": -60,
        "y": 12,
        "width": 12,
        "depth": 70,
        "color": "#deddd2"
      },
      {
        "id": "jem12-east",
        "x": 99.0,
        "z": -60,
        "y": 12,
        "width": 12,
        "depth": 70,
        "color": "#deddd2"
      },
      {
        "id": "jem12-north",
        "x": 65,
        "z": -89.0,
        "y": 12,
        "width": 56,
        "depth": 12,
        "color": "#deddd2"
      },
      {
        "id": "jem12-south",
        "x": 65,
        "z": -31.0,
        "y": 12,
        "width": 56,
        "depth": 12,
        "color": "#deddd2"
      },
      {
        "id": "westgate6-west",
        "x": 31.0,
        "z": 60,
        "y": 6,
        "width": 12,
        "depth": 70,
        "color": "#deddd2"
      },
      {
        "id": "westgate6-east",
        "x": 99.0,
        "z": 60,
        "y": 6,
        "width": 12,
        "depth": 70,
        "color": "#deddd2"
      },
      {
        "id": "westgate6-north",
        "x": 65,
        "z": 31.0,
        "y": 6,
        "width": 56,
        "depth": 12,
        "color": "#deddd2"
      },
      {
        "id": "westgate6-south",
        "x": 65,
        "z": 89.0,
        "y": 6,
        "width": 56,
        "depth": 12,
        "color": "#deddd2"
      },
      {
        "id": "westgate12-west",
        "x": 31.0,
        "z": 60,
        "y": 12,
        "width": 12,
        "depth": 70,
        "color": "#deddd2"
      },
      {
        "id": "westgate12-east",
        "x": 99.0,
        "z": 60,
        "y": 12,
        "width": 12,
        "depth": 70,
        "color": "#deddd2"
      },
      {
        "id": "westgate12-north",
        "x": 65,
        "z": 31.0,
        "y": 12,
        "width": 56,
        "depth": 12,
        "color": "#deddd2"
      },
      {
        "id": "westgate12-south",
        "x": 65,
        "z": 89.0,
        "y": 12,
        "width": 56,
        "depth": 12,
        "color": "#deddd2"
      }
    ],
    "connections": [
      {
        "id": "jem-lower",
        "from": {
          "x": 55,
          "y": 0,
          "z": -83
        },
        "to": {
          "x": 55,
          "y": 6,
          "z": -37
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "jem-upper",
        "from": {
          "x": 75,
          "y": 6,
          "z": -37
        },
        "to": {
          "x": 75,
          "y": 12,
          "z": -83
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "westgate-lower",
        "from": {
          "x": 55,
          "y": 0,
          "z": 37
        },
        "to": {
          "x": 55,
          "y": 6,
          "z": 83
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "westgate-upper",
        "from": {
          "x": 75,
          "y": 6,
          "z": 83
        },
        "to": {
          "x": 75,
          "y": 12,
          "z": 37
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "retail-concourse",
        "from": {
          "x": 35,
          "y": 6,
          "z": -25
        },
        "to": {
          "x": 35,
          "y": 6,
          "z": 25
        },
        "width": 7,
        "stairs": true
      },
      {
        "id": "upper-retail-link",
        "from": {
          "x": 95,
          "y": 12,
          "z": -25
        },
        "to": {
          "x": 95,
          "y": 12,
          "z": 25
        },
        "width": 6,
        "stairs": true
      }
    ],
    "fixtures": [
      {
        "x": 36,
        "y": 6.8,
        "z": -60,
        "width": 6,
        "height": 1.6,
        "depth": 8,
        "color": "#6e8659"
      },
      {
        "x": 94,
        "y": 12.8,
        "z": 60,
        "width": 6,
        "height": 1.6,
        "depth": 8,
        "color": "#6e8659"
      }
    ]
  }
]);
}
