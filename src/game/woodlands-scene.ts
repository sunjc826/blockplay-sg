import { faceUp } from './face-up';
import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { isCarSized, parkCar } from './parked-cars';
import { clearOfPassages } from './passages';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RAIL_ROUTES } from './rail-routes';
import { addRailTerminals } from './rail-stations';
import { WOODLANDS_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalRoutes } from './vertical-routes';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { slabPoint } from './yishun-layout';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { deckRect, insideWoodlandsStrait, insideWoodlandsWater, offsetRing, shoreDistance, woodlandsWaterRows, WOODLANDS_888_PLAZA, WOODLANDS_AREAS, WOODLANDS_BANK, WOODLANDS_CAUSEWAY, WOODLANDS_CHECKPOINT_HALL, WOODLANDS_CIVIC, WOODLANDS_CIVIC_SQUARE, WOODLANDS_COURTS, WOODLANDS_DECKS, WOODLANDS_EVENT_LAWN, WOODLANDS_FIELD, WOODLANDS_FITNESS, WOODLANDS_INTERCHANGE, WOODLANDS_JETTY_PLAZA, WOODLANDS_KERBED, WOODLANDS_LAND, WOODLANDS_LANES, WOODLANDS_MALL, WOODLANDS_MALL_FLOORS, WOODLANDS_MALL_RING, WOODLANDS_MARSILING_MALL, WOODLANDS_MARSILING_STATION, WOODLANDS_MOSQUE, WOODLANDS_PARK, WOODLANDS_PARK_CAFE, WOODLANDS_PARK_PAVILION, WOODLANDS_PARK_TOWER, WOODLANDS_PAVILION, WOODLANDS_PLAY, WOODLANDS_POND, WOODLANDS_POND_OUTLINE, WOODLANDS_SLABS, WOODLANDS_SLAB_FOOT, WOODLANDS_SLIDES, WOODLANDS_STAND, WOODLANDS_STATION, WOODLANDS_STATION_PLAZA, WOODLANDS_STRAITS, WOODLANDS_STREETS, WOODLANDS_STREET_LAND, WOODLANDS_TEL, WOODLANDS_TRAIN_CHECKPOINT, WOODLANDS_VIADUCT, WOODLANDS_WOODS_SQUARE, type Rect, type WoodlandsSlab } from './woodlands-layout';
export { WOODLANDS_KERBED, WOODLANDS_MAP_ROADS } from './woodlands-layout';

