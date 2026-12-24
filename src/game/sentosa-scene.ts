import { takeAllSteps, type Steps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SENTOSA_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalPlaces, type VerticalPlace } from './vertical-places';
import { stageCanopy, stageFlood } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { slabPoint } from './yishun-layout';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { accelerateMeshRaycast } from './mesh-raycast';
import { batchRigidMeshes } from './rigid-batches';
import { RAIL_ROUTES, railState } from './rail-routes';
import { addRailTerminals } from './rail-stations';
import { buildBoardwalkConnection } from './boardwalk-connection';
import { captureRainReceivers } from './rain-receivers';
import { buildSentosaSea } from './sentosa-beach';
import { buildSentosaGround, fortSurface, padLevel, sentosaGroundHeight, sentosaSeaSteps, SENTOSA_BEACH, SENTOSA_LANES, SENTOSA_PAD_LEVELS } from './sentosa-ground';
import { insideImbiah, insideOutline, insideSentosaWater, lineDistance, offsetRing, ringDistance, seaDistance, sentosaStraitRows, villaLot,
  SENTOSA_AREAS, SENTOSA_BATTERY, SENTOSA_BEACH_HOTEL, SENTOSA_BEACH_HOTEL_POOL, SENTOSA_BLOCKS, SENTOSA_CLUBHOUSE, SENTOSA_COASTER, SENTOSA_FIELD, SENTOSA_FORT_FOOT, SENTOSA_GARDEN_HOTEL, SENTOSA_GLOBE,
  SENTOSA_HOTEL_POOL, SENTOSA_IMBIAH_FOOT, SENTOSA_ISLETS, SENTOSA_KERBED, SENTOSA_LAND, SENTOSA_LOOKOUT, SENTOSA_MARINA, SENTOSA_NORTH_SHORE, SENTOSA_OCEANARIUM, SENTOSA_PARK_GATE, SENTOSA_PARK_LAGOON, SENTOSA_PARK_STREET,
  SENTOSA_PLATFORM, SENTOSA_PLAZA_HOTEL, SENTOSA_PLAZA_SHOPS, SENTOSA_PONTOONS, SENTOSA_PONTOON_LEVEL, SENTOSA_SHORE_HOTELS, SENTOSA_SKYWALK, SENTOSA_SOUTH_SHORE, SENTOSA_STAGES, SENTOSA_STATIONS, SENTOSA_STATION_BRIDGE, SENTOSA_STRAIT, SENTOSA_STRAIT_BANK,
  SENTOSA_STREETS, SENTOSA_STREET_LAND, SENTOSA_TANK_TUNNEL, SENTOSA_TUNNEL, SENTOSA_VILLA, SENTOSA_VILLAS, SENTOSA_WEST_WOOD, type Rect, type Turned } from './sentosa-layout';
export { SENTOSA_KERBED, SENTOSA_MAP_ROADS } from './sentosa-layout';

// Just inside the boardwalk landing, looking down Gateway Avenue.
export const SENTOSA_SPAWN = { x: 104, z: -179, yaw: Math.PI };
export { SENTOSA_STAMPS } from '../data/region-stamps.ts';
export const SENTOSA_BOUNDS = { minX: -250, maxX: 250, minZ: -210, maxZ: 210,
  groundHeight: (x: number, z: number) => sentosaGroundHeight(x, z) + SENTOSA_KERBED.height(x, z) };

/**
 * An authored, compressed Sentosa, rebuilt in December 2026 from the `island` level plan (src/plans/sentosa-island.ts).
 * North is -z. The boardwalk from HarbourFront and Gateway Avenue come ashore between Resorts World's hotels, with the
 * globe plaza and the oceanarium to the west and the studio park to the south-east. Imbiah's wooded hill stands behind
 * them with the cable car station, the lookout and the luge; Fort Siloso is on its own hill at the north-west end; the
 * Sentosa Express runs over the strait and down to Beach Station beside the garden walk; Siloso, Palawan and Tanjong
 * beaches lie in three bays along the south, and Sentosa Cove's marina and villas are at the east end. The ground is
 * data in sentosa-layout.ts and its heights are in sentosa-ground.ts. Palawan's suspension bridge, its paired roofed
 * lookouts and the palm-lined sand are the reviewed features; everything else is drawn from general knowledge
 * (docs/SENTOSA.md).
 */
