import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KATONG_JOO_CHIAT_STAMPS } from '../data/region-stamps';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageFlood, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import type { PlantSpecies } from './plant-species';
import { katongStreet, KATONG_AREAS, KATONG_BUNGALOW_HOUSES, KATONG_BUNGALOWS, KATONG_CAR_PARK, KATONG_CHURCH, KATONG_FIELD, KATONG_FLATS, KATONG_FOOD_CENTRE, KATONG_GARDEN, KATONG_HINDU_TEMPLE, KATONG_HOTEL, KATONG_I12, KATONG_I12_COURT, KATONG_KUAN_IM, KATONG_LAKSA, KATONG_LAND, KATONG_MOSQUE, KATONG_PARKWAY, KATONG_POCKET, KATONG_RED_HOUSE, KATONG_ROWS, KATONG_ROXY, KATONG_STATION, KATONG_STREETS, KATONG_VILLA, KATONG_YARD, type KatongHouse, type KatongRow } from './katong-joo-chiat-layout';

export { KATONG_MAP_ROADS as KATONG_JOO_CHIAT_MAP_ROADS } from './katong-joo-chiat-layout';
/** On Koon Seng Road at the Joo Chiat Road end, looking east down the two pastel rows. */
export const KATONG_JOO_CHIAT_SPAWN = { x: -38, z: -53, yaw: -Math.PI / 2 };
export const KATONG_JOO_CHIAT_BOUNDS = { minX: -265, maxX: 265, minZ: -210, maxZ: 210 };

/**
 * An authored, compressed Katong and Joo Chiat, built to the `streets` plan (docs/KATONG-JOO-CHIAT.md): Joo Chiat
 * Road runs down from Geylang Serai to East Coast Road, Koon Seng Road's two pastel terraces face each other behind
 * front gardens, Joo Chiat Place, Joo Chiat Terrace, Tembeling Road and Everitt Road lie between them and Still Road,
 * Dunman Road crosses the middle, and East Coast Road bows along the south. Drawn from general knowledge and
 * compressed; no reference image informed any of it, and the temples, the mosque and the church are generic.
 */
