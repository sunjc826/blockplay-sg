import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { clearOfPassages } from './passages';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RAIL_ROUTES } from './rail-routes';
import { addRailTerminals } from './rail-stations';
import { PUNGGOL_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalRoutes } from './vertical-routes';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageFlood, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { slabPoint } from './yishun-layout';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { distanceToWaterway, insidePunggolWater, punggolBasin, punggolWaterRows, shoreAt, waterwayOffset, PUNGGOL_AREAS, PUNGGOL_BRIDGES, PUNGGOL_CARPARKS, PUNGGOL_CHANNEL, PUNGGOL_COURTS, PUNGGOL_FIELD, PUNGGOL_HAWKER, PUNGGOL_HUB, PUNGGOL_INTERCHANGE, PUNGGOL_JETTY, PUNGGOL_JEWEL, PUNGGOL_KERBED, PUNGGOL_LAND, PUNGGOL_LILY_POND, PUNGGOL_LILY_POND_OUTLINE, PUNGGOL_LOOKOUT, PUNGGOL_MALL, PUNGGOL_MALL_COURT, PUNGGOL_MALL_FLOORS, PUNGGOL_PADDOCK, PUNGGOL_PLAY, PUNGGOL_POINT_PLAZA, PUNGGOL_RIVIERA, PUNGGOL_SAFRA, PUNGGOL_SCHOOL, PUNGGOL_SETTLEMENT, PUNGGOL_SHORE_LINE, PUNGGOL_SLABS, PUNGGOL_SLAB_FOOT, PUNGGOL_STABLE, PUNGGOL_STATION, PUNGGOL_STREETS, PUNGGOL_STREET_LAND, PUNGGOL_TOWN_SQUARE, PUNGGOL_WATERWAY_LINE, PUNGGOL_WATERWAY_OUTLINE, roadBridgeHalf, type PunggolSlab, type Rect } from './punggol-layout';
export { PUNGGOL_MAP_ROADS } from './punggol-layout';

// On the town square in front of Waterway Point, looking north over the waterway at the Adventure Bridge.
export const PUNGGOL_SPAWN = { x: 10, z: -33, yaw: 0 };
export const PUNGGOL_BOUNDS = { minX: -255, maxX: 255, minZ: -230, maxZ: 215, groundHeight: PUNGGOL_KERBED.height };
export { PUNGGOL_STAMPS } from '../data/region-stamps.ts';
/** Where the waterway comes over its south bank in a match: the promenade west of Punggol Road and the lawn behind it. */
/** How far north the strait is drawn: past the district's edge, where the edge scenery carries it on. */
const PUNGGOL_SEA_EDGE = -262;
const FLOOD_ZONES = [{ minX: -200, maxX: -132, minZ: -32, maxZ: -6 }];

/**
 * An authored, compressed Punggol, rebuilt in December 2026 from the `waterway-town` level plan
 * (src/plans/punggol-waterway-town.ts). North is -z. My Waterway @ Punggol bends across the whole town between planted
 * banks, with a promenade each side and seven crossings; Waterway Point and the town square stand on its south bank
 * with the station, the bus interchange and One Punggol behind them; the LRT runs north over the water on its viaduct;
 * precincts of flats with roof gardens fill the rest; and Punggol Promenade follows the strait along the north edge
 * to Punggol Point and its jetty. The ground is data in punggol-layout.ts. The flats keep the olive and white bands
 * and the mall its louvred street front and screened flats above, the two reviewed features. Everything else is drawn
 * from general knowledge (docs/PUNGGOL.md).
 */
