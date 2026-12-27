import { faceUp } from './face-up';
import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { isCarSized, parkCar } from './parked-cars';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BUKIT_TIMAH_STAMPS } from '../data/region-stamps.ts';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { slabPoint } from './yishun-layout';
import { streetGroundSteps, quad } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { clearOfPassages } from './passages';
import { accelerateMeshRaycast } from './mesh-raycast';
import { bukitTimahGroundHeight, buildBukitTimahGround, BUKIT_TIMAH_PAD_LEVELS } from './bukit-timah-ground';
import { bukitTimahWaterRows, deckRect, houseLot, insideBukitTimahForest, insideBukitTimahQuarry, insideBukitTimahWater, insideOutline, lineDistance, offsetRing, ringDistance, shoreDistance, turnedOutline,
  BUKIT_TIMAH_AREAS, BUKIT_TIMAH_BEAUTY_WORLD, BUKIT_TIMAH_BEAUTY_WORLD_ARCADE, BUKIT_TIMAH_BUNGALOWS, BUKIT_TIMAH_CANAL, BUKIT_TIMAH_CANAL_BANK, BUKIT_TIMAH_COMMUNITY_CLUB, BUKIT_TIMAH_CONDOS, BUKIT_TIMAH_COURTS,
  BUKIT_TIMAH_DECKS, BUKIT_TIMAH_FIELD, BUKIT_TIMAH_FIRE_STATION, BUKIT_TIMAH_FIVE_FOOT, BUKIT_TIMAH_FOOD_CENTRE, BUKIT_TIMAH_FOREST, BUKIT_TIMAH_HILL_FOOT, BUKIT_TIMAH_HINDHEDE_BLOCK, BUKIT_TIMAH_HOUSE, BUKIT_TIMAH_HOUSES, BUKIT_TIMAH_KERBED,
  BUKIT_TIMAH_LAND, BUKIT_TIMAH_NATURE_PARK, BUKIT_TIMAH_PLATFORM, BUKIT_TIMAH_PLAZA, BUKIT_TIMAH_QUARRY, BUKIT_TIMAH_QUARRY_BANK, BUKIT_TIMAH_QUARTERS, BUKIT_TIMAH_RAIL_LEVEL, BUKIT_TIMAH_RAILWAY_STATION, BUKIT_TIMAH_SHOPPING_CENTRE, BUKIT_TIMAH_SHOPPING_PASSAGE,
  BUKIT_TIMAH_SHOP_ROWS, BUKIT_TIMAH_SLABS, BUKIT_TIMAH_SLAB_FOOT, BUKIT_TIMAH_STATION_ENTRANCES, BUKIT_TIMAH_STATION_YARD, BUKIT_TIMAH_STREETS, BUKIT_TIMAH_STREET_LAND, BUKIT_TIMAH_SUMMIT, BUKIT_TIMAH_TRUSS, BUKIT_TIMAH_VISITOR_CENTRE,
  type BukitTimahCondo, type BukitTimahShopRow, type BukitTimahSlab, type Rect, type Turned } from './bukit-timah-layout';
export { BUKIT_TIMAH_KERBED, BUKIT_TIMAH_MAP_ROADS } from './bukit-timah-layout';

// On Beauty World's forecourt by the station's entrance, looking up Upper Bukit Timah Road's line to the hill.
export const BUKIT_TIMAH_SPAWN = { x: -31, z: 72, yaw: -.48 };
export const BUKIT_TIMAH_BOUNDS = { minX: -255, maxX: 255, minZ: -210, maxZ: 210,
  groundHeight: (x: number, z: number) => bukitTimahGroundHeight(x, z) + BUKIT_TIMAH_KERBED.height(x, z) };
