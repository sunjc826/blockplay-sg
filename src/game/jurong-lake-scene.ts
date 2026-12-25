import { faceUp } from './face-up';
import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { clearOfPassages } from './passages';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { JURONG_LAKE_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalRoutes } from './vertical-routes';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { slabPoint } from './yishun-layout';
import { bankDistance, createWaterScenery, laidDepth } from './water-scenery';
import { createKoi } from './koi';
import { lump } from './water-beds';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { bridgeRect, insideJurongLake, insideJurongWater, jurongWaterRows, offsetRing, shoreDistance, JURONG_ARCH, JURONG_AREAS, JURONG_BANK, JURONG_BOATHOUSE, JURONG_BONSAI, JURONG_BRIDGES, JURONG_CAFE, JURONG_CHINESE_ISLAND, JURONG_COURTS, JURONG_COVE, JURONG_EAST_STATION, JURONG_ENTRANCE, JURONG_GRAVEL, JURONG_GUEST_HOUSE, JURONG_IMM, JURONG_INTERCHANGE, JURONG_ISLANDS, JURONG_JAPANESE_ISLAND, JURONG_JCUBE, JURONG_JEM, JURONG_KOI_POND, JURONG_KOI_POND_OUTLINE, JURONG_LAKE_KERBED, JURONG_LAKE_OUTLINE, JURONG_LAKESIDE_STATION, JURONG_LAND, JURONG_LONE_TREE, JURONG_MAIN_ARCH, JURONG_MALL_FLOORS, JURONG_MALL_RING, JURONG_OMNI, JURONG_PAGODA, JURONG_PLAY, JURONG_SCIENCE, JURONG_SCIENCE_WAY, JURONG_SLABS, JURONG_SLAB_FOOT, JURONG_SOUTH_LAWN, JURONG_STATION_PLAZA, JURONG_STONE_BOAT, JURONG_STREETS, JURONG_STREET_LAND, JURONG_TEA_HOUSE, JURONG_TOWN_HALL, JURONG_TWIN_PAGODAS, JURONG_VIADUCT, JURONG_WESTGATE, type JurongSlab, type Rect } from './jurong-lake-layout';
export { JURONG_LAKE_KERBED, JURONG_LAKE_MAP_ROADS } from './jurong-lake-layout';

// On the plaza at the garden's entrance, looking west down the White Rainbow Bridge at the pagoda.
export const JURONG_LAKE_SPAWN = { x: 16, z: -30, yaw: Math.PI / 2 };
export const JURONG_LAKE_BOUNDS = { minX: -270, maxX: 270, minZ: -230, maxZ: 230, groundHeight: JURONG_LAKE_KERBED.height };
export { JURONG_LAKE_STAMPS } from '../data/region-stamps.ts';
/** The koi pond's surface, and how high the mounds on its bed are. */
const KOI_SURFACE = .02, KOI_RELIEF = .3;

/**
 * An authored, compressed Jurong Lake district, rebuilt in December 2026 from the `lake-town` level plan
 * (src/plans/jurong-lake-town.ts). North is -z. The lake runs north to south with the Chinese Garden and the Japanese
 * Garden on two islands in it, four bridges to them, a promenade all the way round, Lakeside Garden on the west shore
 * and the Science Centre on the east. The East-West Line's viaduct runs along the north from Lakeside station to
 * Jurong East, where Westgate and Jem stand either side of the station's plaza; JCube, the bus interchange, Jurong
 * Town Hall and IMM are round them, and blocks of flats stand along the roads. The ground is data in
 * jurong-lake-layout.ts. The Chinese Garden's asphalt walk with its drain and disc lamps, and Jem's white overhangs
 * over recessed glazing with a planted ledge, are the two reviewed features. Everything else is drawn from general
 * knowledge (docs/JURONG-LAKE.md); pagoda imagery remains unverified.
 */
