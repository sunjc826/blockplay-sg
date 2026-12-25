import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TOA_PAYOH_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalRoutes } from './vertical-routes';
import { withVerticalPlaces } from './vertical-places';
import { TOA_PAYOH_GROUND_PLACES, addToaPayohSocialDetails, toaPayohGroundHeight } from './toa-payoh-ground';
import { stageCanopy, stageFlood, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { slabPoint, waterRows } from './yishun-layout';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { clearOfPassages } from './passages';
import { insideToaPayohWater, toaPayohRing, TOA_PAYOH_AMPHITHEATRE, TOA_PAYOH_AREAS, TOA_PAYOH_CLUB, TOA_PAYOH_COURTS, TOA_PAYOH_DRAGON, TOA_PAYOH_DRAGON_PRECINCT, TOA_PAYOH_FOOD_CENTRE, TOA_PAYOH_GRANDSTAND, TOA_PAYOH_HARD_COURT, TOA_PAYOH_HUB, TOA_PAYOH_HUB_ATRIUM, TOA_PAYOH_HUB_CORNER, TOA_PAYOH_HUB_PODIUM, TOA_PAYOH_HUB_TOWERS, TOA_PAYOH_INTERCHANGE, TOA_PAYOH_KERBED, TOA_PAYOH_LAND, TOA_PAYOH_LIBRARY, TOA_PAYOH_LOOKOUT, TOA_PAYOH_MARKET_CAR_PARK, TOA_PAYOH_MARKET_HALL, TOA_PAYOH_MONASTERY, TOA_PAYOH_MONASTERY_HALLS, TOA_PAYOH_OPERA_STAGE, TOA_PAYOH_PAGODA, TOA_PAYOH_PARK, TOA_PAYOH_PAVILION, TOA_PAYOH_POINT_BLOCKS, TOA_PAYOH_POND, TOA_PAYOH_POOLS, TOA_PAYOH_POOL_DECK, TOA_PAYOH_POOL_STAND, TOA_PAYOH_RANGE, TOA_PAYOH_SCHOOL, TOA_PAYOH_SCHOOL_FIELD, TOA_PAYOH_SHOP_ROWS, TOA_PAYOH_SLABS, TOA_PAYOH_SLAB_FOOT, TOA_PAYOH_SPORTS_HALL, TOA_PAYOH_STATION, TOA_PAYOH_STREETS, TOA_PAYOH_STREET_LAND, TOA_PAYOH_TEMPLE, TOA_PAYOH_TRACK, TOA_PAYOH_Y_BLOCK, type Rect, type ToaPayohSlab } from './toa-payoh-layout';
export { TOA_PAYOH_MAP_ROADS } from './toa-payoh-layout';

// In the precinct courtyard, looking across the sand pit at the dragon.
export const TOA_PAYOH_SPAWN = { x: 50, z: -2, yaw: Math.PI / 2 };
/** The ground's height: the carriageways a kerb below the pavements, and the district's own raised paths and decks
 * off them. */
export const TOA_PAYOH_BOUNDS = { minX: -255, maxX: 255, minZ: -210, maxZ: 210, groundHeight: (x: number, z: number) => TOA_PAYOH_KERBED.height(x, z) || toaPayohGroundHeight(x, z) };
export { TOA_PAYOH_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Toa Payoh, rebuilt in December 2026 from the `town` level plan
 * (src/plans/toa-payoh-town.ts): Toa Payoh Central with the HDB Hub over its bus interchange, the station at the foot
 * of a pedestrian mall and the library on a square; Lorong 6 bending between Central and the Town Park and on round
 * the dragon playground; the Lorong 8 market and food centre; Shuang Lin Monastery and its pagoda; the stadium and
 * the swimming complex; a temple with its opera stage; and first-generation slab blocks round courts. The ground is
 * data in toa-payoh-layout.ts. The dragon court, the lookout, the park's paver path and the Y-shaped block stand as
 * they did. Everything new is drawn from general knowledge (docs/TOA-PAYOH.md).
 */
export function buildToaPayohScene() { return takeAllSteps(buildToaPayohSteps()); }
/** The district's building, able to stop between its sections (district-standby.ts). */
export function* buildToaPayohSteps() {
  const kit = createSceneKit({ look: 'heartland',
    background: '#ccd8dc', fogNear: 290, fogFar: 880,
    sun: { x: 120, y: 205, z: -130 }, shadow: { extent: 260, far: 670 },
    hemisphere: { sky: '#f4f7f9', ground: '#787564', intensity: 1.8 },
    module: true,
  });
  const { scene, box, cylinder, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#e9e7d8'), paving = mat('#bbb6a9');
  const water = kit.water('pond', { relief: .25 }), poolWater = kit.water('pool');
  const concrete = mat('#aaa99f'), pale = mat('#e7e1d3'), stone = mat('#b4b3aa'), dark = mat('#36434a');
  const glass = mat('#6f95a6', 0.22, 0.32), steel = roundMetalBars(mat('#b0b8bb', 0.28, 0.55)), wood = mat('#7b6148');
  const scale1 = mat('#b8453a'), scale2 = mat('#d8a02a'), scale3 = mat('#e6e0d2');
  const teal = mat('#2f7b84'), rust = mat('#a8563a'), leaf = mat('#45713e');
  const orange = mat('#f0a044'), skin = mat('#b18c71'), terra = mat('#b0644a');
  const ochre = mat('#d9b86a'), jade = mat('#3f7d5c'), vermilion = mat('#b23a2c');
  const bands = ['#e3d9c0', '#b7c6bc', '#d9c3a6', '#a9bccb', '#cfc3a4'].map(color => mat(color));
  yield;
  // Every shop under the flats, down the mall and in the Hub's podium is a run of shop units (world-night-lights).
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['kopitiam', 'provisionShop', 'clinic', 'salon', 'tuition', 'bakery'];

  // Ground. The town is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways a
  // kerb down, with kerbs, verges, footways and road paint. Every square and walk of the plan is laid flat on the
  // grass and, like the grass, stops at the kerb (toa-payoh-layout.ts). Nothing here collides. Flat layers a few
  // centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, TOA_PAYOH_KERBED, {
    key: 'toa-payoh', land: TOA_PAYOH_STREET_LAND, tarmac: mat('#565c5f', .9), water: insideToaPayohWater,
    within: (x, z) => Math.abs(x) < 253 && Math.abs(z) < 208,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const turf = layer('#9db476', 1), square = layer('#c9c2b0', 2), pavement = layer('#bdbcae', 3), lane = layer('#ddd6c4', 4), rubber = layer('#4c8ca0', 4), tarmac = layer('#565c5f', 5), track = layer('#b5553f', 6);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  yield;
  // The land is one sheet with the pond and the two pools cut out of it, so nothing lies under the water and each
  // gets a modelled bed.
  {
    const land = shapeOf(TOA_PAYOH_LAND); land.holes.push(shapeOf(TOA_PAYOH_POND), ...TOA_PAYOH_POOLS.map(pool => shapeOf(rectOutline(pool))));
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#7d9661'));
    // Its outline, with the water and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  yield;
  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number, holes: readonly (readonly PlanPoint[])[] = []) {
    const shape = shapeOf(outline); for (const hole of holes) shape.holes.push(shapeOf(hole));
    const part = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const roads = TOA_PAYOH_STREETS.filter(street => street.kind === 'road');
  flat(planOutline({ outline: TOA_PAYOH_PARK }), turf, .002, [TOA_PAYOH_POND]);
  flat(rectOutline(TOA_PAYOH_SCHOOL_FIELD), turf, .002);
  flat(rectOutline(TOA_PAYOH_TRACK), turf, .002);
  for (const area of TOA_PAYOH_AREAS) flat(planOutline(area), square, .004, area.id === 'pool-deck' ? TOA_PAYOH_POOLS.map(rectOutline) : []);
  for (const [x, z] of TOA_PAYOH_COURTS) flat([[x - 9, z - 7], [x + 9, z - 7], [x + 9, z + 7], [x - 9, z + 7]], rubber, .014);
  yield;
  // Under every block and shop row the void deck is paved, with an apron a metre wide round it.
  for (const block of [...TOA_PAYOH_SLABS, ...TOA_PAYOH_POINT_BLOCKS, ...TOA_PAYOH_SHOP_ROWS]) flat(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => slabPoint(block, a * (block.long / 2 + 1), b * (block.deep / 2 + (b > 0 && block.deep === 13 ? 2.4 : 1)))), pavement, .006);
  for (const street of TOA_PAYOH_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), lane, .012);
  yield;
  // The bus bays with their apron on Lorong 6 and the market's car park are tarmac; the club's hard court is painted.
  flat([[TOA_PAYOH_INTERCHANGE.minX, TOA_PAYOH_INTERCHANGE.minZ + 4], [TOA_PAYOH_INTERCHANGE.maxX, TOA_PAYOH_INTERCHANGE.minZ + 4], [TOA_PAYOH_INTERCHANGE.maxX, -113.5], [TOA_PAYOH_INTERCHANGE.minX, -113.5]], tarmac, .016);
  flat(rectOutline(TOA_PAYOH_MARKET_CAR_PARK), tarmac, .016);
  flat(rectOutline(TOA_PAYOH_HARD_COURT), rubber, .014);
  for (const [i, [material, parts]] of [...pieces].entries()) {
    const mesh = new THREE.Mesh(geo(yield* streets.offRoadSteps(`layer-${i}`, mergeGeometries(parts, false)!)), material);
    // Draped paving: ground cover keeps grass off exactly where it lies and leaves its height alone.
    mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
    ownRaycasts.push(lazyRaycast(mesh));
    yield 'ground';
  }
  yield;
  /** A box turned on the spot. */
  const turned = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, material: THREE.Material, shadow = false) => { const mesh = box(x, y, z, w, h, d, material, scene, shadow); mesh.rotation.y = yaw; return mesh; };
  yield;
  /** A convex outline that stops a walker, up to `maxY` when it is given. */
  const footprint = (corners: readonly PlanPoint[], maxY?: number) => {
    const points = corners.map(([x, z]) => ({ x, z }));
    kit.obstacles.push({ minX: Math.min(...points.map(q => q.x)), maxX: Math.max(...points.map(q => q.x)), minZ: Math.min(...points.map(q => q.z)), maxZ: Math.max(...points.map(q => q.z)), footprint: points, ...(maxY === undefined ? {} : { minY: 0, maxY }) });
  };
  yield;
  /** Something low to crouch behind: `h` metres tall, and a shot goes over it. */
  const low = (x: number, z: number, w: number, d: number, h: number) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: 0, maxY: h });
  yield;
  /** Upper floors over open ground: they stop a flight and a climb, not a walk. */
  const overhead = (r: Rect, minY: number, maxY: number) => (scene.userData.traversalObstacles ??= []).push({ ...r, minY, maxY });
  yield;
  /** A wall or a block by its rectangle, standing on the ground. */
  const wall = (r: Rect, h: number, material: THREE.Material, shadow = true) => { box((r.minX + r.maxX) / 2, h / 2, (r.minZ + r.maxZ) / 2, r.maxX - r.minX, h, r.maxZ - r.minZ, material, scene, shadow); solid((r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2, r.maxX - r.minX, r.maxZ - r.minZ); };
  yield;
  /** A post that holds a roof up and stops a round. */
  const post = (x: number, z: number, h: number, material: THREE.Material = concrete, r = .3) => { cylinder(x, h / 2, z, r, h, material); solid(x, z, r * 2 + .1, r * 2 + .1); };
  yield;
  /** A planter: a concrete trough with a clipped hedge in it, waist high. */
  const planter = (x: number, z: number, w: number, d: number) => { box(x, .3, z, w, .6, d, concrete); box(x, .85, z, w - .3, .5, d - .3, leaf); low(x, z, w, d, 1.1); };
  yield;
  /** A bench of timber slats, knee high. */
  const bench = (x: number, z: number, along: 'x' | 'z' = 'x') => { const [w, d] = along === 'x' ? [3, .7] : [.7, 3]; box(x, .25, z, w, .5, d, wood); low(x, z, w, d, .5); };
  yield;
  /** A small building you cannot enter: a kiosk, a bin centre, a ticket office. */
  const hut = (x: number, z: number, w: number, d: number, h: number, wallMat: THREE.Material, roof: THREE.Material) => { box(x, h / 2, z, w, h, d, wallMat, scene, true); box(x, h + .15, z, w + .8, .3, d + .8, roof); solid(x, z, w, d); };
  yield;
  /** A parked car: `along` is the axis it points down. */
  const parked = (x: number, z: number, along: 'x' | 'z', paint: THREE.Material) => {
    const [w, d] = along === 'x' ? [4.4, 1.8] : [1.8, 4.4];
    box(x, .75, z, w, 1, d, paint, scene, true); box(x, 1.5, z, along === 'x' ? 2.4 : 1.6, .6, along === 'x' ? 1.6 : 2.4, dark); low(x, z, w, d, 1.5);
  };
  yield;
  /** A bus standing in its bay. */
  const busRed = mat('#c8443a');
  const bus = (x: number, z: number, along: 'x' | 'z') => {
    const [w, d] = along === 'x' ? [11.5, 2.55] : [2.55, 11.5];
    box(x, 1.75, z, w, 2.9, d, busRed, scene, true); box(x, 2.2, z, w + .1, 1, d + .1, dark); box(x, .25, z, w - (along === 'x' ? 2.5 : .15), .5, d - (along === 'x' ? .15 : 2.5), dark); solid(x, z, w, d);
  };
  yield;
  /** A pitched roof of two planes over a rectangle, with its ridge along x or z, and a vent strip on the ridge. */
  const pitched = (r: Rect, eaves: number, rise: number, ridge: 'x' | 'z', tile: THREE.Material, over = 1.5) => {
    const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, w = r.maxX - r.minX, d = r.maxZ - r.minZ;
    const half = (ridge === 'x' ? d : w) / 2 + over, slope = Math.atan2(rise, half), run = Math.hypot(half, rise);
    for (const side of [-1, 1]) {
      const plane = ridge === 'x' ? box(cx, eaves + rise / 2, cz + side * half / 2, w + over * 2, .35, run, tile, scene, true) : box(cx + side * half / 2, eaves + rise / 2, cz, run, .35, d + over * 2, tile, scene, true);
      if (ridge === 'x') plane.rotation.x = side * slope; else plane.rotation.z = -side * slope;
    }
    if (ridge === 'x') box(cx, eaves + rise + .2, cz, w + over * 2, .5, 1.2, tile); else box(cx, eaves + rise + .2, cz, 1.2, .5, d + over * 2, tile);
    // A fascia along each eave, so the roof has an edge when it is seen from the ground.
    for (const side of [-1, 1]) { if (ridge === 'x') box(cx, eaves + .1, cz + side * (half - .2), w + over * 2, .6, .4, tile); else box(cx + side * (half - .2), eaves + .1, cz, .4, .6, d + over * 2, tile); }
  };
  yield;
  /** How far a point is from the nearest carriageway's kerb: negative on a road or its pavement. */
  const roadLines = roads.map(street => ({ half: street.width / 2 + streetPavement(street), line: planPath(street, 4) }));
  const kerbDistance = (x: number, z: number) => Math.min(...roadLines.map(({ half, line }) => {
    let best = Infinity;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return best - half;
  }));
  const inside = (outline: readonly PlanPoint[], x: number, z: number) => { let hit = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; } return hit; };
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const boundsOf = (outline: readonly PlanPoint[]): Rect => ({ minX: Math.min(...outline.map(p => p[0])), maxX: Math.max(...outline.map(p => p[0])), minZ: Math.min(...outline.map(p => p[1])), maxZ: Math.max(...outline.map(p => p[1])) });
  yield;
  /** Ground a tree must keep off: the dragon court, the park's pond, walks and lookout, the Y-shaped block, the
   * paved squares, the arenas' rings, the fields, the practice range and where a player arrives. */
  const parkPaths: readonly Rect[] = [{ minX: -222, maxX: -214, minZ: -91, maxZ: -1 }, { minX: -217, maxX: -148, minZ: -91, maxZ: -35 }, { minX: -190, maxX: -170, minZ: -32, maxZ: -8 }];
  const keepClear: readonly Rect[] = [TOA_PAYOH_DRAGON_PRECINCT, ...parkPaths, { minX: -99, maxX: -41, minZ: 33, maxZ: 91 }, ...TOA_PAYOH_AREAS.map(area => boundsOf(area.outline)),
    ...([[-116, -147], [-86, -140], [-62, -143], [182, -151], [182, -173], [182, -120.5], [-107, -46], [-30.5, -52]] as const).map(([x, z]) => ({ minX: x - 6, maxX: x + 6, minZ: z - 6, maxZ: z + 6 })),
    // Where the large arena's teams start, on the lawns by Lorong 6 and Jalan Toa Payoh.
    { minX: -104, maxX: -54, minZ: -112, maxZ: -97 }, { minX: -104, maxX: -54, minZ: -4, maxZ: 5 },
    TOA_PAYOH_SCHOOL_FIELD, TOA_PAYOH_TRACK, { minX: TOA_PAYOH_SPAWN.x - 5, maxX: TOA_PAYOH_SPAWN.x + 5, minZ: TOA_PAYOH_SPAWN.z - 5, maxZ: TOA_PAYOH_SPAWN.z + 5 }];
  const treeSpots: PlanPoint[] = [];
  const walkLines = TOA_PAYOH_STREETS.filter(street => street.kind === 'walk').map(street => planPath(street, 3));
  yield;
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. Refused where it would stand
   * on a road, in the water, against a building, on a stamp or within reach of another tree. */
  const shade = (x: number, z: number, height: number, species: 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelutong-young' = 'rain-tree', force = false) => {
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if (!force && (!clearOfPassages('toa-payoh', x, z, 2.5) || Math.abs(x) > 248 || Math.abs(z) > 204 || kerbDistance(x, z) < 1.5 || insideToaPayohWater(x, z) || keepClear.some(r => within(r, x, z, 1))
      || kit.obstacles.some(o => x > o.minX - 2.5 && x < o.maxX + 2.5 && z > o.minZ - 2.5 && z < o.maxZ + 2.5)
      || TOA_PAYOH_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 9)
      || walkLines.some(line => line.some(([px, pz]) => Math.hypot(px - x, pz - z) < 3.2)))) return false;
    kit.plant(species, x, z, height); solid(x, z, .9, .9); treeSpots.push([x, z]); return true;
  };

  /**
   * First-generation slab of the dragon court: a long block whose access decks run the full length as projecting
   * bands. Its lower floors are the playable galleries (the vertical place below).
   */
  function earlySlab(x: number, z: number, length: number, height: number, facing: 1 | -1 = 1) {
    box(x, height / 2 + 3.4, z, length, height, 13, pale, scene, true);
    (scene.userData.traversalObstacles ??= []).push({ minX: x - length / 2, maxX: x + length / 2, minZ: z - 6.5, maxZ: z + 6.5, minY: 3.4, maxY: height + 3.4 });
    for (const dx of [-length / 2 + 4, 0, length / 2 - 4]) for (const dz of [-5, 5]) { box(x + dx, 1.7, z + dz, 2.2, 3.4, 2.2, concrete); solid(x + dx, z + dz, 2.6, 2.6); kit.obstacles.at(-1)!.maxY = 3.4; }
    box(x, 3.6, z, length, 0.6, 15, concrete);
    for (let level = 3; level < Math.floor(height / STOREY); level++) {
      const y = 5.4 + level * STOREY, band = bands[(level + Math.abs(Math.round(x / 40))) % bands.length];
      // Access deck: slab, balustrade and the bay divisions behind it.
      box(x, y - 1.2, z + facing * 7.4, length, 0.4, 2.4, concrete);
      box(x, y - 0.2, z + facing * 8.4, length, 1.1, 0.3, band);
      for (let dx = -length / 2 + 3; dx < length / 2 - 1; dx += 4.2) {
        box(x + dx, y, z + facing * 6.6, 3.2, 2.4, 0.4, glass);
        box(x + dx + 2.1, y, z + facing * 6.7, 0.5, 2.6, 0.5, pale);
      }
      for (let dx = -length / 2 + 6; dx < length / 2 - 2; dx += 8.4) box(x + dx, y, z - facing * 6.7, 2.6, 1.8, 0.4, glass);
    }
    for (const floor of [4.2, 8.4]) {
      for (const side of [-1, 1]) for (let dx = -length / 2 + 7; dx < length / 2 - 4; dx += 12) {
        box(x + dx, floor + 1.2, z + side * 6.56, 1.5, 2.4, .1, dark);
        box(x + dx + 4, floor + 1.6, z + side * 6.58, 3.6, 1.4, .12, glass);
      }
    }
    box(x, height + 4, z, length + 2, 1.2, 15, stone);
  }

  /** Point block on a Y plan: three wings off a central core. */
  function yBlock(x: number, z: number, height: number) {
    box(x, height / 2 + 3, z, 13, height, 13, concrete, scene, true); solid(x, z, 13, 13);
    for (let wing = 0; wing < 3; wing++) {
      const angle = wing * Math.PI * 2 / 3 + Math.PI / 6;
      const wx = x + Math.cos(angle) * 15, wz = z + Math.sin(angle) * 15;
      const arm = box(wx, height / 2 + 3, wz, 20, height, 12, pale, scene, true);
      arm.rotation.y = -angle; solid(wx, wz, 16, 16);
      for (let y = 6; y < height + 2; y += 3.2) {
        const band = bands[(Math.round(y / 3.2) + wing) % bands.length];
        const face = box(wx + Math.cos(angle) * 6.2, y, wz + Math.sin(angle) * 6.2, 18, 2.2, 0.5, band);
        face.rotation.y = -angle;
        for (const s of [-1, 1]) {
          const side = box(wx + Math.cos(angle + s * Math.PI / 2) * 6.2, y, wz + Math.sin(angle + s * Math.PI / 2) * 6.2, 18, 2.2, 0.5, glass);
          side.rotation.y = -angle + Math.PI / 2;
        }
      }
      box(wx, height + 4, wz, 22, 1.2, 14, stone).rotation.y = -angle;
    }
    cylinder(x, height + 7, z, 2.4, 6, concrete);
    for (const dx of [-4, 4]) box(x + dx, height + 5.4, z, 2.4, 2.6, 6, steel);
  }

  /** Dragon over its sand pit: a mosaic head, arched spine and a tail. */
  function dragonPlayground(x: number, z: number) {
    // Shared ground place supplies the sand finish and walking height.
    for (let i = 0; i < 40; i++) {
      const a = i * 0.9, r = 20 + (i % 3) * 3;
      box(x + Math.cos(a) * r, 0.34, z + Math.sin(a) * r * 0.7, 2.4, 0.04, 2.4, i % 2 ? paving : stone);
    }
    // Head: a blunt mass with mosaic bands, brows and a grinning mouth.
    box(x - 20, 2.6, z, 7, 5.2, 6.4, scale1, scene, true); solid(x - 20.55, z, 8.3, 6.6);
    for (let band = 0; band < 4; band++) box(x - 20, 1.4 + band * 1.3, z, 7.2, 0.5, 6.6, band % 2 ? scale2 : scale3);
    for (const dz of [-2, 2]) { box(x - 23.4, 4.2, z + dz, 1.6, 1.2, 1.6, scale3); box(x - 23.8, 4.2, z + dz, 0.8, 0.7, 0.8, dark); }
    box(x - 23.6, 1.6, z, 1.6, 1.4, 5.4, scale3);
    for (const dz of [-2.4, 0, 2.4]) box(x - 24.2, 2.2, z + dz, 0.9, 0.5, 0.9, white);
    // Spine: segments arching up and down, with rungs you climb between.
    for (let n = 0; n < 11; n++) {
      const sx = x - 14 + n * 3.4, rise = Math.sin(n / 10 * Math.PI * 2) * 1.9;
      const hoop = new THREE.Mesh(geo(new THREE.TorusGeometry(2.4, 0.42, 5, 12, Math.PI)), n % 2 ? scale1 : scale2);
      hoop.position.set(sx, 1.6 + rise, z); hoop.rotation.y = Math.PI / 2; scene.add(hoop);
      solid(sx, z, 1.4, 5.2);
      if (n < 10) for (const dz of [-2.2, 2.2]) cylinder(sx + 1.7, 1.5 + rise, z + dz, 0.12, 3.2, dark).rotation.z = Math.PI / 2;
      box(sx, 3.6 + rise, z, 1.1, 1, 1.1, scale3);
    }
    // Tail: three tapering blocks, and the slide that runs off the last one.
    for (let n = 0; n < 3; n++) { box(x + 24 + n * 3, 1.4 - n * 0.3, z, 3, 2.2 - n * 0.5, 4 - n, n % 2 ? scale2 : scale1); solid(x + 24 + n * 3, z, 3, 4 - n); }
    const slide = box(x + 33, 1.2, z, 8, 0.3, 2.6, scale3, scene, true); slide.rotation.z = -0.24;
    for (const dz of [-1.5, 1.5]) box(x + 33, 1.8, z + dz, 8, 0.9, 0.3, scale3);
    for (const [dx, dz] of [[-6, -14], [10, -14], [-6, 14], [10, 14]] as const) {
      cylinder(x + dx, 1.6, z + dz, 0.16, 3.2, dark); solid(x + dx, z + dz, 0.5, 0.5);
      if (dz < 0) box(x + dx + 8, 3.1, z + dz, 16, 0.18, 0.18, dark);
    }
    sign('DRAGON PLAYGROUND', x, 2.8, z - 18, 26, 2.2, '#8a3a2a');
  }

  /** Town Park's modernist lookout has open decks and a broad flat cap.
   * Dimensions are compressed, not a measured restoration model.
   */
  function lookoutTower(x: number, z: number) {
    const tower = mat('#d8d5c6'), rail = mat('#8d9991');
    solid(x, z, 9, 9);
    // Slender open frame around a central stair, with hexagonal platforms.
    for (let n = 0; n < 6; n++) {
      const a = n * Math.PI / 3;
      box(x + Math.cos(a) * 3.8, 11, z + Math.sin(a) * 3.8, 0.8, 22, 0.8, tower);
    }
    for (const y of [7, 14, 21]) {
      const deck = new THREE.Mesh(geo(new THREE.CylinderGeometry(6.8, 6.8, 0.6, 6)), tower);
      deck.position.set(x, y, z); scene.add(deck);
      for (let n = 0; n < 6; n++) {
        const a = n * Math.PI / 3;
        const panel = box(x + Math.cos(a) * 5.6, y + 1, z + Math.sin(a) * 5.6, 6.5, 1.4, 0.2, rail);
        panel.rotation.y = Math.PI / 2 - a;
      }
    }
    for (let flight = 0; flight < 6; flight++) {
      const stair = box(x + (flight % 2 ? 1.4 : -1.4), 1.8 + flight * 3.5, z, 2.6, 0.28, 6.8, tower);
      stair.rotation.x = (flight % 2 ? -1 : 1) * 0.48;
    }
    const cap = new THREE.Mesh(geo(new THREE.CylinderGeometry(8.2, 7.8, 0.8, 6)), tower);
    cap.position.set(x, 24, z); scene.add(cap);
    for (let n = 0; n < 6; n++) {
      const a = n * Math.PI / 3;
      cylinder(x + Math.cos(a) * 5.6, 22.7, z + Math.sin(a) * 5.6, 0.16, 2.6, rail);
    }
    sign('TOWN PARK LOOKOUT', x, 3.4, z - 10, 24, 2.1, '#2f5140');
  }

  // Flats. A first-generation slab: a void deck you can walk through under ten or so floors, an access corridor down
  // one long face behind a coloured balustrade, and a stair tower at each end. A lift lobby fills the middle of its
  // foot and, under the longer blocks, a shop fills one end, so a block hides a person standing behind it. A bench
  // and a notice board stand in the open end. The upper floors do not wall off the ground.
  function flats(slab: ToaPayohSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, deck = TOA_PAYOH_SLAB_FOOT.deck, band = bands[index % bands.length];
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(slab, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const foot = (u0: number, u1: number, v0: number, v1: number, maxY?: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(slab, u, v)), maxY);
    const bays = Math.max(2, Math.round((slab.long - 4) / 10));
    for (let i = 0; i <= bays; i++) for (const v of [-deep / 2 + 1.2, deep / 2 - 1.2]) {
      const u = -half + 2 + (slab.long - 4) * i / bays;
      put(u, deck / 2 + .05, v, 1.3, deck - .1, 1.3, concrete); foot(u - .65, u + .65, v - .65, v + .65);
    }
    put(0, slab.height / 2 + deck, 0, slab.long, slab.height, deep, pale, true);
    const corners = [[-half, -deep / 2], [half, -deep / 2], [half, deep / 2], [-half, deep / 2]].map(([u, v]) => slabPoint(slab, u, v));
    overhead(boundsOf(corners), deck, slab.height + deck);
    for (let y = deck + STOREY * .7; y < slab.height + deck - 1; y += STOREY) {
      // The corridor side: its floor, its balustrade and the doors and windows behind.
      put(0, y - 1.2, deep / 2 + 1, slab.long, .3, 2, concrete);
      put(0, y - .5, deep / 2 + 1.9, slab.long, 1.1, .25, band);
      put(0, y + .4, deep / 2 + .15, slab.long - 2, 1.5, .25, glass);
      // The back: a painted spandrel with a window to each flat.
      put(0, y - .7, -deep / 2 - .15, slab.long - 1, 1, .25, band);
      for (let u = -half + 4; u <= half - 4; u += 6) put(u, y + .5, -deep / 2 - .15, 3, 1.3, .25, glass);
    }
    // A stair tower at each end, and a water tank on the roof.
    for (const end of [-1, 1]) { put(end * (half + 1.6), (slab.height + deck + 1.2) / 2 + .1, 1.5, 3.2, slab.height + deck + 1, deep - 4, concrete, true); foot(end * (half + 1.6) - 1.6, end * (half + 1.6) + 1.6, -deep / 2 + 3.5, deep / 2 - .5); }
    put(0, slab.height + deck + .3, 0, slab.long + 1, .6, deep + 1.4, stone);
    put(-half / 2, slab.height + deck + 1.7, 0, 6, 2.2, 5, concrete);
    const [lobbyFrom, lobbyTo] = TOA_PAYOH_SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, deck / 2, 0, lobbyTo - lobbyFrom, deck - .2, deep - 4.2, dark); foot(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (slab.long >= 54) {
      const middle = (TOA_PAYOH_SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - TOA_PAYOH_SLAB_FOOT.shopFrom;
      put(middle, deck / 2, 0, length, deck - .2, deep - 1.6, white); foot(TOA_PAYOH_SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 1.6, side * (deep / 2 - .55), length - 1.6, 2.2, .7, shopGlass); put(middle, 3.05, side * (deep / 2 + .3), length, .2, 1.6, index % 2 ? scale2 : rust); }
    }
    // The open end of the void deck: a bench against a pier line and the residents' notice board by the lobby.
    put(-half + 9, .25, -deep / 2 + 2.6, 3.2, .5, .7, wood); foot(-half + 7.4, -half + 10.6, -deep / 2 + 2.25, -deep / 2 + 2.95, .5);
    put(lobbyFrom - 2.4, 1.4, 0, .2, 1.8, 3, teal); foot(lobbyFrom - 2.5, lobbyFrom - 2.3, -1.5, 1.5, 2.3);
    if (slab.id.endsWith('-north')) {
      const [sx, sz] = slabPoint(slab, -half + 5, deep / 2 + 2.15);
      const number = sign(`BLK ${slab.number}`, sx, slab.height + deck - 2, sz, 7, 2.4, '#526457'); number.rotation.y = yaw;
    }
  }

  /** A point block of the town centre: a square tower on four corner piers and a core, with a band to every floor. */
  function pointBlock(block: typeof TOA_PAYOH_POINT_BLOCKS[number], index: number) {
    const yaw = -block.turn * Math.PI / 180, half = block.long / 2, deck = TOA_PAYOH_SLAB_FOOT.deck;
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(block, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const foot = (u0: number, u1: number, v0: number, v1: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(block, u, v)));
    for (const u of [-half + 2, half - 2]) for (const v of [-half + 2, half - 2]) { put(u, deck / 2 + .05, v, 2.6, deck - .1, 2.6, concrete); foot(u - 1.3, u + 1.3, v - 1.3, v + 1.3); }
    put(0, deck / 2, 0, 7, deck - .2, 7, dark); foot(-3.5, 3.5, -3.5, 3.5);
    put(0, block.height / 2 + deck, 0, block.long, block.height, block.deep, pale, true);
    overhead(boundsOf([[-half, -half], [half, -half], [half, half], [-half, half]].map(([u, v]) => slabPoint(block, u, v))), deck, block.height + deck);
    for (let y = deck + STOREY * .7; y < block.height + deck - 1; y += STOREY) for (const [du, dv, w, d] of [[0, half + .15, block.long - 3, .25], [0, -half - .15, block.long - 3, .25], [half + .15, 0, .25, block.deep - 3], [-half - .15, 0, .25, block.deep - 3]] as const) {
      put(du, y - .6, dv, w, 1, d, bands[(index + 2) % bands.length]); put(du, y + .5, dv, w === .25 ? .25 : w - 4, 1.2, d === .25 ? .25 : d - 4, glass);
    }
    put(0, block.height + deck + .3, 0, block.long + 1, .6, block.deep + 1, stone); put(0, block.height + deck + 2, 0, 8, 3, 8, concrete);
    const [sx, sz] = slabPoint(block, 0, half + .5);
    sign(`BLK ${block.number}`, sx, block.height + deck - 3, sz, 7, 2.4, '#526457').rotation.y = yaw;
  }

  /** A row of shops down the mall: shop units at the ground on both faces with a way through the middle, and three
   * floors of flats over them under a tiled roof. */
  function shopRow(row: typeof TOA_PAYOH_SHOP_ROWS[number], label: string, trim: THREE.Material) {
    const yaw = -row.turn * Math.PI / 180, half = row.long / 2, deep = row.deep;
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(row, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const foot = (u0: number, u1: number, v0: number, v1: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(row, u, v)));
    for (const [u0, u1] of [[-half, -2.5], [2.5, half]] as const) {
      put((u0 + u1) / 2, 1.95, 0, u1 - u0, 3.7, deep - 3, pale, true); foot(u0, u1, -deep / 2 + 1.5, deep / 2 - 1.5);
      for (const side of [-1, 1]) put((u0 + u1) / 2, 1.9, side * (deep / 2 - 1.4), u1 - u0 - 1.6, 2.6, .25, shopGlass);
    }
    // The five-foot way on each face: posts under the overhang.
    for (let u = -half + .5; u <= half; u += (row.long - 1) / 6) for (const side of [-1, 1]) { if (Math.abs(u) < 3) continue; put(u, 2, side * (deep / 2 - .3), .5, 4, .5, concrete); foot(u - .25, u + .25, side * (deep / 2 - .3) - .25, side * (deep / 2 - .3) + .25); }
    put(0, 8.5, 0, row.long, 9, deep, pale, true);
    overhead(boundsOf([[-half, -deep / 2], [half, -deep / 2], [half, deep / 2], [-half, deep / 2]].map(([u, v]) => slabPoint(row, u, v))), 4, 13.6);
    for (const y of [5.6, 8.6, 11.6]) for (const side of [-1, 1]) put(0, y, side * (deep / 2 + .15), row.long - 2, 1.5, .25, glass);
    put(0, 13.3, 0, row.long + 1, .6, deep + 1.4, terra);
    for (const side of [-1, 1]) put(0, 4.2, side * (deep / 2 + .6), row.long, .25, 1.4, trim);
    const [sx, sz] = slabPoint(row, 0, -deep / 2 - .35);
    sign(label, sx, 12.4, sz, 13, 1.5, '#8a4a20').rotation.y = yaw + Math.PI;
  }

  /** A court between the flats: a playground on rubber with a play tower, a slide and spring riders, a fitness
   * corner on the grass beside it and a hedge down the two long sides. */
  function court(x: number, z: number, index: number) {
    hut(x - 5, z - 2, 3, 3, 2.8, bands[index % bands.length], index % 2 ? rust : teal);
    box(x - 1.6, .7, z - 2, 4, .3, 1.2, scale2).rotation.z = -.32; low(x - 1.6, z - 2, 4, 1.2, 1.2);
    for (const [dx, dz, colour] of [[4, -3, rust], [6, 2, teal], [1, 3.5, scale2]] as const) { box(x + dx, .45, z + dz, 1.2, .9, .6, colour); low(x + dx, z + dz, 1.2, .6, .9); }
    for (const side of [-1, 1]) { box(x, .6, z + side * 8.4, 18, 1.2, 1.1, leaf); low(x, z + side * 8.4, 18, 1.1, 1.2); }
    // The fitness corner: a pull-up frame and two stations, just off the pad.
    const fx = x + 12.5;
    for (const dz of [-3, 0]) { box(fx, 1.15, z + dz, .16, 2.3, .16, steel); solid(fx, z + dz, .3, .3); }
    box(fx, 2.3, z - 1.5, .12, .12, 3.2, steel);
    box(fx, .55, z + 4, 1.6, 1.1, .6, scale2); low(fx, z + 4, 1.6, .6, 1.1);
    // A bench on the pad's edge for whoever is minding the children.
    box(x - 7.6, .25, z + 4, .7, .5, 3, wood); low(x - 7.6, z + 4, .7, 3, .5);
  }

  /** A covered walk: a flat roof on posts along a path, the estate's own shelter from rain. It stops at a kerb and at
   * the foot of a building. */
  function linkway(id: string) {
    const line = planPath(TOA_PAYOH_STREETS.find(street => street.id === id)!, 2);
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (kerbDistance(mx, mz) < 1) continue;
      turned(mx, 3, mz, length + .6, .25, 4.4, yaw, pale);
      const nx = -(bz - az) / length * 1.9, nz = (bx - ax) / length * 1.9;
      if (i % 2) for (const side of [-1, 1]) { box(ax + nx * side, 1.45, az + nz * side, .35, 2.9, .35, concrete); solid(ax + nx * side, az + nz * side, .5, .5); }
    }
  }

  /** A bus stop: a glass back, a roof and a bench, with its back to `away` (the side the pavement is not on). */
  function busStop(x: number, z: number, away: 1 | -1) {
    box(x, 1.2, z, 8, 2.4, .3, glass); solid(x, z, 8, .3); box(x, 2.6, z - away * 1.1, 8.6, .2, 2.6, rust); box(x, .45, z - away * .8, 6, .1, .5, wood);
  }

  /** A block with bands of shop windows at the ground and plain glazing over, for the Hub, the library and the club. */
  function civicBlock(r: Rect, height: number, wallMat: THREE.Material, trim: THREE.Material, shops = true) {
    const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, w = r.maxX - r.minX, d = r.maxZ - r.minZ;
    wall(r, height, wallMat);
    for (let y = 2.2; y < height - 2.5; y += 4.6) {
      for (const z of [r.minZ - .15, r.maxZ + .15]) box(cx, y, z, w - 3, 3, .3, y < 3 && shops ? shopGlass : glass);
      for (const x of [r.minX - .15, r.maxX + .15]) box(x, y, cz, .3, 3, d - 3, y < 3 && shops ? shopGlass : glass);
    }
    box(cx, height + .3, cz, w + 1, .6, d + 1, trim);
  }

  // The dragon court: the playground between its two blocks, with their galleries (the vertical place below). It
  // stands exactly as it did before the plan. Landmarks keep their authored shapes off the module
  // (docs/SHAPE-LANGUAGE.md).
  kit.freeform(() => dragonPlayground(TOA_PAYOH_DRAGON.x, TOA_PAYOH_DRAGON.z));
  earlySlab(50, -86, 92, 30); earlySlab(50, -18, 80, 27, -1);
  for (const dx of [-24, 24]) for (const dz of [-16, 16]) shade(TOA_PAYOH_DRAGON.x + dx, TOA_PAYOH_DRAGON.z + dz, 9, 'rain-tree', true);
  kit.freeform(() => lookoutTower(TOA_PAYOH_LOOKOUT.x, TOA_PAYOH_LOOKOUT.z));
  yield;
  // May 2016 exterior: a straight, narrow paver path under the park trees.
  // Ground-place ownership replaces the old decorative paving slab.
  for (let z = -87; z <= -9; z += 2) {
    box(-218, 0.23, z, 5, 0.015, 0.055, stone);
    box(-218 + (Math.round(z) % 4 ? 0.7 : -0.7), 0.23, z + 0.8, 0.055, 0.015, 1.6, stone);
  }
  kit.freeform(() => yBlock(TOA_PAYOH_Y_BLOCK.x, TOA_PAYOH_Y_BLOCK.z, 40));

  // The Town Park: the pond between its two walks with its corners gone, a bridge over it (the vertical route below),
  // a pavilion on the east bank, flowering clumps at the water and trees over the lawns. The paver path, the walks and
  // the lookout are where they were.
  {
    const sheet = new THREE.Mesh(geo(new THREE.ShapeGeometry(shapeOf(TOA_PAYOH_POND)).rotateX(-Math.PI / 2).translate(0, .13, 0)), water);
    sheet.receiveShadow = true; scene.add(sheet);
    for (const row of waterRows(TOA_PAYOH_POND, 2, TOA_PAYOH_BOUNDS)) kit.obstacles.push({ ...row, maxY: .2 });
    for (let i = 0; i < TOA_PAYOH_POND.length; i += 5) { const [px, pz] = TOA_PAYOH_POND[i], ox = -180 + (px + 180) * 1.05, oz = -66 + (pz + 66) * 1.03; if (Math.abs(ox + 176) > 4) kit.plant(i % 2 ? 'heliconia' : 'torch-ginger', ox, Math.max(-85.6, Math.min(-46.4, oz)), i % 2 ? 1.8 : 2.6); }
    // Boulders on the bank: something to crouch behind beside the open water.
    for (const [bx, bz, w, yaw] of [[-209, -60, 2.6, .4], [-150.5, -79, 2.4, 1.1], [-151, -52, 2.8, .2], [-196, -92, 2.2, .7]] as const) { turned(bx, .6, bz, w, 1.2, w * .7, yaw, stone, true); low(bx, bz, w, w, 1.2); }
    const p = TOA_PAYOH_PAVILION;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; post(p.x + Math.cos(a) * (p.radius - .6), p.z + Math.sin(a) * (p.radius - .6), 3.4, vermilion, .22); }
    kit.freeform(() => { const roof = new THREE.Mesh(geo(new THREE.ConeGeometry(p.radius + 1.6, 2.6, 8)), jade); roof.position.set(p.x, 4.7, p.z); roof.rotation.y = Math.PI / 8; roof.castShadow = true; scene.add(roof); });
    cylinder(p.x, .25, p.z, 1.3, .5, stone); low(p.x, p.z, 2.6, 2.6, .5);
    for (const [bx, bz, along] of [[-140, -30, 'z'], [-170, -7.5, 'x'], [-228, -70, 'z'], [-228, -30, 'z'], [-176, -93.5, 'x']] as const) bench(bx, bz, along);
    // A low stone wall with the park's name where the walk comes in from Lorong 6.
    for (const dx of [-7, 7]) { box(-160 + dx, .6, -95.4, 8, 1.2, .7, stone, scene, true); low(-160 + dx, -95.4, 8, .7, 1.2); }
    sign('TOA PAYOH TOWN PARK', -167, 1.5, -95.9, 10, .9, '#2f5140').rotation.y = Math.PI;
    const park = planOutline({ outline: TOA_PAYOH_PARK }, 3);
    for (let gx = -250; gx < -130; gx += 13) for (let gz = -98; gz < -2; gz += 13) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 8, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 8;
      if (inside(park, tx, tz) && Math.hypot(tx - p.x, tz - p.z) > p.radius + 4) shade(tx, tz, 9 + Math.abs(gx + gz) % 5, (gx + gz) % 3 ? (gx + gz) % 2 ? 'tembusu' : 'rain-tree' : 'jelutong-young');
    }
    for (const [hx, hz] of [[-232, -90], [-244, -40], [-146, -12], [-200, -30], [-160, -34]] as const) kit.plant('heliconia', hx, hz, 2.2);
  }

  // Toa Payoh Central. The Hub: a podium of shops under two towers, a way through it at the ground from Lorong 2 to
  // the mall, and the bus interchange under its south side with its bays on Lorong 6.
  {
    const hub = TOA_PAYOH_HUB, atrium = TOA_PAYOH_HUB_ATRIUM, bays = TOA_PAYOH_INTERCHANGE, cx = (hub.minX + hub.maxX) / 2;
    civicBlock(TOA_PAYOH_HUB_PODIUM, 20, pale, teal);
    civicBlock(TOA_PAYOH_HUB_CORNER, 20, pale, teal);
    for (const [i, t] of TOA_PAYOH_HUB_TOWERS.entries()) {
      const tx = (t.minX + t.maxX) / 2, tz = (t.minZ + t.maxZ) / 2, w = t.maxX - t.minX, d = t.maxZ - t.minZ;
      box(tx, 20 + (t.height - 20) / 2, tz, w, t.height - 20, d, glass, scene, true);
      for (let y = 24; y < t.height; y += 4) box(tx, y, tz, w + .4, .5, d + .4, i ? pale : white);
      box(tx, t.height + 1, tz, w - 4, 2, d - 4, i ? teal : dark);
      for (const dx of [-w / 2 - .2, w / 2 + .2]) box(tx + dx, 20 + (t.height - 20) / 2, tz, .5, t.height - 20, 3, i ? teal : scale1);
    }
    // The upper floors over the way through, on two lines of round columns.
    box(cx, 14.5, (atrium.minZ + atrium.maxZ) / 2, hub.maxX - hub.minX, 11, atrium.maxZ - atrium.minZ, pale, scene, true); overhead(atrium, 9, 20);
    for (let x = hub.minX + 6; x <= hub.maxX - 6; x += 12) { post(x, atrium.minZ + 1.5, 9, concrete, .55); if (x < bays.maxX) post(x, atrium.maxZ, 9, concrete, .55); }
    for (const x of [hub.minX - .2, hub.maxX + .2]) box(x, 14.5, (atrium.minZ + atrium.maxZ) / 2, .3, 7, atrium.maxZ - atrium.minZ - 2, glass);
    // In the way through: an information counter, planters, benches and the escalators up to the shops.
    hut(-170, -159, 5, 3.4, 2.6, white, teal); box(-170, 1.3, -157.2, 3.6, 1, .2, glass);
    for (const x of [-200, -140]) { box(x, 2.2, -160, 9, 4.4, 2.4, concrete, scene, true); box(x, 4.7, -160, 9, .6, 2.6, steel); solid(x, -160, 9, 2.4); }
    for (const [x, z] of [[-186, -153], [-154, -152], [-186, -164], [-154, -163.4]] as const) planter(x, z, 6, 1.5);
    for (const x of [-196, -164]) bench(x, -149.5);
    // The bays: one roof on columns, three buses nose to the concourse, queue rails with gaps to board through, a
    // ticket office and a route board.
    box((bays.minX + bays.maxX) / 2, 7.6, (bays.minZ + bays.maxZ) / 2 + 1, bays.maxX - bays.minX, .6, bays.maxZ - bays.minZ + 6, white, scene, true);
    box((bays.minX + bays.maxX) / 2, 8.3, bays.maxZ + 3.6, bays.maxX - bays.minX, 1.2, .5, scale1);
    for (const x of [bays.minX + 3, bays.minX + 22, bays.maxX - 22, bays.maxX - 3]) post(x, bays.maxZ - 1.5, 7.3, concrete, .5);
    for (const x of [bays.minX + 12.5, bays.minX + 31, bays.maxX - 12]) bus(x, bays.minZ + 12, 'z');
    for (const x of [bays.minX + 12.5, bays.minX + 21.6, bays.maxX - 21]) { box(x, .55, bays.minZ + 3.2, 9, 1.1, .16, steel); low(x, bays.minZ + 3.2, 9, .3, 1.1); }
    hut(bays.minX + 3.6, bays.minZ + 6.4, 5, 5, 3, pale, scale1); box(bays.minX + 6.2, 1.7, bays.minZ + 6.4, .2, 1.4, 3.4, glass);
    box(bays.maxX - .4, 1.4, bays.minZ + 8, .3, 2.8, 8, bands[3], scene, true); solid(bays.maxX - .4, bays.minZ + 8, .3, 8);
    sign('HDB HUB', hub.maxX + .4, 15.5, -180, 16, 2.8, '#1d5c66').rotation.y = Math.PI / 2;
    sign('TOA PAYOH BUS INTERCHANGE', (bays.minX + bays.maxX) / 2, 8.3, bays.maxZ + 3.9, 34, 1.1, '#8f3526');
  }
  yield;
  // The station: a glass canopy over the way down to the trains, at the foot of the mall. The stair well is a waist-high
  // wall round a pit, and the lift is a solid shaft.
  {
    const r = TOA_PAYOH_STATION, cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;
    for (const x of [r.minX + .6, r.maxX - .6]) for (const z of [r.minZ + .6, r.maxZ - .6]) post(x, z, 4.6, steel, .22);
    box(cx, 4.8, cz, r.maxX - r.minX + 3, .3, r.maxZ - r.minZ + 3, glass, scene, true); box(cx, 5.1, cz, r.maxX - r.minX + 3.4, .3, 1.2, scale1);
    for (const [x, z, w, d] of [[cx, r.minZ + 2.6, 6.4, .3], [cx - 3.05, cz - 1, .3, 7.4], [cx + 3.05, cz - 1, .3, 7.4]] as const) { box(x, .6, z, w, 1.2, d, pale); low(x, z, w, d, 1.2); }
    box(cx, .15, cz - 1, 5.8, .3, 7, dark);
    box(cx, 2.2, r.maxZ - 1.6, 2.6, 4.4, 2.6, concrete, scene, true); solid(cx, r.maxZ - 1.6, 2.6, 2.6);
    sign('NS19  TOA PAYOH', cx, 5.9, r.minZ - .2, 11, 1.2, '#b8322a').rotation.y = Math.PI;
    sign('NS19  TOA PAYOH', cx, 5.9, r.maxZ + .2, 11, 1.2, '#b8322a');
  }
  yield;
  // The mall: shop rows down its east side and a second row behind a back lane, trees in round planters down the
  // middle, benches, lamps and pushcarts; and at its head the library square with a fountain and the amphitheatre steps.
  shopRow(TOA_PAYOH_SHOP_ROWS[0], 'BLK 185', rust); shopRow(TOA_PAYOH_SHOP_ROWS[1], 'BLK 187', teal);
  TOA_PAYOH_POINT_BLOCKS.forEach(pointBlock);
  {
    for (const [x, z] of [[-117, -135.5], [-110, -162]] as const) { cylinder(x, .4, z, 2.4, .8, concrete); low(x, z, 4.4, 4.4, .8); kit.plant('yellow-rain-tree', x, z, 9); solid(x, z, .9, .9); treeSpots.push([x, z]); }
    for (const [x, z] of [[-123, -141], [-109.5, -152], [-123.5, -156], [-108, -131]] as const) bench(x, z, 'z');
    // Pushcarts: a counter under a striped roof on four poles.
    for (const [i, [x, z]] of ([[-108.5, -139], [-122, -168], [-88.5, -160.5]] as const).entries()) {
      box(x, .5, z, 1.3, 1, 2.6, white); low(x, z, 1.3, 2.6, 1); box(x, 2.5, z, 2, .2, 3.2, [rust, teal, scale2][i]);
      for (const dz of [-1.2, 1.2]) box(x, 1.7, z + dz, .1, 1.5, .1, steel);
    }
    for (const [x, z] of [[-127.2, -123], [-104.8, -123.5], [-126, -166], [-62, -182], [-100, -166], [-90.6, -123]] as const) { cylinder(x, 3, z, .12, 6, steel); box(x, 6.1, z, .7, .2, .7, white); solid(x, z, .4, .4); }
    for (const [x, z] of [[-86, -128], [-86, -152]] as const) planter(x, z, 1.6, 6);
    // The library: a block of four floors with a porch on the square.
    const lib = TOA_PAYOH_LIBRARY, lx = (lib.minX + lib.maxX) / 2;
    civicBlock(lib, 16, white, scale1, false);
    box(lx, 4.6, lib.maxZ + 2.4, 20, .4, 4.8, scale1, scene, true); for (const dx of [-9, 9]) post(lx + dx, lib.maxZ + 4.2, 4.4, concrete, .3);
    sign('TOA PAYOH PUBLIC LIBRARY', lx, 12.6, lib.maxZ + .4, 30, 1.8, '#8f3526');
    // The fountain: a low round basin with a jet block, something to sit on and to crouch behind.
    cylinder(-112, .35, -175, 4, .7, stone); cylinder(-112, .75, -175, 3.4, .12, glass); cylinder(-112, 1, -175, .5, 1.4, stone); low(-112, -175, 7.4, 7.4, .7);
    // The amphitheatre: three curved tiers of seats facing a small stage, at the east end of the square.
    const a = TOA_PAYOH_AMPHITHEATRE;
    for (let tier = 0; tier < 3; tier++) for (let i = -3; i <= 3; i++) {
      const angle = i * .3, r = a.radius - 4 + tier * 2, x = a.x + Math.cos(angle) * r, z = a.z + Math.sin(angle) * r, h = .45 * (tier + 1);
      const seat = turned(x, h / 2, z, 1.9, h, r * .32, -angle, tier % 2 ? pale : stone); seat.castShadow = true;
      footprint(([[-.95, -r * .16], [.95, -r * .16], [.95, r * .16], [-.95, r * .16]] as const).map(([u, v]) => [x + Math.cos(angle) * u - Math.sin(angle) * v, z + Math.sin(angle) * u + Math.cos(angle) * v] as const), h);
    }
    box(a.x - 2, .2, a.z, 5, .4, 8, wood); low(a.x - 2, a.z, 5, 8, .4);
    for (const [x, z] of [[-96, -170], [-80, -180]] as const) planter(x, z, 7, 1.6);
  }

  // The Lorong 8 market and food centre: two halls under vented tiled roofs with a covered lane between them. The
  // food centre is open on all sides, with a bank of stalls down each long side and tables in the middle; the market
  // has rows of counters at two heights. A car park is on Lorong 6's side.
  {
    const food = TOA_PAYOH_FOOD_CENTRE, market = TOA_PAYOH_MARKET_HALL, fx = (food.minX + food.maxX) / 2, fz = (food.minZ + food.maxZ) / 2, mz = (market.minZ + market.maxZ) / 2;
    for (const hall of [food, market]) {
      for (let x = hall.minX + 1; x <= hall.maxX - 1; x += (hall.maxX - hall.minX - 2) / 6) for (const z of [hall.minZ + 1, hall.maxZ - 1]) post(x, z, 6, pale, .4);
      pitched(hall, 6, 3.4, 'x', terra, 2);
      for (let x = hall.minX + 4; x < hall.maxX; x += 8) { box(x, 10.2, (hall.minZ + hall.maxZ) / 2, 3.4, 1, 3, stone); box(x, 10.9, (hall.minZ + hall.maxZ) / 2, 4, .3, 4, dark); }
      overhead(hall, 5.6, 11);
    }
    // The food centre's stalls: three to a bank with ways through between, a signboard over each.
    for (const side of [-1, 1]) for (const [i, x] of [fx - 19, fx, fx + 19].entries()) {
      const z = fz + side * 13.6;
      box(x, 1.6, z, 15, 3.2, 4.4, bands[(i + (side > 0 ? 2 : 0)) % bands.length], scene, true); solid(x, z, 15, 4.4);
      box(x, 1.2, z - side * 2.4, 13.6, .9, .5, steel); low(x, z - side * 2.4, 13.6, .5, 1.1);
      for (const dx of [-5, 0, 5]) box(x + dx, 3.6, z - side * 2.4, 4.4, .9, .25, [teal, rust, scale2][(i + Math.round(dx / 5) + 3) % 3]);
    }
    // Fixed tables with their stools, in two rows down the middle.
    for (const dz of [-5.2, 5.2]) for (let x = food.minX + 8; x <= food.maxX - 8; x += 8) { if (Math.abs(x - 182) < 5) continue; box(x, .72, fz + dz, 2.4, .12, 1.3, white); box(x, .33, fz + dz, 2, .66, .9, orange); low(x, fz + dz, 2.4, 2.2, .8); }
    // A tray return and a drinks stall at the two open ends.
    box(food.minX + 2.4, .9, fz, 1.2, 1.8, 3, steel, scene, true); solid(food.minX + 2.4, fz, 1.2, 3);
    hut(food.maxX - 3.4, fz, 4, 5, 2.8, white, teal);
    // The market: a back wall on the north, and three rows of counters with a tall shelf at every other stall.
    wall({ minX: market.minX, maxX: market.maxX, minZ: market.minZ, maxZ: market.minZ + .6 }, 5, pale);
    for (const [row, z] of [mz - 7, mz, mz + 7].entries()) for (let x = market.minX + 7; x <= market.maxX - 6; x += 10.6) {
      box(x, .5, z, 7.6, 1, 2.2, row % 2 ? white : bands[1]); low(x, z, 7.6, 2.2, 1);
      if ((Math.round(x) + row) % 2) { box(x, 1.5, z, 2.2, 3, 2.2, bands[(row + 2) % bands.length], scene, true); solid(x, z, 2.2, 2.2); }
    }
    // The lane between the halls: a flat roof, crates and a hand cart.
    box(fx, 5.4, (food.minZ + market.maxZ) / 2, food.maxX - food.minX - 4, .3, food.minZ - market.maxZ + 2, white);
    for (const [x, n] of [[food.minX + 10, 2], [fx + 10, 3], [food.maxX - 9, 1]] as const) for (let i = 0; i < n; i++) { box(x + i * 1.3, .6, market.maxZ + 2.2, 1.2, 1.2, 1.2, i % 2 ? scale2 : wood); low(x + i * 1.3, market.maxZ + 2.2, 1.2, 1.2, 1.2); }
    // The yard between the food centre and the shops of Block 211: tables under umbrellas, and bicycles by the wall.
    const umbrella = geo(new THREE.ConeGeometry(2, .7, 8));
    for (const [x, z] of [[213.5, -136], [213, -188]] as const) { cylinder(x, .4, z, 1, .8, white); low(x, z, 2, 2, .8); cylinder(x, 1.5, z, .06, 3, steel); kit.freeform(() => { const shadeCloth = new THREE.Mesh(umbrella, rust); shadeCloth.position.set(x, 3.1, z); scene.add(shadeCloth); }); }
    for (const [x, z] of [[142, -150], [142, -176]] as const) planter(x, z, 1.6, 8);
    const lot = TOA_PAYOH_MARKET_CAR_PARK;
    for (const [i, x] of [162, 170, 190, 206].entries()) parked(x, lot.minZ + 3.4, 'z', bands[i % bands.length]);
    // A delivery lorry stands along the kerb: a cab and a box body.
    box(194, 1.9, lot.maxZ - 3.4, 6, 2.8, 2.4, white, scene, true); box(198.1, 1.3, lot.maxZ - 3.4, 2, 2, 2.3, bands[3], scene, true); box(195.2, .45, lot.maxZ - 3.4, 8, .5, 2.2, dark); solid(195.2, lot.maxZ - 3.4, 8.4, 2.4);
    for (let x = lot.minX + 4; x < lot.maxX; x += 4) box(x, .04, lot.minZ + 3.2, .12, .02, 5, white);
    sign('LORONG 8 MARKET & FOOD CENTRE', fx, 7.4, food.maxZ + 2.4, 36, 1.8, '#8a4a20');
    sign('BLK 210 MARKET', market.minX - 2.3, 6.4, mz, 16, 1.5, '#8a4a20').rotation.y = -Math.PI / 2;
  }

  // The United Temple, where the old hub stood: a hall under a two-tier tiled roof behind a porch of red columns, a
  // forecourt with an urn, a burner and two lions, and an opera stage facing the hall across it.
  {
    const r = TOA_PAYOH_TEMPLE, cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;
    wall({ ...r, maxZ: r.maxZ - 5 }, 6.4, ochre);
    for (let x = r.minX + 2; x <= r.maxX - 2; x += 6) post(x, r.maxZ - 1, 6, vermilion, .4);
    for (const x of [cx - 9, cx, cx + 9]) box(x, 2.4, r.maxZ - 5 + .15, x === cx ? 4.4 : 3, 4.4, .3, x === cx ? vermilion : dark);
    pitched(r, 6.4, 2.6, 'x', jade, 2.4);
    pitched({ minX: r.minX + 8, maxX: r.maxX - 8, minZ: r.minZ + 6, maxZ: r.maxZ - 6 }, 9.6, 2.6, 'x', jade, 1.6);
    box(cx, 9, cz, r.maxX - r.minX - 14, 1.4, r.maxZ - r.minZ - 10, vermilion);
    for (const dx of [-1, 1]) { box(cx + dx * (r.maxX - r.minX - 16) / 2, 13, cz, 2.4, .8, .5, scale2); box(cx + dx * (r.maxX - r.minX - 2) / 2, 9.6, cz, 2.6, .7, .5, scale2); }
    // The forecourt: the urn in the middle, the paper burner to one side, two stone lions at the steps and flag poles.
    cylinder(cx, .8, r.maxZ + 9, 1.3, 1.6, dark); solid(cx, r.maxZ + 9, 2.6, 2.6); kit.obstacles.at(-1)!.maxY = 1.6; kit.obstacles.at(-1)!.minY = 0;
    box(r.maxX + 3, 1.8, r.maxZ + 8, 2.6, 3.6, 2.6, vermilion, scene, true); solid(r.maxX + 3, r.maxZ + 8, 2.6, 2.6); kit.freeform(() => { const cap = new THREE.Mesh(geo(new THREE.ConeGeometry(2.3, 1.6, 6)), jade); cap.position.set(r.maxX + 3, 4.4, r.maxZ + 8); scene.add(cap); });
    for (const dx of [-7, 7]) { box(cx + dx, .5, r.maxZ + 2.6, 1.4, 1, 1.4, stone); box(cx + dx, 1.5, r.maxZ + 2.6, 1, 1, 1.2, stone, scene, true); low(cx + dx, r.maxZ + 2.6, 1.4, 1.4, 2); }
    for (const dx of [-17, 17]) { cylinder(cx + dx, 4, r.maxZ + 3, .1, 8, steel); solid(cx + dx, r.maxZ + 3, .4, .4); box(cx + dx + .9, 7, r.maxZ + 3, 1.6, 1.6, .06, scale2); }
    // The opera stage: a raised floor under a roof on four posts, with a painted back wall and wings.
    const s = TOA_PAYOH_OPERA_STAGE, sx = (s.minX + s.maxX) / 2, sz = (s.minZ + s.maxZ) / 2;
    kit.standOn(box(sx, .6, sz, s.maxX - s.minX, 1.2, s.maxZ - s.minZ, wood, scene, true));
    wall({ minX: s.minX, maxX: s.maxX, minZ: s.maxZ - .4, maxZ: s.maxZ }, 6, vermilion);
    for (const x of [s.minX + .4, s.maxX - .4]) { post(x, s.minZ + .5, 6, vermilion, .25); box(x, 3.4, sz + 1.6, .3, 4.4, 4, scale2); }
    box(sx, 6.2, sz, s.maxX - s.minX + 2, .4, s.maxZ - s.minZ + 2, jade, scene, true);
    for (const dx of [-5, 0, 5]) for (const dz of [-5, -8]) { box(sx + dx, .45, s.minZ + dz, 3.6, .9, .6, scale1); low(sx + dx, s.minZ + dz, 3.6, .6, .9); }
    // A side hall and a row of offering tables give the forecourt edges to fight from.
    hut(r.minX - 3.4, r.maxZ + 14, 5, 9, 3.4, ochre, jade);
    for (const z of [r.maxZ + 16, r.maxZ + 21]) { box(r.maxX + 4, .5, z, 1.4, 1, 3.6, vermilion); low(r.maxX + 4, z, 1.4, 3.6, 1); }
    sign('TOA PAYOH UNITED TEMPLE', cx, 5.4, r.maxZ + .4, 26, 1.5, '#7a2318');
  }
  yield;
  // The community club and its hard court: hoops at both ends, a bench down one side and a low wall on the road side.
  {
    const r = TOA_PAYOH_CLUB, c = TOA_PAYOH_HARD_COURT, cx = (r.minX + r.maxX) / 2, hz = (c.minZ + c.maxZ) / 2;
    civicBlock(r, 12, white, teal, false);
    box(cx, 4.4, r.maxZ + 2, 14, .4, 4, teal, scene, true); for (const dx of [-6, 6]) post(cx + dx, r.maxZ + 3.4, 4.2, concrete, .25);
    sign('TOA PAYOH EAST CC', cx, 9.4, r.maxZ + .4, 22, 1.6, '#1d5c66');
    box((c.minX + c.maxX) / 2, .03, hz, .15, .02, c.maxZ - c.minZ, white); for (const z of [c.minZ + .1, c.maxZ - .1]) box((c.minX + c.maxX) / 2, .03, z, c.maxX - c.minX, .02, .15, white);
    for (const x of [c.minX + 1, c.maxX - 1]) { post(x, hz, 3.4, steel, .15); box(x + (x < cx ? .7 : -.7), 3.3, hz, .1, 1.1, 1.8, white); }
    box(c.minX - 1.4, .6, hz, .6, 1.2, c.maxZ - c.minZ, concrete, scene, true); low(c.minX - 1.4, hz, .6, c.maxZ - c.minZ, 1.2);
    bench(c.minX + 8, c.maxZ + 1.4); bench(c.maxX - 8, c.maxZ + 1.4);
  }

  // The school on the east side of its field, which carries the practice range: four floors of classrooms behind open
  // corridors. Planting stays at the field's margins.
  {
    const r = TOA_PAYOH_SCHOOL, f = TOA_PAYOH_SCHOOL_FIELD, cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;
    wall(r, 15, pale);
    for (let y = 3.6; y < 15; y += 3.6) { box(r.minX - 1, y - 1.5, cz, 2, .3, r.maxZ - r.minZ, concrete); box(r.minX - 1.9, y - .9, cz, .2, 1, r.maxZ - r.minZ, bands[1]); box(r.minX - .15, y + .2, cz, .25, 1.6, r.maxZ - r.minZ - 4, glass); box(r.maxX + .15, y + .2, cz, .25, 1.6, r.maxZ - r.minZ - 4, glass); }
    box(cx, 15.3, cz, r.maxX - r.minX + 1, .6, r.maxZ - r.minZ + 1, terra);
    sign('FIRST TOA PAYOH SCHOOL', r.minX - 2.1, 13.4, cz, 26, 1.6, '#315d50').rotation.y = -Math.PI / 2;
    for (let dx = -32; dx <= 32; dx += 16) box(TOA_PAYOH_RANGE.x + dx, .03, TOA_PAYOH_RANGE.z, .4, .02, 60, white);
    for (const z of [f.minZ + 10, f.maxZ - 8]) { shade(f.minX + 6, z, 9, 'rain-tree', true); shade(f.maxX - 6, z + 4, 8, 'tembusu', true); }
    for (const z of [46, 84]) bench(206, z, 'z');
  }

  // Shuang Lin Monastery: a walled compound entered through a gate hall on the north, with the main hall and the
  // dharma hall on its axis, a bell tower and a drum tower, the monks' rooms down the east wall and the pagoda in a
  // garden on the west. There are three ways in.
  {
    const m = TOA_PAYOH_MONASTERY, h = TOA_PAYOH_MONASTERY_HALLS, wallH = 3.2;
    const run = (r: Rect) => { wall(r, wallH, ochre); box((r.minX + r.maxX) / 2, wallH + .2, (r.minZ + r.maxZ) / 2, r.maxX - r.minX + .8, .4, r.maxZ - r.minZ + .8, jade); };
    // North wall with the main gate and the garden gate; west wall with a gate; east and south walls whole.
    for (const [x0, x1] of [[m.minX, 146], [154, 185], [195, m.maxX]] as const) run({ minX: x0, maxX: x1, minZ: m.minZ, maxZ: m.minZ + .8 });
    for (const [z0, z1] of [[m.minZ, 136], [144, m.maxZ]] as const) run({ minX: m.minX, maxX: m.minX + .8, minZ: z0, maxZ: z1 });
    run({ minX: m.maxX - .8, maxX: m.maxX, minZ: m.minZ, maxZ: m.maxZ }); run({ minX: m.minX, maxX: m.maxX, minZ: m.maxZ - .8, maxZ: m.maxZ });
    // The gate hall: two rooms with the way through between them, under one roof.
    for (const [x0, x1] of [[h.gate.minX, 186.5], [193.5, h.gate.maxX]] as const) wall({ minX: x0, maxX: x1, minZ: h.gate.minZ, maxZ: h.gate.maxZ }, 5, vermilion);
    pitched(h.gate, 5, 2.4, 'x', jade, 2); overhead(h.gate, 4.6, 8);
    // The halls: red walls on a stone base behind a veranda of columns, under a two-tier roof.
    const hall = (r: Rect, eaves: number, tiers: 1 | 2) => {
      const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;
      wall({ minX: r.minX + 2.4, maxX: r.maxX - 2.4, minZ: r.minZ + 2.4, maxZ: r.maxZ - 2.4 }, eaves, vermilion);
      box(cx, .2, cz, r.maxX - r.minX, .4, r.maxZ - r.minZ, stone);
      for (let x = r.minX + .8; x <= r.maxX - .7; x += (r.maxX - r.minX - 1.6) / 5) for (const z of [r.minZ + .8, r.maxZ - .8]) post(x, z, eaves, vermilion, .3);
      for (const z of [r.minZ + 2.25, r.maxZ - 2.25]) box(cx, 2.3, z, 4, 3.8, .3, dark);
      pitched(r, eaves, 2.8, 'x', jade, 1.8);
      if (tiers === 2) { box(cx, eaves + 3.2, cz, r.maxX - r.minX - 12, 1.6, r.maxZ - r.minZ - 10, vermilion); pitched({ minX: r.minX + 6, maxX: r.maxX - 6, minZ: r.minZ + 5, maxZ: r.maxZ - 5 }, eaves + 4, 2.8, 'x', jade, 1.6); }
    };
    hall(h.main, 6.4, 2); hall(h.dharma, 5.4, 1);
    for (const tower of [h.bell, h.drum]) { const tx = (tower.minX + tower.maxX) / 2, tz = (tower.minZ + tower.maxZ) / 2; wall({ minX: tx - 3, maxX: tx + 3, minZ: tz - 3, maxZ: tz + 3 }, 8.4, ochre); box(tx, 6.4, tz, 6.6, 1.8, 6.6, dark); pitched(tower, 8.4, 2.2, 'x', jade, 1.2); }
    wall(h.quarters, 4.4, ochre); pitched(h.quarters, 4.4, 2, 'z', jade, 1.2);
    for (let z = h.quarters.minZ + 2; z < h.quarters.maxZ; z += 6) post(h.quarters.minX - 2.2, z, 4, vermilion, .22);
    // In the court: the big urn before the main hall, stone lanterns down the axis, potted trees and benches.
    cylinder(190, 1, 139, 1.5, 2, dark); solid(190, 139, 3, 3);
    for (const [x, z] of [[182, 136], [198, 136], [182, 176], [198, 176]] as const) { box(x, 1, z, .7, 2, .7, stone, scene, true); box(x, 2.2, z, 1.2, .5, 1.2, stone); solid(x, z, .8, .8); }
    for (const [x, z] of [[172, 126], [208, 126], [168, 176], [224, 158], [212, 190]] as const) planter(x, z, 3, 3);
    for (const [x, z] of [[214, 150], [214, 166]] as const) bench(x, z, 'z');
    // The pagoda: seven diminishing storeys with an eave to each and a spire, in the garden.
    const p = TOA_PAYOH_PAGODA;
    {
      const parts = new Map<THREE.Material, THREE.BufferGeometry[]>(), add = (material: THREE.Material, part: THREE.BufferGeometry) => parts.set(material, [...parts.get(material) ?? [], part]);
      for (let tier = 0; tier < 7; tier++) {
        const r = p.radius - 1 - tier * .5, y = tier * 4.2;
        add(tier % 2 ? ochre : vermilion, new THREE.CylinderGeometry(r, r + .2, 3.4, 8).translate(p.x, y + 1.7, p.z));
        add(jade, new THREE.CylinderGeometry(r + .4, r + 1.9, .8, 8).translate(p.x, y + 3.8, p.z));
      }
      add(ochre, new THREE.ConeGeometry(.9, 5, 8).translate(p.x, 7 * 4.2 + 2.3, p.z));
      for (const [material, list] of parts) { const mesh = new THREE.Mesh(geo(mergeGeometries(list, false)!), material); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); list.forEach(part => part.dispose()); }
    }
    footprint(toaPayohRing(p.x, p.z, p.radius - .6, 8));
    for (const [x, z] of [[142, 150], [158, 196], [140, 192]] as const) shade(x, z, 10, 'tembusu', true);
    for (const [x, z] of [[160, 168], [142, 168], [150, 190]] as const) { box(x, .5, z, 1.6, 1, 1.6, stone, scene, true); low(x, z, 1.6, 1.6, 1); }
    for (const [x, z] of [[146, 162], [156, 186]] as const) kit.plant('torch-ginger', x, z, 2.6);
    sign('LIAN SHAN SHUANG LIN MONASTERY', 190, 6.2, h.gate.minZ - 2.3, 30, 1.4, '#7a2318').rotation.y = Math.PI;
  }

  // The stadium: a field inside a running track, a grandstand of four tiers under a roof on its south side, floodlight
  // masts at the corners and a scoreboard.
  {
    const { minX, maxX, minZ, maxZ } = TOA_PAYOH_TRACK, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const oval = (inset: number) => { const x0 = minX + inset, x1 = maxX - inset, z0 = minZ + inset, z1 = maxZ - inset, r = (z1 - z0) / 2, points: PlanPoint[] = [];
      for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i * Math.PI / 12; points.push([x1 - r + Math.cos(a) * r, (z0 + z1) / 2 + Math.sin(a) * r]); }
      for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i * Math.PI / 12; points.push([x0 + r + Math.cos(a) * r, (z0 + z1) / 2 + Math.sin(a) * r]); }
      return points; };
    const shape = shapeOf(oval(1)); shape.holes.push(shapeOf(oval(8)));
    const ring = new THREE.Mesh(geo(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2)), track);
    ring.position.y = .012; ring.receiveShadow = true; ring.userData.groundPaving = true; scene.add(ring);
    box(cx, .03, cz, .2, .02, maxZ - minZ - 18, white);
    for (const dz of [-1, 1]) box(cx, .03, cz + dz * ((maxZ - minZ) / 2 - 9), maxX - minX - 44, .02, .2, white);
    for (const side of [-1, 1]) {
      const gx = cx + side * ((maxX - minX) / 2 - 22);
      box(gx, .03, cz, .2, .02, maxZ - minZ - 18, white);
      for (const dz of [-3.6, 3.6]) { box(gx, 1.2, cz + dz, .14, 2.4, .14, white); solid(gx, cz + dz, .3, .3); }
      box(gx, 2.4, cz, .14, .14, 7.3, white);
    }
    const g = TOA_PAYOH_GRANDSTAND, gx = (g.minX + g.maxX) / 2;
    for (let tier = 0; tier < 4; tier++) kit.standOn(box(gx, .45 + tier * .45, g.minZ + 1.5 + tier * 2.4, g.maxX - g.minX, .9 + tier * .9, 2.4, tier % 2 ? pale : concrete, scene, true));
    wall({ minX: g.minX, maxX: g.maxX, minZ: g.maxZ - 2.4, maxZ: g.maxZ }, 8, pale);
    box(gx, 9.2, g.minZ + 5, g.maxX - g.minX + 2, .4, 12, white, scene, true); for (let x = g.minX + 2; x <= g.maxX - 2; x += 17) box(x, 8.6, g.minZ + 5.5, .4, .8, 11, steel);
    overhead(g, 8.8, 9.6);
    for (const [x, z] of [[minX - 3, minZ - 2], [maxX + 3, minZ - 2], [minX - 3, maxZ + 2], [maxX + 3, maxZ + 2]] as const) { post(x, z, 20, steel, .3); box(x, 20.6, z, 3, 1.6, .5, dark); }
    box(maxX + 4.6, 3.4, cz, .5, 4, 9, dark, scene, true); solid(maxX + 4.6, cz, .5, 9); for (const dz of [-3.6, 3.6]) box(maxX + 4.6, .8, cz + dz, .4, 1.6, .4, steel);
    // A ticket booth and a low wall with the stadium's name at the gate from Jalan Toa Payoh.
    hut(-204, 27, 4, 3, 2.8, pale, scale1);
    box(-186, .7, 28.6, 12, 1.4, .7, stone, scene, true); low(-186, 28.6, 12, .7, 1.4);
    sign('TOA PAYOH STADIUM', -186, 2.4, 28.2, 14, 1.4, '#8f3526').rotation.y = Math.PI;
  }
  yield;
  // The swimming complex: two pools let into a paved deck, a stand under a canopy, a diving tower, lifeguard chairs
  // and hedges round the deck. The sports hall stands behind it.
  {
    const d = TOA_PAYOH_POOL_DECK, s = TOA_PAYOH_POOL_STAND, sx = (s.minX + s.maxX) / 2;
    for (const pool of TOA_PAYOH_POOLS) {
      const sheet = new THREE.Mesh(geo(new THREE.ShapeGeometry(shapeOf(rectOutline(pool))).rotateX(-Math.PI / 2).translate(0, .13, 0)), poolWater);
      sheet.receiveShadow = true; scene.add(sheet);
      for (const row of waterRows(rectOutline(pool), 2, TOA_PAYOH_BOUNDS)) kit.obstacles.push({ ...row, maxY: .2 });
      const px = (pool.minX + pool.maxX) / 2, pz = (pool.minZ + pool.maxZ) / 2;
      for (const z of [pool.minZ - .3, pool.maxZ + .3]) box(px, .15, z, pool.maxX - pool.minX + 1.2, .3, .6, white);
      for (const x of [pool.minX - .3, pool.maxX + .3]) box(x, .15, pz, .6, .3, pool.maxZ - pool.minZ, white);
    }
    // The diving tower at the big pool's west end, and starting blocks at its east.
    box(-232, 2.5, 140, 3, 5, 3, concrete, scene, true); solid(-232, 140, 3, 3); box(-229.4, 5.1, 140, 5, .25, 1.6, white); box(-230, 3, 138, 3.4, .25, 1.2, white);
    for (let z = 132; z <= 148; z += 4) { box(-184.6, .45, z, .9, .6, .9, bands[3]); low(-184.6, z, .9, .9, .75); }
    for (const [x, z] of [[-207, 126.6], [-168, 152]] as const) { box(x, 1.2, z, 1.2, 2.4, 1.2, white, scene, true); box(x, 2.6, z, 1.6, .2, 1.6, scale1); solid(x, z, 1.2, 1.2); }
    // The stand: a block of changing rooms with two tiers of seats in front of it under a canopy.
    wall({ ...s, minZ: s.minZ + 6 }, 7, pale);
    for (let tier = 0; tier < 2; tier++) kit.standOn(box(sx, .4 + tier * .4, s.minZ + 1.5 + tier * 3, s.maxX - s.minX, .8 + tier * .8, 3, tier ? pale : concrete, scene, true));
    box(sx, 5.6, s.minZ + 2, s.maxX - s.minX + 2, .3, 8, teal, scene, true); for (let x = s.minX + 1; x <= s.maxX; x += 12) post(x, s.minZ - 1, 5.4, steel, .18);
    for (let x = s.minX + 8; x < s.maxX; x += 14) box(x, 2.2, s.minZ + 5.85, 5, 2.4, .25, glass);
    for (const [x, z, w, dd] of [[d.minX + 30, d.minZ + 1, 60, 1.2], [d.maxX - 14, d.minZ + 1, 16, 1.2], [d.maxX - 1, d.minZ + 22, 1.2, 30]] as const) { box(x, .6, z, w, 1.2, dd, leaf); low(x, z, w, dd, 1.2); }
    for (const [x, z] of [[-200, 154], [-168, 124.6], [-150.5, 162]] as const) bench(x, z, x === -150.5 ? 'z' : 'x');
    hut(d.maxX - 5, d.maxZ - 5, 6, 6, 3, pale, teal);
    sign('TOA PAYOH SWIMMING COMPLEX', sx, 6.2, s.maxZ + .3, 32, 1.4, '#1d5c66');
    const hallRect = TOA_PAYOH_SPORTS_HALL, hx = (hallRect.minX + hallRect.maxX) / 2;
    wall(hallRect, 10, white); pitched(hallRect, 10, 2.4, 'x', teal, 1);
    box(hx, 6.4, hallRect.minZ - .15, hallRect.maxX - hallRect.minX - 6, 2.4, .3, glass);
  }

  TOA_PAYOH_SLABS.forEach(flats);
  TOA_PAYOH_COURTS.forEach(([x, z], i) => court(x, z, i));
  for (const street of TOA_PAYOH_STREETS) if (street.id.startsWith('linkway-') || street.id === 'market-walk') linkway(street.id);

  // Bus stops on Lorong 6, Jalan Toa Payoh and Lorong 4, with their backs to the lawn.
  busStop(40, -143.4, -1); busStop(-160, 15.6, -1); busStop(60, 21.6, 1); busStop(170, 23.4, -1);

  // Round the Y-shaped block: a small pavilion, benches and a bin centre, so its foot is a place and not a lawn.
  {
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) post(-70 + dx * 3.4, 98 + dz * 2.4, 3, concrete, .2);
    box(-70, 3.2, 98, 9, .3, 7, terra, scene, true); bench(-70, 98); bench(-100, 40, 'z'); bench(-42, 44, 'z');
    hut(-108, 84, 4, 5, 2.8, concrete, dark);
  }

  // Shade trees on the verge of every road, clear of the carriageway, the squares and the water.
  for (const [n, street] of roads.entries()) {
    const line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 2.6;
    let travelled = 14;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
      for (; travelled < length; travelled += 27) {
        const side = Math.round(ax + az) % 2 ? 1 : -1;
        shade(ax + (bx - ax) * travelled / length - (bz - az) / length * offset * side, az + (bz - az) * travelled / length + (bx - ax) / length * offset * side, 9, n % 2 ? 'yellow-rain-tree' : 'rain-tree');
      }
      travelled -= length;
    }
  }
  yield;
  // And on the lawns between the flats, where a block's long side faces open grass.
  for (const [i, slab] of TOA_PAYOH_SLABS.entries()) for (const [u, v] of [[-slab.long / 4, -slab.deep / 2 - 7], [slab.long / 4, slab.deep / 2 + 8]] as const) { const [tx, tz] = slabPoint(slab, u, v); shade(tx, tz, 9 + i % 3, i % 3 ? 'rain-tree' : 'tembusu'); }
  yield;
  // And where the plan left a lawn with nothing on it: round the Y-shaped block, east of the dragon court, behind the
  // point blocks and along the district's edges.
  for (const [x, z] of [[-104, 62], [-36, 86], [-84, 30], [122, -60], [124, -24], [120, -92], [-62, -168], [-22, -170], [-60, -126], [118, 66], [120, 140], [250, 20], [250, 110], [-246, 190], [-246, 60], [-244, -150], [-244, -190], [80, -202], [250, -100], [0, 110], [70, 122], [-150, 110], [10, -110], [70, -112]] as const) shade(x, z, 10, (x + z) % 2 ? 'tembusu' : 'rain-tree');

  const disposeSocial = addToaPayohSocialDetails(kit);
  const pedestrians = ['#e9e7d8', '#6f95a6', '#a8563a', '#8fb6ae'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(20 + index * 16, -2, shirt, skin, dark), walker(-119.5, -150 + index * 9, shirt, skin, dark)]);
  const car = kit.car(mat('#8a9ea4'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(TOA_PAYOH_STAMPS, orange);
  scene.userData.districtFeatures = ['balcony-access-decks', 'end-service-stairs', 'y-plan-point-block', 'mosaic-dragon-head', 'arched-spine-segments', 'sand-pit-apron', 'open-modernist-lookout', 'rounded-pond-and-bridge', 'hub-over-bus-interchange', 'pedestrian-mall-and-library-square', 'vented-market-and-food-centre', 'walled-monastery-and-pagoda', 'temple-and-opera-stage', 'stadium-and-swimming-complex', 'flats-round-courts', 'covered-linkways', 'bent-lorongs'];
  scene.userData.referenceFeatures = ['town-park-road-0:straight-shaded-paver-path'];

  // Levolution (docs/LEVOLUTION.md): the awning over the tables in the market's yard comes down, a rain tree at the
  // edge of the mall falls across it, and one on Lorong 4's verge falls across the road.
  stageCanopy(kit, 'yard-awning', 214.5, -153, 6, 12);
  for (const z of [-156.5, -149.5]) { box(214.5, .4, z, 1.6, .8, 1.6, white); low(214.5, z, 1.6, 1.6, .8); }
  stageTree(kit, 'mall-tree', -125.4, -160.5, Math.PI / 2, 13);
  stageTree(kit, 'lorong-4-tree', -30.5, -52, Math.PI / 2, 12);
  yield;
  // A burst main floods the courtyard on both sides of the playground alike; the raised playground stays dry.
  stageFlood(kit, 'courtyard-flood', [{ minX: 4, maxX: 96, minZ: -80, maxZ: -72 }, { minX: 4, maxX: 96, minZ: -28, maxZ: -20 }]);
  yield;
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('toa-payoh', [TOA_PAYOH_SPAWN, ...TOA_PAYOH_STAMPS, ...arenaPoints('toa-payoh')]);
  const fits = (x: number, z: number, r: number) => Math.abs(x) < 248 && Math.abs(z) < 204 && clearOfPassages('toa-payoh', x, z, r) && !insideToaPayohWater(x, z) && !keepClear.some(k => within(k, x, z, 1))
    && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const species = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, species[t.species], true);
  });
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }
  const world = withVerticalPlaces(withVerticalRoutes(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = -160 + ((time * 1.2 + index * 9) % 40); person.rotation.y = 0; }
        else { person.position.x = -10 + ((time * 1.3 + index * 17) % 120); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [
    { id: 'pond-bridge', name: 'Pond bridge', width: 4, color: '#7b6148', railColor: '#8d9991',
      points: [{ x: -176, z: -85.4, y: 0 }, { x: -176, z: -79, y: 2.2 }, { x: -176, z: -53, y: 2.2 }, { x: -176, z: -46.7, y: 0 }],
      note: 'A footbridge over the rounded pond, from one bank walk to the other: the short, open way across. The historic lookout remains unchanged.' },
  ]), [{
    id: 'dragon-housing-circuit', name: 'Dragon precinct housing galleries',
    note: 'Two accessible housing levels surround the existing playground court; authored circulation around retained slab apartments.',
    floors: [4.2, 8.4].flatMap(y => [
      { id: `north-front-${y}`, x: 50, z: -73, y, width: 104, depth: 10 },
      { id: `north-rear-${y}`, x: 50, z: -99, y, width: 104, depth: 10 },
      { id: `south-front-${y}`, x: 50, z: -31, y, width: 104, depth: 10 },
      { id: `south-rear-${y}`, x: 50, z: -5, y, width: 104, depth: 10 },
      { id: `west-${y}`, x: -2, z: -52, y, width: 10, depth: 104 },
      { id: `east-${y}`, x: 102, z: -52, y, width: 10, depth: 104 },
    ]),
    connections: [
      { id: 'north-entry', from: { x: 32, z: -120, y: 0 }, to: { x: 32, z: -104, y: 4.2 }, width: 6, stairs: true },
      { id: 'south-entry', from: { x: 70, z: 17, y: 0 }, to: { x: 70, z: 0, y: 4.2 }, width: 6, stairs: true },
      { id: 'west-court-rise', from: { x: 10, z: -68, y: 4.2 }, to: { x: 10, z: -36, y: 8.4 }, width: 5, stairs: true },
      { id: 'east-court-rise', from: { x: 90, z: -36, y: 4.2 }, to: { x: 90, z: -68, y: 8.4 }, width: 5, stairs: true },
    ],
    fixtures: [4.2, 8.4].flatMap(y => [-99, -5].map(z => ({ x: 50, z, y: y + .65, width: 7, depth: 2, height: 1.3, color: '#c5a467' }))),
  }]);
  withVerticalPlaces(world, TOA_PAYOH_GROUND_PLACES);
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); disposeSocial(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
