import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GEYLANG_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageSubstation, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import type { PlantSpecies } from './plant-species';
import { geylangBankX, geylangStreet, geylangWaterRows, GEYLANG_AREAS, GEYLANG_BADMINTON, GEYLANG_BRIDGE, GEYLANG_COMPLEX, GEYLANG_FLATS, GEYLANG_FOOD_CENTRE, GEYLANG_KOPITIAM, GEYLANG_LAND, GEYLANG_MARKET, GEYLANG_MONASTERY, GEYLANG_MOSQUE, GEYLANG_RIVER_BANK, GEYLANG_ROWS, GEYLANG_STATION, GEYLANG_STREETS, GEYLANG_TEMPLE, GEYLANG_TERMINAL, GEYLANG_TOWER, GEYLANG_VIADUCT, GEYLANG_VILLAGE_HOUSES, GEYLANG_WATERS, GEYLANG_WISMA, type GeylangRow } from './geylang-layout';

export { GEYLANG_MAP_ROADS } from './geylang-layout';
/** On Geylang Road's pavement by the mosque's forecourt, looking east down the road to the kopitiam corner. */
export const GEYLANG_SPAWN = { x: -52, z: 16.5, yaw: -Math.PI / 2 };
export const GEYLANG_BOUNDS = { minX: -255, maxX: 255, minZ: -210, maxZ: 210 };
export { GEYLANG_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Geylang, built to the `lorongs` plan (docs/GEYLANG.md): Geylang Road bows across the
 * middle from a bridge on the Kallang River to Geylang Serai, the numbered lorongs run off it like the teeth of a
 * comb, Sims Avenue and Guillemard Road close the north and south, and the market, Wisma Geylang Serai and the
 * bazaar ground stand at the east end. A June 2024 view of Lorong 24A was reviewed in September 2026; the terraces'
 * clay roofs behind a parapet and their window air-conditioners and small awnings are informed by it. Everything
 * else, the street layout included, is drawn from general knowledge and compressed.
 */
export function buildGeylangScene() {
  const kit = createSceneKit({ look: 'heritage',
    background: '#cfd9dc', fogNear: 280, fogFar: 840,
    sun: { x: 120, y: 200, z: 130 }, shadow: { extent: 255, far: 650 },
    hemisphere: { sky: '#f6f6ee', ground: '#78715f', intensity: 1.78 },
  });
  const { scene, box, cylinder, blob, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#e9e7d8'), paving = mat('#b9b3a6'), plaster = mat('#e9e2d0'), cream = mat('#e6dcc2'), stone = mat('#b6b4ab'), concrete = mat('#a9a89e'), dark = mat('#36434a');
  const wood = mat('#7b6148'), zinc = mat('#a0a7a5', 0.34, 0.5), steel = roundMetalBars(mat('#b0b8bb', 0.28, 0.55));
  const glass = mat('#6d90a0', 0.24, 0.3), terra = mat('#b0644a'), tileDark = mat('#8a4b38');
  const jade = mat('#2f6b52'), lacquer = mat('#8c2f26'), gold = mat('#c59a34', 0.42, 0.55), teal = mat('#2f7b84');
  const leaf = mat('#48733f'), orange = mat('#f0a044'), skin = mat('#b18c71'), attap = mat('#6f5a3c', .95), timber = mat('#8d6a48');
  const river = kit.water('#4b7f86');
  const facade = ['#e3d6b4', '#a9c4b8', '#dcbfa6', '#9fb4c6', '#cfa79b', '#d6cf9c'].map(color => mat(color));
  const pastel = ['#f0d9c4', '#cfe3d6', '#f2e3a6', '#d5dff0', '#eec5c0', '#d9ecc9'].map(color => mat(color));
  const shutter = ['#2f6b52', '#8c2f26', '#2b4f6e', '#2f7b84'].map(color => mat(color));
  const canvas = ['#f1ecdc', '#d6a12d', '#b23a48', '#3f8f6b', '#2f6b9c'].map(color => mat(color));
  /** Every shophouse's front is a shop window after dark (world-night-lights SHOP_LAYOUTS). */
  const shopfront = mat('#39464a'); shopfront.userData.nightShopWindow = ['kopitiam', 'fruitStall', 'lighting', 'provisionShop'];

  // Ground. The land is one sheet with the river cut out of it, so nothing lies under the water and it gets a
  // modelled bed (water-beds.ts). Every patch and street of the layout is laid flat on it: planting, squares,
  // pavements, then the carriageways and lanes. Nothing here collides.
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const lawn = layer('#8aa06c', 1), square = layer('#c6bca6', 2), pavement = layer('#c4bcab', 3), laneGround = layer('#aea491', 4), tarmac = layer('#565c5f', 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  {
    const land = shapeOf(GEYLANG_LAND); for (const water of GEYLANG_WATERS) land.holes.push(shapeOf(water));
    const ground = new THREE.Mesh(geo(new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2)), paving);
    ground.position.y = -.1; ground.receiveShadow = true; scene.add(ground);
  }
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
      // Draped paving: ground cover keeps grass off exactly where it lies and leaves its height alone.
      mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
    }
    pieces.clear();
  }
  for (const area of GEYLANG_AREAS) flat(planOutline(area), area.kind === 'planting' ? lawn : square, area.kind === 'planting' ? -.07 : .004);
  for (const street of GEYLANG_STREETS) if (streetPavement(street)) flat(planRibbon(planPath(street), street.width + streetPavement(street) * 2), pavement, .008);
  for (const street of GEYLANG_STREETS) flat(planRibbon(planPath(street), street.width), street.kind === 'road' ? tarmac : laneGround, street.kind === 'road' ? .02 : .012);
  // A broken centre line down each road wide enough for two lanes.
  for (const street of GEYLANG_STREETS) if (street.kind === 'road' && street.width >= 10) {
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
        kit.obstacles.push({ minX: Math.min(...footprint.map(q => q.x)), maxX: Math.max(...footprint.map(q => q.x)), minZ: Math.min(...footprint.map(q => q.z)), maxZ: Math.max(...footprint.map(q => q.z)), footprint, ...(maxY === undefined ? {} : { minY: 0, maxY }) });
      },
    };
  }
  /** The frame whose front runs from `a` to `b`: the front faces the right of travel on the map. */
  const along = (a: PlanPoint, b: PlanPoint) => ({ ...frame(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), length: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. */
  const shade = (species: PlantSpecies, x: number, z: number, height: number) => { kit.plant(species, x, z, height); solid(x, z, .9, .9); };
  /** A low thing to crouch behind: it stops a walker and a low shot, and is seen and shot over. */
  const low = (x: number, z: number, w: number, d: number, h: number) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: 0, maxY: h });
  const stoolRed = mat('#c23a2e'), stoolBlue = mat('#2f6b9c'), durian = mat('#8a8f3a');
  /** A round table with four plastic stools: it stops a walker and a low shot. */
  const table = (x: number, z: number, n = 0) => {
    cylinder(x, .74, z, .62, .08, n % 2 ? white : wood); cylinder(x, .37, z, .07, .74, dark);
    for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2 + n * .6; cylinder(x + Math.cos(a) * 1.05, .23, z + Math.sin(a) * 1.05, .2, .46, s % 2 ? stoolRed : stoolBlue); }
    low(x, z, 2.5, 2.5, .8);
  };
  /** A wall between two points on one axis, with a coping. */
  const wall = (x0: number, z0: number, x1: number, z1: number, h: number, body: THREE.Material, cap: THREE.Material) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = Math.abs(x1 - x0) + .6, d = Math.abs(z1 - z0) + .6;
    box(cx, h / 2 - .2, cz, w, h + .4, d, body); box(cx, h + .1, cz, w + .3, .2, d + .3, cap); solid(cx, cz, w, d);
  };
  /** A hipped roof over a rectangle: one pyramid, its base `w` by `d`. */
  const hipGeo = geo(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4));
  const hip = (x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material) => { const mesh = new THREE.Mesh(hipGeo, material); mesh.position.set(x, y + h / 2, z); mesh.scale.set(w / Math.SQRT2, h, d / Math.SQRT2); mesh.castShadow = true; scene.add(mesh); return mesh; };

  // What a visitor reads on these streets, on a board over the five-foot way.
  const TRADES: readonly (readonly [string, string])[] = [['FROG PORRIDGE', '#7a1f1a'], ['DURIAN', '#3d6b24'], ['BEEF HOR FUN', '#8a5a1f'], ['KOPI & TOAST', '#5a3a22'], ['DIM SUM 24 HRS', '#a5332a'], ['CLAYPOT RICE', '#6b4a1f'], ['LIGHTING', '#3a4a55'], ['PROVISIONS', '#2f5a3c'], ['HOKKIEN MEE', '#9c4a2f'], ['NASI PADANG', '#2f5a7a'], ['FRUIT SHOP', '#4f7a2a'], ['HOTEL', '#4a3a6e']];
  const boards = new Map<number, THREE.Mesh>();
  /** Boards of one trade share a panel, so a district of names costs a dozen textures. */
  function board(index: number, x: number, z: number, yaw: number, y = 4.95) {
    const key = ((index % TRADES.length) + TRADES.length) % TRADES.length, [text, color] = TRADES[key], first = boards.get(key);
    const panel = first ? first.clone() : sign(text, x, y, z, 5, .8, color, '#f6e7b8');
    if (first) scene.add(panel); else boards.set(key, panel);
    panel.position.set(x, y, z); panel.rotation.y = yaw;
  }

  /**
   * A row of two-storey terraces along a frontage that may bend. Each house is a painted front between party walls,
   * with clay roofs pitched behind a parapet; the ground floor is set back behind piers, so the front of the row is a
   * covered five-foot way. A main road's row is shophouses: a shop window, a name board, a sign hung out over the
   * road. A lorong's row (`home`) is houses: a door and a shuttered window, a vented parapet, an air-conditioner in
   * the upstairs window and a small tiled awning. Where two stretches meet, a turned box closes the gap behind the
   * corner. A stretch may have a plain rear block.
   */
  function terrace(row: GeylangRow) {
    const depth = row.depth, tall = row.home ? 9.8 : 10.7, fronts = row.home ? pastel : facade;
    let house = Math.abs(Math.round(row.points[0][0] / 7 + row.points[0][1] / 5));
    for (let i = 1; i < row.points.length; i++) {
      const f = along(row.points[i - 1], row.points[i]), count = Math.max(1, Math.round(f.length / (row.home ? 5.8 : 7))), width = f.length / count, back = row.backs[i - 1] ?? 0;
      f.s(f.length / 2, -depth / 2, f.length, depth);
      // The rear block runs into the houses, so no two faces meet flush. Heights step a few centimetres from piece to
      // piece so that where two overlap at a bend no two faces of different paint lie in one plane.
      if (back) { f.b(f.length / 2, 4.2, -depth - back / 2 + .3, f.length - .8, 8.4 + (i % 4) * .12, back + .6, plaster, true); f.s(f.length / 2, -depth - back / 2, f.length - .8, back); }
      // The back of the stretch, on the lane: a door and a window to a house, an air-conditioner here and there.
      const rear = -depth - back - .04;
      for (let u = 2.2, n = 0; u < f.length - 2; u += 4.6, n++) {
        f.b(u, 1.1, rear, 1.1, 2.2, .2, shutter[(house + n) % shutter.length]); f.b(u + 1.9, tall * .55, rear, 1.3, 1.5, .2, dark);
        if (n % 2) f.b(u + 1.9, tall * .42, rear - .25, .9, .6, .5, stone);
      }
      // Where the row stops at a side street, its end wall has two shuttered windows and a painted dado.
      for (const [end, out] of [[0, -1], [f.length, 1]] as const) if (end ? i === row.points.length - 1 : i === 1) {
        for (const v of [-depth * .3, -depth * .7]) f.b(end + out * .32, tall * .69, v, .2, 2.4, 1.5, shutter[(house + (v < -depth / 2 ? 1 : 0)) % shutter.length]);
        f.b(end + out * .3, 1.3, -depth / 2, .14, 2.6, depth - 1.4, canvas[(house + (end ? 3 : 0)) % 5]);
      }
      // One slab over the five-foot way and one floor under it for the whole stretch. The floor is a deep box sunk
      // into the ground: a thin slab would be taken for a ground overlay and cut against its neighbours.
      f.b(f.length / 2, 4.3, 1.95, f.length, .45, 4.3, cream, true);
      f.b(f.length / 2, -.63, 2, f.length, 1.3, 4.1, stone);
      f.b(f.length / 2, tall + 1.75, -depth / 2, f.length - .5, .14, 1.1, tileDark);
      for (let n = 0; n <= count; n++) {
        // Party walls stand proud of the fronts and above the roofs, as firewalls; a pier carries the floor over the walk.
        f.b(n * width, tall / 2 + .55, -depth / 2 + .2, .5, tall + 1.5, depth + .5, cream, true);
        if (n || i === 1) { f.b(n * width, 2.05, 3.7, .5, 4.1, .5, cream); f.s(n * width, 3.7, .6, .6); }
      }
      for (let n = 0; n < count; n++, house++) {
        const x = (n + .5) * width, body = fronts[house % fronts.length];
        f.b(x, tall / 2 - .3, -depth / 2, width - .3, tall + (house % 5) * .14, depth - .1, body, true);
        // Clay roofs pitched behind the street parapet (the Lorong 24A view).
        for (const side of [-1, 1]) f.b(x, tall + .95, -depth / 2 + side * depth * .27, width - .2, .3, depth * .6, terra, true, side * .24);
        f.b(x, tall + .55, -.1, width - .4, 1.1, .5, body);
        if (row.home) {
          // A house: door and shuttered window below; upstairs two shuttered windows under fanlights, pilasters, a
          // vented parapet, an air-conditioner in one window and a small tiled awning over the other.
          f.b(x - width * .2, 1.25, .12, 1.2, 2.5, .2, wood); f.b(x + width * .2, 1.9, .12, 1.3, 1.7, .2, shutter[house % shutter.length]);
          for (const dx of [-width * .22, width * .22]) { f.b(x + dx, 7.1, .1, 1.5, 2.6, .22, shutter[(house + (dx > 0 ? 1 : 0)) % shutter.length]); f.b(x + dx, 8.75, .12, 1.7, .5, .2, white); }
          for (const dx of [-width / 2 + .55, width / 2 - .55]) f.b(x + dx, 7.3, .14, .4, 4.6, .24, white);
          f.b(x, tall + .55, .18, width - 1.4, .5, .16, dark);
          f.b(x + (house % 2 ? 1 : -1) * width * .22, 6.2, .5, 1, .6, .7, stone);
          f.b(x - (house % 2 ? 1 : -1) * width * .22, 8.9, .75, 1.9, .14, 1.2, terra, false, .32);
          if (house % 4 === 1) { const [bx, bz] = f.at(x, 4.16); board(house, bx, bz, f.yaw); }
          // A potted plant at the outer edge of the walk on every third house.
          if (house % 3 === 0) { f.b(x - width * .3, .4, 3.4, .5, .8, .5, terra); f.b(x - width * .3, 1.15, 3.4, .7, .8, .7, leaf); f.s(x - width * .3, 3.4, .6, .6, 1.5); }
        } else {
          f.b(x, 1.75, .14, width - 1.6, 3.3, .24, shopfront);
          for (const dx of [-width * .22, width * .22]) f.b(x + dx, 7.4, .1, width * .26, 3, .22, shutter[(house + (dx > 0 ? 1 : 0)) % shutter.length]);
          f.b(x, 9.3, .28, width - 1, .26, .46, cream); f.b(x, 5.5, .26, width - 1, .22, .4, cream);
          const [bx, bz] = f.at(x, 4.16); board(house, bx, bz, f.yaw);
          // A sign hung out over the road from the upper floor, one above another down the street; an air-conditioner
          // on its ledge; and a canvas awning over the pavement on every third front.
          f.b(x + width / 2 - 1.1, 7.3, .85, .16, 2.6, 1, [lacquer, jade, teal, gold][house % 4]);
          f.b(x - width * .22, 5.9, .5, 1, .6, .7, stone);
          if (house % 3 === 0) f.b(x, 3.55, 5.1, width - 1.2, .12, 2.3, canvas[house % canvas.length], true, .3);
          if (row.id.startsWith('geylang-road') && house % 2) {
            // An eating house: a table and two plastic stools at the outer edge of the five-foot way, between the
            // piers. The wall side of the walk stays clear from end to end.
            f.c(x, .74, 2.85, .6, .08, white); f.c(x, .37, 2.85, .07, .74, dark); f.s(x, 2.85, 1.2, 1.2, .8);
            for (const dx of [-1.05, 1.05]) f.c(x + dx, .23, 2.85, .2, .46, dx > 0 ? stoolRed : stoolBlue);
          }
          if (row.id.startsWith('sims') && house % 3 === 1) {
            // A fruit shop: crates at the outer edge of the walk with fruit on top.
            f.b(x, .5, 3, 2, 1, 1, wood); f.s(x, 3, 2, 1, 1.3); for (const dx of [-.6, 0, .6]) f.b(x + dx, 1.1, 3, .5, .25, .8, dx ? durian : orange);
          }
        }
      }
      if (i < row.points.length - 1) {
        // The gap behind the corner, from this stretch's back to the next one's.
        const next = along(row.points[i], row.points[i + 1]), [px, pz] = row.points[i], a = f.at(f.length, -depth), b = next.at(0, -depth), gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const turn = Math.atan2(Math.sin(next.yaw - f.yaw), Math.cos(next.yaw - f.yaw));
        if (gap > .6 && Math.hypot((a[0] + b[0]) / 2 - px, (a[1] + b[1]) / 2 - pz) > depth * .9) { const g = frame(px, pz, f.yaw + turn / 2); g.b(0, tall / 2 + .15, -depth / 2 - .1, gap + .8, tall + .5, depth - .4, cream, true); g.s(0, -depth / 2, gap + .6, depth - .4); }
      }
    }
  }

  /** Mosque: a ribbed dome on a drum, an arcaded base and one minaret. It stands where it stood before the rebuild. */
  function mosque(x: number, z: number) {
    box(x, 5.4, z, 34, 10.8, 56, plaster, scene, true); solid(x, z, 34, 56);
    for (const side of [-1, 1]) for (let dz = -22; dz <= 22; dz += 7.4) {
      cylinder(x + side * 17.4, 3.4, z + dz, 0.6, 6.8, plaster); solid(x + side * 17.4, z + dz, 1.3, 1.3);
      for (let n = 0; n <= 6; n++) {
        const angle = Math.PI * n / 6;
        box(x + side * 17.4, 7 + Math.sin(angle) * 2.6, z + dz + Math.cos(angle) * 3.5, 1.1, 1, 1.4, plaster);
      }
    }
    box(x, 11.4, z, 38, 1.2, 60, stone);
    for (let dx = -16; dx <= 16; dx += 4) box(x + dx, 12.4, z, 1.6, 1.4, 60, plaster);
    cylinder(x, 13.6, z - 6, 15, 5.4, plaster);
    for (let ring = 0; ring < 7; ring++) {
      const t = ring / 7;
      cylinder(x, 17 + ring * 2.3, z - 6, 15 * Math.cos(t * Math.PI / 2.05), 2.4, ring % 2 ? gold : teal);
    }
    const crown = new THREE.Mesh(geo(new THREE.SphereGeometry(3.4, 12, 8)), gold);
    crown.position.set(x, 33.4, z - 6); scene.add(crown);
    const spike = new THREE.Mesh(geo(new THREE.ConeGeometry(1, 5, 8)), gold);
    spike.position.set(x, 38, z - 6); scene.add(spike);
    cylinder(x - 22, 17, z + 26, 2.6, 34, plaster); solid(x - 22, z + 26, 5.6, 5.6);
    for (let ring = 0; ring < 4; ring++) cylinder(x - 22, 10 + ring * 8, z + 26, 3.1, 0.8, teal);
    cylinder(x - 22, 35.4, z + 26, 3.4, 2.4, teal);
    for (let ring = 0; ring < 3; ring++) cylinder(x - 22, 37.4 + ring * 1.5, z + 26, 2.8 - ring * 0.8, 1.4, gold);
    const name = sign('MASJID', x, 8.4, z - 28.4, 20, 2.2, '#1f6b62'); if (name) name.rotation.y = Math.PI;
    box(x, 3.2, z - 28.2, 6, 6.4, .3, dark);
    // The court: a wall down the three other sides with a gate in each, and a low wall with a wide gate on Geylang
    // Road, so the dome is seen over it from the road.
    const w = x - 26, e = x + 22, n = z - 38, s = z + 38;
    wall(w, n + 6, w, z - 12, 2.4, plaster, teal); wall(w, z - 6, w, s - 16, 2.4, plaster, teal); wall(w, s, x - 3, s, 2.4, plaster, teal); wall(x + 3, s, e, s, 2.4, plaster, teal);
    wall(e, s, e, z + 4, 2.4, plaster, teal); wall(e, z - 2, e, n + 6, 2.4, plaster, teal);
    for (const [a, b] of [[w, x - 8], [x + 8, e]] as const) { box((a + b) / 2, .5, n, b - a, 1.4, .6, plaster); box((a + b) / 2, 1.3, n, b - a + .2, .14, .8, teal); low((a + b) / 2, n, b - a, .6, 1.4); }
    for (const px of [x - 8, x + 8]) { box(px, 1.8, n, 1.2, 4, 1.2, plaster, scene, true); box(px, 3.95, n, 1.5, .3, 1.5, teal); blob(px, 4.5, n, .5, .55, .5, gold); solid(px, n, 1.2, 1.2); }
  }

  /** Temple: a curved ridge on brackets over a colonnaded hall. It stands where it stood before the rebuild. */
  function temple(x: number, z: number) {
    box(x, 5, z, 34, 10, 48, lacquer, scene, true); solid(x, z, 34, 48);
    for (const dx of [-14, -4.6, 4.6, 14]) { cylinder(x + dx, 3.4, z - 25.6, 0.8, 6.8, lacquer); solid(x + dx, z - 25.6, 1.7, 1.7); }
    box(x, 8, z - 25.8, 34, 0.7, 4.4, gold);
    for (let tier = 0; tier < 2; tier++) {
      const span = 40 - tier * 9, y = 10.6 + tier * 4.4;
      for (const side of [-1, 1]) {
        const roof = box(x, y, z + side * (span / 4.4), span, 0.7, span / 2.1, tileDark, scene, true);
        roof.rotation.x = side * 0.32;
      }
      box(x, y + 1.7, z, span - 5, 0.5, span / 2.3, tileDark);
      // Swallowtail ridge: the ends lift away from the hall.
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const tip = box(x + sx * span / 2, y + 1.2, z + sz * span / 3.9, 4, 0.5, 1.1, gold, scene, true);
        tip.rotation.z = sx * 0.55; tip.rotation.y = sz * 0.32;
      }
      for (let dx = -span / 2 + 3; dx < span / 2 - 1; dx += 5) blob(x + dx, y + 2.4, z, 1.1, 0.8, 1.1, jade);
    }
    for (const dx of [-12, 12]) { cylinder(x + dx, 1.4, z - 31, 1.9, 2.8, stone); solid(x + dx, z - 31, 4, 4); for (let s = 0; s < 3; s++) cylinder(x + dx, 3.4 + s * 0.5, z - 31, 0.08, 2.6, orange); }
    const name = sign('TEMPLE', x, 7.4, z - 28.2, 18, 2.2, '#6d1f19'); if (name) name.rotation.y = Math.PI;
    // The court: a red wall down the sides and the back, a gate on Lorong 22 and one on the lane behind, and a low
    // wall with a gateway on Geylang Road.
    const w = x - 23, e = x + 23, n = z - 38, s = z + 36;
    wall(w, n + 5, w, z - 3, 2.6, lacquer, tileDark); wall(w, z + 3, w, s, 2.6, lacquer, tileDark); wall(w, s, x - 3, s, 2.6, lacquer, tileDark); wall(x + 3, s, e, s, 2.6, lacquer, tileDark); wall(e, s, e, n + 5, 2.6, lacquer, tileDark);
    for (const [a, b] of [[w, x - 7], [x + 7, e]] as const) { box((a + b) / 2, .5, n, b - a, 1.4, .6, lacquer); box((a + b) / 2, 1.3, n, b - a + .2, .14, .8, tileDark); low((a + b) / 2, n, b - a, .6, 1.4); }
    for (const px of [x - 7, x + 7]) { box(px, 2.6, n, 1.2, 5.6, 1.2, lacquer, scene, true); solid(px, n, 1.2, 1.2); }
    box(x, 5.9, n, 18, .6, 2.4, tileDark, scene, true); box(x, 6.5, n, 13, .5, 1.6, gold);
  }

  /** Market hall: a steep gabled roof with upswept ends over open stall rows, lying along Geylang Road. */
  function marketHall(x: number, z: number) {
    for (const side of [-1, 1]) { const pitch = box(x, 14.4, z + side * 10, 70, 0.7, 22, terra, scene, true); pitch.rotation.x = side * 0.62; }
    box(x, 19.4, z, 72, 1.2, 4.4, tileDark);
    // Upswept gable ends and the carved barge boards under them.
    for (const end of [-1, 1]) {
      for (let n = 0; n <= 5; n++) { const t = n / 5; box(x + end * (35 + t * 2.4), 9.6 + t * 9.4, z, 1.4, 1.1, 20 - t * 15, plaster); }
      for (const side of [-1, 1]) { const tip = box(x + end * 37.4, 15.6, z + side * 11, 2.4, 0.7, 5.4, gold, scene, true); tip.rotation.x = side * 0.7; tip.rotation.z = -end * 0.3; }
      for (let dz = -8; dz <= 8; dz += 4) box(x + end * 34.6, 12.4 - Math.abs(dz) * 0.42, z + dz, 0.4, 2.4, 2.6, jade);
    }
    for (const side of [-1, 1]) for (let dx = -28; dx <= 28; dx += 7) { cylinder(x + dx, 4.4, z + side * 18.4, 0.4, 8.8, plaster); solid(x + dx, z + side * 18.4, 1, 1); }
    for (const dx of [-20, -6, 8, 22]) for (const dz of [-11, 11]) {
      box(x + dx, 1.4, z + dz, 4.4, 2.6, 8, facade[Math.abs(Math.round(dx / 14)) % facade.length]); solid(x + dx, z + dz, 4.6, 8.2); kit.obstacles[kit.obstacles.length - 1].maxY = 3.1;
      box(x + dx - 2.6, 2.9, z + dz, 1.2, 0.3, 8.4, [terra, teal, orange][Math.abs(Math.round(dx / 14)) % 3]);
    }
    sign('GEYLANG SERAI MARKET', x, 9.6, z + 21.4, 32, 2.4, '#7a4a20');
    const north = sign('PASAR GEYLANG SERAI', x, 9.6, z - 21.4, 32, 2.4, '#7a4a20'); if (north) north.rotation.y = Math.PI;
    for (const side of [-1, 1]) box(x, 8.4, z + side * 21, 70, 3, .5, plaster);
  }

  /** Corner coffee shop: a zinc roof on posts, open on the two street sides, with the stalls along the back. */
  function kopitiam() {
    const k = GEYLANG_KOPITIAM, x = (k.minX + k.maxX) / 2, z = (k.minZ + k.maxZ) / 2;
    for (const side of [-1, 1]) { const roof = box(x, 6, z + side * 6.4, 27, 0.3, 13.6, zinc, scene, true); roof.rotation.x = side * 0.1; }
    for (const dx of [-12.4, 0, 12.4]) for (const dz of [-12.4, 0, 12.4]) if (dx || dz) { box(x + dx, 2.9, z + dz, .7, 5.8, .7, plaster); solid(x + dx, z + dz, .8, .8); }
    // Three stalls along the south side and a drinks counter in the south-east corner.
    for (const [dx, n] of [[-8, 0], [0, 1], [8, 2]] as const) { box(x + dx, 1.5, z + 10.6, 7, 3, 3.6, facade[n * 2], scene, true); box(x + dx, 3.4, z + 8.6, 7.2, .9, .3, [lacquer, teal, orange][n]); box(x + dx, 1.9, z + 8.7, 5, 1.2, .2, dark); }
    solid(x, z + 10.6, 23.2, 3.8);
    sign('KOPITIAM', x, 6.9, z - 13.2, 14, 1.6, '#8c2f26').rotation.y = Math.PI;
    const west = sign('KOPI  TEH  TOAST', x - 13.2, 6.9, z, 14, 1.4, '#5a3a22'); if (west) west.rotation.y = -Math.PI / 2;
    for (const dx of [-7, 7]) { cylinder(x + dx, 5.5, z - 2, 0.12, 0.7, steel); for (let b = 0; b < 3; b++) { const blade = box(x + dx, 5.1, z - 2, 4, 0.08, 0.6, steel); blade.rotation.y = b * 2.1; } }
  }

  /** A block of flats: a slab on a void deck, with corridor bands. */
  function hdbSlab(x: number, z: number, height: number) {
    for (const dx of [-12, 0, 12]) for (const dz of [-10, 10]) { box(x + dx, 3, z + dz, 2.4, 6, 2.4, concrete); solid(x + dx, z + dz, 2.8, 2.8); }
    box(x, 6.4, z, 34, 0.8, 28, concrete);
    box(x, height / 2 + 7, z, 30, height, 24, plaster, scene, true);
    (scene.userData.traversalObstacles ??= []).push({ minX: x - 15, maxX: x + 15, minZ: z - 12, maxZ: z + 12, minY: 6, maxY: height + 7 });
    for (let y = 9; y < height + 6; y += 3.2) {
      for (const side of [-1, 1]) {
        box(x, y, z + side * 12.3, 28, 2.2, 0.5, facade[(Math.round(y / 3.2) + Math.abs(Math.round(x / 56))) % facade.length]);
        for (let dx = -12; dx < 14; dx += 5) box(x + dx, y, z + side * 12.6, 3, 1.5, 0.4, glass);
      }
      if (Math.round(y) % 4 === 0) for (const side of [-1, 1]) box(x + side * 15.4, y, z, 0.5, 2.2, 22, stone);
    }
    box(x, height + 8, z, 33, 1.4, 27, stone);
    for (const dx of [-8, 8]) box(x + dx, height + 10, z, 5, 2.6, 7, steel);
  }

  /** The places the plan added, and the ones that moved. */
  function landmarks() {
    // The river: water out to the district's edge, a kerb and a rail along the bank, and the bridge's parapets.
    // Each sheet is laid in even strips from the edge to the bank: the bed under it is cut finer wherever a face is
    // long, and a fan of slivers from one corner would cost tens of thousands of triangles.
    for (const outline of GEYLANG_WATERS) {
      const zs = [...new Set(outline.map(p => p[1]))].sort((a, b) => a - b), positions: number[] = [], west = -262, columns = 4;
      for (let i = 1; i < zs.length; i++) for (let c = 0; c < columns; c++) {
        const at = (z: number, t: number) => [west + (geylangBankX(z) - west) * t, z] as const;
        const [a, b, d, e] = [at(zs[i - 1], c / columns), at(zs[i], c / columns), at(zs[i], (c + 1) / columns), at(zs[i - 1], (c + 1) / columns)];
        positions.push(a[0], .13, a[1], b[0], .13, b[1], d[0], .13, d[1], a[0], .13, a[1], d[0], .13, d[1], e[0], .13, e[1]);
      }
      const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.computeVertexNormals();
      const sheet = new THREE.Mesh(geo(geometry), river);
      sheet.receiveShadow = true; scene.add(sheet);
      for (const row of geylangWaterRows(outline)) kit.obstacles.push({ ...row, maxY: .2 });
    }
    for (let i = 1; i < GEYLANG_RIVER_BANK.length; i++) {
      const a = GEYLANG_RIVER_BANK[i - 1], b = GEYLANG_RIVER_BANK[i], mid = (a[1] + b[1]) / 2;
      if (mid > GEYLANG_BRIDGE.minZ - 3 && mid < GEYLANG_BRIDGE.maxZ + 3 || mid < -208 || mid > 208) continue;
      const f = along(a, b); f.b(f.length / 2, .05, -.5, f.length + .3, .9, .7, stone); f.b(f.length / 2, 1.12, -.5, f.length + .2, .08, .1, steel); f.c(0, .8, -.5, .06, .7, steel); f.c(f.length / 2, .8, -.5, .06, .7, steel); f.s(f.length / 2, -.5, f.length + .3, .7, 1.2);
    }
    for (const z of [GEYLANG_BRIDGE.minZ, GEYLANG_BRIDGE.maxZ]) {
      const end = geylangBankX(z) + 1, from = GEYLANG_BOUNDS.minX;
      box((from + end) / 2, .45, z, end - from, 1.7, .8, stone); box((from + end) / 2, 1.4, z, end - from + .2, .16, 1, concrete); low((from + end) / 2, z, end - from, .8, 1.5);
      for (let x = from + 6; x < end; x += 9) { cylinder(x, 3.4, z, .12, 4.4, dark); blob(x, 5.7, z, .3, .3, .3, orange); }
    }

    // Lorong 1 bus terminal: a long shelter down the river side and three buses in the bays.
    {
      const t = GEYLANG_TERMINAL, sx = t.minX + 5, cz = (t.minZ + t.maxZ) / 2, length = t.maxZ - t.minZ - 10;
      box(sx, 4.6, cz, 9, .3, length, zinc, scene, true); box(sx, 4.25, cz, 1, .4, length - 1, dark);
      for (let z = t.minZ + 8; z <= t.maxZ - 8; z += 8.7) { box(sx, 2.3, z, .5, 4.6, .5, steel); solid(sx, z, .6, .6); }
      for (let z = t.minZ + 12; z <= t.maxZ - 12; z += 8.7) { box(sx - 2.4, .5, z, 1, .5, 4, wood); low(sx - 2.4, z, 1, 4, .8); }
      const liveries = [lacquer, jade, white];
      [-58, -40, -22].forEach((z, n) => {
        const bx = t.maxX - 6 - (n % 2) * 3;
        box(bx, 1.9, z, 2.7, 3.1, 11.4, liveries[n], scene, true); box(bx, 2.5, z, 2.8, 1.1, 10.6, dark); box(bx, 3.55, z, 2.5, .2, 10.8, white); solid(bx, z, 2.7, 11.4);
      });
      const name = sign('LORONG 1 BUS TERMINAL', sx + 4.6, 5.3, cz, 22, 1.2, '#2f5a7a'); if (name) name.rotation.y = Math.PI / 2;
    }

    // Sims Drive flats, north of Sims Avenue.
    for (const flat of GEYLANG_FLATS) hdbSlab(flat.x, flat.z, flat.height);

    // The railway viaduct along the north edge, and Aljunied station over the road.
    {
      const v = GEYLANG_VIADUCT, s = GEYLANG_STATION, from = -204, to = 255, cx = (from + to) / 2;
      box(cx, v.deck + .7, v.z, to - from, 1.4, v.width, concrete, scene, true);
      for (const side of [-1, 1]) box(cx, v.deck + 1.9, v.z + side * (v.width / 2 - .2), to - from, 1, .4, stone);
      for (let x = from + 6; x < to; x += 30) if (Math.abs(x + 29) > 10 && Math.abs(x - 139) > 11) { box(x, v.deck / 2, v.z, 2.4, v.deck, 3, concrete, scene, true); solid(x, v.z, 2.4, 3); }
      const sx = (s.minX + s.maxX) / 2, sw = s.maxX - s.minX;
      box(sx, v.deck + .9, v.z, sw, 1.8, 18, concrete, scene, true); box(sx, v.deck + 4.4, v.z, sw - 2, 5.2, 16, glass, scene, true);
      for (let x = s.minX + 4; x < s.maxX; x += 8) box(x, v.deck + 4.4, v.z, .6, 5.2, 16.4, stone);
      box(sx, v.deck + 7.4, v.z, sw + 2, .5, 19, zinc, scene, true);
      // A stair hall each side of the road, down to the yard.
      for (const hx of [s.minX + 9, s.maxX - 7]) { box(hx, (v.deck + 1) / 2, s.maxZ - 4, 10, v.deck + 1, 8, plaster, scene, true); solid(hx, s.maxZ - 4, 10, 8); box(hx, 1.6, s.maxZ + .1, 4, 3.2, .3, dark); box(hx, 3.6, s.maxZ + .9, 6, .3, 2, zinc); }
      sign('EW9  ALJUNIED', sx, v.deck + 3.6, v.z + 9.3, 26, 2, '#1f7a3c');
    }

    // The monastery: a hall under a double roof in a walled court, with a roofed gate on Sims Avenue.
    {
      const m = GEYLANG_MONASTERY, x = (m.minX + m.maxX) / 2, z = (m.minZ + m.maxZ) / 2 - 6, ochre = gold, red = lacquer;
      box(x, 5, z, 34, 10, 28, cream, scene, true); solid(x, z, 34, 28);
      for (const dx of [-13.5, -4.5, 4.5, 13.5]) { cylinder(x + dx, 3.6, z + 16.4, .7, 7.2, red); solid(x + dx, z + 16.4, 1.5, 1.5); }
      box(x, 7.6, z + 15.5, 36, .6, 5, red);
      for (let tier = 0; tier < 2; tier++) {
        const span = 42 - tier * 12, y = 10.4 + tier * 4.6, d = 34 - tier * 12;
        for (const side of [-1, 1]) { const roof = box(x, y, z + side * d / 4, span, .6, d / 1.9, ochre, scene, true); roof.rotation.x = side * .3; }
        box(x, y + 1.5, z, span - 4, .5, 1.2, red);
      }
      blob(x, 17.6, z, .9, 1.4, .9, gold);
      box(x, 2.8, z + 14.2, 5, 5.6, .3, dark);
      wall(m.minX, m.minZ, m.maxX, m.minZ, 2.6, cream, ochre); wall(m.minX, m.minZ, m.minX, z - 4, 2.6, cream, ochre); wall(m.minX, z + 2, m.minX, m.maxZ, 2.6, cream, ochre);
      wall(m.maxX, m.minZ, m.maxX, z + 8, 2.6, cream, ochre); wall(m.maxX, z + 14, m.maxX, m.maxZ, 2.6, cream, ochre);
      wall(m.minX, m.maxZ, x - 5, m.maxZ, 2.6, cream, ochre); wall(x + 5, m.maxZ, m.maxX, m.maxZ, 2.6, cream, ochre);
      for (const px of [x - 5, x + 5]) { box(px, 2.6, m.maxZ, 1.2, 5.6, 1.2, red, scene, true); solid(px, m.maxZ, 1.2, 1.2); }
      for (const side of [-1, 1]) { const roof = box(x, 6.2, m.maxZ + side * 1.5, 15, .5, 3.6, ochre, scene, true); roof.rotation.x = side * .3; }
      sign('BUDDHIST MONASTERY', x, 5.2, m.maxZ + .75, 9, .9, '#7a2a1c');
      cylinder(x, 1, z + 24, 1.5, 2, stone); solid(x, z + 24, 3, 3); for (let s = 0; s < 3; s++) cylinder(x - .5 + s * .5, 2.6, z + 24, .06, 1.6, orange);
    }

    // Paya Lebar Quarter: a glass tower on a low podium of shops.
    {
      const t = GEYLANG_TOWER, x = (t.minX + t.maxX) / 2, z = (t.minZ + t.maxZ) / 2, w = t.maxX - t.minX, d = t.maxZ - t.minZ, blue = glass;
      const shop = mat('#3a4448'); shop.userData.nightShopWindow = ['fashion', 'bakery', 'bookshop', 'beauty'];
      box(x, 4, z, w, 8, d, stone, scene, true); solid(x, z, w, d);
      for (let dx = -w / 2 + 4; dx < w / 2 - 2; dx += 6.6) for (const side of [-1, 1]) box(x + dx, 2, z + side * (d / 2 + .05), 5.2, 3.4, .24, shop);
      for (let dz = -d / 2 + 4; dz < d / 2 - 2; dz += 6.6) box(t.minX - .05, 2, z + dz, .24, 3.4, 5.2, shop);
      box(x, 8.3, z, w + 1.6, .5, d + 1.6, zinc);
      box(x + 2, 36, z, w - 12, 56, d - 12, blue, scene, true);
      for (let y = 12; y < 64; y += 4) box(x + 2, y, z, w - 11.6, .35, d - 11.6, white);
      for (const side of [-1, 1]) box(x + 2 + side * (w / 2 - 6), 36, z, .5, 57, d - 13, stone);
      box(x + 2, 64.6, z, w - 14, 1.2, d - 14, zinc);
      const name = sign('PAYA LEBAR QUARTER', t.minX - .2, 6.6, z, 26, 1.8, '#2c5a6e'); if (name) name.rotation.y = -Math.PI / 2;
      sign('PLQ', x, 6.6, t.maxZ + .2, 12, 1.8, '#2c5a6e');
    }

    // Wisma Geylang Serai: a long civic hall under a tiered Malay roof, with a verandah along the bazaar side.
    {
      const g = GEYLANG_WISMA, x = (g.minX + g.maxX) / 2, z = (g.minZ + g.maxZ) / 2, w = g.maxX - g.minX, d = g.maxZ - g.minZ;
      box(x, 6, z, w, 12, d, cream, scene, true); solid(x, z, w, d);
      box(x, 12.3, z, w + 5, .6, d + 5, timber);
      hip(x, 12.6, z, w + 6, 5.4, d + 6, terra); box(x, 18, z, w - 26, 2.4, d - 14, cream); hip(x, 19, z, w - 20, 6.4, d - 8, terra);
      box(x, 5, g.maxZ + 2.4, w, .4, 4.8, timber, scene, true);
      for (let dx = -w / 2 + 2; dx <= w / 2 - 2; dx += 6.6) { box(x + dx, 2.5, g.maxZ + 4.4, .5, 5, .5, timber); solid(x + dx, g.maxZ + 4.4, .6, .6); box(x + dx + 3.3, 4.4, g.maxZ + 4.4, 5.6, .8, .12, wood); }
      for (let dx = -w / 2 + 5; dx <= w / 2 - 5; dx += 6.6) for (const y of [2.4, 8.4]) box(x + dx, y, g.maxZ + .05, 3.2, y < 5 ? 3.6 : 2.6, .24, y < 5 ? dark : shutter[3]);
      for (let dx = -w / 2 + 5; dx <= w / 2 - 5; dx += 6.6) box(x + dx, 8.4, g.minZ - .05, 3.2, 2.6, .24, shutter[3]);
      sign('WISMA GEYLANG SERAI', x, 10.6, g.maxZ + .2, 34, 2, '#7a4a20');
      const north = sign('WISMA GEYLANG SERAI', x, 10.6, g.minZ - .2, 34, 2, '#7a4a20'); if (north) north.rotation.y = Math.PI;
    }

    // Joo Chiat Complex: a pale block of cloth shops under a hipped roof, with a canopy round its foot.
    {
      const c = GEYLANG_COMPLEX, x = (c.minX + c.maxX) / 2, z = (c.minZ + c.maxZ) / 2, w = c.maxX - c.minX, d = c.maxZ - c.minZ, pale = cream, band = tileDark;
      const shop = mat('#3a4448'); shop.userData.nightShopWindow = ['textiles', 'carpets', 'fashion', 'bags'];
      box(x, 7.5, z, w, 15, d, pale, scene, true); solid(x, z, w, d);
      box(x, 4.4, z, w + 5, .4, d + 5, band, scene, true);
      for (let dx = -w / 2 + 3.6; dx < w / 2 - 2; dx += 6.6) for (const side of [-1, 1]) { box(x + dx, 2, z + side * (d / 2 + .05), 5.2, 3.4, .24, shop); box(x + dx, 9.4, z + side * (d / 2 + .05), 3, 5, .22, glass); }
      for (let dz = -d / 2 + 3.6; dz < d / 2 - 2; dz += 6.6) for (const side of [-1, 1]) { box(x + side * (w / 2 + .05), 2, z + dz, .24, 3.4, 5.2, shop); box(x + side * (w / 2 + .05), 9.4, z + dz, .22, 5, 3, glass); }
      box(x, 15.3, z, w + 1.2, .6, d + 1.2, band); hip(x, 15.6, z, w - 6, 6, d - 6, terra);
      const name = sign('JOO CHIAT COMPLEX', x, 12.8, c.minZ - .2, 30, 2, '#8a3c2c'); if (name) name.rotation.y = Math.PI;
      const east = sign('JOO CHIAT COMPLEX', c.maxX + .2, 12.8, z, 30, 2, '#8a3c2c'); if (east) east.rotation.y = Math.PI / 2;
    }

    // The Malay village: timber houses on stilts under steep thatched roofs. A house is walked under between its
    // posts and climbed to by its front steps.
    GEYLANG_VILLAGE_HOUSES.forEach(([hx, hz], n) => {
      const x = hx + 6, z = hz + 4.5;
      for (const dx of [-5.4, 0, 5.4]) for (const dz of [-3.9, 3.9]) { box(x + dx, 1.2, z + dz, .5, 2.4, .5, wood); solid(x + dx, z + dz, .6, .6); }
      box(x, 2.55, z, 12, .3, 9, timber, scene, true);
      box(x, 4.3, z, 11.2, 3.2, 8.2, [timber, pastel[1], pastel[2], timber, pastel[4], pastel[5]][n], scene, true);
      (scene.userData.traversalObstacles ??= []).push({ minX: x - 6, maxX: x + 6, minZ: z - 4.5, maxZ: z + 4.5, minY: 2.4, maxY: 9 });
      for (const side of [-1, 1]) { const roof = box(x, 7.2, z + side * 2.6, 13.4, .35, 6.6, attap, scene, true); roof.rotation.x = side * .68; }
      for (const end of [-1, 1]) for (let t = 0; t < 3; t++) box(x + end * 5.5, 6.1 + t * .9, z, .3, .9, 6.4 - t * 2.1, timber);
      for (const dx of [-3.4, 3.4]) box(x + dx, 4.5, z - 4.15, 1.6, 1.6, .16, shutter[n % 4]);
      box(x, 4, z - 4.15, 1.4, 2.6, .16, wood);
      // Front steps down to the yard, on the north side.
      for (let s = 0; s < 4; s++) box(x, .3 + s * .6, z - 7 + s * .7, 2.4, .6, .8, wood);
      low(x, z - 6, 2.4, 2.8, 1.4);
    });

    // Old Airport Road food centre: one flat roof on columns, a line of stalls down each long side.
    {
      const c = GEYLANG_FOOD_CENTRE, x = (c.minX + c.maxX) / 2, z = (c.minZ + c.maxZ) / 2, w = c.maxX - c.minX - 6, d = c.maxZ - c.minZ - 6;
      box(x, 6.3, z, w + 3, .5, d + 3, concrete, scene, true); box(x, 6.9, z, w - 8, .8, d - 12, zinc);
      for (let dx = -w / 2 + 1; dx <= w / 2 - 1; dx += (w - 2) / 4) for (const dz of [-d / 2 + 1, 0, d / 2 - 1]) if (dz || Math.abs(dx) > w / 4) { box(x + dx, 3, z + dz, .8, 6, .8, concrete); solid(x + dx, z + dz, .9, .9); }
      for (const side of [-1, 1]) for (let n = 0; n < 8; n++) {
        if (n === 3 || n === 4) continue;
        const sx = x - w / 2 + 5.4 + n * 6.6, sz = z + side * (d / 2 - 3.2);
        box(sx, 1.5, sz, 5.6, 3, 3.6, facade[(n + (side > 0 ? 3 : 0)) % facade.length], scene, true); solid(sx, sz, 5.8, 3.8);
        box(sx, 3.5, sz - side * 1.9, 5.8, .9, .3, [lacquer, teal, orange, jade][n % 4]); box(sx, 1.9, sz - side * 1.85, 4, 1.2, .2, dark);
      }
      const name = sign('OLD AIRPORT ROAD FOOD CENTRE', x, 7.9, c.minZ + 2.2, 36, 1.6, '#2f5a3c'); if (name) name.rotation.y = Math.PI;
    }

    // The badminton hall: a long hall under a curved zinc roof, with a porch on Guillemard Road.
    {
      const b = GEYLANG_BADMINTON, x = (b.minX + b.maxX) / 2, z = (b.minZ + b.maxZ) / 2, w = b.maxX - b.minX, d = b.maxZ - b.minZ;
      box(x, 4.5, z, w, 9, d, cream, scene, true); solid(x, z, w, d);
      const roof = new THREE.Mesh(geo(new THREE.CylinderGeometry(d / 2 + .8, d / 2 + .8, w + 2, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2)), zinc);
      roof.position.set(x, 9, z); roof.scale.y = .42; roof.castShadow = true; scene.add(roof);
      for (const end of [-1, 1]) [[d - 3, 9.9], [d - 9, 11.7], [d - 17, 13.4], [d - 26, 14.8]].forEach(([span, y]) => box(x + end * (w / 2 - .3), y, z, .6, 1.8, span, cream));
      for (let dx = -w / 2 + 5; dx <= w / 2 - 5; dx += 7) for (const side of [-1, 1]) box(x + dx, 5.6, z + side * (d / 2 + .05), 3, 3.4, .24, glass);
      box(x, 4.3, b.minZ - 2.6, 16, .4, 5.4, concrete, scene, true); for (const dx of [-7, 7]) { box(x + dx, 2.1, b.minZ - 4.8, .6, 4.2, .6, concrete); solid(x + dx, b.minZ - 4.8, .7, .7); }
      box(x, 1.7, b.minZ - .05, 6, 3.4, .24, dark);
      const name = sign('BADMINTON HALL', x, 6.9, b.minZ - .2, 20, 1.8, '#2b4f6e'); if (name) name.rotation.y = Math.PI;
    }
  }

  // Rain trees in the riverside park, and a clipped hedge where it meets Guillemard Road.
  for (const [x, z] of [[-196, 70], [-184, 104], [-166, 128], [-146, 172], [-160, 150]] as const) shade('rain-tree', x, z, 12);
  box(-160, .5, 112.5, 9, 1, 1.2, leaf); low(-160, 112.5, 9, 1.2, 1);

  mosque(GEYLANG_MOSQUE.x, GEYLANG_MOSQUE.z);
  temple(GEYLANG_TEMPLE.x, GEYLANG_TEMPLE.z);
  marketHall(GEYLANG_MARKET.x, GEYLANG_MARKET.z);
  kopitiam();
  landmarks();
  for (const row of GEYLANG_ROWS) terrace(row);
  furnish();

  // Levolution (docs/LEVOLUTION.md): the lorongs' substation, in the corner of the yard where Lorong Bachok crosses
  // between Lorong 9 and Lorong 15.
  stageSubstation(kit, 'substation', -77, -49.4);

  const pedestrians = ['#e9e7d8', '#6d90a0', '#b0644a', '#5b8a4c'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-60 + index * 24, 17, shirt, skin, dark), walker(160 + index * 20, -42, shirt, skin, dark)]);
  const car = kit.car(mat('#87a09a'), glass, mat('#d9d4c4'), dark);
  const stamps = stampRings(GEYLANG_STAMPS, orange);
  scene.userData.districtFeatures = ['lorong-comb', 'bowed-main-road', 'party-wall-terraces', 'five-foot-way-piers', 'vented-parapets', 'back-lanes', 'ribbed-dome-drum', 'swallowtail-ridge', 'open-sided-kopitiam', 'upswept-gable-ends', 'tiered-malay-roof', 'stilt-houses', 'river-bank-walk', 'railway-viaduct', 'curved-hall-roof'];
  scene.userData.referenceFeatures = ['lorong24a-clay-pitched-terrace-roofs', 'lorong24a-window-air-conditioners-awnings'];
  joinPieces();

  const hall = GEYLANG_MARKET, floorColor = '#c8bdaa';
  return withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = 156 + ((time * 1.2 + index * 23) % 86); person.rotation.y = -Math.PI / 2; }
        else { person.position.x = -84 + ((time * 1.4 + index * 31) % 50); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [{
    id: 'serai-market', name: 'Geylang Serai market and food gallery',
    note: 'Authored connected playable interior in a compressed landmark footprint; not a surveyed interior or a reference-verified layout.',
    floors: [
      { id: 'food-north', x: hall.x, z: hall.z - 13, y: 4.8, width: 66, depth: 10, color: floorColor },
      { id: 'food-south', x: hall.x, z: hall.z + 13, y: 4.8, width: 66, depth: 10, color: floorColor },
      { id: 'food-west', x: hall.x - 25, z: hall.z, y: 4.8, width: 16, depth: 16, color: floorColor },
      { id: 'food-east', x: hall.x + 25, z: hall.z, y: 4.8, width: 16, depth: 16, color: floorColor },
    ],
    connections: [
      { id: 'east-stair', from: { x: hall.x, z: hall.z - 3, y: 0 }, to: { x: hall.x + 17, z: hall.z - 3, y: 4.8 }, width: 4, stairs: true },
      { id: 'west-stair', from: { x: hall.x, z: hall.z + 3, y: 0 }, to: { x: hall.x - 17, z: hall.z + 3, y: 4.8 }, width: 4, stairs: true },
    ],
    fixtures: [-14, 14].flatMap(dz => [-25, -10, 10, 25].map(dx => ({ x: hall.x + dx, z: hall.z + dz, y: 5.45, width: 3, height: 1.3, depth: 2.5, color: '#2f7b84', solid: true }))),
  }]);

  /** What stands on the ground of each place: tables and stools, stalls, the bazaar, the river's furniture, the
   * village's palms and fences, the cars, courts and trees. */
  function furnish() {
    /** Points along a street's centre line every `step` metres, each with the way the street runs there. */
    const stationsOf = (id: string, step: number) => {
      const line = planPath(geylangStreet(id)), out: { x: number; z: number; dx: number; dz: number }[] = []; let walked = 0, next = 0;
      for (let i = 1; i < line.length; i++) {
        const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
        while (next <= walked + length) { const t = (next - walked) / length; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / length, dz: (bz - az) / length }); next += step; }
        walked += length;
      }
      return out;
    };
    /** A stall under a striped awning, its counter facing +z of its frame. */
    const stall = (x: number, z: number, yaw: number, index: number, goods: THREE.Material = orange) => {
      const f = frame(x, z, yaw), i = ((index % 64) + 64) % 64;
      f.b(0, 1.05, 0, 4.6, 2.7, 2.2, facade[i % facade.length]); f.s(0, 0, 4.8, 2.4);
      f.b(0, 2.5, 1.3, 5, .28, .7, wood);
      for (const dx of [-1.5, 0, 1.5]) f.b(dx, 2.75, .8, 1.1, .5, .8, dx ? goods : canvas[(i + 2) % canvas.length]);
      f.b(0, 3.7, 1.5, 5.2, .16, 3.2, canvas[i % canvas.length], true, .32);
      for (const dx of [-2.4, 2.4]) f.c(dx, 1.7, 2.9, .07, 3.4, dark);
    };
    const bench = (x: number, z: number, w: number, d: number) => { box(x, .45, z, w, .9, d, wood); low(x, z, w, d, .9); };
    /** A parked car: a body and a cabin, as tall as a crouching player. */
    const parked = (x: number, z: number, turned: boolean, n: number) => {
      const w = turned ? 4.2 : 1.8, d = turned ? 1.8 : 4.2, paint = [canvas[0], canvas[4], dark, canvas[2], stone, canvas[3]][n % 6];
      box(x, .75, z, w, 1, d, paint, scene, true); box(x, 1.5, z, turned ? 2.3 : 1.6, .6, turned ? 1.6 : 2.3, glass); low(x, z, w, d, 1.8);
    };
    /** A string of lamps between two points. */
    const lamps = (x0: number, z0: number, x1: number, z1: number, y = 5.4) => {
      const f = along([x0, z0], [x1, z1]); f.b(f.length / 2, y, 0, f.length, .05, .05, dark);
      for (let u = 1.5; u < f.length - 1; u += 3) { const [bx, bz] = f.at(u, 0); blob(bx, y - .2, bz, .2, .2, .2, orange); }
    };
    /** A strip of grass along one side of a street with trees on it. */
    const verge = (id: string, side: 1 | -1, off: number, keep: (p: { x: number; z: number }) => boolean, species: readonly PlantSpecies[], every: number, width = 2.2) => {
      const line = stationsOf(id, 2).map(p => ({ x: p.x - p.dz * off * side, z: p.z + p.dx * off * side })).filter(keep);
      if (line.length < 3) return;
      flat(planRibbon(line.map(p => [p.x, p.z] as const), width), lawn, -.07);
      line.forEach((p, i) => { if (i % every === Math.floor(every / 2)) shade(species[Math.floor(i / every) % species.length], p.x, p.z, 11); });
    };

    // The yard on Lorong Bachok, open to Lorong 9 on one side and Lorong 15 on the other: a durian seller's lorry, a
    // drinks stall, two tables and a rain tree. Its middle is kept clear.
    box(-95.6, 1.5, -37.4, 2.4, 3, 4.6, canvas[3], scene, true); box(-95.6, 1.2, -34, 2.2, 2.4, 1.8, white, scene, true); solid(-95.6, -36.6, 2.5, 7); for (const [dx, dz] of [[-.5, -1], [.4, 0], [-.3, 1], [.5, -1.6]] as const) blob(-95.6 + dx, 3.2, -38 + dz, .34, .3, .34, durian);
    stall(-80, -34.6, 0, 6, canvas[1]); table(-80, -40.6, 1); table(-93.4, -51.4, 0); shade('rain-tree', -86.5, -53.6, 11);

    // Levolution (docs/LEVOLUTION.md): a steel awning on the pavement in front of the kopitiam comes down, and a rain
    // tree by the temple's wall falls across Geylang Road.
    stageCanopy(kit, 'kopitiam-awning', 0, 18.8, 12, 2.6);
    stageTree(kit, 'road-tree', 30, 19.5, Math.PI, 12);

    // The kopitiam: four marble tables under the roof, towards the stalls. The street's own tables are along the front.
    for (const [x, z, n] of [[-8.5, 26.7, 0], [8.5, 26.7, 1], [-6, 41.5, 1], [6, 41.5, 0]] as const) table(x, z, n);
    // Two drinks stalls stand inside the front, one each side of the way in, and a tall fridge at each end of the
    // back stalls, so the middle of the floor is a room and not a view from the road. The tables stand hard against
    // the stalls: a table a step away from a wall is a corner a bot cannot slide out of.
    for (const side of [-1, 1]) {
      box(side * 7.5, 1.35, 24.4, 6, 2.7, 2.2, facade[side > 0 ? 1 : 3], scene, true); solid(side * 7.5, 24.4, 6, 2.2); box(side * 7.5, 2.95, 25.7, 6.2, .5, .3, side > 0 ? teal : lacquer); box(side * 7.5, 1.9, 25.55, 4, 1.2, .2, dark);
      box(side * 11.7, 1.2, 40.2, 1.5, 2.4, 5, white, scene, true); solid(side * 11.7, 40.2, 1.5, 5.2); box(side * 10.9, 1.3, 40.2, .12, 2, 4.4, glass);
    }

    // Durian stalls along Sims Avenue, in front of the monastery and the field: a counter of fruit under an awning,
    // a heap of durians on a low table in front, crates beside, and a string of lamps from stall to stall.
    [18, 54, 76, 96, 114].forEach((x, i) => {
      stall(x, -120.6, 0, i * 3 + 1, durian);
      box(x + (i % 2 ? 3.6 : -3.6), .45, -118.4, 2.2, .9, 1.4, wood); low(x + (i % 2 ? 3.6 : -3.6), -118.4, 2.2, 1.4, 1.2);
      for (const [dx, dz] of [[-.6, -.3], [0, .3], [.6, -.2], [0, -.3]] as const) blob(x + (i % 2 ? 3.6 : -3.6) + dx, 1.12, -118.4 + dz, .32, .3, .32, durian);
      for (let c = 0; c < 2; c++) box(x - (i % 2 ? 3.4 : -3.4), .3 + c * .6, -120.6, 1.1, .6, 1, c ? canvas[1] : wood);
    });
    lamps(46, -117.4, 122, -117.4, 4.6);

    // The bazaar: a line of stalls down each side of the walk, out of step, with two across it so nobody sees its
    // length; strings of lamps from side to side; and a dining tent on the market's side.
    [160, 170, 180, 190, 210, 220, 230, 240].forEach((x, i) => stall(x, -53.2, 0, i + 2, i % 2 ? canvas[2] : orange));
    [165, 175, 185, 219, 229, 239].forEach((x, i) => stall(x, -34.8, Math.PI, i + 5, i % 2 ? orange : canvas[3]));
    stall(182, -45.6, Math.PI / 2, 11, canvas[1]); stall(224, -42.4, -Math.PI / 2, 14, canvas[2]);
    for (let x = 158; x <= 242; x += 14) lamps(x, -51, x, -37, 5.6);
    // Levolution (docs/LEVOLUTION.md): the dining tent over the long tables comes down.
    stageCanopy(kit, 'bazaar-tent', 202, -35.5, 10, 8);
    // Two carts stand off the walk's middle line between the stalls that cross it, so its length is not one view.
    for (const [x, z, n] of [[195, -40, 1], [213, -47, 3]] as const) { box(x, 1.1, z, 2.2, 2.2, 1.4, canvas[n], scene, true); solid(x, z, 2.2, 1.4); box(x, 2.5, z, 3, .16, 2.2, canvas[(n + 1) % 5]); }
    for (const dx of [-3, 3]) { box(202 + dx, .8, -35.5, 1.1, .12, 6, wood); low(202 + dx, -35.5, 1.1, 6, .9); for (const side of [-1, 1]) box(202 + dx + side, .45, -35.5, .4, .1, 6, wood); }
    {
      const arch = frame(149, -44, Math.PI / 2);
      for (const u of [-4.4, 4.4]) { arch.b(u, 3, 0, .9, 6, .9, jade, true); arch.s(u, 0, .9, .9); }
      arch.b(0, 6.4, 0, 10.6, .8, 1, gold, true); arch.b(0, 7.2, 0, 7, .6, .8, jade);
      const name = sign('SELAMAT HARI RAYA', 148.4, 6.4, -44, 8.6, .7, '#2f6b52', '#f6e7b8'); if (name) name.rotation.y = -Math.PI / 2;
    }
    // Wisma Geylang Serai: palms along its Sims Avenue side. Paya Lebar Quarter: two lawns with trees and benches.
    for (let x = 170; x <= 230; x += 20) { kit.palm('royal', x, -96.6, 9); solid(x, -96.6, .9, .9); }
    for (const [x, z] of [[163, -164], [178, -156], [163, -136], [178, -128]] as const) shade('yellow-rain-tree', x, z, 9);
    for (const z of [-146, -120]) bench(170, z, 6, 1.2);

    // The Malay village: coconut palms, clumps of ginger by the steps, a low fence on the road sides with gaps, a
    // gate on the complex's side, a well and a hen house.
    for (const [x, z] of [[153, 116], [199, 118], [154, 144], [182, 146], [200, 149], [155, 172], [172, 170], [200, 177], [176, 199], [198, 201]] as const) { kit.palm('coconut', x, z, 9 + (x % 3)); solid(x, z, .8, .8); }
    GEYLANG_VILLAGE_HOUSES.forEach(([hx, hz]) => kit.plant('heliconia', hx + 2.6, hz - 1.6, 2.2));
    for (const [z0, z1] of [[114, 140], [146, 170], [176, 202]] as const) { box(151, .55, (z0 + z1) / 2, .25, 1.1, z1 - z0, timber); low(151, (z0 + z1) / 2, .25, z1 - z0, 1.1); }
    for (const [x0, x1] of [[152, 172], [180, 201]] as const) { box((x0 + x1) / 2, .55, 203.4, x1 - x0, 1.1, .25, timber); low((x0 + x1) / 2, 203.4, x1 - x0, .25, 1.1); }
    for (const x of [172.6, 179.4]) { box(x, 2.2, 111.6, .6, 4.4, .6, timber, scene, true); solid(x, 111.6, .6, .6); }
    box(176, 4.7, 111.6, 9.4, .5, .9, attap, scene, true);
    { const name = sign('KAMPUNG MELAYU', 176, 3.9, 111.2, 6, .8, '#5a3a22', '#f6e7b8'); if (name) name.rotation.y = Math.PI; }
    cylinder(193, .5, 172, 1.2, 1, stone); solid(193, 172, 2.4, 2.4); box(193, 2.3, 172, 3, .2, 3, attap); for (const dx of [-1.3, 1.3]) box(193 + dx, 1.2, 172, .16, 2.4, .16, timber);
    box(154.6, .7, 160, 1.4, 1.4, 2.2, timber); low(154.6, 160, 1.4, 2.2, 1.4);
    // A woodshed on the north side of the middle yard and a kitchen lean-to on its south, each as tall as a door, so
    // the yard between them is a room and not seen from the yards either side.
    box(177, 1.4, 141.4, 7, 2.8, 2.4, timber, scene, true); solid(177, 141.4, 7, 2.4); box(177, 2.95, 141.4, 7.8, .2, 3.2, attap); for (const dx of [-2, 0, 2]) box(177 + dx, .5, 142.8, 1.2, 1, .5, wood);
    box(177.5, 1.5, 159.6, 8, 3, 2.6, pastel[2], scene, true); solid(177.5, 159.6, 8, 2.6); box(177.5, 3.15, 159.6, 8.8, .2, 3.4, attap); box(177.5, 1.8, 158.25, 1.4, 1.2, .14, shutter[1]);
    // Levolution (docs/LEVOLUTION.md): an old tree by Joo Chiat Road comes down across the village's middle yard.
    stageTree(kit, 'village-tree', 196, 146, -Math.PI / 2, 12);
    for (const [x, z] of [[158, 109.2], [170, 109.6], [184, 109.2], [196, 109.6]] as const) shade('rain-tree', x, z, 10);

    // The river: benches on the bank, a verge of grass and trees on the landward side of the walk, and food stalls
    // with their tables in the park.
    verge('river-walk', 1, 4.6, p => p.z < -84 && p.z > -200, ['rain-tree', 'tembusu'], 12);
    verge('river-walk', 1, 4.6, p => p.z > -2 && p.z < 14, ['rain-tree'], 6);
    stationsOf('river-walk', 44).forEach(p => { if (p.z < 14 || p.z > 50) { const f = frame(p.x, p.z, Math.atan2(-p.dz, p.dx)); f.b(0, .45, 3.3, 4, .9, 1, wood); f.s(0, 3.3, 4, 1, .9); } });
    [[-187, 92], [-180, 106], [-170, 120], [-160, 134]].forEach(([x, z], i) => { stall(x, z, -Math.PI / 2, i * 5 + 3); table(x - 6.5, z + 3, i); });
    // The bus terminal: a ticket kiosk, and bollards along the Sims Avenue side.
    { const t = GEYLANG_TERMINAL; box(t.maxX - 3.6, 1.5, t.minZ + 3.6, 3.2, 3, 3.2, canvas[4], scene, true); solid(t.maxX - 3.6, t.minZ + 3.6, 3.2, 3.2); box(t.maxX - 3.6, 3.2, t.minZ + 3.6, 4.2, .25, 4.2, white); box(t.maxX - 3.6, 2, t.minZ + 5.3, 1.8, 1, .2, dark); }

    // Sims Drive flats: a ball court between the blocks with a hoop at each end and a low fence down its sides, a
    // lawn with trees, a coffee-shop pavilion and a playground.
    flat([[-164, -159], [-142, -159], [-142, -145], [-164, -145]], layer('#4c8ca0', 4), .014);
    for (const x of [-163.6, -142.4]) { box(x, 1.6, -152, .3, 3.2, .3, steel); solid(x, -152, .4, .4); box(x + (x < -150 ? .7 : -.7), 3.1, -152, 1.2, 1, .1, white); }
    for (const z of [-159.6, -144.4]) for (const [x0, x1] of [[-164, -156], [-150, -142]] as const) { box((x0 + x1) / 2, .55, z, x1 - x0, 1.1, .2, steel); low((x0 + x1) / 2, z, x1 - x0, .2, 1.1); }
    for (const [x, z] of [[-161, -170], [-145, -171]] as const) shade('tembusu', x, z, 11);
    box(-153, 3.6, -134, 15, .3, 8.4, zinc, scene, true); for (const dx of [-6.8, 6.8]) for (const dz of [-3.6, 3.6]) { box(-153 + dx, 1.8, -134 + dz, .4, 3.6, .4, concrete); solid(-153 + dx, -134 + dz, .5, .5); }
    for (const dx of [-3.6, 3.6]) table(-153 + dx, -134, dx > 0 ? 1 : 0);
    box(-120, 1.2, -135, 3, 2.4, 3, canvas[1], scene, true); solid(-120, -135, 3, 3); box(-120, 2.7, -135, 3.6, .3, 3.6, canvas[2]); box(-116.6, .8, -135, 3.6, .2, 1, canvas[4]).rotation.z = -.42;

    // The car park north of Sims Avenue, behind the rows: two lines of cars.
    flat([[-96, -176], [-54, -176], [-54, -143], [-96, -143]], tarmac, .014);
    [-92, -85, -71, -64].forEach((x, n) => parked(x, -171.5, false, n)); [-92, -78, -71, -57].forEach((x, n) => parked(x, -147.5, false, n + 3));
    for (let x = -95.5; x <= -54; x += 3.5) for (const z of [-171.5, -147.5]) box(x, .03, z, .12, .02, 4.6, white);

    // The monastery's court: two old trees, two stone lions at the gate.
    { const m = GEYLANG_MONASTERY; for (const x of [m.minX + 6, m.maxX - 6]) shade('tembusu', x, m.maxZ - 7, 12); for (const dx of [-7.4, 7.4]) { box((m.minX + m.maxX) / 2 + dx, .9, m.maxZ + 1, 1.2, 1.8, 1.6, stone); low((m.minX + m.maxX) / 2 + dx, m.maxZ + 1, 1.2, 1.6, 1.8); } }
    // The field: rain trees down its two long sides. The middle is the practice range.
    for (const z of [-176, -152, -128]) for (const x of [74.6, 119.4]) if (x < 100 || z < -140) shade('rain-tree', x, z, 12);

    // The mosque: palms at the forecourt's corners, shoe racks either side of the door, a strip of grass with a bench.
    { const { x, z } = GEYLANG_MOSQUE;
      for (const dx of [-22, 18]) { kit.palm('royal', x + dx, z - 33.5, 9.4); solid(x + dx, z - 33.5, 1, 1); }
      for (const side of [-1, 1]) { box(x + side * 7, .65, z - 28.9, 5, 1.3, .9, wood); low(x + side * 7, z - 28.9, 5, .9, 1.5); for (let n = 0; n < 4; n++) box(x + side * 7 - 1.8 + n * 1.2, 1.45, z - 29.2, .7, .22, .3, canvas[(n + 1) % 5]); }
      bench(x - 22.6, z - 2, 1.2, 6);
    }
    // The temple: two stone lions at its gate, hard against the low wall so that nobody is caught behind one, and an old tree in the back corner of the court.
    { const { x, z } = GEYLANG_TEMPLE; for (const dx of [-8.4, 8.4]) { box(x + dx, .9, z - 38.3, 1.2, 1.8, 1.6, stone); low(x + dx, z - 38.3, 1.2, 1.6, 1.8); } shade('tembusu', x + 19.5, z + 31, 12); }

    // The food centre: two lines of tables between the stalls.
    for (const x of [-121, -112, -103, -93, -84, -75]) for (const z of [172.5, 181.5]) table(x, z, Math.abs(x) % 2);
    // The green: rain trees round its edge and two benches.
    for (const [x, z] of [[-42, 169], [-20, 200], [4, 168.5], [30, 198], [-43, 196], [32, 171]] as const) shade('rain-tree', x, z, 12);
    bench(-6, 201, 5, 1.2); bench(18, 167.5, 5, 1.2);

    // Verges: rain trees on Paya Lebar Road's west side and between the complex and the village, tembusu under the
    // railway and yellow rain trees along the south edge.
    for (let z = 30; z <= 130; z += 25) shade('rain-tree', 121.4, z, 12);
    for (let x = -190; x <= 240; x += 38) if (Math.abs(x + 30) > 14 && Math.abs(x - 139) > 14) shade('tembusu', x, -205, 11);
    for (let x = -56; x <= 44; x += 25) shade('yellow-rain-tree', x, 203, 9);
    // The yard on Lorong 15: grass under two rain trees.
    for (const z of [-64, -44]) shade('rain-tree', -54, z, 11);
  }
}
