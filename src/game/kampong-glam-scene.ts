import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KAMPONG_GLAM_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy, stageTree } from './stage-props';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import type { PlantSpecies } from './plant-species';
import { kampongGlamStreet, KAMPONG_GLAM_AREAS, KAMPONG_GLAM_BUGIS_JUNCTION, KAMPONG_GLAM_GEDUNG_KUNING, KAMPONG_GLAM_GOLDEN_LANDMARK, KAMPONG_GLAM_HAJJAH_FATIMAH, KAMPONG_GLAM_ISTANA, KAMPONG_GLAM_MALABAR, KAMPONG_GLAM_MALL, KAMPONG_GLAM_MOSQUE, KAMPONG_GLAM_PARKVIEW, KAMPONG_GLAM_ROWS, KAMPONG_GLAM_STREETS, type KampongGlamRow } from './kampong-glam-layout';

export { KAMPONG_GLAM_MAP_ROADS } from './kampong-glam-layout';
/** On the Bussorah Street mall, looking down it to the mosque. */
export const KAMPONG_GLAM_SPAWN = { x: 10, z: -85, yaw: Math.PI };
export const KAMPONG_GLAM_BOUNDS = { minX: -230, maxX: 230, minZ: -200, maxZ: 200 };
export { KAMPONG_GLAM_STAMPS } from '../data/region-stamps.ts';

/**
 * An authored, compressed Kampong Glam, built to the `quarter` plan (docs/KAMPONG-GLAM.md): the domed mosque closes a
 * palm-lined mall, with Arab Street, Haji Lane and Bali Lane on one side of it, Kandahar Street and the Istana in its
 * walled grounds on the other, Beach Road and North Bridge Road across the ends and the malls on Victoria Street.
 * Two outdoor previews were reviewed in September 2026; the mosque's domes and entrance, the Bussorah frontages and
 * the palace railing are informed by them. Everything else, the street layout included, is drawn from general
 * knowledge and compressed; the map is turned from the compass so the mosque keeps its place.
 */
