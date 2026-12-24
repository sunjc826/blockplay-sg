import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HARBOURFRONT_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalPlaces } from './vertical-places';
import { buildBoardwalkConnection } from './boardwalk-connection';
import { buildCoastalGround, harbourfrontGroundHeight, HARBOURFRONT_RIDGE_STAIR, HARBOURFRONT_RIDGE_REST, HARBOURFRONT_CONTOUR_PATH, coastalBench, COASTAL_GROUND_SOURCES } from './harbourfront-sentosa-ground';
import { stageCanopy } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { slabPoint } from './yishun-layout';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { cableX, deckRect, harbourfrontWaterRows, insideHarbourfrontWater, offsetRing, shoreDistance, HARBOURFRONT_AREAS, HARBOURFRONT_BANK, HARBOURFRONT_CABLE, HARBOURFRONT_CARIBBEAN, HARBOURFRONT_CENTRE, HARBOURFRONT_CLUBHOUSE, HARBOURFRONT_COURTS, HARBOURFRONT_CRANES, HARBOURFRONT_CRUISE_HALL, HARBOURFRONT_DECKS, HARBOURFRONT_FIELD, HARBOURFRONT_FOOD_CENTRE, HARBOURFRONT_GREEN, HARBOURFRONT_HARBOUR, HARBOURFRONT_INTERCHANGE, HARBOURFRONT_KERBED, HARBOURFRONT_LAND, HARBOURFRONT_LINER, HARBOURFRONT_MALL, HARBOURFRONT_MALL_FLOORS, HARBOURFRONT_MALL_RING, HARBOURFRONT_MALL_ROOF, HARBOURFRONT_MARITIME_SQUARE, HARBOURFRONT_MONORAIL, HARBOURFRONT_MOSQUE, HARBOURFRONT_MRT, HARBOURFRONT_REFLECTIONS, HARBOURFRONT_SHIP, HARBOURFRONT_SHORE, HARBOURFRONT_SLABS, HARBOURFRONT_SLAB_FOOT, HARBOURFRONT_ST_JAMES, HARBOURFRONT_STREETS, HARBOURFRONT_STREET_LAND, HARBOURFRONT_TERMINAL_OFFICE, HARBOURFRONT_TOWERS, HARBOURFRONT_VIADUCT, HARBOURFRONT_WAREHOUSES, HARBOURFRONT_WHARF, type HarbourfrontSlab, type Rect } from './harbourfront-layout';
export { HARBOURFRONT_KERBED, HARBOURFRONT_MAP_ROADS } from './harbourfront-layout';

// On VivoCity's promenade, looking south over the harbour at Sentosa, with the boardwalk setting off on the left.
export const HARBOURFRONT_SPAWN = { x: 86, z: 121, yaw: Math.PI };
export const HARBOURFRONT_BOUNDS = { minX: -255, maxX: 255, minZ: -215, maxZ: 215,
  groundHeight: (x: number, z: number) => harbourfrontGroundHeight(x, z) + HARBOURFRONT_KERBED.height(x, z) };
