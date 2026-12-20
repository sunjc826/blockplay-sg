import { walkableBox } from './walkable-box';
import { leafShape } from './tree-wind';
import { roundMetalBars } from './metal-bar';
import { batchRigidMeshes } from './rigid-batches';
import { RAIL_ROUTES, railState } from './rail-routes';
import { addRailTerminals } from './rail-stations';
import * as THREE from 'three';
import { SENTOSA_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { buildSentosaBeach } from './sentosa-beach';
import { captureRainReceivers } from './rain-receivers';
import { withVerticalRoutes } from './vertical-routes';
import { withVerticalPlaces } from './vertical-places';
import { buildBoardwalkConnection } from './boardwalk-connection';
import { buildCoastalGround, sentosaGroundHeight, SENTOSA_FORT_GROUND, coastalBench, COASTAL_GROUND_SOURCES } from './harbourfront-sentosa-ground';
import { stageFlood } from './stage-props';
import { gridStreets } from './kerbed-streets';
import { gridKeepClear } from './grid-street-clearance';

// Just inside the boardwalk landing, looking down the island's spine.
export const SENTOSA_SPAWN = { x: 108, z: -168, yaw: Math.PI };
export { SENTOSA_STAMPS } from '../data/region-stamps.ts';

const EW_ROADS = [-110, 20, 130], NS_ROADS = [-150, -30, 90];
const EDGE_X = 225, EDGE_Z = 180;
/**
 * The roads at street level (docs/STREET-LEVEL.md), as a resort island's are: clipped verges and granite paving on
 * the island's spine, the hotels' road and the landing road; a resort road with painted kerbs past the podium; grass
 * verges and concrete on the fort's road, the beach road and the outer roads; the quay road along the strait plain,
 * with a narrow footway at the water. There is no road along the beach: the streets stop short of the sand. Zebras
 * where the boardwalk lands, from the podium to the beach club, from the hotels, between the lagoon and the club, and
 * from the lagoon to the beach.
 */
export const SENTOSA_KERBED = gridStreets({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z }, {
  default: { kerb: 'plain', verge: 'grass', footway: 'concrete' },
  'ns-30': { kerb: 'plain', verge: 'hedge', footway: 'pavers' },
  ns90: { kerb: 'plain', verge: 'hedge', footway: 'pavers' },
  'ew-110': { kerb: 'plain', verge: 'hedge', footway: 'pavers' },
  ew20: { kerb: 'painted', verge: 'grass', footway: 'pavers' },
  'ring-z-': { kerb: 'plain', verge: 'none', footway: 'concrete', footwayWidth: 1.7 },
  'ring-z+': false,
}, [['ring-z-', 108, -180], ['ew20', 30, 20], ['ew-110', 165, -110], ['ns-30', -30, 75], ['ew130', -90, 130]]);
export const SENTOSA_BOUNDS = { minX: -250, maxX: 250, minZ: -210, maxZ: 210,
  groundHeight: (x: number, z: number) => sentosaGroundHeight(x, z) + SENTOSA_KERBED.height(x, z) };
/**
 * Both seas sit outside the perimeter loop, so no street ever runs into one.
 * The strait is the exception and is parted where the boardwalk lands, which
 * is the island's only way on or off.
 */
const STRAIT = { minZ: -210, maxZ: -190 };
const STRAIT_SPANS: readonly (readonly [number, number])[] = [[-215, 100], [116, 215]];
const LANDING_X = 108, LAGOON = { x: -90, z: 75, width: 62, depth: 44 };
export const SENTOSA_MAP_ROADS = [
  ...EW_ROADS.map(z => ({ points: [{ x: -EDGE_X, z }, { x: EDGE_X, z }] })),
  ...NS_ROADS.map(x => ({ points: [{ x, z: -EDGE_Z }, { x, z: EDGE_Z }] })),
  { points: [{ x: -EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: EDGE_Z }] },
];

/**
 * An authored, compressed interpretation of the Sentosa resort island: a
 * boardwalk landing across the strait, a monorail down the spine, a resort
 * podium and hotel pair, a headland battery, a lagoon, and the beach strip
 * along the southern shore. Compressed for play; reviewed exterior features are listed in referenceFeatures.
 */
export function buildSentosaScene() {
  const kit = createSceneKit({ look: 'coast',
    background: '#cfe1e7', fogNear: 300, fogFar: 920,
    sun: { x: 110, y: 215, z: 150 }, shadow: { extent: 265, far: 690 },
    hemisphere: { sky: '#f6fcfd', ground: '#7c7a63', intensity: 1.9 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, tree, walker, stampRings, mat, geo } = kit;

  const asphalt = mat('#575d5e'), white = mat('#eae8da'), paving = mat('#c0bbae'), kerb = mat('#d1cbbd');
  const sea = kit.water('#3f88a4'), shallow = kit.water('#63aec0', { falls: true }), sand = mat('#ded0a6'), lawn = mat('#89a76a');
  const pale = mat('#e8e1d1'), stone = mat('#b7b5ab'), concrete = mat('#adaca2'), dark = mat('#36434a');
  const glass = mat('#72a0b2', 0.22, 0.32), steel = roundMetalBars(mat('#b2babd', 0.28, 0.58)), wood = mat('#7c6248'), plank = mat('#a07f58');
  const terra = mat('#b3684c'), gold = mat('#c59a34', 0.42, 0.55), rust = mat('#a8563a');
  const leaf = mat('#44703d'), fern = mat('#5b8a4c'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const cloth = ['#e6dcc4', '#c96a4a', '#4f8fa0', '#d8b24a'].map(color => mat(color));

  // Stop the opaque inland fill before the sloping, submerged sand.
  // The streets a kerb below the lawns, which stop at their kerbs.
  const streets = kit.streetGrid({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z, asphalt, line: white, kerb,
    kerbed: { streets: SENTOSA_KERBED, key: 'sentosa', land: [[-300, -260], [300, -260], [300, 185], [-300, 185]], water: (_x, z) => z < -189.5 } });
  streets.lay('base', lawn, -300, -260, 300, 185);
  const nearCrossStreet = (x: number, room: number) => NS_ROADS.some(road => Math.abs(x - road) < room);
  const nearStreet = (z: number, room: number) => EW_ROADS.some(road => Math.abs(z - road) < room);

  function openWater(minX: number, maxX: number, minZ: number, maxZ: number) {
    box((minX + maxX) / 2, -0.06, (minZ + maxZ) / 2, maxX - minX, 0.4, maxZ - minZ, sea);
    solid((minX + maxX) / 2, (minZ + maxZ) / 2, maxX - minX, maxZ - minZ);
  }
  const beach = buildSentosaBeach(kit);
  scene.userData.navalWater = { minX: -215, maxX: 215, minZ: 196, maxZ: 350 };
  for (const [fromX, toX] of STRAIT_SPANS) openWater(fromX, toX, STRAIT.minZ, STRAIT.maxZ);

  /** Boardwalk across the strait: the island's only landing. */
  function landing(x: number) {
    // It comes ashore at the quay road's footway, where a zebra takes walkers over.
    box(x, -0.11, -198.35, 14, 0.3, 17.3, plank);
    for (let z = -206; z <= -190; z += 4) {
      box(x, 0.025, z, 13.6, 0.03, 1.8, wood);
      for (const dx of [-6, 6]) { cylinder(x + dx, 0.2, z, 0.26, 1, wood); if (z % 12 < 4) { cylinder(x + dx, 1.6, z, 0.16, 2.8, wood); solid(x + dx, z, 0.5, 0.5); } }
    }
    for (const dx of [-5.8, 5.8]) box(x + dx, 1.7, -198.35, 0.14, 0.9, 17.3, wood);
    for (let n = 0; n < 3; n++) {
      const cz = -206 + n * 6;
      for (const dx of [-6.8, 6.8]) { const rib = box(x + dx, 4.4, cz, 0.5, 8, 1.2, steel, scene, true); rib.rotation.z = dx > 0 ? -0.22 : 0.22; }
      box(x, 8.2, cz, 15, 0.4, 1.2, steel);
    }
    sign('SENTOSA BOARDWALK', x, 6.4, -191, 22, 2.1, '#2f6b78');
  }
  landing(LANDING_X);
  buildBoardwalkConnection(kit, 'sentosa');

  /** Coconut palms (Cocos nucifera): the beachfront palm, leaning as each shape does. */
  function palm(x: number, z: number, height: number, _lean = 0) {
    kit.palm('coconut', x, z, height); solid(x, z, 1, 1);
  }
  for (let x = -208; x <= 208; x += 13) {
    if (nearCrossStreet(x, 14) || Math.abs(x - LANDING_X) < 14) continue;
    palm(x, 187, 11 + (Math.abs(Math.round(x)) % 4), ((Math.round(x / 13)) % 3 - 1) * 0.12);
  }

  // Shade clusters leave road approaches and landing-craft exits open.
  for (const [i, x] of [-104, -62, 38, 104].entries()) {
    cylinder(x, 1.95, 190, .09, 3.24, wood); solid(x, 190, .3, .3);
    const shade = new THREE.Mesh(geo(new THREE.ConeGeometry(2.6, .8, 10)), cloth[i]);
    shade.position.set(x, 3.8, 190); shade.castShadow = true; scene.add(shade);
    for (const dx of [-1.4, 1.4]) {
      box(x + dx, .65, 192, 1, .18, 2.4, cloth[i]);
      box(x + dx, .5, 192, .8, .3, 1.8, wood); solid(x + dx, 192, 1, 2.4);
    }
  }
  sign('SOUTH BEACH · SHALLOWS', 20, 2.7, 186, 15, 1.3, '#2f6b78');

  /** Resort podium: arcaded base, domed pavilions and a stepped water stair. */
  function resortPodium(x: number, z: number) {
    box(x, 0.2, z, 84, 0.4, 94, paving);
    // Open the resort base into inhabitable arcades, galleries and roof wings.
    for (const dx of [-36, 36]) for (const dz of [-39, 39]) { box(x + dx, 8, z + dz, 2, 16, 2, pale); solid(x + dx, z + dz, 2, 2); }
    for (let dx = -34; dx < 36; dx += 8.5) for (const side of [-1, 1]) {
      cylinder(x + dx, 5, z + side * 42.4, 1.5, 10, pale); solid(x + dx, z + side * 42.4, 3, 3);
      for (let n = 0; n <= 6; n++) { const angle = Math.PI * n / 6; box(x + dx + 4.25 - Math.cos(angle) * 4.25, 10 + Math.sin(angle) * 3.4, z + side * 42.4, 1.6, 1.4, 3, pale); }
    }
    for (const side of [-1, 1]) box(x, 17.4, z + side * 42, 80, 2, 6, terra);
    for (const [dx, dz, r] of [[-26, -22, 11], [26, -22, 11]] as const) {
      cylinder(x + dx, 22.4, z + dz, r, 2.4, pale);
      for (const offset of [-8, 8]) cylinder(x + dx + offset, 18.6, z + dz, .25, 5.2, pale);
      // The first dome course begins on the pavilion drum's 23.6 m cap;
      // overlapping equal-radius courses used to fight along the whole rim.
      for (let ring = 0; ring < 5; ring++) cylinder(x + dx, 24.6 + ring * 1.9, z + dz, r * Math.cos(ring / 5 * Math.PI / 2.2), 2, ring % 2 ? terra : gold);
      const finial = new THREE.Mesh(geo(new THREE.ConeGeometry(1.5, 4.4, 8)), gold);
      finial.position.set(x + dx, 34.6, z + dz); scene.add(finial);
    }
    // Water stair down the forecourt, with basins a walker passes between.
    for (let step = 0; step < 5; step++) {
      box(x, 0.4 + step * 0.5, z - 52 + step * 2.4, 26 - step * 3, 0.9, 2.2, stone);
      box(x, 0.8 + step * 0.5, z - 52 + step * 2.4, 22 - step * 3, 0.3, 1.6, shallow);
    }
    solid(x, z - 47, 26, 12);
    for (const dx of [-30, 30]) { cylinder(x + dx, 3.4, z - 50, 0.9, 6.8, pale); solid(x + dx, z - 50, 2, 2); }
    sign('RESORT PODIUM', x, 12.4, z - 42.4, 30, 2.4, '#2f6b78');
  }

  /** Hotel pair: two balconied slabs joined by a sky bridge. */
  function hotelPair(x: number, z: number) {
    // Every generated window on the slabs is a hotel room.
    const rooms = mat('#e8e1d1'); rooms.userData.nightRooms = 'hotel';
    for (const dz of [-24, 24]) {
      box(x, 26, z + dz, 66, 52, 26, rooms, scene, true); solid(x, z + dz, 66, 26);
      for (let y = 6; y < 52; y += 4.2) for (let dx = -28; dx < 30; dx += 6) for (const side of [-1, 1]) {
        box(x + dx, y, z + dz + side * 13.4, 4.6, 2.6, 0.6, glass);
        box(x + dx, y - 1.5, z + dz + side * 14.2, 5.2, 0.35, 1.6, stone);
      }
      box(x, 53, z + dz, 70, 2.2, 30, steel);
    }
    box(x - 22, 44, z, 8, 5, 24, steel, scene, true);
    box(x + 22, 44, z, 8, 5, 24, steel, scene, true);
    for (const dx of [-22, 22]) for (let dz = -10; dz <= 10; dz += 4) box(x + dx, 46.6, z + dz, 7, 0.4, 1.2, glass);
    box(x, 6, z, 40, 12, 22, concrete, scene, true); solid(x, z, 40, 22);
    for (let dx = -16; dx < 18; dx += 7) box(x + dx, 6, z - 11.4, 5.4, 8, 0.6, glass);
    sign('ISLAND HOTELS', x, 14.4, z - 11.6, 28, 2.4, '#2f4a56');
  }

  /** Headland battery: a sloped rampart, a parapet and its guns. */
  function battery(x: number, z: number) {
    // Continuous earth between defensive terraces; marked paths rest on it.
    for (const [tz, y, run, rise] of [[-10, 4, 12, 4], [-28, 8, 12, 4.2]]) for (const dx of [-11, 4]) {
      const path = box(x + dx, y + rise / 2 + .035, tz - run / 2, 5, .06, Math.hypot(run, rise), stone);
      path.rotation.x = Math.atan2(rise, run);
      path.geometry = geo(path.geometry.clone());
      path.userData.groundSurface = true;
    }

    // Rampart floor now has movement support from the terrain network.
    for (const side of [-1, 1]) {
      box(x + side * 17, 13.4, z - 3, 2.6, 3.4, 16, stone);
      kit.obstacles.push({ minX: x + side * 17 - 1.3, maxX: x + side * 17 + 1.3, minZ: z - 11, maxZ: z + 5, minY: 11.7, maxY: 15.1 });
      // Low continuous gun parapets, not medieval battlements.
    }
    for (const dz of [-7, -2, 3]) {
      const barrel = cylinder(x + 13, 13.4, z + dz, 0.7, 9, dark);
      barrel.rotation.z = -Math.PI / 2 + 0.22;
      // The carriage collides as a traversal obstacle; this is the barrel beyond it.
      kit.obstacles.push({ minX: x + 10.2, maxX: x + 17.4, minZ: z + dz - 0.7, maxZ: z + dz + 0.7, minY: 12.2, maxY: 14.4 });
      for (const dx of [-1.6, 1.6]) cylinder(x + 9 + dx, 12, z + dz, 1.3, 0.5, wood);
      box(x + 8, 12.4, z + dz, 4.4, 1.4, 2.6, wood);
    }
    const flagBase = sentosaGroundHeight(x - 24, z);
    cylinder(x - 24, flagBase + 11, z, 0.35, 22, pale);
    kit.obstacles.push({ minX:x-24.45,maxX:x-23.55,minZ:z-.45,maxZ:z+.45,minY:flagBase,maxY:flagBase+22 });
    box(x - 21.4, flagBase + 19.4, z, 5.4, 3.4, 0.16, rust);
    sign('FORT SILOSO', x, 16.4, z - 44.4, 26, 2.2, '#5c6b3f');
    coastalBench(kit, -111, -7, 4);
    coastalBench(kit, -110, -25, 8);
    coastalBench(kit, -99, -49, 12.2);
    // Short retained downhill edges leave the entrances and traverse routes open.
    for (const [px,pz,y,length] of [[-117,-7,4,6],[-114,-25,8,6],[-107,-50,12.2,6]]) {
      box(px,y-.65,pz,.3,1.3,length,stone);
      box(px,y+.04,pz,.45,.12,length+.2,concrete);
    }
    for (const [px,pz] of [[-131,-42],[-124,-64],[-119,-76],[-62,-63],[-56,-37]]) {
      const base = sentosaGroundHeight(px,pz);
      cylinder(px,base+4.5,pz,.28,9,wood);
      leafShape(blob(px,base+9,pz,4,3.1,4.4,leaf));
      kit.obstacles.push({minX:px-.35,maxX:px+.35,minZ:pz-.35,maxZ:pz+.35,minY:base,maxY:base+9});
    }
  }

  /** Monorail: a slim beam on single piers, with a platform box midway. */
  function monorail(z: number, fromX: number, toX: number) {
    for (let x = fromX; x <= toX; x += 60) {
      if (NS_ROADS.some(road => Math.abs(x - road) < 20)) continue;
      cylinder(x, 6, z, 1.4, 12, concrete); solid(x, z, 3.6, 3.6);
      box(x, 12.4, z, 6.4, 1.4, 4.4, concrete);
    }
    box((fromX + toX) / 2, 13.6, z, toX - fromX, 1.6, 4.4, concrete);
    box((fromX + toX) / 2, 14.8, z, toX - fromX, 0.8, 1.6, pale);
    const train = new THREE.Group(); train.name = 'sentosa-train';
    for (let car = 0; car < 3; car++) {
      box((car - 1) * 13, 17.4, 0, 12, 4.4, 5, car % 2 ? pale : cloth[2], train, true);
      box((car - 1) * 13, 18.2, 0, 12.2, 2, 5.2, glass, train);
      box((car - 1) * 13, 15.2, 0, 9, 1.6, 3, dark, train);
    }
    batchRigidMeshes(train, { trackGeometry: geo });
    train.position.set(railState(RAIL_ROUTES.sentosa, 0).position, 0, z); scene.add(train);
    scene.userData.railRoute = RAIL_ROUTES.sentosa;
    addRailTerminals({ box, sign }, RAIL_ROUTES.sentosa, { platform: pale, roof: steel, warning: cloth[2], dark }, ['WEST TERMINAL', 'EAST TERMINAL']);
    box(0, 15, z + 14, 44, 10, 20, pale, scene, true); solid(0, z + 14, 44, 20);
    for (const side of [-1, 1]) { const roof = box(0, 20.6, z + 14 + side * 6, 48, 0.6, 14, steel, scene, true); roof.rotation.x = side * 0.16; }
    for (let dx = -18; dx < 20; dx += 6) box(dx, 15, z + 23.4, 4.6, 6.4, 0.5, glass);
    box(-20, 7.5, z + 26, 7, 15, 8, concrete); solid(-20, z + 26, 7, 8);
    sign('IMBIAH STATION', 0, 11.4, z + 24.4, 22, 2.1, '#2f6b78');
    return train;
  }

  /** Lagoon: water with a sand rim, stepping stones and a rope bridge islet. */
  function lagoon() {
    const { x, z, width, depth } = LAGOON;
    box(x, 0.14, z, width + 16, 0.32, depth + 16, sand);
    box(x, 0.36, z, width, 0.1, depth, sea);
    // Leave a genuine traversable route under the Palawan suspension deck.
    for (const side of [-1, 1]) solid(x, z + side * (depth / 4 + 2.5), width, depth / 2 - 5);
    // The supported raised deck is supplied by withVerticalRoutes below.
    for (const dz of [-4.5, 4.5]) {
      for (const dx of [-width / 2, width / 2]) {
        cylinder(x + dx, 4.4, z + dz, 0.42, 8.8, wood);
        solid(x + dx, z + dz, 1, 1);
      }
      for (let segment = 0; segment < 20; segment++) {
        const a = segment / 20, b = (segment + 1) / 20;
        const height = (t: number) => 3 + 5 * Math.pow(2 * t - 1, 2);
        beam(new THREE.Vector3(x - width / 2 + a * width, height(a), z + dz),
          new THREE.Vector3(x - width / 2 + b * width, height(b), z + dz), 0.12, wood);
        const deckX = x - width / 2 + a * width;
        const deckBase = 2.4 - Math.max(0, Math.abs(deckX - x) - 30) * 0.15 - 0.16;
        cylinder(deckX, (height(a) + deckBase) / 2, z + dz, 0.06, height(a) - deckBase, wood);
        // Suspension hangers meet transverse joists at the new deck underside.
        // Their old ends hung in space below the raised walking surface.
        if (dz < 0) box(deckX, deckBase, z, 0.16, 0.16, 9.2, wood);
      }
    }
    sign('PALAWAN BEACH', x, 4.8, z - depth / 2 - 1, 25, 2.1, '#426445');
    // February 2015 preview: vegetated islet and paired roofed lookouts.
    // Kept within the existing water envelope, away from the crossing lane.
    for (const dz of [-15, 15]) {
      const tx = x + width / 2 - 5, tz = z + dz;
      blob(tx, 0.7, tz, 10, 1.4, 7, sand);
      leafShape(blob(tx + 2, 2, tz, 7, 2.2, 5, leaf));
      for (const dx of [-2.8, 2.8]) for (const dd of [-2.8, 2.8]) cylinder(tx + dx, 7, tz + dd, 0.25, 14, wood);
      for (const y of [7, 13]) {
        box(tx, y, tz, 7.5, 0.5, 7.5, wood);
        const roof = new THREE.Mesh(geo(new THREE.ConeGeometry(6.2, 2.4, 4)), wood);
        roof.position.set(tx, y + 4, tz); roof.rotation.y = Math.PI / 4; scene.add(roof);
        for (const dd of [-3.2, 3.2]) box(tx, y + 1.1, tz + dd, 7, 0.18, 0.18, wood);
      }
    }

    for (const dz of [-depth / 2 - 11, depth / 2 + 11]) for (let dx = -width / 2; dx <= width / 2; dx += 11) palm(x + dx, z + dz, 10 + (Math.abs(Math.round(dx)) % 3), 0.1);
    // Keep both shore approaches open for the new access ramps.
  }

  /** Beach club: a raised deck, a bar, loungers and a volleyball net. */
  function beachClub(x: number, z: number) {
    const deck = walkableBox(box(x, 0.5, z, 70, 0.8, 52, plank));
    (scene.userData.traversalObstacles ??= []).push(deck);
    box(x, 4.4, z - 14, 44, 7, 14, pale, scene, true);
    kit.obstacles.push({ minX: x - 22, maxX: x + 22, minZ: z - 21, maxZ: z - 7, minY: deck.maxY, maxY: 7.9 });
    for (const side of [-1, 1]) { const roof = box(x, 8.6, z - 14 + side * 5, 50, 0.4, 14, terra, scene, true); roof.rotation.x = side * 0.28; }
    for (let dx = -18; dx < 20; dx += 6) box(x + dx, 3.4, z - 7.4, 4.4, 4, 0.5, dark);
    for (const dx of [-24, 24]) { cylinder(x + dx, 3.4, z - 7, 0.4, 6.8, wood); solid(x + dx, z - 7, 1, 1); }
    for (let dx = -26; dx <= 26; dx += 13) for (const dz of [6, 18]) {
      kit.standOn(box(x + dx, 1.3, z + dz, 2.2, 0.24, 5.4, cloth[Math.abs(Math.round(dx / 13)) % 4]), deck.maxY);
      for (const dd of [-2.2, 2.2]) cylinder(x + dx, 1, z + dz + dd, 0.14, 0.7, wood);
    }
    for (const dx of [-16, 16]) { cylinder(x + dx, 2.6, z + 32, 0.16, 5.2, steel); solid(x + dx, z + 32, 0.5, 0.5); }
    for (let dy = 0; dy < 5; dy++) box(x, 3.6 + dy * 0.4, z + 32, 32, 0.06, 0.06, pale);
    sign('BEACH CLUB', x, 10.4, z - 21.4, 24, 2.2, '#c96a4a');
  }

  /** Fort Siloso Skywalk: open lift/stair tower and a slim treetop bridge. */
  function skywalk(x: number, z: number) {
    box(x, 19, z, 8, 38, 8, glass, scene, true); solid(x, z, 9, 9);
    for (const dx of [-4.6, 4.6]) for (const dz of [-4.6, 4.6]) {
      box(x + dx, 20, z + dz, 0.7, 40, 0.7, steel);
    }
    for (let level = 0; level < 10; level++) {
      box(x, 2 + level * 4, z, 10, 0.4, 10, pale);
      beam(new THREE.Vector3(x - 4.6, level * 4, z + 4.7),
        new THREE.Vector3(x + 4.6, 4 + level * 4, z + 4.7), 0.2, steel);
    }
    box(x + 44, 38, z, 88, 0.8, 4.4, wood, scene, true);
    for (const dz of [-2.1, 2.1]) {
      box(x + 44, 39.3, z + dz, 88, 0.14, 0.14, steel);
      for (let dx = 0; dx <= 88; dx += 4) cylinder(x + dx, 38.7, z + dz, 0.09, 1.5, steel);
    }
    sign('FORT SILOSO SKYWALK', x, 8, z + 5, 24, 2.2, '#426445');
  }

  battery(-90, -45);
  resortPodium(30, -45);
  hotelPair(165, -45);
  lagoon();
  beachClub(30, 75);
  skywalk(-187, -60);
  const train = monorail(RAIL_ROUTES.sentosa.cross, RAIL_ROUTES.sentosa.min, RAIL_ROUTES.sentosa.max);

  // Landing plaza, island spine planting and the east lawn that holds the range.
  // The plaza stands behind the quay road's and the landing road's footways.
  box(115.85, 0.2, -153, 28.3, 0.4, 30, paving);
  for (const x of [104, 128]) for (const z of [-161, -151]) { cylinder(x, 2.4, z, 0.3, 4.8, steel); solid(x, z, 0.8, 0.8); }
  box(116, 5.2, -156, 28, 0.35, 12, cloth[0], scene, true);
  // This is a turf overlay, not a raised deck. Keep its top at the same
  // ground datum used by the range, vehicle wheels/skids and rain impacts.
  box(165, -0.175, 75, 90, 0.35, 70, lawn);
  for (const z of [46, 104]) { palm(126, z, 12, 0.1); tree(204, z - 6, 9, wood, fern); }
  for (const z of [56, 96]) { kit.standOn(box(206, 0.85, z, 3.4, 0.22, 1.2, wood)); }
  streets.lay('spine-lawn', lawn, -205, -150, -169, 150, 0);
  for (let z = -140; z <= 140; z += 26) if (Math.abs(z - 8) > 20) {
    if (!nearStreet(z, 12)) palm(-198, z, 11, 0.12);
    if (!nearStreet(z + 13, 12)) tree(-176, z + 13, 9, wood, leaf);
  }
  for (let x = -200; x <= 200; x += 34) if (Math.abs(x - LANDING_X) > 24 && !nearCrossStreet(x, 12)) palm(x, -165, 10, -0.1);
  for (const x of [-EDGE_X - 16, EDGE_X + 16]) for (let z = -150; z <= 150; z += 30) palm(x, z, 12, 0.1);

  const pedestrians = ['#eae8da', '#72a0b2', '#c96a4a', '#d8b24a'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(LANDING_X, -175 + index * 7, shirt, skin, dark), walker(-30 + index * 22, 186, shirt, skin, dark)]);
  const car = kit.car(mat('#8aa3ac'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(SENTOSA_STAMPS, orange);
  // Palms in the grass verges, bollards at the zebras, clear of the feet of the stairs and slopes up from the road.
  streets.furnish({ clear: gridKeepClear('sentosa', [SENTOSA_SPAWN, ...SENTOSA_STAMPS, { x: 60, z: 12 }, { x: -101, z: 12 }, { x: -86, z: 12 }]), tree: (x, z) => palm(x, z, 10) });
  scene.userData.districtFeatures = ['strait-boardwalk-ribs', 'leaning-palm-collars', 'arcaded-podium', 'tiered-pavilion-domes', 'water-stair', 'balcony-band-slabs', 'sky-bridge', 'earthwork-gun-emplacements', 'palawan-suspension-bridge', 'monorail-beam', 'fort-siloso-skywalk'];
  scene.userData.referenceFeatures = ['palawan-suspension-bridge', 'palawan-paired-roofed-lookouts', 'palawan-palm-lined-sand-shore'];

  const ground = buildCoastalGround('sentosa'); scene.add(ground.mesh);
  captureRainReceivers(scene);
  scene.userData.groundDesign = { type: 'low-shore-and-defensive-hillside', sources: COASTAL_GROUND_SOURCES, surveyed: false };
  // Levolution (docs/LEVOLUTION.md): The tide comes in over the beach side of the palm court, the south edge, between the two teams' corners.
  stageFlood(kit, 'beach-tide', [{ minX: 126, maxX: 206, minZ: 112, maxZ: 126 }], '#68bdb6');
  const world = withVerticalPlaces(withVerticalRoutes(kit.finish({
    car, stamps,
    animate(time: number) {
      beach.water.userData.setTime(time);
      train.position.x = railState(RAIL_ROUTES.sentosa, time).position;
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -60 + ((time * 1.2 + index * 21) % 140); person.rotation.y = -Math.PI / 2; }
        else { person.position.z = -180 + ((time * 1.1 + index * 9) % 26); person.rotation.y = Math.PI; }
        // Down on the road where the walk crosses it.
        person.position.y = SENTOSA_KERBED.height(person.position.x, person.position.z);
      });
    },
  }), [
    { id: 'palawan-raised-crossing', name: 'Palawan suspension crossing', width: 6, color: '#a78a61', railColor: '#765c42',
      points: [{ x: -136, z: 75, y: 0 }, { x: -120, z: 75, y: 2.4 }, { x: -60, z: 75, y: 2.4 }, { x: -44, z: 75, y: 0 }],
      note: 'Existing suspension crossing converted from a flat collision lane to a supported raised walkway; elevation and ramp compression are authored.' },
  ]), [
  {
    "id": "resort-inhabited-podium",
    "name": "Resort arcades and roof gardens",
    "note": "The existing resort podium becomes two accessible gallery rings around an open court, retaining its domed corner pavilions. Interior routes are authored.",
    "floors": [
      {
        "id": "resort-8-west",
        "x": -2.0,
        "z": -45,
        "y": 8,
        "width": 12,
        "depth": 82,
        "color": "#d9c9a6"
      },
      {
        "id": "resort-8-east",
        "x": 62.0,
        "z": -45,
        "y": 8,
        "width": 12,
        "depth": 82,
        "color": "#d9c9a6"
      },
      {
        "id": "resort-8-north",
        "x": 30,
        "z": -80.0,
        "y": 8,
        "width": 52,
        "depth": 12,
        "color": "#d9c9a6"
      },
      {
        "id": "resort-8-south",
        "x": 30,
        "z": -10.0,
        "y": 8,
        "width": 52,
        "depth": 12,
        "color": "#d9c9a6"
      },
      {
        "id": "resort-16-west",
        "x": -2.0,
        "z": -45,
        "y": 16,
        "width": 12,
        "depth": 82,
        "color": "#d9c9a6"
      },
      {
        "id": "resort-16-east",
        "x": 62.0,
        "z": -45,
        "y": 16,
        "width": 12,
        "depth": 82,
        "color": "#d9c9a6"
      },
      {
        "id": "resort-16-north",
        "x": 30,
        "z": -80.0,
        "y": 16,
        "width": 52,
        "depth": 12,
        "color": "#d9c9a6"
      },
      {
        "id": "resort-16-south",
        "x": 30,
        "z": -10.0,
        "y": 16,
        "width": 52,
        "depth": 12,
        "color": "#d9c9a6"
      }
    ],
    "connections": [
      {
        "id": "resort-arcade-climb",
        "from": {
          "x": 23,
          "y": 0,
          "z": -74
        },
        "to": {
          "x": 23,
          "y": 8,
          "z": -16
        },
        "width": 6,
        "stairs": true
      },
      {
        "id": "resort-roof-climb",
        "from": {
          "x": 37,
          "y": 8,
          "z": -16
        },
        "to": {
          "x": 37,
          "y": 16,
          "z": -74
        },
        "width": 6,
        "stairs": true
      },
      {
        "id": "resort-side-entry",
        "from": {
          "x": 60,
          "y": 0,
          "z": 20
        },
        "to": {
          "x": 60,
          "y": 8,
          "z": -4
        },
        "width": 5,
        "stairs": true
      }
    ],
    "fixtures": [
      {
        "x": 1,
        "y": 8.8,
        "z": -42,
        "width": 5,
        "height": 1.6,
        "depth": 8,
        "color": "#71905a"
      },
      {
        "x": 59,
        "y": 16.8,
        "z": -35,
        "width": 5,
        "height": 1.6,
        "depth": 8,
        "color": "#71905a"
      }
    ]
  },
  SENTOSA_FORT_GROUND,
]);
  // The hillside follows the ground sampler. Its broad earth-backed slabs and
  // wedges must not become tall boxes that seal airspace above a low slope.
  const earthColors = new Set([...SENTOSA_FORT_GROUND.floors, ...SENTOSA_FORT_GROUND.connections].map(p => new THREE.Color(p.color).getHexString()));
  scene.getObjectByName(SENTOSA_FORT_GROUND.id)?.traverse(node => {
    if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial && earthColors.has(node.material.color.getHexString())) {
      node.userData.groundSurface = node.userData.terrain = true;
    }
  });
  const dispose = world.dispose;
  world.dispose = () => { beach.dispose(); ground.dispose(); dispose(); };
  return world;
}
