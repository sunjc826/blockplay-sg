import { faceUp } from './face-up';
import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { isCarSized, parkCar } from './parked-cars';
import { clearOfPassages } from './passages';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TUAS_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageFall, stageImpact, stageTip } from './stage-parts';
import { stageCanopy } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { block, deckRect, insideOutline, insideTuasWater, lineDistance, offsetRing, rect, rectOutline, shoreDistance, tuasWaterRows, TUAS_AREAS, TUAS_BANK, TUAS_BUND, TUAS_COURT, TUAS_DECKS, TUAS_DOCK, TUAS_FLARE, TUAS_FUEL, TUAS_HULL, TUAS_KERBED, TUAS_LAND, TUAS_LAYDOWN, TUAS_LINK, TUAS_LORRY_PARK, TUAS_QUAY, TUAS_QUAY_CRANES, TUAS_SEA, TUAS_SHIP, TUAS_SLIP, TUAS_STREETS, TUAS_TANKS, TUAS_VIADUCT, TUAS_VIADUCT_LINE, TUAS_YARD, TUAS_YARD_QUAY, type Rect } from './tuas-layout';
export { TUAS_KERBED, TUAS_MAP_ROADS } from './tuas-layout';

// On Tuas Link's forecourt, looking south down the viaduct's bend to the process plant and the flare.
export const TUAS_SPAWN = { x: -53, z: -80, yaw: Math.PI };
export const TUAS_BOUNDS = { minX: -280, maxX: 260, minZ: -215, maxZ: 215, groundHeight: TUAS_KERBED.height };
export { TUAS_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Tuas, rebuilt in December 2026 from the `industrial-shore` level plan
 * (src/plans/tuas-shore.ts). North is -z. The strait is along the west: the expressway runs in along the north to Tuas
 * Checkpoint and goes out over the water as the Second Link, a marina lies behind its breakwater below it, and a
 * seawall road goes down the coast and round the reclaimed corner. The south shore is quays: the container port with
 * its four blocks under two rail gantries, the quay cranes and a ship alongside, then the shipyard with its slipway, its
 * fabrication hall and a dry dock whose floor you walk, under the ship on its blocks. The East West Line comes in on a
 * viaduct beside Pioneer Road, bends north with Tuas West Road and ends at Tuas Link. The tank farm, the process plant
 * under its flare and the workers' dormitory fill the ground west of the bend; the workshops, the factories and the
 * laydown yard lie either side of Tuas Avenue 12. The ground is data in tuas-layout.ts. The station's green louvers and
 * pale concrete beams, and the avenue's tall roadside trees over their verge, are the reviewed features. Everything
 * else is drawn from general knowledge (docs/TUAS.md).
 */
export function buildTuasScene() { return takeAllSteps(buildTuasSteps()); }
/** `buildTuasScene`, able to stop between its parts. */
export function* buildTuasSteps() {
  const kit = createSceneKit({ look: 'industrial',
    background: '#c6ced3', fogNear: 300, fogFar: 940,
    sun: { x: 160, y: 205, z: -90 }, shadow: { extent: 290, far: 700 },
    hemisphere: { sky: '#eef4f7', ground: '#7a776c', intensity: 1.75 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#e6e4d6'), concrete = mat('#a8a79e'), pale = mat('#dcd6c8'), stone = mat('#b0afa6'), dark = mat('#333e44');
  const sea = kit.water('strait');
  // Bare metal is all reflection: its colour is what it reflects head-on, and it takes more of the sky than the
  // fill light alone carries, or it reads as dark paint.
  const metal = (color: string, roughness: number) => { const m = mat(color, roughness, 1); m.envMapIntensity = 1.7; return m; };
  const steel = roundMetalBars(metal('#bcc3c7', 0.3)), galv = metal('#d3d8da', 0.26), tank = metal('#d9dbd8', 0.42), pipe = metal('#aab1b4', 0.34);
  const rust = mat('#a05a38'), safety = mat('#d8a02a'), hazard = mat('#c4472e'), blue = mat('#3377aa'), sheet = mat('#9fb0b4', .6, .2);
  const glass = mat('#6d90a0', 0.24, 0.3), hull = mat('#2b4652'), boot = mat('#8c3a2c'), louver = mat('#1d593e');
  const orange = mat('#f0a044'), skin = mat('#b18c71'), wood = mat('#7b6148'), leaf = mat('#4a7040'), tarp = mat('#4d7f8f');
  // Container paint: a semi-gloss coat, so a stack catches the sky along its ribs.
  const boxes = ['#a8563a', '#2f6b78', '#4f7a45', '#93938a', '#b08a3a', '#7a5c86'].map(color => mat(color, .58));
  // Every generated window on a workshop or a factory is a factory floor.
  const works = mat('#dcd6c8'); works.userData.nightRooms = 'factory';
  const shopGlass = mat('#6a8f9c', .24, .3); shopGlass.userData.nightShopWindow = ['kopitiam', 'provisionShop'];

  // Ground. The district is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways
  // a kerb down, with kerbs, verges, footways and road paint. Every yard and walk of the plan is laid flat on the grass
  // and, like the grass, stops at the kerb (tuas-layout.ts). Flat layers a few centimetres apart flicker from across
  // the district, so each is also pulled towards the camera.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, TUAS_KERBED, {
    key: 'tuas', land: TUAS_LAND, tarmac: mat('#4f5558', .9), water: insideTuasWater,
    within: (x, z) => x > -278 && x < 258 && Math.abs(z) < 218,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const yard = layer('#b3afa3', 2), gravel = layer('#a39d8e', 3), lane = layer('#cfc9b8', 4), slab = layer('#c3beb1', 3), wharf = layer('#96988f', 3), tarmac = layer('#565c5f', 5), courtBlue = layer('#5b86a0', 5), yellow = layer('#d9b13a', 6), paint = layer('#e8e6da', 6);
  gravel.userData.soil = true;
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const centre = (r: Rect) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, d: r.maxZ - r.minZ });
  // The land is one sheet with the sea left out of it.
  {
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(shapeOf(TUAS_LAND)).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#829767'));
    // Its outline, with the water and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  // The sea: banks that fall from the top of the shore to the water, a flat bed under it and the water itself, out
  // past the horizon to the west and the south. With a bed of its own the sea is water over a basin the district carved
  // (water-beds), so none is generated for it. Nobody goes down the bank: a wall, a quay's edge or rocks line its top,
  // and the water is collision from the shore out except under the bridge and the marina's pontoons.
  {
    const b = TUAS_BANK, positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const tones = ['#a9a79a', '#85836f', '#6f7468'].map(color => new THREE.Color(color));
    const outline = TUAS_SEA, rings = [outline, offsetRing(outline, -(b.run - .6)), offsetRing(outline, -(b.run + 2.4))], heights = [-.02, b.surface + .1, b.bed], n = outline.length;
    for (let i = 0; i < n; i++) rings.forEach((ring, k) => { positions.push(ring[i][0], heights[k], ring[i][1]); colors.push(tones[k].r, tones[k].g, tones[k].b); });
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, c = (i + 1) % n * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
    const banks = geo(new THREE.BufferGeometry()); banks.setIndex(indices);
    banks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); banks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); faceUp(banks);
    const earth = mat('#ffffff', .96); earth.vertexColors = true; earth.side = THREE.DoubleSide;
    const slopes = new THREE.Mesh(banks, earth); slopes.name = 'tuas-sea-banks'; slopes.receiveShadow = true; slopes.userData.waterBed = b.surface; scene.add(slopes);
    const sheetOf = (inset: number, y: number) => geo(new THREE.ShapeGeometry(shapeOf(offsetRing(outline, -inset))).rotateX(-Math.PI / 2).translate(0, y, 0));
    const floor = new THREE.Mesh(sheetOf(b.run + 2, b.bed - .02), mat('#66705f', .96)); floor.name = 'tuas-sea-bed'; floor.userData.waterBed = b.surface; scene.add(floor);
    // The water is a band of quads along the shore and one sheet beyond it, so that water-beds, which reads the sea
    // from a sample of its faces, is not shown mostly slivers lying over the bank's top (changi-scene.ts).
    const inner = offsetRing(outline, -(b.run - .1)), outer = offsetRing(outline, -(b.run + 3)), band: number[] = [];
    const flip = (inner[1][0] - inner[0][0]) * (outer[0][1] - inner[0][1]) - (inner[1][1] - inner[0][1]) * (outer[0][0] - inner[0][0]) < 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, quad = flip ? [inner[i], inner[j], outer[i], inner[j], outer[j], outer[i]] : [inner[i], outer[i], inner[j], inner[j], outer[i], outer[j]];
      for (const [x, z] of quad) band.push(x, b.surface, z);
    }
    const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(band, 3)); strip.computeVertexNormals();
    const far = new THREE.ShapeGeometry(shapeOf(outer)).rotateX(-Math.PI / 2).translate(0, b.surface, 0).toNonIndexed(); far.deleteAttribute('uv');
    const whole = geo(mergeGeometries([strip, far], false)!); strip.dispose(); far.dispose();
    const water = new THREE.Mesh(whole, sea); water.name = 'tuas-sea-water'; water.receiveShadow = true; water.userData.rainContact = 'water'; scene.add(water);
  }
  yield;
  for (const row of tuasWaterRows()) kit.obstacles.push({ ...row, maxY: .2 });

  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the yards.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number) {
    const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  const roads = TUAS_STREETS.filter(street => street.kind === 'road');
  const stripe = (line: readonly PlanPoint[], width: number, material: THREE.Material) => flat(planRibbon(line, width), material, .02);
  const D = TUAS_DOCK, H = TUAS_HULL, Y = TUAS_YARD, Q = TUAS_QUAY_CRANES, B = TUAS_BUND, link = TUAS_LINK;
  for (const area of TUAS_AREAS) flat(planOutline(area), area.id === 'laydown-yard' ? gravel : area.id === 'port-yard' ? wharf : yard, .004);
  // Inside the bund the ground is gravel; the halls, the dock's floor and the dormitory's canteen are concrete slabs.
  flat(rectOutline(B.lot), gravel, .008);
  for (const id of ['hall-west', 'hall-east', 'fabrication-hall', 'dormitory-canteen', 'industrial-canteen']) flat(rectOutline(block(id)), slab, .008);
  flat(rectOutline(rect(D.x - D.half, D.minZ, D.x + D.half, D.maxZ)), slab, .008);
  for (const street of TUAS_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), lane, .012);
  // Tarmac: the lorry park, the fuel station's drive, the checkpoint's lanes and the port's lorry lanes.
  flat(rectOutline(TUAS_LORRY_PARK), tarmac, .016); flat(rectOutline(TUAS_FUEL), tarmac, .016); flat(rectOutline(rect(-238, -176, -176, -144)), tarmac, .016);
  flat(rectOutline(TUAS_COURT), courtBlue, .016);
  {
    const L = TUAS_LORRY_PARK, c = TUAS_COURT, k = centre(c);
    for (let z = L.minZ + 4; z <= L.maxZ; z += 5) stripe([[L.minX + 1, z], [L.minX + 16, z]], .18, paint);
    for (let z = L.minZ + 4; z <= L.maxZ; z += 5) stripe([[L.maxX - 16, z], [L.maxX - 1, z]], .18, paint);
    // The dormitory's court: a centre line, two arcs' boxes and the edges.
    for (const [a, b] of [[[c.minX + .6, c.minZ + .6], [c.maxX - .6, c.minZ + .6]], [[c.minX + .6, c.maxZ - .6], [c.maxX - .6, c.maxZ - .6]], [[c.minX + .6, c.minZ + .6], [c.minX + .6, c.maxZ - .6]], [[c.maxX - .6, c.minZ + .6], [c.maxX - .6, c.maxZ - .6]], [[k.x, c.minZ + .6], [k.x, c.maxZ - .6]], [[c.minX + 6, k.z - 3], [c.minX + 6, k.z + 3]], [[c.maxX - 6, k.z - 3], [c.maxX - 6, k.z + 3]]] as [PlanPoint, PlanPoint][]) stripe([a, b], .14, paint);
    // The port: the gantries' travelling lanes across both aprons, and the hatched strip under the quay cranes.
    for (const x of Y.cranes) for (const dx of [-17, 17]) stripe([[x + dx, 100], [x + dx, 158]], .3, yellow);
    for (const z of [Q.land - 3, Q.sea + 1.6]) stripe([[TUAS_QUAY.from + 6, z], [TUAS_QUAY.to - 4, z]], .25, yellow);
    for (let x = -120; x <= 20; x += 34) stripe([[x - 6, 100], [x + 6, 100]], .3, paint);
    // The dock's floor: the keel's line, and bays along both sides.
    stripe([[D.x, D.minZ + 2], [D.x, D.maxZ - 4]], .3, yellow); for (let z = D.minZ + 8; z < D.maxZ - 4; z += 12) for (const side of [-1, 1]) stripe([[D.x + side * (D.half - 5), z], [D.x + side * (D.half - .8), z]], .16, paint);
    for (const id of ['hall-west', 'hall-east', 'fabrication-hall']) { const r = block(id); for (const dx of [-3, 3]) stripe([[(r.minX + r.maxX) / 2 + dx, r.minZ + 1], [(r.minX + r.maxX) / 2 + dx, r.maxZ - 1]], .16, yellow); }
    for (let z = -170; z <= -148; z += 5.5) stripe([[-236, z], [-228, z]], .2, paint);
  }
  [...pieces].forEach(([material, parts], i) => {
    const laid = new THREE.Mesh(geo(streets.offRoad(`layer-${i}`, mergeGeometries(parts, false)!)), material);
    // Draped paving: ground cover keeps grass off exactly where it lies and leaves its height alone.
    laid.userData.groundPaving = true; laid.receiveShadow = true; scene.add(laid); parts.forEach(part => part.dispose());
    ownRaycasts.push(lazyRaycast(laid));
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
  /** A rack of bicycles: hoops with a few frames leaning in them, hip high. */
  const rack = (x: number, z: number, along: 'x' | 'z' = 'x') => {
    for (let i = -2; i <= 2; i++) { const [px, pz] = along === 'x' ? [x + i * .9, z] : [x, z + i * .9]; box(px, .45, pz, along === 'x' ? .08 : 1.5, .9, along === 'x' ? 1.5 : .08, steel); if (i % 2) box(px + (along === 'x' ? .2 : 0), .55, pz + (along === 'x' ? 0 : .2), along === 'x' ? .12 : 1.6, .6, along === 'x' ? 1.6 : .12, i > 0 ? rust : louver); }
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
  /** Something `a` along an axis and `v` across it from (`x`, `z`): a lorry, a rack, a boat. `dir` turns it end for end. */
  type Axis = 'x' | 'z';
  const piece = (x: number, z: number, axis: Axis, dir: 1 | -1, a: number, y: number, v: number, la: number, h: number, lv: number, material: THREE.Material, shadow = false) =>
    axis === 'x' ? box(x + a * dir, y, z + v * dir, la, h, lv, material, scene, shadow) : box(x - v * dir, y, z + a * dir, lv, h, la, material, scene, shadow);
  /** A block that can be stood on: a container, a crate, a lorry's bed. */
  const top = (x: number, z: number, w: number, d: number, maxY: number, minY = 0) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY, maxY, supportsTop: true });
  const long = (axis: Axis, x: number, z: number, la: number, lv: number, h: number, minY = 0) => axis === 'x' ? top(x, z, la, lv, h, minY) : top(x, z, lv, la, h, minY);
  /** Containers off the rail yard: `high` of them one on another, ribbed down both sides, with the doors at the `dir` end. */
  const cargo = (x: number, z: number, axis: Axis, high: number, tone: number, base = 0, length = 12.2) => {
    for (let n = 0; n < high; n++) {
      const y = base + 1.4 + n * 2.7, body = boxes[(tone + n * 2) % boxes.length];
      piece(x, z, axis, 1, 0, y, 0, length, 2.6, 2.9, body, n === high - 1);
      for (let a = -length / 2 + .8; a < length / 2 - .5; a += 1.2) piece(x, z, axis, 1, a, y, 0, .3, 2.3, 3.04, body);
      piece(x, z, axis, 1, length / 2 + .05, y, 0, .1, 2.3, .1, dark); for (const v of [-1.1, 1.1]) piece(x, z, axis, 1, length / 2 + .05, y, v, .1, 2.2, .1, galv);
    }
    long(axis, x, z, length, 3, base + high * 2.7, base);
  };
  /** A lorry: a cab at the `dir` end and, behind it, a box body, a flat bed or a container on a chassis. */
  const lorry = (x: number, z: number, axis: Axis, dir: 1 | -1, load: 'box' | 'flat' | 'container' | 'tank', tone = 0) => {
    const length = load === 'container' || load === 'tank' ? 15 : 8.4, cab = length / 2 - 1.1, body = boxes[tone % boxes.length];
    piece(x, z, axis, dir, cab, 1.75, 0, 2.2, 2.3, 2.4, [white, blue, safety][tone % 3], true); piece(x, z, axis, dir, cab + 1.06, 2.1, 0, .12, 1, 2.1, glass);
    piece(x, z, axis, dir, 0, .95, 0, length - .1, .3, 1.6, dark);
    for (const a of load === 'container' || load === 'tank' ? [cab, 1.8, -length / 2 + 1.4, -length / 2 + 2.8] : [cab, -length / 2 + 1.5]) for (const v of [-1, 1]) piece(x, z, axis, dir, a, .5, v, 1, 1, .4, dark);
    const back = -length / 2, front = cab - 1.4, mid = (back + front) / 2, bed = front - back;
    if (load === 'box') piece(x, z, axis, dir, mid, 2.6, 0, bed, 2.9, 2.5, body, true);
    else if (load === 'flat') { piece(x, z, axis, dir, mid, 1.3, 0, bed, .3, 2.5, wood, true); piece(x, z, axis, dir, front - .1, 1.9, 0, .14, 1, 2.42, dark); }
    else if (load === 'container') { piece(x, z, axis, dir, mid, 2.55, 0, 12, 2.6, 2.6, body, true); for (let a = -5.4; a < 5.8; a += 1.35) piece(x, z, axis, dir, mid + a, 2.55, 0, .3, 2.3, 2.74, body); }
    else { const drum = axis === 'x' ? cylinder(x + mid * dir, 2.5, z, 1.3, bed - .6, galv) : cylinder(x, 2.5, z + mid * dir, 1.3, bed - .6, galv); if (axis === 'x') drum.rotation.z = Math.PI / 2; else drum.rotation.x = Math.PI / 2; }
    long(axis, x, z, length, 2.6, load === 'flat' ? 1.45 : load === 'box' ? 4.05 : 3.85);
  };
  /** A forklift: knee-high forks at the `dir` end, a mast and a cage. */
  const forklift = (x: number, z: number, axis: Axis, dir: 1 | -1) => {
    piece(x, z, axis, dir, -.3, .75, 0, 2, .9, 1.3, safety, true); piece(x, z, axis, dir, -.4, 2.15, 0, 1.4, .1, 1.2, dark); for (const a of [-1, .2]) for (const v of [-.5, .5]) piece(x, z, axis, dir, a, 1.65, v, .1, 1, .1, dark);
    for (const v of [-.4, .4]) { piece(x, z, axis, dir, .85, 1.5, v, .14, 2.6, .14, steel); piece(x, z, axis, dir, 1.6, .16, v, 1.3, .1, .2, steel); }
    long(axis, x, z, 3, 1.4, 1.3);
  };
  /** A pallet stack under wrapping, or timber crates: waist to head high. */
  const pallets = (x: number, z: number, h: number, tone = 0, w = 1.6, d = 1.6) => { box(x, .08, z, w, .16, d, wood); box(x, .16 + (h - .16) / 2, z, w - .1, h - .16, d - .1, [wood, boxes[3], tarp, rust][tone % 4], scene, true); top(x, z, w, d, h); };
  /** Oil drums standing together. */
  const drums = (x: number, z: number, n = 4, tone = 0) => { for (let i = 0; i < n; i++) { const px = x + (i % 2) * .72 - .36, pz = z + (i >> 1) * .72 - .36; cylinder(px, .46, pz, .32, .92, boxes[(tone + i) % 5]); } low(x, z + (n > 2 ? 0 : -.36), 1.4, n > 2 ? 1.4 : .7, .92); };
  /** Pipes racked on bearers, three layers, hip high; `la` long. */
  const pipeStack = (x: number, z: number, axis: Axis, la = 8, material: THREE.Material = pipe) => {
    for (const [row, y] of [.45, .95, 1.4].entries()) for (let i = 0; i < 4 - row; i++) { const v = (i - (3 - row) / 2) * .56, c = axis === 'x' ? cylinder(x, y, z + v, .26, la, material) : cylinder(x + v, y, z, .26, la, material); if (axis === 'x') c.rotation.z = Math.PI / 2; else c.rotation.x = Math.PI / 2; }
    for (const a of [-la / 3, la / 3]) { piece(x, z, axis, 1, a, .1, 0, .3, .2, 2.6, wood); for (const v of [-1.25, 1.25]) piece(x, z, axis, 1, a, .7, v, .14, 1.4, .14, dark); }
    long(axis, x, z, la, 2.5, 1.5);
  };
  /** A cable drum lying on its rim: two timber cheeks and a wound core, chest high. */
  const reel = (x: number, z: number, axis: Axis = 'x') => { for (const a of [-.65, .65]) { const c = axis === 'x' ? cylinder(x + a, 1.1, z, 1.1, .14, wood) : cylinder(x, 1.1, z + a, 1.1, .14, wood); if (axis === 'x') c.rotation.z = Math.PI / 2; else c.rotation.x = Math.PI / 2; } const core = cylinder(x, 1.1, z, .75, 1.2, dark); if (axis === 'x') core.rotation.z = Math.PI / 2; else core.rotation.x = Math.PI / 2; low(x, z, axis === 'x' ? 1.5 : 2.2, axis === 'x' ? 2.2 : 1.5, 2.1); };
  /** Steel plates on edge in a rack, head high, or lying in a pile. */
  const plateRack = (x: number, z: number, axis: Axis, la = 7) => { for (const v of [-.9, -.3, .3, .9]) piece(x, z, axis, 1, 0, 1.25, v, la, 2.1, .1, v > 0 ? rust : galv, v === .9); for (const a of [-la / 2, 0, la / 2]) { piece(x, z, axis, 1, a, .9, 0, .2, 1.8, 2.4, dark); } piece(x, z, axis, 1, 0, .12, 0, la + .4, .24, 2.6, dark); axis === 'x' ? solid(x, z, la + .4, 2.6) : solid(x, z, 2.6, la + .4); };
  const platePile = (x: number, z: number, w: number, d: number, h = 1) => { for (let y = .1; y < h; y += .22) box(x + (y * 7 % 1 - .5) * .2, y, z, w, .12, d, y * 5 % 1 > .5 ? rust : galv, scene, y > h - .3); box(x, h / 2, z, w - .4, h - .1, d - .4, dark); top(x, z, w, d, h); };
  /** A concrete road barrier, hip high. */
  const barrier = (x: number, z: number, axis: Axis = 'x', length = 3) => { piece(x, z, axis, 1, 0, .2, 0, length, .4, .7, concrete); piece(x, z, axis, 1, 0, .65, 0, length - .08, .7, .35, stone, true); long(axis, x, z, length, .7, 1); };
  /** A skip of scrap: chest high. */
  const skip = (x: number, z: number, axis: Axis = 'x', tone = 1) => { piece(x, z, axis, 1, 0, .75, 0, 4, 1.4, 2, boxes[tone], true); piece(x, z, axis, 1, 0, 1.5, 0, 3.6, .3, 1.6, rust); for (const a of [-1.2, 0, 1.2]) piece(x, z, axis, 1, a, .75, 0, .14, 1.3, 2.14, dark); long(axis, x, z, 4, 2.1, 1.5); };
  /** A generator or a compressor in its housing: chest high. */
  const genset = (x: number, z: number, axis: Axis = 'x', body: THREE.Material = safety) => { piece(x, z, axis, 1, 0, .95, 0, 3, 1.5, 1.4, body, true); for (const a of [-.9, -.3, .3, .9]) piece(x, z, axis, 1, a, .95, 0, .3, .9, 1.46, dark); piece(x, z, axis, 1, 1, 1.9, 0, .2, .5, .2, dark); long(axis, x, z, 3, 1.5, 1.7); };
  /** Gas bottles chained in a cage: head high. */
  const bottles = (x: number, z: number, axis: Axis = 'x') => { for (let a = -1; a <= 1; a += .5) for (const v of [-.25, .25]) { const [px, pz] = axis === 'x' ? [x + a, z + v] : [x + v, z + a]; cylinder(px, .85, pz, .2, 1.6, v > 0 ? hazard : boxes[1]); } for (const a of [-1.4, 1.4]) for (const v of [-.6, .6]) piece(x, z, axis, 1, a, 1, v, .1, 2, .1, steel); piece(x, z, axis, 1, 0, 2.02, 0, 3, .1, 1.4, galv); axis === 'x' ? solid(x, z, 2.9, 1.3) : solid(x, z, 1.3, 2.9); };
  /** A run of chain-link fence: posts, two rails and the mesh, which can be seen and shot through. */
  const mesh = mat('#8d979b', .5, .4); mesh.transparent = true; mesh.opacity = .38;
  const fence = (ax: number, az: number, bx: number, bz: number, h = 2.4) => {
    const length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), n = Math.max(1, Math.round(length / 4)), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    turned(mx, h / 2, mz, length, h, .05, yaw, mesh); for (const y of [.14, h]) turned(mx, y, mz, length, .08, .08, yaw, steel);
    for (let i = 0; i <= n; i++) box(ax + (bx - ax) * i / n, h / 2 + .1, az + (bz - az) * i / n, .12, h + .2, .12, dark);
    turnedSolid(mx, mz, length, .2, yaw, h);
  };
  /** A gate across a way in: two pillars, a boom standing up, and the gatehouse beside it. */
  const gatehouse = (x: number, z: number, axis: Axis, wide: number) => {
    hut(x, z, 3.4, 3.4, 2.9, white, blue); box(x, 1.8, z, 3.5, 1, 3.5, glass);
    const [bx, bz] = axis === 'x' ? [x + 3, z] : [x, z + 3]; post(bx, bz, 1.2, hazard, .16); const boom = axis === 'x' ? box(bx + wide / 2 * .5, 1.2 + wide * .42, bz, wide, .16, .16, paintBar) : box(bx, 1.2 + wide * .42, bz + wide / 2 * .5, .16, .16, wide, paintBar);
    if (axis === 'x') boom.rotation.z = 1; else boom.rotation.x = -1;
  };
  const paintBar = mat('#e9e2d4');
  /** Calls the roads' own distances: how far a point is from the nearest pavement's edge, negative on a road or it. */
  const roadLines = roads.map(street => ({ id: street.id, half: street.width / 2 + streetPavement(street), line: planPath(street, 4) }));
  const kerbDistance = (x: number, z: number) => Math.min(...roadLines.map(({ half, line }) => lineDistance(line, x, z) - half));
  const boundsOf = (outline: readonly PlanPoint[]): Rect => ({ minX: Math.min(...outline.map(p => p[0])), maxX: Math.max(...outline.map(p => p[0])), minZ: Math.min(...outline.map(p => p[1])), maxZ: Math.max(...outline.map(p => p[1])) });
  const treeSpots: PlanPoint[] = [];
  /** Ground a tree must keep off: the gateway, the practice range's helicopter, where a player arrives and what the arenas use. */
  const keepClear: readonly Rect[] = [...arenaPoints('tuas').map(p => around(p.x, p.z, 2)), around(243, 6, 7), around(231, 6, 5), around(173, 2, 14), around(TUAS_SPAWN.x, TUAS_SPAWN.z, 7)];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS['tuas'].flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const walkLines = TUAS_STREETS.filter(street => street.kind === 'walk').map(street => ({ id: street.id, half: street.width / 2, line: planPath(street, 3) }));
  const offWalks = (x: number, z: number, r: number, own?: string) => !walkLines.some(({ id, half, line }) => id !== own && lineDistance(line, x, z) < (own ? half + 1.6 : r));
  const onLand = (x: number, z: number, shore = 3) => x > -276 && x < 256 && Math.abs(z) < 211 && !insideTuasWater(x, z) && shoreDistance(x, z) > shore;
  const inYard = (x: number, z: number) => TUAS_AREAS.some(area => insideOutline(area.outline, x, z));
  /** Open sky kept over the laydown yard and the lawn by the reclaimed corner: nothing tall stands there, so that a
   * parachute has a clear column down (paratrooper-districts.test.ts) and a helicopter can be parked and lift off. */
  const OPEN_SKY = [{ x: 160, z: -34, r: 34 }, { x: -196, z: 112, r: 15 }] as const;
  /** Whether something may stand here: on land, off every road, walk, yard, stamp, anchor and arrival, and clear of what is built. */
  const free = (x: number, z: number, room = 1.5, walk = 3.2, own?: string) => onLand(x, z) && kerbDistance(x, z) > 1.5 && clearOfPassages('tuas', x, z, room) && !OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r)
    && !keepClear.some(r => within(r, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room)
    && !(scene.userData.traversalObstacles ?? []).some((o: Rect) => within(o, x, z, 2)) && lineDistance(TUAS_VIADUCT_LINE, x, z) > TUAS_VIADUCT.half + 3.4
    && !TUAS_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) && !nearAnchor(x, z) && offWalks(x, z, walk, own);
  type Tree = 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelawai-jaha';
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. Refused where it would stand on a
   * road, a walk, a yard, a bank, against a building, on a stamp or within reach of another tree. */
  const shade = (x: number, z: number, height: number, species: Tree = 'rain-tree', force = false, apart = 9) => {
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if (OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 6)) return false;
    if (!force && (!free(x, z, 2.5) || inYard(x, z) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < apart))) return false;
    kit.plant(species, x, z, height); solid(x, z, .9, .9); treeSpots.push([x, z]); return true;
  };
  const palm = (x: number, z: number, height: number, species: 'royal' | 'coconut' | 'nibong' = 'coconut') => {
    if (!free(x, z, 1.6, 2.4) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 5)) return false;
    kit.palm(species, x, z, height); solid(x, z, .6, .6); treeSpots.push([x, z]); return true;
  };

  // The shore. The port's and the shipyard's quays have a concrete coping with bollards; the marina's basin has a quay
  // wall under a steel rail; the checkpoint's landing and the breakwater are banked with rocks; and from the marina round
  // the reclaimed corner to the port it is the seawall: a concrete wall you can lean on, over a slope of rocks. All of
  // them stop a walker, and open only where the bridge and the pontoon set off.
  {
    const positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const grey = new THREE.Color('#8d8b82'), wetRock = new THREE.Color('#6f7069');
    const decks = TUAS_DECKS.map(b => { const r = deckRect(b); return b.axis === 'z' ? { ...r, minX: r.minX - .6, maxX: r.maxX + .6, minZ: r.minZ - 1.5, maxZ: r.maxZ + 1.5 } : { ...r, minZ: r.minZ - .6, maxZ: r.maxZ + .6, minX: r.minX - 1.5, maxX: r.maxX + 1.5 }; });
    const open = (x: number, z: number) => decks.some(r => within(r, x, z));
    const quay = (x: number, z: number) => x > -164 && z > 108 && x <= 250, marina = (x: number, z: number) => x > -216 && z > -114 && z < -58, seawall = (x: number, z: number) => z > -40 && x < -160;
    const outline = TUAS_SEA, n = outline.length, rings = [offsetRing(outline, -1.6), offsetRing(outline, -.2), offsetRing(outline, .9)];
    // Only the stretch that is rocks gets vertices: three to each point of the shore, the foot, the crest and the back.
    const made = new Map<number, number>();
    const vertex = (i: number) => {
      let at = made.get(i); if (at !== undefined) return at;
      at = positions.length / 3; made.set(i, at);
      const [x, z] = outline[i], crest = .42 + .2 * Math.sin(x * 1.7 + z + i) * Math.cos(x * .61);
      rings.forEach((ring, k) => { positions.push(ring[i][0], [-.8, crest, -.02][k], ring[i][1]); const tone = (k ? grey : wetRock).clone().multiplyScalar(.9 + .1 * Math.sin(x * 2.3 + k)); colors.push(tone.r, tone.g, tone.b); });
      return at;
    };
    for (let i = 0; i + 1 < n; i++) {
      const [ax, az] = outline[i], [bx, bz] = outline[i + 1], mx = (ax + bx) / 2, mz = (az + bz) / 2, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      if (mx < -284 || mx > 264 || Math.abs(mz) > 219 || open(mx, mz)) continue;
      if (quay(mx, mz)) {
        turned(mx, .33, mz, length + .1, .66, .8, yaw, concrete); turned(mx, .5, mz, length - .06, .14, .84, yaw, i % 2 ? safety : dark); turnedSolid(mx, mz, length + .1, .8, yaw, .66);
        // The tyres the ships lie against, on the quay's outer face.
        turned(ax, -.1, az, .5, 1.1, 1.4, yaw, dark);
      } else if (marina(mx, mz)) {
        turned(mx, .25, mz, length + .2, .5, .6, yaw, stone); turned(mx, 1.1, mz, length + .2, .08, .08, yaw, steel); turned(mx, .75, mz, length + .2, .06, .06, yaw, steel); turned(ax, .8, az, .1, .7, .1, yaw, steel);
        turnedSolid(mx, mz, length + .2, .6, yaw, 1.15);
      } else {
        for (let k = 0; k < 2; k++) { const a = vertex(i) + k, c = vertex(i + 1) + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
        if (seawall(mx, mz)) { const [px, pz] = [(rings[2][i][0] + rings[2][i + 1][0]) / 2, (rings[2][i][1] + rings[2][i + 1][1]) / 2]; turned(px, .5, pz, length + .3, 1, .5, yaw, concrete, true); turned(px, 1.03, pz, length + .3, .1, .7, yaw, stone); turnedSolid(px, pz, length + .3, .6, yaw, 1.08); }
        turnedSolid(mx, mz, length + .2, 1.8, yaw, .8);
      }
    }
    const rocks = geo(new THREE.BufferGeometry()); rocks.setIndex(indices);
    rocks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); rocks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); rocks.computeVertexNormals();
    const rock = mat('#ffffff', .95); rock.vertexColors = true; rock.flatShading = true; rock.side = THREE.DoubleSide;
    const bank = new THREE.Mesh(rocks, rock); bank.name = 'tuas-shore-rocks'; bank.castShadow = bank.receiveShadow = true; scene.add(bank);
    // One mesh's bounds run the length of the rocks: no part of it stops a helicopter.
    bank.userData.flightBounds = [];
    // Bollards along both quays, a step in from the coping.
    for (let x = TUAS_QUAY.from + 8; x < TUAS_QUAY.to - 4; x += 15) { cylinder(x, .45, TUAS_QUAY.z - 1.5, .34, .9, dark); low(x, TUAS_QUAY.z - 1.5, .8, .8, .9); }
    for (let x = TUAS_YARD_QUAY.from + 8; x < TUAS_YARD_QUAY.to; x += 15) if (Math.abs(x - TUAS_SLIP.x) > TUAS_SLIP.half + 1) { cylinder(x, .45, TUAS_YARD_QUAY.z - 1.5, .34, .9, dark); low(x, TUAS_YARD_QUAY.z - 1.5, .8, .8, .9); }
  }

  // The Second Link: a road deck on piers out over the strait, parapets and lamps down both sides, closed by barriers
  // where the district ends and carrying on past them to the far shore. The marina's pontoons float at the quay's level.
  {
    const z = -160, half = 10, far = -640;
    box((far - 236) / 2, -.45, z, -236 - far, .9, half * 2, concrete, scene, true); box((far - 236) / 2, .02, z, -236 - far, .04, 14, mat('#4f5558', .9));
    for (const side of [-1, 1]) { box((far - 236) / 2, .55, z + side * (half - .3), -236 - far, 1.1, .5, pale, scene, true); kit.obstacles.push({ minX: -284, maxX: -236, minZ: z + side * (half - .3) - .3, maxZ: z + side * (half - .3) + .3, minY: 0, maxY: 1.15 }); }
    for (let x = -248; x > far; x -= 36) { for (const side of [-1, 1]) { cylinder(x, 4.4, z + side * (half - .5), .12, 8.8, galv); box(x, 8.7, z + side * (half - 1.4), .3, .14, 2.2, galv); } box(x - 14, -1.6, z, 2.4, 2, 13, concrete); for (const side of [-1, 1]) box(x - 14, -3.2, z + side * 5, 1.8, 4, 1.8, concrete); }
    for (let x = -240; x > far; x -= 12) box(x, .045, z, 5, .02, .2, white);
    for (let dz = -7.5; dz <= 7.6; dz += 3) barrier(-276, z + dz, 'z', 2.8); sign('BRIDGE CLOSED', -274.8, 2.2, z, 9, 1.1, '#a8372c').rotation.y = Math.PI / 2; for (const dz of [-4.8, 4.8]) post(-275.2, z + dz, 2.8, steel, .12);
    lorry(-256, z - 4.6, 'x', -1, 'container', 1); barrier(-250, z + 5, 'x'); vehicle(-262, z + 4.4, 4.4, 1.8, 1.4, boxes[3]);
    // Johor's side: a low green shore with a few towers, out where the haze takes it.
    for (const [x, dz, w, d, h, m] of [[-720, -40, 160, 520, 7, 'green'], [-762, 184, 200, 420, 11.2, 'green'], [-700, -160, 26, 26, 52, 'tower'], [-690, -112, 22, 30, 38, 'tower'], [-705, 30, 30, 24, 60, 'tower'], [-712, 96, 26, 26, 44, 'tower'], [-696, 200, 40, 26, 30, 'tower']] as const) box(x, h / 2 - 1, z + dz, w, h, d, m === 'green' ? leaf : sheet);
  }
  const yacht = (x: number, z: number, axis: Axis, dir: 1 | -1, size = 1, mast = false) => {
    piece(x, z, axis, dir, 0, .1, 0, 9 * size, 1.3, 3 * size, white, true); piece(x, z, axis, dir, 5 * size, .25, 0, 2.6 * size, 1, 1.9 * size, white); piece(x, z, axis, dir, 0, .55, 0, 9.1 * size, .16, 3.08 * size, blue);
    piece(x, z, axis, dir, -.8 * size, 1.35, 0, 4 * size, 1.2, 2.2 * size, pale, true); piece(x, z, axis, dir, -.62 * size, 1.5, 0, 3.5 * size, .5, 2.28 * size, glass); if (mast) { cylinder(axis === 'x' ? x + dir : x, 6, axis === 'x' ? z : z + dir, .08, 10, steel); piece(x, z, axis, dir, -1.4, 2.4, 0, 4.4, .14, .14, steel); } else piece(x, z, axis, dir, -1.4 * size, 2.5, 0, 2.4 * size, .12, 2.2 * size, white);
  };
  for (const b of TUAS_DECKS) {
    if (b.kind === 'bridge') continue;
    const r = deckRect(b), c = centre(r);
    box(c.x, -.12, c.z, c.w, .24, c.d, wood, scene, true); box(c.x, -.45, c.z, c.w - .6, .5, c.d - .6, stone);
    for (let a = b.from + 4; a < b.to; a += 9) { const [x, z] = b.axis === 'x' ? [a, b.at - b.width / 2 + .3] : [b.at - b.width / 2 + .3, a]; if (TUAS_DECKS.some(o => o !== b && o.kind === 'pontoon' && within(deckRect(o), x, z, .5))) continue; cylinder(x, .5, z, .16, 2.6, white); low(x, z, .4, .4, 1.8); }
  }
  for (const [i, [x, z, dir]] of ([[-236.4, -108, -1], [-236.4, -101, -1], [-236.4, -86, -1], [-236.4, -79, -1], [-223.6, -108, 1], [-223.6, -101, 1], [-223.6, -80, 1]] as const).entries()) yacht(x, z, 'x', dir, .9 + i % 3 * .12, i % 2 === 0);

  // The marina: the clubhouse with its terrace over the basin, a boat on a cradle, and the breakwater with its little
  // lighthouse on the end.
  {
    const c = block('marina-club'), k = centre(c);
    wall({ ...c, maxZ: c.maxZ - 4 }, 4.6, white); pitched(c, 4.8, 3, 'x', blue, 1); overhead(c, 4.6, 8.4);
    for (const x of [c.minX + .6, k.x, c.maxX - .6]) post(x, c.maxZ - .5, 4.7, white, .2);
    box(k.x, 1.9, c.maxZ - 3.85, k.w - 4, 2.6, .3, glass); sign('TUAS MARINA', k.x, 3.8, c.maxZ - 3.6, 9, 1, '#2b5a7a');
    for (const dx of [-7, -2.4, 3, 7.4]) table(k.x + dx, c.maxZ - 1.7);
    yacht(-184, -104, 'z', 1, .8); low(-184, -104, 2.8, 9, 1.9); for (const dz of [-3, 3]) box(-184, .1, -104 + dz, 2.6, .2, .5, dark);
    rack(-190, -114, 'x'); planter(-196, -80, 1.4, 6); bench(-198.4, -98, 'z'); bench(-198.4, -72, 'z'); lamp(-206.4, -104); lamp(-206.2, -72); hut(-191, -67, 3, 3, 2.7, white, blue);
    const [lx, lz] = [-259.4, -80.4];
    cylinder(lx, .5, lz, 2, 1, stone); for (const [i, y] of [2, 4, 6, 8].entries()) cylinder(lx, y, lz, 1.35 - i * .12, 2, i % 2 ? hazard : white); cylinder(lx, 9.2, lz, 1.4, .2, dark); cylinder(lx, 10, lz, .7, 1.4, glass); cylinder(lx, 10.9, lz, .95, .4, hazard); solid(lx, lz, 3.4, 3.4);
  }
  // The seawall road: lamp posts down the walk, a bench now and then, and the anglers' rods, stools and pails along
  // the wall, with their umbrellas on the reclaimed corner.
  {
    const walk = TUAS_STREETS.find(s => s.id === 'seawall-walk')!;
    along(planPath(walk, 2), 24, 14, (px, pz, nx, nz, yaw, n) => {
      const out = shoreDistance(px + nx * 3, pz + nz * 3) < shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1, reach = shoreDistance(px, pz) - 2.2;
      const lx = px - nx * out * 3, lz = pz - nz * out * 3; if (onLand(lx, lz)) lamp(lx, lz);
      if (n % 2) seat(px - nx * out * 3.4 + Math.cos(yaw) * 7, pz - nz * out * 3.4 - Math.sin(yaw) * 7, yaw + (out > 0 ? 0 : Math.PI));
      if (n % 3 !== 1) for (const s of [0, 3.4]) {
        const x = px + nx * out * reach + Math.cos(yaw) * (s - 9), z = pz + nz * out * reach - Math.sin(yaw) * (s - 9); if (!onLand(x, z, 1.7)) continue;
        beam(new THREE.Vector3(x, .5, z), new THREE.Vector3(x + nx * out * 3.2, 3, z + nz * out * 3.2), .03, dark);
        const bx = x - nx * out * 1.1, bz = z - nz * out * 1.1; cylinder(bx, .34, bz, .3, .68, s ? tarp : hazard); low(bx, bz, .6, .6, .7);
        if (!s && n % 2 === 0) { cylinder(bx + Math.cos(yaw) * 1.6, 1.1, bz - Math.sin(yaw) * 1.6, .05, 2.2, steel); const shadeTop = cylinder(bx + Math.cos(yaw) * 1.6, 2.25, bz - Math.sin(yaw) * 1.6, 1.3, .14, boxes[n % 5]); shadeTop.rotation.z = .08; }
      }
    });
    for (const [x, z] of [[-219, 92], [-208, 134]] as const) shelter({ minX: x - 3, maxX: x + 3, minZ: z - 2.4, maxZ: z + 2.4 }, 2.8, wood, boxes[1], 'x');
    // Sand and rock for the reclamation, left in heaps behind the walk, with an excavator beside them.
    for (const [x, z, r, h] of [[-184, 134, 6, 3.4], [-174, 142, 4.4, 2.4]] as const) { const heap = new THREE.Mesh(geo(new THREE.ConeGeometry(r, h, 9)), mat('#c2ad83')); heap.position.set(x, h / 2, z); heap.castShadow = heap.receiveShadow = true; scene.add(heap); solid(x, z, r * 1.3, r * 1.3); }
    { const [x, z] = [-190, 143]; for (const dz of [-1.1, 1.1]) box(x, .45, z + dz, 4.4, .9, .7, dark); box(x, 1.8, z, 3.2, 1.6, 2.6, safety, scene, true); box(x + 1, 3.1, z + .7, 1.4, 1.3, 1.1, glass); beam(new THREE.Vector3(x + 1.4, 2.4, z - .6), new THREE.Vector3(x + 4.6, 4.8, z - .6), .24, safety); beam(new THREE.Vector3(x + 4.6, 4.8, z - .6), new THREE.Vector3(x + 6.4, 1.6, z - .6), .2, safety); box(x + 6.4, 1.2, z - .6, 1, 1, 1.2, dark); solid(x, z, 4.6, 3); }
  }

  // Tuas Checkpoint: a broad roof over the lanes, an island with a booth and a boom between each two, lorries and a bus
  // waiting, and the offices along the north side.
  {
    const c = block('checkpoint'), k = centre(c), o = block('checkpoint-offices'), ok = centre(o);
    box(k.x, 9.4, k.z, k.w + 4, 1.2, k.d + 2, pale, scene, true); box(k.x, 8.6, k.z, k.w + 4.4, .5, k.d + 2.4, blue); box(k.x, 10.4, k.z, k.w - 8, .9, k.d - 10, galv, scene, true); overhead(c, 8.3, 11);
    for (const [i, dz] of [-14.5, -8.7, -2.9, 2.9, 8.7, 14.5].entries()) {
      const z = k.z + dz;
      for (const x of [c.minX + 5, c.maxX - 5]) { box(x, 4.2, z, 1.1, 8.4, 1.1, pale, scene, true); solid(x, z, 1.2, 1.2); }
      box(k.x, .33, z, 26, .66, 1.5, stone); top(k.x, z, 26, 1.5, .66); box(k.x - 2, 1.95, z, 4, 2.6, 1.5, glass, scene, true); box(k.x - 2, 3.35, z, 4.6, .24, 2, blue); solid(k.x - 2, z, 4, 1.5);
      if (i < 5) { box(k.x + 6, 1.1, z + 2.4, .12, .14, 3.8, i % 2 ? hazard : paintBar); }
    }
    sign('TUAS CHECKPOINT', c.maxX + 2.3, 9.4, k.z, 24, 1.1, '#2b4a6b').rotation.y = Math.PI / 2; sign('SELAMAT DATANG · WELCOME', c.minX - 2.3, 9.4, k.z, 24, 1.1, '#2b4a6b').rotation.y = -Math.PI / 2;
    lorry(-196, k.z - 11.6, 'x', -1, 'container', 0); lorry(-212, k.z + 5.8, 'x', 1, 'box', 2); vehicle(-203, k.z + 11.6, 11, 2.6, 3, boxes[2]);
    vehicle(-179, k.z - 5.8, 4.4, 1.8, 1.4, white); vehicle(-228, k.z - 5.8, 4.4, 1.8, 1.4, boxes[1]);
    for (const dz of [-6, 6]) barrier(-176, k.z + dz, 'x'); rack(-232, -142.4, 'x'); hut(-178, -143, 3, 3, 2.7, white, blue);
    wall(o, 14, pale); box(ok.x, 14.4, ok.z, ok.w + 1.4, .8, ok.d + 1.4, stone); for (let y = 2.4; y < 14; y += 3.6) box(ok.x, y, o.maxZ + .14, ok.w - 3, 1.7, .28, glass);
    box(ok.x, 3.8, o.maxZ + 1.6, 12, .3, 3.2, blue, scene, true); planter(ok.x - 14, o.maxZ + 2, 8, 1.4); planter(ok.x + 14, o.maxZ + 2, 8, 1.4);
  }

  // The East West Line: a deck on single piers beside the road, round the bend and north to the last station, with a
  // train standing at it. The piers keep off the roads the line crosses.
  {
    const v = TUAS_VIADUCT, line = TUAS_VIADUCT_LINE;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = -(bz - az) / length, nz = (bx - ax) / length;
      turned(mx, v.deck - .7, mz, length + 1.4, 1.4, v.half * 2 - 2, yaw, concrete, true); turned(mx, v.deck - .1, mz, length + 1.4, .3, v.half * 2, yaw, pale);
      const inside = mz < -86;
      for (const side of [-1, 1]) { if (!inside) turned(mx + nx * side * (v.half - .15), v.deck + .55, mz + nz * side * (v.half - .15), length + 1, 1.1, .3, yaw, pale); for (const g of [-.7, .7]) turned(mx + nx * (side * 2.1 + g), v.deck + .16, mz + nz * (side * 2.1 + g), length + .2, .16, .14, yaw, steel); yield; }
      const half = inside ? 3.2 : v.half; (scene.userData.traversalObstacles ??= []).push({ ...boundsOf([[ax + nx * half, az + nz * half], [ax - nx * half, az - nz * half], [bx + nx * half, bz + nz * half], [bx - nx * half, bz - nz * half]]), minY: v.deck - 1.4, maxY: inside ? v.deck : v.deck + 1.1 });
    }
    along(line, 1, 0, (() => { let last = -99, travelled = 0; return (x: number, z: number, _nx: number, _nz: number, yaw: number) => {
      travelled++; if (travelled - last < 24 || x > 256 || kerbDistance(x, z) < 1.6 || z < -94) return; last = travelled;
      cylinder(x, (v.deck - 1.4) / 2, z, 1.15, v.deck - 1.4, concrete); turned(x, v.deck - 1.9, z, 2.4, 1, 6.6, yaw, concrete, true); solid(x, z, 2.2, 2.2);
    }; })());
  }
  {
    const s = link, minZ = s.z - s.long, maxZ = s.z + s.long, p = s.platform, wide = s.half, c = s.concourse;
    for (let z = minZ + 4; z <= maxZ; z += 13) { cylinder(s.x, 4.5, z, 1.15, 9, concrete); box(s.x, 9.6, z, wide * 2 - 1, 1.2, 1.8, concrete, scene, true); solid(s.x, z, 2.2, 2.2); }
    // The train: two cars at the west platform, their doors shut.
    for (const z of [s.z - 14, s.z + 7]) { box(s.x - 1.9, p + 1.35, z, 2.7, 3.3, 20, galv, scene, true); box(s.x - 1.9, p + 1.7, z, 2.78, 1, 18.6, glass); box(s.x - 1.9, p + .4, z, 2.78, .3, 20.04, louver); box(s.x - 1.9, p + 3.1, z, 2.2, .3, 19, stone); } kit.obstacles.push({ minX: s.x - 3.3, maxX: s.x - .5, minZ: s.z - 24, maxZ: s.z + 17, minY: p - .7, maxY: p + 3.3 });
    // Pale concrete beams and the green louver bands down both sides, under a concourse of glass with a vaulted roof.
    for (const side of [-1, 1]) {
      const x = s.x + side * (wide + .35);
      box(x, 9.6, s.z, .7, 1.9, s.long * 2, pale, scene, true);
      for (const [y, h] of side < 0 ? [[14.8, 1.4]] : [[12, 1.7], [14.8, 1.4]]) { box(x, y, s.z, .3, h, s.long * 2 - 2, louver); for (let z = minZ + 1.6; z < maxZ - 1; z += 1.5) box(x + side * .2, y, z, .12, h - .1, .1, dark); }
      for (let z = minZ + 1; z <= maxZ; z += 9.6) box(x, 13.4, z, .6, 7.4, .6, pale);
      if (side < 0) { box(x, c + 1.9, -141.6, .24, 3.2, 8.8, glass); box(x, c + 1.9, -116.4, .24, 3.2, 28.8, glass); } else box(x, c + 1.9, s.z - 6, .24, 3.2, 44, glass); box(x, c + 3.7, s.z, .8, .5, s.long * 2 + 1, pale);
    }
    for (let n = 0; n < 9; n++) { const a = Math.PI * (n + .5) / 9, panel = box(s.x + Math.cos(a) * 10.8, c + 3.8 + Math.sin(a) * 4.4, s.z, 4.1, .35, s.long * 2 + 4, sheet, scene, true); panel.rotation.z = Math.atan2(-4.4 * Math.cos(a), 10.8 * Math.sin(a)); }
    overhead({ minX: s.x - wide - 1, maxX: s.x + wide + 1, minZ, maxZ }, c + 4.6, 26);
    sign('EW33  TUAS LINK', s.x + wide + 1, 9.7, s.z, 22, 1.7, '#1c6b4f').rotation.y = Math.PI / 2; sign('EW33  TUAS LINK', s.x, 13.6, maxZ + .6, 14, 1.5, '#1c6b4f');
    // Under it: the ticket hall between the piers, a bus stop, bicycles by the row and a stall.
    hut(s.x + 1, s.z - 20, 9, 10, 3.6, glass, pale); box(s.x - 3.6, 1.5, s.z - 20, .3, 2.8, 5, dark); hut(s.x - 3, s.z + 20, 4, 4, 2.8, white, louver); box(s.x - 3, 1.5, s.z + 22.1, 3, 1.4, .3, shopGlass);
    for (const z of [-134, -126.6, -106]) rack(s.x + 6, z, 'z'); planter(s.x + 5.6, -114, 1.6, 7); planter(s.x + 5.6, -94, 1.6, 7); bench(s.x - 5.4, -127, 'z'); bench(s.x - 5.4, -104, 'z'); lamp(-35.4, -83); lamp(-58.4, -150);
    vehicle(-52, -154, 2.6, 11, 3, boxes[2]); vehicle(-38, -86, 1.8, 4.4, 1.4, boxes[1]);
  }
  /** Storage tank: a shell in plate courses, a domed top and a spiral stair. */
  function storageTank(x: number, z: number, radius: number, height: number) {
    cylinder(x, height / 2, z, radius, height, tank); solid(x, z, radius * 2, radius * 2);
    for (let course = 1; course * 4 < height; course++) cylinder(x, course * 4, z, radius + 0.12, 0.3, steel);
    cylinder(x, height + 0.4, z, radius + 0.5, 0.8, galv);
    // The dome is the top of a sphere: lowered by the height of its own rim, so the rim sits on the tank's.
    const DOME = Math.PI / 2.6;
    const cap = new THREE.Mesh(geo(new THREE.SphereGeometry(radius, 14, 6, 0, Math.PI * 2, 0, DOME)), tank);
    cap.position.set(x, height + 0.8 - radius * Math.cos(DOME), z); cap.castShadow = true; scene.add(cap);
    // Spiral stair wrapping the shell, with a landing at the top.
    for (let n = 0; n < 26; n++) {
      const angle = n * 0.34, y = n * height / 26;
      const tread = box(x + Math.cos(angle) * (radius + 1.1), y, z + Math.sin(angle) * (radius + 1.1), 2.2, 0.18, 1.1, galv);
      tread.rotation.y = -angle;
      if (n % 3 === 0) cylinder(x + Math.cos(angle) * (radius + 2), y / 2, z + Math.sin(angle) * (radius + 2), 0.1, y, galv);
    }
    for (let n = 0; n < 10; n++) {
      const angle = n * 0.3 + 0.2;
      box(x + Math.cos(angle) * (radius - 1), height + 1.4, z + Math.sin(angle) * (radius - 1), 2.4, 0.12, 0.8, galv);
    }
    for (const dy of [0.6, height * 0.5]) box(x + radius + 0.4, dy + 1.2, z, 0.5, 1.2, 1.2, safety);
  }

  /** Distillation column: a slim vessel ringed with platforms and a cage ladder. */
  function column(x: number, z: number, radius: number, height: number) {
    cylinder(x, height / 2, z, radius, height, pale); solid(x, z, radius * 2.4, radius * 2.4);
    const top = new THREE.Mesh(geo(new THREE.SphereGeometry(radius, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), pale);
    top.position.set(x, height, z); scene.add(top);
    for (let level = 1; level * 9 < height; level++) {
      const y = level * 9;
      cylinder(x, y, z, radius + 1.6, 0.25, galv);
      for (let n = 0; n < 10; n++) { const angle = n * 0.63; cylinder(x + Math.cos(angle) * (radius + 1.5), y + 0.7, z + Math.sin(angle) * (radius + 1.5), 0.07, 1.3, galv); }
      box(x + radius + 1, y + 0.7, z, 0.6, 1.4, 0.6, safety);
    }
    for (let y = 1; y < height; y += 1.4) box(x - radius - 0.8, y, z, 1.2, 0.12, 0.7, galv);
    for (let y = 2; y < height; y += 6) box(x - radius - 1.2, y, z, 0.12, 1.4, 1.6, galv);
  }

  /** Flare: a lattice mast with a tip, guyed, burning a small plume. */
  function flareStack(x: number, z: number) {
    for (const dx of [-2.6, 2.6]) for (const dz of [-2.6, 2.6]) cylinder(x + dx, 28, z + dz, 0.4, 56, steel);
    for (let y = 5; y < 56; y += 5) {
      for (const dx of [-2.6, 2.6]) box(x + dx, y, z, 0.32, 0.32, 5.4, steel);
      for (const dz of [-2.6, 2.6]) box(x, y, z + dz, 5.4, 0.32, 0.32, steel);
      const brace = box(x, y + 2.5, z + 2.6, 5.4, 0.28, 0.28, steel); brace.rotation.z = 0.7;
    }
    solid(x, z, 7, 7);
    cylinder(x, 58, z, 1.1, 8, rust);
    cylinder(x, 63, z, 1.6, 2.4, hazard);
    for (let i = 0; i < 3; i++) blob(x, 65 + i * 1.6, z, 1.5 - i * 0.35, 1.9 - i * 0.4, 1.5 - i * 0.35, i ? safety : hazard);
    for (const angle of [2.5, 4.6]) beam(new THREE.Vector3(x, 48, z), new THREE.Vector3(x + Math.cos(angle) * 26, 0.5, z + Math.sin(angle) * 26), 0.12, galv);
  }

  const CRANE = { span: 17, legs: 8, height: 22, yaw: -8 * Math.PI / 180, fall: 3 };
  /**
   * The gantry in its own space, for tipping over: the origin is on the ground at one of the pair of feet
   * it falls over (`toward` +1 south, -1 north), so turning `parent` about X lays it down that way and
   * turning it about Y slews it round that foot. The foot is the one whose leg would otherwise swing back
   * into the stacks; the other leg swings out over the apron.
   */
  function craneFrame(parent: THREE.Object3D, toward: 1 | -1, hoist: boolean) {
    const mid = -toward * CRANE.legs, centre = toward * CRANE.span;
    parent = parent.add(new THREE.Group()).children.at(-1)!; parent.position.x = centre;
    for (const dx of [-CRANE.span, CRANE.span]) {
      for (const dz of [-CRANE.legs, CRANE.legs]) cylinder(dx, 11, mid + dz, 0.75, CRANE.height, safety, parent);
      box(dx, 22.4, mid, 2.4, 1.6, 18, safety, parent);
    }
    box(0, 23.6, mid, 38, 2, 4.4, safety, parent);
    for (const dz of [-1.6, 1.6]) box(0, 24.8, mid + dz, 38, 0.5, 0.5, steel, parent);
    box(6, 21.6, mid, 5.4, 3.4, 5.4, dark, parent);
    if (!hoist) return;
    for (const dz of [-1.4, 1.4]) cylinder(6, 17, mid + dz, 0.07, 9, steel, parent);
    box(6, 12.6, mid, 7, 1.2, 3, galv, parent);
  }
  /** Stacking crane: a rail gantry straddling the container rows beneath it. */
  function stackingCrane(x: number, z: number) {
    for (const dx of [-17, 17]) {
      for (const dz of [-8, 8]) { cylinder(x + dx, 11, z + dz, 0.75, 22, safety); solid(x + dx, z + dz, 2, 2); }
      box(x + dx, 22.4, z, 2.4, 1.6, 18, safety);
    }
    box(x, 23.6, z, 38, 2, 4.4, safety);
    for (const dz of [-1.6, 1.6]) box(x, 24.8, z + dz, 38, 0.5, 0.5, steel);
    box(x + 6, 21.6, z, 5.4, 3.4, 5.4, dark);
    for (const dz of [-1.4, 1.4]) cylinder(x + 6, 17, z + dz, 0.07, 9, steel);
    box(x + 6, 12.6, z, 7, 1.2, 3, galv);
    for (const dx of [-17, 17]) for (let dz = -9; dz <= 9; dz += 18) box(x + dx, 0.3, z + dz, 3.4, 0.1, 1, steel);
  }
  /**
   * The same crane going over towards `toward`, pivoting on that pair of feet and slewing as it goes:
   * the Levolution `falling` state (docs/LEVOLUTION.md). Nothing collides while it is in the air.
   */
  function fallingCrane(x: number, z: number, toward: 1 | -1) {
    const pivot = new THREE.Group(); pivot.position.set(x - toward * CRANE.span, 0, z + toward * CRANE.legs); pivot.rotation.order = 'YXZ'; scene.add(pivot);
    craneFrame(pivot, toward, true);
    stageTip(pivot, { tip: toward * Math.PI / 2, yaw: CRANE.yaw, seconds: CRANE.fall });
  }
  /**
   * And where it comes to rest, the `fallen` state: the near legs lie across the apron as two long
   * chest-high barriers a player can climb onto, the end frames stand as pillars at their far end, and
   * the far legs, the main beam and the trolley hang overhead. Placed from the crane's own position.
   */
  function fallenCrane(x: number, z: number, toward: 1 | -1) {
    const pivot = new THREE.Group(); pivot.position.set(x - toward * CRANE.span, 0, z + toward * CRANE.legs); pivot.rotation.order = 'YXZ'; pivot.rotation.set(toward * Math.PI / 2, CRANE.yaw, 0); scene.add(pivot);
    craneFrame(pivot, toward, false);
    stageImpact(pivot, 1.8);
    // `u` across the crane, `a` along the fall from the pivot; turned by the slew and moved to the pivot.
    const cos = Math.cos(CRANE.yaw), sin = Math.sin(CRANE.yaw);
    const place = (u: number, a: number) => ({ x: pivot.position.x + u * cos + toward * a * sin, z: pivot.position.z - u * sin + toward * a * cos });
    const slab = (u: number, halfWidth: number, from: number, to: number, top: number) => {
      const footprint = [place(u - halfWidth, from), place(u + halfWidth, from), place(u + halfWidth, to), place(u - halfWidth, to)];
      kit.obstacles.push({ minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)),
        minY: 0, maxY: top, footprint, supportsTop: top < 2 });
    };
    for (const u of [0, toward * 2 * CRANE.span]) { slab(u, .75, 0, 21.5, 1.5); slab(u, 1.2, 21.6, 23.2, 17); }
  }

  const CONTAINER = { pitch: 3.2, width: 3, height: 2.6, storey: 2.7, length: 12.2 };
  /**
   * A shipping container about (`cx`, `cy`, `z`) in `parent`: corrugated walls on the long sides that show
   * (`left` is -x, `right` +x; a side against a neighbour is left plain), a corrugated closed end, and at the
   * +z end two door leaves under a header and over a sill, with their locking bars, handles and a data plate.
   * Nothing is thinner than the 0.1 m detail floor.
   */
  function containerShell(parent: THREE.Object3D, cx: number, cy: number, z: number, body: THREE.Material, shadow: boolean, left = true, right = true) {
    box(cx, cy, z, CONTAINER.width, CONTAINER.height, CONTAINER.length, body, parent, shadow);
    for (const side of [left ? -1 : 0, right ? 1 : 0]) if (side)
      for (let n = -5.4; n <= 5.41; n += .6) box(cx + side * 1.55, cy, z + n, .16, 2.3, .3, body, parent);
    for (let n = -1.2; n <= 1.21; n += .6) box(cx + n, cy, z - 6.15, .3, 2.3, .16, body, parent);
    const door = z + 6.15;
    for (const dy of [-1.2, 1.2]) box(cx, cy + dy, door, CONTAINER.width, .2, .1, dark, parent);
    box(cx, cy, door, .1, 2.2, .1, dark, parent);
    for (const dx of [-1.1, -.4, .4, 1.1]) box(cx + dx, cy, door, .1, 2.2, .1, galv, parent);
    for (const dx of [-.6, .6]) box(cx + dx, cy - .3, door + .05, .4, .1, .1, galv, parent);
    box(cx + .75, cy + .6, door, .5, .3, .1, white, parent);
  }
  function container(cx: number, level: number, z: number, body: THREE.Material, shadow: boolean, left = true, right = true) {
    containerShell(scene, cx, 1.4 + level * CONTAINER.storey, z, body, shadow, left, right);
  }
  /** Container rows: stacked boxes, corrugated where a side shows, doors to the south. */
  function containerStack(x: number, z: number, rows: number, tall: number) {
    for (let r = 0; r < rows; r++) for (let level = 0; level < tall; level++) {
      const cx = x + (r - (rows - 1) / 2) * CONTAINER.pitch, body = boxes[(r + level * 3) % boxes.length];
      const stacked = (row: number) => row >= 0 && row < rows && !((row + level) % 7 === 5 && level);
      if (!stacked(r)) continue;
      container(cx, level, z, body, level === tall - 1, !stacked(r - 1), !stacked(r + 1));
      if (!level) solid(cx, z, 3.2, 12.4);
    }
  }
  /**
   * The same stack after a falling gantry leg has gone through it towards `toward` (+1 south, -1 north):
   * the Levolution `toppled` state (docs/LEVOLUTION.md). Everything is placed from the stack's own
   * position, so moving the stack moves this; `flip` mirrors it east to west, which with `toward` gives
   * the yard's two halves the same layout turned half a turn. The leg takes out the two middle rows,
   * which opens a lane through the block; the rows on one side step down 1, 2 and 4 high, with spilled
   * crates as the steps between, so a player can climb to the second tier; and what was knocked out
   * lies across the apron beyond as cover, clear of where the leg itself comes to rest.
   * Rows left standing have real tops; a fallen box starts from where it was stacked.
   */
  function toppledStack(x: number, z: number, toward: 1 | -1, flip: 1 | -1) {
    const rowX = (r: number) => x + flip * (r - 3) * CONTAINER.pitch, face = z + toward * 6.2;
    const heights = [4, 2, 1, 0, 0, 4, 4];
    heights.forEach((high, r) => {
      // `flip` turns the rows round, so the neighbour on the -x side is the row before or the row after.
      for (let level = 0; level < high; level++) container(rowX(r), level, z, boxes[(r + level * 3) % boxes.length], level === high - 1,
        !((heights[r - flip] ?? 0) > level), !((heights[r + flip] ?? 0) > level));
      if (high) kit.obstacles.push({ minX: rowX(r) - 1.6, maxX: rowX(r) + 1.6, minZ: z - 6.2, maxZ: z + 6.2, minY: 0, maxY: high * CONTAINER.storey, supportsTop: true });
    });
    /** A spilled crate: a 1.35 m step, which is a mantle. `dx` across from the stack's middle, `dz` out from its face. */
    const crate = (dx: number, dz: number, base: number, from: [number, number, number], delay: number) => {
      const cx = x + flip * dx, cz = face + toward * dz;
      stageFall(box(cx, base + .675, cz, 1.5, 1.35, 1.5, wood, scene, true), { position: from, delay });
      kit.obstacles.push({ minX: cx - .75, maxX: cx + .75, minZ: cz - .75, maxZ: cz + .75, minY: base, maxY: base + 1.35, supportsTop: true });
    };
    crate(-3.2, .9, 0, [rowX(3), 6.8, z], .1);
    crate(-3.9, -7.2, CONTAINER.storey, [rowX(2), 9.5, z], 0);
    crate(6, 2.2, 0, [rowX(4), 6.8, z], .25);
    crate(-5, 4, 0, [rowX(3), 9.5, z], .3);
    crate(-7.5, 8.5, 0, [rowX(4), 9.5, z], .45);
    /** A fallen container lying on the ground, turned `yaw` from square; its collider is its turned footprint. */
    const fallen = (dx: number, dz: number, alongX: boolean, yaw: number, body: THREE.Material, from: [number, number, number], delay: number) => {
      const cx = x + flip * dx, cz = face + toward * dz;
      const group = new THREE.Group(); group.position.set(cx, 0, cz); group.rotation.y = flip * toward * yaw + (alongX ? Math.PI / 2 : 0); scene.add(group);
      containerShell(group, 0, 1.4, 0, body, true);
      stageFall(group, { position: from, yaw: 0, delay });
      const angle = group.rotation.y, cos = Math.cos(angle), sin = Math.sin(angle);
      const footprint = [[-1.6, -6.2], [1.6, -6.2], [1.6, 6.2], [-1.6, 6.2]].map(([px, pz]) => ({ x: cx + px * cos + pz * sin, z: cz - px * sin + pz * cos }));
      kit.obstacles.push({ minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)),
        minY: 0, maxY: CONTAINER.storey, footprint, supportsTop: true });
    };
    // One across the mouth of the new lane, leaving a way out to either side; one further out on each side.
    fallen(7.6, 6, true, .08, boxes[1], [rowX(3), 1.4 + 2 * CONTAINER.storey, z], 0);
    fallen(16.5, 12, false, -.2, boxes[4], [rowX(4), 1.4 + 3 * CONTAINER.storey, z], .2);
    fallen(6, 12.5, true, .25, boxes[0], [rowX(2), 1.4 + 3 * CONTAINER.storey, z], .35);
  }


  /** Lattice pylon carrying a catenary span to the next tower. */
  function pylon(x: number, z: number, next?: number) {
    for (const dx of [-5, 5]) for (const dz of [-5, 5]) {
      const legTop = new THREE.Vector3(x + dx * 0.24, 34, z + dz * 0.24);
      beam(new THREE.Vector3(x + dx, 0, z + dz), legTop, 0.28, galv);
    }
    solid(x, z, 11, 11);
    for (let y = 6; y < 34; y += 7) {
      const spread = 5 - (y / 34) * 3.8;
      for (const dx of [-spread, spread]) box(x + dx, y, z, 0.3, 0.3, spread * 2, galv);
      for (const dz of [-spread, spread]) box(x, y, z + dz, spread * 2, 0.3, 0.3, galv);
    }
    for (const y of [26, 33, 40]) {
      box(x, y, z, 26, 0.4, 0.4, galv);
      for (const dx of [-12, 12]) { cylinder(x + dx, y - 1.4, z, 0.16, 2.4, dark); cylinder(x + dx, y - 2.8, z, 0.5, 0.5, galv); }
    }
    cylinder(x, 42, z, 0.3, 4, galv);
    if (next === undefined) return;
    for (const y of [26, 33, 40]) for (const dx of [-12, 12]) for (let n = 0; n < 8; n++) {
      const t0 = n / 8, t1 = (n + 1) / 8;
      beam(new THREE.Vector3(x + dx, y - 2.8 - Math.sin(Math.PI * t0) * 5, z + (next - z) * t0),
        new THREE.Vector3(x + dx, y - 2.8 - Math.sin(Math.PI * t1) * 5, z + (next - z) * t1), 0.07, dark);
    }
  }
  // The dormitory. Four slabs of rooms round two courts: a gallery down one long face of every floor with washing on
  // poles, a stair tower at the end, the canteen open on all sides, the minimart, and a court for football and sepak takraw.
  {
    const slabBlock = (r: Rect, h: number, face: 'n' | 's' | 'e' | 'w', n: number) => {
      const c = centre(r), alongX = face === 'n' || face === 's', out = face === 's' || face === 'e' ? 1 : -1, floors = Math.round((h - 2) / 3), band = [blue, louver, rust, safety][n % 4];
      wall(r, h, white); box(c.x, h + .25, c.z, c.w + 1, .5, c.d + 1, stone);
      const at = (a: number, y: number, v: number, la: number, hh: number, lv: number, m: THREE.Material, cast = false) => alongX ? box(c.x + a, y, (out > 0 ? r.maxZ : r.minZ) + v * out, la, hh, lv, m, scene, cast) : box((out > 0 ? r.maxX : r.minX) + v * out, y, c.z + a, lv, hh, la, m, scene, cast);
      const la = alongX ? c.w : c.d;
      for (let f = 0; f < floors; f++) {
        const y = f * 3 + (f ? .1 : 0);
        if (f) { at(0, y, .9, la, .22, 1.8, concrete, true); at(0, y + .6, 1.75, la - .1, 1, .14, f % 2 ? band : pale); }
        for (let a = -la / 2 + 2.4; a < la / 2 - 1.4; a += 4.2) { at(a, y + 1.35, .06, 1, 2.2, .14, dark); at(a + 1.7, y + 1.7, .06, 1.5, 1.1, .14, glass); }
        // The washing: shirts on a pole out over the parapet.
        if (f) for (let a = -la / 2 + 5; a < la / 2 - 4; a += 9.4) { at(a, y + 1.75, 2.3, .06, .06, 1.6, steel); for (let i = 0; i < 3; i++) at(a, y + 1.35, 1.9 + i * .45, .5, .75, .1, boxes[(i + f * 2 + n) % 6]); }
      }
      for (let a = -la / 2 + .3; a <= la / 2; a += (la - .6) / Math.round(la / 8)) at(a, h / 2, 1.72, .26, h, .26, pale);
      // The far side: a window to each room.
      for (let f = 0; f < floors; f++) for (let a = -la / 2 + 2.6; a < la / 2 - 1.6; a += 4.2) { const depth = alongX ? c.d : c.w; at(a, f * 3 + 1.8, -depth - .07, 1.8, 1.2, .16, glass); }
      const tx = alongX ? r.minX - 1.8 : c.x, tz = alongX ? c.z : r.minZ - 1.8; box(tx, (h + 1.6) / 2, tz, 3.6, h + 1.6, 3.6, band, scene, true); solid(tx, tz, 3.6, 3.6); box(c.x, h + 1.4, c.z, 4, 1.9, 4, tarp);
    };
    slabBlock(block('dormitory-1'), 17, 's', 0); slabBlock(block('dormitory-2'), 17, 'e', 1); slabBlock(block('dormitory-3'), 17, 'w', 2);
    { const r = block('dormitory-4'), c = centre(r); wall(r, 5, pale); box(c.x, 5.3, c.z, c.w + 1.4, .6, c.d + 1.4, louver); for (const dz of [-4, 0, 4]) box(r.maxX + .1, 1.6, c.z + dz, .2, 2.4, 2.4, dz ? glass : dark); sign('LAUNDRY', r.maxX + .4, 4, c.z, 6, .8, '#1c6b4f').rotation.y = Math.PI / 2; }
    const d = block('dormitory-canteen'), k = centre(d);
    for (const x of [d.minX + .6, k.x, d.maxX - .6]) for (const z of [d.minZ + .6, d.maxZ - .6]) post(x, z, 4.6, pale, .24);
    pitched(d, 4.6, 2.6, 'x', rust, 1.4); overhead(d, 4.4, 8);
    for (const x of [d.minX + 4, d.minX + 10, d.maxX - 10, d.maxX - 4]) { box(x, 1.3, d.minZ + 2.6, 4.6, 2.6, 2.6, white, scene, true); box(x, 1.5, d.minZ + 4, 3.8, 1.1, .3, shopGlass); box(x, 2.4, d.minZ + 4.2, 4.6, .4, .8, [hazard, louver, blue, safety][Math.abs(Math.round(x)) % 4]); solid(x, d.minZ + 2.6, 4.6, 2.6); box(x - 1.2, 1.1, d.minZ + 1.26, 1, 2.1, .14, dark); box(x + .9, 1.7, d.minZ + 1.26, 1.8, .9, .14, galv); box(x, 2.4, d.minZ + 1.26, 4.5, .3, .1, louver); }
    for (const x of [-118, -112, -104, -98]) for (const z of [-93, -87.4]) { box(x, .72, z, 3, .1, .9, stone); for (const s of [-1, 1]) box(x, .42, z + s * .85, 3, .1, .4, wood); box(x, .36, z, .3, .7, .6, dark); low(x, z, 3, 1.1, .78); }
    sign('CANTEEN', k.x, 5, d.maxZ + 1.6, 9, 1, '#7c3a2a');
    const m = block('dormitory-shops'), mc = centre(m);
    wall(m, 4.2, white); box(mc.x, 4.4, mc.z, m.maxX - m.minX + 2, .4, m.maxZ - m.minZ + 3, tarp, scene, true); for (const dx of [-8.6, -2.8, 3, 8.8]) box(mc.x + dx, 1.6, m.maxZ + .1, 4.6, 2.6, .24, shopGlass); sign('MINIMART · REMITTANCE · PHONES', mc.x, 3.6, m.maxZ + .3, 20, .8, '#235749');
    for (const x of [-105, -86]) { box(x, .6, m.maxZ + 1.7, 2.4, 1.2, 1, boxes[Math.abs(x) % 5]); low(x, m.maxZ + 1.7, 2.4, 1, 1.2); }
    // The court: a hoop at each end, a net's posts, a low fence behind each end and benches down the side.
    const g = TUAS_COURT, gc = centre(g);
    for (const s of [-1, 1]) { const x = gc.x + s * (g.maxX - gc.x + .6); post(x, gc.z, 3.6, dark, .12); box(x - s * .5, 3.3, gc.z, .1, 1.1, 1.8, white); fence(x + s * .8, g.minZ, x + s * .8, g.maxZ, 2.6); }
    for (const dx of [-6, 0, 6]) bench(gc.x + dx, g.maxZ + 1.4); for (const [x, z] of [[-128, -80], [-128, -70]] as const) table(x, z);
    rack(-90, -136, 'x'); rack(-112, -136, 'x'); rack(-132, -104.6, 'x'); rack(-68, -74, 'z'); for (const [x, z] of [[-90, -104.6], [-128, -104.4]] as const) planter(x, z, 6, 1.3);
    for (const [x, z] of [[-150, -108.6], [-116, -115], [-70, -114], [-64, -140], [-150, -66], [-66, -64]] as const) lamp(x, z); bench(-104, -115); bench(-84, -114.6); bench(-136, -114.4); hut(-157, -104, 3, 3, 2.7, white, blue);
    vehicle(-67, -146, 2.4, 7, 2.6, white); lorry(-155, -66, 'z', -1, 'flat', 1); lorry(-160, -72, 'z', -1, 'flat', 0); for (const [x, z] of [[-91, -118.6], [-100, -118.6]] as const) table(x, z); drums(-137, -128, 4, 1); skip(-116, -117.6 + 2, 'x', 2);
  }

  // The tank farm. A concrete bund broad enough to walk along goes round the four tanks and between them (the vertical
  // place below), with steps over it; gravel, pipes on sleepers and the pumps lie inside.
  {
    const b = B.lot;
    for (const [x, z, r, h] of TUAS_TANKS) { storageTank(x, z, r, h); }
    for (const z of [6, 24]) for (const [x0, x1] of [[-183, -150], [-143.6, -122]] as const) { const p = cylinder((x0 + x1) / 2, .5, z, .24, x1 - x0, z > 10 ? pipe : safety); p.rotation.z = Math.PI / 2; for (let x = x0 + 2; x < x1; x += 6) box(x, .16, z, .5, .32, 1, stone); low((x0 + x1) / 2, z, x1 - x0, .6, .76); }
    for (const [x, z] of [[-152, -22], [-152, 52], [-143, 30], [-143, -2]] as const) { box(x, .5, z, 1.8, 1, 1.2, louver, scene, true); cylinder(x, 1.2, z, .4, .5, dark); low(x, z, 1.8, 1.2, 1.3); }
    for (const [x, z] of [[-181, -23], [-181, 20], [-110, 52], [-111, -23]] as const) lamp(x, z);
    // Round it: the loading gantry on the coast road's side, a road tanker under it, a foam cart, barriers and the fence.
    for (const x of [-126, -112]) for (const z of [61, 64.8]) post(x, z, 5, steel, .18); box(-119, 5.1, 62.9, 16, .3, 5.4, sheet, scene, true); overhead(rect(-127, 60, -111, 66), 4.9, 5.4);
    lorry(-150, 62.4, 'x', 1, 'tank', 0); genset(-170, 62.4, 'x', hazard); drums(-178, 61.6, 4, 2); barrier(-104.6, -20, 'z'); lorry(-101.9, 42, 'z', -1, 'tank', 1); drums(-101.6, 24, 4, 0); genset(-101.4, -8, 'z');
    void b;
  }

  // The process plant: three columns between two decks of working floors (the vertical place below), a pipe rack over
  // the yard on the north side and another down the west side, exchangers on saddles, a sphere, cooling towers, the
  // control room, and the flare in its own corner by the bend.
  {
    for (const [x, h] of [[-73.4, 34], [-65, 46], [-56.6, 28]] as const) column(x, 25, 2.5, h);
    /** A pipe rack: trestles carrying two tiers of pipes along an axis. */
    const rackLine = (axis: Axis, from: number, to: number, at: number) => {
      const mid = (from + to) / 2, length = to - from, [mx, mz] = axis === 'x' ? [mid, at] : [at, mid];
      for (let a = from + 1; a <= to; a += 12) { for (const v of [-3, 3]) { const [x, z] = axis === 'x' ? [a, at + v] : [at + v, a]; cylinder(x, 4.6, z, .34, 9.2, steel); solid(x, z, .8, .8); } for (const y of [5.6, 9.1]) piece(axis === 'x' ? a : at, axis === 'x' ? at : a, axis, 1, 0, y, 0, .8, .5, 7, steel); }
      for (const [i, v] of [-2.4, -1.2, 0, 1.2, 2.4].entries()) for (const [y, r] of [[6.2, .3], [9.7, .34 - i % 2 * .1]] as const) { const p = axis === 'x' ? cylinder(mx, y, mz + v, r, length, [pipe, galv, rust, pipe, safety][i]) : cylinder(mx + v, y, mz, r, length, [pipe, galv, rust, pipe, safety][i]); if (axis === 'x') p.rotation.z = Math.PI / 2; else p.rotation.x = Math.PI / 2; }
      overhead(axis === 'x' ? rect(from, at - 3.4, to, at + 3.4) : rect(at - 3.4, from, at + 3.4, to), 5.3, 10.2);
    };
    rackLine('x', -97, -59, -21); rackLine('z', 22, 64, -92);
    for (const [x, z] of [[-74, 56], [-74, 60.4], [-62, 57]] as const) { const e = cylinder(x, 1.5, z, 1.05, 7, tank); e.rotation.z = Math.PI / 2; for (const dx of [-3.6, 3.6]) { const cap = cylinder(x + dx, 1.5, z, 1.2, .3, dark); cap.rotation.z = Math.PI / 2; } for (const dx of [-2, 2]) box(x + dx, .35, z, .6, .7, 1.8, concrete); long('x', x, z, 7.4, 2.4, 2.6); }
    { blob(-50, 6.4, 57, 4.6, 4.6, 4.6, tank); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = -50 + Math.cos(a) * 3.8, z = 57 + Math.sin(a) * 3.8; cylinder(x, 2.6, z, .26, 5.2, pale); solid(x, z, .7, .7); } overhead(around(-50, 57, 4.6), 2.4, 11); cylinder(-50, 11.4, 57, .9, .5, galv); }
    for (const [i, x] of [-94, -86.4].entries()) { box(x, 3, -30, 6.4, 6, 6.4, i ? pale : sheet, scene, true); for (const y of [1.2, 2.2, 3.2]) box(x, y, -26.7, 6, .5, .2, dark); cylinder(x, 6.5, -30, 2.4, 1.2, dark); solid(x, -30, 6.4, 6.4); }
    const c = block('control-room'), k = centre(c); wall(c, 5, works); box(k.x, 5.3, k.z, c.maxX - c.minX + 1.4, .6, c.maxZ - c.minZ + 1.4, blue); box(k.x, 2.6, c.maxZ + .12, 10, 1.4, .24, glass); box(c.minX - .1, 1.2, k.z, .2, 2.2, 1.3, dark); sign('PLANT CONTROL', k.x, 4.2, c.maxZ + .26, 8, .8, '#3b555d');
    flareStack(TUAS_FLARE.x, TUAS_FLARE.z); { const f = TUAS_FLARE; fence(f.x - 8, f.z - 8, f.x + 8, f.z - 8); fence(f.x - 8, f.z - 8, f.x - 8, f.z + 8); fence(f.x - 8, f.z + 8, f.x + 8, f.z + 8); }
    for (const [x, z] of [[-70, -4], [-58, 0], [-88, 2]] as const) { box(x, .5, z, 1.8, 1, 1.2, louver, scene, true); cylinder(x, 1.2, z, .4, .5, dark); low(x, z, 1.8, 1.2, 1.3); }
    drums(-46, -8, 4, 1); drums(-44, 2, 4, 3); pipeStack(-72, -11.6, 'x', 8); bottles(-43.4, 20, 'z'); barrier(-68, 51, 'x'); barrier(-86, 53, 'x'); pallets(-47, 49, 1.3, 1); pallets(-84.6, 60, 1.6, 2); genset(-60, -8, 'x'); lamp(-41, -12); lamp(-97, 20); lamp(-58, 64.6); forklift(-76, 0, 'z', 1); skip(-88, 12, 'z', 3);
  }

  // The bend's canteen: open on all sides under one roof, with stalls down one side, and the fuel station beside it.
  {
    const d = block('industrial-canteen'), k = centre(d), f = TUAS_FUEL, fc = centre(f);
    for (const x of [d.minX + .6, k.x, d.maxX - .6]) for (const z of [d.minZ + .6, d.maxZ - .6]) post(x, z, 4.4, pale, .24);
    box(k.x, 4.6, k.z, d.maxX - d.minX + 3, .4, d.maxZ - d.minZ + 3, tarp, scene, true); box(k.x, 5.4, k.z, 12, 1.3, 7, sheet, scene, true); overhead(d, 4.4, 6.2);
    for (const x of [-6, 0, 6]) { box(x + 2, 1.3, d.maxZ - 2.6, 5, 2.6, 2.6, white, scene, true); box(x + 2, 1.5, d.maxZ - 4, 4.2, 1.1, .3, shopGlass); box(x + 2, 2.4, d.maxZ - 4.2, 5, .4, .8, [louver, hazard, blue][(x + 6) / 6]); solid(x + 2, d.maxZ - 2.6, 5, 2.6); }
    for (const x of [-7, -1.4, 4.4, 10.4]) for (const z of [37.4, 41.6]) table(x, z); sign('TUAS CANTEEN', k.x, 5, d.minZ - 1.6, 11, 1.1, '#7c3a2a').rotation.y = Math.PI;
    box(fc.x, 5.4, fc.z - 2, 18, .8, 9, white, scene, true); box(fc.x, 5.4, fc.z - 2, 18.2, .3, 9.2, hazard); overhead(rect(fc.x - 9, fc.z - 6.6, fc.x + 9, fc.z + 2.6), 5, 5.9);
    for (const dx of [-5, 5]) { post(fc.x + dx, fc.z - 2, 5, pale, .28); box(fc.x + dx, .33, fc.z - 2, 1.5, .66, 5, stone); for (const dz of [-1.4, 1.4]) { box(fc.x + dx, 1.4, fc.z - 2 + dz, .8, 1.5, .7, hazard, scene, true); box(fc.x + dx, 1.7, fc.z - 2 + dz, .84, .5, .5, dark); } low(fc.x + dx, fc.z - 2, 1.5, 5, 2.1); }
    hut(fc.x + 6, f.maxZ - 1.6, 8, 3.4, 3.2, white, hazard); box(fc.x + 6, 1.6, f.maxZ - 3.4, 6, 1.8, .2, shopGlass); lorry(fc.x, fc.z - 2.4, 'z', 1, 'box', 1); rack(-13, 44, 'z'); lamp(18, 31.6); lamp(-13, 33); bench(2, 55); bench(-6, 55); planter(10, 55, 5, 1.3);
  }

  // Terrace workshops: two rows of units back to the road, each with a shutter, an office window over it and its own
  // colour of canopy, along a lane of vans, pallets and air compressors; and the lorry park at the west end.
  {
    const units = (r: Rect, face: 1 | -1, n0: number) => {
      const c = centre(r), n = Math.round(c.w / 9.4), w = c.w / n, z = face > 0 ? r.maxZ : r.minZ;
      wall(r, 8.4, works); box(c.x, 8.7, c.z, c.w + 1, .6, c.d + 1, stone);
      for (let i = 0; i < n; i++) {
        const x = r.minX + w * (i + .5), tone = [blue, rust, louver, safety, tarp][(i + n0) % 5];
        box(x - 1.2, 2, z + face * .1, w - 4.4, 4, .24, i % 4 === 2 ? dark : galv); for (let y = .5; y < 4; y += .5) box(x - 1.2, y, z + face * .24, w - 4.6, .08, .1, steel);
        box(x + w / 2 - 1.5, 1.2, z + face * .1, 1.1, 2.4, .2, tone); box(x, 4.7, z + face * 1.2, w - .8, .24, 2.4, tone, scene, true); box(x, 6.6, z + face * .1, w - 2.4, 1.5, .24, glass); box(x - w / 2, 4.2, z + face * .3, .4, 8.4, .6, pale);
      }
    };
    units(block('terrace-north'), 1, 0); units(block('terrace-south'), -1, 2);
    sign('TERRACE WORKSHOPS', 56, 7.9, -155.3, 20, 1, '#3b555d');
    const L = TUAS_LORRY_PARK;
    lorry(9, L.minZ + 6.5, 'x', -1, 'container', 0); lorry(9, L.minZ + 11.5, 'x', -1, 'box', 1); lorry(9, L.minZ + 21.5, 'x', -1, 'flat', 2); lorry(9, L.minZ + 31.5, 'x', -1, 'container', 4); lorry(35, L.minZ + 6.5, 'x', 1, 'tank', 0); lorry(35, L.minZ + 16.5, 'x', 1, 'container', 1); lorry(35, L.minZ + 26.5, 'x', 1, 'box', 3);
    sign('LORRY PARK', -4.6, 3.4, -132, 9, 1.1, '#4a5560').rotation.y = -Math.PI / 2; for (const dz of [-4, 4]) post(-4.4, -132 + dz, 3.8, steel, .12); hut(-3, -118, 3, 3, 2.7, white, blue);
    for (const [x, z, a, d] of [[56, -150, 'x', 1], [78, -132, 'x', -1], [94, -150, 'x', 1]] as const) lorry(x, z, a, d, x === 78 ? 'flat' : 'box', Math.round(x / 7));
    pallets(66, -151.4, 1.5, 0); pallets(68, -151.4, 1.1, 1); pallets(50, -130.4, 1.6, 2); drums(86, -151, 4, 0); genset(62, -130, 'x'); forklift(72, -141, 'x', 1); reel(88, -130.4, 'x'); bottles(100, -152.6, 'x'); skip(101.6, -132, 'z', 0); pipeStack(56, -138.6, 'x', 7); lamp(46.6, -142); lamp(74, -153); lamp(104, -141); rack(48.4, -152.6, 'x'); pallets(92, -139, 1.3, 3); barrier(84, -141, 'z');
  }

  /**
   * A hall to walk through: a roof on portal frames with a sawtooth of north lights, open at both ends between short
   * walls, two doors down each side, a travelling crane under the roof. What stands on the floor is the caller's.
   */
  const hall = (r: Rect, h: number, wide: number, tone: THREE.Material, doors: readonly number[], name: string) => {
    const c = centre(r), t = .5, gate = 7;
    for (const side of [-1, 1]) {
      const x = side < 0 ? r.minX + t / 2 : r.maxX - t / 2; let from = r.minZ;
      for (const z of [...doors, Infinity]) { const to = Math.min(r.maxZ, z - 2.6); if (to > from) { box(x, h / 2, (from + to) / 2, t, h, to - from, works, scene, true); solid(x, (from + to) / 2, t, to - from); box(x + side * .3, 1, (from + to) / 2, .14, 1.8, to - from - .1, tone); } if (z < Infinity) { box(x, 3.6 + (h - 3.6) / 2, z, t, h - 3.6, 5.2, works, scene, true); box(x + side * 1.2, 3.76, z, 1.8, .2, 5.6, tone, scene, true); } from = z + 2.6; }
      // Blue recesses between pale fins, with glass high in each, as on the workshops along the avenue.
      for (let z = r.minZ + 4; z < r.maxZ - 2; z += 6) { box(x + side * .3, h - 2.4, z, .12, 3.2, 4, blue); box(x + side * .38, h - 2.2, z, .12, 1.7, 3.2, glass); box(x + side * .6, h - 2.4, z - 3, .9, 3.8, .34, pale); }
    }
    for (const z of [r.minZ + t / 2, r.maxZ - t / 2]) { for (const side of [-1, 1]) { const x0 = side < 0 ? r.minX : c.x + wide / 2, x1 = side < 0 ? c.x - wide / 2 : r.maxX; box((x0 + x1) / 2, h / 2, z, x1 - x0, h, t, works, scene, true); solid((x0 + x1) / 2, z, x1 - x0, t); } box(c.x, gate + (h - gate) / 2, z, wide, h - gate, t, works, scene, true); const o = z < c.z ? -1 : 1; box(c.x, gate + .7, z + o * .32, wide - .1, 1.2, .14, tone); box(c.x, gate - .3, z + o * .56, wide - .2, .6, .6, galv); }
    for (let z = r.minZ + 6; z < r.maxZ - 2; z += (c.d - 12) / Math.max(1, Math.round((c.d - 12) / 10)) - .001) { for (const x of [r.minX + 1.1, r.maxX - 1.1]) { box(x, h / 2, z, .5, h, .5, blue, scene, true); if (!doors.some(d => Math.abs(d - z) < 3.2)) solid(x, z, .7, .7); } box(c.x, h - .5, z, c.w - 1, .6, .4, blue); }
    const bays = Math.round(c.d / 8.6), w = c.d / bays;
    for (let i = 0; i < bays; i++) { const z = r.minZ + w * (i + .5), slope = Math.atan2(2.2, w), plane = box(c.x, h + 1.15, z, c.w + 1.2, .3, Math.hypot(w, 2.2), sheet, scene, true); plane.rotation.x = slope; box(c.x, h + 1.2, z - w / 2 + .1, c.w - 1, 1.8, .16, glass); }
    for (const x of [r.minX + 1.4, r.maxX - 1.4]) box(x, h - 2, c.z, .4, .5, c.d - 1.4, safety);
    const cz = c.z + c.d * .18; for (const dz of [-.8, .8]) box(c.x, h - 1.5, cz + dz, c.w - 2.4, .7, .4, safety, scene, true); box(c.x + 3, h - 2.2, cz, 1.8, .8, 1.8, dark); cylinder(c.x + 3, h - 4, cz, .06, 3, steel); box(c.x + 3, h - 5.6, cz, .5, .6, .3, hazard);
    overhead(r, h - 2.4, h + 2.6);
    sign(name, c.x, gate + 2.4, r.maxZ + .2, Math.min(16, c.w - 8), 1.1, '#3b555d');
  };
  // The workshop block. The machine shop has lathes and presses in two rows and an office up a stair (the vertical
  // place below); the steel shop has plate racks, welding bays and half-made frames; lorries load in the yard between
  // them, and the units on Pioneer Road back on to it with their loading dock.
  {
    const W = block('hall-west'), E = block('hall-east'), u = block('units'), uc = centre(u);
    hall(W, 11, 16, blue, [-70, -47], 'MACHINE WORKSHOP'); hall(E, 11, 17, rust, [-73, -50], 'STEEL WORKSHOP');
    const lathe = (x: number, z: number) => { box(x, .5, z, 1.4, 1, 4.2, louver, scene, true); box(x, 1.2, z - 1.4, 1.2, .6, 1.2, sheet); box(x, 1.12, z + .7, .9, .2, 2, steel); low(x, z, 1.5, 4.2, 1.35); };
    const press = (x: number, z: number) => { box(x, 1.5, z, 2.2, 3, 1.8, louver, scene, true); box(x, 1.4, z, 2.3, .8, .9, dark); box(x, 3.2, z, 1.6, .5, 1.4, safety); solid(x, z, 2.2, 1.8); };
    lathe(16, -51.4); lathe(16, -68.6); lathe(30, -51.4); lathe(30, -68.6); press(12, -39.4); press(34, -60); press(12, -57); press(34, -80); pallets(23, -47, 1.3, 0); pallets(23, -75, 1.3, 1); drums(35.4, -42, 4, 0); pallets(20, -38.6, 1.6, 3); platePile(29, -39.6, 2.6, 1.8, .9);
    plateRack(74, -55, 'z', 7); plateRack(94, -65, 'z', 7); plateRack(74, -80, 'z', 6); pallets(96.4, -36.6, 2, 1); platePile(84, -46, 3, 2, 1); platePile(84, -74, 3, 2, 1);
    for (const [x, z] of [[72.4, -41], [96, -79]] as const) { for (const s of [-1, 1]) box(x, 1.1, z + s * 2, 3.4, 2.2, .1, tarp, scene, true); box(x, .5, z, 2, 1, 1.2, dark, scene, true); low(x, z, 2, 1.2, 1); for (const s of [-1, 1]) kit.obstacles.push({ minX: x - 1.7, maxX: x + 1.7, minZ: z + s * 2 - .1, maxZ: z + s * 2 + .1, minY: 0, maxY: 2.2 }); }
    { const [x, z] = [80, -63.4]; for (const dz of [-3, 0, 3]) { for (const dx of [-1.2, 1.2]) box(x + dx - 3.4, 1.3, z + dz + 2.8, .3, 2.6, .3, rust, scene, true); yield; } box(x - 3.4, 2.5, z + 2.8, 2.7, .3, 6.4, rust, scene, true); for (const dx of [-1.2, 1.2]) solid(x - 3.4 + dx, z + 2.8, .4, 6.4); }
    bottles(98, -56, 'z'); drums(70.6, -68, 4, 2); genset(97.4, -47, 'z');
    // The yard between.
    lorry(43.4, -66, 'z', 1, 'box', 3); lorry(62.4, -49, 'z', -1, 'flat', 0); cargo(62.6, -80.6, 'z', 1, 1, 0, 6.1); cargo(43.6, -40.6, 'z', 1, 4, 0, 6.1); pallets(53, -51, 1.5, 0); pallets(53, -53, 1.2, 2); pallets(53, -68, 1.5, 1); pallets(55, -68, 1.1, 0); forklift(57, -72, 'x', -1); skip(50, -82, 'x', 2); drums(47, -77, 4, 1); reel(59, -40, 'x'); reel(56, -40, 'x'); lamp(41, -53); lamp(65, -62.6); barrier(48, -46.6, 'x'); barrier(57.4, -61.4 + 14, 'x');
    // The awning over the yard's east bay, by the steel shop's side door: it comes down (levolution-bindings.ts).
    stageCanopy(kit, 'lorry-awning', 61.5, -66, 8, 6);
    // The units, with a dock at lorry-bed height along their north side, buffers and shutters.
    wall(u, 9, works); box(uc.x, 9.3, uc.z, u.maxX - u.minX + 1.2, .6, u.maxZ - u.minZ + 1.2, stone); box(uc.x, .6, u.minZ - 1.8, 50, 1.2, 3.6, concrete, scene, true); top(uc.x, u.minZ - 1.8, 50, 3.6, 1.2); box(uc.x, 5.2, u.minZ - 2.4, 52, .3, 5, blue, scene, true); overhead(rect(uc.x - 26, u.minZ - 5, uc.x + 26, u.minZ), 5, 5.5);
    for (let x = u.minX + 5; x < u.maxX - 2; x += 8.8) { box(x, 3, u.minZ - .1, 5.4, 3.6, .24, galv); for (let y = 1.5; y < 4.8; y += .5) box(x, y, u.minZ - .24, 5.4, .08, .1, steel); for (const dx of [-1.6, 1.6]) box(x + dx, .8, u.minZ - 3.7, .4, .7, .24, dark); box(x, 6.8, u.maxZ + .1, 6, 2.6, .24, glass); box(x, 2, u.maxZ + .1, 5, 3.4, .24, [blue, rust, louver][Math.round(x) % 3]); box(x + 4.4, 4.5, u.maxZ + .4, .5, 9, .9, pale); }
    for (const x of [48.6, 97.4]) { box(x, .4, u.minZ - 4.2, 2.4, .8, 1.2, concrete); top(x, u.minZ - 4.2, 2.4, 1.2, .8); }
    lorry(60, -20.2, 'z', -1, 'box', 1); lorry(78, -21, 'z', -1, 'container', 3); pallets(52, -14, 2.4, 0); pallets(88, -13.6, 2.6, 1); sign('LOADING UNITS 1-6', uc.x, 7.9, u.minZ - .3, 18, 1, '#3b555d').rotation.y = Math.PI;
    // The block's western corner, inside the road's bend.
    genset(20, -26, 'x'); pipeStack(8, -29.6, 'x', 8, rust); skip(34, -22, 'x', 4); drums(30, -29.4, 4, 3); cargo(40, -12, 'x', 1, 2, 0, 6.1); lamp(18, -21); hut(1.6, -62, 3, 3, 2.7, white, blue); rack(2.4, -78, 'z'); lorry(.4, -48, 'z', -1, 'flat', 4); reel(4.6, -87.2, 'x'); pallets(54, -87.6, 1.4, 2);
  }

  // The factories east of the avenue, and the warehouse down the crescent's far side: long walls of shutters under blue
  // recesses and pale fins, with loading canopies, lorries backed up to them, silos and a gatehouse.
  {
    /** A factory front along z = `z` or x = `x`: bays of a shutter, a recess with glass and two fins, under a canopy. */
    const front = (r: Rect, h: number, side: 'n' | 's' | 'w', gap: number) => {
      const c = centre(r), alongX = side !== 'w', out = side === 's' ? 1 : -1, la = alongX ? c.w : c.d, n = Math.floor(la / gap), at = (a: number, y: number, v: number, w: number, hh: number, d: number, m: THREE.Material, cast = false) => alongX ? box(c.x + a, y, (out > 0 ? r.maxZ : r.minZ) + v * out, w, hh, d, m, scene, cast) : box(r.minX - v, y, c.z + a, d, hh, w, m, scene, cast);
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * gap; at(a, 2.8, .1, gap - 5, 5.4, .24, dark); for (let y = .7; y < 5.4; y += .7) at(a, y, .26, gap - 5.2, .1, .1, steel); at(a, h - 3.4, .1, gap - 3.4, 4, .24, blue); at(a, h - 3, .24, gap - 5, 2, .2, glass); for (const s of [-1, 1]) at(a + s * (gap / 2 - 1.4), h - 3.4, .5, .4, 4.6, 1, pale); at(a, 6.1, 2, gap - 3, .3, 4, galv, true); }
    };
    const w = block('factory-west'), e = block('factory-east'), s = block('warehouse');
    for (const [r, h, ridge] of [[w, 14, 'x'], [e, 13, 'x'], [s, 11, 'z']] as const) { wall(r, h, works); pitched(r, h, 2.6, ridge, sheet, .8); const c = centre(r); for (let i = -1; i <= 1; i++) { const [x, z] = ridge === 'x' ? [c.x + i * c.w * .28, c.z] : [c.x, c.z + i * c.d * .28]; cylinder(x, h + 3.6, z, .9, 1.4, galv); cylinder(x, h + 4.5, z, 1.2, .3, dark); } }
    front(w, 14, 's', 11); front(e, 13, 's', 13.5); front(e, 13, 'n', 13.5); front(s, 11, 'w', 12); sign('TUAS INDUSTRIAL WORKSHOPS', centre(w).x, 12.9, w.maxZ + .8, 30, 1.6, '#3b555d');
    for (const [x, z] of [[186, -152], [186, -144], [186, -136]] as const) { cylinder(x, 6, z, 2.6, 9, tank); cylinder(x, 11, z, 1.4, 1.4, galv); for (const dx of [-1.6, 1.6]) for (const dz of [-1.6, 1.6]) cylinder(x + dx, .9, z + dz, .2, 1.8, steel); solid(x, z, 5.2, 5.2); }
    lorry(143, -115.4 + .6, 'x', 1, 'box', 0); lorry(205, -124.6, 'z', 1, 'container', 2); lorry(219.4, -124.6, 'z', 1, 'container', 5); lorry(233, -127.4, 'z', 1, 'box', 1); cargo(246, -120, 'x', 2, 3); forklift(166, -115.6, 'x', -1); pallets(158, -116.4, 1.4, 1); pallets(174, -116.6, 1.7, 2); drums(196, -118, 4, 1); gatehouse(200, -115.6, 'x', 6); lamp(150, -116.6); lamp(190, -118); lamp(240, -114.6); skip(212, -116.4, 'x', 3);
    lorry(223.8 + 4.4, -77, 'x', -1, 'box', 2); pallets(230.8, -89, 1.4, 0); pallets(230.6, -51, 1.7, 1); forklift(230.6, -61, 'z', 1); cargo(243, -20, 'x', 1, 4); drums(233, -26, 4, 2); lamp(231, -34); reel(252.6, -24, 'z');
  }

  // The laydown yard: open gravel for the range, with pipes, plates, reels, girders and boxes set down round its edges.
  {
    const L = TUAS_LAYDOWN;
    for (const [x, z, a] of [[L.minX + 4, -74, 'x'], [L.minX + 5, -66, 'x'], [L.maxX - 6, -72, 'x'], [L.minX + 3, -8, 'z'], [L.maxX - 3, -14, 'z']] as const) pipeStack(x, z, a, 8, x > 150 ? rust : pipe);
    for (const [x, z] of [[134, -52], [134, -48.6], [187, -58], [187, -54.6], [187, -51.2]] as const) reel(x, z, 'z');
    cargo(L.minX + 3, -32, 'z', 2, 0); cargo(L.maxX - 1, -34, 'z', 1, 3); cargo(146, -79.6, 'x', 2, 1); cargo(173, -79.6, 'x', 1, 5); platePile(136, 3, 5, 2.4, 1.1); platePile(184, 3, 5, 2.4, 1.1); pallets(134, -58, 1.6, 0); pallets(188, -44, 1.4, 1);
    for (const [x, z] of [[158, -81], [160, -81]] as const) { box(x, .5, z, .5, .9, 7, rust, scene, true); box(x, .5, z, 1.2, .12, 7, rust); low(x, z, 1.2, 7, 1); }
    // A crawler crane, laid up with its boom out along the yard's east side.
    { const [x, z] = [198, -36]; for (const dx of [-1.8, 1.8]) box(x + dx, .6, z, 1.1, 1.2, 6.4, dark, scene, true); box(x, 2.3, z + .6, 3.4, 2.2, 5.2, safety, scene, true); box(x - 1.1, 2.6, z - 2.6, 1.3, 1.9, 1.4, glass); box(x, 2.2, z + 3.8, 3.4, 1.8, 1.2, dark); for (const dx of [-.6, .6]) beam(new THREE.Vector3(x + dx, 2.6, z - 2), new THREE.Vector3(x + dx, 22, z - 13), .14, hazard); for (let t = .06; t < 1; t += .1) box(x, 2.6 + 19.4 * t, z - 2 - 11 * t, 1.3, .12, .12, hazard); beam(new THREE.Vector3(x, 22, z - 13), new THREE.Vector3(x, 4, z + 3.4), .05, dark); beam(new THREE.Vector3(x, 22, z - 13), new THREE.Vector3(x, 5, z - 13), .05, dark); box(x, 4.6, z - 13, .5, .8, .4, safety); solid(x, z + .4, 4.8, 7.6); }
    gatehouse(L.minX + .5, -92.6 + 16, 'x', 5); lamp(133, -20); lamp(192, -22); lamp(133, -84.6 + 4); fence(130, 11, 146, 11); fence(174, 11, 200, 11); hut(202, 2, 3, 3, 2.7, white, blue); lorry(196, -8, 'z', -1, 'flat', 2);
  }
  yield;
  // Pylons down the district's east side, in the lawn behind the warehouse yard and the shipyard.
  // The container port. Four blocks of boxes under two rail gantries are stage parts: a Levolution event brings a gantry
  // down through the pair of blocks under it (levolution-bindings.ts). The west gantry goes south and the east one
  // north, so the yard's two halves change the same way, turned half a turn. What stands on the aprons keeps clear of
  // where they come down.
  {
    const halves = [{ crane: 'west', x: Y.cranes[0], stacks: [0, 1], toward: 1, flip: 1 }, { crane: 'east', x: Y.cranes[1], stacks: [2, 3], toward: -1, flip: -1 }] as const;
    for (const half of halves) {
      for (const i of half.stacks) {
        const id = `container-stack-${'abcd'[i]}`, sx = Y.stacks[i];
        kit.stage(id, { tags: ['container-stack'] }, () => containerStack(sx, Y.z, Y.rows, Y.tall));
        kit.stageState(id, 'toppled', () => toppledStack(sx, Y.z, half.toward, half.flip));
        yield;
      }
      const id = `stacking-crane-${half.crane}`;
      kit.stage(id, { tags: ['crane', 'overhead'] }, () => stackingCrane(half.x, Y.z));
      kit.stageState(id, 'falling', () => fallingCrane(half.x, Y.z, half.toward));
      kit.stageState(id, 'fallen', () => fallenCrane(half.x, Y.z, half.toward));
    }
    /** A reach stacker: a yard tractor with a long arm over its cab and a spreader at the `dir` end. */
    const stacker = (x: number, z: number, axis: Axis, dir: 1 | -1) => {
      piece(x, z, axis, dir, 0, 1.5, 0, 7.4, 1.5, 3, safety, true); for (const a of [-2.6, 2.4]) for (const v of [-1.5, 1.5]) piece(x, z, axis, dir, a, .85, v, 1.7, 1.7, .7, dark);
      piece(x, z, axis, dir, -.6, 3, 0, 1.8, 1.6, 1.8, glass, true); piece(x, z, axis, dir, -.6, 3.9, 0, 2, .16, 2, dark); piece(x, z, axis, dir, -3.4, 1.9, 0, 1, 1.5, 3, dark);
      const from = axis === 'x' ? new THREE.Vector3(x - 3 * dir, 3.4, z + 1.1) : new THREE.Vector3(x - 1.1, 3.4, z - 3 * dir), to = axis === 'x' ? new THREE.Vector3(x + 6 * dir, 6.6, z + 1.1) : new THREE.Vector3(x - 1.1, 6.6, z + 6 * dir);
      beam(from, to, .3, safety); piece(x, z, axis, dir, 6, 5.9, 0, .9, .6, 5.6, hazard, true); long(axis, x, z, 7.8, 3.4, 2.3);
    };
    // What the lorries bring: boxes set down on the aprons in the two quarters no gantry falls in, each pair the other
    // turned half a turn about the yard's middle, so neither end has the better of it.
    const mid = (Y.stacks[1] + Y.stacks[2]) / 2, turnedPair = (x: number, z: number, put: (x: number, z: number, turn: 1 | -1) => void) => { put(x, z, 1); put(2 * mid - x, 2 * Y.z - z, -1); };
    turnedPair(-80, 113.4, (x, z, t) => cargo(x, z, 'x', 1, t > 0 ? 1 : 4)); turnedPair(-104, 113, (x, z, t) => lorry(x, z, 'x', t, 'container', t > 0 ? 3 : 0));
    turnedPair(-96, 101, (x, z, t) => cargo(x, z, 'x', 2, t > 0 ? 0 : 2)); turnedPair(-63, 97, (x, z, t) => stacker(x, z, 'z', t)); turnedPair(-118, 104, (x, z, t) => cargo(x, z, 'z', 1, t > 0 ? 5 : 3, 0, 6.1));
    turnedPair(-84, 118.6, (x, z) => pallets(x, z, 1.5, 0)); turnedPair(-66.4, 112.6, (x, z) => barrier(x, z, 'z')); turnedPair(-108, 95.4, (x, z) => barrier(x, z, 'x')); turnedPair(-88, 94.6, (x, z) => drums(x, z, 4, 1));
    // On the other two aprons what stands is beyond the gantries' reach: along the quay's edge and along the gate's fence.
    turnedPair(-62, 173.6, (x, z) => cargo(x, z, 'x', 1, 4, 0, 6.1)); turnedPair(-124, 160, (x, z, t) => lorry(x, z, 'z', t, 'flat', 1)); turnedPair(-70, 171, (x, z) => barrier(x, z, 'z')); turnedPair(-118.4, 172, (x, z, t) => cargo(x, z, 'x', 1, t > 0 ? 2 : 5, 0, 6.1)); turnedPair(-88.6, 158.4, (x, z) => barrier(x, z, 'x'));
    // The reefers: boxes plugged in along steel racks at the yard's east end, with the stair towers between them.
    for (const [x, high] of [[22, 3], [32, 2], [42, 3]] as const) for (const z of [120, 134, 148]) { if (x === 32 && z === 134) continue; cargo(x, z, 'z', high, x + z >> 2); for (const dz of [-6.6, 6.6]) { box(x - 1.9, 4.4, z + dz, .3, 8.8, .3, steel); for (const y of [2.8, 5.5, 8.2]) box(x - 1.9, y, z, .8, .1, 13.4, galv); } }
    genset(32, 131, 'x', louver); genset(32, 137, 'x', louver); lorry(17, 160, 'z', 1, 'container', 4);
    // Empties four high at the west end, past the workshop, and the workshop itself with a chassis up on stands.
    for (const [i, x] of [-157, -153.6, -150.2].entries()) for (const z of [140, 153.4]) cargo(x, z, 'z', 4 - (i + (z > 150 ? 1 : 0)) % 2, i + (z > 150 ? 2 : 0)); cargo(-143, 146, 'z', 2, 1);
    const w = block('port-workshop'), wc = centre(w), o = block('port-office'), oc = centre(o);
    wall(w, 8, works); pitched(w, 8, 2, 'z', sheet, .8); for (const dz of [-9, 0, 9]) { box(w.maxX + .1, 2.6, wc.z + dz, .24, 5, 5.6, dz ? galv : dark); if (dz) for (let y = .6; y < 5; y += .55) box(w.maxX + .26, y, wc.z + dz, .1, .08, 5.4, steel); box(w.maxX + .1, 6.4, wc.z + dz, .24, 1.2, 5, glass); } box(w.maxX + 1.6, 5.5, wc.z, 3.2, .3, 25, blue, scene, true);
    for (const [x, z] of [[-135, 97], [-135, 119]] as const) pallets(x, z, 1.2, 1); drums(-137, 108, 4, 3); forklift(-133.6, 113, 'x', 1); skip(-152, 126.6, 'x', 0);
    wall(o, 10, pale); box(oc.x, 10.3, oc.z, 21, .6, 13, stone); for (const y of [2, 5.2, 8.4]) for (const s of [-1, 1]) box(oc.x, y, s < 0 ? o.minZ - .1 : o.maxZ + .1, 17, 1.6, .24, glass); sign('TUAS CONTAINER TERMINAL', oc.x, 9.4, o.minZ - .3, 18, .9, '#2b4a6b').rotation.y = Math.PI; rack(46, 98, 'z'); planter(32, 107, 8, 1.3); vehicle(26, 87.4 + 21, 4.4, 1.8, 1.4, white);
    // The fence along the boulevard, with the lorry gate, its weighbridge, and a way in at the west end.
    fence(-162, 90, -114, 90); fence(-102, 90, 2, 90); fence(19, 90, 50, 90); fence(-162, 90, -162, 164); gatehouse(5, 94, 'x', 7); box(14.6, .1, 99, 3.4, .06, 14, steel); post(2, 90, 3, steel, .14); post(19, 90, 3, steel, .14); sign('GATE 1', 10.5, 5.4, 90, 9, 1.1, '#2b4a6b').rotation.y = Math.PI; for (const x of [5.4, 16]) post(x, 90, 5.4, steel, .14);
    hut(-111, 92.4, 2.6, 2.6, 2.7, white, blue);
    // Light masts over the yard.
    for (const [x, z] of [[-137, 129], [-52, 92.6], [18.4, 129], [48, 112], [-140, 176]] as const) { cylinder(x, 13, z, .3, 26, galv); box(x, 25.6, z, 3.4, .5, 3.4, pale); solid(x, z, .9, .9); box(x, .5, z, 1.2, 1, 1.2, concrete); }
  }
  // The quay cranes, on their rails between the yard and the ship, and the ship alongside. Two have their booms down
  // over it; the third, past its bow, stands with its boom up. Each has a working deck up its landward legs
  // (the vertical place below).
  {
    for (const z of [Q.land, Q.sea]) box((TUAS_QUAY.from + TUAS_QUAY.to) / 2 + 6, .06, z, 190, .1, .3, steel);
    for (const [i, x] of Q.xs.entries()) {
      for (const dx of [-8, 8]) {
        for (const z of [Q.land, Q.sea]) { box(x + dx, Q.girder / 2, z, 1.6, Q.girder, 1.6, blue, scene, true); solid(x + dx, z, 2, 2); box(x + dx, .5, z, 3.8, 1, 1.8, dark); }
        box(x + dx, 13, (Q.land + Q.sea) / 2, 1.3, 1.5, Q.sea - Q.land, blue, scene, true); beam(new THREE.Vector3(x + dx, 13.5, Q.land), new THREE.Vector3(x + dx, Q.girder - 1, Q.sea), .4, blue);
      }
      for (const z of [Q.land, Q.sea]) { box(x, 13, z, 16, 1.6, 1.3, blue, scene, true); box(x, Q.girder, z, 18, 1.8, 1.8, blue, scene, true); }
      const boom = Q.sea + 34, up = i === 2;
      for (const dx of [-2.2, 2.2]) { box(x + dx, Q.girder + 1.4, (146 + Q.sea) / 2, 1, 2, Q.sea - 146, blue, scene, true); if (up) { const b = box(x + dx, Q.girder + 17, Q.sea + 5.4, 1, 2, 34, blue, scene, true); b.rotation.x = -1.28; } else box(x + dx, Q.girder + 1.4, (Q.sea + boom) / 2, 1, 2, boom - Q.sea, blue, scene, true); }
      cylinder(x, Q.girder + 10, Q.sea - 1, .6, 18, blue); box(x, Q.girder + 3.4, 151, 5, 3.4, 7, sheet, scene, true);
      const tip = new THREE.Vector3(x, Q.girder + 19, Q.sea - 1); beam(tip, new THREE.Vector3(x, Q.girder + 2.4, 148), .16, steel); if (!up) for (const z of [Q.sea + 14, Q.sea + 32]) beam(tip, new THREE.Vector3(x, Q.girder + 2.4, z), .16, steel);
      if (!up) { const z = i ? 206 : 196; box(x, Q.girder - .6, z, 5, 1.6, 4, dark); box(x + 3.4, Q.girder - 2, z, 2, 2.4, 2, glass); for (const dx of [-2.4, 2.4]) cylinder(x + dx, 22 - i * 2, z, .08, 16 - i * 2, steel); box(x, 14.6 - i, z, 12, .6, 2.6, safety); }
      sign(`QC ${i + 1}`, x, 13, Q.land - .9, 5, 1.2, '#24506f').rotation.y = Math.PI;
    }
    const s = TUAS_SHIP, x0 = s.x - s.long / 2, x1 = s.x + s.long / 2;
    box(s.x, 2.2, s.z, s.long, 8.4, s.wide, hull, scene, true); box(s.x, -.1, s.z, s.long + .2, 1.6, s.wide + .2, boot); box(s.x, 6.5, s.z, s.long, .4, s.wide + .4, rust); kit.obstacles.push({ minX: x0, maxX: x1 + 11, minZ: s.z - s.wide / 2, maxZ: s.z + s.wide / 2 });
    { const bow = box(x1, 2.6, s.z, s.wide * .7, 9.2, s.wide * .7, hull, scene, true); bow.rotation.y = Math.PI / 4; cylinder(x1 + 4, 9.5, s.z, .3, 8, white); }
    for (let n = 0; n < 8; n++) { const x = x0 + 34 + n * 13.4; for (let r = 0; r < 7; r++) { const high = 1 + (n * 3 + r * 5) % 4; if ((n === 3 || n === 5) && r < 3) continue; for (let h = 0; h < high; h++) { const dz = -9.9 + r * 3.3; box(x, 8 + h * 2.7, s.z + dz, 12.2, 2.6, 2.9, boxes[(n + r * 2 + h) % boxes.length], scene, h === high - 1); } } }
    box(x0 + 14, 15, s.z, 13, 17, s.wide - 4, white, scene, true); box(x0 + 14, 24.4, s.z, 7, 2.2, s.wide + 2, white, scene, true); box(x0 + 17.6, 24.6, s.z, .3, 1.2, s.wide, glass); for (let y = 9.6; y < 22; y += 3) box(x0 + 20.6, y, s.z, .3, 1.1, s.wide - 7, glass); cylinder(x0 + 9, 27, s.z, 2, 7, hazard);
    // Ships at anchor out in the strait, and a tug standing off the basin.
    for (const [x, z, l, m] of [[-210, 360, 90, boot], [70, 420, 120, hull], [250, 340, 70, louver], [-420, 60, 110, hull]] as const) { box(x, 1.6, z, l, 6, 16, m); box(x - l * .38, 9, z, 10, 10, 13, white); box(x + l * .06, 5.2, z, l * .7, 1.2, 9, rust); }
    { const [x, z] = [64, 150]; box(x, .4, z, 7, 2.2, 18, boot, scene, true); box(x, 1.6, z, 7.3, .4, 18.4, dark); box(x, 3.4, z - 2, 4.6, 3.4, 6, white, scene, true); box(x, 5.8, z - 2.6, 3.4, 1.6, 3.4, glass); cylinder(x, 7, z + 1.4, .7, 3, hazard); }
  }

  // The shipyard. The dock's floor is at the yard's level and its two sides stand over it as docksides, with a way
  // through under them amidships and a gate across the seaward end; the ship stands on its blocks over the middle, high
  // enough to walk under, with its deck joined to both docksides by gangways (the vertical place below).
  {
    const mid = (H.minZ + H.maxZ) / 2, length = H.maxZ - H.minZ, wide = H.half * 2;
    box(D.x, (H.keel + H.deck) / 2 + .7, mid, wide, H.deck - H.keel - 1.6, length, hull, scene, true); box(D.x, H.keel + .8, mid, wide - 2.4, 1.6, length - 2, boot, scene, true); box(D.x, H.keel + 1.7, mid, wide + .06, .5, length + .06, white);
    kit.obstacles.push({ minX: D.x - H.half, maxX: D.x + H.half, minZ: H.minZ, maxZ: H.maxZ, minY: H.keel, maxY: H.deck - .3 });
    { const bow = box(D.x, 6.3, H.maxZ, wide * .7, 4, wide * .7, hull, scene, true); bow.rotation.y = Math.PI / 4; overhead(rect(D.x - 6, H.maxZ, D.x + 6, H.maxZ + 7), 4.2, 9); box(D.x, 8.9, H.maxZ + 1, 9, 1.2, .3, white); }
    // Her stern, at the dock's open end: the shaft, a bronze propeller and the rudder behind it.
    { const z = H.minZ - 1.6; const shaft = cylinder(D.x, 4.2, z + .8, .4, 2.6, steel); shaft.rotation.x = Math.PI / 2; const bronze = mat('#b98a45', .4, .7); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, blade = box(D.x + Math.cos(a) * 1.2, 4.2 + Math.sin(a) * 1.2, z, 2, .9, .16, bronze); blade.rotation.z = a; } box(D.x, 5, z - 1.8, .4, 4, 1.8, boot, scene, true); }
    // The keel blocks, left out round the middle where the way through the docksides crosses under her.
    for (const [dx, zs] of [[0, [110.6, 116, 121, 141, 147, 153, 159.4]], [-6, [113, 122, 139, 150, 158]], [6, [113, 122, 139, 150, 158]]] as const) for (const z of zs) { box(D.x + dx, .8, z, 1.8, 1.6, 1.8, concrete, scene, true); box(D.x + dx, 2.4, z, 1.5, 1.6, 1.5, wood, scene, true); low(D.x + dx, z, 1.8, 1.8, H.keel); }
    // Her deck: the bridge aft, hatches, a mast and coils of rope; and on the docksides the jib cranes, winches and huts.
    box(D.x, H.deck + 3, 114, 11, 6, 10, white, scene, true); box(D.x, H.deck + 7, 113.4, 8, 2, 7, white, scene, true); box(D.x, H.deck + 7.2, 117, 7.6, 1, .3, glass); for (const y of [1.6, 4.4]) box(D.x, H.deck + y, 119.1, 9, 1.1, .24, glass); cylinder(D.x, H.deck + 10, 111.6, 1.1, 4, hazard); low(D.x, 114, 11, 10, 8, H.deck);
    for (const z of [132, 146]) { box(D.x, H.deck + .6, z, 8, 1.2, 6, rust, scene, true); top(D.x, z, 8, 6, H.deck + 1.2, H.deck); } cylinder(D.x, H.deck + 5, 139, .3, 10, safety); box(D.x, H.deck + 8, 139, 8, .3, .3, safety); low(D.x, 139, .8, .8, 10, H.deck); box(D.x - 5.4, H.deck + .5, 157, 2, 1, 2, louver); low(D.x - 5.4, 157, 2, 2, 1, H.deck); box(D.x + 5.4, H.deck + .5, 126, 2, 1, 2, louver); low(D.x + 5.4, 126, 2, 2, 1, H.deck);
    for (const [x, z, s] of [[137.4, 160, 1], [192.6, 108, -1], [137.4, 116, 1], [192.6, 152, -1]] as const) {
      const L = D.level; box(x, L + .5, z, 2.6, 1, 2.6, dark, scene, true); cylinder(x, L + 8, z, .7, 15, safety); box(x + s * 1.4, L + 14, z + 1.3, 2, 2, 1.8, glass); beam(new THREE.Vector3(x, L + 15, z), new THREE.Vector3(x + s * 17, L + 22, z), .4, safety); beam(new THREE.Vector3(x, L + 19, z), new THREE.Vector3(x + s * 17, L + 22, z), .1, dark); box(x - s * 2.4, L + 15, z, 3, 2, 2, dark, scene, true); cylinder(x, L + 17, z, .3, 5, safety); cylinder(x + s * 16.6, L + 16, z, .06, 12, dark); box(x + s * 16.6, L + 9.8, z, .6, .8, .5, hazard); low(x, z, 2.6, 2.6, 16, L);
    }
    for (const s of [-1, 1]) for (const z of [142.6, 168]) { const x = D.x + s * 27, L = D.level; box(x, L + .6, z, 2.4, 1.2, 3.4, louver, scene, true); const drum = cylinder(x, L + 1.1, z, .7, 2.6, rust); drum.rotation.z = Math.PI / 2; low(x, z, 2.6, 3.4, 1.8, L); }
    for (const [x, z] of [[143, 106], [187, 115], [144, 182], [186, 182]] as const) { const L = D.level; box(x, L + .8, z, 2, 1.6, 1.6, wood, scene, true); low(x, z, 2, 1.6, 1.6, L); }
    // The docksides' faces: altar steps in shadow lines, fenders and the ladders' hoops.
    for (const s of [-1, 1]) for (const [a, b] of [[D.minZ, 125], [135, D.maxZ]] as const) { for (const y of [1.2, 2.6]) box(D.x + s * (D.half - .08), y, (a + b) / 2, .3, .24, b - a, stone); for (let z = a + 4; z < b - 2; z += 7) box(D.x + s * (D.half - .1), 2.1, z, .36, 4, .5, dark); }
    // The gate across the sea end, its valves, and the dock's number.
    for (const dx of [-12, -4, 4, 12]) box(D.x + dx, 2.1, D.maxZ - .3, 1, 4.2, .8, boot, scene, true); box(D.x, 3.4, D.maxZ - .2, D.half * 2, .5, .5, safety);
    sign('DRY DOCK 1', D.x - D.half - 6, 3, D.minZ - .3, 10, 1.4, '#2c4450').rotation.y = Math.PI; sign('DRY DOCK 1', D.x + D.half + 6, 3, D.minZ - .3, 10, 1.4, '#2c4450').rotation.y = Math.PI;
    // On the dock's floor: staging against her sides, plates, bottles and a cherry picker.
    for (const [x, z] of [[154.6, 143], [175.4, 113.4]] as const) { for (const dz of [-5, 0, 5]) for (const dx of [-.8, .8]) box(x + dx, 4, z + dz, .12, 8, .12, steel); for (const y of [2.3, 4.6, 7]) box(x, y, z, 1.8, .12, 10.4, wood, scene, true); for (const dz of [-5, 0, 5]) low(x, z + dz, 1.8, .3, 8); }
    platePile(151, 166, 3, 5, 1.1); platePile(179, 109.4, 3, 5, 1.1); bottles(180.6, 145, 'z'); bottles(149.4, 120, 'z'); genset(178, 168.4, 'z'); genset(152, 111.6, 'z'); pallets(172, 171, 1.4, 1); pallets(158, 170.4, 1.4, 0); drums(177.4, 157, 4, 2); drums(152.6, 133.4 - 9, 4, 1); skip(165, 102.6, 'x', 4);
    { const [x, z] = [177.6, 139]; box(x, .8, z, 2, 1, 3.2, safety, scene, true); for (const dz of [-1.1, 1.1]) box(x, .4, z + dz, 2.2, .8, .8, dark); beam(new THREE.Vector3(x, 1.3, z - 1), new THREE.Vector3(x - .6, 6.2, z + 2.6), .2, safety); box(x - .9, 6.6, z + 2.8, 1.4, 1.1, 1.2, hazard); low(x, z, 2.2, 3.4, 1.5); }
    // The welders' shelter beyond her bow and the awning at the dock's mouth: both come down (levolution-bindings.ts).
    stageCanopy(kit, 'welding-shelter', 165, 184.2, 8, 4); stageCanopy(kit, 'dock-awning', 165, 89, 10, 6);
    // The goliath crane over the dock.
    for (const x of [130.4, 199.6]) { for (const dz of [-5, 5]) { box(x, 15, 146 + dz, 1.6, 30, 1.6, hazard, scene, true); solid(x, 146 + dz, 2, 2); box(x, .5, 146 + dz, 1.8, 1, 3.8, dark); } box(x, 12, 146, 1.2, 1.4, 10, hazard); box(x, 29.4, 146, 2, 2, 13, hazard, scene, true); box(x, .06, 144, .3, .1, 84, steel); }
    for (const dz of [-2.4, 2.4]) box(D.x, 32, 146 + dz, 76, 3.2, 1.2, hazard, scene, true); box(172, 30.6, 146, 5, 2, 6, dark); for (const dz of [-1, 1]) cylinder(172, 24, 146 + dz, .08, 12, steel); box(172, 18, 146, 4, .8, 1, safety); sign('TUAS SHIPYARD', D.x, 32, 149.2, 30, 2.4, '#8f3524'); sign('TUAS SHIPYARD', D.x, 32, 142.8, 30, 2.4, '#8f3524').rotation.y = Math.PI;
  }
  // The slipway, with a hull in frame on it: ribs you walk between, plated up on one side aft and on the other forward.
  {
    const s = TUAS_SLIP;
    for (const dx of [-3, 3]) box(s.x + dx, .06, (s.minZ + s.maxZ) / 2, .5, .1, s.maxZ - s.minZ, steel);
    for (let z = 120; z <= 168; z += 6) { const taper = z > 158 ? (z - 158) * .28 : 0, h = 7.4; for (const side of [-1, 1]) { const x = s.x + side * (7.6 - taper); box(x, h / 2 + .4, z, .5, h - .8, .4, rust, scene, true); beam(new THREE.Vector3(x, 1.2, z), new THREE.Vector3(x - side * 1.8, .2, z), .22, rust); solid(x, z, .7, .6); } box(s.x, h, z, 15.6 - taper * 2, .4, .4, rust, scene, true); }
    for (const [side, a, b] of [[-1, 119, 139], [1, 143, 159]] as const) { box(s.x + side * 7.8, 3.6, (a + b) / 2, .16, 6, b - a, galv, scene, true); solid(s.x + side * 7.8, (a + b) / 2, .3, b - a); } for (const side of [-1, 1]) for (const y of [2.4, 5]) box(s.x + side * 7.7, y, 141, .2, .3, 44, rust);
    for (const z of [123, 129, 147, 156, 165]) { box(s.x, .6, z, 2, 1.2, 2.4, wood, scene, true); low(s.x, z, 2, 2.4, 1.2); }
    genset(116, 135, 'z'); bottles(105.4, 150, 'z'); platePile(108, 175, 4, 2.6, 1); drums(116, 178, 4, 0);
    box(s.x, 1.1, s.minZ - 6, 3, 2.2, 2.4, louver, scene, true); solid(s.x, s.minZ - 6, 3, 2.4); for (const dx of [-2.2, 2.2]) beam(new THREE.Vector3(s.x + dx * .4, 1.2, s.minZ - 4.8), new THREE.Vector3(s.x + dx, .3, 119), .08, dark);
    sign('SLIPWAY', s.x, 6.2, s.minZ - 7.4, 7, 1, '#2c4450').rotation.y = Math.PI; for (const dx of [-3, 3]) post(s.x + dx, s.minZ - 7.2, 6.6, steel, .12);
  }
  // The fabrication hall, open at both ends, with ship's sections under its crane; and the yard round it all: plates and
  // pipe spools by the shops, a gate on Pioneer Road's side, anchors and chain along the quay.
  {
    const F = block('fabrication-hall'), o = block('yard-office'), p = block('pipe-shop'), oc = centre(o), pc = centre(p);
    hall(F, 17, 18, safety, [112, 145], 'FABRICATION HALL');
    /** A section of a ship's side and double bottom, waiting to be lifted: a wall you can see round and a floor's edge. */
    const section = (x: number, z: number, side: 1 | -1) => { box(x, .8, z, 6, 1.2, 7, rust, scene, true); box(x + side * 2.8, 3.8, z, .4, 5, 7, rust, scene, true); for (const dz of [-3, -1, 1, 3]) { box(x + side * 2.3, 3.8, z + dz, .7, 5, .24, boot); box(x, 1.7, z + dz, 5.6, .6, .24, boot); } top(x, z, 6, 7, 1.4); solid(x + side * 2.8, z, .5, 7); };
    section(212, 126, -1); section(226, 134, 1); section(226, 107, 1); section(212, 153, -1); platePile(219, 118, 4, 2.4, 1); platePile(219, 142, 4, 2.4, 1); bottles(208, 137, 'z'); bottles(230, 121, 'z'); genset(230, 150.6, 'z'); genset(208, 104, 'z'); drums(219, 151, 4, 2); pallets(219, 104, 1.5, 0);
    wall(o, 12, pale); box(oc.x, 12.3, oc.z, 27, .6, 13, stone); for (const y of [2, 5.4, 8.8]) box(oc.x, y, o.maxZ + .1, 22, 1.7, .24, glass); box(oc.x, 3.6, o.maxZ + 1.5, 7, .3, 3, blue, scene, true); sign('SHIPYARD OFFICE', oc.x, 10.9, o.maxZ + .3, 14, 1, '#2c4450');
    wall(p, 8, works); pitched(p, 8, 2, 'x', sheet, .8); for (const dx of [-11, 0, 11]) { box(pc.x + dx, 2.6, p.maxZ + .1, 6, 5, .24, dx ? galv : dark); if (dx) for (let y = .6; y < 5; y += .55) box(pc.x + dx, y, p.maxZ + .26, 5.8, .08, .1, steel); box(pc.x + dx, 6.4, p.maxZ + .1, 5, 1.2, .24, glass); yield; } box(pc.x, 5.4, p.maxZ + 1.6, 33, .3, 3.2, blue, scene, true); sign('PIPE SHOP', pc.x, 7.4, p.maxZ + .4, 9, .9, '#3b555d');
    // The yard north of the dock: racks of plate, pipe and spools in rows with lanes between.
    for (const [x, z, a] of [[130, 66, 'x'], [200, 66, 'x'], [122, 80, 'z'], [208, 86, 'z']] as const) plateRack(x, z, a, 7);
    for (const [x, z, a] of [[146, 70, 'z'], [184, 70, 'z'], [134, 90, 'x'], [220, 88, 'x']] as const) pipeStack(x, z, a, 8, x > 165 ? rust : pipe);
    for (const [x, z] of [[150, 84], [180, 84], [176, 62], [154, 62]] as const) platePile(x, z, 4, 2.6, 1.1); for (const [x, z] of [[138, 78], [193, 78], [110, 88], [240, 92]] as const) reel(x, z, 'z');
    cargo(122, 96, 'z', 1, 2, 0, 6.1); cargo(196, 94.4, 'x', 1, 4, 0, 6.1); lorry(106, 76, 'x', 1, 'flat', 1); lorry(230, 82, 'x', -1, 'flat', 3); cargo(92, 84, 'z', 1, 0, 0, 6.1); forklift(114, 100, 'z', 1); forklift(214, 80.6, 'x', -1); skip(98, 100, 'x', 3); skip(244, 88, 'z', 2); pallets(100, 90, 1.5, 0); pallets(228, 92, 1.4, 1);
    // Between the slipway and the dock, and down the lane between the dock and the hall.
    cargo(125, 121, 'z', 2, 1); pallets(131, 132, 1.4, 1); barrier(127, 137.6, 'x'); platePile(126, 160, 3, 5, 1.1); genset(131.4, 168, 'z'); pipeStack(126, 188.6, 'x', 8); cargo(199.6, 122, 'z', 1, 5, 0, 6.1); drums(201, 134, 4, 1); pallets(198.4, 159, 1.5, 2); barrier(199, 168, 'x'); pallets(131, 113, 1.5, 0); drums(124, 106, 4, 3);
    // West of the slipway, by the basin.
    cargo(90, 112, 'z', 2, 3); plateRack(91, 134, 'z', 7); platePile(96, 148, 3, 5, 1.1); pipeStack(90, 160, 'z', 8, rust); reel(97, 172, 'x'); reel(94, 176, 'x'); pallets(98, 124, 1.5, 2); skip(88, 184, 'z', 0); genset(98, 134.4, 'z'); lorry(84, 150, 'z', 1, 'flat', 0);
    // East of the hall and along the quay: a propeller, anchors, chain and buoys.
    cargo(242, 110, 'z', 2, 0); plateRack(243, 130, 'z', 7); platePile(240, 146, 3, 5, 1.1); pipeStack(245, 160, 'z', 8); pallets(238, 120, 1.5, 0); genset(239, 158, 'z'); cargo(228, 172, 'x', 1, 1); skip(214, 178, 'x', 4); lorry(240, 184, 'x', 1, 'flat', 2); pallets(222, 185, 1.4, 1); barrier(208, 187, 'z');
    for (const x of [212, 217]) { box(x, 1.6, 167.6, .5, 3.2, .5, dark, scene, true); beam(new THREE.Vector3(x - 1.4, 1.2, 167.6), new THREE.Vector3(x, .3, 167.6), .3, dark); beam(new THREE.Vector3(x + 1.4, 1.2, 167.6), new THREE.Vector3(x, .3, 167.6), .3, dark); box(x, 2.8, 167.6, 1.8, .3, .3, dark); solid(x, 167.6, 3, .8); }
    for (const [x, z] of [[232, 190], [236, 190]] as const) { cylinder(x, .8, z, 1, 1.6, x > 233 ? hazard : safety); cylinder(x, 2.2, z, .2, 1.4, dark); low(x, z, 2, 2, 1.6); }
    fence(80, 54.4, 154, 54.4); fence(176, 54.4, 252, 54.4); fence(252, 54.4, 252, 194); gatehouse(156.6, 58.6, 'x', 8); sign('SHIPYARD GATE', 165, 5.6, 54.4, 13, 1.2, '#2c4450').rotation.y = Math.PI; for (const x of [158, 172]) post(x, 54.4, 6, steel, .16);
    for (const [x, z] of [[118, 58], [212, 57.4], [82, 104], [250, 100], [196, 189], [134, 189], [250, 176], [82, 172]] as const) lamp(x, z);
  }
  // The power line down the far side of the district's east edge.
  for (const [z, next] of [[-110, -20], [-20, 90], [90, 190]] as const) pylon(292, z, next); pylon(292, 190);

  // Bus stops with their backs to the plots: a stop is set back from the kerb of the road it serves.
  {
    const busStop = (x: number, z: number, away: 1 | -1, axis: Axis) => { const s = axis === 'x' ? 1 : 0; box(x, 1.2, z, s ? 8 : .3, 2.4, s ? .3 : 8, glass); solid(x, z, s ? 8 : .3, s ? .3 : 8); box(x - (s ? 0 : away * 1.1), 2.6, z - (s ? away * 1.1 : 0), s ? 8.6 : 2.6, .2, s ? 2.6 : 8.6, louver); box(x - (s ? 0 : away * .8), .65, z - (s ? away * .8 : 0), s ? 6 : .5, .1, s ? .5 : 6, wood); };
    const stop = (id: string, x: number, z: number, side: 1 | -1) => {
      const road = roadLines.find(r => r.id === id)!, line = road.line; let best = { d: Infinity, x, z, tx: 1, tz: 0 };
      for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best.d) best = { d, x: ax + dx * t, z: az + dz * t, tx: dx / l, tz: dz / l }; }
      const alongX = Math.abs(best.tx) > Math.abs(best.tz), reach = road.half + 1.4;
      if (alongX) busStop(Math.round(best.x), Math.round((best.z + side * reach) * 10) / 10, side, 'x'); else busStop(Math.round((best.x + side * reach) * 10) / 10, Math.round(best.z), side, 'z');
    };
    stop('pioneer-road', 124, 22, -1); stop('pioneer-road', 206, 26, -1); stop('tuas-avenue-12', 119, -128, -1); stop('tuas-avenue-12', 116, -30, 1); stop('tuas-south-boulevard', -184, -66, 1);
  }
  yield;

  // Trees: tall ones down the avenues behind their pavements, tallest along Tuas Avenue 12, coconut palms by the marina
  // and the seawall, and rain trees, yellow rain trees and tembusu over the lawns the plan left bare.
  {
    for (const id of ['marina-walk', 'seawall-walk', 'point-walk']) {
      const walk = TUAS_STREETS.find(s => s.id === id)!;
      along(planPath(walk, 1), 17, 6, (px, pz, nx, nz, _yaw, k) => { const away = shoreDistance(px + nx * 3, pz + nz * 3) > shoreDistance(px - nx * 3, pz - nz * 3) ? 1 : -1; palm(px + nx * (5 + k % 2 * 2) * away, pz + nz * (5 + k % 2 * 2) * away, 9 + k % 3, 'coconut'); });
      yield;
    }
    for (const street of roads) {
      const offset = street.width / 2 + streetPavement(street) + 2.6, avenue = street.id === 'tuas-avenue-12';
      along(planPath(street, 3), avenue ? 15 : 22, 11, (px, pz, nx, nz, _yaw, k) => { for (const side of avenue ? [1, -1] : [k % 2 ? 1 : -1]) shade(px + nx * offset * side, pz + nz * offset * side, (avenue ? 13 : 10) + k % 3, k % 7 === 3 ? 'yellow-rain-tree' : 'rain-tree'); });
      yield;
    }
    for (let gx = -250; gx < 256; gx += 15) for (let gz = -212; gz < 214; gz += 15) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 10, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 10;
      shade(tx, tz, 9 + Math.abs(gx + gz) % 5, (['rain-tree', 'tembusu', 'rain-tree', 'tembusu', 'yellow-rain-tree'] as const)[Math.floor((jitter - Math.floor(jitter)) * 5)], false, 8);
      yield;
    }
  }

  // Workers in the yards, and anglers standing at the seawall.
  const shirts = ['#e6e4d6', '#d8a02a', '#6d90a0', '#a05a38'].map(color => mat(color));
  const pedestrians = shirts.flatMap((shirt, index) => [walker(-140 + index * 20, -110, shirt, skin, dark), walker(53, -88, shirt, skin, dark)]);
  for (const [i, [x, z]] of ([[-235, 24], [-234.6, 62], [-231, 104]] as const).entries()) if (onLand(x, z, 1)) walker(x, z, shirts[i], skin, dark).rotation.y = -Math.PI / 2;
  const car = kit.car(mat('#c2a34a'), glass, mat('#d6d1c1'), dark);
  const stamps = stampRings(TUAS_STAMPS, orange);
  scene.userData.districtFeatures = ['plate-course-tank-shells', 'spiral-stair-wraps', 'walkable-bund', 'trayed-columns', 'pipe-racks', 'guyed-flare-mast', 'walk-in-dry-dock', 'hull-on-keel-blocks', 'slipway-hull-in-frame', 'fabrication-hall', 'rail-stacking-gantry', 'quay-cranes', 'container-ship-alongside', 'lattice-pylon-catenary', 'industrial-shed-facades', 'elevated-terminus', 'curved-viaduct', 'land-checkpoint', 'second-link-bridge', 'marina-and-lighthouse', 'seawall-road', 'workers-dormitory', 'terrace-workshops', 'bent-roads', 'curved-sea-shore'];
  scene.userData.referenceFeatures = ['tuas-link-2024-green-louver-concrete-elevation', 'tuas-avenue-12-2024-tall-roadside-tree-verge'];

  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('tuas', [TUAS_SPAWN, ...TUAS_STAMPS, ...arenaPoints('tuas')]);
  const fits = (x: number, z: number, r: number) => clearOfPassages('tuas', x, z, r) && onLand(x, z) && !keepClear.some(k => within(k, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r)
    && !(scene.userData.traversalObstacles ?? []).some((o: Rect) => within(o, x, z, 2));
  const species = ['rain-tree', 'tembusu', 'rain-tree'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 9 + t.species, species[t.species], true);
  });
  yield;
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }

  const plate = '#929c9c', bund = '#b3aea2', dockside = '#aaa79d', deckRed = '#8f5a48', platformColour = '#c9c4b6';
  const b = B.lot, w = B.wide, north = b.minZ + w / 2, south = b.maxZ - w / 2, west = b.minX + w / 2, east = b.maxX - w / 2, cz = B.cross + 1, cx = -147;
  const L = D.level, dockWest = D.x - D.half - D.side / 2, dockEast = D.x + D.half + D.side / 2, portal = D.portal, crane = 5;
  yield;
  const world = withVerticalPlaces(yield* kit.finishSteps({
    car, stamps,
    // A material some of whose boxes cast a shadow has all of them cast one, so that it is one draw and not two.
    beforeBatch() {
      const casting = new Set<string>(), plain = scene.children.filter((child): child is THREE.Mesh => child instanceof THREE.Mesh && !Array.isArray(child.material) && (child.geometry.type === 'BoxGeometry' || child.geometry.type === 'CylinderGeometry'));
      const key = (mesh: THREE.Mesh) => `${mesh.geometry.uuid}:${(mesh.material as THREE.Material).uuid}`;
      for (const mesh of plain) if (mesh.castShadow) casting.add(key(mesh));
      // The ground cover lays every low level piece flat on the ground, for paving's sake (ground-cover.ts). A bench, a
      // kerb round a pump or a lorry's underside has to stand, and a piece the least bit out of level is left alone.
      const size = new THREE.Box3(), order = new Map<string, number>();
      // Two materials' boxes standing on the same floor share the plane of their undersides, and the surface pass would
      // cut each into a shape of its own (surface-ownership): each material's go into the ground by a different hair.
      for (const mesh of plain) { const id = (mesh.material as THREE.Material).uuid, bottom = mesh.position.y - mesh.scale.y / 2; if (!order.has(id)) order.set(id, order.size + 1); if (Math.abs(bottom) < .001 && mesh.rotation.x === 0 && mesh.rotation.z === 0) { const sink = order.get(id)! * .002; mesh.scale.y += sink; mesh.position.y -= sink / 2; } }
      for (const mesh of plain) if (Math.abs(mesh.rotation.x) + Math.abs(mesh.rotation.z) < 1e-6) {
        size.setFromObject(mesh); if (size.max.y > .24 && size.max.y <= .61) mesh.rotation.z = 2e-4;
      }
      for (const mesh of plain) if (casting.has(key(mesh))) mesh.castShadow = true;
    },
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = 53; person.position.z = -88 + ((time * 1.1 + index * 9) % 4); person.rotation.y = Math.PI; }
        else { person.position.x = -140 + ((time * 1.2 + index * 23) % 74); person.position.z = -110.6; person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [
    {
      id: 'tank-farm-bund', name: 'Tank farm bund', note: 'The bund wall round and between the four tanks, broad enough to walk along, with steps up from outside and down to each tank, and a pipe bridge from its middle to the process plant. Authored, not surveyed.',
      floors: [
        ...([['bund-north', (west + east) / 2, north, b.maxX - b.minX, w], ['bund-south', (west + east) / 2, south, b.maxX - b.minX, w], ['bund-west', west, (north + south) / 2, w, b.maxZ - b.minZ - w * 2], ['bund-east', east, (north + south) / 2, w, b.maxZ - b.minZ - w * 2],
          ['bund-cross', (west + east) / 2, cz, b.maxX - b.minX - w * 2, w], ['bund-cross-north', cx, (north + cz) / 2, w, cz - north - w], ['bund-cross-south', cx, (south + cz) / 2, w, south - cz - w]] as const)
          .map(([id, x, z, width, depth]) => ({ id, x, z, y: B.level, width, depth, foundation: 'solid' as const, rails: false, color: bund })),
        { id: 'pipe-bridge', x: -98.5, z: cz, y: 6, width: 29, depth: 4, color: plate },
      ],
      connections: [
        { id: 'north-steps', from: { x: cx, y: 0, z: b.minZ - 3.8 }, to: { x: cx, y: B.level, z: b.minZ }, width: 2.6, stairs: true },
        { id: 'south-steps', from: { x: -137, y: 0, z: b.maxZ + 3.8 }, to: { x: -137, y: B.level, z: b.maxZ }, width: 2.6, stairs: true },
        { id: 'west-steps', from: { x: b.minX - 3.8, y: 0, z: cz }, to: { x: b.minX, y: B.level, z: cz }, width: 2.6, stairs: true },
        { id: 'east-steps', from: { x: b.maxX + 3.8, y: 0, z: 29 }, to: { x: b.maxX, y: B.level, z: 29 }, width: 2.6, stairs: true },
        ...[-152, -142].flatMap(x => [-1, 1].map(s => ({ id: `inner-${x < -147 ? 'west' : 'east'}-${s < 0 ? 'north' : 'south'}`, from: { x, y: 0, z: cz + s * (w / 2 + 3.8) }, to: { x, y: B.level, z: cz + s * w / 2 }, width: 2.6, stairs: true }))),
        { id: 'bridge-stair', from: { x: -123.3, y: B.level, z: cz }, to: { x: -113, y: 6, z: cz }, width: 2.6, stairs: true },
      ],
    },
    {
      id: 'process-working-levels', name: 'Process plant working levels', note: 'Working decks round the three columns, a second level over the north one, stairs from the yard on both sides and a pipe bridge from the tank farm. Authored; dimensions are not surveyed.',
      floors: [
        { id: 'working-north', x: -65, z: 13, y: 6, width: 38, depth: 10, color: plate }, { id: 'working-south', x: -65, z: 37, y: 6, width: 38, depth: 10, color: plate },
        { id: 'working-west', x: -81, z: 25, y: 6, width: 6, depth: 14, color: plate }, { id: 'working-east', x: -49, z: 25, y: 6, width: 6, depth: 14, color: plate },
        { id: 'upper-north', x: -57, z: 13, y: 12, width: 22, depth: 10, color: plate },
      ],
      connections: [
        { id: 'north-stair', from: { x: -49, y: 0, z: -6 }, to: { x: -49, y: 6, z: 8 }, width: 3, stairs: true },
        { id: 'south-stair', from: { x: -80, y: 0, z: 56 }, to: { x: -80, y: 6, z: 42 }, width: 3, stairs: true },
        { id: 'upper-stair', from: { x: -81.9, y: 6, z: 9.7 }, to: { x: -68, y: 12, z: 9.7 }, width: 2.6, stairs: true },
        { id: 'upper-east-stair', from: { x: -47.6, y: 6, z: 32 }, to: { x: -47.6, y: 12, z: 18 }, width: 2.6, stairs: true },
      ],
      fixtures: [{ x: -66, y: 6.8, z: 38, width: 5, height: 1.6, depth: 2, color: '#d8a02a', solid: true }, { x: -72, y: 6.7, z: 14.6, width: 2, height: 1.4, depth: 3, color: '#596d73', solid: true }, { x: -57, y: 12.8, z: 14, width: 4, height: 1.6, depth: 2, color: '#596d73', solid: true }, { x: -54, y: 6.6, z: 35, width: 1.6, height: 1.2, depth: 1.6, color: '#c4472e', solid: true }],
    },
    {
      id: 'tuas-link-levels', name: 'Tuas Link platforms and concourse', note: 'Two platforms on the viaduct and the concourse over them, with a stair up from the forecourt, one between the levels each side and one down to the expressway. Authored; the station\'s inside was not in the reviewed image.',
      floors: [
        { id: 'platform-west', x: -49.5, z: -118, y: link.platform, width: 5, depth: 60, color: platformColour, supports: false }, { id: 'platform-east', x: -36.5, z: -115.5, y: link.platform, width: 5, depth: 55, color: platformColour, supports: false },
        { id: 'stair-landing', x: -54.75, z: -115, y: link.platform, width: 5.5, depth: 6, color: platformColour }, { id: 'concourse', x: -43, z: -126, y: link.concourse, width: 18, depth: 28, color: platformColour, supports: false }, { id: 'concourse-landing', x: -54.75, z: -135, y: link.concourse, width: 5.5, depth: 6, color: platformColour },
      ],
      connections: [
        { id: 'forecourt-stair', from: { x: -55.5, y: 0, z: -86.2 }, to: { x: -55.5, y: link.platform, z: -112 }, width: 3.4, stairs: true },
        { id: 'concourse-stair', from: { x: -55.5, y: link.platform, z: -118 }, to: { x: -55.5, y: link.concourse, z: -132 }, width: 3.4, stairs: true },
        { id: 'east-platform-stair', from: { x: -37.4, y: link.platform, z: -98 }, to: { x: -37.4, y: link.concourse, z: -112 }, width: 3, stairs: true },
        { id: 'expressway-stair', from: { x: -36.5, y: 0, z: -168.7 }, to: { x: -36.5, y: link.platform, z: -143 }, width: 3, stairs: true },
      ],
      fixtures: [{ x: -43, y: link.concourse + .6, z: -128, width: 4, height: 1.2, depth: 1.4, color: '#1d593e', solid: true }, { x: -49.5, y: link.platform + .35, z: -100, width: 1, height: .7, depth: 4, color: '#1d593e', solid: true }, { x: -36.5, y: link.platform + .35, z: -128, width: 1, height: .7, depth: 4, color: '#1d593e', solid: true }],
    },
    {
      id: 'workshop-offices', name: 'Workshop offices', note: 'A foreman\'s office on a deck in a corner of each workshop hall. Authored.',
      floors: [{ id: 'machine-office', x: 12, z: -81.4, y: 4, width: 6.4, depth: 8, color: plate }, { id: 'steel-office', x: 96, z: -38.6, y: 4, width: 6.4, depth: 8, color: plate }],
      connections: [{ id: 'machine-stair', from: { x: 24.4, y: 0, z: -78.8 }, to: { x: 15.2, y: 4, z: -78.8 }, width: 2.6, stairs: true }, { id: 'steel-stair', from: { x: 83.6, y: 0, z: -41.2 }, to: { x: 92.8, y: 4, z: -41.2 }, width: 2.6, stairs: true }],
      fixtures: [{ x: 10.4, y: 4.5, z: -83, width: 1.4, height: 1, depth: 3, color: '#7b6148', solid: true }, { x: 97.6, y: 4.5, z: -37, width: 1.4, height: 1, depth: 3, color: '#7b6148', solid: true }],
    },
    {
      id: 'quay-crane-decks', name: 'Quay crane decks', note: 'A working deck across each quay crane\'s landward legs, up a stair from the apron and down one towards the quay\'s edge. Authored.',
      floors: Q.xs.map((x, i) => ({ id: `crane-deck-${i + 1}`, x, z: 163.8, y: crane, width: 15, depth: 3.2, color: plate })),
      connections: Q.xs.flatMap((x, i) => { const out = i === 0 ? -1 : 1; return [
        { id: `crane-stair-${i + 1}`, from: { x: x + out * 19.3, y: 0, z: 163.8 }, to: { x: x + out * 7.5, y: crane, z: 163.8 }, width: 2.6, stairs: true },
        { id: `crane-quay-stair-${i + 1}`, from: { x: x - out * 4, y: 0, z: 177.2 }, to: { x: x - out * 4, y: crane, z: 165.4 }, width: 2.6, stairs: true }]; }),
    },
    {
      id: 'dry-dock', name: 'Dry dock and the ship in it', note: 'The docksides over the dock\'s floor, joined across the gate and over the way through amidships, and the deck of the ship on the blocks, reached by a gangway from each side. Authored, not surveyed.',
      floors: [
        ...([[dockWest, 'west'], [dockEast, 'east']] as const).flatMap(([x, side]) => [
          { id: `dockside-${side}-north`, x, z: (D.minZ + portal.minZ) / 2, y: L, width: D.side, depth: portal.minZ - D.minZ, foundation: 'solid' as const, color: dockside },
          { id: `dockside-${side}-over`, x, z: (portal.minZ + portal.maxZ) / 2, y: L, width: D.side, depth: portal.maxZ - portal.minZ, color: dockside, supports: false },
          { id: `dockside-${side}-south`, x, z: (portal.maxZ + D.maxZ + D.gate) / 2, y: L, width: D.side, depth: D.maxZ + D.gate - portal.maxZ, foundation: 'solid' as const, color: dockside }]),
        { id: 'dock-gate', x: D.x, z: D.maxZ + D.gate / 2, y: L, width: D.half * 2, depth: D.gate, foundation: 'solid', color: dockside },
        { id: 'ship-deck', x: D.x, z: (H.minZ + H.maxZ) / 2, y: H.deck, width: H.half * 2, depth: H.maxZ - H.minZ, color: deckRed, supports: false },
      ],
      connections: [
        ...([[dockWest, 'west', -1], [dockEast, 'east', 1]] as const).flatMap(([x, side, s]) => [
          { id: `${side}-north-stair`, from: { x, y: 0, z: D.minZ - 10.4 }, to: { x, y: L, z: D.minZ }, width: 4, stairs: true },
          { id: `${side}-yard-stair`, from: { x: x + s * (D.side / 2 + 10.4), y: 0, z: 176 }, to: { x: x + s * D.side / 2, y: L, z: 176 }, width: 3.4, stairs: true },
          ...[102, 178].map((z, i) => ({ id: `${side}-dock-stair-${i ? 'south' : 'north'}`, from: { x: x - s * (D.side / 2 + 10.4), y: 0, z }, to: { x: x - s * D.side / 2, y: L, z }, width: 3, stairs: true }))]),
        { id: 'gangway-west', from: { x: D.x - D.half, y: L, z: 151 }, to: { x: D.x - H.half, y: H.deck, z: 151 }, width: 2.6 },
        { id: 'gangway-east', from: { x: D.x + D.half, y: L, z: 123 }, to: { x: D.x + H.half, y: H.deck, z: 123 }, width: 2.6 },
      ],
    },
  ]);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