export function buildSentosaScene() { return takeAllSteps(buildSentosaSteps()); }
/** The district's building, able to stop between its sections (district-standby.ts). */
export function* buildSentosaSteps() {
  const kit = createSceneKit({ look: 'coast',
    background: '#cfe1e7', fogNear: 300, fogFar: 920,
    sun: { x: 110, y: 215, z: 150 }, shadow: { extent: 265, far: 690 },
    hemisphere: { sky: '#f6fcfd', ground: '#7c7a63', intensity: 1.9 },
  });
  const { scene, cylinder, solid, walker, stampRings, mat, geo } = kit;
  const gy = sentosaGroundHeight;
  yield;
  /** What is being built stands this far over the shore's level: a shelter's pad on the hill, a bar on the sand. */
  let lift = 0;
  const raised = (y: number, build: () => void) => { const before = lift; lift = y; try { build(); } finally { lift = before; } };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, parent: THREE.Object3D = scene, shadow = false) => kit.box(x, y + lift, z, w, h, d, material, parent, shadow);
  const round = (x: number, y: number, z: number, r: number, h: number, material: THREE.Material) => cylinder(x, y + lift, z, r, h, material);
  const sign = (text: string, x: number, y: number, z: number, w?: number, h?: number, color?: string, textColor?: string) => kit.sign(text, x, y + lift, z, w, h, color, textColor);
  const beam = (a: readonly [number, number, number], b: readonly [number, number, number], r: number, material: THREE.Material) => kit.beam(new THREE.Vector3(...a), new THREE.Vector3(...b), r, material);

  const white = mat('#ece9dc'), pale = mat('#e8e1d1'), stone = mat('#b7b5ab'), concrete = mat('#adaca2'), dark = mat('#36434a');
  const glass = mat('#72a0b2', .22, .32), steel = roundMetalBars(mat('#b2babd', .28, .58)), wood = mat('#7c6248'), plank = mat('#a07f58');
  const terra = mat('#b3684c'), gold = mat('#c59a34', .42, .55), leaf = mat('#44703d'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const teal = mat('#2f6b78'), thatch = mat('#b59a63'), rampart = mat('#8f8a78'), gun = mat('#3d4338', .5, .4), sky = mat('#8fc3d0'), pool = mat('#4fb2c4', .16, .1);
  const coral = mat('#c96a4a'), sun = mat('#d8b24a'), cream = mat('#e6dcc4');
  const cloth = [cream, coral, sky, sun];
  yield;
  /** Every generated window on the hotels is a hotel room. */
  const rooms = mat('#e8e1d1'); rooms.userData.nightRooms = 'hotel';
  const shopGlass = mat('#6a8f9c', .24, .3); shopGlass.userData.nightShopWindow = ['souvenirs', 'surfShop', 'cafe', 'toys'];
  const tank = mat('#2c86a6', .14, .1); tank.emissive = new THREE.Color('#1a6a8c'); tank.emissiveIntensity = .55;
  const straitWater = kit.water('#3f88a4'), lagoonWater = kit.water('#4f9aa0');

  // Ground. The island is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways a
  // kerb down, with kerbs, verges, footways and road paint. The hills and the sand are ground of their own
  // (sentosa-ground.ts); the island's sheet is left out under the hills and stops on the dry sand.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, SENTOSA_KERBED, {
    key: 'sentosa', land: SENTOSA_STREET_LAND, tarmac: mat('#575d5e', .9), water: insideSentosaWater,
    within: (x, z) => Math.abs(x) < 248 && Math.abs(z) < 208,
  });
  yield 'streets';
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const litter = layer('#77894f', 1), turf = layer('#8fb06c', 2), square = layer('#cbc4b3', 2), timber = layer('#a4855d', 3), lane = layer('#d6ccb2', 4), track = layer('#6c7070', 5), rubber = layer('#c07a55', 4);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  const centre = (r: Rect) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, d: r.maxZ - r.minZ });
  const hillHole = offsetRing(SENTOSA_IMBIAH_FOOT, -4), fortHole = offsetRing(SENTOSA_FORT_FOOT, -4);
  {
    const land = shapeOf(SENTOSA_LAND); land.holes.push(shapeOf(hillHole), shapeOf(fortHole), shapeOf(SENTOSA_PARK_LAGOON));
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#89a76a'));
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  yield 'land';
  const terrain = buildSentosaGround(); yield 'terrain';
  for (const mesh of [...terrain.hills, terrain.beach, terrain.quay]) scene.add(mesh);
  const sea = buildSentosaSea(kit); yield 'sea';
  scene.userData.navalWater = { minX: SENTOSA_BEACH.minX, maxX: SENTOSA_BEACH.maxX, minZ: Math.min(...SENTOSA_LANES.map(l => l.shore)), maxZ: SENTOSA_BEACH.maxZ };
  yield;
  // Past wading depth, in the landing craft's lanes and in the marina the sea stops a walker; so does the strait.
  for (const row of yield* sentosaSeaSteps()) kit.obstacles.push({ ...row, maxY: .2 });
  for (const row of sentosaStraitRows()) kit.obstacles.push({ ...row, maxY: .2 });
  yield;
  // The sea beyond the district's south edge, which boats cross and nobody walks.
  kit.obstacles.push({ minX: -300, maxX: 300, minZ: 212, maxZ: 350, maxY: .2 });

  // The strait: a bank that falls from the top of the shore to the water, a flat bed under it and the water itself, out
  // past the horizon to the north. With a bed of its own it is water over a basin the district carved (water-beds), so
  // none is generated for it. Studio park's lagoon is the same thing in a ring.
  const SHORE = SENTOSA_NORTH_SHORE.length;
  function basin(name: string, outline: readonly PlanPoint[], open: number | null, b: { run: number; surface: number; bed: number }, tones: readonly string[], water: THREE.Material) {
    const n = open ?? outline.length, positions: number[] = [], colors: number[] = [], indices: number[] = [], shades = tones.map(color => new THREE.Color(color));
    const ring = (inset: number) => offsetRing(outline, -inset), rings = [outline, ring(b.run - .6), ring(b.run + 2.4)], heights = [-.02, b.surface + .1, b.bed];
    for (let i = 0; i < n; i++) rings.forEach((line, k) => { positions.push(line[i][0], heights[k], line[i][1]); colors.push(shades[k].r, shades[k].g, shades[k].b); });
    for (let i = 0; i < (open === null ? n : n - 1); i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, c = (i + 1) % n * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
    const banks = geo(new THREE.BufferGeometry()); banks.setIndex(indices);
    banks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); banks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); banks.computeVertexNormals();
    const earth = mat('#ffffff', .96); earth.vertexColors = true; earth.side = THREE.DoubleSide;
    const slopes = new THREE.Mesh(banks, earth); slopes.name = `sentosa-${name}-banks`; slopes.receiveShadow = true; scene.add(slopes);
    // An open water's far edge stays where it is: only its shore is set in.
    const sheet = (inset: number, y: number) => geo(new THREE.ShapeGeometry(shapeOf([...ring(inset).slice(0, n), ...outline.slice(n)])).rotateX(-Math.PI / 2).translate(0, y, 0));
    const floor = new THREE.Mesh(sheet(b.run + 2, b.bed - .02), mat(tones[2], .96)); floor.name = `sentosa-${name}-bed`; scene.add(floor);
    const top = new THREE.Mesh(sheet(b.run - 1.2, b.surface), water); top.name = `sentosa-${name}-water`; top.receiveShadow = true; top.userData.rainContact = 'water'; scene.add(top);
  }
  basin('strait', SENTOSA_STRAIT, SHORE, SENTOSA_STRAIT_BANK, ['#86a25c', '#8f8a72', '#6f7462'], straitWater);
  basin('lagoon', SENTOSA_PARK_LAGOON, null, { run: 1.6, surface: -.5, bed: -1.6 }, ['#b7b5ab', '#a19f94', '#7c8f86'], lagoonWater);
  { const r = boundsOf(SENTOSA_PARK_LAGOON); for (let z = Math.floor(r.minZ); z < r.maxZ; z += 2) { let from = Infinity, to = -Infinity; for (let x = r.minX; x <= r.maxX; x += .5) if (insideOutline(SENTOSA_PARK_LAGOON, x, z + 1)) { from = Math.min(from, x); to = Math.max(to, x); } if (to > from) kit.obstacles.push({ minX: from, maxX: to, minZ: z, maxZ: z + 2, maxY: .2 }); } }

  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number, holes: readonly (readonly PlanPoint[])[] = []) {
    const shape = shapeOf(outline); shape.holes.push(...holes.map(shapeOf));
    const part = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  const roads = SENTOSA_STREETS.filter(street => street.kind === 'road');
  const walks = SENTOSA_STREETS.filter(street => street.kind === 'walk');
  yield;
  /** A walk that climbs is laid on the ground it climbs; one on the level shore is a flat patch like the squares. */
  const climbs = (id: string) => planPath(SENTOSA_STREETS.find(s => s.id === id)!, 4).some(([x, z]) => gy(x, z) > .02);
  const TARMAC = ['imbiah-road', 'luge-track', 'fort-drive'], EARTH = ['nature-trail', 'dragon-trail', 'beach-trail', 'luge-trail', 'fort-sea-path', 'siloso-point-walk', 'fort-lower-walk'], BOARDS = ['waterfront-walk', 'east-waterfront-walk', 'siloso-promenade', 'palawan-promenade', 'marina-quay'];
  const earthPath = layer('#b39f7a', 4);
  const surfaceOf = (id: string) => TARMAC.includes(id) ? track : EARTH.includes(id) ? earthPath : BOARDS.includes(id) ? timber : lane;
  flat(SENTOSA_WEST_WOOD, litter, .001);
  flat(rectOutline(SENTOSA_FIELD), turf, 0);
  for (const area of SENTOSA_AREAS) flat(planOutline(area), square, .004, area.id === 'park-lagoon-walk' ? [SENTOSA_PARK_LAGOON] : []);
  for (const [i, h] of SENTOSA_VILLAS.entries()) { const H = SENTOSA_VILLA, side = i % 2 ? 1 : -1; flat(([[side * 2.6 - 2.3, H.deep / 2], [side * 2.6 + 2.3, H.deep / 2], [side * 2.6 + 2.3, H.deep / 2 + H.garden + 3.6], [side * 2.6 - 2.3, H.deep / 2 + H.garden + 3.6]] as const).map(([u, v]) => slabPoint(h, u, v)), square, .006); }
  yield;
  // The hotels' drives, from Resort Drive and Artillery Avenue up to their porches, and the children's play court.
  for (const r of [{ minX: 151, maxX: 161, minZ: -158, maxZ: -124 }, { minX: 214, maxX: 224, minZ: -162, maxZ: -114 }, { minX: -110, maxX: -100, minZ: -134, maxZ: -112 }]) flat(rectOutline(r), track, .016);
  flat(rectOutline({ minX: -66, maxX: -52, minZ: 122, maxZ: 134 }), rubber, .014);
  for (const street of walks) if (!climbs(street.id)) flat(planRibbon(planPath(street), street.width), surfaceOf(street.id), .012);
  for (const [i, [material, parts]] of [...pieces].entries()) {
    const mesh = new THREE.Mesh(geo(yield* streets.offRoadSteps(`layer-${i}`, mergeGeometries(parts, false)!)), material);
    mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
    ownRaycasts.push(lazyRaycast(mesh));
    yield 'paving';
  }
  yield;
  // Paving on ground that is not level: the walks that climb, the clearings on the hills' tops and the level places on
  // their slopes. Each is a strip or a patch sampled every seventy centimetres and laid a hand's width over the ground.
  {
    const at: number[] = [], tint: number[] = [], faces: number[] = [];
    const lay = (x: number, z: number) => { const h = gy(x, z); return h + .014 + Math.min(.07, Math.max(0, h) * .5); };
    const strip = function* (line: readonly PlanPoint[], width: number, color: string, extra = 0, under: (x: number, z: number) => boolean = () => false): Steps {
      const c = new THREE.Color(color), across = Math.max(4, Math.ceil(width / .7)), hidden = (v: number) => under(at[v * 3], at[v * 3 + 2]);
      for (let s = 1; s < line.length; s++) {
        if (s % 4 === 0) yield 'strip';
        const a = line[s - 1], b = line[s], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, count = Math.max(1, Math.ceil(length / .7)), nx = -(b[1] - a[1]) / length, nz = (b[0] - a[0]) / length, first = at.length / 3, before = s > 1 ? .5 : 0, after = s < line.length - 1 ? .5 : 0;
        for (let n = 0; n <= count; n++) for (let k = 0; k <= across; k++) {
          const run = -before + (length + before + after) * n / count, side = (k / across - .5) * width, x = a[0] + (b[0] - a[0]) * run / length + nx * side, z = a[1] + (b[1] - a[1]) * run / length + nz * side;
          at.push(x, lay(x, z) + extra, z); tint.push(c.r, c.g, c.b);
        }
        for (let n = 0; n < count; n++) for (let k = 0; k < across; k++) { const v = first + n * (across + 1) + k; if (![v, v + 1, v + across + 1, v + across + 2].every(hidden)) faces.push(v, v + 1, v + across + 1, v + 1, v + across + 2, v + across + 1); }
      }
    };
    /** A round level place, paved from its middle out. */
    const disc = (x: number, z: number, r: number, color: string, extra: number) => {
      const c = new THREE.Color(color), first = at.length / 3, rings = Math.ceil(r / .8), n = 32;
      at.push(x, lay(x, z) + extra, z); tint.push(c.r, c.g, c.b);
      for (let j = 1; j <= rings; j++) for (let i = 0; i < n; i++) { const px = x + Math.cos(i / n * Math.PI * 2) * r * j / rings, pz = z + Math.sin(i / n * Math.PI * 2) * r * j / rings; at.push(px, lay(px, pz) + extra, pz); tint.push(c.r, c.g, c.b); }
      for (let i = 0; i < n; i++) faces.push(first, first + 1 + (i + 1) % n, first + 1 + i);
      for (let j = 1; j < rings; j++) for (let i = 0; i < n; i++) { const a = first + 1 + (j - 1) * n + i, b = first + 1 + (j - 1) * n + (i + 1) % n; faces.push(a, b, a + n, b, b + n, a + n); }
    };
    const colourOf = (id: string) => `#${(surfaceOf(id) as THREE.MeshStandardMaterial).color.getHexString()}`;
    // A trail is left out where a tarmac road covers it, so that no sliver of it shows through on the slope, and the
    // tunnel's floor is drawn only as wide as the tunnel.
    const covers = TARMAC.map(id => ({ line: planPath(walks.find(s => s.id === id)!, 8), half: walks.find(s => s.id === id)!.width / 2 - .3 }));
    const underRoad = (x: number, z: number) => covers.some(c => lineDistance(c.line, x, z) < c.half);
    for (const street of walks) if (climbs(street.id)) yield* strip(planPath(street, 8).filter(([x, z]) => Math.abs(x) < 262 && Math.abs(z) < 216), street.width, colourOf(street.id), TARMAC.includes(street.id) ? .022 : EARTH.includes(street.id) ? 0 : .011, TARMAC.includes(street.id) ? undefined : underRoad);
    disc(SENTOSA_LOOKOUT.x, SENTOSA_LOOKOUT.z, SENTOSA_LOOKOUT.clearing - 1, '#cbc4b3', .035);
    for (const pad of SENTOSA_PAD_LEVELS) disc(pad.x, pad.z, pad.r - .5, pad.hill === 'fort' ? '#b0a992' : '#cbc4b3', .035);
    // The upper battery's floor, either side of the tunnel's roof.
    for (const side of [-1, 1]) yield* strip([[SENTOSA_BATTERY.x - 13, SENTOSA_BATTERY.z + side * 7.75], [SENTOSA_BATTERY.x + 13, SENTOSA_BATTERY.z + side * 7.75]], 9.4, '#b0a992', .03);
    const drawn = geo(new THREE.BufferGeometry()); drawn.setIndex(faces);
    drawn.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); drawn.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); drawn.computeVertexNormals();
    const laid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }); ownMaterials.push(laid);
    const paths = new THREE.Mesh(drawn, laid); paths.name = 'Sentosa trails'; paths.receiveShadow = true; paths.userData.groundSurface = paths.userData.groundPaving = true; scene.add(paths);
    ownRaycasts.push(accelerateMeshRaycast(paths));
  }
  yield;
  /** A box turned on the spot. */
  const turned = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, material: THREE.Material, shadow = false) => { const mesh = box(x, y, z, w, h, d, material, scene, shadow); mesh.rotation.y = yaw; return mesh; };
  yield;
  /** A convex outline that stops a walker, up to `maxY` over where it stands when that is given. */
  const footprint = (corners: readonly PlanPoint[], maxY?: number) => {
    const points = corners.map(([x, z]) => ({ x, z }));
    kit.obstacles.push({ minX: Math.min(...points.map(q => q.x)), maxX: Math.max(...points.map(q => q.x)), minZ: Math.min(...points.map(q => q.z)), maxZ: Math.max(...points.map(q => q.z)), footprint: points, ...(maxY === undefined ? {} : { minY: lift, maxY: lift + maxY }) });
  };
  yield;
  /** A turned box that stops a walker: `maxY` makes it low cover. */
  const turnedSolid = (x: number, z: number, w: number, d: number, yaw: number, maxY?: number) => footprint(([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as const).map(([u, v]) => [x + Math.cos(-yaw) * u - Math.sin(-yaw) * v, z + Math.sin(-yaw) * u + Math.cos(-yaw) * v] as const), maxY);
  yield;
  /** Something low to crouch behind or jump onto: `h` metres tall, and a shot goes over it. */
  const low = (x: number, z: number, w: number, d: number, h: number, base = 0) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: lift + base, maxY: lift + base + h, supportsTop: true });
  yield;
  /** Upper floors and roofs over open ground: they stop a flight and a climb, not a walk. */
  const overhead = (r: Rect, minY: number, maxY: number) => (scene.userData.traversalObstacles ??= []).push({ ...r, minY: minY + lift, maxY: maxY + lift });
  yield;
  /** A wall or a block by its rectangle, standing on the ground. */
  const wall = (r: Rect, h: number, material: THREE.Material, shadow = true) => { const c = centre(r); box(c.x, h / 2, c.z, c.w, h, c.d, material, scene, shadow); solid(c.x, c.z, c.w, c.d); };
  yield;
  /** A post that holds a roof up and stops a round. */
  const post = (x: number, z: number, h: number, material: THREE.Material = concrete, r = .3) => { round(x, h / 2, z, r, h, material); solid(x, z, r * 2 + .1, r * 2 + .1); };
  yield;
  /** A planter: a concrete trough with a clipped hedge in it, waist high. */
  const planter = (x: number, z: number, w: number, d: number, h = 1.1) => { box(x, (h - .5) / 2, z, w, h - .5, d, concrete); box(x, h - .25, z, w - .3, .5, d - .3, leaf); low(x, z, w, d, h); };
  yield;
  /** A bench of timber slats, knee high. */
  const bench = (x: number, z: number, axis: 'x' | 'z' = 'x') => { const [w, d] = axis === 'x' ? [3, .7] : [.7, 3]; box(x, .25, z, w, .5, d, wood); low(x, z, w, d, .5); };
  yield;
  /** A rack of bicycles: hoops with a few frames leaning in them, hip high. */
  const rack = (x: number, z: number, axis: 'x' | 'z' = 'x') => {
    for (let i = -2; i <= 2; i++) { const [px, pz] = axis === 'x' ? [x + i * .9, z] : [x, z + i * .9]; box(px, .45, pz, axis === 'x' ? .08 : 1.5, .9, axis === 'x' ? 1.5 : .08, steel); if (i % 2) box(px + (axis === 'x' ? .2 : 0), .55, pz + (axis === 'x' ? 0 : .2), axis === 'x' ? .12 : 1.6, .6, axis === 'x' ? 1.6 : .12, i > 0 ? coral : teal); }
    low(x, z, axis === 'x' ? 4.4 : 1.6, axis === 'x' ? 1.6 : 4.4, 1);
  };
  yield;
  /** A small building you cannot enter: a kiosk, a booth. It stops nothing above its roof. */
  const hut = (x: number, z: number, w: number, d: number, h: number, wallMat: THREE.Material, roof: THREE.Material) => { box(x, h / 2, z, w, h, d, wallMat, scene, true); box(x, h + .15, z, w + .8, .3, d + .8, roof); low(x, z, w, d, h + .3); };
  yield;
  /** A lamp on a tall post. */
  const lamp = (x: number, z: number) => { round(x, 3.2, z, .16, 6.4, dark); box(x, 6.2, z, .8, .3, .8, pale); solid(x, z, .5, .5); };
  yield;
  /** A round table with its stools, as outside a coffee shop or in a hawker centre: waist high. */
  const table = (x: number, z: number, top: THREE.Material = stone) => { round(x, .4, z, .8, .8, top); low(x, z, 1.7, 1.7, .8); };
  yield;
  /** A vehicle standing still: a car, a van, a lorry. */
  const vehicle = (x: number, z: number, w: number, d: number, h: number, body: THREE.Material) => { box(x, h / 2 + .3, z, w, h, d, body, scene, true); box(x, h * .62 + .3, z, w + .08, h * .3, d + .08, dark); box(x, .25, z, w - .2, .5, d * .8, dark); solid(x, z, w, d); };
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
    pitched(r, h, Math.min(c.w, c.d) * .28, ridge, roofMat, 1); overhead(r, h, h + Math.min(c.w, c.d) * .28 + .6);
    if (ridge === 'x') bench(c.x, c.z); else bench(c.x, c.z, 'z');
  };
  yield;
  /** A board on two posts: a trail's map, a park's sign. Chest high and a metre and a half wide. */
  const board = (x: number, z: number, axis: 'x' | 'z', text?: string) => {
    const [w, d] = axis === 'x' ? [2.4, .2] : [.2, 2.4];
    for (const s of [-1, 1]) box(x + (axis === 'x' ? s * 1.1 : 0), .9, z + (axis === 'z' ? s * 1.1 : 0), .16, 1.8, .16, wood);
    box(x, 1.5, z, w, 1, d, wood); low(x, z, w + .1, d + .1, 2);
    if (!text) { box(x + (axis === 'z' ? .12 : 0), 1.5, z + (axis === 'x' ? .12 : 0), axis === 'x' ? 2.1 : .06, .7, axis === 'x' ? .06 : 2.1, teal); return; }
    const panel = sign(text, x + (axis === 'z' ? .12 : 0), 1.5, z + (axis === 'x' ? .12 : 0), 2.2, .8, '#2f5140'); if (axis === 'z') panel.rotation.y = Math.PI / 2;
  };
  yield;
  /** Something built in a road's own frame (sentosa-layout.ts): `u` runs along its front, `v` out towards the road. */
  const frame = (t: Turned) => {
    const yaw = -t.turn * Math.PI / 180;
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(t, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const stand = (u0: number, u1: number, v0: number, v1: number, maxY?: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(t, u, v)), maxY);
    /** A pitched roof with its ridge along the front: two planes over `long` by `deep`, their eaves at `eaves`. */
    const roof = (long: number, deep: number, eaves: number, rise: number, material: THREE.Material, v0 = 0, over = .7) => {
      const half = deep / 2 + over, slope = Math.atan2(rise, half), run = Math.hypot(half, rise);
      for (const side of [-1, 1]) { const plane = put(0, eaves + rise / 2, v0 + side * half / 2, long + over * 2, .35, run, material, true); plane.rotation.order = 'YXZ'; plane.rotation.x = side * slope; }
      put(0, eaves + rise + .2, v0, long + over * 2, .5, 1.2, material);
    };
    const bounds = (u0: number, u1: number, v0: number, v1: number): Rect => boundsOf([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(t, u, v)));
    return { put, stand, roof, bounds, at: (u: number, v: number) => slabPoint(t, u, v), yaw };
  };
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
  const roadLines = roads.map(street => ({ id: street.id, half: street.width / 2 + streetPavement(street), line: planPath(street, 4) }));
  yield;
  /** How far a point is from the nearest carriageway's pavement: negative on a road or its pavement. */
  const kerbDistance = (x: number, z: number) => Math.min(...roadLines.map(({ half, line }) => lineDistance(line, x, z) - half));
  function boundsOf(outline: readonly PlanPoint[]): Rect { return { minX: Math.min(...outline.map(p => p[0])), maxX: Math.max(...outline.map(p => p[0])), minZ: Math.min(...outline.map(p => p[1])), maxZ: Math.max(...outline.map(p => p[1])) }; }
  yield;
  // Hardpoint rings and the strips of ground where the arenas' teams start (district-team-arenas.ts).
  const CLEAR_FOR_MATCHES: readonly Rect[] = [around(-9, 139, 7), around(4, 117, 5.5), around(-158.5, -117, 7), around(-160, -128, 5), around(-160, -105, 5)];
  yield;
  /** Ground a tree must keep off: the paved squares, the lawns, the villas, the gateways and where a player arrives. */
  const keepClear: readonly Rect[] = [...SENTOSA_AREAS.map(area => boundsOf(area.outline)).filter(r => r.minX < 185 || r.minZ < 60), SENTOSA_FIELD, ...SENTOSA_VILLAS.map(h => boundsOf(villaLot(h))), ...SENTOSA_BLOCKS.map(b => b.lot),
    around(SENTOSA_SPAWN.x, SENTOSA_SPAWN.z, 6), ...CLEAR_FOR_MATCHES, { minX: 98, maxX: 118, minZ: -210, maxZ: -160 }, around(SENTOSA_LOOKOUT.x, SENTOSA_LOOKOUT.z, SENTOSA_LOOKOUT.clearing), around(SENTOSA_BATTERY.x, SENTOSA_BATTERY.z, SENTOSA_BATTERY.clearing),
    ...SENTOSA_PAD_LEVELS.map(p => around(p.x, p.z, p.r + 1)), { minX: 39, maxX: 57, minZ: -210, maxZ: 102 }, { minX: 0, maxX: 46, minZ: -22, maxZ: -16 }, { minX: -200, maxX: -194, minZ: -108, maxZ: -26 },
    { minX: -240, maxX: -168, minZ: SENTOSA_TUNNEL.z - 5, maxZ: SENTOSA_TUNNEL.z + 5 }];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS.sentosa.flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const treeSpots: PlanPoint[] = [];
  const walkLines = walks.map(street => ({ id: street.id, half: street.width / 2, line: planPath(street, 3) }));
  const offWalks = (x: number, z: number, r: number, own?: string) => !walkLines.some(({ id, half, line }) => id !== own && lineDistance(line, x, z) < (own ? half + 1.6 : r));
  yield;
  /** Dry land, off the strait's bank and above the reach of the sea. */
  const onLand = (x: number, z: number) => Math.abs(x) < 247 && Math.abs(z) < 206 && !insideSentosaWater(x, z) && ringDistance(SENTOSA_PARK_LAGOON, x, z) > 2.6 && lineDistance(SENTOSA_NORTH_SHORE, x, z) > 2.6 && (z < 80 || seaDistance(x, z) < -3);
  yield;
  /** Open sky kept over the golf lawn, the lawn west of the garden hotel and the one behind Palawan's court: nothing
   * tall stands there, so that a parachute has a clear column down (paratrooper-districts.test.ts) and a helicopter can
   * be parked and lift off (range-field.ts). */
  const OPEN_SKY = [{ x: 127, z: 46, r: 30 }, { x: 64, z: 28, r: 9 }, { x: -142, z: -152, r: 13 }, { x: 66, z: 132, r: 11 }] as const;
  yield;
  /** Whether something may stand here: on land, off every road, walk, stamp, anchor and arrival, and clear of what is built. */
  const free = (x: number, z: number, room = 1.5, walk = 3.2, own?: string) => onLand(x, z) && kerbDistance(x, z) > 1.5 && !OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r)
    && !keepClear.some(r => within(r, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room)
    && !SENTOSA_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) && !nearAnchor(x, z) && offWalks(x, z, walk, own);
  type Tree = 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelutong-young' | 'jelawai-jaha';
  yield;
  /** A tree of the island's own species, rooted at the ground's own height, with a trunk that stops a bullet and a
   * view. Refused where it would stand on a road, a walk, a bank, against a building, on a stamp or within reach of
   * another tree. */
  const shade = (x: number, z: number, height: number, species: Tree = 'rain-tree', force = false, apart = 9) => {
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if (OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 8)) return false;
    if (!force && (!free(x, z, 2.5) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < apart))) return false;
    kit.plant(species, x, z, height, gy(x, z)); solid(x, z, .9, .9); treeSpots.push([x, z]); return true;
  };
  yield;
  /** A palm: its trunk stops a round. `force` stands it in a planter or on a court. */
  const palm = (x: number, z: number, height: number, species: 'royal' | 'sealing-wax' | 'footstool' | 'cycad' | 'tree-fern' | 'coconut' | 'nibong' = 'coconut', force = false, apart = 5) => {
    if (!force && (!free(x, z, 1.6, 2.4) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < apart))) return false;
    kit.palm(species, x, z, height, gy(x, z)); solid(x, z, .6, .6); treeSpots.push([x, z]); return true;
  };
  yield;
  /** A rail on posts along a line, at the ground's own height, left out where `open` says. */
  const railing = (line: readonly PlanPoint[], closed: boolean, open: (x: number, z: number) => boolean = () => false, material: THREE.Material = wood) => {
    const n = line.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [ax, az] = line[i], [bx, bz] = line[(i + 1) % n], mx = (ax + bx) / 2, mz = (az + bz) / 2, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      if (length < .2 || open(mx, mz)) continue;
      raised(gy(mx, mz), () => { turned(mx, 1.05, mz, length + .15, .12, .12, yaw, material); turned(mx, .6, mz, length + .15, .1, .1, yaw, material); box(ax, .58, az, .18, 1.16, .18, material); turnedSolid(mx, mz, length + .2, .3, yaw, 1.15); });
    }
  };
  yield;
  /** Round-topped roofs of thatch or canvas: a cone on `n` sides. */
  const cones = new Map<string, THREE.ConeGeometry>();
  const cone = (x: number, y: number, z: number, r: number, h: number, material: THREE.Material, n = 10, yaw = 0) => {
    const key = `${r}:${h}:${n}`; if (!cones.has(key)) cones.set(key, geo(new THREE.ConeGeometry(r, h, n)));
    const mesh = new THREE.Mesh(cones.get(key)!, material); mesh.position.set(x, y + lift, z); mesh.rotation.y = yaw; mesh.castShadow = true; scene.add(mesh); return mesh;
  };
  const S = SENTOSA_LOOKOUT, B = SENTOSA_BATTERY, T = SENTOSA_TUNNEL;

  // Things that stand on the beaches and beside the pools.
  /** A beach umbrella over a low table, or over two deckchairs when `chairs` is set. */
  const umbrella = (x: number, z: number, n: number, chairs = false) => raised(gy(x, z), () => {
    round(x, 1.25, z, .06, 2.5, white); cone(x, 2.75, z, 1.7, .7, cloth[n % 4], 8); solid(x, z, .2, .2);
    if (!chairs) { round(x, .36, z, .5, .72, wood); low(x, z, 1.1, 1.1, .75); return; }
    for (const dx of [-1.3, 1.3]) { box(x + dx, .34, z + .2, .8, .14, 1.9, cloth[(n + 1) % 4]); const back = box(x + dx, .62, z - .85, .8, .1, .9, cloth[(n + 1) % 4]); back.rotation.x = -.7; box(x + dx, .16, z + .2, .6, .32, 1.5, wood); low(x + dx, z, .9, 2.2, .7); }
  });
  yield;
  /** A lounger beside a pool. */
  const lounger = (x: number, z: number, n: number, axis: 'x' | 'z' = 'z') => { const [w, d] = axis === 'z' ? [.8, 2] : [2, .8]; box(x, .3, z, w, .16, d, cloth[n % 4]); box(x, .14, z, w - .2, .28, d - .3, white); low(x, z, w, d, .45); };
  yield;
  /** A beach bar: a thatched hall on posts, open all round, with a counter down its middle, shelves of bottles behind
   * it, a row of stools, a board with the day's drinks and tables under umbrellas on both sides. */
  const beachBar = (x: number, z: number, w: number, name: string, n: number) => raised(gy(x, z), () => {
    const d = 7, r: Rect = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
    box(x, .1, z, w + 1, .2, d + 1, plank); for (const px of [r.minX + .3, x, r.maxX - .3]) for (const pz of [r.minZ + .3, r.maxZ - .3]) post(px, pz, 3.1, wood, .16);
    pitched(r, 3.2, 2, 'x', thatch, 1.1); overhead(r, 3, 5.4);
    box(x, .65, z + .6, w - 3.4, 1.1, .8, wood); box(x, 1.24, z + .6, w - 3, .12, 1.1, plank); low(x, z + .6, w - 3, 1.1, 1.3);
    box(x, 1.2, z - 1.7, w - 4.4, 2, .5, wood, scene, true); low(x, z - 1.7, w - 4.4, .5, 2.2); for (let i = 0; i < 5; i++) box(x - (w - 6) / 2 + i * (w - 6) / 4, 1.5, z - 1.4, .7, .5, .2, cloth[i % 4]);
    for (let u = -(w - 4) / 2; u <= (w - 4) / 2; u += 1.4) { round(x + u, .42, z + 1.8, .22, .84, coral); low(x + u, z + 1.8, .45, .45, .85); }
    sign(name, x, 3.3, z + d / 2 + .9, w - 3, .8, ['#2f6b78', '#a8492e', '#5b6b2f', '#7a4318'][n % 4]);
    for (const [dx, dz] of [[-w / 2 - 2.6, 1.4], [w / 2 + 2.6, -1]] as const) if (gy(x + dx, z + dz) - lift < .1) umbrella(x + dx, z + dz, n + (dx < 0 ? 0 : 1));
  });
  yield;
  /** A lifeguard's lookout: a hut on legs with a ladder, a flag and a ring buoy. */
  const lifeguard = (x: number, z: number) => raised(gy(x, z), () => {
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) box(x + dx, 1.1, z + dz, .2, 2.2, .2, white);
    box(x, 2.25, z, 3, .2, 3, plank); box(x, 3.1, z - .3, 2.4, 1.5, 2, coral, scene, true); box(x, 3.3, z + .75, 1.8, .8, .12, dark); box(x, 4, z, 3.2, .18, 3.2, white, scene, true);
    const ladder = box(x, 1.1, z - 1.9, .9, 2.6, .12, wood); ladder.rotation.x = -.42; round(x + 1.7, 3, z + 1.4, .05, 6, white); box(x + 2.2, 5.6, z + 1.4, 1, .6, .06, sun); box(x - 1.32, 3, z, .12, .7, .7, orange);
    low(x, z, 2.6, 2.6, 4.1);
  });
  yield;
  /** A beach volleyball court: two posts and a net. The sand slopes too much for straight lines. */
  const volleyball = (x: number, z: number, axis: 'x' | 'z' = 'x') => raised(gy(x, z), () => {
    for (const s of [-1, 1]) { const [px, pz] = axis === 'x' ? [x, z + s * 4.2] : [x + s * 4.2, z]; round(px, 1.25, pz, .08, 2.5, steel); solid(px, pz, .3, .3); }
    const [w, d] = axis === 'x' ? [.05, 8.4] : [8.4, .05]; for (const y of [2.35, 2.05, 1.75, 1.5]) box(x, y, z, w, .05, d, y > 2.3 ? white : dark);
  });
  yield;
  /** An outdoor shower: a post with two heads on a slab, and a foot tap. */
  const shower = (x: number, z: number) => raised(gy(x, z), () => { box(x, .06, z, 2.2, .12, 2.2, concrete); box(x, 1.2, z, .3, 2.4, .3, teal); box(x, 2.3, z, 1.4, .1, .1, steel); solid(x, z, .4, .4); });
  yield;
  /** A stop for the beach tram: a small thatched shelter with a bench and a board, its back to the road's far side. */
  const tramStop = (x: number, z: number) => { const r = { minX: x - 3, maxX: x + 3, minZ: z - 1.3, maxZ: z + 1.3 }; for (const dx of [-2.6, 2.6]) post(x + dx, z + 1, 2.6, wood, .14); pitched(r, 2.7, 1, 'x', thatch, .5); overhead(r, 2.6, 4); box(x, .45, z + .7, 4, .12, .6, plank); low(x, z + .7, 4, .6, .5); box(x + 3.6, 1.4, z - .6, .5, 2.8, .12, teal); solid(x + 3.6, z - .6, .5, .2); };
  yield;
  /** A market stall: a counter under a striped awning. */
  const stall = (x: number, z: number, n: number, axis: 'x' | 'z' = 'x') => { const [w, d] = axis === 'x' ? [3.6, 2.2] : [2.2, 3.6]; box(x, .55, z, w, 1.1, d, n % 2 ? pale : wood); for (let i = 0; i < 4; i++) box(x + (axis === 'x' ? (i - 1.5) * .8 : 0), 1.25, z + (axis === 'z' ? (i - 1.5) * .8 : 0), .5, .3, .5, cloth[(n + i) % 4]); for (const s of [-1, 1]) for (const t of [-1, 1]) box(x + s * (w / 2 - .1), 1.4, z + t * (d / 2 - .1), .1, 2.8, .1, steel); box(x, 2.85, z, w + .8, .16, d + .8, cloth[n % 4], scene, true); low(x, z, w, d, 1.4); overhead({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }, 2.7, 3); };
  yield;
  /** A round planter with a palm in it. */
  const palmTub = (x: number, z: number, h = 7, species: 'royal' | 'coconut' | 'footstool' = 'royal') => { round(x, .4, z, 1.5, .8, concrete); round(x, .84, z, 1.3, .1, leaf); low(x, z, 2.8, 2.8, .85); palm(x, z, h, species, true); };

  // The strait's edge: a rail along the promenades and the hotels, rocks under the wood and the fort to the west and at
  // the east end, and nothing where the boardwalk comes ashore.
  {
    const positions: number[] = [], colors: number[] = [], indices: number[] = [], stretches: THREE.Box3[] = [], grey = new THREE.Color('#8d8b82'), wetRock = new THREE.Color('#6f7069');
    const outline = SENTOSA_STRAIT, rings = [offsetRing(outline, -1.1), offsetRing(outline, -.2), offsetRing(outline, .9)];
    for (let i = 0; i < SHORE; i++) { const [x] = outline[i], crest = .5 + .24 * Math.sin(x * 1.7 + i) * Math.cos(x * .61); rings.forEach((ring, k) => { positions.push(ring[i][0], [-.5, crest, -.02][k], ring[i][1]); const tone = (k ? grey : wetRock).clone().multiplyScalar(.9 + .1 * Math.sin(x * 2.3 + k)); colors.push(tone.r, tone.g, tone.b); }); }
    for (let i = 0; i + 1 < SHORE; i++) {
      const [ax, az] = outline[i], [bx, bz] = outline[i + 1], mx = (ax + bx) / 2, mz = (az + bz) / 2, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      if (Math.abs(mx) > 262 || mx > 101 && mx < 115) continue;
      if (mx > -131 && mx < 249) { turned(mx, .2, mz, length + .2, .4, .6, yaw, stone); turned(mx, 1.1, mz, length + .2, .08, .08, yaw, steel); turned(mx, .75, mz, length + .2, .06, .06, yaw, steel); turned(ax, .75, az, .1, .7, .1, yaw, steel); turnedSolid(mx, mz, length + .2, .6, yaw, 1.15); }
      else { for (let k = 0; k < 2; k++) { const a = i * 3 + k, c = (i + 1) * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); } stretches.push(new THREE.Box3(new THREE.Vector3(Math.min(ax, bx) - 1, -.5, Math.min(az, bz) - 1), new THREE.Vector3(Math.max(ax, bx) + 1, .75, Math.max(az, bz) + 1))); turnedSolid(mx, mz, length + .2, 1.8, yaw, .9); }
    }
    const rocks = geo(new THREE.BufferGeometry()); rocks.setIndex(indices); rocks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); rocks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); rocks.computeVertexNormals();
    const material = mat('#ffffff', .96); material.vertexColors = true; material.side = THREE.DoubleSide; material.flatShading = true;
    const mesh = new THREE.Mesh(rocks, material); mesh.name = 'sentosa-strait-rocks'; mesh.receiveShadow = true; scene.add(mesh);
    // Knee-high along the whole shore: a helicopter reads each stretch by itself and not one box the island's length.
    mesh.userData.flightBounds = stretches;
  }
  yield;
  // The boardwalk, the island's only way on or off on foot: its deck over the strait, a pair of ribbed arches, and the
  // landing with its map, its shelters and planters. The middle is kept open for a car.
  {
    const x = 108;
    box(x, -.11, -198.3, 14, .3, 18, plank); for (let z = -206; z <= -190; z += 4) for (const dx of [-6, 6]) { box(x + dx, -1, z, .4, 2, .4, wood); }
    for (const z of [-204, -196]) { for (const dx of [-6.6, 6.6]) { const rib = box(x + dx, 3, z, .5, 6.4, 1.2, steel, scene, true); rib.rotation.z = dx > 0 ? -.16 : .16; } box(x, 6.1, z, 13, .4, 1.2, steel); }
    for (const dx of [-8.4, 8.4]) { box(x + dx, 2.6, -186.6, .7, 5.2, .7, stone, scene, true); solid(x + dx, -186.6, .8, .8); } box(x, 5.4, -186.6, 18, .7, .7, stone); sign('SENTOSA', x, 6.4, -186.6, 12, 1.6, '#2f6b78');
    for (const dx of [-11.6, 12]) { const r = { minX: x + dx - 2.2, maxX: x + dx + 2.2, minZ: -184, maxZ: -178 }; for (const px of [r.minX + .3, r.maxX - .3]) for (const pz of [r.minZ + .3, r.maxZ - .3]) post(px, pz, 2.9, wood, .16); box(x + dx, 3.05, -181, 5, .24, 6.8, cream, scene, true); overhead(r, 2.9, 3.3); bench(x + dx + (dx < 0 ? -1 : 1), -181, 'z'); }
    board(97.2, -174.6, 'z', 'ISLAND MAP'); planter(119, -174, 4, 1.4); palmTub(119.4, -187, 6, 'coconut'); palmTub(96.4, -187, 6, 'coconut');
  }
  buildBoardwalkConnection(kit, 'sentosa', { sea: false });

  // Resorts World. The globe turns in its fountain in the middle of the plaza; stalls, planters and benches stand round
  // it, the plaza's shops are along its south side and the hotel over its east.
  {
    const G = SENTOSA_GLOBE;
    round(G.x, .35, G.z, G.r + .6, .7, stone); round(G.x, .74, G.z, G.r, .1, pool); low(G.x, G.z, (G.r + .5) * 1.8, (G.r + .5) * 1.8, .8); round(G.x, 1.4, G.z, 1.6, 2, stone); solid(G.x, G.z, 3, 3);
    const globe = new THREE.Mesh(geo(new THREE.SphereGeometry(3.6, 20, 14)), teal); globe.position.set(G.x, 5.6, G.z); globe.castShadow = true; scene.add(globe); kit.obstacles.push({ minX: G.x - 2.8, maxX: G.x + 2.8, minZ: G.z - 2.8, maxZ: G.z + 2.8, minY: 2, maxY: 9.2 });
    for (const [lon, lat, w, h] of [[.4, .5, 2.2, 1.6], [1.6, .2, 1.8, 2.2], [2.7, .7, 2.6, 1.2], [3.6, -.2, 1.6, 2], [4.6, .4, 2.4, 1.8], [5.5, -.3, 1.8, 1.4]] as const) { const land = box(G.x + Math.cos(lat) * Math.sin(lon) * 3.45, 5.6 + Math.sin(lat) * 3.45, G.z + Math.cos(lat) * Math.cos(lon) * 3.45, w, h, .5, gold); land.rotation.order = 'YXZ'; land.rotation.y = lon; land.rotation.x = -lat; }
    const ring = new THREE.Mesh(geo(new THREE.TorusGeometry(4.3, .16, 6, 36)), steel); ring.position.set(G.x, 5.6, G.z); ring.rotation.set(Math.PI / 2 - .3, .2, 0); scene.add(ring);
    [[8, -160, 'x'], [16, -164, 'x'], [40, -163, 'x'], [38, -134, 'z'], [12, -133.5, 'x'], [60, -168, 'x']].forEach(([x, z, axis], n) => stall(x as number, z as number, n, axis as 'x' | 'z'));
    for (const [x, z] of [[14, -154], [34, -156], [35, -141], [13, -141], [60, -158], [60, -142], [4.6, -168]] as const) palmTub(x, z);
    for (const [x, z, axis] of [[24, -139.6, 'x'], [24, -157, 'x'], [61, -150, 'z'], [6, -136.6, 'z']] as const) bench(x, z, axis);
    rack(58, -122); board(44, -168.4, 'x'); for (const [x, z] of [[3.4, -152], [44.6, -152.6], [60, -131], [28, -170]] as const) lamp(x, z);
    // The shops: seven fronts in a row under a canopy, with a line of coloured roofs.
    const P = SENTOSA_PLAZA_SHOPS, pc = centre(P); wall(P, 6.4, pale); box(pc.x, 3.5, P.minZ - 1.4, pc.w, .24, 2.8, terra, scene, true); overhead({ minX: P.minX, maxX: P.maxX, minZ: P.minZ - 2.8, maxZ: P.minZ }, 3.3, 3.7);
    for (let i = 0; i < 7; i++) { const x = P.minX + (i + .5) * pc.w / 7; box(x, 1.7, P.minZ - .12, pc.w / 7 - 1, 2.7, .24, shopGlass); box(x, 4.7, P.minZ - .14, pc.w / 7 - .6, 1.1, .3, cloth[i % 4]); box(x, 6.9 + i % 2 * .5, pc.z, pc.w / 7 - .1, 1 + i % 2, pc.d + .4, i % 3 ? terra : teal, scene, true); box(x + 1.4, 1.2, P.maxZ + .12, 1.1, 2.3, .24, dark); if (i < 6) post(P.minX + (i + 1) * pc.w / 7, P.minZ - 2.6, 3.4, white, .14); }
    sign('PLAZA SHOPS', pc.x, 5.9, P.minZ - .2, 14, 1, '#a8492e');
  }
  yield;
  /** A resort hotel's block: floors of balconies on its two long faces, a lobby with a porch over the drive, a pitched
   * or stepped top. `porch` is the side the drive comes to. */
  function hotel(r: Rect, height: number, name: string, porch: 'north' | 'south' | 'east' | 'west', tone: THREE.Material) {
    const c = centre(r), top = Math.round(height / STOREY) * STOREY, long = c.w >= c.d ? 'x' : 'z';
    box(c.x, top / 2, c.z, c.w, top, c.d, rooms, scene, true); solid(c.x, c.z, c.w, c.d);
    for (let y = STOREY * 2; y < top - 1; y += STOREY) for (const s of [-1, 1]) {
      if (long === 'x') { box(c.x, y - 1.2, c.z + s * (c.d / 2 + .6), c.w - 2, .28, 1.4, tone); box(c.x, y - .6, c.z + s * (c.d / 2 + 1.2), c.w - 2, .9, .1, glass); for (let x = r.minX + 3; x < r.maxX - 1; x += 5) box(x, y + .1, c.z + s * (c.d / 2 + .12), 3.4, 1.9, .24, glass); }
      else { box(c.x + s * (c.w / 2 + .6), y - 1.2, c.z, 1.4, .28, c.d - 2, tone); box(c.x + s * (c.w / 2 + 1.2), y - .6, c.z, .1, .9, c.d - 2, glass); for (let z = r.minZ + 3; z < r.maxZ - 1; z += 5) box(c.x + s * (c.w / 2 + .12), y + .1, z, .24, 1.9, 3.4, glass); }
    }
    box(c.x, top + .4, c.z, c.w + 1.2, .8, c.d + 1.2, tone, scene, true); box(c.x, top + 2.2, c.z, c.w * .5, 3, c.d * .5, terra, scene, true); box(c.x, top + 4, c.z, c.w * .56, .6, c.d * .6, tone);
    const [nx, nz] = porch === 'north' ? [0, -1] : porch === 'south' ? [0, 1] : porch === 'east' ? [1, 0] : [-1, 0], fx = c.x + nx * c.w / 2, fz = c.z + nz * c.d / 2;
    const [pw, pd] = nz ? [14, 7] : [7, 14], px = fx + nx * 3.6, pz = fz + nz * 3.6;
    box(fx + nx * .14, 2, fz + nz * .14, nz ? 12 : .28, 3.4, nz ? .28 : 12, glass); box(px, 4.6, pz, pw, .5, pd, tone, scene, true); overhead({ minX: px - pw / 2, maxX: px + pw / 2, minZ: pz - pd / 2, maxZ: pz + pd / 2 }, 4.3, 4.9);
    for (const s of [-1, 1]) post(px + (nz ? s * 6 : nx * 2.8), pz + (nz ? nz * 2.8 : s * 6), 4.4, stone, .35);
    const panel = sign(name, px + nx * (pw / 2 + .1), 5.6, pz + nz * (pd / 2 + .1), 12, 1.2, '#2f4a56'); panel.rotation.y = porch === 'north' ? Math.PI : porch === 'east' ? Math.PI / 2 : porch === 'west' ? -Math.PI / 2 : 0;
    // Luggage trolleys and tubs by the doors.
    for (const s of [-1, 1]) { const ux = nz ? s * 9 : nx * 1.6, uz = nz ? nz * 1.6 : s * 9; planter(fx + ux, fz + uz, nz ? 3 : 1.3, nz ? 1.3 : 3); } box(fx + nx * 1.2 + (nz ? 4.4 : 0), .7, fz + nz * 1.2 + (nz ? 0 : 4.4), 1, 1.4, 1, gold); low(fx + nx * 1.2 + (nz ? 4.4 : 0), fz + nz * 1.2 + (nz ? 0 : 4.4), 1, 1, 1.4);
  }
  hotel(SENTOSA_PLAZA_HOTEL, 44, 'PLAZA HOTEL', 'west', terra);
  hotel(SENTOSA_GARDEN_HOTEL, 28, 'GARDEN HOTEL', 'south', teal);
  SENTOSA_SHORE_HOTELS.forEach((r, i) => hotel(r, i ? 32 : 38, i ? 'STRAIT HOTEL' : 'SHORE HOTEL', 'south', i ? teal : terra));
  yield;
  /** A pool brim-full behind a stone edge, in a tiled deck, with loungers down two sides and an umbrella at each corner. */
  function swimmingPool(r: Rect) {
    const c = centre(r); box(c.x, .08, c.z, c.w + 4, .16, c.d + 4, cream); box(c.x, .2, c.z, c.w + .8, .4, c.d + .8, stone); box(c.x, .36, c.z, c.w, .12, c.d, pool); low(c.x, c.z, c.w + .8, c.d + .8, .42);
    for (let x = r.minX + 2; x < r.maxX - 1; x += 4) { const n = Math.round((x - r.minX) / 4); lounger(x, r.minZ - 3.2, n); if (x + 2 < r.maxX) lounger(x + 1, r.maxZ + 3.2, n + 1); }
    for (const [i, [x, z]] of ([[r.minX - 2.4, r.minZ - 2.4], [r.maxX + 2.4, r.maxZ + 2.4], [r.maxX + 2.4, r.minZ - 2.4]] as const).entries()) umbrella(x, z, i);
  }
  {
    // The shore hotels' garden: the pool, a bar beside it, palms in the lawn beds and cars on the drives.
    swimmingPool(SENTOSA_HOTEL_POOL); hut(184, -146.5, 6, 4, 2.8, wood, thatch); for (const dx of [-2, 0, 2]) { round(184 + dx, .42, -143.6, .22, .84, coral); low(184 + dx, -143.6, .45, .45, .85); }
    for (const [x, z] of [[133, -150], [133, -140], [142, -137], [190, -152], [200, -150], [206, -136], [196, -128], [232, -150], [240, -136], [230, -126], [168, -134.5]] as const) palmTub(x, z, 8);
    for (const [x, z, w, d] of [[137, -145, 1.4, 10], [194, -140, 10, 1.4], [236, -143, 1.4, 9]] as const) planter(x, z, w, d);
    vehicle(209, -126, 2, 4.6, 1.3, dark); vehicle(228, -134, 2.2, 5.4, 2, white); vehicle(147, -128.4, 2, 4.6, 1.3, coral); bench(178, -132); bench(220, -124); lamp(163, -131); lamp(226, -120.6); lamp(189, -133);
    // The garden hotel's court.
    for (const [x, z] of [[-126, -127], [-116, -120.6], [-94, -120.6], [-82, -127]] as const) palmTub(x, z, 8); vehicle(-91, -127, 2.2, 5.4, 2, teal); bench(-120, -130, 'z'); lamp(-98, -130); lamp(-124, -118.6);
  }
  yield;
  // The oceanarium. A passage runs through it from the plaza to the garden hotel's court between two walls of glass with
  // the tanks behind them; its roof rises in three waves.
  {
    const O = SENTOSA_OCEANARIUM, W = SENTOSA_TANK_TUNNEL, top = 11, ceiling = 4.8;
    for (const half of [{ ...O, maxZ: W.z - W.half }, { ...O, minZ: W.z + W.half }] as Rect[]) {
      const hc = centre(half), north = hc.z < W.z, face = north ? half.maxZ + .12 : half.minZ - .12, outer = north ? half.minZ - .14 : half.maxZ + .14;
      box(hc.x, top / 2, hc.z, hc.w, top, hc.d, pale, scene, true); kit.obstacles.push({ ...half, minY: 0, maxY: top + 3 });
      box(hc.x, 2.3, face, hc.w - 2, 4, .24, tank); for (let x = O.minX + 6; x < O.maxX - 2; x += 8) box(x, 2.3, face + (north ? .1 : -.1), .4, 4.4, .3, dark);
      for (let i = 0; i < 12; i++) { const x = O.minX + 4 + i * 3.9, f = box(x, 1.4 + (i * 7 % 5) * .55, face + (north ? .16 : -.16), .9 + i % 3 * .4, .4, .08, i % 3 ? orange : cream); f.rotation.z = (i % 4 - 1.5) * .12; }
      box(hc.x, 2.6, outer, hc.w - 8, 3.4, .28, tank); box(hc.x, 6.6, outer, hc.w - 3, 1.2, .3, teal);
    }
    const way: Rect = { minX: O.minX, maxX: O.maxX, minZ: W.z - W.half, maxZ: W.z + W.half }, wc = centre(way), oc = centre(O);
    box(wc.x, (ceiling + top) / 2 + .1, wc.z, wc.w, top - ceiling - .2, wc.d, pale, scene, true); box(wc.x, ceiling + .06, wc.z, wc.w, .12, wc.d, tank); overhead(way, ceiling, top + 3);
    for (let i = 0; i < 6; i++) { const seg = box(O.minX + (i + .5) * oc.w / 6, top + 1 + (i % 2 ? .9 : 0), oc.z, oc.w / 6 + 1, .7, oc.d + 5, i % 2 ? sky : teal, scene, true); seg.rotation.z = i % 2 ? -.2 : .2; }
    for (const [x, yaw] of [[O.maxX + .4, Math.PI / 2], [O.minX - .4, -Math.PI / 2]] as const) sign('OCEANARIUM', x, 7.4, W.z, 16, 2, '#1f5f78').rotation.y = yaw;
    // A round tank a third of the way in from each mouth, on opposite sides, so that the way through bends round them.
    for (const [dx, side] of [[-14, -1], [14, 1]] as const) { round(wc.x + dx, 1.9, W.z + side * 1.7, 1.7, 3.4, tank); round(wc.x + dx, .25, W.z + side * 1.7, 1.9, .5, dark); round(wc.x + dx, 3.7, W.z + side * 1.7, 1.9, .3, dark); solid(wc.x + dx, W.z + side * 1.7, 3.2, 3.2); bench(wc.x + dx * .5, W.z - side * 3.6); }
    // The courts at its two ends: ticket kiosks, planters and benches.
    hut(-1, -153.6, 3.4, 3.4, 2.8, white, teal); hut(-63, -127, 3.6, 3.4, 2.8, white, teal); for (const [x, z] of [[-66, -153], [-72, -146], [-72, -132], [-62, -149.6], [-1.4, -128]] as const) palmTub(x, z); planter(-66, -138.6, 1.4, 8); bench(-69, -122); lamp(-60.4, -154); lamp(-74, -124); rack(-76, -140, 'z');
  }
  yield;
  // The waterfront promenade: benches that look over the strait, lamps, a drinks kiosk and an ice-cream cart.
  {
    for (const id of ['waterfront-walk', 'east-waterfront-walk']) along(planPath(walks.find(s => s.id === id)!, 6), 17, 9, (x, z, nx, nz, yaw, n) => { const px = x - nx * 3.9, pz = z - nz * 3.9; if (n % 2) lamp(Math.round(px * 10) / 10, Math.round(pz * 10) / 10); else { turned(px, .25, pz, 3, .5, .7, yaw, wood); turnedSolid(px, pz, 3, .7, yaw, .5); } });
    hut(-88, -156.6, 4, 3, 2.8, white, coral); stall(88, -170.6, 2, 'x');
  }
  yield;
  // Studio park. A gate on Resort Drive, a street of shop fronts under a glass canopy between two stages, a lagoon with a
  // walk round it, a theatre, a third stage and a coaster that runs along the east side.
  {
    const G = SENTOSA_PARK_GATE, W = SENTOSA_PARK_STREET, wc = centre(W);
    for (const side of [-1, 1]) { const x = G.x + side * G.half; box(x, 4.4, G.z, 3.4, 8.8, 3.4, terra, scene, true); solid(x, G.z, 3.4, 3.4); cone(x, 10.4, G.z, 2.8, 3.2, teal, 4, Math.PI / 4); hut(x - side * 4.8, G.z + 1.4, 2.6, 2.6, 2.6, pale, coral); }
    box(G.x, 7.8, G.z, G.half * 2 - 3, 2.2, 1.2, cream, scene, true); sign('STUDIO PARK', G.x, 7.8, G.z - .7, 13, 1.7, '#7a3b52').rotation.y = Math.PI;
    for (const dx of [-3, 0, 3]) { box(G.x + dx, .55, G.z + 3, .5, 1.1, 2, steel); low(G.x + dx, G.z + 3, .5, 2, 1.1); }
    for (const s of SENTOSA_STAGES) {
      const c = centre(s), tone = [cream, sky, terra, pale][SENTOSA_STAGES.indexOf(s)]; box(c.x, s.height / 2, c.z, c.w, s.height, c.d, tone, scene, true); solid(c.x, c.z, c.w, c.d);
      box(c.x, s.height + .4, c.z, c.w + 1, .8, c.d + 1, stone); box(c.x, s.height - 1.6, c.z, c.w + .3, .9, c.d + .3, dark);
      if (s.id === 'stage-north' || s.id === 'stage-south') { const face = s.id === 'stage-north' ? s.maxZ : s.minZ, out = s.id === 'stage-north' ? 1 : -1; box(c.x, 2, face + out * .14, 12, 3.6, .28, shopGlass); box(c.x, 4.4, face + out * 1.6, 15, .3, 3.2, coral, scene, true); overhead({ minX: c.x - 7.5, maxX: c.x + 7.5, minZ: Math.min(face, face + out * 3.2), maxZ: Math.max(face, face + out * 3.2) }, 4.2, 4.6); for (const dx of [-7, 7]) post(c.x + dx, face + out * 3, 4.3, stone, .2); const panel = sign(out > 0 ? 'THEATRE' : 'STAGE SHOW', c.x, 6.4, face + out * .3, 12, 1.5, '#7a3b52'); if (out < 0) panel.rotation.y = Math.PI; }
    }
    // The street: shop fronts on both stages' walls, a glass canopy over it on steel columns, and carts, a round
    // kiosk and planters down it on alternate sides.
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) { const x = side < 0 ? 149 : 165, z = -99.6 + i * 5.2; if (z > -77) continue; box(x - side * .14, 1.8, z, .28, 2.8, 4, shopGlass); box(x - side * .5, 3.6, z, 1, .3, 4.4, cloth[(i + (side > 0 ? 2 : 0)) % 4]); box(x - side * .16, 5.4, z, .3, 1.8, 3, i % 2 ? white : terra); }
    for (let z = W.minZ + 3; z <= W.maxZ; z += 8.2) { for (const dx of [-6, 6]) post(wc.x + dx, z, 7.4, steel, .18); box(wc.x, 7.6, z, 15, .3, .3, steel); } for (const side of [-1, 1]) { const plane = box(wc.x + side * 3.8, 8.6, wc.z, 8, .16, wc.d, sky, scene, true); plane.rotation.z = -side * .24; } overhead(W, 7.3, 9.8);
    stall(153, -94, 1, 'z'); stall(161, -84, 3, 'z'); round(156, 1.4, -74.5, 1.8, 2.8, coral); cone(156, 3.5, -74.5, 2.6, 1.4, white); solid(156, -74.5, 3.2, 3.2); planter(152, -83, 1.4, 5); planter(162, -95, 1.4, 4); bench(153, -70, 'z'); bench(161.6, -68, 'z');
    railing(offsetRing(SENTOSA_PARK_LAGOON, .35), true, undefined, steel);
    // The lagoon walk: tubs, benches, a carousel and a snack bar.
    round(186, .3, -34, 5, .6, stone); round(186, 2.8, -34, .5, 5, gold); cone(186, 5.6, -34, 5.6, 2, coral, 12); solid(186, -34, 1.2, 1.2); low(186, -34, 8, 8, .6); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, x = 186 + Math.cos(a) * 3.8, z = -34 + Math.sin(a) * 3.8; box(x, 1.6, z, .5, .8, 1.3, cloth[i % 4]).rotation.y = -a; round(x, 2.6, z, .05, 4, gold); }
    hut(176, -62, 6, 4, 2.9, pale, teal); for (const [x, z] of [[184, -66], [180, -48], [200, -30], [226, -30], [240, -74], [190, -74], [193, 0]] as const) palmTub(x, z, 7, 'coconut'); for (const [x, z, axis] of [[190, -69, 'x'], [212, -31, 'x'], [188, -48, 'z']] as const) bench(x, z, axis); for (const [x, z] of [[174, -68], [198, -26], [224, -76]] as const) lamp(x, z);
    // The coaster: a loop of track on trestles, up a lift hill and round the end of the lagoon walk.
    const C = SENTOSA_COASTER.station, sc = centre(C), loop: [number, number, number][] = [[232, 3.4, -25], [232, 4, -36], [232, 11, -50], [232, 17, -62], [235, 17.5, -71], [241, 15, -72], [245, 8, -62], [243, 5, -50], [245, 9, -40], [245, 7, -30], [244, 4, -16], [240, 5, -4], [234, 6, 1], [228.5, 4.6, -4], [231, 3.6, -14]];
    const curve = new THREE.CatmullRomCurve3(loop.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true), count = 72, points = curve.getSpacedPoints(count);
    for (let i = 0; i < count; i++) { const a = points[i], b = points[i + 1], nx = -(b.z - a.z), nz = b.x - a.x, l = Math.hypot(nx, nz) || 1; for (const s of [-.55, .55]) beam([a.x + nx / l * s, a.y, a.z + nz / l * s], [b.x + nx / l * s, b.y, b.z + nz / l * s], .11, coral); if (i % 4 === 0 && !within(C, a.x, a.z, 1)) { round(a.x, (a.y - .1) / 2, a.z, .18, a.y - .1, white); solid(a.x, a.z, .5, .5); } if (i % 2) { const tie = box(a.x, a.y - .1, a.z, 1.3, .12, .2, dark); tie.rotation.y = Math.atan2(-(nz / l), nx / l); } }
    box(sc.x + 2, 1.2, sc.z, C.maxX - C.minX - 6, 2.4, C.maxZ - C.minZ, cream, scene, true); low(sc.x + 2, sc.z, C.maxX - C.minX - 6, C.maxZ - C.minZ, 2.4); box(sc.x, 6.6, sc.z, 17, .4, 12, teal, scene, true); for (const dx of [-3.4, 7.6]) for (const dz of [-4.6, 4.6]) post(sc.x + dx, sc.z + dz, 6.4, steel, .16);
    for (let i = 0; i < 3; i++) { box(232, 4.3, -21 - i * 3, 1.5, .9, 2.4, i % 2 ? sun : coral, scene, true); }
  }

  // Imbiah. The cable car's station stands on its level place part way up: an open hall under the platform, where the
  // road and the trails meet, with the ropes going out over the strait. The lookout is on the summit, the luge's start
  // and two shelters on the shoulders, and boards, steps and benches down the ways between them.
  const cableStart = { x: -30, z: -60, y: padLevel('cable-station') + 7.4 }, cablePylon = { x: -95, z: -222, y: 46 }, cableEnd = { x: -143, z: -345, y: 40 };
  const cableAt = (t: number) => { const first = t < .55, u = first ? t / .55 : (t - .55) / .45, a = first ? cableStart : cablePylon, b = first ? cablePylon : cableEnd; return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y: a.y + (b.y - a.y) * u - Math.sin(Math.PI * u) * 4 }; };
  const cabins: THREE.Group[] = [];
  raised(padLevel('cable-station'), () => {
    const c = cableStart, r: Rect = { minX: c.x - 7.6, maxX: c.x + 7.6, minZ: c.z - 7, maxZ: c.z + 7 };
    for (const x of [r.minX + .6, r.maxX - .6]) for (const z of [r.minZ + .6, r.maxZ - .6]) post(x > c.x && z < c.z ? x - 4.6 : x, z, 10, concrete, .45);
    box(c.x, 4.7, c.z, 15.2, .6, 14, concrete, scene, true); overhead(r, 4.4, 11); for (const s of [-1, 1]) { box(c.x + s * 7.5, 5.7, c.z, .16, 1.2, 14, glass); } box(c.x, 5.7, r.maxZ - .1, 15, 1.2, .16, glass);
    for (const s of [-1, 1]) { const plane = box(c.x + s * 4.3, 10.9, c.z, 9, .4, 16.4, coral, scene, true); plane.rotation.z = -s * .22; }
    for (const s of [-1, 1]) { round(c.x + s * 2.6, 8.6, c.z + 1, 2.1, .4, dark); box(c.x + s * 2.6, 6.6, c.z + 3.4, 2, 2.2, 2, s < 0 ? coral : sky, scene, true); }
    hut(c.x - 5, c.z - 3.4, 3.2, 2.8, 2.7, white, teal); bench(c.x + 5, c.z + 9); planter(c.x - 5.6, c.z + 4.8, 2.6, 1.3); sign('IMBIAH CABLE CAR', c.x, 3.7, r.minZ - .3, 12, 1.1, '#a8492e').rotation.y = Math.PI;
  });
  {
    for (let n = 0; n < 22; n++) for (const dx of [-2.6, 2.6]) { const a = cableAt(n / 22), b = cableAt((n + 1) / 22); beam([a.x + dx, a.y + 2.2, a.z], [b.x + dx, b.y + 2.2, b.z], .08, steel); }
    const p = cablePylon; for (const dx of [-3, 3]) for (const dz of [-3, 3]) beam([p.x + dx * 1.5, SENTOSA_STRAIT_BANK.bed, p.z + dz * 1.5], [p.x + dx * .4, p.y + 2, p.z + dz * .4], .42, steel); box(p.x, p.y + 2.4, p.z, 8.4, 1, 3.6, steel, scene, true); box(p.x, 0, p.z, 11, 1.6, 11, concrete);
    for (let i = 0; i < 6; i++) { const cabin = new THREE.Group(); box(0, 0, 0, 2.2, 2.3, 2.2, i % 2 ? coral : sky, cabin, true); box(0, .3, 0, 2.3, 1, 2.3, glass, cabin); box(0, 1.6, 0, .16, 1.2, .16, dark, cabin); scene.add(cabin); cabins.push(cabin); }
  }
  yield;
  // The summit: a lookout deck on posts with a roof at its south side (sentosa-lookout below), telescopes, a map table
  // and benches round the clearing's edge, its middle left open where the ways up arrive.
  const DECK = { x: -52.5, z: -4.2, w: 7, d: 5.4, y: SENTOSA_LOOKOUT.height + 2.45 };
  raised(S.height, () => {
    for (const dx of [-3.2, 3.2]) for (const dz of [-2.4, 2.4]) box(DECK.x + dx, 1.9, DECK.z + dz, .24, 9, .24, wood); cone(DECK.x, 7.6, DECK.z, 5.6, 2.4, coral, 4, Math.PI / 4); for (const dx of [-3.2, 3.2]) for (const dz of [-2.4, 2.4]) solid(DECK.x + dx, DECK.z + dz, .4, .4);
    sign('IMBIAH LOOKOUT', DECK.x, 2.6, DECK.z - 2.9, 6, .8, '#426445').rotation.y = Math.PI; bench(DECK.x, DECK.z + 1.4);
    box(-41, .5, -23.6, 2, 1, 1.4, stone); low(-41, -23.6, 2, 1.4, 1.05); box(-41, 1.06, -23.6, 1.7, .1, 1.1, teal);
    for (const [x, z] of [[-37.4, -20.4], [-36.4, -8.6]] as const) { round(x, .6, z, .12, 1.2, dark); box(x, 1.4, z, .4, .4, .9, gold); low(x, z, .5, .5, 1.6); }
    bench(-53.4, -24.6, 'x'); bench(-43, -24.6, 'x'); planter(-59.4, -13, 1.4, 4.4); planter(-36.8, -12.6, 1.4, 3.6); round(-60, 4.6, -9, .1, 9.2, white); box(-58.9, 8.3, -9, 2.2, 1.4, .06, coral); solid(-60, -9, .4, .4);
  });
  raised(padLevel('luge-start'), () => {
    const p = SENTOSA_PAD_LEVELS.find(q => q.id === 'luge-start')!;
    shelter({ minX: p.x - 6.4, maxX: p.x - .4, minZ: p.z - 8.4, maxZ: p.z - 4.4 }, 2.9, wood, coral); for (let i = 0; i < 5; i++) { const x = p.x + 1.4 + i * 1.3; box(x, .3, p.z + 6, .7, .35, 1.3, cloth[i % 4]); box(x, .62, p.z + 6.5, .6, .4, .12, dark); } low(p.x + 4, p.z + 6, 6.2, 1.4, .8);
    // The start gate, over the track where it leaves the level.
    const gx = p.x - 5.7, gz = p.z + 3.4, yaw = Math.atan2(-6, 10); for (const s of [-1, 1]) { const x = gx + s * 3.3 * .514, z = gz + s * 3.3 * .857; box(x, 1.9, z, .3, 3.8, .3, steel); solid(x, z, .4, .4); }
    turned(gx, 3.9, gz, .3, .9, 7, -yaw, teal, true); sign('LUGE', gx + .2, 3.9, gz - .12, 4, .8, '#2f6b78').rotation.y = -yaw + Math.PI / 2;
    board(p.x + 8.2, p.z - 3.4, 'z'); bench(p.x + .6, p.z + 7.8);
  });
  for (const id of ['east-lookout', 'west-shelter']) { const p = SENTOSA_PAD_LEVELS.find(q => q.id === id)!; raised(p.y, () => { const east = id === 'east-lookout'; shelter(east ? { minX: p.x - .4, maxX: p.x + 5, minZ: p.z - 6, maxZ: p.z - 2.2 } : { minX: p.x - 2.6, maxX: p.x + 2.6, minZ: p.z + 2.4, maxZ: p.z + 6.4 }, 2.8, wood, teal); board(east ? p.x - 4.6 : p.x + 5.2, east ? p.z + 2.8 : p.z - 2.4, 'z'); if (east) bench(p.x + 4.6, p.z + 2.4, 'z'); else bench(p.x + 4.6, p.z + 5.4, 'z'); }); }
  {
    // The lookout terrace's rail on its downhill side, boards at the foot of each way up, timber steps across the
    // trails where they climb and a bench beside each now and then; the luge's track has a low kerb down its outside.
    for (const [x, z, axis, text] of [[-20.6, -103, 'x', 'IMBIAH'], [-128, -52, 'z', 'NATURE TRAIL'], [-18, 95.4, 'x', ''], [-127, .6, 'z', ''], [-91.6, 100, 'z', 'LUGE FINISH']] as const) raised(gy(x, z), () => board(x, z, axis, text || undefined));
    const tarmacs = walkLines.filter(w => TARMAC.includes(w.id)), onRoad = (x: number, z: number) => tarmacs.some(r => lineDistance(r.line, x, z) < r.half + .8);
    for (const id of ['imbiah-steps', 'hilltop-walk', 'nature-trail', 'dragon-trail', 'beach-trail', 'luge-trail', 'imbiah-road', 'fort-sea-path', 'fort-steps', 'fort-lower-walk']) {
      const walk = walks.find(s => s.id === id)!, line = planPath(walk, 8), paved = id === 'imbiah-road', steps = id === 'imbiah-steps' || id === 'fort-steps';
      if (!paved) along(line, steps ? 1.1 : 1.6, 1.4, (px, pz, _nx, _nz, yaw) => { if (onRoad(px, pz)) return; const here = gy(px, pz), ahead = gy(px + Math.cos(yaw) * .8, pz - Math.sin(yaw) * .8); if (Math.abs(ahead - here) > (steps ? .16 : .28)) raised(here, () => { turned(px, .06, pz, .3, .16, walk.width, yaw, steps ? stone : wood); }); });
      along(line, 40, 24, (px, pz, nx, nz, yaw, n) => { const s = n % 2 ? 1 : -1, bx = px - nx * (walk.width / 2 + 1.1) * s, bz = pz - nz * (walk.width / 2 + 1.1) * s; if (free(bx, bz, 1.6, 0, id)) raised(gy(bx, bz), () => { turned(bx, .25, bz, 3, .5, .7, yaw, wood); turnedSolid(bx, bz, 3, .7, yaw, .5); }); });
    }
    along(planPath(walks.find(s => s.id === 'luge-track')!, 8), 3, 12, (px, pz, nx, nz, yaw, n) => { if (pz > 94) return; for (const s of [-1, 1]) { const x = px + nx * 2.7 * s, z = pz + nz * 2.7 * s; raised(gy(x, z), () => { turned(x, .18, z, 2.9, .4, .3, yaw, n % 2 ? white : coral); }); } });
  }
  yield;
  // The garden walk down from the resort to the beach, where the old Merlion's walk ran: lattice pavilions over it by
  // turns, beds of flowers, seats and lamps along both edges.
  {
    const line = planPath(walks.find(s => s.id === 'garden-walk')!, 8);
    along(line, 27, 14, (x, z, nx, nz, yaw, n) => {
      for (const u of [-3.2, 3.2]) for (const v of [-5.2, 5.2]) { const px = x + Math.cos(yaw) * u + nx * v, pz = z - Math.sin(yaw) * u + nz * v; round(px, 1.9, pz, .16, 3.8, white); solid(px, pz, .4, .4); }
      for (let k = -4; k <= 4; k++) turned(x + Math.cos(yaw) * k * .9, 3.95 + (n % 2 ? 0 : .1) * Math.abs(k), z - Math.sin(yaw) * k * .9, .16, .16, 11.6, yaw, n % 2 ? coral : teal); for (const v of [-5.2, 0, 5.2]) turned(x + nx * v, 3.8, z + nz * v, 8, .2, .2, yaw, white);
      overhead({ minX: x - 5, maxX: x + 5, minZ: z - 5, maxZ: z + 5 }, 3.7, 4.4);
    });
    along(line, 13.5, 3, (x, z, nx, nz, yaw, n) => { if (z > 88 || Math.abs(z + 19) < 5) return; const s = n % 2 ? 1 : -1, px = x + nx * 3.3 * s, pz = z + nz * 3.3 * s; turned(px, .3, pz, 5, .6, 1.4, yaw, concrete); turned(px, .85, pz, 4.7, .6, 1.1, yaw, leaf); for (const u of [-1.6, 0, 1.6]) turned(px + Math.cos(yaw) * u, 1.16, pz - Math.sin(yaw) * u, .9, .2, .8, yaw, cloth[(n + Math.round(u)+ 4) % 4]); turnedSolid(px, pz, 5, 1.4, yaw, 1.2); });
  }

  // Fort Siloso. A drive climbs from the guardhouse on Siloso Road to three batteries; a tunnel runs level through the
  // hill under the top one, between retaining walls at both mouths. Each battery has its gun behind a low earth-backed
  // parapet, with a magazine beside it.
  /** A coastal gun on its carriage in a shallow pit: the barrel looks along `yaw` (0 is north, a quarter turn is west). */
  const coastGun = (x: number, z: number, yaw: number) => {
    const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
    round(x, .16, z, 2.4, .32, concrete); turned(x, .8, z, 1.7, 1, 2.8, yaw, gun, true); turned(x + dx * 1, 1.6, z + dz * 1, 2.2, 1.5, .24, yaw, gun, true); for (const s of [-1, 1]) turned(x + Math.cos(yaw) * s, .55, z - Math.sin(yaw) * s, .24, 1.1, 1.6, yaw, dark);
    beam([x - dx * 1.6, lift + 1.45, z - dz * 1.6], [x + dx * 4.6, lift + 2.2, z + dz * 4.6], .27, gun); beam([x + dx * 1, lift + 1.76, z + dz * 1], [x + dx * 2.2, lift + 1.92, z + dz * 2.2], .4, gun); low(x, z, 2.6, 2.6, 1.9);
  };
  yield;
  /** A stretch of parapet: stone with an earth bank in front of it, chest high from behind. */
  const parapet = (cx: number, cz: number, r: number, from: number, to: number, gaps: readonly PlanPoint[] = []) => {
    const n = Math.max(1, Math.round(Math.abs(to - from) * r / 3)); for (let i = 0; i < n; i++) { const a = from + (to - from) * (i + .5) / n, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (gaps.some(g => Math.hypot(g[0] - x, g[1] - z) < 3.6)) continue; const yaw = -a + Math.PI / 2, w = Math.abs(to - from) * r / n + .25; turned(x, .45, z, w, 1.3, .8, yaw, rampart, true); turned(x, 1.14, z, w, .14, 1, yaw, stone); turnedSolid(x, z, w, .9, yaw, 1.2); }
  };
  raised(B.height, () => {
    parapet(B.x, B.z, 12.8, -Math.PI, Math.PI, [[-208.6, -130.2], [-206, -105], [-197, -106.6], [B.x - 13, B.z], [B.x + 13, B.z]]);
    coastGun(-213.4, -125.6, .6); coastGun(-198.4, -127.6, -.25); coastGun(-212.6, -109.4, 2.2);
    // The magazine: a low concrete store with a steel door and shell racks beside it, and the flagstaff.
    box(-194.6, 1.3, -124.2, 3.4, 2.6, 3, rampart, scene, true); box(-194.6, 2.75, -124.2, 4, .3, 3.6, concrete); low(-194.6, -124.2, 3.4, 3, 2.9); box(-194.6, 1, -122.64, 1.2, 2, .12, gun); for (let i = 0; i < 4; i++) round(-201.4 + i * .5, .5, -109, .18, 1, gold); low(-200.6, -109, 2.2, .6, 1); box(-207, .4, -127.4, 1.6, .8, 1, wood); low(-207, -127.4, 1.6, 1, .8);
    round(-199, 6, -108.6, .12, 12, white); solid(-199, -108.6, .4, .4); box(-197.4, 10.8, -108.6, 3, 1.9, .06, coral); board(-203.4, -106.4, 'x');
  });
  raised(padLevel('lower-battery'), () => { const p = SENTOSA_PAD_LEVELS.find(q => q.id === 'lower-battery')!; coastGun(p.x - 1, p.z + 5, Math.PI + .3); parapet(p.x, p.z, 8.4, .5, 2.7); box(p.x + 6.2, 1.2, p.z + 3, 3, 2.4, 2.6, rampart, scene, true); box(p.x + 6.2, 2.5, p.z + 3, 3.6, .24, 3.2, concrete); low(p.x + 6.2, p.z + 3, 3, 2.6, 2.6); box(p.x - 5.6, .4, p.z - 3.6, 1.6, .8, 1, wood); low(p.x - 5.6, p.z - 3.6, 1.6, 1, .8); });
  raised(padLevel('north-battery'), () => { const p = SENTOSA_PAD_LEVELS.find(q => q.id === 'north-battery')!; coastGun(p.x + 5.4, p.z - 4.4, -.35); parapet(p.x, p.z, 8.4, -2.25, -.5); box(p.x - 5.8, 1.2, p.z + 5, 3, 2.4, 2.6, rampart, scene, true); box(p.x - 5.8, 2.5, p.z + 5, 3.6, .24, 3.2, concrete); low(p.x - 5.8, p.z + 5, 3, 2.6, 2.6); box(p.x + 5.6, .4, p.z + 3.6, 1.6, .8, 1, wood); low(p.x + 5.6, p.z + 3.6, 1.6, 1, .8); });
  {
    // The tunnel: walls that hold the hill back, higher than a man can climb, a lintel over each mouth and a low ceiling
    // under the battery; lamps, shell crates against one wall and a side door to the old magazine.
    for (const side of [-1, 1]) for (let x = -229.5; x < -175; x += 3) {
      const z = T.z + side * (T.half + .25), roofed = x + 1.5 > T.from && x + 1.5 < T.to, top = roofed ? B.height - .3 : Math.max(fortSurface(x, z + side), fortSurface(x + 3, z + side)) + .9; if (top < T.level + 1.2) continue;
      box(x + 1.5, (top + T.level) / 2 - .3, z, 3.05, top - T.level + .6, .9, rampart, scene, true); kit.obstacles.push({ minX: x, maxX: x + 3, minZ: z - .45, maxZ: z + .45, minY: T.level - .5, maxY: top });
    }
    for (const x of [T.from + .1, T.to - .1]) { box(x, B.height - .9, T.z, .9, 3.6, T.half * 2 + 1.4, rampart, scene, true); kit.obstacles.push({ minX: x - .45, maxX: x + .45, minZ: T.z - T.half - .7, maxZ: T.z + T.half + .7, minY: B.height - 2.7, maxY: B.height + .9 }); box(x + (x < B.x ? -.5 : .5), T.level + 3.6, T.z, .2, .6, 3.4, stone); }
    // A strip of stone along each joint between the battery's paving and the floor over the tunnel.
    for (const side of [-1, 1]) box(B.x, B.height - .68, T.z + side * (T.half + .4), T.to - T.from - 1, 1.4, .3, stone);
    raised(T.level, () => { box(B.x, 3.9, T.z, T.to - T.from - .8, .24, T.half * 2, concrete); overhead({ minX: T.from, maxX: T.to, minZ: T.z - T.half, maxZ: T.z + T.half }, 3.7, B.height - T.level - .3); for (let x = T.from + 4; x < T.to; x += 6) box(x, 3.66, T.z, 1.2, .16, .3, cream); for (const [x, side] of [[-211, 1], [-197, -1]] as const) { box(x, .55, T.z + side * 1.9, 1.8, 1.1, 1, wood); low(x, T.z + side * 1.9, 1.8, 1, 1.1); } box(B.x, 1.1, T.z - T.half + .24, 1.4, 2.2, .14, gun); });
    // The guard court on Siloso Road: gate posts, the guardhouse with a verandah, two field guns on show and the sign.
    for (const z of [-82.6, -73.2]) { box(-152.6, 1.3, z, .9, 2.6, .9, stone); solid(-152.6, z, .9, .9); } sign('FORT SILOSO', -151.9, 1.6, -69.2, 6.4, 1.2, '#5c6b3f').rotation.y = Math.PI / 2; box(-152.2, 1.2, -69.2, .4, 2.4, 7, stone); solid(-152.2, -69.2, .5, 7);
    hut(-156, -88.6, 4.6, 4, 3, cream, terra); raised(0, () => coastGun(-155, -66, -Math.PI / 2)); bench(-153.2, -86.6 + 1.6, 'z');
  }

  // Beach bars, courts and the rest along the three beaches. Siloso, the busy one, to the west.
  {
    beachBar(-176, 123.6, 13, 'SILOSO BAR', 0); beachBar(-119, 126.4, 13, 'SUNSET BAR', 1); beachBar(-149, 141.6, 11, 'SAND BAR', 3);
    volleyball(-171, 143.6); volleyball(-128, 146.6); lifeguard(-190, 146); lifeguard(-108, 159); shower(-156, 134.4); shower(-126.6, 135); tramStop(-160, 122); rack(-144, 124.6); rack(-108, 124.4);
    for (const [i, [x, z]] of ([[-196, 141], [-204, 150], [-182, 150], [-160, 149.6], [-150.6, 149.4], [-139, 152.6], [-113, 154], [-104, 166], [-222, 160]] as const).entries()) umbrella(x, z, i, i % 3 !== 2);
    // Surfboards standing in a rack, and a stack of kayaks.
    raised(.33, () => { for (let i = 0; i < 5; i++) { const b = box(-136 + i * .8, 1.1, 139.6, .5, 2.3, .1, cloth[i % 4]); b.rotation.x = -.2; } box(-134.4, .5, 139.3, 4.4, .1, .5, wood); low(-134.4, 139.6, 4.4, .8, 2); for (let i = 0; i < 3; i++) box(-168.6, .3 + i * .5, 152.4, 4.6, .34, .8, cloth[(i + 1) % 4]); low(-168.6, 152.4, 4.6, .8, 1.5); });
    // The beach hotel at the end of the road, its two wings turned to the sea round a pool.
    SENTOSA_BEACH_HOTEL.forEach((w, i) => { const f = frame(w), top = Math.round(w.height / STOREY) * STOREY, l = w.long / 2, d = w.deep / 2;
      f.put(0, top / 2, 0, w.long, top, w.deep, rooms, true); f.stand(-l, l, -d, d); for (let y = STOREY * 1.5; y < top - 1; y += STOREY) for (const v of [-1, 1]) { f.put(0, y - 1.2, v * (d + .6), w.long - 2, .28, 1.4, i ? terra : teal); f.put(0, y - .6, v * (d + 1.2), w.long - 2, .9, .1, glass); f.put(0, y + .1, v * (d + .12), w.long - 4, 1.8, .24, glass); }
      f.put(0, top + .4, 0, w.long + 1.4, .8, w.deep + 1.4, i ? terra : teal, true); f.put(0, 2, d + .14, 9, 3.4, .28, glass); f.put(0, 4.4, d + 2.4, 12, .4, 5, white, true); overhead(f.bounds(-6, 6, d, d + 5), 4.2, 4.7); for (const u of [-5.4, 5.4]) { const [px, pz] = f.at(u, d + 4.4); post(px, pz, 4.2, stone, .25); } });
    swimmingPool(SENTOSA_BEACH_HOTEL_POOL); hut(-198, 116, 5, 4, 2.8, wood, thatch); for (const [x, z] of [[-238, 104], [-232, 126], [-203, 103], [-192, 122], [-214, 126.4], [-240, 118]] as const) palmTub(x, z, 8, 'coconut'); vehicle(-191.6, 103, 2.2, 5.4, 2, teal); lamp(-210, 104); lamp(-188, 112); bench(-222, 100);
    sign('SILOSO BEACH RESORT', -207.6, 3.4, 93.4, 9, 1.1, '#2f6b78'); for (const dx of [-4, 4]) { box(-207.6 + dx, 1.9, 93.2, .3, 3.8, .3, wood); solid(-207.6 + dx, 93.2, .4, .4); }
  }
  yield;
  // Palawan, in the middle: its court under Beach Station, the suspension bridge over the lagoon to the islet, and the
  // two roofed lookouts on it (sentosa-palawan below).
  const BRIDGE = { from: 143, to: 173.4, y: 2.6, half: 1.5 }, TOWERS = [-16, 16] as const, islet = SENTOSA_ISLETS[0];
  {
    beachBar(-37, 119.4, 13, 'PALAWAN BAR', 2); beachBar(39, 117.6, 13, 'LAGOON BAR', 1); lifeguard(-26, 139); lifeguard(33, 142); shower(-9, 126.4); shower(17, 126.4); tramStop(17, 109.8); rack(25, 111.6, 'z'); rack(-15, 111, 'z'); volleyball(-46, 138, 'x'); volleyball(52, 147, 'z');
    hut(3, 110.4, 7, 3.4, 2.9, pale, coral); hut(-11.6, 113.6, 4, 5, 2.8, wood, teal); for (const [x, z] of [[-9, 117.4], [15.6, 119.4], [21, 116]] as const) palmTub(x, z, 7, 'coconut'); planter(-5.6, 111, 4, 1.4); planter(10.4, 113.2, 3, 1.4); lamp(24, 120); lamp(-17, 120);
    // Changing cabins in two short rows at the back of the sand, and pedal boats and kayaks drawn up on it for hire: what
    // there is to stand behind between the bars and the bridge.
    for (const [cx, cz, side] of [[-36, 133, 1], [38.4, 133.4, -1]] as const) for (let i = 0; i < 3; i++) { const x = cx + i * 2.5 * side, z = cz + i * 1.1; raised(gy(x, z), () => { box(x, 1.25, z, 2.1, 2.5, 2.1, i % 2 ? white : sky, scene, true); box(x, 2.62, z, 2.5, .16, 2.5, plank); box(x, 1.1, z + 1.07, 1.1, 1.9, .06, cloth[i % 4]); solid(x, z, 2.1, 2.1); }); }
    // Clipped hedges round the lawns behind the two bars.
    for (const [x, z, long] of [[-49, 115.4, 4.4], [-49, 121.6, 4.4], [51.4, 114.9, 4.4], [51.4, 121, 4.4]] as const) { for (let i = 0; i < 4; i++) { const h = 1.9 + (i * 7 % 3) * .09; box(x + (i % 2 ? .06 : -.06), h / 2, z - long / 2 + (i + .5) * long / 4, 1.25, h, long / 4 + .04, leaf, scene, true); } low(x, z, 1.4, long, 1.95); }
    for (const [cx, cz, side] of [[-25.6, 147.4, 1], [24.8, 147, -1]] as const) {
      raised(gy(cx, cz), () => { for (const u of [-1.7, 1.7]) box(cx + u, .85, cz, .12, 1.7, 1, wood); for (let k = 0; k < 3; k++) { box(cx, .3 + k * .55, cz, 4.2, .34, .7, cloth[(k + (side > 0 ? 0 : 2)) % 4], scene, true); for (const u of [-2.3, 2.3]) box(cx + u, .34 + k * .55, cz, .5, .22, .42, cloth[(k + (side > 0 ? 0 : 2)) % 4]); } low(cx, cz, 4.8, .9, 1.75); });
      for (let i = 0; i < 2; i++) { const x = cx + side * (7.6 + i * 3.6), z = cz - 1.6 - i * .7; raised(gy(x, z), () => { for (const u of [-.75, .75]) box(x + u, .3, z, .5, .6, 3, i ? sun : coral, scene, true); box(x, .72, z, 1.9, .24, 2.4, white); box(x, 1.05, z + .5, 1.6, .5, .16, sky); box(x, .95, z - .9, .7, .4, .7, dark); low(x, z, 2.1, 3, 1.25); }); }
    }
    for (const [i, [x, z]] of ([[-34, 144], [-19.6, 133.4], [-19.4, 142.6], [15.6, 134.4], [19, 142], [26.4, 134.2], [47, 139], [-58, 152], [60, 158]] as const).entries()) umbrella(x, z, i + 1, i % 3 !== 0);
    // The children's play court: a frame with a slide, swings and a spring horse.
    box(-59, 1.4, 128, 2.4, .2, 2.4, sun); for (const dx of [-1.1, 1.1]) for (const dz of [-1.1, 1.1]) box(-59 + dx, 1.4, 128 + dz, .14, 2.8, .14, teal); cone(-59, 3.4, 128, 2, 1.2, coral, 4, Math.PI / 4); const slide = box(-56.6, .8, 128, 3, .14, .8, sky); slide.rotation.z = -.48; low(-58, 128, 5, 2.4, 1.5); box(-62, 2.2, 125, .14, .14, 4, steel); for (const dz of [-1.9, 1.9]) { box(-62, 1.1, 125 + dz, .12, 2.2, .12, steel); solid(-62, 125 + dz, .3, .3); } for (const dz of [-.8, .8]) box(-62, .5, 125 + dz, .5, .08, .5, coral);
    // The bridge's two gates and its cables; hangers carry the deck.
    for (const z of [BRIDGE.from + 1, BRIDGE.to - 1]) { for (const s of [-1, 1]) { round(s * 2.1, 3.4, z, .24, 8.8, wood); solid(s * 2.1, z, .6, .6); } box(0, 7.4, z, 5, .34, .34, wood); box(0, 6.6, z, 4.6, .24, .24, wood); }
    for (const s of [-2.1, 2.1]) {
      const n = 17, z0 = BRIDGE.from + 1, span = BRIDGE.to - BRIDGE.from - 2, sag = (t: number) => 3.9 + 3.8 * (2 * t - 1) ** 2;
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; beam([s, sag(a), z0 + a * span], [s, sag(b), z0 + b * span], .1, wood); if (i) beam([s, sag(a), z0 + a * span], [s * .74, BRIDGE.y - .1, z0 + a * span], .04, wood); }
      for (const [from, to] of [[z0, z0 - 7], [z0 + span, z0 + span + 6]]) { const foot = gy(s * 1.5, to); beam([s, 7.6, from], [s * 1.5, foot + .5, to], .1, wood); round(s * 1.5, foot + .1, to, .2, 1.6, wood); }
    }
    for (let z = BRIDGE.from + 1; z < BRIDGE.to; z += 1) box(0, BRIDGE.y + .02, z, 2.9, .05, .5, z % 2 ? plank : wood);
    // The lookouts' upper tiers and roofs, over the platforms that are climbed to.
    for (const x of TOWERS) { for (const dx of [-2.8, 2.8]) for (const dz of [-2.8, 2.8]) { box(x + dx, 5.4, islet.z + dz, .3, 10.8, .3, wood); solid(x + dx, islet.z + dz, .5, .5); } cone(x, 8.7, islet.z, 5.4, 2, wood, 4, Math.PI / 4); box(x, 9.6, islet.z, 4.4, .24, 4.4, wood); cone(x, 12, islet.z, 4, 1.9, thatch, 4, Math.PI / 4); for (const dx of [-1.7, 1.7]) for (const dz of [-1.7, 1.7]) box(x + dx, 10.4, islet.z + dz, .16, 1.7, .16, wood); }
    sign('PALAWAN BEACH', 0, 5.2, BRIDGE.from - 6.2, 9, 1.1, '#426445').rotation.y = Math.PI; for (const s of [-4.2, 4.2]) { round(s, 2.6, BRIDGE.from - 6, .14, 5.2, wood); solid(s, BRIDGE.from - 6, .3, .3); }
    raised(islet.rise + .33, () => { board(-5, 198, 'x', 'SOUTHERNMOST ISLET'); bench(5, 198); });
  }
  yield;
  // Tanjong, the quiet bay: a beach club with its pool, deckchairs and one bar.
  {
    const deck = { minX: 128, maxX: 146, minZ: 127, maxZ: 134 }; swimmingPool(deck); hut(121.6, 127, 5, 7, 3.2, white, thatch); sign('TANJONG BEACH CLUB', 121.6, 4, 130.7, 8, .9, '#a8492e'); for (const dx of [-1.6, 0, 1.6]) { round(121.6 + dx, .42, 131.6, .22, .84, coral); low(121.6 + dx, 131.6, .45, .45, .85); }
    beachBar(97, 141, 11, 'TANJONG BAR', 3); volleyball(108, 157, 'x'); lifeguard(142, 153); shower(113, 146.4); tramStop(103, 125.4); rack(116, 124.4); for (const [x, z] of [[118, 136], [148, 124], [124, 122.8]] as const) palmTub(x, z, 8, 'coconut'); lamp(119.6, 122.4); lamp(147.4, 137);
    for (const [i, [x, z]] of ([[98, 165], [92, 172], [118, 152], [134, 152], [138, 160], [147, 164]] as const).entries()) umbrella(x, z, i, i % 3 !== 1);
  }
  yield;
  // The breakwater islets: rocks round a hump of sand with palms on it.
  for (const i of SENTOSA_ISLETS) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, front = Math.sin(a) > (i.id === 'palawan' ? .5 : -.4); if (!front) continue; const x = i.x + Math.cos(a) * i.rx * .96, z = i.z + Math.sin(a) * i.rz * .96; const rock = box(x, .2, z, 2.6 + k % 3 * .6, 1.3, 1.9, rampart, scene, true); rock.rotation.set(.2, k * 1.3, .16); if (z < 212) low(x, z, 2.4, 2, .8); }

  // The Sentosa Express. The beam comes over the strait and runs down beside the garden walk to the back of the beach.
  // Each station is a platform at the train's floor under a curved roof, with a stair up from its court; a footbridge
  // joins Imbiah's to the hill (sentosa-express below).
  const R = RAIL_ROUTES.sentosa, P = SENTOSA_PLATFORM;
  const train = new THREE.Group(); train.name = 'sentosa-train';
  {
    box(R.cross, R.railY - .8, (R.min + R.max) / 2, 1.5, 1.6, R.max - R.min, concrete, scene, true); overhead({ minX: R.cross - 3, maxX: R.cross + 3, minZ: R.min, maxZ: R.max }, R.railY - 1.6, R.railY + 5);
    for (let z = R.min + 6; z < R.max; z += 23.4) { if (kerbDistance(R.cross, z) < 1.6 && z > -190) continue; const wet = insideSentosaWater(R.cross, z), foot = wet ? SENTOSA_STRAIT_BANK.bed : 0; box(R.cross, (R.railY - 1.6 + foot) / 2, z, 1.3, R.railY - 1.6 - foot, 1.5, concrete, scene, true); box(R.cross, R.railY - 1.9, z, 3, .7, 1.7, concrete); if (!wet) solid(R.cross, z, 1.5, 1.7); }
    for (let car = 0; car < 3; car++) { box(0, R.railY + 2.2, (car - 1) * 13, 5, 4.4, 12, car % 2 ? pale : cloth[2], train, true); box(0, R.railY + 3, (car - 1) * 13, 5.2, 2, 12.2, glass, train); box(0, R.railY, (car - 1) * 13, 3, 1.6, 9, dark, train); }
    batchRigidMeshes(train, { trackGeometry: geo }); train.position.set(R.cross, 0, railState(R, 0).position); scene.add(train); scene.userData.railRoute = R;
    addRailTerminals({ box, sign }, R, { platform: pale, roof: steel, warning: sun, dark }, [null, null]);
    for (const s of SENTOSA_STATIONS) {
      const z0 = s.z - 21, z1 = s.z + 21, top = P.level + 5.6;
      for (let z = z0 + 2; z <= z1; z += 9.5) { box(P.minX - .5, top / 2, z, .4, top, .4, steel, scene, true); solid(P.minX - .5, z, .5, .5); const rib = box((P.minX + 57) / 2, top + .5, z, 57 - P.minX + 1, .24, .3, steel); rib.rotation.z = .07; }
      const roof = box((P.minX + 56) / 2, top + .8, s.z, 57 - P.minX + 1, .26, 44, white, scene, true); roof.rotation.z = .07; overhead({ minX: P.minX - 1, maxX: 57, minZ: z0 - 1, maxZ: z1 + 1 }, top, top + 1.6);
      box(P.maxX - .3, P.level + .03, s.z, .3, .06, 42, sun); for (const dz of [-14, 15]) raised(P.level, () => bench(P.minX + 1, s.z + dz, 'z'));
      sign(s.name, P.minX - .75, P.level - 1.3, s.z, 16, 1.4, '#285b59').rotation.y = -Math.PI / 2; box(P.minX - .55, P.level - 1.3, s.z, .3, 1.8, 17, teal);
      // The court under the platform: a ticket hall between the piers, fare gates and a map.
      hut(47, s.z - 8, 4, 7, 3.2, glass, white); board(P.minX - 1.6, s.z + 3.4, 'z'); planter(47, s.z + 6, 1.4, 5);
    }
    // Beach Station's plaza: the beach tram waiting at its stop, kiosks, tubs and racks.
    for (let i = 0; i < 3; i++) { box(66, .5, 74 + i * 5, 2.2, .5, 4.4, teal, scene, true); box(66, 2.6, 74 + i * 5, 2.4, .2, 4.6, white, scene, true); for (const dx of [-1, 1]) for (const dz of [-2, 2]) box(66 + dx, 1.6, 74 + i * 5 + dz, .1, 2, .1, steel); for (const dz of [-1.2, .4, 1.8]) box(66, .95, 74 + i * 5 + dz, 2, .5, .3, wood); } low(66, 79, 2.3, 14.4, 2.7);
    hut(34, 72, 1, 1, 2.2, teal, dark); stall(59, 88, 1); stall(59, 68, 2, 'z'); for (const [x, z] of [[72, 68], [72, 90], [57, 93]] as const) palmTub(x, z, 8, 'coconut'); rack(70, 84, 'z'); lamp(60, 64); lamp(38.4, 64); bench(56, 78, 'z');
    for (const [x, z] of [[55.6, -34], [55.6, 4]] as const) palmTub(x, z, 7); bench(55.6, -26, 'z'); rack(55.4, -8, 'z');
  }

  // The golf course: a clubhouse with a deep verandah over its first tee, buggies in a row, and the lawn that carries the
  // practice range.
  {
    const c = SENTOSA_CLUBHOUSE, cc = centre(c); wall(c, 4.4, cream); box(cc.x, 6, cc.z, cc.w - 4, 3, cc.d - 4, white, scene, true); pitched({ ...c, minX: c.minX + 2, maxX: c.maxX - 2, minZ: c.minZ + 2, maxZ: c.maxZ - 2 }, 7.6, 2.6, 'x', terra, 1.6); box(cc.x, 1.9, c.maxZ + .14, cc.w - 6, 2.8, .28, glass);
    box(cc.x, 3.8, c.maxZ + 2.4, cc.w, .3, 5, terra, scene, true); overhead({ minX: c.minX, maxX: c.maxX, minZ: c.maxZ, maxZ: c.maxZ + 4.9 }, 3.6, 4); for (let x = c.minX + 1; x <= c.maxX; x += 7) post(x, c.maxZ + 4.4, 3.7, white, .18); for (const dx of [-9, -2, 5]) table(cc.x + dx, c.maxZ + 2.4, wood); sign('GOLF CLUB', cc.x, 3.8, c.maxZ + 5, 9, .9, '#2f5140');
    for (let i = 0; i < 4; i++) { const x = 104 + i * 2.6; box(x, .55, -35.6 + 3.2, 1.3, .6, 2.2, white); box(x, 1.7, -32.4, 1.4, .1, 2.2, cream); for (const dx of [-.6, .6]) box(x + dx, 1.2, -32.4, .06, 1, 1.8, dark); low(x, -32.4, 1.4, 2.2, 1.7); }
    for (const [x, z] of [[104, 14], [151, 26], [147, 84]] as const) { round(x, 1.3, z, .04, 2.6, white); box(x + .4, 2.3, z, .8, .5, .04, coral); } bench(100, 0.6); bench(140, -0.6); planter(131.6, -10.6, 4, 1.4); lamp(98.6, -10);
  }

  // Sentosa Cove. The marina is a basin behind quay walls with pontoons down its middle and yachts at the fingers; a
  // timber quay runs round it with bollards, lamps and seats, and a row of restaurants stands at its head.
  {
    const M = SENTOSA_MARINA;
    for (const [x, z, w, d] of [[M.minX - .3, 147, .9, 119], [M.maxX + .3, 147, .9, 119], [206, M.minZ - .3, 21, .9], [231, M.minZ - .3, 21, .9]] as const) { box(x, -.6, z, w, 2, d, concrete); box(x, 1, z, w > d ? w : .1, .1, w > d ? .1 : d, steel); box(x, .72, z, w > d ? w : .08, .08, w > d ? .08 : d, steel); low(x, z, w, d, 1.1); for (let k = -Math.floor(Math.max(w, d) / 2) + 1; k < Math.max(w, d) / 2; k += 6) box(x + (w > d ? k : 0), .7, z + (w > d ? 0 : k), .14, .7, .14, steel); }
    for (const p of SENTOSA_PONTOONS) { const c = centre(p); box(c.x, SENTOSA_PONTOON_LEVEL - .65, c.z, c.w, 1.3, c.d, plank, scene, true); }
    for (let z = 98; z < 192; z += 12) for (const x of [216.2, 220.8]) { round(x, .4, z, .22, 3.6, white); }
    for (let z = 100; z < 190; z += 24) { round(217.2, 1, z, .14, 1.2, dark); box(217.2, 1.66, z, .4, .2, .4, cream); }
    /** A yacht: a white hull with a raked bow, a cabin with dark glass, a mast on every other one. */
    const yacht = (x: number, z: number, long: number, out: 1 | -1, n: number) => { box(x, .55, z, long, 1.3, 3.2, white, scene, true); const bow = box(x + out * (long / 2 + .7), .7, z, 2.4, 1, 2.3, white); bow.rotation.y = Math.PI / 4; box(x, .1, z, long + .1, .3, 3.3, n % 2 ? teal : dark); box(x - out * long * .1, 1.8, z, long * .5, 1.2, 2.3, n % 3 ? white : cream, scene, true); box(x - out * long * .1, 1.9, z, long * .52, .5, 2.4, dark); if (n % 2) { round(x + out * .6, 7, z, .1, 11, steel); box(x - out * long * .16, 3, z, long * .42, .18, .18, cream); } else box(x - out * long * .16, 3, z, long * .3, .12, 2.2, white); kit.obstacles.push({ minX: x - long / 2 - 1, maxX: x + long / 2 + 1, minZ: z - 1.6, maxZ: z + 1.6, minY: 0, maxY: 2.4 }); };
    [[207, 117.4], [207, 108.4], [207, 132.6], [207, 141.6], [207, 156.6], [207, 165.6]].forEach(([x, z], n) => yacht(x, z, 9 + n % 3 * 1.6, -1, n)); [[230, 118.8], [230, 127.6], [230, 142.8], [230, 151.6], [230, 166.6], [230, 175.8]].forEach(([x, z], n) => yacht(x, z, 9.6 + n % 2 * 1.6, 1, n + 1));
    for (const [i, x] of [193, 205, 228, 240].entries()) { hut(x, 74, 9, 5, 3.6, i % 2 ? pale : cream, i % 2 ? teal : terra); box(x, 1.8, 76.6, 7, 2.6, .24, shopGlass); box(x, 3, 78, 9, .16, 3, cloth[i], scene, true); overhead({ minX: x - 4.5, maxX: x + 4.5, minZ: 76.5, maxZ: 79.5 }, 2.9, 3.3); for (const dx of [-3, 3]) table(x + dx, 78.4, wood); } sign('MARINA', 218.5, 4.2, 84, 7, 1.2, '#2f4a56'); for (const dx of [-3.6, 3.6]) { round(218.5 + dx, 2.4, 84, .16, 4.8, white); solid(218.5 + dx, 84, .4, .4); }
    for (const z of [100, 130, 160, 190]) { lamp(190.4, z); lamp(248, z - 8); bench(190.6, z + 12, 'z'); bench(247.6, z + 4, 'z'); } for (const [x, z] of [[216, 73], [188.4, 90], [248, 90]] as const) palmTub(x, z, 8);
  }
  yield;
  // The cove's villas: two storeys of white and stone with a flat roof, a car porch over the drive, a timber screen and
  // a pool behind.
  SENTOSA_VILLAS.forEach((h, index) => {
    const F = SENTOSA_VILLA, f = frame(h), a = F.front / 2, d = F.deep / 2, g = F.garden, side = index % 2 ? 1 : -1, tone = [white, cream, stone][index % 3];
    f.put(0, 1.8, 0, F.front - .8, 3.6, F.deep, tone, true); f.put(side * .8, 5.3, .6, F.front - 2.6, 3.2, F.deep - 1.6, white, true); f.stand(-a + .4, a - .4, -d, d); f.put(0, 3.75, .3, F.front, .3, F.deep + 1.6, stone, true); f.put(side * .8, 7.1, .6, F.front - 1.4, .3, F.deep, index % 2 ? terra : dark, true);
    f.put(side * .8, 5.3, d - .1, F.front - 5, 2.2, .24, glass); f.put(-side * 2.6, 1.8, d + .12, 4, 2.4, .24, glass); f.put(-side * 5, 1.8, d + .2, .8, 3.2, .3, wood); for (let k = 0; k < 5; k++) f.put(side * (a - 2.6) - k * .3, 5.3, d + .3, .12, 2.6, .12, wood); f.put(0, 5.2, -d + 1.2, 6, 2, .24, glass);
    f.put(side * 2.6, 2.9, d + g / 2, 4.8, .25, g - .2, stone, true); for (const u of [side * .5, side * 4.7]) { f.put(u, 1.45, d + g - .5, .3, 2.9, .3, tone); f.stand(u - .2, u + .2, d + g - .7, d + g - .3); }
    if (index % 2 === 0) { f.put(side * 2.6, .85, d + g / 2 - .2, 1.9, 1.1, 4.2, [dark, coral, white][index % 3], true); f.put(side * 2.6, 1.55, d + g / 2 - .4, 1.7, .5, 2.2, dark); f.stand(side * 2.6 - .95, side * 2.6 + .95, d + g / 2 - 2.3, d + g / 2 + 1.9); }
    f.put(-side * 2.75, .6, d + g, F.front - 5.5, 1.2, .3, tone); f.stand(-side * 2.75 - (F.front - 5.5) / 2, -side * 2.75 + (F.front - 5.5) / 2, d + g - .15, d + g + .15, 1.2); f.put(-side * 2.75, 1, d + g - .7, F.front - 6.5, .8, .8, leaf);
  });
  yield;
  // Siloso Point: the Skywalk's stair tower stands in the wood by Siloso Road, and its deck runs through the treetops to
  // the fort's upper battery (sentosa-skywalk below). A shelter and boards stand along the walk to the beach hotel.
  const W = SENTOSA_SKYWALK;
  {
    for (const dx of [-4.6, 4.6]) for (const z of [-26.4, -9]) { box(W.x + dx, 10, z, .5, 20, .5, steel, scene, true); solid(W.x + dx, z, .7, .7); } for (const y of [4.25, 8.5, 12.75, 17]) for (const dx of [-4.6, 4.6]) box(W.x + dx, y - .5, -17.7, .3, .3, 17, steel); box(W.x, 20.2, -17.7, 10.6, .3, 19.2, teal, scene, true);
    for (let z = -40; z > -104; z -= 15) { const base = gy(W.x, z); if (B.height - base < 3) continue; for (const s of [-1, 1]) beam([W.x + s * 1.6, base, z], [W.x + s * 1.2, B.height - .3, z], .2, steel); box(W.x, B.height - .6, z, 3.8, .3, .3, steel); raised(base, () => low(W.x, z, 3.6, .6, B.height - base - .8)); }
    sign('FORT SILOSO SKYWALK', W.x + 4.9, 3.4, -18.5, 10, 1.1, '#426445').rotation.y = Math.PI / 2; board(-184.6, -26, 'x'); bench(-186.5, -18.6); hut(-206.6, -14, 3, 3, 2.7, white, teal); rack(-183.4, -31.4);
    shelter({ minX: -205, maxX: -199.6, minZ: 24, maxZ: 28 }, 2.8, wood, teal); board(-166, -14.4, 'x', 'SILOSO POINT');
  }

  // Bus stops and lamps along the roads.
  {
    const stop = (id: string, x: number, z: number, side: 1 | -1) => {
      const road = roadLines.find(r => r.id === id)!, line = road.line; let best = { d: Infinity, x, z, tx: 1, tz: 0 };
      for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best.d) best = { d, x: ax + dx * t, z: az + dz * t, tx: dx / l, tz: dz / l }; }
      const nx = -best.tz * side, nz = best.tx * side, reach = road.half + 1.4, f = frame({ x: Math.round((best.x + nx * reach) * 10) / 10, z: Math.round((best.z + nz * reach) * 10) / 10, turn: Math.round(Math.atan2(nx, -nz) * 180 / Math.PI) });
      f.put(0, 1.2, 0, 7, 2.4, .3, glass); f.stand(-3.5, 3.5, -.15, .15); f.put(0, 2.6, 1.1, 7.6, .2, 2.6, coral); f.put(0, .45, .8, 5, .1, .5, wood);
    };
    stop('artillery-avenue', -46, -112, 1); stop('siloso-road', -140, 26, 1); stop('siloso-road', -148, 66, -1); stop('beach-view', 84, 14, 1); stop('allanbrooke-road', 160, -34, -1); stop('allanbrooke-road', 168, 72, 1); stop('resort-drive', 236, -108, 1);
  }

  // Trees. The two hills and Siloso Point are thick with jelutong, jelawai and tembusu over tree ferns and cycads, off
  // the paths, each rooted at the ground's own height; the lookout keeps a view south over the beaches. Coconut palms
  // lean along the sand (the reviewed views of Palawan), and rain trees stand behind the pavements.
  {
    const hash = (x: number, z: number) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (const i of SENTOSA_ISLETS) for (let k = 0; k < (i.id === 'palawan' ? 9 : 3); k++) { const a = k * 2.4 + i.x, r = i.id === 'palawan' ? .74 : .4, x = i.x + Math.cos(a) * i.rx * r, z = i.z + Math.sin(a) * i.rz * r; if (i.id === 'palawan' && (Math.abs(x) < 5 || TOWERS.some(t => Math.hypot(t - x, z - i.z) < 5.6) || Math.abs(x) < 16 && Math.abs(z - i.z) < 2.4)) continue; palm(x, z, 8 + k % 3, 'coconut', true); }
    for (let i = 2; i < SENTOSA_SOUTH_SHORE.length - 2; i++) { const [x, z] = SENTOSA_SOUTH_SHORE[i]; if (Math.abs(x) > 246 || i % 2 && hash(x, z) < .3) continue; const off = 15 + hash(z, x) * 9, [ax, az] = SENTOSA_SOUTH_SHORE[i - 1], [bx, bz] = SENTOSA_SOUTH_SHORE[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, inset = x > 146 ? off * .5 : off; palm(x + (bz - az) / l * inset, z - (bx - ax) / l * inset, 9 + hash(x, z) * 4); }
    for (let gx = -250; gx < 30; gx += 6.5) for (let gz = -188; gz < 98; gz += 6.5) {
      if (gz === -188) yield 'wood';
      const tx = gx + (hash(gx, gz) - .5) * 5, tz = gz + (hash(gz, gx) - .5) * 5, wood = insideOutline(SENTOSA_WEST_WOOD, tx, tz);
      if (!insideImbiah(tx, tz) && !insideOutline(SENTOSA_FORT_FOOT, tx, tz) && !wood) continue;
      if (wood && hash(gx + 9, gz) < .35) continue;
      // The lookouts see south over the beaches: nothing tall stands in that view for sixty metres down the slope.
      { const dx = tx - S.x, dz = tz - S.z, d = Math.hypot(dx, dz); if (d > S.clearing && d < 64 && (dx * .16 + dz * .987) / d > .9) continue; }
      { const dx = tx - DECK.x, dz = tz - DECK.z, d = Math.hypot(dx, dz); if (d < 46 && dz / (d || 1) > .78) continue; }
      { const dx = tx + 6, dz = tz - 24, d = Math.hypot(dx, dz); if (d < 46 && dz / (d || 1) > .9) continue; }
      if (Math.hypot(tx - B.x, tz - B.z) < 24) continue;
      const pick = Math.floor(hash(gx + 3, gz - 7) * 10), tall = 10 + hash(gx - 1, gz + 5) * 7;
      if (pick < 8) shade(tx, tz, pick < 3 ? tall + 3 : tall, pick < 4 ? 'jelutong-young' : pick < 7 ? 'jelawai-jaha' : 'tembusu', false, 5.5);
      else palm(tx, tz, pick === 8 ? 3 + hash(gx, gz + 1) * 2 : 1.8, pick === 8 ? 'tree-fern' : 'cycad');
    }
    for (const [n, street] of roads.entries()) { yield 'street trees'; const offset = street.width / 2 + streetPavement(street) + 2.6, beach = street.id.endsWith('beach-walk'); along(planPath(street, 3), beach ? 13 : 21, 11, (px, pz, nx, nz, _yaw, k) => { const side = k % 2 ? 1 : -1, x = px + nx * offset * side, z = pz + nz * offset * side; if (beach) palm(x, z, 9 + k % 3); else shade(x, z, 9 + k % 3, n % 2 ? 'yellow-rain-tree' : 'rain-tree'); }); }
    for (let gx = -248; gx < 250; gx += 16) for (let gz = -204; gz < 200; gz += 16) {
      if (gz === -204) yield 'trees';
      const tx = gx + (hash(gx, gz) - .5) * 9, tz = gz + (hash(gz, gx) - .5) * 9; if (gy(tx, tz) > .05 && tz < 100) continue;
      if (tz > 104) palm(tx, tz, 8 + hash(gx, gz) * 4); else shade(tx, tz, 8 + Math.abs(gx + gz) % 5, (gx + gz) % 3 ? 'rain-tree' : 'yellow-rain-tree', false, 8);
    }
  }

  // Beyond the district's edges, out of anyone's reach: the mainland across the strait, with the boardwalk and the
  // Express's beam running on to it, and two low islands out to sea.
  {
    const far = (name: string, xs: number[], zs: number[], height: (x: number, z: number) => number, tones: [string, string]) => {
      const positions: number[] = [], colors: number[] = [], indices: number[] = [], a = new THREE.Color(tones[0]), b = new THREE.Color(tones[1]);
      zs.forEach((z, j) => xs.forEach((x, i) => { const y = height(x, z), tone = a.clone().lerp(b, .5 + .5 * Math.sin(x * .13 + z * .21) * Math.cos(x * .07 - z * .11)); positions.push(x, y, z); colors.push(tone.r, tone.g, tone.b); if (i + 1 < xs.length && j + 1 < zs.length) { const n = j * xs.length + i; indices.push(n, n + xs.length, n + 1, n + xs.length + 1, n + 1, n + xs.length); } }));
      const g = geo(new THREE.BufferGeometry()); g.setIndex(indices); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.computeVertexNormals();
      const m = mat('#ffffff', .97); m.vertexColors = true; m.flatShading = true;
      const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.raycast = () => {}; mesh.userData.coverMetricIgnore = mesh.userData.boundaryScenery = mesh.userData.noShadowCast = true; scene.add(mesh);
    };
    const range = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
    far('mainland-far', range(-520, 520, 40), range(-620, -340, 20), (x, z) => Math.min(1, Math.max(0, (-346 - z) / 30)) * (3 + 46 * Math.exp(-(((x + 330) / 170) ** 2 + ((z + 520) / 90) ** 2)) + 3 * Math.sin(x * .03)) - 1.4, ['#4c7343', '#7b9a5c']);
    far('islands-far', range(-420, 420, 30), range(560, 680, 20), (x, z) => 16 * Math.exp(-(((x + 210) / 110) ** 2 + ((z - 620) / 34) ** 2)) + 11 * Math.exp(-(((x - 190) / 90) ** 2 + ((z - 630) / 30) ** 2)) - 2, ['#4f7a48', '#7b9a5c']);
    box(108, -.05, -290, 14, .18, 94, plank); box(R.cross, R.railY - .8, -292, 1.5, 1.6, 104, concrete); for (const z of [-262, -300, -334]) { box(R.cross, 3, z, 1.3, 9, 1.5, concrete); for (const dx of [-5, 5]) box(108 + dx, -1.2, z, .6, 2.2, .6, wood); }
    for (const [x, w, h] of [[-130, 70, 26], [-20, 46, 44], [70, 80, 20], [180, 34, 62], [226, 34, 54], [330, 60, 30]] as const) { box(x, h / 2, -372, w, h, 24, pale); box(x, h + .6, -372, w + 2, 1.2, 26, stone); for (let y = 6; y < h - 2; y += 5) box(x, y, -359.8, w - 5, 2.2, .4, glass); }
  }

  const pedestrians = ['#eae8da', '#72a0b2', '#c96a4a', '#d8b24a'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(6 + index * 6, -165, shirt, skin, dark), walker(-60 + index * 30, 125, shirt, skin, dark)]);
  const car = kit.car(mat('#8aa3ac'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(SENTOSA_STAMPS, orange);
  stamps.forEach((ring, i) => { ring.position.y += gy(SENTOSA_STAMPS[i].x, SENTOSA_STAMPS[i].z); });
  scene.userData.districtFeatures = ['boardwalk-over-the-strait', 'globe-plaza-fountain', 'oceanarium-tank-passage', 'balconied-resort-hotels', 'studio-park-gate-and-coaster', 'imbiah-wooded-hill', 'cable-car-station-and-cabins', 'hilltop-lookout-deck', 'luge-track', 'garden-walk-pavilions', 'fort-siloso-batteries-and-tunnel', 'fort-siloso-skywalk', 'gun-parapets', 'sentosa-express-monorail', 'three-curved-beach-bays', 'breakwater-islets', 'palawan-suspension-bridge', 'thatched-beach-bars', 'marina-pontoons-and-yachts', 'cove-villas'];
  scene.userData.referenceFeatures = ['palawan-suspension-bridge', 'palawan-paired-roofed-lookouts', 'palawan-palm-lined-sand-shore'];
  scene.userData.groundDesign = { type: 'authored-hills-and-curved-beaches', surveyed: false, sources: ['docs/SENTOSA.md'] };
  captureRainReceivers(scene);
  yield;
  // Levolution (docs/LEVOLUTION.md): the tide comes up over Palawan's promenade and court, between the two teams' ends.
  stageFlood(kit, 'beach-tide', [{ minX: -26, maxX: 30, minZ: 108, maxZ: 126 }], '#68bdb6');
  yield;
  // A steel shade beside the magazine on the fort's upper battery comes down (the fort's arena), and one between the
  // benches on the north side of Imbiah's summit (the large arena).
  stageCanopy(kit, 'battery-shade', B.x + 10.1, B.z - .6, 4, 5, B.height);
  stageCanopy(kit, 'summit-shade', S.x - .2, S.z - 9.6, 5.2, 4.4, S.height);
  yield;
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors and
  // whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('sentosa', [SENTOSA_SPAWN, ...SENTOSA_STAMPS, ...arenaPoints('sentosa')]);
  const fits = (x: number, z: number, r: number) => onLand(x, z) && !keepClear.some(k => within(k, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  streetGround.trees.forEach((t, i) => { if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) palm(t.x, t.z, 8 + t.species, 'royal', true); });
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }

  const places: VerticalPlace[] = [
    { id: 'sentosa-express', name: 'Sentosa Express stations', note: 'Three platforms at the monorail\'s floor with a stair up from each court, and a footbridge from Imbiah\'s to the hill; authored dimensions.',
      floors: [...SENTOSA_STATIONS.flatMap(s => { const end = s.stair[1], dir = Math.sign(end - s.stair[0]); return [
        { id: `${s.id}-platform`, x: (P.minX + P.maxX) / 2, z: s.z, y: P.level, width: P.maxX - P.minX, depth: 42, supports: false, color: '#c9c3b4' },
        { id: `${s.id}-landing`, x: (40.4 + P.minX) / 2, z: end + dir * 1.8, y: P.level, width: P.minX - 40.4, depth: 3.6, supports: false, color: '#c9c3b4' }]; }),
        { id: 'footbridge', x: (SENTOSA_STATION_BRIDGE.toX + P.minX) / 2, z: SENTOSA_STATION_BRIDGE.z, y: P.level, width: P.minX - SENTOSA_STATION_BRIDGE.toX, depth: SENTOSA_STATION_BRIDGE.half * 2, supports: false, color: '#a07f58' }],
      connections: [...SENTOSA_STATIONS.map(s => ({ id: `${s.id}-stair`, from: { x: 42.2, y: 0, z: s.stair[0] }, to: { x: 42.2, y: P.level, z: s.stair[1] }, width: 3.4, stairs: true, color: '#bcb6a8' })),
        { id: 'hill-ramp', from: { x: SENTOSA_STATION_BRIDGE.toX, y: P.level, z: SENTOSA_STATION_BRIDGE.z }, to: { x: SENTOSA_STATION_BRIDGE.hillX, y: gy(SENTOSA_STATION_BRIDGE.hillX, SENTOSA_STATION_BRIDGE.z), z: SENTOSA_STATION_BRIDGE.z }, width: SENTOSA_STATION_BRIDGE.half * 2, color: '#a07f58' }] },
    { id: 'sentosa-lookout', name: 'Imbiah Lookout', note: 'A roofed deck over the summit\'s south side, looking down to the beaches; authored.',
      floors: [{ id: 'deck', x: DECK.x, z: DECK.z, y: DECK.y, width: DECK.w, depth: DECK.d, supports: false, color: '#a07f58' }],
      connections: [{ id: 'stair', from: { x: DECK.x + DECK.w / 2 + 6.1, y: S.height, z: DECK.z }, to: { x: DECK.x + DECK.w / 2, y: DECK.y, z: DECK.z }, width: 2.6, stairs: true, color: '#a07f58' }] },
    { id: 'sentosa-tunnel', name: 'Upper battery over the tunnel', note: 'The battery\'s floor where it carries over the fort\'s tunnel; authored.',
      floors: [{ id: 'roof', x: (T.from + T.to) / 2, z: T.z, y: B.height, width: T.to - T.from, depth: T.half * 2 + 1.6, rails: false, supports: false, color: '#b0a992' }], connections: [] },
    { id: 'sentosa-skywalk', name: 'Fort Siloso Skywalk', note: 'A stair tower in the wood and a deck through the treetops to the fort\'s upper battery; height and length are compressed.',
      floors: [...([[4.25, -10.9], [8.5, -24.6], [12.75, -10.9]] as const).map(([y, z], i) => ({ id: `landing-${i + 1}`, x: W.x, z, y, width: 8.4, depth: 3.2, supports: false, color: '#bcb6a8' })),
        { id: 'top', x: W.x, z: -24.6, y: B.height, width: 8.4, depth: 3.2, supports: false, color: '#bcb6a8' }, { id: 'deck', x: W.x, z: (-26.2 - 102.6) / 2, y: B.height, width: W.width, depth: 102.6 - 26.2, supports: false, color: '#a07f58' }],
      connections: [[-2.6, -23, -12.5, 0], [2.6, -12.5, -23, 4.25], [-2.6, -23, -12.5, 8.5], [2.6, -12.5, -23, 12.75]].map(([dx, z0, z1, y], i) => ({ id: `flight-${i + 1}`, from: { x: W.x + dx, y, z: z0 }, to: { x: W.x + dx, y: y + 4.25, z: z1 }, width: 2.8, stairs: true, color: '#bcb6a8' }) as VerticalPlace['connections'][number]).concat([
        { id: 'battery-end', from: { x: W.x, y: B.height, z: -102.6 }, to: { x: W.x, y: gy(W.x, -106.4) + .05, z: -106.4 }, width: W.width, color: '#a07f58' }]) },
    { id: 'sentosa-palawan', name: 'Palawan suspension bridge and lookouts', note: 'The suspension bridge over the lagoon and the paired roofed lookouts on the islet, each climbed by a stair; elevation and span are authored.',
      floors: [{ id: 'bridge', x: 0, z: (BRIDGE.from + BRIDGE.to) / 2, y: BRIDGE.y, width: BRIDGE.half * 2, depth: BRIDGE.to - BRIDGE.from, supports: false, color: '#a07f58' },
        ...TOWERS.map((x, i) => ({ id: `lookout-${i + 1}`, x, z: islet.z, y: 4.5, width: 6.2, depth: 6.2, supports: false, color: '#a07f58' }))],
      connections: [{ id: 'beach-ramp', from: { x: 0, y: gy(0, BRIDGE.from - 5.8), z: BRIDGE.from - 5.8 }, to: { x: 0, y: BRIDGE.y, z: BRIDGE.from }, width: BRIDGE.half * 2, color: '#a07f58' },
        { id: 'islet-ramp', from: { x: 0, y: BRIDGE.y, z: BRIDGE.to }, to: { x: 0, y: gy(0, BRIDGE.to + 8), z: BRIDGE.to + 8 }, width: BRIDGE.half * 2, color: '#a07f58' },
        ...TOWERS.map((x, i) => ({ id: `lookout-stair-${i + 1}`, from: { x: Math.sign(x) * 5, y: gy(Math.sign(x) * 5, islet.z + 1.1), z: islet.z + 1.1 }, to: { x: x - Math.sign(x) * 3.1, y: 4.5, z: islet.z + 1.1 }, width: 2.6, stairs: true, color: '#a07f58' }))] },
  ];
  const world = withVerticalPlaces(yield* kit.finishSteps({
    car, stamps,
    // A material some of whose boxes cast a shadow has all of them cast one, so that it is one draw and not two.
    beforeBatch() {
      const casting = new Set<string>(), plain = scene.children.filter((child): child is THREE.Mesh => child instanceof THREE.Mesh && !Array.isArray(child.material) && (child.geometry.type === 'BoxGeometry' || child.geometry.type === 'CylinderGeometry'));
      const key = (mesh: THREE.Mesh) => `${mesh.geometry.uuid}:${(mesh.material as THREE.Material).uuid}`;
      for (const mesh of plain) if (mesh.castShadow) casting.add(key(mesh));
      // The ground cover lays every low level piece flat on the ground, for paving's sake (ground-cover.ts). A bench, a
      // planter, a lounger or a car's underside has to stand, and a piece the least bit out of level is left alone.
      const size = new THREE.Box3();
      for (const mesh of plain) if (mesh.material !== plank && Math.abs(mesh.rotation.x) + Math.abs(mesh.rotation.z) < 1e-6) {
        size.setFromObject(mesh); if (size.max.y > .24 && size.max.y <= .61) mesh.rotation.z = 2e-4;
      }
      for (const mesh of plain) if (casting.has(key(mesh))) mesh.castShadow = true;
    },
    animate(time: number) {
      sea.water.userData.setTime(time);
      train.position.z = railState(R, time).position;
      cabins.forEach((cabin, i) => { const u = (time * .012 + i / cabins.length * 2) % 2, out = u < 1, p = cableAt(out ? u : 2 - u); cabin.position.set(p.x + (out ? 2.6 : -2.6), p.y, p.z); });
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -70 + ((time * 1.2 + index * 21) % 140); person.position.z = 125 + (person.position.x / 46) ** 2 * 5; person.rotation.y = -Math.PI / 2; }
        else { person.position.x = 4 + ((time * 1.1 + index * 9) % 44); person.rotation.y = -Math.PI / 2; }
        person.position.y = gy(person.position.x, person.position.z);
      });
    },
  }), places);
  const dispose = world.dispose;
  world.dispose = () => { sea.dispose(); streetGround.dispose(); terrain.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(tx => tx.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
