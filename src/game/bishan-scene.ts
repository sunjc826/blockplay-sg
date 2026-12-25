import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { clearOfPassages } from './passages';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BISHAN_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalRoutes } from './vertical-routes';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { slabPoint, waterRows } from './yishun-layout';
import { createBoulders, createWaterScenery } from './water-scenery';
import { lump } from './water-beds';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast, offRoadByCrossings } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { bishanGroundHeight, buildBishanGround, distanceToBishanRiver, insideBishanWater } from './bishan-ground';
import { BISHAN_AREAS, BISHAN_CLUB, BISHAN_COURT, BISHAN_COURTS, BISHAN_FOOD_CENTRE, BISHAN_FOOTBRIDGES, BISHAN_GRANDSTAND, BISHAN_HILL, BISHAN_INTERCHANGE, BISHAN_J8, BISHAN_J8_ATRIUM, BISHAN_KERBED, BISHAN_LAND, BISHAN_LIBRARY, BISHAN_MONASTERY, BISHAN_MONASTERY_HALLS, BISHAN_PARK_BAND, BISHAN_PAVILION, BISHAN_POND, BISHAN_POOLS, BISHAN_POOL_BLOCK, BISHAN_POOL_DECK, BISHAN_PRECINCT, BISHAN_PRECINCT_GROUND, BISHAN_RANGE, BISHAN_RIVER_LINE, BISHAN_SLABS, BISHAN_SLAB_FOOT, BISHAN_SPORTS_HALL, BISHAN_STATION, BISHAN_STONES, BISHAN_STREETS, BISHAN_STUPA, BISHAN_TRACK, BISHAN_VALLEY, type BishanSlab, type Rect } from './bishan-layout';
export { BISHAN_MAP_ROADS } from './bishan-layout';

