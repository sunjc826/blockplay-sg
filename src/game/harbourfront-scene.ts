import { leafShape } from './tree-wind';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { registerFoliageDrift } from './ambient-drift';
import { HARBOURFRONT_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { buildBoardwalkConnection } from './boardwalk-connection';
import { buildCoastalGround, harbourfrontGroundHeight, HARBOURFRONT_RIDGE_STAIR, HARBOURFRONT_RIDGE_REST, coastalBench, COASTAL_GROUND_SOURCES } from './harbourfront-sentosa-ground';
import { stageTree } from './stage-props';
import { gridStreets } from './kerbed-streets';
import { gridKeepClear } from './grid-street-clearance';

// On the quay between the mall and the water, looking along the berth.
export const HARBOURFRONT_SPAWN = { x: 20, z: 134, yaw: Math.PI / 2 };
export { HARBOURFRONT_STAMPS } from '../data/region-stamps.ts';

const EW_ROADS = [-150, -20, 120], NS_ROADS = [-140, 130];
/** The middle street stops at the quay; the basin lies beyond it. */
const QUAY_STREET = { x: -10, fromZ: -190, toZ: 120 };
const EDGE_X = 230, EDGE_Z = 190;
/**
 * The roads at street level (docs/STREET-LEVEL.md). The waterfront road in front of the quay has granite paving to
 * the promenade; the quay street between the mall and the cruise hall has painted kerbs and pavers; the road behind
 * the malls, the ridge road and the outer roads have grass verges and concrete; the depot road and the port road past
 * the gateway yard are plain, the depot's with painted kerbs. There is no road along the wharf: the waterfront is the
 * boardwalk's, and the streets stop short of it. Zebras from the mall and the cruise hall to the quay, across the quay
 * street, behind the mall and to the gateway yard.
 */
export const HARBOURFRONT_KERBED = gridStreets({ ew: EW_ROADS, ns: [...NS_ROADS, QUAY_STREET.x], edgeX: EDGE_X, edgeZ: EDGE_Z }, {
  default: { kerb: 'plain', verge: 'grass', footway: 'concrete' },
  ew120: { kerb: 'plain', verge: 'none', footway: 'pavers' },
  [`ns${QUAY_STREET.x}`]: { kerb: 'painted', verge: 'none', footway: 'pavers', span: [QUAY_STREET.fromZ + .5, QUAY_STREET.toZ - .5] },
  'ew-150': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  ns130: { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'ring-z+': false,
}, [['ew120', 47, 120], ['ew120', -75, 120], [`ns${QUAY_STREET.x}`, QUAY_STREET.x, 50], ['ew-20', 60, -20], ['ns130', 130, 40]]);
export const HARBOURFRONT_BOUNDS = { minX: -255, maxX: 255, minZ: -215, maxZ: 215,
  groundHeight: (x: number, z: number) => harbourfrontGroundHeight(x, z) + HARBOURFRONT_KERBED.height(x, z) };
/**
 * The basin stops short of the eastern cross street, which leaves an
 * eighteen-metre corridor down to the south perimeter: the boardwalk. Water
 * that ran the full width would have made the south road unreachable.
 */
const BASIN = { minX: -128, maxX: 100, minZ: 140, maxZ: 180 };
const BOARDWALK_X = 109;
/** Cable line: four masts on one clear north-south corridor past the malls. */
const CABLE = [-70, 20, 104, 170], CABLE_X = 5;
export const HARBOURFRONT_MAP_ROADS = [
  ...EW_ROADS.map(z => ({ points: [{ x: -EDGE_X, z }, { x: EDGE_X, z }] })),
  ...NS_ROADS.map(x => ({ points: [{ x, z: -EDGE_Z }, { x, z: EDGE_Z }] })),
  { points: [{ x: QUAY_STREET.x, z: QUAY_STREET.fromZ }, { x: QUAY_STREET.x, z: QUAY_STREET.toZ }] },
  { points: [{ x: -EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: EDGE_Z }] },
];

/**
 * An authored, compressed interpretation of the HarbourFront edge: a low
 * waterfront mall with a rooftop deck, a cruise hall with a liner alongside,
 * container gantries down the wharf, a cable line crossing overhead and the
 * ridge park behind it all. Compressed for play; reviewed exterior features are listed in referenceFeatures.
 */
export function buildHarbourfrontScene() {
  const kit = createSceneKit({ look: 'coast',
    background: '#c4d8e3', fogNear: 300, fogFar: 900,
    sun: { x: 130, y: 210, z: 140 }, shadow: { extent: 265, far: 680 },
    hemisphere: { sky: '#f2f9fc', ground: '#74776a', intensity: 1.86 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, tree, walker, stampRings, mat } = kit;

  const asphalt = mat('#565d61'), white = mat('#eae8da'), paving = mat('#bdb8ab'), kerb = mat('#cfc9bb');
  const water = kit.water('#3f7e95'), shallow = kit.water('#589cae'), lawn = mat('#8aa56c'), grass = mat('#7b9560');
  const concrete = mat('#adaca2'), pale = mat('#e5dfd1'), stone = mat('#b5b4ab'), dark = mat('#36434a');
  const glass = mat('#6f95a6', 0.22, 0.32), steel = roundMetalBars(mat('#b2babd', 0.28, 0.58)), wood = mat('#7b6148'), plank = mat('#9c7c57');
  const leaf = mat('#44703d'), fern = mat('#5b8a4c'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const hull = mat('#20404f'), deckWhite = mat('#f0ece0'), funnel = mat('#b8453a'), crane = mat('#c8843a');
  const container = ['#a8563a', '#2f6b78', '#4f7a45', '#9a9a8c', '#b08a3a'].map(color => mat(color));

  // The streets a kerb below the grass, which stops at their kerbs; the quay street is one of them, stopping at the
  // waterfront road. The ridge's rise lies clear of them.
  const streets = kit.streetGrid({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z, asphalt, line: white, kerb,
    kerbed: { streets: HARBOURFRONT_KERBED, key: 'harbourfront', land: [[-310, -270], [310, -270], [310, 270], [-310, 270]] } });
  streets.lay('base', grass, -310, -270, 310, 270);

  // Basin, its quay wall and the swell moving across it.
  box((BASIN.minX + BASIN.maxX) / 2, -0.06, (BASIN.minZ + BASIN.maxZ) / 2, BASIN.maxX - BASIN.minX, 0.4, BASIN.maxZ - BASIN.minZ, water);
  solid((BASIN.minX + BASIN.maxX) / 2, (BASIN.minZ + BASIN.maxZ) / 2, BASIN.maxX - BASIN.minX, BASIN.maxZ - BASIN.minZ);
  box((BASIN.minX + BASIN.maxX) / 2, 0.6, BASIN.minZ - 2.4, BASIN.maxX - BASIN.minX + 8, 1.4, 4, stone);
  solid((BASIN.minX + BASIN.maxX) / 2, BASIN.minZ - 2.4, BASIN.maxX - BASIN.minX + 8, 4);
  for (let x = BASIN.minX; x <= BASIN.maxX; x += 12) { cylinder(x, 1.2, BASIN.minZ - 4.6, 0.6, 1.6, dark); solid(x, BASIN.minZ - 4.6, 1.4, 1.4); }
  // Quay promenade between the road and the water, and the boardwalk south.
  // It runs from the waterfront road's footway to the basin wall, the cross streets running through it to the wharf.
  streets.lay('quay', paving, -230, 132, 230, 138, .012);
  for (let x = -210; x <= 90; x += 26) { cylinder(x, 3.6, 129, 0.16, 7.2, dark); box(x, 6.9, 129, 0.9, 0.35, 0.9, pale); solid(x, 129, 0.5, 0.5); }
  box(BOARDWALK_X, -0.11, 165, 14, 0.3, 56, plank);
  for (let z = 138; z <= 192; z += 4) {
    box(BOARDWALK_X, 0.025, z, 13.6, 0.03, 1.8, wood);
    for (const dx of [-6, 6]) { cylinder(BOARDWALK_X + dx, 0.2, z, 0.26, 1, wood); if (z % 12 < 4) { cylinder(BOARDWALK_X + dx, 1.5, z, 0.16, 2.6, wood); solid(BOARDWALK_X + dx, z, 0.5, 0.5); } }
  }
  for (const dx of [-5.8, 5.8]) {
    box(BOARDWALK_X + dx, 1.6, 165, 0.14, 0.9, 56, wood);
    kit.obstacles.push({ minX: BOARDWALK_X + dx - 0.12, maxX: BOARDWALK_X + dx + 0.12, minZ: 137, maxZ: 181, maxY: 2.05 }); // short of the south road the rails are drawn across
  }
  sign('SENTOSA BOARDWALK', BOARDWALK_X, 4.2, 137, 20, 2, '#2f6b78');
  buildBoardwalkConnection(kit, 'harbourfront');

  /** Stepped waterfront mall: retail terraces, a rooftop deck and a bowl. */
  function steppedMall(x: number, z: number) {
    box(x, 0.2, z, 104, 0.4, 104, paving);
    // Broad, low white waterfront ribbons replace the invented tiered pyramid.
    // The original ground envelope keeps the surrounding quay lanes passable.
    // Hollow retail volume: the actual podium and Sky Park are reachable.
    for (const dx of [-46, 46]) for (const dz of [-46, 46]) { box(x + dx, 10, z + dz, 2, 20, 2, pale); solid(x + dx, z + dz, 2, 2); }
    for (const side of [-1, 1]) for (let segment = 0; segment < 24; segment++) {
      const dx = -46 + segment * 4;
      const wave = Math.sin((segment / 23) * Math.PI * 2) * 1.6;
      for (const y of [6, 13, 20]) {
        // The ground floor is open, so its glass stops above head height rather than at chest height.
        if (y === 6) box(x + dx, 4.8, z + side * (48.1 + wave), 4.2, 2, 0.5, glass);
        else box(x + dx, y - 2.4, z + side * (48.1 + wave), 4.2, 4.4, 0.5, glass);
        box(x + dx, y + wave * 0.35, z + side * (49 + wave), 4.3, 1.4, 2.4, deckWhite);
      }
    }
    // Reviewed October 2017 waterfront: pale vertical balcony rails and
    // white colonnade/pergola over the restaurant frontage.
    for (let dx = -44; dx <= 44; dx += 2) {
      box(x + dx, 8.4, z + 50, 0.15, 2.5, 0.15, deckWhite);
    }
    box(x, 9.7, z + 50, 90, 0.18, 0.18, deckWhite);
    for (let dx = -42; dx <= 42; dx += 14) {
      cylinder(x + dx, 3, z + 48, 0.5, 6, deckWhite); solid(x + dx, z + 48, 1.1, 1.1);
      box(x + dx, 6.2, z + 50, 0.35, 0.35, 7, deckWhite);
    }
    box(x, 6.2, z + 53, 88, 0.35, 0.35, deckWhite);
    // Sky Park roof and asymmetrical soft-edged pavilions.
    // Sky Park slabs are supplied by the shared traversable-place geometry.
    // Low rooftop garden/pool occupies the west roof wing, clear of the atrium.
    cylinder(x - 42, 21.8, z, 5, 0.35, shallow);
    for (const dz of [-24, 24]) box(x - 36, 22.1, z + dz, 5, 1, 3, stone);
    // Amphitheatre steps facing the water, at the mall's quay corner.

    box(x, 8.4, z - 56, 46, 0.8, 14, steel, scene, true);
    for (const dx of [-19, 19]) { cylinder(x + dx, 4.2, z - 61, 0.6, 8.4, steel); solid(x + dx, z - 61, 1.3, 1.3); }
    sign('VIVOCITY', x, 11.4, z - 56.4, 30, 2.4, '#2f4a56');
  }

  /** Cruise hall: a long shed under a run of shallow wave vaults. */
  function cruiseTerminal(x: number, z: number) {
    box(x, 11, z, 90, 22, 100, pale, scene, true); solid(x, z, 90, 100);
    for (let n = 0; n < 7; n++) {
      const cz = z - 44 + n * 14.6;
      for (let s = 0; s <= 9; s++) {
        const angle = Math.PI * s / 9;
        box(x + Math.cos(angle) * 46, 22.4 + Math.sin(angle) * 5.4, cz, 92 / 9, 0.6, 13, n % 2 ? steel : pale);
      }
    }
    for (let y = 5; y < 22; y += 5.2) for (let dz = -42; dz < 44; dz += 7) for (const side of [-1, 1]) box(x + side * 45.4, y, z + dz, 0.6, 3.4, 5.6, glass);
    for (let dx = -38; dx < 40; dx += 7) { box(x + dx, 9, z + 50.4, 5.6, 14, 0.6, glass); box(x + dx, 17, z + 50.8, 6.2, 1.2, 1, steel); }
    // Gangways reaching out over the quay toward the berth.
    for (const dx of [-24, 18]) {
      box(x + dx, 12, z + 52, 6, 3.4, 16, pale, scene, true); solid(x + dx, z + 52, 6, 16);
      for (const dz of [-5, 5]) cylinder(x + dx, 5.4, z + 52 + dz, 0.8, 10.8, steel);
    }
    sign('CRUISE CENTRE', x, 14.6, z - 50.6, 30, 2.4, '#2f4a56');
  }

  /** Liner alongside: raked hull, tiered superstructure and two funnels. */
  function liner(x: number, z: number) {
    box(x, 5, z, 150, 14, 26, hull, scene, true); solid(x, z, 150, 26);
    for (const side of [-1, 1]) { const bow = box(x + side * 78, 5.6, z, 14, 12.8, 18, hull, scene, true); bow.rotation.y = side * 0.24; }
    box(x, 12.6, z, 154, 1.4, 28, deckWhite);
    for (let deck = 0; deck < 5; deck++) {
      const w = 130 - deck * 14, y = 15 + deck * 5;
      box(x - deck * 2, y, z, w, 5, 22 - deck * 1.4, deckWhite, scene, true);
      for (let dx = -w / 2 + 4; dx < w / 2 - 2; dx += 6) for (const side of [-1, 1]) box(x - deck * 2 + dx, y, z + side * (11 - deck * 0.7), 4.4, 2.6, 0.5, glass);
    }
    for (const dx of [-14, 14]) { cylinder(x + dx, 44, z, 4.4, 14, funnel); cylinder(x + dx, 51.4, z, 4.6, 1.4, dark); }
    for (let dx = -70; dx < 74; dx += 8) box(x + dx, 13.8, z + 13.4, 0.2, 1.4, 0.2, steel);
    box(x - 60, 40, z, 1, 26, 1, deckWhite);
    for (let i = 0; i < 6; i++) box(x - 60 + 2.4, 32 + i * 2.2, z, 4.4, 0.3, 0.3, steel);
  }

  /** Container gantry: portal legs on rails, a boom and a stack beneath. */
  function gantryCrane(x: number, z: number) {
    for (const dx of [-13, 13]) for (const dz of [-11, 11]) { cylinder(x + dx, 17, z + dz, 1, 34, crane); solid(x + dx, z + dz, 2.4, 2.4); }
    for (const dx of [-13, 13]) { box(x + dx, 34.4, z, 3, 2.4, 25, crane); box(x + dx, 18, z, 1.4, 1.4, 23, crane); }
    box(x, 36.4, z, 30, 2.6, 6, crane);
    box(x + 26, 36.4, z, 26, 2, 5, crane);
    for (let n = 0; n < 8; n++) beam(new THREE.Vector3(x + 2, 44, z), new THREE.Vector3(x + 10 + n * 4, 37.6, z), 0.16, steel);
    cylinder(x, 45, z, 0.7, 15, crane);
    box(x + 14, 33.4, z, 5.4, 3.4, 5.4, dark);
    for (let dz = -1; dz <= 1; dz += 2) cylinder(x + 14, 28, z + dz * 1.6, 0.08, 8, steel);
  }

  /** A connected forested shoulder, with a direct stair and contour path. */
  function ridgePark(x: number, z: number) {
    // The terrain grid is cut at the stair strip, so the treads own its finish.
    for (let i = 1; i < HARBOURFRONT_RIDGE_STAIR.length; i++) {
      const a = HARBOURFRONT_RIDGE_STAIR[i - 1], b = HARBOURFRONT_RIDGE_STAIR[i];
      if (a.y === b.y) { box(x,a.y-.13,(a.z+b.z)/2,6,.26,a.z-b.z,stone); continue; }
      const count = Math.ceil((b.y - a.y) / .15), run = (a.z - b.z) / count;
      for (let n = 0; n < count; n++) {
        const top = a.y + (b.y - a.y) * (n + 1) / count;
        box(x, top - .10, a.z - (n + .5) * run, 6, .20, run, stone);
      }
      for (const dx of [-2.9, 2.9]) beam(new THREE.Vector3(x + dx, a.y + 1.05, a.z), new THREE.Vector3(x + dx, b.y + 1.05, b.z), .09, wood);
      for (let n=0;n<=4;n++) for(const dx of [-2.9,2.9]) {
        const y=a.y+(b.y-a.y)*n/4,pz=a.z+(b.z-a.z)*n/4;
        cylinder(x+dx,y+.525,pz,.065,1.05,wood);
      }
    }
    for (const side of [-1, 1]) {
      // Low retained outer edge and open view rail at the level lookout.
      box(x + side * 10.8, 21.4, -92, .45, 1.2, 16, stone);
      for (let dz = -7; dz <= 7; dz += 3) cylinder(x + side * 10.8, 22.5, -92 + dz, .08, 1.1, steel);
      box(x + side * 10.8, 23.05, -92, .1, .1, 16, steel);
    }
    coastalBench(kit, x - 5.6, z - 7, 22, true);
    coastalBench(kit, x + 5.2, z - 2, 22);
    const rest = HARBOURFRONT_RIDGE_REST;
    coastalBench(kit, rest.x - 2.4, rest.z, rest.y, false, true);
    // Forest grows from the shoulder, never from a repeated stack of blocks.
    for (const [px, pz, h] of [[-216,-64,9],[-216,-104,11],[-202,-120,10],[-164,-84,10],[-164,-114,11],[-202,-54,9],[-214,-82,10],[-216,-122,9],[-208,-132,10],[-174,-128,11],[-157,-106,9],[-158,-58,10],[-198,-44,8],[-198,-102,8],[-172,-62,9]]) {
      const base = harbourfrontGroundHeight(px,pz);
      cylinder(px, base+h/2, pz, .35, h, wood);
      for (const dx of [-2,2]) registerFoliageDrift(blob(px+dx,base+h,pz,4,3,4,leaf), base);
      kit.obstacles.push({minX:px-.4,maxX:px+.4,minZ:pz-.4,maxZ:pz+.4,minY:base,maxY:base+h});
    }
    sign('MOUNT FABER · RIDGE WALK', x, 24.4, z - 11, 20, 1.4, '#2f5140');
  }

  /**
   * Cable line: masts on a clear corridor, with the haul rope sagging between
   * them and cabins that run the whole polyline.
   */
  const cabins: THREE.Group[] = [];
  function cableRun() {
    for (const z of CABLE) {
      for (const dx of [-2.4, 2.4]) for (const dz of [-2.4, 2.4]) cylinder(CABLE_X + dx, 18, z + dz, 0.45, 36, steel);
      for (let y = 6; y < 36; y += 6) { box(CABLE_X, y, z, 5, 0.4, 0.4, steel); box(CABLE_X, y, z, 0.4, 0.4, 5, steel); }
      box(CABLE_X, 37, z, 9, 1.4, 7, steel); solid(CABLE_X, z, 6, 6);
      for (const dx of [-3.4, 3.4]) box(CABLE_X + dx, 38.4, z, 1.4, 1.2, 8, dark);
    }
    for (let i = 0; i < CABLE.length - 1; i++) {
      const from = CABLE[i], to = CABLE[i + 1];
      for (let n = 0; n < 10; n++) for (const dx of [-3.4, 3.4]) {
        const t0 = n / 10, t1 = (n + 1) / 10;
        beam(new THREE.Vector3(CABLE_X + dx, 37 - Math.sin(Math.PI * t0) * 5.4, from + (to - from) * t0),
          new THREE.Vector3(CABLE_X + dx, 37 - Math.sin(Math.PI * t1) * 5.4, from + (to - from) * t1), 0.1, steel);
      }
    }
    for (let i = 0; i < 5; i++) {
      const cabin = new THREE.Group();
      box(0, 0, 0, 5, 4.4, 5, i % 2 ? funnel : steel, cabin, true);
      box(0, 0.4, 0, 5.2, 2.4, 5.2, glass, cabin);
      box(0, 2.8, 0, 3.4, 0.6, 3.4, dark, cabin);
      cabin.position.set(CABLE_X + (i % 2 ? 3.4 : -3.4), 32, CABLE[0]);
      scene.add(cabin); cabins.push(cabin);
    }
  }

  /** Street-level station entrance under a glass shell. */
  function stationEntrance(x: number, z: number) {
    box(x, 1.6, z, 15, 3.2, 9, dark); solid(x, z, 15, 9);
    box(x, 3.8, z, 17, 0.4, 11, glass, scene, true);
    for (const dx of [-7, 7]) { cylinder(x + dx, 2, z - 4.8, 0.3, 4, steel); solid(x + dx, z - 4.8, 0.8, 0.8); }
    box(x, 1.8, z - 4.9, 14, 3.1, 0.14, glass);
    sign('NE1 / CC29  HARBOURFRONT', x, 5.2, z - 5.8, 15, 1.5, '#7b2b8f');
  }

  /**
   * Quay furniture. The promenade was the most exposed ground in the district:
   * four hundred metres of paving with nothing on it but a 1.3 m harbour wall,
   * so anyone crossing it was in the open for the whole run. Shelters, baggage
   * cages and planter walls give it something to break the line, spaced so the
   * promenade still reads as a promenade and stays driveable end to end.
   */
  function quayFurniture() {
    for (const [i, x] of [-215, -185, -155, -125, -95, -65, -35, -5, 32, 62, 88, 132].entries()) {
      if (i % 3 === 0) {
        // Passenger shelter: solid end panels and a back wall under a canopy.
        box(x, 2.5, 131.5, 9.4, 0.28, 5.2, steel, scene, true);
        for (const dx of [-4.3, 4.3]) { box(x + dx, 1.2, 131.5, 0.45, 2.4, 4.8, pale); solid(x + dx, 131.5, 0.7, 5); }
        box(x, 1.2, 133.5, 8.6, 2.4, 0.45, pale); solid(x, 133.5, 8.8, 0.7);
        for (const dx of [-2.2, 2.2]) box(x + dx, 0.75, 130.2, 3, 0.5, 1.2, plank);
      } else if (i % 3 === 1 && x < -110) {
        // Baggage cages off the ferry hall, stacked two high.
        for (let n = 0; n < 2; n++) {
          box(x + n * 3.4, 1.3 + n * 2.5, 131.2, 3.1, 2.5, 2.5, container[(i + n) % container.length], scene, true);
        }
        solid(x, 131.2, 3.3, 2.7); solid(x + 3.4, 131.2, 3.3, 2.7);
      } else if (i % 3 === 1) {
        // Visitor frontage: seats and low planting, not cargo cages by the mall.
        kit.standOn(box(x, .55, 131.8, 8, 1.1, 1.3, stone));
        for(const dx of [-2.5,0,2.5]) leafShape(blob(x+dx,1.5,131.8,1.5,.6,.65,fern));
        coastalBench(kit,x,129.8,.4);
      } else {
        // Planter wall, chest high, hedged along the top.
        kit.standOn(box(x, 0.7, 131.2, 10, 1.4, 2.1, stone));
        for (const dx of [-3, 0, 3]) leafShape(blob(x + dx, 1.9, 131.2, 1.9, 0.8, 0.95, dx ? leaf : fern));
      }
    }
  }

  /**
   * The boardwalk was fifty-six metres of eleven-metre-wide pier with water on
   * both sides and a checkpoint at the end — the one stretch you could not
   * leave. Planter beds and two shelter pods alternate along it, off-centre, so
   * the crossing has something to break behind without narrowing the lane.
   */
  function boardwalkCover() {
    for (const [i, z] of [144, 152, 160, 170, 178, 186].entries()) {
      const x = BOARDWALK_X + (i % 2 ? 4.2 : -4.2);
      if (i === 1 || i === 4) {
        // Shelter pod: a standing-height back panel with a light roof.
        box(x, 1.25, z, 2.6, 2.5, 4.4, plank, scene, true); solid(x, z, 2.8, 4.6);
        box(x + (i % 2 ? -1.6 : 1.6), 2.7, z, 3.4, 0.22, 4.8, steel);
      } else {
        kit.standOn(box(x, 0.75, z, 2.8, 1.4, 4.2, plank));
        leafShape(blob(x, 1.8, z, 1.2, 0.7, 1.9, fern));
      }
    }
  }

  /**
   * The green measured no usable cover at all — four tree trunks, and the
   * Queenstown checkpoint lands you in the middle of it. Shelters, a terraced
   * planter run and boulder clusters, in the idiom of the ridge walk that
   * continues south into Mount Faber.
   */
  function ridgeWalkCover() {
    // Four trail columns rather than two: the green is seventy-six metres
    // across, and a single file of shelters down the middle left most of it
    // as exposed as before.
    const columns = [-210, -196, -172, -158];
    for (const [row, z] of [-20, -2, 16, 34, 52, 70, 88, 104].entries()) {
      for (const [n, x] of columns.entries()) {
        if ((row + n) % 4 === 3 || EW_ROADS.some(road => Math.abs(z - road) < 12)) continue;
        const kind = (row * columns.length + n) % 3;
        if (kind === 0) {
          // Trailside shelter on a low plinth.
          box(x, 0.3, z, 7.6, 0.6, 6.6, stone); solid(x, z, 7.8, 6.8);
          box(x, 1.5, z - 2.6, 7, 2.4, 0.5, wood); box(x, 3, z, 8.4, 0.3, 7.4, plank, scene, true);
          for (const dx of [-3.2, 3.2]) cylinder(x + dx, 1.6, z + 3, 0.22, 3.2, wood);
        } else if (kind === 1) {
          // Terraced planter: two courses stepping across the slope.
          kit.standOn(box(x, 0.55, z, 9, 1.1, 2.4, stone));
          kit.standOn(box(x - 1.5, 1.35, z + 3.4, 6.4, 1.3, 2.2, stone));
          for (const dx of [-2.6, 0.4, 3]) leafShape(blob(x + dx, 2.2, z + 0.4, 1.8, 1, 1.2, dx > 0 ? fern : leaf));
        } else {
          // Boulder cluster left in the grass.
          for (const [dx, dz, r] of [[0, 0, 2.1], [3.4, 1.8, 1.6], [-3, 2.1, 1.4]] as const) {
            blob(x + dx, r * 0.55, z + dz, r, r * 0.85, r * 0.9, stone);
            solid(x + dx, z + dz, r * 1.7, r * 1.6);
          }
        }
      }
    }
  }

  /**
   * Gateway lawn: open grass that the practice range is laid out across, so
   * cover here has to stay clear of the firing lanes. Everything sits west of
   * x 162, east of x 200 or south of z 44 — outside the cone from the range
   * spawn to its furthest target, and clear of the helicopter's climb-out.
   */
  function gatewayYard() {
    for (const [i, z] of [-4, 16, 36, 56, 76, 96].entries()) for (const x of [152, 210]) {
      if (i % 2 === (x > 200 ? 1 : 0)) {
        // Container flats on the hardstanding, overflow from the terminal.
        for (let n = 0; n < 2; n++) box(x, 1.3 + n * 2.5, z + n * 0.4, 3, 2.5, 8.4, container[(i + n) % container.length], scene, true);
        solid(x, z, 3.2, 8.8);
      } else {
        box(x, 0.8, z, 2.6, 1.6, 7, concrete); solid(x, z, 2.8, 7.2);
      }
    }
    // Service compound short of the firing lanes, which begin at z 48.
    for (const [i, x] of [163, 176, 189, 200].entries()) {
      box(x, 1.4, 22 + (i % 2) * 12, 7.4, 2.8, 3, i % 2 ? pale : concrete, scene, true);
      solid(x, 22 + (i % 2) * 12, 7.6, 3.2);
    }
  }

  /**
   * Depot row: three sheds forty metres apart with nothing between them. Parked
   * trailers and pallet stacks on the apron in front, which is what the ground
   * in front of a distripark actually carries.
   */
  function depotYard() {
    for (const [i, x] of [-110, -82, -54, -26, 2, 30, 58, 86, 114, 142, 170, 198].entries()) {
      const z = -76 + (i % 2) * 10;
      if (i % 2) {
        box(x, 1.55, z, 11, 2.9, 2.6, i % 4 ? pale : concrete, scene, true); solid(x, z, 11.2, 2.8);
        for (const dx of [-3.6, 3.6]) cylinder(x + dx, 0.45, z + 1.5, 0.34, 0.9, dark);
      } else {
        for (let n = 0; n < 2; n++) box(x, 0.7 + n * 1.5, z, 4.4, 1.4, 3.4, container[(i + n) % container.length]);
        solid(x, z, 4.6, 3.6);
      }
    }
  }

  quayFurniture(); boardwalkCover(); ridgeWalkCover(); gatewayYard(); depotYard();

  steppedMall(60, 50);
  cruiseTerminal(-75, 50);
  liner(-40, 158);
  ridgePark(-185, -85);
  cableRun();
  stationEntrance(85, 106);

  // Wharf: apron, rails, two gantries and the container yard between them.
  box(180, 0.2, 160, 60, 0.4, 44, concrete);
  for (const dz of [-11, 11]) box(180, 0.42, 160 + dz, 58, 0.06, 1, steel);
  for (const z of [146, 174]) gantryCrane(180, z);
  /**
   * Stacks in rows along the quay with running lanes between them, which is
   * both how a terminal is laid out and the only thing that makes this end of
   * the district defensible. The previous row stepped by a fifth of its index,
   * so five eleven-metre boxes landed within eight metres of each other and
   * collided as one blob: the apron measured four per cent solid against a
   * zone description promising cover here. Rows avoid the gantry leg lines at
   * z 135/157/163/185, and the five-metre gaps in x stay wide enough to drive.
   */
  for (const [row, z] of [142, 152, 168, 178].entries()) {
    for (const [bay, x] of [156, 172, 188, 204].entries()) {
      // One gap per row, walked along, so no lane runs the full width unbroken.
      if ((bay + row) % 4 === 3) continue;
      for (let level = 0; level < 3 - (bay + row) % 2; level++) {
        box(x, 1.4 + level * 2.7, z, 11, 2.6, 2.6, container[(bay + row + level) % container.length]);
      }
      solid(x, z, 11.2, 2.8);
    }
  }

  // South band: terminal annexe, a car-park deck and a harbour depot.
  box(-75, 7, -105, 90, 14, 40, concrete, scene, true); solid(-75, -105, 90, 40);
  for (let dx = -38; dx < 40; dx += 7) for (const side of [-1, 1]) box(-75 + dx, 8, -105 + side * 20.4, 5.6, 8, 0.6, glass);
  box(60, 9, -105, 100, 18, 40, concrete, scene, true); solid(60, -105, 100, 40);
  for (let level = 0; level < 4; level++) for (let dx = -44; dx < 46; dx += 8) box(60 + dx, 3 + level * 4.4, -85.4, 6, 0.7, 0.6, stone);
  for (const side of [-1, 1]) box(60, 18.6, -105 + side * 18, 102, 1.6, 5, stone);
  box(180, 6, -105, 60, 12, 40, pale, scene, true); solid(180, -105, 60, 40);
  for (let dx = -24; dx < 26; dx += 8) { box(180 + dx, 4.4, -85.1, 6, 8, 0.5, dark); box(180 + dx, 9.4, -84.2, 6.6, 1.2, 0.9, orange); }
  sign('HARBOUR DEPOT', 180, 11.4, -84.4, 26, 2.2, '#2f4a56');

  // Ridge lawn, the east park that carries the range, and perimeter planting.
  box(-185, 0.18, 50, 50, 0.35, 100, lawn);
  for (const z of [10, 90]) { tree(-203, z, 9, wood, leaf); tree(-167, z - 6, 8, wood, fern); }
  box(180, 0.18, 50, 60, 0.35, 100, lawn);
  for (const z of [8, 94]) { tree(156, z, 9, wood, leaf); tree(204, z - 4, 8, wood, fern); }
  for (const z of [20, 80]) { kit.standOn(box(206, 0.85, z, 3.4, 0.22, 1.2, wood)); }
  for (let z = -170; z <= 170; z += 30) if (Math.abs(z - 160) > 30) { tree(-EDGE_X - 16, z, 8, wood, leaf); tree(EDGE_X + 16, z, 8, wood, fern); }
  for (let x = -200; x <= 200; x += 34) tree(x, -EDGE_Z - 16, 8, wood, leaf);

  const pedestrians = ['#eae8da', '#6f95a6', '#a8563a', '#5b8a4c'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-40 + index * 26, 133, shirt, skin, dark), walker(BOARDWALK_X, 144 + index * 11, shirt, skin, dark)]);
  const car = kit.car(mat('#7d97a4'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(HARBOURFRONT_STAMPS, orange);
  // Trees in the grass verges, bollards at the zebras.
  streets.furnish({ clear: gridKeepClear('harbourfront', [HARBOURFRONT_SPAWN, ...HARBOURFRONT_STAMPS, { x: 88, z: -12 }]), tree: (x, z, species) => tree(x, z, [9, 8, 9][species], wood, [leaf, fern, leaf][species]) });
  scene.userData.districtFeatures = ['white-wave-retail-frontage', 'rooftop-water-deck', 'quay-amphitheatre', 'wave-vault-hall', 'boarding-gangways', 'raked-liner-hull', 'portal-gantry-boom', 'container-yard-rows', 'ridge-terraces', 'cable-span-cabins'];
  scene.userData.referenceFeatures = ['vivocity-white-waterfront-balcony-rails', 'vivocity-restaurant-colonnade-pergola'];

  const ground = buildCoastalGround('harbourfront'); scene.add(ground.mesh);
  scene.userData.groundDesign = { type: 'level-quay-and-wooded-ridge', sources: COASTAL_GROUND_SOURCES, surveyed: false };
  // Levolution (docs/LEVOLUTION.md): a rain tree west of the gateway crossing comes down east across the court's middle, between the two teams.
  stageTree(kit, 'gateway-tree', 165, 64, Math.PI / 2, 13);
  const world = withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      const total = CABLE[CABLE.length - 1] - CABLE[0];
      cabins.forEach((cabin, index) => {
        const travel = ((time * 7 + index * total / 5) % (total * 2));
        const along = travel < total ? travel : total * 2 - travel;
        cabin.position.z = CABLE[0] + along;
        const leg = Math.min(CABLE.length - 2, Math.max(0, CABLE.findIndex(z => z > cabin.position.z) - 1));
        const t = (cabin.position.z - CABLE[leg]) / (CABLE[leg + 1] - CABLE[leg]);
        cabin.position.y = 33 - Math.sin(Math.PI * t) * 5.4;
      });
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = 144 + ((time * 0.9 + index * 9) % 44); person.rotation.y = Math.PI; }
        else { person.position.x = -60 + ((time * 1.3 + index * 27) % 160); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [
  {
    "id": "vivocity-inhabited-podium",
    "name": "VivoCity galleries and Sky Park",
    "note": "The existing mall is opened into an inhabited three-level atrium reaching its actual rendered roof; the route arrangement is an authored compression, not a surveyed interior.",
    "floors": [
      {
        "id": "vivo-7-west",
        "x": 18.0,
        "z": 50,
        "y": 7,
        "width": 12,
        "depth": 96,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-7-east",
        "x": 102.0,
        "z": 50,
        "y": 7,
        "width": 12,
        "depth": 96,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-7-north",
        "x": 60,
        "z": 8.0,
        "y": 7,
        "width": 72,
        "depth": 12,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-7-south",
        "x": 60,
        "z": 92.0,
        "y": 7,
        "width": 72,
        "depth": 12,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-14-west",
        "x": 18.0,
        "z": 50,
        "y": 14,
        "width": 12,
        "depth": 96,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-14-east",
        "x": 102.0,
        "z": 50,
        "y": 14,
        "width": 12,
        "depth": 96,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-14-north",
        "x": 60,
        "z": 8.0,
        "y": 14,
        "width": 72,
        "depth": 12,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-14-south",
        "x": 60,
        "z": 92.0,
        "y": 14,
        "width": 72,
        "depth": 12,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-21.6-west",
        "x": 18.0,
        "z": 50,
        "y": 21.6,
        "width": 12,
        "depth": 96,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-21.6-east",
        "x": 102.0,
        "z": 50,
        "y": 21.6,
        "width": 12,
        "depth": 96,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-21.6-north",
        "x": 60,
        "z": 8.0,
        "y": 21.6,
        "width": 72,
        "depth": 12,
        "color": "#e6e4da"
      },
      {
        "id": "vivo-21.6-south",
        "x": 60,
        "z": 92.0,
        "y": 21.6,
        "width": 72,
        "depth": 12,
        "color": "#e6e4da"
      }
    ],
    "connections": [
      {
        "id": "vivo-street-to-gallery",
        "from": {
          "x": 49,
          "y": 0,
          "z": 14
        },
        "to": {
          "x": 49,
          "y": 7,
          "z": 86
        },
        "width": 7,
        "stairs": true
      },
      {
        "id": "vivo-gallery-to-dining",
        "from": {
          "x": 71,
          "y": 7,
          "z": 86
        },
        "to": {
          "x": 71,
          "y": 14,
          "z": 14
        },
        "width": 7,
        "stairs": true
      },
      {
        "id": "vivo-dining-to-skypark",
        "from": {
          "x": 49,
          "y": 14,
          "z": 14
        },
        "to": {
          "x": 49,
          "y": 21.6,
          "z": 86
        },
        "width": 7,
        "stairs": true
      },
      {
        "id": "vivo-second-ground-entry",
        "from": {
          "x": 88,
          "y": 0,
          "z": -18
        },
        "to": {
          "x": 88,
          "y": 7,
          "z": 2
        },
        "width": 6,
        "stairs": true
      }
    ],
    "fixtures": [
      {
        "x": 21,
        "y": 7.7,
        "z": 50,
        "width": 5,
        "height": 1.4,
        "depth": 10,
        "color": "#6f895e"
      },
      {
        "x": 99,
        "y": 14.7,
        "z": 50,
        "width": 5,
        "height": 1.4,
        "depth": 10,
        "color": "#6f895e"
      }
    ]
  }
]);
  const dispose = world.dispose;
  world.dispose = () => { ground.dispose(); dispose(); };
  return world;
}
