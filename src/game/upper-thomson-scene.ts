import { faceUp } from './face-up';
import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { isCarSized, parkCar } from './parked-cars';
import { clearOfPassages } from './passages';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { UPPER_THOMSON_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalRoutes } from './vertical-routes';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { bankProfile, createWaterScenery } from './water-scenery';
import { slabPoint } from './yishun-layout';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { THOMSON_FOREST_REST } from './bukit-thomson-rest-places';
import { deckRect, houseLot, insideUpperThomsonForest, insideUpperThomsonLake, insideUpperThomsonWater, offsetRing, shoreDistance, upperThomsonWaterRows, UPPER_THOMSON_AREAS, UPPER_THOMSON_BANK, UPPER_THOMSON_COFFEE_SHOP, UPPER_THOMSON_COMMUNITY_CLUB, UPPER_THOMSON_COURTS, UPPER_THOMSON_DECKS, UPPER_THOMSON_FERN_BEDS, UPPER_THOMSON_FIELD, UPPER_THOMSON_FIVE_FOOT, UPPER_THOMSON_FOREST, UPPER_THOMSON_HAWKER, UPPER_THOMSON_HOUSE, UPPER_THOMSON_HOUSES, UPPER_THOMSON_KERBED, UPPER_THOMSON_LAKE, UPPER_THOMSON_LAND, UPPER_THOMSON_MARSH, UPPER_THOMSON_MARSH_OUTLINE, UPPER_THOMSON_NURSERY, UPPER_THOMSON_PARKING, UPPER_THOMSON_PARK_COURT, UPPER_THOMSON_PAVILION, UPPER_THOMSON_PLAZA, UPPER_THOMSON_PLAZA_ARCADE, UPPER_THOMSON_PLAZA_HEIGHT, UPPER_THOMSON_RESERVOIR_PARK, UPPER_THOMSON_SHOP_LANE, UPPER_THOMSON_SHOP_ROWS, UPPER_THOMSON_SLABS, UPPER_THOMSON_SLAB_FOOT, UPPER_THOMSON_STATION, UPPER_THOMSON_STREETS, UPPER_THOMSON_STREET_LAND, UPPER_THOMSON_TOWER, type Rect, type UpperThomsonHouse, type UpperThomsonSlab } from './upper-thomson-layout';
export { UPPER_THOMSON_KERBED, UPPER_THOMSON_MAP_ROADS } from './upper-thomson-layout';