export { BUKIT_TIMAH_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Bukit Timah, rebuilt in December 2026 from the `hill-and-corridor` level plan
 * (src/plans/bukit-timah-hill-and-corridor.ts). North is -z. Upper Bukit Timah Road comes down from the north-west to
 * the Beauty World junction, where Bukit Timah Road goes on east, Jalan Jurong Kechil west and Jalan Anak Bukit south.
 * The Rail Corridor runs beside the road at the foot of the hill, climbs a bank, crosses Bukit Timah Road and the canal
 * on the steel truss and reaches the old station on its yard. The hill fills the north: the visitor centre at the end
 * of Hindhede Drive, Hindhede Quarry's lake under its face, Summit Road and the paths up to the summit. The ground is
 * data in bukit-timah-layout.ts and its heights are in bukit-timah-ground.ts. The tall trees at the reserve's entrance
 * and the dark open truss are the reviewed features. Everything else is drawn from general knowledge
 * (docs/BUKIT-TIMAH.md).
 */
export function buildBukitTimahScene() { return takeAllSteps(buildBukitTimahSteps()); }
/** The district's building, able to stop between its sections (district-standby.ts). */
export function* buildBukitTimahSteps() {
  const kit = createSceneKit({ look: 'nature',
    background: '#c9dad6', fogNear: 290, fogFar: 880,
    sun: { x: -140, y: 200, z: -110 }, shadow: { extent: 260, far: 670 },
    hemisphere: { sky: '#f2f8f6', ground: '#6f7458', intensity: 1.78 },
  });
  const { scene, cylinder, solid, walker, stampRings, mat, geo } = kit;
  const gy = bukitTimahGroundHeight, LEVEL = BUKIT_TIMAH_RAIL_LEVEL;
  yield;
  /** What is being built stands this far over the town's level: the station's yard, a shelter's pad on the hill. */
  let lift = 0;
  const raised = (y: number, build: () => void) => { const before = lift; lift = y; try { build(); } finally { lift = before; } };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, parent: THREE.Object3D = scene, shadow = false) => kit.box(x, y + lift, z, w, h, d, material, parent, shadow);
  const round = (x: number, y: number, z: number, r: number, h: number, material: THREE.Material) => cylinder(x, y + lift, z, r, h, material);
  const sign = (text: string, x: number, y: number, z: number, w?: number, h?: number, color?: string, textColor?: string) => kit.sign(text, x, y + lift, z, w, h, color, textColor);

  const white = mat('#e9e7d8'), pale = mat('#e6dfcd'), stone = mat('#b4b3aa'), concrete = mat('#a8a79d'), dark = mat('#36434a');
  const quarryWater = kit.water('lake'), canalWater = kit.water('pond');
  const wood = mat('#7a6046'), plank = wood, leaf = mat('#4a7242'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const zinc = stone, steel = roundMetalBars(mat('#adb5b8', .3, .55)), glass = mat('#6d90a0', .24, .3);
  const teal = mat('#2f6b6b'), rust = mat('#a8563a'), navy = mat('#2b4a6b'), gold = mat('#c59a34', .42, .55), brown = wood;
  const greenTile = mat('#3f6b4c'), fireRed = mat('#b03a2e'), timber = mat('#33302b'), trussSteel = timber, ballast = stone;
  const shopColors = ['#e0d3ae', '#a9c2b4', '#d9bfa2', '#9fb4c6', '#cfa79b', '#d8cf9e'].map(color => mat(color));
  const panels = [shopColors[2], pale, shopColors[3], pale, rust];
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['cafe', 'bakery', 'kopitiam', 'classroom'];

  // Ground. The district is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways
  // a kerb down, with kerbs, verges, footways and road paint. The hill and the railway's bank are ground of their own
  // (bukit-timah-ground.ts), and the town's sheet is left out under them.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  yield;
  // The two main roads have four lanes: a double line down the middle and a broken line each side of it, left off
  // at the crossings and where another road joins.
  const laneLines: number[] = [];
  for (const id of ['upper-bukit-timah-road', 'bukit-timah-road']) {
    const line = planPath(BUKIT_TIMAH_STREETS.find(s => s.id === id)!, 8), others = BUKIT_TIMAH_STREETS.filter(s => s.kind === 'road' && s.id !== id).map(s => ({ reach: s.width / 2 + 9, line: planPath(s, 4) }));
    let run = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / length, tz = (bz - az) / length, nx = -tz, nz = tx;
      for (let d = 1.5 - run % 3; d < length; d += 3) {
        const x = ax + tx * d, z = az + tz * d, n = Math.round((run + d) / 3);
        if (Math.abs(x) > 252 || Math.abs(z) > 207 || BUKIT_TIMAH_KERBED.crossingAt(x, z, 5) || others.some(o => lineDistance(o.line, x, z) < o.reach)) continue;
        for (const off of [-.16, .16]) quad(laneLines, x + nx * off, z + nz * off, tx, tz, 1.5, .06);
        if (n % 3 === 0) for (const off of [-3.5, 3.5]) quad(laneLines, x + nx * off, z + nz * off, tx, tz, 1.5, .06);
      }
      run += length;
    }
  }
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, BUKIT_TIMAH_KERBED, {
    key: 'bukit-timah', land: BUKIT_TIMAH_STREET_LAND, tarmac: mat('#575d5f', .9), water: insideBukitTimahWater, markings: [{ triangles: laneLines, color: 'white' }],
    within: (x, z) => Math.abs(x) < 253 && Math.abs(z) < 208,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const litter = layer('#6f7f52', 1), turf = layer('#93ac74', 2), square = layer('#c2bcab', 2), pavement = layer('#bab5a8', 3), lane = layer('#d2c9b2', 4), gravel = layer('#b9b09a', 4), dirt = layer('#a8987a', 4), rubber = layer('#b06a4a', 4), tarmac = layer('#575d61', 5), poolBlue = layer('#5aa3b4', 5); poolBlue.roughness = .24;
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  const centre = (r: Rect) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, d: r.maxZ - r.minZ });
  const hillHole = offsetRing(BUKIT_TIMAH_HILL_FOOT, -4), yardHole = offsetRing(BUKIT_TIMAH_STATION_YARD, -3);
  {
    const land = shapeOf(BUKIT_TIMAH_LAND); land.holes.push(shapeOf(hillHole), shapeOf(yardHole), shapeOf(BUKIT_TIMAH_CANAL));
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2).translate(0, -.02, 0))), mat('#87a06c'));
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  const terrain = buildBukitTimahGround();
  terrain.meshes.forEach(mesh => scene.add(mesh));
  yield;
  // A water in its basin: a bank that falls from its top to the water all the way round, a flat bed under it and the
  // water itself. With a bed of its own each is water over a basin the district carved (water-beds), so none is
  // generated for it. The sheet is a band of quads along the bank and one piece inside it, so that no sliver of a face
  // lies over the top of the bank.
  function basin(name: string, outline: readonly PlanPoint[], b: { run: number; surface: number; bed: number }, tones: readonly string[], water: THREE.Material) {
    const n = outline.length, positions: number[] = [], colors: number[] = [], indices: number[] = [], shades = tones.map(color => new THREE.Color(color));
    const rings = [outline, offsetRing(outline, -(b.run - .6)), offsetRing(outline, -(b.run + 2.4))], heights = [-.02, b.surface + .1, b.bed];
    for (let i = 0; i < n; i++) rings.forEach((ring, k) => { positions.push(ring[i][0], heights[k], ring[i][1]); colors.push(shades[k].r, shades[k].g, shades[k].b); });
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k, c = (i + 1) % n * 3 + k; indices.push(a, a + 1, c, c, a + 1, c + 1); }
    const banks = geo(new THREE.BufferGeometry()); banks.setIndex(indices);
    banks.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); banks.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); faceUp(banks);
    const earth = mat('#ffffff', .96); earth.vertexColors = true; earth.side = THREE.DoubleSide;
    const slopes = new THREE.Mesh(banks, earth); slopes.name = `bukit-timah-${name}-banks`; slopes.receiveShadow = true; slopes.userData.waterBed = b.surface; scene.add(slopes);
    const floor = new THREE.Mesh(geo(new THREE.ShapeGeometry(shapeOf(offsetRing(outline, -(b.run + 2)))).rotateX(-Math.PI / 2).translate(0, b.bed - .02, 0)), mat(tones[2], .96)); floor.name = `bukit-timah-${name}-bed`; floor.userData.waterBed = b.surface; scene.add(floor);
    const inner = offsetRing(outline, -(b.run - .1)), outer = offsetRing(outline, -(b.run + 3)), band: number[] = [];
    const flip = (inner[1][0] - inner[0][0]) * (outer[0][1] - inner[0][1]) - (inner[1][1] - inner[0][1]) * (outer[0][0] - inner[0][0]) < 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, quad = flip ? [inner[i], inner[j], outer[i], inner[j], outer[j], outer[i]] : [inner[i], outer[i], inner[j], inner[j], outer[i], outer[j]];
      for (const [x, z] of quad) band.push(x, b.surface, z);
    }
    const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.Float32BufferAttribute(band, 3)); strip.computeVertexNormals();
    const far = new THREE.ShapeGeometry(shapeOf(outer)).rotateX(-Math.PI / 2).translate(0, b.surface, 0).toNonIndexed(); far.deleteAttribute('uv');
    const whole = geo(mergeGeometries([strip, far], false)!); strip.dispose(); far.dispose();
    const sheet = new THREE.Mesh(whole, water); sheet.name = `bukit-timah-${name}-water`; sheet.receiveShadow = true; sheet.userData.rainContact = 'water'; scene.add(sheet);
  }
  basin('quarry', BUKIT_TIMAH_QUARRY, BUKIT_TIMAH_QUARRY_BANK, ['#8a8a6c', '#8f8a7c', '#6f7566'], quarryWater);
  basin('canal', BUKIT_TIMAH_CANAL, BUKIT_TIMAH_CANAL_BANK, ['#a8a79d', '#9b9a90', '#8d8c83'], canalWater);
  for (const waterRow of bukitTimahWaterRows()) kit.obstacles.push({ ...waterRow, maxY: .2 });

  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number, holes: readonly (readonly PlanPoint[])[] = []) {
    const shape = shapeOf(outline); shape.holes.push(...holes.map(shapeOf));
    const part = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const around = (x: number, z: number, r: number): Rect => ({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
  const roads = BUKIT_TIMAH_STREETS.filter(street => street.kind === 'road');
  const walks = BUKIT_TIMAH_STREETS.filter(street => street.kind === 'walk');
  yield;
  /** A walk that climbs is laid on the ground it climbs; one on the level town is a flat patch like the squares. */
  const climbs = (id: string) => planPath(BUKIT_TIMAH_STREETS.find(s => s.id === id)!, 4).some(([x, z]) => gy(x, z) > .02 || insideOutline(BUKIT_TIMAH_HILL_FOOT, x, z));
  const CORRIDOR = ['rail-corridor-north', 'rail-corridor', 'rail-corridor-bank', 'rail-corridor-station'], TARMAC = ['summit-road', 'station-drive', 'condo-drive', 'swiss-club-lane', 'swiss-club-lane-east'];
  const TRAILS = ['south-view-path', 'cave-path', 'kampong-trail', 'jungle-fall-path', 'quarry-path', 'bank-steps', 'rock-path', 'catchment-path', 'keruing-path', 'tiup-tiup-path', 'summit-steps', 'kampong-link'];
  const surfaceOf = (id: string) => CORRIDOR.includes(id) ? gravel : TARMAC.includes(id) ? tarmac : TRAILS.includes(id) ? dirt : lane;
  yield;
  // Leaf litter under the trees off the hill, with the hill's own ground and the quarry holes in it.
  flat(BUKIT_TIMAH_FOREST, litter, .001, [hillHole]);
  yield;
  // Round the quarry the hill's ground is level and is left to this collar.
  flat(offsetRing(BUKIT_TIMAH_QUARRY, 5.4), litter, .001, [BUKIT_TIMAH_QUARRY]);
  for (const lawn of [BUKIT_TIMAH_FIELD, BUKIT_TIMAH_NATURE_PARK, ...BUKIT_TIMAH_CONDOS.map(c => c.grounds)]) flat(rectOutline(lawn), turf, .002);
  for (const area of BUKIT_TIMAH_AREAS) flat(planOutline(area), area.kind === 'pavement' ? tarmac : square, area.kind === 'pavement' ? .016 : .004);
  for (const [x, z] of BUKIT_TIMAH_COURTS) flat([[x - 9, z - 7], [x + 9, z - 7], [x + 9, z + 7], [x - 9, z + 7]], rubber, .014);
  for (const block of BUKIT_TIMAH_SLABS) flat(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, c]) => slabPoint(block, a * (block.long / 2 + 1), c * (block.deep / 2 + (c > 0 ? 2.4 : 1)))), pavement, .006);
  yield;
  // Each house's drive, from its porch out to the road's footway.
  for (const [i, h] of BUKIT_TIMAH_HOUSES.entries()) { const H = BUKIT_TIMAH_HOUSE, side = i % 2 ? 1 : -1; flat(([[side * 2.6 - 2.3, H.deep / 2], [side * 2.6 + 2.3, H.deep / 2], [side * 2.6 + 2.3, H.deep / 2 + H.garden + 3.6], [side * 2.6 - 2.3, H.deep / 2 + H.garden + 3.6]] as const).map(([u, v]) => slabPoint(h, u, v)), pavement, .006); }
  yield;
  // Each condominium's drive, from the road's footway in through its gate.
  for (const c of BUKIT_TIMAH_CONDOS) { const g = c.gate, x0 = g.x + g.out * 7.4, x1 = g.x - g.out * 12; flat([[Math.min(x0, x1), g.z - 3.2], [Math.max(x0, x1), g.z - 3.2], [Math.max(x0, x1), g.z + 3.2], [Math.min(x0, x1), g.z + 3.2]], tarmac, .016); }
  yield;
  // Each condominium's pool and the deck round it, over its lawn.
  for (const { pool } of BUKIT_TIMAH_CONDOS) { flat(rectOutline({ minX: pool.minX - 2.5, maxX: pool.maxX + 2.5, minZ: pool.minZ - 2.5, maxZ: pool.maxZ + 2.5 }), square, .008); flat(rectOutline(pool), poolBlue, .02); }
  yield;
  // The five-foot ways and the back yards of the shop rows.
  for (const row of BUKIT_TIMAH_SHOP_ROWS) flat(turnedOutline(row, row.units * row.unit + 1, row.deep, 2.4, 2.6), pavement, .006);
  for (const street of walks) if (!climbs(street.id)) flat(planRibbon(planPath(street), street.width), surfaceOf(street.id), .012);
  for (const [i, [material, parts]] of [...pieces].entries()) {
    const mesh = new THREE.Mesh(geo(yield* streets.offRoadSteps(`layer-${i}`, mergeGeometries(parts, false)!)), material);
    mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
    ownRaycasts.push(lazyRaycast(mesh));
    yield 'ground';
  }
  yield;
  // Paving on ground that is not level: the walks that climb, the station's yard and the summit's clearing. Each is a
  // strip or a patch sampled every half metre and laid a hand's width over the ground, in one mesh.
  {
    const at: number[] = [], tint: number[] = [], faces: number[] = [];
    const lay = (x: number, z: number) => { const h = gy(x, z); return h + .014 + Math.min(.07, h * .5); };
    const strip = (line: readonly PlanPoint[], width: number, color: string, extra = 0, under: (x: number, z: number) => boolean = () => false) => {
      const c = new THREE.Color(color), across = Math.max(4, Math.ceil(width / .7)), hidden = (v: number) => under(at[v * 3], at[v * 3 + 2]);
      for (let s = 1; s < line.length; s++) {
        const a = line[s - 1], b = line[s], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, steps = Math.max(1, Math.ceil(length / .7)), nx = -(b[1] - a[1]) / length, nz = (b[0] - a[0]) / length, first = at.length / 3, before = s > 1 ? .5 : 0, after = s < line.length - 1 ? .5 : 0;
        for (let n = 0; n <= steps; n++) for (let k = 0; k <= across; k++) {
          const run = -before + (length + before + after) * n / steps, side = (k / across - .5) * width, x = a[0] + (b[0] - a[0]) * run / length + nx * side, z = a[1] + (b[1] - a[1]) * run / length + nz * side;
          at.push(x, lay(x, z) + extra, z); tint.push(c.r, c.g, c.b);
        }
        for (let n = 0; n < steps; n++) for (let k = 0; k < across; k++) { const v = first + n * (across + 1) + k; if (![v, v + 1, v + across + 1, v + across + 2].every(hidden)) faces.push(v, v + 1, v + across + 1, v + 1, v + across + 2, v + across + 1); }
      }
    };
    const patch = (r: Rect, color: string, extra = 0, cell = 2) => {
      const c = new THREE.Color(color), nx = Math.ceil((r.maxX - r.minX) / cell), nz = Math.ceil((r.maxZ - r.minZ) / cell), first = at.length / 3;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = r.minX + (r.maxX - r.minX) * i / nx, z = r.minZ + (r.maxZ - r.minZ) * j / nz; at.push(x, lay(x, z) + extra, z); tint.push(c.r, c.g, c.b); if (i < nx && j < nz) { const v = first + j * (nx + 1) + i; faces.push(v, v + nx + 1, v + 1, v + 1, v + nx + 1, v + nx + 2); } }
    };
    const colourOf = (id: string) => `#${(surfaceOf(id) as THREE.MeshStandardMaterial).color.getHexString()}`;
    // Where two meet, the road lies over the gravel and the gravel over a path's earth; a path is left out altogether
    // where Summit Road covers it, so that no sliver of it shows through on the slope.
    const summitRoad = planPath(walks.find(s => s.id === 'summit-road')!, 8), underRoad = (x: number, z: number) => lineDistance(summitRoad, x, z) < 2.2;
    for (const street of walks) if (climbs(street.id)) strip(planPath(street, 8).filter(([x, z]) => Math.abs(x) < 262 && Math.abs(z) < 216), street.width, colourOf(street.id), TARMAC.includes(street.id) ? .022 : CORRIDOR.includes(street.id) ? .011 : 0, TRAILS.includes(street.id) ? underRoad : undefined);
    // The station's platform and the apron round its buildings; the summit's clearing; each shelter's pad. Those on the
    // hill are sampled as finely as the paths, so that where their corners go over the slope no path shows through.
    patch({ minX: BUKIT_TIMAH_PLATFORM.minX, maxX: BUKIT_TIMAH_RAILWAY_STATION.maxX + 3, minZ: BUKIT_TIMAH_PLATFORM.minZ - 4, maxZ: BUKIT_TIMAH_PLATFORM.maxZ + 4 }, '#c2bcab', .035);
    patch({ minX: BUKIT_TIMAH_QUARTERS.minX - 6, maxX: BUKIT_TIMAH_QUARTERS.maxX + 2, minZ: BUKIT_TIMAH_QUARTERS.minZ - 8, maxZ: BUKIT_TIMAH_QUARTERS.maxZ + 2 }, '#c2bcab', .035);
    patch(around(BUKIT_TIMAH_SUMMIT.x, BUKIT_TIMAH_SUMMIT.z, BUKIT_TIMAH_SUMMIT.clearing - 1.5), '#b9b09a', .035, .7);
    for (const pad of BUKIT_TIMAH_PAD_LEVELS) patch(around(pad.x, pad.z, pad.r - .5), '#b9b09a', .035, .7);
    const drawn = geo(new THREE.BufferGeometry()); drawn.setIndex(faces);
    drawn.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); drawn.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); drawn.computeVertexNormals();
    const laid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }); ownMaterials.push(laid);
    const paths = new THREE.Mesh(drawn, laid); paths.name = 'Bukit Timah trails'; paths.receiveShadow = true; paths.userData.groundSurface = paths.userData.groundPaving = true; scene.add(paths);
    ownRaycasts.push(accelerateMeshRaycast(paths));
  }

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
  /** Something low to crouch behind: `h` metres tall, and a shot goes over it. */
  const low = (x: number, z: number, w: number, d: number, h: number, base = 0) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: lift + base, maxY: lift + base + h });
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
    for (let i = -2; i <= 2; i++) { const [px, pz] = axis === 'x' ? [x + i * .9, z] : [x, z + i * .9]; box(px, .45, pz, axis === 'x' ? .08 : 1.5, .9, axis === 'x' ? 1.5 : .08, steel); if (i % 2) box(px + (axis === 'x' ? .2 : 0), .55, pz + (axis === 'x' ? 0 : .2), axis === 'x' ? .12 : 1.6, .6, axis === 'x' ? 1.6 : .12, i > 0 ? rust : teal); }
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
  const vehicle = (x: number, z: number, w: number, d: number, h: number, body: THREE.Material) => { if (isCarSized(w, d, h)) { parkCar(scene, x, z, w > d ? 'x' : 'z', lift); return solid(x, z, w, d); } box(x, h / 2 + .3, z, w, h, d, body, scene, true); box(x, h * .62 + .3, z, w + .08, h * .3, d + .08, dark); box(x, .25, z, w - .2, .5, d * .8, dark); solid(x, z, w, d); };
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
    if (!text) { box(x + (axis === 'z' ? .12 : 0), 1.5, z + (axis === 'x' ? .12 : 0), axis === 'x' ? 2.1 : .06, .7, axis === 'x' ? .06 : 2.1, greenTile); return; }
    const panel = sign(text, x + (axis === 'z' ? .12 : 0), 1.5, z + (axis === 'x' ? .12 : 0), 2.2, .8, '#2f5140'); if (axis === 'z') panel.rotation.y = Math.PI / 2;
  };
  yield;
  /** Something built in a road's own frame (bukit-timah-layout.ts): `u` runs along its front, `v` out towards the road. */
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
  const T = BUKIT_TIMAH_TRUSS, S = BUKIT_TIMAH_SUMMIT;
  yield;
  // Hardpoint rings and the strips of ground where the arenas' teams start (district-team-arenas.ts).
  const CLEAR_FOR_MATCHES: readonly Rect[] = [
    // The station's arena: its three rings along the old line, and the two sides where its teams start.
    around(114, 158, 6), around(110, 136, 6), around(114, 184, 6), { minX: 65.5, maxX: 74.5, minZ: 161.5, maxZ: 175.5 }, { minX: 158, maxX: 164, minZ: 138, maxZ: 178 },
    // Beauty World's arena: its three rings along the arcade's line, the yard north of the mall and the lawn south of
    // Jalan Jurong Kechil where its teams start.
    around(-102, 57, 6), around(-77, 57, 5), around(-49, 57, 6), { minX: -88, maxX: -74, minZ: 10.5, maxZ: 21.5 }, { minX: -77, maxX: -51, minZ: 93, maxZ: 100.5 },
    // The hill's arena: the two clearings (the summit's is kept clear already) and the stretches of Summit Road and of
    // the Cave Path where its teams start.
    around(60, -70, 8), around(64, -156, 8), { minX: 3, maxX: 20.5, minZ: -121, maxZ: -100 }, { minX: 96, maxX: 115, minZ: -109, maxZ: -88 }];
  /** Ground a tree must keep off: the paved squares, the lawns, the houses, the gateways and where a player arrives. */
  const keepClear: readonly Rect[] = [...BUKIT_TIMAH_AREAS.map(area => boundsOf(area.outline)), BUKIT_TIMAH_FIELD, BUKIT_TIMAH_NATURE_PARK, ...BUKIT_TIMAH_HOUSES.map(h => boundsOf(houseLot(h))),
    around(BUKIT_TIMAH_SPAWN.x, BUKIT_TIMAH_SPAWN.z, 6), ...CLEAR_FOR_MATCHES, ...GATEWAYS.flatMap(([x, z]) => [around(x, z, 7)]), around(S.x, S.z, S.clearing), ...BUKIT_TIMAH_PAD_LEVELS.map(p => around(p.x, p.z, p.r + 1)),
    ...BUKIT_TIMAH_DECKS.map(b => { const r = deckRect(b); return { minX: r.minX - 2.5, maxX: r.maxX + 2.5, minZ: r.minZ - 6, maxZ: r.maxZ + 6 }; }),
    { minX: T.x - 17, maxX: T.x + 17, minZ: T.northZ - 16, maxZ: T.southZ + 8 }, { minX: BUKIT_TIMAH_PLATFORM.minX - 12, maxX: BUKIT_TIMAH_RAILWAY_STATION.maxX + 4, minZ: BUKIT_TIMAH_PLATFORM.minZ - 6, maxZ: BUKIT_TIMAH_PLATFORM.maxZ + 6 }];
  /** Where patrols, posts and loot are sent: nothing is planted or stood within a car's width of one. */
  const anchors = REGION_SECTORS['bukit-timah'].flatMap(sector => sector.anchors);
  const nearAnchor = (x: number, z: number, r = 5) => anchors.some(p => Math.hypot(p.x - x, p.z - z) < r);
  const treeSpots: PlanPoint[] = [];
  const walkLines = walks.map(street => ({ id: street.id, half: street.width / 2, line: planPath(street, 3) }));
  const offWalks = (x: number, z: number, r: number, own?: string) => !walkLines.some(({ id, half, line }) => id !== own && lineDistance(line, x, z) < (own ? half + 1.6 : r));
  const onLand = (x: number, z: number, shore = 2.6) => Math.abs(x) < 251 && Math.abs(z) < 206 && !insideBukitTimahWater(x, z) && shoreDistance(x, z) > shore;
  yield;
  /** Open sky kept over King Albert Park green, a lawn among Toh Yi's flats and one by the
   * junction: nothing tall stands there, so that a parachute has a clear column down (paratrooper-districts.test.ts)
   * and a helicopter can be parked and lift off (range-field.ts). */
  const OPEN_SKY = [{ x: 217, z: 176, r: 36 }, { x: -196, z: -8, r: 13 }, { x: 36, z: 72, r: 13 }, { x: -225, z: -168, r: 14 }] as const;
  yield;
  /** Whether something may stand here: on land, off every road, walk, stamp, anchor and arrival, and clear of what is built. */
  const free = (x: number, z: number, room = 1.5, walk = 3.2, own?: string) => onLand(x, z) && kerbDistance(x, z) > 1.5 && !OPEN_SKY.some(c => Math.hypot(c.x - x, c.z - z) < c.r)
    && !keepClear.some(r => within(r, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room)
    && clearOfPassages('bukit-timah', x, z, room) && !BUKIT_TIMAH_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) && !nearAnchor(x, z) && offWalks(x, z, walk, own);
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
  /** A palm: its trunk stops a round. */
  const palm = (x: number, z: number, height: number, species: 'royal' | 'sealing-wax' | 'footstool' | 'cycad' | 'tree-fern' | 'coconut' | 'nibong' = 'royal') => {
    if (!free(x, z, 1.6, 2.4) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 5)) return false;
    kit.palm(species, x, z, height, gy(x, z)); solid(x, z, .6, .6); treeSpots.push([x, z]); return true;
  };
  yield;
  /** A timber rail on posts along a line, at the ground's own height, left out where `open` says. */
  const railing = (line: readonly PlanPoint[], closed: boolean, open: (x: number, z: number) => boolean = () => false, material: THREE.Material = wood) => {
    const n = line.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [ax, az] = line[i], [bx, bz] = line[(i + 1) % n], mx = (ax + bx) / 2, mz = (az + bz) / 2, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      if (length < .2 || open(mx, mz) || open(ax, az) || open(bx, bz)) continue;
      raised(gy(mx, mz), () => { turned(mx, 1.05, mz, length + .15, .12, .12, yaw, material); turned(mx, .6, mz, length + .15, .1, .1, yaw, material); box(ax, .58, az, .18, 1.16, .18, material); turnedSolid(mx, mz, length + .2, .3, yaw, 1.15); });
    }
  };

  // Hindhede Quarry. A timber rail runs along the top of the bank all the way round, open only where the lookout sets
  // off; gingers stand on the slope below it. The face rises behind the water on the north and the east: nobody
  // climbs it, and a rail stands along its top.
  {
    const decks = BUKIT_TIMAH_DECKS.map(b => { const r = deckRect(b); return { minX: r.minX - .8, maxX: r.maxX + .8, minZ: r.minZ - 1.5, maxZ: r.maxZ + 4 }; });
    const open = (x: number, z: number) => decks.some(r => within(r, x, z));
    railing(offsetRing(BUKIT_TIMAH_QUARRY, .3), true, open);
    offsetRing(BUKIT_TIMAH_QUARRY, -1.9).forEach(([x, z], i) => { if (i % 2) kit.plant(i % 3 ? 'heliconia' : 'torch-ginger', x, z, i % 3 ? 1.6 : 2.2, -.4); });
    // The face: where the ground ten metres off the bank stands more than five metres over it.
    const foot = offsetRing(BUKIT_TIMAH_QUARRY, 4.2), top = offsetRing(BUKIT_TIMAH_QUARRY, 11.5), n = foot.length;
    const steep = (i: number) => gy(top[i][0], top[i][1]) > 5;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n; if (!steep(i) && !steep(j)) continue;
      const [ax, az] = foot[i], [bx, bz] = foot[j], length = Math.hypot(bx - ax, bz - az);
      turnedSolid((ax + bx) / 2, (az + bz) / 2, length + .4, 1.2, Math.atan2(-(bz - az), bx - ax));
    }
    railing(top.filter((_, i) => steep(i) || steep((i + 1) % n) || steep((i - 1 + n) % n)), false);
    canalRail();
  }
  yield;
  // The canal: a steel rail along both sides of the channel, a headwall at each end.
  function canalRail() {
    const footbridge = deckRect(BUKIT_TIMAH_DECKS[1]);
    railing(offsetRing(BUKIT_TIMAH_CANAL, .4), true, (x, z) => within(footbridge, x, z, .9) || within({ minX: T.x - 16, maxX: T.x + 16, minZ: T.southZ - 1.5, maxZ: T.southZ + 2 }, x, z), steel);
    for (const x of [88, 236]) { box(x + (x < 100 ? -.6 : .6), .5, 119.4 + (x > 100 ? 11.8 : 0), 1.2, 2.2, 12, concrete); solid(x + (x < 100 ? -.6 : .6), 119.4 + (x > 100 ? 11.8 : 0), 1.2, 12); }
  }
  yield;
  // The decks. A level deck is a slab on piles with a rail down each side; the gap it leaves in the water's collision
  // is exactly the deck (bukit-timah-layout.ts). The quarry's lookout has a rail across its far end and a bench; the
  // canal's footbridge is open at both ends.
  for (const b of BUKIT_TIMAH_DECKS) {
    const r = deckRect(b), c = centre(r), bridge = b.id === 'footbridge', material = bridge ? concrete : plank, rail = bridge ? steel : wood;
    box(c.x, -.22, c.z, c.w + .3, .5, c.d, material, scene, true);
    for (let z = r.minZ + 2; z < r.maxZ - 1; z += 5) if (insideBukitTimahWater(c.x, z)) for (const side of [-1, 1]) box(c.x + side * (c.w / 2 - .5), -1.2, z, .5, 2.2, .5, bridge ? concrete : wood);
    for (const side of [-1, 1]) { const x = c.x + side * c.w / 2; box(x, 1.05, c.z, .1, .1, c.d, rail); box(x, .55, c.z, .08, .08, c.d, rail); for (let z = r.minZ; z <= r.maxZ; z += 3) box(x, .55, z, .14, 1.1, .14, rail); low(x, c.z, .2, c.d, 1.1); }
    if (!bridge) { box(c.x, 1.05, r.minZ, c.w, .1, .1, rail); box(c.x, .55, r.minZ, c.w, .08, .08, rail); low(c.x, r.minZ, c.w, .2, 1.1); bench(c.x, r.minZ + 1.6); bench(c.x - c.w / 2 + .8, c.z, 'z'); }
  }

  // Shophouses. A row is two or three storeys over a five-foot way: the shopfronts are set back behind a line of
  // columns that carry the floor above, signboards hang over the way and a tiled roof pitches front and back. The Rail
  // Mall is one storey under its roof with an awning on posts. Tables stand in the eating street's five-foot ways.
  const signBoards = [rust, teal, navy, gold, brown, greenTile];
  let shopIndex = 0;
  function shopRow(row: BukitTimahShopRow) {
    const f = frame(row), long = row.units * row.unit, deep = row.deep, FF = BUKIT_TIMAH_FIVE_FOOT, front = deep / 2, shopfront = front - FF, storey = 3.7, top = row.floors * storey, eating = row.id.startsWith('chin-nam'), mall = row.floors === 1;
    f.stand(-long / 2, long / 2, -deep / 2, shopfront);
    if (mall) { f.roof(long, deep - FF, top + .2, 2, rust, -FF / 2); f.put(0, 3.3, front - FF / 2 + .2, long, .2, FF + .6, zinc, true).rotation.order = 'YXZ'; }
    else { f.put(0, (top + storey) / 2, front - FF / 2, long, top - storey, FF, pale, true); f.roof(long, deep, top + .2, 2.2, rust); }
    overhead(f.bounds(-long / 2, long / 2, shopfront, front), mall ? 3.1 : storey, mall ? 3.6 : top);
    for (let i = 0; i < row.units; i++) {
      const u = -long / 2 + (i + .5) * row.unit, n = shopIndex++, colour = shopColors[n % shopColors.length];
      f.put(u, top / 2, (shopfront - deep / 2) / 2, row.unit - .3, top, deep - FF, colour, true);
      f.put(u, 1.6, shopfront + .12, row.unit - 1.8, 2.7, .22, shopGlass); f.put(u + row.unit / 2 - .7, 1.3, shopfront + .16, 1, 2.4, .26, dark);
      // The signboard: over the shopfront under the awning at the mall, on the face of the floor above elsewhere.
      f.put(u, mall ? 3.6 : storey + .7, mall ? shopfront + .3 : front + .16, row.unit - .8, 1, .3, signBoards[n % signBoards.length]); f.put(u, mall ? 3.6 : storey + .7, (mall ? shopfront + .3 : front + .16) + .18, row.unit - 2.4, .4, .08, white);
      if (!mall) for (let y = storey + 2.4; y < top - .8; y += storey) for (const du of [-row.unit / 4, row.unit / 4]) { f.put(u + du, y, front + .12, 1.5, 1.9, .22, glass); f.put(u + du - .95, y, front + .2, .3, 1.9, .14, n % 2 ? teal : rust); f.put(u + du + .95, y, front + .2, .3, 1.9, .14, n % 2 ? teal : rust); }
      // The back: a service door, a window over it and an air conditioner's ledge.
      f.put(u + 1.2, 1.1, -deep / 2 - .12, 1.1, 2.2, .22, dark); if (!mall) f.put(u, 5.4, -deep / 2 - .12, 1.6, 1.4, .22, glass); f.put(u - 1.6, 2.8, -deep / 2 - .5, 1, .7, .8, concrete);
      // A column at each party wall, on the kerb line of the five-foot way.
      const [cx, cz] = f.at(u - row.unit / 2 + .25, front - .3); round(cx, (mall ? 3.2 : storey) / 2, cz, mall ? .12 : .28, mall ? 3.2 : storey, mall ? zinc : pale); solid(cx, cz, .6, .6);
      // In the five-foot way: tables in front of every other shop of the eating street, a pot rack or a sign elsewhere.
      if (eating && i % 2 === 0) { for (const du of [-1.4, 1.4]) { const [tx, tz] = f.at(u + du, shopfront + 1.1); table(tx, tz, du > 0 ? stone : white); } }
      else if (n % 3 === 1) { f.put(u - .6, .6, shopfront + .8, 2.2, 1.2, 1, rust); f.put(u - .6, 1.4, shopfront + .8, 2, .5, .8, leaf); f.stand(u - 1.7, u + .5, shopfront + .3, shopfront + 1.3, 1.6); }
      else if (n % 3 === 2) { f.put(u, .55, shopfront + .7, .9, 1.1, .5, gold); f.stand(u - .45, u + .45, shopfront + .45, shopfront + .95, 1.1); }
    }
    { const [cx, cz] = f.at(long / 2 - .25, front - .3); round(cx, (mall ? 3.2 : storey) / 2, cz, mall ? .12 : .28, mall ? 3.2 : storey, mall ? zinc : pale); solid(cx, cz, .6, .6); }
    // Behind the row: bins, a bin centre at one end and a van at the other, so that nobody sees down the back.
    for (const du of [-long / 4, long / 4]) { f.put(du, .6, -deep / 2 - 1.2, 1.4, 1.2, 1.1, greenTile); f.stand(du - .7, du + .7, -deep / 2 - 1.75, -deep / 2 - .65, 1.2); }
  }
  BUKIT_TIMAH_SHOP_ROWS.forEach(shopRow);

  // Beauty World Centre. Four floors of shops with the food centre on the roof under a zinc canopy; an arcade crosses
  // it from the lane on the west to the forecourt on the east, with kiosks down it on alternate sides.
  {
    const B = BUKIT_TIMAH_BEAUTY_WORLD, c = centre(B), A = BUKIT_TIMAH_BEAUTY_WORLD_ARCADE, top = 17, ceiling = 4.8;
    for (const half of [{ ...B, maxZ: A.z - A.half }, { ...B, minZ: A.z + A.half }] as Rect[]) {
      const hc = centre(half); box(hc.x, top / 2, hc.z, hc.w, top, hc.d, shopColors[0], scene, true); kit.obstacles.push({ ...half, minY: 0, maxY: top + 4 });
      const face = hc.z < A.z ? half.maxZ + .12 : half.minZ - .12, outer = hc.z < A.z ? half.minZ - .14 : half.maxZ + .14;
      box(hc.x, 1.8, face, hc.w - 3, 2.8, .24, shopGlass); box(hc.x, 3.8, face, hc.w - 2, .7, .3, hc.z < A.z ? teal : rust);
      box(hc.x, 1.9, outer, hc.w - 4, 3, .3, shopGlass);
      for (let y = 6.6; y < top - 1; y += 3.6) { box(hc.x, y, outer, hc.w - 3, 1.8, .3, glass); for (const x of [B.minX - .14, B.maxX + .14]) box(x, y, hc.z, .3, 1.8, hc.d - 2, glass); }
      for (const x of [B.minX - .14, B.maxX + .14]) box(x, 1.9, hc.z, .3, 3, hc.d - 3, shopGlass);
    }
    const way: Rect = { minX: B.minX, maxX: B.maxX, minZ: A.z - A.half, maxZ: A.z + A.half }, wc = centre(way);
    box(wc.x, (ceiling + top) / 2 + .1, wc.z, wc.w, top - ceiling - .2, wc.d, shopColors[0], scene, true); box(wc.x, ceiling + .06, wc.z, wc.w, .12, wc.d, white); overhead(way, ceiling, top + 4);
    // A kiosk a quarter of the way in from each mouth, on opposite sides, so that the way through bends round them; the
    // middle is left clear.
    for (const [dx, side] of [[-12.4, -1], [12.4, 1]] as const) { hut(wc.x + dx, A.z + side * 2.3, 4.4, 3, 2.7, white, side < 0 ? teal : gold); bench(wc.x + dx * .6, A.z - side * 3.6); }
    // The roof: the food centre under a zinc canopy, behind a parapet.
    box(c.x, top + .5, c.z, c.w + .8, 1, c.d + .8, concrete); box(c.x, top + 4.2, c.z, c.w - 6, .3, c.d - 8, zinc, scene, true);
    for (const dx of [-14, 0, 14]) for (const dz of [-12, 12]) box(c.x + dx, top + 2.6, c.z + dz, .4, 3.2, .4, steel);
    sign('BEAUTY WORLD CENTRE', B.maxX + .5, 12, c.z, 30, 2.4, '#a8322d').rotation.y = Math.PI / 2;
    box(B.maxX + .3, 6.6, c.z + 9, .3, 1.2, 16, teal);
    // The forecourt: planters with trees, benches, racks, the taxi stand's shelter and lamps.
    for (const [x, z] of [[-50, 43], [-53, 66]] as const) { round(x, .4, z, 2, .8, concrete); low(x, z, 3.8, 3.8, .8); kit.plant('yellow-rain-tree', x, z, 9); solid(x, z, .9, .9); treeSpots.push([x, z]); }
    bench(-54.6, 73, 'z'); bench(-47, 77.4); rack(-54.6, 46, 'z'); lamp(-26, 70); lamp(-52, 38.6);
    box(-33, 3.2, 52, 3.4, .3, 12, steel, scene, true).rotation.y = -.73; for (const [x, z] of [[-36, 48], [-30, 56]] as const) post(x, z, 3.1, steel, .18);
  }
  yield;
  // Bukit Timah Shopping Centre, across the lane: a podium of shops with a slab of flats on it. A passage runs through
  // the podium from Toh Yi Drive to the lane, in line with Beauty World Centre's arcade, with a kiosk in it.
  {
    const B = BUKIT_TIMAH_SHOPPING_CENTRE, c = centre(B), W = BUKIT_TIMAH_SHOPPING_PASSAGE, podium = 8.4, top = 40, ceiling = 4.4;
    for (const half of [{ ...B, maxZ: W.z - W.half }, { ...B, minZ: W.z + W.half }] as Rect[]) {
      const hc = centre(half); box(hc.x, podium / 2, hc.z, hc.w, podium, hc.d, shopColors[2], scene, true); kit.obstacles.push({ ...half, minY: 0, maxY: podium + 1 });
      const face = hc.z < W.z ? half.maxZ + .12 : half.minZ - .12;
      box(hc.x, 1.8, face, hc.w - 3, 2.8, .24, shopGlass); box(hc.x, 3.7, face, hc.w - 2, .6, .3, hc.z < W.z ? gold : navy);
      for (const x of [B.minX - .14, B.maxX + .14]) { box(x, 1.9, hc.z, .3, 3, hc.d - 3, shopGlass); box(x, 5.6, hc.z, .3, 1.6, hc.d - 2, glass); box(x, 3.8, hc.z, .4, .7, hc.d - 1, navy); }
    }
    const way: Rect = { minX: B.minX, maxX: B.maxX, minZ: W.z - W.half, maxZ: W.z + W.half }, wc = centre(way);
    box(wc.x, (ceiling + podium) / 2 + .1, wc.z, wc.w, podium - ceiling - .2, wc.d, shopColors[2], scene, true); box(wc.x, ceiling + .06, wc.z, wc.w, .12, wc.d, white); overhead(way, ceiling, top);
    hut(wc.x - 2, W.z - 2.2, 3.4, 2.8, 2.6, white, rust);
    box(c.x, (podium + top) / 2, c.z, c.w - 3, top - podium, c.d - 8, pale, scene, true); kit.obstacles.push({ minX: B.minX + 1.5, maxX: B.maxX - 1.5, minZ: B.minZ + 4, maxZ: B.maxZ - 4, minY: podium, maxY: top + 2 });
    for (let y = podium + 2.2; y < top - 1; y += 3.2) for (const x of [B.minX + 1.4, B.maxX - 1.4]) { box(x, y, c.z, .3, 1.5, c.d - 10, glass); box(x + (x < c.x ? -.5 : .5), y - 1, c.z, 1, .3, c.d - 9, shopColors[3]); }
    box(c.x, top + .9, c.z, c.w - 6, 1.8, 6, concrete); box(c.x, podium + .5, c.z, c.w + .6, 1, c.d + .6, concrete);
    box(c.x, podium - 1.4, B.minZ - .2, 13, 1.2, .3, navy);
  }
  yield;
  // The lane between the two: the shops' back doors, a delivery van, a bin centre and stacked crates on alternate
  // sides, so that nobody sees from one end of it to the other, and its middle left clear where the arcade crosses.
  {
    const x0 = BUKIT_TIMAH_SHOPPING_CENTRE.maxX, x1 = BUKIT_TIMAH_BEAUTY_WORLD.minX;
    vehicle(x1 - 1.5, 45, 2.1, 5, 2.2, white); hut(x0 + 2.1, 48.5, 3.4, 3, 2.6, concrete, greenTile);
    hut(x1 - 2, 69, 3.2, 3.4, 2.6, wood, teal); vehicle(x0 + 1.5, 73, 2.1, 5, 2.2, teal);
    for (const [x, z, h] of [[x0 + 1, 66, 1.4], [x1 - 1, 49.8, 1.2], [x0 + 1, 42.6, 1.2], [x1 - 1, 76, 1.4]] as const) { box(x, h / 2, z, 1.4, h, 1.4, x < -102 ? greenTile : wood); low(x, z, 1.4, 1.4, h); }
  }
  yield;
  // Beauty World station. The Downtown Line is underground: a glass entrance under a folded canopy with a blue band
  // stands on each side of Upper Bukit Timah Road, with its pylon and racks of bicycles.
  BUKIT_TIMAH_STATION_ENTRANCES.forEach((s, i) => {
    const sc = centre(s);
    hut(sc.x, sc.z, sc.w - 2, sc.d - 2, 3.6, glass, navy);
    for (const side of [-1, 1]) box(sc.x, 4.5, sc.z + side * 2.4, sc.w + 2, .3, 5.4, steel, scene, true).rotation.x = side * .14;
    box(s.maxX + 1.6, 2.4, s.maxZ + 1.6, .5, 4.8, 1.6, navy, scene, true); solid(s.maxX + 1.6, s.maxZ + 1.6, .5, 1.6);
    sign('DT5  BEAUTY WORLD', sc.x, 3, s.maxZ + .12, 10, .9, '#1f4f8a');
    if (i) { rack(sc.x - 2, s.maxZ + 4.4); bench(sc.x + 8, sc.z, 'z'); lamp(sc.x - 7, sc.z); planter(sc.x + 2, s.minZ - 2.4, 8, 1.4); } else rack(sc.x, s.minZ - 2.4);
  });
  yield;
  // Bukit Timah Market and Food Centre: a hawker centre under one big roof on columns, stalls along its south side and
  // across each end with their signboards, stone tables in the hall with an aisle down its middle, tray racks and
  // drinks kiosks on its forecourt.
  {
    const h = BUKIT_TIMAH_FOOD_CENTRE, hc = centre(h);
    box(hc.x, 6.6, hc.z, hc.w + 3, .6, hc.d + 3, rust, scene, true); box(hc.x, 6.22, hc.z, hc.w + 2, .12, hc.d + 2, white); box(hc.x, 7.6, hc.z, hc.w - 12, .5, hc.d - 10, white); overhead(h, 6.2, 7.8);
    for (let x = h.minX + 1; x <= h.maxX; x += (hc.w - 2) / 4) for (const z of [h.minZ + 1, h.maxZ - 1]) post(x, z, 6.3, concrete, .35);
    for (let x = h.minX + 5; x < h.maxX - 4; x += 8.2) { if (Math.abs(x - hc.x) < 5) continue; box(x, 1.6, h.maxZ - 3.4, 6.2, 3.2, 3.6, white, scene, true); solid(x, h.maxZ - 3.4, 6.2, 3.6); box(x, 3.5, h.maxZ - 5.4, 6.2, .7, .3, [rust, teal, gold, navy, greenTile][Math.round((x - h.minX) / 8.2) % 5]); box(x, 1.1, h.maxZ - 5.3, 5.4, .2, .5, steel); }
    for (const [i, x] of [h.minX + 3, h.maxX - 3].entries()) { box(x, 1.6, hc.z - 4, 3.6, 3.2, 6.4, white, scene, true); solid(x, hc.z - 4, 3.6, 6.4); box(x + (i ? -2 : 2), 3.5, hc.z - 4, .3, .7, 6.4, i ? gold : teal); }
    for (let x = h.minX + 10; x < h.maxX - 8; x += 5.6) for (const z of [hc.z - 7, hc.z + 1]) { if (Math.abs(x - hc.x) < 3.4) continue; table(x, z); }
    for (const dx of [-9, 9]) { box(hc.x + dx, 1, h.minZ + 2.4, 1.2, 2, 3, steel, scene, true); low(hc.x + dx, h.minZ + 2.4, 1.2, 3, 2); }
    sign('BUKIT TIMAH MARKET & FOOD CENTRE', hc.x, 7.6, h.minZ - 1.7, 26, 1.3, '#7c3a2a').rotation.y = Math.PI;
    hut(h.maxX + 4, hc.z + 8, 3.4, 4.4, 2.7, white, teal); hut(h.minX - 3.4, hc.z - 6, 3, 4.4, 2.7, white, rust);
    planter(hc.x - 12, h.maxZ + 3.6, 10, 1.6); planter(hc.x + 12, h.maxZ + 3.6, 10, 1.6); bench(hc.x, h.maxZ + 3.8); rack(h.maxX + 4.4, hc.z - 6, 'z'); lamp(h.minX - 3, h.maxZ + 3); lamp(h.maxX + 4, h.minZ + 1);
  }
  yield;
  // Bukit Timah Plaza on Jalan Anak Bukit: two floors of shops under a deck, a tower of flats on it, a canopy over the
  // door on the road's side and a forecourt with planters and a taxi stand.
  {
    const P = BUKIT_TIMAH_PLAZA, c = centre(P), podium = 9, top = 38;
    wall(P, podium, shopColors[4]); box(c.x - 8, (podium + top) / 2, c.z, 20, top - podium, 26, pale, scene, true); box(c.x, podium + .5, c.z, c.w + .8, 1, c.d + .8, concrete);
    for (const z of [P.minZ - .14, P.maxZ + .14]) { box(c.x, 1.9, z, c.w - 4, 3, .3, shopGlass); box(c.x, 5.8, z, c.w - 3, 1.8, .3, glass); }
    for (const x of [P.minX - .14, P.maxX + .14]) { box(x, 1.9, c.z, .3, 3, c.d - 4, shopGlass); box(x, 5.8, c.z, .3, 1.8, c.d - 3, glass); }
    for (let y = podium + 2.4; y < top - 1; y += 3.2) for (const z of [c.z - 13.14, c.z + 13.14]) { box(c.x - 8, y, z, 17, 1.5, .3, glass); box(c.x - 8, y - 1, z + (z < c.z ? -.5 : .5), 18, .3, 1, shopColors[1]); }
    box(c.x - 8, top + .9, c.z, 8, 1.8, 6, concrete);
    box(P.maxX + 3, 4.6, c.z, 6, .4, 14, steel, scene, true); for (const dz of [-6, 6]) post(P.maxX + 5.6, c.z + dz, 4.4, steel, .22); overhead({ minX: P.maxX, maxX: P.maxX + 6, minZ: c.z - 7, maxZ: c.z + 7 }, 4.4, 5);
    sign('BUKIT TIMAH PLAZA', P.maxX + .5, 7, c.z, 22, 1.7, '#7a4318').rotation.y = Math.PI / 2;
    for (const dz of [-14, 14]) { planter(P.maxX + 3, c.z + dz, 1.6, 9, 1.8); bench(P.maxX + 4.6, c.z + dz * 1.6, 'z'); }
    rack(c.x + 6, P.minZ - 3); rack(c.x - 10, P.minZ - 3); lamp(P.maxX + 4, P.minZ - 3); vehicle(c.x - 4, P.maxZ + 2.4, 4.3, 1.9, 1.25, navy);
  }
  yield;
  // The old Bukit Timah fire station: a white block with three red doors under a band of windows, a hose tower at one
  // end with a lookout round its top, and a lawn with a flagpole in front.
  {
    const F = BUKIT_TIMAH_FIRE_STATION, f = frame(F), long = F.long, deep = F.deep;
    f.put(0, 4, 0, long, 8, deep, white, true); f.stand(-long / 2, long / 2, -deep / 2, deep / 2); f.roof(long, deep, 8.1, 1.8, rust);
    for (const du of [-8, -1, 6]) { f.put(du, 2.1, deep / 2 + .12, 5.4, 4.2, .24, fireRed); f.put(du, 4.5, deep / 2 + .16, 5.8, .3, .3, white); }
    f.put(-1, 6.3, deep / 2 + .12, 20, 1.2, .22, glass); f.put(-1, 7.4, deep / 2 + .16, 22, .5, .3, fireRed);
    f.put(long / 2 - 2.2, 8, 0, 4.4, 16, 4.4, white, true); f.put(long / 2 - 2.2, 16.3, 0, 5.4, .5, 5.4, fireRed); f.put(long / 2 - 2.2, 13.6, 2.3, 1.6, 2, .2, glass);
    { const [x, z] = f.at(-long / 2 + 3, deep / 2 + 5); round(x, 5, z, .14, 10, steel); solid(x, z, .4, .4); box(x + .9, 9, z, 1.7, 1.1, .1, fireRed); }
    { const [x, z] = f.at(-2, deep / 2 + .3); sign('BUKIT TIMAH FIRE STATION', x, 9.2, z, 16, 1.1, '#b03a2e').rotation.y = f.yaw; }
  }
  yield;
  // Bukit Timah Community Club, on Toh Yi Drive's corner: a hall under a pitched roof with a covered porch and flags.
  {
    const q = BUKIT_TIMAH_COMMUNITY_CLUB, qc = centre(q);
    wall(q, 10, pale); for (let y = 2.2; y < 8; y += 4.6) { for (const z of [q.minZ - .15, q.maxZ + .15]) box(qc.x, y, z, qc.w - 3, 3, .3, glass); for (const x of [q.minX - .15, q.maxX + .15]) box(x, y, qc.z, .3, 3, qc.d - 3, glass); }
    box(qc.x, 10.3, qc.z, qc.w + 1, .6, qc.d + 1, teal); pitched(q, 10.6, 3, 'x', rust, 1);
    box(qc.x, 4.4, q.maxZ + 2.4, 20, .4, 5, steel, scene, true); for (const dx of [-9, 9]) post(qc.x + dx, q.maxZ + 4.4, 4.2, steel, .22); overhead({ minX: qc.x - 10, maxX: qc.x + 10, minZ: q.maxZ, maxZ: q.maxZ + 5 }, 4.2, 4.8);
    sign('BUKIT TIMAH COMMUNITY CLUB', qc.x, 7, q.maxZ + .3, 26, 1.5, '#2f5d6b');
    rack(q.maxX + 1.4, qc.z, 'z'); planter(q.minX - 1.6, qc.z, 1.4, 12);
  }

  // Flats. Toh Yi's blocks are slabs: a void deck you can walk through under twelve or so floors, an access corridor
  // down one long face, cream walls with a band of blue or brick, a stair tower at each end and a water tank on the
  // roof. A lift lobby fills the middle of its foot and, under the longer blocks, a shop fills one end.
  function flats(slab: BukitTimahSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, foot = BUKIT_TIMAH_SLAB_FOOT.deck, band = panels[index % panels.length], other = panels[(index + 1) % panels.length];
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(slab, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const stand = (u0: number, u1: number, v0: number, v1: number, maxY?: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(slab, u, v)), maxY);
    const bays = Math.max(2, Math.round((slab.long - 4) / 10));
    for (let i = 0; i <= bays; i++) for (const v of [-deep / 2 + 1.2, deep / 2 - 1.2]) { const u = -half + 2 + (slab.long - 4) * i / bays; put(u, foot / 2 + .05, v, 1.3, foot - .1, 1.3, concrete); stand(u - .65, u + .65, v - .65, v + .65); }
    const height = Math.round(slab.height / STOREY) * STOREY, top = height + foot;
    overhead(boundsOf([[-half, -deep / 2], [half, -deep / 2], [half, deep / 2], [-half, deep / 2]].map(([u, v]) => slabPoint(slab, u, v))), foot, top);
    put(0, height / 2 + foot, 0, slab.long, height, deep, panels[1], true);
    for (let y = foot + STOREY * .7, floor = 0; y < top - 1; y += STOREY, floor++) {
      put(0, y - 1.2, deep / 2 + 1, slab.long, .3, 2, concrete); put(0, y - .5, deep / 2 + 1.9, slab.long, 1.1, .25, floor % 4 === 3 ? other : band); put(0, y + .4, deep / 2 + .15, slab.long - 2, 1.5, .25, glass);
      put(0, y - .7, -deep / 2 - .15, slab.long - 1, 1, .25, floor % 4 === 3 ? other : band);
      for (let u = -half + 3; u <= half - 3; u += 6) put(u, y + .5, -deep / 2 - .15, 3, 1.3, .25, glass);
    }
    put(0, top + .2, 0, slab.long + .6, .4, deep + 1.4, stone); put(1, top + 1.6, 0, 6, 2.4, 5, concrete); put(-half / 2, top + 1.4, 0, 5, 2, 4, band);
    for (const end of [-1, 1]) { put(end * (half + 1.6), (top + 1.2) / 2 + .1, 1.5, 3.2, top + 1, deep - 4, concrete, true); stand(end * (half + 1.6) - 1.6, end * (half + 1.6) + 1.6, -deep / 2 + 3.5, deep / 2 - .5); }
    const [lobbyFrom, lobbyTo] = BUKIT_TIMAH_SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, foot / 2 + .05, 0, lobbyTo - lobbyFrom, foot - .3, deep - 4.2, dark); stand(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (slab.long >= 46) {
      const middle = (BUKIT_TIMAH_SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - BUKIT_TIMAH_SLAB_FOOT.shopFrom;
      put(middle, foot / 2 + .05, 0, length, foot - .3, deep - 1.6, white); stand(BUKIT_TIMAH_SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 1.6, side * (deep / 2 - .55), length - 1.6, 2.2, .7, shopGlass); put(middle, 3.05, side * (deep / 2 + .3), length, .2, 1.6, index % 2 ? teal : rust); }
    }
    put(-half + 9, .25, -deep / 2 + 2.6, 3.2, .5, .7, wood); stand(-half + 7.4, -half + 10.6, -deep / 2 + 2.25, -deep / 2 + 2.95, .5);
    put(lobbyFrom - 2.4, 1.4, 0, .2, 1.8, 3, teal); stand(lobbyFrom - 2.5, lobbyFrom - 2.3, -1.5, 1.5, 2.3);
    if (slab.long >= 40) { for (let i = 0; i < 4; i++) put(-half + 4 + i * .9, .45, deep / 2 - 2.6, .08, .9, 1.5, steel); stand(-half + 3.6, -half + 7.1, deep / 2 - 3.4, deep / 2 - 1.8, 1); }
    if (index === 0) { const [sx, sz] = slabPoint(slab, -half + 5, deep / 2 + 2.15); sign(`BLK ${slab.number}`, sx, top - 2, sz, 7, 2.4, '#3f5d78').rotation.y = yaw; }
  }
  yield;
  /** A court between the flats: a playground on a rubber pad under a shade sail, a fitness corner and hedges. */
  function playCourt(x: number, z: number, index: number) {
    for (const dx of [-7.4, 7.4]) for (const dz of [-5.4, 5.4]) { round(x + dx, 2.6, z + dz, .18, 5.2, steel); solid(x + dx, z + dz, .4, .4); }
    for (const side of [-1, 1]) { const sail = box(x, 5.2, z + side * 2.8, 15, .14, 6, panels[(index * 2 + 2) % panels.length], scene, true); sail.rotation.x = side * .14; }
    hut(x - 4.6, z - 2, 3, 3, 2.8, panels[index % panels.length], index % 2 ? rust : teal);
    box(x - 1.2, .7, z - 2, 4, .3, 1.2, gold).rotation.z = -.32; low(x - 1.2, z - 2, 4, 1.2, 1.2);
    for (const [dx, dz, colour] of [[4, -3, rust], [5.6, 2, teal], [1, 3.5, gold]] as const) { box(x + dx, .45, z + dz, 1.2, .9, .6, colour); low(x + dx, z + dz, 1.2, .6, .9); }
    for (const side of [-1, 1]) { box(x, .6, z + side * 8.4, 18, 1.2, 1.1, leaf); low(x, z + side * 8.4, 18, 1.1, 1.2); }
    box(x - 7.6, .25, z + 4, .7, .5, 3, wood); low(x - 7.6, z + 4, .7, 3, .5);
  }
  yield;
  /** A bus stop: a glass back, a roof and a bench, in the road's own frame, with its back to what lies behind it. */
  function busStop(t: Turned) { const f = frame(t); f.put(0, 1.2, 0, 8, 2.4, .3, glass); f.stand(-4, 4, -.15, .15); f.put(0, 2.6, 1.1, 8.6, .2, 2.6, teal); f.put(0, .45, .8, 6, .1, .5, wood); }
  BUKIT_TIMAH_SLABS.forEach(flats);
  BUKIT_TIMAH_COURTS.forEach(([x, z], i) => playCourt(x, z, i));

  // Landed houses. Two storeys under a pitched tile roof, a car porch over the drive on one side of the front garden,
  // a low wall along the road with a gateway in it between two gate posts, and a clipped hedge down each side.
  function house(h: Turned, index: number) {
    const F = BUKIT_TIMAH_HOUSE, f = frame(h), a = F.front / 2, d = F.deep / 2, g = F.garden;
    const wallMat = index % 3 ? pale : shopColors[index % shopColors.length], roofMat = index % 4 === 1 ? brown : rust, side = index % 2 ? 1 : -1;
    f.put(0, 3.5, 0, F.front - .6, 7, F.deep, wallMat, true); f.stand(-a + .3, a - .3, -d, d); f.roof(F.front - .6, F.deep, 7.2, 2.4, roofMat, 0, .8);
    f.put(-side * 2, 1.2, d + .12, 1.2, 2.4, .2, wood); f.put(side * 2.2, 1.7, d + .12, 3, 1.8, .2, glass);
    for (const u of [-2.6, 2.6]) f.put(u, 5, d + .12, 2.4, 1.7, .2, glass);
    f.put(0, 5, -d - .12, 5, 1.6, .2, glass);
    // The car porch, with a car under it at every other house.
    f.put(side * 2.6, 2.9, d + g / 2, 4.8, .25, g - .2, concrete, true); for (const u of [side * .5, side * 4.7]) { f.put(u, 1.45, d + g - .5, .3, 2.9, .3, wallMat); f.stand(u - .2, u + .2, d + g - .7, d + g - .3); }
    if (index % 2 === 0) { f.put(side * 2.6, .85, d + g / 2 - .2, 1.9, 1.1, 4.2, [navy, white, dark, rust][index % 4], true); f.put(side * 2.6, 1.55, d + g / 2 - .4, 1.7, .5, 2.2, dark); f.stand(side * 2.6 - .95, side * 2.6 + .95, d + g / 2 - 2.3, d + g / 2 + 1.9); }
    // The front wall, left open at the drive between two gate posts, and the hedges down the sides of the garden.
    f.put(-side * 2.75, .6, d + g, F.front - 5.5, 1.2, .3, pale); f.stand(-side * 2.75 - (F.front - 5.5) / 2, -side * 2.75 + (F.front - 5.5) / 2, d + g - .15, d + g + .15, 1.2);
    f.put(-side * 2.75, 1, d + g - .7, F.front - 6.5, .8, .8, leaf);
    for (const u of [-a + .4, a - .4]) { f.put(u, .6, d + g / 2, .7, 1.2, g - .6, leaf); f.stand(u - .35, u + .35, d + .3, d + g - .3, 1.2); }
    for (const u of [side * .2, side * 5.2]) f.put(u, .8, d + g, .4, 1.6, .4, wallMat);
  }
  BUKIT_TIMAH_HOUSES.forEach(house);

  // Condominiums. Point blocks with a balcony to every flat stand in grounds behind a wall: a gate on the road with a
  // guardhouse and a barrier, a pool with a deck and a clubhouse beside it, lawns and palms.
  function condominium(c: BukitTimahCondo, index: number) {
    const G = c.grounds, gc = centre(G), gate = c.gate, tone = shopColors[(index * 2 + 1) % shopColors.length];
    // The wall round the grounds, left open at the gate.
    for (const [x0, z0, x1, z1] of [[G.minX, G.minZ, G.maxX, G.minZ], [G.minX, G.maxZ, G.maxX, G.maxZ], [G.minX, G.minZ, G.minX, G.maxZ], [G.maxX, G.minZ, G.maxX, G.maxZ]] as const) {
      const vertical = x0 === x1, onGate = vertical && Math.abs(x0 - gate.x) < .1;
      for (const [from, to] of onGate ? [[z0, gate.z - 4.5], [gate.z + 4.5, z1]] : [[vertical ? z0 : x0, vertical ? z1 : x1]]) {
        const mid = (from + to) / 2, length = to - from;
        if (vertical) { box(x0, .9, mid, .3, 1.8, length, pale); low(x0, mid, .3, length, 1.8); } else { box(mid, .9, z0, length, 1.8, .3, pale); low(mid, z0, length, .3, 1.8); }
      }
    }
    // The gate: two posts, the guardhouse inside it and a barrier across the drive.
    for (const dz of [-4.5, 4.5]) { box(gate.x, 1.3, gate.z + dz, .8, 2.6, .8, stone); solid(gate.x, gate.z + dz, .8, .8); }
    hut(gate.x - gate.out * 3.4, gate.z - 6.6, 3, 3, 2.7, white, navy); box(gate.x - gate.out * 1.8, 1, gate.z - 2.4, .16, .16, 3.8, fireRed); low(gate.x - gate.out * 1.8, gate.z - 2.4, .2, 3.8, 1.1); box(gate.x - gate.out * 1.8, .55, gate.z - 4.2, .3, 1.1, .3, white);
    { const panel = sign(c.name.toUpperCase(), gate.x + gate.out * .2, 1.2, gate.z + 9, 8.6, .9, '#36434a'); panel.rotation.y = gate.out * Math.PI / 2; }
    // The pool: a white kerb round the water laid with its deck above, loungers and a clubhouse.
    const p = c.pool, pc = centre(p);
    for (const side of [-1, 1]) { box(pc.x, .15, pc.z + side * (pc.d / 2 + .2), pc.w + .8, .3, .4, white); box(pc.x + side * (pc.w / 2 + .2), .15, pc.z, .4, .3, pc.d, white); }
    low(pc.x, pc.z, pc.w + .8, pc.d + .8, .3);
    for (let i = 0; i < 3; i++) { box(p.minX - 1.4, .3, p.minZ + 2 + i * 3, 1.9, .3, .7, white); low(p.minX - 1.4, p.minZ + 2 + i * 3, 1.9, .7, .45); }
    hut(pc.x, p.maxZ + 6, Math.min(12, pc.w), 5, 3.4, tone, teal);
    for (const t of c.towers) {
      const f = frame(t), s = t.side / 2, top = Math.round(t.height / STOREY) * STOREY;
      f.put(0, top / 2, 0, t.side, top, t.side, tone, true); f.stand(-s, s, -s, s);
      for (let y = STOREY * 1.5; y < top - 1; y += STOREY) for (const v of [-s - .5, s + .5]) { f.put(0, y - 1, v, t.side - 4, .25, 1.2, concrete); f.put(0, y - .45, v + Math.sign(v) * .55, t.side - 4, 1, .12, glass); f.put(0, y + .2, v - Math.sign(v) * .42, t.side - 5, 1.6, .2, glass); }
      for (let y = STOREY * 1.5; y < top - 1; y += STOREY) for (const u of [-s - .12, s + .12]) f.put(u, y + .2, 0, .2, 1.5, t.side - 6, glass);
      f.put(0, top + .3, 0, t.side + .6, .6, t.side + .6, stone); f.put(0, top + 1.6, 0, 6, 2, 5, concrete); f.put(0, 2, s + .14, 4, 3.4, .2, dark);
    }
    for (const [dx, dz] of [[-.42, -.4], [.4, -.42], [-.4, .42], [.42, .4], [0, 0]] as const) { const x = gc.x + dx * gc.w, z = gc.z + dz * gc.d; if (free(x, z, 3, 2)) { kit.palm('royal', x, z, 9); solid(x, z, .6, .6); treeSpots.push([x, z]); } }
  }
  BUKIT_TIMAH_CONDOS.forEach(condominium);
  yield;
  // The condominium on the strip by Hindhede Drive: one long block of seven floors over parking, with balconies to the road.
  {
    const B = BUKIT_TIMAH_HINDHEDE_BLOCK, f = frame(B), l = B.long / 2, d = B.deep / 2, top = B.height;
    for (let u = -l + 2; u <= l - 2; u += (B.long - 4) / 5) for (const v of [-d + 1, d - 1]) { f.put(u, 1.6, v, 1.1, 3.2, 1.1, concrete); f.stand(u - .55, u + .55, v - .55, v + .55); }
    f.put(0, (top + 3.2) / 2, 0, B.long, top - 3.2, B.deep, shopColors[3], true); overhead(f.bounds(-l, l, -d, d), 3.2, top);
    for (let y = 5.2; y < top - 1; y += STOREY) { f.put(0, y - 1, d + .6, B.long - 2, .25, 1.2, concrete); f.put(0, y - .45, d + 1.15, B.long - 2, 1, .12, glass); f.put(0, y + .3, d + .12, B.long - 4, 1.6, .2, glass); f.put(0, y + .3, -d - .12, B.long - 6, 1.3, .2, glass); }
    f.put(0, top + .3, 0, B.long + .6, .6, B.deep + .6, stone);
    for (const [i, u] of [-12, -6, 4, 12].entries()) { f.put(u, .85, 0, 1.9, 1.1, 4.2, [navy, white, rust, dark][i], true); f.stand(u - .95, u + .95, -2.1, 2.1); }
    f.put(-l - 2.4, 1.35, d - 1, 3, 2.7, 3, white, true); f.put(-l - 2.4, 2.85, d - 1, 3.8, .3, 3.8, navy); f.stand(-l - 3.9, -l - .9, d - 2.5, d + .5, 3);
  }
  yield;
  // Black-and-white bungalows in wooded grounds off Rifle Range Road: raised on piers, a deep verandah on posts under
  // the overhang, exposed timbers on the white render and a hipped tile roof.
  for (const [x, z] of BUKIT_TIMAH_BUNGALOWS) {
    for (const dx of [-11, 0, 11]) for (const dz of [-8, 8]) { box(x + dx, 1.1, z + dz, 1.6, 2.2, 1.6, stone); solid(x + dx, z + dz, 2, 2); }
    box(x, 2.4, z, 26, .6, 20, pale); solid(x, z, 26, 20);
    box(x, 5.4, z, 22, 5.4, 16, white, scene, true);
    for (const dx of [-10.6, 10.6]) box(x + dx, 5.4, z, .5, 5.6, 16.4, timber);
    for (const dz of [-8.2, 8.2]) box(x, 5.4, z + dz, 22.4, .5, .5, timber);
    for (let dx = -8; dx <= 8; dx += 5.3) { box(x + dx, 5.4, z + 8.2, .45, 5.4, .45, timber); box(x + dx, 4.4, z + 8.3, 3.4, 2.6, .3, glass); }
    box(x, 8.4, z, 23, .5, 17, timber);
    box(x, 7.4, z + 12, 24, .5, 8, pale, scene, true); overhead({ minX: x - 12, maxX: x + 12, minZ: z + 8, maxZ: z + 16 }, 7.2, 7.8);
    for (const dx of [-10, -3.4, 3.4, 10]) { round(x + dx, 4.9, z + 15, .3, 5, pale); solid(x + dx, z + 15, .8, .8); box(x + dx, 3.4, z + 15, .4, 1.4, .4, timber); }
    box(x, 3.6, z + 15.4, 24, 1.1, .3, pale);
    for (let s = 0; s < 4; s++) box(x, 1.2 + s * .35, z + 18 + s * .9, 7, .35, 1, stone);
    for (const side of [-1, 1]) { const pitch = box(x, 10.4, z + side * 5, 24, .6, 12, rust, scene, true); pitch.rotation.x = side * .46; }
    for (const side of [-1, 1]) { const hip = box(x + side * 10, 10.4, z, 8, .6, 18, rust, scene, true); hip.rotation.z = side * .5; }
    box(x, 13, z, 9, .7, 2.4, rust);
  }

  // The reserve's foot. The visitor centre at the end of Hindhede Drive: a hall under a timber roof with the reserve's
  // map, a verandah of benches, racks of bicycles, a drinking fountain, the reserve's sign wall and a small car park.
  {
    const v = BUKIT_TIMAH_VISITOR_CENTRE, vc = centre(v);
    wall({ minX: v.minX, maxX: v.maxX, minZ: v.minZ, maxZ: vc.z + 2 }, 3.6, pale); box(vc.x, 1.9, vc.z + 2.14, 9, 2.6, .24, glass); box(vc.x - 7, 1.2, vc.z + 2.14, 1.2, 2.4, .24, dark);
    for (const x of [v.minX + .5, vc.x, v.maxX - .5]) post(x, v.maxZ - .5, 3.6, wood, .22);
    pitched(v, 3.8, 2.6, 'x', wood, 1.4); overhead(v, 3.6, 7);
    bench(vc.x - 5, v.maxZ - 2.2); bench(vc.x + 5, v.maxZ - 2.2); board(vc.x, v.maxZ + 3, 'x');
    rack(v.maxX - 2, v.maxZ + 9); rack(v.minX + 3, v.maxZ + 9); box(v.maxX + 2, .5, v.maxZ - 1, .6, 1, .6, stone); low(v.maxX + 2, v.maxZ - 1, .6, .6, 1);
    box(-45.6, 1.1, -82, .6, 2.2, 9, stone, scene, true); solid(-45.6, -82, .6, 9); sign('BUKIT TIMAH NATURE RESERVE', -45.9, 1.3, -82, 8.4, .9, '#2f5140').rotation.y = -Math.PI / 2;
    for (const [x, colour] of [[-70, navy], [-65.4, white], [-58, rust]] as const) vehicle(x, -112, 1.9, 4.3, 1.25, colour);
    hut(-70, -100.4, 4, 3, 2.6, pale, greenTile); lamp(-51, -98); lamp(-24, -84);
    // Hindhede Nature Park's lawn, south of the quarry: a shelter, a play frame and benches that face the water.
    const p = BUKIT_TIMAH_NATURE_PARK;
    shelter({ minX: p.minX + 3, maxX: p.minX + 9, minZ: p.minZ + 1.6, maxZ: p.minZ + 6 }, 2.9, wood, greenTile);
    box(p.maxX - 6, 1.1, p.minZ + 4, 3.4, .2, 2.4, gold); for (const dx of [-1.6, 1.6]) for (const dz of [-1.1, 1.1]) box(p.maxX - 6 + dx, .55, p.minZ + 4 + dz, .16, 1.1, .16, steel); low(p.maxX - 6, p.minZ + 4, 3.4, 2.4, 1.2);
    board(-66, -125.4, 'x');
  }
  yield;
  // The hill. Summit Road and the paths are laid on its ground; a board names each where it sets off, a shelter stands
  // on each levelled place, timber steps cross the steeper paths and rest benches stand beside them. On the summit's
  // clearing: the summit stone, a shelter hut, benches and the old trig pillar.
  {
    for (const pad of BUKIT_TIMAH_PAD_LEVELS) raised(pad.y, () => {
      if (pad.shelter) shelter({ minX: pad.x - 3, maxX: pad.x + 3, minZ: pad.z - 2.2, maxZ: pad.z + 2.2 }, 2.8, wood, greenTile);
      else { bench(pad.x + 6.4, pad.z + 1, 'z'); bench(pad.x - 2, pad.z + (pad.z > -100 ? -6.6 : 6.6)); board(pad.x - 6.3, pad.z + (pad.z > -100 ? 2.4 : -2.4), 'z'); }
    });
    raised(S.height, () => {
      // The summit stone: a boulder on a low plinth with the hill's name and height cut on it, at the clearing's
      // south-east side. The shelter is on the west side (a steel one: it comes down in a match, clear of the
      // ring), its bench along one side so that the steps up from the road come through under it, and the middle of
      // the clearing is left open: the road and the three paths all arrive there.
      box(S.x + 5.6, .2, S.z + 5.6, 3.2, .4, 2.6, concrete); turned(S.x + 5.6, 1.3, S.z + 5.6, 2.5, 1.9, 1.7, .7, stone, true).rotation.z = .06; low(S.x + 5.6, S.z + 5.6, 2.8, 2.6, 2.2); sign('BUKIT TIMAH HILL  163.63 M', S.x + 5.0, 1.4, S.z + 4.9, 2.3, .8, '#4a4f48').rotation.y = Math.PI + .7;
      bench(S.x - 7.9, S.z + 2.2);
      box(S.x + 5.5, .7, S.z - 6.5, .7, 1.4, .7, white); low(S.x + 5.5, S.z - 6.5, .7, .7, 1.4);
      bench(S.x + 7.6, S.z - 4.4, 'z'); board(S.x + 2.6, S.z + 8.4, 'x');
    });
    for (const [x, z, axis, text] of [[-19.4, -92.6, 'z', 'SUMMIT ROAD'], [-19, -80.6, 'x', 'SOUTH VIEW PATH'], [128, -53, 'x', ''], [53.6, -27, 'z', 'KAMPONG TRAIL'], [-38, -190, 'x', ''], [64.8, -108.6, 'z', ''], [154, -37, 'x', ''], [-101, -127.6, 'x', '']] as const) raised(gy(x, z), () => board(x, z, axis, text || undefined));
    // Timber steps across the paths where they climb steeply, short of the tarmac they meet, and a bench beside each path now and then.
    const road = walkLines.find(w => w.id === 'summit-road')!, onRoad = (x: number, z: number) => lineDistance(road.line, x, z) < road.half + .8;
    for (const id of ['south-view-path', 'cave-path', 'jungle-fall-path', 'summit-road', 'kampong-trail', 'quarry-path', 'rock-path', 'catchment-path', 'keruing-path', 'tiup-tiup-path', 'summit-steps']) {
      const walk = walks.find(s => s.id === id)!, line = planPath(walk, 8);
      if (id !== 'summit-road') along(line, 1.6, 2, (px, pz, _nx, _nz, yaw) => { if (onRoad(px, pz)) return; const here = gy(px, pz), ahead = gy(px + Math.cos(yaw) * .8, pz - Math.sin(yaw) * .8); if (Math.abs(ahead - here) > .32) raised(here, () => { turned(px, .06, pz, .3, .16, walk.width, yaw, wood); }); });
      along(line, 44, 22, (px, pz, nx, nz, yaw, n) => { const s = n % 2 ? 1 : -1, bx = px - nx * (walk.width / 2 + 1.1) * s, bz = pz - nz * (walk.width / 2 + 1.1) * s; if (free(bx, bz, 1.6, 0, id) && Math.hypot(bx - S.x, bz - S.z) > S.clearing + 2) raised(gy(bx, bz), () => { turned(bx, .25, bz, 3, .5, .7, yaw, wood); turnedSolid(bx, bz, 3, .7, yaw, .5); }); });
    }
  }

  // The Rail Corridor. Old semaphore signals and mileposts stand beside the gravel; the truss carries it over Bukit
  // Timah Road and the canal between two stone abutments (the reviewed July 2024 view: a dark open truss, not solid
  // side panels), and south of the canal the old station stands on its yard with a length of track kept at its platform.
  {
    /** A semaphore signal: a lattice post with an arm and a ladder. */
    const signal = (x: number, z: number, yaw: number) => raised(gy(x, z), () => { round(x, 3.6, z, .16, 7.2, white); solid(x, z, .5, .5); turned(x + Math.cos(yaw) * .9, 6.6, z - Math.sin(yaw) * .9, 1.8, .34, .08, yaw, fireRed); box(x, 7.3, z, .3, .3, .3, dark); turned(x, 2.4, z, .5, 4.4, .06, yaw, steel); });
    for (const [x, z, yaw] of [[-134, -180, .9], [-92, -104, .9], [-22, -18, .8], [34, 39, .5], [103.4, 129, 1.5], [121, 190, 1.5]] as const) signal(x, z, yaw);
    for (const [x, z] of [[-120, -150], [-58, -58], [6, 14], [70, 56]] as const) raised(gy(x, z), () => { box(x, .45, z, .4, .9, .25, white); low(x, z, .4, .3, .9); });
    for (const [x, z, axis, text] of [[-84, -78, 'z', 'RAIL CORRIDOR'], [-62.6, -63, 'z', ''], [46, 48, 'x', '']] as const) board(x, z, axis, text || undefined);
    bench(-112, -124, 'z'); bench(-28, -24, 'z'); bench(28, 46.6);
    // The abutments: a stone wall across the foot of each bank, stepped down along its wings, with the deck's seat in the middle.
    for (const [z, out] of [[T.northZ, 1], [T.southZ, -1]] as const) for (let dx = -15; dx < 15; dx += 2.5) {
      const mid = dx + 1.25, top = Math.abs(mid) < 5 ? LEVEL - .26 : Math.max(.8, Math.min(LEVEL, (5 + LEVEL / .6 - Math.abs(mid)) * .6) + .7);
      box(T.x + mid, top / 2, z - out * .2, 2.5, top, 2, stone, scene, true); kit.obstacles.push({ minX: T.x + dx, maxX: T.x + dx + 2.5, minZ: z - out * .2 - 1, maxZ: z - out * .2 + 1, minY: 0, maxY: top });
    }
    // The truss: top and bottom chords, a Warren web between them and cross members overhead.
    const z0 = T.northZ - 1, z1 = T.southZ + 1, span = z1 - z0, mid = (z0 + z1) / 2, panelsAlong = 10, bay = span / panelsAlong;
    raised(LEVEL, () => {
      for (const dx of [-T.width / 2 - .1, T.width / 2 + .1]) {
        box(T.x + dx, .5, mid, .5, .45, span, trussSteel); box(T.x + dx, 5.4, mid, .5, .5, span, trussSteel);
        for (let n = 0; n < panelsAlong; n++) {
          const a = z0 + n * bay, b = a + bay;
          kit.beam(new THREE.Vector3(T.x + dx, lift + .7, n % 2 ? a : b), new THREE.Vector3(T.x + dx, lift + 5.2, n % 2 ? b : a), .16, trussSteel);
          round(T.x + dx, 2.95, a, .14, 4.6, trussSteel);
        }
        round(T.x + dx, 2.95, z1, .14, 4.6, trussSteel);
        // The truss's side stops a body on the deck and nothing on the road under it.
        (scene.userData.traversalObstacles ??= []).push({ minX: T.x + dx - .25, maxX: T.x + dx + .25, minZ: z0, maxZ: z1, minY: lift, maxY: lift + 1.4 });
      }
      for (let z = z0; z <= z1 + .01; z += bay) box(T.x, 5.9, z, T.width + .8, .4, .4, trussSteel);
      box(T.x, .03, mid, T.width - .3, .06, span, ballast); for (let z = z0 + 1; z < z1; z += 2) box(T.x, .08, z, T.width - 1.4, .06, .3, timber);
      overhead({ minX: T.x - T.width / 2 - .4, maxX: T.x + T.width / 2 + .4, minZ: z0, maxZ: z1 }, 5.2, 6.2);
    });
    sign('RAIL CORRIDOR', T.x, LEVEL + 3.2, T.northZ - 1.5, 7, 1.1, '#4a5a3a').rotation.y = Math.PI;
    // The bank's steps, from the road's pavement up its east side, with a handrail.
    { const steps = planPath(walks.find(s => s.id === 'bank-steps')!, 8); along(steps, .7, .4, (px, pz, _nx, _nz, yaw) => raised(gy(px, pz), () => { turned(px, .05, pz, .34, .14, 3, yaw, stone); })); }

    // The old Bukit Timah Railway Station (URA's 2022 restoration photographs: a tiled roof, pale banding, the name
    // board and token poles): a pale service room and a brick station master's room with an open waiting shelter
    // between them that is walked through from the yard to the platform. A length of track is kept beside the platform.
    raised(LEVEL, () => {
      const R = BUKIT_TIMAH_RAILWAY_STATION, rc = centre(R), P = BUKIT_TIMAH_PLATFORM, track = P.minX - 8.6;
      wall({ minX: R.minX, maxX: R.maxX, minZ: R.minZ, maxZ: R.minZ + 13 }, 6, pale); wall({ minX: R.minX, maxX: R.maxX, minZ: R.maxZ - 13, maxZ: R.maxZ }, 6, rust);
      for (const dz of [-17.4, -5.4, 5.4, 17.4]) for (const x of [R.minX - .9, R.maxX + .9]) { box(x, 3.1, rc.z + dz, .7, 6.2, .7, pale); solid(x, rc.z + dz, .8, .8); }
      for (const side of [-1, 1]) { const plane = box(rc.x + side * 4.9, 7.5, rc.z, 11.4, .5, rc.d + 4, rust, scene, true); plane.rotation.z = -side * .36; }
      box(rc.x, 9.3, rc.z, .7, .5, rc.d + 4, rust); overhead({ minX: R.minX - 1.6, maxX: R.maxX + 1.6, minZ: R.minZ - 2, maxZ: R.maxZ + 2 }, 6, 9.6);
      for (const dz of [9, 14]) box(R.minX - .14, 3.1, rc.z + dz, .3, 4.6, 2.2, timber);
      box(R.minX - .14, 2.8, rc.z - 12, .3, 4.8, 4, dark); for (const y of [1.3, 5.6]) box(R.minX - .2, y, rc.z + 11.5, .35, .3, 12, pale);
      const name = sign('BUKIT TIMAH', R.minX - .5, 5.2, rc.z - 11.5, 9, 1.2, '#f1edda', '#252d2d'); name.rotation.y = -Math.PI / 2;
      for (const dz of [-3, 3]) { bench(rc.x, rc.z + dz); }
      // The platform's edge, the kept track on its ballast with sleepers, and the token poles.
      box(P.minX - .3, .06, rc.z, .6, .12, P.maxZ - P.minZ, stone);
      box(track, .06, rc.z, 4.4, .1, 56, ballast); for (let z = rc.z - 27; z <= rc.z + 27; z += 1.8) box(track, .14, z, 3, .12, .5, timber);
      for (const dx of [-.75, .75]) { box(track + dx, .26, rc.z, .14, .16, 56, steel); }
      for (const dz of [-9, 9]) { round(P.minX + 1, 3.8, rc.z + dz, .1, 7.6, pale); solid(P.minX + 1, rc.z + dz, .3, .3); }
      // The station master's quarters, now a cafe: a small house with a verandah, tables on its apron and a board.
      const Q = BUKIT_TIMAH_QUARTERS, qc = centre(Q);
      wall(Q, 4.4, white); pitched(Q, 4.6, 2.4, 'x', rust, 1.2); box(qc.x, 1.9, Q.minZ - .12, 5, 2.4, .2, glass); box(qc.x + 5, 1.2, Q.minZ - .12, 1.2, 2.4, .2, wood);
      box(qc.x, 3.2, Q.minZ - 2.6, qc.w + 1, .25, 5, zinc, scene, true); for (const dx of [-8.6, 8.6]) post(qc.x + dx, Q.minZ - 4.8, 3.1, wood, .16); overhead({ minX: Q.minX, maxX: Q.maxX, minZ: Q.minZ - 5, maxZ: Q.minZ }, 3, 3.5);
      for (const dx of [-5, 0, 5]) table(qc.x + dx, Q.minZ - 3, wood);
      sign('1932 STORY CAFE', qc.x, 3.9, Q.minZ - .14, 8, .8, '#7a4318').rotation.y = Math.PI;
      rack(R.maxX + 6, R.minZ + 4, 'z'); board(R.maxX + 5, rc.z + 4, 'z'); bench(R.maxX + 8, rc.z - 12, 'z'); lamp(R.maxX + 5, R.maxZ - 2); lamp(P.minX + 4, P.minZ - 5);
    });
  }
  yield;
  // King Albert Park green, east of the station: goal posts, benches along its walk. It carries the practice range.
  {
    const f = BUKIT_TIMAH_FIELD;
    for (const x of [f.minX + 4, f.maxX - 4]) { for (const dz of [-3.6, 3.6]) { box(x, 1.2, f.maxZ - 12 + dz, .14, 2.4, .14, white); solid(x, f.maxZ - 12 + dz, .3, .3); } box(x, 2.4, f.maxZ - 12, .14, .14, 7.4, white); }
    for (const x of [206, 226, 244]) bench(x, f.minZ - 1.6);
    board(199, 141.6, 'x');
  }

  // Bus stops, set back from the kerb of the road they serve, and lamps down the main roads.
  {
    const stop = (id: string, x: number, z: number, side: 1 | -1) => {
      const road = roadLines.find(r => r.id === id)!, line = road.line; let best = { d: Infinity, x, z, tx: 1, tz: 0 };
      for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best.d) best = { d, x: ax + dx * t, z: az + dz * t, tx: dx / l, tz: dz / l }; }
      const nx = -best.tz * side, nz = best.tx * side, reach = road.half + 1.4;
      busStop({ x: Math.round((best.x + nx * reach) * 10) / 10, z: Math.round((best.z + nz * reach) * 10) / 10, turn: Math.round(Math.atan2(nx, -nz) * 180 / Math.PI) });
    };
    stop('upper-bukit-timah-road', -52, 22, 1); stop('upper-bukit-timah-road', -6, 60, -1); stop('upper-bukit-timah-road', -128, -74, 1); stop('upper-bukit-timah-road', -176, -168, -1);
    stop('bukit-timah-road', 84, 104, -1); stop('bukit-timah-road', 170, 106, -1); stop('bukit-timah-road', 228, 114, -1);
    stop('jalan-jurong-kechil', -26, 90, -1); stop('jalan-jurong-kechil', -150, 88, 1); stop('jalan-anak-bukit', 2, 146, -1); stop('rifle-range-road', 150, 76, 1); stop('toh-yi-drive', -186, -44, 1);
  }

  // Trees. The hill and the reserve's foot are thick with jelutong, jelawai and tembusu over tree ferns and cycads,
  // off the paths, each rooted at the ground's own height; the tallest stand in a close row either side of Hindhede
  // Drive's end (the reviewed July 2024 view of the reserve's entrance: tall trunks and overlapping crowns). Rain
  // trees stand behind the pavements, in the houses' back gardens and round the flats.
  {
    const hash = (x: number, z: number) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (const [x, z] of [[-58, -80], [-50, -76], [-76, -92], [-76, -80], [-64, -94.5], [-48, -122], [-58, -121.5], [-20, -108], [-19, -98], [-20, -116]] as const) shade(x, z, 19 + hash(x, z) * 4, 'jelutong-young', false, 6);
    for (let gx = -140; gx < 256; gx += 6.5) for (let gz = -208; gz < -24; gz += 6.5) {
      const tx = gx + (hash(gx, gz) - .5) * 5, tz = gz + (hash(gz, gx) - .5) * 5;
      if (!insideBukitTimahForest(tx, tz) || ringDistance(BUKIT_TIMAH_QUARRY, tx, tz) < 13 && gy(tx, tz) < 1.5 && !insideBukitTimahQuarry(tx, tz) && tx > -90) continue;
      if (BUKIT_TIMAH_BUNGALOWS.some(([bx, bz]) => Math.abs(tx - bx) < 17 && tz > bz - 14 && tz < bz + 26)) continue;
      // The summit looks out south-west over the town: nothing tall stands in that view for sixty metres down the slope.
      { const dx = tx - S.x, dz = tz - S.z, d = Math.hypot(dx, dz); if (d > S.clearing && d < 62 && (dx * -.43 + dz * .9) / d > .93) continue; }
      const pick = Math.floor(hash(gx + 3, gz - 7) * 10), tall = 11 + hash(gx - 1, gz + 5) * 8;
      if (pick < 8) shade(tx, tz, pick < 3 ? tall + 3 : tall, pick < 4 ? 'jelutong-young' : pick < 7 ? 'jelawai-jaha' : 'tembusu', false, 5.5);
      else palm(tx, tz, pick === 8 ? 3 + hash(gx, gz + 1) * 2 : 1.8, pick === 8 ? 'tree-fern' : 'cycad');
    }
    // Bukit Timah Road under the truss and Upper Bukit Timah Road keep tall trees in their verges.
    for (const [n, street] of roads.entries()) {
      const line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 2.6, main = street.width >= 14;
      along(line, main ? 20 : 24, 13, (px, pz, nx, nz, _yaw, k) => { const side = k % 2 ? 1 : -1; shade(px + nx * offset * side, pz + nz * offset * side, (main ? 12 : 9) + k % 3, main ? 'rain-tree' : n % 2 ? 'yellow-rain-tree' : 'rain-tree'); });
    }
    for (const [i, slab] of BUKIT_TIMAH_SLABS.entries()) for (const [u, v] of [[-slab.long / 4, -slab.deep / 2 - 7], [slab.long / 4, slab.deep / 2 + 8]] as const) { const [tx, tz] = slabPoint(slab, u, v); shade(tx, tz, 9 + i % 3, i % 3 ? 'rain-tree' : 'tembusu'); }
    // The corridor's own edge: a ragged line of trees and tall grass either side of the gravel.
    for (const id of ['rail-corridor-north', 'rail-corridor']) along(planPath(walks.find(s => s.id === id)!, 4), 13, 6, (px, pz, nx, nz, _yaw, k) => { const side = k % 2 ? 1 : -1, off = 6.5 + hash(px, pz) * 3; shade(px + nx * off * side, pz + nz * off * side, 10 + k % 4, k % 3 ? 'tembusu' : 'jelawai-jaha', false, 7); });
    for (let gx = -250; gx < 254; gx += 17) for (let gz = -206; gz < 208; gz += 17) {
      const tx = gx + (hash(gx, gz) - .5) * 9, tz = gz + (hash(gz, gx) - .5) * 9;
      if (insideBukitTimahForest(tx, tz) || gy(tx, tz) > .05 && tz < 0) continue;
      shade(tx, tz, 8 + Math.abs(gx + gz) % 5, (gx + gz) % 3 ? (gx + gz) % 2 ? 'tembusu' : 'rain-tree' : 'yellow-rain-tree', false, 8);
    }
  }

  const pedestrians = ['#e9e7d8', '#6d90a0', '#a8563a', '#57854a'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-103.6, 40 + index * 9, shirt, skin, dark), walker(-60 + index * 8, -60, shirt, skin, dark)]);
  const car = kit.car(mat('#7e9488'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(BUKIT_TIMAH_STAMPS, orange);
  stamps.forEach((ring, i) => { ring.position.y += gy(BUKIT_TIMAH_STAMPS[i].x, BUKIT_TIMAH_STAMPS[i].z); });
  scene.userData.districtFeatures = ['forested-hill-with-summit-clearing', 'summit-road-and-forest-paths', 'quarry-lake-under-its-face', 'quarry-lookout-deck', 'reserve-visitor-centre', 'rail-corridor-gravel-path', 'railway-embankment', 'warren-truss-web', 'red-brick-railway-station', 'kept-track-and-platform', 'semaphore-signals', 'shophouse-five-foot-ways', 'hawker-centre-hall', 'mall-arcade', 'fire-station-hose-tower', 'timber-banded-render', 'bungalow-pier-undercroft', 'deep-verandah-posts', 'condominium-gates-and-guardhouses', 'landed-house-porches', 'void-deck-slab-blocks', 'concrete-storm-canal'];
  scene.userData.referenceFeatures = ['hindhede-2024-tall-forked-entrance-canopy', 'bukit-timah-road-2024-dark-open-rail-truss'];
  scene.userData.groundDesign = { type: 'authored-hill-and-railway-bank', surveyed: false, sources: ['docs/BUKIT-TIMAH.md'] };

  // Levolution (docs/LEVOLUTION.md): a rain tree at the foot of the yard's west bank comes down along it (the station's
  // arena); a rain tree on Beauty World's forecourt falls north along the main road's pavement, clear of the arcade's
  // mouth (Beauty World's arena); and the steel shelter on the summit comes down (the hill's arena).
  stageTree(kit, 'corridor-tree', 86, 182, 0, 11);
  stageTree(kit, 'forecourt-tree', -41, 49, Math.PI, 11);
  stageCanopy(kit, 'summit-shelter', S.x - 7.9, S.z, 4.4, 6, S.height);
  yield;
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols, the anchors and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('bukit-timah', [BUKIT_TIMAH_SPAWN, ...BUKIT_TIMAH_STAMPS, ...arenaPoints('bukit-timah')]);
  const fits = (x: number, z: number, r: number) => onLand(x, z) && clearOfPassages('bukit-timah', x, z, r) && !keepClear.some(k => within(k, x, z, 1)) && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const species = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && !nearAnchor(t.x, t.z) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, species[t.species], true);
  });
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5) && !nearAnchor(b.x, b.z, 2)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }

  const world = withVerticalPlaces(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -64 + ((time * 1.1 + index * 9) % 30); person.position.z = -74 + (person.position.x + 64) * .5; person.rotation.y = -Math.PI / 2; }
        else { person.position.z = 40 + ((time * 1.2 + index * 11) % 38); person.rotation.y = Math.PI; }
      });
    },
  }), [{
    id: 'bukit-timah-truss', name: 'Rail Corridor truss bridge',
    note: 'The old railway\'s truss over Bukit Timah Road and the canal, walked across at the level of the banks either side; authored dimensions, not a survey of the bridge.',
    floors: [{ id: 'deck', x: T.x, z: (T.northZ + T.southZ) / 2, y: LEVEL, width: T.width, depth: T.southZ - T.northZ + 3, rails: false, supports: false, color: '#5a4a3a' }],
    connections: [],
  }]);
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); terrain.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(tx => tx.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}

/** Where the checkpoints to the three neighbouring districts stand and where a player arrives from each (world-zones.ts):
 * nothing is planted on them. */
const GATEWAYS: readonly PlanPoint[] = [[252, -44], [240, -46], [240, 101], [228, 100], [-6, 198], [-2, 186]];