export function buildPunggolScene() { return takeAllSteps(buildPunggolSteps()); }
/** `buildPunggolScene`, able to stop between its parts. */
export function* buildPunggolSteps() {
  const kit = createSceneKit({ look: 'heartland',
    background: '#c8dce6', fogNear: 300, fogFar: 920,
    sun: { x: -150, y: 215, z: 130 }, shadow: { extent: 270, far: 700 },
    hemisphere: { sky: '#f4fafd', ground: '#757a66', intensity: 1.86 },
    module: true,
  });
  const { scene, box, cylinder, beam, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#eae8da');
  const sea = kit.water('#4e8ba1'), canal = kit.water('#4a8794'), pond = kit.water('#5d8f86');
  const concrete = mat('#adaca2'), pale = mat('#e5dfd1'), stone = mat('#b5b4ab'), dark = mat('#37444b');
  const glass = mat('#6f95a6', 0.22, 0.32), steel = roundMetalBars(mat('#b0b8bb', 0.28, 0.55)), wood = mat('#7b6148'), plank = mat('#9c7c57');
  const leaf = mat('#48733f'), lawn = mat('#8ba76c'), orange = mat('#f0a044'), skin = mat('#b18c71'), teal = mat('#2f6b78'), rust = mat('#a8563a');
  const red = mat('#c23b2e'), busGreen = mat('#5d9a4a'), gold = mat('#d9b04c');
  const cobble = concrete, lily = leaf, horse = wood;
  // September 2022 precinct preview: olive walls and pale horizontal bands (a reviewed feature).
  const panels = ['#bec7a3', '#e2e5d8', '#c6cdae', '#e2e5d8', '#b6c194'].map(color => mat(color));
  const cladding = mat('#65808a'), balcony = white;
  // Every shop under the flats, in the mall and at the Settlement is a run of shop units (world-night-lights).
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['kopitiam', 'provisionShop', 'clinic', 'salon', 'tuition', 'bakery'];

  // Ground. The town is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways a
  // kerb down, with kerbs, verges, footways and road paint, on over the waterway on the two road bridges. Every square
  // and walk of the plan is laid flat on the grass and, like the grass, stops at the kerb (punggol-layout.ts). Flat
  // layers a few centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, PUNGGOL_KERBED, {
    key: 'punggol', land: PUNGGOL_STREET_LAND, tarmac: mat('#575d61', .9), water: insidePunggolWater,
    within: (x, z) => Math.abs(x) < 253 && z < 213 && z > -228,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const turf = layer('#9db476', 1), sand = layer('#d8cda6', 1), square = layer('#c9c2b0', 2), pavement = layer('#bdbcae', 3), lane = layer('#d8cfb6', 4), laterite = layer('#b7714f', 4), oldRoad = layer('#77797a', 4), rubber = layer('#b06a4a', 4), tarmac = layer('#575d61', 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  // The land is one sheet with the waterway and the lily pond cut out of it. The strait lies beyond its north edge.
  {
    const land = shapeOf(PUNGGOL_LAND); land.holes.push(shapeOf(PUNGGOL_WATERWAY_OUTLINE), shapeOf(PUNGGOL_LILY_POND_OUTLINE));
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#7d9761'));
    // Its outline, with the water and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
    // The strait and the bed under it, both following the shore: sand that shelves from under the rocks to silt nine
    // metres out, and a flat floor from there to past the horizon, under the edge scenery's sea as well. With a bed
    // of its own the strait is water over a basin the district carved (water-beds), so none is generated for it:
    // one laid under the whole of the edge's sea would be most of a hundred thousand faces. The lily pond is a
    // different water, and gets the generated bed.
    const shore = PUNGGOL_SHORE_LINE.filter(([x]) => Math.abs(x) <= 264), positions: number[] = [], floor: number[] = [], tones: number[] = [], indices: number[] = [];
    const sandy = new THREE.Color('#b9ab86'), silt = new THREE.Color('#6f7462');
    shore.forEach(([x, z], i) => {
      positions.push(x, .02, z, x, .02, z - 9, x, .02, PUNGGOL_SEA_EDGE); floor.push(x, -.34, z + .4, x, -1.7, z - 9, x, -1.7, PUNGGOL_SEA_EDGE);
      tones.push(sandy.r, sandy.g, sandy.b, silt.r, silt.g, silt.b, silt.r, silt.g, silt.b);
      if (i) { const n = i * 3; indices.push(n - 3, n, n - 2, n - 2, n, n + 1, n - 2, n + 1, n - 1, n - 1, n + 1, n + 2); }
    });
    const far = floor.length / 3; floor.push(-1600, -1.74, -1400, 1600, -1.74, -1400, 1600, -1.74, PUNGGOL_SEA_EDGE + 6, -1600, -1.74, PUNGGOL_SEA_EDGE + 6); for (let i = 0; i < 4; i++) tones.push(silt.r, silt.g, silt.b);
    const strait = geo(new THREE.BufferGeometry()); strait.setIndex(indices); strait.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); strait.computeVertexNormals();
    const seabed = geo(new THREE.BufferGeometry()); seabed.setIndex([...indices, far, far + 1, far + 2, far, far + 2, far + 3]);
    seabed.setAttribute('position', new THREE.Float32BufferAttribute(floor, 3)); seabed.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3)); seabed.computeVertexNormals();
    const bedTone = mat('#ffffff', .96); bedTone.vertexColors = true;
    const bed = new THREE.Mesh(seabed, bedTone); bed.name = 'punggol-strait-bed'; bed.userData.waterBed = .02; scene.add(bed);
    // The lily pond's sheet is a fan from its middle, so that no face lies along the kerb.
    const lilies = geo(new THREE.BufferGeometry()), rim = PUNGGOL_LILY_POND_OUTLINE;
    lilies.setAttribute('position', new THREE.Float32BufferAttribute([PUNGGOL_LILY_POND.x, .02, PUNGGOL_LILY_POND.z, ...rim.flatMap(([x, z]) => [x, .02, z])], 3));
    lilies.setIndex(rim.flatMap((_, i) => [0, (i + 1) % rim.length + 1, i + 1])); lilies.computeVertexNormals();
    for (const [geometry, water] of [[strait, sea], [lilies, pond]] as const) {
      const sheet = new THREE.Mesh(geometry, water); sheet.receiveShadow = true; sheet.userData.rainContact = 'water'; scene.add(sheet);
    }
  }
  /** A mesh lowered under the two road bridges' carriageways, to below the tarmac: cut along the carriageway's edges
   * and the deck's, every point between the first laid no higher than that, and the fall back up under the deck. */
  const decks = PUNGGOL_BRIDGES.filter(b => b.kind === 'road').map(b => ({ x: b.x, half: roadBridgeHalf(b), road: PUNGGOL_KERBED.streets.find(street => street.id === b.id)!.width / 2 }));
  function underDecks(geometry: THREE.BufferGeometry) {
    type V = number[][];
    const names = ['position', 'color', 'normal'] as const, attributes = names.map(name => geometry.getAttribute(name)), index = geometry.index!;
    const vertex = (i: number): V => attributes.map(a => [a.getX(i), a.getY(i), a.getZ(i)]);
    const at = (a: V, b: V, x: number): V => { const t = (x - a[0][0]) / (b[0][0] - a[0][0]); return a.map((v, k) => v.map((n, j) => n + (b[k][j] - n) * t)); };
    const clip = (poly: V[], keep: (v: V) => boolean, x: number) => {
      const out: V[] = [];
      poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (keep(a)) out.push(a); if (keep(a) !== keep(b)) out.push(at(a, b, x)); });
      return out;
    };
    const cuts = decks.flatMap(d => [d.x - d.half, d.x - d.road, d.x + d.road, d.x + d.half]), out: number[][] = names.map(() => []);
    for (let t = 0; t < index.count; t += 3) {
      let parts: V[][] = [[0, 1, 2].map(k => vertex(index.getX(t + k)))];
      for (const x of cuts) parts = parts.flatMap(poly => [clip(poly, v => v[0][0] <= x, x), clip(poly, v => v[0][0] >= x, x)].filter(q => q.length >= 3));
      for (const poly of parts) for (let k = 1; k + 1 < poly.length; k++) for (const v of [poly[0], poly[k], poly[k + 1]]) {
        if (decks.some(d => Math.abs(v[0][0] - d.x) <= d.road + 1e-6)) v[0][1] = Math.min(v[0][1], -.3);
        v.forEach((value, a) => out[a].push(...value));
      }
    }
    const result = new THREE.BufferGeometry();
    names.forEach((name, a) => result.setAttribute(name, new THREE.Float32BufferAttribute(out[a], 3)));
    return result;
  }
  // The waterway: planted banks that fall from the promenades to the water, a bed under it and the water itself, all
  // following the channel's line. Nobody goes down the bank: a rail runs along the top of each, and the water is
  // collision from bank to bank except under the level decks.
  {
    const line = PUNGGOL_WATERWAY_LINE, c = PUNGGOL_CHANNEL, positions: number[] = [], colors: number[] = [], indices: number[] = [], wet: number[] = [], wetIndex: number[] = [];
    const tones = ['#86a25c', '#6f8f4e', '#8f8a72', '#8f8a72', '#6f8f4e', '#86a25c'].map(color => new THREE.Color(color));
    line.forEach(([x, z], i) => {
      const [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[Math.min(line.length - 1, i + 1)], length = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / length, nz = (bx - ax) / length;
      const top = c.top + punggolBasin(x), edge = c.water + punggolBasin(x);
      ([[-top, -.02], [-edge - .6, c.surface + .1], [-edge + 2.4, c.bed], [edge - 2.4, c.bed], [edge + .6, c.surface + .1], [top, -.02]] as const).forEach(([d, y], k) => { positions.push(x + nx * d, y, z + nz * d); colors.push(tones[k].r, tones[k].g, tones[k].b); });
      for (const d of [-edge - 1.2, edge + 1.2]) wet.push(x + nx * d, c.surface, z + nz * d);
      if (i < line.length - 1) {
        for (let k = 0; k < 5; k++) { const n = i * 6 + k; indices.push(n, n + 1, n + 6, n + 6, n + 1, n + 7); }
        wetIndex.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      }
    });
    yield;
    const whole = new THREE.BufferGeometry(); whole.setIndex(indices);
    whole.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); whole.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); whole.computeVertexNormals();
    // Under the two road bridges, where the street runs over the water a kerb below its footways, the banks' tops are
    // laid lower than the carriageway, or they would stand through it; the footways' decks hide where they fall.
    const banks = geo(underDecks(whole)); whole.dispose();
    const earth = mat('#ffffff', .96); earth.vertexColors = true;
    const bank = new THREE.Mesh(banks, earth); bank.name = 'punggol-waterway-banks'; bank.receiveShadow = true; bank.userData.waterBed = c.surface; scene.add(bank);
    const surface = geo(new THREE.BufferGeometry()); surface.setIndex(wetIndex);
    surface.setAttribute('position', new THREE.Float32BufferAttribute(wet, 3)); surface.computeVertexNormals();
    const sheet = new THREE.Mesh(surface, canal); sheet.name = 'punggol-waterway-water'; sheet.receiveShadow = true; sheet.userData.rainContact = 'water'; scene.add(sheet);
  }
  yield;
  for (const row of punggolWaterRows()) kit.obstacles.push({ ...row, maxY: .2 });

  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number) {
    const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const roads = PUNGGOL_STREETS.filter(street => street.kind === 'road');
  const shoreStrip = (from: number, to: number, depth: number) => { const edge = PUNGGOL_SHORE_LINE.filter(([x]) => x >= from && x <= to); return [...edge, ...[...edge].reverse().map(([x, z]) => [x, z + depth] as const)]; };
  flat(rectOutline(PUNGGOL_FIELD), turf, .002);
  // Punggol Beach, west of the jetty: sand from the promenade to the rocks.
  flat(shoreStrip(-34, 60, 6.6), sand, .003);
  flat([[PUNGGOL_PLAY.x - 9, PUNGGOL_PLAY.z - 7], [PUNGGOL_PLAY.x + 9, PUNGGOL_PLAY.z - 7], [PUNGGOL_PLAY.x + 9, PUNGGOL_PLAY.z + 7], [PUNGGOL_PLAY.x - 9, PUNGGOL_PLAY.z + 7]], sand, .013);
  flat(rectOutline(PUNGGOL_PADDOCK), sand, .003);
  for (const area of PUNGGOL_AREAS) flat(planOutline(area), square, .004);
  for (const [x, z] of PUNGGOL_COURTS) flat([[x - 9, z - 7], [x + 9, z - 7], [x + 9, z + 7], [x - 9, z + 7]], rubber, .014);
  // Under every block the void deck is paved, with an apron a metre wide round it.
  for (const block of PUNGGOL_SLABS) flat(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => slabPoint(block, a * (block.long / 2 + 1), b * (block.deep / 2 + (b > 0 ? 2.4 : 1)))), pavement, .006);
  for (const street of PUNGGOL_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), street.id === 'coast-promenade' ? laterite : street.id === 'old-punggol-road' ? oldRoad : lane, .012);
  // The bus bays are tarmac.
  flat(rectOutline({ ...PUNGGOL_INTERCHANGE, minZ: PUNGGOL_INTERCHANGE.minZ - 3, maxZ: PUNGGOL_INTERCHANGE.maxZ - 9 }), tarmac, .016);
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
  const wall = (r: Rect, h: number, material: THREE.Material, shadow = true) => { box((r.minX + r.maxX) / 2, h / 2, (r.minZ + r.maxZ) / 2, r.maxX - r.minX, h, r.maxZ - r.minZ, material, scene, shadow); solid((r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2, r.maxX - r.minX, r.maxZ - r.minZ); };
  /** A post that holds a roof up and stops a round. */
  const post = (x: number, z: number, h: number, material: THREE.Material = concrete, r = .3) => { cylinder(x, h / 2, z, r, h, material); solid(x, z, r * 2 + .1, r * 2 + .1); };
  /** A planter: a concrete trough with a clipped hedge in it, waist high. */
  const planter = (x: number, z: number, w: number, d: number) => { box(x, .3, z, w, .6, d, concrete); box(x, .85, z, w - .3, .5, d - .3, leaf); low(x, z, w, d, 1.1); };
  /** A bench of timber slats, knee high. */
  const bench = (x: number, z: number, along: 'x' | 'z' = 'x') => { const [w, d] = along === 'x' ? [3, .7] : [.7, 3]; box(x, .25, z, w, .5, d, wood); low(x, z, w, d, .5); };
  /** A rack of bicycles: hoops with a few frames leaning in them, hip high. */
  const rack = (x: number, z: number, along: 'x' | 'z' = 'x') => {
    for (let i = -2; i <= 2; i++) { const [px, pz] = along === 'x' ? [x + i * .9, z] : [x, z + i * .9]; box(px, .45, pz, along === 'x' ? .08 : 1.5, .9, along === 'x' ? 1.5 : .08, steel); if (i % 2) box(px + (along === 'x' ? .2 : 0), .55, pz + (along === 'x' ? 0 : .2), along === 'x' ? .12 : 1.6, .6, along === 'x' ? 1.6 : .12, i > 0 ? red : teal); }
    low(x, z, along === 'x' ? 4.4 : 1.6, along === 'x' ? 1.6 : 4.4, 1);
  };
  /** A small building you cannot enter: a kiosk, a bin centre, a ticket office. */
  const hut = (x: number, z: number, w: number, d: number, h: number, wallMat: THREE.Material, roof: THREE.Material) => { box(x, h / 2, z, w, h, d, wallMat, scene, true); box(x, h + .15, z, w + .8, .3, d + .8, roof); solid(x, z, w, d); };
  /** A lamp on a tall post. */
  const lamp = (x: number, z: number) => { cylinder(x, 3.2, z, .16, 6.4, dark); box(x, 6.2, z, .8, .3, .8, pale); solid(x, z, .5, .5); };
  /** A bus standing in its bay. */
  const bus = (x: number, z: number, along: 'x' | 'z') => {
    const [w, d] = along === 'x' ? [11.5, 2.55] : [2.55, 11.5];
    box(x, 1.75, z, w, 2.9, d, busGreen, scene, true); box(x, 2.2, z, w + .1, 1, d + .1, dark); box(x, .25, z, w - (along === 'x' ? 2.5 : .15), .5, d - (along === 'x' ? .15 : 2.5), dark); solid(x, z, w, d);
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
    for (const side of [-1, 1]) { if (ridge === 'x') box(cx, eaves + .1, cz + side * (half - .2), w + over * 2, .6, .4, tile); else box(cx + side * (half - .2), eaves + .1, cz, .4, .6, d + over * 2, tile); }
  };
  /** A block with bands of shop windows at the ground and plain glazing over. */
  function civicBlock(r: Rect, height: number, wallMat: THREE.Material, trim: THREE.Material, shops = true) {
    const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, w = r.maxX - r.minX, d = r.maxZ - r.minZ;
    wall(r, height, wallMat);
    for (let y = 2.2; y < height - 2.5; y += 4.6) {
      for (const z of [r.minZ - .15, r.maxZ + .15]) box(cx, y, z, w - 3, 3, .3, y < 3 && shops ? shopGlass : glass);
      for (const x of [r.minX - .15, r.maxX + .15]) box(x, y, cz, .3, 3, d - 3, y < 3 && shops ? shopGlass : glass);
    }
    box(cx, height + .3, cz, w + 1, .6, d + 1, trim);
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
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  const boundsOf = (outline: readonly PlanPoint[]): Rect => ({ minX: Math.min(...outline.map(p => p[0])), maxX: Math.max(...outline.map(p => p[0])), minZ: Math.min(...outline.map(p => p[1])), maxZ: Math.max(...outline.map(p => p[1])) });
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  /** Ground a tree must keep off: the paved squares, the field, the paddock, the play sand, and where a player arrives. */
  // Hardpoint rings and the strips of lawn where the arenas' teams start (district-team-arenas.ts).
  const CLEAR_FOR_MATCHES: readonly Rect[] = [{ minX: -246, maxX: -237, minZ: -34, maxZ: 27 }, { minX: -125, maxX: -117, minZ: -17, maxZ: 33 },
    ...([[-176, -2], [-190, 16], [-172, 30], [62, -188], [70, -175], [60, -150], [-70, 93], [-12, 93], [19.5, 92], [4, -34], [2, 1], [10, -96]] as const).map(([x, z]) => around(x, z, 6)), { minX: -186, maxX: -166, minZ: -16, maxZ: 4 }, { minX: -6, maxX: 21, minZ: -112, maxZ: -88 },
    { minX: 20, maxX: 26, minZ: -185, maxZ: -149 }, { minX: 104, maxX: 113, minZ: -181, maxZ: -150 }, { minX: -25, maxX: 7, minZ: 66, maxZ: 73 }, { minX: -25, maxX: 7, minZ: 116, maxZ: 123 },
    { minX: -93, maxX: -59, minZ: -38, maxZ: -29.6 }, { minX: 67, maxX: 77, minZ: -33, maxZ: -12 }];
  const keepClear: readonly Rect[] = [...PUNGGOL_AREAS.map(area => boundsOf(area.outline)), PUNGGOL_FIELD, PUNGGOL_PADDOCK, PUNGGOL_STABLE, around(PUNGGOL_PLAY.x, PUNGGOL_PLAY.z, 11),
    around(-245, 20, 7), around(245, 20, 7), around(20, 202, 7), around(PUNGGOL_SPAWN.x, PUNGGOL_SPAWN.z, 6), ...CLEAR_FOR_MATCHES,
    // The ends of every crossing, and the whole of the arch with its two ramps.
    ...PUNGGOL_BRIDGES.map(b => ({ minX: b.x - b.width / 2 - 2.5, maxX: b.x + b.width / 2 + 2.5, minZ: b.from - (b.kind === 'arch' ? 22 : 8), maxZ: b.to + (b.kind === 'arch' ? 22 : 8) }))];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS.punggol.flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const treeSpots: PlanPoint[] = [];
  const walkLines = PUNGGOL_STREETS.filter(street => street.kind === 'walk').map(street => ({ id: street.id, half: street.width / 2, line: planPath(street, 3) }));
  const offWalks = (x: number, z: number, r: number, own?: string) => !walkLines.some(({ id, half, line }) => id !== own && lineDistance(line, x, z) < (own ? half + 1.6 : r));
  /** Whether something may stand here: on land, off every road, walk, stamp, anchor and arrival, and clear of what is built. */
  const free = (x: number, z: number, room = 1.5, walk = 3.2, own?: string) => Math.abs(x) < 250 && z < 208 && z > shoreAt(x) + 3 && distanceToWaterway(x, z) > PUNGGOL_CHANNEL.top + punggolBasin(x) + 1 && !insidePunggolWater(x, z) && clearOfPassages('punggol', x, z, room) && kerbDistance(x, z) > 1.5
    && !keepClear.some(r => within(r, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room)
    && !PUNGGOL_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) && !nearAnchor(x, z) && offWalks(x, z, walk, own);
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. Refused where it would stand
   * on a road, a walk, a bank, against a building, on a stamp or within reach of another tree. */
  const shade = (x: number, z: number, height: number, species: 'rain-tree' | 'yellow-rain-tree' | 'tembusu' | 'jelutong-young' = 'rain-tree', force = false) => {
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if (!force && (!free(x, z, 2.5) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 9))) return false;
    kit.plant(species, x, z, height); solid(x, z, .9, .9); treeSpots.push([x, z]); return true;
  };
  /** A palm on the shore: its trunk stops a round. */
  const palm = (x: number, z: number, height: number, species: 'coconut' | 'nibong' | 'royal' = 'coconut') => {
    if (!free(x, z, 2) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 6)) return false;
    kit.palm(species, x, z, height); solid(x, z, .6, .6); treeSpots.push([x, z]); return true;
  };

  // The waterway's furniture. A steel rail along the top of each bank, open where a deck sets off; gingers and
  // heliconias on the slopes in place of the old reed blobs.
  {
    const c = PUNGGOL_CHANNEL;
    for (const side of [-1, 1]) {
      const edge = waterwayOffset(x => side * (c.top + punggolBasin(x) - .15));
      for (let i = 1; i < edge.length; i++) {
        const [ax, az] = edge[i - 1], [bx, bz] = edge[i], mx = (ax + bx) / 2, mz = (az + bz) / 2, length = Math.hypot(bx - ax, bz - az);
        if (Math.abs(mx) > 256) continue;
        // The rail stops either side of a level deck, so the way onto it is open.
        const open = PUNGGOL_BRIDGES.find(b => b.kind !== 'arch' && Math.abs(mx - b.x) < b.width / 2 + length / 2);
        if (open) continue;
        const yaw = Math.atan2(-(bz - az), bx - ax);
        turned(mx, 1.05, mz, length + .1, .08, .08, yaw, steel); turned(mx, .55, mz, length + .1, .05, .05, yaw, steel); box(ax, .55, az, .1, 1.1, .1, steel);
        yield;
      }
      const slope = waterwayOffset(x => side * (c.water + punggolBasin(x) + 2.4));
      for (let i = 4; i < slope.length - 4; i += 3) {
        const [x, z] = slope[i]; if (Math.abs(x) > 250 || PUNGGOL_BRIDGES.some(b => Math.abs(x - b.x) < b.width / 2 + 3)) continue;
        kit.plant((i + (side > 0 ? 1 : 0)) % 3 ? 'heliconia' : 'torch-ginger', x, z, (i + side) % 3 ? 1.7 : 2.4, -.42);
      }
    }
  }

  // The crossings. Every level deck is a slab on piers with a rail down each side; the gap it leaves in the water's
  // collision is exactly the deck (punggol-layout.ts).
  const routes: { id: string; name: string; width: number; color: string; railColor: string; points: { x: number; z: number; y: number }[]; note: string }[] = [];
  for (const b of PUNGGOL_BRIDGES) {
    const mid = (b.from + b.to) / 2, length = b.to - b.from, bed = PUNGGOL_CHANNEL.bed;
    if (b.kind === 'arch') {
      // The Sunrise Bridge rises over the water and the promenades pass under its ends.
      const rise = 3.8, run = 12, north = b.from - PUNGGOL_CHANNEL.promenade - 2, south = b.to + PUNGGOL_CHANNEL.promenade + 2;
      routes.push({ id: 'waterway-footbridge', name: b.name, width: b.width, color: '#9c7c57', railColor: '#b0b8bb',
        points: [{ x: b.x, z: north - run, y: 0 }, { x: b.x, z: north, y: rise }, { x: b.x, z: south, y: rise }, { x: b.x, z: south + run, y: 0 }],
        note: 'The arched footbridge at the waterway\'s east end: the high way over, with the promenades passing under its ends. Placement and dimensions are compressed.' });
      // Two white arches lean in over the deck from bank to bank.
      kit.freeform(() => { for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
        const at = (t: number) => new THREE.Vector3(b.x + side * (b.width / 2 + 1.6 - Math.sin(t * Math.PI) * 1.4), Math.sin(t * Math.PI) * 13, north - 4 + (south - north + 8) * t);
        beam(at(i / 10), at((i + 1) / 10), .22, white);
        if (i > 0 && i < 10) beam(at(i / 10), new THREE.Vector3(b.x + side * b.width / 2, rise + 1, north - 4 + (south - north + 8) * i / 10), .04, steel);
      } });
      for (const z of [north - 4, south + 4]) for (const side of [-1, 1]) solid(b.x + side * (b.width / 2 + 1.6), z, .6, .6);
      continue;
    }
    const deck = b.kind === 'road' || b.kind === 'plain' ? concrete : plank;
    kit.freeform(() => {
      if (b.kind === 'road') {
        // A road bridge carries its street at street level: the carriageway's deck lies under the tarmac a kerb down,
        // and each footway's under its paving, deep enough that the ground cover leaves it where it is.
        const road = PUNGGOL_KERBED.streets.find(street => street.id === b.id)!.width / 2, edge = roadBridgeHalf(b);
        box(b.x, -.5, mid, road * 2, .5, length, deck, scene, true);
        for (const side of [-1, 1]) box(b.x + side * (road + edge) / 2, -.71, mid, edge - road, 1.4, length, deck, scene, true);
      } else box(b.x, -.22, mid, b.width + .3, .5, length, deck, scene, true);
      for (const z of [mid - length / 4, mid + length / 4]) for (const side of [-1, 1]) box(b.x + side * (b.width / 2 - .8), (bed - .4) / 2, z, .8, -bed + .1, .8, b.kind === 'timber' ? wood : concrete);
    });
    // The rail down each side: it stops a walker and a round goes through it. A road bridge has a stone parapet.
    for (const side of [-1, 1]) {
      const x = b.x + side * (b.width / 2 + (b.kind === 'road' ? .35 : 0));
      if (b.kind === 'road') { box(x, .55, mid, .5, 1.1, length + 4, stone, scene, true); low(x, mid, .5, length + 4, 1.1); for (const z of [b.from + 4, b.to - 4]) lamp(x, z); }
      else { box(x, 1.05, mid, .1, .1, length + 4, b.kind === 'timber' ? wood : steel); box(x, .55, mid, .06, .06, length + 4, b.kind === 'timber' ? wood : steel); for (let z = b.from - 2; z <= b.to + 2; z += 3) box(x, .55, z, .12, 1.1, .12, b.kind === 'timber' ? wood : steel); low(x, mid, .2, length + 4, 1.1); }
    }
    if (b.kind === 'timber') {
      // The Kelong Bridge: rough poles of uneven height down both sides, the way a fishing kelong stands on its
      // stilts, and a hut with a pitched roof half way over.
      kit.freeform(() => { for (let z = b.from, n = 0; z <= b.to; z += 2.6, n++) for (const side of [-1, 1]) cylinder(b.x + side * (b.width / 2 + .35), 1.2 + (n * 7 + (side > 0 ? 3 : 0)) % 5 * .5, z, .13, 4.4 + (n * 7 + (side > 0 ? 3 : 0)) % 5, wood); });
      for (const dz of [-3, 3]) for (const side of [-1, 1]) { box(b.x + side * (b.width / 2 - .25), 1.6, mid + dz, .3, 3.2, .3, wood); solid(b.x + side * (b.width / 2 - .25), mid + dz, .3, .3); }
      pitched({ minX: b.x - b.width / 2, maxX: b.x + b.width / 2, minZ: mid - 3.4, maxZ: mid + 3.4 }, 3.2, 1.6, 'z', rust, .6);
      for (const side of [-1, 1]) { box(b.x + side * (b.width / 2 - .5), .45, mid, .6, .9, 4, wood); low(b.x + side * (b.width / 2 - .5), mid, .6, 4, .9); }
      sign('KELONG BRIDGE', b.x, 3.6, b.to + 2.4, 8, .9, '#6b4a33');
    }
    if (b.kind === 'jewel') {
      // The Jewel Bridge: a round deck half way over, under a dome of steel ribs, with a ring of seats.
      const j = PUNGGOL_JEWEL, ring = (r: number, y: number, i: number, n = 12) => new THREE.Vector3(j.x + Math.cos(i / n * Math.PI * 2 + Math.PI / 12) * r, y, j.z + Math.sin(i / n * Math.PI * 2 + Math.PI / 12) * r);
      kit.freeform(() => {
        cylinder(j.x, -.22, j.z, j.half, .5, plank); cylinder(j.x, (bed - .4) / 2, j.z, 1.2, -bed + .1, concrete);
        for (let i = 0; i < 12; i++) { beam(ring(j.half, 0, i), ring(j.half * .92, 3.4, i), .09, steel); beam(ring(j.half * .92, 3.4, i), ring(j.half * .55, 5.6, i), .09, steel); beam(ring(j.half * .55, 5.6, i), ring(.6, 6.4, i), .07, steel);
          beam(ring(j.half * .92, 3.4, i), ring(j.half * .92, 3.4, i + 1), .06, steel); beam(ring(j.half * .55, 5.6, i), ring(j.half * .55, 5.6, i + 1), .06, steel); beam(ring(j.half, 1.05, i), ring(j.half, 1.05, i + 1), .05, steel); }
      });
      // The deck's own edge: a walker stays on the round deck, and steps off it only onto the bridge.
      for (let i = 0; i < 12; i++) { const a = ring(j.half, 0, i), q = ring(j.half, 0, i + 1), mx = (a.x + q.x) / 2, mz = (a.z + q.z) / 2; if (Math.abs(mx - j.x) < b.width / 2 + .6) continue; turnedSolid(mx, mz, a.distanceTo(q) + .2, .3, Math.atan2(-(q.z - a.z), q.x - a.x), 1.1); }
      for (const side of [-1, 1]) { box(j.x + side * (j.half - 1.3), .25, j.z, .7, .5, 4.4, wood); low(j.x + side * (j.half - 1.3), j.z, .7, 4.4, .5); }
      sign('JEWEL BRIDGE', b.x + 6.4, 1.1, b.to + 2, 5, .7, '#2f6b78');
    }
    if (b.kind === 'cable') {
      // The Adventure Bridge: a suspension bridge, its deck hung from two cables between red pylons on the banks.
      kit.freeform(() => { for (const side of [-1, 1]) {
        const x = b.x + side * (b.width / 2 + .5), top = 9.5, sag = 2.6;
        for (const z of [b.from - 1, b.to + 1]) { box(x, top / 2, z, .7, top, .7, red, scene, true); box(b.x, top - .6, z, b.width + 1.7, .5, .5, red); }
        for (let i = 0; i < 10; i++) { const at = (t: number) => new THREE.Vector3(x, top - Math.sin(t * Math.PI) * (top - sag), b.from - 1 + (length + 2) * t); beam(at(i / 10), at((i + 1) / 10), .09, dark); if (i) beam(at(i / 10), new THREE.Vector3(x, 1.05, at(i / 10).z), .03, dark); }
        for (const [z, back] of [[b.from - 1, b.from - 8], [b.to + 1, b.to + 8]] as const) beam(new THREE.Vector3(x, top, z), new THREE.Vector3(x, .2, back), .09, dark);
      } });
      for (const z of [b.from - 1, b.to + 1]) for (const side of [-1, 1]) solid(b.x + side * (b.width / 2 + .5), z, .8, .8);
      sign('ADVENTURE BRIDGE', b.x, 7.2, b.to + 1.5, 9, 1, '#8f2f24');
    }
  }

  // The strait's edge: a bund of rocks along the whole shore, open only where the jetty and the lookout set off.
  {
    const line = PUNGGOL_SHORE_LINE.filter(([x]) => Math.abs(x) <= 262), positions: number[] = [], colors: number[] = [], indices: number[] = [];
    const open = (x: number) => x > PUNGGOL_JETTY.minX - 2 && x < PUNGGOL_JETTY.maxX + 2 || x > PUNGGOL_LOOKOUT.minX - 1 && x < PUNGGOL_LOOKOUT.maxX + 1;
    const grey = new THREE.Color('#8d8b82'), wetRock = new THREE.Color('#6f7069');
    line.forEach(([x, z], i) => {
      const [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[Math.min(line.length - 1, i + 1)], length = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / length, nz = (bx - ax) / length;
      const crest = .55 + .25 * Math.sin(x * 1.7) * Math.cos(x * .61);
      ([[-.7, -.6], [.5, crest], [2.2, -.02]] as const).forEach(([d, y], k) => { positions.push(x + nx * d, y, z + nz * d); const tone = (k ? grey : wetRock).clone().multiplyScalar(.9 + .1 * Math.sin(x * 2.3 + k)); colors.push(tone.r, tone.g, tone.b); });
      if (i < line.length - 1 && !open((x + line[i + 1][0]) / 2)) {
        for (let k = 0; k < 2; k++) { const n = i * 3 + k; indices.push(n, n + 1, n + 3, n + 3, n + 1, n + 4); }
        const [qx, qz] = line[i + 1]; if (Math.abs((x + qx) / 2) < 254) turnedSolid((x + qx) / 2 + nx * .9, (z + qz) / 2 + nz * .9, Math.hypot(qx - x, qz - z) + .2, 2.6, Math.atan2(-(qz - z), qx - x), .8);
      }
    });
    const rocks = geo(new THREE.BufferGeometry()); rocks.setIndex(indices);
    rocks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); rocks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); rocks.computeVertexNormals();
    const rock = mat('#ffffff', .95); rock.vertexColors = true; rock.flatShading = true;
    const bund = new THREE.Mesh(rocks, rock); bund.name = 'punggol-shore-rocks'; bund.castShadow = bund.receiveShadow = true; scene.add(bund);
  }
  // Punggol Point. The jetty: planks on piles out over the strait, a rail down each side, bollards, lamps and a
  // shelter at its end.
  {
    const j = PUNGGOL_JETTY, jx = (j.minX + j.maxX) / 2, length = j.maxZ - j.minZ;
    kit.freeform(() => {
      box(jx, .02, (j.minZ + j.maxZ) / 2 + 1, j.maxX - j.minX + .4, .12, length + 2, plank, scene, true);
      for (let z = j.minZ + 1; z <= j.maxZ; z += 5) for (const side of [-1, 1]) cylinder(jx + side * (j.maxX - j.minX) / 2, -.8, z, .22, 2, wood);
    });
    for (const side of [-1, 1]) {
      const x = jx + side * (j.maxX - j.minX) / 2;
      box(x, 1.05, j.minZ + length / 2 - 1.5, .1, .1, length - 3, wood); box(x, .55, j.minZ + length / 2 - 1.5, .06, .06, length - 3, wood); low(x, j.minZ + length / 2 - 1.5, .2, length - 3, 1.1);
      for (let z = j.minZ; z <= j.maxZ - 3; z += 3) box(x, .55, z, .14, 1.1, .14, wood);
      // Bollards to tie up to, a stride in from the edge.
      for (const z of [j.minZ + 8, j.minZ + 16, j.minZ + 24]) { cylinder(x - side * .7, .35, z, .26, .7, dark); low(x - side * .7, z, .6, .6, .7); }
      post(x - side * .4, j.minZ + .6, 3, wood, .16); post(x - side * .4, j.minZ + 5.4, 3, wood, .16);
      box(x - side * .3, 2.6, j.maxZ + 1.2, .3, 5.2, .3, wood); solid(x - side * .3, j.maxZ + 1.2, .3, .3);
    }
    box(jx, 1.05, j.minZ, j.maxX - j.minX, .1, .1, wood); low(jx, j.minZ, j.maxX - j.minX, .2, 1.1);
    pitched({ minX: j.minX, maxX: j.maxX, minZ: j.minZ + .4, maxZ: j.minZ + 5.6 }, 3, 1.3, 'x', rust, .7);
    box(jx - 2.2, .25, j.minZ + 3, .7, .5, 3, wood); low(jx - 2.2, j.minZ + 3, .7, 3, .5);
    sign('PUNGGOL POINT JETTY', jx, 4.6, j.maxZ + 1.2, 6.6, 1, '#2f6b78');
    lamp(j.maxX + 1.4, j.maxZ + 4); lamp(j.minX - 1.4, j.maxZ + 4);
    // The lookout: a timber deck out over the rocks, railed on three sides, with a mast like a ship's.
    const l = PUNGGOL_LOOKOUT, lx = (l.minX + l.maxX) / 2;
    kit.freeform(() => box(lx, .02, (l.minZ + l.maxZ) / 2, l.maxX - l.minX + .3, .12, l.maxZ - l.minZ, plank, scene, true));
    for (const [x, z, w, d] of [[l.minX, (l.minZ + l.maxZ) / 2 - 1.5, .2, l.maxZ - l.minZ - 3], [l.maxX, (l.minZ + l.maxZ) / 2 - 1.5, .2, l.maxZ - l.minZ - 3], [lx, l.minZ, l.maxX - l.minX, .2]] as const) { box(x, 1.05, z, Math.max(w, .1), .1, Math.max(d, .1), wood); box(x, .5, z, Math.max(w - .1, .06), .9, Math.max(d - .1, .06), glass); low(x, z, w, d, 1.1); }
    post(lx, l.minZ + 1.6, 9, white, .2); for (const y of [6.4, 8]) box(lx, y, l.minZ + 1.6, 4 - (y - 6.4), .12, .12, white);
    for (const dx of [-4, 4]) { box(lx + dx, .25, l.minZ + 5, 3, .5, .7, wood); low(lx + dx, l.minZ + 5, 3, .7, .5); }
    // The plaza at the jetty's foot: bicycle racks, benches, a drinks kiosk and the park's signboard.
    const p = PUNGGOL_POINT_PLAZA;
    rack(p.minX + 4, p.maxZ - 2, 'x'); rack(p.maxX - 4, p.maxZ - 2, 'x'); bench(p.minX + 3, p.minZ + 5, 'z'); bench(p.maxX - 3, p.minZ + 5, 'z');
    hut(p.maxX - 4, p.minZ + 11, 4, 3.4, 2.7, white, teal); hut(p.minX + 4, p.minZ + 11, 3.4, 3.4, 2.7, pale, rust);
    // Punggol Beach: boulders on the sand, the way the shore west of the jetty is strewn with them.
    kit.freeform(() => { for (const [x, dz, w, yaw] of [[-22, 3.2, 2.6, .3], [-10, 4.4, 2, 1.1], [0, 3, 3, .7], [9, 4.6, 2.2, 2], [17, 3.4, 2.8, .2], [41, 4.2, 2.4, 1.4], [49, 3.2, 2, .5], [-30, 4.6, 2.2, .9]] as const) {
      const z = shoreAt(x) + dz; turned(x, .5, z, w, 1.2 + w * .12, w * .72, yaw, cobble, true); low(x, z, w * .85, w * .85, 1.1);
    } });
    // Along the back of the beach: stone seat walls between the sand and the promenade, a heritage marker, and the
    // sea sports club's racks of kayaks by the lookout.
    for (const x of [-24, -8, 8, 40]) { const z = shoreAt(x) + 6.2; box(x, .55, z, 5, 1.1, .7, stone, scene, true); low(x, z, 5, .7, 1.1); }
    box(46, 1.4, -187.4, 2.4, 2.8, .8, concrete, scene, true); box(46, .2, -187.4, 3.4, .4, 1.8, stone); solid(46, -187.4, 2.4, .8);
    for (const [x, z] of [[38, -184.6], [38, -181.4]] as const) { for (const dx of [-2.6, 2.6]) box(x + dx, 1, z, .14, 2, 1.2, steel); for (const [y, colour] of [[.6, gold], [1.3, red], [2, teal]] as const) box(x, y, z, 5.6, .4, .8, colour); low(x, z, 5.6, 1.2, 2.2); }
    // Punggol Point Park: the lily pond inside its kerb, a shelter, the sand play area, barbecue pits and a toilet block.
    for (const [x, z] of [[78, -152], [84, -156], [42, -144]] as const) { box(x, .45, z, 1.4, .9, 1.4, concrete); box(x, .95, z, 1.1, .1, 1.1, dark); low(x, z, 1.4, 1.4, .9); }
    for (const [x, z] of [[88, -180], [36, -172]] as const) { for (const dx of [-3, 3]) for (const dz of [-2.4, 2.4]) post(x + dx, z + dz, 3, wood, .18); pitched({ minX: x - 3.6, maxX: x + 3.6, minZ: z - 3, maxZ: z + 3 }, 3, 1.4, 'x', rust, .8); cylinder(x, .25, z, 1.1, .5, stone); low(x, z, 2.2, 2.2, .5); }
    planter(52, -143, 8, 1.4); planter(72, -143, 8, 1.4); planter(47, -170, 1.4, 7); planter(92, -172, 1.4, 7);
    const pond = PUNGGOL_LILY_POND;
    kit.freeform(() => {
      PUNGGOL_LILY_POND_OUTLINE.forEach(([x, z], i) => { const [qx, qz] = PUNGGOL_LILY_POND_OUTLINE[(i + 1) % PUNGGOL_LILY_POND_OUTLINE.length]; turned((x + qx) / 2, .3, (z + qz) / 2, Math.hypot(qx - x, qz - z) + .3, .4, .5, Math.atan2(-(qz - z), qx - x), stone); });
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 1.5 + i % 4 * 1.4; cylinder(pond.x + Math.cos(a) * r, .06, pond.z + Math.sin(a) * r * .8, .6 + i % 3 * .2, .04, lily); if (i % 3 === 0) cylinder(pond.x + Math.cos(a) * r + .3, .3, pond.z + Math.sin(a) * r * .8, .14, .4, panels[1]); }
    });
    bench(pond.x, pond.z + 9);
    for (const dx of [-3, 3]) for (const dz of [-2.4, 2.4]) post(18 + dx, -172 + dz, 3, wood, .18);
    pitched({ minX: 14.4, maxX: 21.6, minZ: -175, maxZ: -169 }, 3, 1.4, 'x', rust, .8); cylinder(18, .25, -172, 1.1, .5, stone); low(18, -172, 2.2, 2.2, .5);
    const play = PUNGGOL_PLAY;
    for (const dx of [-1.6, 1.6]) for (const dz of [-1.6, 1.6]) { box(play.x - 3 + dx, 1.4, play.z + dz, .16, 2.8, .16, steel); solid(play.x - 3 + dx, play.z + dz, .3, .3); }
    box(play.x - 3, 2.8, play.z, 3.6, .14, 3.6, teal); box(play.x - 3, 1.5, play.z, 3.4, .12, 3.4, wood);
    box(play.x + .6, .7, play.z, 4, .3, 1.2, gold).rotation.z = -.32; low(play.x + .6, play.z, 4, 1.2, 1.2);
    for (const [dx, dz, colour] of [[5, -3.4, rust], [6.4, 2.4, teal], [1.4, 4.2, gold]] as const) { box(play.x + dx, .45, play.z + dz, 1.2, .9, .6, colour); low(play.x + dx, play.z + dz, 1.2, .6, .9); }
    hut(96, -164, 8, 5, 3.2, pale, teal); box(96, 1.6, -161.35, 3.4, 2.2, .3, dark);
    sign('PUNGGOL POINT PARK', 44, 1.5, -146.4, 10, 1, '#2f6b78');
    // The riding stable beside Old Punggol Road: a long barn with stall doors, and a fenced paddock with hay bales.
    const s = PUNGGOL_STABLE, sx = (s.minX + s.maxX) / 2;
    wall(s, 3.4, wood); pitched(s, 3.4, 2.2, 'x', rust, 1.2);
    for (let x = s.minX + 4; x < s.maxX - 2; x += 6) { box(x, 1.2, s.maxZ + .15, 2.4, 2.4, .3, dark); box(x, 2.9, s.maxZ + .15, 2.4, .5, .3, pale); }
    sign('PUNGGOL RANCH', sx, 4.2, s.maxZ + .5, 12, 1, '#6b4a33');
    const pd = PUNGGOL_PADDOCK, px = (pd.minX + pd.maxX) / 2, pz = (pd.minZ + pd.maxZ) / 2;
    for (const [x, z, w, d] of [[px - 6, pd.minZ, pd.maxX - pd.minX - 12, .2], [px + 6, pd.maxZ, pd.maxX - pd.minX - 12, .2], [pd.minX, pz + 2, .2, pd.maxZ - pd.minZ - 4], [pd.maxX, pz - 2, .2, pd.maxZ - pd.minZ - 4]] as const) {
      for (const y of [.5, 1.1]) box(x, y, z, Math.max(w, .14), .14, Math.max(d, .14), white); low(x, z, w, d, 1.2);
    }
    for (const [x, z] of [[px - 9, pz + 2], [px + 4, pz - 3], [px + 11, pz + 3]] as const) { box(x, .5, z, 1.6, 1, 1.2, gold); low(x, z, 1.6, 1.2, 1); }
    kit.freeform(() => { for (const [x, z, yaw] of [[px - 3, pz + 1, .5], [px + 8, pz - 1, -1.1]] as const) {
      turned(x, 1.25, z, 2, .8, .7, yaw, horse, true); for (const u of [-.8, .8]) for (const v of [-.25, .25]) turned(x + Math.cos(yaw) * u + Math.sin(yaw) * v, .45, z - Math.sin(yaw) * u + Math.cos(yaw) * v, .16, .9, .16, yaw, horse);
      turned(x + Math.cos(yaw) * 1.15, 1.75, z - Math.sin(yaw) * 1.15, .9, .9, .4, yaw, horse); turned(x + Math.cos(yaw) * 1.6, 2.1, z - Math.sin(yaw) * 1.6, .7, .36, .34, yaw, horse); low(x, z, 1.8, 1.8, 1.6);
    } });
    // Punggol Settlement: a row of seafood restaurants under one tiled roof, with a terrace of tables under
    // umbrellas between it and the promenade, and tanks of live seafood by the doors.
    const t = PUNGGOL_SETTLEMENT, tx = (t.minX + t.maxX) / 2;
    civicBlock(t, 7.4, white, rust); pitched(t, 7.8, 2.4, 'x', rust, 1.6);
    for (let x = t.minX + 5; x < t.maxX; x += 11) { box(x, 4.2, t.minZ - 1.4, 9, .2, 2.8, [teal, rust, gold][Math.round(x / 11 + 9) % 3]); box(x - 3.4, .6, t.minZ - .8, 1.8, 1.2, 1, glass); low(x - 3.4, t.minZ - .8, 1.8, 1, 1.2); }
    const umbrella = geo(new THREE.ConeGeometry(2, .7, 8)), cloths: THREE.BufferGeometry[] = [];
    for (const [i, x] of [t.minX + 3, t.minX + 12, t.minX + 21, t.minX + 30, t.minX + 39].entries()) { const z = t.minZ - 5.4 - i % 2 * 1.6; cylinder(x, .4, z, 1, .8, white); low(x, z, 2, 2, .8); cylinder(x, 1.5, z, .06, 3, steel); cloths.push(umbrella.clone().translate(x, 3.1, z)); }
    kit.freeform(() => { const cloth = new THREE.Mesh(geo(mergeGeometries(cloths, false)!), rust); cloth.castShadow = true; scene.add(cloth); cloths.forEach(part => part.dispose()); });
    planter(t.minX - 2.4, t.minZ - 5, 1.4, 8); planter(t.maxX + 2.4, t.minZ - 5, 1.4, 8);
    sign('THE PUNGGOL SETTLEMENT', tx, 6.2, t.maxZ + .5, 26, 1.4, '#8f3526');
    for (const x of [t.minX + 8, t.maxX - 8]) rack(x, t.maxZ + 3.4, 'x');
  }

  // The town centre. Waterway Point: two galleries of shops round an open court (the vertical place below), with
  // shop units under them at the ground and two ways through, one from the town square to Punggol Central and one
  // across. The galleries' north side is open to the waterway; the other three have walls. Watertown's flats stand
  // over the south side.
  {
    const m = PUNGGOL_MALL, c = PUNGGOL_MALL_COURT, cx = (m.minX + m.maxX) / 2, way = { minX: 6, maxX: 14, minZ: -3, maxZ: 5 }, top = 15;
    const units: Rect[] = [
      { minX: m.minX, maxX: way.minX, minZ: m.minZ, maxZ: c.minZ }, { minX: way.maxX, maxX: m.maxX, minZ: m.minZ, maxZ: c.minZ },
      { minX: m.minX, maxX: way.minX, minZ: c.maxZ, maxZ: m.maxZ }, { minX: way.maxX, maxX: m.maxX, minZ: c.maxZ, maxZ: m.maxZ },
      { minX: m.minX + .4, maxX: c.minX, minZ: c.minZ + .2, maxZ: way.minZ }, { minX: m.minX + .4, maxX: c.minX, minZ: way.maxZ, maxZ: c.maxZ - .2 },
      { minX: c.maxX, maxX: m.maxX - .4, minZ: c.minZ + .2, maxZ: way.minZ }, { minX: c.maxX, maxX: m.maxX - .4, minZ: way.maxZ, maxZ: c.maxZ - .2 },
    ];
    for (const [i, u] of units.entries()) {
      const ux = (u.minX + u.maxX) / 2, uz = (u.minZ + u.maxZ) / 2, w = u.maxX - u.minX, d = u.maxZ - u.minZ;
      box(ux, 2.4, uz, w, 4.6, d, pale, scene, true); kit.obstacles.push({ ...u, minY: 0, maxY: 4.7 });
      // Shop windows on the long faces, and on the end that faces a way through.
      if (i < 4) { for (const z of [u.minZ - .12, u.maxZ + .12]) { box(ux, 1.7, z, w - 2.4, 2.6, .24, shopGlass); box(ux, 3.6, z, w - 1, .7, .3, i % 2 ? teal : rust); } const x = i % 2 ? u.minX - .12 : u.maxX + .12; box(x, 1.7, uz, .24, 2.6, d - 3, shopGlass); box(x, 3.6, uz, .3, .7, d - 2, gold); }
      else { for (const x of [u.minX - .12, u.maxX + .12]) { box(x, 1.7, uz, .24, 2.6, d - 2, shopGlass); box(x, 3.6, uz, .3, .7, d - 1, i % 2 ? gold : teal); } const z = i % 2 ? u.minZ - .12 : u.maxZ + .12; box(ux, 1.7, z, w - 3, 2.6, .24, shopGlass); box(ux, 3.6, z, w - 2, .7, .3, rust); }
    }
    // The roof over the galleries, the walls on the west, east and street sides, and the piers that carry them.
    const bars: Rect[] = [{ ...m, maxZ: c.minZ }, { ...m, minZ: c.maxZ }, { minX: m.minX, maxX: c.minX, minZ: c.minZ, maxZ: c.maxZ }, { minX: c.maxX, maxX: m.maxX, minZ: c.minZ, maxZ: c.maxZ }];
    for (const bar of bars) { box((bar.minX + bar.maxX) / 2, top + .3, (bar.minZ + bar.maxZ) / 2, bar.maxX - bar.minX + (bar.maxZ - bar.minZ > 20 ? 0 : 1.2), .6, bar.maxZ - bar.minZ + (bar.maxZ - bar.minZ > 20 ? -.2 : 1.2), stone, scene, true); overhead(bar, top, top + .7); }
    for (const x of [m.minX - .2, m.maxX + .2]) {
      for (const [z0, z1] of [[m.minZ, way.minZ - 1], [way.maxZ + 1, m.maxZ]] as const) { box(x, 10, (z0 + z1) / 2, .4, 10, z1 - z0, cladding, scene, true); kit.obstacles.push({ minX: x - .2, maxX: x + .2, minZ: z0, maxZ: z1, minY: 5, maxY: top }); for (const y of [7, 12]) box(x + Math.sign(x - cx) * .1, y, (z0 + z1) / 2, .4, 2.2, z1 - z0 - 3, glass); }
      box(x, 12.6, (way.minZ + way.maxZ) / 2, .4, 4.8, way.maxZ - way.minZ + 2, cladding); kit.obstacles.push({ minX: x - .2, maxX: x + .2, minZ: way.minZ - 1, maxZ: way.maxZ + 1, minY: 10, maxY: top });
    }
    // March 2025 street view: a continuous louvred podium fronts Punggol Central (a reviewed feature).
    for (const [x0, x1] of [[m.minX, 26], [34, m.maxX]] as const) { box((x0 + x1) / 2, 10, m.maxZ + .2, x1 - x0, 10, .4, cladding, scene, true); kit.obstacles.push({ minX: x0, maxX: x1, minZ: m.maxZ, maxZ: m.maxZ + .4, minY: 5, maxY: top }); }
    box(30, 12.6, m.maxZ + .2, 8, 4.8, .4, cladding); kit.obstacles.push({ minX: 26, maxX: 34, minZ: m.maxZ, maxZ: m.maxZ + .4, minY: 10, maxY: top });
    for (let y = 6; y < top; y += .7) box(cx, y, m.maxZ + .7, m.maxX - m.minX, .22, .45, steel);
    for (const x of [m.minX + 1, way.minX - 1, way.maxX + 1, m.maxX - 1]) for (const z of [m.minZ + 1, c.minZ - 1]) { box(x, 12.6, z, .7, 4.6, .7, concrete); }
    // Watertown: two slabs of flats over the street side, with balconies behind white uprights and fine screens.
    for (const tx of [cx - 20, cx + 20]) {
      const tz = (c.maxZ + m.maxZ) / 2, depth = m.maxZ - c.maxZ;
      box(tx, 37.6, tz, 26, 42, depth, pale, scene, true); overhead({ minX: tx - 13, maxX: tx + 13, minZ: c.maxZ, maxZ: m.maxZ }, top + .7, 59);
      for (let y = 19; y < 57; y += 3.4) for (const side of [-1, 1]) { box(tx, y, tz + side * (depth / 2 + .2), 27, .55, 2, balcony); box(tx, y + 1.5, tz + side * (depth / 2 + .1), 24, 2, .3, glass); }
      for (const side of [-1, 1]) {
        for (let offset = -12; offset <= 12; offset += 6) box(tx + offset, 38, tz + side * (depth / 2 + 1), .8, 41, .6, balcony);
        for (let offset = -11; offset <= 11; offset += 1.4) box(tx + offset, 38, tz + side * (depth / 2 + .7), .14, 39, .3, steel);
      }
      box(tx, 59, tz, 27, 1, depth + 1, lawn);
    }
    sign('WATERWAY POINT', cx, 16.6, m.minZ - .3, 34, 2.4, '#2f6b78').rotation.y = Math.PI;
    sign('WATERWAY POINT', cx, 16.9, m.maxZ + 1.1, 30, 2.2, '#2f6b78');
    // In the court: a fountain's kerb, planters, benches and a kiosk, clear of the two ways through.
    planter(c.minX + 5, 10.4, 6, 1.6); planter(c.maxX - 5, -8.4, 6, 1.6); bench(-9, 8.4); bench(29, -6.4);
    hut(c.minX + 4.4, -6.6, 3.4, 3.4, 2.6, white, rust); hut(c.maxX - 4.4, 8.6, 3.4, 3.4, 2.6, white, teal);
    // The town square, between the mall and the promenade: steps up to the galleries either side (the vertical
    // place), planters with seats, bicycle racks and the square's sign.
    const q = PUNGGOL_TOWN_SQUARE;
    planter(-14, q.minZ + 1.2, 8, 1.4); planter(34, q.minZ + 1.2, 8, 1.4); rack(q.minX + 2.2, q.minZ + 3, 'z'); rack(q.maxX - 2.2, q.minZ + 3, 'z');
    sign('PUNGGOL TOWN SQUARE', 18, 1.4, q.minZ + 2.2, 9, .9, '#2f6b78');
    // SAFRA Punggol, west of the mall on the bank: a clubhouse with a climbing wall on its east side.
    const sf = PUNGGOL_SAFRA, sfx = (sf.minX + sf.maxX) / 2, sfz = (sf.minZ + sf.maxZ) / 2;
    civicBlock(sf, 14, pale, teal, false);
    box(sf.maxX + .25, 7, sfz, .5, 13, 12, concrete, scene, true); for (let i = 0; i < 18; i++) box(sf.maxX + .6, 1.6 + i % 6 * 2, sfz - 5 + (i * 7 % 11), .3, .5, .5, [red, gold, teal][i % 3]);
    box(sfx, 4.4, sf.maxZ + 2.2, 14, .4, 4.4, teal, scene, true); for (const dx of [-6, 6]) post(sfx + dx, sf.maxZ + 3.8, 4.2, steel, .2);
    sign('SAFRA PUNGGOL', sfx, 11.4, sf.minZ - .4, 20, 1.6, '#1f4f5a').rotation.y = Math.PI;
    planter(sf.minX + 6, sf.minZ - 2.6, 8, 1.4); planter(sf.maxX - 6, sf.minZ - 2.6, 8, 1.4); rack(sf.maxX + 3.4, sf.maxZ - 4, 'z');
  }

  // The LRT. A straight viaduct on single piers from north of Sentul Crescent to the town centre, over the waterway
  // on the way. The train and its two platforms belong to the rail route (district-set-pieces, rail-stations).
  const railRoute = RAIL_ROUTES.punggol;
  scene.userData.railRoute = railRoute;
  {
    const x = railRoute.cross, length = railRoute.max - railRoute.min, mid = (railRoute.min + railRoute.max) / 2;
    kit.freeform(() => {
      box(x, 12.8, mid, 7.6, 1.4, length, concrete, scene, true);
      for (const side of [-1, 1]) box(x + side * 3.4, 14.2, mid, .8, 1.6, length, pale);
      for (let z = railRoute.min + 2; z < railRoute.max; z += 5) box(x, 13.8, z, 4.4, .3, 3.4, dark);
    });
    overhead({ minX: x - 3.8, maxX: x + 3.8, minZ: railRoute.min, maxZ: railRoute.max }, 12, 15);
    for (let z = railRoute.min + 6; z <= railRoute.max - 4; z += 26) {
      // A pier keeps off the carriageways; one that would stand in the water stands on the bed.
      let at = z; for (const shift of [0, 7, -7, 12, -12]) { at = z + shift; if (kerbDistance(x, at) > 1.2) break; }
      const wet = insidePunggolWater(x, at), base = wet ? PUNGGOL_CHANNEL.bed : 0;
      kit.freeform(() => { cylinder(x, (12.1 + base) / 2, at, 1.1, 12.1 - base, concrete); box(x, 11.6, at, 7, 1, 2.2, concrete); });
      if (!wet) solid(x, at, 2.2, 2.2);
    }
    yield;
    addRailTerminals({ box, sign }, railRoute, { platform: pale, roof: steel, warning: wood, dark }, ['RIVIERA', 'PUNGGOL']);
    // Punggol station: stairs and a lift up to the platform on the viaduct's west side, a roof over both tracks, and
    // the way down to the North East Line in the plaza. The park connector passes under the platform.
    const stationAt = (r: Rect, stop: number, name: string) => {
      const sx = r.maxX - 2.6;
      for (const [i, dz] of [-9, -5, -1].entries()) { box(sx, 2 + i * 2, stop + dz + 4, 5, 4 + i * 4, 4, concrete, scene, true); }
      solid(sx, stop - 1, 5, 12); box(sx, 14.6, stop - 1, 5.4, .3, 13, steel);
      box(sx, 8, stop + 8.4, 4.4, 16, 4.4, cladding, scene, true); solid(sx, stop + 8.4, 4.4, 4.4); box(sx - 2.3, 1.4, stop + 8.4, .2, 2.4, 2, glass);
      box(sx - 3.4, 13.1, stop + 2, 2.4, .5, 22, concrete);
      for (const side of [-1, 1]) { const roof = box(x + side * 5.2, 20.6, stop, 11.4, .4, 32, steel, scene, true); roof.rotation.z = side * .12; }
      for (const dz of [-13, 13]) post(x - 4.7, stop + dz, 20, concrete, .4);
      sign(name, r.maxX + .2, 9, stop - 1, 12, 1.4, '#1c6b4f').rotation.y = Math.PI / 2;
    };
    stationAt(PUNGGOL_STATION, railRoute.stops[0], 'PUNGGOL LRT');
    stationAt(PUNGGOL_RIVIERA, railRoute.stops[1], 'RIVIERA LRT');
    // The plaza: the North East Line's entrance, planters with trees, benches, bicycle racks and a taxi stand.
    hut(62, 40, 8, 6, 3.4, glass, pale); box(62, 1.5, 36.85, 4, 2.6, .3, dark); sign('NE17 PUNGGOL', 62, 4.2, 36.6, 8, .9, '#7a2a8a').rotation.y = Math.PI;
    for (const [px, pz] of [[58, 14], [71, 30]] as const) { cylinder(px, .4, pz, 2.2, .8, concrete); low(px, pz, 4, 4, .8); kit.plant('yellow-rain-tree', px, pz, 9); solid(px, pz, .9, .9); treeSpots.push([px, pz]); }
    rack(70, 12, 'x'); bench(57, 26, 'z'); planter(70, 49, 8, 1.4); planter(100, 49, 6, 1.4);
    rack(PUNGGOL_RIVIERA.minX - 9, -92, 'z'); bench(PUNGGOL_RIVIERA.minX - 9, -106, 'z');
  }

  // The bus interchange: one roof on columns, buses nose to the concourse, queue rails with gaps to board through, a
  // ticket office and a route board.
  {
    const b = PUNGGOL_INTERCHANGE, cx = (b.minX + b.maxX) / 2;
    box(cx, 6.6, (b.minZ + b.maxZ) / 2, b.maxX - b.minX + 2, .6, b.maxZ - b.minZ + 4, white, scene, true); overhead(b, 6.2, 7);
    box(cx, 7.3, b.minZ - 2.2, b.maxX - b.minX, 1.2, .5, busGreen);
    for (let x = b.minX + 2; x <= b.maxX - 2; x += 14.4) { post(x, b.maxZ - 7, 6.3, concrete, .45); post(x, b.maxZ - .6, 6.3, concrete, .45); }
    for (const x of [b.minX + 9, b.minX + 24, b.minX + 52, b.minX + 67]) bus(x, b.minZ + 7, 'z');
    for (const x of [b.minX + 9, b.minX + 24, b.minX + 38, b.minX + 52, b.minX + 67]) { box(x, .55, b.maxZ - 5.6, 9, 1.1, .16, steel); low(x, b.maxZ - 5.6, 9, .3, 1.1); }
    hut(b.minX + 3, b.maxZ - 3.2, 5, 4, 3, pale, busGreen); box(b.minX + 5.6, 1.7, b.maxZ - 3.2, .2, 1.4, 2.8, glass);
    box(b.maxX - .4, 1.4, b.maxZ - 3.6, .3, 2.8, 6, panels[3], scene, true); solid(b.maxX - .4, b.maxZ - 3.6, .3, 6);
    sign('PUNGGOL BUS INTERCHANGE', cx, 7.3, b.minZ - 2.5, 34, 1.1, '#2f6b3a').rotation.y = Math.PI;
  }
  // One Punggol: the hawker centre's hall, open on all sides under a deep flat roof with a garden on it, stalls down
  // both long sides and tables between; and the library and community club in one block beside it.
  {
    const h = PUNGGOL_HAWKER, hx = (h.minX + h.maxX) / 2, hz = (h.minZ + h.maxZ) / 2;
    for (const x of [h.minX + 1, h.maxX - 1]) for (let z = h.minZ + 1; z <= h.maxZ - 1; z += 9) post(x, z, 6, pale, .4);
    box(hx, 6.4, hz, h.maxX - h.minX + 3, .8, h.maxZ - h.minZ + 3, stone, scene, true); box(hx, 7, hz, h.maxX - h.minX, .5, h.maxZ - h.minZ, lawn); overhead(h, 6, 7.3);
    for (const side of [-1, 1]) for (const [i, z] of [hz - 12, hz, hz + 12].entries()) {
      const x = hx + side * 12;
      box(x, 1.6, z, 4.4, 3.2, 10, panels[(i + (side > 0 ? 2 : 0)) % panels.length], scene, true); solid(x, z, 4.4, 10);
      box(x - side * 2.4, 1.2, z, .5, .9, 8.6, steel); low(x - side * 2.4, z, .5, 8.6, 1.1);
      for (const dz of [-3, 0, 3]) box(x - side * 2.4, 3.6, z + dz, .25, .9, 2.8, [teal, rust, gold][(i + Math.round(dz / 3) + 3) % 3]);
    }
    // Two rows of fixed tables either side of the aisle; the row in the hall's middle is left out, where the ring is.
    for (const dx of [-6, 6]) for (let z = h.minZ + 5; z <= h.maxZ - 5; z += 7) if (Math.abs(z - hz) > 2.5) { box(hx + dx, .72, z, 1.3, .12, 2.4, white); box(hx + dx, .33, z, .9, .66, 2, orange); low(hx + dx, z, 2.2, 2.4, .8); }
    sign('ONE PUNGGOL HAWKER CENTRE', hx, 7.9, h.minZ - 1.7, 30, 1.4, '#8a4a20').rotation.y = Math.PI;
    const u = PUNGGOL_HUB, ux = (u.minX + u.maxX) / 2;
    civicBlock(u, 22, white, teal, false);
    for (let z = u.minZ + 3; z < u.maxZ; z += 5) box(u.maxX + .5, 12, z, .6, 16, .5, [gold, panels[0], rust][Math.round(z / 5) % 3]);
    box(ux, 4.4, u.minZ - 2.2, 14, .4, 4.4, dark, scene, true); for (const dx of [-6, 6]) post(ux + dx, u.minZ - 3.8, 4.2, steel, .2);
    sign('ONE PUNGGOL', ux, 19, u.minZ - .4, 20, 1.8, '#1f4f5a').rotation.y = Math.PI;
    rack(u.maxX + 2.6, u.minZ + 6, 'z'); bench(h.minX + 8, h.maxZ + 2.4); bench(h.maxX - 8, h.maxZ + 2.4);
    // The school beside the field: one long block of classrooms off open corridors.
    const s = PUNGGOL_SCHOOL, sx = (s.minX + s.maxX) / 2, sz = (s.minZ + s.maxZ) / 2;
    wall(s, 15, pale);
    for (let y = 3.6; y < 15; y += 3.6) { box(s.minX - .9, y - 1.3, sz, 1.8, .3, s.maxZ - s.minZ, concrete); box(s.minX - 1.7, y - .7, sz, .2, 1, s.maxZ - s.minZ, panels[0]); box(s.maxX + .15, y, sz, .3, 1.5, s.maxZ - s.minZ - 4, glass); }
    box(sx, 15.3, sz, s.maxX - s.minX + 3, .6, s.maxZ - s.minZ + 1, rust);
    sign('EDGEFIELD SECONDARY SCHOOL', s.minX - 1.9, 12.4, sz, 26, 1.4, '#34424a').rotation.y = -Math.PI / 2;
    // The field: goals at the two ends and a row of benches down the touchline. The range stands on it.
    const f = PUNGGOL_FIELD;
    for (const z of [f.minZ + 2, f.maxZ - 2]) { for (const dx of [-3.6, 3.6]) { box((f.minX + f.maxX) / 2 - 12 + dx, 1.2, z, .14, 2.4, .14, white); solid((f.minX + f.maxX) / 2 - 12 + dx, z, .3, .3); } box((f.minX + f.maxX) / 2 - 12, 2.4, z, 7.4, .14, .14, white); }
    for (const z of [f.minZ + 10, f.maxZ - 10]) bench(f.minX - 2, z, 'z');
  }
  yield;

  // Flats. Punggol's blocks are newer and taller than the old towns': a void deck you can walk through under sixteen
  // or so floors, an access corridor down one long face, olive and white bands (the reviewed feature), a stair tower
  // at each end and a flat roof with a sky terrace under a pergola. A terraced block steps one end down in two
  // planted roofs. A lift lobby fills the middle of its foot and, under the longer blocks, a shop fills one end.
  function flats(slab: PunggolSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, deck = PUNGGOL_SLAB_FOOT.deck, band = panels[index % panels.length], other = panels[(index + 1) % panels.length];
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(slab, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const foot = (u0: number, u1: number, v0: number, v1: number, maxY?: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(slab, u, v)), maxY);
    const bays = Math.max(2, Math.round((slab.long - 4) / 10));
    for (let i = 0; i <= bays; i++) for (const v of [-deep / 2 + 1.2, deep / 2 - 1.2]) {
      const u = -half + 2 + (slab.long - 4) * i / bays;
      put(u, deck / 2 + .05, v, 1.3, deck - .1, 1.3, concrete); foot(u - .65, u + .65, v - .65, v + .65);
    }
    // The block's masses along its length: one, or three stepping down towards the terraced end.
    const t = slab.terrace ?? 0, storeys = (h: number) => Math.round(h / STOREY) * STOREY;
    const masses: readonly (readonly [number, number, number])[] = t ? [[-half, -half + slab.long * .56, slab.height], [-half + slab.long * .56, -half + slab.long * .79, storeys(slab.height * .62)], [-half + slab.long * .79, half, storeys(slab.height * .3)]] : [[-half, half, slab.height]];
    const corners = [[-half, -deep / 2], [half, -deep / 2], [half, deep / 2], [-half, deep / 2]].map(([u, v]) => slabPoint(slab, u, v));
    overhead(boundsOf(corners), deck, slab.height + deck);
    for (const [n, [s0, s1, height]] of masses.entries()) {
      const u0 = t < 0 ? -s1 : s0, u1 = t < 0 ? -s0 : s1, mid = (u0 + u1) / 2, long = u1 - u0, top = height + deck;
      put(mid, height / 2 + deck, 0, long - (n ? .2 : 0), height, deep - n * .2, pale, true);
      for (let y = deck + STOREY * .7, floor = 0; y < top - 1; y += STOREY, floor++) {
        // The corridor side: its floor, its balustrade and the doors and windows behind.
        put(mid, y - 1.2, deep / 2 + 1, long, .3, 2, concrete);
        put(mid, y - .5, deep / 2 + 1.9, long, 1.1, .25, floor % 4 === 3 ? other : band);
        put(mid, y + .4, deep / 2 + .15, long - 2, 1.5, .25, glass);
        // The back: a painted spandrel with a window to each flat.
        put(mid, y - .7, -deep / 2 - .15, long - 1, 1, .25, floor % 4 === 3 ? other : band);
        for (let u = u0 + 3; u <= u1 - 3; u += 6) put(u, y + .5, -deep / 2 - .15, 3, 1.3, .25, glass);
      }
      // The roof: a planted terrace on a lower step, a sky terrace under a pergola on the top.
      put(mid, top + .2, 0, long + .6, .4, deep + 1.4, stone);
      if (n) { put(mid, top + .55, 0, long - 1.4, .3, deep - 1, lawn); put(mid + (t < 0 ? -1 : 1) * (long / 2 - .2) * (n === masses.length - 1 ? 1 : 0), top + .9, 0, .25, 1, deep, glass); }
      else { for (const du of [-long / 4, long / 4]) { put(mid + du, top + 3, 0, 6, .3, deep - 2, steel); for (const dv of [-deep / 2 + 1.4, deep / 2 - 1.4]) put(mid + du, top + 1.7, dv, .3, 2.6, .3, steel); } put(mid, top + .9, 0, long - 3, .7, deep - 3.4, leaf); }
    }
    for (const end of [-1, 1]) {
      const height = t && end === (t < 0 ? -1 : 1) ? masses[2][2] : slab.height;
      put(end * (half + 1.6), (height + deck + 1.2) / 2 + .1, 1.5, 3.2, height + deck + 1, deep - 4, concrete, true); foot(end * (half + 1.6) - 1.6, end * (half + 1.6) + 1.6, -deep / 2 + 3.5, deep / 2 - .5);
    }
    const [lobbyFrom, lobbyTo] = PUNGGOL_SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, deck / 2 + .05, 0, lobbyTo - lobbyFrom, deck - .3, deep - 4.2, dark); foot(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (slab.long >= 46) {
      const middle = (PUNGGOL_SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - PUNGGOL_SLAB_FOOT.shopFrom;
      put(middle, deck / 2 + .05, 0, length, deck - .3, deep - 1.6, white); foot(PUNGGOL_SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 1.6, side * (deep / 2 - .55), length - 1.6, 2.2, .7, shopGlass); put(middle, 3.05, side * (deep / 2 + .3), length, .2, 1.6, index % 2 ? teal : rust); }
    }
    // The open end of the void deck: a bench, the residents' notice board by the lobby and a rack of bicycles.
    put(-half + 9, .25, -deep / 2 + 2.6, 3.2, .5, .7, wood); foot(-half + 7.4, -half + 10.6, -deep / 2 + 2.25, -deep / 2 + 2.95, .5);
    put(lobbyFrom - 2.4, 1.4, 0, .2, 1.8, 3, teal); foot(lobbyFrom - 2.5, lobbyFrom - 2.3, -1.5, 1.5, 2.3);
    if (slab.long >= 40) { for (let i = 0; i < 4; i++) put(-half + 4 + i * .9, .45, deep / 2 - 2.6, .08, .9, 1.5, steel); foot(-half + 3.6, -half + 7.1, deep / 2 - 3.4, deep / 2 - 1.8, 1); }
    if (index % 6 === 0) {
      const [sx, sz] = slabPoint(slab, (t < 0 ? 1 : -1) * (half - 5), deep / 2 + 2.15);
      const number = sign(`BLK ${slab.number}`, sx, slab.height + deck - 2, sz, 7, 2.4, '#5d6b3a'); number.rotation.y = yaw;
    }
  }
  /** A court between the flats: a playground on a rubber pad under a shade sail, a fitness corner and hedges. */
  function playCourt(x: number, z: number, index: number) {
    for (const dx of [-7.4, 7.4]) for (const dz of [-5.4, 5.4]) { cylinder(x + dx, 2.6, z + dz, .18, 5.2, steel); solid(x + dx, z + dz, .4, .4); }
    for (const side of [-1, 1]) { const sail = box(x, 5.2, z + side * 2.8, 15, .14, 6, panels[(index * 2 + 1) % panels.length], scene, true); sail.rotation.x = side * .14; }
    hut(x - 4.6, z - 2, 3, 3, 2.8, panels[index % panels.length], index % 2 ? rust : teal);
    box(x - 1.2, .7, z - 2, 4, .3, 1.2, gold).rotation.z = -.32; low(x - 1.2, z - 2, 4, 1.2, 1.2);
    for (const [dx, dz, colour] of [[4, -3, rust], [5.6, 2, teal], [1, 3.5, gold]] as const) { box(x + dx, .45, z + dz, 1.2, .9, .6, colour); low(x + dx, z + dz, 1.2, .6, .9); }
    for (const side of [-1, 1]) { box(x, .6, z + side * 8.4, 18, 1.2, 1.1, leaf); low(x, z + side * 8.4, 18, 1.1, 1.2); }
    const fx = x + 12.5;
    for (const dz of [-3, 0]) { box(fx, 1.15, z + dz, .16, 2.3, .16, steel); solid(fx, z + dz, .3, .3); }
    box(fx, 2.3, z - 1.5, .12, .12, 3.2, steel);
    box(fx, .55, z + 4, 1.6, 1.1, .6, gold); low(fx, z + 4, 1.6, .6, 1.1);
    box(x - 7.6, .25, z + 4, .7, .5, 3, wood); low(x - 7.6, z + 4, .7, 3, .5);
  }
  /** A multi-storey car park: three decks behind slatted screens with a garden on its roof, the precinct's sky garden. */
  function carPark(r: Rect) {
    const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, w = r.maxX - r.minX, d = r.maxZ - r.minZ, top = 9;
    wall(r, top, concrete);
    for (let y = 1.9; y < top; y += 3) { for (const z of [r.minZ - .15, r.maxZ + .15]) { box(cx, y, z, w - 1, 1.5, .3, dark); for (let i = 0; i < 3; i++) box(cx, y - .5 + i * .5, z + Math.sign(z - cz) * .2, w - 1, .16, .2, steel); } for (const x of [r.minX - .15, r.maxX + .15]) box(x, y, cz, .3, 1.5, d - 1, dark); }
    box(cx, top + .25, cz, w + .8, .5, d + .8, stone); box(cx, top + .6, cz, w - 1.2, .3, d - 1.2, lawn);
    for (const dx of [-w / 4, w / 4]) { box(cx + dx, top + 1.2, cz, 3, 1, d - 4, leaf); }
    box(cx, top + 3.2, cz, 6, .3, d - 2, steel); for (const dz of [-d / 2 + 1.6, d / 2 - 1.6]) for (const dx of [-2.6, 2.6]) box(cx + dx, top + 1.9, cz + dz, .25, 2.6, .25, steel);
    box(r.minX + 3, 1.3, r.maxZ + .2, 4.4, 2.6, .4, dark);
  }
  /** A covered walk: a flat roof on posts along a path, the estate's own shelter from rain. It stops at a kerb. */
  function linkway(id: string) {
    const line = planPath(PUNGGOL_STREETS.find(street => street.id === id)!, 2);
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
  PUNGGOL_SLABS.forEach(flats);
  yield;
  PUNGGOL_COURTS.forEach(([x, z], i) => playCourt(x, z, i));
  PUNGGOL_CARPARKS.forEach(r => carPark(r));
  for (const street of PUNGGOL_STREETS) if (street.id.startsWith('linkway-')) linkway(street.id);
  // A garden bridge from each car park's roof to the block beside it.
  for (const [x, z, w, d] of [[-178, 81.4, 4, 5.2], [193, 79.6, 4, 8.8], [-191, -131.5, 10, 4], [-181.4, 163, 6.8, 4]] as const) { box(x, 9.4, z, w, .5, d, stone, scene, true); box(x, 10, z, w - 1, .7, d, leaf); overhead({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }, 9, 10.4); }

  // Two pavilions of stone tables under a roof. The west bank precinct's stands between the promenade and the lawn,
  // with a planter each side of the paved ground in front of it. The waterway park's is on the north bank at the
  // Adventure Bridge's landing, with a stone seat wall each side between it and the promenade, and a kiosk.
  for (const [x, z] of [[-176, -11], [8, -106.5]] as const) {
    for (const dx of [-4.4, 4.4]) for (const dz of [-3, 3]) post(x + dx, z + dz, 3, concrete, .22);
    box(x, 3.2, z, 10.4, .3, 7.4, teal, scene, true);
    for (const dx of [-2.6, 2.6]) { cylinder(x + dx, .4, z, .8, .8, stone); low(x + dx, z, 1.6, 1.6, .8); }
  }
  for (const dx of [-9, 9]) planter(-176 + dx, -2, 1.4, 7);
  bench(-176, 3.6); bench(8, -101.6);
  for (const dx of [-9, 9]) { box(10 + dx, .6, -90.5, 5.4, 1.2, .8, stone, scene, true); low(10 + dx, -90.5, 5.4, .8, 1.2); }
  hut(-3, -97, 3, 3, 2.6, white, rust);

  // Bus stops with their backs to the lawn.
  busStop(-150, 61, 1); busStop(150, 60, 1); busStop(-40, 52.8, -1); busStop(-160, -112.6, 1); busStop(40, -137.2, -1);
  busStop(190, -110.6, 1); busStop(-60, 138.6, 1); busStop(184, 138, 1); busStop(-92, 150, 1, 'z'); busStop(160, 20, 1, 'z');

  // Down the two promenades: a lamp on the side away from the water and, every other time, a bench facing it; a
  // rack of bicycles and a rest shelter now and then. Down Punggol Promenade along the strait: lamps, benches
  // facing the sea and shelters.
  for (const [id, gap] of [['north-promenade', 30], ['south-promenade', 34], ['coast-promenade', 38]] as const) {
    const street = PUNGGOL_STREETS.find(s => s.id === id)!, coast = id === 'coast-promenade', inland = id === 'north-promenade' ? -1 : 1;
    along(planPath(street, 1), gap, 9, (px, pz, nx, nz, yaw, n) => {
      // The normal points south along a line drawn west to east: `out` is the side away from the water.
      const out = coast ? 1 : inland * (nz > 0 ? 1 : -1), reach = street.width / 2 + 1.1;
      const lx = px + nx * reach * out, lz = pz + nz * reach * out, sx = px + nx * (reach + .3) * out + Math.cos(yaw) * 6, sz = pz + nz * (reach + .3) * out - Math.sin(yaw) * 6;
      if (free(lx, lz, 1.2, 0, id)) lamp(lx, lz);
      if (n % 2 === 0 && free(sx, sz, 1.6, 0, id)) { turned(sx, .25, sz, 3, .5, .7, yaw, wood); turnedSolid(sx, sz, 3, .7, yaw, .5); }
      const rx = px + nx * (reach + 1.4) * out - Math.cos(yaw) * 9, rz = pz + nz * (reach + 1.4) * out + Math.sin(yaw) * 9;
      if (n % 5 === 2 && free(rx, rz, 3.4, 0, id)) { for (const du of [-2, 2]) for (const dv of [-1.2, 1.2]) post(rx + du, rz + dv, 2.8, coast ? wood : steel, .14); box(rx, 2.95, rz, 5.4, .25, 3.6, coast ? rust : teal, scene, true); box(rx, .25, rz, 3, .5, .7, wood); low(rx, rz, 3, .7, .5); }
      else if (n % 5 === 4 && free(rx, rz, 3, 0, id)) rack(rx, rz, 'x');
    });
    yield;
  }
  // Old Punggol Road: the lane to the jetty under its old rain trees, with a bench and a heritage board now and then.
  along(planPath(PUNGGOL_STREETS.find(s => s.id === 'old-punggol-road')!, 3), 15, 8, (px, pz, nx, nz, yaw, n) => {
    for (const side of [-1, 1]) if ((n + (side > 0 ? 1 : 0)) % 2 === 0) shade(px + nx * 5.4 * side, pz + nz * 5.4 * side, 14, 'rain-tree');
    if (n % 4 === 1) { const bx = px + nx * 4.2, bz = pz + nz * 4.2; if (free(bx, bz, 1.5, 0, 'old-punggol-road')) { turned(bx, 1.1, bz, 2.2, 1.4, .16, yaw, rust); turned(bx, .3, bz, .16, .6, .16, yaw, dark); turnedSolid(bx, bz, 2.2, .2, yaw, 1.8); } }
  });
  yield;
  // Coconut palms and nibong along the strait, behind the promenade.
  along(planPath(PUNGGOL_STREETS.find(s => s.id === 'coast-promenade')!, 1), 17, 5, (px, pz, nx, nz, _yaw, n) => { palm(px + nx * 5.5, pz + nz * 5.5 + (n % 3), 8 + n % 3 * 1.5, n % 4 === 3 ? 'nibong' : 'coconut'); });
  yield;

  // Trees. The verge of every road; the outer side of the two promenades; the lawns beside the flats; the lawns
  // the plan left bare.
  {
    for (const [n, street] of roads.entries()) {
      const line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 2.6;
      along(line, 26, 13, (px, pz, nx, nz, _yaw, k) => { const side = k % 2 ? 1 : -1; shade(px + nx * offset * side, pz + nz * offset * side, 9 + k % 3, n % 2 ? 'yellow-rain-tree' : 'rain-tree'); });
    }
    yield;
    for (const [id, out] of [['north-promenade', -1], ['south-promenade', 1]] as const) along(planPath(PUNGGOL_STREETS.find(s => s.id === id)!, 1), 22, 16, (px, pz, nx, nz, _yaw, k) => { const side = out * (nz > 0 ? 1 : -1); shade(px + nx * 7.5 * side, pz + nz * 7.5 * side, 9 + k % 4, k % 3 ? 'tembusu' : 'yellow-rain-tree'); });
    for (const [i, slab] of PUNGGOL_SLABS.entries()) for (const [u, v] of [[-slab.long / 4, -slab.deep / 2 - 7], [slab.long / 4, slab.deep / 2 + 8]] as const) { const [tx, tz] = slabPoint(slab, u, v); shade(tx, tz, 9 + i % 3, i % 3 ? 'rain-tree' : 'tembusu'); yield; }
    for (let gx = -244; gx < 250; gx += 19) for (let gz = -160; gz < 206; gz += 19) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 10, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 10;
      shade(tx, tz, 9 + Math.abs(gx + gz) % 5, (gx + gz) % 3 ? (gx + gz) % 2 ? 'tembusu' : 'rain-tree' : 'jelutong-young');
      yield;
    }
  }

  const pedestrians = ['#eae8da', '#6f95a6', '#a8563a', '#8fb6ae'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-20 + index * 12, -40.5, shirt, skin, dark), walker(64, -186 + index * 3, shirt, skin, dark)]);
  const car = kit.car(mat('#82a0a8'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(PUNGGOL_STAMPS, orange);
  scene.userData.districtFeatures = ['bending-waterway', 'planted-channel-banks', 'railed-promenades', 'seven-waterway-crossings', 'kelong-bridge', 'jewel-bridge-dome', 'suspension-footbridge', 'arched-footbridge', 'void-deck-columns', 'coloured-panel-bands', 'sky-terrace-caps', 'terraced-green-roofs', 'roof-garden-car-parks', 'shade-sail-court', 'elevated-light-rail', 'mall-galleries-round-a-court', 'bus-interchange-hall', 'hawker-hall', 'rock-bund-shore', 'pile-jetty', 'lookout-deck', 'riding-stable', 'seafood-settlement', 'old-road-rain-trees', 'bent-roads'];
  scene.userData.referenceFeatures = ['jewel-bridge-exterior-0:precinct-olive-and-white-facade-only', 'waterway-point-outdoor02-0:street-podium-and-residential-screens'];
  scene.userData.researchedFeatures = ['watertown-residential-over-retail', 'waterway-point-terraced-frontage'];

  // Levolution (docs/LEVOLUTION.md): the waterway comes over its south bank between the Jewel Bridge and Punggol
  // Road, across the promenade and the lawn behind it.
  stageFlood(kit, 'waterway-flood', FLOOD_ZONES);
  // The shelter between the lily pond and the playground comes down (Punggol Point); the awning on the lawn south of
  // the hawker centre comes down (One Punggol); a rain tree falls across the north promenade and the event tent in
  // the mall's court comes down (the large arena).
  stageCanopy(kit, 'point-shelter', 54, -160, 8, 6);
  stageCanopy(kit, 'hawker-awning', -56, 118, 12, 5);
  stageTree(kit, 'promenade-tree', -8, -96.5, 0, 13);
  stageCanopy(kit, 'court-tent', 10, -8.5, 10, 5);
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('punggol', [PUNGGOL_SPAWN, ...PUNGGOL_STAMPS, ...arenaPoints('punggol')]);
  const fits = (x: number, z: number, r: number) => clearOfPassages('punggol', x, z, r) && Math.abs(x) < 250 && z < 208 && z > shoreAt(x) + 3 && !insidePunggolWater(x, z) && distanceToWaterway(x, z) > PUNGGOL_CHANNEL.top + punggolBasin(x) + 1
    && !keepClear.some(k => within(k, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const species = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  // The range's helicopter sets down on the open road by the east bank and in the south-east precinct (range-field.ts
  // looks for a clear pad near the sectors' anchors): a rain tree's crown would fill either, so the verges leave them bare.
  const landings = [around(212, 27, 16), around(140, 71, 16)];
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && !landings.some(r => within(r, t.x, t.z, 0)) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, species[t.species], true);
  });
  yield;
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }
  const m = PUNGGOL_MALL, c = PUNGGOL_MALL_COURT;
  const world = withVerticalPlaces(withVerticalRoutes(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = -186 - ((time * .9 + index * 9) % 36); person.rotation.y = 0; }
        else { person.position.x = -24 + ((time * 1.3 + index * 17) % 70); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), routes), [{
    id: 'waterway-retail-atrium', name: 'Waterway Point galleries and court',
    note: 'Two galleries of shops round an open court, reached by steps from the town square, from the court and from Punggol Central; a gameplay interpretation below the residential slabs, not a surveyed mall plan.',
    floors: [
      ...PUNGGOL_MALL_FLOORS.flatMap(y => [
        { id: `front-${y}`, x: (m.minX + m.maxX) / 2, z: (m.minZ + c.minZ) / 2, y, width: m.maxX - m.minX, depth: c.minZ - m.minZ },
        { id: `rear-${y}`, x: (m.minX + m.maxX) / 2, z: (c.maxZ + m.maxZ) / 2, y, width: m.maxX - m.minX, depth: m.maxZ - c.maxZ },
        { id: `west-${y}`, x: (m.minX + c.minX) / 2, z: (c.minZ + c.maxZ) / 2, y, width: c.minX - m.minX, depth: c.maxZ - c.minZ },
        { id: `east-${y}`, x: (c.maxX + m.maxX) / 2, z: (c.minZ + c.maxZ) / 2, y, width: m.maxX - c.maxX, depth: c.maxZ - c.minZ },
      ]),
      { id: 'square-west-landing', x: m.minX + 2.5, z: m.minZ - 2.5, y: 5, width: 5, depth: 5 },
      { id: 'square-east-landing', x: m.maxX - 2.5, z: m.minZ - 2.5, y: 5, width: 5, depth: 5 },
    ],
    connections: [
      { id: 'square-west-steps', from: { x: -5, z: m.minZ - 2.5, y: 0 }, to: { x: m.minX + 5, z: m.minZ - 2.5, y: 5 }, width: 5, stairs: true },
      { id: 'square-east-steps', from: { x: 25, z: m.minZ - 2.5, y: 0 }, to: { x: m.maxX - 5, z: m.minZ - 2.5, y: 5 }, width: 5, stairs: true },
      { id: 'court-west-steps', from: { x: 4, z: c.minZ + 3, y: 0 }, to: { x: c.minX, z: c.minZ + 3, y: 5 }, width: 5, stairs: true },
      { id: 'court-east-steps', from: { x: 16, z: c.maxZ - 3, y: 0 }, to: { x: c.maxX, z: c.maxZ - 3, y: 5 }, width: 5, stairs: true },
      { id: 'court-flight-west', from: { x: -4, z: c.minZ, y: 5 }, to: { x: -4, z: c.maxZ, y: 10 }, width: 4, stairs: true },
      { id: 'court-flight-east', from: { x: 24, z: c.maxZ, y: 5 }, to: { x: 24, z: c.minZ, y: 10 }, width: 4, stairs: true },
      { id: 'street-steps', from: { x: 30, z: m.maxZ + 22, y: 0 }, to: { x: 30, z: m.maxZ, y: 5 }, width: 7, stairs: true },
    ],
    fixtures: PUNGGOL_MALL_FLOORS.flatMap(y => [(m.minX + c.minX) / 2, (c.maxX + m.maxX) / 2].map(x => ({ x, y: y + 1.4, z: (c.minZ + c.maxZ) / 2 + (x < 10 ? -6 : 6), width: 5, height: 2.8, depth: 9, color: '#65808a' }))),
  }]);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