export { HARBOURFRONT_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed HarbourFront, rebuilt in December 2026 from the `harbour` level plan
 * (src/plans/harbourfront-harbour.ts). North is -z. Telok Blangah Road bends across the middle with the West Coast
 * Highway on its viaduct beside it. South of it the harbour has one shore: Keppel Bay's marina under the Reflections
 * towers, the HarbourFront towers with the cable car's station, HarbourFront Centre and the cruise centre on a straight
 * quay with a liner alongside, VivoCity round its court with the Sky Park and the Sentosa Express on its roof, the
 * Sentosa Boardwalk out over the water, St James Power Station and Keppel wharf. North of it are Mount Faber's
 * shoulder (harbourfront-sentosa-ground.ts, unchanged), the Telok Blangah flats, Seah Im Food Centre, the bus
 * interchange, Keppel Distripark and the Bukit Purmei flats. The ground is data in harbourfront-layout.ts. VivoCity's
 * white waterfront balcony rails and the colonnade and pergola over its restaurant frontage are the reviewed features.
 * Everything else is drawn from general knowledge (docs/HARBOURFRONT.md).
 */
export function buildHarbourfrontScene() { return takeAllSteps(buildHarbourfrontSteps()); }
/** The district's building, able to stop between its sections (district-standby.ts). */
export function* buildHarbourfrontSteps() {
  const kit = createSceneKit({ look: 'coast',
    background: '#c4d8e3', fogNear: 300, fogFar: 900,
    sun: { x: 130, y: 210, z: 140 }, shadow: { extent: 265, far: 680 },
    hemisphere: { sky: '#f2f9fc', ground: '#74776a', intensity: 1.86 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#eae8da'), pale = mat('#e5dfd1'), stone = mat('#b5b4ab'), concrete = mat('#adaca2'), dark = mat('#36434a');
  const sea = kit.water('#3f7e95'), shallow = kit.water('#589cae');
  const wood = mat('#7b6148'), plank = mat('#9c7c57'), leaf = mat('#4e7444'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const teal = mat('#2f6b78'), rust = mat('#a8563a'), navy = mat('#2b4a6b'), safety = mat('#d8a02a'), gold = mat('#c59a34', .42, .55);
  const glass = mat('#6f95a6', .22, .32), steel = roundMetalBars(mat('#b2babd', .28, .58)), busRed = mat('#b8342c'), cladding = mat('#8fa3ab'), deckWhite = mat('#f0ece0');
  const hull = mat('#20404f'), funnel = mat('#b8453a'), craneOrange = mat('#c8843a'), brick = mat('#9a5a44'), greenTile = mat('#3f6b4c'), cream = mat('#e9dcb4'), purple = mat('#7b2b8f');
  const container = ['#a8563a', '#2f6b78', '#4f7a45', '#9a9a8c', '#b08a3a'].map(color => mat(color));
  yield;
  // The flats' bands: cream walls with a blue or a terracotta band, block by block.
  const panels = ['#c9a48f', '#e8e2d2', '#7f95a8', '#e8e2d2', '#b0694a'].map(color => mat(color));
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['kopitiam', 'provisionShop', 'clinic', 'salon', 'tuition', 'bakery'];

  // Ground. The district is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways
  // a kerb down, with kerbs, verges, footways and road paint. Every square and walk of the plan is laid flat on the
  // grass and, like the grass, stops at the kerb (harbourfront-layout.ts). Flat layers a few centimetres apart flicker
  // from across the district, so each is also pulled towards the camera. Mount Faber's shoulder lies clear of the roads.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, HARBOURFRONT_KERBED, {
    key: 'harbourfront', land: HARBOURFRONT_STREET_LAND, tarmac: mat('#565d61', .9), water: insideHarbourfrontWater,
    within: (x, z) => Math.abs(x) < 253 && Math.abs(z) < 213,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const turf = layer('#9db476', 1), square = layer('#c6bfae', 2), pavement = layer('#bdbcae', 3), lane = layer('#d8cfb6', 4), rubber = layer('#b06a4a', 4), tarmac = layer('#575d61', 5), timber = layer('#a98a62', 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  const centre = (r: Rect) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, d: r.maxZ - r.minZ });
  yield;
  // The land is one sheet, with the harbour left out of its south side.
  {
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(shapeOf(HARBOURFRONT_LAND)).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#7b9560'));
    // Its outline, with the water and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  yield;
  // The harbour: banks that fall from the top of the shore to the water, a flat bed under it and the water itself, out
  // past the horizon to the south. With a bed of its own the harbour is water over a basin the district carved
  // (water-beds), so none is generated for it; the pool on VivoCity's roof is a different water, and gets the
  // generated bed. Nobody goes down the bank: a rail, a quay wall or rocks line its top, and the water is collision
  // from shore to shore except under the boardwalk, the ferry jetty and the marina's pontoon.
  const SHORE = HARBOURFRONT_SHORE.length;
  {
    const b = HARBOURFRONT_BANK, positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const tones = ['#86a25c', '#8f8a72', '#77786a'].map(color => new THREE.Color(color));
    const rings = [HARBOURFRONT_HARBOUR, offsetRing(HARBOURFRONT_HARBOUR, -(b.run - .6)), offsetRing(HARBOURFRONT_HARBOUR, -(b.run + 2.4))], heights = [-.02, b.surface + .1, b.bed];
    for (let i = 0; i < SHORE; i++) rings.forEach((ring, k) => { positions.push(ring[i][0], heights[k], ring[i][1]); colors.push(tones[k].r, tones[k].g, tones[k].b); });
    for (let i = 0; i + 1 < SHORE; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, c = (i + 1) * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
    const banks = geo(new THREE.BufferGeometry()); banks.setIndex(indices);
    banks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); banks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); banks.computeVertexNormals();
    const earth = mat('#ffffff', .96); earth.vertexColors = true; earth.side = THREE.DoubleSide;
    const slopes = new THREE.Mesh(banks, earth); slopes.name = 'harbourfront-harbour-banks'; slopes.receiveShadow = true; scene.add(slopes);
    // Beyond the district's south edge the sheet runs on under the land's edge, so no gap shows between them.
    const sheetOf = (inset: number, y: number) => {
      const ring = [...offsetRing(HARBOURFRONT_HARBOUR, -inset).slice(0, SHORE), ...HARBOURFRONT_HARBOUR.slice(SHORE).map(([x, z]) => [x, z < 300 ? z - 4 : z] as const)];
      return geo(new THREE.ShapeGeometry(shapeOf(ring)).rotateX(-Math.PI / 2).translate(0, y, 0));
    };
    const floor = new THREE.Mesh(sheetOf(b.run + 2, b.bed - .02), mat('#6f7462', .96)); floor.name = 'harbourfront-harbour-bed'; scene.add(floor);
    const sheet = new THREE.Mesh(sheetOf(b.run - 1.2, b.surface), sea); sheet.name = 'harbourfront-harbour-water'; sheet.receiveShadow = true; sheet.userData.rainContact = 'water'; scene.add(sheet);
  }
  for (const row of harbourfrontWaterRows()) kit.obstacles.push({ ...row, maxY: .2 });

  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number) {
    const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  const roads = HARBOURFRONT_STREETS.filter(street => street.kind === 'road');
  for (const lawn of [HARBOURFRONT_FIELD, HARBOURFRONT_GREEN]) flat(rectOutline(lawn), turf, .002);
  for (const area of HARBOURFRONT_AREAS) flat(planOutline(area), square, .004);
  for (const [x, z] of HARBOURFRONT_COURTS) flat([[x - 9, z - 7], [x + 9, z - 7], [x + 9, z + 7], [x - 9, z + 7]], rubber, .014);
  yield;
  // Under every block the void deck is paved, with an apron a metre wide round it.
  for (const block of HARBOURFRONT_SLABS) flat(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => slabPoint(block, a * (block.long / 2 + 1), b * (block.deep / 2 + (b > 0 ? 2.4 : 1)))), pavement, .006);
  for (const street of HARBOURFRONT_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), lane, .012);
  yield;
  // The bus bays and the distripark's loading apron are tarmac; the playground on the promenade is rubber.
  flat(rectOutline({ ...HARBOURFRONT_INTERCHANGE, minZ: HARBOURFRONT_INTERCHANGE.minZ - 3, maxZ: HARBOURFRONT_INTERCHANGE.maxZ - 9 }), tarmac, .016);
  flat(rectOutline({ minX: 138, maxX: 252, minZ: -62, maxZ: -46 }), tarmac, .016);
  flat(rectOutline({ minX: 2, maxX: 18, minZ: 117, maxZ: 129 }), rubber, .014);
  yield;
  // The boardwalk's landing on the promenade is timber.
  flat(rectOutline({ minX: 100, maxX: 118, minZ: 118, maxZ: 131 }), timber, .016);
  for (const [i, [material, parts]] of [...pieces].entries()) {
    const mesh = new THREE.Mesh(geo(yield* streets.offRoadSteps(`layer-${i}`, mergeGeometries(parts, false)!)), material);
    // Draped paving: ground cover keeps grass off exactly where it lies and leaves its height alone.
    mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
    ownRaycasts.push(lazyRaycast(mesh));
    yield 'paving';
  }

  /** A box turned on the spot. */
  const turned = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, material: THREE.Material, shadow = false) => { const mesh = box(x, y, z, w, h, d, material, scene, shadow); mesh.rotation.y = yaw; return mesh; };
  yield;
  /** A convex outline that stops a walker, up to `maxY` when it is given. */
  const footprint = (corners: readonly PlanPoint[], maxY?: number) => {
    const points = corners.map(([x, z]) => ({ x, z }));
    kit.obstacles.push({ minX: Math.min(...points.map(q => q.x)), maxX: Math.max(...points.map(q => q.x)), minZ: Math.min(...points.map(q => q.z)), maxZ: Math.max(...points.map(q => q.z)), footprint: points, ...(maxY === undefined ? {} : { minY: 0, maxY }) });
  };
  yield;
  /** A turned box that stops a walker: `maxY` makes it low cover. */
  const turnedSolid = (x: number, z: number, w: number, d: number, yaw: number, maxY?: number) => footprint(([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as const).map(([u, v]) => [x + Math.cos(-yaw) * u - Math.sin(-yaw) * v, z + Math.sin(-yaw) * u + Math.cos(-yaw) * v] as const), maxY);
  yield;
  /** Something low to crouch behind: `h` metres tall, and a shot goes over it. */
  const low = (x: number, z: number, w: number, d: number, h: number, base = 0) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: base, maxY: base + h });
  yield;
  /** Upper floors over open ground: they stop a flight and a climb, not a walk. */
  const overhead = (r: Rect, minY: number, maxY: number) => (scene.userData.traversalObstacles ??= []).push({ ...r, minY, maxY });
  yield;
  /** A wall or a block by its rectangle, standing on the ground. */
  const wall = (r: Rect, h: number, material: THREE.Material, shadow = true) => { const c = centre(r); box(c.x, h / 2, c.z, c.w, h, c.d, material, scene, shadow); solid(c.x, c.z, c.w, c.d); };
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
  /** A stone seat wall, waist high. */
  const seatWall = (x: number, z: number, length: number, along: 'x' | 'z' = 'x', h = 1.1) => { const [w, d] = along === 'x' ? [length, .7] : [.7, length]; box(x, h / 2, z, w, h, d, stone, scene, true); low(x, z, w, d, h); };
  yield;
  /** A rack of bicycles: hoops with a few frames leaning in them, hip high. */
  const rack = (x: number, z: number, along: 'x' | 'z' = 'x') => {
    for (let i = -2; i <= 2; i++) { const [px, pz] = along === 'x' ? [x + i * .9, z] : [x, z + i * .9]; box(px, .45, pz, along === 'x' ? .08 : 1.5, .9, along === 'x' ? 1.5 : .08, steel); if (i % 2) box(px + (along === 'x' ? .2 : 0), .55, pz + (along === 'x' ? 0 : .2), along === 'x' ? .12 : 1.6, .6, along === 'x' ? 1.6 : .12, i > 0 ? rust : teal); }
    low(x, z, along === 'x' ? 4.4 : 1.6, along === 'x' ? 1.6 : 4.4, 1);
  };
  yield;
  /** A small building you cannot enter: a kiosk, a booth. It stops nothing above its roof. */
  const hut = (x: number, z: number, w: number, d: number, h: number, wallMat: THREE.Material, roof: THREE.Material) => { box(x, h / 2, z, w, h, d, wallMat, scene, true); box(x, h + .15, z, w + .8, .3, d + .8, roof); kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: 0, maxY: h + .3 }); };
  yield;
  /** A lamp on a tall post. */
  const lamp = (x: number, z: number) => { cylinder(x, 3.2, z, .16, 6.4, dark); box(x, 6.2, z, .8, .3, .8, pale); solid(x, z, .5, .5); };
  yield;
  /** A stone table with four stools, as under a void deck or in a hawker centre: waist high. */
  const table = (x: number, z: number) => { cylinder(x, .4, z, .8, .8, stone); low(x, z, 1.7, 1.7, .8); };
  yield;
  /** A café table under an umbrella. */
  const cafeTable = (x: number, z: number, shade: THREE.Material) => { cylinder(x, .38, z, .6, .76, white); low(x, z, 1.3, 1.3, .8); cylinder(x, 1.7, z, .05, 1.86, steel); box(x, 2.66, z, 2.4, .12, 2.4, shade); };
  yield;
  /** A bollard to tie a ship up to: knee high. */
  const bollard = (x: number, z: number) => { cylinder(x, .35, z, .32, .7, dark); cylinder(x, .72, z, .42, .12, dark); low(x, z, .8, .8, .75); };
  yield;
  /** A vehicle standing still: a bus, a lorry, a taxi. */
  const vehicle = (x: number, z: number, w: number, d: number, h: number, body: THREE.Material) => { box(x, h / 2 + .3, z, w, h, d, body, scene, true); box(x, h * .62 + .3, z, w + .08, h * .3, d + .08, dark); box(x, .25, z, w - .2, .5, d * .8, dark); solid(x, z, w, d); };
  yield;
  /** A shipping container, or a stack of them: `along` is the axis its length lies on. */
  const boxes = (x: number, z: number, along: 'x' | 'z', high: number, seed: number, base = 0) => {
    const [w, d] = along === 'x' ? [12, 2.5] : [2.5, 12];
    for (let n = 0; n < high; n++) box(x, base + 1.3 + n * 2.6, z, w, 2.55, d, container[(seed + n * 2) % container.length], scene, true);
    if (!base) solid(x, z, w + .1, d + .1);
  };
  yield;
  /** A pitched roof of two planes over a rectangle, with its ridge along x or z. */
  const pitched = (r: Rect, eaves: number, rise: number, ridge: 'x' | 'z', roofMat: THREE.Material, over = 1.5) => {
    const c = centre(r), half = (ridge === 'x' ? c.d : c.w) / 2 + over, slope = Math.atan2(rise, half), run = Math.hypot(half, rise);
    for (const side of [-1, 1]) {
      const plane = ridge === 'x' ? box(c.x, eaves + rise / 2, c.z + side * half / 2, c.w + over * 2, .35, run, roofMat, scene, true) : box(c.x + side * half / 2, eaves + rise / 2, c.z, run, .35, c.d + over * 2, roofMat, scene, true);
      if (ridge === 'x') plane.rotation.x = side * slope; else plane.rotation.z = -side * slope;
    }
    if (ridge === 'x') box(c.x, eaves + rise + .2, c.z, c.w + over * 2, .5, 1.2, roofMat); else box(c.x, eaves + rise + .2, c.z, 1.2, .5, c.d + over * 2, roofMat);
  };
  yield;
  /** An open shelter: posts at the corners of a rectangle under a pitched roof, with a seat inside. */
  const shelter = (r: Rect, h: number, postMat: THREE.Material, roofMat: THREE.Material, ridge: 'x' | 'z' = 'x') => {
    const c = centre(r);
    for (const x of [r.minX + .4, r.maxX - .4]) for (const z of [r.minZ + .4, r.maxZ - .4]) post(x, z, h, postMat, .2);
    pitched(r, h, Math.min(c.w, c.d) * .28, ridge, roofMat, 1);
    if (ridge === 'x') bench(c.x, c.z); else bench(c.x, c.z, 'z');
  };
  yield;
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
  yield;
  /** Calls `visit` every `gap` metres along a line, with the point, the unit normal and the heading there. */
  const along = (line: readonly PlanPoint[], gap: number, start: number, visit: (x: number, z: number, nx: number, nz: number, yaw: number, n: number) => void) => {
    let travelled = start, n = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
      for (; travelled < length; travelled += gap, n++) visit(ax + (bx - ax) * travelled / length, az + (bz - az) * travelled / length, -(bz - az) / length, (bx - ax) / length, Math.atan2(-(bz - az), bx - ax), n);
      travelled -= length;
    }
  };
  yield;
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
  yield;
  /** Mount Faber's shoulder, where the ground is not flat: nothing of the flat town is stood or planted on it. */
  const RIDGE: Rect = { minX: -224, maxX: -150, minZ: -144, maxZ: -30 };
  yield;
  // Hardpoint rings and the strips of ground where the arenas' teams start (district-team-arenas.ts).
  const CLEAR_FOR_MATCHES: readonly Rect[] = [
    // Keppel wharf's arena: the two strips where its teams start, inside the gate and at the yard's south end.
    { minX: 186, maxX: 244, minZ: 126, maxZ: 131 }, { minX: 194, maxX: 244, minZ: 208, maxZ: 214 },
    // The cruise centre's arena: the two strips where its teams start, west of the forecourt and under the drop-off.
    { minX: -106, maxX: -100, minZ: 63, maxZ: 130 }, { minX: -30, maxX: -24, minZ: 63, maxZ: 130 },
    // The large arena: the mall's forecourt on Telok Blangah Road, and the lane across the promenade.
    { minX: 4, maxX: 104, minZ: -2.5, maxZ: 3.2 }, { minX: 4, maxX: 100, minZ: 110.4, maxZ: 113 },
    ...([[180, 170], [213.5, 170], [234.5, 170], [-65, 72], [-64, 98], [-65, 126], [1, 56], [56, 56], [114, 56]] as const).map(([x, z]) => around(x, z, 6)),
  ];
  yield;
  /** Ground a tree must keep off: the paved squares, the lawns that stay open, the gateways and where a player arrives. */
  const keepClear: readonly Rect[] = [...HARBOURFRONT_AREAS.map(area => boundsOf(area.outline)), HARBOURFRONT_FIELD, RIDGE,
    around(-230, -20, 7), around(-218, -20, 5), around(109, 210, 7), around(HARBOURFRONT_SPAWN.x, HARBOURFRONT_SPAWN.z, 6), ...CLEAR_FOR_MATCHES,
    ...HARBOURFRONT_DECKS.map(b => { const r = deckRect(b); return { ...r, minX: r.minX - 2.5, maxX: r.maxX + 2.5, minZ: r.minZ - 7, maxZ: r.maxZ + 7 }; })];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS['harbourfront'].flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const treeSpots: PlanPoint[] = [];
  const walkLines = HARBOURFRONT_STREETS.filter(street => street.kind === 'walk').map(street => ({ id: street.id, half: street.width / 2, line: planPath(street, 3) }));
  const offWalks = (x: number, z: number, r: number, own?: string) => !walkLines.some(({ id, half, line }) => id !== own && lineDistance(line, x, z) < (own ? half + 1.6 : r));
  const onLand = (x: number, z: number, shore = 2.6) => Math.abs(x) < 250 && Math.abs(z) < 210 && !insideHarbourfrontWater(x, z) && shoreDistance(x, z) > shore;
  yield;
  /** Open sky kept over the gateway lawn and a lawn on Telok Blangah green: nothing tall stands there, so that a
   * parachute has a clear column down (paratrooper-districts.test.ts) and a helicopter can be parked and lift off
   * (range-field.ts). */
  const OPEN_SKY = [{ x: 198, z: 30, r: 40 }, { x: -182, z: 30, r: 13 }] as const;
  yield;
  /** Whether something may stand here: on land, off every road, walk, stamp, anchor and arrival, and clear of what is built. */
  const free = (x: number, z: number, room = 1.5, walk = 3.2, own?: string) => onLand(x, z) && kerbDistance(x, z) > 1.5 && !OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r)
    && !keepClear.some(r => within(r, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room)
    && !HARBOURFRONT_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) && !nearAnchor(x, z) && offWalks(x, z, walk, own);
  type Tree = 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelutong-young' | 'jelawai-jaha';
  yield;
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. Refused where it would stand
   * on a road, a walk, a bank, against a building, on a stamp or within reach of another tree. */
  const shade = (x: number, z: number, height: number, species: Tree = 'rain-tree', force = false, apart = 9) => {
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if (OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 8)) return false;
    if (!force && (!free(x, z, 2.5) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < apart))) return false;
    kit.plant(species, x, z, height); solid(x, z, .9, .9); treeSpots.push([x, z]); return true;
  };
  yield;
  /** A palm: its trunk stops a round. */
  const palm = (x: number, z: number, height: number, species: 'royal' | 'sealing-wax' | 'footstool' | 'cycad' | 'tree-fern' | 'coconut' | 'nibong' = 'coconut', force = false) => {
    if (!force && (!free(x, z, 1.6, 2.4) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 5))) return false;
    kit.palm(species, x, z, height); solid(x, z, .6, .6); treeSpots.push([x, z]); return true;
  };

  // The shore. Along the marina, the cruise quay and VivoCity's promenade the top of the bank is a stone kerb under a
  // steel rail; in the cove by St James it is a line of rocks; down the wharf's west face it is the quay's concrete
  // coping with fenders hung off it. All of it stops a walker, and opens only where a deck sets off.
  {
    const positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const grey = new THREE.Color('#8d8b82'), wetRock = new THREE.Color('#6f7069');
    const decks = HARBOURFRONT_DECKS.map(b => { const r = deckRect(b); return { ...r, minX: r.minX - .6, maxX: r.maxX + .6, minZ: r.minZ - 1.5, maxZ: r.maxZ + 1.5 }; });
    const open = (x: number, z: number) => decks.some(r => within(r, x, z));
    const kind = (x: number) => x > 155.5 ? 'quay' : x > 119 ? 'rocks' : 'rail';
    const outline = HARBOURFRONT_HARBOUR, rings = [offsetRing(outline, -1.1), offsetRing(outline, -.2), offsetRing(outline, .9)];
    for (let i = 0; i < SHORE; i++) {
      const [x] = outline[i], crest = .42 + .2 * Math.sin(x * 1.7 + i) * Math.cos(x * .61);
      rings.forEach((ring, k) => { positions.push(ring[i][0], [-.5, crest, -.02][k], ring[i][1]); const tone = (k ? grey : wetRock).clone().multiplyScalar(.9 + .1 * Math.sin(x * 2.3 + k)); colors.push(tone.r, tone.g, tone.b); });
    }
    for (let i = 0; i + 1 < SHORE; i++) {
      const [ax, az] = outline[i], [bx, bz] = outline[i + 1], mx = (ax + bx) / 2, mz = (az + bz) / 2, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      if (mz > 217 || open(mx, mz)) continue;
      const edge = kind(mx);
      if (edge === 'rail') {
        turned(mx, .25, mz, length + .2, .5, .6, yaw, stone); turned(mx, 1.1, mz, length + .2, .08, .08, yaw, steel); turned(mx, .75, mz, length + .2, .06, .06, yaw, steel); turned(ax, .8, az, .1, .7, .1, yaw, steel);
        turnedSolid(mx, mz, length + .2, .6, yaw, 1.15);
      } else if (edge === 'quay') {
        turned(mx, .5, mz, length + .2, 1, .9, yaw, concrete, true); turned(mx, 1.02, mz, length + .2, .05, .3, yaw, safety);
        if (i % 2) box(mx - .9, -.2, mz, .6, 1.4, 2.2, dark);
        turnedSolid(mx, mz, length + .2, .9, yaw, 1.05);
      } else {
        for (let k = 0; k < 2; k++) { const a = i * 3 + k, c = (i + 1) * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
        turnedSolid(mx, mz, length + .2, 1.8, yaw, .8);
      }
    }
    const rocks = geo(new THREE.BufferGeometry()); rocks.setIndex(indices);
    rocks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); rocks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); rocks.computeVertexNormals();
    const rock = mat('#ffffff', .95); rock.vertexColors = true; rock.flatShading = true; rock.side = THREE.DoubleSide;
    const bund = new THREE.Mesh(rocks, rock); bund.name = 'harbourfront-shore-rocks'; bund.castShadow = bund.receiveShadow = true; scene.add(bund);
  }

  // The decks. Each is a slab on piles; the gap it leaves in the water's collision is exactly the deck
  // (harbourfront-layout.ts).
  const piles = (x: number, from: number, to: number, half: number, material: THREE.Material, gap = 8) => {
    for (let z = from; z < to; z += gap) if (insideHarbourfrontWater(x, z)) for (const side of [-1, 1]) box(x + side * half, (HARBOURFRONT_BANK.bed - .4) / 2, z, .7, -HARBOURFRONT_BANK.bed + .1, .7, material);
  };
  {
    // The Sentosa Boardwalk: timber from VivoCity's promenade out over the harbour, a rail down each side, planters
    // and two shelter pods off its middle so the crossing has something to break behind without narrowing the lane,
    // and lamps. South of z 193 the shared crossing takes over (boardwalk-connection.ts).
    const b = HARBOURFRONT_DECKS[0], x = b.at, from = b.from, to = 193, mid = (from + to) / 2, length = to - from;
    box(x, -.22, mid, b.width + .3, .5, length, plank, scene, true);
    for (let z = from + 2; z < to; z += 4) box(x, .04, z, b.width - .4, .03, 1.8, wood);
    piles(x, 140, 250, 5.6, wood);
    for (const side of [-1, 1]) {
      const rx = x + side * 6.8, railFrom = 137, railMid = (railFrom + to) / 2, railLength = to - railFrom;
      box(rx, 1.05, railMid, .12, .12, railLength, wood); box(rx, .55, railMid, .08, .08, railLength, wood);
      for (let z = railFrom; z <= to; z += 4) box(rx, .55, z, .16, 1.1, .16, wood);
      low(rx, railMid, .24, railLength, 1.15);
      // Where the shared crossing's narrower rails begin, a short return closes the corner.
      box(x + side * 6.05, .85, to, 1.6, 1.6, .16, steel); low(x + side * 6.05, to, 1.6, .24, 1.7);
    }
    for (const [i, z] of [146, 154, 162, 172, 180, 188].entries()) {
      const px = x + (i % 2 ? 4.2 : -4.2);
      if (i === 1 || i === 4) {
        box(px, 1.25, z, 2.6, 2.5, 4.4, plank, scene, true); solid(px, z, 2.8, 4.6);
        box(px + (i % 2 ? -1.6 : 1.6), 2.7, z, 3.4, .22, 4.8, steel);
      } else { box(px, .75, z, 2.8, 1.4, 4.2, plank, scene, true); box(px, 1.6, z, 2.2, .5, 3.6, leaf); low(px, z, 2.8, 4.2, 1.8); }
    }
    for (const z of [142, 166, 184]) lamp(x + (z % 4 ? 6 : -6), z);
    for (const dx of [-7.6, 7.6]) post(x + dx, 131, 5.2, steel, .22);
    box(x, 5, 131, 16, .3, .5, steel);
    sign('SENTOSA BOARDWALK', x, 4.2, 131, 14, 1.4, '#2f6b78');
    buildBoardwalkConnection(kit, 'harbourfront', { sea: false });

    // The ferry terminal's jetty: a concrete deck with steel rails, bollards, lamps and a shelter at its end, and the
    // Batam ferry lying along its west side.
    const j = HARBOURFRONT_DECKS[1], jm = (j.from + j.to) / 2, jl = j.to - j.from;
    box(j.at, -.22, jm, j.width + .3, .5, jl, concrete, scene, true); piles(j.at, 138, j.to, j.width / 2 - .6, concrete, 6);
    for (const side of [-1, 1]) {
      const rx = j.at + side * j.width / 2, railFrom = 137, railLength = j.to - railFrom;
      // The west rail has a gap where the ferry's gangway lands.
      for (const [a, c] of side < 0 ? [[railFrom, 150], [156, j.to]] : [[railFrom, j.to]]) { box(rx, 1.05, (a + c) / 2, .1, .1, c - a, steel); box(rx, .55, (a + c) / 2, .06, .06, c - a, steel); low(rx, (a + c) / 2, .2, c - a, 1.1); for (let z = a; z <= c; z += 3) box(rx, .55, z, .14, 1.1, .14, steel); }
      void railLength;
    }
    box(j.at, 1.05, j.to, j.width, .1, .1, steel); box(j.at, .55, j.to, j.width, .06, .06, steel); low(j.at, j.to, j.width, .2, 1.1);
    // The gangway's gap in the west rail is closed by the ferry's own side.
    low(j.at - j.width / 2 - .3, 153, .4, 6, 1.4);
    shelter({ minX: j.at - 3, maxX: j.at + 3, minZ: j.to - 7, maxZ: j.to - 1.6 }, 3, steel, teal);
    for (const z of [142, 158]) { bollard(j.at + 3, z); }
    lamp(j.at + 3.2, 150);
    {
      // The ferry: a white catamaran with a blue band, a cabin with a row of windows and a wheelhouse.
      const fx = j.at - j.width / 2 - 4.6, fz = 153;
      box(fx, .4, fz, 8, 2.6, 28, white, scene, true); box(fx, .2, fz, 8.1, .6, 28.1, navy); box(fx, 2.9, fz - 1, 7, 2.4, 20, white, scene, true); box(fx, 3.1, fz - 1, 7.1, 1, 18, glass);
      box(fx, 5, fz + 7, 5, 1.8, 5, white, scene, true); box(fx, 5.2, fz + 9.55, 4.4, 1, .1, glass); cylinder(fx, 6.8, fz + 5, .08, 2.4, steel);
      kit.obstacles.push({ minX: fx - 4, maxX: fx + 4, minZ: fz - 14, maxZ: fz + 14, minY: 0, maxY: 6 });
    }

    // Keppel Bay's marina: a timber pontoon down the middle from the head of the bay, mooring posts along it and
    // yachts lying either side.
    const p = HARBOURFRONT_DECKS[2], pm = (p.from + p.to) / 2, pl = p.to - p.from;
    box(p.at, -.22, pm, p.width + .2, .5, pl, plank, scene, true); piles(p.at, 104, p.to, p.width / 2 - .4, wood, 10);
    for (const [i, z] of [106, 118, 130, 142].entries()) for (const side of [-1, 1]) {
      const long = 9 + (i + (side > 0 ? 1 : 0)) % 3 * 2, yx = p.at + side * (p.width / 2 + 2.4), yz = z + side * 2;
      box(yx, .35, yz, 3.6, 1.5, long, white, scene, true); box(yx, .2, yz, 3.7, .3, long + .1, (i + (side > 0 ? 1 : 0)) % 2 ? navy : teal); box(yx, 1.6, yz + .8, 2.6, 1, long * .45, white); box(yx, 1.7, yz + .8, 2.7, .5, long * .4, glass);
      cylinder(yx, 7.12, yz - 1, .07, 10, steel); box(yx, 2.7, yz + 1.4, .08, .08, long * .5, steel);
      low(yx, yz, 3.6, long, 1.4);
      cylinder(p.at + side * (p.width / 2 - .25), .5, z - 5, .12, 1.4, dark);
    }
    cylinder(p.at, .6, p.to - .4, .16, 1.6, dark); low(p.at, p.to - .3, p.width, .3, 1.1); box(p.at, 1.05, p.to - .3, p.width, .1, .1, steel);
  }

  // Mount Faber's shoulder (harbourfront-sentosa-ground.ts). The stair up from under the highway, the level lookout at
  // its head with a rail either side, timber seats, and the hill's own forest: tembusu, jelutong and jelawai growing
  // from the slope. The cable car passes overhead on its way to the peak.
  {
    const x = -185, z = -85;
    // The terrain grid is cut at the stair strip, so the treads own its finish.
    for (let i = 1; i < HARBOURFRONT_RIDGE_STAIR.length; i++) {
      const a = HARBOURFRONT_RIDGE_STAIR[i - 1], b = HARBOURFRONT_RIDGE_STAIR[i];
      if (a.y === b.y) { box(x, a.y - .13, (a.z + b.z) / 2, 6, .26, a.z - b.z, stone); continue; }
      const count = Math.ceil((b.y - a.y) / .15), run = (a.z - b.z) / count;
      for (let n = 0; n < count; n++) { const top = a.y + (b.y - a.y) * (n + 1) / count; box(x, top - .10, a.z - (n + .5) * run, 6, .20, run, stone); }
      for (const dx of [-2.9, 2.9]) beam(new THREE.Vector3(x + dx, a.y + 1.05, a.z), new THREE.Vector3(x + dx, b.y + 1.05, b.z), .09, wood);
      for (let n = 0; n <= 4; n++) for (const dx of [-2.9, 2.9]) { const y = a.y + (b.y - a.y) * n / 4, pz = a.z + (b.z - a.z) * n / 4; cylinder(x + dx, y + .525, pz, .065, 1.05, wood); }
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
    // Forest grows from the shoulder: every tree is rooted at the slope's own height, clear of the stair and the path.
    const offPath = (px: number, pz: number) => Math.abs(px - x) > 6 && !(Math.abs(px - x) < 13 && pz < -82 && pz > -102) && Math.hypot(px - rest.x, pz - rest.z) > 8
      && HARBOURFRONT_CONTOUR_PATH.slice(1).every((b, i) => { const a = HARBOURFRONT_CONTOUR_PATH[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - a.x - dx * t, pz - a.z - dz * t) > 4.5; });
    const species = ['tembusu', 'jelutong-young', 'jelawai-jaha', 'rain-tree'] as const;
    for (let gx = -218; gx <= -156; gx += 10) for (let gz = -138; gz <= -38; gz += 10) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, px = Math.round((gx + (jitter - Math.floor(jitter) - .5) * 6) * 10) / 10, pz = Math.round((gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 6) * 10) / 10;
      if (!offPath(px, pz) || nearAnchor(px, pz, 4) || HARBOURFRONT_STAMPS.some(stamp => Math.hypot(stamp.x - px, stamp.z - pz) < 6)) continue;
      const base = harbourfrontGroundHeight(px, pz), h = 8 + Math.abs(gx + gz) % 5;
      kit.plant(species[Math.abs(gx * 3 + gz) / 10 % species.length | 0], px, pz, h, base);
      kit.obstacles.push({ minX: px - .4, maxX: px + .4, minZ: pz - .4, maxZ: pz + .4, minY: base, maxY: base + h });
      treeSpots.push([px, pz]);
    }
    sign('MOUNT FABER · MARANG TRAIL', x - 7.6, 2.2, -26.4, 12, 1.1, '#2f5140');
    box(x - 7.6, 1.1, -26.8, 13, 2.2, .5, stone, scene, true); solid(x - 7.6, -26.8, 13, .5);
    bench(x + 7, -27.5); rack(x + 8, -22.6);
  }

  // The West Coast Highway. A straight viaduct on single piers along the north side of Telok Blangah Road: a deck with
  // a parapet each side, lamps down its middle and lorries and cars standing on it. Nobody goes up.
  {
    const v = HARBOURFRONT_VIADUCT, length = v.to - v.from;
    box(0, v.deck, v.z, length, 1.6, v.half * 2, concrete, scene, true);
    for (const side of [-1, 1]) box(0, v.deck + 1.4, v.z + side * (v.half - .3), length, 1.2, .6, pale);
    box(0, v.deck + .9, v.z, length, .2, .6, stone);
    overhead({ minX: v.from, maxX: v.to, minZ: v.z - v.half, maxZ: v.z + v.half }, v.deck - .8, v.deck + 2.2);
    for (let x = -255; x <= 255; x += 30) {
      // A pier keeps off the carriageways, the walks under the deck and the foot of Mount Faber's stair.
      let px = x; for (const shift of [0, 8, -8, 14, -14]) { px = x + shift; if (kerbDistance(px, v.z) > 1.2 && offWalks(px, v.z, 4.5) && Math.abs(px + 185) > 8) break; }
      cylinder(px, (v.deck - .8) / 2, v.z, 1.4, v.deck - .8, concrete); box(px, v.deck - 1.2, v.z, 3, 1, v.half * 2 - 1, concrete); solid(px, v.z, 2.8, 2.8);
    }
    for (let x = -240; x <= 240; x += 40) { cylinder(x, v.deck + 5.3, v.z, .14, 9, dark); box(x, v.deck + 9.7, v.z, .5, .25, 6, pale); }
    for (const [x, side, w, h, body] of [[-204, -1, 9, 3, container[1]], [-96, 1, 4.4, 1.3, mat('#8a2f2a')], [-20, -1, 4.4, 1.3, white], [64, 1, 9, 3, container[0]], [118, -1, 4.4, 1.3, mat('#3f6fa8')], [196, 1, 10, 3.2, container[3]]] as const) {
      box(x, v.deck + .9 + h / 2, v.z + side * 2.6, w, h, 2.2, body, scene, true); box(x + w / 2 - .8, v.deck + .9 + h * .6, v.z + side * 2.6, 1.4, h * .5, 2.24, dark);
    }
  }

  // VivoCity. Two galleries of shops round an open court and the Sky Park on the roof (the vertical place below), with
  // shop units under them at the ground and a way through on all four sides. White ribbons that rise and fall run
  // round its north and west faces. Its waterfront face keeps the reviewed features: pale balcony rails along the
  // first gallery and a white colonnade with a pergola over the restaurants' tables.
  const mallGlass = mat('#6a8f9c', .24, .3);
  mallGlass.userData.nightShopWindow = ['souvenirs', 'bags', 'cafe', 'electronics', 'sports'];
  const mallParts = (m: Rect) => {
    const ring = HARBOURFRONT_MALL_RING, c: Rect = { minX: m.minX + ring, maxX: m.maxX - ring, minZ: m.minZ + ring, maxZ: m.maxZ - ring }, mc = centre(m);
    return { c, mc, wayX: { min: mc.x - 4, max: mc.x + 4 }, wayZ: { min: mc.z - 4, max: mc.z + 4 } };
  };
  yield;
  /** Where the steps from the promenade land on the first gallery, and where the long stair up the east face stands. */
  const STEPS = { x: 30, half: 2.6, run: 19 }, EXPRESS = { x: 106.7, half: 2, fromZ: 92, toZ: 20 };
  {
    const m = HARBOURFRONT_MALL, top = HARBOURFRONT_MALL_ROOF, parapet = top + 1.1;
    const { c, mc, wayX, wayZ } = mallParts(m), deck = HARBOURFRONT_MALL_FLOORS[0], wallFrom = deck - .2, unitTop = deck - .3;
    const units: Rect[] = [
      { minX: m.minX, maxX: wayX.min, minZ: m.minZ, maxZ: c.minZ }, { minX: wayX.max, maxX: m.maxX, minZ: m.minZ, maxZ: c.minZ },
      { minX: m.minX, maxX: wayX.min, minZ: c.maxZ, maxZ: m.maxZ }, { minX: wayX.max, maxX: m.maxX, minZ: c.maxZ, maxZ: m.maxZ },
      { minX: m.minX + .4, maxX: c.minX, minZ: c.minZ + .2, maxZ: wayZ.min }, { minX: m.minX + .4, maxX: c.minX, minZ: wayZ.max, maxZ: c.maxZ - .2 },
      { minX: c.maxX, maxX: m.maxX - .4, minZ: c.minZ + .2, maxZ: wayZ.min }, { minX: c.maxX, maxX: m.maxX - .4, minZ: wayZ.max, maxZ: c.maxZ - .2 },
    ];
    for (const [i, u] of units.entries()) {
      const uc = centre(u);
      box(uc.x, unitTop / 2, uc.z, uc.w, unitTop, uc.d, pale, scene, true); kit.obstacles.push({ ...u, minY: 0, maxY: unitTop });
      // Shop windows on the long faces, and on the end that faces a way through.
      if (i < 4) { for (const z of [u.minZ - .12, u.maxZ + .12]) { box(uc.x, 1.9, z, uc.w - 2.4, 3, .24, mallGlass); box(uc.x, 4.2, z, uc.w - 1, .8, .3, i % 2 ? teal : rust); } const x = i % 2 ? u.minX - .12 : u.maxX + .12; box(x, 1.9, uc.z, .24, 3, uc.d - 3, mallGlass); box(x, 4.2, uc.z, .3, .8, uc.d - 2, gold); }
      else { for (const x of [u.minX - .12, u.maxX + .12]) { box(x, 1.9, uc.z, .24, 3, uc.d - 2, mallGlass); box(x, 4.2, uc.z, .3, .8, uc.d - 1, i % 2 ? gold : navy); } const z = i % 2 ? u.minZ - .12 : u.maxZ + .12; box(uc.x, 1.9, z, uc.w - 3, 3, .24, mallGlass); box(uc.x, 4.2, z, uc.w - 2, .8, .3, teal); }
    }
    // The outer walls above the shops, up to the roof's parapet. Over a way through, the wall is kept out of the plain
    // obstacles, which a walker on the ground is tested against whatever their height: it stops a climb and a flight only.
    const upper = (r: Rect, from: number, to = parapet, mouth = false) => { if (mouth) overhead(r, from, to); else kit.obstacles.push({ ...r, minY: from, maxY: to }); };
    /** One face's wall as a single piece, a hair off the galleries' edges so that neither cuts the other. */
    const face = (r: Rect, from: number, to = parapet) => { const rc = centre(r); box(rc.x, (from + to) / 2, rc.z, rc.w, to - from, rc.d, cladding, scene, true); };
    const glazed = (r: Rect, out: 'x' | 'z', side: number, from = 8.6) => { const rc = centre(r); for (let y = from; y < top - 2; y += 6) box(rc.x + (out === 'x' ? side * .15 : 0), y, rc.z + (out === 'z' ? side * .15 : 0), out === 'x' ? .4 : rc.w - 3, 3.4, out === 'x' ? rc.d - 3 : .4, glass); };
    const north = { minZ: m.minZ - .4, maxZ: m.minZ }, south = { minZ: m.maxZ, maxZ: m.maxZ + .4 }, east = { minX: m.maxX, maxX: m.maxX + .4 }, west = { minX: m.minX - .4, maxX: m.minX };
    face({ minX: m.minX - .47, maxX: m.maxX + .47, minZ: m.minZ - .47, maxZ: m.minZ - .07 }, wallFrom + .03); face({ minX: m.minX - .47, maxX: m.minX - .07, minZ: m.minZ - .05, maxZ: m.maxZ + .45 }, wallFrom + .03);
    face({ minX: m.maxX + .07, maxX: m.maxX + .47, minZ: EXPRESS.toZ + .55, maxZ: m.maxZ + .45 }, wallFrom + .03); face({ minX: m.maxX + .07, maxX: m.maxX + .47, minZ: m.minZ - .05, maxZ: EXPRESS.toZ + .5 }, wallFrom + .03, top - .04);
    upper({ ...north, minX: m.minX, maxX: wayX.min }, wallFrom); upper({ ...north, minX: wayX.max, maxX: m.maxX }, wallFrom); upper({ ...north, minX: wayX.min, maxX: wayX.max }, wallFrom, parapet, true); glazed({ ...north, minX: m.minX, maxX: m.maxX }, 'z', -1);
    upper({ ...west, minZ: m.minZ, maxZ: wayZ.min }, wallFrom); upper({ ...west, minZ: wayZ.max, maxZ: m.maxZ }, wallFrom); upper({ ...west, minZ: wayZ.min, maxZ: wayZ.max }, wallFrom, parapet, true); glazed({ ...west, minZ: m.minZ, maxZ: m.maxZ }, 'x', -1);
    // The east face: the long stair up to the Sentosa Express climbs along it, and lands at the roof's north-east corner.
    upper({ ...east, minZ: m.minZ, maxZ: EXPRESS.toZ + .5 }, wallFrom, top); upper({ ...east, minZ: EXPRESS.toZ + .5, maxZ: wayZ.min }, wallFrom); upper({ ...east, minZ: wayZ.max, maxZ: m.maxZ }, wallFrom); upper({ ...east, minZ: wayZ.min, maxZ: wayZ.max }, wallFrom, parapet, true);
    // The waterfront face. The first gallery is an open balcony: the wall begins a storey above it.
    const balcony = deck + 3.2; face({ minX: m.minX - .05, maxX: m.maxX + .05, minZ: m.maxZ + .07, maxZ: m.maxZ + .47 }, balcony + .03);
    upper({ ...south, minX: m.minX, maxX: STEPS.x - STEPS.half }, balcony); upper({ ...south, minX: STEPS.x + STEPS.half, maxX: wayX.min }, balcony); upper({ ...south, minX: wayX.max, maxX: m.maxX }, balcony);
    upper({ ...south, minX: STEPS.x - STEPS.half, maxX: STEPS.x + STEPS.half }, balcony, parapet, true); upper({ ...south, minX: wayX.min, maxX: wayX.max }, balcony, parapet, true);
    glazed({ ...south, minX: m.minX, maxX: m.maxX }, 'z', 1, 12.6);
    // Reviewed October 2017 waterfront: pale vertical balcony rails along the first gallery, and a white colonnade
    // with a pergola over the restaurant frontage.
    for (let x = m.minX + 1; x <= m.maxX - 1; x += 2) if (Math.abs(x - STEPS.x) > STEPS.half + .4) box(x, deck + 1.25, m.maxZ + .5, .15, 2.5, .15, deckWhite);
    for (const [x0, x1] of [[m.minX, STEPS.x - STEPS.half - .4], [STEPS.x + STEPS.half + .4, m.maxX]] as const) box((x0 + x1) / 2, deck + 2.5, m.maxZ + .5, x1 - x0, .18, .18, deckWhite);
    const columns = [14, 22, 40, 48, 64, 72, 86, 98];
    for (const x of columns) { cylinder(x, (deck - .5) / 2, m.maxZ + 2, .45, deck - .5, deckWhite); solid(x, m.maxZ + 2, 1, 1); box(x, deck - .5, m.maxZ + 4, .35, .35, 8, deckWhite); }
    for (const [x0, x1] of [[m.minX + 4, STEPS.x - STEPS.half - 1], [STEPS.x + STEPS.half + 1, m.maxX - 4]] as const) for (const dz of [5, 7.8]) box((x0 + x1) / 2, deck - .3, m.maxZ + dz, x1 - x0, .3, .3, deckWhite);
    const shades = [teal, rust, gold];
    for (const [i, x] of [18, 44, 68, 79, 92].entries()) { cafeTable(x, m.maxZ + 5, shades[i % 3]); if (i % 2) planter(x + 5, m.maxZ + 5.6, 1.2, 4); }
    // White ribbons that rise and fall along the north and west faces, one at each floor.
    for (let n = 0; n < 24; n++) {
      const wave = Math.sin(n / 23 * Math.PI * 2) * 1.2, dx = m.minX + 2 + n * 4;
      for (const y of [deck + .4, HARBOURFRONT_MALL_FLOORS[1] + .4, top + .6]) {
        if (dx < wayX.min - 2 || dx > wayX.max + 2 || y > deck + 1) box(dx, y + wave * .3, m.minZ - 1 - wave * .4, 4.3, 1.3, 1.8, deckWhite, scene, true);
        const dz = m.minZ + 2 + n * 3.83;
        if (dz < wayZ.min - 2 || dz > wayZ.max + 2 || y > deck + 1) box(m.minX - 1 - wave * .4, y - wave * .3, dz, 1.8, 1.3, 4.1, deckWhite, scene, true);
      }
    }
    // Round columns along the court's edge carry the galleries and the roof.
    for (const x of [29, 36.5, 51.5, 60.5, 75.5, 79.8]) for (const z of [c.minZ - .9, c.maxZ + .9]) { cylinder(x, (unitTop + top) / 2 + .02, z, .4, top - unitTop - .1, pale); kit.obstacles.push({ minX: x - .45, maxX: x + .45, minZ: z - .45, maxZ: z + .45, minY: unitTop, maxY: top }); }
    for (let z = c.minZ + 3; z < c.maxZ; z += 14) for (const x of [c.minX - .9, c.maxX + .9]) { cylinder(x, (unitTop + top) / 2 + .02, z, .4, top - unitTop - .1, pale); kit.obstacles.push({ minX: x - .45, maxX: x + .45, minZ: z - .45, maxZ: z + .45, minY: unitTop, maxY: top }); }
    sign('VIVOCITY', mc.x, 15, m.minZ - 2.4, 30, 2.6, '#2f4a56').rotation.y = Math.PI;
    sign('VIVOCITY', mc.x + 24, 15.4, m.maxZ + .7, 26, 2.4, '#2f4a56');
    sign('SENTOSA EXPRESS', m.maxX + .6, 12, mc.z + 22, 20, 1.6, '#b8532c').rotation.y = Math.PI / 2;
    // In the court: planters and benches along the walls, a kiosk, a cart and royal palms in its corners.
    planter(c.minX + 1.2, c.maxZ - 8, 1.4, 9); planter(c.minX + 1.2, c.minZ + 8, 1.4, 9); planter(c.maxX - 1.2, c.maxZ - 8, 1.4, 9); bench(c.minX + 7, c.maxZ - 1); bench(c.maxX - 9, c.maxZ - 1); bench(c.minX + 7, c.minZ + 1);
    hut(c.minX + 6, mc.z + 14, 3.6, 3.6, 2.7, white, teal); box(c.maxX - 8, .7, mc.z + 13, 2.8, 1.4, 1.5, gold, scene, true); low(c.maxX - 8, mc.z + 13, 2.8, 1.5, 1.4);
    for (const [x, z] of [[c.minX + 5, c.minZ + 15], [c.minX + 16, c.maxZ - 6], [c.maxX - 18, c.minZ + 6], [c.maxX - 5, c.maxZ - 16]] as const) { cylinder(x, .4, z, 1.6, .8, concrete); low(x, z, 3, 3, .8); kit.palm('royal', x, z, 9); solid(x, z, .6, .6); treeSpots.push([x, z]); }
    seatWall(mc.x - 12, mc.z - 14, 6, 'z'); seatWall(mc.x + 12, mc.z + 14, 6, 'z');

    // The Sky Park, on the roof: a wading pool on the west wing, seat tiers facing the sea on the south, planters with
    // palms on the north and, on the east, the Sentosa Express station under its canopy.
    cylinder(m.minX + 7.5, top + .2, mc.z, 5, .35, shallow);
    for (const dz of [-8, 8]) { box(m.minX + 7.5, top + .5, mc.z + dz, 6, 1, 1.4, stone, scene, true); low(m.minX + 7.5, mc.z + dz, 6, 1.4, 1, top); }
    for (const [i, z] of [m.maxZ - 4, m.maxZ - 7, m.maxZ - 10].entries()) { const h = .5 + i * .45; for (const [x0, x1] of [[m.minX + 28, wayX.min - 3], [wayX.max + 3, m.maxX - 28]] as const) { box((x0 + x1) / 2, top + h / 2, z, x1 - x0, h, 1.4, stone, scene, true); low((x0 + x1) / 2, z, x1 - x0, 1.4, h, top); } }
    for (const x of [m.minX + 12, m.minX + 36, m.minX + 60, m.minX + 84]) { box(x, top + .45, m.minZ + 7, 5, .9, 3, concrete, scene, true); low(x, m.minZ + 7, 5, 3, .9, top); kit.palm('sealing-wax', x, m.minZ + 7, 3.2, top + .9); }
    const st: Rect = { minX: m.maxX - 11, maxX: m.maxX - 1, minZ: c.minZ + 6, maxZ: c.maxZ - 6 }, sc = centre(st);
    box(sc.x, top + 2.6, sc.z, sc.w, 5.2, sc.d, glass, scene, true); kit.obstacles.push({ ...st, minY: top, maxY: top + 5.4 });
    box(sc.x, top + 5.6, sc.z, sc.w + 3, .5, sc.d + 4, deckWhite, scene, true); box(sc.x, top + 2.4, st.minZ - .1, sc.w - 2, 3, .3, dark);
  }
  yield;
  // The Sentosa Express: one concrete beam from the roof's station out over the promenade and south across the
  // harbour on piers, with a train of two cars standing on it over the water.
  {
    const y = HARBOURFRONT_MALL_ROOF + 1.6, line = HARBOURFRONT_MONORAIL;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      turned(mx, y, mz, length + .6, 1.3, 1, yaw, concrete, true);
    }
    // What a helicopter or a climber meets up there is the beam itself, in short lengths where it bends, and the train.
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], cuts = ax === bx || az === bz ? 1 : Math.ceil(Math.hypot(bx - ax, bz - az) / 3);
      for (let k = 0; k < cuts; k++) {
        const x0 = ax + (bx - ax) * k / cuts, x1 = ax + (bx - ax) * (k + 1) / cuts, z0 = az + (bz - az) * k / cuts, z1 = Math.min(217, az + (bz - az) * (k + 1) / cuts);
        if (z1 > 100) overhead({ minX: Math.min(x0, x1) - .7, maxX: Math.max(x0, x1) + .7, minZ: Math.max(100, z0), maxZ: z1 }, y - .8, y + .7);
      }
    }
    overhead({ minX: 121.6, maxX: 124.4, minZ: 152, maxZ: 176.4 }, y + .7, y + 3.4);
    for (const [px, pz] of [[104.5, 114.5], [122.6, 148], [123, 176], [123, 204], [123, 232]] as const) { box(px, (y - HARBOURFRONT_BANK.bed) / 2 + HARBOURFRONT_BANK.bed - .65, pz, 1.4, y - HARBOURFRONT_BANK.bed - .7, 1.4, concrete, scene, true); box(px, y - .9, pz, 2.6, .6, 1.6, concrete); if (pz < 120) solid(px, pz, 1.5, 1.5); }
    for (const [i, z] of [158, 170.4].entries()) { box(123, y + 2, z, 2.6, 2.8, 12, i ? orange : funnel, scene, true); box(123, y + 2.4, z, 2.66, 1.1, 10.6, glass); box(123, y + .5, z, 1.8, .5, 11, dark); }
  }
  yield;
  // Round VivoCity. On Telok Blangah Road's side the station's entrance and a canopy over the mall's door; on
  // HarbourFront Place's side the covered drop-off; on Sentosa Gateway's side the taxi stand under the long stair.
  {
    const m = HARBOURFRONT_MALL, { mc } = mallParts(m);
    box(mc.x, 6.6, m.minZ - 4, 20, .4, 8, steel, scene, true); for (const dx of [-9, 9]) post(mc.x + dx, m.minZ - 7.4, 6.4, steel, .25);
    overhead({ minX: mc.x - 10, maxX: mc.x + 10, minZ: m.minZ - 8, maxZ: m.minZ }, 6.4, 6.9);
    for (const t of HARBOURFRONT_MRT) {
      const c = centre(t.lot);
      hut(c.x, c.z, c.w - 2, c.d - 2, 3.6, glass, purple); box(c.x, 4.4, c.z, c.w, .5, c.d, orange, scene, true);
      box(t.lot.maxX + 1.4, 2.4, c.z, .5, 4.8, 1.6, purple, scene, true); solid(t.lot.maxX + 1.4, c.z, .5, 1.6);
      sign('NE1 / CC29  HARBOURFRONT', c.x, 4.4, t.lot.minZ - .1, Math.min(c.w, 12), .8, '#7b2b8f').rotation.y = Math.PI;
    }
    rack(m.minX + 6, m.minZ - 5); rack(m.minX + 13, m.minZ - 5); planter(m.maxX - 8, m.minZ - 5, 8, 1.4); planter(m.minX + 26, m.minZ - 5.4, 8, 1.4); bench(m.maxX - 20, m.minZ - 3);
    // The drop-off: a steel roof on posts at the kerb over the mall's west door, a queue rail and planters.
    box(m.minX - 6, 5.2, mc.z, 12, .35, 26, steel, scene, true); overhead({ minX: m.minX - 12, maxX: m.minX, minZ: mc.z - 13, maxZ: mc.z + 13 }, 5, 5.6);
    for (const dz of [-12, 12]) { post(m.minX - 11.2, mc.z + dz, 5.1, steel, .22); post(m.minX - 1, mc.z + dz, 5.1, steel, .22); }
    vehicle(m.minX - 9.4, mc.z - 10, 2, 4.6, 1.3, mat('#8a2f2a')); vehicle(m.minX - 9.4, mc.z + 10, 2, 4.6, 1.3, white);
    planter(m.minX - 6, mc.z - 20, 8, 1.4); planter(m.minX - 6, mc.z + 20, 8, 1.4); bench(m.minX - 2, mc.z - 26, 'z'); rack(m.minX - 6, mc.z + 30); lamp(m.minX - 10.5, mc.z - 30); lamp(m.minX - 10.5, mc.z + 34);
    // The taxi stand: a shelter along the kerb, a queue rail and two taxis.
    box(m.maxX + 13, 3.2, mc.z + 20, 4, .3, 20, steel, scene, true); for (const dz of [10.5, 20, 29.5]) post(m.maxX + 14.6, mc.z + dz, 3.1, steel, .18);
    box(m.maxX + 11.6, .55, mc.z + 20, .16, 1.1, 14, steel); low(m.maxX + 11.6, mc.z + 20, .3, 14, 1.1);
    vehicle(m.maxX + 16.6, mc.z + 14, 2, 4.6, 1.3, mat('#3f6fa8')); vehicle(m.maxX + 16.6, mc.z + 23, 2, 4.6, 1.3, safety);
    rack(m.maxX + 14, m.minZ + 2, 'z'); rack(m.maxX + 14, m.minZ + 8, 'z'); bench(m.maxX + 12, mc.z - 10, 'z');
    // North of the taxi stand, the coach bay: the same shelter, with a coach standing at it.
    box(m.maxX + 13, 3.2, mc.z - 20, 4, .3, 20, steel, scene, true); for (const dz of [-29.5, -20, -10.5]) post(m.maxX + 14.6, mc.z + dz, 3.1, steel, .18);
    box(m.maxX + 11.6, .55, mc.z - 20, .16, 1.1, 14, steel); low(m.maxX + 11.6, mc.z - 20, .3, 14, 1.1);
    vehicle(m.maxX + 16.8, mc.z - 19, 2.55, 11.5, 3, white);
    // The promenade. A playground on rubber at its west end, seat tiers in an arc where the shore swells out, the
    // park's map board, benches facing the water, racks by the boardwalk's landing and royal palms in a row.
    const play = { x: 10, z: 123 };
    for (const dx of [-3, 3]) for (const dz of [-2, 2]) { box(play.x + dx, 1.6, play.z + dz, .25, 3.2, .25, wood); solid(play.x + dx, play.z + dz, .3, .3); }
    box(play.x, 2, play.z, 6.4, .2, 4.4, plank); box(play.x, 3.4, play.z, 7, .3, 5, teal, scene, true); turned(play.x + 5.4, 1, play.z, 4.6, .14, 1.2, -.42, safety);
    for (const [dx, dz, hh] of [[-6, 4, .5], [-6.6, 1.6, .8], [-5.6, -3.4, 1.1], [6.4, -4.6, .6]] as const) { cylinder(play.x + dx, hh / 2, play.z + dz, .45, hh, wood); low(play.x + dx, play.z + dz, .9, .9, hh); }
    for (const [i, r] of [10, 13, 16].entries()) for (let n = -3; n <= 3; n++) {
      if (n === 0) continue;
      const a = n * .2, tx = 56 + Math.sin(a) * r * 2.2, tz = 141 - 3 - r * .55 + (1 - Math.cos(a)) * 4, h = .4 + i * .25;
      turned(tx, h / 2, tz, 5.6, h, 1.2, -a * .5, stone, true); turnedSolid(tx, tz, 5.6, 1.2, -a * .5, h);
    }
    box(92, 1.3, 128, 4, 2.6, .3, navy, scene, true); solid(92, 128, 4, .3);
    for (const x of [-1, 24, 98]) bench(x, 130.4);
    rack(98, 121, 'z'); rack(120, 120, 'z'); lamp(-1, 114); lamp(34, 119); lamp(78, 119); lamp(118, 126);
    for (const x of [36, 48, 60, 72]) { cylinder(x, .4, 115.5, 1.4, .8, concrete); low(x, 115.5, 2.6, 2.6, .8); kit.palm('royal', x, 115.5, 10); solid(x, 115.5, .6, .6); treeSpots.push([x, 115.5]); }
  }

  // The HarbourFront towers, west of HarbourFront Centre: three office towers of glass in white frames on a shared
  // paved precinct, with Maritime Square between them. The cable car's station is a floor of Tower Two, open at both
  // ends, with the ropes running through it.
  {
    for (const [i, t] of HARBOURFRONT_TOWERS.entries()) {
      const tc = centre(t.lot), h = t.height, tint = mat(['#7d99a6', '#6f8d9c', '#86a0a6'][i], .3, .4);
      wall(t.lot, h, tint);
      for (let y = 6; y < h - 3; y += 6) { for (const z of [t.lot.minZ - .12, t.lot.maxZ + .12]) box(tc.x, y, z, tc.w - 1, .5, .24, white); for (const x of [t.lot.minX - .12, t.lot.maxX + .12]) box(x, y, tc.z, .24, .5, tc.d - 1, white); }
      for (const z of [t.lot.minZ - .14, t.lot.maxZ + .14]) box(tc.x, 2.2, z, tc.w - 4, 3.2, .3, shopGlass);
      box(tc.x, h + .6, tc.z, tc.w - 4, 1.2, tc.d - 4, cladding);
    }
    const q = HARBOURFRONT_MARITIME_SQUARE, qc = centre(q);
    cylinder(qc.x, .3, qc.z + 6, 3.4, .6, stone); low(qc.x, qc.z + 6, 6.8, 6.8, .6); cylinder(qc.x, 1.5, qc.z + 6, .5, 2.4, steel); blob(qc.x, 3, qc.z + 6, 1.1, 1.1, 1.1, steel);
    seatWall(q.minX + 3, qc.z - 8, 6, 'z'); seatWall(q.maxX - 3, qc.z + 14, 6, 'z'); planter(qc.x, q.minZ + 2, 10, 1.4); bench(qc.x - 7, q.maxZ - 2); bench(qc.x + 7, q.maxZ - 2); rack(q.maxX - 2, q.minZ + 8, 'z');
    for (const dx of [-8, 8]) { cylinder(qc.x + dx, 6, q.maxZ + 2, .18, 12, steel); box(qc.x + dx + 1.4, 10.4, q.maxZ + 2, 2.6, 1.8, .14, dx > 0 ? navy : rust); solid(qc.x + dx, q.maxZ + 2, .5, .5); }
  }
  yield;
  // The cable car. Ropes from Mount Faber's peak beyond the district's north-west corner, over the lookout, through
  // Tower Two's station, over the cruise berth to a steel pylon standing in the harbour and on to Sentosa; cabins ride
  // the whole line.
  const cabins: THREE.Group[] = [];
  const C = HARBOURFRONT_CABLE, cableStops = [[C.peak.z, C.peak.y], [C.station.z, C.station.y], [C.pylon.z, C.pylon.y], [C.far.z, C.far.y]] as const;
  const cableY = (z: number) => {
    const leg = Math.min(cableStops.length - 2, Math.max(0, cableStops.findIndex(stop => stop[0] > z) - 1)), [z0, y0] = cableStops[leg], [z1, y1] = cableStops[leg + 1], t = Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
    return y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * Math.min(5, (z1 - z0) * .018);
  };
  {
    for (let leg = 0; leg + 1 < cableStops.length; leg++) {
      const z0 = cableStops[leg][0], z1 = cableStops[leg + 1][0], steps = Math.ceil((z1 - z0) / 26);
      for (let n = 0; n < steps; n++) for (const dx of [-2.6, 2.6]) {
        const a = z0 + (z1 - z0) * n / steps, b = z0 + (z1 - z0) * (n + 1) / steps;
        beam(new THREE.Vector3(cableX(a) + dx, cableY(a) + 3, a), new THREE.Vector3(cableX(b) + dx, cableY(b) + 3, b), .09, steel);
      }
    }
    // The station floor in Tower Two: a dark slot through the tower with a deck that juts out of both faces.
    const t = HARBOURFRONT_TOWERS[2].lot, tc = centre(t);
    for (const side of [-1, 1]) { const z = side < 0 ? t.minZ - 3 : t.maxZ + 3; box(cableX(z), C.station.y - 1.6, z, 12, .6, 6.4, steel, scene, true); box(cableX(z), C.station.y + 4.2, z, 13, .5, 7, deckWhite, scene, true); box(tc.x, C.station.y + 1.4, side < 0 ? t.minZ - .2 : t.maxZ + .2, 12, 5.2, .4, dark); }
    sign('SINGAPORE CABLE CAR', tc.x, C.station.y + 6.4, t.maxZ + .5, 18, 1.4, '#a8442f');
    // The pylon in the harbour: four legs braced together under a head that carries the sheaves.
    const pz = C.pylon.z, px = cableX(pz), py = C.pylon.y + 3;
    for (const dx of [-3, 3]) for (const dz of [-3, 3]) beam(new THREE.Vector3(px + dx * 1.5, HARBOURFRONT_BANK.bed, pz + dz * 1.5), new THREE.Vector3(px + dx * .4, py, pz + dz * .4), .45, steel);
    for (let y = 8; y < py - 2; y += 9) { const s = 4.5 - (y / py) * 3.3; box(px, y, pz, s * 2, .4, .4, steel); box(px, y, pz, .4, .4, s * 2, steel); }
    box(px, py + .6, pz, 9, 1.2, 4, steel, scene, true); for (const dx of [-2.6, 2.6]) box(px + dx, py + 1.6, pz, 1.2, 1, 6, dark);
    box(px, .4, pz, 12, 1.6, 12, concrete, scene, true); kit.obstacles.push({ minX: px - 6, maxX: px + 6, minZ: pz - 6, maxZ: pz + 6 });
    for (let i = 0; i < 6; i++) {
      const cabin = new THREE.Group();
      box(0, 0, 0, 3.2, 3, 3.2, i % 2 ? funnel : steel, cabin, true); box(0, .3, 0, 3.3, 1.5, 3.3, glass, cabin); box(0, 1.9, 0, .3, 1.4, .3, dark, cabin);
      scene.add(cabin); cabins.push(cabin);
    }
  }

  // HarbourFront Centre: the ferry terminal's mall. Four blocks of shops under one roof, with an arcade through it
  // from the road to the cruise centre and another from Maritime Square to HarbourFront Place.
  {
    const h = HARBOURFRONT_CENTRE, hc = centre(h), top = 16, way = 4;
    for (const [i, r] of [{ ...h, maxX: hc.x - way, maxZ: hc.z - way }, { ...h, minX: hc.x + way, maxZ: hc.z - way }, { ...h, maxX: hc.x - way, minZ: hc.z + way }, { ...h, minX: hc.x + way, minZ: hc.z + way }].entries()) {
      const rc = centre(r);
      wall(r, top, i % 3 ? pale : white);
      for (const z of [r.minZ - .12, r.maxZ + .12]) { box(rc.x, 1.9, z, rc.w - 2, 3, .24, mallGlass); box(rc.x, 4.1, z, rc.w - 1, .7, .3, i % 2 ? teal : navy); }
      for (const x of [r.minX - .12, r.maxX + .12]) { box(x, 1.9, rc.z, .24, 3, rc.d - 2, mallGlass); box(x, 4.1, rc.z, .3, .7, rc.d - 1, i % 2 ? gold : rust); }
      for (let y = 8; y < top - 2; y += 4.6) { for (const z of [r.minZ - .12, r.maxZ + .12]) if (z < h.minZ || z > h.maxZ) box(rc.x, y, z, rc.w - 3, 2.6, .24, glass); for (const x of [r.minX - .12, r.maxX + .12]) if (x < h.minX || x > h.maxX) box(x, y, rc.z, .24, 2.6, rc.d - 3, glass); }
    }
    // The floors over the arcades, and the roof.
    box(hc.x, (5.4 + top) / 2, hc.z, way * 2, top - 5.4, hc.d, pale, scene, true); box(hc.x, (5.4 + top) / 2, hc.z, hc.w, top - 5.4, way * 2, pale, scene, true);
    overhead({ minX: hc.x - way, maxX: hc.x + way, minZ: h.minZ, maxZ: h.maxZ }, 5.4, top); overhead({ minX: h.minX, maxX: h.maxX, minZ: hc.z - way, maxZ: hc.z + way }, 5.4, top);
    box(hc.x, top + .3, hc.z, hc.w + 1.2, .6, hc.d + 1.2, stone, scene, true);
    box(hc.x, top + 1.6, hc.z, 16, 2, 12, glass); box(hc.x, top + 2.8, hc.z, 18, .4, 14, deckWhite);
    sign('HARBOURFRONT CENTRE', hc.x, 11, h.minZ - .4, 30, 2, '#2f4a56').rotation.y = Math.PI;
    sign('FERRY TERMINAL', hc.x, 7, h.maxZ + .4, 18, 1.4, '#2b4a6b');
    // In the arcades: a planter and a bench at each mouth, a kiosk at the crossing's corner.
    planter(hc.x - 2.6, h.minZ + 8, 1.2, 5); planter(hc.x + 2.6, h.maxZ - 8, 1.2, 5); bench(h.minX + 8, hc.z - 2.8); bench(h.maxX - 8, hc.z + 2.8);
    // Between the Centre and the cruise centre: the forecourt. A drop-off canopy on HarbourFront Place's side, coaches,
    // baggage trolleys and planters.
    vehicle(hc.x - 32, h.maxZ + 6.5, 11.5, 2.55, 3, white); vehicle(hc.x + 14, h.maxZ + 6.5, 11.5, 2.55, 3, teal);
    for (const [x, z] of [[hc.x + 16, h.maxZ + 13], [hc.x + 20, h.maxZ + 17], [hc.x - 38, h.maxZ + 6]] as const) { box(x, .6, z, 2.4, 1.2, 1.2, steel, scene, true); box(x, 1.3, z, 2, .5, 1, container[(x | 0) & 3]); low(x, z, 2.4, 1.2, 1.5); }
    planter(hc.x - 9, h.maxZ + 20.3, 9, 1.4); planter(hc.x + 18, h.maxZ + 3, 1.4, 6); lamp(h.minX - 4, h.maxZ + 12); rack(h.minX - 8, h.maxZ + 4, 'z');
  }
  yield;
  // The Singapore Cruise Centre. A departure hall open at the ground: rows of columns under a floor of offices and a
  // run of shallow vaults, with check-in desks, baggage belts and rows of seats between the columns and the customs
  // block shut at its west end. Two covered gangways run out from it over the quay to the liner's side.
  {
    const f = HARBOURFRONT_CRUISE_HALL, fc = centre(f), deck = 7, top = 12.4;
    box(fc.x, (deck + top) / 2, fc.z, fc.w, top - deck, fc.d, pale, scene, true); overhead(f, deck - .2, top + 4);
    for (let n = 0; n < 7; n++) { const cx = f.minX + 4.9 + n * 9.7; for (let s = 0; s <= 6; s++) { const angle = Math.PI * s / 6; box(cx + Math.cos(angle) * 4.8, top + .3 + Math.sin(angle) * 2.6, fc.z, 2.7, .4, fc.d + 1.6, deckWhite); } }
    for (let y = deck + 1.8; y < top; y += 3) for (const z of [f.minZ - .12, f.maxZ + .12]) box(fc.x, y, z, fc.w - 4, 1.8, .24, glass);
    for (let x = f.minX + 1; x <= f.maxX; x += (fc.w - 2) / 7) for (const z of [f.minZ + 1, f.maxZ - 1]) post(x, z, deck, concrete, .4);
    // The customs block at the west end and the baggage hall at the east: the hall between them is entered from its
    // long sides, off the forecourt and off the quay.
    wall({ minX: f.minX, maxX: f.minX + 13, minZ: f.minZ + 3, maxZ: f.maxZ - 3 }, deck, white); box(f.minX + 13.15, 2, fc.z, .3, 2.6, 12, glass);
    wall({ minX: f.maxX - 13, maxX: f.maxX, minZ: f.minZ + 3, maxZ: f.maxZ - 3 }, deck, white); box(f.maxX - 13.15, 2, fc.z, .3, 2.6, 12, glass);
    // Check-in desks, belts and seats, the same either side of the hall's middle.
    for (const dx of [-12, 12]) {
      box(fc.x + dx, .55, fc.z - 8, 8, 1.1, 1.2, navy, scene, true); low(fc.x + dx, fc.z - 8, 8, 1.2, 1.1); box(fc.x + dx, 2.6, fc.z - 8.4, 8, .8, .2, white);
      box(fc.x + dx, .4, fc.z + 8, 10, .8, 1.6, dark, scene, true); low(fc.x + dx, fc.z + 8, 10, 1.6, .8);
    }
    for (const dz of [-12.6, 12.6]) { box(fc.x, .3, fc.z + dz, 6, .6, .8, teal); low(fc.x, fc.z + dz, 6, .8, .9); }
    sign('SINGAPORE CRUISE CENTRE', fc.x, 9.6, f.minZ - .4, 34, 2, '#2f4a56').rotation.y = Math.PI;
    // The drop-off on HarbourFront Place's side.
    box(f.maxX + 5, 4.4, fc.z - 4, 9, .35, 20, steel, scene, true); for (const dz of [-13, 5]) post(f.maxX + 8.6, fc.z + dz, 4.3, steel, .2); overhead({ minX: f.maxX, maxX: f.maxX + 9.5, minZ: fc.z - 14, maxZ: fc.z + 6 }, 4.2, 4.8);
    // The gangways.
    const l = HARBOURFRONT_LINER, side = l.z - l.wide / 2;
    for (const x of [fc.x - 18, fc.x + 16]) {
      const from = f.maxZ, mid = (from + side) / 2, length = side - from;
      box(x, 9.6, mid, 4, 3, length, pale, scene, true); box(x, 9.8, mid, 4.1, 1.2, length - 2, glass); overhead({ minX: x - 2, maxX: x + 2, minZ: from, maxZ: side }, 8, 11.2);
      for (const z of [f.maxZ + 6, f.maxZ + 15]) { post(x - 1.4, z, 8.2, steel, .25); post(x + 1.4, z, 8.2, steel, .25); }
    }
    // The liner alongside: a dark hull with a raked bow, five white decks stepping back and two funnels.
    box(l.x, 4.6, l.z, l.long, 12, l.wide, hull, scene, true); kit.obstacles.push({ minX: l.x - l.long / 2 - 9, maxX: l.x + l.long / 2 + 9, minZ: l.z - l.wide / 2, maxZ: l.z + l.wide / 2 });
    for (const end of [-1, 1]) { const bow = box(l.x + end * (l.long / 2 + 3), 5, l.z, 12, 11.2, l.wide * .7, hull, scene, true); bow.rotation.y = end * .26; }
    box(l.x, 11, l.z, l.long + 3, 1.2, l.wide + 1.6, deckWhite);
    for (let d = 0; d < 5; d++) {
      const w = l.long - 14 - d * 11, y = 13.6 + d * 4.4, deep = l.wide - 3 - d * 1.2;
      box(l.x - d * 2, y, l.z, w, 4.4, deep, deckWhite, scene, true);
      for (const s of [-1, 1]) box(l.x - d * 2, y + .2, l.z + s * (deep / 2 + .05), w - 4, 2, .2, glass);
    }
    for (const dx of [-10, 10]) { cylinder(l.x + dx - 6, 39, l.z, 3.6, 9, funnel); cylinder(l.x + dx - 6, 44, l.z, 3.8, 1.2, dark); }
    box(l.x + 34, 30, l.z, .8, 18, .8, deckWhite); for (let i = 0; i < 4; i++) box(l.x + 34, 27 + i * 2.6, l.z, .25, .25, 5, steel);
    // The quay: bollards at the water's edge, lamps, benches facing the ships, planters and racks behind them.
    for (let x = -150; x <= -8; x += 14) bollard(x, 131.2);
    for (let x = -150; x <= -12; x += 22) { lamp(x, 121.4); if (Math.abs(x + 82) > 8 && Math.abs(x + 48) > 8) bench(x + 8, 128.4); }
    planter(-120.5, 122.5, 6, 1.6); planter(-13, 122.5, 8, 1.6); rack(-128, 122.6); rack(-5, 127, 'z');
    hut(-110, 125, 3.4, 3.4, 2.7, white, navy);
  }

  // Keppel Bay. Caribbean at Keppel Bay: two low blocks under pitched roofs with a balcony to every floor, among palms.
  // The marina's clubhouse at the head of the bay, with a terrace of tables under umbrellas. Reflections at Keppel
  // Bay on the west bank: three glass towers that lean, each a stack of floors set a little off the one below.
  {
    for (const [i, r] of HARBOURFRONT_CARIBBEAN.entries()) {
      const rc = centre(r);
      wall(r, 17, cream);
      for (let y = 3; y < 16; y += 3.4) { for (const x of [r.minX - .7, r.maxX + .7]) box(x, y - 1, rc.z, 1.4, .25, rc.d - 2, white); for (const x of [r.minX - .12, r.maxX + .12]) box(x, y + .4, rc.z, .24, 1.6, rc.d - 3, glass); for (const z of [r.minZ - .12, r.maxZ + .12]) box(rc.x, y + .4, z, rc.w - 4, 1.6, .24, glass); }
      pitched(r, 17, 3.4, 'z', rust, 1.2);
      planter(rc.x, r.maxZ + 2 + (i ? 0 : 3), 12, 1.4);
    }
    const k = HARBOURFRONT_CLUBHOUSE, kc = centre(k);
    wall({ ...k, maxX: kc.x + 4 }, 6.4, white); box(kc.x - 4.5, 6.7, kc.z, kc.w - 7, .5, kc.d + 2, navy, scene, true);
    box(kc.x + 8.5, 3.4, kc.z, 9.5, .3, kc.d + 1, deckWhite, scene, true); for (const z of [k.minZ + .5, k.maxZ - .5]) post(k.maxX - .5, z, 3.3, steel, .16); overhead({ ...k, minX: kc.x + 4 }, 3.2, 3.8);
    box(kc.x - 4.5, 2.2, k.maxZ + .14, kc.w - 12, 3, .26, glass);
    sign('MARINA AT KEPPEL BAY', kc.x - 4.5, 5.2, k.maxZ + .3, 16, 1.1, '#2b4a6b');
    for (const [dx, dz] of [[6, -3.4], [10.4, 3], [-8, 10.5], [2, 10.5]] as const) cafeTable(kc.x + dx, kc.z + dz, dx > 5 ? navy : white);
    rack(k.minX - 2, kc.z, 'z'); planter(kc.x - 4, k.minZ - 1.4, 12, 1.2);
    for (const [i, t] of HARBOURFRONT_REFLECTIONS.entries()) {
      const tc = centre(t.lot), floors = 10, each = t.height / floors, tint = mat(i % 2 ? '#8fb0b8' : '#9dbcc0', .2, .5);
      for (let n = 0; n < floors; n++) {
        const u = n / (floors - 1), bend = Math.sin(u * Math.PI * .5) * 5 * t.lean, tower = box(tc.x + bend, each * (n + .5), tc.z - bend * .4, tc.w - u * 3, each + .04, tc.d - u * 3, tint, scene, true);
        tower.rotation.y = u * .22 * t.lean; box(tc.x + bend, each * (n + 1) - .2, tc.z - bend * .4, tc.w - u * 3 + .5, .3, tc.d - u * 3 + .5, white).rotation.y = u * .22 * t.lean;
      }
      solid(tc.x, tc.z, tc.w, tc.d); overhead({ minX: t.lot.minX - 6, maxX: t.lot.maxX + 6, minZ: t.lot.minZ - 3, maxZ: t.lot.maxZ + 3 }, each * 2, t.height);
      box(t.lot.maxX + 6.6, 3, tc.z, 3, .3, 6, deckWhite, scene, true); post(t.lot.maxX + 7.6, tc.z - 2.4, 2.9, steel, .14); post(t.lot.maxX + 7.6, tc.z + 2.4, 2.9, steel, .14);
      planter(tc.x + 2, t.lot.maxZ + 4, 10, 1.4);
    }
    sign('REFLECTIONS AT KEPPEL BAY', -231, 1.5, 81.6, 12, .9, '#2f4a56').rotation.y = Math.PI; box(-231, 1, 82, 13, 2, .5, stone, scene, true); solid(-231, 82, 13, .5);
  }
  yield;
  // Masjid Temenggong Daeng Ibrahim, on Telok Blangah green: cream walls under a hipped roof of two tiers, a porch on
  // columns, a low wall round its court and the Temenggong's mausoleum beside it.
  {
    const m = HARBOURFRONT_MOSQUE, mc = centre(m);
    wall({ ...m, maxZ: m.maxZ - 4 }, 6.4, cream); pitched({ minX: m.minX - 1, maxX: m.maxX + 1, minZ: m.minZ - 1, maxZ: m.maxZ - 3 }, 6.4, 2.6, 'x', greenTile, 1);
    box(mc.x, 9.8, mc.z - 2, mc.w - 12, 2.4, mc.d - 14, cream, scene, true); pitched({ minX: mc.x - 9, maxX: mc.x + 9, minZ: mc.z - 8, maxZ: mc.z + 4 }, 11, 2.4, 'x', greenTile, .8); cylinder(mc.x, 14.6, mc.z - 2, .14, 2, gold);
    for (let x = m.minX + 2; x <= m.maxX - 2; x += 6) post(x, m.maxZ - .6, 3.6, white, .28); box(mc.x, 3.9, m.maxZ - 2, mc.w, .5, 4, white, scene, true); overhead({ ...m, minZ: m.maxZ - 4 }, 3.6, 4.2);
    for (const x of [m.minX - .12, m.maxX + .12]) box(x, 3, mc.z - 2, .24, 2.6, mc.d - 10, glass);
    sign('MASJID TEMENGGONG DAENG IBRAHIM', mc.x, 5.2, m.maxZ + .2, 20, 1, '#2f5d46');
    hut(m.maxX + 10, mc.z - 4, 7, 7, 4, cream, greenTile); blob(m.maxX + 10, 5.4, mc.z - 4, 3, 2, 3, gold);
    for (const [x0, x1] of [[m.minX - 3, mc.x - 4], [mc.x + 4, m.maxX + 16]] as const) { box((x0 + x1) / 2, .5, m.maxZ + 5, x1 - x0, 1, .5, cream, scene, true); low((x0 + x1) / 2, m.maxZ + 5, x1 - x0, .5, 1); }
    planter(m.minX + 5, m.maxZ + 3, 8, 1.2); planter(m.maxX - 5, m.maxZ + 3, 8, 1.2); rack(m.maxX + 4, m.maxZ + 2); bench(-176, 44, 'z'); bench(-170, 12, 'z');
  }

  // Seah Im, north of the highway. The food centre: a hawker centre under one roof, a row of stalls along its north
  // side and stone tables down the hall. The bus interchange across Seah Im Road: one roof on columns, buses nose to
  // the concourse, queue rails with gaps to board through, a ticket office and a route board.
  {
    const h = HARBOURFRONT_FOOD_CENTRE, hc = centre(h);
    box(hc.x, 6.4, hc.z, hc.w + 3, .6, hc.d + 3, rust, scene, true); box(hc.x, 7.4, hc.z, hc.w - 10, .5, hc.d - 12, white); overhead(h, 6, 7.6);
    for (let x = h.minX + 1; x <= h.maxX; x += (hc.w - 2) / 4) for (const z of [h.minZ + 1, hc.z, h.maxZ - 1]) post(x, z, 6.1, concrete, .35);
    for (let x = h.minX + 5; x < h.maxX - 3; x += 8.6) { box(x, 1.6, h.minZ + 3.4, 6.4, 3.2, 3.6, white, scene, true); solid(x, h.minZ + 3.4, 6.4, 3.6); box(x, 3.5, h.minZ + 5.4, 6.4, .7, .3, [rust, teal, gold, busRed][Math.round((x - h.minX) / 8.6) % 4]); box(x, 1.1, h.minZ + 5.3, 5.6, .2, .5, steel); }
    for (const x of [h.minX + 5, h.minX + 11.5, h.maxX - 11.5, h.maxX - 5]) for (const z of [hc.z - 5, hc.z + 3, hc.z + 11]) table(x, z);
    box(h.minX + 2, 1, hc.z + 14, 1.2, 2, 4, steel, scene, true); low(h.minX + 2, hc.z + 14, 1.2, 4, 2);
    hut(h.maxX - 3.4, h.maxZ - 3.4, 4, 4, 3, white, teal);
    sign('SEAH IM FOOD CENTRE', hc.x, 7.4, h.maxZ + 1.7, 22, 1.2, '#7c3a2a');
    rack(h.minX - 2, hc.z, 'z'); planter(h.maxX + 2, h.maxZ + 6, 1.4, 8); planter(h.minX + 6, h.maxZ + 13, 8, 1.4); bench(h.minX + 20, h.maxZ + 5);
    const b = HARBOURFRONT_INTERCHANGE, bc = centre(b);
    box(bc.x, 6.6, bc.z, bc.w + 2, .6, bc.d + 4, white, scene, true); overhead(b, 6.2, 7);
    box(bc.x, 7.3, b.minZ - 2.2, bc.w, 1.2, .5, busRed);
    for (let x = b.minX + 2; x <= b.maxX - 2; x += 13) { post(x, b.maxZ - 9, 6.3, concrete, .45); post(x, b.maxZ - .6, 6.3, concrete, .45); }
    for (const x of [b.minX + 8.5, b.minX + 21.5, b.minX + 47.5]) vehicle(x, b.minZ + 8, 2.55, 11.5, 2.9, x > b.minX + 30 ? mat('#3f8a4c') : busRed);
    for (const x of [b.minX + 8.5, b.minX + 21.5, b.minX + 34.5, b.minX + 47.5]) { box(x, .55, b.maxZ - 7.6, 8, 1.1, .16, steel); low(x, b.maxZ - 7.6, 8, .3, 1.1); }
    hut(b.minX + 3, b.maxZ - 3.2, 5, 4, 3, pale, busRed); box(b.minX + 5.6, 1.7, b.maxZ - 3.2, .2, 1.4, 2.8, glass);
    box(b.maxX - .4, 1.4, b.maxZ - 3.6, .3, 2.8, 6, panels[2], scene, true); solid(b.maxX - .4, b.maxZ - 3.6, .3, 6);
    sign('HARBOURFRONT BUS INTERCHANGE', bc.x, 7.3, b.maxZ + 2.3, 32, 1.1, '#8a2a24');
    planter(b.minX + 20, b.maxZ + 4.6, 10, 1.4); planter(b.maxX - 12, b.maxZ + 4.6, 10, 1.4); rack(b.maxX + 2, bc.z + 8, 'z'); bench(bc.x + 2, b.maxZ + 3.4);
  }
  yield;
  // Keppel Distripark: two warehouses with a row of loading doors under a canopy on the road's side, trailers backed
  // up to them, containers and pallets on the apron and a gatehouse.
  {
    for (const [i, w] of HARBOURFRONT_WAREHOUSES.entries()) {
      const wc = centre(w);
      wall(w, 12, i ? pale : concrete); box(wc.x, 12.4, wc.z, wc.w + 1, .8, wc.d + 1, stone);
      for (let x = w.minX + 6; x <= w.maxX - 5; x += 8) { box(x, 2.6, w.maxZ + .12, 5.4, 4.6, .24, dark); box(x, 5.6, w.maxZ + .5, 6, .9, .8, orange); }
      box(wc.x, 6.6, w.maxZ + 2.6, wc.w, .3, 5, steel, scene, true); overhead({ minX: w.minX, maxX: w.maxX, minZ: w.maxZ, maxZ: w.maxZ + 5 }, 6.4, 6.9);
      for (let y = 8.6; y < 12; y += 3) box(wc.x, y, w.minZ - .12, wc.w - 6, 1.2, .24, glass);
    }
    sign('KEPPEL DISTRIPARK', 168, 9.6, -63.2, 30, 2, '#2f4a56');
    for (const [i, x] of [150, 174, 222].entries()) { vehicle(x, -57, 2.6, 12, 3.2, container[i + 1]); box(x, 1.5, -49.4, 2.4, 2.4, 2.6, i % 2 ? white : navy, scene, true); solid(x, -49.4, 2.4, 2.6); }
    boxes(192, -50, 'x', 2, 0); boxes(240, -50, 'x', 1, 3); boxes(201, -80, 'z', 2, 2);
    for (const [x, z] of [[162, -52], [186, -57], [210, -52], [232, -57]] as const) { box(x, .6, z, 1.4, 1.2, 1.4, plank, scene, true); low(x, z, 1.4, 1.4, 1.2); }
    hut(140, -50, 3.4, 3.4, 2.8, white, navy); box(144, 1, -47, 6, .16, .16, safety);
  }
  yield;
  // East of Sentosa Gateway. The gateway lawn, which carries the practice range: open grass with a row of flags and
  // seat walls down its south side. St James Power Station: a long brick hall with tall windows between piers, a
  // pitched roof and two chimneys. The terminal's office block beyond it.
  {
    const f = HARBOURFRONT_FIELD;
    for (let z = f.minZ + 7; z <= f.maxZ - 7; z += 14) { cylinder(f.minX - 3, 5, z, .14, 10, steel); box(f.minX - 3, 8.8, z + 1.2, .12, 1.4, 2.2, [rust, navy, teal, gold][Math.round(z / 14 + 20) % 4]); solid(f.minX - 3, z, .4, .4); }
    for (const x of [f.minX + 16, f.minX + 58]) seatWall(x, f.maxZ - 1, 10, 'x', .6);
    bench(f.minX + 4, f.minZ - 2); bench(f.maxX - 30, f.minZ - 2);
    const s = HARBOURFRONT_ST_JAMES, sc = centre(s);
    wall(s, 13, brick); pitched(s, 13, 5, 'x', mat('#6d6f6c'), 1);
    for (let x = s.minX + 4; x <= s.maxX - 4; x += 8) { for (const z of [s.minZ - .14, s.maxZ + .14]) { box(x, 6.4, z, 3.4, 8.4, .28, glass); box(x, 11.2, z, 4, .5, .4, pale); } }
    for (let x = s.minX; x <= s.maxX + .1; x += 8) for (const z of [s.minZ - .3, s.maxZ + .3]) box(x, 6.5, z, 1.1, 13, .6, brick, scene, true);
    for (const dz of [-8, 8]) { cylinder(s.maxX - 8, 17, sc.z + dz, 2.2, 34, brick); cylinder(s.maxX - 8, 34.4, sc.z + dz, 2.5, 1, pale); }
    box(s.minX - .2, 5, sc.z, .4, 7, 9, glass); box(s.minX - 3, 4.6, sc.z, 6, .35, 13, steel, scene, true); for (const dz of [-6, 6]) post(s.minX - 5.6, sc.z + dz, 4.5, steel, .2); overhead({ minX: s.minX - 6, maxX: s.minX, minZ: sc.z - 6.5, maxZ: sc.z + 6.5 }, 4.4, 5);
    sign('ST JAMES POWER STATION', sc.x - 6, 9.6, s.minZ - .7, 30, 1.6, '#5a3226').rotation.y = Math.PI;
    planter(s.minX + 10, s.minZ - 3, 10, 1.4); planter(s.maxX - 22, s.minZ - 3, 10, 1.4); bench(sc.x - 6, s.minZ - 2.6); rack(s.minX - 4, s.minZ + 3, 'z'); rack(s.minX - 4, s.maxZ - 3, 'z'); lamp(s.minX - 8, s.minZ - 3); lamp(s.minX - 8, s.maxZ + 4);
    for (const [dx, dz] of [[-9, 9], [-9, -9]] as const) cafeTable(s.minX + dx, sc.z + dz, rust);
    civicBlock(HARBOURFRONT_TERMINAL_OFFICE, 14, pale, navy, false);
  }
  yield;
  // Keppel wharf. The gate: a gatehouse, raised booms and a fence either side. The apron along the quay, with the
  // rails the two gantries stand on; each gantry is four legs on bogies under a girder and a boom out over the
  // container ship lying alongside (their trolleys and boxes move: district-set-pieces.ts). Behind the rails the
  // container yard: pairs of rows with lanes between, stacked one to three high.
  {
    const w = HARBOURFRONT_WHARF, k = HARBOURFRONT_CRANES;
    hut(164.6, 128.4, 4, 4, 3, white, navy); box(172, 2.6, 123, 9, .16, .16, safety).rotation.z = .3; post(168.2, 123, 1.2, safety, .14);
    for (const [x0, x1] of [[160, 168], [186, 254]] as const) { box((x0 + x1) / 2, 1.2, 122.6, x1 - x0, 2.4, .16, steel); kit.obstacles.push({ minX: x0, maxX: x1, minZ: 122.5, maxZ: 122.7, minY: 0, maxY: 2.4 }); for (let x = x0; x <= x1; x += 4) box(x, 1.3, 122.6, .14, 2.6, .14, dark); }
    sign('KEPPEL WHARF · GATE 3', 177, 4.2, 122.6, 12, 1, '#2b4a6b').rotation.y = Math.PI; for (const dx of [-6.4, 6.4]) post(177 + dx, 122.6, 4.8, steel, .16);
    for (const dx of [-k.legX, k.legX]) box(k.x + dx, .08, (136 + 238) / 2, .5, .12, 102, steel);
    for (const z of k.zs) {
      for (const dx of [-k.legX, k.legX]) for (const dz of [-k.legZ, k.legZ]) { box(k.x + dx, 16.6, z + dz, 1.8, 33.2, 1.8, craneOrange, scene, true); solid(k.x + dx, z + dz, 2.2, 2.2); box(k.x + dx, .5, z + dz, 2.6, 1, 4.4, dark); }
      for (const dx of [-k.legX, k.legX]) { box(k.x + dx, 33.6, z, 2.6, 2.2, k.legZ * 2 + 3, craneOrange, scene, true); box(k.x + dx, 17, z, 1.2, 1.2, k.legZ * 2, craneOrange); }
      // The girder, with the boom out over the water to the west.
      box(k.x - 12, 36, z, 76, 2.4, 5, craneOrange, scene, true);
      cylinder(k.x - 6, 44, z, .6, 14, craneOrange);
      for (let n = 0; n < 6; n++) beam(new THREE.Vector3(k.x - 6, 50.6, z), new THREE.Vector3(k.x - 16 - n * 6.4, 37.4, z), .14, steel);
      for (let n = 0; n < 2; n++) beam(new THREE.Vector3(k.x - 6, 50.6, z), new THREE.Vector3(k.x + 10 + n * 8, 37.4, z), .14, steel);
      box(k.x + k.legX + 2, 32, z + 3.4, 4.4, 3, 4.4, dark);
    }
    // The landing lane under the gantries: boxes set down between the legs.
    boxes(k.x + 6, k.zs[0], 'z', 1, 1); boxes(k.x + 6, k.zs[1], 'z', 2, 4);
    // The yard.
    for (const [col, x] of [203, 224, 245].entries()) for (const [bay, z] of [143, 157.5, 172, 186.5, 201].entries()) {
      const n = (col * 5 + bay * 3) % 7;
      // The cross lane: the third bay holds one stack in the first two columns and none in the last, so the lane runs
      // through the yard without a clear view from end to end. One other bay in each column is left empty.
      if (bay === 2) { if (col < 2) boxes(x + (col ? 0 : -1.4), z, 'z', 2, col + 3); continue; }
      if (n === 0) continue;
      const high = 1 + n % 3;
      for (const dx of col === 2 ? [0] : [-1.4, 1.4]) boxes(x + dx, z, 'z', dx > 0 ? high : Math.max(1, high - 1), col + bay + (dx > 0 ? 1 : 0));
    }
    // Boxes set down in the two lanes, clear of the cross lane.
    boxes(213.5, 152, 'z', 1, 2); boxes(213.5, 191, 'z', 2, 0); boxes(234.5, 146, 'z', 2, 4); boxes(234.5, 197, 'z', 1, 1);
    for (const [x, z] of [[189, 137], [197.4, 194], [207.4, 163], [229, 181], [241, 160]] as const) { box(x, .6, z, 1.4, 1.2, 1.4, plank, scene, true); low(x, z, 1.4, 1.4, 1.2); }
    lamp(161, 144); lamp(161, 176); lamp(161, 206); lamp(196.6, 136); lamp(229, 136);
    void w;
    // The container ship: a dark hull along the quay's west face, boxes on its deck in rows and its white house aft.
    const s = HARBOURFRONT_SHIP;
    box(s.x, 2.4, s.z, s.wide, 7.6, s.long, hull, scene, true); kit.obstacles.push({ minX: s.x - s.wide / 2, maxX: s.x + s.wide / 2, minZ: s.z - s.long / 2 - 8, maxZ: s.z + s.long / 2 });
    { const bow = box(s.x, 2.8, s.z - s.long / 2 - 3, s.wide * .72, 6.8, 12, hull, scene, true); bow.rotation.y = Math.PI / 4; }
    box(s.x, 6.3, s.z, s.wide + .8, .4, s.long + .4, rust);
    for (const [row, z] of [160, 173, 186, 199, 212].entries()) for (const [n, dx] of [-7.6, -4.9, -2.2, .5, 3.2, 5.9].entries()) { if ((row === 1 || row === 3) && n < 5 && n > 0) continue; boxes(s.x + dx + .8, z, 'z', 1 + (row + n) % 3, row * 2 + n, 6.5); }
    box(s.x, 13.5, s.z + s.long / 2 - 9, s.wide - 3, 14, 12, deckWhite, scene, true); box(s.x, 21.4, s.z + s.long / 2 - 9, s.wide + 2, 1.6, 6, deckWhite); cylinder(s.x, 24.6, s.z + s.long / 2 - 5, 1.8, 6, funnel);
  }

  // Flats. Telok Blangah's blocks are slabs: a void deck you can walk through under ten or so floors, an access
  // corridor down one long face, cream walls with a band of blue or terracotta, a stair tower at each end and a water
  // tank on the roof. A lift lobby fills the middle of its foot and, under the longer blocks, a shop fills one end.
  function flats(slab: HarbourfrontSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, deck = HARBOURFRONT_SLAB_FOOT.deck, band = panels[index % panels.length], other = panels[(index + 1) % panels.length];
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
    const [lobbyFrom, lobbyTo] = HARBOURFRONT_SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, deck / 2 + .05, 0, lobbyTo - lobbyFrom, deck - .3, deep - 4.2, dark); foot(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (slab.long >= 44) {
      const middle = (HARBOURFRONT_SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - HARBOURFRONT_SLAB_FOOT.shopFrom;
      put(middle, deck / 2 + .05, 0, length, deck - .3, deep - 1.6, white); foot(HARBOURFRONT_SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 1.6, side * (deep / 2 - .55), length - 1.6, 2.2, .7, shopGlass); put(middle, 3.05, side * (deep / 2 + .3), length, .2, 1.6, index % 2 ? teal : rust); }
    }
    // The open end of the void deck: a bench, the residents' notice board by the lobby and a rack of bicycles.
    put(-half + 9, .25, -deep / 2 + 2.6, 3.2, .5, .7, wood); foot(-half + 7.4, -half + 10.6, -deep / 2 + 2.25, -deep / 2 + 2.95, .5);
    put(lobbyFrom - 2.4, 1.4, 0, .2, 1.8, 3, teal); foot(lobbyFrom - 2.5, lobbyFrom - 2.3, -1.5, 1.5, 2.3);
    if (slab.long >= 40) { for (let i = 0; i < 4; i++) put(-half + 4 + i * .9, .45, deep / 2 - 2.6, .08, .9, 1.5, steel); foot(-half + 3.6, -half + 7.1, deep / 2 - 3.4, deep / 2 - 1.8, 1); }
    if (index % 7 === 0) { const [sx, sz] = slabPoint(slab, -half + 5, deep / 2 + 2.15); sign(`BLK ${slab.number}`, sx, top - 2, sz, 7, 2.4, '#7c3a2a').rotation.y = yaw; }
  }
  yield;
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
  yield;
  /** A covered walk: a flat roof on posts along a path, the estate's own shelter from rain. It stops at a kerb. */
  function linkway(id: string) {
    const line = planPath(HARBOURFRONT_STREETS.find(street => street.id === id)!, 2);
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (kerbDistance(mx, mz) < 1) continue;
      turned(mx, 3, mz, length + .6, .25, 4.4, yaw, pale);
      const nx = -(bz - az) / length * 1.9, nz = (bx - ax) / length * 1.9;
      if (i % 2) for (const side of [-1, 1]) { box(ax + nx * side, 1.45, az + nz * side, .35, 2.9, .35, concrete); solid(ax + nx * side, az + nz * side, .5, .5); }
    }
  }
  yield;
  /** A bus stop: a glass back, a roof and a bench. `along` is the axis its back runs down, and `away` the side its
   * back is on (the side the road is not on). */
  function busStop(x: number, z: number, away: 1 | -1, along: 'x' | 'z' = 'x') {
    if (along === 'x') { box(x, 1.2, z, 8, 2.4, .3, glass); solid(x, z, 8, .3); box(x, 2.6, z - away * 1.1, 8.6, .2, 2.6, teal); box(x, .45, z - away * .8, 6, .1, .5, wood); }
    else { box(x, 1.2, z, .3, 2.4, 8, glass); solid(x, z, .3, 8); box(x - away * 1.1, 2.6, z, 2.6, .2, 8.6, teal); box(x - away * .8, .45, z, .5, .1, 6, wood); }
  }
  HARBOURFRONT_SLABS.forEach(flats);
  HARBOURFRONT_COURTS.forEach(([x, z], i) => playCourt(x, z, i));
  for (const street of HARBOURFRONT_STREETS) if (street.id.startsWith('linkway-')) linkway(street.id);

  // Bus stops with their backs to the lawn: a stop is set back from the kerb of the road it serves.
  {
    const stop = (id: string, x: number, z: number, side: 1 | -1) => {
      const road = roadLines.find(r => r.id === id)!, line = road.line; let best = { d: Infinity, x, z, tx: 1, tz: 0 };
      for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best.d) best = { d, x: ax + dx * t, z: az + dz * t, tx: dx / l, tz: dz / l }; }
      const alongX = Math.abs(best.tx) > Math.abs(best.tz), reach = road.half + 1.4;
      if (alongX) busStop(Math.round(best.x), Math.round((best.z + side * reach) * 10) / 10, side, 'x'); else busStop(Math.round((best.x + side * reach) * 10) / 10, Math.round(best.z), side, 'z');
    };
    stop('telok-blangah-road', -206, -11, 1); stop('telok-blangah-road', -58, -16, 1); stop('telok-blangah-road', 80, -12, 1); stop('telok-blangah-road', 206, -15, 1);
    stop('telok-blangah-heights', -150, -165, -1); stop('telok-blangah-drive', -93, -80, 1); stop('seah-im-road', 150, -127, -1); stop('mount-faber-road', 17, -144, 1);
    stop('harbourfront-avenue', -220, 67, -1);
  }

  // Along the marina's promenade, the park connector and the lawn's walks: a lamp on one side and, every other
  // time, a bench on the other.
  for (const id of ['marina-promenade', 'faber-connector', 'green-walk', 'gateway-walk']) {
    const walk = HARBOURFRONT_STREETS.find(s => s.id === id)!;
    along(planPath(walk, 2), 24, 9, (px, pz, nx, nz, yaw, n) => {
      const out = id === 'marina-promenade' ? (shoreDistance(px + nx * 3, pz + nz * 3) > shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1) : 1;
      const lx = px + nx * (walk.width / 2 + 1) * out, lz = pz + nz * (walk.width / 2 + 1) * out, bx = px + nx * (walk.width / 2 + 1.3) * out + Math.cos(yaw) * 5, bz = pz + nz * (walk.width / 2 + 1.3) * out - Math.sin(yaw) * 5;
      if (free(lx, lz, 1.2, 0, id)) lamp(lx, lz);
      if (n % 2 && free(bx, bz, 1.6, 0, id)) { turned(bx, .25, bz, 3, .5, .7, yaw, wood); turnedSolid(bx, bz, 3, .7, yaw, .5); }
    });
  }

  // Trees. Royal palms and yellow rain trees along the cruise quay's inland side and round Maritime Square; coconut
  // palms on Keppel Bay's banks and among the Caribbean blocks; rain trees over Telok Blangah green; the roads' own
  // trees behind their pavements; one each side of every block; and the lawns the plan left bare.
  {
    for (let x = -150; x <= -30; x += 16) palm(x, 118.6, 9, 'royal', true);
    for (const [x, z] of [[-141, 66], [-141, 99], [-126, 76], [-126, 112], [-158, 90], [-158, 112], [-212, 86], [-226, 112], [-228, 150], [-226, 190], [-244, 112], [-244, 152], [-246, 196]] as const) palm(x, z, 8 + Math.abs(x + z) % 3, 'coconut');
    for (const [x, z] of [[-236, 46], [-206, 46], [-176, 30], [-170, -2], [-240, -4], [-196, 0]] as const) shade(x, z, 11, 'rain-tree');
    for (const [n, street] of roads.entries()) {
      const line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 2.6;
      yield 'street trees';
      along(line, 26, 13, (px, pz, nx, nz, _yaw, k) => { const side = k % 2 ? 1 : -1; shade(px + nx * offset * side, pz + nz * offset * side, 9 + k % 3, n % 2 ? 'yellow-rain-tree' : 'rain-tree'); });
    }
    for (const [i, slab] of HARBOURFRONT_SLABS.entries()) for (const [u, v] of [[-slab.long / 4, -slab.deep / 2 - 7], [slab.long / 4, slab.deep / 2 + 8]] as const) { const [tx, tz] = slabPoint(slab, u, v); shade(tx, tz, 9 + i % 3, i % 3 ? 'rain-tree' : 'tembusu'); }
    for (let gx = -246; gx < 250; gx += 18) for (let gz = -206; gz < 130; gz += 18) {
      if (gz === -206) yield 'trees';
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 10, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 10;
      // The hill's foot is the thickest: young jelutong and jelawai among the tembusu.
      const foot = tx < -140 && tz < -140;
      shade(tx, tz, 9 + Math.abs(gx + gz) % 5, foot ? (gx + gz) % 2 ? 'jelutong-young' : 'jelawai-jaha' : (gx + gz) % 3 ? (gx + gz) % 2 ? 'tembusu' : 'rain-tree' : 'yellow-rain-tree', false, foot ? 7 : 9);
    }
  }

  // Beyond the district's edges, out of anyone's reach. North-west: Mount Faber itself, a wooded hill with the cable
  // car's upper station on its peak. South: Sentosa across the harbour, a low green island with the boardwalk and
  // the monorail running on to it and the cable car's far station.
  {
    const far = (name: string, xs: number[], zs: number[], height: (x: number, z: number) => number, tones: [string, string]) => {
      const positions: number[] = [], colors: number[] = [], indices: number[] = [], a = new THREE.Color(tones[0]), b = new THREE.Color(tones[1]), flat = new THREE.Color('#6e855b');
      zs.forEach((z, j) => xs.forEach((x, i) => {
        // Low ground takes the colour of the edge scenery's own ground, so the hill has no outline where it meets it.
        const y = height(x, z), mix = .5 + .5 * Math.sin(x * .13 + z * .21) * Math.cos(x * .07 - z * .11), tone = flat.clone().lerp(a.clone().lerp(b, mix), Math.min(1, Math.max(0, y / 10)));
        positions.push(x, y, z); colors.push(tone.r, tone.g, tone.b);
        if (i + 1 < xs.length && j + 1 < zs.length) { const n = j * xs.length + i; indices.push(n, n + xs.length, n + 1, n + xs.length + 1, n + 1, n + xs.length); }
      }));
      const g = geo(new THREE.BufferGeometry()); g.setIndex(indices); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.computeVertexNormals();
      const m = mat('#ffffff', .97); m.vertexColors = true; m.flatShading = true;
      const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.raycast = () => {}; mesh.userData.coverMetricIgnore = mesh.userData.boundaryScenery = mesh.userData.noShadowCast = true; scene.add(mesh);
    };
    const range = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
    const px = cableX(C.peak.z), pz = C.peak.z;
    const faber = (x: number, z: number) => Math.min(1, Math.max(0, (-224 - z) / 50)) * (C.peak.y - 2) * Math.exp(-(((x - px) / 190) ** 2 + ((z - pz) / 95) ** 2)) * (1 + .06 * Math.sin(x * .09) * Math.cos(z * .12)) - .2;
    far('mount-faber-far', range(-640, 80, 24), range(-500, -224, 23), faber, ['#4c7343', '#6a8d55']);
    box(px, C.peak.y + 1.4, pz, 16, 6, 12, white); box(px, C.peak.y + 4.8, pz, 19, .6, 15, navy); box(px, C.peak.y + 1.4, pz + 6.1, 10, 3, .3, dark);
    const island = (x: number, z: number) => Math.min(1, Math.max(0, (z - 318) / 30)) * 20 * Math.exp(-(((z - 420) / 70) ** 2)) * (.65 + .35 * Math.sin(x * .021 + 1.3)) - .6;
    far('sentosa-far', range(-420, 520, 40), range(318, 560, 22), island, ['#4f7a48', '#7b9a5c']);
    box(109, -.05, 290, 14, .18, 84, plank); piles(109, 252, 330, 5.6, wood, 12);
    box(123, HARBOURFRONT_MALL_ROOF + 1.6, 300, 1, 1.3, 80, concrete); for (const z of [264, 296, 328]) box(123, (HARBOURFRONT_MALL_ROOF - 1) / 2, z, 1.4, HARBOURFRONT_MALL_ROOF + 1, 1.4, concrete);
    box(cableX(C.far.z), (C.far.y + 3) / 2, C.far.z + 4, 14, C.far.y + 3, 12, white); box(cableX(C.far.z), C.far.y + 3.6, C.far.z + 4, 17, .6, 15, rust);
    for (const [x, w, h] of [[-150, 60, 16], [30, 44, 22], [200, 70, 14], [330, 40, 18]] as const) { box(x, h / 2 + 4, 392, w, h + 8, 20, pale); box(x, h + 8.4, 392, w + 2, .8, 22, rust); for (let y = 12; y < h + 6; y += 4) box(x, y, 381.8, w - 4, 2, .4, glass); }
  }

  const pedestrians = ['#eae8da', '#6f95a6', '#a8563a', '#5b8a4c'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-120 + index * 26, 126, shirt, skin, dark), walker(109 - 3 + index * 2, 144 + index * 11, shirt, skin, dark)]);
  const car = kit.car(mat('#7d97a4'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(HARBOURFRONT_STAMPS, orange);
  scene.userData.districtFeatures = ['curved-harbour-shore', 'marina-pontoon-and-yachts', 'leaning-glass-towers', 'cable-through-tower-station', 'harbour-cable-pylon', 'cable-span-cabins', 'arcaded-ferry-mall', 'wave-vault-hall', 'boarding-gangways', 'raked-liner-hull', 'ferry-jetty',
    'white-wave-retail-frontage', 'mall-galleries-round-a-court', 'rooftop-water-deck', 'roof-monorail-station', 'monorail-beam-over-water', 'promenade-seat-tiers', 'boardwalk-over-water', 'brick-power-station-chimneys', 'portal-gantry-boom', 'container-ship-alongside', 'container-yard-rows',
    'highway-viaduct', 'ridge-terraces', 'hawker-hall', 'bus-interchange-hall', 'warehouse-loading-doors', 'tiered-roof-mosque', 'void-deck-columns', 'covered-linkways', 'bent-roads', 'far-hill-and-island'];
  scene.userData.referenceFeatures = ['vivocity-white-waterfront-balcony-rails', 'vivocity-restaurant-colonnade-pergola'];

  const ground = buildCoastalGround(); scene.add(ground.mesh);
  scene.userData.groundDesign = { type: 'level-quay-and-wooded-ridge', sources: COASTAL_GROUND_SOURCES, surveyed: false };
  yield;
  // Levolution (docs/LEVOLUTION.md): the inspection canopy inside the wharf's gate comes down.
  stageCanopy(kit, 'gate-canopy', 216, 135, 12, 5);
  yield;
  // The coach shelter on the cruise centre's forecourt comes down (the cruise centre's arena); the awning beside the
  // taxi stand and then the event tent in VivoCity's court come down (the large arena). All three stand on the line
  // half way between the teams' starts, so that neither side loses more by it.
  stageCanopy(kit, 'coach-awning', -65, 65, 8, 5);
  stageCanopy(kit, 'stand-awning', 120.5, 56, 4, 8);
  yield;
  // The tent stands clear of the flights that cross the court overhead: its posts stop a walker at any height.
  stageCanopy(kit, 'court-tent', 32, 56, 8, 5);
  yield;
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('harbourfront', [HARBOURFRONT_SPAWN, ...HARBOURFRONT_STAMPS, ...arenaPoints('harbourfront')]);
  const fits = (x: number, z: number, r: number) => onLand(x, z) && !keepClear.some(k => within(k, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const vergeSpecies = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, vergeSpecies[t.species], true);
  });
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }

  const m = HARBOURFRONT_MALL, { c, mc } = mallParts(m), cc = centre(c), levels = [...HARBOURFRONT_MALL_FLOORS, HARBOURFRONT_MALL_ROOF], [g1, g2] = HARBOURFRONT_MALL_FLOORS, roof = HARBOURFRONT_MALL_ROOF;
  const cableFrom = C.peak.z, cableSpan = C.far.z - C.peak.z;
  const world = withVerticalPlaces(yield* kit.finishSteps({
    car, stamps,
    // A material some of whose boxes cast a shadow has all of them cast one, so that it is one draw and not two.
    beforeBatch() {
      const casting = new Set<string>(), plain = scene.children.filter((child): child is THREE.Mesh => child instanceof THREE.Mesh && !Array.isArray(child.material) && (child.geometry.type === 'BoxGeometry' || child.geometry.type === 'CylinderGeometry'));
      const key = (mesh: THREE.Mesh) => `${mesh.geometry.uuid}:${(mesh.material as THREE.Material).uuid}`;
      for (const mesh of plain) if (mesh.castShadow) casting.add(key(mesh));
      for (const mesh of plain) if (casting.has(key(mesh))) mesh.castShadow = true;
    },
    animate(time: number) {
      cabins.forEach((cabin, index) => {
        const travel = (time * 6 + index * cableSpan * 2 / cabins.length) % (cableSpan * 2), z = cableFrom + (travel < cableSpan ? travel : cableSpan * 2 - travel);
        cabin.position.set(cableX(z) + (travel < cableSpan ? 2.6 : -2.6), cableY(z), z);
      });
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = 140 + ((time * .9 + index * 9) % 50); person.rotation.y = Math.PI; }
        else { person.position.x = -150 + ((time * 1.3 + index * 27) % 140); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [{
    id: 'vivocity-inhabited-podium', name: 'VivoCity galleries and Sky Park',
    note: 'Two galleries of shops round VivoCity\'s open court and the Sky Park on its roof, reached by flights across the court, steps from the promenade to the waterfront balcony and a long stair up the east face to the Sentosa Express. Interior layout and levels are authored, not surveyed.',
    floors: [
      ...levels.flatMap(y => [
        { id: `mall${y}-north`, x: mc.x, z: (m.minZ + c.minZ) / 2, y, width: mc.w, depth: c.minZ - m.minZ, color: '#e6e4da', supports: false },
        { id: `mall${y}-south`, x: mc.x, z: (c.maxZ + m.maxZ) / 2, y, width: mc.w, depth: m.maxZ - c.maxZ, color: '#e6e4da', supports: false },
        { id: `mall${y}-west`, x: (m.minX + c.minX) / 2, z: cc.z, y, width: c.minX - m.minX, depth: cc.d, color: '#e6e4da', supports: false },
        { id: `mall${y}-east`, x: (c.maxX + m.maxX) / 2, z: cc.z, y, width: m.maxX - c.maxX, depth: cc.d, color: '#e6e4da', supports: false },
      ]),
      { id: 'express-landing', x: EXPRESS.x + .35, z: (m.minZ + EXPRESS.toZ) / 2, y: roof, width: EXPRESS.half * 2 + 1.5, depth: EXPRESS.toZ - m.minZ, color: '#d6d3c6' },
    ],
    connections: [
      { id: 'court-steps', from: { x: c.maxX - 3, z: c.minZ + 20, y: 0 }, to: { x: c.maxX - 3, z: c.minZ, y: g1 }, width: 5, stairs: true },
      { id: 'court-flight', from: { x: cc.x - 12, z: c.minZ, y: g1 }, to: { x: cc.x - 12, z: c.maxZ, y: g2 }, width: 4, stairs: true },
      { id: 'sky-flight', from: { x: cc.x + 12, z: c.maxZ, y: g2 }, to: { x: cc.x + 12, z: c.minZ, y: roof }, width: 4, stairs: true },
      { id: 'promenade-steps', from: { x: STEPS.x, z: m.maxZ + STEPS.run, y: 0 }, to: { x: STEPS.x, z: m.maxZ, y: g1 }, width: STEPS.half * 2 - .2, stairs: true },
      { id: 'express-stair', from: { x: EXPRESS.x, z: EXPRESS.fromZ, y: 0 }, to: { x: EXPRESS.x, z: EXPRESS.toZ, y: roof }, width: EXPRESS.half * 2, stairs: true },
    ],
    fixtures: [
      ...HARBOURFRONT_MALL_FLOORS.flatMap(y => [(m.minX + c.minX) / 2, (c.maxX + m.maxX) / 2].map((x, i) => ({ x, y: y + 1.4, z: cc.z + (i ? 23 : -23), width: 5, height: 2.8, depth: 8, color: '#8fa3ab' }))),
      { x: mc.x - 12, y: g1 + 1.2, z: (m.minZ + c.minZ) / 2, width: 4, height: 2.4, depth: 3, color: '#2f6b78' },
    ],
  }]);
  const dispose = world.dispose;
  world.dispose = () => { ground.dispose(); streetGround.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