export function buildJurongLakeScene() { return takeAllSteps(buildJurongLakeSteps()); }
/** `buildJurongLakeScene`, able to stop between its parts. */
export function* buildJurongLakeSteps() {
  const kit = createSceneKit({ look: 'nature',
    background: '#c6d9e2', fogNear: 300, fogFar: 900,
    sun: { x: 140, y: 210, z: 120 }, shadow: { extent: 270, far: 700 },
    hemisphere: { sky: '#f2f8fb', ground: '#74795f', intensity: 1.85 },
  });
  const { scene, box, cylinder, beam, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#e9e7d8'), pale = mat('#ded8c8'), stone = mat('#b6b5ac'), concrete = mat('#a8a79d'), dark = mat('#39464a');
  let koiFish: ReturnType<typeof createKoi> | undefined;
  const lake = kit.water('lake'), koi = kit.water('garden', { relief: KOI_RELIEF });
  const wood = mat('#7c6046'), plank = mat('#9c7c57'), lacquer = mat('#a8402f'), gold = mat('#c59a34', .42, .55), tile = mat('#b98b39'), greenTile = mat('#3f6b4c'), greyTile = mat('#5d6462');
  const leaf = mat('#4e7444'), orange = mat('#f0a044'), skin = mat('#b18c71'), teal = mat('#2f6b78'), rust = mat('#a8563a'), blue = mat('#4d7fa8');
  const glass = mat('#6d90a0', .24, .3), steel = roundMetalBars(mat('#adb5b8', .3, .55)), iron = mat('#544a40'), busGreen = mat('#5d9a4a'), cladding = mat('#65808a');
  // The flats' bands: cream walls with a blue or a terracotta band, block by block.
  const panels = ['#c9b79a', '#e6e1d2', '#8fa9bd', '#e6e1d2', '#c98f6a'].map(color => mat(color));
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['kopitiam', 'provisionShop', 'clinic', 'salon', 'tuition', 'bakery'];

  // Ground. The district is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways
  // a kerb down, with kerbs, verges, footways and road paint. Every square and walk of the plan is laid flat on the
  // grass and, like the grass, stops at the kerb (jurong-lake-layout.ts). Flat layers a few centimetres apart flicker
  // from across the district, so each is also pulled towards the camera.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, JURONG_LAKE_KERBED, {
    key: 'jurong-lake', land: JURONG_STREET_LAND, tarmac: mat('#575d61', .9), water: insideJurongWater,
    within: (x, z) => Math.abs(x) < 268 && Math.abs(z) < 228,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const turf = layer('#9db476', 1), sand = layer('#d8cda6', 1), square = layer('#c9c2b0', 2), pavement = layer('#bdbcae', 3), lane = layer('#d8cfb6', 4), asphalt = layer('#676c6e', 4), gravel = layer('#dcd8cc', 4), rubber = layer('#b06a4a', 4), tarmac = layer('#575d61', 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  const centre = (r: Rect) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, d: r.maxZ - r.minZ });
  // The land is one sheet with the lake cut out of it, and the two gardens are sheets of their own standing in the
  // hole; the koi pond is a hole in the Japanese Garden's.
  {
    const land = shapeOf(JURONG_LAND); land.holes.push(shapeOf(JURONG_LAKE_OUTLINE));
    const japanese = shapeOf(JURONG_JAPANESE_ISLAND); japanese.holes.push(shapeOf(JURONG_KOI_POND_OUTLINE));
    const sheets = [land, shapeOf(JURONG_CHINESE_ISLAND), japanese].map(shape => { const g = new THREE.ShapeGeometry(shape); return g.index ? g.toNonIndexed() : g; });
    const whole = mergeGeometries(sheets, false)!.rotateX(-Math.PI / 2).translate(0, -.02, 0); sheets.forEach(g => g.dispose());
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', whole)), mat('#7d9761'));
    // Its outline, with the water and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  // The lake: planted banks that fall from the top of the shore to the water, round the lake and round each island, a
  // flat bed under it all and the water itself. With a bed of its own the lake is water over a basin the district
  // carved (water-beds), so none is generated for it; the koi pond is a different water, and gets the generated bed.
  // Nobody goes down the bank: rocks line its top, and the water is collision from shore to shore except under the
  // level decks.
  {
    const b = JURONG_BANK, positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const tones = ['#86a25c', '#6f8f4e', '#8f8a72'].map(color => new THREE.Color(color));
    // `towards` is the water's side of the outline: inwards for the lake, outwards for an island.
    const bank = (outline: readonly PlanPoint[], towards: 1 | -1) => {
      const rings = [outline, offsetRing(outline, towards * (b.run - .6)), offsetRing(outline, towards * (b.run + 2.4))], heights = [-.02, b.surface + .1, b.bed], from = positions.length / 3, n = outline.length;
      for (let i = 0; i < n; i++) rings.forEach((ring, k) => { positions.push(ring[i][0], heights[k], ring[i][1]); colors.push(tones[k].r, tones[k].g, tones[k].b); });
      for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = from + i * 3 + k, c = from + (i + 1) % n * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
    };
    bank(JURONG_LAKE_OUTLINE, -1); for (const island of JURONG_ISLANDS) bank(island, 1);
    const banks = geo(new THREE.BufferGeometry()); banks.setIndex(indices);
    banks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); banks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); faceUp(banks);
    const earth = mat('#ffffff', .96); earth.vertexColors = true; earth.side = THREE.DoubleSide;
    const slopes = new THREE.Mesh(banks, earth); slopes.name = 'jurong-lake-banks'; slopes.receiveShadow = true; slopes.userData.waterBed = b.surface; scene.add(slopes);
    // The bed lies under the open water only, from the foot of one bank to the foot of the next: under an island there
    // is nothing, so the koi pond has no floor of the lake's below it.
    const deep = shapeOf(offsetRing(JURONG_LAKE_OUTLINE, -(b.run + 2))); for (const island of JURONG_ISLANDS) deep.holes.push(shapeOf(offsetRing(island, b.run + 2)));
    const floor = new THREE.Mesh(geo(new THREE.ShapeGeometry(deep).rotateX(-Math.PI / 2).translate(0, b.bed - .02, 0)), mat('#6f7462', .96));
    floor.name = 'jurong-lake-bed'; floor.userData.waterBed = b.surface; scene.add(floor);
    const wet = shapeOf(offsetRing(JURONG_LAKE_OUTLINE, -(b.run - 1.2))); for (const island of JURONG_ISLANDS) wet.holes.push(shapeOf(offsetRing(island, b.run - 1.2)));
    const sheet = new THREE.Mesh(geo(new THREE.ShapeGeometry(wet).rotateX(-Math.PI / 2).translate(0, b.surface, 0)), lake);
    sheet.name = 'jurong-lake-water'; sheet.receiveShadow = true; sheet.userData.rainContact = 'water'; scene.add(sheet);
    // The koi pond's sheet is a fan from its middle, so that no face lies along the kerb.
    const fan = geo(new THREE.BufferGeometry()), rim = JURONG_KOI_POND_OUTLINE;
    fan.setAttribute('position', new THREE.Float32BufferAttribute([JURONG_KOI_POND.x, KOI_SURFACE, JURONG_KOI_POND.z, ...rim.flatMap(([x, z]) => [x, KOI_SURFACE, z])], 3));
    fan.setIndex(rim.flatMap((_, i) => [0, (i + 1) % rim.length + 1, i + 1])); fan.computeVertexNormals();
    const pond = new THREE.Mesh(fan, koi); pond.receiveShadow = true; pond.userData.rainContact = 'water'; scene.add(pond);
  }
  for (const row of jurongWaterRows()) kit.obstacles.push({ ...row, maxY: .2 });

  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number) {
    const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  const roads = JURONG_STREETS.filter(street => street.kind === 'road');
  flat(rectOutline(JURONG_SOUTH_LAWN), turf, .002);
  for (const p of [JURONG_PLAY, JURONG_COVE]) flat(rectOutline(around(p.x, p.z, 9)), sand, .003);
  for (const area of JURONG_AREAS) flat(planOutline(area), area.id === 'gravel-garden' ? gravel : square, .004);
  for (const [x, z] of JURONG_COURTS) flat([[x - 9, z - 7], [x + 9, z - 7], [x + 9, z + 7], [x - 9, z + 7]], rubber, .014);
  // Under every block the void deck is paved, with an apron a metre wide round it.
  for (const block of JURONG_SLABS) flat(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => slabPoint(block, a * (block.long / 2 + 1), b * (block.deep / 2 + (b > 0 ? 2.4 : 1)))), pavement, .006);
  // The Chinese Garden's main walk is plain asphalt (a reviewed feature); the rest are pale garden paths.
  const asphaltWalks = new Set(['chinese-spine', 'chinese-arch-walk', 'chinese-main']);
  yield;
  for (const street of JURONG_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), asphaltWalks.has(street.id) ? asphalt : lane, .012);
  // The bus bays are tarmac.
  flat(rectOutline({ ...JURONG_INTERCHANGE, minZ: JURONG_INTERCHANGE.minZ - 3, maxZ: JURONG_INTERCHANGE.maxZ - 9 }), tarmac, .016);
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
  /** Upper floors over open ground: they stop a flight and a climb, not a walk. */
  const overhead = (r: Rect, minY: number, maxY: number) => (scene.userData.traversalObstacles ??= []).push({ ...r, minY, maxY });
  /** A wall or a block by its rectangle, standing on the ground. */
  const wall = (r: Rect, h: number, material: THREE.Material, shadow = true) => { const c = centre(r); box(c.x, h / 2, c.z, c.w, h, c.d, material, scene, shadow); solid(c.x, c.z, c.w, c.d); };
  /** A post that holds a roof up and stops a round. */
  const post = (x: number, z: number, h: number, material: THREE.Material = concrete, r = .3) => { cylinder(x, h / 2, z, r, h, material); solid(x, z, r * 2 + .1, r * 2 + .1); };
  /** A planter: a concrete trough with a clipped hedge in it, waist high. */
  const planter = (x: number, z: number, w: number, d: number) => { box(x, .3, z, w, .6, d, concrete); box(x, .85, z, w - .3, .5, d - .3, leaf); low(x, z, w, d, 1.1); };
  /** A bench of timber slats, knee high. */
  const bench = (x: number, z: number, along: 'x' | 'z' = 'x') => { const [w, d] = along === 'x' ? [3, .7] : [.7, 3]; box(x, .25, z, w, .5, d, wood); low(x, z, w, d, .5); };
  /** A rack of bicycles: hoops with a few frames leaning in them, hip high. */
  const rack = (x: number, z: number, along: 'x' | 'z' = 'x') => {
    for (let i = -2; i <= 2; i++) { const [px, pz] = along === 'x' ? [x + i * .9, z] : [x, z + i * .9]; box(px, .45, pz, along === 'x' ? .08 : 1.5, .9, along === 'x' ? 1.5 : .08, steel); if (i % 2) box(px + (along === 'x' ? .2 : 0), .55, pz + (along === 'x' ? 0 : .2), along === 'x' ? .12 : 1.6, .6, along === 'x' ? 1.6 : .12, i > 0 ? rust : teal); }
    low(x, z, along === 'x' ? 4.4 : 1.6, along === 'x' ? 1.6 : 4.4, 1);
  };
  /** A small building you cannot enter: a kiosk, a ticket office. It stops nothing above its roof: a flight of steps may pass over it. */
  const hut = (x: number, z: number, w: number, d: number, h: number, wallMat: THREE.Material, roof: THREE.Material) => { box(x, h / 2, z, w, h, d, wallMat, scene, true); box(x, h + .15, z, w + .8, .3, d + .8, roof); kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: 0, maxY: h + .3 }); };
  /** A lamp on a tall post. */
  const lamp = (x: number, z: number) => { cylinder(x, 3.2, z, .16, 6.4, dark); box(x, 6.2, z, .8, .3, .8, pale); solid(x, z, .5, .5); };
  /** A stone lantern: a plinth, a shaft, a lit box and a cap. Chest high, and it stops a round. */
  const lantern = (x: number, z: number) => { box(x, .35, z, 1.2, .7, 1.2, stone); cylinder(x, 1.1, z, .22, .8, stone); box(x, 1.75, z, .8, .5, .8, pale); box(x, 2.1, z, 1.2, .2, 1.2, stone); low(x, z, 1.2, 1.2, 2.1); };
  /** A bus standing in its bay. */
  const bus = (x: number, z: number) => { box(x, 1.75, z, 2.55, 2.9, 11.5, busGreen, scene, true); box(x, 2.2, z, 2.65, 1, 11.6, dark); box(x, .25, z, 2.4, .5, 9, dark); solid(x, z, 2.55, 11.5); };
  /** A pitched roof of two planes over a rectangle, with its ridge along x or z. */
  const pitched = (r: Rect, eaves: number, rise: number, ridge: 'x' | 'z', roofMat: THREE.Material, over = 1.5) => {
    const c = centre(r), half = (ridge === 'x' ? c.d : c.w) / 2 + over, slope = Math.atan2(rise, half), run = Math.hypot(half, rise);
    for (const side of [-1, 1]) {
      const plane = ridge === 'x' ? box(c.x, eaves + rise / 2, c.z + side * half / 2, c.w + over * 2, .35, run, roofMat, scene, true) : box(c.x + side * half / 2, eaves + rise / 2, c.z, run, .35, c.d + over * 2, roofMat, scene, true);
      if (ridge === 'x') plane.rotation.x = side * slope; else plane.rotation.z = -side * slope;
    }
    if (ridge === 'x') box(c.x, eaves + rise + .2, c.z, c.w + over * 2, .5, 1.2, roofMat); else box(c.x, eaves + rise + .2, c.z, 1.2, .5, c.d + over * 2, roofMat);
    for (const side of [-1, 1]) { if (ridge === 'x') box(c.x, eaves + .1, c.z + side * (half - .2), c.w + over * 2, .6, .4, roofMat); else box(c.x + side * (half - .2), eaves + .1, c.z, .4, .6, c.d + over * 2, roofMat); }
  };
  /** An open pavilion: posts at the corners of a rectangle under a pitched roof, with a seat inside. */
  const pavilion = (r: Rect, h: number, postMat: THREE.Material, roofMat: THREE.Material, ridge: 'x' | 'z' = 'x') => {
    const c = centre(r);
    for (const x of [r.minX + .4, r.maxX - .4]) for (const z of [r.minZ + .4, r.maxZ - .4]) post(x, z, h, postMat, .2);
    pitched(r, h, Math.min(c.w, c.d) * .28, ridge, roofMat, 1);
    cylinder(c.x, .25, c.z, 1, .5, stone); low(c.x, c.z, 2, 2, .5);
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
  // Hardpoint rings and the strips of ground where the arenas' teams start (district-team-arenas.ts).
  const CLEAR_FOR_MATCHES: readonly Rect[] = [{ minX: -116, maxX: -84, minZ: -80, maxZ: -72 }, { minX: -117, maxX: -79, minZ: 26, maxZ: 35 },
    { minX: -15, maxX: -9, minZ: 32, maxZ: 100 }, { minX: 36, maxX: 42, minZ: 32, maxZ: 100 }, { minX: -216, maxX: -180, minZ: -104, maxZ: -98 }, { minX: -217, maxX: -185, minZ: -5, maxZ: 1 },
    { minX: 78, maxX: 192, minZ: -146, maxZ: -140 }, { minX: 68, maxX: 126, minZ: -25, maxZ: -19 }, { minX: 146, maxX: 164, minZ: -23, maxZ: -15 },
    ...([[-92, -30], [-125, -18], [-77, -12], [14, 47.5], [14, 78], [14, 110], [-212, -56], [-198, -54], [-184, -56], [96, -82], [134, -82], [172, -82]] as const).map(([x, z]) => around(x, z, 6))];
  /** Ground a tree must keep off: the paved squares, the range's lawn, the play sand, and where a player arrives. */
  const keepClear: readonly Rect[] = [...JURONG_AREAS.map(area => boundsOf(area.outline)), JURONG_SOUTH_LAWN, around(JURONG_PLAY.x, JURONG_PLAY.z, 10), around(JURONG_COVE.x, JURONG_COVE.z, 10), around(JURONG_LONE_TREE.x, JURONG_LONE_TREE.z, 12),
    around(245, 20, 7), around(233, 20, 5), around(-245, -160, 7), around(-233, -160, 5), around(JURONG_LAKE_SPAWN.x, JURONG_LAKE_SPAWN.z, 6), ...CLEAR_FOR_MATCHES,
    // The ends of every crossing, and the White Rainbow Bridge's two ramps.
    ...JURONG_BRIDGES.map(b => { const r = bridgeRect(b), reach = b.kind === 'arch' ? JURONG_ARCH.run + 6 : 7; return b.axis === 'z' ? { ...r, minX: r.minX - 2.5, maxX: r.maxX + 2.5, minZ: r.minZ - reach, maxZ: r.maxZ + reach } : { ...r, minZ: r.minZ - 2.5, maxZ: r.maxZ + 2.5, minX: r.minX - reach, maxX: r.maxX + reach }; })];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS['jurong-lake'].flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const treeSpots: PlanPoint[] = [];
  const walkLines = JURONG_STREETS.filter(street => street.kind === 'walk').map(street => ({ id: street.id, half: street.width / 2, line: planPath(street, 3) }));
  const offWalks = (x: number, z: number, r: number, own?: string) => !walkLines.some(({ id, half, line }) => id !== own && lineDistance(line, x, z) < (own ? half + 1.6 : r));
  const onLand = (x: number, z: number, shore = 2.6) => Math.abs(x) < 264 && Math.abs(z) < 224 && !insideJurongWater(x, z) && shoreDistance(x, z) > shore && Math.hypot(x - JURONG_KOI_POND.x, z - JURONG_KOI_POND.z) > JURONG_KOI_POND.radius + 1.5;
  /** Whether something may stand here: on land, off every road, walk, stamp, anchor and arrival, and clear of what is built. */
  const free = (x: number, z: number, room = 1.5, walk = 3.2, own?: string) => onLand(x, z) && kerbDistance(x, z) > 1.5 && clearOfPassages('jurong-lake', x, z, room) && !OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r)
    && !keepClear.some(r => within(r, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room)
    && !JURONG_LAKE_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) && !nearAnchor(x, z) && offWalks(x, z, walk, own);
  /** Open sky kept over the grassland beside the Lone Tree and over the south lawn: nothing tall stands there, so that
   * a parachute has a clear column down (paratrooper-districts.test.ts). */
  const OPEN_SKY = [{ x: -191, z: 69, r: 15 }, { x: 4, z: 196, r: 10 }] as const;
  type Tree = 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelutong-young' | 'jelawai-jaha';
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. Refused where it would stand
   * on a road, a walk, a bank, against a building, on a stamp or within reach of another tree. */
  const shade = (x: number, z: number, height: number, species: Tree = 'rain-tree', force = false, apart = 9) => {
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if (OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 8)) return false;
    if (!force && (!free(x, z, 2.5) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < apart))) return false;
    kit.plant(species, x, z, height); solid(x, z, .9, .9); treeSpots.push([x, z]); return true;
  };
  /** A palm or a cycad in a garden: its trunk stops a round. */
  const palm = (x: number, z: number, height: number, species: 'royal' | 'sealing-wax' | 'footstool' | 'cycad' | 'tree-fern' | 'coconut' = 'footstool') => {
    if (!free(x, z, 1.6, 2.4) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 5)) return false;
    kit.palm(species, x, z, height); solid(x, z, .6, .6); treeSpots.push([x, z]); return true;
  };

  // The shore. A line of rocks along the top of every bank, the lake's and the islands', open only where a deck sets
  // off; gingers and heliconias on the slopes below them.
  {
    const positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const grey = new THREE.Color('#8d8b82'), wetRock = new THREE.Color('#6f7069');
    const decks = JURONG_BRIDGES.map(b => { const r = bridgeRect(b), reach = b.kind === 'arch' ? JURONG_ARCH.run + 1 : 1.5; return b.axis === 'z' ? { ...r, minX: r.minX - .6, maxX: r.maxX + .6, minZ: r.minZ - reach, maxZ: r.maxZ + reach } : { ...r, minZ: r.minZ - .6, maxZ: r.maxZ + .6, minX: r.minX - reach, maxX: r.maxX + reach }; });
    const open = (x: number, z: number) => decks.some(r => within(r, x, z));
    const edge = (outline: readonly PlanPoint[], towards: 1 | -1) => {
      const rings = [offsetRing(outline, towards * 1.1), offsetRing(outline, towards * .2), offsetRing(outline, -towards * .9)], from = positions.length / 3, n = outline.length;
      for (let i = 0; i < n; i++) {
        const [x] = outline[i], crest = .42 + .2 * Math.sin(x * 1.7 + i) * Math.cos(x * .61);
        rings.forEach((ring, k) => { positions.push(ring[i][0], [-.5, crest, -.02][k], ring[i][1]); const tone = (k ? grey : wetRock).clone().multiplyScalar(.9 + .1 * Math.sin(x * 2.3 + k)); colors.push(tone.r, tone.g, tone.b); });
      }
      for (let i = 0; i < n; i++) {
        const [ax, az] = outline[i], [bx, bz] = outline[(i + 1) % n], mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (open(mx, mz)) continue;
        for (let k = 0; k < 2; k++) { const a = from + i * 3 + k, c = from + (i + 1) % n * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
        turnedSolid(mx, mz, Math.hypot(bx - ax, bz - az) + .2, 1.8, Math.atan2(-(bz - az), bx - ax), .8);
      }
      // Planting on the slope, every few metres.
      const slope = offsetRing(outline, towards * 1.9);
      for (let i = 1; i < n; i += 2) { const [x, z] = slope[i]; if (!open(x, z) && Math.abs(x) < 262) kit.plant((i + (towards > 0 ? 1 : 0)) % 3 ? 'heliconia' : 'torch-ginger', x, z, i % 3 ? 1.7 : 2.4, -.4); }
    };
    edge(JURONG_LAKE_OUTLINE, -1); for (const island of JURONG_ISLANDS) edge(island, 1);
    const rocks = geo(new THREE.BufferGeometry()); rocks.setIndex(indices);
    rocks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); rocks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); rocks.computeVertexNormals();
    const rock = mat('#ffffff', .95); rock.vertexColors = true; rock.flatShading = true; rock.side = THREE.DoubleSide;
    const bund = new THREE.Mesh(rocks, rock); bund.name = 'jurong-lake-shore-rocks'; bund.castShadow = bund.receiveShadow = true; scene.add(bund);
  }

  // The ways over the water. A level deck is a slab on piers with a rail down each side; the gap it leaves in the
  // water's collision is exactly the deck (jurong-lake-layout.ts). The White Rainbow Bridge is a vertical route.
  const routes: { id: string; name: string; width: number; color: string; railColor: string; points: { x: number; z: number; y: number }[]; note: string }[] = [];
  for (const b of JURONG_BRIDGES) {
    const length = b.to - b.from, mid = (b.from + b.to) / 2, bed = JURONG_BANK.bed;
    /** A box and a low wall given along the deck (`a`) and across it (`c`). */
    const at = (a: number, c: number): [number, number] => b.axis === 'z' ? [b.at + c, a] : [a, b.at + c];
    const part = (a: number, y: number, c: number, la: number, h: number, lc: number, material: THREE.Material, shadow = false) => { const [x, z] = at(a, c); return box(x, y, z, b.axis === 'z' ? lc : la, h, b.axis === 'z' ? la : lc, material, scene, shadow); };
    const lowPart = (a: number, c: number, la: number, lc: number, h: number) => { const [x, z] = at(a, c); low(x, z, b.axis === 'z' ? lc : la, b.axis === 'z' ? la : lc, h); };
    const wet = (a: number) => insideJurongLake(...at(a, 0));
    if (b.kind === 'arch') {
      // The White Rainbow Bridge rises over the water on thirteen arches, and the promenade passes under its east end.
      const { rise, run } = JURONG_ARCH;
      routes.push({ id: 'white-rainbow-bridge', name: b.name, width: b.width, color: '#e4e1d6', railColor: '#f0ede4',
        points: [{ x: b.from - run, z: b.at, y: 0 }, { x: b.from, z: b.at, y: rise }, { x: b.to, z: b.at, y: rise }, { x: b.to + run, z: b.at, y: 0 }],
        note: 'The stone bridge from the east shore to the Chinese Garden: the high way over, with the promenade passing under its east end. Placement, length and the number of spans are compressed.' });
      for (let i = 0; i <= 13; i++) { const a = b.from + 3 + (length - 6) * i / 13; if (!wet(a)) continue; part(a, (rise + bed - .4) / 2, 0, 1, rise - bed - .4, b.width - .6, white, true); }
      for (const side of [-1, 1]) part(mid, rise - .65, side * (b.width / 2 - .1), length, .7, .25, white);
      continue;
    }
    yield;
    const deck = b.kind === 'stone' ? pale : plank, rail = b.kind === 'stone' ? white : b.kind === 'timber' ? lacquer : wood;
    part(mid, -.22, 0, length, .5, b.width + .3, deck, true);
    for (let a = b.from + 4; a < b.to - 2; a += 7) if (wet(a)) for (const side of [-1, 1]) part(a, (bed - .4) / 2, side * (b.width / 2 - .6), .7, -bed + .1, .7, b.kind === 'stone' ? concrete : wood);
    // The rail down each side: it stops a walker and a round goes through it. A stone bridge has a solid balustrade.
    for (const side of [-1, 1]) {
      const c = side * b.width / 2;
      if (b.kind === 'stone') { part(mid, .5, c, length, 1, .35, rail, true); for (let a = b.from; a <= b.to; a += 5) part(a, .65, c, .5, 1.3, .5, rail); }
      else { part(mid, 1.05, c, length, .1, .1, rail); part(mid, .55, c, length, .06, .06, rail); for (let a = b.from; a <= b.to; a += 3) part(a, .55, c, .14, 1.1, .14, rail); }
      lowPart(mid, c, length, b.kind === 'stone' ? .35 : .2, 1.1);
    }
    if (b.kind === 'jetty') {
      // Out over the water: a rail across its end, bollards to tie up to and a lamp at its foot.
      part(b.from, 1.05, 0, .1, .1, b.width, rail); lowPart(b.from, 0, .2, b.width, 1.1);
      for (const a of [b.from + 6, b.from + 14]) for (const side of [-1, 1]) { const [x, z] = at(a, side * (b.width / 2 - .7)); cylinder(x, .35, z, .24, .7, dark); low(x, z, .6, .6, .7); }
    }
    if (b.kind === 'boardwalk') {
      // Rasau Walk: two bays where the deck widens over the water, each with a bench facing the lake.
      for (const a of [b.from + length * .3, b.from + length * .7]) { const [x, z] = at(a, b.width / 2 - .9); box(x, .25, z, .7, .5, 3, wood); low(x, z, .7, 3, .5); }
    }
  }

  // The Chinese Garden. The Cloud Pagoda stands at its north end on a paved terrace: seven octagonal storeys, pale
  // galleries and tiled eaves, on an arcade of eight piers that can be walked and fought round. The two small pagodas
  // by the west shore share its meshes: every custom mesh is a scene child.
  {
    const plaster: THREE.BufferGeometry[] = [], roofs: THREE.BufferGeometry[] = [];
    const octagon = (list: THREE.BufferGeometry[], x: number, y: number, z: number, radius: number, height: number, top = radius) => list.push(new THREE.CylinderGeometry(top, radius, height, 8).rotateY(Math.PI / 8).translate(x, y, z));
    const p = JURONG_PAGODA;
    // The arcade: a solid core, eight piers and the first floor's slab over them.
    octagon(plaster, p.x, 2.6, p.z, 6.4, 5.2); solid(p.x, p.z, 10.4, 10.4);
    for (let face = 0; face < 8; face++) { const a = face * Math.PI / 4 + Math.PI / 8, x = p.x + Math.sin(a) * 10.6, z = p.z + Math.cos(a) * 10.6; box(x, 2.6, z, 1.1, 5.2, 1.1, lacquer, scene, true); solid(x, z, 1.1, 1.1); }
    octagon(plaster, p.x, 5.5, p.z, 12, .6); octagon(roofs, p.x, 6.5, p.z, 13.6, 1.5, 10.4);
    overhead(around(p.x, p.z, 12), 5.2, 52);
    for (let tier = 0; tier < 7; tier++) {
      const r = 10 - tier * .78, y = 10.2 + tier * 5.9;
      octagon(plaster, p.x, y, p.z, r, 5.6); octagon(plaster, p.x, y + 2.5, p.z, r + 2, .4); octagon(roofs, p.x, y + 3.5, p.z, r + 3, 1.4, r - .6);
      // Eight recessed openings and the gallery's balustrade.
      for (let face = 0; face < 8; face++) {
        const a = face * Math.PI / 4, nx = Math.sin(a), nz = Math.cos(a);
        box(p.x + nx * r * .925, y, p.z + nz * r * .925, 2.4, 3.4, .2, dark).rotation.y = a;
        box(p.x + nx * (r + 1.5), y - .4, p.z + nz * (r + 1.5), r * .8, .3, .3, white).rotation.y = a;
      }
    }
    cylinder(p.x, 54.5, p.z, .5, 6, gold);
    for (const [x, z] of JURONG_TWIN_PAGODAS) {
      for (let tier = 0; tier < 3; tier++) { const r = 2.6 - tier * .35, y = 2 + tier * 3.6; octagon(plaster, x, y, z, r, 3.4); octagon(roofs, x, y + 2.1, z, r + 1.5, .8, r - .3); }
      cylinder(x, 12.6, z, .2, 2, gold); solid(x, z, 4.6, 4.6);
    }
    for (const [list, material] of [[plaster, mat('#f0ebdc')], [roofs, tile]] as const) { const mesh = new THREE.Mesh(geo(mergeGeometries(list, false)!), material); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); list.forEach(part => part.dispose()); }
    sign('CLOUD PAGODA', p.x, 3.2, p.z + 13.4, 9, 1, '#4c5543');
    for (const dx of [-14, 14]) for (const dz of [-12, 12]) lantern(p.x + dx, p.z + dz);
    bench(p.x - 9, p.z + 12.6); bench(p.x + 9, p.z + 12.6);

    // The main arch at the head of the White Rainbow Bridge: red columns under three tiled roofs, with a stone lion
    // each side.
    const g = JURONG_MAIN_ARCH;
    for (const dz of [-8, -4, 4, 8]) { box(g.x, 3.4, g.z + dz, .8, 6.8, .8, lacquer, scene, true); solid(g.x, g.z + dz, .9, .9); }
    box(g.x, 6.2, g.z, 1, .7, 17.4, lacquer); box(g.x, 7.6, g.z, 2.6, .5, 10, greenTile, scene, true); box(g.x, 8.4, g.z, 1.4, .5, 7, greenTile);
    for (const side of [-1, 1]) { box(g.x, 6.9, g.z + side * 6.4, 2.4, .45, 5.4, greenTile, scene, true); box(g.x + 4.4, .8, g.z + side * 5.4, 1.4, 1.6, 2, stone, scene, true); low(g.x + 4.4, g.z + side * 5.4, 1.4, 2, 1.6); }

    // The reviewed June 2016 garden view: unmarked asphalt, a shallow drain beside it and lamps with a disc on top.
    box(-92.6, .04, 0, .6, .1, 30, dark);
    for (const z of [-12, 14]) { cylinder(-76, 3.1, z, .11, 6.2, dark); solid(-76, z, .25, .25); cylinder(-76, 6.3, z, .9, .12, dark); cylinder(-76, 6.05, z, .25, .45, white); }

    // The bonsai garden: white walls under grey tile round a paved court, entered by a moon gate on each of three
    // sides, with trees in pots on stone stands and a small pavilion.
    const y = JURONG_BONSAI, yc = centre(y), gate = 4.2, wallHeight = 2.7, gates: THREE.BufferGeometry[] = [];
    const run = (x0: number, z0: number, x1: number, z1: number) => { const r = { minX: Math.min(x0, x1) - .25, maxX: Math.max(x0, x1) + .25, minZ: Math.min(z0, z1) - .25, maxZ: Math.max(z0, z1) + .25 }, c = centre(r); wall(r, wallHeight, white); box(c.x, wallHeight + .15, c.z, c.w + .4, .3, c.d + .4, greyTile); };
    run(y.minX, y.minZ, yc.x - gate / 2, y.minZ); run(yc.x + gate / 2, y.minZ, y.maxX, y.minZ);
    run(y.minX, y.maxZ, yc.x - gate / 2, y.maxZ); run(yc.x + gate / 2, y.maxZ, y.maxX, y.maxZ);
    run(y.maxX, y.minZ, y.maxX, yc.z - gate / 2); run(y.maxX, yc.z + gate / 2, y.maxX, y.maxZ);
    run(y.minX, y.minZ, y.minX, y.maxZ);
    for (const [x, z, turn] of [[yc.x, y.minZ, 0], [yc.x, y.maxZ, 0], [y.maxX, yc.z, Math.PI / 2]] as const) { gates.push(new THREE.TorusGeometry(gate / 2 + .3, .32, 6, 20).rotateY(turn).translate(x, gate / 2 + .1, z)); box(x, wallHeight + .9, z, turn ? .5 : gate + 1.4, 1.2, turn ? gate + 1.4 : .5, white); }
    { const mesh = new THREE.Mesh(geo(mergeGeometries(gates, false)!), greyTile); mesh.castShadow = true; scene.add(mesh); gates.forEach(part => part.dispose()); }
    for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9], [-9, 0]] as const) { box(yc.x + dx, .45, yc.z + dz, 1.6, .9, 1.6, stone, scene, true); box(yc.x + dx, 1.1, yc.z + dz, 1, .4, 1, rust); box(yc.x + dx, 1.8, yc.z + dz, 1.5, 1, 1.5, leaf); low(yc.x + dx, yc.z + dz, 1.6, 1.6, 1.4); }
    pavilion({ minX: yc.x + 3.6, maxX: yc.x + 9.6, minZ: yc.z - 2.6, maxZ: yc.z + 2.6 }, 2.8, lacquer, greyTile, 'z');
    sign('BONSAI GARDEN', y.maxX + .6, 3.9, yc.z, 5, .8, '#4c5543').rotation.y = Math.PI / 2;

    // The tea house: a long pavilion on red columns under a tiled roof, open to the lake, with tables and a counter.
    const t = JURONG_TEA_HOUSE, tc = centre(t);
    for (let x = t.minX + .5; x <= t.maxX; x += (tc.w - 1) / 3) for (const z of [t.minZ + .5, t.maxZ - .5]) post(x, z, 3.4, lacquer, .22);
    pitched(t, 3.4, 2.2, 'x', tile, 1.6); box(tc.x, .12, tc.z, tc.w, .24, tc.d, stone);
    box(tc.x - 3, .6, tc.z + 3.6, 6, 1.2, 1, lacquer, scene, true); low(tc.x - 3, tc.z + 3.6, 6, 1, 1.2);
    for (const dx of [-3.4, 1, 4.6]) { cylinder(tc.x + dx, .4, tc.z - 1.4, .7, .8, stone); low(tc.x + dx, tc.z - 1.4, 1.4, 1.4, .8); }
    // The Stone Boat: a pavilion in the shape of a boat, moored against the island's east shore.
    const s = JURONG_STONE_BOAT;
    box(s.x, .5, s.z, 4, 1, 12, stone, scene, true); box(s.x, .6, s.z - 7, 2.6, .8, 2.4, stone); solid(s.x, s.z - .6, 4, 13.2);
    box(s.x, 2.4, s.z + 1.6, 3.4, 2.8, 6, white, scene, true); box(s.x, 2.2, s.z + 1.6, 3.5, 1.4, 4.6, dark); box(s.x, 4.1, s.z + 1.6, 4.4, .4, 7, greenTile, scene, true);
    // Stone figures on plinths down the main walk, a stride back from it.
    for (const [x, z] of [[-93, -42], [-106, -42], [-76, -22], [-74, 16], [-88, 25], [-100, 25]] as const) { box(x, .5, z, 1.3, 1, 1.3, stone, scene, true); box(x, 1.9, z, .8, 1.8, .6, pale, scene, true); low(x, z, 1.3, 1.3, 2.7); }
    lantern(-70, -38); lantern(-70, -22); lantern(-104, 26); lantern(-126, 4);
  }

  // The Japanese Garden. A timber guest house with a verandah, the koi pond inside a stone kerb, a court of raked
  // gravel with standing rocks, a gate at the head of the Bridge of Double Beauty, a pergola and stone lanterns.
  {
    const h = JURONG_GUEST_HOUSE, hc = centre(h);
    wall({ minX: h.minX + 1.6, maxX: h.maxX - 1.6, minZ: h.minZ + 1.6, maxZ: h.maxZ - 1.6 }, 3, pale);
    box(hc.x, .2, hc.z, hc.w, .4, hc.d, wood); for (const x of [h.minX + .3, hc.x, h.maxX - .3]) for (const z of [h.minZ + .3, h.maxZ - .3]) post(x, z, 3, wood, .16);
    for (const z of [h.minZ + 1.5, h.maxZ - 1.5]) box(hc.x, 1.6, z, hc.w - 5, 2.2, .2, dark);
    pitched(h, 3, 2.4, 'x', greyTile, 1.2);
    const pond = JURONG_KOI_POND;
    JURONG_KOI_POND_OUTLINE.forEach(([x, z], i) => { const [qx, qz] = JURONG_KOI_POND_OUTLINE[(i + 1) % JURONG_KOI_POND_OUTLINE.length]; turned((x + qx) / 2, .3, (z + qz) / 2, Math.hypot(qx - x, qz - z) + .3, .4, .5, Math.atan2(-(qz - z), qx - x), stone); });
    // Lotus in three clumps, flat stones on the bed and up against the kerb, and the koi.
    const deep = (x: number, z: number) => laidDepth(bankDistance(JURONG_KOI_POND_OUTLINE, x, z), x, z, KOI_RELIEF), life = createWaterScenery(kit, KOI_SURFACE, 5);
    for (const [dx, dz] of [[-4, 2], [4.4, .6], [2, 4.6]]) life.lotus(pond.x + dx, pond.z + dz);
    for (let i = 0; i < 60; i++) {
      // Two in three lie in heaps under the kerb, the rest anywhere.
      const heap = i % 3 ? lump(i % 7, 3) * 6.3 + (lump(i, 5) - .5) * .7 : lump(i, 7) * 6.3, out = i % 3 ? .97 - lump(i, 9) ** 2 * .3 : .3 + lump(i, 11) * .6;
      const x = pond.x + Math.cos(heap) * pond.radius * .8 * out, z = pond.z + Math.sin(heap) * pond.radius * out, r = .1 + .32 * lump(i, 13) ** 2;
      life.rock(x, KOI_SURFACE - deep(x, z) + r * .15, z, r, .5 + lump(i, 15) * .3);
    }
    life.finish('koi-pond-life');
    koiFish = createKoi(kit, { x: pond.x, z: pond.z, surface: KOI_SURFACE, rx: pond.radius * .8 - 1.5, rz: pond.radius - 1.6, depth: deep }, 30, 3);
    const gr = JURONG_GRAVEL, gc = centre(gr);
    for (let x = gr.minX + 1.5; x < gr.maxX - 1; x += 2) box(x, .03, gc.z, .5, .03, gc.d - 2, pale);
    for (const [dx, dz, w, hh] of [[-6, -3, 2.2, 1.7], [-3.6, -1.6, 1.4, .9], [5, 3, 2.6, 2.1], [7, 1, 1.3, .8], [0, -5, 1.6, 1.2]] as const) { turned(gc.x + dx, hh / 2, gc.z + dz, w, hh, w * .7, dx, stone, true); low(gc.x + dx, gc.z + dz, w * .9, w * .9, hh); }
    for (const [x0, x1] of [[gr.minX, gc.x - 2], [gc.x + 2, gr.maxX]] as const) { box((x0 + x1) / 2, .6, gr.minZ, x1 - x0, 1.2, .3, wood); low((x0 + x1) / 2, gr.minZ, x1 - x0, .3, 1.2); }
    // The gate: two posts and two beams in red lacquer, the upper one longer.
    for (const dx of [-3.6, 3.6]) { cylinder(-96 + dx, 2.6, 70, .32, 5.2, lacquer); solid(-96 + dx, 70, .7, .7); }
    box(-96, 5.3, 70, 10, .5, .7, lacquer); box(-96, 4.3, 70, 8, .35, .5, lacquer);
    // The pergola on the east walk, and seats under it.
    for (const z of [100, 106, 112]) { for (const x of [-71.6, -68.4]) post(x, z, 2.8, wood, .15); box(-70, 2.9, z, 4.4, .2, .3, wood); }
    for (const x of [-71.6, -68.4]) box(x, 3.05, 106, .25, .2, 14, wood); box(-68.6, .25, 106, .7, .5, 3, wood); low(-68.6, 106, .7, 3, .5);
    for (const [x, z] of [[-90, 72], [-102, 72], [-112, 98], [-78, 118], [-96, 116], [-124, 108]] as const) lantern(x, z);
    bench(-98, 92.6); bench(-88, 114.4);
    sign('JAPANESE GARDEN', -96, 4.3, 70.5, 7, .7, '#7a2f24');
  }

  // Lakeside Garden, on the west shore. Forest Ramble, the play garden: two timber towers joined by a net, log
  // steppers and swings on sand. Clusia Cove: sand, a shelter and curved seat walls. The Lone Tree, a tree of
  // recycled iron, alone on the grassland. A café pavilion with a terrace, and the water sports centre's boathouse.
  {
    const f = JURONG_PLAY;
    for (const [tx, tz] of [[f.x - 4, f.z - 3], [f.x + 4, f.z + 2]] as const) {
      for (const dx of [-1.4, 1.4]) for (const dz of [-1.4, 1.4]) { box(tx + dx, 2, tz + dz, .3, 4, .3, wood, scene, true); solid(tx + dx, tz + dz, .35, .35); }
      box(tx, 2.2, tz, 3.2, .2, 3.2, plank); box(tx, 4.2, tz, 3.8, .3, 3.8, greenTile, scene, true); box(tx, 2.9, tz - 1.5, 3, 1, .12, rust);
    }
    turned(f.x, 2.5, f.z - .5, 6, .12, 1.6, -.56, steel);
    for (const [dx, dz, hh] of [[-7, 4, .5], [-5.6, 5.4, .8], [-4, 6.4, 1.1], [-2.2, 6.8, .8], [6, -5, .6], [7.2, -3.4, .9]] as const) { cylinder(f.x + dx, hh / 2, f.z + dz, .45, hh, wood); low(f.x + dx, f.z + dz, .9, .9, hh); }
    for (const dx of [-1.6, 1.6]) { beam(new THREE.Vector3(f.x + 2 + dx, 0, f.z - 7.2), new THREE.Vector3(f.x + 2 + dx, 3, f.z - 6), .1, steel); beam(new THREE.Vector3(f.x + 2 + dx, 0, f.z - 4.8), new THREE.Vector3(f.x + 2 + dx, 3, f.z - 6), .1, steel); }
    box(f.x + 2, 3, f.z - 6, 3.4, .14, .14, steel); for (const dx of [-.8, .8]) box(f.x + 2 + dx, .7, f.z - 6, .6, .08, .3, dark);
    sign('FOREST RAMBLE', f.x, 1.3, f.z + 9.6, 6, .8, '#3f6b4c');
    const c = JURONG_COVE;
    pavilion({ minX: c.x - 7.5, maxX: c.x - 1.5, minZ: c.z - 7, maxZ: c.z - 2 }, 3, wood, greenTile);
    for (const [dx, dz, yaw] of [[3, -5, .5], [6.4, -1, 1.2], [5.4, 4.4, 2], [0, 6.6, 0]] as const) { turned(c.x + dx, .4, c.z + dz, 4.4, .8, .7, yaw, stone, true); turnedSolid(c.x + dx, c.z + dz, 4.4, .7, yaw, .8); }
    for (const [dx, dz] of [[1, 1]] as const) { cylinder(c.x + dx, .3, c.z + dz, 1.3, .6, blue); low(c.x + dx, c.z + dz, 2.4, 2.4, .6); }
    // Between the play garden and the cove, the butterfly garden: clipped hedges in short rows either side of the
    // walk, shoulder high, and two stone seat walls.
    for (const [z, runs] of [[-63, [[-216.5, -209], [-207, -202.5], [-195.5, -190], [-188, -181.5]]], [-47, [[-217, -209], [-206, -200.5], [-195, -189.5], [-187, -181]]]] as const) for (const [x0, x1] of runs) { box((x0 + x1) / 2, .75, z, x1 - x0, 1.5, 1.2, leaf, scene, true); low((x0 + x1) / 2, z, x1 - x0, 1.2, 1.5); }
    // The seat walls stand between two rings, clear of the points seven metres either side of each where a route to it is tried (expanded-arenas.test.ts).
    for (const [x, z] of [[-206.2, -56], [-190, -55]] as const) { box(x, .55, z, .7, 1.1, 5, stone, scene, true); low(x, z, .7, 5, 1.1); }
    // The Lone Tree: a trunk and boughs of recycled iron, not a living tree.
    const t = JURONG_LONE_TREE; cylinder(t.x, 8, t.z, .6, 16, iron); solid(t.x, t.z, 1.4, 1.4);
    for (const [dx, dz, height] of [[-9, -3, 15], [8, 2, 17], [-5, 7, 19], [5, -7, 20]]) {
      beam(new THREE.Vector3(t.x, 8, t.z), new THREE.Vector3(t.x + dx, height, t.z + dz), .25, iron);
      beam(new THREE.Vector3(t.x + dx, height, t.z + dz), new THREE.Vector3(t.x + dx * 1.3, height + 3, t.z + dz * 1.2), .12, iron);
    }
    for (const [dx, dz] of [[-7, 6], [8, -5]] as const) bench(t.x + dx, t.z + dz);
    sign('THE LONE TREE', t.x - 4, .9, t.z - 9, 5, .7, '#544a40');
    const k = JURONG_CAFE, kc = centre(k);
    wall({ minX: k.minX + 1, maxX: k.maxX - 1, minZ: k.minZ + 1, maxZ: k.maxZ - 5 }, 3.4, glass); box(kc.x, 3.6, kc.z, kc.w + 2, .4, kc.d + 2, white, scene, true);
    for (const x of [k.minX + .5, k.maxX - .5]) post(x, k.maxZ - .5, 3.4, steel, .15);
    const cloths: THREE.BufferGeometry[] = [], umbrella = new THREE.ConeGeometry(1.8, .7, 8);
    for (const [x, z] of [[k.minX + 2, k.maxZ + 2.2], [kc.x + 1, k.maxZ + 2.6], [k.maxX + 2.4, kc.z + 1]] as const) { cylinder(x, .4, z, .9, .8, white); low(x, z, 1.8, 1.8, .8); cylinder(x, 1.5, z, .06, 3, steel); cloths.push(umbrella.clone().translate(x, 3.1, z)); }
    { const cloth = new THREE.Mesh(geo(mergeGeometries(cloths, false)!), rust); cloth.castShadow = true; scene.add(cloth); cloths.forEach(part => part.dispose()); umbrella.dispose(); }
    rack(k.minX - 2, kc.z, 'z');
    const w = JURONG_BOATHOUSE, wc = centre(w);
    wall({ ...w, maxX: wc.x + 6 }, 4.4, white); pitched(w, 4.6, 2.4, 'x', teal, 1.2);
    for (const x of [wc.x + 10, w.maxX - .4]) for (const z of [w.minZ + .4, w.maxZ - .4]) post(x, z, 4.4, steel, .18);
    for (let x = w.minX + 4; x < wc.x + 4; x += 7) box(x, 1.6, w.minZ - .15, 4, 3, .3, dark);
    // Racks of kayaks on the apron and under the open bay, and dragon boats on trestles by the jetty.
    for (const [x, z] of [[wc.x + 13, wc.z - 3], [wc.x + 13, wc.z + 3], [w.minX + 6, w.minZ - 4]] as const) { for (const dx of [-2.6, 2.6]) box(x + dx, 1, z, .14, 2, 1.2, steel); for (const [yy, colour] of [[.6, gold], [1.3, rust], [2, teal]] as const) box(x, yy, z, 5.6, .4, .8, colour); low(x, z, 5.6, 1.2, 2.2); }
    for (const x of [-132, -108]) { box(x, .7, 181.6, 1.2, .5, 10, rust, scene, true); box(x, .25, 181.6, .8, .5, 6, wood); low(x, 181.6, 1.2, 10, 1); }
    sign('PASSION WAVE', wc.x - 8, 5.2, w.minZ - .4, 12, 1.1, '#1f4f5a').rotation.y = Math.PI;
  }

  // The garden's entrance on the east shore: a gateway of red columns under green tile, a ticket office, bicycle
  // racks, stone lions and a board with the gardens' map.
  {
    const e = JURONG_ENTRANCE, ec = centre(e);
    for (const dz of [-9, -3.4, 3.4, 9]) { box(e.maxX - 1, 3.6, ec.z + dz, .9, 7.2, .9, lacquer, scene, true); solid(e.maxX - 1, ec.z + dz, 1, 1); }
    box(e.maxX - 1, 6.6, ec.z, 1.1, .8, 19.6, lacquer); box(e.maxX - 1, 8, ec.z, 3, .5, 9, greenTile, scene, true); box(e.maxX - 1, 8.8, ec.z, 1.6, .5, 6, greenTile);
    for (const side of [-1, 1]) { box(e.maxX - 1, 7.3, ec.z + side * 6.6, 2.6, .45, 6.4, greenTile, scene, true); box(e.maxX - 4.6, .8, ec.z + side * 5.6, 1.4, 1.6, 2, stone, scene, true); low(e.maxX - 4.6, ec.z + side * 5.6, 1.4, 2, 1.6); }
    hut(e.minX + 6, e.minZ + 3, 5, 3.4, 2.8, white, greenTile); box(e.minX + 6, 1.6, e.minZ + 4.85, 3, 1.2, .3, dark);
    rack(e.minX + 14, e.minZ + 2, 'x'); rack(e.minX + 20, e.minZ + 2, 'x'); planter(e.minX + 8, e.maxZ - 1.6, 8, 1.4); planter(e.minX + 19, e.maxZ - 1.6, 8, 1.4);
    box(e.minX + 3.4, 1.5, e.maxZ - 6, .3, 2.2, 4, teal, scene, true); solid(e.minX + 3.4, e.maxZ - 6, .3, 4);
    sign('CHINESE GARDEN', e.maxX - .3, 6.6, ec.z, 8, 1, '#7a2f24').rotation.y = Math.PI / 2;
  }

  // The East-West Line. A straight viaduct on single piers along the north, with a station at each end of the lake:
  // Lakeside, whose stairs and lift come down to its forecourt by the garden, and Jurong East, whose concourse hangs
  // under the tracks between the malls (the vertical place below).
  {
    const v = JURONG_VIADUCT, length = v.to - v.from;
    box(0, v.deck, v.z, length, 1.6, v.half * 2, concrete, scene, true);
    for (const side of [-1, 1]) box(0, v.deck + 1.6, v.z + side * (v.half - .5), length, 1.6, 1, pale);
    for (let x = v.from + 2; x < v.to; x += 6) box(x, v.deck + 1, v.z, 1.2, .4, 9, dark);
    overhead({ minX: v.from, maxX: v.to, minZ: v.z - v.half, maxZ: v.z + v.half }, v.deck - .8, v.deck + 3);
    for (let x = -255; x <= 260; x += 30) {
      // A pier keeps off the carriageways and out of Jurong East's concourse.
      let px = x; for (const shift of [0, 8, -8, 14, -14]) { px = x + shift; if (kerbDistance(px, v.z) > 1.2) break; }
      if (Math.abs(px - JURONG_EAST_STATION.x) < 18) continue;
      cylinder(px, (v.deck - .8) / 2, v.z, 1.5, v.deck - .8, concrete); box(px, v.deck - 1.2, v.z, 3, 1, 9, concrete); solid(px, v.z, 3, 3);
    }
    for (const station of [JURONG_LAKESIDE_STATION, JURONG_EAST_STATION]) {
      const x = station.x, east = station === JURONG_EAST_STATION, halfLength = east ? 30 : 24;
      box(x, v.deck + 2.2, v.z, halfLength * 2, .5, 19, pale, scene, true);
      for (const side of [-1, 1]) { const roof = box(x, v.deck + 9.4, v.z + side * 5.4, halfLength * 2 + 2, .4, 11.6, steel, scene, true); roof.rotation.x = side * .14; for (let dx = -halfLength + 3; dx <= halfLength - 3; dx += 9) box(x + dx, v.deck + 5.8, v.z + side * 9.2, .4, 7, .4, steel); box(x, v.deck + 4, v.z + side * 9.4, halfLength * 2, 2.6, .3, glass); }
      overhead({ minX: x - halfLength, maxX: x + halfLength, minZ: v.z - 10, maxZ: v.z + 10 }, v.deck - .8, v.deck + 10);
      sign(east ? 'EW24 / NS1  JURONG EAST' : 'EW26  LAKESIDE', x, v.deck + 4.2, v.z + 9.8, 22, 1.8, '#1c6b4f');
      for (const dx of [-halfLength + 2, halfLength - 2]) for (const side of [-1, 1]) post(x + dx, v.z + side * 8.6, v.deck + 2, concrete, .5);
      if (east) continue;
      // Lakeside: two flights of stairs and a lift on the forecourt's side, a ticket hall under the tracks.
      for (const [i, dx] of [-9, -5, -1].entries()) box(x + dx + 4, 2 + i * 2, v.z + 9.5, 4, 4 + i * 4, 5, concrete, scene, true);
      solid(x - 1, v.z + 9.5, 12, 5); box(x + 8.4, 8, v.z + 9.5, 4.4, 16, 4.4, cladding, scene, true); solid(x + 8.4, v.z + 9.5, 4.4, 4.4); box(x + 8.4, 1.4, v.z + 11.8, 2, 2.4, .2, glass);
      hut(x - 12, v.z, 8, 6, 3.4, glass, pale); box(x - 12, 1.5, v.z + 3.15, 4, 2.6, .3, dark);
      rack(x - 16, v.z + 16, 'x'); rack(x - 9, v.z + 16, 'x'); rack(x + 16, v.z + 16, 'x'); bench(x + 2, v.z + 21); planter(x - 20, v.z + 21.6, 8, 1.4); planter(x + 19, v.z + 21.6, 8, 1.4);
    }
  }

  // The town centre. Westgate and Jem: each is two galleries of shops round an open court (the vertical place below),
  // with shop units under them at the ground, a way across from the plaza to the far side and a way out to Jurong
  // Gateway Road. The side towards the tracks is closed.
  const mallParts = (m: Rect) => {
    const ring = JURONG_MALL_RING, c: Rect = { minX: m.minX + ring, maxX: m.maxX - ring, minZ: m.minZ + ring, maxZ: m.maxZ - ring }, mc = centre(m);
    return { c, mc, wayX: { min: mc.x - 4, max: mc.x + 4 }, wayZ: { min: mc.z - 4, max: mc.z + 4 } };
  };
  function mall(m: Rect, top: number, plaza: 1 | -1, trim: THREE.Material) {
    const { c, mc, wayX, wayZ } = mallParts(m), deck = JURONG_MALL_FLOORS[0], wallFrom = deck - .2;
    const units: Rect[] = [
      { minX: m.minX, maxX: wayX.min, minZ: m.minZ, maxZ: c.minZ }, { minX: wayX.max, maxX: m.maxX, minZ: m.minZ, maxZ: c.minZ },
      { minX: m.minX, maxX: wayX.min, minZ: c.maxZ, maxZ: m.maxZ }, { minX: wayX.max, maxX: m.maxX, minZ: c.maxZ, maxZ: m.maxZ },
      { minX: m.minX + .4, maxX: c.minX, minZ: c.minZ + .2, maxZ: wayZ.min }, { minX: m.minX + .4, maxX: c.minX, minZ: wayZ.max, maxZ: c.maxZ - .2 },
      { minX: c.maxX, maxX: m.maxX - .4, minZ: c.minZ + .2, maxZ: wayZ.min }, { minX: c.maxX, maxX: m.maxX - .4, minZ: wayZ.max, maxZ: c.maxZ - .2 },
    ];
    for (const [i, u] of units.entries()) {
      const uc = centre(u);
      box(uc.x, 2.4, uc.z, uc.w, 4.6, uc.d, pale, scene, true); kit.obstacles.push({ ...u, minY: 0, maxY: 4.7 });
      // Shop windows on the long faces, and on the end that faces a way through.
      if (i < 4) { for (const z of [u.minZ - .12, u.maxZ + .12]) { box(uc.x, 1.7, z, uc.w - 2.4, 2.6, .24, shopGlass); box(uc.x, 3.6, z, uc.w - 1, .7, .3, i % 2 ? teal : trim); } const x = i % 2 ? u.minX - .12 : u.maxX + .12; box(x, 1.7, uc.z, .24, 2.6, uc.d - 3, shopGlass); box(x, 3.6, uc.z, .3, .7, uc.d - 2, gold); }
      else { for (const x of [u.minX - .12, u.maxX + .12]) { box(x, 1.7, uc.z, .24, 2.6, uc.d - 2, shopGlass); box(x, 3.6, uc.z, .3, .7, uc.d - 1, i % 2 ? gold : trim); } const z = i % 2 ? u.minZ - .12 : u.maxZ + .12; box(uc.x, 1.7, z, uc.w - 3, 2.6, .24, shopGlass); box(uc.x, 3.6, z, uc.w - 2, .7, .3, teal); }
    }
    // The roof over the galleries, and the piers at the court's corners that carry it.
    const bars: Rect[] = [{ ...m, maxZ: c.minZ }, { ...m, minZ: c.maxZ }, { minX: m.minX, maxX: c.minX, minZ: c.minZ, maxZ: c.maxZ }, { minX: c.maxX, maxX: m.maxX, minZ: c.minZ, maxZ: c.maxZ }];
    for (const bar of bars) { const bc = centre(bar); box(bc.x, top + .4, bc.z, bc.w + (bc.d > 30 ? 0 : 1.2), .8, bc.d + (bc.d > 30 ? -.2 : 1.2), stone, scene, true); overhead(bar, top, top + 1); }
    for (const x of [c.minX - .6, c.maxX + .6]) for (const z of [c.minZ - .6, c.maxZ + .6]) box(x, (top + 10) / 2, z, .9, top - 10, .9, concrete);
    // The outer walls above the shops. Over a way through, the wall is kept out of the plain obstacles, which a
    // walker on the ground is tested against whatever their height: it stops a climb and a flight only.
    const upper = (r: Rect, from: number, to = top, mouth = false) => { const rc = centre(r); box(rc.x, (from + to) / 2, rc.z, rc.w, to - from, rc.d, cladding, scene, true); if (mouth) overhead(r, from, to); else kit.obstacles.push({ ...r, minY: from, maxY: to }); };
    const glazed = (r: Rect, out: 'x' | 'z', side: number) => { const rc = centre(r); for (let y = 7.6; y < top - 2; y += 5.2) box(rc.x + (out === 'x' ? side * .15 : 0), y, rc.z + (out === 'z' ? side * .15 : 0), out === 'x' ? .4 : rc.w - 3, 3.2, out === 'x' ? rc.d - 3 : .4, glass); };
    const north = { minZ: m.minZ - .4, maxZ: m.minZ }, far = plaza > 0 ? { minX: m.minX - .4, maxX: m.minX } : { minX: m.maxX, maxX: m.maxX + .4 }, near = plaza > 0 ? { minX: m.maxX, maxX: m.maxX + .4 } : { minX: m.minX - .4, maxX: m.minX };
    upper({ ...north, minX: m.minX, maxX: wayX.min }, wallFrom); upper({ ...north, minX: wayX.max, maxX: m.maxX }, wallFrom); upper({ ...north, minX: wayX.min, maxX: wayX.max }, wallFrom, top, true); glazed({ ...north, minX: m.minX, maxX: m.maxX }, 'z', -1);
    upper({ ...far, minZ: m.minZ, maxZ: wayZ.min }, wallFrom); upper({ ...far, minZ: wayZ.max, maxZ: m.maxZ }, wallFrom); upper({ ...far, minZ: wayZ.min, maxZ: wayZ.max }, wallFrom, top, true); glazed({ ...far, minZ: m.minZ, maxZ: m.maxZ }, 'x', -plaza);
    upper({ ...near, minZ: m.minZ, maxZ: LINK.minZ }, wallFrom); upper({ ...near, minZ: LINK.maxZ, maxZ: wayZ.min }, wallFrom); upper({ ...near, minZ: wayZ.max, maxZ: m.maxZ }, wallFrom); upper({ ...near, minZ: wayZ.min, maxZ: wayZ.max }, wallFrom, top, true); upper({ ...near, minZ: LINK.minZ, maxZ: LINK.maxZ }, deck + 3.6);
    glazed({ ...near, minZ: wayZ.max + 2, maxZ: m.maxZ }, 'x', plaza);
    // The street front above the shops: each mall dresses it in its own way, and this is what stops a walker there.
    for (const [x0, x1, mouth] of [[m.minX, wayX.min, false], [wayX.max, m.maxX, false], [wayX.min, wayX.max, true]] as const) { const r = { minX: x0, maxX: x1, minZ: m.maxZ - .4, maxZ: m.maxZ }; if (mouth) overhead(r, wallFrom, top); else kit.obstacles.push({ ...r, minY: wallFrom, maxY: top }); }
    return { c, mc, wayX, wayZ };
  }
  /** The link bridge across the station's plaza, one floor up, between the two malls. */
  const LINK = { minZ: -93, maxZ: -88 };
  {
    // Westgate: a glazed front on Jurong Gateway Road under a deep canopy.
    const w = JURONG_WESTGATE, west = mall(w, 26, 1, teal);
    box(west.mc.x, 15.4, w.maxZ - .2, w.maxX - w.minX, 21.2, .4, cladding, scene, true);
    for (let y = 7.6; y < 24; y += 5.2) box(west.mc.x, y, w.maxZ + .1, w.maxX - w.minX - 3, 3.2, .3, glass);
    box(west.mc.x, 5.5, w.maxZ + 3, 22, .5, 6, steel, scene, true); for (const dx of [-9, 9]) post(west.mc.x + dx, w.maxZ + 5.4, 5.3, steel, .3);
    sign('WESTGATE', west.mc.x, 21, w.maxZ + .8, 22, 2.4, '#2f4a56');
    sign('WESTGATE', w.minX - .8, 19, west.mc.z, 20, 2.2, '#2f4a56').rotation.y = -Math.PI / 2;
    // Jem. March 2025 exterior view (a reviewed feature): broad white overhangs, glazing set back under them and a
    // planted ledge give Jem a different front from the other malls.
    const j = JURONG_JEM, east = mall(j, 30, -1, rust), front = j.maxZ, facade = mat('#edece6'), jw = j.maxX - j.minX;
    box(east.mc.x, 8.4, front - .5, jw - 2, 7.2, .5, glass);
    box(east.mc.x, 14.4, front + 1.4, jw + 2, 4.8, 6, facade, scene, true); overhead({ minX: j.minX - 1, maxX: j.maxX + 1, minZ: front, maxZ: front + 4.4 }, 12, 16.8);
    box(east.mc.x + 10, 24, front + .6, jw * .5, 12.4, 3, facade, scene, true); box(east.mc.x - 13, 22, front + .2, jw * .4, 8, .5, glass);
    for (let dx = -jw / 2 + 4; dx <= jw / 2 - 4; dx += 7.4) box(east.mc.x + dx, 17.2, front + 3.6, 5, .8, 1.3, leaf);
    box(east.mc.x, 5.4, front + 3.4, jw - 8, .3, 6.4, steel);
    sign('JEM', east.mc.x, 6.8, front + 6.8, 12, 2.2, '#2f4a56');
    sign('JEM', j.maxX + .8, 20, east.mc.z, 14, 2.6, '#2f4a56').rotation.y = Math.PI / 2;
    // In each court: planters and benches along the walls, clear of the ways through and of the middle.
    for (const [i, { c, mc }] of [west, east].entries()) {
      planter(c.minX + 1.2, c.maxZ - 6, 1.4, 7); planter(c.maxX - 1.2, c.maxZ - 6, 1.4, 7); bench(c.minX + 5, c.maxZ - 1); bench(c.maxX - 5, c.maxZ - 1);
      // A kiosk in one corner, a cart and a planter with a seat round it in the others.
      hut(c.minX + 4.4, mc.z + 9.4, 3.4, 3.4, 2.6, white, i ? rust : teal); box(c.maxX - 3, .7, mc.z + 8.6, 2.6, 1.4, 1.4, i ? teal : gold, scene, true); low(c.maxX - 3, mc.z + 8.6, 2.6, 1.4, 1.4);
      cylinder(c.minX + 4, .4, mc.z - 8.4, 1.8, .8, concrete); box(c.minX + 4, 1.2, mc.z - 8.4, 2, .9, 2, leaf); low(c.minX + 4, mc.z - 8.4, 3.4, 3.4, 1.6);
    }
    // The station's plaza between them: trees in round planters, benches, bicycle racks and a kiosk, with the link
    // bridge and the concourse's stair overhead.
    const p = JURONG_STATION_PLAZA, px = (p.minX + p.maxX) / 2;
    for (const z of [-55, -45.5]) { cylinder(px, .4, z, 2, .8, concrete); low(px, z, 3.8, 3.8, .8); kit.plant('yellow-rain-tree', px, z, 9); solid(px, z, .9, .9); treeSpots.push([px, z]); yield; }
    hut(px - 7, -71, 3.4, 3.4, 2.7, white, teal); bench(px + 7, -71, 'z'); rack(px + 8.4, -54, 'z'); rack(px - 8.4, -54, 'z');
    planter(px, -108, 9, 1.4);
  }
  // JCube, across the tracks: a glass box with a blue drum at its corner, where the ice rink is.
  {
    const j = JURONG_JCUBE, jc = centre(j);
    civicBlock(j, 22, mat('#d9e2e6'), blue); cylinder(j.minX + 2, 13, j.maxZ - 2, 8, 26, blue); solid(j.minX + 2, j.maxZ - 2, 14, 14);
    box(jc.x + 6, 5.2, j.maxZ + 2.6, 26, .4, 5.2, steel, scene, true); for (const dx of [-5, 17]) post(jc.x + dx, j.maxZ + 4.6, 5, steel, .25);
    sign('JCUBE', jc.x + 6, 17, j.maxZ + .5, 16, 2.4, '#1f5f8a');
    planter(jc.x + 22, j.maxZ + 3, 8, 1.4); rack(j.maxX + 1.6, jc.z, 'z'); bench(jc.x - 14, j.maxZ + 3.2);
  }
  // The bus interchange: one roof on columns, buses nose to the concourse, queue rails with gaps to board through, a
  // ticket office and a route board.
  {
    const b = JURONG_INTERCHANGE, bc = centre(b);
    box(bc.x, 6.6, bc.z, bc.w + 2, .6, bc.d + 4, white, scene, true); overhead(b, 6.2, 7);
    box(bc.x, 7.3, b.minZ - 2.2, bc.w, 1.2, .5, busGreen);
    for (let x = b.minX + 2; x <= b.maxX - 2; x += 12) { post(x, b.maxZ - 7, 6.3, concrete, .45); post(x, b.maxZ - .6, 6.3, concrete, .45); }
    for (const x of [b.minX + 8, b.minX + 20, b.minX + 44, b.minX + 56]) bus(x, b.minZ + 7);
    for (const x of [b.minX + 8, b.minX + 20, b.minX + 32, b.minX + 44, b.minX + 56]) { box(x, .55, b.maxZ - 5.6, 8, 1.1, .16, steel); low(x, b.maxZ - 5.6, 8, .3, 1.1); }
    hut(b.minX + 3, b.maxZ - 3.2, 5, 4, 3, pale, busGreen); box(b.minX + 5.6, 1.7, b.maxZ - 3.2, .2, 1.4, 2.8, glass);
    box(b.maxX - .4, 1.4, b.maxZ - 3.6, .3, 2.8, 6, panels[3], scene, true); solid(b.maxX - .4, b.maxZ - 3.6, .3, 6);
    sign('JURONG EAST BUS INTERCHANGE', bc.x, 7.3, b.minZ - 2.5, 34, 1.1, '#2f6b3a').rotation.y = Math.PI;
  }
  // IMM: a long warehouse of a mall, banded in grey and glass, with a car park on its roof, a canopy on the side the
  // J-Walk arrives at and loading docks along the south.
  {
    const m = JURONG_IMM, mc = centre(m);
    civicBlock(m, 20, concrete, rust); box(mc.x, 21.6, mc.z, mc.w - 4, 1.4, mc.d - 4, pale);
    for (let x = m.minX + 8; x < m.maxX; x += 14) box(x, 23, mc.z, 3, 2.4, mc.d - 16, concrete);
    box(m.minX - 3, 5.4, m.minZ + 14, 6, .4, 20, rust, scene, true); for (const dz of [5, 23]) post(m.minX - 5.4, m.minZ + dz, 5.2, steel, .25);
    for (let x = m.minX + 9; x < m.maxX - 6; x += 12) { box(x, 1.8, m.maxZ + .15, 5, 3.2, .3, dark); box(x, .6, m.maxZ + 1.6, 6, 1.2, 2.6, concrete, scene, true); low(x, m.maxZ + 1.6, 6, 2.6, 1.2); }
    sign('IMM', m.minX - .5, 15, m.minZ + 14, 12, 3, '#b3261e').rotation.y = -Math.PI / 2;
    sign('IMM OUTLET MALL', mc.x, 16, m.minZ - .5, 26, 2.2, '#b3261e').rotation.y = Math.PI;
    planter(m.minX - 2.4, m.maxZ - 10, 1.4, 8); rack(m.minX - 2.2, m.minZ + 32, 'z');
  }
  // Jurong Town Hall: two long wings that lean out over a podium either side of a court, and a clock tower.
  {
    const t = JURONG_TOWN_HALL, tc = centre(t), tone = mat('#cfcabb');
    wall({ ...t, maxZ: t.minZ + 14 }, 7, tone); wall({ ...t, minZ: t.maxZ - 14 }, 7, tone);
    for (const [z, side] of [[t.minZ + 7, -1], [t.maxZ - 7, 1]] as const) {
      for (let i = 0; i < 4; i++) box(tc.x, 9 + i * 4, z + side * i * 1.1, tc.w + 4 + i * 2, 4, 14, tone, scene, true);
      for (let i = 0; i < 4; i++) box(tc.x, 9.4 + i * 4, z + side * (7.1 + i * 1.1), tc.w, 2, .3, glass);
    }
    box(tc.x, 3.4, tc.z, tc.w - 10, .4, tc.d - 28, pale); for (const dx of [-18, 0, 18]) post(tc.x + dx, tc.z, 3.2, concrete, .5);
    box(t.minX - 5, 29, tc.z, 5, 58, 5, tone, scene, true); solid(t.minX - 5, tc.z, 5, 5); for (const side of [-1, 1]) cylinder(t.minX - 5 + side * 2.6, 52, tc.z, 1.6, .3, white).rotation.z = Math.PI / 2;
    sign('JURONG TOWN HALL', tc.x, 5, t.minZ - .5, 22, 1.4, '#34424a').rotation.y = Math.PI;
    planter(tc.x - 16, t.minZ - 4, 10, 1.4); planter(tc.x + 16, t.minZ - 4, 10, 1.4); bench(tc.x, t.minZ - 4.4); rack(t.maxX + 3, tc.z, 'z');
  }
  // The Science Centre on the east shore: a long hall with a stepped, faceted roof, the Omni-Theatre's drum under a
  // glass dome north of it, and a forecourt of outdoor exhibits between them and the lake.
  {
    const s = JURONG_SCIENCE, sc = centre(s), o = JURONG_OMNI, way = JURONG_SCIENCE_WAY, wz = (way.minZ + way.maxZ) / 2;
    // A way through the hall at the ground, from the lake's side to the road's, under the upper floors.
    wall({ ...s, maxZ: way.minZ }, 14, pale); wall({ ...s, minZ: way.maxZ }, 14, pale);
    box(sc.x, 9.75, wz, sc.w, 8.5, way.maxZ - way.minZ, pale, scene, true); overhead({ ...s, minZ: way.minZ, maxZ: way.maxZ }, 5.5, 14);
    for (const x of [s.minX + 6, s.maxX - 6]) for (const z of [way.minZ + .6, way.maxZ - .6]) { box(x, 1.5, z, 5, 2.2, .3, glass); box(x, 3.4, z, 6, .6, .4, teal); }
    // Exhibits on plinths along the way's walls, clear of its middle.
    for (const [x, z, colour] of [[s.minX + 10, way.minZ + 1.6, gold], [s.maxX - 10, way.minZ + 1.6, rust], [s.minX + 10, way.maxZ - 1.6, blue], [s.maxX - 10, way.maxZ - 1.6, gold]] as const) { box(x, .6, z, 2.4, 1.2, 1.2, stone, scene, true); box(x, 1.7, z, 1, 1, 1, colour); low(x, z, 2.4, 1.2, 2.2); }
    for (let n = 0; n < 4; n++) { const facet = box(sc.x, 15 + n * 2.4, sc.z + n * 2, sc.w - 2 - n * 6, 2.6, sc.d - 4 - n * 9, n % 2 ? steel : pale, scene, true); facet.rotation.y = n * .05; }
    for (let z = s.minZ + 5; z < s.maxZ - 2; z += 8) { if (z > way.minZ - 3 && z < way.maxZ + 3) continue; box(s.minX - .2, 7, z, .5, 10, 5.4, glass); box(s.minX - .6, 12.6, z, 1.2, .8, 6.4, steel); }
    cylinder(o.x, 11, o.z, o.radius, 22, steel);
    footprint(Array.from({ length: 10 }, (_, i) => [o.x + Math.cos(i / 10 * Math.PI * 2) * o.radius, o.z + Math.sin(i / 10 * Math.PI * 2) * o.radius] as const));
    for (let ring = 0; ring < 5; ring++) cylinder(o.x, 22.8 + ring * 1.5, o.z, (o.radius - .6) * Math.cos(ring / 5 * Math.PI / 2.1), 1.6, glass);
    sign('SCIENCE CENTRE', s.minX - .9, 9.6, wz, 22, 2, '#2f4a56').rotation.y = -Math.PI / 2;
    sign('OMNI-THEATRE', o.x, 6.4, o.z - o.radius - .3, 12, 1.3, '#2f4a56').rotation.y = Math.PI;
    // The kinetic garden: a sundial, a great gear, a tilted mirror and an echo dish, things to hide behind at every height.
    cylinder(-4.6, .35, 26, 2.2, .7, stone); low(-4.6, 26, 4.2, 4.2, .7); turned(-4.6, 1.9, 26, .3, 2.6, 3.2, .6, steel, true);
    cylinder(30.6, 1.6, 22.6, 1.8, .7, gold).rotation.z = Math.PI / 2; low(30.6, 22.6, .9, 3.6, 3.2);
    turned(-5, 1.5, 42, 3.4, 3, .3, .5, glass, true); turnedSolid(-5, 42, 3.4, .4, .5);
    cylinder(33, 1.3, 42, 1.5, .4, white).rotation.x = Math.PI / 2 - .3; low(33, 42, 3, .9, 2.7);
    // Behind the hall: the plant yard's chiller, crates and a hedge, between the hall and the south lawn.
    for (const x of [-3, 32]) { box(x, 1.1, 110, 4, 2.2, 2.6, concrete, scene, true); kit.obstacles.push({ minX: x - 2, maxX: x + 2, minZ: 108.7, maxZ: 111.3, minY: 0, maxY: 2.2 }); }
    for (const [x, z] of [[4, 116.4], [24, 116.4]] as const) { box(x, .55, z, 5, 1.1, .7, stone, scene, true); low(x, z, 5, .7, 1.1); }
    for (const [x, z] of [[23, 111.6], [24.6, 110.2], [-9, 113]] as const) { box(x, .6, z, 1.4, 1.2, 1.4, wood, scene, true); low(x, z, 1.4, 1.4, 1.2); }
    planter(14, 16.6, 10, 1.4); planter(26, 106.5, 8, 1.4); bench(-6.6, 62, 'z'); bench(-6.6, 94, 'z'); rack(35.4, 62, 'z'); rack(35.4, 94, 'z');
  }

  // Flats. Jurong's blocks are slabs of the 1980s: a void deck you can walk through under twelve or so floors, an
  // access corridor down one long face, cream walls with a band of blue or terracotta, a stair tower at each end and
  // a water tank on the roof. A lift lobby fills the middle of its foot and, under the longer blocks, a shop fills
  // one end.
  function flats(slab: JurongSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, deck = JURONG_SLAB_FOOT.deck, band = panels[index % panels.length], other = panels[(index + 1) % panels.length];
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(slab, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const foot = (u0: number, u1: number, v0: number, v1: number, maxY?: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(slab, u, v)), maxY);
    const bays = Math.max(2, Math.round((slab.long - 4) / 10));
    for (let i = 0; i <= bays; i++) for (const v of [-deep / 2 + 1.2, deep / 2 - 1.2]) {
      const u = -half + 2 + (slab.long - 4) * i / bays;
      put(u, deck / 2 + .05, v, 1.3, deck - .1, 1.3, concrete); foot(u - .65, u + .65, v - .65, v + .65);
    }
    const height = Math.round(slab.height / STOREY) * STOREY, top = height + deck;
    overhead(boundsOf([[-half, -deep / 2], [half, -deep / 2], [half, deep / 2], [-half, deep / 2]].map(([u, v]) => slabPoint(slab, u, v))), deck, top);
    put(0, height / 2 + deck, 0, slab.long, height, deep, panels[1], true);
    for (let y = deck + STOREY * .7, floor = 0; y < top - 1; y += STOREY, floor++) {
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
    for (const end of [-1, 1]) { put(end * (half + 1.6), (top + 1.2) / 2 + .1, 1.5, 3.2, top + 1, deep - 4, concrete, true); foot(end * (half + 1.6) - 1.6, end * (half + 1.6) + 1.6, -deep / 2 + 3.5, deep / 2 - .5); }
    const [lobbyFrom, lobbyTo] = JURONG_SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, deck / 2 + .05, 0, lobbyTo - lobbyFrom, deck - .3, deep - 4.2, dark); foot(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (slab.long >= 46) {
      const middle = (JURONG_SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - JURONG_SLAB_FOOT.shopFrom;
      put(middle, deck / 2 + .05, 0, length, deck - .3, deep - 1.6, white); foot(JURONG_SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 1.6, side * (deep / 2 - .55), length - 1.6, 2.2, .7, shopGlass); put(middle, 3.05, side * (deep / 2 + .3), length, .2, 1.6, index % 2 ? teal : rust); }
    }
    // The open end of the void deck: a bench, the residents' notice board by the lobby and a rack of bicycles.
    put(-half + 9, .25, -deep / 2 + 2.6, 3.2, .5, .7, wood); foot(-half + 7.4, -half + 10.6, -deep / 2 + 2.25, -deep / 2 + 2.95, .5);
    put(lobbyFrom - 2.4, 1.4, 0, .2, 1.8, 3, teal); foot(lobbyFrom - 2.5, lobbyFrom - 2.3, -1.5, 1.5, 2.3);
    if (slab.long >= 40) { for (let i = 0; i < 4; i++) put(-half + 4 + i * .9, .45, deep / 2 - 2.6, .08, .9, 1.5, steel); foot(-half + 3.6, -half + 7.1, deep / 2 - 3.4, deep / 2 - 1.8, 1); }
    if (index % 7 === 0) { const [sx, sz] = slabPoint(slab, -half + 5, deep / 2 + 2.15); sign(`BLK ${slab.number}`, sx, top - 2, sz, 7, 2.4, '#4d6f8f').rotation.y = yaw; }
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
    const line = planPath(JURONG_STREETS.find(street => street.id === id)!, 2);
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
    if (along === 'x') { box(x, 1.2, z, 8, 2.4, .3, glass); solid(x, z, 8, .3); box(x, 2.6, z - away * 1.1, 8.6, .2, 2.6, teal); box(x, .45, z - away * .8, 6, .1, .5, wood); }
    else { box(x, 1.2, z, .3, 2.4, 8, glass); solid(x, z, .3, 8); box(x - away * 1.1, 2.6, z, 2.6, .2, 8.6, teal); box(x - away * .8, .45, z, .5, .1, 6, wood); }
  }
  JURONG_SLABS.forEach(flats);
  yield;
  JURONG_COURTS.forEach(([x, z], i) => playCourt(x, z, i));
  for (const street of JURONG_STREETS) if (street.id.startsWith('linkway-') || street.id === 'j-walk') linkway(street.id);

  // Bus stops with their backs to the lawn: a stop is set back from the kerb of the road it serves.
  {
    const stop = (id: string, x: number, z: number, side: 1 | -1) => {
      const road = roadLines.find(r => r.id === id)!, line = road.line; let best = { d: Infinity, x, z, tx: 1, tz: 0 };
      for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best.d) best = { d, x: ax + dx * t, z: az + dz * t, tx: dx / l, tz: dz / l }; }
      const alongX = Math.abs(best.tx) > Math.abs(best.tz), reach = road.half + 1.4;
      if (alongX) busStop(Math.round(best.x), Math.round((best.z + side * reach) * 10) / 10, side, 'x'); else busStop(Math.round((best.x + side * reach) * 10) / 10, Math.round(best.z), side, 'z');
    };
    stop('boon-lay-way', -130, -150, 1); stop('boon-lay-way', -40, -160, -1); stop('boon-lay-way', 96, -150, 1); stop('boon-lay-way', 220, -160, -1);
    stop('yuan-ching-road', -220, -36, 1); stop('yuan-ching-road', -240, 70, -1); stop('yuan-ching-road', -216, 160, 1);
    stop('jurong-town-hall-road', 40, -60, -1); stop('jurong-town-hall-road', 62, 74, 1); stop('jurong-town-hall-road', 44, 176, -1);
    stop('jurong-gateway-road', 172, -18, 1); stop('jurong-east-street-21', 170, 122, -1); stop('jurong-east-street-21', 90, 134, 1);
  }

  // Round the lake: a lamp on the side away from the water and, every other time, a bench facing it; a rest shelter
  // or a rack of bicycles now and then.
  {
    const street = JURONG_STREETS.find(s => s.id === 'lake-promenade')!;
    along(planPath(street, 1), 30, 9, (px, pz, nx, nz, yaw, n) => {
      // The lake is on the left of the promenade's line or on its right: `out` is the side away from the water.
      const out = shoreDistance(px + nx * 3, pz + nz * 3) > shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1, reach = street.width / 2 + 1.1;
      const lx = px + nx * reach * out, lz = pz + nz * reach * out, sx = px + nx * (reach + .3) * out + Math.cos(yaw) * 6, sz = pz + nz * (reach + .3) * out - Math.sin(yaw) * 6;
      if (free(lx, lz, 1.2, 0, street.id)) lamp(lx, lz);
      if (n % 2 === 0 && free(sx, sz, 1.6, 0, street.id)) { turned(sx, .25, sz, 3, .5, .7, yaw, wood); turnedSolid(sx, sz, 3, .7, yaw, .5); }
      const rx = px + nx * (reach + 1.6) * out - Math.cos(yaw) * 9, rz = pz + nz * (reach + 1.6) * out + Math.sin(yaw) * 9;
      if (n % 5 === 2 && free(rx, rz, 3.4, 0, street.id)) { for (const du of [-2, 2]) for (const dv of [-1.2, 1.2]) post(rx + du, rz + dv, 2.8, wood, .14); box(rx, 2.95, rz, 5.4, .25, 3.6, greenTile, scene, true); box(rx, .25, rz, 3, .5, .7, wood); low(rx, rz, 3, .7, .5); }
      else if (n % 5 === 4 && free(rx, rz, 3, 0, street.id)) rack(rx, rz, 'x');
    });
    // Along the park connector under the viaduct and the garden walk in the west: lamps and benches.
    for (const id of ['viaduct-walk', 'garden-walk-west', 'south-lawn-walk']) {
      const walk = JURONG_STREETS.find(s => s.id === id)!;
      along(planPath(walk, 2), 28, 12, (px, pz, nx, nz, yaw, n) => {
        const lx = px + nx * (walk.width / 2 + 1), lz = pz + nz * (walk.width / 2 + 1), bx = px - nx * (walk.width / 2 + 1.2), bz = pz - nz * (walk.width / 2 + 1.2);
        if (free(lx, lz, 1.2, 0, id)) lamp(lx, lz);
        if (n % 2 && free(bx, bz, 1.6, 0, id)) { turned(bx, .25, bz, 3, .5, .7, yaw, wood); turnedSolid(bx, bz, 3, .7, yaw, .5); }
      });
    }
  }

  // Trees. The gardens first, each with its own planting: tembusu and fan palms in the Chinese Garden, cycads, tree
  // ferns and young jelutong in the Japanese. Then the lake's shore behind the promenade, the lawns beside the flats
  // and the lawns the plan left bare.
  {
    for (let i = 0; i < JURONG_CHINESE_ISLAND.length; i += 4) { const [x, z] = offsetRing(JURONG_CHINESE_ISLAND, -6.5)[i]; if (i % 8) palm(x, z, 5 + i % 3, i % 3 ? 'footstool' : 'sealing-wax'); else shade(x, z, 10 + i % 4, 'tembusu'); yield; }
    for (const [x, z] of [[-112, -28], [-90, -8], [-106, -34], [-84, 28], [-110, 28], [-72, -8]] as const) shade(x, z, 9, 'jelawai-jaha');
    for (let i = 0; i < JURONG_JAPANESE_ISLAND.length; i += 3) { const [x, z] = offsetRing(JURONG_JAPANESE_ISLAND, -6)[i]; if (i % 2) palm(x, z, 2.4 + i % 3, i % 4 === 1 ? 'cycad' : 'tree-fern'); else shade(x, z, 8 + i % 3, 'jelutong-young'); yield; }
    for (const [x, z] of [[-112, 96], [-84, 92], [-92, 124], [-118, 126]] as const) palm(x, z, 2.6, 'cycad');
    // A garden is thick with plants: a second, closer planting inside each island, and clipped shrubs beside the walks.
    for (const [island, kinds] of [[JURONG_CHINESE_ISLAND, ['tembusu', 'jelawai-jaha', 'yellow-rain-tree']], [JURONG_JAPANESE_ISLAND, ['jelutong-young', 'jelawai-jaha', 'tembusu']]] as const) {
      const box = boundsOf(island);
      for (let gx = box.minX + 5; gx < box.maxX; gx += 9) for (let gz = box.minZ + 5; gz < box.maxZ; gz += 9) {
        const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 5, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 5, n = Math.abs(Math.round(gx + gz));
        if (n % 3 === 0) palm(tx, tz, 3 + n % 3, island === JURONG_CHINESE_ISLAND ? 'footstool' : 'tree-fern'); else shade(tx, tz, 7 + n % 4, kinds[n % 3], false, 6.5);
        yield;
      }
    }
    // Gingers and heliconias in clumps over each island's lawns, off the walks and the courts: they stop nothing.
    for (const island of JURONG_ISLANDS) {
      const box = boundsOf(island);
      for (let gx = box.minX + 3; gx < box.maxX; gx += 6) for (let gz = box.minZ + 3; gz < box.maxZ; gz += 6) {
        const jitter = Math.sin(gx * 7.13 + gz * 3.71) * 9631.77, hx = gx + (jitter - Math.floor(jitter) - .5) * 4, hz = gz + ((jitter * 2.3) - Math.floor(jitter * 2.3) - .5) * 4, n = Math.abs(Math.round(gx * 3 + gz));
        if (!free(hx, hz, .8, 2.6) || treeSpots.some(([tx, tz]) => Math.hypot(tx - hx, tz - hz) < 2.2)) continue;
        kit.plant(n % 3 ? 'heliconia' : 'torch-ginger', hx, hz, 1.5 + n % 3 * .4);
        yield;
      }
    }
    for (const id of ['chinese-spine', 'chinese-west', 'chinese-east', 'japanese-spine', 'japanese-loop']) {
      const walk = JURONG_STREETS.find(s => s.id === id)!;
      along(planPath(walk, 2), 9, 4, (px, pz, nx, nz, yaw, n) => {
        const side = n % 2 ? 1 : -1, hx = px + nx * (walk.width / 2 + 1.5) * side, hz = pz + nz * (walk.width / 2 + 1.5) * side;
        if (!free(hx, hz, 1.2, 0, id) || treeSpots.some(([tx, tz]) => Math.hypot(tx - hx, tz - hz) < 2)) return;
        // A clipped shrub, waist high; every third one is in flower.
        turned(hx, .55, hz, 3.4, 1.1, 1.3, yaw, leaf); if (n % 3 === 0) turned(hx, 1.16, hz, 3, .14, 1, yaw, n % 2 ? rust : gold); turnedSolid(hx, hz, 3.4, 1.3, yaw, 1.1);
      });
    }
    yield;
    const promenadeLine = planPath(JURONG_STREETS.find(s => s.id === 'lake-promenade')!, 1);
    along(promenadeLine, 21, 4, (px, pz, nx, nz, _yaw, k) => { const out = shoreDistance(px + nx * 3, pz + nz * 3) > shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1; shade(px + nx * 7.5 * out, pz + nz * 7.5 * out, 9 + k % 4, k % 3 ? 'tembusu' : 'yellow-rain-tree'); });
    for (const [n, street] of roads.entries()) {
      const line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 2.6;
      along(line, 26, 13, (px, pz, nx, nz, _yaw, k) => { const side = k % 2 ? 1 : -1; shade(px + nx * offset * side, pz + nz * offset * side, 9 + k % 3, n % 2 ? 'yellow-rain-tree' : 'rain-tree'); });
      yield;
    }
    for (const [i, slab] of JURONG_SLABS.entries()) for (const [u, v] of [[-slab.long / 4, -slab.deep / 2 - 7], [slab.long / 4, slab.deep / 2 + 8]] as const) { const [tx, tz] = slabPoint(slab, u, v); shade(tx, tz, 9 + i % 3, i % 3 ? 'rain-tree' : 'tembusu'); }
    for (let gx = -258; gx < 262; gx += 19) for (let gz = -218; gz < 222; gz += 19) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 10, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 10;
      // The grassland round the Lone Tree stays open, as the real one does.
      if (Math.hypot(tx - JURONG_LONE_TREE.x, tz - JURONG_LONE_TREE.z) < 26) continue;
      shade(tx, tz, 9 + Math.abs(gx + gz) % 5, (gx + gz) % 3 ? (gx + gz) % 2 ? 'tembusu' : 'rain-tree' : 'jelutong-young');
      yield;
    }
  }

  const pedestrians = ['#e9e7d8', '#6d90a0', '#c98a4a', '#5f8f7c'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(134 - 4 + index * 2.4, -60, shirt, skin, dark), walker(-17.3, 40 + index * 12, shirt, skin, dark)]);
  const car = kit.car(mat('#7f9aa4'), glass, mat('#d9d4c4'), dark);
  const stamps = stampRings(JURONG_LAKE_STAMPS, orange);
  scene.userData.districtFeatures = ['curved-lake-shore', 'two-garden-islands', 'lake-promenade-loop', 'seven-tier-octagonal-pagoda', 'pagoda-arcade', 'pale-gallery-balustrades', 'thirteen-arch-stone-bridge', 'twin-pagodas', 'stone-boat', 'moon-gate-bonsai-court', 'stone-lanterns', 'raked-gravel-garden', 'koi-pond', 'cove-boardwalk', 'iron-lone-tree', 'play-garden-towers', 'boathouse-and-jetty', 'faceted-science-hall', 'omni-theatre-drum', 'elevated-viaduct', 'station-concourse-under-tracks', 'mall-galleries-round-a-court', 'link-bridge-between-malls', 'bus-interchange-hall', 'town-hall-clock-tower', 'void-deck-columns', 'bent-roads'];
  scene.userData.referenceFeatures = ['chinese-garden-2016-asphalt-path-drain-disc-lamps', 'jem-2025-white-overhang-recessed-glazing-planted-ledge'];

  // Levolution (docs/LEVOLUTION.md): a tree by the pagoda's terrace comes down east across the Chinese Garden's main walk.
  stageTree(kit, 'garden-tree', -109, -37, Math.PI / 2, 12);
  // The event tent on the Science Centre's forecourt comes down (the Science Centre arena); the rest shelter beside
  // the butterfly garden comes down (Lakeside Garden); a rain tree on Westgate's forecourt falls east across the
  // plaza's mouth and the event tent in the station's plaza comes down (the large arena).
  stageCanopy(kit, 'forecourt-tent', 26, 47.5, 8, 5);
  stageCanopy(kit, 'ramble-shelter', -187, -69, 8, 5);
  stageTree(kit, 'forecourt-tree', 112, -45, Math.PI / 2, 12);
  stageCanopy(kit, 'plaza-tent', 134, -66, 8, 5);
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('jurong-lake', [JURONG_LAKE_SPAWN, ...JURONG_LAKE_STAMPS, ...arenaPoints('jurong-lake')]);
  const fits = (x: number, z: number, r: number) => clearOfPassages('jurong-lake', x, z, r) && onLand(x, z) && !keepClear.some(k => within(k, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const species = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, species[t.species], true);
  });
  yield;
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }

  const v = JURONG_VIADUCT, sx = JURONG_EAST_STATION.x, plaza = JURONG_STATION_PLAZA;
  const galleries = ([['westgate', JURONG_WESTGATE], ['jem', JURONG_JEM]] as const).flatMap(([id, m]) => {
    const { c } = mallParts(m), mc = centre(m), cc = centre(c);
    return {
      floors: JURONG_MALL_FLOORS.flatMap(y => [
        { id: `${id}${y}-north`, x: mc.x, z: (m.minZ + c.minZ) / 2, y, width: mc.w, depth: c.minZ - m.minZ, color: '#deddd2' },
        { id: `${id}${y}-south`, x: mc.x, z: (c.maxZ + m.maxZ) / 2, y, width: mc.w, depth: m.maxZ - c.maxZ, color: '#deddd2' },
        { id: `${id}${y}-west`, x: (m.minX + c.minX) / 2, z: cc.z, y, width: c.minX - m.minX, depth: cc.d, color: '#deddd2' },
        { id: `${id}${y}-east`, x: (c.maxX + m.maxX) / 2, z: cc.z, y, width: m.maxX - c.maxX, depth: cc.d, color: '#deddd2' },
      ]),
      connections: [
        { id: `${id}-court-steps`, from: { x: c.maxX - 3, z: cc.z - 5, y: 0 }, to: { x: c.maxX - 3, z: c.minZ, y: JURONG_MALL_FLOORS[0] }, width: 5, stairs: true },
        { id: `${id}-court-flight`, from: { x: cc.x - 9, z: c.minZ, y: JURONG_MALL_FLOORS[0] }, to: { x: cc.x - 9, z: c.maxZ, y: JURONG_MALL_FLOORS[1] }, width: 4, stairs: true },
      ],
      fixtures: JURONG_MALL_FLOORS.flatMap(y => [(m.minX + c.minX) / 2, (c.maxX + m.maxX) / 2].map((x, i) => ({ x, y: y + 1.4, z: cc.z + (i ? 9 : -9), width: 5, height: 2.8, depth: 8, color: '#65808a' }))),
    };
  });
  const world = withVerticalPlaces(withVerticalRoutes(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      koiFish?.update(time);
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = 30 + ((time * 1.1 + index * 13) % 70); person.rotation.y = Math.PI; }
        else { person.position.z = -44 - ((time * 1.2 + index * 9) % 40); person.rotation.y = 0; }
      });
    },
  }), routes), [{
    id: 'jurong-retail-atriums', name: 'Westgate, Jem and the station concourse',
    note: 'Two galleries of shops round an open court in each mall, a link bridge between them over the station\'s plaza, and the station\'s concourse under the tracks with a stair down to Boon Lay Way. Interior layout and levels are authored, not surveyed.',
    floors: [
      ...galleries.flatMap(g => g.floors),
      { id: 'link-bridge', x: sx, z: (LINK.minZ + LINK.maxZ) / 2, y: JURONG_MALL_FLOORS[0], width: plaza.maxX - plaza.minX, depth: LINK.maxZ - LINK.minZ, color: '#d6d3c6' },
      { id: 'station-link', x: sx, z: (plaza.minZ + LINK.minZ) / 2, y: JURONG_MALL_FLOORS[0], width: 6, depth: LINK.minZ - plaza.minZ, color: '#d6d3c6' },
      { id: 'station-concourse', x: sx, z: v.z + 5, y: JURONG_MALL_FLOORS[0], width: plaza.maxX - plaza.minX, depth: 14, color: '#d6d3c6' },
    ],
    connections: [
      ...galleries.flatMap(g => g.connections),
      { id: 'plaza-steps-west', from: { x: plaza.minX + 3.2, z: LINK.minZ - 20, y: 0 }, to: { x: plaza.minX + 3.2, z: LINK.minZ, y: JURONG_MALL_FLOORS[0] }, width: 5, stairs: true },
      { id: 'plaza-steps-east', from: { x: plaza.maxX - 3.2, z: LINK.minZ - 20, y: 0 }, to: { x: plaza.maxX - 3.2, z: LINK.minZ, y: JURONG_MALL_FLOORS[0] }, width: 5, stairs: true },
      { id: 'boon-lay-steps', from: { x: sx, z: v.z - 21, y: 0 }, to: { x: sx, z: v.z - 2, y: JURONG_MALL_FLOORS[0] }, width: 6, stairs: true },
    ],
    fixtures: [...galleries.flatMap(g => g.fixtures), { x: sx - 8, y: JURONG_MALL_FLOORS[0] + 1.2, z: v.z + 6, width: 4, height: 2.4, depth: 3, color: '#2f6b78' }],
  }]);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