// On the plaza at the foot of the jetty, looking north down it at Johor across the strait.
export const WOODLANDS_SPAWN = { x: 16, z: -148, yaw: 0 };
export const WOODLANDS_BOUNDS = { minX: -260, maxX: 260, minZ: -225, maxZ: 170, groundHeight: WOODLANDS_KERBED.height };
export { WOODLANDS_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Woodlands, rebuilt in December 2026 from the `town` level plan (src/plans/woodlands-town.ts).
 * North is -z. The Johor Strait runs along the north with the Causeway out across it from Woodlands Checkpoint, the
 * railway on its shoulder; Woodlands Waterfront Park and its jetty are east of the checkpoint and Admiralty Park is
 * round Sungei Cina's mouth beyond. The North-South Line's viaduct crosses the middle from Marsiling station to
 * Woodlands station, where Causeway Point, the Civic Centre, the bus interchange and Woods Square stand round the
 * station's plaza; Marsiling Park, the stadium and blocks of flats fill the rest. The ground is data in
 * woodlands-layout.ts. Causeway Point's silver-clad arcade over a stone-tiled edge and a stainless rail is the one
 * reviewed feature. Everything else is drawn from general knowledge (docs/WOODLANDS.md).
 */
export function buildWoodlandsScene() { return takeAllSteps(buildWoodlandsSteps()); }
/** `buildWoodlandsScene`, able to stop between its parts. */
export function* buildWoodlandsSteps() {
  const kit = createSceneKit({ look: 'heartland',
    background: '#cbdae1', fogNear: 300, fogFar: 940,
    sun: { x: 140, y: 210, z: 120 }, shadow: { extent: 270, far: 700 },
    hemisphere: { sky: '#f3f9fb', ground: '#767a66', intensity: 1.84 },
  });
  const { scene, box, cylinder, blob, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#eae8da'), pale = mat('#e5dfd1'), stone = mat('#b5b4ab'), concrete = mat('#adaca2'), dark = mat('#36434a');
  const sea = kit.water('strait'), pondWater = kit.water('pond', { relief: .25 });
  const wood = mat('#7b6148'), plank = mat('#9c7c57'), leaf = mat('#4e7444'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const teal = mat('#2f6b78'), rust = mat('#a8563a'), navy = mat('#2b4a6b'), safety = mat('#d8a02a'), gold = mat('#c59a34', .42, .55), ballast = mat('#8d8a80');
  const glass = mat('#6f95a6', .22, .32), steel = roundMetalBars(mat('#b0b8bb', .28, .55)), busRed = mat('#b8342c'), cladding = mat('#65808a'), silver = mat('#c0c4c4', .4, .5);
  const greenTile = mat('#3f6b4c'), dome = mat('#2f6da0', .5, .3), brown = mat('#9d5b25');
  // The flats' bands: cream walls with a green or a maroon band, block by block.
  const panels = ['#c9a48f', '#e8e2d2', '#7f9a84', '#e8e2d2', '#a8574a'].map(color => mat(color));
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['kopitiam', 'provisionShop', 'clinic', 'salon', 'tuition', 'bakery'];

  // Ground. The district is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways
  // a kerb down, with kerbs, verges, footways and road paint. Every square and walk of the plan is laid flat on the
  // grass and, like the grass, stops at the kerb (woodlands-layout.ts). Flat layers a few centimetres apart flicker
  // from across the district, so each is also pulled towards the camera.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, WOODLANDS_KERBED, {
    key: 'woodlands', land: WOODLANDS_STREET_LAND, tarmac: mat('#575d60', .9), water: insideWoodlandsWater,
    within: (x, z) => Math.abs(x) < 258 && z < 168 && z > -228,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const turf = layer('#9db476', 1), sand = layer('#d8cda6', 1), square = layer('#c6bfae', 2), pavement = layer('#bdbcae', 3), lane = layer('#d8cfb6', 4), rubber = layer('#b06a4a', 4), tarmac = layer('#575d61', 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  const centre = (r: Rect) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, d: r.maxZ - r.minZ });
  // The land is one sheet with the strait's two sheets and the pond cut out of it; the causeway is the land between
  // the two, and the far shore the land beyond them.
  {
    const land = shapeOf(WOODLANDS_LAND); land.holes.push(...WOODLANDS_STRAITS.map(shapeOf), shapeOf(WOODLANDS_POND_OUTLINE));
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#7c9560'));
    // Its outline, with the water and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  // The strait: banks that fall from the top of the shore to the water, on the Singapore side, the far side and both
  // sides of the causeway, a flat bed under it and the water itself. With a bed of its own the strait is water over a
  // basin the district carved (water-beds), so none is generated for it; the pond in Marsiling Park is a different
  // water, and gets the generated bed. Nobody goes down the bank: rocks or a rail line its top, and the water is
  // collision from shore to shore except under the jetty and the boardwalk.
  {
    const b = WOODLANDS_BANK, positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const tones = ['#86a25c', '#8f8a72', '#77786a'].map(color => new THREE.Color(color));
    for (const outline of WOODLANDS_STRAITS) {
      const rings = [outline, offsetRing(outline, -(b.run - .6)), offsetRing(outline, -(b.run + 2.4))], heights = [-.02, b.surface + .1, b.bed], from = positions.length / 3, n = outline.length;
      for (let i = 0; i < n; i++) rings.forEach((ring, k) => { positions.push(ring[i][0], heights[k], ring[i][1]); colors.push(tones[k].r, tones[k].g, tones[k].b); });
      for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = from + i * 3 + k, c = from + (i + 1) % n * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
    }
    const banks = geo(new THREE.BufferGeometry()); banks.setIndex(indices);
    banks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); banks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); faceUp(banks);
    const earth = mat('#ffffff', .96); earth.vertexColors = true; earth.side = THREE.DoubleSide;
    const slopes = new THREE.Mesh(banks, earth); slopes.name = 'woodlands-strait-banks'; slopes.receiveShadow = true; slopes.userData.waterBed = b.surface; scene.add(slopes);
    const sheetOf = (inset: number, y: number) => { const parts = WOODLANDS_STRAITS.map(outline => { const g = new THREE.ShapeGeometry(shapeOf(offsetRing(outline, -inset))); return g.index ? g.toNonIndexed() : g; }); const whole = mergeGeometries(parts, false)!.rotateX(-Math.PI / 2).translate(0, y, 0); parts.forEach(g => g.dispose()); return geo(whole); };
    const floor = new THREE.Mesh(sheetOf(b.run + 2, b.bed - .02), mat('#6f7462', .96)); floor.name = 'woodlands-strait-bed'; floor.userData.waterBed = b.surface; scene.add(floor);
    const sheet = new THREE.Mesh(sheetOf(b.run - 1.2, b.surface), sea); sheet.name = 'woodlands-strait-water'; sheet.receiveShadow = true; sheet.userData.rainContact = 'water'; scene.add(sheet);
    // The pond's sheet is a fan from its middle, so that no face lies along the kerb.
    const fan = geo(new THREE.BufferGeometry()), rim = WOODLANDS_POND_OUTLINE;
    fan.setAttribute('position', new THREE.Float32BufferAttribute([WOODLANDS_POND.x, .02, WOODLANDS_POND.z, ...rim.flatMap(([x, z]) => [x, .02, z])], 3));
    fan.setIndex(rim.flatMap((_, i) => [0, (i + 1) % rim.length + 1, i + 1])); fan.computeVertexNormals();
    const pond = new THREE.Mesh(fan, pondWater); pond.receiveShadow = true; pond.userData.rainContact = 'water'; scene.add(pond);
  }
  for (const row of woodlandsWaterRows()) kit.obstacles.push({ ...row, maxY: .2 });

  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number) {
    const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  const roads = WOODLANDS_STREETS.filter(street => street.kind === 'road');
  const C = WOODLANDS_CAUSEWAY;
  for (const lawn of [WOODLANDS_FIELD, WOODLANDS_EVENT_LAWN]) flat(rectOutline(lawn), turf, .002);
  // Marsiling Park's lawn, with the pond a hole in it: ground under the pond's sheet would make it water drawn on a lawn.
  { const lawn = shapeOf(rectOutline(WOODLANDS_PARK)); lawn.holes.push(shapeOf(WOODLANDS_POND_OUTLINE)); const part = new THREE.ShapeGeometry(lawn).rotateX(-Math.PI / 2).translate(0, .002, 0); pieces.set(turf, [...pieces.get(turf) ?? [], part.index ? part.toNonIndexed() : part]); }
  for (const p of [WOODLANDS_PLAY, WOODLANDS_SLIDES]) flat(rectOutline(around(p.x, p.z, 9)), sand, .003);
  for (const area of WOODLANDS_AREAS) flat(planOutline(area), square, .004);
  // The causeway's embankment is paved from parapet to parapet, and the far shore's apron beyond it.
  flat(rectOutline({ minX: C.west + .6, maxX: C.east - .6, minZ: -240, maxZ: -147 }), square, .004);
  for (const [x, z] of WOODLANDS_COURTS) flat([[x - 9, z - 7], [x + 9, z - 7], [x + 9, z + 7], [x - 9, z + 7]], rubber, .014);
  flat(rectOutline(around(WOODLANDS_FITNESS.x, WOODLANDS_FITNESS.z, 5)), rubber, .014);
  // Under every block the void deck is paved, with an apron a metre wide round it.
  for (const block of WOODLANDS_SLABS) flat(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => slabPoint(block, a * (block.long / 2 + 1), b * (block.deep / 2 + (b > 0 ? 2.4 : 1)))), pavement, .006);
  for (const street of WOODLANDS_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), lane, .012);
  // The bus bays are tarmac.
  flat(rectOutline({ ...WOODLANDS_INTERCHANGE, minZ: WOODLANDS_INTERCHANGE.minZ - 3, maxZ: WOODLANDS_INTERCHANGE.maxZ - 9 }), tarmac, .016);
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
  /** A stone seat wall, waist high. */
  const seatWall = (x: number, z: number, length: number, along: 'x' | 'z' = 'x', h = 1.1) => { const [w, d] = along === 'x' ? [length, .7] : [.7, length]; box(x, h / 2, z, w, h, d, stone, scene, true); low(x, z, w, d, h); };
  /** A rack of bicycles: hoops with a few frames leaning in them, hip high. */
  const rack = (x: number, z: number, along: 'x' | 'z' = 'x') => {
    for (let i = -2; i <= 2; i++) { const [px, pz] = along === 'x' ? [x + i * .9, z] : [x, z + i * .9]; box(px, .45, pz, along === 'x' ? .08 : 1.5, .9, along === 'x' ? 1.5 : .08, steel); if (i % 2) box(px + (along === 'x' ? .2 : 0), .55, pz + (along === 'x' ? 0 : .2), along === 'x' ? .12 : 1.6, .6, along === 'x' ? 1.6 : .12, i > 0 ? rust : teal); }
    low(x, z, along === 'x' ? 4.4 : 1.6, along === 'x' ? 1.6 : 4.4, 1);
  };
  /** A small building you cannot enter: a kiosk, a booth. It stops nothing above its roof. */
  const hut = (x: number, z: number, w: number, d: number, h: number, wallMat: THREE.Material, roof: THREE.Material) => { box(x, h / 2, z, w, h, d, wallMat, scene, true); box(x, h + .15, z, w + .8, .3, d + .8, roof); kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: 0, maxY: h + .3 }); };
  /** A lamp on a tall post. */
  const lamp = (x: number, z: number) => { cylinder(x, 3.2, z, .16, 6.4, dark); box(x, 6.2, z, .8, .3, .8, pale); solid(x, z, .5, .5); };
  /** A stone table with four stools, as under a void deck or in a hawker centre: waist high. */
  const table = (x: number, z: number) => { cylinder(x, .4, z, .8, .8, stone); low(x, z, 1.7, 1.7, .8); };
  /** A vehicle standing still: a bus, a lorry, a taxi. */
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
    pitched(r, h, Math.min(c.w, c.d) * .28, ridge, roofMat, 1);
    if (ridge === 'x') bench(c.x, c.z); else bench(c.x, c.z, 'z');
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
  // Hardpoint rings and the strips of ground where the arenas' teams start (district-team-arenas.ts).
  const CLEAR_FOR_MATCHES: readonly Rect[] = [{ minX: -68, maxX: -62, minZ: -153, maxZ: -115 }, { minX: 85, maxX: 91, minZ: -149, maxZ: -118 },
    // Marsiling Mall's arena: the two strips where its teams start, either side of the hawker centre and the station.
    { minX: -163, maxX: -147, minZ: -24, maxZ: 39 }, { minX: -76, maxX: -70, minZ: -23, maxZ: 39 },
    // The large arena: under the viaduct's north side, and the lawn south of Avenue 5.
    { minX: 20, maxX: 84, minZ: 9, maxZ: 13.5 }, { minX: 8, maxX: 82, minZ: 115, maxZ: 120 },
    ...([[16, -155], [16, -139], [16, -122], [-117, -6], [-116, 19], [-110, 40], [14, 64], [60, 64], [98, 62]] as const).map(([x, z]) => around(x, z, 6))];
  /** Ground a tree must keep off: the paved squares, the field, the play sand, the gateways and where a player arrives. */
  const keepClear: readonly Rect[] = [...WOODLANDS_AREAS.map(area => boundsOf(area.outline)), WOODLANDS_FIELD, WOODLANDS_EVENT_LAWN, around(WOODLANDS_PLAY.x, WOODLANDS_PLAY.z, 10), around(WOODLANDS_SLIDES.x, WOODLANDS_SLIDES.z, 10), around(WOODLANDS_FITNESS.x, WOODLANDS_FITNESS.z, 6),
    around(235, 32, 7), around(223, 32, 5), around(235, -10, 7), around(223, -10, 5), around(0, 130, 7), around(0, 118, 5), around(WOODLANDS_SPAWN.x, WOODLANDS_SPAWN.z, 6), ...CLEAR_FOR_MATCHES,
    { minX: C.west - 2, maxX: C.east + 2, minZ: -240, maxZ: -80 }, around(WOODLANDS_POND.x, WOODLANDS_POND.z, WOODLANDS_POND.rx + 2),
    ...WOODLANDS_DECKS.map(b => { const r = deckRect(b); return b.axis === 'z' ? { ...r, minX: r.minX - 2.5, maxX: r.maxX + 2.5, minZ: r.minZ - 7, maxZ: r.maxZ + 7 } : { ...r, minZ: r.minZ - 2.5, maxZ: r.maxZ + 2.5, minX: r.minX - 7, maxX: r.maxX + 7 }; })];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS['woodlands'].flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const treeSpots: PlanPoint[] = [];
  const walkLines = WOODLANDS_STREETS.filter(street => street.kind === 'walk').map(street => ({ id: street.id, half: street.width / 2, line: planPath(street, 3) }));
  const offWalks = (x: number, z: number, r: number, own?: string) => !walkLines.some(({ id, half, line }) => id !== own && lineDistance(line, x, z) < (own ? half + 1.6 : r));
  const onLand = (x: number, z: number, shore = 2.6) => Math.abs(x) < 254 && z < 164 && z > -216 && !insideWoodlandsWater(x, z) && shoreDistance(x, z) > shore;
  /** Open sky kept over the stadium's field, the waterfront's event lawn, a lawn in Marsiling Park and the lawn beside
   * the mosque: nothing tall stands there, so that a parachute has a clear column down (paratrooper-districts.test.ts)
   * and a helicopter can be parked and lift off (range-field.ts). */
  const OPEN_SKY = [{ x: 194, z: 66, r: 38 }, { x: 85, z: -134, r: 17 }, { x: -146, z: 54, r: 13 }, { x: -194, z: -66, r: 13 }] as const;
  /** Whether something may stand here: on land, off every road, walk, stamp, anchor and arrival, and clear of what is built. */
  const free = (x: number, z: number, room = 1.5, walk = 3.2, own?: string) => onLand(x, z) && kerbDistance(x, z) > 1.5 && clearOfPassages('woodlands', x, z, room) && !OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r)
    && !keepClear.some(r => within(r, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room)
    && !WOODLANDS_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) && !nearAnchor(x, z) && offWalks(x, z, walk, own);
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
  const palm = (x: number, z: number, height: number, species: 'royal' | 'sealing-wax' | 'footstool' | 'cycad' | 'tree-fern' | 'coconut' | 'nibong' = 'coconut') => {
    if (!free(x, z, 1.6, 2.4) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 5)) return false;
    kit.palm(species, x, z, height); solid(x, z, .6, .6); treeSpots.push([x, z]); return true;
  };

  // The shore. Along the jetty's plaza the top of the bank is a sea wall under a steel rail; everywhere else on the
  // Singapore side it is a line of rocks, with gingers and heliconias on the slope below and nibong palms round
  // Sungei Cina's mouth. Both stop a walker, and open only where the jetty and the boardwalk set off.
  {
    const positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const grey = new THREE.Color('#8d8b82'), wetRock = new THREE.Color('#6f7069');
    const decks = WOODLANDS_DECKS.map(b => { const r = deckRect(b); return b.axis === 'z' ? { ...r, minX: r.minX - .6, maxX: r.maxX + .6, minZ: r.minZ - 1.5, maxZ: r.maxZ + 1.5 } : { ...r, minZ: r.minZ - .6, maxZ: r.maxZ + .6, minX: r.minX - 1.5, maxX: r.maxX + 1.5 }; });
    const open = (x: number, z: number) => decks.some(r => within(r, x, z));
    const railed = (x: number) => x > -34 && x < 66;
    for (const outline of WOODLANDS_STRAITS) {
      const rings = [offsetRing(outline, -1.1), offsetRing(outline, -.2), offsetRing(outline, .9)], from = positions.length / 3, n = outline.length;
      for (let i = 0; i < n; i++) {
        const [x] = outline[i], crest = .42 + .2 * Math.sin(x * 1.7 + i) * Math.cos(x * .61);
        rings.forEach((ring, k) => { positions.push(ring[i][0], [-.5, crest, -.02][k], ring[i][1]); const tone = (k ? grey : wetRock).clone().multiplyScalar(.9 + .1 * Math.sin(x * 2.3 + k)); colors.push(tone.r, tone.g, tone.b); });
      }
      for (let i = 0; i < n; i++) {
        const [ax, az] = outline[i], [bx, bz] = outline[(i + 1) % n], mx = (ax + bx) / 2, mz = (az + bz) / 2, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
        // The Singapore shore only: the causeway has its parapets and the far shore is beyond anyone's reach.
        if (Math.abs(mx) > 262 || mz < -210 || (mx > C.west - 1 && mx < C.east + 1) || open(mx, mz)) continue;
        if (railed(mx)) {
          turned(mx, .25, mz, length + .2, .5, .6, yaw, stone); turned(mx, 1.1, mz, length + .2, .08, .08, yaw, steel); turned(mx, .75, mz, length + .2, .06, .06, yaw, steel); turned(ax, .8, az, .1, .7, .1, yaw, steel);
          turnedSolid(mx, mz, length + .2, .6, yaw, 1.15);
          continue;
        }
        for (let k = 0; k < 2; k++) { const a = from + i * 3 + k, c = from + (i + 1) % n * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
        turnedSolid(mx, mz, length + .2, 1.8, yaw, .8);
      }
      // Planting on the slope, every few metres: nibong round the inlet, gingers and heliconias elsewhere.
      const slope = offsetRing(outline, -1.9);
      for (let i = 1; i < n; i += 2) {
        const [x, z] = slope[i]; if (open(x, z) || Math.abs(x) > 256 || z < -205 || (x > C.west - 3 && x < C.east + 3) || railed(x)) continue;
        if (x > 144 && x < 210 && z > -140) kit.palm('nibong', x, z, 4 + i % 3, -.4); else kit.plant(i % 3 ? 'heliconia' : 'torch-ginger', x, z, i % 3 ? 1.7 : 2.4, -.4);
        yield;
      }
    }
    const rocks = geo(new THREE.BufferGeometry()); rocks.setIndex(indices);
    rocks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); rocks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); rocks.computeVertexNormals();
    const rock = mat('#ffffff', .95); rock.vertexColors = true; rock.flatShading = true; rock.side = THREE.DoubleSide;
    const bund = new THREE.Mesh(rocks, rock); bund.name = 'woodlands-shore-rocks'; bund.castShadow = bund.receiveShadow = true; scene.add(bund);
  }

  // The Causeway. A stone parapet down each side of the embankment, lamps between the road and the railway, and the
  // railway on the eastern shoulder: ballast, sleepers and rails from the buffers by Admiralty Road West out across
  // the strait to the far shore, with the shuttle's platform beside the train checkpoint.
  {
    const mid = (-150 + C.far) / 2, run = -150 - C.far + 8;
    for (const x of [C.west + .2, C.east - .2]) { box(x, .7, mid - 4, 1.2, 1.4, run, stone, scene, true); solid(x, mid - 4, 1.2, run); for (let z = -150; z >= C.far; z -= 10) cylinder(x, 1.5, z, .2, .5, stone); }
    const railRoute = RAIL_ROUTES.woodlands, railMid = (railRoute.min + railRoute.max) / 2, railLength = railRoute.max - railRoute.min;
    scene.userData.railRoute = railRoute;
    box(railRoute.cross, .32, railMid, 9, .66, railLength, ballast);
    for (let z = railRoute.min; z <= railRoute.max; z += 4) box(railRoute.cross, .75, z, 7.4, .24, 1.2, wood);
    for (const dx of [-1.5, 1.5]) box(railRoute.cross + dx, .95, railMid, .3, .3, railLength, steel);
    addRailTerminals({ box, sign }, railRoute, { platform: pale, roof: steel, warning: white, dark }, ['FAR SHORE', 'WOODLANDS TRAIN CHECKPOINT']);
    for (let z = -144; z >= C.far; z -= 24) { cylinder(C.x + 8.6, 5, z, .18, 10, dark); box(C.x + 6.4, 9.6, z, 5, .3, .8, pale); solid(C.x + 8.6, z, .5, .5); }
    // The far shore, beyond anyone's reach: the shuttle's terminal, a customs gantry over the road, and Johor's towers.
    const tx = railRoute.cross + 42;
    box(tx, .1, -325, 60, .4, 100, stone); box(tx, 3, -350, 28, 6, 18, pale, scene, true); box(tx, 6.3, -350, 31, .6, 21, teal); box(tx, 3.5, -340.8, 22, 2, .2, glass);
    for (const dx of [-12, 12]) box(C.x + dx, 4.5, -232, 1.2, 9, 1.2, concrete);
    box(C.x, 9.4, -232, 30, 1.6, 6, navy, scene, true);
    for (let x = -236; x <= 240; x += 26) {
      if (Math.abs(x - railRoute.cross) < 17 || Math.abs(x - C.x) < 14) continue;
      const h = 16 + (Math.abs(Math.round(x)) % 5) * 7;
      box(x, h / 2, -252, 18, h, 20, panels[Math.abs(Math.round(x / 26)) % panels.length], scene, true);
      for (let y = 5; y < h; y += 4) box(x, y, -241.6, 15, 2.4, .5, glass);
    }
    for (let x = -200; x <= 200; x += 80) { cylinder(x, 18, -266, 1, 36, steel); box(x, 37, -266, 7, 1.4, 1.4, steel); }
  }

  // The jetty and the boardwalk. A level deck is a slab on piles with a rail down each side; the gap it leaves in
  // the water's collision is exactly the deck (woodlands-layout.ts).
  for (const b of WOODLANDS_DECKS) {
    const length = b.to - b.from, mid = (b.from + b.to) / 2, bed = WOODLANDS_BANK.bed;
    const at = (a: number, c: number): [number, number] => b.axis === 'z' ? [b.at + c, a] : [a, b.at + c];
    const part = (a: number, y: number, c: number, la: number, h: number, lc: number, material: THREE.Material, shadow = false) => { const [x, z] = at(a, c); return box(x, y, z, b.axis === 'z' ? lc : la, h, b.axis === 'z' ? la : lc, material, scene, shadow); };
    const lowPart = (a: number, c: number, la: number, lc: number, h: number) => { const [x, z] = at(a, c); low(x, z, b.axis === 'z' ? lc : la, b.axis === 'z' ? la : lc, h); };
    const wet = (a: number) => insideWoodlandsStrait(...at(a, 0));
    const jetty = b.kind === 'jetty', rail = jetty ? steel : wood;
    part(mid, -.22, 0, length, .5, b.width + .3, jetty ? concrete : plank, true);
    for (let a = b.from + 3; a < b.to - 1; a += 6) if (wet(a)) for (const side of [-1, 1]) part(a, (bed - .4) / 2, side * (b.width / 2 - .6), .7, -bed + .1, .7, jetty ? concrete : wood);
    for (const side of [-1, 1]) {
      const c = side * b.width / 2;
      part(mid, 1.05, c, length, .1, .1, rail); part(mid, .55, c, length, .06, .06, rail); for (let a = b.from; a <= b.to; a += 3) part(a, .55, c, .14, 1.1, .14, rail);
      lowPart(mid, c, length, .2, 1.1);
    }
    if (jetty) {
      // Out over the strait: a rail across its end, a shelter with a bench at the end, bollards to tie up to, lamps
      // down the middle and a bench facing Johor every so often.
      part(b.from, 1.05, 0, .1, .1, b.width, rail); part(b.from, .55, 0, .06, .06, b.width, rail); lowPart(b.from, 0, .2, b.width, 1.1);
      shelter({ minX: b.at - 3.6, maxX: b.at + 3.6, minZ: b.from + 1.2, maxZ: b.from + 6.6 }, 3, steel, teal);
      for (const a of [b.from + 12, b.from + 22, b.from + 32]) for (const side of [-1, 1]) { const [x, z] = at(a, side * (b.width / 2 - .8)); cylinder(x, .35, z, .26, .7, dark); low(x, z, .6, .6, .7); }
      for (const a of [b.from + 10, b.from + 26]) lamp(b.at, a);
      bench(b.at - 2.6, b.from + 17, 'z'); bench(b.at + 2.6, b.from + 29, 'z');
    } else {
      // Two bays where the deck widens over the water, each with a bench facing the creek.
      for (const a of [b.from + length * .3, b.from + length * .7]) { const [x, z] = at(a, -b.width / 2 + .9); box(x, .25, z, 3, .5, .7, wood); low(x, z, 3, .7, .5); }
    }
  }

  // Woodlands Checkpoint. The road runs out to the Causeway under one long canopy, with a row of booths on the
  // pavement each side and gantry boards over the lanes; the immigration hall and its tower are west of the lanes,
  // lorries wait on the apron beside them, and the train checkpoint is east of the railway.
  {
    const l = WOODLANDS_LANES, lc = centre(l), hall = WOODLANDS_CHECKPOINT_HALL, hc = centre(hall);
    box(lc.x, 9.4, lc.z, lc.w + 4, .8, lc.d + 6, steel, scene, true); overhead({ minX: l.minX - 2, maxX: l.maxX + 2, minZ: l.minZ - 3, maxZ: l.maxZ + 3 }, 9, 10.2);
    for (const x of [l.minX + 6, C.rail + 6.4]) for (const z of [l.minZ + 2, lc.z, l.maxZ - 2]) post(x, z, 9.2, steel, .5);
    for (const z of [l.minZ - 3, l.maxZ + 3]) box(lc.x, 11.2, z, lc.w + 2, 2.4, 1, navy);
    for (let dx = -20; dx <= 20; dx += 10) box(lc.x + dx, 11.2, l.minZ - 3.7, 6, 1.4, .4, white);
    for (const side of [-1, 1]) for (const dz of [-14, 0, 14]) {
      // A booth on the pavement, glass towards the lane, and its boom raised.
      const x = C.x + side * 6.6, z = lc.z + dz;
      box(x, 1.5, z, 2.2, 3, 6, pale, scene, true); solid(x, z, 2.2, 6); box(x - side * 1.15, 1.9, z, .2, 1.4, 3, glass); box(x, 3.2, z, 2.8, .4, 6.6, teal);
      box(x - side * 1.5, 2.4, z + 4, .16, 3.6, .16, safety); box(C.x + side * 2.5, 6.4, z + 3.4, 4.4, 1.6, .4, safety);
    }
    civicBlock(hall, 16, pale, navy, false);
    box(hall.maxX - 7, 15, hall.minZ + 7, 10, 30, 10, pale, scene, true); box(hall.maxX - 7, 30.6, hall.minZ + 7, 12, 1.2, 12, navy); cylinder(hall.maxX - 7, 34, hall.minZ + 7, .3, 6, steel);
    for (const side of [-1, 1]) { const roof = box(hc.x - 5, 17.6, hc.z + side * 11, hc.w - 12, .6, 24, navy, scene, true); roof.rotation.x = side * .12; }
    sign('WOODLANDS CHECKPOINT', lc.x, 11.3, l.maxZ + 3.8, 40, 2, '#1f3f5e');
    // The apron between the hall and the lanes: two lorries waiting to be looked over, cones, a guard post and bins.
    vehicle(-170, -126, 2.6, 8, 3, mat('#d9d4c4')); vehicle(-166, -104, 2.6, 8, 3, teal);
    hut(-172, -113, 3, 3, 2.8, white, navy);
    for (const [x, z] of [[-164, -118], [-171, -98], [-163, -131]] as const) { box(x, .5, z, 1.4, 1, 1.4, safety); low(x, z, 1.4, 1.4, 1); }
    // The train checkpoint: a long hall beside the platform, with a drop-off under a canopy on its east side.
    const t = WOODLANDS_TRAIN_CHECKPOINT, tc = centre(t);
    civicBlock(t, 9, white, teal, false); box(tc.x, 9.9, tc.z, tc.w + 3, .5, tc.d + 3, steel, scene, true);
    box(t.maxX + 3.4, 3.6, tc.z - 6, 6, .3, 16, steel, scene, true); for (const dz of [-13, 1]) post(t.maxX + 5.8, tc.z + dz, 3.5, steel, .2);
    bench(t.maxX + 2.2, tc.z - 10, 'z'); bench(t.maxX + 2.2, tc.z - 2, 'z'); rack(t.maxX + 3, tc.z + 12, 'z'); planter(t.maxX + 3, t.maxZ - 2, 1.4, 6);
    vehicle(-112, -93.5, 5, 2.2, 1.4, mat('#3f6fa8'));
    sign('WOODLANDS TRAIN CHECKPOINT', t.maxX + .4, 7, tc.z, 24, 1.6, '#285b59').rotation.y = Math.PI / 2;
    // Masjid An-Nur, south of the hall: white walls under a blue dome, a minaret at its corner and an arcade along its front.
    const m = WOODLANDS_MOSQUE, mc = centre(m);
    wall({ ...m, maxZ: m.maxZ - 4 }, 9, white); box(mc.x, 9.3, mc.z - 2, mc.w + 1, .6, mc.d - 3, teal);
    blob(mc.x, 11.4, mc.z - 2, 8, 5.4, 8, dome); cylinder(mc.x, 15.6, mc.z - 2, .16, 3, gold);
    for (let x = m.minX + 2; x <= m.maxX - 2; x += 7) post(x, m.maxZ - .6, 4.2, white, .3); box(mc.x, 4.5, m.maxZ - 2, mc.w, .5, 4, white, scene, true); overhead({ ...m, minZ: m.maxZ - 4 }, 4.2, 4.8);
    box(m.maxX + 3, 12, m.minZ + 3, 3.4, 24, 3.4, white, scene, true); solid(m.maxX + 3, m.minZ + 3, 3.4, 3.4); blob(m.maxX + 3, 25, m.minZ + 3, 2.4, 2.6, 2.4, dome);
    for (let y = 3; y < 9; y += 3.4) box(mc.x, y, m.minZ - .15, mc.w - 4, 1.6, .3, glass);
    sign('MASJID AN-NUR', mc.x, 6.4, m.maxZ + .2, 14, 1.1, '#2f5d86');
    planter(m.minX + 4, m.maxZ + 2.6, 8, 1.4); planter(m.maxX - 4, m.maxZ + 2.6, 8, 1.4); rack(m.maxX + 2, mc.z + 6, 'z');
  }

  // Woodlands Waterfront Park. The jetty's plaza: benches, racks, a drinks kiosk, the park's map board and seat walls
  // facing the strait. East of it the pavilion at the jetty's foot: a kitchen under a tiled roof and tables under its
  // open half. A playground on sand with a ship to climb, a fitness corner, a block of toilets and an event lawn.
  {
    const p = WOODLANDS_JETTY_PLAZA, pc = centre(p);
    hut(p.minX + 3.4, p.maxZ - 4, 3.6, 3.6, 2.8, white, teal); box(p.minX + 3.4, 1.6, p.maxZ - 5.9, 2.4, 1.2, .2, glass);
    box(p.maxX - 2.4, 1.3, p.maxZ - 3, .3, 2.6, 4, navy, scene, true); solid(p.maxX - 2.4, p.maxZ - 3, .3, 4);
    seatWall(p.minX + 4, p.minZ + 5, 6, 'x', .6); seatWall(p.maxX - 4, p.minZ + 5, 6, 'x', .6);
    bench(p.minX + 2, pc.z + 1, 'z'); bench(p.maxX - 2, pc.z - 3, 'z'); rack(p.minX + 1, p.maxZ + 1.8); rack(p.maxX - 1, p.maxZ + 1.8);
    planter(pc.x - 11, pc.z + .5, 1.6, 5); planter(pc.x + 11, pc.z + .5, 1.6, 5); lamp(p.minX + 1, p.minZ + 1.5); lamp(p.maxX - 1, p.minZ + 1.5);
    sign('WOODLANDS WATERFRONT', pc.x, 3.3, p.maxZ - 6.2, 9, .8, '#2f6b78');
    const v = WOODLANDS_PAVILION, vc = centre(v);
    wall({ minX: vc.x + 1, maxX: v.maxX - .6, minZ: v.minZ + .6, maxZ: v.maxZ - .6 }, 4, white); box(vc.x + 1 - .15, 2, vc.z, .3, 2.4, vc.d - 4, glass);
    for (const x of [v.minX + .5, vc.x - 5]) for (const z of [v.minZ + .5, v.maxZ - .5]) post(x, z, 4, wood, .22);
    pitched(v, 4, 2.6, 'x', rust, 1.4); overhead(v, 4, 7);
    for (const [dx, dz] of [[-9.4, -5], [-9.4, 5], [-.6, -5.6], [-.6, 5.6]] as const) table(vc.x + dx, vc.z + dz);
    // South of the plaza, on the walk down from the road: seat walls either side of the lawn, a rack and a bench.
    seatWall(6.5, -122, 5, 'z'); seatWall(25.5, -122, 5, 'z'); rack(8, -114.5); bench(26, -131, 'z');
    const f = WOODLANDS_PLAY;
    // The ship: a hull to climb through, a mast, a deck house under a roof and a slide off its stern.
    box(f.x, .6, f.z, 9, 1.2, 3, wood, scene, true); low(f.x, f.z, 9, 3, 1.2); box(f.x + 5.2, .5, f.z, 1.6, 1, 2, wood); low(f.x + 5.2, f.z, 1.6, 2, 1);
    cylinder(f.x + 1, 3.6, f.z, .16, 7.2, wood); solid(f.x + 1, f.z, .4, .4); box(f.x + 1, 5.6, f.z, .1, .1, 4, wood); box(f.x + 1, 4.4, f.z, .06, 2, 3.4, white);
    for (const dx of [-3.6, -1.6]) for (const dz of [-1.2, 1.2]) { box(f.x + dx, 2.2, f.z + dz, .25, 2, .25, wood); }
    box(f.x - 2.6, 3.4, f.z, 3, .3, 3.4, teal, scene, true); turned(f.x - 6, 1.1, f.z, 4, .14, 1.2, .5, safety);
    for (const [dx, dz, hh] of [[-6, 6, .5], [-4.4, 7, .8], [-2.6, 6.4, 1.1], [5.6, -6, .6], [7, -4.6, .9], [3.4, 6.6, .7]] as const) { cylinder(f.x + dx, hh / 2, f.z + dz, .45, hh, wood); low(f.x + dx, f.z + dz, .9, .9, hh); }
    for (const dx of [-1.6, 1.6]) { box(f.x + 4 + dx, 1.5, f.z - 6.4, .14, 3, .14, steel); solid(f.x + 4 + dx, f.z - 6.4, .3, .3); }
    box(f.x + 4, 3, f.z - 6.4, 3.4, .14, .14, steel); for (const dx of [-.8, .8]) box(f.x + 4 + dx, .7, f.z - 6.4, .6, .08, .3, dark);
    bench(f.x - 8, f.z - 10.2); bench(f.x + 8, f.z + 10.2);
    const k = WOODLANDS_FITNESS;
    for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]] as const) { box(k.x + dx, 1.1, k.z + dz, .16, 2.2, .16, steel); solid(k.x + dx, k.z + dz, .3, .3); box(k.x + dx, .5, k.z + dz + .9, 1.4, 1, .5, dz > 0 ? gold : teal); low(k.x + dx, k.z + dz + .9, 1.4, .5, 1); }
    box(k.x, 2.2, k.z - 3, 6, .12, .12, steel);
    hut(-28, -127, 8, 5, 3.2, pale, teal); box(-28, 1.6, -124.4, 2, 2.2, .2, dark); planter(-28, -131, 8, 1.2);
    // The event lawn: a low stage at its north end and seat walls along its south side.
    const e = WOODLANDS_EVENT_LAWN, ec = centre(e);
    box(ec.x, .3, e.minZ + 3, 12, .6, 5, concrete, scene, true); low(ec.x, e.minZ + 3, 12, 5, .6);
    seatWall(e.minX + 8, e.maxZ - 1, 10, 'x', .6); seatWall(e.maxX - 8, e.maxZ - 1, 10, 'x', .6);
  }

  // Admiralty Park, round Sungei Cina's mouth. East of the creek the slides: two timber towers on sand with chutes
  // off them, a net between and steppers round; a café with a terrace by the road; benches on the shore walk.
  {
    const s = WOODLANDS_SLIDES;
    for (const [i, [tx, tz]] of ([[s.x - 4, s.z - 3], [s.x + 4, s.z + 3]] as const).entries()) {
      for (const dx of [-1.5, 1.5]) for (const dz of [-1.5, 1.5]) { box(tx + dx, 2.6, tz + dz, .3, 5.2, .3, wood, scene, true); solid(tx + dx, tz + dz, .35, .35); }
      box(tx, 2.6 + i, tz, 3.4, .2, 3.4, plank); box(tx, 5.4, tz, 4, .3, 4, i ? rust : greenTile, scene, true); box(tx, 3.3 + i, tz - 1.6, 3.2, 1, .12, safety);
      turned(tx + (i ? 4.4 : -4.4), 1.4 + i * .5, tz, 6.4, .16, 1.3, i ? -.6 : .44, steel);
    }
    turned(s.x, 3, s.z, 7, .1, 1.6, -.64, dark);
    for (const [dx, dz, hh] of [[-7, 5, .5], [-5.4, 6.6, .8], [-3.4, 7.4, 1.1], [6, -6, .6], [7.4, -4.4, .9], [0, -7.4, .7]] as const) { cylinder(s.x + dx, hh / 2, s.z + dz, .45, hh, wood); low(s.x + dx, s.z + dz, .9, .9, hh); }
    bench(s.x - 6, s.z + 10.4); bench(s.x + 5, s.z - 10.4);
    const c = WOODLANDS_PARK_CAFE, cc = centre(c);
    wall({ minX: c.minX + 1, maxX: c.maxX - 1, minZ: c.minZ + 5, maxZ: c.maxZ - 1 }, 3.4, glass); box(cc.x, 3.6, cc.z, cc.w + 2, .4, cc.d + 2, white, scene, true); overhead(c, 3.4, 4);
    for (const x of [c.minX + .5, c.maxX - .5]) post(x, c.minZ + .5, 3.4, steel, .15);
    for (const dx of [-4.4, 0, 4.4]) table(cc.x + dx, c.minZ + 2.4);
    rack(c.minX - 2.4, cc.z, 'z'); planter(c.maxX + 2, cc.z, 1.4, 8);
    sign('ADMIRALTY PARK', 204, 2.2, -99.4, 9, .9, '#2f5140').rotation.y = Math.PI;
    box(204, 1, -99.8, 10, 2, .5, stone, scene, true); solid(204, -99.8, 10, .5);
  }

  // The North-South Line. A straight viaduct on single piers across the middle, with Marsiling station by its park,
  // whose stairs and lift come down to its forecourt, and Woodlands station at the town centre, whose concourse hangs
  // under the tracks over the plaza (the vertical place below). The Thomson-East Coast Line is underground: a glass
  // entrance with a brown band stands for each of its three stations.
  {
    const v = WOODLANDS_VIADUCT, length = v.to - v.from;
    box(0, v.deck, v.z, length, 1.6, v.half * 2, concrete, scene, true);
    for (const side of [-1, 1]) box(0, v.deck + 1.6, v.z + side * (v.half - .5), length, 1.6, 1, pale);
    for (let x = v.from + 2; x < v.to; x += 6) box(x, v.deck + 1, v.z, 1.2, .4, 9, dark);
    overhead({ minX: v.from, maxX: v.to, minZ: v.z - v.half, maxZ: v.z + v.half }, v.deck - .8, v.deck + 3);
    for (let x = -255; x <= 260; x += 30) {
      // A pier keeps off the carriageways and out of Woodlands station's concourse.
      let px = x; for (const shift of [0, 8, -8, 14, -14]) { px = x + shift; if (kerbDistance(px, v.z) > 1.2) break; }
      if (Math.abs(px - WOODLANDS_STATION.x) < 19) continue;
      cylinder(px, (v.deck - .8) / 2, v.z, 1.5, v.deck - .8, concrete); box(px, v.deck - 1.2, v.z, 3, 1, 9, concrete); solid(px, v.z, 3, 3);
    }
    for (const station of [WOODLANDS_MARSILING_STATION, WOODLANDS_STATION]) {
      const x = station.x, main = station === WOODLANDS_STATION, halfLength = main ? 30 : 24;
      box(x, v.deck + 2.2, v.z, halfLength * 2, .5, 19, pale, scene, true);
      for (const side of [-1, 1]) { const roof = box(x, v.deck + 9.4, v.z + side * 5.4, halfLength * 2 + 2, .4, 11.6, steel, scene, true); roof.rotation.x = side * .14; for (let dx = -halfLength + 3; dx <= halfLength - 3; dx += 9) box(x + dx, v.deck + 5.8, v.z + side * 9.2, .4, 7, .4, steel); box(x, v.deck + 4, v.z + side * 9.4, halfLength * 2, 2.6, .3, glass); }
      overhead({ minX: x - halfLength, maxX: x + halfLength, minZ: v.z - 10, maxZ: v.z + 10 }, v.deck - .8, v.deck + 10);
      sign(main ? 'NS9 / TE2  WOODLANDS' : 'NS8  MARSILING', x, v.deck + 4.2, v.z + 9.8, 22, 1.8, '#b8342c');
      for (const dx of [-halfLength + 2, halfLength - 2]) for (const side of [-1, 1]) post(x + dx, v.z + side * 8.6, v.deck + 2, concrete, .5);
      if (main) continue;
      // Marsiling: two flights of stairs and a lift on the forecourt's side, a ticket hall under the tracks.
      for (const [i, dx] of [-9, -5, -1].entries()) box(x + dx + 4, 2 + i * 2, v.z + 9.5, 4, 4 + i * 4, 5, concrete, scene, true);
      solid(x - 1, v.z + 9.5, 12, 5); box(x + 8.4, 8, v.z + 9.5, 4.4, 16, 4.4, cladding, scene, true); solid(x + 8.4, v.z + 9.5, 4.4, 4.4); box(x + 8.4, 1.4, v.z + 11.8, 2, 2.4, .2, glass);
      hut(x - 12, v.z, 8, 6, 3.4, glass, pale); box(x - 12, 1.5, v.z + 3.15, 4, 2.6, .3, dark);
      rack(x - 18, v.z + 15, 'x'); rack(x - 11, v.z + 15, 'x'); planter(x - 20, v.z - 6, 8, 1.4); planter(x + 19, v.z - 6, 8, 1.4);
    }
    for (const t of WOODLANDS_TEL) {
      const c = centre(t.lot);
      hut(c.x, c.z, c.w - 2, c.d - 2, 3.6, glass, brown); box(c.x, 4.4, c.z, c.w, .5, c.d, brown, scene, true);
      const pylon = t.door === 'x' ? [t.lot.maxX + 1.4, c.z] : [c.x, t.lot.maxZ + 1.4];
      box(pylon[0], 2.4, pylon[1], .5, 4.8, 1.6, brown, scene, true); solid(pylon[0], pylon[1], .5, 1.6);
      sign(t.name, c.x, 4.4, t.lot.maxZ + .1, Math.min(c.w, 11), .8, '#7a4318');
    }
  }

  // The town centre. Causeway Point is two galleries of shops round an open court (the vertical place below), with
  // shop units under them at the ground and a way through on all four sides.
  const mallParts = (m: Rect) => {
    const ring = WOODLANDS_MALL_RING, c: Rect = { minX: m.minX + ring, maxX: m.maxX - ring, minZ: m.minZ + ring, maxZ: m.maxZ - ring }, mc = centre(m);
    return { c, mc, wayX: { min: mc.x - 4, max: mc.x + 4 }, wayZ: { min: mc.z - 4, max: mc.z + 4 } };
  };
  /** The link bridge across the station's plaza, one floor up, from Causeway Point to the Civic Centre. */
  const LINK = { minZ: 44, maxZ: 49 };
  {
    const m = WOODLANDS_MALL, top = 30, trim = rust;
    const { c, mc, wayX, wayZ } = mallParts(m), deck = WOODLANDS_MALL_FLOORS[0], wallFrom = deck - .2;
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
      if (i < 4) { for (const z of [u.minZ - .12, u.maxZ + .12]) { if (i > 1 && z > u.maxZ) continue; box(uc.x, 1.7, z, uc.w - 2.4, 2.6, .24, shopGlass); box(uc.x, 3.6, z, uc.w - 1, .7, .3, i % 2 ? teal : trim); } const x = i % 2 ? u.minX - .12 : u.maxX + .12; box(x, 1.7, uc.z, .24, 2.6, uc.d - 3, shopGlass); box(x, 3.6, uc.z, .3, .7, uc.d - 2, gold); }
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
    const north = { minZ: m.minZ - .4, maxZ: m.minZ }, far = { minX: m.maxX, maxX: m.maxX + .4 }, near = { minX: m.minX - .4, maxX: m.minX };
    upper({ ...north, minX: m.minX, maxX: wayX.min }, wallFrom); upper({ ...north, minX: wayX.max, maxX: m.maxX }, wallFrom); upper({ ...north, minX: wayX.min, maxX: wayX.max }, wallFrom, top, true); glazed({ ...north, minX: m.minX, maxX: m.maxX }, 'z', -1);
    upper({ ...far, minZ: m.minZ, maxZ: wayZ.min }, wallFrom); upper({ ...far, minZ: wayZ.max, maxZ: m.maxZ }, wallFrom); upper({ ...far, minZ: wayZ.min, maxZ: wayZ.max }, wallFrom, top, true); glazed({ ...far, minZ: m.minZ, maxZ: m.maxZ }, 'x', 1);
    upper({ ...near, minZ: m.minZ, maxZ: LINK.minZ }, wallFrom); upper({ ...near, minZ: LINK.maxZ, maxZ: wayZ.min }, wallFrom); upper({ ...near, minZ: wayZ.max, maxZ: m.maxZ }, wallFrom); upper({ ...near, minZ: wayZ.min, maxZ: wayZ.max }, wallFrom, top, true); upper({ ...near, minZ: LINK.minZ, maxZ: LINK.maxZ }, deck + 3.6);
    glazed({ ...near, minZ: wayZ.max + 2, maxZ: m.maxZ }, 'x', -1);
    // The street front, on Woodlands Avenue 5. February 2022 arcade view (the reviewed feature): silver panels with
    // dark joints over the shops, above a stone-tiled raised edge with a stainless handrail along it.
    for (const [x0, x1, mouth] of [[m.minX, wayX.min, false], [wayX.max, m.maxX, false], [wayX.min, wayX.max, true]] as const) {
      const r = { minX: x0, maxX: x1, minZ: m.maxZ - .4, maxZ: m.maxZ }, rc = centre(r);
      if (mouth) { overhead(r, wallFrom, top); continue; }
      kit.obstacles.push({ ...r, minY: wallFrom, maxY: top });
      box(rc.x, .4, m.maxZ + .5, rc.w - 2, .8, .7, stone); low(rc.x, m.maxZ + .5, rc.w - 2, .7, .8);
      box(rc.x, 1.6, m.maxZ + 1, rc.w - 4, .13, .13, steel); box(rc.x, 1.1, m.maxZ + 1, rc.w - 4, .1, .13, steel);
      for (let x = x0 + 2.4; x <= x1 - 2; x += (rc.w - 4.4) / 3) cylinder(x, 1.2, m.maxZ + 1, .09, .9, steel);
      for (let x = x0 + 4; x < x1 - 2; x += 7) box(x, 2.3, m.maxZ + .4, 1.2, 4.6, .7, pale);
    }
    box(mc.x, 7.2, m.maxZ - .15, mc.w, 4.8, .5, silver, scene, true);
    for (const y of [5, 7, 9.4]) box(mc.x, y, m.maxZ + .15, mc.w, .12, .15, dark);
    box(mc.x, 19.8, m.maxZ - .2, mc.w, 20.4, .4, cladding, scene, true);
    for (let y = 12.6; y < 28; y += 5.2) box(mc.x, y, m.maxZ + .1, mc.w - 3, 3.2, .3, glass);
    box(mc.x, 9.9, m.maxZ + 2.6, 26, .5, 5.4, steel, scene, true); for (const dx of [-11, 11]) post(mc.x + dx, m.maxZ + 4.6, 9.6, steel, .3);
    sign('CAUSEWAY POINT', mc.x, 12.4, m.maxZ + .8, 30, 2.4, '#2f4a56');
    sign('CAUSEWAY POINT', m.minX - .8, 20, mc.z + 14, 22, 2.2, '#2f4a56').rotation.y = -Math.PI / 2;
    // In the court: planters and benches along the walls, a kiosk in one corner, a cart and a round planter in the others.
    planter(c.minX + 1.2, c.maxZ - 6, 1.4, 7); planter(c.maxX - 1.2, c.maxZ - 6, 1.4, 7); bench(c.minX + 5, c.maxZ - 1); bench(c.maxX - 5, c.maxZ - 1);
    hut(c.minX + 4.4, mc.z + 9.4, 3.4, 3.4, 2.6, white, teal); box(c.maxX - 3, .7, mc.z + 8.6, 2.6, 1.4, 1.4, gold, scene, true); low(c.maxX - 3, mc.z + 8.6, 2.6, 1.4, 1.4);
    cylinder(c.minX + 4, .4, mc.z - 8.4, 1.8, .8, concrete); box(c.minX + 4, 1.2, mc.z - 8.4, 2, .9, 2, leaf); low(c.minX + 4, mc.z - 8.4, 3.4, 3.4, 1.6);
    // The taxi stand on Avenue 7's side: a shelter, queue rails and two taxis.
    box(m.maxX + 5, 3.2, mc.z - 14, 4, .3, 18, steel, scene, true); for (const dz of [-22, -14, -6]) post(m.maxX + 6.6, mc.z + dz, 3.1, steel, .18);
    box(m.maxX + 4, .55, mc.z - 14, .16, 1.1, 14, steel); low(m.maxX + 4, mc.z - 14, .3, 14, 1.1);
    vehicle(m.maxX + 8.6, mc.z + 12, 2, 4.6, 1.3, mat('#3f6fa8')); vehicle(m.maxX + 8.6, mc.z + 20, 2, 4.6, 1.3, safety);
    // The station's plaza: trees in round planters, benches, racks and a kiosk, with the link bridge and the
    // concourse's stair overhead and the Thomson-East Coast Line's entrance at its south end.
    const p = WOODLANDS_STATION_PLAZA, px = (p.minX + p.maxX) / 2;
    for (const x of [px - 7, px + 7]) { cylinder(x, .4, 76, 2, .8, concrete); low(x, 76, 3.8, 3.8, .8); kit.plant('yellow-rain-tree', x, 76, 9); solid(x, 76, .9, .9); treeSpots.push([x, 76]); }
    planter(px - 8.6, 66, 1.4, 5); planter(px + 8.6, 62, 1.4, 5);
    hut(px - 7.8, 56, 3.4, 3.4, 2.7, white, teal); bench(px + 9, 56, 'z'); rack(px + 10, 60, 'z'); rack(px - 10, 62, 'z');
    // The Civic Centre, west of the plaza: the library's block under two tilted roofs, and the civic square south of
    // it with its row of flags.
    const v = WOODLANDS_CIVIC, vc = centre(v);
    civicBlock(v, 24, pale, teal);
    for (const side of [-1, 1]) { const roof = box(vc.x, 25.6, vc.z + side * 8, vc.w + 4, .6, 17, steel, scene, true); roof.rotation.x = side * .14; }
    sign('WOODLANDS CIVIC CENTRE', vc.x, 20, v.maxZ + .4, 28, 1.8, '#3a4a55');
    const q = WOODLANDS_CIVIC_SQUARE, qc = centre(q);
    for (let x = q.minX + 4; x <= q.maxX - 4; x += 6) { cylinder(x, 6, q.maxZ - 2, .18, 12, steel); box(x + 1.4, 10.4, q.maxZ - 2, 2.6, 1.8, .14, rust); solid(x, q.maxZ - 2, .5, .5); }
    seatWall(qc.x - 10, qc.z - 3, 6, 'z'); seatWall(qc.x + 10, qc.z - 1, 6, 'z'); planter(q.minX + 2, qc.z, 1.6, 10); bench(qc.x, q.minZ + 2.4); rack(q.maxX - 3, qc.z - 8, 'z');
    cylinder(qc.x, .3, qc.z + 4, 3, .6, stone); low(qc.x, qc.z + 4, 6, 6, .6); cylinder(qc.x, 1.4, qc.z + 4, .5, 2.2, steel);
  }
  // The bus interchange, north of the tracks: one roof on columns, buses nose to the concourse, queue rails with gaps
  // to board through, a ticket office and a route board.
  {
    const b = WOODLANDS_INTERCHANGE, bc = centre(b);
    box(bc.x, 6.6, bc.z, bc.w + 2, .6, bc.d + 4, white, scene, true); overhead(b, 6.2, 7);
    box(bc.x, 7.3, b.minZ - 2.2, bc.w, 1.2, .5, busRed);
    for (let x = b.minX + 2; x <= b.maxX - 2; x += 12.5) { post(x, b.maxZ - 7, 6.3, concrete, .45); post(x, b.maxZ - .6, 6.3, concrete, .45); }
    for (const x of [b.minX + 8, b.minX + 20.5, b.minX + 45.5]) vehicle(x, b.minZ + 7, 2.55, 11.5, 2.9, busRed);
    for (const x of [b.minX + 8, b.minX + 20.5, b.minX + 33, b.minX + 45.5]) { box(x, .55, b.maxZ - 5.6, 8, 1.1, .16, steel); low(x, b.maxZ - 5.6, 8, .3, 1.1); }
    hut(b.minX + 3, b.maxZ - 3.2, 5, 4, 3, pale, busRed); box(b.minX + 5.6, 1.7, b.maxZ - 3.2, .2, 1.4, 2.8, glass);
    box(b.maxX - .4, 1.4, b.maxZ - 3.6, .3, 2.8, 6, panels[2], scene, true); solid(b.maxX - .4, b.maxZ - 3.6, .3, 6);
    sign('WOODLANDS BUS INTERCHANGE', bc.x, 7.3, b.minZ - 2.5, 30, 1.1, '#8a2a24').rotation.y = Math.PI;
    // Woods Square: two glass office towers on a shared ground floor of shops, with a lane between them.
    for (const [i, w] of WOODLANDS_WOODS_SQUARE.entries()) {
      const wc = centre(w), h = i ? 48 : 60;
      wall(w, h, mat(i ? '#7d99a6' : '#6f8d9c', .3, .4));
      for (let y = 6; y < h - 3; y += 6) { for (const z of [w.minZ - .12, w.maxZ + .12]) box(wc.x, y, z, wc.w - 1, .5, .24, white); for (const x of [w.minX - .12, w.maxX + .12]) box(x, y, wc.z, .24, .5, wc.d - 1, white); }
      for (const z of [w.minZ - .14, w.maxZ + .14]) box(wc.x, 2.2, z, wc.w - 3, 3, .3, shopGlass);
      box(wc.x, h + .6, wc.z, wc.w - 4, 1.2, wc.d - 4, cladding);
    }
    const [a, d] = WOODLANDS_WOODS_SQUARE, laneX = (a.maxX + d.minX) / 2;
    box(laneX, 5.4, (a.minZ + a.maxZ) / 2, d.minX - a.maxX, .4, 20, steel, scene, true); overhead({ minX: a.maxX, maxX: d.minX, minZ: a.minZ + 4, maxZ: a.maxZ - 4 }, 5.2, 5.8);
    planter(laneX, a.minZ + 2, 6, 1.4); bench(laneX - 3, a.maxZ - 6, 'z'); bench(laneX + 3, a.maxZ - 14, 'z');
    sign('WOODS SQUARE', laneX, 6.6, a.maxZ - 3.8, 11, 1.2, '#2f4a56');
  }
  // Marsiling Mall, north of Marsiling station: a hawker centre under one roof, a row of stalls along its north side
  // and stone tables down the hall, with the tray racks and a drinks stall at its ends.
  {
    const h = WOODLANDS_MARSILING_MALL, hc = centre(h);
    box(hc.x, 6.4, hc.z, hc.w + 3, .6, hc.d + 3, rust, scene, true); box(hc.x, 7.4, hc.z, hc.w - 10, .5, hc.d - 12, white); overhead(h, 6, 7.6);
    for (let x = h.minX + 1; x <= h.maxX; x += (hc.w - 2) / 6) for (const z of [h.minZ + 1, h.maxZ - 1]) post(x, z, 6.1, concrete, .35);
    for (let x = h.minX + 5; x < h.maxX - 4; x += 8.6) { box(x, 1.6, h.minZ + 3.4, 6.4, 3.2, 3.6, white, scene, true); solid(x, h.minZ + 3.4, 6.4, 3.6); box(x, 3.5, h.minZ + 5.4, 6.4, .7, .3, [rust, teal, gold, busRed, navy, greenTile][Math.round((x - h.minX) / 8.6) % 6]); box(x, 1.1, h.minZ + 5.3, 5.6, .2, .5, steel); }
    for (let x = h.minX + 7; x < h.maxX - 5; x += 6.6) for (const z of [hc.z - .5, hc.z + 9.5]) { if (Math.abs(x + 117) < 5.5) continue; table(x, z); }
    box(h.minX + 2, 1, hc.z + 5, 1.2, 2, 4, steel, scene, true); low(h.minX + 2, hc.z + 5, 1.2, 4, 2);
    hut(h.maxX - 3.4, hc.z + 9, 4, 4, 3, white, teal);
    sign('MARSILING MALL', hc.x, 7.4, h.maxZ + 1.7, 20, 1.2, '#7c3a2a');
    rack(h.maxX + 2, hc.z, 'z'); planter(h.minX - 2, hc.z, 1.4, 10);
  }
  // Marsiling Park. The pond inside a stone kerb with lily pads on it, a pavilion on its bank, the red lookout tower
  // on its paved court by the east gate, benches round the pond's walk and a small playground.
  {
    const pond = WOODLANDS_POND, rim = WOODLANDS_POND_OUTLINE;
    rim.forEach(([x, z], i) => { const [qx, qz] = rim[(i + 1) % rim.length]; turned((x + qx) / 2, .3, (z + qz) / 2, Math.hypot(qx - x, qz - z) + .3, .4, .5, Math.atan2(-(qz - z), qx - x), stone); });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .25 + i % 4 * .18; cylinder(pond.x + Math.cos(a) * pond.rx * r, .06, pond.z + Math.sin(a) * pond.rz * r, .5 + i % 3 * .2, .04, leaf); if (i % 3 === 0) box(pond.x + Math.cos(a) * pond.rx * r + .4, .1, pond.z + Math.sin(a) * pond.rz * r + .5, .5, .12, .18, orange); }
    shelter(WOODLANDS_PARK_PAVILION, 3, wood, greenTile);
    const t = WOODLANDS_PARK_TOWER;
    for (let tier = 0; tier < 3; tier++) { const w = 5.4 - tier * .9, y = tier * 4.4; box(t.x, y + 2.2, t.z, w, 4.4, w, rust, scene, true); box(t.x, y + 4.5, t.z, w + 2.4, .4, w + 2.4, greenTile, scene, true); box(t.x, y + 2.6, t.z + w / 2 + .05, 1.4, 2.2, .12, dark); }
    solid(t.x, t.z, 5.4, 5.4); cylinder(t.x, 14.6, t.z, .2, 2.4, gold);
    for (const dx of [-6, 6]) bench(t.x + dx, t.z + 6);
    for (const [x, z, a] of [[pond.x - 19, pond.z - 10, 'z'], [pond.x + 19, pond.z + 10, 'z'], [pond.x - 6, pond.z + 18.6, 'x'], [pond.x + 8, pond.z - 18.6, 'x']] as const) bench(x, z, a);
    const g = { x: -150, z: 82 };
    for (const dx of [-1.6, 1.6]) { box(g.x + dx, 1.5, g.z, .14, 3, .14, steel); solid(g.x + dx, g.z, .3, .3); }
    box(g.x, 3, g.z, 3.4, .14, .14, steel); for (const dx of [-.8, .8]) box(g.x + dx, .7, g.z, .6, .08, .3, dark);
    box(g.x + 6, 1.1, g.z + 1, 3, 2.2, 3, gold, scene, true); low(g.x + 6, g.z + 1, 3, 3, 2.2); turned(g.x + 9.4, .8, g.z + 1, 3.6, .14, 1.1, -.5, safety);
    sign('MARSILING PARK', -129, 1.6, 39.6, 9, .9, '#2f5140'); box(-129, 1, 39.2, 10, 2, .5, stone, scene, true); solid(-129, 39.2, 10, .5);
  }
  // Woodlands Stadium: a grandstand of three stepped tiers under a roof on the field's west side, four floodlight
  // masts and a scoreboard. The field carries the practice range.
  {
    const s = WOODLANDS_STAND, sc = centre(s), f = WOODLANDS_FIELD;
    for (let tier = 0; tier < 3; tier++) box(s.maxX - 2 - tier * 4, (tier + 1) * .7, sc.z, 4, (tier + 1) * 1.4, sc.d, tier % 2 ? panels[2] : concrete, scene, true);
    box(s.minX + 2, 6, sc.z, 4, 12, sc.d, pale, scene, true); solid(sc.x, sc.z, sc.w, sc.d);
    box(sc.x + 2, 12.6, sc.z, sc.w + 8, .5, sc.d + 2, steel, scene, true); overhead({ ...s, maxX: s.maxX + 6 }, 12.2, 13);
    sign('WOODLANDS STADIUM', s.minX - .4, 8, sc.z, 26, 1.8, '#2f4a56').rotation.y = -Math.PI / 2;
    for (const x of [f.minX + 1, f.maxX - 1]) for (const z of [f.minZ + 1, f.maxZ - 1]) { cylinder(x, 9, z, .3, 18, steel); box(x, 18.4, z, 3, 1.4, .5, pale); solid(x, z, .7, .7); }
    box(f.maxX - 1, 3, (f.minZ + f.maxZ) / 2 + 20, .5, 4, 8, dark, scene, true); solid(f.maxX - 1, (f.minZ + f.maxZ) / 2 + 20, .5, 8);
    bench(f.minX + 6, f.maxZ + 2.4); bench(f.minX + 30, f.maxZ + 2.4); bench(f.minX + 54, f.maxZ + 2.4);
  }
  // 888 Plaza: two rows of neighbourhood shops and a coffee shop either side of a roofed lane, with tables out in front.
  {
    const q = WOODLANDS_888_PLAZA, qc = centre(q);
    for (const [i, r] of [{ ...q, maxX: qc.x - 4 }, { ...q, minX: qc.x + 4 }].entries()) {
      const rc = centre(r);
      wall(r, 8, i ? panels[0] : panels[2]);
      for (const z of [r.minZ - .12, r.maxZ + .12]) { box(rc.x, 1.7, z, rc.w - 2.4, 2.6, .24, shopGlass); box(rc.x, 3.6, z, rc.w - 1, .7, .3, i ? teal : rust); box(rc.x, 6, z, rc.w - 3, 1.6, .24, glass); }
      box(i ? r.minX - .12 : r.maxX + .12, 1.7, rc.z, .24, 2.6, rc.d - 3, shopGlass);
      box(rc.x, 8.3, rc.z, rc.w + 1, .6, rc.d + 1, stone);
    }
    box(qc.x, 6.2, qc.z, 9, .4, qc.d + 2, steel, scene, true); overhead({ minX: qc.x - 4, maxX: qc.x + 4, minZ: q.minZ, maxZ: q.maxZ }, 6, 6.6);
    sign('888 PLAZA', qc.x, 7.4, q.minZ - 1.2, 10, 1.4, '#8a2a24').rotation.y = Math.PI;
    rack(q.minX - 2, qc.z, 'z'); planter(q.maxX + 1.6, qc.z, 1.4, 10);
  }
  yield;

  // Flats. Woodlands' blocks are slabs of the 1980s and 1990s: a void deck you can walk through under twelve or so
  // floors, an access corridor down one long face, cream walls with a band of green or maroon, a stair tower at each
  // end and a water tank on the roof. A lift lobby fills the middle of its foot and, under the longer blocks, a shop
  // fills one end.
  function flats(slab: WoodlandsSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, deck = WOODLANDS_SLAB_FOOT.deck, band = panels[index % panels.length], other = panels[(index + 1) % panels.length];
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
    const [lobbyFrom, lobbyTo] = WOODLANDS_SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, deck / 2 + .05, 0, lobbyTo - lobbyFrom, deck - .3, deep - 4.2, dark); foot(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (slab.long >= 46) {
      const middle = (WOODLANDS_SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - WOODLANDS_SLAB_FOOT.shopFrom;
      put(middle, deck / 2 + .05, 0, length, deck - .3, deep - 1.6, white); foot(WOODLANDS_SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 1.6, side * (deep / 2 - .55), length - 1.6, 2.2, .7, shopGlass); put(middle, 3.05, side * (deep / 2 + .3), length, .2, 1.6, index % 2 ? teal : rust); }
    }
    // The open end of the void deck: a bench, the residents' notice board by the lobby and a rack of bicycles.
    put(-half + 9, .25, -deep / 2 + 2.6, 3.2, .5, .7, wood); foot(-half + 7.4, -half + 10.6, -deep / 2 + 2.25, -deep / 2 + 2.95, .5);
    put(lobbyFrom - 2.4, 1.4, 0, .2, 1.8, 3, teal); foot(lobbyFrom - 2.5, lobbyFrom - 2.3, -1.5, 1.5, 2.3);
    if (slab.long >= 40) { for (let i = 0; i < 4; i++) put(-half + 4 + i * .9, .45, deep / 2 - 2.6, .08, .9, 1.5, steel); foot(-half + 3.6, -half + 7.1, deep / 2 - 3.4, deep / 2 - 1.8, 1); }
    if (index % 7 === 0) { const [sx, sz] = slabPoint(slab, -half + 5, deep / 2 + 2.15); sign(`BLK ${slab.number}`, sx, top - 2, sz, 7, 2.4, '#7c3a2a').rotation.y = yaw; }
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
    const line = planPath(WOODLANDS_STREETS.find(street => street.id === id)!, 2);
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
  WOODLANDS_SLABS.forEach(flats);
  WOODLANDS_COURTS.forEach(([x, z], i) => playCourt(x, z, i));
  yield;
  for (const street of WOODLANDS_STREETS) if (street.id.startsWith('linkway-') || street.id === 'south-station-walk') linkway(street.id);

  // Bus stops with their backs to the lawn: a stop is set back from the kerb of the road it serves.
  {
    const stop = (id: string, x: number, z: number, side: 1 | -1) => {
      const road = roadLines.find(r => r.id === id)!, line = road.line; let best = { d: Infinity, x, z, tx: 1, tz: 0 };
      for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best.d) best = { d, x: ax + dx * t, z: az + dz * t, tx: dx / l, tz: dz / l }; }
      const alongX = Math.abs(best.tx) > Math.abs(best.tz), reach = road.half + 1.4;
      if (alongX) busStop(Math.round(best.x), Math.round((best.z + side * reach) * 10) / 10, side, 'x'); else busStop(Math.round((best.x + side * reach) * 10) / 10, Math.round(best.z), side, 'z');
    };
    stop('admiralty-road-west', -44, -100, -1); stop('admiralty-road-west', 50, -105, 1); stop('admiralty-road-west', 170, -86, -1);
    stop('woodlands-avenue-3', -140, -33, -1); stop('woodlands-avenue-3', 70, -34, -1); stop('woodlands-avenue-3', 210, -32, 1);
    stop('woodlands-avenue-5', -124, 107, 1); stop('woodlands-avenue-5', 190, 111, -1);
    stop('woodlands-square', -62, 36, -1); stop('woodlands-avenue-7', 112, -20, 1); stop('woodlands-centre-road', -186, 76, -1);
  }

  // Along the promenade: a lamp on the side away from the water and, every other time, a bench facing it; a rest
  // shelter or a rack of bicycles now and then. Along the park's other walks and the park connectors: lamps and benches.
  {
    for (const id of ['promenade', 'promenade-east']) {
      const street = WOODLANDS_STREETS.find(s => s.id === id)!;
      along(planPath(street, 1), 26, 8, (px, pz, nx, nz, yaw, n) => {
        const out = shoreDistance(px + nx * 3, pz + nz * 3) > shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1, reach = street.width / 2 + 1.1;
        const lx = px + nx * reach * out, lz = pz + nz * reach * out, sx = px + nx * (reach + .3) * out + Math.cos(yaw) * 6, sz = pz + nz * (reach + .3) * out - Math.sin(yaw) * 6;
        if (free(lx, lz, 1.2, 0, street.id)) lamp(lx, lz);
        if (n % 2 === 0 && free(sx, sz, 1.6, 0, street.id)) { turned(sx, .25, sz, 3, .5, .7, yaw, wood); turnedSolid(sx, sz, 3, .7, yaw, .5); }
        const rx = Math.round(px + nx * (reach + 2.2) * out - Math.cos(yaw) * 9), rz = Math.round(pz + nz * (reach + 2.2) * out + Math.sin(yaw) * 9);
        if (n % 4 === 1 && free(rx, rz, 3.6, 0, street.id)) shelter({ minX: rx - 2.8, maxX: rx + 2.8, minZ: rz - 1.8, maxZ: rz + 1.8 }, 2.8, steel, teal);
        else if (n % 4 === 3 && free(rx, rz, 3, 0, street.id)) rack(rx, rz, 'x');
      });
    }
    for (const id of ['park-connector', 'park-connector-east', 'park-walk-west', 'park-walk-east', 'viaduct-walk-west', 'viaduct-walk-east', 'slides-walk', 'inlet-walk']) {
      const walk = WOODLANDS_STREETS.find(s => s.id === id)!;
      along(planPath(walk, 2), 26, 10, (px, pz, nx, nz, yaw, n) => {
        const lx = px + nx * (walk.width / 2 + 1), lz = pz + nz * (walk.width / 2 + 1), bx = px - nx * (walk.width / 2 + 1.2), bz = pz - nz * (walk.width / 2 + 1.2);
        if (free(lx, lz, 1.2, 0, id)) lamp(lx, lz);
        if (n % 2 && free(bx, bz, 1.6, 0, id)) { turned(bx, .25, bz, 3, .5, .7, yaw, wood); turnedSolid(bx, bz, 3, .7, yaw, .5); }
      });
    }
  }
  yield;

  // Trees. Coconut palms behind the promenade and rain trees over the waterfront's lawns; tembusu and palms round
  // Marsiling Park's pond; the roads' own trees behind their pavements; one each side of every block; and the lawns
  // the plan left bare.
  {
    const promenadeLine = planPath(WOODLANDS_STREETS.find(s => s.id === 'promenade')!, 1);
    along(promenadeLine, 17, 5, (px, pz, nx, nz, _yaw, k) => { const out = shoreDistance(px + nx * 3, pz + nz * 3) > shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1; if (k % 3) palm(px + nx * 7 * out, pz + nz * 7 * out, 9 + k % 3, 'coconut'); else shade(px + nx * 8 * out, pz + nz * 8 * out, 10, 'yellow-rain-tree'); });
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = WOODLANDS_POND.x + Math.cos(a) * (WOODLANDS_POND.rx + 12), z = WOODLANDS_POND.z + Math.sin(a) * (WOODLANDS_POND.rz + 12); if (i % 3) shade(x, z, 9 + i % 3, 'tembusu', false, 7); else palm(x, z, 5, 'sealing-wax'); yield; }
    for (const [n, street] of roads.entries()) {
      const line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 2.6;
      along(line, 26, 13, (px, pz, nx, nz, _yaw, k) => { const side = k % 2 ? 1 : -1; shade(px + nx * offset * side, pz + nz * offset * side, 9 + k % 3, n % 2 ? 'yellow-rain-tree' : 'rain-tree'); });
      yield;
    }
    for (const [i, slab] of WOODLANDS_SLABS.entries()) for (const [u, v] of [[-slab.long / 4, -slab.deep / 2 - 7], [slab.long / 4, slab.deep / 2 + 8]] as const) { const [tx, tz] = slabPoint(slab, u, v); shade(tx, tz, 9 + i % 3, i % 3 ? 'rain-tree' : 'tembusu'); }
    for (let gx = -250; gx < 254; gx += 18) for (let gz = -146; gz < 166; gz += 18) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 10, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 10;
      // Admiralty Park is the thickest: young jelutong and jelawai among the rain trees.
      const admiralty = tx > 118 && tz < -96;
      shade(tx, tz, 9 + Math.abs(gx + gz) % 5, admiralty ? (gx + gz) % 2 ? 'jelutong-young' : 'jelawai-jaha' : (gx + gz) % 3 ? (gx + gz) % 2 ? 'tembusu' : 'rain-tree' : 'yellow-rain-tree', false, admiralty ? 7 : 9);
      yield;
    }
    for (let gx = 122; gx < 254; gx += 9) for (let gz = -148; gz < -98; gz += 9) { const jitter = Math.sin(gx * 7.13 + gz * 3.71) * 9631.77, tx = gx + (jitter - Math.floor(jitter) - .5) * 5, tz = gz + ((jitter * 2.3) - Math.floor(jitter * 2.3) - .5) * 5; shade(tx, tz, 7 + Math.abs(gx + gz) % 4, (gx + gz) % 2 ? 'jelutong-young' : 'jelawai-jaha', false, 6.5); }
  }

  const pedestrians = ['#eae8da', '#6f95a6', '#a8563a', '#8fb6ae'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-60 + index * 22, -158, shirt, skin, dark), walker(14 - 3 + index * 2, 70, shirt, skin, dark)]);
  const car = kit.car(mat('#7f9aa8'), glass, mat('#dad5c5'), dark);
  yield;
  const stamps = stampRings(WOODLANDS_STAMPS, orange);
  scene.userData.districtFeatures = ['curved-strait-shore', 'causeway-embankment', 'rail-alongside-road', 'checkpoint-booth-rows', 'overhead-lane-gantries', 'train-checkpoint-platform', 'blue-domed-mosque', 'concrete-waterfront-jetty', 'railed-sea-wall', 'waterfront-promenade', 'ship-playground', 'mangrove-boardwalk', 'slide-towers', 'far-shore-read', 'elevated-viaduct', 'station-concourse-under-tracks', 'mall-galleries-round-a-court', 'link-bridge-over-plaza', 'bus-interchange-hall', 'civic-flag-row', 'twin-office-towers', 'hawker-hall', 'kerbed-pond', 'lookout-tower', 'stadium-grandstand', 'void-deck-columns', 'covered-linkways', 'bent-roads'];
  scene.userData.referenceFeatures = ['causeway-point-outdoor02-0:silver-clad-arcade-stone-edge-and-rail-only'];

  // Levolution (docs/LEVOLUTION.md): the shelter on the waterfront's event lawn comes down.
  stageCanopy(kit, 'lawn-shelter', 85, -121, 12, 6);
  // The awning on Marsiling station's forecourt comes down (Marsiling Mall); a rain tree on Causeway Point's forecourt
  // falls west across the plaza's south mouth and the event tent in the station's plaza comes down (the large arena).
  stageCanopy(kit, 'forecourt-awning', -94, 32, 8, 5);
  stageTree(kit, 'square-tree', 35, 95.5, -Math.PI / 2, 12);
  stageCanopy(kit, 'plaza-tent', 14, 53, 8, 5);
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('woodlands', [WOODLANDS_SPAWN, ...WOODLANDS_STAMPS, ...arenaPoints('woodlands')]);
  const fits = (x: number, z: number, r: number) => clearOfPassages('woodlands', x, z, r) && onLand(x, z) && !keepClear.some(k => within(k, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const species = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, species[t.species], true);
  });
  yield;
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }

  const v = WOODLANDS_VIADUCT, sx = WOODLANDS_STATION.x, plaza = WOODLANDS_STATION_PLAZA, m = WOODLANDS_MALL;
  const { c } = mallParts(m), mc = centre(m), cc = centre(c), [g1, g2] = WOODLANDS_MALL_FLOORS;
  const world = withVerticalPlaces(withVerticalRoutes(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = 56 + ((time * 1.1 + index * 13) % 34); person.rotation.y = Math.PI; }
        else { person.position.x = -100 + ((time * 1.3 + index * 27) % 200); person.position.z = -158 - Math.sin((person.position.x + 100) / 200 * Math.PI) * 5 + (index ? 0 : 1); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), []), [{
    id: 'woodlands-retail-atrium', name: 'Causeway Point and the station concourse',
    note: 'Two galleries of shops round Causeway Point\'s open court, a link bridge from the first of them over the station\'s plaza to the Civic Centre, and the station\'s concourse under the tracks with a stair down to the bus interchange. Interior layout and levels are authored, not surveyed.',
    floors: [
      ...WOODLANDS_MALL_FLOORS.flatMap(y => [
        { id: `mall${y}-north`, x: mc.x, z: (m.minZ + c.minZ) / 2, y, width: mc.w, depth: c.minZ - m.minZ, color: '#deddd2' },
        { id: `mall${y}-south`, x: mc.x, z: (c.maxZ + m.maxZ) / 2, y, width: mc.w, depth: m.maxZ - c.maxZ, color: '#deddd2' },
        { id: `mall${y}-west`, x: (m.minX + c.minX) / 2, z: cc.z, y, width: c.minX - m.minX, depth: cc.d, color: '#deddd2' },
        { id: `mall${y}-east`, x: (c.maxX + m.maxX) / 2, z: cc.z, y, width: m.maxX - c.maxX, depth: cc.d, color: '#deddd2' },
      ]),
      { id: 'link-bridge', x: (plaza.minX + plaza.maxX) / 2, z: (LINK.minZ + LINK.maxZ) / 2, y: g1, width: plaza.maxX - plaza.minX, depth: LINK.maxZ - LINK.minZ, color: '#d6d3c6' },
      { id: 'station-link', x: sx, z: (v.z + 12 + LINK.minZ) / 2, y: g1, width: 6, depth: LINK.minZ - v.z - 12, color: '#d6d3c6' },
      { id: 'station-concourse', x: sx, z: v.z + 5, y: g1, width: plaza.maxX - plaza.minX, depth: 14, color: '#d6d3c6' },
    ],
    connections: [
      { id: 'mall-court-steps', from: { x: c.maxX - 3, z: cc.z - 5, y: 0 }, to: { x: c.maxX - 3, z: c.minZ, y: g1 }, width: 5, stairs: true },
      { id: 'mall-court-flight', from: { x: cc.x - 9, z: c.minZ, y: g1 }, to: { x: cc.x - 9, z: c.maxZ, y: g2 }, width: 4, stairs: true },
      { id: 'plaza-steps-west', from: { x: plaza.minX + 3.2, z: LINK.maxZ + 20, y: 0 }, to: { x: plaza.minX + 3.2, z: LINK.maxZ, y: g1 }, width: 5, stairs: true },
      { id: 'plaza-steps-east', from: { x: plaza.maxX - 3.2, z: LINK.maxZ + 20, y: 0 }, to: { x: plaza.maxX - 3.2, z: LINK.maxZ, y: g1 }, width: 5, stairs: true },
      { id: 'interchange-steps', from: { x: sx, z: v.z - 21, y: 0 }, to: { x: sx, z: v.z - 2, y: g1 }, width: 6, stairs: true },
    ],
    fixtures: [
      ...WOODLANDS_MALL_FLOORS.flatMap(y => [(m.minX + c.minX) / 2, (c.maxX + m.maxX) / 2].map((x, i) => ({ x, y: y + 1.4, z: cc.z + (i ? 9 : -9), width: 5, height: 2.8, depth: 8, color: '#65808a' }))),
      { x: sx - 8, y: g1 + 1.2, z: v.z + 6, width: 4, height: 2.4, depth: 3, color: '#2f6b78' },
    ],
  }]);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
