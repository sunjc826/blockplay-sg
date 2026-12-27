import { faceUp } from './face-up';
import { takeAllSteps } from './district-standby';
import { buildChangiStation, STATION_LIGHT } from './changi-station';
import { STATION_CELLAR, STATION_GLASS_HALL, stationOpenings, withoutRects, stationStorey } from './changi-station-layout';
import { clearOfPassages } from './passages';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { isCarSized, parkCar } from './parked-cars';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bumboat } from './bumboat';
import { CHANGI_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { bankProfile, createWaterScenery } from './water-scenery';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { changiWaterRows, deckRect, insideChangiWater, offsetRing, shoreDistance, CHANGI_AIRCRAFT, CHANGI_APRON, CHANGI_AREAS, CHANGI_BANK, CHANGI_BEACH, CHANGI_BOAT_YARD, CHANGI_BUS_TERMINAL, CHANGI_CARGO, CHANGI_CAR_PARK, CHANGI_COACH_STAND, CHANGI_DECKS, CHANGI_FENCE, CHANGI_FERRY_TERMINAL, CHANGI_FIELD, CHANGI_FIRE_STATION, CHANGI_HAWKER, CHANGI_HOTEL, CHANGI_JEWEL, CHANGI_JEWEL_DECKS, CHANGI_KERBED, CHANGI_LAND, CHANGI_LINKS, CHANGI_PARK_BLOCK, CHANGI_PLAY, CHANGI_SAILING_CLUB, CHANGI_SEA, CHANGI_SHOP_ROWS, CHANGI_SKYTRAIN, CHANGI_STREETS, CHANGI_STREET_LAND, CHANGI_TERMINALS, CHANGI_TERMINAL_HEIGHT, CHANGI_TOWER, CHANGI_VIADUCT, CHANGI_VILLAGE_HOTEL, type ChangiAircraft, type ChangiTerminal, type Rect } from './changi-layout';
export { CHANGI_KERBED, CHANGI_MAP_ROADS } from './changi-layout';

// Inside Jewel, on the east approach, looking west down a clear radial at the Rain Vortex.
export const CHANGI_SPAWN = { x: -36, z: 74, yaw: Math.PI / 2 };
export const CHANGI_BOUNDS = { minX: -260, maxX: 260, minZ: -225, maxZ: 225, groundHeight: CHANGI_KERBED.height, cellars: [STATION_CELLAR] };
export { CHANGI_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Changi, rebuilt in December 2026 from the `airport-and-point` level plan
 * (src/plans/changi-airport-and-point.ts). North is -z. The sea runs along the north and all down the east side.
 * Changi Village is on its point in the north: the hawker centre, two rows of shops, the bus terminal and Changi
 * Point Ferry Terminal with the bumboats' jetty, Changi Creek beside it under a footbridge, the Coastal Boardwalk to
 * the west and Changi Beach Park to the east. The airport fills the middle and the south: Jewel's glass dome over
 * the Rain Vortex, the three terminal halls round it with Airport Boulevard looping between them under the departure
 * viaduct, the Skytrain and two link bridges, the control tower, the station under its glass hall (changi-station.ts), and the apron behind its fence with
 * aircraft at their jet bridges. The ground is data in changi-layout.ts. Jewel's triangular glazing and the tower's
 * pale fluted shaft, blue strip and radome are the reviewed features. Everything else is drawn from general
 * knowledge (docs/CHANGI.md).
 */
export function buildChangiScene() { return takeAllSteps(buildChangiSteps()); }
/** `buildChangiScene`, able to stop between its parts. */
export function* buildChangiSteps() {
  const kit = createSceneKit({ look: 'coast',
    background: '#cfe0e8', fogNear: 320, fogFar: 950,
    sun: { x: -140, y: 220, z: 150 }, shadow: { extent: 270, far: 700 },
    hemisphere: { sky: '#f6fbff', ground: '#77796d', intensity: 1.9 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#eceadc'), pale = mat('#e3ded0'), stone = mat('#b5b4ab'), concrete = mat('#b3b1a7'), dark = mat('#38444a');
  const sea = kit.water('strait'), basin = kit.water('pool'), falling = kit.water('#86b6c6', { falls: true });
  const wood = mat('#7b6148'), plank = mat('#9c7c57'), leaf = mat('#41703f'), fern = mat('#5d8a4c'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const teal = mat('#2f6b78'), rust = mat('#a8563a'), navy = mat('#2b4a6b'), safety = mat('#d8a02a'), red = mat('#b8342c'), lime = mat('#b9c43a');
  const steel = roundMetalBars(mat('#aeb6ba', .28, .55)), silver = mat('#c4c8c8', .4, .5), livery = mat('#d8d6cf'), tailBlue = mat('#2a5f7a');
  const glass = mat('#7fa3b0', .2, .35), deepGlass = mat('#6b8f9e', .18, .4), hallGlass = mat('#6f95a6', .22, .32);
  // Translucent roof panes keep the indoor forest readable in the browser.
  glass.transparent = true; glass.opacity = .52; deepGlass.transparent = true; deepGlass.opacity = .66;
  const fenceMesh = mat("#8d979b", .5, .4); fenceMesh.transparent = true; fenceMesh.opacity = .42;
  // The village's bands: cream walls with a band of blue, terracotta or green, row by row.
  const panels = ['#c9a48f', '#e8e2d2', '#7f9a84', '#e8e2d2', '#6f8fa8'].map(color => mat(color));
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['kopitiam', 'provisionShop', 'clinic', 'salon', 'tuition', 'bakery'];
  // Every generated window on the two hotels is a hotel room.
  const rooms = mat('#e3ded0'); rooms.userData.nightRooms = 'hotel';

  // Ground. The district is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways
  // a kerb down, with kerbs, verges, footways and road paint. Every square and walk of the plan, the apron and the
  // beach's sand are laid flat on the grass and, like the grass, stop at the kerb (changi-layout.ts). Flat layers a
  // few centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  // Where the ground is open over the station: its stairs, and the well in the glass hall's floor.
  const wells = stationOpenings('street');
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, CHANGI_KERBED, {
    key: 'changi', land: CHANGI_STREET_LAND, openings: wells.map(rectOutline), tarmac: mat('#575d60', .9), water: insideChangiWater,
    within: (x, z) => Math.abs(x) < 258 && Math.abs(z) < 228,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const turf = layer('#9db476', 1), sand = layer('#d8cda6', 1), apron = layer('#a4a6a0', 2), square = layer('#c6bfae', 2), lane = layer('#d8cfb6', 4), rubber = layer('#b06a4a', 4), hallFloor = layer('#d7d3c7', 3), tarmac = layer('#575d61', 5), yellow = layer('#d9b93a', 6), paint = layer('#e8e6da', 6);
  const shapeOf = (outline: readonly PlanPoint[], holes: readonly Rect[] = []) => {
    const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath();
    for (const r of holes) shape.holes.push(new THREE.Path(rectOutline(r).map(q => new THREE.Vector2(q[0], -q[1]))));
    return shape;
  };
  const centre = (r: Rect) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, d: r.maxZ - r.minZ });
  const inPolygon = (outline: readonly PlanPoint[], x: number, z: number) => { let hit = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; } return hit; };
  // The land is one sheet with the sea left out of it.
  {
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(shapeOf(CHANGI_LAND, wells)).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#7c9560'));
    // Its outline, with the water and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  yield;
  // The sea: banks that fall from the top of the shore to the water, a flat bed under it and the water itself, out
  // past the horizon to the north and the east. With a bed of its own the sea is water over a basin the district
  // carved (water-beds), so none is generated for it; the Rain Vortex's basin is a different water, and gets the
  // generated bed. Nobody goes down the bank: a sea wall, a rail or rocks line its top, and the water is collision
  // from the shore out except under the jetty, the footbridge and the boardwalk.
  {
    const b = CHANGI_BANK, positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const tones = ['#c9bf98', '#8f8a72', '#77786a'].map(color => new THREE.Color(color));
    const outline = CHANGI_SEA, rings = [outline, offsetRing(outline, -(b.run - .6)), offsetRing(outline, -(b.run + 2.4))], heights = [-.02, b.surface + .1, b.bed], n = outline.length;
    for (let i = 0; i < n; i++) rings.forEach((ring, k) => { positions.push(ring[i][0], heights[k], ring[i][1]); colors.push(tones[k].r, tones[k].g, tones[k].b); });
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, c = (i + 1) % n * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
    const banks = geo(new THREE.BufferGeometry()); banks.setIndex(indices);
    banks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); banks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); faceUp(banks);
    const earth = mat('#ffffff', .96); earth.vertexColors = true; earth.side = THREE.DoubleSide;
    const slopes = new THREE.Mesh(banks, earth); slopes.name = 'changi-sea-banks'; slopes.receiveShadow = true; slopes.userData.waterBed = b.surface; scene.add(slopes);
    const sheetOf = (inset: number, y: number) => geo(new THREE.ShapeGeometry(shapeOf(offsetRing(outline, -inset))).rotateX(-Math.PI / 2).translate(0, y, 0));
    const floor = new THREE.Mesh(sheetOf(b.run + 2, b.bed - .02), mat('#6f7462', .96)); floor.name = 'changi-sea-bed'; floor.userData.waterBed = b.surface; scene.add(floor);
    // The water is a band of quads along the shore and one sheet beyond it. One sheet cut to the shore is mostly
    // slivers along it, each lying over the top of the bank, and water-beds reads the sea from a sample of its faces:
    // enough slivers and it takes the sea for water with no bed of its own.
    const inner = offsetRing(outline, -(b.run - .1)), outer = offsetRing(outline, -(b.run + 3)), band: number[] = [];
    const flip = (inner[1][0] - inner[0][0]) * (outer[0][1] - inner[0][1]) - (inner[1][1] - inner[0][1]) * (outer[0][0] - inner[0][0]) < 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, quad = flip ? [inner[i], inner[j], outer[i], inner[j], outer[j], outer[i]] : [inner[i], outer[i], inner[j], inner[j], outer[i], outer[j]];
      for (const [x, z] of quad) band.push(x, b.surface, z);
    }
    const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(band, 3)); strip.computeVertexNormals();
    const far = new THREE.ShapeGeometry(shapeOf(outer)).rotateX(-Math.PI / 2).translate(0, b.surface, 0).toNonIndexed(); far.deleteAttribute('uv');
    const whole = geo(mergeGeometries([strip, far], false)!); strip.dispose(); far.dispose();
    const sheet = new THREE.Mesh(whole, sea); sheet.name = 'changi-sea-water'; sheet.receiveShadow = true; sheet.userData.rainContact = 'water'; scene.add(sheet);
  }
  for (const row of changiWaterRows()) kit.obstacles.push({ ...row, maxY: .2 });

  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number, holes?: readonly Rect[]) {
    const part = new THREE.ShapeGeometry(shapeOf(outline, holes)).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  const roads = CHANGI_STREETS.filter(street => street.kind === 'road');
  const J = CHANGI_JEWEL;
  flat(rectOutline(CHANGI_FIELD), turf, .002);
  // The beach: sand from the top of the bank inland, from the creek's mouth round the corner and down the east shore.
  {
    const shore = CHANGI_SEA, back = offsetRing(shore, CHANGI_BEACH.depth), on = (i: number) => shore[i][0] > CHANGI_BEACH.from && shore[i][0] < 259 && shore[i][1] > -222 && shore[i][1] < 222 && !(shore[i][0] < 40 && shore[i][1] > -188);
    for (let i = 0; i + 1 < shore.length; i++) if (on(i) && on(i + 1)) flat([shore[i], shore[i + 1], back[i + 1], back[i]], sand, .003);
  }
  flat(rectOutline(around(CHANGI_PLAY.x, CHANGI_PLAY.z, 8)), sand, .003);
  // The park's fitness corner, on a rubber pad.
  flat(rectOutline(around(160, -138, 5)), rubber, .014);
  flat(CHANGI_APRON, apron, .004);
  for (const area of CHANGI_AREAS) if (area.id !== 'tower-court') flat(planOutline(area), square, .004);
  // The tower's court runs up to and under the station's hall, round the openings in its floor.
  { flat(rectOutline({ minX: -112, maxX: -28, minZ: 144, maxZ: STATION_GLASS_HALL.minZ }), square, .004); for (const r of withoutRects(STATION_GLASS_HALL, wells)) flat(rectOutline(r), hallFloor, .008); }
  // Each terminal hall's floor is pale terrazzo from wall to wall.
  for (const t of CHANGI_TERMINALS) flat(rectOutline(t.lot), hallFloor, .008);
  for (const street of CHANGI_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), lane, .012);
  // The coach bays and the car park are tarmac.
  flat(rectOutline({ ...CHANGI_COACH_STAND, minX: CHANGI_COACH_STAND.minX + 11, minZ: CHANGI_COACH_STAND.minZ + 8 }), tarmac, .016);
  flat(rectOutline({ minX: CHANGI_CAR_PARK.minX + 2, maxX: CHANGI_CAR_PARK.maxX - 2, minZ: CHANGI_CAR_PARK.minZ + 2, maxZ: CHANGI_CAR_PARK.maxZ - 2 }), tarmac, .016);
  // The apron's paint: a yellow line down the taxiway and in to each stand, and a white bar where each nose stops.
  const stripe = (line: readonly PlanPoint[], width: number, material: THREE.Material) => flat(planRibbon(line, width), material, .02);
  stripe([[184, -64], [184, 168]], .5, yellow); stripe([[-150, -98], [150, -98], [184, -64]], .5, yellow);
  for (const a of CHANGI_AIRCRAFT) {
    const ns = a.nose === 'north' || a.nose === 'south', reach = 38.5 * a.scale + 3;
    if (a.id === 'remote') { stripe([[184, a.z], [a.x + reach, a.z]], .4, yellow); continue; }
    if (ns) { stripe([[a.x, -98], [a.x, a.z + reach]], .4, yellow); stripe([[a.x - 6, a.z + reach], [a.x + 6, a.z + reach]], .5, paint); }
    else { stripe([[184, a.z], [a.x - reach, a.z]], .4, yellow); stripe([[a.x - reach, a.z - 6], [a.x - reach, a.z + 6]], .5, paint); }
  }
  yield;
  [...pieces].forEach(([material, parts], i) => {
    const sheet = new THREE.Mesh(geo(streets.offRoad(`layer-${i}`, mergeGeometries(parts, false)!)), material);
    // Draped paving: ground cover keeps grass off exactly where it lies and leaves its height alone.
    sheet.userData.groundPaving = true; sheet.receiveShadow = true; scene.add(sheet); parts.forEach(part => part.dispose());
    ownRaycasts.push(lazyRaycast(sheet));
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
  /** A bench: timber slats on dark legs with a back rail, turned to `yaw`. Knee high. */
  const seat = (x: number, z: number, yaw: number) => {
    const c = Math.cos(yaw), q = Math.sin(yaw);
    turned(x, .44, z, 3, .1, .62, yaw, wood, true); turned(x - q * .32, .78, z - c * .32, 3, .34, .08, yaw, wood);
    for (const u of [-1.2, 1.2]) turned(x + c * u, .2, z - q * u, .1, .4, .56, yaw, dark);
    turnedSolid(x, z, 3, .7, yaw, .5);
  };
  const bench = (x: number, z: number, along: 'x' | 'z' = 'x') => seat(x, z, along === 'x' ? 0 : Math.PI / 2);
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
  const CLEAR_FOR_MATCHES: readonly Rect[] = [
    // Terminal 2's arena: where its teams start, either side of the hall at each end.
    { minX: 19, maxX: 33, minZ: 14, maxZ: 19 }, { minX: 92, maxX: 116, minZ: 14, maxZ: 19 }, { minX: 19, maxX: 33, minZ: 129, maxZ: 134 }, { minX: 90, maxX: 102, minZ: 123, maxZ: 134 },
    // Changi Village's: the strip behind the shops on the sea's side, and the pavement on the road's.
    { minX: -108, maxX: -8, minZ: -190, maxZ: -181 }, { minX: -108, maxX: -10, minZ: -134, maxZ: -129.5 },
    // The large arena: the plazas outside Jewel's west and east doors.
    { minX: -141, maxX: -135, minZ: 28, maxZ: 112 }, { minX: -5, maxX: 1, minZ: 28, maxZ: 112 },
    ...([[26, 74], [70, 74], [106, 70], [-88, -158], [-40, -164], [-16, -162], [-72, 38], [-72, 98], [-73, 142], [-70, 172.7]] as const).map(([x, z]) => around(x, z, 6))];
  const inApron = (x: number, z: number, margin = 0) => inPolygon(CHANGI_APRON, x, z) || (margin > 0 && [[margin, 0], [-margin, 0], [0, margin], [0, -margin]].some(([dx, dz]) => inPolygon(CHANGI_APRON, x + dx, z + dz)));
  /** Ground a tree must keep off: the paved squares, the field, the play sand, the gateways and where a player arrives. */
  const keepClear: readonly Rect[] = [...CHANGI_AREAS.map(area => boundsOf(area.outline)), CHANGI_FIELD, around(CHANGI_PLAY.x, CHANGI_PLAY.z, 9),
    // The checkpoints and where each puts a player: Punggol's, Tampines', Geylang's and Katong's, all on the west edge.
    ...([[-235, -150], [-235, -112], [-235, -30], [-247, 178]] as const).flatMap(([x, z]) => [around(x, z, 7), around(x + 12, z, 5)]),
    around(CHANGI_SPAWN.x, CHANGI_SPAWN.z, 6), ...CLEAR_FOR_MATCHES, around(J.x, J.z, J.radius + 3),
    ...CHANGI_DECKS.map(b => { const r = deckRect(b); return b.axis === 'z' ? { ...r, minX: r.minX - 2.5, maxX: r.maxX + 2.5, minZ: r.minZ - 7, maxZ: r.maxZ + 7 } : { ...r, minZ: r.minZ - 2.5, maxZ: r.maxZ + 2.5, minX: r.minX - 7, maxX: r.maxX + 7 }; })];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS['changi'].flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const treeSpots: PlanPoint[] = [];
  const walkLines = CHANGI_STREETS.filter(street => street.kind === 'walk').map(street => ({ id: street.id, half: street.width / 2, line: planPath(street, 3) }));
  const offWalks = (x: number, z: number, r: number, own?: string) => !walkLines.some(({ id, half, line }) => id !== own && lineDistance(line, x, z) < (own ? half + 1.6 : r));
  const onLand = (x: number, z: number, shore = 2.6) => Math.abs(x) < 256 && Math.abs(z) < 221 && !insideChangiWater(x, z) && shoreDistance(x, z) > shore;
  /** Open sky kept over Changi Beach Park's lawn and the lawn south of the apron: nothing tall stands there, so that
   * a parachute has a clear column down (paratrooper-districts.test.ts) and a helicopter can be parked and lift off
   * (range-field.ts). */
  const OPEN_SKY = [{ x: 105, z: -162, r: 42 }, { x: 60, z: 206, r: 14 }, { x: -226, z: 2, r: 14 }] as const;
  /** Whether something may stand here: on land, off every road, walk, stamp, anchor and arrival, and clear of what is built. */
  const free = (x: number, z: number, room = 1.5, walk = 3.2, own?: string) => onLand(x, z) && kerbDistance(x, z) > 1.5 && clearOfPassages('changi', x, z, room) && !inApron(x, z, 2) && !OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r)
    && !keepClear.some(r => within(r, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room)
    && !(scene.userData.traversalObstacles ?? []).some((o: Rect) => within(o, x, z, 2))
    && !CHANGI_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) && !nearAnchor(x, z) && offWalks(x, z, walk, own);
  type Tree = 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelutong-young' | 'jelawai-jaha';
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. Refused where it would stand
   * on a road, a walk, a bank, the apron, against a building, on a stamp or within reach of another tree. */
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

  // The shore. Round Changi Point, from the ferry terminal's plaza to the creek and up both its banks, the top of
  // the bank is a sea wall under a steel rail. Along Changi Beach and down the east shore it is a low stepped wall
  // of concrete at the foot of the sand. West of the point it is a line of rocks, with gingers and heliconias on the
  // slope below. All three stop a walker, and open only where the jetty, the footbridge and the boardwalk set off.
  {
    const positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const grey = new THREE.Color('#8d8b82'), wetRock = new THREE.Color('#6f7069');
    const decks = CHANGI_DECKS.map(b => { const r = deckRect(b); return b.axis === 'z' ? { ...r, minX: r.minX - .6, maxX: r.maxX + .6, minZ: r.minZ - 1.5, maxZ: r.maxZ + 1.5 } : { ...r, minZ: r.minZ - .6, maxZ: r.maxZ + .6, minX: r.minX - 1.5, maxX: r.maxX + 1.5 }; });
    const open = (x: number, z: number) => decks.some(r => within(r, x, z));
    const railed = (x: number, z: number) => x > -48 && x < 34.5 && z < -128;
    const beach = (x: number) => x >= 34.5;
    const outline = CHANGI_SEA, n = outline.length, rings = [offsetRing(outline, -1.1), offsetRing(outline, -.2), offsetRing(outline, .9)];
    // Only the stretch that is rocks gets vertices: three to each point of the shore, the foot, the crest and the back.
    const made = new Map<number, number>();
    const vertex = (i: number) => {
      let at = made.get(i); if (at !== undefined) return at;
      at = positions.length / 3; made.set(i, at);
      const [x] = outline[i], crest = .42 + .2 * Math.sin(x * 1.7 + i) * Math.cos(x * .61);
      rings.forEach((ring, k) => { positions.push(ring[i][0], [-.8, crest, -.02][k], ring[i][1]); const tone = (k ? grey : wetRock).clone().multiplyScalar(.9 + .1 * Math.sin(x * 2.3 + k)); colors.push(tone.r, tone.g, tone.b); });
      return at;
    };
    for (let i = 0; i + 1 < n; i++) {
      const [ax, az] = outline[i], [bx, bz] = outline[i + 1], mx = (ax + bx) / 2, mz = (az + bz) / 2, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      if (Math.abs(mx) > 261 || Math.abs(mz) > 226 || open(mx, mz)) continue;
      if (railed(mx, mz)) {
        turned(mx, .25, mz, length + .2, .5, .6, yaw, stone); turned(mx, 1.1, mz, length + .2, .08, .08, yaw, steel); turned(mx, .75, mz, length + .2, .06, .06, yaw, steel); turned(ax, .8, az, .1, .7, .1, yaw, steel);
        turnedSolid(mx, mz, length + .2, .6, yaw, 1.15);
      } else if (beach(mx)) {
        turned(mx, .2, mz, length + .2, .4, 1.4, yaw, concrete); turnedSolid(mx, mz, length + .2, 1.4, yaw, .6);
      } else {
        for (let k = 0; k < 2; k++) { const a = vertex(i) + k, c = vertex(i + 1) + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
        turnedSolid(mx, mz, length + .2, 1.8, yaw, .8);
      }
    }
    // Boulders tumbled down the slope between the wall and the sea, where nobody goes.
    const tumbled = createWaterScenery(kit, CHANGI_BANK.surface, 9);
    tumbled.bank(outline, offsetRing(outline, -(CHANGI_BANK.run + 1.2)), { reach: CHANGI_BANK.run + 1.2, height: bankProfile(CHANGI_BANK), tone: '#7c776d', sizes: [.15, .8], skip: (x, z) => Math.abs(x) > 262 || Math.abs(z) > 226 || open(x, z) });
    tumbled.finish('changi-shore-boulders'); yield;
    // Planting on the rocks' slope, every few metres.
    const slope = offsetRing(outline, -1.9);
    for (let i = 1; i < n; i += 3) { const [x, z] = slope[i]; if (open(x, z) || Math.abs(x) > 256 || Math.abs(z) > 221 || x > -50) continue; kit.plant(i % 2 ? 'heliconia' : 'torch-ginger', x, z, i % 2 ? 1.7 : 2.4, -.4); yield; }
    const rocks = geo(new THREE.BufferGeometry()); rocks.setIndex(indices);
    rocks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); rocks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); rocks.computeVertexNormals();
    const rock = mat('#ffffff', .95); rock.vertexColors = true; rock.flatShading = true; rock.side = THREE.DoubleSide;
    const bund = new THREE.Mesh(rocks, rock); bund.name = 'changi-shore-rocks'; bund.castShadow = bund.receiveShadow = true; scene.add(bund);
    // One mesh's bounds run the length of the rocks, a box over the sailing club and the village's west end: it is
    // taller than a ground slab (ground-cover) by its foot under the water, and no part of it stops a helicopter.
    bund.userData.flightBounds = [];
  }

  // The jetty, the footbridge and the boardwalk. A level deck is a slab on piles with a rail down each side; the gap
  // it leaves in the water's collision is exactly the deck (changi-layout.ts).
  const boat = (x: number, z: number, yaw: number, hull: THREE.Material = wood) => {
    // A bumboat lying at its mooring: a timber hull, a cream deck house and a roof on posts.
    turned(x, .1, z, 3.4, 1.3, 10.4, yaw, hull, true); turned(x, .95, z, 3, .22, 8, yaw, pale);
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    turned(x - fx * 2.4, 1.7, z - fz * 2.4, 2.6, 1.3, 2.2, yaw, pale); turned(x + fx * .6, 2.75, z + fz * .6, 3.6, .2, 8.4, yaw, rust);
    for (const side of [-1, 1]) for (const d of [-1.5, 1.5, 4]) turned(x + fx * d + fz * side * 1.5, 1.85, z + fz * d - fx * side * 1.5, .12, 1.6, .12, yaw, wood);
  };
  for (const b of CHANGI_DECKS) {
    const length = b.to - b.from, mid = (b.from + b.to) / 2, bed = CHANGI_BANK.bed;
    const at = (a: number, c: number): [number, number] => b.axis === 'z' ? [b.at + c, a] : [a, b.at + c];
    const part = (a: number, y: number, c: number, la: number, h: number, lc: number, material: THREE.Material, shadow = false) => { const [x, z] = at(a, c); return box(x, y, z, b.axis === 'z' ? lc : la, h, b.axis === 'z' ? la : lc, material, scene, shadow); };
    const lowPart = (a: number, c: number, la: number, lc: number, h: number) => { const [x, z] = at(a, c); low(x, z, b.axis === 'z' ? lc : la, b.axis === 'z' ? la : lc, h); };
    const wet = (a: number) => insideChangiWater(...at(a, 0));
    const jetty = b.kind === 'jetty', rail = b.kind === 'boardwalk' ? wood : steel;
    part(mid, -.22, 0, length, .5, b.width + .3, jetty ? concrete : plank, true);
    for (let a = b.from + 3; a < b.to - 1; a += 6) if (wet(a)) for (const side of [-1, 1]) part(a, (bed - .4) / 2, side * (b.width / 2 - .6), .7, -bed + .1, .7, jetty ? concrete : wood);
    for (const side of [-1, 1]) {
      const c = side * b.width / 2;
      part(mid, 1.05, c, length, .1, .1, rail); part(mid, .55, c, length, .06, .06, rail); for (let a = b.from; a <= b.to; a += 3) part(a, .55, c, .14, 1.1, .14, rail);
      lowPart(mid, c, length, .2, 1.1);
    }
    if (jetty) {
      // Out over the sea: a rail across its end, a shelter with a bench by the steps down to the boats, bollards to
      // tie up to, a lamp, and bumboats lying either side waiting for twelve passengers each.
      part(b.from, 1.05, 0, .1, .1, b.width, rail); part(b.from, .55, 0, .06, .06, b.width, rail); lowPart(b.from, 0, .2, b.width, 1.1);
      for (const a of [b.from + 2.5, b.from + 9]) for (const side of [-1, 1]) { const [x, z] = at(a, side * (b.width / 2 - .8)); cylinder(x, .35, z, .26, .7, dark); low(x, z, .6, .6, .7); }
      for (const side of [-1, 1]) post(b.at + side * 3.2, b.to - 3.5, 3, steel, .14);
      box(b.at, 3.1, b.to - 3.5, b.width + 1, .2, 3.4, teal, scene, true);
      boat(b.at + b.width / 2 + 2.6, b.from + 12, 0, mat('#6d4a36')); boat(b.at - b.width / 2 - 8, b.from + 6, .12);
    }
  }

  // Jewel. A glazed toroid: the profile rises from the perimeter to a ring peak and dips to the oculus the Rain
  // Vortex falls through. Mullions collide so the dome reads as a building; four cardinal gaps are the entrances,
  // the east and west ones under the link bridges. Inside, the forest valley: four planted terraces between the
  // approaches, the basin in the middle and two galleries round it (the vertical place below).
  const G = CHANGI_JEWEL_DECKS;
  const fall: THREE.Mesh[] = [];
  {
    const scale = J.radius / 86, profile: [number, number][] = ([[86, 0], [78, 16], [68, 27], [56, 34], [44, 37], [32, 35], [22, 30], [16, 24]] as const).map(([r, y]) => [r * scale, y]);
    const segments = 60, entrance = (angle: number) => [0, Math.PI / 2, Math.PI, Math.PI * 1.5].some(gap => Math.abs(((angle - gap + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < .16);
    const R = J.radius;
    for (let i = 0; i < segments; i++) {
      const angle = i * Math.PI * 2 / segments, cos = Math.cos(angle), sin = Math.sin(angle), door = entrance(angle);
      if (!door) {
        const mullion = box(J.x + cos * R, 8, J.z + sin * R, 1.3, 16, 1.9, steel, scene, true); mullion.rotation.y = -angle;
        // One collider per glazed segment, turned with it: the pane is as solid as its mullion.
        const cx = J.x + cos * (R - .1), cz = J.z + sin * (R - .1), half = R * Math.PI / segments + .1;
        footprint(([[.8, half], [.8, -half], [-.8, -half], [-.8, half]] as const).map(([r, t]) => [cx + cos * r - sin * t, cz + sin * r + cos * t] as const));
        const pane = box(J.x + cos * (R - .6), 8, J.z + sin * (R - .6), .4, 15, R * Math.PI * 2 / segments - .3, glass); pane.rotation.y = -angle;
      }
      // Radial ribs, one per segment, following the roof profile outward-in. An entrance is open to the first ring.
      for (let p = door ? 2 : 1; p < profile.length; p++) {
        const [r0, y0] = profile[p - 1], [r1, y1] = profile[p];
        const a = new THREE.Vector3(J.x + cos * r0, y0, J.z + sin * r0), b = new THREE.Vector3(J.x + cos * r1, y1, J.z + sin * r1);
        if (i % 2 === 0) beam(a, b, .36, steel);
        // Jewel's glazing is triangular, rather than a radial garden gazebo.
        const nextAngle = angle + Math.PI * 2 / segments;
        beam(a, new THREE.Vector3(J.x + Math.cos(nextAngle) * r1, y1, J.z + Math.sin(nextAngle) * r1), .16, steel);
        const mid = a.clone().add(b).multiplyScalar(.5);
        const panel = box(mid.x, mid.y, mid.z, a.distanceTo(b), .3, (r0 + r1) * Math.PI / segments * 1.05, i % 4 === 3 ? deepGlass : glass);
        panel.rotation.y = -angle; panel.rotation.z = -Math.atan2(y1 - y0, r0 - r1);
      }
      yield;
    }
    for (const [r, y] of profile) for (let i = 0; i < segments; i += 2) {
      const angle = i * Math.PI * 2 / segments;
      if (y === 0 && (entrance(angle) || entrance(angle + Math.PI * 2 / segments))) continue;
      beam(new THREE.Vector3(J.x + Math.cos(angle) * r, y, J.z + Math.sin(angle) * r), new THREE.Vector3(J.x + Math.cos(angle + Math.PI * 4 / segments) * r, y, J.z + Math.sin(angle + Math.PI * 4 / segments) * r), .26, steel);
    }
    // Oculus rim, the falling column of water and the basin it lands in.
    const rim = profile[profile.length - 1][0];
    for (let i = 0; i < segments; i += 2) { const angle = i * Math.PI * 2 / segments; cylinder(J.x + Math.cos(angle) * rim, 24.4, J.z + Math.sin(angle) * rim, .4, 1.6, steel); }
    for (let ring = 0; ring < 5; ring++) { const drop = cylinder(J.x, 13 + ring * .2, J.z, 4.6 + ring * .65, 23 - ring * 1.4, falling); drop.userData.phase = ring; fall.push(drop); }
    // Terraced basin: stepped stone rings under a low mist of planting.
    for (let step = 0; step < 4; step++) { cylinder(J.x, .4 + step * .5, J.z, 13 - step * 2.2, 1 + step * .4, step % 2 ? concrete : pale); cylinder(J.x, 1 + step * .5, J.z, 11.8 - step * 2.2, .5, basin); yield; }
    footprint(Array.from({ length: 8 }, (_, i) => [J.x + Math.cos(i * Math.PI / 4 + Math.PI / 8) * 13.6, J.z + Math.sin(i * Math.PI / 4 + Math.PI / 8) * 13.6] as const));
    // The forest valley: a planted terrace in each quarter, stepping up away from the falls, with tree ferns, palms
    // and gingers in it; the four approaches between them are clear.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = J.x + sx * 19.5, pz = J.z + sz * 18;
      box(px, .45, pz, 9, .9, 8, stone, scene, true); box(px, 1.05, pz, 8.4, .4, 7.4, fern); low(px, pz, 9, 8, 1.3);
      box(px + sx * 2.5, 1.5, pz + sz * 2, 4, 1.2, 4, stone, scene, true); box(px + sx * 2.5, 2.25, pz + sz * 2, 3.5, .4, 3.5, fern); low(px + sx * 2.5, pz + sz * 2, 4, 4, 2.5);
      kit.palm('tree-fern', px - sx * 2.6, pz - sz * 2.2, 3.2, 1.2); kit.palm('sealing-wax', px - sx * 2.4, pz + sz * 2.4, 3.6, 1.2); kit.plant('torch-ginger', px + sx * 2.6, pz - sz * 2.4, 2.2, 1.2);
      kit.palm('footstool', px + sx * 2.5, pz + sz * 2, 6.5, 2.4);
      yield;
    }
    // Kiosks either side of each entrance, a bench by each, and the name over every door.
    for (const [i, angle] of [0, Math.PI / 2, Math.PI, Math.PI * 1.5].entries()) {
      const cos = Math.cos(angle), sin = Math.sin(angle), ex = J.x + cos * (R - 8), ez = J.z + sin * (R - 8);
      for (const side of [-1, 1]) { const kx = ex - sin * side * 12.5, kz = ez + cos * side * 12.5; hut(Math.round(kx * 2) / 2, Math.round(kz * 2) / 2, 3.6, 3.6, 2.8, i % 2 ? panels[2] : panels[0], teal); }
      const label = sign('JEWEL', J.x + cos * (R - 2), 17.6, J.z + sin * (R - 2), 16, 2.4, '#1f4f5e'); label.rotation.y = Math.PI / 2 - angle;
    }
    // Under the dome's galleries, on the valley's floor: benches along the inner edge.
    for (const s of [-1, 1]) { bench(J.x + s * (G.out - 7), J.z - 9, 'z'); bench(J.x + s * (G.out - 7), J.z + 9, 'z'); bench(J.x - 8, J.z + s * (G.out - 7)); bench(J.x + 8, J.z + s * (G.out - 7)); }
  }

  // The terminals. Each hall is one long room under a roof on columns: open to the kerb between its columns under a
  // glazed front, shut at both ends by a block of offices, glazed to the apron with two gates in the glass, and with
  // rows of check-in desks and their belts across it. A hall's own frame: `u` runs along it and `v` from kerb to apron.
  const H = CHANGI_TERMINAL_HEIGHT, PORCH = 8.4, END = 12;
  function terminal(t: ChangiTerminal, index: number) {
    const lot = t.lot, c = centre(lot), alongX = t.kerb === 'north' || t.kerb === 'south', length = alongX ? c.w : c.d, depth = alongX ? c.d : c.w;
    const at = (u: number, v: number): [number, number] => t.kerb === 'south' ? [lot.minX + u, lot.maxZ - v] : t.kerb === 'west' ? [lot.minX + v, lot.minZ + u] : [lot.maxX - v, lot.minZ + u];
    const put = (u: number, y: number, v: number, lu: number, h: number, lv: number, material: THREE.Material, shadow = false) => { const [x, z] = at(u, v); return box(x, y, z, alongX ? lu : lv, h, alongX ? lv : lu, material, scene, shadow); };
    const block = (u: number, v: number, lu: number, lv: number, maxY?: number) => { const [x, z] = at(u, v); const w = alongX ? lu : lv, d = alongX ? lv : lu; kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, ...(maxY === undefined ? {} : { minY: 0, maxY }) }); };
    // The roof: a slab on the columns, with two long planes tilted over it.
    put(length / 2, H + .3, depth / 2, length + 6, .6, depth + 8, pale, true); overhead({ minX: lot.minX - 3, maxX: lot.maxX + 3, minZ: lot.minZ - 3, maxZ: lot.maxZ + 3 }, H, H + 2);
    for (const side of [-1, 1]) { const roof = put(length / 2, H + 1.6, depth / 2 + side * depth / 4, length + 8, .5, depth / 2 + 5, steel, true); if (alongX) roof.rotation.x = (t.kerb === 'south' ? -1 : 1) * side * .1; else roof.rotation.z = (t.kerb === 'west' ? -1 : 1) * side * .1; }
    // The two ends: offices and baggage halls, with a band of glass to each floor.
    for (const u of [END / 2, length - END / 2]) {
      put(u, H / 2, depth / 2, END, H, depth, pale, true); block(u, depth / 2, END, depth);
      for (let y = 3; y < H - 2; y += 4.6) put(u < length / 2 ? END + .15 : length - END - .15, y, depth / 2, .3, 2.6, depth - 6, hallGlass);
    }
    // The apron's side: glass from floor to roof between mullions, with two gates in it (or a wall of shops, where
    // no aircraft stand behind the hall).
    const gates = t.air ? [length * .32, length * .68] : [];
    for (let u = END; u < length - END - .1; u += 6) {
      const mid = u + 3, gate = gates.some(g => Math.abs(g - mid) < 3.2);
      put(u, H / 2, depth - .4, .5, H, .8, steel); block(u, depth - .4, .5, .8);
      if (gate) { put(mid, 3.2 + (H - 3.2) / 2, depth - .4, 5.5, H - 3.2, .3, t.air ? hallGlass : pale); continue; }
      put(mid, H / 2, depth - .4, 5.5, H, .3, t.air ? hallGlass : pale); block(mid, depth - .4, 6, .5);
    }
    // The kerb's side: columns under a glazed front that stops a porch's height above the pavement.
    put(length / 2, PORCH + (H - PORCH) / 2, .3, length - END * 2, H - PORCH, .4, hallGlass); overhead(boundsOf([at(END, 0), at(length - END, .8)]), PORCH, H);
    for (let u = END + 7; u < length - END - 3; u += 14) for (const v of [.6, depth / 2]) {
      if (Math.abs(at(u, v)[alongX ? 0 : 1] - (alongX ? 1e9 : CHANGI_LINKS.z)) < 6 && v < 1) continue;
      const [x, z] = at(u, v); cylinder(x, H / 2, z, .55, H, concrete); solid(x, z, 1.2, 1.2);
    }
    // Check-in: islands of desks across the hall with a belt behind each row, a row of seats by the glass, a
    // flight board in the middle and trolleys by the doors.
    const bays = Math.floor((length - END * 2 - 10) / 18);
    for (let i = 0; i < bays; i++) {
      const u = END + 12 + i * 18 + (length - END * 2 - 10 - bays * 18) / 2, [, wz] = at(u, 0), [wx] = at(u, 0);
      if (!alongX && Math.abs(wz - CHANGI_LINKS.z) < 26 && wz > CHANGI_LINKS.z - 6) continue;
      void wx;
      put(u, .55, depth * .46, 1.2, 1.1, depth * .34, white, true); block(u, depth * .46, 1.2, depth * .34, 1.1);
      put(u + 1.5, .3, depth * .46, 1.1, .6, depth * .34, dark); block(u + 1.5, depth * .46, 1.1, depth * .34, .6);
      put(u + .7, 2.9, depth * .46, 2.8, .5, depth * .34 + 1, index % 2 ? teal : navy);
      for (const dv of [-depth * .17 + .8, depth * .17 - .8]) { put(u + .7, 1.45, depth * .46 + dv, .16, 2.9, .16, steel); }
      if (i % 2 === 0) { put(u + 7, .45, depth - 4, 6, .9, .7, navy); block(u + 7, depth - 4, 6, .7, .9); put(u + 7, .45, depth - 6.4, 6, .9, .7, navy); block(u + 7, depth - 6.4, 6, .7, .9); }
      else { put(u + 9, .5, 5, 3, 1, 1.4, silver); block(u + 9, 5, 3, 1.4, 1); }
    }
    // The flight board hangs from the roof over the middle of the hall.
    put(length / 2 + 4, 6.4, depth * .8, 9, 3, .4, dark, true); for (const du of [-3.6, 3.6]) put(length / 2 + 4 + du, (H + 7.9) / 2, depth * .8, .12, H - 7.9, .12, steel);
    const [sx, sz] = at(length / 2, -.35), label = sign(t.name, sx, PORCH + 4.4, sz, Math.min(40, length * .3), 2.8, '#1f4f5e');
    label.rotation.y = t.kerb === 'south' ? 0 : t.kerb === 'west' ? -Math.PI / 2 : Math.PI / 2;
  }
  CHANGI_TERMINALS.forEach(terminal);

  // The departure drive: one viaduct in front of all three halls, over the pavement between the road and each
  // hall, on round piers that keep off the carriageways, with a ramp down at each of its two southern ends.
  {
    const V = CHANGI_VIADUCT, y = V.deck;
    for (const [i, leg] of V.legs.entries()) {
      const c = centre(leg), alongZ = c.d > c.w;
      // The north leg stops short of the two it meets, so that no two decks share a face.
      const r = i === 1 ? { ...leg, minX: leg.minX + 11.05, maxX: leg.maxX - 11.05 } : leg, rc = centre(r);
      box(rc.x, y, rc.z, rc.w, 1.4, rc.d, concrete, scene, true); overhead(r, y - .7, y + 2);
      for (const side of [-1, 1]) { if (alongZ) box(rc.x + side * (rc.w / 2 - .4), y + 1.3, rc.z, .8, 1.2, rc.d - .1, pale); else box(rc.x, y + 1.3, rc.z + side * (rc.d / 2 - .4), rc.w - .1, 1.2, .8, pale); }
      for (let a = (alongZ ? leg.minZ : leg.minX) + 9; a < (alongZ ? leg.maxZ : leg.maxX) - 4; a += 20) {
        const side = alongZ ? (i === 0 ? leg.maxX - 1.6 : leg.minX + 1.6) : leg.maxZ - 1.6, [px, pz] = alongZ ? [side, a] : [a, side];
        if (kerbDistance(px, pz) < 1.6 || (alongZ && Math.abs(pz - CHANGI_LINKS.z) < 7) || (alongZ && Math.abs(pz - CHANGI_SKYTRAIN.z) < 3)) continue;
        cylinder(px, (y - .7) / 2, pz, 1, y - .7, concrete); solid(px, pz, 2.1, 2.1);
      }
      if (!alongZ) continue;
      // The ramp down to the road at the leg's south end.
      const run = 34, ramp = box(c.x, y / 2 - .2, leg.maxZ + run / 2 - .4, c.w - .6, 1.2, Math.hypot(run, y), concrete, scene, true); ramp.rotation.x = Math.atan2(y, run);
      solid(c.x, leg.maxZ + run * .72, c.w - .6, run * .56); overhead({ minX: leg.minX, maxX: leg.maxX, minZ: leg.maxZ, maxZ: leg.maxZ + run * .44 }, 3, y + 1);
    }
  }
  // The Skytrain: a beam from Terminal 3 through the dome to Terminal 2, a glazed station on each hall's front,
  // and a train of two cars standing on it over the road.
  {
    const S = CHANGI_SKYTRAIN, mid = (S.from + S.to) / 2;
    box(mid, S.y, S.z, S.to - S.from, .8, 2.4, concrete, scene, true); overhead({ minX: S.from, maxX: S.to, minZ: S.z - 1.2, maxZ: S.z + 1.2 }, S.y - .4, S.y + 3.6);
    for (const x of [S.from + 16.4, J.x - J.radius - 5, J.x + J.radius + 5]) if (kerbDistance(x, S.z) > 1.5) { cylinder(x, (S.y - .4) / 2, S.z, .7, S.y - .4, concrete); solid(x, S.z, 1.5, 1.5); }
    for (const x of [S.from + 5.2, S.to - 5.2]) { box(x, S.y + 2.4, S.z, 10, 5.6, 8, hallGlass, scene, true); box(x, S.y + 5.4, S.z, 11, .4, 9, steel); }
    for (const dx of [-5.6, 5.6]) { box(S.train + dx, S.y + 1.9, S.z, 10.6, 2.9, 2.8, white, scene, true); box(S.train + dx, S.y + 2.2, S.z, 9, 1.1, 2.9, dark); }
    box(S.train, S.y + .75, S.z, 22, .5, 2.6, teal);
  }
  // The link bridges' piers and roofs (their floors and rails are the vertical place below).
  {
    const K = CHANGI_LINKS;
    for (const [from, to] of [[-192, J.x - G.reach], [J.x + G.reach, 44]] as const) {
      box((from + to) / 2, K.y + 3.5, K.z, to - from, .3, K.wide + 1, steel, scene, true);
      for (let x = from + 6; x < to - 2; x += 11) if (kerbDistance(x, K.z) > 1.4 && Math.hypot(x - J.x, 0) > J.radius + 2 || Math.abs(x - J.x) < J.radius - 6) for (const side of [-1, 1]) { const pz = K.z + side * (K.wide / 2 + .2); if (Math.abs(x - J.x) < J.radius - 6 || kerbDistance(x, pz) > 1.4) { box(x, K.y / 2 - .2, pz, .4, K.y - .4, .4, steel); kit.obstacles.push({ minX: x - .25, maxX: x + .25, minZ: pz - .25, maxZ: pz + .25, minY: 0, maxY: K.y - .3 }); } }
      yield;
    }
  }

  // The control tower: a pale fluted shaft that tapers under a flared, glazed cab.
  {
    const { x, z } = CHANGI_TOWER;
    for (let level = 0; level < 9; level++) cylinder(x, 4 + level * 8, z, 7.4 - level * .45, 8.4, pale);
    solid(x, z, 15, 15);
    for (let rib = 0; rib < 16; rib++) { const a = rib * Math.PI / 8; beam(new THREE.Vector3(x + Math.cos(a) * 7.5, 2, z + Math.sin(a) * 7.5), new THREE.Vector3(x + Math.cos(a) * 3.9, 73, z + Math.sin(a) * 3.9), .22, concrete); }
    for (let level = 0; level < 9; level++) for (const side of [-1, 1]) box(x + side * (7.2 - level * .45), 4 + level * 8, z, .5, 7, 3.4, steel);
    cylinder(x, 78, z, 11, 3, steel);
    for (let ring = 0; ring < 4; ring++) cylinder(x, 80.4 + ring * 2.4, z, 12.4 - ring * .7, 2.6, ring === 1 ? deepGlass : glass);
    cylinder(x, 91.4, z, 13, 1.6, steel); cylinder(x, 94.4, z, 4.4, 4.6, pale);
    // July 2024 tower view: a pale spherical radome above the glazed cab.
    cylinder(x, 97.4, z, 2.4, 2, pale); blob(x, 101.4, z, 4.1, 4.1, 4.1, pale);
    for (const side of [-1, 1]) box(x, 38, z + side * 5.7, 1.9, 69, .35, tailBlue);
    sign('CHANGI TOWER', x, 10.4, z - 8.6, 18, 2, '#1f4f5e').rotation.y = Math.PI;
    for (const [dx, dz] of [[-14, -6], [14, -6], [-14, 8], [14, 8]] as const) planter(x + dx, z + dz, 6, 1.6);
    // Between the tower's foot and Jewel's south door: two more planters and an information kiosk.
    planter(x - 10, z - 10.4, 8, 1.4); planter(x + 10, z - 10.4, 8, 1.4); hut(x + 18, z - 17, 3, 3, 2.8, white, navy);
    seatWall(x - 12, z + 13, 8, 'x', .6); seatWall(x + 12, z + 13, 8, 'x', .6); lamp(x - 22, z - 10); lamp(x + 22, z - 10);
    for (const dx of [-30, -26, 26, 30]) { cylinder(x + dx, 5, z + 14, .12, 10, steel); box(x + dx + .9, 9, z + 14, 1.6, 1, .06, dx % 4 ? red : white); solid(x + dx, z + 14, .3, .3); }
  }
  // Changi Airport station, under the ground between Terminals 2 and 3 with its glass hall over it (changi-station.ts).
  {
    const station = buildChangiStation(kit), h = STATION_GLASS_HALL;
    scene.userData.walkSurfaces = [...scene.userData.walkSurfaces ?? [], ...station.surfaces];
    scene.userData.traversalObstacles = [...scene.userData.traversalObstacles ?? [], ...station.obstacles];
    scene.userData.cellarLight = STATION_LIGHT; ownRaycasts.push(station.dispose);
    rack(h.minX + 20, h.minZ - 2.6); rack(h.maxX - 20, h.minZ - 2.6);
    // A match in the station is fought on its own floors, not the street over them (team-combat-world).
    scene.userData.storeys = { ...scene.userData.storeys, 'changi-station': { groundHeight: stationStorey } };
  }
  /** A slab of hotel rooms: a window to every room down both long faces, a roof slab and a canopy at the door. */
  function hotelBlock(r: Rect, height: number, name: string, front: 1 | -1) {
    const c = centre(r), alongX = c.w >= c.d;
    wall(r, height, rooms);
    for (let y = 5; y < height - 1; y += 4.2) for (let a = -(alongX ? c.w : c.d) / 2 + 4; a < (alongX ? c.w : c.d) / 2 - 2; a += 6) for (const side of [-1, 1]) {
      if (alongX) box(c.x + a, y, c.z + side * (c.d / 2 + .15), 4.4, 2.6, .3, hallGlass); else box(c.x + side * (c.w / 2 + .15), y, c.z + a, .3, 2.6, 4.4, hallGlass);
    }
    box(c.x, height + .5, c.z, c.w + 2, 1, c.d + 2, steel);
    const fz = front > 0 ? r.maxZ : r.minZ;
    box(c.x, 4.4, fz + front * 4, 16, .4, 8, steel, scene, true); for (const dx of [-7, 7]) post(c.x + dx, fz + front * 7.4, 4.3, steel, .22);
    box(c.x, 1.6, fz + front * .2, 6, 3, .3, hallGlass);
    sign(name, c.x, 6, fz + front * 8.2, 14, 1.4, '#1f4f5e').rotation.y = front > 0 ? 0 : Math.PI;
    planter(c.x - 12, fz + front * 3, 5, 1.4); planter(c.x + 12, fz + front * 3, 5, 1.4);
  }
  hotelBlock(CHANGI_HOTEL, 32, 'CROWNE PLAZA', -1);
  // The coach stand, south of Terminal 2: three coaches in their bays, a shelter with a queue rail and a bench.
  {
    const s = CHANGI_COACH_STAND;
    for (const [i, x] of [46, 58, 70].entries()) vehicle(x, s.minZ + 20, 2.7, 12, 3.1, [navy, white, teal][i]);
    box(s.minX + 6.5, 3, s.minZ + 20, 5, .25, 20, steel, scene, true); for (const dz of [-9, 0, 9]) post(s.minX + 8.5, s.minZ + 20 + dz, 2.9, steel, .14);
    bench(s.minX + 5.5, s.minZ + 14, 'z'); bench(s.minX + 5.5, s.minZ + 26, 'z');
    for (const dz of [-6, 6]) { box(s.minX + 7.5, .55, s.minZ + 20 + dz, .08, 1.1, 8, steel); low(s.minX + 7.5, s.minZ + 20 + dz, .2, 8, 1.1); }
    sign('COACH STAND', s.minX + 6.5, 3.6, s.minZ + 9.8, 5, .8, '#2b4a6b').rotation.y = Math.PI;
    rack(s.maxX - 8, s.minZ + 3); planter(s.maxX - 22, s.minZ + 3, 8, 1.4);
  }

  // The apron. A chain-link fence on posts round it with five gates, light masts along the fence, aircraft on their
  // stands with a jet bridge to each from its hall, and the ground crews' kit between: tugs with baggage trains,
  // rows of cargo containers, steps, a fuel bowser and cones.
  {
    for (const [[ax, az], [bx, bz]] of CHANGI_FENCE) {
      const length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2, posts = Math.max(1, Math.round(length / 3));
      turned(mx, 1.2, mz, length, 2.4, .06, yaw, fenceMesh); turned(mx, 2.42, mz, length, .08, .08, yaw, steel); turnedSolid(mx, mz, length, .2, yaw, 2.5);
      for (let i = 0; i <= posts; i++) box(ax + (bx - ax) * i / posts, 1.35, az + (bz - az) * i / posts, .1, 2.7, .1, steel);
    }
    // Each gate: a post either side, a boom raised over it, a guard's hut and the gate's name.
    for (const [i, [x, z, alongX]] of ([[121, -106, true], [200, 59, false], [151, 178, true], [19, -22, true], [-176, -57, false]] as const).entries()) {
      for (const side of [-1, 1]) { const [px, pz] = alongX ? [x + side * 5.2, z] : [x, z + side * 5.2]; box(px, 1.6, pz, .5, 3.2, .5, safety, scene, true); solid(px, pz, .5, .5); }
      const [hx, hz] = alongX ? [x + 8.4, z + (z < 0 ? 3 : -3)] : [x + (x > 0 ? -3 : 3), z + 8.4];
      hut(hx, hz, 2.6, 2.6, 2.6, white, navy);
      const board = sign(`GATE ${i + 1}`, alongX ? x : x + (x > 0 ? .4 : -.4), 4.2, alongX ? z + (z < 0 ? -.4 : .4) : z, 5, 1, '#2b4a6b'); board.rotation.y = alongX ? (z < 0 ? Math.PI : 0) : (x > 0 ? Math.PI / 2 : -Math.PI / 2);
      if (alongX) box(x, 3.6, z, 10.9, .3, .3, safety); else box(x, 3.6, z, .3, .3, 10.9, safety);
    }
    for (const [x, z] of [[-120, -102], [-20, -102], [70, -102], [150, -100], [196, -30], [196, 30], [196, 100], [196, 160], [110, 174], [60, -40]] as const) { cylinder(x, 8, z, .3, 16, steel); box(x, 16.3, z, 3, .6, 1.2, white); solid(x, z, .7, .7); }
    const tails = new Map<string, THREE.Material>();
    const tail = (color: string) => { let m = tails.get(color); if (!m) { m = mat(color); tails.set(color, m); } return m; };
    const cone = geo(new THREE.ConeGeometry(1, 1, 10));
    /** An airliner on its stand: fuselage, swept wings, engines, a tail fin, and a jet bridge to its hall's gate. */
    const airliner = (a: ChangiAircraft) => {
      const s = a.scale, [fx, fz] = a.nose === 'east' ? [1, 0] : a.nose === 'west' ? [-1, 0] : a.nose === 'south' ? [0, 1] : [0, -1], nx = -fz, nz = fx, yaw = Math.atan2(-fz, fx);
      const p = (along: number, y: number, across = 0) => new THREE.Vector3(a.x + fx * along * s + nx * across * s, y * s + (1 - s) * 1.2, a.z + fz * along * s + nz * across * s);
      const part = (along: number, y: number, across: number, l: number, h: number, w: number, material: THREE.Material, turn = 0, shadow = false) => { const q = p(along, y, across), m = box(q.x, q.y, q.z, l * s, h * s, w * s, material, scene, shadow); m.rotation.y = yaw + turn; return m; };
      beam(p(-31, 5.4), p(31, 5.4), 3.6 * s, livery);
      const nose = new THREE.Mesh(cone, livery); nose.position.copy(p(34.5, 5.4)); nose.scale.set(3.5 * s, 7.4 * s, 3.5 * s); nose.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(fx, 0, fz)); nose.castShadow = true; scene.add(nose);
      part(0, 6.5, 0, 58, .5, 7.1, tail(a.tail));
      footprint(([[-31, -3.6], [35, -3.6], [35, 3.6], [-31, 3.6]] as const).map(([u, v]) => { const q = p(u, 0, v); return [q.x, q.z] as const; }));
      for (const side of [-1, 1]) {
        part(-4, 4.4, side * 20, 20, .9, 40, livery, -side * .34, true);
        const tip = p(-12, 0, side * 40), root = p(4, 0, side * 3.6);
        overhead({ minX: Math.min(tip.x, root.x) - 3, maxX: Math.max(tip.x, root.x) + 3, minZ: Math.min(tip.z, root.z) - 3, maxZ: Math.max(tip.z, root.z) + 3 }, 3.6 * s + (1 - s) * 1.2, 5.4 * s + 1);
        beam(p(-6.5, 2.6, side * 17), p(2.5, 2.6, side * 17), 2.6 * s, steel);
        footprint(([[-6.5, side * 17 - 2.7], [2.5, side * 17 - 2.7], [2.5, side * 17 + 2.7], [-6.5, side * 17 + 2.7]] as const).map(([u, v]) => { const q = p(u, 0, v); return [q.x, q.z] as const; }));
        part(-27, 6.6, side * 7, 11, .6, 14, livery, -side * .3);
      }
      const fin = part(-26, 13, 0, 14, 16, 1.4, tail(a.tail), 0, true); fin.rotation.z = .42;
      for (const along of [-22, 26]) { const q = p(along, 1.4); cylinder(q.x, q.y - .2 * s, q.z, .5 * s, 3 * s, dark); }
      // A remote stand has steps up to the door.
      if (a.id === 'remote') { const q = p(22, 0, -7.4); box(q.x, 1.2, q.z, 2.2, 2.4, 5, white, scene, true); solid(q.x, q.z, 2.2, 5); return; }
      // The jet bridge: out from the hall's glass a floor up, to a round head beside the aircraft's door.
      const door = p(22, 4.6 * 1, -6.2), head = p(22, 0, -9.5), hy = 4.4;
      const hall = a.nose === 'south' ? { x: head.x, z: -54 } : { x: 88, z: head.z }, run = a.nose === 'south' ? Math.abs(head.z - hall.z) : Math.abs(head.x - hall.x);
      if (a.nose === 'south') box(head.x, hy, (head.z + hall.z) / 2, 3, 2.8, run, silver, scene, true); else box((head.x + hall.x) / 2, hy, head.z, run, 2.8, 3, silver, scene, true);
      overhead({ minX: Math.min(head.x, hall.x) - 1.6, maxX: Math.max(head.x, hall.x) + 1.6, minZ: Math.min(head.z, hall.z) - 1.6, maxZ: Math.max(head.z, hall.z) + 1.6 }, hy - 1.5, hy + 1.6);
      cylinder(head.x, hy, head.z, 2.4, 3.2, silver); cylinder(head.x, (hy - 1.6) / 2, head.z, .5, hy - 1.6, steel); solid(head.x, head.z, 1.1, 1.1);
      beam(new THREE.Vector3(head.x, hy, head.z), new THREE.Vector3(door.x, hy + .2, door.z), 1.5, silver);
      void door;
    };
    CHANGI_AIRCRAFT.forEach(airliner);
    /** A cargo container on its dolly, shoulder high. */
    const container = (x: number, z: number, along: 'x' | 'z' = 'x') => { const [w, d] = along === 'x' ? [2, 1.6] : [1.6, 2]; box(x, .25, z, w + .3, .3, d + .3, dark); box(x, 1.2, z, w, 1.6, d, silver, scene, true); low(x, z, w + .3, d + .3, 2); };
    /** A tug with a train of baggage carts behind it. */
    const train = (x: number, z: number, along: 'x' | 'z', carts: number) => {
      const step = (i: number): [number, number] => along === 'x' ? [x + i * 3.6, z] : [x, z + i * 3.6];
      { const [w, d] = along === 'x' ? [2.8, 1.6] : [1.6, 2.8]; box(x, .8, z, w, 1.2, d, safety, scene, true); low(x, z, w, d, 1.5); }
      for (let i = 1; i <= carts; i++) { const [cx, cz] = step(i), [w, d] = along === 'x' ? [3, 1.6] : [1.6, 3]; box(cx, .45, cz, w, .3, d, dark); box(cx, 1.1, cz, w - .4, 1, d - .2, i % 2 ? navy : rust, scene, true); low(cx, cz, w, d, 1.7); }
    };
    // Terminal 1's stands.
    for (const x of [-126, -122, -118]) container(x, -64); for (const x of [-18, -14]) container(x, -64); container(-70, -62); container(-66, -62); container(-70, -66, 'x');
    train(-84, -94, 'x', 3); train(-62, -78, 'z', 2); vehicle(-10, -92, 7, 2.5, 2.6, lime);
    box(-128, 1.2, -84, 2.2, 2.4, 5, white, scene, true); box(-128, 2.6, -80.6, 2.2, .3, 4, steel).rotation.x = .5; solid(-128, -84, 2.2, 5);
    // The yard west of Terminal 1: tugs, carts and a row of containers.
    for (const z of [-44, -40, -36, -32]) container(-168, z, 'z'); train(-160, -84, 'z', 3); vehicle(-152, -34, 2.4, 6, 2.4, white);
    // Between the terminals, and Terminal 2's stands.
    for (const z of [-48, -44, -40]) container(52, z, 'z'); for (const x of [70, 74, 78]) container(x, -4); train(60, -84, 'x', 4); vehicle(100, -60, 2.5, 7, 2.6, lime);
    for (const z of [90, 94, 98]) container(100, z, 'z'); for (const x of [108, 112]) container(x, 22); train(92, 100, 'z', 2); train(150, 96, 'x', 3);
    for (const z of [150, 154, 158, 162]) container(104, z, 'z'); vehicle(150, 160, 7, 2.5, 2.6, white); container(170, 20, 'z'); container(170, 24, 'z'); train(160, -30, 'z', 3);
    box(96, 1.2, 70, 5, 2.4, 2.2, white, scene, true); solid(96, 70, 5, 2.2);
    for (const [x, z] of [[94, 30], [94, 62], [-90, -60], [-50, -60], [132, 96], [132, 168]] as const) { cylinder(x, .35, z, .22, .7, orange); low(x, z, .5, .5, .7); }
  }

  // Changi Airfreight Centre: two sheds with loading doors under a canopy on Airport Cargo Road's side, lorries
  // backed up to them, pallets of containers and a gatehouse.
  for (const [i, r] of CHANGI_CARGO.entries()) {
    const c = centre(r);
    wall(r, 10, i ? panels[4] : silver); box(c.x, 10.4, c.z, c.w + 1.6, .8, c.d + 1.6, steel);
    for (let z = r.minZ + 4; z < r.maxZ - 2; z += 6) box(r.maxX + .15, 2.2, z, .3, 4, 4, dark);
    box(r.maxX + 2.4, 5.2, c.z, 5, .3, c.d, steel, scene, true); overhead({ minX: r.maxX, maxX: r.maxX + 5, minZ: r.minZ, maxZ: r.maxZ }, 5, 5.6);
    vehicle(r.maxX + 3.9, c.z + (i ? 3 : -4), 7.4, 2.6, 3, i ? white : teal);
    sign('CHANGI AIRFREIGHT CENTRE', r.maxX + .4, 8, c.z, c.d - 3, 1.2, '#2b4a6b').rotation.y = Math.PI / 2;
  }
  { const [a, b] = CHANGI_CARGO; for (const x of [-246, -242, -238, -234]) { box(x, 1, (a.maxZ + b.minZ) / 2, 2, 1.6, 1.6, silver, scene, true); low(x, (a.maxZ + b.minZ) / 2, 2, 1.6, 1.8); } hut(-208, -62, 2.6, 2.6, 2.6, white, navy); }

  // Changi Village. The hawker centre: one tiled roof on columns over two rows of stalls with tables between them,
  // open on every side. The bus terminal between it and the road. Two rows of shops under three floors of flats
  // with a covered walk along each front and the village lane between them, set with tables. Village Hotel Changi
  // at the lane's west end.
  {
    const h = CHANGI_HAWKER, hc = centre(h);
    for (const x of [h.minX + .6, hc.x - 6, hc.x + 6, h.maxX - .6]) for (const z of [h.minZ + .6, hc.z, h.maxZ - .6]) if (!(Math.abs(x - hc.x) < 7 && z === hc.z)) post(x, z, 5, concrete, .3);
    pitched(h, 5, 3, 'x', rust, 1.6); overhead(h, 5, 8.4);
    // Stalls along the two long sides, each with its signboard; the aisle between is all tables.
    for (const [row, z] of [h.minZ + 3, h.maxZ - 3].entries()) for (let x = h.minX + 5; x < h.maxX - 3; x += 5.2) {
      if (Math.abs(x - hc.x) < 2.8) continue;
      box(x, 1.5, z, 4.2, 3, 3.6, white, scene, true); kit.obstacles.push({ minX: x - 2.1, maxX: x + 2.1, minZ: z - 1.8, maxZ: z + 1.8, minY: 0, maxY: 3.2 });
      box(x, 3.3, z + (row ? -1.9 : 1.9), 4.2, .7, .2, [rust, teal, safety, navy, red][Math.abs(Math.round(x)) % 5]); box(x, 1.1, z + (row ? -1.85 : 1.85), 3.4, .16, .3, steel);
    }
    for (const dx of [-13, -8.6, 8.6, 13]) for (const dz of [-5.4, -1.8, 1.8, 5.4]) table(hc.x + dx, hc.z + dz);
    for (const dx of [-4.4, 4.4]) table(hc.x + dx, hc.z - 5.4);
    box(h.minX + 1.6, .8, hc.z + 3, 1, 1.6, 2.4, steel); low(h.minX + 1.6, hc.z + 3, 1, 2.4, 1.6);
    sign('CHANGI VILLAGE HAWKER CENTRE', hc.x, 6.2, h.maxZ + 1.9, 22, 1.2, '#8a2a24');
    const t = CHANGI_BUS_TERMINAL, tc = centre(t);
    box(tc.x, 4.6, tc.z, tc.w, .3, tc.d, steel, scene, true); overhead(t, 4.4, 5);
    for (const x of [t.minX + 1, tc.x, t.maxX - 1]) for (const z of [t.minZ + 1, t.maxZ - 1]) post(x, z, 4.5, steel, .2);
    vehicle(tc.x - 8, tc.z + 2.6, 12, 2.6, 3.1, red); vehicle(tc.x + 9, tc.z - 2.6, 12, 2.6, 3.1, mat('#4f8f5a'));
    box(t.maxX - 3, 1.3, t.maxZ - 1.4, 4, 2.6, .3, navy, scene, true); solid(t.maxX - 3, t.maxZ - 1.4, 4, .3);
    sign('CHANGI VILLAGE BUS TERMINAL', tc.x, 5.3, t.maxZ + .2, 20, 1, '#2b4a6b');
    for (const [i, r] of CHANGI_SHOP_ROWS.entries()) {
      const c = centre(r), band = panels[i ? 4 : 0];
      wall(r, 13, panels[1]);
      for (const side of [-1, 1]) {
        const z = side < 0 ? r.minZ : r.maxZ;
        box(c.x, 1.7, z + side * .12, c.w - 3, 2.6, .24, shopGlass); box(c.x, 3.9, z + side * 1.4, c.w, .3, 2.8, band, scene, true);
        for (let x = r.minX + 1; x <= r.maxX - 1; x += 7) { box(x, 1.9, z + side * 2.6, .3, 3.8, .3, concrete); solid(x, z + side * 2.6, .4, .4); }
        for (let y = 6; y < 12.5; y += 3) { box(c.x, y, z + side * .13, c.w - 2, 1.3, .26, hallGlass); box(c.x, y - 1.2, z + side * .13, c.w - 1, .8, .26, band); }
      }
      box(c.x, 13.3, c.z, c.w + 1, .6, c.d + 1, stone); pitched({ minX: r.minX + 4, maxX: r.maxX - 4, minZ: r.minZ + 2, maxZ: r.maxZ - 2 }, 13.6, 1.6, 'x', rust, .2);
      sign(i ? 'BLK 5 CHANGI VILLAGE ROAD' : 'BLK 1 CHANGI VILLAGE ROAD', c.x, 4.9, r.maxZ + 2.9, 16, .9, '#7c3a2a');
    }
    // The lane: kopitiam tables under umbrellas, planters, benches and racks of hired bicycles.
    for (const x of [-104, -98]) { table(x, -161.2); cylinder(x, 2.2, -161.2, .07, 2.8, steel); box(x, 3.3, -161.2, 2.8, .12, 2.8, x % 4 ? rust : teal); }
    table(-78, -160.8); table(-74, -160.8); planter(-100, -154.6, 8, 1.2); bench(-76, -154.8); rack(-69.4, -161.4); rack(-116, -170, 'z');
    hotelBlock(CHANGI_VILLAGE_HOTEL, 28, 'VILLAGE HOTEL CHANGI', 1);
    // Changi Point Ferry Terminal: a hall of two floors with a roof terrace and a lookout, a canopy out towards the
    // jetty, queue rails, benches, a ticket kiosk and the boards that say where the boats go.
    const f = CHANGI_FERRY_TERMINAL, fc = centre(f);
    wall(f, 7, white); box(fc.x, 7.3, fc.z, fc.w + 1.4, .6, fc.d + 1.4, teal); box(f.minX + 3, 9.4, fc.z, 5, 3.6, 5, white, scene, true); box(f.minX + 3, 11.4, fc.z, 6.4, .4, 6.4, teal);
    for (let y = 2; y < 7; y += 3.4) { box(fc.x, y, f.maxZ + .15, fc.w - 3, 1.8, .3, hallGlass); box(f.maxX + .15, y, fc.z, .3, 1.8, fc.d - 3, hallGlass); }
    box(f.maxX + 6, 3.4, fc.z - 2, 12, .3, 8, teal, scene, true); for (const x of [f.maxX + 1.4, f.maxX + 11]) for (const dz of [-5.4, 1.4]) post(x, fc.z + dz, 3.3, steel, .16);
    overhead({ minX: f.maxX, maxX: f.maxX + 12, minZ: fc.z - 6, maxZ: fc.z + 2 }, 3.2, 3.8);
    sign('CHANGI POINT FERRY TERMINAL', fc.x, 5.4, f.maxZ + .4, 16, 1.2, '#376961');
    sign('UBIN BUMBOAT · BOARD ON FOOT', -14, 3.9, -199.2, 9, .7, '#376961').rotation.y = Math.PI;
    for (const dz of [-1.2, 1.2]) { box(f.maxX + 6, .55, fc.z - 2 + dz, 8, 1.1, .08, steel); low(f.maxX + 6, fc.z - 2 + dz, 8, .2, 1.1); }
    bench(-8, -187.4); bench(-36, -183); hut(0, -187, 2.6, 2.6, 2.6, white, teal); rack(-30, -182.8); lamp(-44, -199); lamp(2, -193.5);
    // Bumboats lying in the creek, either side of the footbridge.
    boat(17.5, -152, .22); boat(19, -176, -.08, mat('#6d4a36'));
    lamp(34, -164);
  }
  // Changi Sailing Club: a clubhouse under a pitched roof with a terrace of tables facing the bay, and a yard of
  // dinghies on their trolleys with their masts up.
  {
    const c = CHANGI_SAILING_CLUB, cc = centre(c), y = CHANGI_BOAT_YARD;
    wall({ ...c, minZ: c.minZ + 5 }, 4.4, white); pitched(c, 4.4, 2.4, 'x', navy, 1.2); overhead({ ...c, maxZ: c.minZ + 5 }, 4.4, 7);
    for (const x of [c.minX + .5, c.maxX - .5]) post(x, c.minZ + .5, 4.4, wood, .2);
    box(cc.x, 2, c.minZ + 4.85, cc.w - 4, 2.6, .3, hallGlass);
    for (const dx of [-8, -2.6, 2.6, 8]) table(cc.x + dx, c.minZ + 2.4);
    sign('CHANGI SAILING CLUB', cc.x, 3.4, c.maxZ + .3, 14, 1, '#2b4a6b');
    for (const [i, [x, z]] of ([[-176, -170], [-170, -162], [-176, -154], [-164, -170], [-164, -154], [-200, -150], [-192, -150]] as const).entries()) {
      box(x, .7, z, 1.5, .6, 4.2, i % 2 ? white : pale, scene, true); low(x, z, 1.5, 4.2, 1.1); cylinder(x, 3.6, z - .6, .06, 5.4, steel); box(x, 1.3, z + .6, .06, .06, 2.4, steel);
    }
    rack(y.minX + 3, y.maxZ - 2); lamp(y.maxX - 2, y.minZ + 2); bench(-202, -180);
  }
  // Changi Beach Park. Shelters with a stone table under each along the back of the beach, barbecue pits beside
  // them, a playground on sand by the footbridge, a block of toilets, racks, and the park's name at its gate.
  {
    const beachWalk = CHANGI_STREETS.find(street => street.id === 'beach-walk')!;
    along(planPath(beachWalk, 1), 44, 30, (px, pz, nx, nz, _yaw, i) => {
      const out = shoreDistance(px + nx * 3, pz + nz * 3) < shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1, x = Math.round(px + nx * out * 5.4), z = Math.round(pz + nz * out * 5.4), ridgeX = Math.abs(nz) > Math.abs(nx);
      const r = ridgeX ? { minX: x - 2.8, maxX: x + 2.8, minZ: z - 2.2, maxZ: z + 2.2 } : { minX: x - 2.2, maxX: x + 2.2, minZ: z - 2.8, maxZ: z + 2.8 };
      if (shoreDistance(x, z) < 3.4 || !onLand(x, z) || kit.obstacles.some(o => o.maxX > r.minX - 1 && o.minX < r.maxX + 1 && o.maxZ > r.minZ - 1 && o.minZ < r.maxZ + 1 && (o.maxY ?? 9) > .3)) return;
      for (const qx of [r.minX + .3, r.maxX - .3]) for (const qz of [r.minZ + .3, r.maxZ - .3]) post(qx, qz, 2.8, wood, .16);
      pitched(r, 2.8, 1.3, ridgeX ? 'x' : 'z', teal, .8); table(x, z);
      const [bx, bz] = ridgeX ? [x + 5.4, z] : [x, z + 5.4];
      if (i % 2 === 0 && shoreDistance(bx, bz) > 2.6) { box(bx, .4, bz, 1.2, .8, 1.2, stone, scene, true); box(bx, .86, bz, 1, .1, 1, dark); low(bx, bz, 1.2, 1.2, .9); }
    });
    const p = CHANGI_PLAY;
    for (const dx of [-2.6, 2.6]) { box(p.x + dx, 1.5, p.z - 3, .14, 3, .14, steel); solid(p.x + dx, p.z - 3, .3, .3); }
    box(p.x, 3, p.z - 3, 5.4, .14, .14, steel); for (const dx of [-1.2, 1.2]) box(p.x + dx, .7, p.z - 3, .6, .08, .3, dark);
    box(p.x, 1.2, p.z + 3, 3, .2, 3, plank); for (const dx of [-1.4, 1.4]) for (const dz of [-1.4, 1.4]) { box(p.x + dx, 1.5, p.z + 3 + dz, .2, 3, .2, wood); solid(p.x + dx, p.z + 3 + dz, .3, .3); }
    box(p.x, 3.1, p.z + 3, 3.6, .2, 3.6, rust, scene, true); turned(p.x + 3.4, .7, p.z + 3, 4, .14, 1, .34, safety); low(p.x + 3.6, p.z + 3, 3.6, 1, 1.2);
    bench(p.x - 9.6, p.z, 'z');
    for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]] as const) { box(160 + dx, 1.1, -138 + dz, .16, 2.2, .16, steel); solid(160 + dx, -138 + dz, .3, .3); box(160 + dx, .5, -138 + dz + .9, 1.4, 1, .5, dz > 0 ? safety : teal); low(160 + dx, -138 + dz + .9, 1.4, .5, 1); }
    box(160, 2.2, -141, 6, .12, .12, steel);
    const b = CHANGI_PARK_BLOCK, bc = centre(b);
    hut(bc.x, bc.z, bc.w, bc.d, 3.2, pale, teal); box(bc.x, 1.6, b.minZ - .1, 2, 2.2, .2, dark); planter(bc.x, b.maxZ + 1.4, bc.w, 1.2); rack(b.minX - 3, bc.z, 'z');
    box(48, 1, -161.4, 9, 2, .5, stone, scene, true); solid(48, -161.4, 9, .5); sign('CHANGI BEACH PARK', 48, 1.2, -161.1, 8, .9, '#2f5140');
    rack(53, -174.6); hut(53, -168.6, 3, 3, 2.8, white, safety);
  }
  // The airport's fire station: three tall red doors on its yard, two crash tenders standing out in front of them,
  // and the drill tower.
  {
    const s = CHANGI_FIRE_STATION, sc = centre(s);
    wall(s, 9, pale); box(sc.x, 9.3, sc.z, sc.w + 1, .6, sc.d + 1, stone); box(sc.x, 8.2, s.minZ - .2, sc.w, 1, .3, red);
    for (const dx of [-14, 0, 14]) box(sc.x + dx, 3.2, s.minZ - .15, 9, 6.2, .3, red);
    box(s.maxX + 5, 9, s.maxZ - 5, 6, 18, 6, concrete, scene, true); solid(s.maxX + 5, s.maxZ - 5, 6, 6); for (let y = 4; y < 18; y += 4.5) box(s.maxX + 5, y, s.maxZ - 8.1, 3, 1.6, .2, dark);
    vehicle(sc.x - 14, s.minZ - 5.4, 3, 9, 3.4, lime); vehicle(sc.x + 14, s.minZ - 5.4, 3, 9, 3.4, lime);
    sign('AIRPORT EMERGENCY SERVICE', sc.x, 7.6, s.minZ - .4, 24, 1.3, '#8a2a24').rotation.y = Math.PI;
  }
  // The car park south of the hotel: cars in two rows, a pay station and lamps.
  {
    const p = CHANGI_CAR_PARK, colours = [silver, navy, white, rust, dark, teal];
    for (const [row, x] of [p.minX + 6, p.maxX - 6].entries()) for (let i = 0; i < 5; i++) { if ((i + row) % 3 === 2) continue; vehicle(x, p.minZ + 5 + i * 6, 4.4, 1.9, 1.3, colours[(i * 2 + row) % colours.length]); }
    hut(p.maxX + 3, p.minZ + 3, 2.4, 2.4, 2.6, white, navy); shelter({ minX: p.maxX + 1, maxX: p.maxX + 6.6, minZ: p.minZ + 14, maxZ: p.minZ + 18 }, 2.8, steel, teal, 'z'); lamp(p.minX + 16, p.minZ + 1); lamp(p.minX + 16, p.maxZ - 1);
  }
  // Under the departure viaduct, on each hall's pavement: rows of baggage trolleys, a taxi queue's rails, benches
  // and planters; two taxis wait at Terminal 1's stand.
  {
    const trolleys = (x: number, z: number, along: 'x' | 'z') => { const [w, d] = along === 'x' ? [4.4, 1.3] : [1.3, 4.4]; box(x, .55, z, w, 1, d, silver); low(x, z, w, d, 1.1); };
    for (const x of [-120, -98, -24]) trolleys(x, -19.4, 'x'); for (const z of [34, 110]) { trolleys(29.6, z, 'z'); trolleys(-177.6, z, 'z'); }
    for (const x of [-100, -40]) planter(x, -12, 6, 1.4); for (const z of [58, 98]) { planter(22, z, 1.4, 6); planter(-162.4, z, 1.4, 6); }
    for (const dz of [-1.1, 1.1]) { box(-8, .55, -15.5 + dz, 12, 1.1, .08, steel); low(-8, -15.5 + dz, 12, .2, 1.1); }
    vehicle(2, -8.2, 4.4, 1.8, 1.4, mat('#3f6fa8')); vehicle(8.4, -8.2, 4.4, 1.8, 1.4, safety);
    box(-8, 3, -15.5, 13, .2, 4, teal, scene, true); for (const dx of [-6, 6]) post(-8 + dx, -13.8, 2.9, steel, .14);
    sign('TAXI', -8, 3.5, -17.4, 3, .8, '#2b4a6b');
    // Across Terminal 2's long pavement, so that nobody sees down it from end to end: information kiosks, a planter
    // set crossways each side of the link bridge and two cars set down at the kerb.
    hut(27, 50, 3, 3, 2.8, white, navy); hut(25.4, 104.6, 3, 3, 2.8, white, navy); planter(27.6, 64, 5, 1.4); planter(24.6, 84, 5, 1.4);
    vehicle(21.4, 40, 1.8, 4.4, 1.4, silver); vehicle(21.4, 112, 1.8, 4.4, 1.4, mat('#3f6fa8')); bench(-60, -19.6); bench(-140, -19.6); bench(29.8, 60, 'z'); bench(-177.8, 60, 'z');
  }

  /** A bus stop: a glass back, a roof and a bench. `along` is the axis its back runs down, and `away` the side its
   * back is on (the side the road is not on). */
  function busStop(x: number, z: number, away: 1 | -1, alongAxis: 'x' | 'z' = 'x') {
    if (alongAxis === 'x') { box(x, 1.2, z, 8, 2.4, .3, hallGlass); solid(x, z, 8, .3); box(x, 2.6, z - away * 1.1, 8.6, .2, 2.6, teal); box(x, .45, z - away * .8, 6, .1, .5, wood); }
    else { box(x, 1.2, z, .3, 2.4, 8, hallGlass); solid(x, z, .3, 8); box(x - away * 1.1, 2.6, z, 2.6, .2, 8.6, teal); box(x - away * .8, .45, z, .5, .1, 6, wood); }
  }
  // Bus stops with their backs to the lawn: a stop is set back from the kerb of the road it serves.
  {
    const stop = (id: string, x: number, z: number, side: 1 | -1) => {
      const road = roadLines.find(r => r.id === id)!, line = road.line; let best = { d: Infinity, x, z, tx: 1, tz: 0 };
      for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best.d) best = { d, x: ax + dx * t, z: az + dz * t, tx: dx / l, tz: dz / l }; }
      const alongX = Math.abs(best.tx) > Math.abs(best.tz), reach = road.half + 1.4;
      if (alongX) busStop(Math.round(best.x), Math.round((best.z + side * reach) * 10) / 10, side, 'x'); else busStop(Math.round((best.x + side * reach) * 10) / 10, Math.round(best.z), side, 'z');
    };
    stop('loyang-avenue', -206, -102, 1); stop('nicoll-drive', 90, -124, -1); stop('changi-coast-road', 213, 100, 1); stop('changi-coast-road', 212, -30, 1);
    stop('airport-boulevard', -155, 212, -1); stop('airport-boulevard', 9, 214, 1); stop('airport-cargo-road', -197, -76, -1);
  }
  yield;

  // Along the Coastal Boardwalk's shore walk, the beach's park connector and the airport's own walks: a lamp to one
  // side and, every other time, a bench on the other; racks of bicycles now and then on the park connector.
  for (const id of ['coastal-walk', 'coastal-walk-west', 'beach-walk', 'south-walk', 'park-walk', 'hotel-walk']) {
    const walk = CHANGI_STREETS.find(s => s.id === id)!;
    along(planPath(walk, 2), 26, 10, (px, pz, nx, nz, yaw, n) => {
      const out = shoreDistance(px + nx * 3, pz + nz * 3) > shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1;
      const lx = px + nx * out * (walk.width / 2 + 1), lz = pz + nz * out * (walk.width / 2 + 1), bx = px + nx * out * (walk.width / 2 + 1.2) + Math.cos(yaw) * 6, bz = pz + nz * out * (walk.width / 2 + 1.2) - Math.sin(yaw) * 6;
      if (free(lx, lz, 1.2, 0, id)) lamp(lx, lz);
      if (n % 2 && free(bx, bz, 1.6, 0, id)) seat(bx, bz, yaw);
      const rx = Math.round(px + nx * out * (walk.width / 2 + 2.2) - Math.cos(yaw) * 9), rz = Math.round(pz + nz * out * (walk.width / 2 + 2.2) + Math.sin(yaw) * 9);
      if (id === 'beach-walk' && n % 4 === 2 && free(rx, rz, 3, 0, id)) rack(rx, rz, Math.abs(nz) > Math.abs(nx) ? 'x' : 'z');
    });
    yield;
    yield;
  }

  // Trees. Coconut palms along the back of the beach and behind the Coastal Boardwalk; royal palms down Airport
  // Boulevard's lawns; the roads' own trees behind their pavements; and rain trees, yellow rain trees and tembusu
  // over the lawns the plan left bare. Nothing is planted on the apron or the field.
  {
    for (const id of ['beach-walk', 'coastal-walk', 'coastal-walk-west']) {
      const walk = CHANGI_STREETS.find(s => s.id === id)!;
      along(planPath(walk, 1), 15, 5, (px, pz, nx, nz, _yaw, k) => { const out = shoreDistance(px + nx * 3, pz + nz * 3) > shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1; palm(px + nx * (4.5 + k % 2 * 2) * out, pz + nz * (4.5 + k % 2 * 2) * out, 9 + k % 3, 'coconut'); if (k % 2) palm(px - nx * 4.2 * out, pz - nz * 4.2 * out, 8 + k % 3, 'coconut'); });
      yield;
    }
    for (const [n, street] of roads.entries()) {
      const line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 2.6, boulevard = street.id === 'airport-boulevard';
      along(line, boulevard ? 18 : 26, 13, (px, pz, nx, nz, _yaw, k) => { const side = k % 2 ? 1 : -1; if (boulevard) palm(px + nx * offset * side, pz + nz * offset * side, 11, 'royal'); else shade(px + nx * offset * side, pz + nz * offset * side, 9 + k % 3, n % 2 ? 'yellow-rain-tree' : 'rain-tree'); });
      yield;
    }
    // Behind Terminal 3, along the district's west edge, and between the cargo road and the hall.
    for (let z = 14; z < 136; z += 13) shade(-249, z, 10 + z % 3, z % 2 ? 'tembusu' : 'rain-tree', false, 8);
    for (let gx = -250; gx < 254; gx += 15) for (let gz = -214; gz < 220; gz += 15) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 10, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 10;
      shade(tx, tz, 9 + Math.abs(gx + gz) % 5, (gx + gz) % 3 ? (gx + gz) % 2 ? 'tembusu' : 'rain-tree' : 'yellow-rain-tree', false, 8);
      yield;
    }
  }

  const pedestrians = ['#eceadc', '#7fa3b0', '#d8b24a', '#5d8a4c'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(J.x - 24 + index * 2, J.z + 24, shirt, skin, dark), walker(-100 + index * 22, -14.5, shirt, skin, dark)]);
  const car = kit.car(mat('#93a7ae'), hallGlass, mat('#ddd8c8'), dark);
  const stamps = stampRings(CHANGI_STAMPS, orange);
  const ubinFerry = bumboat(kit, -27, -213, Math.PI / 2);
  scene.userData.ferryLanding = { name: 'Changi Point Ferry Terminal', x: -14, z: -216 };
  scene.userData.districtFeatures = ['toroidal-glazed-roof', 'radial-rib-mullions', 'oculus-waterfall', 'terraced-basin', 'ring-walkways', 'forest-valley-terraces', 'terminal-halls-round-the-dome', 'departure-viaduct', 'skytrain-beam', 'link-bridges', 'flared-control-cab', 'fenced-apron', 'stand-markings', 'airliners-at-jet-bridges', 'baggage-trains', 'airfreight-sheds', 'curved-sea-shore', 'creek-footbridge', 'coastal-boardwalk', 'hawker-centre-hall', 'village-shop-rows', 'bus-terminal', 'changi-point-bumboat-jetty', 'beach-shelters', 'coastal-palms', 'bent-roads'];
  scene.userData.referenceFeatures = ['jewel-triangular-exterior-glazing', 'changi-tower-pale-shaft-blue-strip', 'changi-tower-spherical-radome'];

  // Levolution (docs/LEVOLUTION.md): the taxi queue's shelter on Terminal 2's kerb comes down (Terminal 2); the
  // awning over the village lane's tables comes down (Changi Village); the event tent inside Jewel's north door and
  // the shelter on the tower's court come down (the large arena).
  stageCanopy(kit, 'arrival-canopy', 26.5, 92, 6, 5);
  stageCanopy(kit, 'lane-awning', -76, -160.6, 8, 3.6);
  stageCanopy(kit, 'valley-tent', J.x + 9, J.z - 48, 8, 5);
  stageCanopy(kit, 'court-shelter', J.x - 20, CHANGI_TOWER.z - 14, 8, 5);
  // And the two shelters between the tower's foot and the station's hall (the station's arena).
  stageCanopy(kit, 'station-shelter-west', -91, 172.6, 7, 4); stageCanopy(kit, 'station-shelter-east', -49, 172.6, 7, 4);
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('changi', [CHANGI_SPAWN, ...CHANGI_STAMPS, ...arenaPoints('changi')]);
  const fits = (x: number, z: number, r: number) => clearOfPassages('changi', x, z, r) && onLand(x, z) && !inApron(x, z, 2) && !keepClear.some(k => within(k, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r)
    && !(scene.userData.traversalObstacles ?? []).some((o: Rect) => within(o, x, z, 2));
  const species = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, species[t.species], true);
  });
  yield;
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }

  const K = CHANGI_LINKS, [g1, g2] = G.levels, deckColour = '#c8bdaa';
  const world = withVerticalPlaces(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      ubinFerry.animate(time);
      fall.forEach(drop => { const phase = (time * .9 + drop.userData.phase * .2) % 1; drop.scale.x = drop.scale.z = (4.6 + drop.userData.phase * .65) * (.94 + phase * .12); });
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -130 + ((time * 1.5 + index * 29) % 120); person.rotation.y = -Math.PI / 2; }
        else { person.position.z = J.z + 20 + ((time * 1.1 + index * 13) % 8); person.rotation.y = Math.PI; }
      });
    },
  }), [{
    id: 'jewel-forest-levels', name: 'Jewel forest valley galleries and link bridges',
    note: 'Two galleries round Jewel\'s forest valley under the dome, a flight across the valley between them each way, and a link bridge from the first gallery over Airport Boulevard to Terminal 2 and to Terminal 3 with a stair down into each hall. Authored, not a surveyed interior.',
    floors: [
      ...G.levels.flatMap((y, i) => [
        { id: `${i ? 'canopy' : 'garden'}-west`, x: J.x - G.out, z: J.z, y, width: G.wide, depth: G.reach * 2, color: deckColour },
        { id: `${i ? 'canopy' : 'garden'}-east`, x: J.x + G.out, z: J.z, y, width: G.wide, depth: G.reach * 2, color: deckColour },
        { id: `${i ? 'canopy' : 'garden'}-north`, x: J.x, z: J.z - G.out, y, width: (G.out - G.wide / 2) * 2, depth: G.wide, color: deckColour },
        { id: `${i ? 'canopy' : 'garden'}-south`, x: J.x, z: J.z + G.out, y, width: (G.out - G.wide / 2) * 2, depth: G.wide, color: deckColour },
      ]),
      { id: 'link-west', x: (-192 + J.x - G.reach) / 2, z: K.z, y: K.y, width: J.x - G.reach + 192, depth: K.wide, color: '#d6d3c6', supports: false },
      { id: 'link-east', x: (J.x + G.reach + 44) / 2, z: K.z, y: K.y, width: 44 - J.x - G.reach, depth: K.wide, color: '#d6d3c6', supports: false },
    ],
    connections: [
      { id: 'west-arrival', from: { x: J.x - G.reach - 12, z: J.z - 24, y: 0 }, to: { x: J.x - G.reach, z: J.z - 24, y: g1 }, width: 5, stairs: true },
      { id: 'east-arrival', from: { x: J.x + G.reach + 12, z: J.z + 24, y: 0 }, to: { x: J.x + G.reach, z: J.z + 24, y: g1 }, width: 5, stairs: true },
      { id: 'north-canopy', from: { x: J.x - G.out + G.wide / 2, z: J.z - 26, y: g1 }, to: { x: J.x + G.out - G.wide / 2, z: J.z - 26, y: g2 }, width: 4, stairs: true },
      { id: 'south-canopy', from: { x: J.x + G.out - G.wide / 2, z: J.z + 26, y: g1 }, to: { x: J.x - G.out + G.wide / 2, z: J.z + 26, y: g2 }, width: 4, stairs: true },
      { id: 'terminal-2-stair', from: { x: 41, z: K.z + K.wide / 2 + 20, y: 0 }, to: { x: 41, z: K.z + K.wide / 2, y: K.y }, width: 4, stairs: true },
      { id: 'terminal-3-stair', from: { x: -189, z: K.z + K.wide / 2 + 20, y: 0 }, to: { x: -189, z: K.z + K.wide / 2, y: K.y }, width: 4, stairs: true },
    ],
    fixtures: G.levels.flatMap(y => [-1, 1].flatMap(side => [-30, 0, 30].map(dz => ({ x: J.x + side * (G.out + 1), z: J.z + dz, y: y + .65, width: 4, height: 1.3, depth: 2, color: '#56734b', solid: true })))),
  }]);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
