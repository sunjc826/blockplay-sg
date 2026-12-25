import { takeAllSteps } from './district-standby';
import { clearOfPassages } from './passages';
import { leafShape } from './tree-wind';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TAMPINES_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalPlaces } from './vertical-places';
import { addTampinesGround, tampinesGroundHeight } from './tampines-ground';
import { addTampinesSocialDetails } from './tampines-social-details';
import { stageCanopy, stageShutters, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { slabPoint, waterRows } from './yishun-layout';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { lazyRaycast } from './heartland-street-ground';
import { arenaPoints } from './heartland-streets';
import { insideTampinesLake, tampinesRing, TAMPINES_AREAS, TAMPINES_CAR_PARK_LOT, TAMPINES_CENTURY, TAMPINES_CENTURY_ARCADE, TAMPINES_COURTS, TAMPINES_ECO_GREEN, TAMPINES_FIELD, TAMPINES_HUB, TAMPINES_INTERCHANGE, TAMPINES_LAKE, TAMPINES_KERBED, TAMPINES_LAND, TAMPINES_MALL, TAMPINES_MARKET, TAMPINES_MARKET_ROWS, TAMPINES_MSCP, TAMPINES_ONE, TAMPINES_PARK, TAMPINES_PAVILION, TAMPINES_PLAYGROUND, TAMPINES_QUARRY_BANK, TAMPINES_RANGE, TAMPINES_SLABS, TAMPINES_SLAB_FOOT, TAMPINES_SQUARE, TAMPINES_STATION, TAMPINES_STREETS, TAMPINES_STREET_LAND, TAMPINES_TOWERS, TAMPINES_VIADUCT, type Rect, type TampinesSlab } from './tampines-layout';
export { TAMPINES_MAP_ROADS } from './tampines-layout';

// On the lawn by Avenue 4, looking across at the round market.
export const TAMPINES_SPAWN = { x: -30, z: 2, yaw: Math.PI / 2 };
/** The ground's height: the carriageways a kerb below the pavements, and the hub's raised court off them. */
export const TAMPINES_BOUNDS = { minX: -260, maxX: 260, minZ: -215, maxZ: 215, groundHeight: (x: number, z: number) => TAMPINES_KERBED.height(x, z) || tampinesGroundHeight(x, z) };
export { TAMPINES_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Tampines, rebuilt in December 2026 from the `town` level plan (src/plans/tampines-town.ts):
 * the Round Market in a ring of shop rows, Our Tampines Hub with its field and track, Tampines Central Park, a town
 * centre of three malls round the bus interchange and the station under the viaduct, flats round courts in nine
 * precincts, the quarry lake and the Eco Green. The ground is data in tampines-layout.ts. The Hub stands exactly as it
 * did: its two reviewed features are on it. Everything else is drawn from general knowledge (docs/TAMPINES.md).
 */
export function buildTampinesScene() { return takeAllSteps(buildTampinesSteps()); }
/** `buildTampinesScene`, able to stop between its parts. */
export function* buildTampinesSteps() {
  const kit = createSceneKit({ look: 'heartland',
    background: '#cdd9dd', fogNear: 290, fogFar: 900,
    sun: { x: -130, y: 205, z: 130 }, shadow: { extent: 265, far: 680 },
    hemisphere: { sky: '#f4f8fa', ground: '#787563', intensity: 1.8 },
    module: true,
  });
  const { scene, box, cylinder, beam, blob, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#e9e7d8');
  const water = kit.water('lake', { relief: .3 }), lawn = mat('#8ca86e'), grass = mat('#7e9762');
  const concrete = mat('#aaa99f'), pale = mat('#e6e0d2'), dark = mat('#36434a');
  const glass = mat('#6f95a6', 0.22, 0.32), steel = roundMetalBars(mat('#b0b8bb', 0.28, 0.55)), wood = mat('#7b6148');
  const terra = mat('#b0644a'), teal = mat('#2f7b84'), rust = mat('#a8563a'), safety = mat('#d8a02a');
  const leaf = mat('#45713e'), fern = mat('#5b8a4c'), reed = mat('#94a558'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const panels = ['#dcc98f', '#8fb6ae', '#c9a2a8', '#9db2c6', '#cfd3b6'].map(color => mat(color));
  // Every level of the malls' glazing and every shop under the flats is a run of shop units (world-night-lights).
  const shopGlass = mat('#6a8f9c', .24, .3);
  shopGlass.userData.nightShopWindow = ['fashion', 'electronics', 'bookshop', 'cafe', 'sports', 'beauty', 'toys', 'bakery', 'salon', 'clinic'];

  // Ground. The town is grass from edge to edge. The roads lie in it at street level (street-ground): carriageways a
  // kerb down, with kerbs, verges, footways and road paint. Every square and walk of the plan is laid flat on the
  // grass and, like the grass, stops at the kerb (tampines-layout.ts). Nothing here collides. Flat layers a few
  // centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, TAMPINES_KERBED, {
    key: 'tampines', land: TAMPINES_STREET_LAND, tarmac: mat('#565c5f', .9), water: insideTampinesLake,
    within: (x, z) => Math.abs(x) < 258 && Math.abs(z) < 213,
  });
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const turf = layer('#9db476', 1), rough = layer('#8f9f62', 1), sand = layer('#d6c49a', 2), square = layer('#c9c2b0', 2), lane = layer('#ddd6c4', 4), cycle = layer('#b0694f', 4), rubber = layer('#4c8ca0', 4), tarmac = layer('#565c5f', 5), track = layer('#b5553f', 6);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
  // The land is one sheet with the lake cut out of it, so nothing lies under the water and it gets a modelled bed.
  {
    const land = shapeOf(TAMPINES_LAND); land.holes.push(shapeOf(TAMPINES_LAKE));
    const ground = new THREE.Mesh(geo(yield* streets.offRoadSteps('land', new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2).translate(0, -.02, 0))), grass);
    // Its outline, with the water and the carriageways out of it, is where grass grows.
    ground.userData.exactFootprint = true; ground.receiveShadow = true; scene.add(ground); ownRaycasts.push(lazyRaycast(ground));
  }
  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number, hole?: readonly PlanPoint[]) {
    const shape = shapeOf(outline); if (hole) shape.holes.push(shapeOf(hole));
    const part = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  const roads = TAMPINES_STREETS.filter(street => street.kind === 'road');
  flat(planOutline({ outline: TAMPINES_PARK }), turf, .002);
  flat(planOutline({ outline: TAMPINES_ECO_GREEN }), rough, .002);
  flat(planOutline({ outline: TAMPINES_QUARRY_BANK }), sand, .003, TAMPINES_LAKE);
  flat(tampinesRing(TAMPINES_PLAYGROUND.x, TAMPINES_PLAYGROUND.z, TAMPINES_PLAYGROUND.radius, 20), sand, .004);
  for (const area of TAMPINES_AREAS) flat(planOutline(area), square, .004);
  for (const [x, z] of TAMPINES_COURTS) flat([[x - 9, z - 7], [x + 9, z - 7], [x + 9, z + 7], [x - 9, z + 7]], rubber, .014);
  yield;
  for (const street of TAMPINES_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), street.id === 'park-connector' ? cycle : lane, .012);
  yield;
  // The bus bays' apron and the market's car park are tarmac.
  flat([[64, 30], [124, 30], [124, 52], [64, 52]], tarmac, .016);
  flat(rectOutline(TAMPINES_CAR_PARK_LOT), tarmac, .016);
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
  /** Something low to crouch behind: `h` metres tall, and a shot goes over it. */
  const low = (x: number, z: number, w: number, d: number, h: number) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: 0, maxY: h });
  /** Upper floors over open ground: they stop a flight and a climb, not a walk. */
  const overhead = (r: Rect, minY: number, maxY: number) => (scene.userData.traversalObstacles ??= []).push({ ...r, minY, maxY });
  /** A planter: a concrete trough with a clipped hedge in it, waist high. */
  const planter = (x: number, z: number, w: number, d: number) => { box(x, .3, z, w, .6, d, concrete); box(x, .85, z, w - .3, .5, d - .3, leaf); low(x, z, w, d, 1.1); };
  /** A small building you cannot enter: a kiosk, a bin centre, a ticket office. */
  const hut = (x: number, z: number, w: number, d: number, h: number, wall: THREE.Material, roof: THREE.Material) => { box(x, h / 2, z, w, h, d, wall, scene, true); box(x, h + .15, z, w + .8, .3, d + .8, roof); solid(x, z, w, d); };
  /** A parked car: `yaw` 0 points it along x. */
  const parked = (x: number, z: number, along: 'x' | 'z', paint: THREE.Material) => {
    const [w, d] = along === 'x' ? [4.4, 1.8] : [1.8, 4.4];
    box(x, .75, z, w, 1, d, paint, scene, true); box(x, 1.5, z, along === 'x' ? 2.4 : 1.6, .6, along === 'x' ? 1.6 : 2.4, dark); low(x, z, w, d, 1.5);
  };
  /** A bus standing in its bay, nose to the north or lying east to west. */
  const busGreen = mat('#78b043');
  const bus = (x: number, z: number, along: 'x' | 'z') => {
    const [w, d] = along === 'x' ? [11.5, 2.55] : [2.55, 11.5];
    box(x, 1.75, z, w, 2.9, d, busGreen, scene, true); box(x, 2.2, z, w + .1, 1, d + .1, dark); box(x, .25, z, w - (along === 'x' ? 2.5 : .15), .5, d - (along === 'x' ? .15 : 2.5), dark); solid(x, z, w, d);
  };
  /** How far a point is from the nearest carriageway's kerb: negative on a road or its pavement. */
  const roadLines = roads.map(street => ({ half: street.width / 2 + streetPavement(street), line: planPath(street, 4) }));
  const kerbDistance = (x: number, z: number) => Math.min(...roadLines.map(({ half, line }) => {
    let best = Infinity;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return best - half;
  }));
  const inside = (outline: readonly PlanPoint[], x: number, z: number) => { let hit = false; for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; } return hit; };
  const within = (r: Rect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
  /** Ground a tree must keep off: the Hub's graded floor, the paved squares, the practice range and where a player arrives. */
  const keepClear: readonly Rect[] = [{ minX: 2, maxX: 104, minZ: -89, maxZ: 12 }, ...TAMPINES_AREAS.map(area => ({ minX: Math.min(...area.outline.map(p => p[0])), maxX: Math.max(...area.outline.map(p => p[0])), minZ: Math.min(...area.outline.map(p => p[1])), maxZ: Math.max(...area.outline.map(p => p[1])) })),
    { minX: TAMPINES_RANGE.x - 24, maxX: TAMPINES_RANGE.x + 30, minZ: TAMPINES_RANGE.z - 34, maxZ: TAMPINES_RANGE.z + 34 }, { minX: TAMPINES_SPAWN.x - 5, maxX: TAMPINES_SPAWN.x + 5, minZ: TAMPINES_SPAWN.z - 5, maxZ: TAMPINES_SPAWN.z + 5 }];
  const treeSpots: PlanPoint[] = [];
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. Refused where it would stand
   * on a road, in the water, against a building, on a stamp or within reach of another tree. */
  const shade = (x: number, z: number, height: number, species: 'rain-tree' | 'yellow-rain-tree' | 'tembusu' = 'rain-tree', force = false) => {
    x = Math.round(x * 10) / 10; z = Math.round(z * 10) / 10;
    if (!force && (!clearOfPassages('tampines', x, z, 2.5) || Math.abs(x) > 252 || Math.abs(z) > 208 || kerbDistance(x, z) < 1.5 || insideTampinesLake(x, z) || keepClear.some(r => within(r, x, z, 1))
      || kit.obstacles.some(o => x > o.minX - 2.5 && x < o.maxX + 2.5 && z > o.minZ - 2.5 && z < o.maxZ + 2.5) || Math.abs(z - TAMPINES_VIADUCT.z) < 9
      || TAMPINES_STAMPS.some(stamp => Math.hypot(stamp.x - x, stamp.z - z) < 6) || treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 9)
      || TAMPINES_STREETS.some(street => street.kind === 'walk' && planPath(street, 3).some(([px, pz]) => Math.hypot(px - x, pz - z) < 3.2)))) return false;
    kit.plant(species, x, z, height); solid(x, z, .9, .9); treeSpots.push([x, z]); return true;
  };


  /** Round market: a drum of stalls under a radial roof and a vented cap, with a way in on each side, tables in the
   * ring inside and a block of drinks stalls in the middle. */
  function roundMarket(x: number, z: number) {
    const radius = TAMPINES_MARKET.radius;
    // The four ways in take the two stalls either side of each axis; the pier that stood in each gateway is gone.
    const gate = (i: number) => i % 6 === 0 || i % 6 === 5;
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI * 2 / 24;
      const px = x + Math.cos(angle) * radius, pz = z + Math.sin(angle) * radius;
      if (i % 6) { cylinder(px, 3.4, pz, 0.45, 6.8, pale); solid(px, pz, 1.1, 1.1); }
      if (gate(i)) continue;
      // Stall bays face outward around the drum, with shutters between piers.
      const sx = x + Math.cos(angle + 0.13) * (radius - 3), sz = z + Math.sin(angle + 0.13) * (radius - 3);
      const stall = box(sx, 2, sz, 5.4, 4, 6, panels[i % panels.length]);
      stall.rotation.y = -angle;
      // The stall's own turned outline, so its corners are as solid as its faces.
      const outline = [[-2.7, -3], [2.7, -3], [2.7, 3], [-2.7, 3]].map(([dx, dz]) =>
        ({ x: sx + Math.cos(angle) * dx - Math.sin(angle) * dz, z: sz + Math.sin(angle) * dx + Math.cos(angle) * dz }));
      kit.obstacles.push({ minX: Math.min(...outline.map(p => p.x)), maxX: Math.max(...outline.map(p => p.x)),
        minZ: Math.min(...outline.map(p => p.z)), maxZ: Math.max(...outline.map(p => p.z)), footprint: outline });
      const board = box(x + Math.cos(angle + 0.13) * (radius + 0.6), 5.4, z + Math.sin(angle + 0.13) * (radius + 0.6), 5.6, 1.3, 0.3, [teal, rust, safety][i % 3]);
      board.rotation.y = -angle;
    }
    // Radial roof: one rafter and one panel per bay, rising to a vented cap.
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI * 2 / 24;
      beam(new THREE.Vector3(x + Math.cos(angle) * (radius + 3), 6.6, z + Math.sin(angle) * (radius + 3)),
        new THREE.Vector3(x + Math.cos(angle) * 5, 14, z + Math.sin(angle) * 5), 0.24, steel);
      const mid = (radius + 3 + 5) / 2, panel = box(x + Math.cos(angle + 0.13) * mid, 10.4, z + Math.sin(angle + 0.13) * mid, radius, 0.35, mid * 0.55, terra);
      panel.rotation.y = -angle - 0.13; panel.rotation.z = 0.28;
    }
    for (let ring = 0; ring < 3; ring++) cylinder(x, 14.4 + ring * 1.6, z, 7 - ring * 1.8, 1.4, ring % 2 ? steel : terra);
    const cap = new THREE.Mesh(geo(new THREE.ConeGeometry(5.4, 5, 12)), terra);
    cap.position.set(x, 20.4, z); cap.castShadow = true; scene.add(cap);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; box(x + Math.cos(a) * 6.4, 15.6, z + Math.sin(a) * 6.4, 1.6, 1.1, 0.4, dark); }
    // The drinks stalls in the middle: one block with a counter on each face, under the cap.
    box(x, 1.7, z, 8, 3.4, 8, pale, scene, true); solid(x, z, 8, 8); box(x, 3.6, z, 9.4, .3, 9.4, terra);
    for (const [dx, dz, w, d] of [[0, 4.1, 5.6, .2], [0, -4.1, 5.6, .2], [4.1, 0, .2, 5.6], [-4.1, 0, .2, 5.6]] as const) box(x + dx, 1.9, z + dz, w, 1.3, d, glass);
    // Fixed tables with their stools, in the ring between the stalls and the middle, off the four ways in.
    for (let i = 0; i < 8; i++) {
      const angle = Math.PI / 8 + i * Math.PI / 4, tx = x + Math.cos(angle) * 14, tz = z + Math.sin(angle) * 14;
      const table = box(tx, .72, tz, 2.4, .12, 1.3, white); table.rotation.y = -angle;
      const foot = box(tx, .33, tz, 2, .66, .9, orange); foot.rotation.y = -angle;
      low(tx, tz, 2.2, 2.2, .8);
    }
    sign('ROUND MARKET', x, 8.4, z + radius + 4.5, 26, 2.3, '#8a4a20');
    const back = sign('ROUND MARKET', x, 8.4, z - radius - 4.5, 26, 2.3, '#8a4a20'); if (back) back.rotation.y = Math.PI;
  }

  /** OTH's sports court sits inside a deep, mixed-use community block.
   * Massing follows DP Architects' interlocking volumes and planted terraces;
   * the footprint remains compressed to preserve the town-centre loop.
   */
  function stadium(x: number, z: number) {
    // Shared ground mesh owns the arrival and level sports surface below.
    // Court and lower community wings are now enterable.
    // Structural piers continue above the upper concourse to the retained wings.
    for (const side of [-1, 1]) for (const along of [-18, 18]) {
      for (const [dx, dz] of [[side * 37, along], [along, side * 34]]) {
        box(x + dx, 7, z + dz, 0.9, 14, 0.9, pale);
        solid(x + dx, z + dz, 0.9, 0.9); kit.obstacles[kit.obstacles.length - 1].maxY = 14;
      }
    }
    // The court is the field and the running track round it (fieldAndTrack, below).
    for (const side of [-1, 1]) {
      box(x + side * 37, 23, z, 14, 18, 80, pale, scene, true);
      // Set 0.2 m back from the wings' ends, not flush with them, so their lit walls do not fight where they meet.
      box(x, 24, z + side * 33.9, 74, 20, 11.8, pale, scene, true);
      // July 2024 exterior: solid warm patchwork upper block, not a
      // uniformly glazed office facade. Sparse colored slit windows puncture it.
      const warmPanels = [terra, mat('#b87960'), mat('#c29370'), mat('#a76858')];
      const windowFrames = [mat('#d5b54f'), mat('#559895'), mat('#6491ac')];
      for (let column = 0; column < 22; column++) {
        const dx = -42 + column * 4;
        for (let row = 0; row < 4; row++) {
          box(x + dx, 16 + row * 4, z + side * 40.5, 4, 4.05, 0.8, warmPanels[(column * 3 + row) % 4]);
        }
        if (column % 3 === 1) {
          const y = 18 + (column % 4) * 3;
          box(x + dx, y, z + side * 41.1, 1.65, 4.4, 0.3, windowFrames[column % 3]);
          box(x + dx, y, z + side * 41.3, 1.15, 3.9, 0.15, glass);
        }
      }
      for (let column = 0; column < 20; column++) {
        const dz = -38 + column * 4;
        for (let row = 0; row < 4; row++) box(x + side * 44.5, 16 + row * 4, z + dz, 0.8, 4.05, 4, warmPanels[(column + row * 3) % 4]);
        if (column % 4 === 1) {
          const y = 19 + (column % 3) * 3;
          box(x + side * 45.1, y, z + dz, 0.3, 4.4, 1.65, windowFrames[column % 3]);
          box(x + side * 45.3, y, z + dz, 0.15, 3.9, 1.15, glass);
        }
      }
      for (const y of [12]) {
        box(x, y, z + side * 40.5, 87, 1.6, 0.9, dark);
        box(x + side * 44.5, y, z, 0.9, 1.6, 80, dark);
      }
      box(x, 31.8, z + side * 40.5, 86, 3, 0.7, glass);
      box(x + side * 44.5, 31.8, z, 0.7, 3, 80, glass);
      box(x + side * 35, 33, z, 18, 0.8, 78, lawn);
      for (let dz = -28; dz <= 28; dz += 14) leafShape(blob(x + side * 35, 34.2, z + dz, 3, 1.2, 3, fern));
    }
    // A broad central arrival opening and lightweight entrance canopy.
    // The arrival portal remains physically open.
    box(x, 8.5, z + 43, 31, 0.5, 7, glass);
    // January 2023 Hub arrival: round white piers and dark louvred entry.
    for (const dx of [-10, 10]) {
      cylinder(x + dx, 3.8, z + 40, 0.8, 7.6, pale);
    }
    for (let y = 6; y <= 7; y += 0.5) box(x + 7, y, z + 41.2, 7, 0.13, 0.25, steel);
    sign('OUR TAMPINES HUB', x, 13, z + 41.1, 38, 2.6, '#6b4236');
    const backSign = sign('OUR TAMPINES HUB', x, 13, z - 41.1, 38, 2.6, '#6b4236');
    if (backSign) backSign.rotation.y = Math.PI;
  }


  /** The field and the running track round it, marked on the Hub's court. */
  function fieldAndTrack() {
    const { minX, maxX, minZ, maxZ } = TAMPINES_FIELD, y = tampinesGroundHeight((minX + maxX) / 2, (minZ + maxZ) / 2);
    const oval = (inset: number) => { const x0 = minX + inset, x1 = maxX - inset, z0 = minZ + inset, z1 = maxZ - inset, r = (z1 - z0) / 2, points: PlanPoint[] = [];
      for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i * Math.PI / 12; points.push([x1 - r + Math.cos(a) * r, (z0 + z1) / 2 + Math.sin(a) * r]); }
      for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i * Math.PI / 12; points.push([x0 + r + Math.cos(a) * r, (z0 + z1) / 2 + Math.sin(a) * r]); }
      return points; };
    const shape = shapeOf(oval(1.5)); shape.holes.push(shapeOf(oval(7.5)));
    const ring = new THREE.Mesh(geo(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2)), track);
    ring.position.y = y + .012; ring.receiveShadow = true; ring.userData.groundPaving = true; scene.add(ring);
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    // The pitch's lines inside the track, and a goal at each end.
    box(cx, y + .02, cz, .2, .02, maxZ - minZ - 17, white);
    for (const dz of [-1, 1]) box(cx, y + .02, cz + dz * ((maxZ - minZ) / 2 - 8.5), maxX - minX - 26, .02, .2, white);
    for (const side of [-1, 1]) {
      const gx = cx + side * ((maxX - minX) / 2 - 13);
      box(gx, y + .02, cz, .2, .02, maxZ - minZ - 17, white);
      for (const dz of [-3.6, 3.6]) box(gx, y + 1.2, cz + dz, .14, 2.4, .14, white);
      box(gx, y + 2.4, cz, .14, .14, 7.3, white);
    }
  }

  /** A row of shops round the market: shop units at the ground behind a covered walkway on the market side, a storey
   * of flats over both, and a way through the middle of the row. */
  function shopRow(r: Rect, face: 'e' | 'w' | 'n', label: string) {
    const alongZ = face !== 'n', from = alongZ ? r.minZ : r.minX, to = alongZ ? r.maxZ : r.maxX, mid = (from + to) / 2;
    const deepFrom = alongZ ? r.minX : r.minZ, deepTo = alongZ ? r.maxX : r.maxZ;
    // The walkway is the three metres on the market's side.
    const walkAt = face === 'e' ? deepTo - 1.5 : face === 'w' ? deepFrom + 1.5 : deepFrom + 1.5, shopFrom = face === 'e' ? deepFrom : deepFrom + 3, shopTo = face === 'e' ? deepTo - 3 : deepTo;
    const place = (along: number, across: number, y: number, length: number, h: number, depth: number, material: THREE.Material, shadow = false) => alongZ ? box(across, y, along, depth, h, length, material, scene, shadow) : box(along, y, across, length, h, depth, material, scene, shadow);
    const block = (a: number, b: number) => {
      place((a + b) / 2, (shopFrom + shopTo) / 2, 1.95, b - a, 3.9, shopTo - shopFrom, pale, true);
      if (alongZ) solid((shopFrom + shopTo) / 2, (a + b) / 2, shopTo - shopFrom, b - a); else solid((a + b) / 2, (shopFrom + shopTo) / 2, b - a, shopTo - shopFrom);
      const front = face === 'e' ? shopTo + .12 : shopFrom - .12;
      place((a + b) / 2, front, 2, b - a - 1.6, 2.8, .2, shopGlass);
    };
    block(from, mid - 2.5); block(mid + 2.5, to);
    for (let along = from + 1; along <= to - .5; along += (to - from - 2) / Math.round((to - from - 2) / 6.5)) {
      const edge = face === 'e' ? deepTo - .4 : deepFrom + .4;
      place(along, edge, 2, .5, 4, .5, concrete); if (alongZ) solid(edge, along, .5, .5); else solid(along, edge, .5, .5);
    }
    place(mid, (deepFrom + deepTo) / 2, 7, to - from, 6, deepTo - deepFrom, pale, true);
    overhead(r, 4, 10.6);
    for (const y of [5.6, 8.4]) for (const side of [deepFrom - .15, deepTo + .15]) {
      place(mid, side, y, to - from - 2, 1.5, .2, glass);
    }
    place(mid, (deepFrom + deepTo) / 2, 10.3, to - from + 1, .6, deepTo - deepFrom + 1.4, terra);
    place(mid, walkAt + (face === 'e' ? .9 : -.9), 4.25, to - from, .3, 1.6, face === 'n' ? teal : rust);
    const text = sign(label, alongZ ? (face === 'e' ? deepTo + .35 : deepFrom - .35) : mid, 5.1, alongZ ? mid : deepFrom - .35, Math.min(22, label.length * 1.5), 1.5, '#8a4a20');
    if (text) text.rotation.y = face === 'e' ? Math.PI / 2 : face === 'w' ? -Math.PI / 2 : Math.PI;
  }

  // Flats. Each block stands on a void deck you can walk through, but a lift lobby fills the middle of its foot and,
  // under the longer blocks, a shop fills one end, so a block hides a person standing behind it. A bench and a notice
  // board stand in the open end. The upper floors do not wall off the ground.
  function flats(slab: TampinesSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, panel = panels[index % panels.length];
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(slab, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const foot = (u0: number, u1: number, v0: number, v1: number, maxY?: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(slab, u, v)), maxY);
    const bays = Math.max(2, Math.round((slab.long - 4) / 12));
    for (let i = 0; i <= bays; i++) for (const v of [-deep / 2 + 1.2, deep / 2 - 1.2]) {
      const u = -half + 2 + (slab.long - 4) * i / bays;
      put(u, 3.25, v, 1.4, 6.5, 1.4, concrete); foot(u - .7, u + .7, v - .7, v + .7);
    }
    put(0, slab.height / 2 + 6.4, 0, slab.long, slab.height, deep, pale, true);
    const corners = [[-half, -deep / 2], [half, -deep / 2], [half, deep / 2], [-half, deep / 2]].map(([u, v]) => slabPoint(slab, u, v));
    overhead({ minX: Math.min(...corners.map(q => q[0])), maxX: Math.max(...corners.map(q => q[0])), minZ: Math.min(...corners.map(q => q[1])), maxZ: Math.max(...corners.map(q => q[1])) }, 6.4, slab.height + 6.4);
    for (let y = 6.4 + STOREY * .8; y < slab.height + 5; y += STOREY) for (const side of [-1, 1]) {
      put(0, y, side * (deep / 2 + .2), slab.long - 2, 2.2, .3, panel);
      for (let u = -half + 5; u <= half - 5; u += 8) put(u, y, side * (deep / 2 + .4), 3.6, 1.5, .3, glass);
    }
    // The stair and lift core runs up one end, and a water tank stands on the roof.
    put(half - 4, slab.height / 2 + 7, 0, 6, slab.height + 1, deep + 1, panel);
    put(-half / 2, slab.height + 7.5, 0, 6, 2.2, 5, concrete);
    const [lobbyFrom, lobbyTo] = TAMPINES_SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, 3.15, 0, lobbyTo - lobbyFrom, 6.1, deep - 4.2, dark); foot(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (slab.long >= 50) {
      const middle = (TAMPINES_SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - TAMPINES_SLAB_FOOT.shopFrom;
      put(middle, 3.15, 0, length, 6.1, deep - 1.6, white); foot(TAMPINES_SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 2.1, side * (deep / 2 - .55), length - 1.6, 2.6, .7, shopGlass); put(middle, 4.3, side * (deep / 2 + .1), length, .25, 2, index % 2 ? safety : rust); }
    }
    // The open end of the void deck: a bench against a pier line and the residents' notice board by the lobby.
    put(-half + 9, .25, -deep / 2 + 2.6, 3.2, .5, .7, wood); foot(-half + 7.4, -half + 10.6, -deep / 2 + 2.25, -deep / 2 + 2.95, .5);
    put(lobbyFrom - 2.4, 1.5, 0, .2, 1.8, 3, teal); foot(lobbyFrom - 2.5, lobbyFrom - 2.3, -1.5, 1.5, 2.4);
    if (slab.id.endsWith('-north')) {
      const [sx, sz] = slabPoint(slab, -half + 5, deep / 2 + .75);
      const number = sign(String(slab.number), sx, slab.height + 3, sz, 5, 2.6, '#526457'); if (number) number.rotation.y = yaw;
    }
  }

  /** A court between the flats: a playground on rubber with a play tower, a slide and spring riders, a fitness
   * corner on the grass beside it and a hedge down the two long sides. */
  function court(x: number, z: number, index: number) {
    hut(x - 5, z - 2, 3, 3, 2.8, panels[index % panels.length], index % 2 ? rust : teal);
    box(x - 1.6, .7, z - 2, 4, .3, 1.2, safety).rotation.z = -.32; low(x - 1.6, z - 2, 4, 1.2, 1.2);
    for (const [dx, dz, colour] of [[4, -3, rust], [6, 2, teal], [1, 3.5, safety]] as const) { box(x + dx, .45, z + dz, 1.2, .9, .6, colour); low(x + dx, z + dz, 1.2, .6, .9); }
    for (const side of [-1, 1]) { box(x, .6, z + side * 8.4, 18, 1.2, 1.1, leaf); low(x, z + side * 8.4, 18, 1.1, 1.2); }
    // The fitness corner: a pull-up frame and two stations, just off the pad.
    const fx = x + 12.5;
    for (const dz of [-3, 0]) { box(fx, 1.15, z + dz, .16, 2.3, .16, steel); solid(fx, z + dz, .3, .3); }
    box(fx, 2.3, z - 1.5, .12, .12, 3.2, steel);
    box(fx, .55, z + 4, 1.6, 1.1, .6, safety); low(fx, z + 4, 1.6, .6, 1.1);
    // A bench on the pad's edge for whoever is minding the children.
    box(x - 7.6, .25, z + 4, .7, .5, 3, wood); low(x - 7.6, z + 4, .7, 3, .5);
  }

  /** A covered walk: a flat roof on posts along a path, the estate's own shelter from rain. It stops at a kerb and at
   * the foot of a building. */
  function linkway(id: string) {
    const line = planPath(TAMPINES_STREETS.find(street => street.id === id)!, 2);
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (kerbDistance(mx, mz) < 1 || within(TAMPINES_STATION, mx, mz, 2) || Math.abs(mz - TAMPINES_VIADUCT.z) < 8) continue;
      turned(mx, 3.4, mz, length + .6, .3, 4.4, yaw, pale);
      const nx = -(bz - az) / length * 1.9, nz = (bx - ax) / length * 1.9;
      if (i % 2) for (const side of [-1, 1]) { box(ax + nx * side, 1.65, az + nz * side, .35, 3.3, .35, concrete); solid(ax + nx * side, az + nz * side, .5, .5); }
    }
  }

  /** A bus stop: a glass back, a roof and a bench, with its back to `away` (the side the pavement is not on). */
  function busStop(x: number, z: number, away: 1 | -1) {
    box(x, 1.2, z, 8, 2.4, .3, glass); solid(x, z, 8, .3); box(x, 2.6, z - away * 1.1, 8.6, .2, 2.6, rust); box(x, .45, z - away * .8, 6, .1, .5, wood);
  }

  // Landmarks keep their authored shapes off the module (docs/SHAPE-LANGUAGE.md).
  kit.freeform(() => roundMarket(TAMPINES_MARKET.x, TAMPINES_MARKET.z));
  yield;
  kit.freeform(() => stadium(TAMPINES_HUB.x, TAMPINES_HUB.z));
  // Graded ground carries the Hub's authored walking heights; it stays as authored.
  const disposeGround = kit.freeform(() => addTampinesGround(kit));
  kit.freeform(fieldAndTrack);
  addTampinesSocialDetails(kit);

  // Round the market: shops on three sides and the car park on the fourth, by Street 82.
  shopRow(TAMPINES_MARKET_ROWS.west, 'e', 'BLK 137 SHOPS');
  shopRow(TAMPINES_MARKET_ROWS.south, 'n', 'BLK 139 SHOPS');
  {
    // The coffee shop on the east side is open to the market: a line of stalls along its back wall, a floor of tables
    // under the flats, and posts along the front.
    const r = TAMPINES_MARKET_ROWS.east, mid = (r.minZ + r.maxZ) / 2, length = r.maxZ - r.minZ;
    for (const side of [-1, 1]) { const bank = (length - 7) / 2, bz = mid + side * (3.5 + bank / 2); box(r.maxX - 2, 1.95, bz, 4, 3.9, bank, pale, scene, true); solid(r.maxX - 2, bz, 4, bank); }
    for (let z = r.minZ + 4; z < r.maxZ - 2; z += 7.2) { if (Math.abs(z - mid) < 6) continue; box(r.maxX - 4.3, 1.1, z, .6, 2.2, 5, panels[Math.round(z) & 3]); box(r.maxX - 4.4, 3, z, 1.4, .8, 5.4, [teal, rust, safety][Math.abs(Math.round(z / 7)) % 3]); low(r.maxX - 4.3, z, .6, 5, 1.1); }
    for (let z = r.minZ + .5; z <= r.maxZ; z += (length - 1) / 6) { if (Math.abs(z - mid) < 2) continue; box(r.minX + .4, 2, z, .5, 4, .5, concrete); solid(r.minX + .4, z, .5, .5); }
    box((r.minX + r.maxX) / 2, 7, mid, r.maxX - r.minX, 6, length, pale, scene, true); overhead(r, 4, 10.6);
    for (const y of [5.6, 8.4]) for (const x of [r.minX - .15, r.maxX + .15]) box(x, y, mid, .2, 1.5, length - 2, glass);
    box((r.minX + r.maxX) / 2, 10.3, mid, r.maxX - r.minX + 1.4, .6, length + 1, terra);
    const text = sign('KOPITIAM', r.minX - .35, 5.1, mid, 14, 1.5, '#8a4a20'); if (text) text.rotation.y = -Math.PI / 2;
  }
  {
    const lot = TAMPINES_CAR_PARK_LOT;
    for (const [i, x] of [-102, -94, -70].entries()) parked(x, lot.minZ + 3.2, 'z', panels[i % panels.length]);
    // A delivery lorry stands along the kerb, backed up towards the market: a cab and a box body.
    box(-60, 1.9, lot.minZ + 3.4, 6, 2.8, 2.4, white, scene, true); box(-55.9, 1.3, lot.minZ + 3.4, 2, 2, 2.3, panels[3], scene, true); box(-58.8, .45, lot.minZ + 3.4, 8, .5, 2.2, dark); solid(-58.8, lot.minZ + 3.4, 8.4, 2.4);
    for (const [x, z, n] of [[-91, -8.6, 2], [-70, -8.6, 1], [-110, -47, 1], [-50.6, -33, 2]] as const) for (let i = 0; i < n; i++) { box(x + i * 1.3, .6, z, 1.2, 1.2, 1.2, i ? safety : wood); low(x + i * 1.3, z, 1.2, 1.2, 1.2); }
    for (let x = lot.minX + 4; x < lot.maxX; x += 4) box(x, .04, lot.minZ + 3.2, .12, .02, 5, white);
  }
  yield;

  TAMPINES_SLABS.forEach(flats);
  yield;
  TAMPINES_COURTS.forEach(([x, z], i) => court(x, z, i));
  for (const street of TAMPINES_STREETS) if (street.id.startsWith('linkway-') || street.id === 'market-walk-west' || street.id === 'town-spine') linkway(street.id);

  // The railway viaduct, straight across the south of the town, on piers that keep off every road and the station.
  {
    const { z, width, deck } = TAMPINES_VIADUCT;
    box(0, deck, z, 540, 1.4, width, concrete, scene, true);
    for (const side of [-1, 1]) box(0, deck + 1.05, z + side * (width / 2 - .2), 540, .7, .3, pale);
    for (let x = -246; x <= 250; x += 31) {
      if (kerbDistance(x, z) < 4 || within(TAMPINES_STATION, x, z, 6)) continue;
      box(x, (deck - .7) / 2, z, 2.8, deck - .7, 2.8, concrete, scene, true); solid(x, z, 2.8, 2.8);
      box(x, deck - 1.1, z, 2.8, .8, width - 2, concrete);
      yield;
    }
  }
  // The station: the platforms' twin roofs over the viaduct, and at the ground a concourse between two stair halls
  // with a control room and a row of ticket machines. The way through from the square to Tampines 1 stays clear.
  {
    const { minX, maxX } = TAMPINES_STATION, z = TAMPINES_VIADUCT.z, cx = (minX + maxX) / 2, deck = TAMPINES_VIADUCT.deck;
    for (const side of [-1, 1]) {
      box(cx, deck + 1.2, z + side * 8, maxX - minX, 1.2, 4, pale);
      const roof = box(cx, deck + 7.2, z + side * 5.4, maxX - minX + 6, .6, 12.4, white, scene, true); roof.rotation.x = side * .16;
      box(cx, deck + 3.8, z + side * 10.2, maxX - minX - 4, 4.6, .4, glass);
      for (let x = minX + 4; x <= maxX - 4; x += 14) box(x, deck + 3.6, z + side * 9.6, .5, 6.4, .5, steel);
    }
    for (const x of [minX + 5, maxX - 5]) { box(x, (deck - .7) / 2, z, 8, deck - .7, 9, pale, scene, true); solid(x, z, 8, 9); box(x + (x < cx ? 4.1 : -4.1), 2, z, .2, 3, 5, glass); }
    for (const x of [minX + 15, maxX - 15]) for (const dz of [-8.6, 8.6]) { cylinder(x, (deck - .7) / 2, z + dz, .7, deck - .7, concrete); solid(x, z + dz, 1.4, 1.4); }
    hut(maxX - 14, z - 4.5, 6, 3.4, 3, pale, dark); box(maxX - 14, 1.7, z - 2.7, 4, 1.4, .2, glass);
    for (const dx of [0, 1.6, 3.2]) { box(minX + 10.4, 1, z + 3 + dx, .8, 2, 1.2, teal); }
    low(minX + 10.4, z + 4.6, .8, 4.4, 2);
    sign('EW2  TAMPINES', cx, deck + 3.4, z - 10.6, 26, 2.4, '#1f7a52').rotation.y = Math.PI;
    sign('EW2  TAMPINES', cx, deck + 3.4, z + 10.6, 26, 2.4, '#1f7a52');
  }

  // The bus interchange: one big roof on columns, bays on the avenue side with buses in them, a railed concourse on
  // the square's side and a ticket office.
  {
    const { minX, maxX, minZ, maxZ } = TAMPINES_INTERCHANGE, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    box(cx, 7.6, cz, maxX - minX + 4, .6, maxZ - minZ + 4, white, scene, true);
    box(cx, 8.7, cz, maxX - minX - 10, .5, 10, rust, scene, true);
    for (const x of [minX + 3, minX + 15, maxX - 21, maxX - 3]) for (const z of [minZ + 3, maxZ - 3]) { cylinder(x, 3.65, z, .5, 7.3, concrete); solid(x, z, 1, 1); }
    for (const x of [minX + 11.5, minX + 31, maxX - 11]) bus(x, minZ + 8.6, 'z');
    // Queue rails between the bays and the concourse, with gaps to board through.
    for (const x of [minX + 11.5, minX + 21, maxX - 20]) { box(x, .55, cz + 3, 9, 1.1, .16, steel); low(x, cz + 3, 9, .3, 1.1); }
    box(minX + .4, 1.3, maxZ - 7, .3, 2.6, 9, panels[3], scene, true); solid(minX + .4, maxZ - 7, .3, 9);
    hut(maxX - 7, maxZ - 7, 7, 6, 3.2, pale, rust); box(maxX - 10.6, 1.8, maxZ - 7, .2, 1.4, 4, glass);
    for (const x of [minX + 12, cx + 14]) { box(x, .25, maxZ - 1.4, 4, .5, .7, wood); low(x, maxZ - 1.4, 4, .7, .5); }
    sign('TAMPINES BUS INTERCHANGE', cx, 6.4, maxZ + 2.3, 36, 2, '#2f4a56');
    sign('TAMPINES BUS INTERCHANGE', cx, 6.4, minZ - 2.3, 36, 2, '#2f4a56').rotation.y = Math.PI;
  }

  /** A mall: a solid block with bands of shop windows, its own colour of trim and an awning over each door. */
  function mallBody(r: Rect, height: number, trim: THREE.Material, wall: THREE.Material) {
    const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, w = r.maxX - r.minX, d = r.maxZ - r.minZ;
    box(cx, height / 2, cz, w, height, d, wall, scene, true); solid(cx, cz, w, d);
    for (let y = 2.2; y < height - 3; y += 5) {
      for (const z of [r.minZ - .15, r.maxZ + .15]) box(cx, y, z, w - 3, 3.2, .3, shopGlass);
      for (const x of [r.minX - .15, r.maxX + .15]) box(x, y, cz, .3, 3.2, d - 3, shopGlass);
    }
    for (let y = 4.6; y < height; y += 5) { box(cx, y, cz, w + .8, .7, d + .8, trim); }
    box(cx, height + .3, cz, w + 1.2, .6, d + 1.2, trim); box(cx, height + .7, cz, w - .6, .3, d - .6, concrete);
    for (const [dx, dz] of [[-w / 4, -d / 4], [w / 5, d / 5]] as const) box(cx + dx, height + 1.8, cz + dz, 6, 2, 4, concrete);
  }
  // Century Square: two halves with a way through between them at the ground, from Avenue 4 to the square.
  {
    const r = TAMPINES_CENTURY, a = TAMPINES_CENTURY_ARCADE, cx = (r.minX + r.maxX) / 2;
    mallBody({ ...r, maxZ: a.minZ }, 26, teal, pale); mallBody({ ...r, minZ: a.maxZ }, 26, teal, pale);
    box(cx, 15.5, (a.minZ + a.maxZ) / 2, r.maxX - r.minX, 21, a.maxZ - a.minZ, pale, scene, true); overhead({ ...r, minZ: a.minZ, maxZ: a.maxZ }, 5, 26);
    for (const x of [r.minX - .2, r.maxX + .2]) for (let y = 7.2; y < 23; y += 5) box(x, y, (a.minZ + a.maxZ) / 2, .3, 3.2, a.maxZ - a.minZ - 1, shopGlass);
    // A drum of glass at the corner on the square, the mall's front door.
    cylinder(r.maxX - 1, 14, r.maxZ - 1, 7, 28, glass); solid(r.maxX - 1, r.maxZ - 1, 10, 10); cylinder(r.maxX - 1, 28.4, r.maxZ - 1, 7.6, .8, teal);
    sign('CENTURY SQUARE', r.maxX + .4, 19, (r.minZ + a.minZ) / 2, 17, 2.6, '#1d5c66').rotation.y = Math.PI / 2;
    sign('CENTURY SQUARE', cx, 19, r.minZ - .4, 24, 2.6, '#1d5c66').rotation.y = Math.PI;
  }
  // Tampines Mall: red bands, a glass drum on the roof over its atrium and a canopy over the door on the square.
  {
    const r = TAMPINES_MALL, cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;
    mallBody(r, 28, rust, pale);
    cylinder(cx, 31, cz, 10, 5, glass); cylinder(cx, 33.8, cz, 10.6, .6, rust);
    box(r.minX - 2.4, 5.2, cz + 10, 4.8, .4, 16, rust, scene, true);
    for (const dz of [3, 17]) { cylinder(r.minX - 4.2, 2.5, cz + dz, .3, 5, steel); solid(r.minX - 4.2, cz + dz, .6, .6); }
    sign('TAMPINES MALL', r.minX - .4, 20, cz, 26, 2.8, '#8f3526').rotation.y = -Math.PI / 2;
    sign('TAMPINES MALL', cx, 20, r.minZ - .4, 26, 2.8, '#8f3526').rotation.y = Math.PI;
  }
  // Tampines 1: a darker block with coloured fins down its faces and a set-back top floor.
  {
    const r = TAMPINES_ONE, cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;
    mallBody(r, 20, safety, dark);
    box(cx, 22.4, cz, r.maxX - r.minX - 10, 4, r.maxZ - r.minZ - 10, pale, scene, true); box(cx, 24.6, cz, r.maxX - r.minX - 8, .5, r.maxZ - r.minZ - 8, concrete);
    for (let x = r.minX + 4; x < r.maxX; x += 6.5) box(x, 11, r.minZ - .5, .6, 17, .7, [safety, teal, rust][Math.round(x) % 3]);
    for (let z = r.minZ + 4; z < r.maxZ; z += 6.5) box(r.maxX + .5, 11, z, .7, 17, .6, [safety, teal, rust][Math.round(z) % 3]);
    sign('TAMPINES 1', r.maxX + .4, 17, cz, 18, 2.6, '#8a6410').rotation.y = Math.PI / 2;
    sign('TAMPINES 1', cx, 17, r.minZ - .4, 18, 2.6, '#8a6410').rotation.y = Math.PI;
  }
  // The office towers south of the station: a podium with a tower of glass on it.
  for (const [i, t] of TAMPINES_TOWERS.entries()) {
    const cx = (t.minX + t.maxX) / 2, cz = (t.minZ + t.maxZ) / 2, w = t.maxX - t.minX, d = t.maxZ - t.minZ;
    box(cx, 3, cz, w, 6, d, pale, scene, true); solid(cx, cz, w, d);
    for (const z of [t.minZ - .15, t.maxZ + .15]) box(cx, 2.4, z, w - 3, 3.2, .3, shopGlass);
    box(cx, 6 + (t.height - 6) / 2, cz, w - 6, t.height - 6, d - 6, glass, scene, true);
    for (let y = 10; y < t.height; y += 4) box(cx, y, cz, w - 5.6, .5, d - 5.6, i ? teal : steel);
    box(cx, t.height + .8, cz, w - 4, 1.6, d - 4, i ? teal : dark);
  }

  // The town square: an advert hoarding on its north side, the round planter with its tree and two kiosks on the
  // south, so the middle is a room with its ways in at the two ends; long planters to sit on, pushcarts and lamps.
  {
    const s = TAMPINES_SQUARE;
    cylinder(90, .4, 80.5, 3.2, .8, concrete); low(90, 80.5, 5.2, 5.2, .8); cylinder(90, .85, 80.5, 2.8, .2, leaf);
    kit.plant('yellow-rain-tree', 90, 80.5, 10); solid(90, 80.5, .9, .9); treeSpots.push([90, 80.5]);
    box(90, 1.9, 67.3, 10, 3.2, .3, panels[1], scene, true); solid(90, 67.3, 10, .3); for (const dx of [-4.8, 4.8]) box(90 + dx, 1.9, 67.3, .3, 3.8, .5, steel);
    hut(80, 80, 3.4, 3.4, 2.8, pale, teal); box(80, 1.5, 78.2, 2.4, 1, .2, glass);
    hut(100, 80, 3.4, 3.4, 2.8, pale, rust); box(100, 1.5, 78.2, 2.4, 1, .2, glass);
    for (const [x, z] of [[62, 72], [114, 71.6], [70, 88.6], [104, 89]] as const) planter(x, z, 7, 1.6);
    // Pushcarts: a counter under a striped roof on four poles.
    for (const [i, [x, z]] of ([[74, 69], [106, 69.6], [124, 86]] as const).entries()) {
      box(x, .5, z, 2.6, 1, 1.3, white); low(x, z, 2.6, 1.3, 1); box(x, 2.5, z, 3.2, .2, 2, [rust, teal, safety][i]);
      for (const dx of [-1.2, 1.2]) box(x + dx, 1.7, z, .1, 1.5, .1, steel);
    }
    for (const [x, z] of [[s.minX + 4, s.minZ + 3], [s.maxX - 4, s.minZ + 3], [s.minX + 12, s.maxZ - 3], [s.maxX - 12, s.maxZ - 3]] as const) { cylinder(x, 3, z, .12, 6, steel); box(x, 6.1, z, .7, .2, .7, white); solid(x, z, .4, .4); }
  }
  // The station's lift block, south-west of the concourse, and low rails that steer people off the lines of the piers.
  box(66, 4.6, 106.4, 4, 9.2, 4, pale, scene, true); solid(66, 106.4, 4, 4); box(66, 1.3, 104.3, 2, 2.4, .2, steel);
  for (const [x, z] of [[90, 107], [70, 93.4]] as const) { box(x, .55, z, 6, 1.1, .16, steel); low(x, z, 6, .3, 1.1); }

  // The multi-storey car park: three decks on a grid of columns over an open ground floor, a stair tower at one
  // corner and a garden on the roof.
  {
    const r = TAMPINES_MSCP, cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, w = r.maxX - r.minX, d = r.maxZ - r.minZ;
    for (let x = r.minX + 2; x <= r.maxX - 2; x += (w - 4) / 3) for (let z = r.minZ + 2; z <= r.maxZ - 2; z += (d - 4) / 4) { box(x, 6.4, z, .9, 12.8, .9, concrete); solid(x, z, .9, .9); }
    for (const y of [3.2, 6.4, 9.6, 12.8]) {
      box(cx, y, cz, w, .4, d, pale, scene, y > 12);
      for (const z of [r.minZ, r.maxZ]) box(cx, y + .7, z, w, 1, .3, concrete);
      for (const x of [r.minX, r.maxX]) box(x, y + .7, cz, .3, 1, d, concrete);
    }
    overhead(r, 3, 14);
    box(r.minX + 2.5, 8, r.maxZ + 2.5, 5, 16, 5, panels[3], scene, true); solid(r.minX + 2.5, r.maxZ + 2.5, 5, 5);
    box(cx, 13.2, cz, w - 6, .4, d - 6, lawn);
    for (const z of [cz - 10, cz + 10]) { box(cx, 15.6, z, 14, .2, 5, wood); for (const dx of [-6.5, 6.5]) box(cx + dx, 14.4, z, .25, 2.4, .25, wood); }
    for (const [i, [x, z]] of ([[r.minX + 8, r.minZ + 9], [r.minX + 8, r.minZ + 21], [r.maxX - 8, r.minZ + 15], [r.maxX - 8, r.maxZ - 9]] as const).entries()) parked(x, z, 'x', panels[(i + 1) % panels.length]);
    sign('MULTI-STOREY CAR PARK', r.maxX + .3, 11.2, cz, 26, 1.8, '#526457').rotation.y = Math.PI / 2;
  }

  // Tampines Central Park: the fruit playgrounds on their sand, a pavilion, a fitness corner and trees thick enough
  // to break a long view, with the path looping round.
  {
    const { x, z } = TAMPINES_PLAYGROUND, melon = mat('#d9534a'), rind = mat('#5f9a4a'), mangosteen = mat('#5b2f5e');
    // Watermelon slices: half a disc standing on its cut edge, red inside a green rind, to climb through and hide behind.
    for (const [dx, dz, yaw] of [[-7, -2, .5], [-3, 5, -.4]] as const) {
      kit.freeform(() => {
        for (const [material, r, t] of [[rind, 3.6, 1.3], [melon, 3.2, 1.5]] as const) {
          const slice = new THREE.Mesh(geo(new THREE.CylinderGeometry(r, r, t, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2)), material);
          slice.rotation.y = yaw; slice.position.set(x + dx, 0, z + dz); slice.castShadow = true; scene.add(slice);
        }
      });
      yield;
      const c = Math.cos(yaw), s = Math.sin(yaw);
      footprint(([[-.7, -3.6], [.7, -3.6], [.7, 3.6], [-.7, 3.6]] as const).map(([u, v]) => [x + dx + u * c + v * s, z + dz - u * s + v * c] as const), 3.2);
      yield;
    }
    // Mangosteens: round purple shells with a green cap, big enough to stand behind.
    const shell = geo(new THREE.SphereGeometry(1, 14, 10));
    for (const [dx, dz, r] of [[6, -6, 2.4], [8, 3, 2], [2, -9, 1.7]] as const) {
      kit.freeform(() => { const fruit = new THREE.Mesh(shell, mangosteen); fruit.scale.set(r, r * .9, r); fruit.position.set(x + dx, r * .8, z + dz); fruit.castShadow = true; scene.add(fruit); });
      cylinder(x + dx, r * 1.72, z + dz, r * .5, .3, rind); low(x + dx, z + dz, r * 1.5, r * 1.5, r * 1.6);
    }
    const p = TAMPINES_PAVILION;
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) { cylinder(p.x + dx * (p.width / 2 - 1.5), 2.5, p.z + dz * (p.depth / 2 - 1), .3, 5, steel); solid(p.x + dx * (p.width / 2 - 1.5), p.z + dz * (p.depth / 2 - 1), .7, .7); }
    box(p.x, 5.2, p.z, p.width + 3, .4, p.depth + 2, terra, scene, true);
    for (const dz of [-2.6, 2.6]) { box(p.x, .25, p.z + dz, 8, .5, .7, wood); low(p.x, p.z + dz, 8, .7, .5); }
    // Fitness corner on the east lawn.
    for (const [dx, dz] of [[0, 0], [4, 1], [2, 5]] as const) { box(84 + dx, .6, -150 + dz, 1.6, 1.2, .6, safety); low(84 + dx, -150 + dz, 1.6, .6, 1.2); }
    const park = planOutline({ outline: TAMPINES_PARK }, 3);
    for (let gx = -6; gx < 110; gx += 15) for (let gz = -208; gz < -118; gz += 15) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 9, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 9;
      if (inside(park, tx, tz) && Math.hypot(tx - x, tz - z) > TAMPINES_PLAYGROUND.radius + 3 && !within({ minX: p.x - 11, maxX: p.x + 11, minZ: p.z - 8, maxZ: p.z + 8 }, tx, tz)) shade(tx, tz, 9 + Math.abs(gx + gz) % 5, (gx + gz) % 2 ? 'tembusu' : 'rain-tree');
      yield;
    }
    for (const [hx, hz] of [[30, -124], [72, -126], [100, -170], [8, -180], [36, -200]] as const) kit.plant('heliconia', hx, hz, 2.2);
    sign('TAMPINES CENTRAL PARK', 72, 3.4, -121.5, 24, 1.8, '#315d50');
  }

  // The quarry: a lake in a hollow of sand, with reeds at the water, boulders left from the workings, a shelter on
  // the west bank and trees outside the track. The water cannot be walked on.
  {
    const sheet = new THREE.Mesh(geo(new THREE.ShapeGeometry(shapeOf(TAMPINES_LAKE)).rotateX(-Math.PI / 2).translate(0, .13, 0)), water);
    sheet.receiveShadow = true; scene.add(sheet);
    for (const row of waterRows(TAMPINES_LAKE, 2, TAMPINES_BOUNDS)) kit.obstacles.push({ ...row, maxY: .2 });
    for (let i = 0; i < TAMPINES_LAKE.length; i += 3) { const [lx, lz] = TAMPINES_LAKE[i], out = 1.03; leafShape(blob(198 + (lx - 198) * out, .7, -160 + (lz + 160) * out, 2.2, 1.4, 1.3, reed)); }
    for (const [bx, bz, w, yaw] of [[138.5, -141, 3, .4], [150, -176, 2.4, 1.1], [200, -207, 3.2, .2], [250, -170, 2.6, .9], [246, -140, 3, 2], [196, -114, 2.6, .5]] as const) {
      turned(bx, .6, bz, w, 1.2, w * .7, yaw, concrete, true); low(bx, bz, w, w, 1.2);
    }
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) { box(136.5 + dx * 2.6, 1.3, -160 + dz * 2, .25, 2.6, .25, wood); solid(136.5 + dx * 2.6, -160 + dz * 2, .4, .4); }
    box(136.5, 2.75, -160, 7, .25, 5.6, terra, scene, true); box(136.5, .25, -161.6, 4, .5, .7, wood); low(136.5, -161.6, 4, .7, .5);
    const bank = planOutline({ outline: TAMPINES_QUARRY_BANK }, 3);
    for (let i = 0; i < bank.length; i += 4) { const [qx, qz] = bank[i]; shade(198 + (qx - 198) * 1.05, -160 + (qz + 160) * 1.05, 10, i % 8 ? 'tembusu' : 'rain-tree'); }
    sign('TAMPINES QUARRY', 166, 3.4, -106, 20, 1.8, '#2f6b78');
  }

  // Tampines Eco Green: rough grass in clumps, a bird hide and a few trees on its edge. The practice range is in the
  // middle of it and nothing is planted there.
  {
    const green = planOutline({ outline: TAMPINES_ECO_GREEN }, 3), trail = planPath(TAMPINES_STREETS.find(street => street.id === 'eco-trail')!, 4);
    for (let gx = -250; gx < -142; gx += 8) for (let gz = 114; gz < 210; gz += 8) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, tx = gx + (jitter - Math.floor(jitter) - .5) * 6, tz = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 6;
      if (!inside(green, tx, tz) || within(keepClear.at(-2)!, tx, tz) || trail.some(([px, pz]) => Math.hypot(px - tx, pz - tz) < 3)) continue;
      for (let r = 0; r < 3; r++) leafShape(blob(tx + r * .9, .9, tz + (r % 2) * .6, .7, 1.8, .6, reed));
    }
    box(-236, 1.2, 150, .3, 2.4, 9, wood, scene, true); solid(-236, 150, .3, 9); box(-237.4, 2.5, 150, 3, .2, 9.6, wood);
    for (const [tx, tz] of [[-246, 120], [-248, 196], [-226, 206], [-150, 200], [-228, 118]] as const) shade(tx, tz, 10, 'tembusu');
    sign('TAMPINES ECO GREEN', -160, 3.2, 115, 20, 1.8, '#315d50');
  }

  // Bus stops on the avenues and on Street 82, with their backs to the lawn.
  busStop(-96, 21.4, 1); busStop(30, 13.6, 1); busStop(140, 28, -1); busStop(74, -115.2, 1);

  // Shade trees on the verge of every road, clear of the carriageway, the squares and the water.
  for (const [n, street] of roads.entries()) {
    const line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 2.6;
    let travelled = 14;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
      for (; travelled < length; travelled += 34) {
        const side = Math.round(ax + az) % 2 ? 1 : -1;
        shade(ax + (bx - ax) * travelled / length - (bz - az) / length * offset * side, az + (bz - az) * travelled / length + (bx - ax) / length * offset * side, 9, n % 2 ? 'yellow-rain-tree' : 'rain-tree');
      }
      travelled -= length;
      yield;
    }
  }
  // And on the lawns between the flats, where a block's long side faces open grass.
  for (const [i, slab] of TAMPINES_SLABS.entries()) for (const [u, v] of [[-slab.long / 4, -slab.deep / 2 - 7], [slab.long / 4, slab.deep / 2 + 7]] as const) { const [tx, tz] = slabPoint(slab, u, v); shade(tx, tz, 9 + i % 3, i % 3 ? 'rain-tree' : 'tembusu'); }

  const pedestrians = ['#e9e7d8', '#6f95a6', '#a8563a', '#8fb6ae'].map(color => mat(color))
    .slice(0, 2).flatMap((shirt, index) => [walker(60 + index * 18, 86, shirt, skin, dark), walker(-80, -4 + index * 2, shirt, skin, dark)]);
  const car = kit.car(mat('#8aa0a6'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(TAMPINES_STAMPS, orange);
  scene.userData.districtFeatures = ['radial-market-roof', 'vented-drum-cap', 'outward-stall-bays', 'market-shop-rows', 'integrated-hub-courtyard', 'screened-community-block', 'planted-roof-terraces', 'hub-field-and-track', 'three-malls-round-a-square', 'bus-interchange-hall', 'east-west-viaduct-station', 'flats-round-courts', 'covered-linkways', 'fruit-playground-park', 'quarry-lake', 'eco-green-grassland', 'multi-storey-car-park', 'bent-avenues'];
  scene.userData.referenceFeatures = ['hub-exterior-0:sheltered-arrival-columns-and-louvres-only', 'hub-outdoor02-0:terracotta-patchwork-and-colored-slit-windows'];

  // Levolution (docs/LEVOLUTION.md): Roller shutters across the west ground concourse, beside the raised court.
  stageShutters(kit, 'west-concourse-shutters', 6, 24.5, -35);
  // The awning over the tables at the market's north-east corner, the event tent on the town square, and a rain tree
  // by Tampines Mall's door that comes down across the square.
  stageCanopy(kit, 'market-awning', -53, -66, 12, 6);
  yield;
  stageCanopy(kit, 'square-tent', 111, 79.6, 12, 6);
  stageTree(kit, 'square-tree', 128, 68.6, -Math.PI / 2, 12);
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arenas' starts and patrols and whatever is there already.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('tampines', [TAMPINES_SPAWN, ...TAMPINES_STAMPS, ...arenaPoints('tampines')]);
  yield;
  const fits = (x: number, z: number, r: number) => clearOfPassages('tampines', x, z, r) && Math.abs(x) < 252 && Math.abs(z) < 208 && !insideTampinesLake(x, z) && !keepClear.some(k => within(k, x, z, 1))
    && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const species = ['rain-tree', 'yellow-rain-tree', 'tembusu'] as const;
  streetGround.trees.forEach((t, i) => {
    if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && treeSpots.every(([x, z]) => Math.hypot(x - t.x, z - t.z) > 7)) shade(t.x, t.z, 8 + t.species, species[t.species], true);
  });
  yield;
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5)) { cylinder(b.x, .45, b.z, .1, .9, dark); solid(b.x, b.z, .25, .25); }
  const world = withVerticalPlaces(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = -4 + ((time * 1.2 + index * 5) % 22); person.rotation.y = Math.PI; }
        else { person.position.x = 50 + ((time * 1.3 + index * 25) % 80); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [
  {
    "id": "hub-court",
    "name": "Our Tampines Hub court and community concourses",
    "note": "Authored connected playable interior in the existing compressed landmark footprint; not a surveyed interior or newly reference-verified layout.",
    "floors": [
      {
        "id": "community-west",
        "x": 18.5,
        "z": -40,
        "y": 4.8,
        "width": 15.0,
        "depth": 80,
        "color": "#c8bdaa"
      },
      {
        "id": "community-east",
        "x": 91.5,
        "z": -40,
        "y": 4.8,
        "width": 15.0,
        "depth": 80,
        "color": "#c8bdaa"
      },
      {
        "id": "community-north",
        "x": 55,
        "z": -72.0,
        "y": 4.8,
        "width": 58,
        "depth": 16.0,
        "color": "#c8bdaa"
      },
      {
        "id": "community-south",
        "x": 55,
        "z": -8.0,
        "y": 4.8,
        "width": 58,
        "depth": 16.0,
        "color": "#c8bdaa"
      },
      {
        "id": "sports-west",
        "x": 18.5,
        "z": -40,
        "y": 9.6,
        "width": 15.0,
        "depth": 80,
        "color": "#c8bdaa"
      },
      {
        "id": "sports-east",
        "x": 91.5,
        "z": -40,
        "y": 9.6,
        "width": 15.0,
        "depth": 80,
        "color": "#c8bdaa"
      },
      {
        "id": "sports-north",
        "x": 55,
        "z": -72.0,
        "y": 9.6,
        "width": 58,
        "depth": 16.0,
        "color": "#c8bdaa"
      },
      {
        "id": "sports-south",
        "x": 55,
        "z": -8.0,
        "y": 9.6,
        "width": 58,
        "depth": 16.0,
        "color": "#c8bdaa"
      }
    ],
    "connections": [
      {
        "id": "west-court-stair",
        "from": {
          "x": 44,
          "z": -40,
          "y": 0.7
        },
        "to": {
          "x": 26,
          "z": -40,
          "y": 4.8
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "east-court-stair",
        "from": {
          "x": 66,
          "z": -40,
          "y": 0.7
        },
        "to": {
          "x": 84,
          "z": -40,
          "y": 4.8
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "west-upper-stair",
        "from": {
          "x": 31,
          "z": -64,
          "y": 4.8
        },
        "to": {
          "x": 31,
          "z": -16,
          "y": 9.6
        },
        "width": 4,
        "stairs": true
      },
      {
        "id": "east-upper-stair",
        "from": {
          "x": 79,
          "z": -16,
          "y": 4.8
        },
        "to": {
          "x": 79,
          "z": -64,
          "y": 9.6
        },
        "width": 4,
        "stairs": true
      }
    ],
    "fixtures": [
      {
        "x": 18,
        "z": -70,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -40,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -10,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -70,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -40,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -10,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -70,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -40,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -10,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -70,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -40,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -10,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      }
    ]
  }
]);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); disposeGround(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