// On the eating strip's five-foot way at the mouth of the shop lane, looking north along the shopfronts.
export const UPPER_THOMSON_SPAWN = { x: 4.4, z: -47, yaw: 0 };
export const UPPER_THOMSON_BOUNDS = { minX: -260, maxX: 260, minZ: -220, maxZ: 220, groundHeight: UPPER_THOMSON_KERBED.height };
export { UPPER_THOMSON_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Upper Thomson, rebuilt in December 2026 from the `road-and-reservoir` level plan
 * (src/plans/upper-thomson-road-and-reservoir.ts). North is -z. Upper Thomson Road runs down the middle from the north
 * edge to the south. West of it are the eating strip's shophouses under their zinc awnings, the landed houses of
 * Thomson Hills, Soo Chow Garden and Windsor Park on roads that bend, and then the forest of the Central Catchment:
 * Windsor Nature Park's trails from Venus Drive, and Lower Peirce Reservoir in the north-west with its boardwalk.
 * East of it are the station, Thomson Plaza, Shunfu Mart and the flats of Sin Ming and Shunfu. The ground is data in
 * upper-thomson-layout.ts. The shophouses' pitched roofs and long awning and the plaza's white front with its blue
 * squares are the reviewed features. Everything else is drawn from general knowledge (docs/UPPER-THOMSON.md).
 */
export function buildUpperThomsonScene() { return takeAllSteps(buildUpperThomsonSteps()); }
/** `buildUpperThomsonScene`, able to stop between its parts. */
export function* buildUpperThomsonSteps() {
  const kit = createSceneKit({ look: 'nature',
    background: '#c7dae0', fogNear: 290, fogFar: 880,
    sun: { x: 150, y: 210, z: -120 }, shadow: { extent: 260, far: 660 },
    hemisphere: { sky: '#f3f9fb', ground: '#6f7360', intensity: 1.82 },
  });
  const { scene, box, cylinder, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#e9e7d8'), pale = mat('#e6dfcd'), stone = mat('#b4b3aa'), concrete = mat('#a8a79d'), dark = mat('#36434a');
  const lakeWater = kit.water('lake'), marshWater = kit.water('pond', { relief: .25 });
  const wood = mat('#7a6046'), plank = mat('#9a7a55'), leaf = mat('#4a7242'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const zinc = mat('#9fa6a4', .34, .5), awning = mat('#c4c8c3', .85), steel = roundMetalBars(mat('#adb5b8', .3, .55)), glass = mat('#6d90a0', .24, .3);
  const teal = mat('#2f6b6b'), rust = mat('#a8563a'), navy = mat('#2b4a6b'), gold = mat('#c59a34', .42, .55), safety = gold, brown = mat('#9d5b25');
  const frameBlue = mat('#45769b'), greenTile = mat('#3f6b4c'), netGreen = greenTile, terracotta = rust, cladding = concrete, busRed = rust, tileBrown = mat('#6d5a4c');
  const shopColors = ['#e0d3ae', '#a9c2b4', '#d9bfa2', '#9fb4c6', '#cfa79b', '#d8cf9e'].map(color => mat(color));
  // The flats' bands: cream walls with a blue or a brick band, block by block.
  const panels = [shopColors[2], pale, shopColors[3], pale, rust];
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['cafe', 'nursery', 'bakery', 'kopitiam'];

  // Ground. The district is grass from edge to edge, with leaf litter under the forest. The roads lie in it at street
  // level (street-ground): carriageways a kerb down, with kerbs, verges, footways and road paint. Every square, lane
  // and trail of the plan is laid flat on the grass and, like the grass, stops at the kerb (upper-thomson-layout.ts).
  // Flat layers a few centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, UPPER_THOMSON_KERBED, {
    key: 'upper-thomson', land: UPPER_THOMSON_STREET_LAND, tarmac: mat('#575d5f', .9), water: insideUpperThomsonWater,
    within: (x, z) => Math.abs(x) < 258 && Math.abs(z) < 218,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const litter = layer('#6e7c52', 1), turf = layer('#93ac74', 2), square = layer('#c2bcab', 2), gravel = layer('#b3aa94', 2), pavement = layer('#bab5a8', 3), lane = layer('#d2c9b2', 4), dirt = layer('#a8987a', 4), deck = layer('#9a7a55', 4), rubber = layer('#b06a4a', 4), tarmac = layer('#575d61', 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  const centre = (r: Rect) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, d: r.maxZ - r.minZ });
  // The land is one sheet with the reservoir and the marsh's pool cut out of it.
  {
    const land = shapeOf(UPPER_THOMSON_LAND); land.holes.push(shapeOf(UPPER_THOMSON_LAKE), shapeOf(UPPER_THOMSON_MARSH_OUTLINE));
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#87a06c'));
    // Its outline, with the water and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  // Lower Peirce Reservoir: a bank that falls from its top to the water all the way round, a flat bed under it and the
  // water itself. With a bed of its own the reservoir is water over a basin the district carved (water-beds), so none
  // is generated for it; the marsh's pool in Windsor Nature Park is a different water, and gets the generated bed.
  // Nobody goes down the bank: a timber rail lines its top, and the water is collision from bank to bank except under
  // the jetty and the boardwalk's bay.
  {
    const b = UPPER_THOMSON_BANK, outline = UPPER_THOMSON_LAKE, n = outline.length, positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const tones = ['#7f9a5c', '#8a8a6c', '#6f7566'].map(color => new THREE.Color(color));
    const rings = [outline, offsetRing(outline, -(b.run - .6)), offsetRing(outline, -(b.run + 2.4))], heights = [-.02, b.surface + .1, b.bed];
    for (let i = 0; i < n; i++) rings.forEach((ring, k) => { positions.push(ring[i][0], heights[k], ring[i][1]); colors.push(tones[k].r, tones[k].g, tones[k].b); });
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, c = (i + 1) % n * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
    const banks = geo(new THREE.BufferGeometry()); banks.setIndex(indices);
    banks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); banks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); faceUp(banks);
    const earth = mat('#ffffff', .96); earth.vertexColors = true; earth.side = THREE.DoubleSide;
    const slopes = new THREE.Mesh(banks, earth); slopes.name = 'upper-thomson-reservoir-banks'; slopes.receiveShadow = true; slopes.userData.waterBed = b.surface; scene.add(slopes);
    const floor = new THREE.Mesh(geo(new THREE.ShapeGeometry(shapeOf(offsetRing(outline, -(b.run + 2)))).rotateX(-Math.PI / 2).translate(0, b.bed - .02, 0)), mat('#6b7060', .96)); floor.name = 'upper-thomson-reservoir-bed'; floor.userData.waterBed = b.surface; scene.add(floor);
    // The water is a band of quads along the bank and one sheet inside it, so that no sliver of a face lies over the
    // top of the bank (water-beds reads a water from a sample of its faces).
    const inner = offsetRing(outline, -(b.run - .1)), outer = offsetRing(outline, -(b.run + 3)), band: number[] = [];
    const flip = (inner[1][0] - inner[0][0]) * (outer[0][1] - inner[0][1]) - (inner[1][1] - inner[0][1]) * (outer[0][0] - inner[0][0]) < 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, quad = flip ? [inner[i], inner[j], outer[i], inner[j], outer[j], outer[i]] : [inner[i], outer[i], inner[j], inner[j], outer[i], outer[j]];
      for (const [x, z] of quad) band.push(x, b.surface, z);
    }
    const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(band, 3)); strip.computeVertexNormals();
    const far = new THREE.ShapeGeometry(shapeOf(outer)).rotateX(-Math.PI / 2).translate(0, b.surface, 0).toNonIndexed(); far.deleteAttribute('uv');
    const whole = geo(mergeGeometries([strip, far], false)!); strip.dispose(); far.dispose();
    const sheet = new THREE.Mesh(whole, lakeWater); sheet.name = 'upper-thomson-reservoir-water'; sheet.receiveShadow = true; sheet.userData.rainContact = 'water'; scene.add(sheet);
    // The marsh's pool is a fan from its middle, so that no face lies along its edge.
    const fan = geo(new THREE.BufferGeometry()), rim = UPPER_THOMSON_MARSH_OUTLINE;
    fan.setAttribute('position', new THREE.Float32BufferAttribute([UPPER_THOMSON_MARSH.x, .02, UPPER_THOMSON_MARSH.z, ...rim.flatMap(([x, z]) => [x, .02, z])], 3));
    fan.setIndex(rim.flatMap((_, i) => [0, (i + 1) % rim.length + 1, i + 1])); fan.computeVertexNormals();
    const pool = new THREE.Mesh(fan, marshWater); pool.receiveShadow = true; pool.userData.rainContact = 'water'; scene.add(pool);
  }
  for (const waterRow of upperThomsonWaterRows()) kit.obstacles.push({ ...waterRow, maxY: .2 });

  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number, holes: readonly (readonly PlanPoint[])[] = []) {
    const shape = shapeOf(outline); shape.holes.push(...holes.map(shapeOf));
    const part = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  const roads = UPPER_THOMSON_STREETS.filter(street => street.kind === 'road');
  const BOARDWALKS = ['hanguana-boardwalk', 'reservoir-boardwalk'], TRAILS = ['venus-trail', 'squirrel-trail', 'tower-trail', 'peirce-trail', 'forest-edge-trail', 'casuarina-trail', 'west-trail'];
  // Leaf litter under the forest, with the reservoir and the marsh's pool holes in it: ground under a water's sheet
  // would make it water drawn on the ground.
  flat(UPPER_THOMSON_FOREST, litter, .001, [UPPER_THOMSON_LAKE, UPPER_THOMSON_MARSH_OUTLINE]);
  for (const lawn of [UPPER_THOMSON_FIELD, UPPER_THOMSON_RESERVOIR_PARK]) flat(rectOutline(lawn), turf, .002);
  for (const area of UPPER_THOMSON_AREAS) flat(planOutline(area), square, .004);
  flat(rectOutline(UPPER_THOMSON_NURSERY), gravel, .004);
  for (const [x, z] of UPPER_THOMSON_COURTS) flat([[x - 9, z - 7], [x + 9, z - 7], [x + 9, z + 7], [x - 9, z + 7]], rubber, .014);
  // Under every block the void deck is paved, with an apron a metre wide round it.
  for (const block of UPPER_THOMSON_SLABS) flat(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, c]) => slabPoint(block, a * (block.long / 2 + 1), c * (block.deep / 2 + (c > 0 ? 2.4 : 1)))), pavement, .006);
  // Each house's drive, from its porch out to the road's footway.
  for (const [i, h] of UPPER_THOMSON_HOUSES.entries()) {
    const d = UPPER_THOMSON_HOUSE.deep / 2, g = UPPER_THOMSON_HOUSE.garden, side = i % 2 ? 1 : -1, a0 = side * 2.6 - 2.3, a1 = side * 2.6 + 2.3, o0 = d, o1 = d + g + 3.4;
    const [ox, oz] = h.face === 'e' ? [1, 0] : h.face === 'w' ? [-1, 0] : h.face === 's' ? [0, 1] : [0, -1], [ax, az] = [-oz, ox];
    flat(([[a0, o0], [a1, o0], [a1, o1], [a0, o1]] as const).map(([a, o]) => [h.x + ax * a + ox * o, h.z + az * a + oz * o] as const), pavement, .006);
  }
  for (const street of UPPER_THOMSON_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), BOARDWALKS.includes(street.id) ? deck : TRAILS.includes(street.id) ? dirt : lane, .012);
  // The parking in front of the shops, the reservoir park's car park and the plaza's loading bay are tarmac.
  for (const parking of UPPER_THOMSON_PARKING) flat(rectOutline(parking), tarmac, .016);
  flat(rectOutline({ minX: -122, maxX: -104, minZ: -178, maxZ: -166 }), tarmac, .016);
  [...pieces].forEach(([material, parts], i) => {
    const mesh = new THREE.Mesh(geo(streets.offRoad(`layer-${i}`, mergeGeometries(parts, false)!)), material);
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
  /** A turned box that stops a walker: `maxY` makes it low cover. */
  const turnedSolid = (x: number, z: number, w: number, d: number, yaw: number, maxY?: number) => footprint(([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as const).map(([u, v]) => [x + Math.cos(-yaw) * u - Math.sin(-yaw) * v, z + Math.sin(-yaw) * u + Math.cos(-yaw) * v] as const), maxY);
  /** Something low to crouch behind: `h` metres tall, and a shot goes over it. */
  const low = (x: number, z: number, w: number, d: number, h: number, base = 0) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: base, maxY: base + h });
  /** Upper floors and roofs over open ground: they stop a flight and a climb, not a walk. */
  const overhead = (r: Rect, minY: number, maxY: number) => (scene.userData.traversalObstacles ??= []).push({ ...r, minY, maxY });
  /** A wall or a block by its rectangle, standing on the ground. */
  const wall = (r: Rect, h: number, material: THREE.Material, shadow = true) => { const c = centre(r); box(c.x, h / 2, c.z, c.w, h, c.d, material, scene, shadow); solid(c.x, c.z, c.w, c.d); };
  /** A post that holds a roof up and stops a round. */
  const post = (x: number, z: number, h: number, material: THREE.Material = concrete, r = .3) => { cylinder(x, h / 2, z, r, h, material); solid(x, z, r * 2 + .1, r * 2 + .1); };
  /** A planter: a concrete trough with a clipped hedge in it, waist high. */
  const planter = (x: number, z: number, w: number, d: number, h = 1.1) => { box(x, (h - .5) / 2, z, w, h - .5, d, concrete); box(x, h - .25, z, w - .3, .5, d - .3, leaf); low(x, z, w, d, h); };
  /** A bench of timber slats, knee high. */
  const bench = (x: number, z: number, along: 'x' | 'z' = 'x') => { const [w, d] = along === 'x' ? [3, .7] : [.7, 3]; box(x, .25, z, w, .5, d, wood); low(x, z, w, d, .5); };
  /** A rack of bicycles: hoops with a few frames leaning in them, hip high. */
  const rack = (x: number, z: number, along: 'x' | 'z' = 'x') => {
    for (let i = -2; i <= 2; i++) { const [px, pz] = along === 'x' ? [x + i * .9, z] : [x, z + i * .9]; box(px, .45, pz, along === 'x' ? .08 : 1.5, .9, along === 'x' ? 1.5 : .08, steel); if (i % 2) box(px + (along === 'x' ? .2 : 0), .55, pz + (along === 'x' ? 0 : .2), along === 'x' ? .12 : 1.6, .6, along === 'x' ? 1.6 : .12, i > 0 ? rust : teal); }
    low(x, z, along === 'x' ? 4.4 : 1.6, along === 'x' ? 1.6 : 4.4, 1);
  };
  /** A small building you cannot enter: a kiosk, a booth. It stops nothing above its roof. */
  const hut = (x: number, z: number, w: number, d: number, h: number, wallMat: THREE.Material, roof: THREE.Material) => { box(x, h / 2, z, w, h, d, wallMat, scene, true); box(x, h + .15, z, w + .8, .3, d + .8, roof); kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: 0, maxY: h + .3 }); };
  /** A lamp on a tall post. */
  const lamp = (x: number, z: number) => { cylinder(x, 3.2, z, .16, 6.4, dark); box(x, 6.2, z, .8, .3, .8, pale); solid(x, z, .5, .5); };
  /** A round table with its stools, as outside a coffee shop or in a hawker centre: waist high. */
  const table = (x: number, z: number, top: THREE.Material = stone) => { cylinder(x, .4, z, .8, .8, top); low(x, z, 1.7, 1.7, .8); };
  /** A vehicle standing still: a car, a van, a lorry. */
  const vehicle = (x: number, z: number, w: number, d: number, h: number, body: THREE.Material) => { if (isCarSized(w, d, h)) { parkCar(scene, x, z, w > d ? 'x' : 'z'); return solid(x, z, w, d); } box(x, h / 2 + .3, z, w, h, d, body, scene, true); box(x, h * .62 + .3, z, w + .08, h * .3, d + .08, dark); box(x, .25, z, w - .2, .5, d * .8, dark); solid(x, z, w, d); };
  /** A pitched roof of two planes over a rectangle, with its ridge along x or z. */
  const pitched = (r: Rect, eaves: number, rise: number, ridge: 'x' | 'z', roofMat: THREE.Material, over = 1.5) => {
    const c = centre(r), half = (ridge === 'x' ? c.d : c.w) / 2 + over, slope = Math.atan2(rise, half), run = Math.hypot(half, rise);
    for (const side of [-1, 1]) {
      const plane = ridge === 'x' ? box(c.x, eaves + rise / 2, c.z + side * half / 2, c.w + over * 2, .35, run, roofMat, scene, true) : box(c.x + side * half / 2, eaves + rise / 2, c.z, run, .35, c.d + over * 2, roofMat, scene, true);
      if (ridge === 'x') plane.rotation.x = side * slope; else plane.rotation.z = -side * slope;
    }
    if (ridge === 'x') box(c.x, eaves + rise + .2, c.z, c.w + over * 2, .5, 1.2, roofMat); else box(c.x, eaves + rise + .2, c.z, 1.2, .5, c.d + over * 2, roofMat);
  };
  /** An open shelter: posts at the corners of a rectangle under a pitched roof, with a seat inside. */
  const shelter = (r: Rect, h: number, postMat: THREE.Material, roofMat: THREE.Material, ridge: 'x' | 'z' = 'x') => {
    const c = centre(r);
    for (const x of [r.minX + .4, r.maxX - .4]) for (const z of [r.minZ + .4, r.maxZ - .4]) post(x, z, h, postMat, .2);
    pitched(r, h, Math.min(c.w, c.d) * .28, ridge, roofMat, 1); overhead(r, h, h + Math.min(c.w, c.d) * .28 + .6);
    if (ridge === 'x') bench(c.x, c.z); else bench(c.x, c.z, 'z');
  };
  /** A board on two posts: a trail's map, a park's sign. Chest high and a metre and a half wide. */
  const board = (x: number, z: number, along: 'x' | 'z', text?: string) => {
    const [w, d] = along === 'x' ? [2.4, .2] : [.2, 2.4];
    for (const s of [-1, 1]) box(x + (along === 'x' ? s * 1.1 : 0), .9, z + (along === 'z' ? s * 1.1 : 0), .16, 1.8, .16, wood);
    box(x, 1.5, z, w, 1, d, wood); low(x, z, w + .1, d + .1, 2);
    if (!text) { box(x + (along === 'z' ? .12 : 0), 1.5, z + (along === 'x' ? .12 : 0), along === 'x' ? 2.1 : .06, .7, along === 'x' ? .06 : 2.1, greenTile); return; }
    const panel = sign(text, x + (along === 'z' ? .12 : 0), 1.5, z + (along === 'x' ? .12 : 0), 2.2, .8, '#2f5140'); if (along === 'z') panel.rotation.y = Math.PI / 2;
  };
  /** A block with bands of shop windows at the ground and plain glazing over. */
  function civicBlock(r: Rect, height: number, wallMat: THREE.Material, trim: THREE.Material, shops = true) {
    const c = centre(r);
    wall(r, height, wallMat);
    for (let y = 2.2; y < height - 2.5; y += 4.6) {
      for (const z of [r.minZ - .15, r.maxZ + .15]) box(c.x, y, z, c.w - 3, 3, .3, y < 3 && shops ? shopGlass : glass);
      for (const x of [r.minX - .15, r.maxX + .15]) box(x, y, c.z, .3, 3, c.d - 3, y < 3 && shops ? shopGlass : glass);
    }
    box(c.x, height + .3, c.z, c.w + 1, .6, c.d + 1, trim);
  }
  /** Calls `visit` every `gap` metres along a line, with the point, the unit normal and the heading there. */
  const along = (line: readonly PlanPoint[], gap: number, start: number, visit: (x: number, z: number, nx: number, nz: number, yaw: number, n: number) => void) => {
    let travelled = start, n = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
      for (; travelled < length; travelled += gap, n++) visit(ax + (bx - ax) * travelled / length, az + (bz - az) * travelled / length, -(bz - az) / length, (bx - ax) / length, Math.atan2(-(bz - az), bx - ax), n);
      travelled -= length;
    }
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
  const boundsOf = (outline: readonly PlanPoint[]): Rect => ({ minX: Math.min(...outline.map(p => p[0])), maxX: Math.max(...outline.map(p => p[0])), minZ: Math.min(...outline.map(p => p[1])), maxZ: Math.max(...outline.map(p => p[1])) });
  const P = UPPER_THOMSON_PLAZA, A = UPPER_THOMSON_PLAZA_ARCADE, PH = UPPER_THOMSON_PLAZA_HEIGHT;
  // Hardpoint rings and the strips of ground where the arenas' teams start (district-team-arenas.ts).
  const CLEAR_FOR_MATCHES: readonly Rect[] = [
    // The eating strip's arena: its three rings on the shop lane's line, and the two ends where its teams start.
    around(-18.5, -47, 6), around(-6, -47, 5), around(8, -47, 5.5), { minX: -25, maxX: 15, minZ: -91, maxZ: -87 }, { minX: -25, maxX: 15, minZ: -6.5, maxZ: -2.5 },
    // Windsor Nature Park's arena: its three rings down the Peirce Track and the boardwalk, and the two strips where its teams start.
    around(-161, 27, 6), around(-161, -8, 6), around(-161, 62, 6), { minX: -128.6, maxX: -123.4, minZ: 7, maxZ: 48 }, { minX: -198.6, maxX: -193.4, minZ: 7, maxZ: 48 },
    // The large arena: the south door's ring, the hawker hall's, and the two sides where its teams start.
    around(100, -13, 6), around(100, 46, 6), { minX: 41, maxX: 47, minZ: -72, maxZ: -20 }, { minX: 43, maxX: 48, minZ: 22, maxZ: 34 }, { minX: 154, maxX: 159.5, minZ: -72, maxZ: -20 }, { minX: 156, maxX: 161, minZ: 22, maxZ: 34 }];
  /** Ground a tree must keep off: the paved squares, the field, the lawns, the gateways and where a player arrives. */
  const keepClear: readonly Rect[] = [...UPPER_THOMSON_AREAS.map(area => boundsOf(area.outline)), UPPER_THOMSON_FIELD, UPPER_THOMSON_RESERVOIR_PARK, UPPER_THOMSON_NURSERY, ...UPPER_THOMSON_PARKING,
    ...UPPER_THOMSON_HOUSES.map(houseLot), around(UPPER_THOMSON_SPAWN.x, UPPER_THOMSON_SPAWN.z, 6), ...CLEAR_FOR_MATCHES,
    ...GATEWAYS.flatMap(([x, z]) => [around(x, z, 7)]), ...UPPER_THOMSON_FERN_BEDS.map(([x, z]) => around(x, z + 1.45, 3.4)), around(UPPER_THOMSON_MARSH.x, UPPER_THOMSON_MARSH.z, UPPER_THOMSON_MARSH.rx + 2),
    ...UPPER_THOMSON_DECKS.map(b => { const r = deckRect(b); return b.axis === 'z' ? { ...r, minX: r.minX - 2.5, maxX: r.maxX + 2.5, minZ: r.minZ - 7, maxZ: r.maxZ + 7 } : { ...r, minZ: r.minZ - 2.5, maxZ: r.maxZ + 2.5, minX: r.minX - 7, maxX: r.maxX + 7 }; })];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS['upper-thomson'].flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const treeSpots: PlanPoint[] = [];
  const walkLines = UPPER_THOMSON_STREETS.filter(street => street.kind === 'walk').map(street => ({ id: street.id, half: street.width / 2, line: planPath(street, 3) }));
  const offWalks = (x: number, z: number, r: number, own?: string) => !walkLines.some(({ id, half, line }) => id !== own && lineDistance(line, x, z) < (own ? half + 1.6 : r));
  const onLand = (x: number, z: number, shore = 2.6) => Math.abs(x) < 256 && Math.abs(z) < 216 && !insideUpperThomsonWater(x, z) && shoreDistance(x, z) > shore;
  /** Open sky kept over the neighbourhood green, the reservoir park's lawn, a lawn by the station and a clearing in
   * the forest: nothing tall stands there, so that a parachute has a clear column down (paratrooper-districts.test.ts)
   * and a helicopter can be parked and lift off (range-field.ts). */
  const OPEN_SKY = [{ x: 120, z: 168, r: 44 }, { x: -113, z: -196, r: 14 }, { x: -200, z: -8, r: 13 }, { x: 110, z: -158, r: 13 }] as const;
  /** Whether something may stand here: on land, off every road, walk, stamp, anchor and arrival, and clear of what is built. */
  const free = (x: number, z: number, room = 1.5, walk = 3.2, own?: string) => onLand(x, z) && kerbDistance(x, z) > 1.5 && clearOfPassages('upper-thomson', x, z, room) && !OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r)
    && !keepClear.some(r => within(r, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room)
    && !UPPER_THOMSON_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) && !nearAnchor(x, z) && offWalks(x, z, walk, own);
  type Tree = 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelutong-young' | 'jelawai-jaha';
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. Refused where it would stand
   * on a road, a walk, a bank, against a building, on a stamp or within reach of another tree. */
  const shade = (x: number, z: number, height: number, species: Tree = 'rain-tree', force = false, apart = 9) => {
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if (OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 8)) return false;
    if (!force && (!free(x, z, 2.5) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < apart))) return false;
    kit.plant(species, x, z, height); solid(x, z, .9, .9); treeSpots.push([x, z]); return true;
  };
  /** A palm: its trunk stops a round. */
  const palm = (x: number, z: number, height: number, species: 'royal' | 'sealing-wax' | 'footstool' | 'cycad' | 'tree-fern' | 'coconut' | 'nibong' = 'royal') => {
    if (!free(x, z, 1.6, 2.4) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 5)) return false;
    kit.palm(species, x, z, height); solid(x, z, .6, .6); treeSpots.push([x, z]); return true;
  };

  // The reservoir's edge. A timber rail on posts runs along the top of the bank all the way round, open only where
  // the jetty and the boardwalk's bay set off; gingers and heliconias stand on the slope below it.
  {
    const outline = UPPER_THOMSON_LAKE, n = outline.length;
    const decks = UPPER_THOMSON_DECKS.map(b => { const r = deckRect(b); return b.axis === 'z' ? { ...r, minX: r.minX - .8, maxX: r.maxX + .8, minZ: r.minZ - 1.5, maxZ: r.maxZ + 4 } : { ...r, minZ: r.minZ - .8, maxZ: r.maxZ + .8, minX: r.minX - 1.5, maxX: r.maxX + 4 }; });
    const open = (x: number, z: number) => decks.some(r => within(r, x, z));
    const top = offsetRing(outline, .3), slope = offsetRing(outline, -1.9);
    // Stones down the slope below the rail.
    const down = UPPER_THOMSON_BANK.run + 1.2, stones = createWaterScenery(kit, UPPER_THOMSON_BANK.surface, 13), closed = (ring: readonly PlanPoint[]) => [...ring, ring[0]];
    stones.bank(closed(outline), closed(offsetRing(outline, -down)), { reach: down, height: bankProfile(UPPER_THOMSON_BANK), tone: '#8b8473', sizes: [.12, .75], cover: .35, skip: open });
    stones.finish('upper-thomson-bank-stones');
    for (let i = 0; i < n; i++) {
      const [ax, az] = top[i], [bx, bz] = top[(i + 1) % n], mx = (ax + bx) / 2, mz = (az + bz) / 2, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      if (open(mx, mz) || open(ax, az) || open(bx, bz)) continue;
      turned(mx, 1.05, mz, length + .15, .12, .12, yaw, wood); turned(mx, .6, mz, length + .15, .1, .1, yaw, wood); box(ax, .58, az, .18, 1.16, .18, wood);
      turnedSolid(mx, mz, length + .2, .3, yaw, 1.15);
      if (i % 2) { const [sx, sz] = slope[i]; kit.plant(i % 3 ? 'heliconia' : 'torch-ginger', sx, sz, i % 3 ? 1.6 : 2.2, -.4); }
      yield;
    }
  }
  // The jetty and the boardwalk's bay. A level deck is a slab on piles with a rail down each side and across its end;
  // the gap it leaves in the water's collision is exactly the deck (upper-thomson-layout.ts).
  for (const b of UPPER_THOMSON_DECKS) {
    const out = b.from, land = b.to, length = land - out, mid = (out + land) / 2, bed = UPPER_THOMSON_BANK.bed;
    const at = (a: number, c: number): [number, number] => b.axis === 'z' ? [b.at + c, a] : [a, b.at + c];
    const part = (a: number, y: number, c: number, la: number, h: number, lc: number, material: THREE.Material, shadow = false) => { const [x, z] = at(a, c); return box(x, y, z, b.axis === 'z' ? lc : la, h, b.axis === 'z' ? la : lc, material, scene, shadow); };
    const lowPart = (a: number, c: number, la: number, lc: number, h: number) => { const [x, z] = at(a, c); low(x, z, b.axis === 'z' ? lc : la, b.axis === 'z' ? la : lc, h); };
    part(mid, -.22, 0, length, .5, b.width + .3, plank, true);
    for (let a = out + 2; a < land - 1; a += 5) if (insideUpperThomsonLake(...at(a, 0))) for (const side of [-1, 1]) part(a, (bed - .4) / 2, side * (b.width / 2 - .5), .5, -bed + .1, .5, wood);
    for (const side of [-1, 1]) {
      const c = side * b.width / 2;
      part(mid - 1.5, 1.05, c, length - 3, .1, .1, wood); part(mid - 1.5, .55, c, length - 3, .08, .08, wood); for (let a = out; a <= land - 3; a += 3) part(a, .55, c, .14, 1.1, .14, wood);
      lowPart(mid - 1.5, c, length - 3, .2, 1.1);
    }
    part(out, 1.05, 0, .1, .1, b.width, wood); part(out, .55, 0, .08, .08, b.width, wood); lowPart(out, 0, .2, b.width, 1.1);
    // A bench at the end facing the water, and one half way along.
    { const [x, z] = at(out + 1.6, 0); if (b.axis === 'z') bench(x, z, 'x'); else bench(x, z, 'z'); }
    { const [x, z] = at(out + length * .5, -b.width / 2 + .8); if (b.axis === 'z') bench(x, z, 'z'); else bench(x, z, 'x'); }
  }

  // The eating strip. Two-storey shophouses in rows along the west side of Upper Thomson Road, each under one red
  // pitched roof (the reviewed August 2024 view), with a long low zinc awning over the five-foot way on thin posts,
  // signboards over the shopfronts, tables out under the awning and cars parked nose-in beyond it.
  const lots = (r: Rect, units: number) => Array.from({ length: units }, (_, i) => ({ z: r.minZ + (r.maxZ - r.minZ) * (i + .5) / units, length: (r.maxZ - r.minZ) / units }));
  const signBoards = [rust, teal, navy, gold, brown, greenTile];
  let shopIndex = 0;
  for (const shops of UPPER_THOMSON_SHOP_ROWS) {
    const r = shops.lot, c = centre(r), tall = shops.id === 'ridge', h = tall ? 11.4 : 8.2, front = r.maxX;
    solid(c.x, c.z, c.w, c.d);
    pitched(r, h + .2, 2.2, 'z', rust, .6);
    box(front + 2.3, 3.55, c.z, UPPER_THOMSON_FIVE_FOOT + .5, .22, c.d, awning, scene, true).rotation.z = -.12; overhead({ minX: front, maxX: front + UPPER_THOMSON_FIVE_FOOT, minZ: r.minZ, maxZ: r.maxZ }, 3.1, 4.1);
    for (const [i, unit] of lots(r, shops.units).entries()) {
      const n = shopIndex++;
      box(c.x, h / 2, unit.z, c.w, h, unit.length - .3, shopColors[n % shopColors.length], scene, true);
      box(front + .16, 1.6, unit.z, .22, 2.7, unit.length - 1.8, shopGlass); box(front + .2, 1.3, unit.z + unit.length / 2 - .7, .26, 2.4, 1, dark);
      // The signboard over the shopfront, in the shop's own colour, with a pale strip for its lettering.
      box(front + .3, 4.55, unit.z, .3, 1.2, unit.length - .8, signBoards[n % signBoards.length]); box(front + .48, 4.55, unit.z, .08, .5, unit.length - 2.4, white);
      for (let y = 6.3; y < h - 1; y += 3.2) for (const dz of [-unit.length / 4, unit.length / 4]) { box(front + .14, y, unit.z + dz, .22, 1.9, 1.5, glass); box(front + .3, y, unit.z + dz - .95, .14, 1.9, .3, n % 2 ? teal : rust); box(front + .3, y, unit.z + dz + .95, .14, 1.9, .3, n % 2 ? teal : rust); }
      // The back: a service door, a window over it and an air conditioner's ledge.
      box(r.minX - .14, 1.1, unit.z + 1.2, .22, 2.2, 1.1, dark); box(r.minX - .14, 5.6, unit.z, .22, 1.4, 1.6, glass); box(r.minX - .5, 4, unit.z - 1.6, .8, .7, 1, cladding);
      if (!(shops.id === 'strip-south' && i === 0)) post(front + UPPER_THOMSON_FIVE_FOOT - .25, unit.z - unit.length / 2 + .2, 3.4, zinc, .12);
      // Under the awning: a table against the shopfront before every other shop, a signboard stand or a rack of pots before the rest.
      if (shops.id === 'ridge') { /* The street-prop strip furnishes this row's five-foot way (street-prop-sites.ts). */ }
      else if ((shops.id === 'strip-north' && i === shops.units - 1) || (shops.id === 'strip-south' && i === 0)) { /* The drinks stalls at the lane's mouth stand here. */ }
      else if (i % 2 === 0) { table(front + 1.3, unit.z - 1); table(front + 1.3, unit.z + 1.6, i % 4 ? stone : white); }
      else if (n % 4 === 1) { box(front + .9, .6, unit.z - .6, 1.1, 1.2, 2.4, terracotta); box(front + .9, 1.4, unit.z - .6, .9, .5, 2.2, leaf); low(front + .9, unit.z - .6, 1.1, 2.4, 1.6); }
      else { box(front + 1, .55, unit.z, .5, 1.1, .9, safety); low(front + 1, unit.z, .5, .9, 1.1); }
    }
    if (shops.id !== 'strip-north') post(front + UPPER_THOMSON_FIVE_FOOT - .25, r.maxZ - .2, 3.4, zinc, .12);
    // Bins behind the row, in the back lane's edge.
    for (const dz of [-c.d / 4, c.d / 4]) { box(r.minX - 1, .6, c.z + dz, 1.1, 1.2, 1.4, greenTile); low(r.minX - 1, c.z + dz, 1.1, 1.4, 1.2); }
  }
  // Cars parked in front of the five-foot way, with gaps to walk through at the shop lane and at each row's ends.
  {
    const cars = [navy, white, rust, dark, teal, pale];
    const [strip, ridge] = UPPER_THOMSON_PARKING;
    let n = 0;
    for (const [bay, skip] of [[strip, (z: number) => z > -54 && z < -40], [ridge, (z: number) => Math.abs(z - 36) < 5]] as const) {
      const cx = (bay.minX + bay.maxX) / 2;
      // A delivery van stands among the cars a third of the way from each end of the strip: taller than a car, so
      // that nobody sees from one end of the parking to the other.
      for (let z = bay.minZ + 3; z < bay.maxZ - 1; z += 3.1) { n++; if (skip(z) || n % 4 === 0) continue; if (bay === strip && (n === 6 || n === 19)) vehicle(cx, z, 4.9, 2.1, 2.3, white); else vehicle(cx, z, 4.3, 1.9, 1.25, cars[n % cars.length]); }
    }
  }
  // A drinks stall on the five-foot way at each corner of the shop lane's mouth, with a way past it along the
  // shopfront: the walk under the awning bends round them. Behind the rows, the back lane is broken the same way: a
  // bin centre and a parked van behind each row and a garden shed in the houses' back gardens, on alternate sides.
  {
    const l = UPPER_THOMSON_SHOP_LANE, front = l.maxX;
    for (const [z, roof] of [[l.minZ - 1.6, teal], [l.maxZ + 1.6, rust]] as const) { hut(front + 2.9, z, 2.2, 2, 2.4, white, roof); box(front + 4.05, 1.3, z, .1, .9, 1.6, glass); }
    for (const side of [-1, 1]) {
      const mid = (l.minZ + l.maxZ) / 2;
      hut(-20.5, mid + side * 16, 3.4, 3, 2.6, concrete, greenTile); vehicle(-16.3, mid + side * 24, 2.1, 5, 2.2, side < 0 ? white : teal); hut(-24.6, mid + side * 30, 3, 3, 2.5, wood, tileBrown);
    }
  }
  // The roofed lane between the two rows: a steel roof at the awning's height, lanterns under it, a drinks stall and
  // crates along one wall, with the other side clear to walk.
  {
    const l = UPPER_THOMSON_SHOP_LANE, lc = centre(l);
    box(lc.x, 4.4, lc.z, lc.w, .25, lc.d + .6, awning, scene, true); overhead(l, 4.2, 4.8);
    for (let x = l.minX + 2; x < l.maxX; x += 4) box(x, 3.7, lc.z, .5, .6, .5, x % 8 ? rust : gold);
    hut(l.minX + 1.8, l.minZ + 1.6, 3, 2.4, 2.4, white, teal); box(l.minX + 1.6, .5, l.maxZ - .9, 2.4, 1, 1, wood); low(l.minX + 1.6, l.maxZ - .9, 2.4, 1, 1);
    box(l.maxX - 1, .8, l.minZ + .8, 1, 1.6, 1, safety); low(l.maxX - 1, l.minZ + .8, 1, 1, 1.6); table(l.maxX - 1.2, l.maxZ - 1.2);
  }
  // The coffee shop on the Venus Drive corner: open on two sides under a zinc roof on square columns, a row of stalls
  // along its back wall with their signboards, round tables, ceiling fans and a drinks counter.
  {
    const k = UPPER_THOMSON_COFFEE_SHOP, kc = centre(k);
    wall({ minX: k.minX, maxX: k.minX + 5, minZ: k.minZ, maxZ: k.maxZ }, 3.6, pale);
    for (const [i, dz] of [-4.4, 0, 4.4].entries()) { box(k.minX + 5.14, 1.5, kc.z + dz, .22, 2, 3.4, dark); box(k.minX + 5.3, 3, kc.z + dz, .4, .8, 3.8, [teal, rust, orange][i]); box(k.minX + 5.5, 1, kc.z + dz, .6, .16, 3.4, steel); }
    for (const x of [kc.x - 1, k.maxX - .6]) for (const z of [k.minZ + .6, k.maxZ - .6]) { box(x, 2.1, z, .7, 4.2, .7, pale); solid(x, z, .8, .8); }
    pitched(k, 4.3, 1.4, 'x', zinc, 1.2); overhead(k, 4.2, 6.2);
    for (const [dx, dz] of [[1, -3.6], [1, 3.4], [6, -3.2], [6, 3.6]] as const) table(kc.x + dx, kc.z + dz);
    for (const dx of [1, 6]) { cylinder(kc.x + dx, 4, kc.z, .1, .6, steel); for (let blade = 0; blade < 3; blade++) box(kc.x + dx, 3.7, kc.z, 2.6, .06, .4, steel).rotation.y = blade * 2.1; }
    box(kc.x + 3.4, .55, k.maxZ - 1, 2.6, 1.1, .8, steel); low(kc.x + 3.4, k.maxZ - 1, 2.6, .8, 1.1);
    sign('THOMSON COFFEE SHOP', kc.x, 4.9, k.maxZ + 1.3, 14, 1.2, '#2f6b6b');
  }

  // Upper Thomson station. The Thomson-East Coast Line is underground: a glass entrance under a folded canopy with a
  // brown band stands on the plaza's forecourt, with its pylon, racks of bicycles and the bus stop on the road.
  {
    const s = UPPER_THOMSON_STATION, sc = centre(s);
    hut(sc.x, sc.z, sc.w - 2, sc.d - 2, 3.6, glass, brown);
    for (const side of [-1, 1]) box(sc.x, 4.5, sc.z + side * 3, sc.w + 2, .3, 6.6, steel, scene, true).rotation.x = side * .14;
    for (const dx of [-sc.w / 2 - .4, sc.w / 2 + .4]) post(sc.x + dx, s.maxZ + .9, 4.2, steel, .2);
    box(s.maxX + 2, 2.4, s.maxZ + 2.4, .5, 4.8, 1.6, brown, scene, true); solid(s.maxX + 2, s.maxZ + 2.4, .5, 1.6);
    sign('TE8  UPPER THOMSON', sc.x, 3, s.maxZ + .12, 11, .9, '#7a4318');
    rack(s.minX + 2, s.maxZ + 5.4); rack(s.maxX - 3, s.maxZ + 5.4); planter(s.maxX + 4.4, sc.z - 1, 1.4, 8);
  }
  // Thomson Plaza. Four blocks of shops under three more floors and a rooftop car park, with two arcades that cross
  // in an atrium under a glass lantern: one from the avenue's side to the south door, one from the forecourt to the
  // loading bay. The south front is the reviewed August 2024 view: white cladding with a cluster of blue-framed
  // squares off to one side. Raised planters stand either side of the south door under its canopy.
  {
    const c = centre(P), top = PH, wayX = { min: A.x - A.half, max: A.x + A.half }, wayZ = { min: A.z - A.half, max: A.z + A.half }, a = A.atrium;
    const atrium: Rect = { minX: A.x - a, maxX: A.x + a, minZ: A.z - a, maxZ: A.z + a };
    // Each quarter is an L of two boxes, so that the atrium's corners are cut out of them.
    const quarters: Rect[] = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      const outerX = sx < 0 ? P.minX : P.maxX, outerZ = sz < 0 ? P.minZ : P.maxZ, innerX = sx < 0 ? wayX.min : wayX.max, innerZ = sz < 0 ? wayZ.min : wayZ.max, atriumX = sx < 0 ? atrium.minX : atrium.maxX, atriumZ = sz < 0 ? atrium.minZ : atrium.maxZ;
      quarters.push({ minX: Math.min(outerX, atriumX), maxX: Math.max(outerX, atriumX), minZ: Math.min(outerZ, innerZ), maxZ: Math.max(outerZ, innerZ) });
      quarters.push({ minX: Math.min(atriumX, innerX), maxX: Math.max(atriumX, innerX), minZ: Math.min(outerZ, atriumZ), maxZ: Math.max(outerZ, atriumZ) });
    }
    for (const [i, q] of quarters.entries()) {
      const qc = centre(q);
      box(qc.x, top / 2, qc.z, qc.w, top, qc.d, concrete, scene, true); kit.obstacles.push({ ...q, minY: 0, maxY: top + 3 });
      if (i % 2) continue;
      // Shop windows and a sign band on the faces that look onto an arcade.
      const faceZ = qc.z < A.z ? q.maxZ + .12 : q.minZ - .12;
      box(qc.x, 1.8, faceZ, qc.w - 3, 2.8, .24, shopGlass); box(qc.x, 3.8, faceZ, qc.w - 2, .7, .3, [teal, rust, navy, gold][i / 2]);
    }
    for (const [i, q] of quarters.entries()) if (i % 2) { const qc = centre(q), faceX = qc.x < A.x ? q.maxX + .12 : q.minX - .12; box(faceX, 1.8, qc.z, .24, 2.8, qc.d - 2, shopGlass); box(faceX, 3.8, qc.z, .3, .7, qc.d - 1, [rust, teal, gold, navy][(i - 1) / 2]); }
    // Over the arcades: a ceiling five metres up and the floors above it. Over the atrium: a glass lantern on the roof.
    const ceiling = 5;
    for (const span of [{ minX: wayX.min, maxX: wayX.max, minZ: P.minZ, maxZ: atrium.minZ }, { minX: wayX.min, maxX: wayX.max, minZ: atrium.maxZ, maxZ: P.maxZ }, { minX: P.minX, maxX: atrium.minX, minZ: wayZ.min, maxZ: wayZ.max }, { minX: atrium.maxX, maxX: P.maxX, minZ: wayZ.min, maxZ: wayZ.max }]) {
      const sc = centre(span); box(sc.x, (ceiling + top) / 2 + .1, sc.z, sc.w, top - ceiling - .2, sc.d, concrete, scene, true); box(sc.x, ceiling + .06, sc.z, sc.w, .12, sc.d, white); overhead(span, ceiling, top + 3);
    }
    box(A.x, top + 2.2, A.z, a * 2 + 1, .4, a * 2 + 1, glass, scene, true); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) box(A.x + sx * a, top + 1.1, A.z + sz * a, .5, 2.2, .5, steel);
    overhead(atrium, top + 1.8, top + 2.6);
    // The outer faces: bands of glazing on three sides, shop windows at the ground.
    for (let y = 7.4; y < top - 1; y += 4.4) {
      box(c.x, y, P.minZ - .14, c.w - 4, 2.6, .3, glass);
      for (const x of [P.minX - .14, P.maxX + .14]) box(x, y, c.z, .3, 2.6, c.d - 4, glass);
    }
    for (const [x0, x1] of [[P.minX + 2, wayX.min - 2], [wayX.max + 2, P.maxX - 2]] as const) { box((x0 + x1) / 2, 1.9, P.minZ - .14, x1 - x0, 3, .3, shopGlass); box((x0 + x1) / 2, 1.9, P.maxZ + .14, x1 - x0, 3, .3, shopGlass); }
    for (const [z0, z1] of [[P.minZ + 2, wayZ.min - 2], [wayZ.max + 2, P.maxZ - 2]] as const) box(P.minX - .14, 1.9, (z0 + z1) / 2, .3, 3, z1 - z0, shopGlass);
    // The car park on the roof: its deck, a parapet, bay lines and a few cars.
    box(c.x, top + .3, c.z - a - 7, c.w + 2, .6, c.d / 2 - a - 2, stone); box(c.x, top + .3, c.z + a + 7, c.w + 2, .6, c.d / 2 - a - 2, stone);
    for (const side of [-1, 1]) { box(c.x, top + 1.2, c.z + side * (c.d / 2 + .6), c.w + 2.4, 1.6, 1, concrete); box(c.x + side * (c.w / 2 + .6), top + 1.2, c.z, 1, 1.6, c.d + 2.4, concrete); }
    for (const [dx, dz, colour] of [[-28, -20, navy], [-20, -20, white], [14, 20, rust], [26, 20, dark], [30, -20, white]] as const) box(c.x + dx, top + 1.3, c.z + dz, 1.9, 1.3, 4.3, colour, scene, true);
    // The south front (the reviewed feature): white cladding from over the shops to the parapet, in panels, with
    // three blue-framed squares towards its east end.
    box(c.x, 11.6, P.maxZ + .1, c.w, 12.4, .4, pale);
    for (let dx = -32; dx <= 32; dx += 8) box(c.x + dx, 11.6, P.maxZ + .34, .08, 12.4, .06, stone);
    for (const y of [8.6, 11.6, 14.6]) box(c.x, y, P.maxZ + .34, c.w, .08, .06, stone);
    for (const [dx, y, colour] of [[24, 9.6, '#6ea6ca'], [24, 13.6, '#c7d498'], [32, 13.6, '#d5dddd']] as const) {
      box(c.x + dx, y, P.maxZ + .5, 7, 3.5, .3, mat(colour));
      for (const side of [-1, 1]) { box(c.x + dx + side * 3.6, y, P.maxZ + .7, .3, 3.8, .4, frameBlue); box(c.x + dx, y + side * 1.9, P.maxZ + .7, 7.5, .3, .4, frameBlue); }
    }
    sign('THOMSON PLAZA', c.x - 20, 8.4, P.maxZ + .6, 26, 1.9, '#a8322d');
    sign('THOMSON PLAZA', P.minX - .5, 13, c.z, 26, 2, '#a8322d').rotation.y = -Math.PI / 2;
    // The south door: a canopy on two columns, raised planters either side of the steps' line, bollards and benches.
    box(A.x, 5.6, P.maxZ + 5, 22, .5, 10, steel, scene, true); overhead({ minX: A.x - 11, maxX: A.x + 11, minZ: P.maxZ, maxZ: P.maxZ + 10 }, 5.3, 6);
    for (const dx of [-10, 10]) post(A.x + dx, P.maxZ + 9.4, 5.4, steel, .3);
    // The planters beside the door carry tall clipped shrubs, and a ticket kiosk stands further out each side: nobody
    // sees from one end of the south forecourt to the other.
    for (const side of [-1, 1]) { planter(A.x + side * 13, P.maxZ + 3.6, 12, 4.4, 2.3); planter(A.x + side * 26, P.maxZ + 3, 8, 3, 1.1); hut(A.x + side * 34, P.maxZ + 10, 3, 5, 2.8, white, side < 0 ? navy : teal); bench(A.x + side * 8.4, P.maxZ + 18.4, 'x'); }
    // In the arcades: a kiosk and an escalator's foot in the atrium, benches and planters down each arm.
    hut(A.x - 5.2, A.z - 5.2, 3.2, 3.2, 2.6, white, teal); box(A.x + 6.6, 1.3, A.z + 4.6, 2.2, 2.6, 6, cladding, scene, true).rotation.x = -.3; low(A.x + 6.6, A.z + 4.6, 2.2, 5.4, 2.4);
    planter(A.x + 5.6, A.z - 5.8, 4, 1.6); bench(A.x - 5.8, A.z + 5.8, 'z');
    // A shop kiosk stands in each arm, off its middle and on the other side from the next, so that nobody at an arcade's
    // mouth sees the atrium's middle: the way in bends round it.
    for (const dz of [-19, 17]) { hut(A.x + (dz < 0 ? -2.6 : 2.6), A.z + dz, 3.4, 5, 2.8, white, dz < 0 ? rust : navy); bench(A.x + (dz < 0 ? 4 : -4), A.z + dz + (dz < 0 ? 5 : -5), 'z'); }
    for (const dx of [-22, 22]) { hut(A.x + dx, A.z + (dx < 0 ? -2.6 : 2.6), 5, 3.4, 2.8, white, dx < 0 ? teal : gold); box(A.x + dx + (dx < 0 ? 7 : -7), .7, A.z + (dx < 0 ? 3.6 : -3.6), 2.6, 1.4, 1.4, gold, scene, true); low(A.x + dx + (dx < 0 ? 7 : -7), A.z + (dx < 0 ? 3.6 : -3.6), 2.6, 1.4, 1.4); }
    // The forecourt on Upper Thomson Road: the taxi stand's shelter and its rail, planters with trees, a row of flags.
    const f = { minX: 36, maxX: P.minX, minZ: -76, maxZ: -8 };
    box(f.minX + 4, 3.2, A.z + 14, 4, .3, 16, steel, scene, true); for (const dz of [7, 14, 21]) post(f.minX + 2.4, A.z + dz, 3.1, steel, .18);
    box(f.minX + 5.6, .55, A.z + 14, .16, 1.1, 12, steel); low(f.minX + 5.6, A.z + 14, .3, 12, 1.1);
    for (const z of [-70, -36, -16]) { cylinder(f.minX + 16, .4, z, 2, .8, concrete); low(f.minX + 16, z, 3.8, 3.8, .8); kit.plant('yellow-rain-tree', f.minX + 16, z, 9); solid(f.minX + 16, z, .9, .9); treeSpots.push([f.minX + 16, z]); }
    bench(f.minX + 11, -62, 'z'); bench(f.minX + 20, -26, 'z'); rack(f.maxX - 3, -30, 'z'); rack(f.maxX - 3, -74, 'z'); lamp(f.minX + 9, -47); lamp(f.minX + 9, -12);
    // The loading bay on the east side: a canopy over the dock, two lorries, pallets and bins.
    const bay = { minX: P.maxX, maxX: 156, minZ: -84, maxZ: -30 };
    box(bay.minX + 3, 4.6, A.z - 14, 6, .3, 16, steel, scene, true); overhead({ minX: bay.minX, maxX: bay.minX + 6, minZ: A.z - 22, maxZ: A.z - 6 }, 4.4, 5);
    box(bay.minX + 1.2, .6, A.z - 14, 2.4, 1.2, 14, concrete); low(bay.minX + 1.2, A.z - 14, 2.4, 14, 1.2);
    vehicle(bay.minX + 9, A.z - 18, 2.5, 7.4, 2.8, white); vehicle(bay.minX + 11.4, A.z + 18, 2.5, 7.4, 2.8, teal);
    for (const [dx, dz, hh] of [[6, 12, 1.2], [4, 20, 1], [12, -4, 1.4], [5, -30, 1.2]] as const) { box(bay.minX + dx, hh / 2, A.z + dz, 1.4, hh, 1.4, dx % 2 ? greenTile : wood); low(bay.minX + dx, A.z + dz, 1.4, 1.4, hh); }
  }
  // Shunfu Mart, south of Bright Hill Drive: a hawker centre under one big roof on columns, rows of stalls down both
  // ends with their signboards, stone tables in the hall with an aisle down its middle, tray racks and a drinks stall;
  // its forecourt has planters, benches and racks.
  {
    const h = UPPER_THOMSON_HAWKER, hc = centre(h);
    box(hc.x, 6.6, hc.z, hc.w + 3, .6, hc.d + 3, rust, scene, true); box(hc.x, 6.22, hc.z, hc.w + 2, .12, hc.d + 2, white); box(hc.x, 7.6, hc.z, hc.w - 12, .5, hc.d - 12, white); overhead(h, 6.2, 7.8);
    for (let x = h.minX + 1; x <= h.maxX; x += (hc.w - 2) / 6) for (const z of [h.minZ + 1, h.maxZ - 1]) post(x, z, 6.3, concrete, .35);
    // Stalls along the north side, left open at the hall's middle, and across each end.
    for (let x = h.minX + 5; x < h.maxX - 4; x += 8.6) { if (Math.abs(x - hc.x) < 7) continue; box(x, 1.6, h.minZ + 3.4, 6.4, 3.2, 3.6, white, scene, true); solid(x, h.minZ + 3.4, 6.4, 3.6); box(x, 3.5, h.minZ + 5.4, 6.4, .7, .3, [rust, teal, gold, busRed, navy, greenTile][Math.round((x - h.minX) / 8.6) % 6]); box(x, 1.1, h.minZ + 5.3, 5.6, .2, .5, steel); }
    for (const [i, x] of [h.minX + 3, h.maxX - 3].entries()) for (const z of [hc.z - 1, hc.z + 9]) { box(x, 1.6, z, 3.6, 3.2, 6.4, white, scene, true); solid(x, z, 3.6, 6.4); box(x + (i ? -2 : 2), 3.5, z, .3, .7, 6.4, [gold, navy, teal, rust][i * 2 + (z > hc.z ? 1 : 0)]); }
    for (let x = h.minX + 12; x < h.maxX - 9; x += 6.6) for (const z of [hc.z - 1.5, hc.z + 7.5]) { if (Math.abs(x - hc.x) < 5.4) continue; table(x, z); }
    for (const dx of [-7, 7]) { box(hc.x + dx, 1, h.maxZ - 3, 1.2, 2, 3.4, steel, scene, true); low(hc.x + dx, h.maxZ - 3, 1.2, 3.4, 2); }
    sign('SHUNFU MART', hc.x, 7.6, h.maxZ + 1.7, 18, 1.3, '#7c3a2a'); sign('SHUNFU MART', hc.x, 7.6, h.minZ - 1.7, 18, 1.3, '#7c3a2a').rotation.y = Math.PI;
    for (const dx of [-24, 24]) { planter(hc.x + dx, h.maxZ + 4.4, 10, 1.6); bench(hc.x + dx, h.maxZ + 6.6); }
    rack(h.minX - 4, hc.z - 8, 'z'); rack(h.minX - 4, hc.z + 8, 'z'); planter(h.minX - 12, hc.z, 1.6, 14); lamp(h.minX - 8, h.minZ - 2); lamp(h.minX - 8, h.maxZ + 4);
    hut(h.minX - 14, h.maxZ - 2, 3.4, 3.4, 2.7, white, teal);
    // Two drinks kiosks on the pavement north of the hall, between it and Bright Hill Drive.
    for (const dx of [-16, 16]) hut(hc.x + dx, h.minZ - 3, 5, 2.4, 2.7, white, dx < 0 ? rust : navy);
  }
  // Thomson Community Club, south of Shunfu Road: a hall under a pitched roof with a covered porch and a court of flags.
  {
    const q = UPPER_THOMSON_COMMUNITY_CLUB, qc = centre(q);
    civicBlock(q, 10, pale, teal, false); pitched(q, 10.6, 3, 'x', rust, 1);
    box(qc.x, 4.4, q.minZ - 2.4, 20, .4, 5, steel, scene, true); for (const dx of [-9, 9]) post(qc.x + dx, q.minZ - 4.4, 4.2, steel, .22); overhead({ minX: qc.x - 10, maxX: qc.x + 10, minZ: q.minZ - 5, maxZ: q.minZ }, 4.2, 4.8);
    sign('THOMSON COMMUNITY CLUB', qc.x, 7, q.minZ - .3, 26, 1.5, '#2f5d6b').rotation.y = Math.PI;
    for (const dx of [-22, -18, -14]) { cylinder(qc.x + dx, 5, q.minZ - 3, .14, 10, steel); box(qc.x + dx + 1.2, 8.8, q.minZ - 3, 2.2, 1.4, .12, dx === -18 ? busRed : white); solid(qc.x + dx, q.minZ - 3, .4, .4); }
    rack(q.maxX + 1.6, qc.z, 'z'); planter(q.minX - 1.8, qc.z, 1.4, 12);
  }
  yield;

  // Flats. Sin Ming's and Shunfu's blocks are slabs of the 1980s: a void deck you can walk through under twelve or so
  // floors, an access corridor down one long face, cream walls with a band of blue or brick, a stair tower at each
  // end and a water tank on the roof. A lift lobby fills the middle of its foot and, under the longer blocks, a shop
  // fills one end.
  function flats(slab: UpperThomsonSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, foot = UPPER_THOMSON_SLAB_FOOT.deck, band = panels[index % panels.length], other = panels[(index + 1) % panels.length];
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(slab, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const stand = (u0: number, u1: number, v0: number, v1: number, maxY?: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(slab, u, v)), maxY);
    const bays = Math.max(2, Math.round((slab.long - 4) / 10));
    for (let i = 0; i <= bays; i++) for (const v of [-deep / 2 + 1.2, deep / 2 - 1.2]) {
      const u = -half + 2 + (slab.long - 4) * i / bays;
      put(u, foot / 2 + .05, v, 1.3, foot - .1, 1.3, concrete); stand(u - .65, u + .65, v - .65, v + .65);
    }
    const height = Math.round(slab.height / STOREY) * STOREY, top = height + foot;
    overhead(boundsOf([[-half, -deep / 2], [half, -deep / 2], [half, deep / 2], [-half, deep / 2]].map(([u, v]) => slabPoint(slab, u, v))), foot, top);
    put(0, height / 2 + foot, 0, slab.long, height, deep, panels[1], true);
    for (let y = foot + STOREY * .7, floor = 0; y < top - 1; y += STOREY, floor++) {
      // The corridor side: its floor, its parapet and the doors and windows behind.
      put(0, y - 1.2, deep / 2 + 1, slab.long, .3, 2, concrete);
      put(0, y - .5, deep / 2 + 1.9, slab.long, 1.1, .25, floor % 4 === 3 ? other : band);
      put(0, y + .4, deep / 2 + .15, slab.long - 2, 1.5, .25, glass);
      // The back: a painted spandrel with a window to each flat.
      put(0, y - .7, -deep / 2 - .15, slab.long - 1, 1, .25, floor % 4 === 3 ? other : band);
      for (let u = -half + 3; u <= half - 3; u += 6) put(u, y + .5, -deep / 2 - .15, 3, 1.3, .25, glass);
    }
    // The roof: a parapet, the lift's motor room and a water tank.
    put(0, top + .2, 0, slab.long + .6, .4, deep + 1.4, stone); put(1, top + 1.6, 0, 6, 2.4, 5, concrete); put(-half / 2, top + 1.4, 0, 5, 2, 4, band);
    for (const end of [-1, 1]) { put(end * (half + 1.6), (top + 1.2) / 2 + .1, 1.5, 3.2, top + 1, deep - 4, concrete, true); stand(end * (half + 1.6) - 1.6, end * (half + 1.6) + 1.6, -deep / 2 + 3.5, deep / 2 - .5); }
    const [lobbyFrom, lobbyTo] = UPPER_THOMSON_SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, foot / 2 + .05, 0, lobbyTo - lobbyFrom, foot - .3, deep - 4.2, dark); stand(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (slab.long >= 46) {
      const middle = (UPPER_THOMSON_SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - UPPER_THOMSON_SLAB_FOOT.shopFrom;
      put(middle, foot / 2 + .05, 0, length, foot - .3, deep - 1.6, white); stand(UPPER_THOMSON_SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 1.6, side * (deep / 2 - .55), length - 1.6, 2.2, .7, shopGlass); put(middle, 3.05, side * (deep / 2 + .3), length, .2, 1.6, index % 2 ? teal : rust); }
    }
    // The open end of the void deck: a bench, the residents' notice board by the lobby and a rack of bicycles.
    put(-half + 9, .25, -deep / 2 + 2.6, 3.2, .5, .7, wood); stand(-half + 7.4, -half + 10.6, -deep / 2 + 2.25, -deep / 2 + 2.95, .5);
    put(lobbyFrom - 2.4, 1.4, 0, .2, 1.8, 3, teal); stand(lobbyFrom - 2.5, lobbyFrom - 2.3, -1.5, 1.5, 2.3);
    if (slab.long >= 40) { for (let i = 0; i < 4; i++) put(-half + 4 + i * .9, .45, deep / 2 - 2.6, .08, .9, 1.5, steel); stand(-half + 3.6, -half + 7.1, deep / 2 - 3.4, deep / 2 - 1.8, 1); }
    if (index % 4 === 0) { const [sx, sz] = slabPoint(slab, -half + 5, deep / 2 + 2.15); sign(`BLK ${slab.number}`, sx, top - 2, sz, 7, 2.4, '#3f5d78').rotation.y = yaw; }
  }
  /** A court between the flats: a playground on a rubber pad under a shade sail, a fitness corner and hedges. */
  function playCourt(x: number, z: number, index: number) {
    for (const dx of [-7.4, 7.4]) for (const dz of [-5.4, 5.4]) { cylinder(x + dx, 2.6, z + dz, .18, 5.2, steel); solid(x + dx, z + dz, .4, .4); }
    for (const side of [-1, 1]) { const sail = box(x, 5.2, z + side * 2.8, 15, .14, 6, panels[(index * 2 + 2) % panels.length], scene, true); sail.rotation.x = side * .14; }
    hut(x - 4.6, z - 2, 3, 3, 2.8, panels[index % panels.length], index % 2 ? rust : teal);
    box(x - 1.2, .7, z - 2, 4, .3, 1.2, gold).rotation.z = -.32; low(x - 1.2, z - 2, 4, 1.2, 1.2);
    for (const [dx, dz, colour] of [[4, -3, rust], [5.6, 2, teal], [1, 3.5, gold]] as const) { box(x + dx, .45, z + dz, 1.2, .9, .6, colour); low(x + dx, z + dz, 1.2, .6, .9); }
    for (const side of [-1, 1]) { box(x, .6, z + side * 8.4, 18, 1.2, 1.1, leaf); low(x, z + side * 8.4, 18, 1.1, 1.2); }
    const fx = x + 12.5;
    for (const dz of [-3, 0]) { box(fx, 1.15, z + dz, .16, 2.3, .16, steel); solid(fx, z + dz, .3, .3); }
    box(fx, 2.3, z - 1.5, .12, .12, 3.2, steel); box(fx, .55, z + 4, 1.6, 1.1, .6, gold); low(fx, z + 4, 1.6, .6, 1.1);
    box(x - 7.6, .25, z + 4, .7, .5, 3, wood); low(x - 7.6, z + 4, .7, 3, .5);
  }
  /** A covered walk: a flat roof on posts along a path, the estate's own shelter from rain. It stops at a kerb. */
  function linkway(id: string) {
    const line = planPath(UPPER_THOMSON_STREETS.find(street => street.id === id)!, 2);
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
  function busStop(x: number, z: number, away: 1 | -1, axis: 'x' | 'z' = 'x') {
    if (axis === 'x') { box(x, 1.2, z, 8, 2.4, .3, glass); solid(x, z, 8, .3); box(x, 2.6, z - away * 1.1, 8.6, .2, 2.6, teal); box(x, .45, z - away * .8, 6, .1, .5, wood); }
    else { box(x, 1.2, z, .3, 2.4, 8, glass); solid(x, z, .3, 8); box(x - away * 1.1, 2.6, z, 2.6, .2, 8.6, teal); box(x - away * .8, .45, z, .5, .1, 6, wood); }
  }
  UPPER_THOMSON_SLABS.forEach(flats);
  UPPER_THOMSON_COURTS.forEach(([x, z], i) => playCourt(x, z, i));
  yield;
  for (const id of ['sin-ming-linkway', 'shunfu-linkway']) linkway(id);

  // Landed houses. Two storeys under a pitched tile roof, a car porch over the drive on one side of the front garden,
  // a low wall along the road with a gateway in it, and a clipped hedge down each side of the garden.
  function house(h: UpperThomsonHouse, index: number) {
    const F = UPPER_THOMSON_HOUSE, f = F.front / 2, d = F.deep / 2, g = F.garden;
    const [ox, oz] = h.face === 'e' ? [1, 0] : h.face === 'w' ? [-1, 0] : h.face === 's' ? [0, 1] : [0, -1], [ax, az] = [-oz, ox], alongX = ax !== 0;
    /** A box in the house's own frame: `a` along its frontage, `o` out from its middle towards the road. */
    const part = (a: number, y: number, o: number, la: number, hh: number, lo: number, material: THREE.Material, shadow = false) => box(h.x + ax * a + ox * o, y, h.z + az * a + oz * o, alongX ? la : lo, hh, alongX ? lo : la, material, scene, shadow);
    const stand = (a: number, o: number, la: number, lo: number, maxY?: number) => { const x = h.x + ax * a + ox * o, z = h.z + az * a + oz * o, w = alongX ? la : lo, dd = alongX ? lo : la; if (maxY === undefined) solid(x, z, w, dd); else low(x, z, w, dd, maxY); };
    const body: Rect = alongX ? { minX: h.x - f + .3, maxX: h.x + f - .3, minZ: h.z - d, maxZ: h.z + d } : { minX: h.x - d, maxX: h.x + d, minZ: h.z - f + .3, maxZ: h.z + f - .3 };
    const wallMat = index % 3 ? pale : shopColors[index % shopColors.length], roofMat = index % 4 === 1 ? tileBrown : rust, side = index % 2 ? 1 : -1;
    wall(body, 7, wallMat); pitched(body, 7.2, 2.4, alongX ? 'x' : 'z', roofMat, .8);
    // The front: a door, a window beside it and two upstairs.
    part(-side * 2, 1.2, d + .12, 1.2, 2.4, .2, wood); part(side * 2.2, 1.7, d + .12, 3, 1.8, .2, glass);
    for (const a of [-2.6, 2.6]) part(a, 5, d + .12, 2.4, 1.7, .2, glass);
    part(0, 5, -d - .12, 5, 1.6, .2, glass);
    // The car porch, with a car under it at every other house.
    part(side * 2.6, 2.9, d + g / 2, 4.8, .25, g - .2, concrete, true); for (const o of [d + g - .5]) for (const a of [side * .5, side * 4.7]) { part(a, 1.45, o, .3, 2.9, .3, wallMat); stand(a, o, .4, .4); }
    if (index % 2 === 0) { part(side * 2.6, .85, d + g / 2 - .2, 1.9, 1.1, 4.2, [navy, white, dark, rust][index % 4], true); part(side * 2.6, 1.55, d + g / 2 - .4, 1.7, .5, 2.2, dark); stand(side * 2.6, d + g / 2 - .2, 1.9, 4.2); }
    // The front wall, left open at the drive, and the hedges down the sides of the garden.
    part(-side * 2.75, .6, d + g, f * 2 - 5.5, 1.2, .3, pale); stand(-side * 2.75, d + g, f * 2 - 5.5, .3, 1.2);
    part(-side * 2.75, 1, d + g - .7, f * 2 - 6.5, .8, .8, leaf);
    for (const a of [-f + .4, f - .4]) { part(a, .6, d + g / 2, .7, 1.2, g - .6, leaf); stand(a, d + g / 2, .7, g - .6, 1.2); }
    for (const a of [side * .2, side * 5.2]) part(a, .8, d + g, .4, 1.6, .4, wallMat);
  }
  UPPER_THOMSON_HOUSES.forEach(house);

  // Windsor Nature Park. The visitor pavilion at the bend of Venus Drive: an open hall under a timber roof with the
  // park's map and benches, a block of toilets behind it, racks of bicycles and a drinking fountain on its court.
  {
    const v = UPPER_THOMSON_PAVILION, vc = centre(v);
    wall({ minX: v.minX, maxX: v.minX + 4.4, minZ: v.minZ + 1, maxZ: v.maxZ - 1 }, 3.2, pale); box(v.minX + 4.5, 1.2, vc.z, .2, 2.2, 1.6, dark);
    for (const x of [v.minX + 5.4, v.maxX - .5]) for (const z of [v.minZ + .5, v.maxZ - .5]) post(x, z, 3.6, wood, .22);
    pitched(v, 3.6, 2.2, 'x', wood, 1.4); overhead(v, 3.6, 6.4);
    board(vc.x + 3.4, v.minZ + 1.4, 'x'); bench(vc.x + 3, vc.z + 2.4); table(vc.x + 3.6, vc.z - 1.4, wood);
    rack(v.maxX + 3, v.maxZ + 4, 'x'); rack(v.maxX + 3, v.minZ - 2.6, 'x'); box(v.minX - 1.4, .5, v.maxZ + 3, .6, 1, .6, stone); low(v.minX - 1.4, v.maxZ + 3, .6, .6, 1);
    sign('WINDSOR NATURE PARK', v.maxX + 5.7, 1.5, vc.z - 2, 6.6, .8, '#2f5140').rotation.y = Math.PI / 2;
    box(v.maxX + 5.4, 1, vc.z - 2, .5, 2, 7, stone, scene, true); solid(v.maxX + 5.4, vc.z - 2, .5, 7);
  }
  // The trails. A board with the trail's name where one sets off or meets another, benches and a rain shelter now and
  // then, and the Hanguana Trail's boardwalk: a timber rail down the side towards the marsh, broken where a seat stands.
  {
    for (const [x, z, axis, text] of [[-153, 20.6, 'x', 'VENUS LOOP'], [-178, 38, 'z', ''], [-160.6, 16, 'z', ''], [-154.4, 34, 'z', 'HANGUANA TRAIL'], [-108, -116, 'x', ''], [-240, -56, 'x', ''], [-196.6, -70, 'z', 'LOWER PEIRCE'], [-107.6, 124.6, 'x', ''], [-190, 74, 'x', ''], [-241, 56, 'z', ''], [-99, -4, 'z', '']] as const) board(x, z, axis, text || undefined);
    for (const r of [{ minX: -211, maxX: -205, minZ: 31.6, maxZ: 35.6 }, { minX: -180, maxX: -174, minZ: -52, maxZ: -48 }, { minX: -243, maxX: -237, minZ: -58, maxZ: -54 }, { minX: -150, maxX: -144, minZ: 137, maxZ: 141 }, { minX: -252, maxX: -248, minZ: -8, maxZ: -2 }] as Rect[]) shelter(r, 2.8, wood, greenTile, r.maxX - r.minX > 5 ? 'x' : 'z');
    for (const id of TRAILS) { const walk = UPPER_THOMSON_STREETS.find(s => s.id === id)!; along(planPath(walk, 2), 46, 20, (px, pz, nx, nz, yaw, n) => { const bx = px - nx * (walk.width / 2 + 1.1) * (n % 2 ? 1 : -1), bz = pz - nz * (walk.width / 2 + 1.1) * (n % 2 ? 1 : -1); if (free(bx, bz, 1.6, 0, id)) { turned(bx, .25, bz, 3, .5, .7, yaw, wood); turnedSolid(bx, bz, 3, .7, yaw, .5); } }); }
    const line = planPath(UPPER_THOMSON_STREETS.find(s => s.id === 'hanguana-boardwalk')!, 8);
    for (let i = 3; i + 3 < line.length; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), nx = -(bz - az) / length, nz = (bx - ax) / length, mx = (ax + bx) / 2 + nx * 1.6, mz = (az + bz) / 2 + nz * 1.6;
      if (i % 6 === 5 || Math.hypot((ax + bx) / 2 + 161, (az + bz) / 2 - 62) < 7) continue;
      turned(mx, 1, mz, length + .1, .1, .1, yaw, wood); turned(mx, .55, mz, length + .1, .08, .08, yaw, wood); box(ax + nx * 1.6, .55, az + nz * 1.6, .14, 1.1, .14, wood); turnedSolid(mx, mz, length + .1, .2, yaw, 1.1);
    }
    // The marsh's pool: logs laid round its edge, lily pads, and a seat on the boardwalk's side.
    const m = UPPER_THOMSON_MARSH, rim = UPPER_THOMSON_MARSH_OUTLINE;
    rim.forEach(([x, z], i) => { const [qx, qz] = rim[(i + 1) % rim.length]; turned((x + qx) / 2, .16, (z + qz) / 2, Math.hypot(qx - x, qz - z) + .3, .3, .4, Math.atan2(-(qz - z), qx - x), wood); });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .25 + i % 4 * .16; cylinder(m.x + Math.cos(a) * m.rx * r, .06, m.z + Math.sin(a) * m.rz * r, .5 + i % 3 * .2, .04, leaf); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + .3, x = m.x + Math.cos(a) * (m.rx + 2.2), z = m.z + Math.sin(a) * (m.rz + 2.2); if (offWalks(x, z, 2.4)) kit.plant(i % 3 ? 'heliconia' : 'torch-ginger', x, z, i % 3 ? 1.7 : 2.4); }
    bench(m.x + m.rx + 3.4, m.z - 2, 'z');
  }
  // The lookout tower: four timber legs, a deck over the canopy's edge under a pitched roof, cross-bracing, and the
  // one long stair up to it from the east (the vertical place below).
  {
    const t = UPPER_THOMSON_TOWER, s = t.size / 2;
    for (const dx of [-s + .3, s - .3]) for (const dz of [-s + .3, s - .3]) { box(t.x + dx, (t.deck + 3.4) / 2, t.z + dz, .5, t.deck + 3.4, .5, wood, scene, true); solid(t.x + dx, t.z + dz, .6, .6); }
    for (const dz of [-s + .3, s - .3]) { box(t.x, t.deck / 2, t.z + dz, t.size * 1.2, .2, .2, wood).rotation.z = .62; box(t.x, t.deck / 2, t.z + dz, t.size * 1.2, .2, .2, wood).rotation.z = -.62; }
    pitched({ minX: t.x - s, maxX: t.x + s, minZ: t.z - s, maxZ: t.z + s }, t.deck + 3.4, 1.8, 'x', greenTile, 1);
    board(t.stairFromX + 1.4, t.z + 4.6, 'x', 'LOOKOUT TOWER'); bench(t.stairFromX - 6, t.z - 3.4);
  }
  // Lower Peirce Reservoir Park, between Old Upper Thomson Road and the water: the park's sign wall at its gate, a
  // small car park, a block of toilets, two shelters on the lawn, racks, benches facing the water and a map board.
  {
    const p = UPPER_THOMSON_RESERVOIR_PARK, q = UPPER_THOMSON_PARK_COURT, qc = centre(q);
    box(p.maxX - .6, 1, qc.z + 14, .5, 2, 10, stone, scene, true); solid(p.maxX - .6, qc.z + 14, .5, 10);
    sign('LOWER PEIRCE RESERVOIR PARK', p.maxX - .3, 1.3, qc.z + 14, 9.4, .9, '#2f5140').rotation.y = Math.PI / 2;
    for (const [x, colour] of [[-119, navy], [-114.6, white], [-107, rust]] as const) vehicle(x, -172, 1.9, 4.3, 1.25, colour);
    hut(q.minX + 4, q.minZ + 3, 7, 4.4, 3.2, pale, greenTile); box(q.minX + 4, 1.6, q.minZ + 5.3, 1.8, 2.2, .2, dark);
    shelter({ minX: q.maxX - 7, maxX: q.maxX - 1, minZ: q.maxZ - 5.4, maxZ: q.maxZ - 1 }, 2.9, wood, greenTile);
    shelter({ minX: -127, maxX: -121, minZ: -212, maxZ: -207.6 }, 2.9, wood, greenTile);
    board(q.minX + 2, qc.z + 4, 'z'); rack(qc.x + 2, q.minZ + 1.6); rack(qc.x + 7, q.minZ + 1.6); lamp(q.maxX - 1, q.minZ + 1); lamp(q.minX + 1, q.maxZ - 1);
    bench(-126.4, -174, 'z'); bench(-125, -194, 'z'); planter(qc.x, q.maxZ - .8, 8, 1.4);
  }
  // The plant nursery on the corner of Lornie Road: beds of potted plants in rows on gravel under shade nets on
  // posts, palms and tree ferns for sale standing in their tubs, a shed with a counter and a pick-up at its gate.
  {
    const q = UPPER_THOMSON_NURSERY, qc = centre(q);
    for (const [i, x] of [q.minX + 12, qc.x - 2, q.maxX - 16].entries()) {
      const net: Rect = { minX: x - 9, maxX: x + 9, minZ: q.minZ + 6, maxZ: q.maxZ - 9 }, nc = centre(net);
      for (const px of [net.minX, net.maxX]) for (const pz of [net.minZ, nc.z, net.maxZ]) post(px, pz, 3.4, steel, .12);
      box(nc.x, 3.5, nc.z, nc.w + .6, .12, nc.d + .6, netGreen, scene, true); overhead(net, 3.3, 3.8);
      for (const dx of [-5.4, 0, 5.4]) for (const [z0, z1] of [[net.minZ + 2, nc.z - 2.4], [nc.z + 2.4, net.maxZ - 2]] as const) {
        const bz = (z0 + z1) / 2, length = z1 - z0;
        box(x + dx, .4, bz, 2, .8, length, wood); box(x + dx, 1.05, bz, 1.7, .5, length - .4, leaf); low(x + dx, bz, 2, length, 1.3);
        if (dx === 0) box(x + dx, 1.45, bz, .9, .4, length * .6, [rust, gold, busRed][i]);
      }
    }
    yield;
    hut(q.maxX - 6, q.maxZ - 5, 8, 5, 3, pale, greenTile); box(q.maxX - 10.2, 1.1, q.maxZ - 5, .5, 1.1, 3.6, wood);
    for (const [i, dx] of [-28, -20, -12, -4, 4, 12].entries()) { const x = qc.x + dx, z = q.maxZ - 4; cylinder(x, .35, z, .7, .7, terracotta); low(x, z, 1.5, 1.5, .7); if (i % 3 === 0) kit.palm('tree-fern', x, z, 2.6, .5); else if (i % 3 === 1) kit.palm('cycad', x, z, 1.6, .5); else kit.plant('heliconia', x, z, 1.8, .5); }
    for (const [x, z] of [[q.minX + 2, q.minZ + 3], [q.minX + 2, q.maxZ - 2], [qc.x + 12, q.minZ + 3]] as const) { box(x, .7, z, 1.8, 1.4, 1.8, terracotta); low(x, z, 1.8, 1.8, 1.4); }
    vehicle(q.maxX - 14, q.minZ + 2.6, 4.8, 2, 1.5, white);
    sign('THOMSON NURSERY', q.maxX + .4, 2.6, qc.z - 8, 14, 1.3, '#3f6b4c').rotation.y = Math.PI / 2;
    box(q.maxX + .2, 1.6, qc.z - 8, .4, 3.2, 15, wood, scene, true); solid(q.maxX + .2, qc.z - 8, .4, 15);
    // A timber fence along the nursery's other sides, open at its two gates.
    for (const [x, z, w, d] of [[qc.x - 6, q.minZ - .2, qc.w - 14, .2], [q.minX - .2, qc.z, .2, qc.d], [qc.x, q.maxZ + .2, qc.w, .2]] as const) { box(x, .7, z, w, 1.4, d, wood); low(x, z, Math.max(w, .3), Math.max(d, .3), 1.4); }
  }
  // The neighbourhood green south of Shunfu Road: goal posts, benches along its walk and a fitness corner. It carries
  // the practice range.
  {
    const f = UPPER_THOMSON_FIELD;
    for (const z of [f.minZ + 4, f.maxZ - 4]) { for (const dx of [-3.6, 3.6]) { box(f.maxX - 30 + dx, 1.2, z, .14, 2.4, .14, white); solid(f.maxX - 30 + dx, z, .3, .3); } box(f.maxX - 30, 2.4, z, 7.4, .14, .14, white); }
    for (const z of [132, 156, 180]) bench(f.minX - 4, z, 'z');
    for (const x of [80, 112, 150]) bench(x, f.minZ - 3.4);
    board(57.6, 116.4, 'x');
  }

  // Bus stops with their backs to the lawn: a stop is set back from the kerb of the road it serves.
  {
    const stop = (id: string, x: number, z: number, side: 1 | -1) => {
      const road = roadLines.find(r => r.id === id)!, line = road.line; let best = { d: Infinity, x, z, tx: 1, tz: 0 };
      for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best.d) best = { d, x: ax + dx * t, z: az + dz * t, tx: dx / l, tz: dz / l }; }
      const alongX = Math.abs(best.tx) > Math.abs(best.tz), reach = road.half + 1.4;
      if (alongX) busStop(Math.round(best.x), Math.round((best.z + side * reach) * 10) / 10, side, 'x'); else busStop(Math.round((best.x + side * reach) * 10) / 10, Math.round(best.z), side, 'z');
    };
    stop('upper-thomson-road', 30, -64, 1); stop('upper-thomson-road', 24, 80, -1); stop('upper-thomson-road', 38, -168, 1); stop('upper-thomson-road', 34, 174, 1);
    stop('sin-ming-avenue', 96, -103, -1); stop('sin-ming-avenue', 206, -99, 1);
    stop('bright-hill-drive', 60, 5, 1); stop('bright-hill-drive', 206, 3, -1); stop('shunfu-road', 100, 98, 1); stop('lornie-road', -30, 151, -1);
  }

  // Trees. The forest is thick with jelutong, jelawai and kapur over tree ferns and cycads, off the trails and the
  // lawns; rain trees stand behind the pavements, one each side of every block of flats and in the back gardens of
  // the houses; royal palms line the plaza's front and the lawns the plan left bare get a rain tree or a tembusu.
  {
    const hash = (x: number, z: number) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (let gx = -256; gx < -40; gx += 7.5) for (let gz = -216; gz < 218; gz += 7.5) {
      const tx = gx + (hash(gx, gz) - .5) * 5, tz = gz + (hash(gz, gx) - .5) * 5;
      if (!insideUpperThomsonForest(tx, tz) || within(UPPER_THOMSON_RESERVOIR_PARK, tx, tz, 2)) continue;
      const pick = Math.floor(hash(gx + 3, gz - 7) * 10), tall = 11 + hash(gx - 1, gz + 5) * 8;
      if (pick < 8) shade(tx, tz, pick < 3 ? tall + 3 : tall, pick < 4 ? 'jelutong-young' : pick < 7 ? 'jelawai-jaha' : 'tembusu', false, 5.5);
      else palm(tx, tz, pick === 8 ? 3 + hash(gx, gz + 1) * 2 : 1.8, pick === 8 ? 'tree-fern' : 'cycad');
      yield;
    }
    // The far bank: a close row of tall trees between the water and the district's edge.
    { const far = offsetRing(UPPER_THOMSON_LAKE, 4.6); far.forEach(([x, z], i) => { if ((x < -238 || z < -202) && Math.abs(x) < 256 && Math.abs(z) < 216) shade(x, z, 14 + i % 4, i % 2 ? 'jelutong-young' : 'jelawai-jaha', false, 4.5); }); }
    for (const [n, street] of roads.entries()) {
      const line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 2.6;
      along(line, 24, 13, (px, pz, nx, nz, _yaw, k) => { const side = k % 2 ? 1 : -1; shade(px + nx * offset * side, pz + nz * offset * side, 9 + k % 3, n % 2 ? 'yellow-rain-tree' : 'rain-tree'); });
      yield;
    }
    for (const [i, slab] of UPPER_THOMSON_SLABS.entries()) for (const [u, v] of [[-slab.long / 4, -slab.deep / 2 - 7], [slab.long / 4, slab.deep / 2 + 8]] as const) { const [tx, tz] = slabPoint(slab, u, v); shade(tx, tz, 9 + i % 3, i % 3 ? 'rain-tree' : 'tembusu'); }
    for (const dx of [-32, -22, 22, 32]) palm(A.x + dx, P.maxZ + 13, 9, 'royal');
    for (let gx = -100; gx < 254; gx += 17) for (let gz = -212; gz < 214; gz += 17) {
      const tx = gx + (hash(gx, gz) - .5) * 9, tz = gz + (hash(gz, gx) - .5) * 9;
      if (insideUpperThomsonForest(tx, tz)) continue;
      shade(tx, tz, 8 + Math.abs(gx + gz) % 5, (gx + gz) % 3 ? (gx + gz) % 2 ? 'tembusu' : 'rain-tree' : 'yellow-rain-tree', false, 8);
      yield;
    }
  }

  const pedestrians = ['#e9e7d8', '#6d90a0', '#a8563a', '#57854a'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(4.4, -80 + index * 14, shirt, skin, dark), walker(-150 - index * 12, 25, shirt, skin, dark)]);
  const car = kit.car(mat('#7f9488'), glass, mat('#d9d4c4'), dark);
  const stamps = stampRings(UPPER_THOMSON_STAMPS, orange);
  scene.userData.districtFeatures = ['zinc-awning-five-foot-way', 'roofed-shop-lane', 'roadside-parking', 'open-sided-kopitiam', 'ceiling-fan-bays', 'rooftop-car-park-deck', 'blue-framed-plaza-facade', 'mall-arcades-and-atrium', 'hawker-centre-hall', 'landed-house-porches', 'void-deck-slab-blocks', 'curved-reservoir-bank', 'reservoir-boardwalk', 'fishing-jetty', 'layered-secondary-forest', 'forest-trail-network', 'marsh-boardwalk', 'forest-lookout-tower', 'plant-nursery'];
  scene.userData.referenceFeatures = ['thomson-shops-road-0:two-storey-pitched-roof-terrace', 'thomson-shops-road-0:continuous-low-awning', 'thomson-plaza-outdoor02-0:white-clad-facade-with-offset-blue-squares'];

  // Levolution (docs/LEVOLUTION.md): a rain tree on the eating strip's pavement, opposite the shop lane, comes down
  // along the pavement: it lies as far north of the strip's middle as south, so neither team's way is cut more (the
  // strip's arena).
  stageTree(kit, 'street-tree', 15.2, -52, 0, 11);
  // A jelutong beside the Peirce Track falls west across it, between the junction and the track's ring (Windsor
  // Nature Park); the event tent on the plaza's south forecourt comes down and a rain tree by the south door falls
  // north towards the planters (the large arena).
  stageTree(kit, 'trail-tree', -150.5, 14, -Math.PI / 2, 11);
  stageCanopy(kit, 'forecourt-tent', 76, -12, 12, 6);
  stageTree(kit, 'door-tree', 124, -8, Math.PI, 11);
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('upper-thomson', [UPPER_THOMSON_SPAWN, ...UPPER_THOMSON_STAMPS, ...arenaPoints('upper-thomson')]);
  const fits = (x: number, z: number, r: number) => clearOfPassages('upper-thomson', x, z, r) && onLand(x, z) && !keepClear.some(k => within(k, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const species = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, species[t.species], true);
  });
  yield;
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }

  const t = UPPER_THOMSON_TOWER;
  const world = withVerticalPlaces(withVerticalRoutes(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -150 - ((time * 1.1 + index * 9) % 24); person.position.z = 25.4 + Math.sin(person.position.x * .2) * .6; person.rotation.y = Math.PI / 2; }
        else { person.position.z = -84 + ((time * 1.3 + index * 19) % 60); person.rotation.y = Math.PI; }
      });
    },
  }), []), [THOMSON_FOREST_REST, {
    id: 'thomson-forest-lookout', name: 'Forest lookout tower',
    note: 'An authored timber deck over the forest\'s edge with one stair; not a survey of the Jelutong Tower.',
    floors: [{ id: 'deck', x: t.x, z: t.z, y: t.deck, width: t.size, depth: t.size, color: '#9a7a55' }],
    connections: [{ id: 'stair', from: { x: t.stairFromX, z: t.z, y: 0 }, to: { x: t.x + t.size / 2, z: t.z, y: t.deck }, width: 2.6, stairs: true, color: '#9a7a55' }],
  }]);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(tx => tx.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}

/** Where the checkpoints to the six neighbouring districts stand and where a player arrives from each (world-zones.ts):
 * nothing is planted on them. */
const GATEWAYS: readonly PlanPoint[] = [[57, -206], [57, -194], [-78, -206], [-78, -194], [240, -86], [228, -86], [240, 16], [228, 16], [38, 206], [38, 194], [-98, 204], [-96, 192]];
