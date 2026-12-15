import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LITTLE_INDIA_STAMPS } from '../data/region-stamps';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageSubstation } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import type { PlantSpecies } from './plant-species';
import { LITTLE_INDIA_ARCADE, LITTLE_INDIA_AREAS, LITTLE_INDIA_CHURCH, LITTLE_INDIA_HERITAGE, LITTLE_INDIA_MOSQUE, LITTLE_INDIA_MUSTAFA, LITTLE_INDIA_ROWS, LITTLE_INDIA_STREETS, LITTLE_INDIA_TEMPLE, LITTLE_INDIA_VILLA, littleIndiaStreet, type LittleIndiaRow } from './little-india-layout';

export { LITTLE_INDIA_MAP_ROADS } from './little-india-layout';
/** On Serangoon Road between Tekka and the arcade, looking north up the road. */
export const LITTLE_INDIA_SPAWN = { x: -101, z: 70, yaw: 0 };
export const LITTLE_INDIA_BOUNDS = { minX: -245, maxX: 245, minZ: -205, maxZ: 205 };

/**
 * An authored, compressed Little India, built to the `serangoon` plan (docs/LITTLE-INDIA.md): Serangoon Road runs on
 * the slant from Tekka in the south-west to Mustafa in the north-east, with Buffalo Road, Kerbau Road, the temple and
 * Race Course Road on its west side and the arcade, Campbell Lane, the heritage centre, Dunlop Street and Kampong
 * Kapor on its east. Researched landmark selection, schematic geometry drawn from general knowledge. No accepted
 * photo claims. Temple and mosque ornament is abstract, not a reproduction of specific religious figures.
 */