export function buildKampongGlamScene() {
  const kit = createSceneKit({ look: 'heritage',
    background: '#cfdce0', fogNear: 250, fogFar: 740,
    sun: { x: -90, y: 200, z: -120 }, shadow: { extent: 240, far: 600 },
    hemisphere: { sky: '#f8f5ec', ground: '#7d7566', intensity: 1.8 },
  });
  const { scene, box, cylinder, solid, sign, blob, walker, stampRings, mat, geo } = kit;

  const white = mat('#eae7d9'), paving = mat('#c3bba9'), plaster = mat('#efe7d6'), cream = mat('#e6dcc2'), dark = mat('#3a4448'), wood = mat('#7d6146');
  const gold = mat('#c6a13c', 0.4, 0.6), domeGold = mat('#cfa73f', 0.35, 0.62), teal = mat('#2c7a74');
  const terra = mat('#b2694c'), tileDark = mat('#8d4b38'), orange = mat('#f0a044'), leaf = mat('#5f8a4e');
  const glass = mat('#61818d', 0.28, 0.25), stone = mat('#bcbcb4'), skin = mat('#b18c71');
  const lane = ['#d96a8f', '#57a6c4', '#e0b13f', '#6fae72', '#c9705a', '#8d78bb'].map(color => mat(color));
  const fabric = ['#b23a48', '#2f6b9c', '#d6a12d', '#3f8f6b', '#8b4f9e'].map(color => mat(color));
  const painted = ['#ead9b8', '#cfe0d2', '#e7c9a4', '#d6dfe6', '#e9d28f', '#dcc3c0', '#c8d6b4', '#f0e2c8'].map(color => mat(color));
  const shutters = ['#2c7a74', '#7c2a38', '#31557a', '#6b5a2e'].map(color => mat(color));
  /** Every row's shopfront is a run of shop windows after dark (world-night-lights SHOP_LAYOUTS). */
  const shopfront = mat('#39464a'); shopfront.userData.nightShopWindow = ['carpets', 'textiles', 'perfumery', 'cafe', 'lighting'];

  // Ground. One paved base, then every patch and street of the layout laid flat on it: planting, squares, pavements,
  // then the carriageways and lanes. Nothing here collides.
  box(0, -.6, 0, 520, 1, 460, paving);
  // Flat layers a few centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const lawn = layer('#8ca071', 1), square = layer('#cbbfa6', 2), pavement = layer('#c9c0ae', 3), laneGround = layer('#b5a892', 4), tarmac = layer('#5b6164', 5);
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
  for (const area of KAMPONG_GLAM_AREAS) flat(planOutline(area), area.kind === 'planting' ? lawn : square, area.kind === 'planting' ? -.07 : .004);
  for (const street of KAMPONG_GLAM_STREETS) if (streetPavement(street)) flat(planRibbon(planPath(street), street.width + streetPavement(street) * 2), pavement, .008);
  for (const street of KAMPONG_GLAM_STREETS) flat(planRibbon(planPath(street), street.width), street.kind === 'road' ? tarmac : laneGround, street.kind === 'road' ? .02 : .012);
  // A broken centre line down each road wide enough for two lanes.
  for (const street of KAMPONG_GLAM_STREETS) if (street.kind === 'road' && street.width >= 8) {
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

  // Trades a visitor expects on these streets, on a board over the five-foot way.
  const TRADES: readonly (readonly [string, string])[] = [['PERSIAN CARPETS', '#7c2a38'], ['TEXTILES & SILK', '#2f5a7a'], ['PERFUMES', '#6b4a8a'], ['BATIK HOUSE', '#8a5a1f'], ['NASI PADANG', '#2f5a3c'], ['TEH TARIK', '#a5532a'], ['LAMPS & LANTERNS', '#3a4a55'], ['RATTAN & BASKETS', '#6b5a2e'], ['KEBAB HOUSE', '#7a1f1a'], ['SONGKOK MAKER', '#2f4a3c'], ['CAFE', '#4a3a6e'], ['MURTABAK', '#9c4a2f']];
  const boards = new Map<number, THREE.Mesh>();
  /** Boards of one trade share a panel, so a district of names costs a dozen textures. */
  function board(index: number, x: number, z: number, yaw: number, y = 4.95) {
    const key = ((index % TRADES.length) + TRADES.length) % TRADES.length, [text, color] = TRADES[key], first = boards.get(key);
    const panel = first ? first.clone() : sign(text, x, y, z, 5, .8, color, '#f6e7b8');
    if (first) scene.add(panel); else boards.set(key, panel);
    panel.position.set(x, y, z); panel.rotation.y = yaw;
  }

  /**
   * A row of two-storey shophouses along a frontage that may bend. Each house is a painted front between party walls
   * under a tiled roof; the ground floor is set back behind piers, so the front of the row is a covered five-foot
   * way. A `lane` row has no covered walk: its fronts stand straight on the lane, brightly painted, with a mural
   * across the upper floor and an awning over the door. Where two stretches meet, a turned box closes the gap behind
   * the corner. A stretch may have a plain rear block.
   */
  function terrace(row: KampongGlamRow) {
    const depth = row.depth, tall = row.lane ? 8.6 : 10.7, fronts = row.lane ? lane : painted;
    let house = Math.abs(Math.round(row.points[0][0] / 7 + row.points[0][1] / 5));
    for (let i = 1; i < row.points.length; i++) {
      const f = along(row.points[i - 1], row.points[i]), count = Math.max(1, Math.round(f.length / (row.lane ? 5.4 : 7))), width = f.length / count, back = row.backs[i - 1] ?? 0;
      f.s(f.length / 2, -depth / 2, f.length, depth);
      // The rear block runs into the houses, so no two faces meet flush. Heights step a few centimetres from piece to
      // piece so that where two overlap at a bend no two faces of different paint lie in one plane
      // (surface-ownership would cut each into a draw of its own).
      if (back) { f.b(f.length / 2, 4.2, -depth - back / 2 + .3, f.length - .8, 8.4 + (i % 4) * .12, back + .6, plaster, true); f.s(f.length / 2, -depth - back / 2, f.length - .8, back); }
      // The back of the stretch, on the lane: a door and a window to a house, an air-conditioner here and there.
      const rear = -depth - back - .04;
      for (let u = 2.2, n = 0; u < f.length - 2; u += 4.6, n++) {
        f.b(u, 1.1, rear, 1.1, 2.2, .2, shutters[(house + n) % shutters.length]); f.b(u + 1.9, tall * .55, rear, 1.3, 1.5, .2, dark);
        if (n % 2) f.b(u + 1.9, tall * .42, rear - .25, .9, .6, .5, stone);
      }
      // Where the row stops at a side street, its end wall has two shuttered windows and a painted dado.
      for (const [end, out] of [[0, -1], [f.length, 1]] as const) if (end ? i === row.points.length - 1 : i === 1) {
        for (const v of [-depth * .3, -depth * .7]) f.b(end + out * .32, tall * .69, v, .2, 2.4, 1.5, shutters[(house + (v < -depth / 2 ? 1 : 0)) % shutters.length]);
        f.b(end + out * .3, 1.3, -depth / 2, .14, 2.6, depth - 1.4, (row.lane ? lane : fabric)[(house + (end ? 3 : 0)) % 5]);
      }
      if (!row.lane) {
        // One slab over the five-foot way and one floor under it for the whole stretch. The floor is a deep box sunk
        // into the ground: a thin slab would be taken for a ground overlay and cut against its neighbours.
        f.b(f.length / 2, 4.3, 1.95, f.length, .45, 4.3, cream, true);
        f.b(f.length / 2, -.63, 2, f.length, 1.3, 4.1, stone);
      }
      f.b(f.length / 2, tall + 1.05, -depth / 2, f.length - .5, .14, 1.1, tileDark);
      for (let n = 0; n <= count; n++) {
        // Party walls stand proud of the fronts and above the eaves; a pier carries the floor over the walk.
        f.b(n * width, tall / 2 + .15, -depth / 2 + .2, .5, tall + .7, depth + .5, cream, true);
        if (!row.lane && (n || i === 1)) { f.b(n * width, 2.05, 3.7, .5, 4.1, .5, cream); f.s(n * width, 3.7, .6, .6); }
      }
      for (let n = 0; n < count; n++, house++) {
        const x = (n + .5) * width, body = fronts[house % fronts.length];
        f.b(x, tall / 2 - .3, -depth / 2, width - .3, tall + (house % 5) * .14, depth - .1, body, true);
        for (const side of [-1, 1]) f.b(x, tall + .3, -depth / 2 + side * depth * .28, width - .2, .4, depth * .63, terra, true, side * .2);
        f.b(x, 1.75, .14, width - 1.6, 3.3, .24, shopfront);
        if (row.lane) {
          // A mural across the upper floor in two blocks of colour, one window, and a canvas awning over the door.
          f.b(x - width * .18, 6.1, .12, width * .5, 3.3, .2, lane[(house + 2) % lane.length]); f.b(x + width * .24, 5.5, .14, width * .3, 2.1, .2, lane[(house + 4) % lane.length]);
          f.b(x + width * .2, 6.6, .2, 1.3, 1.6, .2, shutters[house % shutters.length]);
          f.b(x, 3.6, .95, width - .8, .1, 1.6, fabric[house % fabric.length], true, .34);
          if (house % 2) f.b(x, 7.95, .5, width - 1.4, .5, .7, leaf);
          // A potted plant by some doors on one side of the lane, tucked against the wall.
          if (house % 3 === 0 && row.id.includes('-r')) { f.b(x - width * .36, .4, .34, .5, .8, .5, terra); f.b(x - width * .36, 1.15, .34, .7, .8, .7, leaf); f.s(x - width * .36, .34, .56, .56, 1.5); }
        } else {
          for (const dx of [-width * .22, width * .22]) f.b(x + dx, 7.4, .1, width * .26, 3, .22, shutters[(house + (dx > 0 ? 1 : 0)) % shutters.length]);
          f.b(x, 9.3, .28, width - 1, .26, .46, cream); f.b(x, 5.5, .26, width - 1, .22, .4, cream);
          const [bx, bz] = f.at(x, 4.16); board(house, bx, bz, f.yaw);
          // A canvas awning out over the pavement on some fronts, and lengths of cloth hung out on others.
          if (house % 3 === 0) f.b(x, 3.55, 5.1, width - 1.2, .12, 2.3, fabric[house % fabric.length], true, .3);
          else if (house % 3 === 1) for (const dx of [-1.2, 0, 1.2]) f.b(x + dx, 3.2, 3.95, .7, 1.7 + (dx ? 0 : .3), .08, fabric[(house + Math.round(dx) + 5) % fabric.length]);
          if (row.id.startsWith('arab') && house % 2 === 0) {
            // Arab Street: a table of folded carpets at the outer edge of the five-foot way, between the piers, and
            // three rolled ones stood against the wall. The wall side of the walk stays clear from end to end.
            f.b(x, .5, 3.05, 2.2, 1, 1.2, wood); f.s(x, 3.05, 2.2, 1.2, 1.5);
            for (let n = 0; n < 3; n++) f.b(x, 1.08 + n * .14, 3.05, 2 - n * .2, .14, 1.1 - n * .1, fabric[(house + n) % fabric.length]);
            for (let n = 0; n < 3; n++) f.c(x + width * .2 + n * .44, 1.1, .5, .2, 2.2, fabric[(house + n + 2) % fabric.length]);
          }
          if ((row.id.startsWith('kandahar') || row.id.startsWith('baghdad')) && house % 2) {
            // The restaurant streets: a table and two stools at the outer edge of the five-foot way.
            f.c(x, .75, 2.85, .6, .08, wood); f.c(x, .38, 2.85, .07, .75, dark); f.s(x, 2.85, 1.2, 1.2, .8);
            for (const dx of [-1.05, 1.05]) f.b(x + dx, .25, 2.85, .4, .5, .4, fabric[(house + 1) % fabric.length]);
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

  /** Domed prayer hall with corner minarets and an arcaded forecourt. */
  function mosque(x: number, z: number) {
    box(x, 0.2, z, 96, 0.4, 80, paving);
    box(x, 9, z, 60, 18, 46, cream, scene, true); solid(x, z, 70, 54);
    box(x, 18.6, z, 64, 1.6, 50, plaster);
    // Arcaded facade: horseshoe openings under a banded parapet.
    const archGeo = geo(new THREE.TorusGeometry(2.4, 0.42, 6, 14, Math.PI));
    for (let dx = -26; dx <= 26; dx += 8.6) {
      box(x + dx, 4.2, z - 23.4, 1.5, 8.4, 1.5, plaster);
      const arch = new THREE.Mesh(archGeo, plaster); arch.position.set(x + dx + 4.3, 8.4, z - 23.4); scene.add(arch);
      box(x + dx + 4.3, 3.4, z - 23.6, 5.6, 6.8, 0.3, dark);
    }
    for (const band of [11.4, 12.6, 13.8]) box(x, band, z - 23.6, 62, 0.45, 0.35, teal);
    // The Bussorah photo has a tall central entrance bay beneath the dome,
    // with narrow pointed windows; avoid a uniformly low arcade silhouette.
    box(x, 13.5, z - 19, 25, 27, 10, plaster);
    for (const dx of [-9, 0, 9]) {
      box(x + dx, 19, z - 24.2, 3.5, 7, 0.4, wood);
      const point = new THREE.Mesh(geo(new THREE.ConeGeometry(2, 2.8, 4)), dark);
      point.position.set(x + dx, 23.6, z - 24.4); point.scale.z = 0.2; scene.add(point);
      for (const edge of [-2.4, 2.4]) box(x + dx + edge, 19, z - 24.5, 0.45, 9, 0.5, cream);
    }
    box(x, 27, z - 19, 27, 0.8, 12, cream);
    // Two onion domes along the prayer hall axis, each with the dark bottle
    // band beneath its gold shell (NHB Sultan Mosque architectural record).
    for (const dz of [-13, 13]) {
      cylinder(x, 28.5, z + dz, 11, 4, plaster);
      cylinder(x, 30.5, z + dz, 11.2, 1.5, dark);
      const profile = [[0, 10.7], [2, 12], [5, 12.8], [8, 11.9], [11, 9.1], [14, 5.4], [17, 1.2]];
      const points = profile.map(([height, radius]) => new THREE.Vector2(radius, height));
      const dome = new THREE.Mesh(geo(new THREE.LatheGeometry(points, 28)), domeGold);
      dome.position.set(x, 31.2, z + dz); scene.add(dome);
      cylinder(x, 50, z + dz, 0.3, 4, gold);
      const crescent = new THREE.Mesh(geo(new THREE.TorusGeometry(1.3, 0.24, 6, 16, Math.PI * 1.55)), gold);
      crescent.position.set(x, 52, z + dz); crescent.rotation.z = 0.7; scene.add(crescent);
    }
    // Corner minarets with balconies and capped lanterns.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const mx = x + sx * 36, mz = z + sz * 27;
      cylinder(mx, 14, mz, 3.1, 28, plaster); solid(mx, mz, 6.6, 6.6);
      for (const y of [12, 20]) { cylinder(mx, y, mz, 4.1, 0.9, teal); cylinder(mx, y + 1.4, mz, 3.6, 1.8, plaster); }
      cylinder(mx, 29.6, mz, 3.6, 3.2, plaster);
      for (let dy = 0; dy < 5; dy++) cylinder(mx, 31.6 + dy * 1.2, mz, 3.4 * Math.cos(dy / 5 * Math.PI / 2.1), 1.3, domeGold);
      cylinder(mx, 38.6, mz, 0.55, 3, gold);
    }
    const mosqueSign = sign('SULTAN MOSQUE', x, 15.8, z - 24.2, 30, 2.2, '#1f5b57');
    if (mosqueSign) mosqueSign.rotation.y = Math.PI;
    // The court's wall: waist high, so the mosque is seen over it from every street, with a gate on each side. The
    // north side is open across the mall's width, which keeps the view of the dome down Bussorah Street.
    const wall = (wx: number, wz: number, w: number, d: number) => { box(wx, .9, wz, w, 1, d, cream); box(wx, 1.45, wz, w + .2, .14, d + .2, teal); low(wx, wz, w, d, 1.5); };
    const pier = (px: number, pz: number) => { box(px, 1.6, pz, 1, 2.4, 1, plaster); box(px, 2.95, pz, 1.3, .3, 1.3, teal); blob(px, 3.4, pz, .45, .5, .45, gold); solid(px, pz, 1, 1); };
    const west = x - 47.4, east = x + 47.4, north = z - 39.4, south = z + 42;
    wall((west + x - 16) / 2, north, x - 16 - west, .6); wall((x + 16 + east) / 2, north, east - x - 16, .6);
    wall((west + x - 4) / 2, south, x - 4 - west, .6); wall((x + 4 + east) / 2, south, east - x - 4, .6);
    for (const wx of [west, east]) { wall(wx, (north + z - 6) / 2, .6, z - 6 - north - .7); wall(wx, (z + 2 + south) / 2, .6, south - z - 2 - .7); }
    for (const [px, pz] of [[x - 16, north], [x + 16, north], [x - 4, south], [x + 4, south], [west, z - 6], [west, z + 2], [east, z - 6], [east, z + 2]] as const) pier(px, pz);
  }

  /** Pedestrian mall: banded paving, palms, cafe seating and a view corridor. */
  function palmMall(x: number, fromZ: number, toZ: number) {
    box(x, 0.16, (fromZ + toZ) / 2, 44, 0.3, toZ - fromZ, paving);
    for (let z = fromZ; z < toZ; z += 6) box(x, 0.32, z, 42, 0.02, 4.4, (Math.round(z / 6) % 2) ? cream : stone);
    for (let z = fromZ + 8; z < toZ - 12; z += 18) for (const side of [-1, 1]) {
      const px = x + side * 17;
      // Royal palms (Roystonea regia): an authored avenue palm; the mall's real species is not confirmed.
      kit.palm('royal', px, z, 8.8); solid(px, z, 1, 1);
      box(px + side * 3.6, 0.85, z + 4, 3.2, 0.2, 3.2, wood); solid(px + side * 3.6, z + 4, 3.4, 3.4);
      for (const dz of [-1.3, 1.3]) box(px + side * 3.6, 0.5, z + 4 + dz, 2.6, 1, 0.9, cream);
    }
  }

  /** Two-storey heritage villa with a hipped roof and verandah, in grounds behind a railing and a wall. */
  function heritageVilla() {
    const g = KAMPONG_GLAM_ISTANA, { x, z } = g;
    box(x, 8, z, 52, 16, 34, cream, scene, true); solid(x, z, 54, 36);
    for (const side of [-1, 1]) { const roof = box(x, 17, z + side * 9.6, 56, 0.6, 21, terra, scene, true); roof.rotation.x = side * 0.28; }
    // Broad hipped Malay limas roof, without the previously invented cupola.
    const hip = new THREE.Mesh(geo(new THREE.ConeGeometry(1, 1, 4)), terra);
    hip.position.set(x, 20, z); hip.scale.set(40, 10, 27); hip.rotation.y = Math.PI / 4; scene.add(hip);
    for (const level of [4.4, 11.4]) for (let dx = -22; dx <= 22; dx += 7.4) {
      box(x + dx, level, z - 17.3, 3, 4.4, 0.25, dark);
      box(x + dx, level + 2.6, z - 17.5, 3.8, 0.3, 0.5, cream);
      for (const side of [-1, 1]) { const shutter = box(x + dx + side * 2.1, level, z - 17.6, 0.9, 4.2, 0.14, teal); shutter.rotation.y = side * 0.4; }
    }
    box(x, 5.4, z - 19.4, 56, 0.4, 5, cream, scene, true);
    for (let dx = -24; dx <= 24; dx += 8) { cylinder(x + dx, 2.7, z - 21.4, 0.34, 5.4, cream); solid(x + dx, z - 21.4, 0.8, 0.8); }
    const heritageSign = sign('MALAY HERITAGE CENTRE', x, 7.4, z - 20.1, 32, 2.1, '#1f5b57');
    if (heritageSign) heritageSign.rotation.y = Math.PI;
    // The palace railing along the front of the grounds, parted for the gate at the end of Sultan Gate.
    const gate = -121, front = g.minZ + 3;
    for (let px = g.minX + 2; px <= g.maxX - 2; px += 4) if (Math.abs(px - gate) > 5) box(px, 1.1, front, 0.4, 2.2, 0.4, teal);
    for (const [a, b] of [[g.minX, gate - 5], [gate + 5, g.maxX]] as const) { box((a + b) / 2, 2.3, front, b - a, 0.35, 0.5, teal); box((a + b) / 2, .35, front, b - a, 0.7, 0.6, cream); solid((a + b) / 2, front, b - a, .6); }
    for (const side of [-1, 1]) { box(gate + side * 5, 2, front, 1.4, 4, 1.4, cream, scene, true); box(gate + side * 5, 4.2, front, 1.8, .4, 1.8, teal); solid(gate + side * 5, front, 1.4, 1.4); }
    // A plastered wall round the other three sides, with a door in each.
    const wallH = 2.6, wall = (wx: number, wz: number, w: number, d: number) => { box(wx, wallH / 2, wz, w, wallH, d, plaster); box(wx, wallH + .1, wz, w + .3, .2, d + .3, terra); solid(wx, wz, w, d); };
    for (const [wx, door] of [[g.minX, 14.5], [g.maxX, 18]] as const) { wall(wx, (front + door - 3) / 2, .7, door - 3 - front + .7); wall(wx, (door + 3 + g.maxZ) / 2, .7, g.maxZ - door - 3 + .7); }
    wall((g.minX + x - 3) / 2, g.maxZ, x - 3 - g.minX, .7 - .02); wall((x + 3 + g.maxX) / 2, g.maxZ, g.maxX - x - 3, .7 - .02);
    // Old trees in the corners of the grounds.
    for (const [dx, dz, h] of [[-34, -30, 12], [34, -32, 11], [-36, 32, 12], [32, 34, 11]] as const) shade('tembusu', x + dx, z + dz, h);
  }

  /** Glass retail block over a podium, with a street-level station entrance. */
  function mallBlock(x: number, z: number) {
    // Open retail atrium replaces the sealed podium; the upper mass is retained.
    for (const dx of [-40, 40]) for (const dz of [-29, 0, 29]) {
      box(x + dx, 7, z + dz, 0.8, 14, 0.8, stone); solid(x + dx, z + dz, 0.8, 0.8);
    }
    for (let y = 13; y < 14; y += 3.4) for (let dx = -38; dx < 40; dx += 6.4) {
      box(x + dx, y, z - 31.3, 5.6, 2.4, 0.4, glass);
      box(x + dx, y, z + 31.3, 5.6, 2.4, 0.4, glass);
    }
    // Carry the retained upper block through the opened podium to the ground.
    for (const dx of [-29, 29]) for (const dz of [-20, 14]) {
      box(x + dx, 7, z + dz, 0.9, 14, 0.9, stone);
      solid(x + dx, z + dz, 0.9, 0.9); kit.obstacles[kit.obstacles.length - 1].maxY = 14;
    }
    box(x, 22, z - 6, 62, 16, 44, glass, scene, true);
    for (let dx = -30; dx < 32; dx += 5.2) box(x + dx, 22, z - 28.2, 0.5, 16, 0.6, stone);
    box(x, 30.6, z - 6, 66, 1.4, 48, stone);
    box(x - 30, 2.4, z + 34, 16, 4.8, 8, dark); solid(x - 30, z + 34, 16, 8);
    box(x - 30, 5.2, z + 34, 18, 0.4, 10, glass, scene, true);
    sign('DT14  BUGIS', x - 30, 6.2, z + 38.4, 14, 1.4, '#1c4f8a');
    sign('GOLDEN LANDMARK', x, 15.6, z + 32.4, 40, 2.3, '#3a4448');
    const north = sign('GOLDEN LANDMARK', x, 15.6, z - 32.4, 40, 2.3, '#3a4448'); if (north) north.rotation.y = Math.PI;
  }

  mosque(KAMPONG_GLAM_MOSQUE.x, KAMPONG_GLAM_MOSQUE.z);
  palmMall(KAMPONG_GLAM_MALL.x, KAMPONG_GLAM_MALL.fromZ, KAMPONG_GLAM_MALL.toZ);
  // Bussorah's reviewed view is a close, shop-lined pedestrian corridor.
  // Low cream terraces frame the mosque rather than leaving an empty lawn.
  for (const side of [-1, 1]) for (let z = -108; z <= -48; z += 12) {
    const x = 10 + side * 30, front = x - side * 7.2;
    box(x, 5.2, z, 14, 10.4, 11.6, plaster, scene, true); solid(x, z, 14, 11.6);
    box(x, 11, z, 15, 0.6, 12, terra);
    box(front, 5, z, 4, 0.4, 12, cream);
    for (const dz of [-4.8, 4.8]) {
      cylinder(front - side * 1.7, 2.4, z + dz, 0.28, 4.8, cream);
      solid(front - side * 1.7, z + dz, 0.7, 0.7);
    }
    for (const dz of [-3, 0, 3]) {
      box(front, 7.7, z + dz, 0.25, 3.3, 2.2, wood);
      box(front - side * 0.2, 9.5, z + dz, 0.4, 0.25, 2.8, cream);
    }
    const awning = box(front - side * 1.4, 3.6, z, 3.6, 0.2, 10.4, side === -1 ? teal : lane[1]);
    awning.rotation.z = side * 0.18;
  }
  heritageVilla();
  mallBlock(KAMPONG_GLAM_GOLDEN_LANDMARK.x, KAMPONG_GLAM_GOLDEN_LANDMARK.z);
  landmarks();
  for (const row of KAMPONG_GLAM_ROWS) terrace(row);
  furnish();

  // Levolution (docs/LEVOLUTION.md): a steel awning over the cafe tables on Bali Lane's lawn.
  stageCanopy(kit, 'court-awning', 158.5, 24, 7, 12);

  const pedestrians = ['#eae7d9', '#57a6c4', '#d96a8f', '#6fae72'].map(color => mat(color))
    .flatMap((shirt, index) => [walker([-4.4, 9, 10.2, 18.4][index], -90, shirt, skin, dark), walker(-40 + index * 8, -27, shirt, skin, dark)]);
  const car = kit.car(mat('#8a9ba6'), glass, mat('#ded9c9'), dark);
  const stamps = stampRings(KAMPONG_GLAM_STAMPS, orange);
  scene.userData.districtFeatures = ['ribbed-onion-dome', 'corner-minarets', 'horseshoe-arcade', 'palm-lined-mall', 'walled-mosque-court', 'bent-streets', 'shophouse-five-foot-ways', 'party-wall-rows', 'back-lanes', 'painted-lane-murals', 'limas-hipped-roof', 'louvred-shutters', 'walled-palace-grounds', 'yellow-mansion', 'leaning-minaret', 'blue-tiled-mosque', 'glass-roofed-mall-street', 'stepped-stone-tower', 'banded-paving'];
  scene.userData.referenceFeatures = ['bussorah-axial-gold-dome', 'bussorah-close-cream-frontages', 'bussorah-palms-and-awnings'];
  joinPieces();

  const atrium = KAMPONG_GLAM_GOLDEN_LANDMARK, floorColor = '#c8bdaa';
  return withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -46 + ((time * 1.1 + index * 15) % 104); person.rotation.y = -Math.PI / 2; }
        else { person.position.z = -118 + ((time * 1.3 + index * 19) % 84); person.rotation.y = Math.PI; }
      });
    },
  }), [{
    id: 'beach-retail-atrium', name: 'Golden Landmark atrium and upper shops',
    note: 'Authored connected playable interior in a compressed landmark footprint; not a surveyed interior or a reference-verified layout.',
    floors: ([['shops', 4.8], ['studios', 9.6]] as const).flatMap(([name, y]) => [
      { id: `${name}-west`, x: atrium.x - 33, z: atrium.z, y, width: 18, depth: 62, color: floorColor },
      { id: `${name}-east`, x: atrium.x + 33, z: atrium.z, y, width: 18, depth: 62, color: floorColor },
      { id: `${name}-north`, x: atrium.x, z: atrium.z - 23.5, y, width: 48, depth: 15, color: floorColor },
      { id: `${name}-south`, x: atrium.x, z: atrium.z + 23.5, y, width: 48, depth: 15, color: floorColor },
    ]),
    connections: [
      { id: 'west-entry', from: { x: atrium.x - 6, z: atrium.z - 12, y: 0 }, to: { x: atrium.x - 24, z: atrium.z - 12, y: 4.8 }, width: 4, stairs: true },
      { id: 'east-entry', from: { x: atrium.x + 6, z: atrium.z + 12, y: 0 }, to: { x: atrium.x + 24, z: atrium.z + 12, y: 4.8 }, width: 4, stairs: true },
      { id: 'north-rise', from: { x: atrium.x - 24, z: atrium.z - 4, y: 4.8 }, to: { x: atrium.x + 24, z: atrium.z - 4, y: 9.6 }, width: 4, stairs: true },
      { id: 'south-rise', from: { x: atrium.x + 24, z: atrium.z + 4, y: 4.8 }, to: { x: atrium.x - 24, z: atrium.z + 4, y: 9.6 }, width: 4, stairs: true },
    ],
    fixtures: [.65, 5.45, 10.25].flatMap(y => [-34, 34].flatMap(dx => [-22, 0, 22].map(dz => ({ x: atrium.x + dx, z: atrium.z + dz, y, width: 5, height: 1.3, depth: 2, color: '#2c7a74', solid: true })))),
  }]);

  /** What stands on the ground of each place: carpets and cloth on Arab Street, tables on Kandahar Street, the
   * painted court and bunting of Haji Lane, the bazaar on the field, arches, shoe racks and the planting. */
  function furnish() {
    /** Points along a street's centre line every `step` metres, each with the way the street runs there. */
    const stationsOf = (id: string, step: number) => {
      const line = planPath(kampongGlamStreet(id)), out: { x: number; z: number; dx: number; dz: number }[] = []; let walked = 0, next = 0;
      for (let i = 1; i < line.length; i++) {
        const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
        while (next <= walked + length) { const t = (next - walked) / length; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / length, dz: (bz - az) / length }); next += step; }
        walked += length;
      }
      return out;
    };
    const canvas = ['#f1ecdc', '#d6a12d', '#b23a48', '#3f8f6b', '#2f6b9c'].map(color => mat(color));

    // The mosque: shoe racks either side of the door, a bench along each side of the court and palms in its corners.
    {
      const { x, z } = KAMPONG_GLAM_MOSQUE;
      for (const side of [-1, 1]) {
        const rx = x + side * 18;
        box(rx, 1.05, z - 26.4, 7, 1.3, 1, wood); low(rx, z - 26.4, 7, 1, 1.7);
        for (let n = 0; n < 6; n++) for (const y of [.75, 1.25]) box(rx - 2.75 + n * 1.1, y + .4, z - 26.9, .7, .22, .3, fabric[(n + (y > 1 ? 2 : 0) + (side > 0 ? 1 : 0)) % fabric.length]);
        for (const dz of [-8, 26]) { box(x + side * 44.6, .85, z + dz, 1, .9, 6, stone); low(x + side * 44.6, z + dz, 1, 6, 1.3); }
        for (const dz of [-34, 34]) { kit.palm('royal', x + side * 42, z + dz, 9.4); solid(x + side * 42, z + dz, 1, 1); }
      }
    }

    // Two arches over Muscat Street: white piers with a teal band, a pointed head and a gold star.
    for (const ax of [-22, 46]) {
      const p = stationsOf('muscat', 1).reduce((best, q) => Math.abs(q.x - ax) < Math.abs(best.x - ax) ? q : best), f = frame(p.x, p.z, Math.atan2(-p.dz, p.dx) + Math.PI / 2);
      for (const u of [-5.6, 5.6]) { f.b(u, 3.4, 0, 1.2, 6.8, 1.2, white, true); f.b(u, 5.2, 0, 1.4, .5, 1.4, teal); f.s(u, 0, 1.2, 1.2); }
      [[12.4, white], [9.6, teal], [6.6, white], [3.4, teal]].forEach(([w, m], step) => f.b(0, 7.1 + step * .7, 0, w as number, .7, .8 - step * .08, m as THREE.Material, true));
      const [mx, mz] = f.at(0, 0); blob(mx, 10.5, mz, .7, .7, .3, gold).rotation.y = f.yaw;
    }

    // Two drink stalls on Muscat Street, each across half the walk, so its length is not one view; and a steel awning
    // over cafe tables by the east arch, which comes down (Levolution).
    for (const [sx, sz, n] of [[-36, -29.6, 0], [60, -25.4, 3]] as const) { box(sx, 1.35, sz, 4.6, 2.7, 2.2, lane[n], scene, true); solid(sx, sz, 4.8, 2.4); box(sx, 3, sz, 5.6, .2, 3.4, canvas[n + 1]); box(sx, 2.1, sz + (n ? -1.2 : 1.2), 2.6, 1, .2, dark); }
    stageCanopy(kit, 'muscat-awning', 36, -31.4, 8, 5);
    for (const dx of [-2, 2]) { cylinder(36 + dx, .75, -31.4, .6, .08, wood); cylinder(36 + dx, .38, -31.4, .07, .75, dark); low(36 + dx, -31.4, 1.2, 1.2, .8); }
    stageTree(kit, 'mosque-tree', 42, 54, -Math.PI / 2, 12);
    // Haji Lane: strings of flags from wall to wall, and the painted court where the cut crosses it.
    stationsOf('haji', 13).forEach((p, i) => {
      if (p.z > 12 && p.z < 33) return;
      const f = frame(p.x, p.z, Math.atan2(-p.dz, p.dx) + Math.PI / 2);
      f.b(0, 7.3, 0, 5.4, .06, .06, dark); for (const u of [-1.8, -.6, .6, 1.8]) f.b(u, 6.95, 0, .5, .6, .05, lane[(i + Math.round(u * 2) + 8) % lane.length]);
    });
    {
      // A coffee kiosk and a planter stand off the middle, so the court is walked round and not seen across; the
      // four end walls that face it are painted from the ground to the eaves.
      box(105.5, 1.5, 19, 3.4, 3, 3.4, lane[1], scene, true); solid(105.5, 19, 3.4, 3.4); box(105.5, 3.2, 19, 4.6, .3, 4.6, fabric[2]); box(105.5, 2.1, 20.8, 2.2, 1, .2, dark);
      box(129.5, .6, 26.5, 2.4, 1.2, 5, stone); low(129.5, 26.5, 2.4, 5, 1.2); box(129.5, 1.5, 26.5, 1.8, .7, 4.4, leaf);
      for (const [tx, tz] of [[101.5, 27.5], [109, 28.5], [126, 17], [132.5, 17.5]] as const) { cylinder(tx, .75, tz, .7, .1, wood); cylinder(tx, .38, tz, .08, .75, dark); low(tx, tz, 1.4, 1.4, .8); box(tx, 2.5, tz, 2.4, .1, 2.4, canvas[Math.abs(Math.round(tx)) % canvas.length]); cylinder(tx, 1.6, tz, .05, 1.8, dark); }
      for (const [mx, mz, w, n] of [[108.8, 13.7, 9, 0], [125.4, 13.7, 9, 2], [109.2, 31.3, 9, 3], [126, 31.3, 9, 5]] as const) {
        box(mx - w * .22, 4.3, mz, w * .5, 7.4, .16, lane[n % lane.length]); box(mx + w * .2, 5.6, mz, w * .36, 4.2, .2, lane[(n + 3) % lane.length]); box(mx + w * .28, 2, mz, w * .3, 2.6, .24, lane[(n + 1) % lane.length]);
      }
      const name = sign('HAJI LANE', 117.4, 5.2, 13.6, 7, 1.1, '#3a4448'); name.rotation.y = 0;
    }

    // Bali Lane's corner: a van unloading where the passage comes out, and a newspaper kiosk at the top of the lawn.
    box(141, 1.5, -21.6, 2.5, 3, 5.6, canvas[4], scene, true); box(141, 1.2, -17.6, 2.3, 2.4, 1.8, white, scene, true); solid(141, -20.6, 2.6, 8); box(141, 2, -24.5, 1.6, 1.2, .2, dark);
    box(158, 1.4, -9.5, 3.2, 2.8, 3.2, lane[4], scene, true); solid(158, -9.5, 3.2, 3.2); box(158, 3, -9.5, 4.2, .25, 4.2, canvas[1]); box(156.3, 2, -9.5, .2, 1.1, 2.2, dark);
    // The mall: four pushcart stalls stand round its middle, two across it and two along it, so the middle is a
    // small market walked into by its corners. None is tall enough to hide the dome.
    for (const [sx, sz, turned, n] of [[5, -88, 0, 2], [14, -68, 0, 5], [-1.5, -76, 1, 0], [21.5, -80, 1, 3]] as const) {
      const w = turned ? 2.2 : 5, d = turned ? 5 : 2.2;
      box(sx, 1.25, sz, w, 2.5, d, lane[n], scene, true); solid(sx, sz, w + .2, d + .2); box(sx, 2.8, sz, w + 1.2, .2, d + 1.2, canvas[n % 5]);
      for (const u of [-1.4, 0, 1.4]) box(sx + (turned ? 0 : u), 2.2, sz + (turned ? u : 0), turned ? 2.3 : 1, .5, turned ? 1 : 2.3, fabric[(n + Math.round(u) + 2) % 5]);
    }
    // Bali Lane's lawn: a low planter along the lane, and trees.
    for (const [x, z] of [[162.5, -1.5], [162, 34], [158.5, 62.5]] as const) shade('yellow-rain-tree', x, z, 9);
    for (const z of [36, 50]) { box(154.6, .5, z, 1, 1, 7, stone); low(154.6, z, 1, 7, 1); box(154.6, 1.2, z, .7, .5, 6.4, leaf); }

    // The bazaar on Ophir field: two lines of food stalls under striped awnings with an aisle between them, a dining
    // tent in the middle, and rain trees down the road side. The stalls are out of step, so nobody sees the length
    // of the aisle.
    {
      const stall = (x: number, z: number, yaw: number, index: number) => {
        const f = frame(x, z, yaw), i = ((index % 64) + 64) % 64;
        f.b(0, 1.05, 0, 4.6, 2.7, 2.2, painted[i % painted.length]); f.s(0, 0, 4.8, 2.4);
        f.b(0, 2.5, 1.3, 5, .28, .7, wood);
        for (const dx of [-1.5, 0, 1.5]) f.b(dx, 2.75, .8, 1.1, .5, .8, fabric[(i + Math.round(dx) + 3) % fabric.length]);
        f.b(0, 3.7, 1.5, 5.2, .16, 3.2, canvas[i % canvas.length], true, .32);
        for (const dx of [-2.4, 2.4]) f.c(dx, 1.7, 2.9, .07, 3.4, dark);
      };
      [-146, -134, -122, -84, -72, -60, -48].forEach((z, i) => stall(143.4, z, Math.PI / 2, i));
      [-140, -128, -116, -78, -66, -54].forEach((z, i) => stall(164.6 - (z > -100 ? (z + 100) * .09 : 0), z, -Math.PI / 2, i + 3));
      // The dining tent: a canvas roof on six posts over two long tables.
      // Levolution (docs/LEVOLUTION.md): the dining tent comes down.
      stageCanopy(kit, 'bazaar-tent', 154, -100, 14, 12);
      for (const dz of [-2.6, 2.6]) { box(154, .8, -100 + dz, 9, .12, 1.1, wood); low(154, -100 + dz, 9, 1.1, .9); for (const side of [-1, 1]) box(154, .45, -100 + dz + side * 1, 9, .1, .4, wood); }
      // Two stalls stand across the aisle, one from each side, so it is walked as a weave and not seen down; a
      // food van is parked at its south end.
      stall(150.4, -113, 0, 7); stall(157.8, -74, Math.PI, 9);
      box(149, 1.6, -42, 6.4, 3.2, 2.6, canvas[3], scene, true); box(153, 1.2, -42, 1.8, 2.4, 2.4, white, scene, true); solid(149.8, -42, 8.2, 2.6); box(149, 2.2, -40.6, 3, 1.2, .2, dark);
      for (const [x, z, h] of [[172, -146, 12], [171, -120, 13], [169, -88, 12], [166, -58, 13], [142, -40, 11], [150, -150, 11]] as const) shade('rain-tree', x, z, h);
      for (let z = -150; z <= -44; z += 21) { box(153.5, 5.6, z, 21, .05, .05, dark); for (const dx of [-8, -4, 0, 4, 8]) blob(153.5 + dx, 5.4, z, .22, .22, .22, orange); }
    }

    // The yellow mansion's yard, the Istana's path and beds, and a garden pavilion on its south lawn.
    {
      const g = KAMPONG_GLAM_ISTANA;
      shade('tembusu', -96, -49.5, 10);
      flat([[-123, g.minZ + 3], [-119, g.minZ + 3], [-124, g.z - 22], [-128, g.z - 22]], square, .004);
      for (const side of [-1, 1]) for (const dz of [-36, -29]) { box(g.x + side * 11, .5, g.z + dz, 8, 1, 1.4, leaf); low(g.x + side * 11, g.z + dz, 8, 1.4, 1); }
      // Levolution: an old tree by the gate comes down across the path.
      stageTree(kit, 'istana-tree', g.x + 18, g.z - 32, -Math.PI / 2, 13);
      box(g.x + 22, 3.6, g.z + 32, 9, .3, 9, terra, scene, true); for (const dx of [-3.8, 3.8]) for (const dz of [-3.8, 3.8]) { box(g.x + 22 + dx, 1.75, g.z + 32 + dz, .4, 3.5, .4, cream); solid(g.x + 22 + dx, g.z + 32 + dz, .5, .5); }
      box(g.x + 22, .45, g.z + 32, 5, .9, 1.2, wood); low(g.x + 22, g.z + 32, 5, 1.2, .9);
      for (const dx of [-20, -8]) { box(g.x + dx, .5, g.z + 30, 6, 1, 1.4, leaf); low(g.x + dx, g.z + 30, 6, 1.4, 1); }
    }

    // Parkview Square's plaza: gilded figures on plinths.
    {
      const p = KAMPONG_GLAM_PARKVIEW;
      for (const [x, z] of [[204, p.maxZ + 8], [218, p.maxZ + 8], [204, p.minZ - 7], [218, p.minZ - 7]] as const) { box(x, 1, z, 1.6, 2, 1.6, stone); solid(x, z, 1.6, 1.6); blob(x, 2.9, z, .5, .95, .5, gold); }
    }
    // Bugis Junction's street: two kiosks, one each side of the crossing and off its middle line.
    {
      const b = KAMPONG_GLAM_BUGIS_JUNCTION;
      for (const [x, dz] of [[190, 1.6], [221, -1.6]] as const) { box(x, 1.4, b.streetZ + dz, 3, 2.8, 2.6, lane[x % 2 ? 1 : 3], scene, true); solid(x, b.streetZ + dz, 3, 2.6); box(x, 3, b.streetZ + dz, 3.8, .25, 3.4, canvas[x % 3]); }
    }

    // The green: old rain trees and two benches, and a low wall on Victoria Street.
    // Its middle is kept clear: the practice range is there, shooting north.
    for (const [x, z, h] of [[-65, 110, 13], [-26, 103, 12], [-23, 140, 13], [-67, 152, 12], [-24, 121, 14], [-66, 131, 12]] as const) shade('rain-tree', x, z, h);
    for (const z of [120, 142]) { box(-66.5, .45, z, 1.2, .9, 5, wood); low(-66.5, z, 1.2, 5, .9); }
    // The verges: rain trees along Beach Road's far side and Victoria Street's.
    for (let x = -210; x <= 216; x += 38) if (Math.abs(x - 9) > 16 && Math.abs(x + 172) > 10 && Math.abs(x - 190) > 10) shade('rain-tree', x, x < -120 ? -186 - (x + 120) * -.2 : -196, 12);
    for (let x = -200; x <= 216; x += 44) if (Math.abs(x - 8) > 16 && Math.abs(x + 177) > 10 && Math.abs(x - 172) > 10) shade('rain-tree', x, 195, 12);
    // A verge of grass under street trees where a pavement has room for one: behind the mosque on North Bridge Road,
    // and Ophir Road beside the field and the lawn.
    const verge = (id: string, side: 1 | -1, keep: (p: { x: number; z: number }) => boolean, species: PlantSpecies, every: number) => {
      const street = kampongGlamStreet(id), off = side * (street.width / 2 + 1.6), line = stationsOf(id, 2).filter(keep).map(p => ({ x: p.x - p.dz * off, z: p.z + p.dx * off }));
      if (line.length < 3) return;
      flat(planRibbon(line.map(p => [p.x, p.z] as const), 1.8), lawn, -.07);
      line.forEach((p, i) => { if (i % every === Math.floor(every / 2)) shade(species, p.x, p.z, 10); });
    };
    verge('north-bridge', -1, p => p.x > -36 && p.x < 54, 'tembusu', 11); verge('ophir', 1, p => p.z > -150 && p.z < -40, 'rain-tree', 13);
    verge('jalan-sultan', 1, p => p.z > 128 && p.z < 170, 'tembusu', 9);
  }

  /** The landmarks the plan added: the yellow mansion, the two small mosques, Bugis Junction and Parkview Square. */
  function landmarks() {
    // The yellow mansion beside the Istana's gate: two storeys under a hipped roof, with a porch on Sultan Gate.
    {
      const g = KAMPONG_GLAM_GEDUNG_KUNING, cx = (g.minX + g.maxX) / 2, cz = (g.minZ + g.maxZ) / 2, w = g.maxX - g.minX, d = g.maxZ - g.minZ, yellow = mat('#e2bd3f');
      box(cx, 5, cz, w, 10, d, yellow, scene, true); solid(cx, cz, w, d);
      box(cx, 10.2, cz, w + 1.6, .5, d + 1.6, white);
      const hip = new THREE.Mesh(geo(new THREE.ConeGeometry(1, 1, 4)), terra); hip.position.set(cx, 12.4, cz); hip.scale.set(w * .78, 4, d * .78); hip.rotation.y = Math.PI / 4; scene.add(hip);
      for (const level of [2.6, 7.2]) for (let dz = -5; dz <= 5; dz += 5) { box(g.minX - .1, level, cz + dz, .25, 3, 2, shutters[0]); box(g.minX - .2, level + 1.7, cz + dz, .4, .25, 2.6, white); }
      for (const level of [2.6, 7.2]) for (let dx = -6; dx <= 6; dx += 6) { box(cx + dx, level, g.maxZ + .1, 2, 3, .25, shutters[0]); box(cx + dx, level, g.minZ - .1, 2, 3, .25, shutters[0]); }
      box(g.minX - 2.4, 4.6, cz, 4.8, .4, 7, white, scene, true);
      for (const dz of [-3, 3]) { cylinder(g.minX - 4.3, 2.2, cz + dz, .3, 4.4, white); solid(g.minX - 4.3, cz + dz, .7, .7); }
      const name = sign('GEDUNG KUNING', g.minX - 4.85, 5.4, cz, 6.6, .9, '#7c5a12'); if (name) name.rotation.y = -Math.PI / 2;
    }

    // Hajjah Fatimah Mosque: a low hall in a walled court, and a tower in stepped tiers that leans a little.
    {
      const h = KAMPONG_GLAM_HAJJAH_FATIMAH, cx = h.minX + 11, green = mat('#3f7d5a'), pale = mat('#f1ecdc'), ochre = mat('#d9b76a');
      box(cx, 4, -116, 18, 8, 32, pale, scene, true); solid(cx, -116, 18, 32);
      box(cx, 8.3, -116, 19.4, .6, 33.4, ochre); box(cx, 9, -116, 12, .9, 22, pale);
      blob(cx, 10.6, -116, 3.4, 2.6, 3.4, green); cylinder(cx, 13.6, -116, .1, 1.4, gold);
      for (let dz = -12; dz <= 12; dz += 6) { box(cx + 9.1, 3.2, -116 + dz, .25, 4.2, 2.4, green); box(cx + 9.2, 5.6, -116 + dz, .4, .3, 3, ochre); }
      const tx = h.maxX - 6, tz = h.minZ + 6;
      for (let tier = 0; tier < 5; tier++) { const w = 5.6 - tier * .9; box(tx + tier * .28, 2.4 + tier * 4.6, tz, w, 4.8, w, tier % 2 ? ochre : pale, scene, true); box(tx + tier * .28, 4.7 + tier * 4.6, tz, w + .6, .3, w + .6, green); }
      const spire = new THREE.Mesh(geo(new THREE.ConeGeometry(1.4, 5.4, 8)), green); spire.position.set(tx + 1.5, 26.4, tz); spire.rotation.z = -.06; scene.add(spire);
      solid(tx, tz, 5.6, 5.6);
      const wall = (wx: number, wz: number, w: number, d: number) => { box(wx, 1.15, wz, w, 2.3, d, pale); box(wx, 2.4, wz, w + .2, .2, d + .2, green); solid(wx, wz, w, d); };
      // The tower stands in the north-east corner; the gate is on Jalan Sultan and the south-east corner is left open.
      wall((h.minX + h.maxX) / 2 - 4.2, h.minZ, h.maxX - h.minX - 8.2, .6); wall(h.minX, (h.minZ + h.maxZ) / 2, .6, h.maxZ - h.minZ);
      wall((h.minX + h.maxX) / 2 - 2.5, h.maxZ, h.maxX - h.minX - 5, .55); wall(h.maxX, h.minZ + 18.5, .6, 19); wall(h.maxX, h.maxZ - 10, .6, 20);
      const name = sign('HAJJAH FATIMAH MOSQUE', h.maxX + .4, 1.6, h.minZ + 24, 14, 1, '#3f7d5a'); if (name) name.rotation.y = Math.PI / 2;
    }

    // Malabar Mosque: a hall faced in blue tile, a gold dome over it and an eight-sided tower at the street corner.
    {
      const m = KAMPONG_GLAM_MALABAR, cx = m.minX + 13, cz = (m.minZ + m.maxZ) / 2 - 2, blue = mat('#3f6fae', .5, .1), paleBlue = mat('#c9d9ea'), white2 = mat('#f3f1e8');
      box(cx, 5.5, cz, 22, 11, 30, blue, scene, true); solid(cx, cz, 22, 30);
      for (const y of [3.6, 7.4]) box(cx, y, cz, 22.3, .5, 30.3, paleBlue);
      box(cx, 11.3, cz, 23.4, .6, 31.4, white2);
      cylinder(cx, 12.6, cz, 4.4, 2, white2); blob(cx, 15.6, cz, 4.6, 3.6, 4.6, domeGold); cylinder(cx, 19.8, cz, .12, 1.8, gold);
      for (const dz of [-13, 13]) for (const dx of [-9, 9]) { box(cx + dx, 12.4, cz + dz, 1.6, 2.2, 1.6, white2); blob(cx + dx, 14, cz + dz, .9, .9, .9, domeGold); }
      for (let dz = -11; dz <= 11; dz += 5.5) { box(cx + 11.1, 2.6, cz + dz, .25, 3.8, 2.6, white2); box(cx + 11.2, 2.4, cz + dz, .3, 3.2, 1.8, dark); }
      const tx = m.maxX - 4.5, tz = m.minZ + 4.5;
      cylinder(tx, 9, tz, 2.3, 18, blue); for (const y of [6, 12, 17.6]) cylinder(tx, y, tz, 2.9, .5, white2);
      cylinder(tx, 19.6, tz, 1.7, 3, white2); blob(tx, 22, tz, 1.9, 1.7, 1.9, domeGold); cylinder(tx, 24.2, tz, .1, 1.4, gold); solid(tx, tz, 4.8, 4.8);
      const name = sign('MALABAR MOSQUE', cx + 11.4, 9.2, cz, 16, 1.4, '#274c7d'); if (name) name.rotation.y = Math.PI / 2;
    }

    // Bugis Junction: two blocks of shops in the old shophouse manner with a street between them under a glass roof.
    {
      const b = KAMPONG_GLAM_BUGIS_JUNCTION, cx = (b.minX + b.maxX) / 2, w = b.maxX - b.minX, half = b.streetWidth / 2, pale = mat('#ece4d2'), trim = mat('#b9482f');
      const shop = mat('#3a4448'); shop.userData.nightShopWindow = ['fashion', 'bags', 'beauty', 'bakery', 'bookshop'];
      const roofGlass = mat('#a5c6cc', .3, .1); roofGlass.transparent = true; roofGlass.opacity = .5;
      // Four quarters: the street runs in from Ophir Road, and a passage crosses it from North Bridge Road to
      // Victoria Street, so nobody is shut in at the street's far end.
      const cross = [cx - 3.5, cx + 3.5] as const;
      ([[b.minZ, b.streetZ - half, 1], [b.streetZ + half, b.maxZ, -1]] as const).forEach(([z0, z1, face], n) => ([[b.minX, cross[0]], [cross[1], b.maxX]] as const).forEach(([x0, x1], q) => {
        const qx = (x0 + x1) / 2, qw = x1 - x0, cz = (z0 + z1) / 2, d = z1 - z0, inner = face > 0 ? z1 : z0, step = (n * 2 + q) * .07;
        box(qx, 8 + step, cz, qw, 16 + step * 2, d, pale, scene, true); solid(qx, cz, qw, d);
        box(qx, 16.5 + step * 2, cz, qw + .8, .5, d + .8, stone); box(qx, 15.4, cz, qw + .5, .5, d + .5, trim);
        for (let x = x0 + 3.4; x < x1 - 2; x += 6.6) {
          box(x, 1.9, inner + face * .1, 5, 3.4, .24, shop); box(x, 4.3, inner + face * .5, 5.6, .5, 1, trim);
          for (const dx of [-1.3, 1.3]) box(x + dx, 9.4, inner + face * .1, 1.4, 3.4, .22, shutters[(Math.round(x) + (dx > 0 ? 1 : 0)) % shutters.length]);
          box(x, 12.2, inner + face * .2, 5.2, .3, .4, white);
        }
        if (!q) for (let z = z0 + 4; z < z1 - 1; z += 6.6) for (const y of [5, 10.5]) box(b.minX - .1, y, z, .25, 3, 3.4, glass);
      }));
      box(b.maxX - .6, 7, b.streetZ, 1.2, 14, b.streetWidth - .2, glass, scene, true); solid(b.maxX - .6, b.streetZ, 1.2, b.streetWidth);
      box(cx, 14.6, b.streetZ, w - 1, .2, b.streetWidth + 1.2, roofGlass);
      for (let x = b.minX + 3; x < b.maxX; x += 6) box(x, 14.3, b.streetZ, .3, .3, b.streetWidth + .8, dark);
      box(b.minX - .3, 12.6, b.streetZ, .5, 2.6, b.streetWidth + 2, trim);
      const name = sign('BUGIS JUNCTION', b.minX - .65, 12.6, b.streetZ, b.streetWidth, 1.5, '#b9482f'); if (name) name.rotation.y = -Math.PI / 2;
    }

    // Parkview Square: a brown stone tower that steps in as it rises, on a low plinth.
    {
      const p = KAMPONG_GLAM_PARKVIEW, cx = (p.minX + p.maxX) / 2, cz = (p.minZ + p.maxZ) / 2, w = p.maxX - p.minX, d = p.maxZ - p.minZ, brown = mat('#6e5a47', .7, .1), bronze = mat('#9a7b3f', .4, .6);
      box(cx, 3, cz, w, 6, d, brown, scene, true); solid(cx, cz, w, d);
      ([[w - 4, d - 8, 6, 34], [w - 9, d - 18, 34, 42], [w - 15, d - 30, 42, 47]] as const).forEach(([tw, td, y0, y1]) => { box(cx, (y0 + y1) / 2, cz, tw, y1 - y0, td, brown, scene, true); box(cx, y1 + .2, cz, tw + .8, .4, td + .8, bronze); });
      for (let dz = -d / 2 + 7; dz <= d / 2 - 7; dz += 4.4) box(p.minX + 1.9, 20, cz + dz, .3, 28, .8, bronze);
      for (let dx = -w / 2 + 5; dx <= w / 2 - 5; dx += 4.4) for (const side of [-1, 1]) box(cx + dx, 20, cz + side * (d / 2 - 3.9), .8, 28, .3, bronze);
      box(cx, 49, cz, 3, 4, 3, bronze); blob(cx, 51.8, cz, 1, 1.4, 1, gold);
      box(p.minX - .1, 2.6, cz, .3, 4.4, 7, dark); box(p.minX - .5, 5.4, cz, 1.4, .4, 9, bronze);
      const name = sign('PARKVIEW SQUARE', p.minX - .3, 7.4, cz, 20, 1.6, '#4a3a2a', '#e8cf8a'); if (name) name.rotation.y = -Math.PI / 2;
    }
  }
}
