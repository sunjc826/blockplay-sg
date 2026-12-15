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

  /** What stands on the ground of each place. The new landmarks, the stalls, the arches and the planting follow in the next stage. */
  function furnish() {
    // Levolution (docs/LEVOLUTION.md): the substation in the arcade passage's east mouth.
    stageSubstation(k, 'substation', LITTLE_INDIA_ARCADE.maxX - 5, LITTLE_INDIA_ARCADE.minZ + LITTLE_INDIA_ARCADE.rowDepth + 1.3);
    void stageCanopy; void shade; void stall; void littleIndiaStreet; void LITTLE_INDIA_CHURCH; void LITTLE_INDIA_MOSQUE; void LITTLE_INDIA_MUSTAFA; void gold; void magenta; void wood; void layer; void lawn; void marigold; void jasmine;
  }
}