// Face east along the park connector from beside the oval pavilion: the river is south of it, the town south of that.
export const BISHAN_SPAWN = { x: -60, z: -74, yaw: -Math.PI / 2 };
/** The ground's height: the park's own, with the carriageways a kerb below their pavements on it. */
export const BISHAN_BOUNDS = { minX: -255, maxX: 255, minZ: -210, maxZ: 210, groundHeight: (x: number, z: number) => bishanGroundHeight(x, z) + BISHAN_KERBED.height(x, z) };
export { BISHAN_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Bishan, rebuilt in December 2026 from the `river-town` level plan
 * (src/plans/bishan-river-town.ts): Bishan-Ang Mo Kio Park across the whole map, with the Kallang River let out of its
 * canal into a bending stream in a shallow valley whose banks you walk down; Ang Mo Kio's blocks, the shelter court
 * and the Mayflower market north of Avenue 1; and the town south of the park, with Junction 8, the bus interchange,
 * the library, the station, the stadium and Kong Meng San. The ground is data in bishan-layout.ts and the park's
 * heights are bishan-ground.ts. The oval pavilion, the housing precinct with its galleries and the ground-level
 * station stand as they did. Everything new is drawn from general knowledge (docs/BISHAN.md).
 */
export function buildBishanScene() { return takeAllSteps(buildBishanSteps()); }
/** `buildBishanScene`, able to stop between its parts. */
export function* buildBishanSteps() {
  const kit = createSceneKit({ look: 'heartland',
    background: '#cddbd8', fogNear: 290, fogFar: 900,
    sun: { x: 130, y: 205, z: 120 }, shadow: { extent: 265, far: 680 },
    hemisphere: { sky: '#f4faf8', ground: '#75795f', intensity: 1.82 },
    module: true,
  });
  const { scene, box, cylinder, beam, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#e9e7d8');
  const water = kit.water('pond'), poolWater = kit.water('pool');
  const concrete = mat('#a9a89e'), pale = mat('#e6e1d3'), stone = mat('#b4b3a9'), dark = mat('#36434a');
  const glass = mat('#6f95a6', 0.22, 0.32), steel = roundMetalBars(mat('#b0b8bb', 0.28, 0.55)), wood = mat('#7b6148');
  const cobble = mat('#9a978c'), leaf = mat('#44703d'), lily = mat('#5f9a58');
  const orange = mat('#f0a044'), skin = mat('#b18c71'), terra = mat('#b0644a'), teal = mat('#2f7b84'), rust = mat('#a8563a');
  const ochre = mat('#d9b86a'), jade = mat('#3f7d5c'), vermilion = mat('#b23a2c'), gold = mat('#d8a02a', .45, .4), busRed = mat('#c8443a');
  const panels = ['#dcc98f', '#8fb6ae', '#c9a2a8', '#9db2c6', '#cfd3b6'].map(color => mat(color));
  // Every shop under the flats and in Junction 8 is a run of shop units (world-night-lights).
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['kopitiam', 'provisionShop', 'clinic', 'salon', 'tuition', 'bakery'];

  // Ground. The town is grass from edge to edge. The roads lie in it at street level (street-ground), laid on the
  // park's ground where they cross it on their causeways: carriageways a kerb down, with kerbs, verges, footways and
  // road paint. Every square and walk of the plan is laid flat on the grass and, like the grass, stops at the kerb
  // (bishan-layout.ts). Nothing here collides. Flat layers a few centimetres apart flicker from across the district,
  // so each is also pulled towards the camera.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, BISHAN_KERBED, {
    key: 'bishan', land: BISHAN_LAND, tarmac: mat('#565c5f', .9), base: bishanGroundHeight, water: insideBishanWater,
    within: (x, z) => Math.abs(x) < 253 && Math.abs(z) < 208,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const turf = layer('#9db476', 1), square = layer('#c9c2b0', 2), pavement = layer('#bdbcae', 3), lane = layer('#d8cfb6', 4), rubber = layer('#4c8ca0', 4), tarmac = layer('#565c5f', 5), track = layer('#b5553f', 6);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  // The land is one sheet with the park's band and the two pools cut out of it: the band is the graded ground of
  // bishan-ground.ts, with the river and the pond in it, and each pool gets a modelled bed.
  {
    const land = shapeOf(BISHAN_LAND); land.holes.push(shapeOf(rectOutline(BISHAN_PARK_BAND)), ...BISHAN_POOLS.map(pool => shapeOf(rectOutline(pool))));
    const ground = new THREE.Mesh(geo(offRoadByCrossings(streets.offRoad, BISHAN_KERBED, 'land', new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#7d9661'));
    // Its outline, with the park and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  yield;
  const park = buildBishanGround(kit, water, BISHAN_KERBED);
  yield;
  const g = bishanGroundHeight;
  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number, holes: readonly (readonly PlanPoint[])[] = []) {
    const shape = shapeOf(outline); for (const hole of holes) shape.holes.push(shapeOf(hole));
    const part = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const roads = BISHAN_STREETS.filter(street => street.kind === 'road');
  flat(rectOutline(BISHAN_TRACK), turf, .002);
  for (const area of BISHAN_AREAS) flat(planOutline(area), square, .004, area.id === 'pool-deck' ? BISHAN_POOLS.map(rectOutline) : []);
  for (const [x, z] of BISHAN_COURTS) flat([[x - 9, z - 7], [x + 9, z - 7], [x + 9, z + 7], [x - 9, z + 7]], rubber, .014);
  // Under every block the void deck is paved, with an apron a metre wide round it.
  for (const block of BISHAN_SLABS) flat(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => slabPoint(block, a * (block.long / 2 + 1), b * (block.deep / 2 + (b > 0 ? 2.4 : 1)))), pavement, .006);
  for (const street of BISHAN_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), lane, .012);
  // The bus bays with their apron on Bishan Street 22 are tarmac; the playground's pad is rubber.
  flat([[BISHAN_INTERCHANGE.minX, 30], [BISHAN_INTERCHANGE.maxX, 30], [BISHAN_INTERCHANGE.maxX, BISHAN_INTERCHANGE.maxZ - 8], [BISHAN_INTERCHANGE.minX, BISHAN_INTERCHANGE.maxZ - 8]], tarmac, .016);
  flat([[-10, -31], [10, -31], [10, -15], [-10, -15]], rubber, .014);
  [...pieces].forEach(([material, parts], i) => {
    const mesh = new THREE.Mesh(geo(offRoadByCrossings(streets.offRoad, BISHAN_KERBED, `layer-${i}`, mergeGeometries(parts, false)!)), material);
    // Draped paving: ground cover keeps grass off exactly where it lies and leaves its height alone.
    mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
    ownRaycasts.push(lazyRaycast(mesh));
  });
  /** A box turned on the spot. */
  const turned = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, material: THREE.Material, shadow = false) => { const mesh = box(x, y, z, w, h, d, material, scene, shadow); mesh.rotation.y = yaw; return mesh; };
  /** A convex outline that stops a walker, up to `maxY` when it is given. */
  const footprint = (corners: readonly PlanPoint[], maxY?: number) => {
    const points = corners.map(([x, z]) => ({ x, z }));
    kit.obstacles.push({ minX: Math.min(...points.map(q => q.x)), maxX: Math.max(...points.map(q => q.x)), minZ: Math.min(...points.map(q => q.z)), maxZ: Math.max(...points.map(q => q.z)), footprint: points, ...(maxY === undefined ? {} : { minY: 0, maxY }) });
  };
  /** Something low to crouch behind: `h` metres tall, and a shot goes over it. */
  const low = (x: number, z: number, w: number, d: number, h: number, base = 0) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: base, maxY: base + h });
  /** Upper floors over open ground: they stop a flight and a climb, not a walk. */
  const overhead = (r: Rect, minY: number, maxY: number) => (scene.userData.traversalObstacles ??= []).push({ ...r, minY, maxY });
  /** A wall or a block by its rectangle, standing on the ground. */
  const wall = (r: Rect, h: number, material: THREE.Material, shadow = true) => { box((r.minX + r.maxX) / 2, h / 2, (r.minZ + r.maxZ) / 2, r.maxX - r.minX, h, r.maxZ - r.minZ, material, scene, shadow); solid((r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2, r.maxX - r.minX, r.maxZ - r.minZ); };
  /** A post that holds a roof up and stops a round. */
  const post = (x: number, z: number, h: number, material: THREE.Material = concrete, r = .3) => { cylinder(x, h / 2, z, r, h, material); solid(x, z, r * 2 + .1, r * 2 + .1); };
  /** A planter: a concrete trough with a clipped hedge in it, waist high. */
  const planter = (x: number, z: number, w: number, d: number) => { box(x, .3, z, w, .6, d, concrete); box(x, .85, z, w - .3, .5, d - .3, leaf); low(x, z, w, d, 1.1); };
  /** A bench of timber slats, knee high. */
  const bench = (x: number, z: number, along: 'x' | 'z' = 'x') => { const [w, d] = along === 'x' ? [3, .7] : [.7, 3]; box(x, .25, z, w, .5, d, wood); low(x, z, w, d, .5); };
  /** A small building you cannot enter: a kiosk, a bin centre, a ticket office. */
  const hut = (x: number, z: number, w: number, d: number, h: number, wallMat: THREE.Material, roof: THREE.Material) => { box(x, h / 2, z, w, h, d, wallMat, scene, true); box(x, h + .15, z, w + .8, .3, d + .8, roof); solid(x, z, w, d); };
  /** A lamp on a tall post. */
  const lamp = (x: number, z: number) => { cylinder(x, 3.2, z, .16, 6.4, dark); box(x, 6.2, z, .8, .3, .8, pale); solid(x, z, .5, .5); };
  /** A bus standing in its bay. */
  /** A bus standing in its bay, or on the road a kerb down. */
  const bus = (x: number, z: number, along: 'x' | 'z') => {
    const [w, d] = along === 'x' ? [11.5, 2.55] : [2.55, 11.5], y = BISHAN_KERBED.height(x, z);
    box(x, y + 1.75, z, w, 2.9, d, busRed, scene, true); box(x, y + 2.2, z, w + .1, 1, d + .1, dark); box(x, y + .25, z, w - (along === 'x' ? 2.5 : .15), .5, d - (along === 'x' ? .15 : 2.5), dark); solid(x, z, w, d);
  };
  /** A pitched roof of two planes over a rectangle, with its ridge along x or z. */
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
  /** How far a point is from the nearest carriageway's kerb: negative on a road or its pavement. */
  const roadLines = roads.map(street => ({ id: street.id, half: street.width / 2 + streetPavement(street), line: planPath(street, 4) }));
  const lineDistance = (line: readonly PlanPoint[], x: number, z: number) => {
    let best = Infinity;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return best;
  };
  const kerbDistance = (x: number, z: number) => Math.min(...roadLines.map(({ half, line }) => lineDistance(line, x, z) - half));
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const boundsOf = (outline: readonly PlanPoint[]): Rect => ({ minX: Math.min(...outline.map(p => p[0])), maxX: Math.max(...outline.map(p => p[0])), minZ: Math.min(...outline.map(p => p[1])), maxZ: Math.max(...outline.map(p => p[1])) });
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  /** Ground a tree must keep off: the precinct, the paved squares, the open lawn round the pavilion, the playground,
   * the stadium, the arenas' rings and starts, and where a player arrives. */
  const keepClear: readonly Rect[] = [BISHAN_PRECINCT_GROUND, ...BISHAN_AREAS.map(area => boundsOf(area.outline)), BISHAN_TRACK,
    { minX: -104, maxX: -22, minZ: -100, maxZ: -66 }, { minX: -12, maxX: 12, minZ: -33, maxZ: -13 },
    around(BISHAN_COURT.x, BISHAN_COURT.z, 26), around(-158, -92, 10), around(232, -86, 10), around(-218, -74, 6), around(-60, 168, 6), around(BISHAN_SPAWN.x, BISHAN_SPAWN.z, 6),
    // Hardpoint rings and the lawns where the teams start.
    ...([[10, -95], [18, -49.5], [18, -25], [-60, -170], [-60, -109], [75, 68], [75, 108], [75, 146.5]] as const).map(([x, z]) => around(x, z, 6)),
    { minX: 9, maxX: 25, minZ: 40, maxZ: 53 }, { minX: 124, maxX: 137, minZ: 40, maxZ: 53 },
    { minX: -102, maxX: -82, minZ: -100, maxZ: -62 }, { minX: 100, maxX: 126, minZ: -104, maxZ: -62 }, { minX: -130, maxX: -120, minZ: -176, maxZ: -124 }, { minX: 0, maxX: 10, minZ: -178, maxZ: -126 }];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS.bishan.flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const treeSpots: PlanPoint[] = [];
  const walkLines = BISHAN_STREETS.filter(street => street.kind === 'walk').map(street => planPath(street, 3));
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. Refused where it would stand
   * on a road, on the river's banks, against a building, on a stamp or within reach of another tree. */
  const shade = (x: number, z: number, height: number, species: 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelutong-young' = 'rain-tree', force = false) => {
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if (!force && (!clearOfPassages('bishan', x, z, 2.5) || Math.abs(x) > 248 || Math.abs(z) > 204 || kerbDistance(x, z) < 1.5 || g(x, z) < -.01 || keepClear.some(r => within(r, x, z, 1))
      || kit.obstacles.some(o => x > o.minX - 2.5 && x < o.maxX + 2.5 && z > o.minZ - 2.5 && z < o.maxZ + 2.5)
      || BISHAN_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) || nearAnchor(x, z) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 9)
      || walkLines.some(line => line.some(([px, pz]) => Math.hypot(px - x, pz - z) < 3.2)))) return false;
    kit.plant(species, x, z, height, g(x, z)); solid(x, z, .9, .9); treeSpots.push([x, z]); return true;
  };
  yield;

  /** The housing precinct: two long blocks with recessed loggias and a corner core, on a hawker deck. Its lower floors
   * are the playable galleries (the vertical place below). It stands exactly as it did before the plan. */
  function precinct(x: number, z: number) {
    for (let i = 0; i < 2; i++) {
      const cz = z + (i - .5) * 26, len = 84 - i * 10, h = 34 + i * 6;
      for (const dx of [-len / 2 + 6, 0, len / 2 - 6]) for (const dz of [-6, 6]) { box(x + dx, 3, cz + dz, 2.2, 6, 2.2, concrete); solid(x + dx, cz + dz, 2.6, 2.6); }
      box(x, 6.4, cz, len, 0.8, 18, concrete);
      box(x, h / 2 + 7, cz, len - 4, h, 15, pale, scene, true);
      (scene.userData.traversalObstacles ??= []).push({ minX: x - (len - 4) / 2, maxX: x + (len - 4) / 2, minZ: cz - 7.5, maxZ: cz + 7.5, minY: 7, maxY: h + 7 });
      for (let y = 9; y < h + 6; y += STOREY) {
        const band = panels[(Math.round(y / STOREY) + i) % panels.length];
        for (const side of [-1, 1]) {
          box(x, y, cz + side * 7.8, len - 6, 2.2, 0.5, band);
          for (let dx = -len / 2 + 6; dx < len / 2 - 4; dx += 6) box(x + dx, y, cz + side * 8.1, 3.4, 1.5, 0.4, glass);
          // One recessed loggia row on the second storey, as with the earlier 3.2 m pitch.
          if (Math.round((y - 9) / STOREY) === 1) box(x - len / 4, y, cz + side * 8.4, 8, 2.4, 0.4, dark);
        }
      }
      for (const floor of [6.8, 10.8]) for (const side of [-1, 1]) {
        for (let dx = -len / 2 + 10; dx < len / 2 - 5; dx += 14) box(x + dx, floor + 1.2, cz + side * 7.57, 1.5, 2.4, .1, dark);
      }
      box(x, h + 8, cz, len - 2, 1.4, 17, stone);
      // The core stands 0.2 m proud of the slab's end wall: flush, the two lit walls would fight for the same pixels.
      box(x + len / 2 - 5.8, h / 2 + 8, cz, 8, h + 2, 14, concrete, scene, true);
    }
  }

  /** Bishan's NS platforms are at ground level; the Circle Line is underground. The compressed station stands as it
   * did, without an elevated viaduct. */
  function railStation(x: number, z: number) {
    box(x, 0.2, z, 22, 0.4, 52, concrete);
    for (const side of [-1, 1]) {
      box(x + side * 8.4, 2.8, z, 0.5, 5.6, 50, glass); solid(x + side * 8.4, z, 0.5, 50);
      box(x + side * 8.6, 4.8, z, 0.8, 0.6, 52, pale);
      for (let dz = -22; dz <= 22; dz += 11) {
        cylinder(x + side * 9, 3.2, z + dz, 0.32, 6.4, steel);
        solid(x + side * 9, z + dz, 0.8, 0.8);
      }
      const roof = box(x + side * 5, 6.7, z, 12, 0.5, 56, pale, scene, true);
      roof.rotation.z = side * 0.12;
    }
    box(x, 7.5, z, 2, 0.5, 56, glass);
    sign('NS17 / CC15  BISHAN', x, 5, z - 27, 22, 1.6, '#b8342c');
  }

  /** The shelter court: a shade structure over seats and a play surface. It stands as it did. */
  function shadeCourt(x: number, z: number) {
    box(x, 0.22, z, 40, 0.4, 30, mat('#7d8f63'));
    for (const dx of [-16, 16]) for (const dz of [-11, 11]) { cylinder(x + dx, 3.2, z + dz, 0.26, 6.4, steel); solid(x + dx, z + dz, 0.7, 0.7); }
    for (const side of [-1, 1]) { const sail = box(x, 6.8, z + side * 7, 36, 0.2, 18, panels[1], scene, true); sail.rotation.x = side * 0.16; }
    for (const dz of [-8, 8]) for (let dx = -12; dx <= 12; dx += 12) { kit.standOn(box(x + dx, 0.85, z + dz, 3.6, 0.22, 1.2, wood)); }
    for (const dx of [-18, 18]) beam(new THREE.Vector3(x + dx, 9, z), new THREE.Vector3(x + dx * 0.6, 6.8, z), 0.14, steel);
  }

  // Flats. Bishan's blocks have pitched tiled roofs: a void deck you can walk through under twelve or so floors, an
  // access corridor down one long face behind a coloured balustrade, a stair tower at each end and a red roof. A lift
  // lobby fills the middle of its foot and, under the longer blocks, a shop fills one end, so a block hides a person
  // standing behind it. A bench and a notice board stand in the open end. The upper floors do not wall off the ground.
  function flats(slab: BishanSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, deck = BISHAN_SLAB_FOOT.deck, band = panels[index % panels.length];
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
    // A stair tower at each end, and the pitched roof: two tiled planes off a ridge, with a gable wall at each end.
    for (const end of [-1, 1]) { put(end * (half + 1.6), (slab.height + deck + 1.2) / 2 + .1, 1.5, 3.2, slab.height + deck + 1, deep - 4, concrete, true); foot(end * (half + 1.6) - 1.6, end * (half + 1.6) + 1.6, -deep / 2 + 3.5, deep / 2 - .5); }
    const top = slab.height + deck, rise = 3.2, span = deep / 2 + 1.6, slope = Math.atan2(rise, span), run = Math.hypot(span, rise);
    put(0, top + .2, 0, slab.long + 1, .4, deep + 1.4, stone);
    for (const side of [-1, 1]) { const plane = put(0, top + .4 + rise / 2, side * span / 2, slab.long + 1.6, .3, run, terra, true); plane.rotation.order = 'YXZ'; plane.rotation.x = side * slope; }
    put(0, top + .5 + rise, 0, slab.long + 1.6, .4, 1, terra);
    for (const end of [-1, 1]) put(end * (half + .2), top + .4 + rise * .4, 0, .4, rise * .8, deep * .55, pale);
    const [lobbyFrom, lobbyTo] = BISHAN_SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, deck / 2, 0, lobbyTo - lobbyFrom, deck - .2, deep - 4.2, dark); foot(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (slab.long >= 54) {
      const middle = (BISHAN_SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - BISHAN_SLAB_FOOT.shopFrom;
      put(middle, deck / 2, 0, length, deck - .2, deep - 1.6, white); foot(BISHAN_SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 1.6, side * (deep / 2 - .55), length - 1.6, 2.2, .7, shopGlass); put(middle, 3.05, side * (deep / 2 + .3), length, .2, 1.6, index % 2 ? gold : rust); }
    }
    // The open end of the void deck: a bench against a pier line and the residents' notice board by the lobby.
    put(-half + 9, .25, -deep / 2 + 2.6, 3.2, .5, .7, wood); foot(-half + 7.4, -half + 10.6, -deep / 2 + 2.25, -deep / 2 + 2.95, .5);
    put(lobbyFrom - 2.4, 1.4, 0, .2, 1.8, 3, teal); foot(lobbyFrom - 2.5, lobbyFrom - 2.3, -1.5, 1.5, 2.3);
    if (slab.id.endsWith('-north') || slab.id === 'st14') {
      const [sx, sz] = slabPoint(slab, -half + 5, deep / 2 + 2.15);
      const number = sign(`BLK ${slab.number}`, sx, slab.height + deck - 2, sz, 7, 2.4, '#7a4a32'); number.rotation.y = yaw;
    }
  }

  /** A court between the flats: a playground on rubber with a play tower, a slide and spring riders, a fitness
   * corner on the grass beside it and a hedge down the two long sides. */
  function playCourt(x: number, z: number, index: number) {
    hut(x - 5, z - 2, 3, 3, 2.8, panels[index % panels.length], index % 2 ? rust : teal);
    box(x - 1.6, .7, z - 2, 4, .3, 1.2, gold).rotation.z = -.32; low(x - 1.6, z - 2, 4, 1.2, 1.2);
    for (const [dx, dz, colour] of [[4, -3, rust], [6, 2, teal], [1, 3.5, gold]] as const) { box(x + dx, .45, z + dz, 1.2, .9, .6, colour); low(x + dx, z + dz, 1.2, .6, .9); }
    for (const side of [-1, 1]) { box(x, .6, z + side * 8.4, 18, 1.2, 1.1, leaf); low(x, z + side * 8.4, 18, 1.1, 1.2); }
    // The fitness corner: a pull-up frame and two stations, just off the pad.
    const fx = x + 12.5;
    for (const dz of [-3, 0]) { box(fx, 1.15, z + dz, .16, 2.3, .16, steel); solid(fx, z + dz, .3, .3); }
    box(fx, 2.3, z - 1.5, .12, .12, 3.2, steel);
    box(fx, .55, z + 4, 1.6, 1.1, .6, gold); low(fx, z + 4, 1.6, .6, 1.1);
    // A bench on the pad's edge for whoever is minding the children.
    box(x - 7.6, .25, z + 4, .7, .5, 3, wood); low(x - 7.6, z + 4, .7, 3, .5);
  }

  /** A covered walk: a flat roof on posts along a path, the estate's own shelter from rain. It stops at a kerb. */
  function linkway(id: string) {
    const line = planPath(BISHAN_STREETS.find(street => street.id === id)!, 2);
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (kerbDistance(mx, mz) < 1) continue;
      turned(mx, 3, mz, length + .6, .25, 4.4, yaw, pale);
      const nx = -(bz - az) / length * 1.9, nz = (bx - ax) / length * 1.9;
      if (i % 2) for (const side of [-1, 1]) { box(ax + nx * side, 1.45, az + nz * side, .35, 2.9, .35, concrete); solid(ax + nx * side, az + nz * side, .5, .5); }
    }
  }

  /** A bus stop: a glass back, a roof and a bench. `along` is the axis its back runs down, and `away` the side its
   * back is on (the side the road is not on). */
  function busStop(x: number, z: number, away: 1 | -1, along: 'x' | 'z' = 'x') {
    if (along === 'x') { box(x, 1.2, z, 8, 2.4, .3, glass); solid(x, z, 8, .3); box(x, 2.6, z - away * 1.1, 8.6, .2, 2.6, rust); box(x, .45, z - away * .8, 6, .1, .5, wood); }
    else { box(x, 1.2, z, .3, 2.4, 8, glass); solid(x, z, .3, 8); box(x - away * 1.1, 2.6, z, 2.6, .2, 8.6, rust); box(x - away * .8, .45, z, .5, .1, 6, wood); }
  }

  /** A block with bands of shop windows at the ground and plain glazing over, for Junction 8, the library and the club. */
  function civicBlock(r: Rect, height: number, wallMat: THREE.Material, trim: THREE.Material, shops = true) {
    const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, w = r.maxX - r.minX, d = r.maxZ - r.minZ;
    wall(r, height, wallMat);
    for (let y = 2.2; y < height - 2.5; y += 4.6) {
      for (const z of [r.minZ - .15, r.maxZ + .15]) box(cx, y, z, w - 3, 3, .3, y < 3 && shops ? shopGlass : glass);
      for (const x of [r.minX - .15, r.maxX + .15]) box(x, y, cz, .3, 3, d - 3, y < 3 && shops ? shopGlass : glass);
    }
    box(cx, height + .3, cz, w + 1, .6, d + 1, trim);
  }

  // What stands as it did. Landmarks keep their authored shapes off the module (docs/SHAPE-LANGUAGE.md).
  precinct(BISHAN_PRECINCT.x, BISHAN_PRECINCT.z);
  kit.freeform(() => railStation(BISHAN_STATION.x, BISHAN_STATION.z));
  shadeCourt(BISHAN_COURT.x, BISHAN_COURT.z);
  // April 2014 park preview: an oval grey shade roof, cylindrical piers and horizontal louvres above an open paved
  // apron. Reviewed reference feature: kept exactly as authored, off the module. The lawn round it stays open.
  kit.freeform(() => {
    const p = BISHAN_PAVILION;
    box(p.x, 0.18, p.z, 42, 0.2, 15, concrete);
    const parkCanopy = cylinder(p.x, 6.5, p.z, 1, 0.45, steel);
    parkCanopy.scale.set(20, 1, 7);
    for (const dx of [-15, 15]) for (const dz of [-4, 4]) {
      cylinder(p.x + dx, 3.1, p.z + dz, 0.32, 6.2, pale);
      solid(p.x + dx, p.z + dz, 0.75, 0.75);
    }
    for (const y of [4.2, 4.8, 5.4]) box(p.x, y, p.z - 4, 32, 0.18, 0.15, steel);
  });
  sign('BISHAN–ANG MO KIO PARK', -60, 6.4, -88, 28, 2.3, '#2f6b6b');

  // The river park. The valley, the water, the pond and the hill are the graded ground; here are the ways across,
  // and what stands on the banks.
  {
    // Stepping stones: flat boulders a stride apart, wherever the line crosses water.
    for (const stones of BISHAN_STONES) {
      const [ax, az] = stones.from, [bx, bz] = stones.to, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      kit.freeform(() => { for (let d = 0, n = 0; d <= length; d += 2.3, n++) {
        const x = ax + (bx - ax) * d / length, z = az + (bz - az) * d / length, bed = g(x, z);
        if (bed > BISHAN_VALLEY.water + .04) continue;
        const stone1 = turned(x, (bed - .2 + BISHAN_VALLEY.water + .16) / 2, z, 1.8, BISHAN_VALLEY.water + .36 - bed, 1.7, yaw + (n % 2 ? .25 : -.2), cobble, true);
        kit.standOn(stone1, bed - .2);
      } });
    }
    const boulder = createBoulders(kit, '#aaa597');
    // Boulders left on the banks and in the bed, the way a restored channel is roughened: something to crouch behind.
    kit.freeform(() => { for (let i = 8; i < BISHAN_RIVER_LINE.length - 8; i += 9) {
      const [ax, az] = BISHAN_RIVER_LINE[i - 1], [bx, bz] = BISHAN_RIVER_LINE[i], length = Math.hypot(bx - ax, bz - az), side = i % 2 ? 1 : -1, reach = BISHAN_VALLEY.bed(bx) + BISHAN_VALLEY.bank(bx) * (i % 3 ? .62 : .1);
      const x = bx - (bz - az) / length * reach * side, z = bz + (bx - ax) / length * reach * side, base = g(x, z);
      if (Math.abs(x) > 250 || base > -.05 || kerbDistance(x, z) < 6 || BISHAN_STONES.some(s => lineDistance([s.from, s.to], x, z) < 5) || BISHAN_FOOTBRIDGES.some(b => Math.abs(b.x - x) < 6)) continue;
      const w = 2 + i % 4 * .3; boulder(x, base + .45, z, w, 1.3, w * .7, i * .7); low(x, z, w * .9, w * .9, 1.1, base);
    } });
    // Broken stone tipped along the water's edge on both sides, small enough to walk over, and broad leaves among it.
    const edge = createWaterScenery(kit, BISHAN_VALLEY.water, 7);
    for (let i = 5; i < BISHAN_RIVER_LINE.length - 5; i++) for (const side of [-1, 1]) {
      const [ax, az] = BISHAN_RIVER_LINE[i - 1], [bx, bz] = BISHAN_RIVER_LINE[i], length = Math.hypot(bx - ax, bz - az), thick = lump(Math.floor(i / 4), side + 5); if (thick < .3) continue;
      // The water's edge on this side: how far out the ground comes up through the surface.
      let out = BISHAN_VALLEY.bed(bx); while (out < 20 && g(bx - (bz - az) / length * out * side, bz + (bx - ax) / length * out * side) < BISHAN_VALLEY.water) out += .2;
      for (let k = 0; k < length * 5; k++) {
        const t = lump(i + k * .37, side), reach = out - 1.7 + lump(i, k + side * .3) * 2.7, x = ax + (bx - ax) * t - (bz - az) / length * reach * side, z = az + (bz - az) * t + (bx - ax) / length * reach * side, y = g(x, z), deep = BISHAN_VALLEY.water - y;
        if (Math.abs(x) > 262 || deep > .2 || deep < -.12 || lump(x, z) > thick || kerbDistance(x, z) < 2 || BISHAN_STONES.some(s => lineDistance([s.from, s.to], x, z) < 2) || BISHAN_FOOTBRIDGES.some(b => Math.abs(b.x - x) < 3)) continue;
        if (k % 9 === 0) { edge.broadleaf(x, y, z); continue; }
        const r = .1 + .3 * lump(z, x) ** 2; edge.rock(x, y + r * .15, z, r, .5 + .3 * lump(x, k), '#c4beb0');
      }
      yield;
    }
    edge.finish('bishan-river-stones');
    // Flowering clumps at the water's edge, in place of a rail.
    for (let i = 5; i < BISHAN_RIVER_LINE.length - 5; i += 6) {
      const [ax, az] = BISHAN_RIVER_LINE[i - 1], [bx, bz] = BISHAN_RIVER_LINE[i], length = Math.hypot(bx - ax, bz - az), side = i % 4 < 2 ? 1 : -1, reach = BISHAN_VALLEY.bed(bx) + BISHAN_VALLEY.bank(bx) * .66;
      const x = bx - (bz - az) / length * reach * side, z = bz + (bx - ax) / length * reach * side;
      if (Math.abs(x) > 250 || kerbDistance(x, z) < 4 || g(x, z) > -.02 || BISHAN_STONES.some(s => lineDistance([s.from, s.to], x, z) < 4) || BISHAN_FOOTBRIDGES.some(b => Math.abs(b.x - x) < 5)) continue;
      kit.plant(i % 3 ? 'heliconia' : 'torch-ginger', x, z, i % 3 ? 1.8 : 2.5, g(x, z));
      yield;
    }
    // A rail down each side of the two causeways, where the road crosses the valley, and the culvert's mouths.
    for (const id of ['marymount-road', 'bishan-road']) {
      const line = roadLines.find(road => road.id === id)!.line;
      let at = 1; for (let i = 1; i < line.length; i++) if (distanceToBishanRiver(...line[i]) < distanceToBishanRiver(...line[at])) at = i;
      const [ax, az] = line[at - 1], [bx, bz] = line[at], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), nx = -(bz - az) / length, nz = (bx - ax) / length;
      for (const side of [-1, 1]) {
        const x = bx + nx * 8.3 * side, z = bz + nz * 8.3 * side;
        turned(x, .55, z, 34, 1.1, .25, yaw, stone, true); footprint(([[-17, -.15], [17, -.15], [17, .15], [-17, .15]] as const).map(([u, v]) => [x + Math.cos(-yaw) * u - Math.sin(-yaw) * v, z + Math.sin(-yaw) * u + Math.cos(-yaw) * v] as const), 1.1);
        kit.freeform(() => turned(bx + nx * 11.4 * side, -.2, bz + nz * 11.4 * side, 9, .6, .5, yaw, dark));
      }
    }
    // The lotus pond of the Pond Gardens: too deep to wade, with a timber deck over its south bank and lily pads.
    const pond = BISHAN_POND;
    for (const row of waterRows(Array.from({ length: 20 }, (_, i) => [pond.x + Math.cos(i / 20 * Math.PI * 2) * (pond.radius + 3.6), pond.z + Math.sin(i / 20 * Math.PI * 2) * (pond.radius + 3.6)] as const), 2, BISHAN_BOUNDS)) kit.obstacles.push({ ...row, maxY: .2 });
    kit.freeform(() => {
      kit.standOn(box(pond.x, .18, pond.z + pond.radius + 3, 5, .24, 10, wood, scene, true), -1.2);
      for (const dx of [-2.4, 2.4]) box(pond.x + dx, .8, pond.z + pond.radius + 2, .12, 1, 8, wood);
      for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 2 + i % 4 * 2.4; cylinder(pond.x + Math.cos(a) * r, BISHAN_VALLEY.water + .03, pond.z + Math.sin(a) * r, .7 + i % 3 * .2, .04, lily); if (i % 3 === 0) cylinder(pond.x + Math.cos(a) * r + .3, BISHAN_VALLEY.water + .25, pond.z + Math.sin(a) * r, .14, .4, panels[2]); }
    });
    for (const [x, z, along] of [[-176, -84, 'z'], [-200, -110.5, 'x'], [-221.5, -88, 'z']] as const) bench(x, z, along);
    sign('POND GARDENS', -186, 1.4, -66, 9, .9, '#2f6b6b');
    // Recycle Hill: the old canal's concrete slabs stood on end on the top of a mound, and a bench to look out from.
    const hill = BISHAN_HILL;
    kit.freeform(() => { for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5 + .3, x = hill.x + Math.cos(a) * 2.6, z = hill.z + Math.sin(a) * 2.6;
      const slabUp = turned(x, hill.height + 1.3 + i % 2 * .4, z, .45, 2.8 + i % 2 * .8, 1.8, -a, concrete, true); slabUp.rotation.order = 'YXZ'; slabUp.rotation.z = (i % 2 ? .16 : -.12);
      kit.obstacles.push({ minX: x - .7, maxX: x + .7, minZ: z - .7, maxZ: z + .7, minY: hill.height, maxY: hill.height + 2.8 });
    } });
    sign('RECYCLE HILL', hill.x - 14, 1.4, hill.z + hill.radius + 1.5, 9, .9, '#2f6b6b');
    // The playground on the lawn inside the big bend: rubber mounds, a climbing frame and a swing.
    for (const [x, z, r, h, colour] of [[-5, -26, 2.6, 1.3, panels[1]], [3, -20, 3.2, 1.7, gold], [-4, -18.5, 1.8, .9, rust]] as const) { cylinder(x, h / 2, z, r, h, colour); low(x, z, r * 1.7, r * 1.7, h); }
    for (const dx of [-1.6, 1.6]) for (const dz of [-1.6, 1.6]) { box(6 + dx, 1.4, -27 + dz, .16, 2.8, .16, steel); solid(6 + dx, -27 + dz, .3, .3); }
    box(6, 2.8, -27, 3.6, .14, 3.6, teal); box(6, 1.5, -27, 3.4, .12, 3.4, wood);
    for (const dx of [-3, 3]) { box(-1 + dx, 1.3, -15.6, .14, 2.6, .14, steel); solid(-1 + dx, -15.6, .3, .3); }
    box(-1, 2.6, -15.6, 6.2, .14, .14, steel);
    bench(-11.4, -23, 'z'); bench(0, -32.4);
    // The café: a low timber and glass pavilion with a deep roof, and a terrace of tables between it and the river.
    {
      wall({ minX: 18, maxX: 36, minZ: -1, maxZ: 5 }, 3.6, wood);
      box(27, 1.8, -1.15, 15, 2.6, .3, shopGlass); box(27, 3.9, -2, 21, .35, 12, pale, scene, true);
      for (const x of [17.4, 36.6]) post(x, -6.6, 3.7, steel, .16);
      for (const [x, z] of [[18, -10.5], [24, -12.5], [30, -10], [36, -12.5]] as const) { cylinder(x, .4, z, .9, .8, white); low(x, z, 1.8, 1.8, .8); }
      planter(15.4, -8, 1.4, 7); planter(38.6, -8, 1.4, 7);
      sign('RIVERSIDE CAFÉ', 27, 4.7, -8.1, 12, 1, '#7a4a32').rotation.y = Math.PI;
    }
    // The riverside steps: three stone tiers down the north bank to the water.
    kit.freeform(() => { for (let tier = 0; tier < 3; tier++) {
      const z = -35.6 + tier * 2.6, top = g(93, z + 1.3) + .22;
      kit.standOn(box(93, top - .5, z, 16, 1, 2.6, tier % 2 ? pale : stone, scene, true), top - 1);
    } });
    sign('RIVERSIDE STEPS', 93, 1.3, -39, 9, .8, '#2f6b6b').rotation.y = Math.PI;
    // At the bend, where the connector is squeezed between the river and the avenue: stone seat walls on the bank's
    // top, the same either side of the middle, so the pinch is not one long view down the path.
    for (const [x, z] of [[2.6, -99.6], [17.4, -99.6]] as const) { box(x, .6, z, .8, 1.2, 5.4, stone, scene, true); low(x, z, .8, 5.4, 1.2); }
    for (const [x, z] of [[-14, -99.4], [34, -99.4]] as const) { hut(x, z, 3, 3, 2.6, pale, teal); }
    kit.freeform(() => { for (const [x, z, yaw] of [[-12, -88.4, .3], [-2, -90.4, .12], [22, -90.6, -.12], [32, -88.6, -.3]] as const) { const base = g(x, z); turned(x, base + .5, z, 5.4, 1.2, .8, yaw, stone, true); low(x, z, 5.2, 1, 1.1, base); } });
    // Toilets and a bicycle hire kiosk by Marymount Road, a shelter on the peninsula and a dog run in the east.
    hut(-113, -93, 10, 6, 3.2, pale, teal); box(-113, 1.6, -89.85, 4, 2.2, .3, dark);
    hut(-104, -66, 4, 3, 2.6, white, rust); for (let i = 0; i < 4; i++) { box(-109 + i * .9, .5, -62.6, .1, 1, 1.6, steel); } low(-107.6, -62.6, 3.4, 1.6, 1);
    for (const dx of [-3, 3]) for (const dz of [-2.4, 2.4]) post(18 + dx, -39 + dz, 3, wood, .18);
    box(18, 3.2, -39, 8.4, .3, 7, terra, scene, true); cylinder(18, .25, -39, 1.2, .5, stone); low(18, -39, 2.4, 2.4, .5);
    for (const [x, z, w, d] of [[176, -11.6, 26, .2], [176, 4.4, 26, .2], [163, -3.6, .2, 16], [189, -7, .2, 9.4]] as const) { box(x, .6, z, w, 1.2, d, steel); low(x, z, Math.max(w, .3), Math.max(d, .3), 1.2); }
    for (const [x, z] of [[170, -6], [182, -1]] as const) { box(x, .4, z, 3, .8, .9, panels[0]); low(x, z, 3, .9, .8); }
    sign('DOG RUN', 176, 1.6, 4.7, 6, .8, '#2f6b6b');
    // Lamps and benches down both paths, off the lane where a player arrives.
    for (const [id, gap, offset] of [['north-bank-path', 33, 3.4], ['south-bank-path', 41, 2.9]] as const) {
      const line = planPath(BISHAN_STREETS.find(street => street.id === id)!, 4); let travelled = 12, n = 0;
      for (let i = 1; i < line.length; i++) {
        const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
        for (; travelled < length; travelled += gap, n++) {
          const px = ax + (bx - ax) * travelled / length, pz = az + (bz - az) * travelled / length, nx = -(bz - az) / length, nz = (bx - ax) / length;
          // The lamp stands on the side away from the river, the bench on the river's side, looking at the water.
          const away = distanceToBishanRiver(px + nx, pz + nz) > distanceToBishanRiver(px - nx, pz - nz) ? 1 : -1;
          const lx = px + nx * offset * away, lz = pz + nz * offset * away, sx = px - nx * (offset - .6) * away + (bx - ax) / length * 6, sz = pz - nz * (offset - .6) * away + (bz - az) / length * 6;
          const clear = (x: number, z: number) => Math.abs(x) < 250 && kerbDistance(x, z) > 2 && g(x, z) === 0 && !within({ minX: -68, maxX: -20, minZ: -79, maxZ: -69 }, x, z) && !keepClear.slice(-14).some(r => within(r, x, z, 1)) && !nearAnchor(x, z, 4) && !kit.obstacles.some(o => x > o.minX - 1.5 && x < o.maxX + 1.5 && z > o.minZ - 1.5 && z < o.maxZ + 1.5);
          if (clear(lx, lz)) lamp(lx, lz);
          if (n % 2 === 0 && clear(sx, sz)) { const yaw = Math.atan2(-(bz - az), bx - ax); turned(sx, .25, sz, 3, .5, .7, yaw, wood); footprint(([[-1.5, -.35], [1.5, -.35], [1.5, .35], [-1.5, .35]] as const).map(([u, v]) => [sx + Math.cos(-yaw) * u - Math.sin(-yaw) * v, sz + Math.sin(-yaw) * u + Math.cos(-yaw) * v] as const), .5); }
        }
        travelled -= length;
      }
    }
  }

  // Ang Mo Kio's side, north of Avenue 1. Round the shelter court: a pavilion of stone tables, a playground, hedges
  // with gaps in them and a covered walk from the bus stop.
  {
    const c = BISHAN_COURT;
    playCourt(-94, -171, 1);
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) post(-24 + dx * 4, -171 + dz * 3, 3, concrete, .22);
    box(-24, 3.2, -171, 10, .3, 8, terra, scene, true);
    for (const [x, z] of [[-26.5, -171], [-21.5, -171]] as const) { cylinder(x, .4, z, .8, .8, stone); low(x, z, 1.6, 1.6, .8); }
    for (const x of [c.x - 24, c.x - 10, c.x + 10, c.x + 24]) planter(x, c.z + 19, 8, 1.4);
    for (const z of [c.z - 9, c.z + 9]) for (const side of [-1, 1]) planter(c.x + side * 24.5, z, 1.4, 8);
    for (const [x, z, along] of [[-44, -160.5, 'x'], [-76, -160.5, 'x']] as const) bench(x, z, along);
    // A bin centre and a row of parked bicycles give the two ends of the court something to stand behind.
    hut(-98, -128, 4, 5, 2.8, concrete, dark); hut(-22, -128, 4, 5, 2.8, concrete, dark);
    sign('BLK 121 SHELTER COURT', c.x, 5, c.z - 15.2, 18, 1.1, '#2f6b6b');
  }
  // The Mayflower market and food centre: one hall under a vented tiled roof, open on all sides, with a bank of stalls
  // down each long side and tables between; tables under umbrellas on the forecourt.
  {
    const f = BISHAN_FOOD_CENTRE, fx = (f.minX + f.maxX) / 2, fz = (f.minZ + f.maxZ) / 2;
    for (let x = f.minX + 1; x <= f.maxX - 1; x += (f.maxX - f.minX - 2) / 6) for (const z of [f.minZ + 1, f.maxZ - 1]) post(x, z, 6, pale, .4);
    pitched(f, 6, 3.4, 'x', terra, 2);
    for (let x = f.minX + 4; x < f.maxX; x += 8) { box(x, 10.2, fz, 3.4, 1, 3, stone); box(x, 10.9, fz, 4, .3, 4, dark); }
    overhead(f, 5.6, 11);
    for (const side of [-1, 1]) for (const [i, x] of [fx - 20, fx, fx + 20].entries()) {
      const z = fz + side * 11.6;
      box(x, 1.6, z, 15, 3.2, 4.4, panels[(i + (side > 0 ? 2 : 0)) % panels.length], scene, true); solid(x, z, 15, 4.4);
      box(x, 1.2, z - side * 2.4, 13.6, .9, .5, steel); low(x, z - side * 2.4, 13.6, .5, 1.1);
      for (const dx of [-5, 0, 5]) box(x + dx, 3.6, z - side * 2.4, 4.4, .9, .25, [teal, rust, gold][(i + Math.round(dx / 5) + 3) % 3]);
    }
    for (const dz of [-3.4, 3.4]) for (let x = f.minX + 8; x <= f.maxX - 8; x += 8) { box(x, .72, fz + dz, 2.4, .12, 1.3, white); box(x, .33, fz + dz, 2, .66, .9, orange); low(x, fz + dz, 2.4, 2.2, .8); }
    const umbrella = geo(new THREE.ConeGeometry(2, .7, 8));
    for (const x of [48, 62, 76, 90]) { cylinder(x, .4, -152, 1, .8, white); low(x, -152, 2, 2, .8); cylinder(x, 1.5, -152, .06, 3, steel); kit.freeform(() => { const cloth = new THREE.Mesh(umbrella, x % 4 ? rust : teal); cloth.position.set(x, 3.1, -152); scene.add(cloth); }); }
    planter(36, -175, 1.6, 10); planter(100.4, -175, 1.6, 10);
    sign('MAYFLOWER MARKET & FOOD CENTRE', fx, 7.4, f.maxZ + 2.4, 36, 1.8, '#8a4a20');
  }

  // The town centre. The bus interchange: one roof on columns, buses nose to the concourse along Bishan Place, queue
  // rails with gaps to board through, a ticket office and a route board.
  {
    const b = BISHAN_INTERCHANGE, cx = (b.minX + b.maxX) / 2;
    box(cx, 6.6, (b.minZ + b.maxZ) / 2, b.maxX - b.minX + 2, .6, b.maxZ - b.minZ + 4, white, scene, true);
    box(cx, 7.3, b.minZ - 2.2, b.maxX - b.minX, 1.2, .5, busRed);
    for (let x = b.minX + 2; x <= b.maxX - 2; x += 16) { post(x, b.maxZ - 7, 6.3, concrete, .45); post(x, b.maxZ - .6, 6.3, concrete, .45); }
    for (const x of [b.minX + 10, b.minX + 26, b.minX + 58, b.minX + 74]) bus(x, b.minZ + 7, 'z');
    for (const x of [b.minX + 10, b.minX + 26, b.minX + 42, b.minX + 58, b.minX + 74]) { box(x, .55, b.maxZ - 5.6, 9, 1.1, .16, steel); low(x, b.maxZ - 5.6, 9, .3, 1.1); }
    hut(b.minX + 3, b.maxZ - 3.4, 5, 4, 3, pale, busRed); box(b.minX + 5.6, 1.7, b.maxZ - 3.4, .2, 1.4, 2.8, glass);
    box(b.maxX - .4, 1.4, b.maxZ - 4, .3, 2.8, 7, panels[3], scene, true); solid(b.maxX - .4, b.maxZ - 4, .3, 7);
    sign('BISHAN BUS INTERCHANGE', cx, 7.3, b.minZ - 2.5, 34, 1.1, '#8f3526').rotation.y = Math.PI;
  }
  // Junction 8: four blocks of shops under one set of upper floors, with a way through it from Bishan Place to the
  // pools and a second way across it. Escalators, planters, a kiosk and benches stand in the ways through.
  {
    const j = BISHAN_J8, a = BISHAN_J8_ATRIUM, cz = (j.minZ + j.maxZ) / 2, cross = { minZ: cz - 4, maxZ: cz + 4 };
    for (const [minX, maxX] of [[j.minX, a.minX], [a.maxX, j.maxX]] as const) for (const [minZ, maxZ] of [[j.minZ, cross.minZ], [cross.maxZ, j.maxZ]] as const) civicBlock({ minX, maxX, minZ, maxZ }, 26, pale, teal);
    // The upper floors over the ways through, on round columns.
    box((a.minX + a.maxX) / 2, 17, cz, a.maxX - a.minX, 18, j.maxZ - j.minZ, pale, scene, true); overhead(a, 8, 26);
    for (const [minX, maxX] of [[j.minX, a.minX], [a.maxX, j.maxX]] as const) { box((minX + maxX) / 2, 17, cz, maxX - minX, 18, 8, pale, scene, true); overhead({ minX, maxX, ...cross }, 8, 26); }
    for (const z of [j.minZ + 4, j.minZ + 18, j.maxZ - 18, j.maxZ - 4]) for (const x of [a.minX + .8, a.maxX - .8]) post(x, z, 8, concrete, .5);
    for (const z of [j.minZ - .2, j.maxZ + .2]) box((a.minX + a.maxX) / 2, 15, z, a.maxX - a.minX - 2, 10, .3, glass);
    for (const x of [j.minX - .2, j.maxX + .2]) box(x, 14, cz, .3, 8, 6, glass);
    box((j.minX + j.maxX) / 2, 26.9, cz, j.maxX - j.minX + 2, 1.8, j.maxZ - j.minZ + 2, steel);
    for (let x = j.minX + 12; x < j.maxX; x += 22) box(x, 29.4, cz, 6, 3.2, 40, concrete);
    // In the way through: escalator blocks against the walls, planters, a kiosk and benches. The crossing is clear.
    for (const [x, z] of [[a.minX + 2.2, j.minZ + 14], [a.maxX - 2.2, j.maxZ - 14]] as const) { box(x, 2.2, z, 2.6, 4.4, 9, concrete, scene, true); box(x, 4.7, z, 2.8, .6, 9, steel); solid(x, z, 2.6, 9); }
    for (const [x, z] of [[a.maxX - 2.4, j.minZ + 9], [a.minX + 2.4, j.maxZ - 9]] as const) planter(x, z, 1.6, 6);
    hut(a.maxX - 3.4, j.minZ + 21, 3.4, 3.4, 2.6, white, rust); hut(a.minX + 3.4, j.maxZ - 21, 3.4, 3.4, 2.6, white, teal);
    for (const [x, z] of [[j.minX + 14, cz + 2.6], [j.maxX - 14, cz - 2.6]] as const) { bench(x, z); yield; }
    for (const [x, z] of [[j.minX + 24, cz - 2.4], [j.maxX - 24, cz + 2.4]] as const) planter(x, z, 5, 1.4);
    sign('JUNCTION 8', (a.minX + a.maxX) / 2, 22.6, j.minZ - .5, 30, 2.6, '#2f4a56').rotation.y = Math.PI;
    sign('JUNCTION 8', j.maxX + .5, 22.6, cz - 20, 26, 2.4, '#2f4a56').rotation.y = Math.PI / 2;
    // Bishan Place, between the interchange and the mall: trees in round planters, benches, a clock and bicycles.
    for (const [x, z] of [[48, 68.5], [102, 68.5]] as const) { cylinder(x, .4, z, 2.2, .8, concrete); low(x, z, 4, 4, .8); kit.plant('yellow-rain-tree', x, z, 9); solid(x, z, .9, .9); treeSpots.push([x, z]); }
    for (const [x, z] of [[58, 73.6], [92, 73.6], [36, 64.2], [112, 64.2]] as const) bench(x, z);
    // A flower kiosk and a newsstand either side of the plaza's middle, and planters, so the plaza is not one long view.
    hut(63.6, 68.6, 3.4, 3.4, 2.6, white, jade); hut(86.4, 67.4, 3.4, 3.4, 2.6, white, rust);
    planter(66, 73.6, 6, 1.4); planter(84, 63, 6, 1.4);
    box(128, 3, 68.5, .8, 6, .8, dark, scene, true); box(128, 5.4, 68.5, 1.6, 1.6, 1.6, white); solid(128, 68.5, .9, .9);
    for (const z of [84, 100, 118, 132]) planter(125, z, 1.6, 7);
    for (const [x, z] of [[131, 92], [131, 126]] as const) lamp(x, z);
  }
  // The library, with its reading pods of coloured glass sticking out over the lane, and the community club.
  {
    const lib = BISHAN_LIBRARY, lz = (lib.minZ + lib.maxZ) / 2;
    civicBlock(lib, 20, white, dark, false);
    for (const [i, [y, z, d]] of ([[7.4, lib.minZ + 6, 7], [11.6, lz + 3, 9], [15.4, lib.maxZ - 6.4, 6], [10.2, lib.minZ + 15.6, 4.4]] as const).entries()) box(lib.maxX + 1.9, y, z, 3.8, 3, d, [gold, panels[1], panels[2], panels[3]][i], scene, true);
    overhead({ minX: lib.maxX, maxX: lib.maxX + 3.8, minZ: lib.minZ, maxZ: lib.maxZ }, 5.8, 17);
    box((lib.minX + lib.maxX) / 2, 4.4, lib.minZ - 2.2, 12, .4, 4.4, dark, scene, true); for (const dx of [-5, 5]) post((lib.minX + lib.maxX) / 2 + dx, lib.minZ - 3.8, 4.2, steel, .2);
    sign('BISHAN PUBLIC LIBRARY', (lib.minX + lib.maxX) / 2, 17.4, lib.minZ - .4, 20, 1.6, '#34424a').rotation.y = Math.PI;
    const c = BISHAN_CLUB, cx = (c.minX + c.maxX) / 2;
    civicBlock(c, 13, pale, rust, false);
    box(cx, 4.4, c.minZ - 2, 14, .4, 4, rust, scene, true); for (const dx of [-6, 6]) post(cx + dx, c.minZ - 3.4, 4.2, concrete, .25);
    sign('BISHAN COMMUNITY CLUB', c.maxX + .4, 10.4, (c.minZ + c.maxZ) / 2, 24, 1.6, '#7a3a26').rotation.y = Math.PI / 2;
    // The yard between them: a tree in a round planter and two benches.
    cylinder(9, .4, 98, 2.2, .8, concrete); low(9, 98, 4, 4, .8); kit.plant('tembusu', 9, 98, 10); solid(9, 98, .9, .9); treeSpots.push([9, 98]);
    bench(15.6, 94.6); bench(15.6, 101.4);
    for (const z of [80, 122, 140]) lamp(22.6, z);
  }
  // The swimming complex: two pools let into a paved deck, a block of changing rooms with seats in front of it,
  // lifeguard chairs and hedges round the deck.
  {
    const d = BISHAN_POOL_DECK, s = BISHAN_POOL_BLOCK, sx = (s.minX + s.maxX) / 2;
    for (const pool of BISHAN_POOLS) {
      const sheet = new THREE.Mesh(geo(new THREE.ShapeGeometry(shapeOf(rectOutline(pool))).rotateX(-Math.PI / 2).translate(0, .13, 0)), poolWater);
      sheet.receiveShadow = true; scene.add(sheet);
      for (const row of waterRows(rectOutline(pool), 2, BISHAN_BOUNDS)) kit.obstacles.push({ ...row, maxY: .2 });
      const px = (pool.minX + pool.maxX) / 2, pz = (pool.minZ + pool.maxZ) / 2;
      for (const z of [pool.minZ - .3, pool.maxZ + .3]) box(px, .15, z, pool.maxX - pool.minX + 1.2, .3, .6, white);
      for (const x of [pool.minX - .3, pool.maxX + .3]) box(x, .15, pz, .6, .3, pool.maxZ - pool.minZ, white);
    }
    wall(s, 5, pale); box(sx, 5.2, s.minZ - 1.6, s.maxX - s.minX + 2, .3, 9, teal, scene, true); for (let x = s.minX + 1; x <= s.maxX; x += 15) post(x, s.minZ - 4.6, 5, steel, .18);
    kit.standOn(box(sx, .4, s.minZ - 1.5, s.maxX - s.minX, .8, 3, concrete, scene, true));
    for (let z = 156; z <= 168; z += 4) { box(90.4, .45, z, .9, .6, .9, panels[3]); low(90.4, z, .9, .9, .75); }
    for (const [x, z] of [[56, 151], [106, 171]] as const) { box(x, 1.2, z, 1.2, 2.4, 1.2, white, scene, true); box(x, 2.6, z, 1.6, .2, 1.6, busRed); solid(x, z, 1.2, 1.2); }
    for (const [x, z, w, dd] of [[d.minX + 16, d.minZ + 1, 24, 1.2], [d.minX + 66, d.minZ + 1, 28, 1.2], [d.minX + 1, d.minZ + 16, 1.2, 26], [d.maxX - 1, d.minZ + 18, 1.2, 30]] as const) { box(x, .6, z, w, 1.2, dd, leaf); low(x, z, w, dd, 1.2); }
    bench(120, 172, 'z'); bench(40, 162, 'z');
    sign('BISHAN SWIMMING COMPLEX', sx, 5.9, s.minZ - 6.2, 30, 1.2, '#1d5c66').rotation.y = Math.PI;
  }
  // The station's forecourt: a taxi stand under a roof, planters, the covered walk across Bishan Road and a bus stop.
  {
    for (const z of [38, 50]) for (const x of [160, 170]) post(x, z, 3.2, steel, .16);
    box(165, 3.4, 44, 12, .25, 14, pale, scene, true); box(165, .5, 44, .2, 1, 10, steel); low(165, 44, .3, 10, 1);
    for (const [x, z] of [[178, 34], [178, 86]] as const) planter(x, z, 8, 1.6);
    for (const z of [48, 76]) planter(186.4, z, 1.4, 7);
    bench(176, 56, 'z'); bench(176, 72, 'z'); lamp(158, 58); lamp(158, 84);
  }
  // Bishan Stadium, with the practice range on its pitch: a running track, goals, a grandstand of four tiers under a
  // roof on its east side, floodlight masts and a scoreboard. The sports hall stands south of it.
  {
    const { minX, maxX, minZ, maxZ } = BISHAN_TRACK, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const oval = (inset: number) => { const x0 = minX + inset, x1 = maxX - inset, z0 = minZ + inset, z1 = maxZ - inset, r = (x1 - x0) / 2, points: PlanPoint[] = [];
      for (let i = 0; i <= 12; i++) { const a = i * Math.PI / 12; points.push([cx + Math.cos(a) * r, z1 - r + Math.sin(a) * r]); }
      for (let i = 0; i <= 12; i++) { const a = Math.PI + i * Math.PI / 12; points.push([cx + Math.cos(a) * r, z0 + r + Math.sin(a) * r]); }
      return points; };
    const shape = shapeOf(oval(1)); shape.holes.push(shapeOf(oval(7)));
    const ring = new THREE.Mesh(geo(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2)), track);
    ring.position.y = .012; ring.receiveShadow = true; ring.userData.groundPaving = true; scene.add(ring);
    for (let dx = -16; dx <= 16; dx += 16) box(BISHAN_RANGE.x + dx, .03, cz, .3, .02, maxZ - minZ - 20, white);
    for (const z of [minZ + 9, maxZ - 9]) { for (const dx of [-3.6, 3.6]) { box(cx + dx, 1.2, z, .14, 2.4, .14, white); solid(cx + dx, z, .3, .3); } box(cx, 2.4, z, 7.3, .14, .14, white); }
    const gs = BISHAN_GRANDSTAND, gz = (gs.minZ + gs.maxZ) / 2;
    for (let tier = 0; tier < 4; tier++) kit.standOn(box(gs.minX + 1.4 + tier * 2.6, .45 + tier * .45, gz, 2.6, .9 + tier * .9, gs.maxZ - gs.minZ, tier % 2 ? pale : concrete, scene, true));
    wall({ minX: gs.maxX - 2.4, maxX: gs.maxX, minZ: gs.minZ, maxZ: gs.maxZ }, 8, pale);
    box(gs.minX + 6, 9.2, gz, 14, .4, gs.maxZ - gs.minZ + 2, white, scene, true); for (let z = gs.minZ + 2; z <= gs.maxZ - 2; z += 12.5) box(gs.minX + 6, 8.6, z, 12, .8, .4, steel);
    overhead(gs, 8.8, 9.6);
    for (const [x, z] of [[minX - 3, minZ - 1], [maxX + 2.4, minZ - 3], [minX - 3, maxZ + 1], [maxX + 2.4, maxZ + 3]] as const) { post(x, z, 20, steel, .3); box(x, 20.6, z, 3, 1.6, .5, dark); }
    box(cx, 3.4, maxZ + 3, 9, 4, .5, dark, scene, true); solid(cx, maxZ + 3, 9, .5);
    const hall = BISHAN_SPORTS_HALL, hx = (hall.minX + hall.maxX) / 2;
    wall(hall, 10, white); pitched(hall, 10, 2.4, 'x', teal, 1);
    box(hx, 6.4, hall.minZ - .15, hall.maxX - hall.minX - 6, 2.4, .3, glass);
    sign('BISHAN STADIUM', minX - 4.4, 2.2, cz, 14, 1.4, '#8f3526').rotation.y = -Math.PI / 2;
    box(minX - 4.6, .7, cz, .7, 1.4, 15, stone, scene, true); low(minX - 4.6, cz, .7, 15, 1.4);
    sign('BISHAN SPORTS HALL', hx, 8.6, hall.minZ - .4, 24, 1.4, '#1d5c66').rotation.y = Math.PI;
  }

  // Sin Ming: Kong Meng San Phor Kark See Monastery. A walled court entered through a three-arched gate on the north,
  // with the Hall of Great Compassion on its axis, the Pagoda of 10,000 Buddhas under its golden stupa on the east,
  // a bell tower and the columbarium down the west wall. There are three ways in.
  {
    const m = BISHAN_MONASTERY, h = BISHAN_MONASTERY_HALLS, wallH = 3.2;
    const run = (r: Rect) => { wall(r, wallH, ochre); box((r.minX + r.maxX) / 2, wallH + .2, (r.minZ + r.maxZ) / 2, r.maxX - r.minX + .8, .4, r.maxZ - r.minZ + .8, jade); };
    for (const [x0, x1] of [[m.minX, -207], [-189, m.maxX]] as const) run({ minX: x0, maxX: x1, minZ: m.minZ, maxZ: m.minZ + .8 });
    for (const [z0, z1] of [[m.minZ, 126], [134, m.maxZ]] as const) run({ minX: m.maxX - .8, maxX: m.maxX, minZ: z0, maxZ: z1 });
    for (const [x0, x1] of [[m.minX, -176], [-168, m.maxX]] as const) run({ minX: x0, maxX: x1, minZ: m.maxZ - .8, maxZ: m.maxZ });
    run({ minX: m.minX, maxX: m.minX + .8, minZ: m.minZ, maxZ: m.maxZ });
    // The gate: four red piers carrying three tiled roofs, the middle one higher.
    for (const x of [-207, -201, -195, -189]) { box(x, 3, m.minZ + .4, 1.2, 6, 1.6, vermilion, scene, true); solid(x, m.minZ + .4, 1.2, 1.6); }
    pitched({ minX: -208, maxX: -188, minZ: m.minZ - .8, maxZ: m.minZ + 1.6 }, 6, 1.4, 'x', jade, 1); pitched({ minX: -202, maxX: -194, minZ: m.minZ - .8, maxZ: m.minZ + 1.6 }, 8, 1.4, 'x', jade, 1.2);
    box(-198, 7.2, m.minZ + .4, 7, 1.6, 1, vermilion); overhead({ minX: -208, maxX: -188, minZ: m.minZ - 1.5, maxZ: m.minZ + 2.4 }, 5.6, 10);
    // The great hall: red walls on a stone base behind a veranda of columns, under a two-tier roof.
    {
      const r = h.main, cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, eaves = 6.8;
      wall({ minX: r.minX + 2.4, maxX: r.maxX - 2.4, minZ: r.minZ + 2.4, maxZ: r.maxZ - 2.4 }, eaves, vermilion);
      box(cx, .2, cz, r.maxX - r.minX, .4, r.maxZ - r.minZ, stone);
      for (let x = r.minX + .8; x <= r.maxX - .7; x += (r.maxX - r.minX - 1.6) / 5) for (const z of [r.minZ + .8, r.maxZ - .8]) post(x, z, eaves, vermilion, .3);
      for (const z of [r.minZ + 2.25, r.maxZ - 2.25]) box(cx, 2.3, z, 4, 3.8, .3, dark);
      pitched(r, eaves, 2.8, 'x', jade, 1.8);
      box(cx, eaves + 3.2, cz, r.maxX - r.minX - 12, 1.6, r.maxZ - r.minZ - 10, vermilion); pitched({ minX: r.minX + 6, maxX: r.maxX - 6, minZ: r.minZ + 5, maxZ: r.maxZ - 5 }, eaves + 4, 2.8, 'x', jade, 1.6);
    }
    wall(h.columbarium, 5, ochre); pitched(h.columbarium, 5, 2, 'z', jade, 1.2);
    for (let z = h.columbarium.minZ + 3; z < h.columbarium.maxZ; z += 7) post(h.columbarium.maxX + 2, z, 4.6, vermilion, .22);
    { const t = h.bell, tx = (t.minX + t.maxX) / 2, tz = (t.minZ + t.maxZ) / 2; wall({ minX: tx - 3, maxX: tx + 3, minZ: tz - 3, maxZ: tz + 3 }, 8.4, ochre); box(tx, 6.4, tz, 6.6, 1.8, 6.6, dark); pitched(t, 8.4, 2.2, 'x', jade, 1.2); }
    // The pagoda: a square white hall with a terrace round its top, and on it a drum, a golden bell and a spire.
    const p = BISHAN_STUPA;
    wall({ minX: p.x - p.half, maxX: p.x + p.half, minZ: p.z - p.half, maxZ: p.z + p.half }, 9, white);
    box(p.x, 9.3, p.z, p.half * 2 + 1.6, .6, p.half * 2 + 1.6, stone); for (const y of [3, 6.4]) box(p.x, y, p.z, p.half * 2 + .3, 1.6, p.half * 2 + .3, glass);
    for (const side of [-1, 1]) box(p.x + side * 3, 2, p.z - p.half - .2, 2, 3.6, .3, vermilion);
    {
      const parts = new Map<THREE.Material, THREE.BufferGeometry[]>(), add = (material: THREE.Material, part: THREE.BufferGeometry) => parts.set(material, [...parts.get(material) ?? [], part]);
      add(white, new THREE.CylinderGeometry(5.6, 6.4, 3, 16).translate(p.x, 11.1, p.z));
      add(gold, new THREE.SphereGeometry(5.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1).translate(p.x, 12.6, p.z));
      add(gold, new THREE.CylinderGeometry(1.3, 1.6, 1.6, 8).translate(p.x, 19.9, p.z));
      add(gold, new THREE.ConeGeometry(1.1, 8, 10).translate(p.x, 24.6, p.z));
      for (const [material, list] of parts) { const mesh = new THREE.Mesh(geo(mergeGeometries(list.map(part => part.toNonIndexed()), false)!), material); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); list.forEach(part => part.dispose()); }
    }
    // In the court: the urn before the hall, stone lanterns down the axis, planters, benches and a bodhi tree.
    cylinder(-200, 1, 126, 1.5, 2, dark); solid(-200, 126, 3, 3);
    for (const [x, z] of [[-206, 124], [-194, 124], [-222, 162], [-178, 162]] as const) { box(x, 1, z, .7, 2, .7, stone, scene, true); box(x, 2.2, z, 1.2, .5, 1.2, stone); solid(x, z, .8, .8); yield; }
    for (const [x, z] of [[-226, 128], [-176, 128], [-176, 168], [-152.6, 160]] as const) planter(x, z, 3, 3);
    cylinder(-226, .4, 150, 2.4, .8, concrete); low(-226, 150, 4.4, 4.4, .8); kit.plant('rain-tree', -226, 150, 11); solid(-226, 150, .9, .9); treeSpots.push([-226, 150]);
    bench(-229.5, 142, 'z'); bench(-176, 144, 'z'); bench(-200, 168);
    sign('KONG MENG SAN PHOR KARK SEE', -198, 9.4, m.minZ - .9, 16, 1, '#7a2318').rotation.y = Math.PI;
  }
  yield;

  BISHAN_SLABS.forEach(flats);
  yield;
  BISHAN_COURTS.forEach(([x, z], i) => playCourt(x, z, i));
  for (const street of BISHAN_STREETS) if (street.id.startsWith('linkway-')) linkway(street.id);

  // Bus stops on Avenue 1, Bishan Street 22, Bishan Road and Braddell Road, with their backs to the lawn.
  busStop(-60, -116.8, -1); bus(-46, -112.6, 'x'); busStop(-20, -103.6, 1); busStop(150, -122.4, -1); busStop(-170, -111.6, 1);
  busStop(-30, 34.2, 1); busStop(176, 9.8, -1); busStop(-30, 181.4, -1); busStop(153.4, 62, 1, 'z'); busStop(-146.6, 76, -1, 'z');

  // Trees. The park first: scattered over its lawns, clear of the river's banks, the paths and the open lawn round
  // the pavilion. Then the verge of every road, the lawns beside the flats, and the lawns the plan left bare.
  {
    const amk = roadLines.find(road => road.id === 'amk-avenue-1')!.line, street22 = roadLines.find(road => road.id === 'bishan-street-22')!.line;
    for (let gx = -250; gx < 250; gx += 14) for (let gz = -106; gz < 14; gz += 14) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 9, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 9;
      const north = Math.min(...amk.filter(([x]) => Math.abs(x - tx) < 12).map(([, z]) => z)) + 10, south = Math.max(...street22.filter(([x]) => Math.abs(x - tx) < 12).map(([, z]) => z), tx < -134 ? 12 : -Infinity) - 9;
      if (tz < north || tz > south || distanceToBishanRiver(tx, tz) < 21 || Math.hypot(tx - BISHAN_HILL.x, tz - BISHAN_HILL.z) < BISHAN_HILL.radius + 2 || Math.hypot(tx - BISHAN_POND.x, tz - BISHAN_POND.z) < BISHAN_POND.radius + BISHAN_POND.bank + 2 || within({ minX: 14, maxX: 40, minZ: -16, maxZ: 8 }, tx, tz, 2)) continue;
      shade(tx, tz, 9 + Math.abs(gx + gz) % 5, (gx + gz) % 3 ? (gx + gz) % 2 ? 'tembusu' : 'rain-tree' : 'jelutong-young');
      yield;
    }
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
        yield;
      }
    }
    for (const [i, slab] of BISHAN_SLABS.entries()) for (const [u, v] of [[-slab.long / 4, -slab.deep / 2 - 7], [slab.long / 4, slab.deep / 2 + 8]] as const) { const [tx, tz] = slabPoint(slab, u, v); shade(tx, tz, 9 + i % 3, i % 3 ? 'rain-tree' : 'tembusu'); }
    for (const [x, z] of [[-120, 70], [-122, 120], [-118, 160], [-30, 170], [-90, 44], [-30, 46], [0, 150], [10, 170], [-4, 178], [146, 6], [228, 6], [246, 100], [246, 150], [240, 190], [150, 186], [-246, 104], [-140, 180], [-246, 180], [-246, 0], [16, -130], [24, -170], [20, -200], [130, -130], [-150, -200], [-128, -128], [-128, -196], [150, -200], [250, -120], [-250, -120], [228, 30], [214, 92]] as const) shade(x, z, 10, (x + z) % 2 ? 'tembusu' : 'rain-tree');
    // The planting sites' two open-grown park trees stand where vegetation-sites puts them; nothing crowds them.
  }

  const pedestrians = ['#e9e7d8', '#6f95a6', '#a8563a', '#8fb6ae'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-100 + index * 14, -76.5, shirt, skin, dark), walker(25, 80 + index * 12, shirt, skin, dark)]);
  const car = kit.car(mat('#86a094'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(BISHAN_STAMPS, orange);
  scene.userData.districtFeatures = ['bending-river-valley', 'banks-you-walk-down', 'wadeable-river-bed', 'stepping-stones', 'walkable-river-footbridges', 'channel-boulders', 'lotus-pond-deck', 'recycle-hill', 'riverside-steps', 'recessed-loggia-slabs', 'pitched-roof-flats', 'shade-sail-court', 'ground-level-station', 'mall-with-ways-through', 'bus-interchange-on-bishan-place', 'library-reading-pods', 'stadium-and-swimming-complex', 'golden-stupa-pagoda', 'vented-market-and-food-centre', 'covered-linkways', 'bent-roads'];
  scene.userData.referenceFeatures = ['bishan-park-road-0:oval-shade-pavilion', 'bishan-park-road-0:open-park-lawn'];

  // Levolution (docs/LEVOLUTION.md): a rain tree at the bend falls across the park connector, the shelter in front
  // of the shade court comes down, and so do the awning on Bishan Place and the shelter on the playground lawn.
  stageTree(kit, 'bend-tree', 0, -99.6, 0, 13);
  stageCanopy(kit, 'court-shelter', -60, -123.4, 12, 4);
  stageCanopy(kit, 'place-awning', 75, 68, 12, 6);
  stageCanopy(kit, 'lawn-shelter', 31, -27, 12, 6);
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors, the river's banks and whatever is there.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('bishan', [BISHAN_SPAWN, ...BISHAN_STAMPS, ...arenaPoints('bishan')]);
  const fits = (x: number, z: number, r: number) => clearOfPassages('bishan', x, z, r) && Math.abs(x) < 248 && Math.abs(z) < 204 && g(x, z) > -.01 && !keepClear.some(k => within(k, x, z, 1))
    && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const species = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, species[t.species], true);
  });
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }
  yield;
  const world = withVerticalPlaces(withVerticalRoutes(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = 70 + ((time * 1.1 + index * 15) % 70); person.rotation.y = Math.PI; }
        else { person.position.x = -112 + ((time * 1.3 + index * 23) % 80); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), BISHAN_FOOTBRIDGES.map(bridge => ({
    id: `river-footbridge-${bridge.id}`, name: bridge.name, width: 5, color: '#8a7152', railColor: '#adb5b8',
    points: [{ x: bridge.x, z: bridge.from, y: 0 }, { x: bridge.x, z: bridge.from + 9, y: 2.4 }, { x: bridge.x, z: bridge.to - 9, y: 2.4 }, { x: bridge.x, z: bridge.to, y: 0 }],
    note: 'A footbridge over the river: the dry, open way across. Wading is the other. Placement and dimensions are compressed.',
  }))), [{
    id: 'bishan-housing-court', name: 'Bishan housing galleries and void decks',
    note: 'Authored playable housing precinct: two gallery circuits and open ground-level passage, not a surveyed access plan.',
    floors: [6.8, 10.8].flatMap(y => [
      { id: `north-${y}`, x: -60, z: 79, y, width: 96, depth: 10 },
      { id: `south-${y}`, x: -60, z: 131, y, width: 96, depth: 10 },
      { id: `west-${y}`, x: -108, z: 105, y, width: 10, depth: 62 },
      { id: `east-${y}`, x: -12, z: 105, y, width: 10, depth: 62 },
      ...(y === 6.8 ? [{ id: `court-${y}`, x: -60, z: 105, y, width: 86, depth: 10 }] : []),
    ]),
    connections: [
      { id: 'north-west-entry', from: { x: -100, z: 55, y: 0 }, to: { x: -100, z: 74, y: 6.8 }, width: 6, stairs: true },
      { id: 'south-east-entry', from: { x: -20, z: 155, y: 0 }, to: { x: -20, z: 136, y: 6.8 }, width: 6, stairs: true },
      { id: 'court-west-stairs', from: { x: -80, z: 105, y: 6.8 }, to: { x: -103, z: 105, y: 10.8 }, width: 4, stairs: true },
      { id: 'court-east-stairs', from: { x: -40, z: 105, y: 6.8 }, to: { x: -17, z: 105, y: 10.8 }, width: 4, stairs: true },
    ],
    fixtures: [6.8, 10.8].flatMap(y => [-76, -44].map(x => ({ x, z: 79, y: y + .6, width: 5, height: 1.2, depth: 2, color: '#839875' }))),
  }]);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); park.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