export function buildKatongJooChiatScene() {
  const kit = createSceneKit({ look: 'heritage',
    background: '#d6dfdc', fogNear: 300, fogFar: 900,
    sun: { x: 120, y: 200, z: 130 }, shadow: { extent: 270, far: 680 },
    hemisphere: { sky: '#f6f6ee', ground: '#78715f', intensity: 1.78 },
  });
  const { scene, box, cylinder, blob, solid, sign, walker, stampRings, mat, geo } = kit;

  const white = mat('#efeadb'), paving = mat('#b9b3a6'), plaster = mat('#e9e2d0'), cream = mat('#e6dcc2'), stone = mat('#b6b4ab'), concrete = mat('#a9a89e'), dark = mat('#36434a');
  const wood = mat('#7b6148'), zinc = mat('#a0a7a5', 0.34, 0.5), steel = roundMetalBars(mat('#b0b8bb', 0.28, 0.55));
  const glass = mat('#6d90a0', 0.24, 0.3), terra = mat('#b0644a'), tileDark = mat('#8a4b38');
  const jade = mat('#2f6b52'), lacquer = mat('#b0412f'), gold = mat('#c59a34', 0.42, 0.55), teal = mat('#3a9aa2');
  const leaf = mat('#48733f'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const facade = ['#e3d6b4', '#a9c4b8', '#dcbfa6', '#9fb4c6', '#cfa79b', '#d6cf9c'].map(color => mat(color));
  const pastel = ['#f2c3cc', '#bfe3d4', '#f6e2a0', '#c9d9f2', '#e1c8ec', '#f7d2b0'].map(color => mat(color));
  const shutter = ['#2f6b52', '#9c3a2e', '#2b4f6e', '#3a9aa2'].map(color => mat(color));
  const canvas = ['#f1ecdc', '#d6a12d', '#b23a48', '#3f8f6b', '#2f6b9c'].map(color => mat(color));
  /** Every shophouse's front is a shop window after dark (world-night-lights SHOP_LAYOUTS). */
  const shopfront = mat('#39464a'); shopfront.userData.nightShopWindow = ['kopitiam', 'kueh', 'tailor', 'florist'];
  const mallfront = mat('#3a4448'); mallfront.userData.nightShopWindow = ['fashion', 'bakery', 'bookshop', 'beauty'];

  // Ground. The land is one sheet, and every patch and street of the layout is laid flat on it: planting, squares,
  // pavements, then the carriageways and lanes. Nothing here collides.
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const lawn = layer('#8aa06c', 1), square = layer('#c9bfa9', 2), pavement = layer('#c4bcab', 3), laneGround = layer('#aea491', 4), tarmac = layer('#565c5f', 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  {
    const ground = new THREE.Mesh(geo(new THREE.ShapeGeometry(shapeOf(KATONG_LAND)).rotateX(-Math.PI / 2)), paving);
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
  for (const area of KATONG_AREAS) flat(planOutline(area), area.kind === 'planting' ? lawn : square, area.kind === 'planting' ? -.07 : .004);
  for (const street of KATONG_STREETS) if (streetPavement(street)) flat(planRibbon(planPath(street), street.width + streetPavement(street) * 2), pavement, .008);
  for (const street of KATONG_STREETS) flat(planRibbon(planPath(street), street.width), street.kind === 'road' ? tarmac : laneGround, street.kind === 'road' ? .02 : .012);
  // A broken centre line down each road wide enough for two lanes.
  for (const street of KATONG_STREETS) if (street.kind === 'road' && street.width >= 8) {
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
  type Frame = ReturnType<typeof frame>;
  /** The frame whose front runs from `a` to `b`: the front faces the right of travel on the map. */
  const along = (a: PlanPoint, b: PlanPoint) => ({ ...frame(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), length: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. */
  const shade = (species: PlantSpecies, x: number, z: number, height: number) => { kit.plant(species, x, z, height); solid(x, z, .9, .9); };
  /** A low thing to crouch behind: it stops a walker and a low shot, and is seen and shot over. */
  const low = (x: number, z: number, w: number, d: number, h: number) => kit.obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: 0, maxY: h });
  const stoolRed = mat('#c23a2e'), stoolBlue = mat('#2f6b9c');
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
  /** A bicycle standing along a frame's x: two wheels and a bar. */
  const bicycle = (f: Frame, px: number, pz: number) => {
    for (const dx of [-.55, .55]) { const wheel = f.c(px + dx, .36, pz, .36, .05, dark); wheel.rotation.order = 'YXZ'; wheel.rotation.y = f.yaw; wheel.rotation.x = Math.PI / 2; }
    f.b(px, .62, pz, 1.1, .07, .07, steel); f.b(px + .45, .85, pz, .07, .5, .4, steel); f.b(px - .4, .8, pz, .26, .08, .2, dark);
  };
  /** A potted plant: a clay pot and a clump of leaves. */
  const pot = (f: Frame, px: number, pz: number, tall = false) => { f.b(px, .3, pz, .5, .6, .5, terra); f.b(px, tall ? 1.15 : .85, pz, .7, tall ? 1.2 : .6, .7, leaf); f.s(px, pz, .6, .6, tall ? 1.6 : 1.1); };

  // What a visitor reads on these streets, on a board over the five-foot way.
  const TRADES: readonly (readonly [string, string])[] = [['KATONG LAKSA', '#a5332a'], ['NYONYA KUEH', '#3d6b24'], ['KOPI & KAYA TOAST', '#5a3a22'], ['PERANAKAN TILES', '#2f5a7a'], ['POPIAH', '#8a5a1f'], ['BEADED SLIPPERS', '#7a1f4a'], ['BAKERY', '#9c4a2f'], ['TAILOR', '#3a4a55'], ['TAU KWA PAU', '#6b4a1f'], ['CAFE', '#2f5a3c'], ['BICYCLES', '#4a3a6e'], ['PROVISIONS', '#4f7a2a']];
  const boards = new Map<number, THREE.Mesh>();
  /** Boards of one trade share a panel, so a district of names costs a dozen textures. */
  function board(index: number, x: number, z: number, yaw: number, y = 4.95) {
    const key = ((index % TRADES.length) + TRADES.length) % TRADES.length, [text, color] = TRADES[key], first = boards.get(key);
    const panel = first ? first.clone() : sign(text, x, y, z, 5, .8, color, '#f6e7b8');
    if (first) scene.add(panel); else boards.set(key, panel);
    panel.position.set(x, y, z); panel.rotation.y = yaw;
  }
  /** The shops a visitor would look for by name: their paint, their board and what is on their walk. */
  const kimGreen = mat('#8fbf95'), bebeBlue = mat('#45aab4');
  const NAMED: Record<KatongHouse, { body: THREE.Material; text: string; color: string }> = {
    'kim-choo': { body: kimGreen, text: 'KIM CHOO KUEH CHANG', color: '#2f6b3c' },
    'rumah-bebe': { body: bebeBlue, text: 'RUMAH BEBE', color: '#1f5f6b' },
    'antique-house': { body: pastel[2], text: 'KATONG ANTIQUE HOUSE', color: '#6b4a1f' },
  };

  /**
   * A row of two-storey terraces along a frontage that may bend. Each house is a painted front between party walls,
   * with clay roofs pitched behind a parapet; the ground floor is set back behind piers, so the front of the row is a
   * covered five-foot way. A main road's row (`shop`) is shophouses: a shop window, a name board, a sign hung out
   * over the road. A side street's row (`home`) is houses: a door and a shuttered window, a vented parapet and a
   * small tiled awning. Koon Seng Road's rows (`ornate`) are pastel, with three tall shuttered windows under white
   * fanlights, a band of tiles under them and along the foot of the wall, and a strip of front garden behind a low
   * wall with gate posts. Where two stretches meet, a turned box closes the gap behind the corner. A stretch may
   * have a plain rear block.
   */
  function terrace(row: KatongRow) {
    const depth = row.depth, shop = row.kind === 'shop', ornate = row.kind === 'ornate', tall = shop ? 10.7 : ornate ? 10.3 : 9.8, fronts = shop ? facade : pastel;
    let house = Math.abs(Math.round(row.points[0][0] / 7 + row.points[0][1] / 5)), ordinal = 0, lastNamed: KatongHouse | undefined;
    for (let i = 1; i < row.points.length; i++) {
      const f = along(row.points[i - 1], row.points[i]), count = Math.max(1, Math.round(f.length / (shop ? 7 : 5.8))), width = f.length / count, back = row.backs[i - 1] ?? 0;
      f.s(f.length / 2, -depth / 2, f.length, depth);
      // The rear block runs into the houses, so no two faces meet flush. Heights step a few centimetres from piece to
      // piece so that where two overlap at a bend no two faces of different paint lie in one plane.
      if (back) { f.b(f.length / 2, 4.13, -depth - back / 2 + .3, f.length - .8, 8.5 + (i % 4) * .12, back + .6, plaster, true); f.s(f.length / 2, -depth - back / 2, f.length - .8, back); }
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
        f.b(n * width, tall / 2 + .35, -depth / 2 + .2, .5, tall + 1.9, depth + .5, cream, true);
        if (n || i === 1) { f.b(n * width, 1.95, 3.7, .5, 4.3, .5, cream); f.s(n * width, 3.7, .6, .6); }
      }
      for (let n = 0; n < count; n++, house++, ordinal++) {
        const x = (n + .5) * width, name = row.named?.[ordinal], named = name ? NAMED[name] : undefined, body = named?.body ?? fronts[house % fronts.length];
        f.b(x, tall / 2 - .3, -depth / 2, width - .3, tall + (house % 5) * .14, depth - .1, body, true);
        // Clay roofs pitched behind the street parapet.
        for (const side of [-1, 1]) f.b(x, tall + .95, -depth / 2 + side * depth * .27, width - .2, .3, depth * .6, terra, true, side * .24);
        f.b(x, tall + .55, -.1, width - .4, 1.1, .5, body);
        if (named) {
          // A named shop: a white-framed shop window, three shuttered windows over a band of tiles, and its own board
          // across both of its houses.
          f.b(x, 1.75, .14, width - 1.6, 3.3, .24, shopfront); f.b(x, .5, .3, width - 1.2, 1, .12, canvas[name === 'rumah-bebe' ? 0 : 3]);
          for (const dx of [-width * .28, 0, width * .28]) { f.b(x + dx, 7.3, .1, 1.3, 2.8, .22, shutter[name === 'kim-choo' ? 0 : name === 'rumah-bebe' ? 2 : 1]); f.b(x + dx, 9.05, .12, 1.5, .5, .2, white); }
          f.b(x, 5.55, .2, width - .8, .5, .3, white); for (let t = 0; t < 5; t++) f.b(x - width * .36 + t * width * .18, 5.56, .37, .5, .4, .06, canvas[(t + ordinal) % 5]);
          if (name !== lastNamed) { const [bx, bz] = f.at(x + width / 2, 4.2), panel = sign(named.text, bx, 4.95, bz, Math.min(11, width * 2 - 2), 1, named.color, '#f6e7b8'); panel.rotation.y = f.yaw; }
          pot(f, x - width * .3, 3.35, true); pot(f, x + width * .3, 3.35);
          if (name === 'kim-choo' && name !== lastNamed) { f.b(x, .55, 2.9, 2.4, 1.1, 1, wood); f.s(x, 2.9, 2.4, 1, 1.3); for (const dx of [-.7, 0, .7]) f.b(x + dx, 1.25, 2.9, .4, .3, .6, leaf); }
          lastNamed = name; continue;
        }
        lastNamed = undefined;
        if (ornate) {
          // A Koon Seng Road house: a door between two windows behind half-doors, a foot of patterned tiles, three
          // tall shuttered windows under white fanlights between white pilasters, and a band of tiles under the eave.
          f.b(x, 1.3, .12, 1.3, 2.6, .2, wood); f.b(x, .75, .28, 1.3, 1.3, .1, gold);
          for (const dx of [-width * .3, width * .3]) { f.b(x + dx, 1.95, .12, 1.2, 1.9, .2, shutter[house % shutter.length]); f.b(x + dx, .5, .16, 1.5, 1, .12, canvas[(house + (dx > 0 ? 2 : 0)) % 5]); }
          for (const dx of [-width * .3, 0, width * .3]) { f.b(x + dx, 7, .1, 1.15, 2.9, .22, shutter[(house + 1) % shutter.length]); f.b(x + dx, 8.75, .12, 1.35, .5, .2, white); }
          for (const dx of [-width / 2 + .5, width / 2 - .5]) f.b(x + dx, 7.3, .14, .36, 5, .24, white);
          f.b(x, 5.1, .18, width - .6, .34, .3, white); for (let t = 0; t < 4; t++) f.b(x - width * .3 + t * width * .2, 9.55, .13, .7, .36, .16, canvas[(house + t) % 5]);
          f.b(x, tall + .55, .18, width - 1.4, .5, .16, white);
          // The front garden: a low wall with a gate between two posts, a clipped hedge behind it and a pot by the step.
          const g = 4.3 + KATONG_GARDEN - .25;
          for (const side of [-1, 1]) { const w = width / 2 - .9; f.b(x + side * (.9 + w / 2), .45, g, w, 1.1, .3, white); f.s(x + side * (.9 + w / 2), g, w, .3, 1); f.b(x + side * (1.1 + w / 2), .5, g - .55, w - .4, .8, .6, leaf); f.b(x + side * .9, .78, g, .44, 1.6, .44, cream); }
          if (house % 2) pot(f, x + width * .28, 3.2, house % 4 === 1);
          if (house % 5 === 2) bicycle(f, x - width * .2, 3.25);
        } else if (!shop) {
          // A house: door and shuttered window below; upstairs two shuttered windows under fanlights, pilasters, a
          // vented parapet and a small tiled awning.
          f.b(x - width * .2, 1.25, .12, 1.2, 2.5, .2, wood); f.b(x + width * .2, 1.9, .12, 1.3, 1.7, .2, shutter[house % shutter.length]);
          for (const dx of [-width * .22, width * .22]) { f.b(x + dx, 7.1, .1, 1.5, 2.6, .22, shutter[(house + (dx > 0 ? 1 : 0)) % shutter.length]); f.b(x + dx, 8.75, .12, 1.7, .5, .2, white); }
          for (const dx of [-width / 2 + .55, width / 2 - .55]) f.b(x + dx, 7.3, .14, .4, 4.6, .24, white);
          f.b(x, tall + .55, .18, width - 1.4, .5, .16, dark);
          f.b(x - (house % 2 ? 1 : -1) * width * .22, 8.9, .75, 1.9, .14, 1.2, terra, false, .32);
          if (house % 3 === 0) pot(f, x - width * .3, 3.4, house % 2 === 0);
          if (house % 7 === 3) bicycle(f, x + width * .15, 3.3);
        } else {
          f.b(x, 1.75, .14, width - 1.6, 3.3, .24, shopfront);
          for (const dx of [-width * .22, width * .22]) f.b(x + dx, 7.4, .1, width * .26, 3, .22, shutter[(house + (dx > 0 ? 1 : 0)) % shutter.length]);
          f.b(x, 9.3, .28, width - 1, .26, .46, cream); f.b(x, 5.5, .26, width - 1, .22, .4, cream);
          const [bx, bz] = f.at(x, 4.16); board(house, bx, bz, f.yaw);
          // A sign hung out over the road from the upper floor, an air-conditioner on its ledge, and a canvas awning
          // over the pavement on every third front.
          f.b(x + width / 2 - 1.1, 7.3, .85, .16, 2.6, 1, [lacquer, jade, teal, gold][house % 4]);
          f.b(x - width * .22, 5.9, .5, 1, .6, .7, stone);
          if (house % 3 === 0) f.b(x, 3.55, 5.1, width - 1.2, .12, 2.3, canvas[house % canvas.length], true, .3);
          if (house % 2) {
            // A coffee shop or a laksa shop: a table and two plastic stools at the outer edge of the five-foot way,
            // between the piers. The wall side of the walk stays clear from end to end.
            f.c(x, .74, 2.85, .6, .08, white); f.c(x, .37, 2.85, .07, .74, dark); f.s(x, 2.85, 1.2, 1.2, .8);
            for (const dx of [-1.05, 1.05]) f.c(x + dx, .23, 2.85, .2, .46, dx > 0 ? stoolRed : stoolBlue);
          } else if (house % 4 === 0) pot(f, x - width * .3, 3.35, true);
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
  const mid = (r: { minX: number; maxX: number; minZ: number; maxZ: number }) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, w: r.maxX - r.minX, d: r.maxZ - r.minZ });
  /** A food stall: a tiled body, a signboard over its counter and the counter's dark opening, facing `face` (1 is +z). */
  const stallBox = (x: number, z: number, n: number, face: 1 | -1) => {
    box(x, 1.5, z, 5.6, 3, 3.4, facade[((n % 6) + 6) % 6], scene, true); solid(x, z, 5.8, 3.6);
    box(x, 3.5, z + face * 1.8, 5.8, .9, .3, [lacquer, teal, orange, jade][((n % 4) + 4) % 4]); box(x, 1.9, z + face * 1.75, 4, 1.2, .2, dark);
    // A counter ledge with two pots on it.
    box(x, 1.2, z + face * 2, 4.4, .12, .6, stone); for (const dx of [-1.2, .9]) cylinder(x + dx, 1.46, z + face * 2, .26, .4, dx < 0 ? orange : steel);
  };

  /** The landmarks, each on its own lot. */
  function landmarks() {
    // The Red House: a long red bakery on East Coast Road under a clay roof, with a verandah along its front.
    {
      const r = KATONG_RED_HOUSE, { x, z, w, d } = mid(r);
      box(x, 4.7, z, w, 9.4, d, lacquer, scene, true); solid(x, z, w, d);
      for (const side of [-1, 1]) { const roof = box(x, 10.6, z + side * d * .27, w + 1.2, .4, d * .62, terra, scene, true); roof.rotation.x = side * .3; }
      box(x, 9.7, z, w + .8, .5, d + .8, white);
      for (let dx = -w / 2 + 3.5; dx <= w / 2 - 3; dx += 7) { box(x + dx, 6.9, r.maxZ + .05, 2.4, 2.6, .24, white); box(x + dx, 6.9, r.maxZ + .12, 1.8, 2.1, .2, shutter[1]); if (Math.abs(dx) > 4) box(x + dx, 1.9, r.maxZ + .08, 4.4, 3.2, .24, shopfront); }
      box(x, 1.56, r.maxZ + .08, 3, 3, .24, wood);
      box(x, 4.2, r.maxZ + 2.1, w, .4, 4.4, white, scene, true);
      for (let dx = -w / 2 + .5; dx <= w / 2; dx += 6.84) { box(x + dx, 2, r.maxZ + 3.9, .5, 4, .5, white); solid(x + dx, r.maxZ + 3.9, .6, .6); }
      sign('RED HOUSE BAKERY', x, 4.95, r.maxZ + 4.36, 18, 1.1, '#8c2f26', '#f6e7b8');
    }

    // The laksa corner: a coffee shop under a zinc roof on posts, open to both roads, with the stalls along its back.
    {
      const r = KATONG_LAKSA, { x, z, w, d } = mid(r);
      for (const side of [-1, 1]) { const roof = box(x, 5.8, z + side * d / 4, w + 1, .3, d / 2 + .8, zinc, scene, true); roof.rotation.x = side * .1; }
      for (const dx of [-w / 2 + .5, 0, w / 2 - .5]) for (const dz of [-d / 2 + .5, d / 2 - .5]) { box(x + dx, 2.8, z + dz, .6, 5.6, .6, plaster); solid(x + dx, z + dz, .7, .7); }
      [-7, 0, 7].forEach((dx, n) => stallBox(x + dx, r.minZ + 2.2, n * 2 + 1, 1));
      sign('KATONG LAKSA', x, 6.6, r.maxZ + .3, 14, 1.5, '#a5332a');
      const west = sign('LAKSA  KOPI  OTAH', r.minX - .3, 6.6, z, 12, 1.3, '#5a3a22'); west.rotation.y = -Math.PI / 2;
      // Two tables under the roof, off the line from the road to the stalls.
      table(x - 6.6, r.maxZ - 3.6, 0); table(x + 6.6, r.maxZ - 3.6, 1);
    }

    // Sri Senpaga Vinayagar temple: a hall in a walled court, with a stepped gate tower on Ceylon Road that is
    // walked through.
    {
      const r = KATONG_HINDU_TEMPLE, cz = (r.minZ + r.maxZ) / 2, hx = -167;
      box(hx, 4, cz, 34, 8, 22, cream, scene, true); solid(hx, cz, 34, 22);
      box(hx, 8.3, cz, 35.2, .6, 23.2, lacquer);
      for (let t = 0; t < 4; t++) box(hx - 9, 9.4 + t * 1.5, cz, 8 - t * 1.7, 1.5, 8 - t * 1.7, [facade[1], facade[4], facade[3], gold][t], scene, true);
      for (let dx = -14; dx <= 14; dx += 7) for (const side of [-1, 1]) box(hx + dx, 3, cz + side * 11.05, 1.6, 3.4, .24, shutter[(dx + 14) / 7 % 4]);
      box(hx + 17.05, 2.4, cz, .24, 4.6, 3.4, wood);
      // The gate tower: two piers with the way through between them, and six tiers stepping in above.
      const gx = r.maxX - 3.5;
      for (const side of [-1, 1]) { box(gx, 3, cz + side * 3.9, 7, 6, 3.4, cream, scene, true); solid(gx, cz + side * 3.9, 7, 3.4); }
      for (let t = 0; t < 6; t++) { box(gx, 6.9 + t * 2.3, cz, 7.6 - t * .7, 2.3, 11.6 - t * 1.5, [facade[4], facade[1], facade[2], facade[3], facade[5], facade[0]][t], scene, true); box(gx, 8 + t * 2.3, cz, 7.9 - t * .7, .25, 11.9 - t * 1.5, gold); }
      box(gx, 21.2, cz, 3, 1.2, 4.6, gold, scene, true); for (const dz of [-1.4, 0, 1.4]) blob(gx, 22.3, cz + dz, .45, .7, .45, gold);
      const name = sign('SRI SENPAGA VINAYAGAR TEMPLE', r.maxX + .3, 7.1, cz, 10, .9, '#7a2a1c', '#f6e7b8'); name.rotation.y = Math.PI / 2;
      // The court wall, striped at its foot, with a gate to the garden on the west and one to the lane on the south.
      wall(r.minX, r.minZ, r.maxX, r.minZ, 2.4, plaster, lacquer); wall(r.minX, r.minZ, r.minX, cz - 2.5, 2.4, plaster, lacquer); wall(r.minX, cz + 2.5, r.minX, r.maxZ, 2.4, plaster, lacquer);
      wall(r.minX, r.maxZ, hx + 22, r.maxZ, 2.4, plaster, lacquer); wall(hx + 27, r.maxZ, r.maxX, r.maxZ, 2.4, plaster, lacquer);
      wall(r.maxX, r.minZ, r.maxX, cz - 6, 2.4, plaster, lacquer); wall(r.maxX, cz + 6, r.maxX, r.maxZ, 2.4, plaster, lacquer);
    }

    // Dunman Food Centre: a hawker centre on two floors under a zinc roof, open on every side, with a line of stalls
    // down its north and south sides on the ground and round the gallery upstairs.
    {
      const r = KATONG_FOOD_CENTRE, { x, z, w, d } = mid(r);
      for (const side of [-1, 1]) { const roof = box(x, 10.6, z + side * d * .26, w + 3, .35, d * .56, zinc, scene, true); roof.rotation.x = side * .16; }
      box(x, 9.4, z, w + 1, .5, d + 1, concrete);
      for (const dx of [-w / 2 + .6, -w / 6, w / 6, w / 2 - .6]) for (const dz of [-d / 2 + .6, -d / 6, d / 6, d / 2 - .6]) if (Math.abs(dx) > w / 4 || Math.abs(dz) > d / 4) { box(x + dx, 4.62, z + dz, .8, 9.56, .8, concrete); solid(x + dx, z + dz, .9, .9); }
      // The way in is two stalls wide on each long side, and the two are out of step, so nobody sees through the hall.
      for (const side of [-1, 1] as const) for (let n = 0; n < 6; n++) if (side < 0 ? n !== 1 && n !== 2 : n !== 3 && n !== 4) stallBox(x - w / 2 + 6.2 + n * 7.5, z + side * (d / 2 - 3.4), n + (side > 0 ? 3 : 0), side > 0 ? -1 : 1);
      // Two stalls back to back stand either side of the middle of the aisle, so the middle is a room between them.
      for (const side of [-1, 1] as const) for (const dx of [-2.9, 2.9]) stallBox(x + dx, z + side * 10.6, dx > 0 ? 2 : 4, side > 0 ? -1 : 1);
      // A drinks stall stands across each end of the middle aisle, with a way past it on both sides.
      for (const end of [-1, 1]) { box(x + end * 19.6, 1.5, z, 3.4, 3, 7.4, facade[end > 0 ? 2 : 5], scene, true); solid(x + end * 19.6, z, 3.6, 7.6); box(x + end * 17.8, 3.5, z, .3, .9, 7.6, end > 0 ? teal : lacquer); box(x + end * 17.85, 1.9, z, .2, 1.2, 5.4, dark); }
      // The upstairs floor, a ring round a well over the middle aisle, is a vertical place (below).
      sign('DUNMAN FOOD CENTRE', x, 7.4, r.maxZ + .6, 26, 1.8, '#2f5a3c');
      const east = sign('DUNMAN FOOD CENTRE', r.maxX + .6, 7.4, z, 26, 1.8, '#2f5a3c'); east.rotation.y = Math.PI / 2;
    }

    // The car park beside it: tarmac, eight cars in two lines and a bin centre.
    {
      const r = KATONG_CAR_PARK;
      flat([[r.minX + 2, r.minZ + 2], [r.maxX - 2, r.minZ + 2], [r.maxX - 2, r.maxZ - 2], [r.minX + 2, r.maxZ - 2]], tarmac, .014);
      [-16, -8, 8, 16].forEach((dz, n) => { parked(r.minX + 6, 3 + dz, true, n); parked(r.maxX - 6, 3 + dz + 2, true, n + 3); });
      box(r.minX + 5, 1.4, r.maxZ - 5, 6, 2.8, 5, concrete, scene, true); solid(r.minX + 5, r.maxZ - 5, 6, 5); box(r.minX + 5, 2.95, r.maxZ - 5, 6.6, .2, 5.6, zinc);
      // A delivery lorry stands in the aisle at the north end and a van at the south, so the aisle is not one view.
      lorry((r.minX + r.maxX) / 2, r.minZ + 7.5, 0, 3); lorry((r.minX + r.maxX) / 2 + .6, r.maxZ - 9, Math.PI, 1, 4.6);
      // A tall clipped hedge along its two road ends, open at the aisle.
      for (const z of [r.minZ + .2, r.maxZ - .2]) for (const [a, b] of [[r.minX + 1, r.minX + 13.6], [r.maxX - 13.6, r.maxX - 1]] as const) { box((a + b) / 2, 1.15, z, b - a, 2.3, 1.2, leaf, scene, true); solid((a + b) / 2, z, b - a, 1.2); }
      // A sugar-cane juice kiosk on the paving south of it, as tall as a door, so the corner is not seen from Dunman Road.
      box(-158.4, 1.4, -3.4, 6.4, 2.8, 2.4, facade[3], scene, true); solid(-158.4, -3.4, 6.4, 2.4); box(-158.4, 2.95, -3.4, 7, .2, 3, canvas[3]); box(-158.4, 1.8, -4.65, 4, 1.1, .14, dark);
      // A bus shelter on Onan Road at the hall's east end, its glass back to the road.
      { const sx = -152.9, sz = -12; box(sx - .9, 2.7, sz, 2.4, .2, 9, zinc, scene, true); for (const dz of [-4.2, 4.2]) { box(sx, 1.35, sz + dz, .2, 2.7, .2, steel); solid(sx, sz + dz, .3, .3); } box(sx + .1, 1.4, sz, .12, 2.4, 8.2, glass); solid(sx + .1, sz, .3, 8.2); box(sx - .7, .45, sz, .6, .9, 5, wood); low(sx - .7, sz, .6, 5, .9); }
    }

    // Haig Road flats: two blocks on a lawn, with a playground court between them.
    for (const flatBlock of KATONG_FLATS) hdbSlab(flatBlock.x, flatBlock.z, flatBlock.height);
    box(-218, 1.2, -150, 3, 2.4, 3, canvas[1], scene, true); solid(-218, -150, 3, 3); box(-218, 2.7, -150, 3.6, .3, 3.6, canvas[2]); box(-214.6, .8, -150, 3.6, .2, 1, canvas[4]).rotation.z = -.42;
    box(-208, .45, -162, 5, .9, 1.2, wood); low(-208, -162, 5, 1.2, .9);

    // Masjid Khalid: a prayer hall under two tiers of green tiles, with a short minaret, in a walled court with a gate
    // on Joo Chiat Road and one on the lane behind.
    {
      const r = KATONG_MOSQUE, hx = -81, hz = -184;
      box(hx, 4.4, hz, 22, 8.8, 28, plaster, scene, true); solid(hx, hz, 22, 28);
      hip(hx, 8.8, hz, 25, 3.4, 31, jade); box(hx, 12.6, hz, 11, 1.6, 15, plaster); hip(hx, 13.4, hz, 14, 3.6, 18, jade); blob(hx, 17.6, hz, .7, 1, .7, gold);
      for (let dz = -10; dz <= 10; dz += 5) for (const side of [-1, 1]) box(hx + side * 11.05, 3.6, hz + dz, .24, 4, 2, shutter[0]);
      box(hx + 11.05, 2.46, hz, .3, 4.8, 3.4, wood);
      cylinder(r.maxX - 3, 8, r.minZ + 3.4, 1.5, 16, plaster); solid(r.maxX - 3, r.minZ + 3.4, 3.2, 3.2); cylinder(r.maxX - 3, 13.2, r.minZ + 3.4, 2, .7, jade); cylinder(r.maxX - 3, 16.6, r.minZ + 3.4, 1.8, 1.2, jade); blob(r.maxX - 3, 17.9, r.minZ + 3.4, .8, 1.1, .8, gold);
      const name = sign('MASJID KHALID', r.maxX + .3, 3.6, hz + 9, 9, .9, '#1f6b62', '#f6e7b8'); name.rotation.y = Math.PI / 2;
      wall(r.minX, r.minZ, r.maxX, r.minZ, 2.2, plaster, jade); wall(r.minX, r.minZ, r.minX, r.maxZ - 8, 2.2, plaster, jade); wall(r.minX, r.maxZ - 3, r.minX, r.maxZ, 2.2, plaster, jade);
      wall(r.minX, r.maxZ, r.maxX - 6, r.maxZ, 2.2, plaster, jade); wall(r.maxX, r.minZ, r.maxX, hz - 3, 2.2, plaster, jade); wall(r.maxX, hz + 3, r.maxX, r.maxZ - 7, 2.2, plaster, jade);
    }

    // Kuan Im Tng: a temple hall under a swept roof at the end of Tembeling Road, behind a forecourt with an urn.
    {
      const r = KATONG_KUAN_IM, x = 44, z = -196;
      box(x, 4.2, z, 40, 8.4, 14, lacquer, scene, true); solid(x, z, 40, 14);
      for (const dx of [-15, -5, 5, 15]) { cylinder(x + dx, 3, z + 8.4, .6, 6, lacquer); solid(x + dx, z + 8.4, 1.3, 1.3); }
      box(x, 6.6, z + 8, 40, .6, 3.4, gold);
      for (const side of [-1, 1]) { const roof = box(x, 9.4, z + side * 5, 45, .6, 11.6, tileDark, scene, true); roof.rotation.x = side * .34; }
      box(x, 11.3, z, 40, .5, 1.2, jade);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const tip = box(x + sx * 22.4, 9.6, z + sz * 5.2, 4, .5, 1.1, gold, scene, true); tip.rotation.z = sx * .5; tip.rotation.y = sz * .3; }
      for (let dx = -16; dx <= 16; dx += 8) blob(x + dx, 11.9, z, .9, .7, .9, jade);
      box(x, 2.66, z + 7.05, 5, 5.2, .24, dark);
      const name = sign('KUAN IM TNG', x, 7.6, z + 9.8, 12, 1.4, '#6d1f19', '#f6e7b8'); name.position.y = 7.7;
      cylinder(x, 1, z + 15, 1.5, 2, stone); solid(x, z + 15, 3, 3); for (let s = 0; s < 3; s++) cylinder(x - .5 + s * .5, 2.6, z + 15, .06, 1.6, orange);
      // A low wall on Joo Chiat Terrace with a gate at the end of Tembeling Road, the lions hard against it.
      for (const [a, b] of [[r.minX, x - 6], [x + 6, r.maxX]] as const) { box((a + b) / 2, .5, -176, b - a, 1.4, .6, lacquer); box((a + b) / 2, 1.3, -176, b - a + .2, .14, .8, tileDark); low((a + b) / 2, -176, b - a, .6, 1.4); }
      for (const px of [x - 6, x + 6]) { box(px, 2.4, -176, 1.2, 5.2, 1.2, lacquer, scene, true); solid(px, -176, 1.2, 1.2); box(px + (px < x ? -1.5 : 1.5), .9, -176.9, 1.2, 1.8, 1.4, stone); low(px + (px < x ? -1.5 : 1.5), -176.9, 1.2, 1.4, 1.8); }
      box(x, 5.4, -176, 15, .6, 2.2, tileDark, scene, true);
    }

    // The bungalows off Still Road: each a timber house raised on brick piers, with a verandah and steps facing the
    // road, under a hipped clay roof.
    KATONG_BUNGALOW_HOUSES.forEach(([x, z], n) => {
      for (const dx of [-9, 0, 9]) for (const dz of [-5.5, 5.5]) { box(x + dx, .7, z + dz, 1, 1.4, 1, tileDark); }
      box(x + 2, 1.5, z, 18, .3, 14, wood, scene, true); solid(x + 2, z, 18, 14);
      box(x + 2, 4.2, z, 18, 5, 13.2, [pastel[3], pastel[1], pastel[5]][n], scene, true);
      hip(x, 6.9, z, 25, 4.6, 17, terra);
      // The verandah along the west front: posts, a rail and the steps down to the garden.
      for (const dz of [-6.4, -2.2, 2.2, 6.4]) { box(x - 10.4, 4.2, z + dz, .3, 5, .3, white); }
      for (const dz of [-4, 4]) box(x - 6.96, 4, z + dz, .2, 2.4, 1.6, shutter[n % 4]);
      box(x - 6.96, 3.6, z, .2, 3.2, 1.6, wood);
    });
    // The garden wall along Still Road, with a gate to each house.
    {
      const b = KATONG_BUNGALOWS, wx = b.minX + .4;
      let from = b.minZ; for (const [, z] of KATONG_BUNGALOW_HOUSES) { wall(wx, from, wx, z - 2.4, 1.5, white, terra); for (const dz of [-2.4, 2.4]) { box(wx, 1.2, z + dz, 1.04, 2.8, 1.04, white, scene, true); solid(wx, z + dz, 1, 1); blob(wx, 2.9, z + dz, .4, .4, .4, white); } from = z + 2.4; }
      wall(wx, from, wx, b.maxZ, 1.5, white, terra);
    }

    // Katong Square: the old police station, low and white under a clay roof with a verandah along its front and an
    // archway through its middle, a wing down the Joo Chiat Road side, a courtyard between, and a hotel tower behind.
    {
      const s = KATONG_STATION, z = (s.minZ + s.maxZ) / 2, d = s.maxZ - s.minZ, arch = -129;
      for (const [a, b] of [[s.minX, arch - 3.5], [arch + 3.5, s.maxX]] as const) {
        const x = (a + b) / 2, w = b - a;
        box(x, 4.6, z, w, 9.2, d, white, scene, true); solid(x, z, w, d);
        for (let dx = -w / 2 + 2.6; dx <= w / 2 - 2; dx += 4.4) for (const side of [-1, 1]) { box(x + dx, 7, z + side * (d / 2 + .05), 1.6, 2.6, .24, shutter[2]); box(x + dx, 2.3, z + side * (d / 2 + .05), 1.6, 3, .24, side < 0 ? wood : shutter[2]); }
      }
      box(arch, 7.1, z, 7.4, 4.3, d - .4, white, scene, true);
      for (const side of [-1, 1]) { const roof = box((s.minX + s.maxX) / 2, 10.4, z + side * d * .27, s.maxX - s.minX + 1.4, .4, d * .64, terra, scene, true); roof.rotation.x = side * .3; }
      box(arch, 10.2, s.minZ - .6, 11, 2.6, .8, white, scene, true);
      // The verandah on the road side: a slab on white piers the length of the front.
      box((s.minX + s.maxX) / 2, 4.3, s.minZ - 2.1, s.maxX - s.minX, .4, 4.2, white, scene, true);
      for (let x = s.minX + .4; x <= s.maxX; x += 5.65) if (Math.abs(x - arch) > 2.6) { box(x, 2.05, s.minZ - 3.9, .6, 4.1, .6, white); solid(x, s.minZ - 3.9, .7, .7); }
      const name = sign('KATONG SQUARE', arch, 10.3, s.minZ - 1.05, 9.6, 1.3, '#2b4f6e', '#f6e7b8'); name.rotation.y = Math.PI;
      // The wing: two storeys with a walk under its upper floor, facing the courtyard.
      box(-84, 4.4, 164, 12, 8.8, 44, white, scene, true); solid(-84, 164, 12, 44);
      for (const side of [-1, 1]) { const roof = box(-84, 9.7, 164, 7.4, .4, 45, terra, scene, true); roof.position.x += side * 3.3; roof.rotation.z = -side * .3; }
      box(-92, 4.3, 164, 4.2, .4, 44, white, scene, true);
      for (let dz = -21.6; dz <= 22; dz += 7.2) { box(-93.8, 2.05, 164 + dz, .6, 4.1, .6, white); solid(-93.8, 164 + dz, .7, .7); }
      for (let dz = -18; dz <= 18; dz += 7.2) { box(-90.05, 1.9, 164 + dz, .24, 3.2, 4.4, mallfront); box(-90.05, 7, 164 + dz, .24, 2.6, 1.8, shutter[2]); box(-77.95, 7, 164 + dz, .24, 2.6, 1.8, shutter[2]); }
      // The hotel: a glass tower on a low podium at the back of the courtyard.
      const h = KATONG_HOTEL, hm = mid(h);
      box(hm.x, 3, hm.z, hm.w, 6, hm.d, stone, scene, true); solid(hm.x, hm.z, hm.w, hm.d);
      for (let dx = -hm.w / 2 + 4; dx < hm.w / 2 - 2; dx += 6.6) box(hm.x + dx, 2, h.minZ - .05, 5.2, 3.4, .24, mallfront);
      box(hm.x, 6.3, hm.z, hm.w + 1.6, .5, hm.d + 1.6, zinc);
      box(hm.x, 31, hm.z, hm.w - 6, 50, hm.d - 6, glass, scene, true);
      for (let y = 10; y < 56; y += 4) box(hm.x, y, hm.z, hm.w - 5.6, .35, hm.d - 5.6, white);
      box(hm.x, 56.5, hm.z, hm.w - 8, 1, hm.d - 8, zinc);
      const hotel = sign('HOTEL', hm.x, 4.9, h.minZ - .2, 8, 1.2, '#2c5a6e'); hotel.rotation.y = Math.PI;
      // A flagstaff on the front lawn.
      cylinder(-116, 5, 131, .1, 10, steel); solid(-116, 131, .5, .5); box(-115.2, 9.2, 131, 1.5, .9, .06, lacquer);
    }

    // Roxy Square: a podium of shops under a slab of hotel rooms.
    {
      const r = KATONG_ROXY, { x, z, w, d } = mid(r);
      box(x, 6, z, w, 12, d, stone, scene, true); solid(x, z, w, d);
      for (let dx = -w / 2 + 4; dx < w / 2 - 2; dx += 6.6) box(x + dx, 2, r.minZ - .05, 5.2, 3.4, .24, mallfront);
      for (let dz = -d / 2 + 4; dz < d / 2 - 2; dz += 6.6) box(r.maxX + .05, 2, z + dz, .24, 3.4, 5.2, mallfront);
      box(x, 4.4, r.minZ - 2, w, .4, 4, zinc, scene, true);
      box(x, 28, z + 8, w - 6, 32, 18, plaster, scene, true);
      for (let y = 15; y < 43; y += 3.2) for (const side of [-1, 1]) box(x, y, z + 8 + side * 9.05, w - 8, 1.5, .3, glass);
      box(x, 44.4, z + 8, w - 4, .8, 20, stone);
      const name = sign('ROXY SQUARE', x, 9.4, r.minZ - .2, 22, 2, '#7a2a4a'); name.rotation.y = Math.PI;
    }

    // i12 Katong: the mall at the junction, in two halves with a roofed court through from East Coast Road to the
    // yard behind, shop windows down both sides of it and a canopy along the road.
    {
      const r = KATONG_I12, z = (r.minZ + r.maxZ) / 2, d = r.maxZ - r.minZ, passage = -7;
      for (const [a, b] of [[r.minX, passage - KATONG_I12_COURT / 2], [passage + KATONG_I12_COURT / 2, r.maxX]] as const) {
        const x = (a + b) / 2, w = b - a;
        box(x, 10, z, w, 20, d, cream, scene, true); solid(x, z, w, d);
        for (let dx = -w / 2 + 3.6; dx < w / 2 - 2; dx += 6.2) for (const side of [-1, 1]) { box(x + dx, 2, z + side * (d / 2 + .05), 5, 3.4, .24, mallfront); box(x + dx, 11.5, z + side * (d / 2 + .05), 4.4, 12, .22, glass); }
        for (let dz = -d / 2 + 4; dz < d / 2 - 2; dz += 6.6) { box(a === r.minX ? b + .05 : a - .05, 2, z + dz, .24, 3.4, 5.2, mallfront); box(a === r.minX ? a - .05 : b + .05, 11.5, z + dz, .22, 12, 4.4, glass); if (a === r.minX) box(a - .05, 2, z + dz, .24, 3.4, 5.2, mallfront); }
      }
      box(passage, 13.6, z, 16.6, 12.6, d - .6, glass, scene, true);
      (scene.userData.traversalObstacles ??= []).push({ minX: passage - 8.3, maxX: passage + 8.3, minZ: r.minZ, maxZ: r.maxZ, minY: 7.3, maxY: 20 });
      box(passage, 20.4, z, r.maxX - r.minX + 1.2, .8, d + 1.2, zinc);
      box(passage, 4.6, r.minZ - 2.2, r.maxX - r.minX, .4, 4.4, zinc, scene, true);
      for (let x = r.minX + 1; x <= r.maxX; x += 8) if (Math.abs(x - passage) > 7) { box(x, 2.3, r.minZ - 4.1, .5, 4.6, .5, steel); solid(x, r.minZ - 4.1, .6, .6); }
      const name = sign('i12 KATONG', passage, 7.4, r.minZ - .3, 16, 2.2, '#b23a48'); name.rotation.y = Math.PI;
      sign('i12 KATONG', passage, 7.4, r.maxZ + .3, 16, 2.2, '#b23a48');
    }

    // Parkway Parade: a mall with an office tower on it, tall enough to steer by.
    {
      const r = KATONG_PARKWAY, { x, z, w, d } = mid(r);
      box(x, 8, z, w, 16, d, stone, scene, true); solid(x, z, w, d);
      for (let dx = -w / 2 + 4; dx < w / 2 - 2; dx += 6.6) { box(x + dx, 2, r.minZ - .05, 5.2, 3.4, .24, mallfront); box(x + dx, 10, r.minZ - .05, 3, 6, .22, glass); }
      for (let dz = -d / 2 + 4; dz < d / 2 - 2; dz += 6.6) for (const side of [-1, 1]) box(x + side * (w / 2 + .05), 2, z + dz, .24, 3.4, 5.2, mallfront);
      box(x, 16.3, z, w + 1.4, .6, d + 1.4, zinc);
      box(x + 17, 43, z + 4, 24, 54, 24, glass, scene, true);
      for (let y = 20; y < 70; y += 4) box(x + 17, y, z + 4, 24.4, .35, 24.4, white);
      box(x + 17, 70.5, z + 4, 22, 1, 22, zinc);
      const name = sign('PARKWAY PARADE', x - 6, 12.6, r.minZ - .2, 28, 2.2, '#2c5a6e'); name.rotation.y = Math.PI;
    }

    // The Church of the Holy Family: a broad hall under one low roof, a porch on Chapel Road and a bell tower.
    {
      const r = KATONG_CHURCH, { x, z, w, d } = mid(r);
      box(x, 5, z, w, 10, d, cream, scene, true); solid(x, z, w, d);
      box(x, 10.2, z, w + 2.4, .5, d + 2.4, white); hip(x, 10.4, z, w + 3, 6.4, d + 3, tileDark);
      for (let dz = -d / 2 + 4; dz <= d / 2 - 4; dz += 6) for (const side of [-1, 1]) box(x + side * (w / 2 + .05), 5.4, z + dz, .24, 6, 1.6, glass);
      for (let dx = -w / 2 + 5; dx <= w / 2 - 5; dx += 8) box(x + dx, 5.4, r.minZ - .05, 1.6, 6, .24, glass);
      box(r.minX - 2.6, 4.6, z, 5.2, .4, 16, white, scene, true); for (const dz of [-7.4, 7.4]) { box(r.minX - 4.8, 2.3, z + dz, .6, 4.6, .6, white); solid(r.minX - 4.8, z + dz, .7, .7); }
      box(r.minX - .05, 2.26, z, .24, 4.4, 5, wood);
      const name = sign('CHURCH OF THE HOLY FAMILY', r.minX - .3, 7.2, z, 22, 1.4, '#3a4a55', '#f6e7b8'); name.rotation.y = -Math.PI / 2;
      // The bell tower by the porch, with a cross.
      box(131, 13, 163, 5, 26, 5, cream, scene, true); solid(131, 163, 5, 5); box(131, 22, 163, 5.3, 3, 5.3, white);
      box(131, 29.5, 163, .5, 7, .5, white); box(131, 30.6, 163, 3, .5, .5, white);
    }

    // Karikal Mahal: an old villa with a tower over its door and a colonnade across its front, on a lawn.
    {
      const r = KATONG_VILLA, { x, z, w, d } = mid(r);
      box(x, 4.6, z, w, 9.2, d, plaster, scene, true); solid(x, z, w, d);
      hip(x, 9.4, z, w + 2, 4.2, d + 2, terra);
      box(x, 8, r.minZ - 1, 8, 16, 8, plaster, scene, true); solid(x, r.minZ - 1, 8, 8); hip(x, 16, r.minZ - 1, 9.6, 3.4, 9.6, terra);
      box(x, 4.4, r.minZ - 2.6, w, .4, 5.2, white, scene, true);
      for (let dx = -w / 2 + .5; dx <= w / 2; dx += 5) if (Math.abs(dx) > 5) { cylinder(x + dx, 2.1, r.minZ - 4.8, .4, 4.2, white); solid(x + dx, r.minZ - 4.8, .9, .9); }
      for (let dx = -w / 2 + 3; dx <= w / 2 - 3; dx += 5) if (Math.abs(dx) > 5) { box(x + dx, 6.9, r.minZ - .05, 1.5, 2.6, .24, shutter[0]); box(x + dx, 2.2, r.minZ - .05, 1.5, 3, .24, shutter[0]); }
      box(x, 2.26, r.minZ - 5.05, 2.6, 4.4, .24, wood); box(x, 11.5, r.minZ - 5.05, 2, 3, .24, shutter[0]);
    }
  }

  /** A lorry standing along `yaw` (0 points its cab to +z): a box body taller than a person and a cab. */
  function lorry(x: number, z: number, yaw: number, n: number, length = 6.6) {
    const f = frame(x, z, yaw + Math.PI / 2);
    f.b(.9, 1.75, 0, length - 2, 2.7, 2.4, canvas[n % 5], true); f.b(-length / 2 + .9, 1.3, 0, 1.8, 2, 2.2, white, true); f.b(-length / 2 + .5, 1.75, 0, .9, .8, 2, glass); f.s(0, 0, length, 2.4);
  }
  /** A parked car: a body and a cabin, as tall as a crouching player. */
  function parked(x: number, z: number, turned: boolean, n: number) {
    const w = turned ? 4.2 : 1.8, d = turned ? 1.8 : 4.2, paint = [canvas[0], canvas[4], dark, canvas[2], stone, canvas[3]][n % 6];
    box(x, .75, z, w, 1, d, paint, scene, true); box(x, 1.5, z, turned ? 2.3 : 1.6, .6, turned ? 1.6 : 2.3, glass); low(x, z, w, d, 1.8);
  }

  landmarks();
  for (const row of KATONG_ROWS) terrace(row);
  furnish();

  // Levolution (docs/LEVOLUTION.md): a burst main floods Koon Seng Road between the two pastel rows.
  stageFlood(kit, 'street-flood', [{ minX: -30, maxX: 26, minZ: -60, maxZ: -49 }]);
  // The awning over the food centre's north way in comes down; so does the one on the pavement in front of the
  // laksa corner; and a rain tree on East Coast Road's south pavement falls across the road.
  stageCanopy(kit, 'dunman-awning', -196.5, -25.4, 12, 3.6);
  stageCanopy(kit, 'laksa-awning', -106, 100.2, 12, 2.6);
  stageTree(kit, 'east-coast-tree', -68, 114.6, Math.PI, 12);

  const pedestrians = ['#e9e7d8', '#6d90a0', '#b0644a', '#5b8a4c'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-30 + index * 16, -49.4, shirt, skin, dark), walker(-20 + index * 22, 101.6, shirt, skin, dark)]);
  const car = kit.car(mat('#9ab8bd'), glass, mat('#d9d4c4'), dark);
  const stamps = stampRings(KATONG_JOO_CHIAT_STAMPS, orange);
  scene.userData.districtFeatures = ['bent-street-grid', 'pastel-ornate-terraces', 'front-garden-walls', 'continuous-five-foot-ways', 'rear-service-lanes', 'back-lane-yard', 'red-house-corner', 'open-sided-kopitiam', 'two-floor-food-centre', 'stepped-gate-tower', 'raised-bungalow-verandahs', 'police-station-verandah', 'mall-passage'];
  scene.userData.referenceFeatures = [];
  joinPieces();

  const hall = mid(KATONG_FOOD_CENTRE), floorColor = '#c8bdaa';
  return withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -34 + ((time * 1.2 + index * 23) % 60); person.rotation.y = -Math.PI / 2; }
        else { person.position.x = -34 + ((time * 1.3 + index * 17) % 56); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [{
    id: 'dunman-food-centre', name: 'Dunman Food Centre upstairs',
    note: 'Authored upper floor in a compressed landmark footprint; not a surveyed interior or a reference-verified layout.',
    floors: [
      { id: 'food-north', x: hall.x, z: hall.z - hall.d / 2 + 6, y: 4.8, width: hall.w - 1, depth: 12, color: floorColor },
      { id: 'food-south', x: hall.x, z: hall.z + hall.d / 2 - 6, y: 4.8, width: hall.w - 1, depth: 12, color: floorColor },
      { id: 'food-west', x: hall.x - hall.w / 2 + 5, z: hall.z, y: 4.8, width: 9, depth: hall.d - 24, color: floorColor },
      { id: 'food-east', x: hall.x + hall.w / 2 - 5, z: hall.z, y: 4.8, width: 9, depth: hall.d - 24, color: floorColor },
      // A landing outside each end of the hall, with a stair down along the wall to the pavement.
      { id: 'east-landing', x: hall.x + hall.w / 2 + 2, z: hall.z + 3, y: 4.8, width: 5, depth: 6, color: floorColor },
      { id: 'west-landing', x: hall.x - hall.w / 2 - 2, z: hall.z - 3, y: 4.8, width: 5, depth: 6, color: floorColor },
    ],
    connections: [
      { id: 'east-stair', from: { x: hall.x + hall.w / 2 + 2, z: hall.z + 18, y: 0 }, to: { x: hall.x + hall.w / 2 + 2, z: hall.z + 6, y: 4.8 }, width: 3.5, stairs: true },
      { id: 'west-stair', from: { x: hall.x - hall.w / 2 - 2, z: hall.z - 18, y: 0 }, to: { x: hall.x - hall.w / 2 - 2, z: hall.z - 6, y: 4.8 }, width: 3.5, stairs: true },
    ],
    fixtures: [-1, 1].flatMap(side => [-18, -6, 6, 18].map(dx => ({ x: hall.x + dx, z: hall.z + side * (hall.d / 2 - 2.6), y: 5.45, width: 5, height: 1.3, depth: 2.5, color: '#3a9aa2', solid: true }))),
  }, ...KATONG_BUNGALOW_HOUSES.map(([x, z], n) => ({
    id: `still-road-verandah-${n + 1}`, name: 'Bungalow verandah', note: 'Stylised raised verandah outside closed rooms; it does not imply access to a real private house.',
    floors: [{ id: 'verandah', x: x - 9, z, y: 1.7, width: 4, depth: 14, color: '#8d6a48' }],
    connections: [{ id: 'steps', from: { x: x - 15.6, z, y: 0 }, to: { x: x - 11, z, y: 1.7 }, width: 3, stairs: true }],
  }))]);

  /** What stands on the ground of each place: tables and stools, the yard's washing and its painted wall, the
   * gardens, the cars, the courts and the trees. */
  function furnish() {
    const bench = (x: number, z: number, w: number, d: number) => { box(x, .45, z, w, .9, d, wood); low(x, z, w, d, .9); };
    /** Points along a street's centre line every `step` metres, each with the way the street runs there. */
    const stationsOf = (id: string, step: number) => {
      const line = planPath(katongStreet(id)), out: { x: number; z: number; dx: number; dz: number }[] = []; let walked = 0, next = 0;
      for (let i = 1; i < line.length; i++) {
        const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
        while (next <= walked + length) { const t = (next - walked) / length; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / length, dz: (bz - az) / length }); next += step; }
        walked += length;
      }
      return out;
    };
    /** A strip of grass along one side of a street with trees on it. */
    const verge = (id: string, side: 1 | -1, off: number, keep: (p: { x: number; z: number }) => boolean, species: readonly PlantSpecies[], every: number, width = 2.2) => {
      const line = stationsOf(id, 2).map(p => ({ x: p.x - p.dz * off * side, z: p.z + p.dx * off * side })).filter(keep);
      if (line.length < 3) return;
      flat(planRibbon(line.map(p => [p.x, p.z] as const), width), lawn, -.07);
      line.forEach((p, i) => { if (i % every === Math.floor(every / 2)) shade(species[Math.floor(i / every) % species.length], p.x, p.z, 11); });
    };

    // The yard behind Koon Seng Road: a painted wall along its north side, washing on poles, a drinks stall with two
    // tables, a tricycle cart, crates and a rain tree in a bed. Its middle is kept clear.
    {
      const y = KATONG_YARD;
      box(-2, 1.6, y.minZ + .3, 30, 3.6, .5, plaster, scene, true); solid(-2, y.minZ + .3, 30, .5);
      kit.painting(-2, 1.9, y.minZ + .58, 26, 3, 0, '#e9e2d0', (ctx, w, h) => {
        // A row of Peranakan tiles and a cat on a window sill, in flat colour.
        const tiles = ['#3a9aa2', '#d6a12d', '#b23a48', '#3f8f6b', '#2f6b9c', '#f2c3cc'];
        for (let i = 0; i < 13; i++) { const x = 6 + i * (w - 12) / 13, s = (w - 12) / 13 - 4; ctx.fillStyle = tiles[i % 6]; ctx.fillRect(x, h * .58, s, s); ctx.fillStyle = '#f1ecdc'; ctx.beginPath(); ctx.arc(x + s / 2, h * .58 + s / 2, s * .28, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = tiles[(i + 3) % 6]; ctx.beginPath(); ctx.arc(x + s / 2, h * .58 + s / 2, s * .12, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#2f6b52'; ctx.fillRect(w * .12, h * .08, w * .2, h * .4); ctx.fillStyle = '#f6e2a0'; ctx.fillRect(w * .14, h * .12, w * .16, h * .32);
        ctx.fillStyle = '#36434a'; ctx.beginPath(); ctx.ellipse(w * .22, h * .38, w * .035, h * .09, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(w * .245, h * .26, h * .06, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b23a48'; ctx.font = `bold ${Math.round(h * .26)}px sans-serif`; ctx.fillText('JOO CHIAT', w * .42, h * .38);
      });
      shade('rain-tree', -20, -22, 11);
      for (const x of [6, 16]) { cylinder(x, 1.5, -22.6, .07, 3, steel); solid(x, -22.6, .3, .3); }
      box(11, 2.9, -22.6, 10, .05, .05, dark); for (let n = 0; n < 6; n++) box(7.4 + n * 1.5, 2.2, -22.6, 1, 1.3, .06, canvas[n % 5]);
      box(18.4, 1.3, -15.4, 4.4, 2.6, 2.2, facade[1], scene, true); solid(18.4, -15.4, 4.6, 2.4); box(18.4, 2.9, -16.8, 5, .16, 3, canvas[2], scene, true); box(18.4, 1.9, -16.55, 3, 1, .14, dark);
      table(12.6, -15, 1);
      // A rag-and-bone lorry stands at the yard's west end and a zinc shed at its east end beside the stall, so the
      // yard is a room off the lane and not seen from the lane's ends.
      lorry(-21.6, -16.2, 0, 2); box(19.6, 1.3, -21, 3, 2.6, 6.4, zinc, scene, true); solid(19.6, -21, 3, 6.4); box(18.05, 1.1, -21, .12, 2.2, 1.2, wood);
    }

    // The pocket garden in Koon Seng Road's north row: an old rain tree on a lawn, a small shrine against the west
    // house's wall and a bench against the east one's. The paving down its middle runs through to the back lane.
    { const g = KATONG_POCKET;
      shade('rain-tree', g.minX + 2.2, -80.4, 12);
      // Along the road: the row's garden wall carried across, a tall clipped hedge behind it and a gate at the east end.
      box(g.minX + 5.5, .45, g.maxZ + .1, 11, 1.1, .3, white); box(g.minX + 5.5, 1.1, g.maxZ - .6, 11, 2.2, .9, leaf, scene, true); solid(g.minX + 5.5, g.maxZ - .4, 11, 1.3);
      box(g.minX + 11.2, .78, g.maxZ + .1, .44, 1.6, .44, cream);
      box(g.minX + .7, .8, -65.6, 1.2, 1.6, 1.4, lacquer, scene, true); low(g.minX + .7, -65.6, 1.2, 1.4, 1.8); box(g.minX + .7, 1.8, -65.6, 1.6, .2, 1.8, gold);
      bench(g.maxX - .7, -79.6, 1.2, 4);
    }

    // The flood's main (docs/LEVOLUTION.md) is under Koon Seng Road; the road's own trees stand in the front gardens.
    for (const [x, z] of [[-31, -61.8], [22, -58.4], [70, -61.4], [100, -58.6], [140, -60.4]] as const) shade('yellow-rain-tree', x, z, 9);
    // Vans parked at both kerbs either side of the pocket garden, as on any narrow street of houses: the road is not
    // one view from end to end, and one lane stays clear down the middle.
    for (const [x, side, n] of [[-19, -1, 0], [-14, 1, 4], [7.6, 1, 2], [12.4, -1, 3]] as const) {
      const p = stationsOf('koon-seng', 1).reduce((best, q) => Math.abs(q.x - x) < Math.abs(best.x - x) ? q : best), f = frame(p.x, p.z, Math.atan2(-p.dz, p.dx));
      f.b(.3, 1.3, side * 2.65, 3.6, 2.1, 1.7, canvas[n], true); f.b(-2, 1, side * 2.65, 1.1, 1.5, 1.6, canvas[n], true); f.b(-2.2, 1.45, side * 2.65, .8, .6, 1.64, glass); f.s(0, side * 2.65, 4.9, 1.7);
    }

    // The field: rain trees along its edges and two goals. The middle is the practice range.
    { const f = KATONG_FIELD;
      for (const z of [f.minZ + 5, (f.minZ + f.maxZ) / 2]) shade('rain-tree', f.minX + 4, z, 12);
      for (const x of [f.minX + 22, f.maxX - 8]) shade('rain-tree', x, f.minZ + 4, 12);
      bench(f.minX + 3, f.maxZ - 16, 1.2, 5);
    }
    // The bungalows' gardens: coconut palms, clumps of heliconia by the steps and a rain tree at the back of each.
    KATONG_BUNGALOW_HOUSES.forEach(([x, z], n) => {
      kit.palm('coconut', x - 20, z - 9 + n * 3, 9 + n); solid(x - 20, z - 9 + n * 3, .8, .8); kit.palm('coconut', x - 24, z + 10, 10); solid(x - 24, z + 10, .8, .8);
      kit.plant('heliconia', x - 13.5, z - 4.4, 2.2); kit.plant('heliconia', x - 13.5, z + 4.4, 2.2);
      shade('rain-tree', x + 17, z - 12, 12);
    });
    // Karikal Mahal's lawn: royal palms either side of the walk up to the door.
    for (const z of [134, 146, 158]) for (const dx of [-7, 7]) { kit.palm('royal', mid(KATONG_VILLA).x + dx, z, 9.6); solid(mid(KATONG_VILLA).x + dx, z, 1, 1); }
    // The church: a lawn on its road side with two tembusu, and benches by the porch.
    for (const x of [140, 170]) shade('tembusu', x, 154, 12);
    bench(124.2, 197, 1.2, 5);
    // Parkway Parade's lawn and Roxy Square's verge: yellow rain trees.
    for (const x of [40, 58, 76, 92]) shade('yellow-rain-tree', x, 153.5, 9);
    for (const x of [-250, -232, -214]) shade('yellow-rain-tree', x, 143.5, 9);
    // Katong Square: old rain trees on the west lawn, two on the front lawn, and tables in the courtyard, hard
    // against the wing's walk and the back of the station.
    for (const z of [140, 164, 190]) shade('rain-tree', -181, z, 13);
    for (const x of [-152, -104]) shade('tembusu', x, 131, 11);
    for (const [x, z, n] of [[-140, 157.4, 0], [-118, 157.4, 1], [-97.4, 150, 0], [-97.4, 170, 1]] as const) table(x, z, n);
    bench(-129, 176, 6, 1.2);
    // The temple's garden: tembusu and a bench. Dunman's green: rain trees.
    for (const x of [-250, -228, -208]) shade('tembusu', x, 78, 11);
    bench(-238, 84, 5, 1.2);
    for (const x of [-250, -226, -202]) shade('rain-tree', x, -33, 12);
    // The flats' lawn: tembusu round the blocks.
    for (const [x, z] of [[-250, -150], [-222, -122], [-180, -170], [-200, -196], [-176, -196]] as const) shade('tembusu', x, z, 11);
    // Kuan Im Tng's side garden and the mosque's court: an old tree each.
    shade('tembusu', 88, -198, 12); kit.palm('royal', -69.5, -198, 9); solid(-69.5, -198, 1, 1);
    // Verges with trees: Dunman Road's south side by the temple garden, and Still Road's east side by the field.
    verge('dunman', 1, 6.6, p => p.x < -202 && p.x > -258, ['rain-tree'], 9);
    verge('still', -1, 7.2, p => p.z > -118 && p.z < -56, ['yellow-rain-tree'], 8);
    // Cars parked at the kerb of the four wider roads, one side at a time, clear of every crossing and of the rings.
    {
      const others = (id: string) => KATONG_STREETS.filter(street => street.id !== id).map(street => planPath(street, 4));
      const nearLine = (lines: readonly (readonly PlanPoint[])[], x: number, z: number, d: number) => lines.some(line => line.some(q => Math.hypot(q[0] - x, q[1] - z) < d));
      const keepOut: readonly (readonly [number, number, number])[] = [[-38, -53, 16], [-2, -56.8, 34], [-54, 122, 16], [-7, 119, 12], [-129, 128, 12], [-189, 2, 40], [-30, 105.4, 10], [80, 109.4, 10], [-225.6, 116.2, 10], [-84, 103, 13], [4, 115, 14], [-52, 146, 10]];
      let n = 0;
      for (const [id, step, off] of [['joo-chiat', 38, 2.95], ['east-coast', 46, 4.9], ['dunman', 52, 3.4], ['still', 56, 3.9]] as const) {
        const cross = others(id);
        stationsOf(id, step).forEach((p, i) => {
          if (!i || Math.abs(p.x) > 250 || Math.abs(p.z) > 198 || nearLine(cross, p.x, p.z, 15) || keepOut.some(([x, z, d]) => Math.hypot(p.x - x, p.z - z) < d)) return;
          const f = frame(p.x, p.z, Math.atan2(-p.dz, p.dx)), side = i % 2 ? 1 : -1; n++;
          f.b(0, .75, side * off, 4.2, 1, 1.8, [canvas[0], canvas[4], dark, canvas[2], stone, canvas[3]][n % 6], true); f.b(-.2, 1.5, side * off, 2.3, .6, 1.6, glass); f.s(0, side * off, 4.2, 1.8, 1.8);
        });
      }
    }
    // East Coast Road: a lorry unloading on the north side west of the junction and a bus at its stop on the south
    // side east of it, a bus shelter in front of Katong Square, and two trees on the south pavement.
    lorry(-84, 103.2, Math.PI / 2, 2);
    // Joo Chiat Road south of the junction: a lorry on one side and a van on the other, out of step.
    lorry(-51.6, 116.6, 0, 4); lorry(-54, 146.5, Math.PI, 0, 4.6);
    for (const [x, z, n] of [[-57.2, 119.4, 2], [-48.9, 150, 3]] as const) { box(x, 1.3, z + .3, 1.7, 2.1, 3.6, canvas[n], scene, true); box(x, 1, z - 2, 1.6, 1.5, 1.1, canvas[n], scene, true); box(x, 1.45, z - 2.2, 1.64, .6, .8, glass); solid(x, z, 1.7, 4.9); }
    { box(4, 1.9, 115, 11.4, 3.1, 2.7, lacquer, scene, true); box(4, 2.5, 115, 10.6, 1.1, 2.8, dark); box(4, 3.55, 115, 10.8, .2, 2.5, white); solid(4, 115, 11.4, 2.7); }
    { box(-172, 2.7, 124.5, 8, .2, 2.4, zinc, scene, true); for (const dx of [-3.6, 3.6]) { box(-172 + dx, 1.35, 125.5, .2, 2.7, .2, steel); solid(-172 + dx, 125.5, .3, .3); } box(-172, 1.3, 125.65, 7, 1.8, .1, glass); low(-172, 125.65, 7.2, .3, 2.6); bench(-172, 124.9, 4, .6); }
    for (const [x, z] of [[-160, 122], [-98, 115.4]] as const) shade('yellow-rain-tree', x, z, 9);

    // i12 Katong: a counter across the middle of the court near each end, with a way past on both sides, so nobody
    // sees down its length; and at the back a taxi shelter, bollards and a bench.
    { const passage = -7;
      for (const [z, n] of [[136.5, 1], [174, 3]] as const) { box(passage, 1.2, z, 7, 2.4, 2.4, canvas[n], scene, true); solid(passage, z, 7, 2.4); box(passage, 2.5, z, 7.6, .2, 3, white); box(passage, 1.5, z + (n === 1 ? 1.25 : -1.25), 5, 1, .12, dark); }
      box(passage, 2.9, 197.4, 12, .2, 3, zinc, scene, true); for (const dx of [-5.6, 5.6]) { box(passage + dx, 1.45, 198.4, .25, 2.9, .25, steel); solid(passage + dx, 198.4, .35, .35); } bench(passage, 198.2, 6, .7);
      for (const dx of [-26, -23, 23, 26]) { cylinder(passage + dx, .5, 186.6, .16, 1, steel); solid(passage + dx, 186.6, .4, .4); }
    }
    // Katong Square: a canopy over the hotel's door, planters that split the courtyard, and palms by the arch.
    { const h = mid(KATONG_HOTEL);
      box(h.x, 4.3, KATONG_HOTEL.minZ - 2.6, 12, .3, 5.2, zinc, scene, true); for (const dx of [-5.6, 5.6]) { box(h.x + dx, 2.15, KATONG_HOTEL.minZ - 4.9, .3, 4.3, .3, steel); solid(h.x + dx, KATONG_HOTEL.minZ - 4.9, .4, .4); }
      for (const [x, z, w, d] of [[-118, 164, 8, 1.4], [-140, 164, 1.4, 7], [-104, 181, 1.4, 8]] as const) { box(x, .55, z, w, 1.1, d, stone); box(x, 1.25, z, w - .3, .5, d - .3, leaf); low(x, z, w, d, 1.5); }
      for (const dx of [-7, 7]) { kit.palm('royal', -129 + dx, 157.4, 8.6); solid(-129 + dx, 157.4, .9, .9); }
    }
    // The temple's court: a gold flagstaff in line with the gate, a small shrine in the corner and two palms.
    { const r = KATONG_HINDU_TEMPLE, cz = (r.minZ + r.maxZ) / 2;
      cylinder(-146.6, 4.5, cz - 4.4, .18, 9, gold); solid(-146.6, cz - 4.4, .5, .5); box(-146.6, 9.2, cz - 4.4, 1.2, .16, .16, gold);
      box(r.maxX - 3.4, 1.4, r.maxZ - 3.4, 3, 2.8, 3, cream, scene, true); solid(r.maxX - 3.4, r.maxZ - 3.4, 3, 3); hip(r.maxX - 3.4, 2.8, r.maxZ - 3.4, 3.6, 1.6, 3.6, gold);
      for (const dz of [-12.6, 12.6]) { kit.palm('coconut', r.minX + 4, cz + dz, 9); solid(r.minX + 4, cz + dz, .8, .8); }
    }
    // The mosque: a shoe rack by the door. Kuan Im Tng: a string of red lanterns over the gate.
    { box(-69.5, .65, -190.5, .9, 1.3, 4, wood); low(-69.5, -190.5, .9, 4, 1.5); for (let n = 0; n < 4; n++) box(-69.5, 1.45, -192 + n, .5, .22, .7, canvas[(n + 1) % 5]); }
    for (let dx = -6; dx <= 6; dx += 2) blob(44 + dx, 4.7, -176, .32, .4, .32, lacquer);
    // Karikal Mahal: a low wall on East Coast Road with a gate, and a fountain on the lawn.
    { wall(202, 125.4, 226, 125.4, 1.2, white, terra); wall(238, 125.4, 258, 125.4, 1.2, white, terra);
      for (const x of [226.6, 237.4]) { box(x, 1.2, 125.4, 1.04, 2.8, 1.04, white, scene, true); solid(x, 125.4, 1, 1); }
      cylinder(232, .4, 146, 2.2, .8, stone); solid(232, 146, 4.4, 4.4); kit.obstacles[kit.obstacles.length - 1].maxY = 1; cylinder(232, 1.1, 146, .3, 1.4, stone); blob(232, 1.9, 146, .7, .3, .7, teal);
    }
    // The bungalows: a car on each drive.
    KATONG_BUNGALOW_HOUSES.forEach(([x, z], n) => parked(x - 19.6, z + 5.6, false, n + 1));
    // The church: a statue on the lawn. The field: a low fence on the Still Road side with two gates.
    { box(155, .6, 153.6, 1.4, 1.2, 1.4, stone); low(155, 153.6, 1.4, 1.4, 1.6); box(155, 2, 153.6, .6, 1.6, .5, white); blob(155, 3, 153.6, .3, .3, .3, white); }
    { const f = KATONG_FIELD; for (const [a, b] of [[f.minZ + 1, f.minZ + 20], [f.minZ + 25, f.maxZ - 22], [f.maxZ - 17, f.maxZ - 1]] as const) { box(f.minX + .4, .8, (a + b) / 2, .12, .1, b - a, steel); box(f.minX + .4, .4, (a + b) / 2, .12, .1, b - a, steel); for (let z = a; z <= b; z += (b - a) / Math.round((b - a) / 3)) box(f.minX + .4, .45, z, .12, .9, .12, steel); low(f.minX + .4, (a + b) / 2, .2, b - a, .9); } }
    // Dunman's green: a fitness corner of three bars. The Red House: a bread cart at its corner.
    for (const [x, h] of [[-214, 2.2], [-210, 1.4], [-206, 1.8]] as const) { for (const dz of [-.7, .7]) box(x, h / 2, -36 + dz, .1, h, .1, steel); box(x, h, -36, .1, .1, 1.5, steel); low(x, -36, .3, 1.6, h); }
    { box(-204.6, .6, 108, 1.4, 1.2, 2.4, wood); low(-204.6, 108, 1.4, 2.4, 1.3); box(-204.6, 1.3, 108, 1.2, .2, 2.2, canvas[1]); box(-204.6, 2.3, 108, 1.8, .12, 2.8, canvas[2], scene, true); for (const dz of [-1.3, 1.3]) box(-204.6, 1.75, 108 + dz, .08, 1.1, .08, dark); }
    // Bins and crates along the back lanes, at the lane's edge and only where there is clear ground for them.
    {
      const free = (x: number, z: number, r: number) => !kit.obstacles.some(o => x + r > o.minX && x - r < o.maxX && z + r > o.minZ && z - r < o.maxZ);
      let n = 0;
      for (const id of ['lane-a', 'lane-b', 'lane-c', 'lane-d', 'lane-w1', 'lane-s', 'lane-s2']) stationsOf(id, 23).forEach((p, i) => {
        const side = (i + id.length) % 2 ? 1 : -1, x = p.x - p.dz * 2.5 * side, z = p.z + p.dx * 2.5 * side;
        if (!i || !free(x, z, 1.5) || Math.hypot(x + 2, z + 17.6) < 26 || Math.hypot(x + 14.6, z + 71.5) < 22) return;
        const f = frame(x, z, Math.atan2(-p.dz, p.dx)); n++;
        if (n % 3 === 0) { for (const dx of [-.5, .5]) { f.b(dx, .55, 0, .8, 1.1, .8, jade); f.b(dx, 1.13, 0, .86, .08, .86, dark); } f.s(0, 0, 1.9, .9, 1.2); }
        else if (n % 3 === 1) { f.b(0, .4, 0, 1.4, .8, 1, wood); f.b(.2, 1.05, 0, .9, .5, .8, canvas[n % 5]); f.s(0, 0, 1.4, 1, 1.3); }
        else { pot(f, -.5, 0, true); pot(f, .4, .1); }
      });
    }

    // A sign over each road out: to Geylang Serai and Joo Chiat Complex at the north end of Joo Chiat Road, and to
    // Changi at the east end of East Coast Road.
    { const a = sign('GEYLANG SERAI · JOO CHIAT COMPLEX', -50.4, 6.2, -206, 14, 1.2, '#2f5a3c'); for (const dx of [-7.4, 7.4]) { box(-50.4 + dx, 3.4, -206, .4, 6.8, .4, steel); solid(-50.4 + dx, -206, .5, .5); } a.position.z = -205.7; }
    { const a = sign('SIGLAP · BEDOK · CHANGI', 261, 6.2, 113.7, 14, 1.2, '#2f5a3c'); a.rotation.y = -Math.PI / 2; for (const dz of [-10.4, 10.4]) { box(261.3, 3.4, 113.7 + dz, .4, 6.8, .4, steel); solid(261.3, 113.7 + dz, .5, .5); } }
  }
}