export function buildLittleIndiaScene() {
  const k = createSceneKit({ look: 'heritage', background: '#dae2dc', fogNear: 300, fogFar: 950, shadow: { extent: 260, far: 680 } });
  const { scene, box, cylinder, solid, mat, sign, blob, geo } = k;
  const paving = mat('#d8cbb3'), white = mat('#efe5cd'), dark = mat('#34434b'), cream = mat('#f0e5ce'), plaster = mat('#e4d8c0');
  const saffron = mat('#d99c3c'), terra = mat('#ab6448'), tileDark = mat('#8d4b38'), teal = mat('#579897'), glass = mat('#729ba5', .25, .2);
  const wood = mat('#7c6048'), stone = mat('#b9b5aa'), gold = mat('#c9992f', .42, .55), marigold = mat('#e8962a'), jasmine = mat('#f3efe0'), magenta = mat('#b8407c');
  const colours = ['#d789a3', '#70b7b4', '#dcb85b', '#9e8bbd', '#d47c5c', '#8fb573', '#e3a04f', '#7fa3cf'];
  const painted = colours.map(c => mat(c));
  const shutters = ['#416c69', '#8a3d4e', '#3d5a8a', '#6b5a2e'].map(c => mat(c));
  const awnings = ['#b8407c', '#d99c3c', '#3f8f8a', '#c8543f'].map(c => mat(c));
  /** Every row's shopfront is a run of shop windows after dark (world-night-lights SHOP_LAYOUTS). */
  const shopfront = mat('#39464a'); shopfront.userData.nightShopWindow = ['textiles', 'garlands', 'spices', 'jeweller'];

  // Ground. One paved base, then every patch and street of the layout laid flat on it: planting, squares, pavements,
  // then the carriageways and lanes. Nothing here collides.
  box(0, -.6, 0, 570, 1, 480, paving);
  // Flat layers a few centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const lawn = layer('#91a477', 1), square = layer('#cdbfa4', 2), pavement = layer('#c9c0ae', 3), lane = layer('#b3a691', 4), tarmac = layer('#5c6060', 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  // Flat patches are gathered by material and added as one piece each, so the district's draws do not grow with the
  // number of streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number) {
    const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0);
    // Planting stays one mesh a patch: ground cover grows grass by reading each green mesh's own extent.
    if (material === lawn) { const mesh = new THREE.Mesh(geo(part), material); mesh.receiveShadow = true; scene.add(mesh); }
    else pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  function joinPieces() {
    for (const [material, parts] of pieces) {
      const mesh = new THREE.Mesh(geo(mergeGeometries(parts, false)!), material);
      // Draped paving: ground cover keeps grass off exactly where it lies and leaves its height alone. Without the
      // mark a merged piece's bounding box would stop grass across the whole district.
      mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
    }
    pieces.clear();
  }
  // Paving sits just above the base, which ground cover settles a little below zero; lawns are lifted to zero by it.
  for (const area of LITTLE_INDIA_AREAS) flat(planOutline(area), area.kind === 'planting' ? lawn : square, area.kind === 'planting' ? -.07 : .004);
  for (const street of LITTLE_INDIA_STREETS) if (streetPavement(street)) flat(planRibbon(planPath(street), street.width + streetPavement(street) * 2), pavement, .008);
  for (const street of LITTLE_INDIA_STREETS) flat(planRibbon(planPath(street), street.width), street.kind === 'road' ? tarmac : lane, street.kind === 'road' ? .02 : .012);
  // A broken centre line down each road wide enough for two lanes.
  for (const street of LITTLE_INDIA_STREETS) if (street.kind === 'road' && street.width >= 8) {
    const line = planPath(street); let carry = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      for (let d = carry; d < length; d += 9) { const dash = box(ax + (bx - ax) * d / length, .07, az + (bz - az) * d / length, 3.4, .03, .16, white); dash.rotation.y = yaw; }
      carry = (carry - length) % 9; if (carry < 0) carry += 9;
    }
  }

  /** A local frame: +x along the frontage, +z out of the front, turned by `yaw`. Boxes placed through it are still
   * top-level meshes, so `finish` batches them with every other box. */
  function frame(ox: number, oz: number, yaw: number) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const at = (px: number, pz: number) => [ox + px * cos + pz * sin, oz - px * sin + pz * cos] as const;
    return {
      at, yaw,
      b(px: number, y: number, pz: number, w: number, h: number, d: number, material: THREE.Material, shadow = false, tilt = 0) {
        const [x, z] = at(px, pz), mesh = box(x, y, z, w, h, d, material, scene, shadow);
        mesh.rotation.order = 'YXZ'; mesh.rotation.y = yaw; mesh.rotation.x = tilt; return mesh;
      },
      c(px: number, y: number, pz: number, r: number, h: number, material: THREE.Material) { const [x, z] = at(px, pz); return cylinder(x, y, z, r, h, material); },
      s(px: number, pz: number, w: number, d: number, maxY?: number) {
        const footprint = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([dx, dz]) => { const [x, z] = at(px + dx, pz + dz); return { x, z }; });
        k.obstacles.push({ minX: Math.min(...footprint.map(q => q.x)), maxX: Math.max(...footprint.map(q => q.x)), minZ: Math.min(...footprint.map(q => q.z)), maxZ: Math.max(...footprint.map(q => q.z)), footprint, ...(maxY === undefined ? {} : { minY: 0, maxY }) });
      },
    };
  }
  /** The frame whose front runs from `a` to `b`: the front faces the right of travel on the map. */
  const along = (a: PlanPoint, b: PlanPoint) => ({ ...frame(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), length: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. */
  const shade = (species: PlantSpecies, x: number, z: number, height: number) => { k.plant(species, x, z, height); solid(x, z, .9, .9); };

  // Trades a visitor expects on these streets, on a board over the five-foot way.
  const TRADES: readonly (readonly [string, string])[] = [['SRI GARLANDS', '#8a3d4e'], ['SAREE PALACE', '#7a2f6a'], ['SPICE MART', '#8a5a1f'], ['GOLD JEWELLERS', '#7a1f1a'], ['BANANA LEAF', '#2f5a3c'], ['TEXTILES', '#2b4f6e'], ['SWEETS & SAVOURIES', '#a5532a'], ['PROVISIONS', '#3a4a55'], ['HENNA & THREADING', '#6b2f5a'], ['MONEY CHANGER', '#2f4a3c'], ['TAILOR', '#4a3a6e'], ['FLOWERS', '#9c4a2f']];
  const boards = new Map<number, THREE.Mesh>();
  /** Boards of one trade share a panel, so a district of names costs a dozen textures. */
  function board(index: number, x: number, z: number, yaw: number) {
    const key = ((index % TRADES.length) + TRADES.length) % TRADES.length, [text, color] = TRADES[key], first = boards.get(key);
    const panel = first ? first.clone() : sign(text, x, 4.95, z, 5, .8, color, '#f6dd9a');
    if (first) scene.add(panel); else boards.set(key, panel);
    panel.position.set(x, 4.95, z); panel.rotation.y = yaw;
  }

  /**
   * A row of two-storey shophouses along a frontage that may bend. Each house is a painted front between party walls
   * under a tiled roof; the ground floor is set back behind piers, so the front of the row is a covered five-foot
   * way. Where two stretches meet, a wedge closes the gap behind the corner. A stretch may have a plain rear block.
   */
  function terrace(row: LittleIndiaRow) {
    const depth = row.depth; let house = Math.abs(Math.round(row.points[0][0] / 7 + row.points[0][1] / 5));
    for (let i = 1; i < row.points.length; i++) {
      const f = along(row.points[i - 1], row.points[i]), count = Math.max(1, Math.round(f.length / 7)), width = f.length / count, back = row.backs[i - 1] ?? 0;
      f.s(f.length / 2, -depth / 2, f.length, depth);
      // The rear block runs into the houses, so no two faces meet flush.
      // Heights step a few centimetres from piece to piece so that where two overlap at a bend no two faces of
      // different paint lie in one plane (surface-ownership would cut each into a draw of its own).
      if (back) { f.b(f.length / 2, 4.2, -depth - back / 2 + .3, f.length - .8, 8.4 + (i % 4) * .12, back + .6, plaster, true); f.s(f.length / 2, -depth - back / 2, f.length - .8, back); }
      // The back of the stretch, on the lane: a door and a window to a house, an air-conditioner here and there.
      const rear = -depth - back - .04;
      for (let u = 2.2, n = 0; u < f.length - 2; u += 4.6, n++) {
        f.b(u, 1.1, rear, 1.1, 2.2, .2, shutters[(house + n) % shutters.length]); f.b(u + 1.9, 5.9, rear, 1.3, 1.5, .2, dark);
        if (n % 2) f.b(u + 1.9, 4.5, rear - .25, .9, .6, .5, stone);
      }
      // Where the row stops at a side street, its end wall has two shuttered windows and a painted dado.
      for (const [end, out] of [[0, -1], [f.length, 1]] as const) if (end ? i === row.points.length - 1 : i === 1) {
        for (const v of [-depth * .3, -depth * .7]) f.b(end + out * .32, 7.4, v, .2, 2.6, 1.5, shutters[(house + (v < -depth / 2 ? 1 : 0)) % shutters.length]);
        f.b(end + out * .3, 1.3, -depth / 2, .14, 2.6, depth - 1.4, painted[(house + (end ? 3 : 0)) % painted.length]);
      }
      // One slab over the five-foot way and one floor under it for the whole stretch. The floor is a deep box sunk
      // into the ground: a thin slab would be taken for a ground overlay and cut against its neighbours.
      f.b(f.length / 2, 4.3, 1.95, f.length, .45, 4.3, cream, true);
      f.b(f.length / 2, -.63, 2, f.length, 1.3, 4.1, stone);
      f.b(f.length / 2, 11.95, -depth / 2, f.length - .5, .14, 1.1, tileDark);
      for (let n = 0; n <= count; n++) {
        // Party walls stand proud of the fronts and above the eaves; a pier carries the floor over the walk.
        f.b(n * width, 5.5, -depth / 2 + .2, .5, 11.4, depth + .5, cream, true);
        if (n || i === 1) { f.b(n * width, 2.05, 3.7, .5, 4.1, .5, cream); f.s(n * width, 3.7, .6, .6); }
      }
      for (let n = 0; n < count; n++, house++) {
        const x = (n + .5) * width, body = painted[house % painted.length];
        f.b(x, 5.05, -depth / 2, width - .3, 10.7 + (house % 5) * .14, depth - .1, body, true);
        for (const side of [-1, 1]) f.b(x, 11, -depth / 2 + side * depth * .28, width - .2, .4, depth * .63, terra, true, side * .2);
        f.b(x, 1.75, .14, width - 1.6, 3.3, .24, shopfront);
        for (const dx of [-width * .22, width * .22]) f.b(x + dx, 7.4, .1, width * .26, 3, .22, shutters[(house + (dx > 0 ? 1 : 0)) % shutters.length]);
        f.b(x, 9.3, .28, width - 1, .26, .46, cream); f.b(x, 5.5, .26, width - 1, .22, .4, cream);
        const [bx, bz] = f.at(x, 4.16); board(house, bx, bz, f.yaw);
        // A canvas awning out over the pavement on some fronts, and strings of marigold on others.
        if (house % 3 === 0) f.b(x, 3.55, 5.1, width - 1.2, .12, 2.3, awnings[house % awnings.length], true, .3);
        else if (house % 3 === 1) for (const dx of [-1.2, 0, 1.2]) f.b(x + dx, 3.5, 3.95, .22, 1 + (dx ? 0 : .3), .22, dx ? marigold : jasmine);
      }
      if (i < row.points.length - 1) {
        // The wedge behind the corner, from this stretch's back to the next one's.
        const next = along(row.points[i], row.points[i + 1]), [px, pz] = row.points[i], a = f.at(f.length, -depth), b = next.at(0, -depth), gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const turn = Math.atan2(Math.sin(next.yaw - f.yaw), Math.cos(next.yaw - f.yaw));
        if (gap > .6 && Math.hypot((a[0] + b[0]) / 2 - px, (a[1] + b[1]) / 2 - pz) > depth * .9) { const g = frame(px, pz, f.yaw + turn / 2); g.b(0, 5.5, -depth / 2 - .1, gap + .8, 11.2, depth - .4, cream, true); g.s(0, -depth / 2, gap + .6, depth - .4); }
      }
    }
  }

  /** One street stall under a striped awning, its counter towards the front of the frame. */
  function stall(x: number, z: number, yaw: number, index: number, goods: readonly THREE.Material[] = [marigold, jasmine, magenta]) {
    const f = frame(x, z, yaw), i = ((index % 64) + 64) % 64, cloth = awnings[i % awnings.length];
    f.b(0, 1.05, 0, 4.6, 2.7, 2.2, painted[i % painted.length]); f.s(0, 0, 4.8, 2.4);
    f.b(0, 2.5, 1.3, 5, .28, .7, wood);
    for (const dx of [-1.5, 0, 1.5]) f.b(dx, 2.75, .8, 1.1, .6, .8, goods[(i + Math.round(dx) + 3) % goods.length]);
    f.b(0, 3.7, 1.5, 5.2, .16, 3.2, cloth, true, .32);
    for (const dx of [-2.4, 2.4]) f.c(dx, 1.7, 2.9, .07, 3.4, dark);
    // Garlands hang in a row from the awning's edge.
    for (const dx of [-1.8, -.6, .6, 1.8]) f.b(dx, 2.75, 2.85, .2, .9, .2, goods[(i + Math.round(dx * 2) + 6) % goods.length]);
  }

  // Tekka Centre stands where it did: an open aisle beneath a pitched market roof, with a public gallery on its
  // south edge served by two stairs. A forecourt of garland stalls opens it onto Serangoon Road.
  for (const side of [-1, 1]) {
    const roof = box(-170 + side * 18, 12, 96, 39, .5, 78, saffron, scene, true); roof.rotation.z = -side * .16;
    for (const z of [62, 130]) { box(-170 + side * 34, 4.6, z, .7, 9.2, .7, white); solid(-170 + side * 34, z, .8, .8); }
    for (const z of [72, 88, 104, 120]) {
      box(-170 + side * 22, 1.1, z, 8, 2.2, 12, white); solid(-170 + side * 22, z, 8, 12);
      box(-170 + side * 21, 3.2, z, 11, .35, 13, painted[(z / 8) % 5 | 0]);
      for (const dz of [-3, 0, 3]) blob(-170 + side * 22, 2.4, z + dz, 1.2, .35, 1, painted[(z / 4) % 5 | 0]);
    }
  }
  sign('TEKKA CENTRE', -170, 9, 136, 42, 2.3, '#bd862f');
  sign('TEKKA CENTRE', -131.6, 7, 96, 30, 2, '#bd862f').rotation.y = Math.PI / 2;

  // The painted villa on Kerbau Road. The covered front veranda and its colonnade are outside the closed footprint.
  {
    const { x: vx, z: vz } = LITTLE_INDIA_VILLA;
    box(vx, 5, vz, 36, 10, 24, painted[0], scene, true); solid(vx, vz, 36, 24);
    solid(vx, vz + 12.45, 36, .9); // the painted front, its doors and windows
    for (let i = 0; i < 6; i++) {
      const x = vx - 15 + i * 6;
      box(x, 5, vz + 12.3, 5.6, 10, .5, painted[i % 5]);
      box(x, 6.8, vz + 12.7, 3, 3.4, .35, dark);
      box(x, 1.5, vz + 12.7, 3, 3, .35, white);
    }
    for (const dx of [-18, 0, 18]) { cylinder(vx + dx, 2, vz + 18, .32, 4, teal); solid(vx + dx, vz + 18, .7, .7); }
    box(vx, 4.2, vz + 16, 40, .45, 10, saffron);
    box(vx, 10.5, vz, 39, .8, 27, terra);
    box(vx, 11.8, vz, 18, 1.6, 20, teal);
  }

  // Sri Veeramakaliamman-inspired temple: a walled court entered under a tiered gate tower on Serangoon Road, with a
  // door in each side wall and a back door to the lane behind. The shrine stands at the back of the court under
  // its own small tower, and a hall on pillars stands between it and the gate.
  {
    const t = LITTLE_INDIA_TEMPLE, gz = t.gateZ, wallH = 4.2;
    const wall = (x: number, z: number, w: number, d: number, h = wallH) => { box(x, h / 2, z, w, h, d, white); solid(x, z, w, d); };
    // Cross walls stand a little lower and run into the long ones, so no two faces meet flush.
    for (const z of [t.minZ, t.maxZ]) { wall((t.minX - 72) / 2, z, -72 - t.minX + .5, 1); wall((-64 + t.maxX) / 2, z, t.maxX + 64 + .5, 1); }
    wall(t.minX, (t.minZ + gz - 3) / 2, 1, gz - 3 - t.minZ, 4); wall(t.minX, (gz + 3 + t.maxZ) / 2, 1, t.maxZ - gz - 3, 4);
    wall(t.maxX, (t.minZ + gz - 6.6) / 2, 1, gz - 6.6 - t.minZ, 4); wall(t.maxX, (gz + 6.6 + t.maxZ) / 2, 1, t.maxZ - gz - 6.6, 4);
    // The gate tower: two piers and a lintel over the passage, then seven painted tiers.
    for (const dz of [-5.1, 5.1]) { box(t.maxX, 3.2, gz + dz, 9, 6.4, 3.2, painted[1], scene, true); solid(t.maxX, gz + dz, 9, 3.2); }
    box(t.maxX, 6.1, gz, 8.8, 2.2, 13, white, scene, true);
    for (let tier = 0; tier < 7; tier++) {
      const span = 15 - tier * 1.5, y = 8.3 + tier * 2.4;
      box(t.maxX, y, gz, 9 - tier * .65, 2.2, span, painted[tier % 5], scene, true);
      box(t.maxX, y + 1.1, gz, 10 - tier * .65, .35, span + 1, white);
      for (let dz = -span / 2 + 1.4; dz < span / 2; dz += 2.8) blob(t.maxX + 4.7 - tier * .3, y + .4, gz + dz, .55, .9, .65, painted[(tier + 2) % 5]);
    }
    for (const dz of [-2, 0, 2]) cylinder(t.maxX, 25.4, gz + dz, .45, 2, saffron);
    // The shrine, with its door facing the gate.
    box(-76, 3.5, gz, 26, 7, 22, white, scene, true); solid(-76, gz, 26, 22);
    box(-76, 7.3, gz, 28, .6, 24, terra);
    for (let tier = 0; tier < 4; tier++) { box(-78, 8.6 + tier * 1.9, gz, 9 - tier * 1.8, 1.8, 9 - tier * 1.8, painted[(tier + 1) % 5], scene, true); box(-78, 9.6 + tier * 1.9, gz, 9.8 - tier * 1.8, .3, 9.8 - tier * 1.8, white); }
    blob(-78, 16.6, gz, 1.2, 1.3, 1.2, gold);
    box(-62.8, 2.4, gz, .4, 4.6, 3.6, gold); box(-62.7, 2.17, gz, .3, 4.1, 2.8, terra);
    // The hall on pillars, open on every side, and the flagstaff in the gate's mouth.
    box(-52, 4.45, gz, 14, .5, 16, terra, scene, true); box(-52, 4.8, gz, 12.4, .3, 14.4, tileDark);
    for (const x of [-58, -46]) for (const dz of [-7, 7]) { cylinder(x, 2.15, gz + dz, .42, 4.3, painted[3]); solid(x, gz + dz, .9, .9); }
    box(-41.5, .6, gz, 1.6, 1.2, 1.6, stone); solid(-41.5, gz, 1.6, 1.6); cylinder(-41.5, 5.4, gz, .2, 8.6, gold);
    // Two small shrines in the west corners and a lamp tower by the south door.
    for (const z of [t.minZ + 6, t.maxZ - 6]) { box(-90, 1.5, z, 3.6, 3, 3.6, white); solid(-90, z, 3.6, 3.6); box(-90, 3.2, z, 4, .5, 4, painted[4]); blob(-90, 3.9, z, .9, .8, .9, gold); }
    box(-56, 1.4, t.maxZ - 5, 1.4, 2.8, 1.4, stone); solid(-56, t.maxZ - 5, 1.4, 1.4); blob(-56, 3.1, t.maxZ - 5, .5, .5, .5, gold);
    for (let x = t.minX + 4; x < t.maxX; x += 7) if (Math.abs(x + 68) > 5) blob(x, wallH + .5, t.minZ, .8, .6, .5, white);
    sign('SRI VEERAMAKALIAMMAN TEMPLE', t.maxX + 4.7, 6.1, gz, 12, 1.2, '#83705a').rotation.y = Math.PI / 2;
  }

  // The Indian Heritage Centre closes the east end of Campbell Lane: a pale block behind a faceted glass front.
  {
    const h = LITTLE_INDIA_HERITAGE, cx = (h.minX + h.maxX) / 2, cz = (h.minZ + h.maxZ) / 2, deep = h.maxZ - h.minZ;
    box(cx, h.height / 2, cz, h.maxX - h.minX, h.height, deep, white, scene, true); solid(cx, cz, h.maxX - h.minX, deep);
    for (let i = 0; i < 6; i++) { const panel = box(h.minX - .3, 11, h.minZ + 3.2 + i * 6.3, .45, i % 2 ? 16.6 : 17, 6.5, i % 2 ? glass : teal); panel.rotation.y = i % 2 ? .16 : -.16; }
    for (const y of [4, 10, 16]) box(h.minX - .7, y, cz, .5, .5, deep, white);
    sign('INDIAN HERITAGE CENTRE', h.minX - 1.05, 4.2, cz, 30, 1.8, '#3e7377').rotation.y = -Math.PI / 2;
  }

  // The arcade: two rows of shops back to back across a passage, cut through the middle by a cross passage.
  {
    const a = LITTLE_INDIA_ARCADE, gap = [a.crossX - a.crossWidth / 2, a.crossX + a.crossWidth / 2] as const;
    terrace({ id: 'arcade-ne', depth: a.rowDepth, points: [[a.maxX, a.minZ], [gap[1], a.minZ]], backs: [0] });
    terrace({ id: 'arcade-nw', depth: a.rowDepth, points: [[gap[0], a.minZ], [a.minX, a.minZ]], backs: [0] });
    terrace({ id: 'arcade-sw', depth: a.rowDepth, points: [[a.minX, a.maxZ], [gap[0], a.maxZ]], backs: [0] });
    terrace({ id: 'arcade-se', depth: a.rowDepth, points: [[gap[1], a.maxZ], [a.maxX, a.maxZ]], backs: [0] });
  }

  for (const row of LITTLE_INDIA_ROWS) terrace(row);

  furnish();

  const car = k.car(saffron, glass, white, dark), stamps = k.stampRings(LITTLE_INDIA_STAMPS, mat('#efa247'));
  scene.userData.referenceFeatures = [];
  scene.userData.districtFeatures = ['tekka-open-market', 'walkable-market-gallery', 'bent-serangoon-road', 'shophouse-five-foot-ways', 'party-wall-rows', 'back-lanes', 'campbell-pedestrian-lane', 'faceted-heritage-centre', 'colourful-villa', 'tiered-temple-gateway', 'walled-temple-court', 'roofed-arcade-passage', 'mosque-court', 'department-store-blocks', 'park-field', 'street-arches', 'garland-stalls'];
  joinPieces();
  return withVerticalPlaces(k.finish({ car, stamps, animate() {} }), [{
    id: 'tekka-public-gallery', name: 'Tekka-inspired market gallery', note: 'Authored market-edge gallery, not a surveyed market circulation plan.',
    floors: [{ id: 'gallery', x: -170, z: 138, y: 4.8, width: 82, depth: 8 }],
    connections: [-207, -133].map((x, i) => ({ id: `stairs-${i}`, from: { x, z: 108, y: 0 }, to: { x, z: 134, y: 4.8 }, width: 4, stairs: true })),
    fixtures: [{ x: -170, z: 139, y: 5.4, width: 6, height: 1.2, depth: 1.4, color: '#a9b882' }],
  }]);

  /** What stands on the ground of each place: the new landmarks, the stalls, the arches and the planting. */
  function furnish() {
    /** Points along a street's centre line every `step` metres, each with the way the street runs there. */
    const stationsOf = (id: string, step: number) => {
      const line = planPath(littleIndiaStreet(id)), out: { x: number; z: number; dx: number; dz: number }[] = []; let walked = 0, next = 0;
      for (let i = 1; i < line.length; i++) {
        const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
        while (next <= walked + length) { const t = (next - walked) / length; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / length, dz: (bz - az) / length }); next += step; }
        walked += length;
      }
      return out;
    };
    /** The yaw of a frame whose front faces the direction (fx, fz). */
    const facing = (fx: number, fz: number) => Math.atan2(fx, fz);
    const produce = [mat('#6f9a4a'), marigold, mat('#b8452f')];

    // Tekka's forecourt on Serangoon Road: a line of garland sellers either side of the way in, and a row of
    // vegetable stalls along Buffalo Road.
    [66, 73, 80, 87, 105, 112, 119, 126].forEach((z, i) => stall(-128.6, z, Math.PI / 2, i));
    [-198, -186, -160, -148, -140].forEach((x, i) => stall(x, 53.4, Math.PI, i + 3, produce));

    // Campbell Lane: flower stalls down its north side, bunting overhead, and more stalls where it opens in front of
    // the heritage centre. The middle of the lane stays clear.
    stationsOf('campbell', 8).forEach((p, i) => {
      // Most stand on the north side; two stand across the lane, so it is walked as a weave and not seen down. The
      // stretch opposite the arcade's cross passage is left open.
      if ([2, 3, 5, 8, 10, 11].includes(i)) stall(p.x + p.dz * 3.7, p.z - p.dx * 3.7, facing(-p.dz, p.dx), i);
      if (i === 4 || i === 9) stall(p.x - p.dz * 2.3, p.z + p.dx * 2.3, facing(p.dz, -p.dx), i);
      if (i % 2) { const f = frame(p.x, p.z, Math.atan2(-p.dz, p.dx) + Math.PI / 2); f.b(-.3, 7.6, 0, 18.4, .08, .08, dark); for (const u of [-6, -3, 0, 3, 6]) f.b(u, 7.15, 0, .5, .8, .06, awnings[(i + u + 12) % awnings.length]); }
    });
    stall(8, 44, Math.PI / 2, 5); stall(8, 66, Math.PI / 2, 6);

    // Kerbau Road: two stalls on the walk beside the villa, and benches in its square.
    stall(-122, -10.5, 0, 9); stall(-176, -9.5, 0, 10);
    for (const x of [-126, -174]) { box(x, .45, -24, .8, .9, 5, stone); k.obstacles.push({ minX: x - .4, maxX: x + .4, minZ: -26.5, maxZ: -21.5, minY: 0, maxY: .9 }); }

    // Garland sellers along the temple's wall on Serangoon Road, and the old tree in the corner of its forecourt.
    const t = LITTLE_INDIA_TEMPLE;
    [t.maxZ - 5, t.minZ + 12, t.minZ + 5].forEach((z, i) => stall(t.maxX + 2.3, z, Math.PI / 2, i + 1));
    shade('rain-tree', -12, -149, 13);
    // The chariot house at the forecourt's north end: a tall shed with a painted door, where the festival chariot is kept.
    box(-24, 3.2, -143, 6, 6.4, 9, white, scene, true); solid(-24, -143, 6, 9); box(-24, 6.7, -143, 7, .6, 10, terra); box(-20.9, 2.6, -143, .3, 5, 5, painted[3]);
    // Levolution (docs/LEVOLUTION.md): the garland sellers' shelter at the forecourt's south end comes down.
    stageCanopy(k, 'garland-shelter', -22, -106, 6, 10);
    for (const z of [-109, -103]) { box(-22, .55, z, 3.4, 1.1, 1.6, wood); box(-22, 1.3, z, 3, .4, 1.2, z < -105 ? marigold : jasmine); k.obstacles.push({ minX: -23.7, maxX: -20.3, minZ: z - .8, maxZ: z + .8, minY: 0, maxY: 1.5 }); }
    // The lane behind the temple: stacks of crates and a bin store either side of the back door.
    for (const [x, z, h] of [[-106.5, -139, 2.6], [-99.2, -143, 1.2], [-107, -109, 2.6], [-99.2, -106, 1.2]] as const) { box(x, h / 2, z, 2.6, h, 3.4, h > 2 ? stone : wood); k.obstacles.push({ minX: x - 1.3, maxX: x + 1.3, minZ: z - 1.7, maxZ: z + 1.7, ...(h > 2 ? {} : { minY: 0, maxY: h }) }); }
    // Tekka's south apron: a taxi shelter that comes down (Levolution), and two lorries unloading on Serangoon Road.
    stageCanopy(k, 'tekka-shelter', -150, 150, 12, 6);
    const truck = (x: number, z: number, yaw: number, n: number) => {
      const f = frame(x, z, yaw);
      f.b(-.6, 2.15, 0, 5.4, 2.7, 2.4, painted[n % painted.length], true); f.b(3.1, 1.55, 0, 1.8, 2.3, 2.3, white, true); f.b(.2, .7, 0, 7.4, .5, 2.2, dark);
      for (const u of [-2.2, 2.6]) for (const v of [-1.15, 1.15]) f.b(u, .45, v, .9, .9, .3, dark);
      f.s(.2, 0, 7.6, 2.5);
    };
    // Each lorry is backed across half the road, one from each kerb, so a car still gets by and nobody sees the
    // length of the road between Tekka and the arcade.
    const lorry = (z: number, lane: number, n: number) => {
      const p = stationsOf('serangoon', 1).reduce((best, q) => Math.abs(q.z - z) < Math.abs(best.z - z) ? q : best);
      truck(p.x - p.dz * lane, p.z + p.dx * lane, Math.atan2(-p.dz, p.dx) + (lane > 0 ? -1 : 1) * Math.PI / 2, n);
    };
    lorry(110, -2.4, 2); lorry(82, 2.4, 5);
    truck(-186, 150, Math.PI / 2, 4); truck(-154, 150, -Math.PI / 2, 1);
    // Two lock-up shops under the gallery, so the ground beneath it is a room open to the hall and to the apron.
    for (const x of [-185, -155]) { box(x, 2.2, 138, 4, 4.4, 6.6, painted[Math.abs(x) % 5], scene, true); solid(x, 138, 4, 6.6); box(x + (x < -170 ? 2.1 : -2.1), 1.6, 138, .2, 2.6, 4, shopfront); }
    // Inside Tekka: a drinks kiosk closes the middle gap in each line of stalls, and two cooked-food islands stand in
    // the aisle, so the hall is crossed by its corners and not seen through from door to door.
    for (const x of [-192, -148]) { box(x, 1.5, 96, 7, 3, 3.6, painted[Math.abs(x) % 5], scene, true); solid(x, 96, 7, 3.6); box(x, 3.25, 96, 8.4, .3, 5, awnings[Math.abs(x) % 4]); }
    for (const [x, z] of [[-182, 104], [-158, 88]] as const) { box(x, 1.5, z, 5, 3, 3.4, painted[(Math.abs(x) + 2) % 5], scene, true); solid(x, z, 5, 3.4); box(x, 3.25, z, 6.2, .3, 4.6, awnings[Math.abs(x) % 4]); }
    for (const z of [80, 112]) { box(-170, 1.5, z, 10, 3, 5, white, scene, true); solid(-170, z, 10, 5); box(-170, 3.3, z, 11.6, .3, 6.6, awnings[z % 4]); for (const dx of [-3.2, 0, 3.2]) for (const side of [-1, 1]) box(-170 + dx, 2.2, z + side * 2.55, 2.6, 1, .2, dark); }

    // The arcade's passage: a glazed roof between the two rows, shop windows in their back walls, stalls along both
    // sides and low tables down the middle. The crossing in the middle stays clear.
    {
      const a = LITTLE_INDIA_ARCADE, north = a.minZ + a.rowDepth, south = a.maxZ - a.rowDepth, mid = (north + south) / 2;
      const roofGlass = mat('#9fc3c4', .3, .1); roofGlass.transparent = true; roofGlass.opacity = .55;
      box((a.minX + a.maxX) / 2, 9.1, mid, a.maxX - a.minX - 1, .2, south - north + 1, roofGlass);
      for (let x = a.minX + 3; x < a.maxX; x += 6) box(x, 8.85, mid, .3, .3, south - north + .6, dark);
      for (const [x0, x1] of [[a.minX, a.crossX - a.crossWidth / 2], [a.crossX + a.crossWidth / 2, a.maxX]] as const) {
        for (let x = x0 + 4.5; x < x1 - 2; x += 7) { box(x, 1.8, north + .1, 5.4, 3.3, .24, shopfront); box(x, 1.8, south - .1, 5.4, 3.3, .24, shopfront); box(x, 3.9, north + .5, 6, .5, .9, awnings[Math.abs(Math.round(x)) % 4]); box(x, 3.9, south - .5, 6, .5, .9, awnings[(Math.abs(Math.round(x)) + 2) % 4]); }
      }
      [-79, -71, -37, -29].forEach((x, i) => { stall(x, north + 1.4, 0, i + 2, [magenta, saffron, teal]); stall(x + 3.5, south - 1.4, Math.PI, i + 5, [magenta, saffron, teal]); });
      // Two kiosks stand in the middle of the passage, one each side of the crossing, so the passage is walked round
      // them and not seen down from end to end; a low table of bolts of cloth stands beyond each.
      for (const x of [-64, -42]) { box(x, 1.5, mid, 3.2, 3, 6, painted[Math.abs(x) % 5], scene, true); solid(x, mid, 3.2, 6); box(x, 3.2, mid, 4.4, .3, 7.4, awnings[Math.abs(x) % 4]); box(x, 2.2, mid + 3.1, 2.2, 1, .2, dark); box(x, 2.2, mid - 3.1, 2.2, 1, .2, dark); }
      for (const x of [-74, -32]) { box(x, .55, mid, 2, 1.1, 4.4, wood); box(x, 1.3, mid, 1.5, .4, 3.8, painted[Math.abs(x) % 5]); k.obstacles.push({ minX: x - 1, maxX: x + 1, minZ: mid - 2.2, maxZ: mid + 2.2, minY: 0, maxY: 1.5 }); }
      sign('LITTLE INDIA ARCADE', a.minX - .2, 7.4, mid, 18, 1.6, '#8a3d4e').rotation.y = -Math.PI / 2;
      sign('LITTLE INDIA ARCADE', a.maxX + .2, 7.4, mid, 18, 1.6, '#8a3d4e').rotation.y = Math.PI / 2;
      for (const x of [a.minX - .1, a.maxX + .1]) box(x, 7.4, mid, .3, 2.2, south - north + .4, cream);
      // Levolution (docs/LEVOLUTION.md): the substation in the passage's east mouth.
      stageSubstation(k, 'substation', a.maxX - 5, north + 1.3);
    }

    // Arches over Serangoon Road, as it is dressed for the festival of lights: two posts on the pavements and a
    // stepped head across the carriageway.
    [160, 22, -92].map(z => stationsOf('serangoon', 1).reduce((best, q) => Math.abs(q.z - z) < Math.abs(best.z - z) ? q : best)).forEach((p, n) => {
      const f = frame(p.x, p.z, Math.atan2(-p.dz, p.dx) + Math.PI / 2);
      for (const u of [-8, 8]) { f.b(u, 4.4, 0, .6, 8.8, .6, magenta, true); f.s(u, 0, .7, .7); }
      [[17.4, saffron], [13, magenta], [8.6, teal], [4.4, saffron]].forEach(([w, m], step) => f.b(0, 8.9 + step * .62, 0, w as number, .6, .5 - step * .04, m as THREE.Material, true));
      const [mx, mz] = f.at(0, 0); blob(mx, 11.9, mz, 1.1, 1.1, .4, gold).rotation.y = f.yaw;
      for (const u of [-6, -4, -2, 2, 4, 6]) f.b(u, 8.2, 0, .3, .7, .3, n % 2 ? jasmine : marigold);
    });

    // Mustafa: two blocks of a department store on Syed Alwi Road with a covered walk along the street, a passage
    // between them and a bridge over it.
    {
      const m = LITTLE_INDIA_MUSTAFA, store = mat('#d9d3c4'), band = mat('#2f4f7a'), fascia = mat('#3a6ea5');
      const storeGlass = mat('#5f7f8a', .28, .25); storeGlass.userData.nightShopWindow = ['textiles', 'jeweller', 'spices', 'garlands'];
      ([[m.minX, m.passage[0], 22], [m.passage[1], m.maxX, 26]] as const).forEach(([x0, x1, height], n) => {
        const cx = (x0 + x1) / 2, cz = (m.minZ + m.maxZ) / 2, w = x1 - x0, d = m.maxZ - m.minZ;
        box(cx, height / 2, cz, w, height, d, store, scene, true); solid(cx, cz, w, d);
        // The covered walk: a slab on columns, shop windows behind and a blue fascia above.
        box(cx, 4.7, m.maxZ + 2, w, .5, 4.4, stone, scene, true);
        for (let x = x0 + .6; x <= x1; x += (w - 1.2) / Math.round(w / 8)) { cylinder(x, 2.25, m.maxZ + 3.7, .4, 4.5, store); solid(x, m.maxZ + 3.7, .9, .9); }
        for (let x = x0 + 4.5; x < x1 - 2; x += 8) box(x, 1.95, m.maxZ + .12, 6.4, 3.5, .24, storeGlass);
        box(cx, 5.75, m.maxZ + 4.1, w - .6, 1.5, .5, fascia);
        for (let y = 9; y < height - 2; y += 4.2) { box(cx, y, m.maxZ + .1, w - 3, 1.6, .3, band); box(n ? x1 + .1 : x0 - .1, y, cz, .3, 1.6, d - 4, band); }
        box(cx, height + .5, cz, w - 6, 1, d - 6, stone);
      });
      const px = (m.passage[0] + m.passage[1]) / 2;
      box(px, 11.5, (m.minZ + m.maxZ) / 2, m.passage[1] - m.passage[0] + .6, 6, 12, glass, scene, true);
      sign('MUSTAFA CENTRE', (m.minX + m.passage[0]) / 2, 15.5, m.maxZ + .3, 40, 4, '#2f4f7a', '#f6dd9a');
      sign('OPEN 24 HOURS', (m.passage[1] + m.maxX) / 2, 5.75, m.maxZ + 4.4, 20, 1.1, '#3a6ea5');
      // Trolleys of cartons outside the doors, and the loading bay's crates in the passage.
      for (const [x, z] of [[62, -131.2], [96, -131.4], [128, -131.2], [160, -131.4]] as const) { box(x, .75, z, 2.2, 1.5, 1.4, wood); k.obstacles.push({ minX: x - 1.1, maxX: x + 1.1, minZ: z - .7, maxZ: z + .7, minY: 0, maxY: 1.5 }); }
      for (const z of [-150, -172, -190]) { box(px + (z === -172 ? 1.8 : -1.8), 1.1, z, 2.4, 2.2, 3, wood); solid(px + (z === -172 ? 1.8 : -1.8), z, 2.4, 3); }
    }

    // The mosque on Dunlop Street: a hall in a walled court, a gate between two small towers on the street and a
    // door to the back lane.
    {
      const q = LITTLE_INDIA_MOSQUE, yellow = mat('#e3c76a'), green = mat('#2f7d5a'), cx = (q.minX + q.maxX) / 2;
      const wall = (x: number, z: number, w: number, d: number, h = 3.2) => { box(x, h / 2, z, w, h, d, yellow); solid(x, z, w, d); };
      wall((q.minX + q.gateX - 4) / 2, q.maxZ, q.gateX - 4 - q.minX + .5, .8); wall((q.gateX + 4 + q.maxX) / 2, q.maxZ, q.maxX - q.gateX - 4 + .5, .8);
      wall((q.minX + q.gateX - 2.5) / 2, q.minZ, q.gateX - 2.5 - q.minX + .5, .8); wall((q.gateX + 2.5 + q.maxX) / 2, q.minZ, q.maxX - q.gateX - 2.5 + .5, .8);
      wall(q.minX, (q.minZ + q.maxZ) / 2, .8, q.maxZ - q.minZ, 3); wall(q.maxX, (q.minZ + q.maxZ) / 2, .8, q.maxZ - q.minZ, 3);
      for (const dx of [-4.9, 4.9]) {
        for (let tier = 0; tier < 4; tier++) { const w = 2.6 - tier * .4; box(q.gateX + dx, 1.7 + tier * 3.2, q.maxZ, w, 3.4, w, tier % 2 ? white : yellow, scene, true); box(q.gateX + dx, 3.3 + tier * 3.2, q.maxZ, w + .5, .3, w + .5, green); }
        blob(q.gateX + dx, 14.4, q.maxZ, .9, 1.1, .9, green); solid(q.gateX + dx, q.maxZ, 2.6, 2.6);
      }
      box(q.gateX, 5.6, q.maxZ, 8, 1.4, 1.2, yellow, scene, true); box(q.gateX, 6.5, q.maxZ, 8.6, .4, 1.6, green);
      // The prayer hall, with a veranda of columns along its front and a dome over the middle.
      box(cx + 1, 4, -16, 34, 8, 16, yellow, scene, true); solid(cx + 1, -16, 34, 16);
      box(cx + 1, 8.3, -16, 35.4, .6, 17.4, white); box(cx + 1, 8.9, -16, 32, .6, 14, green);
      blob(cx + 1, 10.6, -16, 4.2, 3.2, 4.2, green); cylinder(cx + 1, 14.4, -16, .12, 1.6, gold);
      for (const dx of [-16, 16]) for (const dz of [-7, 7]) { box(cx + 1 + dx, 10, -16 + dz, 1.4, 2.4, 1.4, white); blob(cx + 1 + dx, 11.7, -16 + dz, .8, .9, .8, green); }
      box(cx + 1, 4.4, -5.6, 34, .4, 5, white, scene, true);
      for (let x = cx - 15; x <= cx + 17; x += 6.4) { cylinder(x, 2.1, -3.6, .32, 4.2, white); solid(x, -3.6, .8, .8); box(x + 3.2, 3.5, -3.6, 3.6, .9, .3, green); }
      for (let x = cx - 12; x <= cx + 14; x += 6.4) box(x, 2.4, -7.9, 2.2, 3.6, .25, green);
      // A washing place in the court's west end.
      box(60, 3.2, -12, 6, .4, 8, green, scene, true); for (const dz of [-3.4, 3.4]) for (const dx of [-2.4, 2.4]) { cylinder(60 + dx, 1.5, -12 + dz, .2, 3, white); solid(60 + dx, -12 + dz, .5, .5); }
      box(60, .5, -12, 2.4, 1, 4.4, stone); k.obstacles.push({ minX: 58.8, maxX: 61.2, minZ: -14.2, maxZ: -9.8, minY: 0, maxY: 1 });
      sign('DUNLOP STREET MOSQUE', q.gateX, 5.6, q.maxZ + .7, 7.4, .9, '#2f7d5a');
    }

    // Kampong Kapor church at the top of the green: a hall under a steep roof, and a square tower at its west end.
    {
      const c = LITTLE_INDIA_CHURCH, cx = (c.minX + c.maxX) / 2 + 3, cz = (c.minZ + c.maxZ) / 2, pale = mat('#ece6d6'), slate = mat('#5d6f6b');
      box(cx, 4.5, cz, 28, 9, 16, pale, scene, true); solid(cx, cz, 28, 16);
      for (const side of [-1, 1]) { const roof = box(cx, 11.2, cz + side * 4.4, 29, .4, 10.6, slate, scene, true); roof.rotation.x = side * .62; }
      for (let x = cx - 10; x <= cx + 10; x += 5) for (const side of [-1, 1]) box(x, 4.6, cz + side * 8.05, 1.6, 5, .25, dark);
      box(c.minX + 3, 9, cz, 6.4, 18, 6.4, pale, scene, true); solid(c.minX + 3, cz, 6.4, 6.4);
      for (let tier = 0; tier < 3; tier++) box(c.minX + 3, 18.6 + tier * 1.5, cz, 5 - tier * 1.6, 1.6, 5 - tier * 1.6, slate, scene, true);
      box(c.minX + 3, 21.8, cz, .2, 2.4, .2, gold); box(c.minX + 3, 22.3, cz, 1.2, .2, .2, gold);
      box(c.minX - .35, 2, cz, .3, 4, 2.6, wood);
      sign('KAMPONG KAPOR CHURCH', cx, 2.6, c.minZ - 1.2, 16, 1.1, '#5d6f6b').rotation.y = Math.PI;
    }

    // Farrer Park field: a football pitch, a pavilion to shelter in, floodlights and rain trees round the edge.
    {
      // The pitch is mown shorter than the field round it: a patch of its own green on the same ground.
      const turf = layer('#86a268', 2), pitch = new THREE.Mesh(geo(new THREE.ShapeGeometry(shapeOf([[-236, -182], [-196, -182], [-196, -122], [-236, -122]])).rotateX(-Math.PI / 2).translate(0, -.06, 0)), turf);
      pitch.receiveShadow = true; scene.add(pitch);
      for (const z of [-181, -123]) { box(-216, 2.44, z, 7.4, .14, .14, white); for (const dx of [-3.7, 3.7]) { box(-216 + dx, 1.22, z, .14, 2.44, .14, white); solid(-216 + dx, z, .2, .2); } }
      box(-223, 3.4, -100, 19, .4, 11, terra, scene, true);
      for (const dx of [-8.6, 0, 8.6]) for (const dz of [-4.6, 4.6]) { box(-223 + dx, 1.6, -100 + dz, .4, 3.2, .4, white); solid(-223 + dx, -100 + dz, .5, .5); }
      box(-223, 1.5, -105, 17, 3, .4, white); solid(-223, -105, 17, .4);
      for (const dx of [-5, 5]) { box(-223 + dx, .45, -99, 6, .9, 1.2, wood); k.obstacles.push({ minX: -226 + dx, maxX: -220 + dx, minZ: -99.6, maxZ: -98.4, minY: 0, maxY: .9 }); }
      for (const [x, z] of [[-240, -186], [-240, -118], [-192, -118], [-190, -186]] as const) { cylinder(x, 7, z, .22, 14, dark); solid(x, z, .5, .5); box(x, 14.2, z, 2.4, 1, .4, white); }
      sign('FARRER PARK FIELD', -223, 2.2, -104.7, 12, 1, '#2f5a3c');
      for (const [x, z, h] of [[-216, -56, 12], [-236, -70, 11], [-198, -84, 12], [-178, -118, 11], [-164, -150, 12], [-152, -186, 11], [-240, -150, 12], [-226, -198, 11], [-184, -198, 12]] as const) shade('rain-tree', x, z, h);
    }

    // The green: trees round its edge, clear of the practice range in the middle. The verges: rain trees along the
    // canal and down the west edge, with a low wall where the canal's bank would be.
    for (const [x, z] of [[80, 58], [84, 80], [100, 114], [170, 54], [172, 86], [168, 116], [108, 52]] as const) shade('yellow-rain-tree', x, z, 9);
    for (const x of [-196, -150, -70, -30, 30, 80, 130, 214]) shade('rain-tree', x, 196, 12);
    for (const z of [60, 104, 146]) shade('rain-tree', -241, z, 11);
    box(0, .5, 203.6, 486, 1, .5, stone); solid(0, 203.6, 486, .5);
    for (const x of [-170, -50, 55, 105, 150]) { box(x, .45, 192, 5, .9, 1, wood); k.obstacles.push({ minX: x - 2.5, maxX: x + 2.5, minZ: 191.5, maxZ: 192.5, minY: 0, maxY: .9 }); }
    // A verge of grass under street trees where a pavement has room for one: Sungei Road's north side, Jalan Besar
    // beside the green and Race Course Road beside Tekka.
    const verge = (id: string, side: 1 | -1, keep: (p: { x: number; z: number }) => boolean, species: PlantSpecies, every: number) => {
      const street = littleIndiaStreet(id), off = side * (street.width / 2 + 1.5), line = stationsOf(id, 2).filter(keep).map(p => ({ x: p.x - p.dz * off, z: p.z + p.dx * off }));
      if (line.length < 3) return;
      flat(planRibbon(line.map(p => [p.x, p.z] as const), 1.8), lawn, -.07);
      line.forEach((p, i) => { if (i % every === Math.floor(every / 2)) shade(species, p.x, p.z, 10); });
    };
    verge('sungei', -1, p => p.x > -96 && p.x < -26, 'rain-tree', 12); verge('sungei', -1, p => p.x > 0 && p.x < 160, 'rain-tree', 13);
    verge('jalan-besar', -1, p => p.z > 52 && p.z < 116, 'tembusu', 11); verge('race-course', 1, p => p.z > 60 && p.z < 150, 'rain-tree', 12);
    // Two trees in front of the heritage centre and one by the church's door.
    shade('tembusu', 10, 34, 9); shade('tembusu', 10, 76, 9); shade('tembusu', 152, 24, 9);
  }
}
