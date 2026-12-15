import * as THREE from 'three';
import { CHINATOWN_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces, type VerticalPlace } from './vertical-places';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { stageCanopy, stageShutters, stageTree } from './stage-props';
import { CHINATOWN_MURALS } from './chinatown-murals';
import { CHINATOWN_AREAS, CHINATOWN_STREETS } from './chinatown-layout';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';

export const CHINATOWN_SPAWN = { x: -55, z: 80, yaw: -Math.PI / 2 };
export const CHINATOWN_BOUNDS = { minX: -250, maxX: 250, minZ: -210, maxZ: 210 };
export { CHINATOWN_STAMPS } from '../data/region-stamps.ts';

export { CHINATOWN_MAP_ROADS } from './chinatown-layout';

/**
 * An authored, compressed interpretation of the Chinatown streets, built to the
 * `lanes` plan the owner agreed on 2026-12-14: New Bridge Road bows down the west
 * side and South Bridge Road down the east, the lanes run between them and each
 * ends at a mosque or temple, and Club Street loops over the east side. Pagoda
 * Street, Smith Street, Chinatown Complex and Kreta Ayer square stand where they
 * did. Layout is invented for play, not surveyed; the shop streets were refined
 * from two reviewed street-level previews in September 2026, and everything the
 * plan added is drawn from general knowledge. Temple facades remain simplified.
 */
export function buildChinatownScene() {
  const kit = createSceneKit({ look: 'heritage',
    background: '#c8d8dc', fogNear: 260, fogFar: 760,
    sun: { x: 120, y: 200, z: -90 }, shadow: { extent: 250, far: 600 },
    hemisphere: { sky: '#f6f4ec', ground: '#7b7263', intensity: 1.75 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, painting, tree, walker, stampRings, mat, geo } = kit;

  const white = mat('#e9e7d8'), paving = mat('#b9b2a4'), kerb = mat('#cfc9bb');
  const plaster = mat('#e8e0cf'), stone = mat('#b8b9b5'), dark = mat('#38474b'), wood = mat('#80654d');
  const terra = mat('#b4654a'), tileDark = mat('#8d4b38'), lacquer = mat('#8c2f26'), gold = mat('#c9992f', 0.42, 0.55);
  const jade = mat('#2f6b52'), leaf = mat('#4d7243'), orange = mat('#f0a044');
  const glass = mat('#5f7f8a', 0.28, 0.25), concrete = mat('#a9a79c'), skin = mat('#b18c71');
  const shopColors = ['#d9b98a', '#a8c3b0', '#e0c2ae', '#9fb4c6', '#e3d39a', '#cf9f93'].map(color => mat(color));
  const shutter = ['#2f6b52', '#8c2f26', '#2b4f6e'].map(color => mat(color));
  const lanternRed = mat('#b8342c'), canopyRed = mat('#a5392f'), canopyYellow = mat('#d8a63a');

  // Ground. One paved base, then every patch and street of the plan laid flat on it: planting, squares, pavements,
  // then the carriageways and lanes. Nothing here collides.
  box(0, -0.6, 0, 560, 1, 480, paving);
  // Flat layers a few centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const layer = (color: string, order: number) => { const material = mat(color, 0.9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const lawn = layer('#7f9466', 1), square = layer('#c6bca6', 2), pavement = layer('#c9c2b3', 3), lane = layer('#a99f8f', 4), tarmac = layer('#575d60', 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  // Flat patches are gathered by material and added as one piece each (`joinPieces`), so the district's draws do
  // not grow with the number of streets.
  const pieces = new Map<THREE.Material, { shadow: boolean; parts: THREE.BufferGeometry[] }>();
  const piece = (material: THREE.Material, shadow: boolean, part: THREE.BufferGeometry) => { const entry = pieces.get(material) ?? { shadow, parts: [] }; entry.parts.push(part.index ? part.toNonIndexed() : part); pieces.set(material, entry); };
  function joinPieces() {
    for (const [material, { shadow, parts }] of pieces) {
      const mesh = new THREE.Mesh(geo(mergeGeometries(parts, false)!), material);
      mesh.castShadow = shadow; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
    }
    pieces.clear();
  }
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number) {
    const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0);
    // Planting stays one mesh a patch: ground cover grows grass by reading each green mesh's own extent.
    if (material === lawn) { const mesh = new THREE.Mesh(geo(part), material); mesh.receiveShadow = true; scene.add(mesh); } else piece(material, false, part);
  }
  for (const area of CHINATOWN_AREAS) flat(planOutline(area), area.kind === 'planting' ? lawn : square, area.kind === 'planting' ? -0.07 : -0.05);
  for (const street of CHINATOWN_STREETS) if (streetPavement(street)) flat(planRibbon(planPath(street), street.width + streetPavement(street) * 2), pavement, -0.03);
  for (const street of CHINATOWN_STREETS) flat(planRibbon(planPath(street), street.width), street.kind === 'road' ? tarmac : lane, street.kind === 'road' ? 0.02 : -0.01);
  // A broken centre line down each road wide enough for two lanes.
  for (const street of CHINATOWN_STREETS) if (street.kind === 'road' && street.width >= 8) {
    const line = planPath(street); let carry = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      for (let d = carry; d < length; d += 9) { const dash = box(ax + (bx - ax) * d / length, 0.07, az + (bz - az) * d / length, 3.4, 0.03, 0.16, white); dash.rotation.y = yaw; }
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
  /** The frame whose front runs from `a` to `b`. The front faces the side given by turning a→b a quarter turn anticlockwise on the map. */
  const along = (a: PlanPoint, b: PlanPoint) => ({ ...frame(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), length: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  /** A plain block on a convex outline: one extruded piece and its footprint. */
  function mass(outline: readonly PlanPoint[], height: number, material: THREE.Material, base = 0) {
    // Each block is its own mesh: cover and flight checks read a mesh's bounding box as one solid thing.
    const mesh = new THREE.Mesh(geo(new THREE.ExtrudeGeometry(shapeOf(outline), { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2)), material);
    mesh.position.y = base; mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    if (!base) { const footprint = outline.map(([x, z]) => ({ x, z })); kit.obstacles.push({ minX: Math.min(...footprint.map(q => q.x)), maxX: Math.max(...footprint.map(q => q.x)), minZ: Math.min(...footprint.map(q => q.z)), maxZ: Math.max(...footprint.map(q => q.z)), footprint }); }
  }

  // Five-foot-way floors: each house lays its own two colours. Half-doors (pintu pagar) take one of three paints.
  const tilePairs = [['#b4654a', '#e8e0cf'], ['#2f6b52', '#e3d39a'], ['#38474b', '#cfc9bb'], ['#8c2f26', '#d9b98a'], ['#2b4f6e', '#e8e0cf']].map(pair => pair.map(color => mat(color)));
  const halfDoor = ['#2f6b52', '#8c2f26', '#c9992f', '#2b4f6e'].map(color => mat(color));
  // Trades a visitor expects on these streets, named in both languages on a board over the five-foot way.
  const TRADES: readonly (readonly [string, string])[] = [['茶庄 TEA MERCHANT', '#2f4a3c'], ['藥行 MEDICAL HALL', '#5a2a22'], ['金铺 GOLDSMITH', '#7a1f1a'], ['肉干 BAK KWA', '#8c2f26'], ['饼家 PASTRY', '#6b4a2e'], ['海味 DRIED GOODS', '#3a4a55'], ['裁缝 TAILOR', '#2b4f6e'], ['香庄 INCENSE', '#5a2a22'], ['咖啡店 KOPITIAM', '#2f4a3c'], ['印章 SEAL CARVER', '#38474b'], ['会馆 CLAN ASSOCIATION', '#7a1f1a'], ['书局 BOOKSHOP', '#6b4a2e']];
  const boards = new Map<string, THREE.Mesh>();
  /** Boards of one trade and facing share a panel, so a street of names costs a dozen textures, not eighty. */
  function nameBoard(index: number, x: number, z: number, facing: 1 | -1) {
    const [text, color] = TRADES[index % TRADES.length], key = `${text}:${facing}`, first = boards.get(key);
    if (first) { const copy = first.clone(); copy.position.set(x, 5.05, z); scene.add(copy); return; }
    const board = sign(text, x, 5.05, z, 8.4, 0.95, color, '#f0d27a'); if (facing === -1) board.rotation.y = Math.PI;
    boards.set(key, board);
  }

  const shopInteriors: VerticalPlace[] = [];

  /** Two-storey terrace with a five-foot way, shutters and a pitched roof. */
  function shophouseRow(startX: number, z: number, count: number, facing: 1 | -1, width = 12, paleFacade = false) {
    for (let i = 0; i < count; i++) {
      const x = startX + i * width, body = paleFacade ? plaster : shopColors[(i + (z > 0 ? 2 : 0)) % shopColors.length];
      const enterable = (z === 57 && (i === 2 || i === 5));
      if (!enterable) { box(x, 5.2, z, width - 0.4, 10.4, 15, body, scene, true); solid(x, z, width, 15); }
      else {
        const color='#d9cbb3';
        // Two doors create a street-to-service-lane shortcut. The loft overlooks
        // the shop, with its staircase on the opposite side from the entrance.
        shopInteriors.push({
          id:`smith-shop-${i}`,name:i===2?'Smith Street tea house':'Smith Street provisions',
          note:'Enterable shop, rear lane exit and mezzanine with open street/lane sightlines; authored gameplay interior.',
          floors:[
            {id:'shop-floor',x,z,y:0,width:11.6,depth:14.6,rails:false,color:'#c0ad8d'},
            {id:'loft-west',x:x-3.8,z,y:3,width:3.6,depth:14,rails:true,supports:false,color:'#9c7859'},
            {id:'loft-rear',x:x+1.7,z:z-5.2,y:3,width:7.4,depth:3.6,supports:false,color:'#9c7859'},
          ],
          connections:[{id:'shop-stair',from:{x:x+3.4,z:z+4.1,y:0},to:{x:x+3.4,z:z-3.4,y:3},width:2.8,stairs:true}],
          fixtures:[
            ...[-1,1].map(side=>({x:x+side*5.8,z,y:5.2,width:.4,height:10.4,depth:15,color})),
            // Front door is offset from the rear exit; the shop isn't a straight tunnel.
            {x:x-4.9,z:z+7.3,y:2.1,width:1.8,height:4.2,depth:.4,color},
            {x:x+2.9,z:z+7.3,y:2.1,width:5.8,height:4.2,depth:.4,color},
            {x:x-3.9,z:z-7.3,y:2.1,width:3.8,height:4.2,depth:.4,color},
            {x:x+3.9,z:z-7.3,y:2.1,width:3.8,height:4.2,depth:.4,color},
            // Loft windows sit above a 1.2 m parapet. Split the actual wall so
            // the elevated street/rear-lane views work for both rays and players.
            ...[-1,1].flatMap(side=>[
              {x,z:z+side*7.3,y:8.1,width:11.6,height:4.6,depth:.4,color},
              {x,z:z+side*7.3,y:5,width:3.6,height:1.6,depth:.4,color},
              ...[-1,1].map(edge=>({x:x+edge*5.1,z:z+side*7.3,y:5,width:1.4,height:1.6,depth:.4,color})),
            ]),
            {x,z,y:10.2,width:11.6,height:.3,depth:14.6,color},
            {x:x-4.5,z:z+1,y:1.1,width:1.7,height:2.2,depth:3.2,color:'#80654d'},
            {x:x-4.4,z:z-1,y:3.6,width:1.3,height:1.2,depth:2.4,color:'#80654d'},
          ],
        });
        sign(i===2?'TEA HOUSE · OPEN':'PROVISIONS · OPEN',x,3.6,z+7.56,8,.7,'#385c4a');
        sign('REAR LANE',x,2.7,z-6.9,3,.45,'#66523e');
        for(const side of [-1,1]) for(const dx of [-3.1,3.1]) {
          box(x+dx,4.18,z+side*7.35,2.8,.12,.55,wood);
          box(x+dx,5.82,z+side*7.35,2.8,.12,.55,wood);
        }
        // Goods remain against the solid shelf; the middle aisle stays clear.
        for(const y of [.45,1.15,1.85]) {
          box(x-3.61,y-.18,z+1,.18,.08,3,plaster);
          for(const dz of [-1,0,1]) cylinder(x-3.57,y,z+1+dz,.16,.3,i===2?jade:canopyYellow);
        }
      }
      const front = z + facing * 7.5;
      // Pitched terracotta roof with small tile courses.
      for (const side of [-1, 1]) { const roof = box(x, 11, z + side * 4.2, width, 0.4, 9.4, terra, scene, true); roof.rotation.x = side * 0.2; }
      for (let t = -6.4; t <= 6.4; t += 1.2) box(x, 11.45 - Math.abs(t) * 0.2, z + t, width - 0.5, 0.12, 1.1, tileDark);
      // South Bridge Road preview: stepped parapets conceal parts of the roof.
      if (i % 3 === 1) {
        box(x, 11, front, width, 1.8, 0.6, body);
        box(x, 12.2, front, width * 0.56, 1.4, 0.6, body);
        for (const dx of [-width * 0.28, width * 0.28]) box(x + dx, 12.3, front, 0.45, 1.7, 0.8, stone);
      }
      // Five-foot way: columns, arched beam and a shaded walkway.
      box(x, 4.3, front + facing * 1.9, width, 0.45, 4.2, plaster, scene, true);
      for (const dx of [-width / 2 + 1.2, width / 2 - 1.2]) { cylinder(x + dx, 2.1, front + facing * 3.4, 0.36, 4.2, plaster); solid(x + dx, front + facing * 3.4, 0.9, 0.9); }
      box(x, 0.2, front + facing * 2, width, 0.3, 4, paving);
      // Upper shutters with louvres, lower doorway and a vertical signboard.
      for (const dx of [-3.2, 0, 3.2]) {
        box(x + dx, 7.6, front + facing * 0.1, 2.3, 3.4, 0.22, shutter[(i + Math.abs(Math.round(dx))) % 3]);
        for (let y = 6.2; y < 9; y += 0.42) box(x + dx, y, front + facing * 0.24, 2.1, 0.13, 0.16, plaster);
        box(x + dx, 9.5, front + facing * 0.3, 2.9, 0.26, 0.4, plaster);
      }
      if (!enterable) {
        box(x, 2.1, front + facing * 0.12, 3.4, 4.2, 0.2, wood);
        // Half-height swing doors in front of the main door, with a carved gilt rail.
        for (const dx of [-0.82, 0.82]) {
          box(x + dx, 1.3, front + facing * 0.34, 1.56, 1.5, 0.1, halfDoor[(i + (z > 0 ? 1 : 0)) % halfDoor.length]);
          box(x + dx, 2.1, front + facing * 0.34, 1.5, 0.14, 0.14, gold); box(x + dx, 1.3, front + facing * 0.4, 0.9, 0.8, 0.04, plaster);
        }
        nameBoard(i + Math.abs(Math.round(z / 9)), x, front + facing * 4.06, facing);
      }
      const [tileA, tileB] = tilePairs[(i * 2 + Math.abs(Math.round(z / 11))) % tilePairs.length];
      box(x, 0.37, front + facing * 2, width - 0.5, 0.04, 3.7, tileA);
      for (let tx = -width / 2 + 0.95; tx < width / 2 - 0.4; tx += 1.2) for (let tz = 0; tz < 3; tz++) if ((Math.round(tx / 1.2) + tz) % 2 === 0) box(x + tx, 0.4, front + facing * (0.8 + tz * 1.2), 0.8, 0.04, 0.8, tileB);
      box(x + width / 2 - 1.4, 6.2, front + facing * 0.5, 0.9, 5.4, 0.3, i % 2 ? lacquer : jade);
      for (const dy of [-1.6, 0, 1.6]) box(x + width / 2 - 1.4, 6.2 + dy, front + facing * 0.68, 0.55, 0.55, 0.1, gold);
      // Red lantern pair at the walkway edge.
      for (const dx of [-width / 2 + 2.4, width / 2 - 2.4]) cylinder(x + dx, 3.7, front + facing * 3.2, 0.42, 0.75, lanternRed);
    }
  }

  /** Stall rows with striped canopies and a lantern string overhead. */
  function marketLane(fromX: number, toX: number, z: number, label: string) {
    box((fromX + toX) / 2, 0.16, z, toX - fromX + 12, 0.3, 26, paving);
    // Pagoda's captured pedestrian lane has brick paving and pale kiosks
    // along one side, rather than a second symmetrical food-stall market.
    if (label === 'PAGODA STREET') {
      box((fromX + toX) / 2, 0.33, z, toX - fromX + 12, 0.02, 24, terra);
      for (let bx = fromX - 4; bx < toX + 6; bx += 3) for (let bz = -9; bz <= 9; bz += 3) {
        box(bx + (bz % 2 ? 0.7 : 0), 0.35, z + bz, 2.8, 0.025, 0.08, paving);
      }
    }
    for (let x = fromX; x <= toX; x += 9) for (const side of [-1, 1]) {
      if (label === 'PAGODA STREET' && side === 1) continue;
      const stallZ = z + side * 8.5, cloth = label === 'PAGODA STREET' ? plaster : (Math.round(x / 9) + side) % 2 ? canopyRed : canopyYellow;
      // Stall body, counter and the goods stacked on it.
      box(x, 1.2, stallZ, 6.4, 2.4, 3.6, shopColors[Math.abs(Math.round(x / 9) + side) % shopColors.length]); solid(x, stallZ, 6.6, 3.8);
      box(x, 2.5, stallZ - side * 1.9, 6.8, 0.28, 0.7, wood);
      for (const dx of [-2.1, 0, 2.1]) box(x + dx, 2.75, stallZ - side * 1.3, 1.6, 0.6, 1, (Math.round(x + dx) % 3) ? orange : jade);
      // Tented awning: two sloped panels meeting at a ridge, with a valance.
      const front = stallZ - side * 2.2;
      for (const panel of [-1, 1]) {
        const cover = box(x, 3.75, front + panel * side * 1.5, 7, 0.16, 3.4, cloth, scene, true);
        cover.rotation.x = panel * side * 0.5;
      }
      box(x, 4.35, front, 7.1, 0.2, 0.28, cloth);
      box(x, 3.05, front - side * 1.7, 7, 0.5, 0.14, cloth);
      for (const dx of [-3.3, 3.3]) for (const dz of [-1.8, 1.3]) cylinder(x + dx, 1.8, front + side * dz, 0.07, 3.6, dark);
    }
    // Paired lantern posts at the kerbs, with wires strung across and along the
    // lane. The centre of the lane stays clear so a car can still follow it.
    for (let x = fromX - 3; x <= toX + 3; x += 12) {
      for (const side of [-1, 1]) {
        cylinder(x, 4.9, z + side * 6.4, 0.09, 9.8, dark); solid(x, z + side * 6.4, 0.3, 0.3);
        box(x, 9.5, z + side * 6.4, 0.5, 0.45, 0.5, lacquer);
        if (x + 12 <= toX + 3) box(x + 6, 9.5, z + side * 6.4, 12, 0.07, 0.07, dark);
      }
      box(x, 9.5, z, 0.07, 0.07, 12.8, dark);
      for (const dz of [-4.2, 0, 4.2]) cylinder(x, 9.05, z + dz, 0.42, 0.72, lanternRed);
    }
    sign(label, (fromX + toX) / 2, 10.4, z - 13.2, 26, 2.1, '#8c2f26');
  }

  /**
   * A terrace along a bent frontage: the same house as `shophouseRow`, lighter, set out in a frame so the row can
   * follow a road. `points` run so the front faces a quarter turn anticlockwise of travel on the map. Where two
   * stretches meet, a wedge closes the gap behind the corner. `back` adds a plain rear block of that depth.
   */
  function terrace(points: readonly PlanPoint[], options: { depth?: number; width?: number; back?: number; pale?: boolean; seed?: number } = {}) {
    // House widths come in half-metre steps, so rows of different lengths share box sizes and so draws; the slack goes to the two ends.
    const depth = options.depth ?? 15, seed = options.seed ?? Math.abs(Math.round(points[0][0] / 7 + points[0][1] / 5));
    let house = seed;
    for (let i = 1; i < points.length; i++) {
      const f = along(points[i - 1], points[i]), count = Math.max(1, Math.round(f.length / (options.width ?? 11))), width = Math.round(f.length / count * 2) / 2, lead = (f.length - count * width) / 2;
      f.s(f.length / 2, -depth / 2, f.length, depth);
      if (options.back) { f.b(f.length / 2, 4.2, -depth - options.back / 2, f.length, 8.4, options.back, plaster, true); f.s(f.length / 2, -depth - options.back / 2, f.length, options.back); }
      for (let k = 0; k < count; k++, house++) {
        const x = lead + (k + 0.5) * width, body = options.pale ? plaster : shopColors[house % shopColors.length];
        f.b(x, 5.05, -depth / 2, width - 0.4, 10.7, depth, body, true);
        for (const side of [-1, 1]) f.b(x, 11, -depth / 2 + side * depth * 0.28, width, 0.4, depth * 0.63, terra, true, side * 0.2);
        f.b(x, 11.9, -depth / 2, width - 0.5, 0.14, 1.1, tileDark);
        if (house % 3 === 1) { f.b(x, 11, 0, width, 1.8, 0.6, body); f.b(x, 12.2, 0, width * 0.56, 1.4, 0.6, body); }
        f.b(x, 4.3, 1.9, width, 0.45, 4.2, plaster, true);
        for (const dx of [-width / 2 + 1.2, width / 2 - 1.2]) { f.c(x + dx, 2.1, 3.4, 0.36, 4.2, plaster); f.s(x + dx, 3.4, 0.9, 0.9); }
        // The walk's floor and its tiles are deep boxes sunk into the ground with their tops a step apart. A thin slab
        // here would be taken for a ground overlay, pressed flat with its tiles and cut against them, one draw per house.
        f.b(x, -0.63, 2, width, 1.3, 4, paving);
        const [tileA, tileB] = tilePairs[house % tilePairs.length];
        f.b(x, -0.61, 2, width - 0.5, 1.3, 3.7, tileA); for (const dz of [0.8, 3.2]) f.b(x, -0.59, dz, width - 0.56, 1.3, 0.5, tileB);
        for (const dx of [-width * 0.28, 0, width * 0.28]) {
          f.b(x + dx, 7.6, 0.1, width * 0.2, 3.4, 0.22, shutter[(house + (dx < 0 ? 1 : dx > 0 ? 2 : 0)) % 3]);
          for (const y of [6.6, 7.6, 8.6]) f.b(x + dx, y, 0.24, width * 0.18, 0.13, 0.16, plaster);
          f.b(x + dx, 9.5, 0.3, width * 0.24, 0.26, 0.4, plaster);
        }
        f.b(x, 2.1, 0.12, 3.4, 4.2, 0.2, wood);
        for (const dx of [-0.82, 0.82]) { f.b(x + dx, 1.3, 0.34, 1.56, 1.5, 0.1, halfDoor[house % halfDoor.length]); f.b(x + dx, 2.1, 0.34, 1.5, 0.14, 0.14, gold); }
        const [bx, bz] = f.at(x, 4.06); turnedBoard(house, bx, bz, f.yaw, Math.min(8.4, width - 2));
        f.b(x + width / 2 - 1.4, 6.2, 0.5, 0.9, 5.4, 0.3, house % 2 ? lacquer : jade);
        for (const dx of [-width / 2 + 2.4, width / 2 - 2.4]) f.c(x + dx, 3.7, 3.2, 0.42, 0.75, lanternRed);
      }
      if (i < points.length - 1) {
        // The wedge behind the corner, from this stretch's back to the next one's.
        const next = along(points[i], points[i + 1]), [px, pz] = points[i], a = f.at(f.length, -depth), b = next.at(0, -depth);
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.6) mass([[px, pz], [a[0], a[1]], [b[0], b[1]]], 10.4, shopColors[house % shopColors.length]);
      }
    }
  }
  const turnedBoards = new Map<string, THREE.Mesh>();
  function turnedBoard(index: number, x: number, z: number, yaw: number, width: number) {
    const [text, color] = TRADES[index % TRADES.length], key = `${text}:${width.toFixed(1)}`, first = turnedBoards.get(key);
    const board = first ? first.clone() : sign(text, x, 5.05, z, width, 0.95, color, '#f0d27a');
    if (first) scene.add(board); else turnedBoards.set(key, board);
    board.position.set(x, 5.05, z); board.rotation.y = yaw;
  }

  /** One street stall under a striped awning, its counter towards the front of the frame. `index` may be negative: a row
   * west or north of the origin counts from there, and a body without a colour drew white and as a draw of its own. */
  function stall(x: number, z: number, yaw: number, index: number) {
    const f = frame(x, z, yaw), cloth = index % 2 ? canopyRed : canopyYellow;
    f.b(0, 1.05, 0, 6.4, 2.7, 3.4, shopColors[(index % shopColors.length + shopColors.length) % shopColors.length]); f.s(0, 0, 6.6, 3.6);
    f.b(0, 2.5, 1.9, 6.8, 0.28, 0.7, wood);
    for (const dx of [-2.1, 0, 2.1]) f.b(dx, 2.75, 1.3, 1.6, 0.6, 1, (index + Math.round(dx)) % 3 ? orange : jade);
    for (const panel of [-1, 1]) f.b(0, 3.75, 2.2 + panel * 1.5, 7, 0.16, 3.4, cloth, true, panel * 0.5);
    f.b(0, 4.35, 2.2, 7.1, 0.2, 0.28, cloth); f.b(0, 3.05, 3.9, 7, 0.5, 0.14, cloth);
    for (const dx of [-3.3, 3.3]) for (const dz of [0.4, 3.5]) f.c(dx, 1.8, dz, 0.07, 3.6, dark);
  }
  /** Stalls along one side of a lane. `axis` 'x' lines them along x at `across` on z, 'z' the other way; `side` is which way they face. */
  function stalls(axis: 'x' | 'z', across: number, side: 1 | -1, places: readonly number[]) {
    places.forEach((d, i) => axis === 'x' ? stall(d, across, side > 0 ? 0 : Math.PI, i + Math.round(across)) : stall(across, d, side * Math.PI / 2, i + Math.round(across)));
  }

  /** A covered walk along the foot of a big block: columns, a slab over the pavement and glazed shopfronts behind. */
  function arcade(a: PlanPoint, b: PlanPoint, fascia: readonly THREE.Material[], title?: readonly [string, string]) {
    const f = along(a, b), bays = Math.max(1, Math.round(f.length / 8)), bay = f.length / bays;
    f.b(f.length / 2, 4.5, 2.1, f.length, 0.5, 4.6, stone, true);
    for (let k = 0; k <= bays; k++) { f.c(k * bay, 2.2, 3.9, 0.4, 4.4, plaster); f.s(k * bay, 3.9, 0.9, 0.9); }
    for (let k = 0; k < bays; k++) { f.b((k + 0.5) * bay, 1.9, 0.12, bay - 1.2, 3.4, 0.2, glass); f.b((k + 0.5) * bay, 5.5, 4.2, bay - 0.6, 1.3, 0.5, fascia[k % fascia.length]); }
    if (title) { const [x, z] = f.at(f.length / 2, 4.6), board = sign(title[0], x, 7.4, z, Math.min(f.length - 4, 34), 2, title[1]); board.rotation.y = f.yaw; }
  }
  /** Rows of windows up a wall that runs from `a` to `b`. */
  function windows(a: PlanPoint, b: PlanPoint, from: number, to: number, pane: THREE.Material, step = 5, rise = 3.6) {
    const f = along(a, b);
    for (let y = from; y < to; y += rise) for (let x = step / 2 + 0.5; x < f.length - step / 2; x += step) f.b(x, y, 0.12, step - 1.4, rise - 1.3, 0.24, pane);
  }

  /** Tang-style hall: stacked hipped roofs, a colonnade and a rooftop stupa. */
  function reliquaryTemple(x: number, z: number) {
    box(x, 13, z, 54, 26, 40, lacquer, scene, true); solid(x, z, 56, 42);
    for (const dx of [-22, -11, 0, 11, 22]) { cylinder(x + dx, 4, z + 21.6, 0.85, 8, lacquer); solid(x + dx, z + 21.6, 1.8, 1.8); }
    box(x, 8.4, z + 21.8, 54, 0.6, 5, gold);
    for (let tier = 0; tier < 4; tier++) {
      // Spans miss the hall's 54 m by 0.4 m, so no eave or roof end lies flush with its lit end walls.
      const span = 58.4 - tier * 2, y = 9 + tier * 7;
      for (const side of [-1, 1]) {
        const roof = box(x, y, z + side * (span / 4.2), span, 0.7, span / 2, tileDark, scene, true);
        roof.rotation.x = side * 0.34;
      }
      box(x, y + 1.9, z, span - 6, 0.5, span / 2.2, tileDark);
      box(x, y - 0.9, z, span + 2, 0.45, span / 1.9, gold);
      // Upswept eave tips read as the district's silhouette from across the grid.
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const tip = box(x + sx * span / 2, y + 1.2, z + sz * span / 3.8, 3.4, 0.5, 1.1, gold, scene, true);
        tip.rotation.z = sx * 0.5; tip.rotation.y = sz * 0.3;
      }
    }
    for (let y = 11; y < 31; y += 7) for (let dx = -20; dx <= 20; dx += 8) box(x + dx, y, z - 20.4, 4.6, 2.4, 0.3, gold);
    cylinder(x, 34, z, 4.2, 6, gold); cylinder(x, 38.4, z, 2.4, 4.4, gold);
    const finial = new THREE.Mesh(geo(new THREE.ConeGeometry(1.6, 5.4, 8)), gold); finial.position.set(x, 43, z); scene.add(finial);
    sign('BUDDHA TOOTH RELIC TEMPLE', x, 10.4, z + 24.4, 40, 2.3, '#6d1f19');
  }

  /**
   * Sri Mariamman: a walled court entered under the stepped gate tower on South Bridge Road, with a side door into
   * Pagoda Street and a back door to the back lane. Inside, the shrine stands in the middle under its three towers,
   * a hall on pillars stands between it and the gate, a flagstaff stands in the gate's mouth and two small shrines
   * stand in the west corners. The walk round the shrine is the court.
   */
  function gopuramTemple() {
    const red = mat('#c8543f');
    box(83, 3.5, 12.5, 26, 7, 10, plaster, scene, true); solid(83, 12.5, 26, 10);
    box(83, 7.3, 12.5, 28, 0.6, 12, terra);
    for (const x of [74.5, 83, 91.5]) { box(x, 8.6, 12.5, 7, 2, 7, plaster, scene, true); box(x, 10, 12.5, 8, 0.8, 8, red); blob(x, 11.2, 12.5, 1.8, 1.4, 1.8, gold); }
    // The sanctum's door faces the gate, in a gilt frame.
    box(96.25, 2.4, 12.5, 0.4, 4.6, 3.6, gold); box(96.35, 2.17, 12.5, 0.3, 4.1, 2.8, lacquer);
    // The hall on pillars between the shrine and the gate: a roof and six columns, open on every side.
    box(107, 4.45, 12.5, 17, 0.5, 17, terra, scene, true); box(107, 4.8, 12.5, 15.4, 0.3, 15.4, tileDark);
    for (const x of [100, 107, 114]) for (const z of [5, 20]) { cylinder(x, 2.15, z, 0.36, 4.3, plaster); solid(x, z, 0.9, 0.9); }
    // The flagstaff in the gate's mouth, on a stepped stone base.
    box(115.6, 0.6, 12.5, 1.8, 1.2, 1.8, stone); solid(115.6, 12.5, 1.8, 1.8); cylinder(115.6, 5.6, 12.5, 0.22, 9, gold);
    // Two small shrines in the west corners of the court.
    for (const z of [5, 20]) { box(59, 1.5, z, 3.4, 3, 3.4, plaster); solid(59, z, 3.4, 3.4); box(59, 3.2, z, 3.8, 0.5, 3.8, red); blob(59, 3.9, z, 0.9, 0.8, 0.9, gold); }
    // The walls: a side door in the north wall to Pagoda Street, a back door in the west wall, and short walls
    // closing the court against the gate tower's sides.
    // Cross walls stand a little lower and run into the long ones, so no two faces meet flush.
    const wall = (x: number, z: number, w: number, d: number, h = 4.4) => { box(x, h / 2, z, w, h, d, plaster); solid(x, z, w, d); };
    wall(57.5, 1, 9, 1); wall(94.75, 1, 57.5, 1); wall(88.25, 24, 70.5, 1);
    wall(53, 5.7, 1, 8.6, 4.2); wall(53, 19.3, 1, 8.6, 4.2); wall(123.5, 3.75, 1, 4.7, 4.2); wall(123.5, 21.25, 1, 4.7, 4.2);
    for (let x = 58; x < 122; x += 8) for (const z of [1, 24]) if (z === 24 || x < 61 || x > 67) blob(x, 4.9, z, 0.8, 0.6, 0.5, plaster);
    const tints = [red, ...['#2f6b52', '#d8a63a', '#2b4f6e'].map(color => mat(color))];
    for (let tier = 0; tier < 6; tier++) {
      const d = 13 - tier * 1.5, w = 11 - tier * 1.2, y = 6.4 + tier * 3.1;
      box(123.5, y, 12.5, w, 2.6, d, tier % 2 ? plaster : tints[tier % 4], scene, true);
      box(123.5, y + 1.5, 12.5, w + 1.4, 0.5, d + 1.6, plaster);
      for (let dz = -d / 2 + 1.2; dz < d / 2; dz += 2.6) for (const side of [-1, 1]) {
        box(123.5 + side * (w / 2 + 0.2), y - 0.2, 12.5 + dz, 0.5, 1.9, 1.1, tints[(tier + Math.abs(Math.round(dz))) % 3]);
        blob(123.5 + side * (w / 2 + 0.3), y + 0.9, 12.5 + dz, 0.35, 0.5, 0.45, gold);
      }
    }
    // The gate tower's foot: two piers and a lintel over a passage into the court, its doors standing open.
    for (const z of [7.75, 17.25]) { box(123.5, 3.2, z, 11, 6.4, 3.5, plaster, scene, true); solid(123.5, z, 11, 3.5); }
    box(123.5, 5.2, 12.5, 10.8, 2.2, 6.2, plaster, scene, true);
    box(123.5, 25.2, 12.5, 4, 1.2, 6, gold, scene, true);
    for (const dz of [-2, 0, 2]) { const pot = new THREE.Mesh(geo(new THREE.ConeGeometry(0.8, 2.4, 7)), gold); pot.position.set(123.5, 27, 12.5 + dz); scene.add(pot); }
    for (const side of [-1, 1]) box(128.2, 2.1, 12.5 + side * 2.75, 2, 4.2, 0.3, jade);
    sign('SRI MARIAMMAN TEMPLE', 129.6, 7.6, 12.5, 12, 1.3, '#2f6b52').rotation.y = Math.PI / 2;
  }

  /** Jamae Mosque: a pale green prayer hall with a tiled roof, and a gate between two stepped towers on the road. */
  function mosque() {
    const pale = mat('#cfe0c8'), green = mat('#5f8a6a');
    box(92, 4.5, -42, 60, 9, 18, pale, scene, true); solid(92, -42, 60, 18);
    for (const side of [-1, 1]) { const roof = box(92, 9.9, -42 + side * 4.8, 61, 0.4, 10.6, jade, scene, true); roof.rotation.x = side * 0.2; }
    for (let x = 66; x < 120; x += 7) for (const side of [-1, 1]) { box(x, 4.2, -42 + side * 9.1, 2.6, 4.6, 0.25, green); box(x, 6.9, -42 + side * 9.1, 3.2, 0.5, 0.4, plaster); }
    for (const z of [-49.5, -34.5]) {
      for (let tier = 0; tier < 5; tier++) { const w = 5 - tier * 0.7; box(126.5, 2 + tier * 3.6, z, w, 3.6, w, tier % 2 ? plaster : pale, scene, true); box(126.5, 3.9 + tier * 3.6, z, w + 0.7, 0.35, w + 0.7, green); }
      blob(126.5, 19, z, 1.3, 1.5, 1.3, green); solid(126.5, z, 5, 5);
    }
    box(126.5, 6.6, -42, 3, 1.6, 10, pale, scene, true); box(126.5, 7.7, -42, 3.6, 0.5, 10.6, green);
    for (const z of [-53.5, -30.5]) { box(90, 1.6, z, 72, 3.2, 0.8, pale); solid(90, z, 72, 0.8); }
    sign('MASJID JAMAE', 128.3, 6.6, -42, 9, 1.1, '#2f6b52').rotation.y = Math.PI / 2;
  }

  /** People's Park Complex across New Bridge Road: a shopping podium on the slant of the road, and the yellow slab on it. */
  function slabComplex() {
    mass([[-246, -152], [-184, -152], [-196, -70], [-246, -70]], 10, concrete);
    arcade([-196, -70], [-184, -152], [lacquer, jade, canopyYellow], ['PEOPLE’S PARK COMPLEX', '#3a4a55']);
    box(-222, 10.4, -113, 36, 1, 70, stone);
    box(-222, 36, -113, 32, 52, 66, mat('#d2ac36'), scene, true);
    const panels = ['#d2ac36', '#d2ac36', '#6f8050', '#d2ac36'].map(color => mat(color));
    for (let y = 13; y < 60; y += 3.6) for (let dz = -31; dz < 32; dz += 5.2) for (const side of [-1, 1]) {
      box(-222 + side * 16.1, y, -113 + dz, 0.35, 2.6, 4.4, panels[(Math.round(dz / 5.2) + Math.round(y) + (side > 0 ? 0 : 2) + 40) % 4]);
      if (side > 0 && (Math.round(dz / 5.2) + Math.round(y) + 40) % 3 === 0) box(-205.6, y - 0.4, -113 + dz, 0.5, 1.4, 3.6, glass);
    }
    for (const y of [18, 35, 52]) box(-205.8, y, -113, 0.6, 2, 66, jade);
    for (let dz = -30; dz < 32; dz += 8) box(-222, 62.6, -113 + dz, 32, 1.6, 4, stone);
  }

  /** Hong Lim market on the north edge with a slab of flats over it: the tall thing that marks north. */
  function marketFlats() {
    mass([[-140, -204], [-74, -204], [-74, -184], [-140, -184]], 12, concrete);
    arcade([-140, -184], [-74, -184], [canopyRed, canopyYellow, jade], ['HONG LIM MARKET & FOOD CENTRE', '#8c2f26']);
    box(-110, 38, -195, 52, 52, 14, mat('#e4dccb'), scene, true);
    const door = ['#b4654a', '#5f7f8a', '#2f6b52'].map(color => mat(color));
    for (let y = 14.5, floor = 0; y < 63; y += 3.2, floor++) {
      box(-110, y - 1.4, -187.7, 52, 0.3, 1.2, stone);
      for (let x = -134; x < -85; x += 4) box(x, y, -187.9, 1.2, 2, 0.2, door[(floor + Math.round(x / 4) + 60) % 3]);
    }
    for (const x of [-136, -84]) box(x, 38, -195, 1.4, 54, 15, stone);
  }

  /** The speakers' stage in Hong Lim Park: a raised floor under a flat roof. */
  function parkStage() {
    kit.standOn(box(77, 0.5, -192, 26, 1, 10, stone));
    for (const dx of [-12, 12]) for (const dz of [-4, 4]) { cylinder(77 + dx, 3, -192 + dz, 0.3, 5, plaster); solid(77 + dx, -192 + dz, 0.7, 0.7); }
    box(77, 5.6, -192, 28, 0.4, 12, terra, scene, true); box(77, 3, -196.8, 26, 4, 0.4, plaster); solid(77, -196.8, 26, 0.4);
  }

  /** Maxwell market: a long open shed of hawker stalls, roof on columns, tables down the middle. */
  function hawkerShed(x: number, z: number) {
    for (const dx of [-28, -9, 9, 28]) for (const dz of [-15, 15]) { box(x + dx, 3.6, z + dz, 0.7, 7.2, 0.7, plaster); solid(x + dx, z + dz, 0.7, 0.7); }
    for (const side of [-1, 1]) { const roof = box(x, 8, z + side * 8.6, 64, 0.5, 18.4, terra, scene, true); roof.rotation.x = side * 0.16; }
    box(x, 9.5, z, 64, 0.8, 5, tileDark);
    for (let dx = -27; dx < 28; dx += 7.7) for (const side of [-1, 1]) {
      box(x + dx, 1.2, z + side * 13.5, 5.6, 2.8, 3, shopColors[Math.abs(Math.round(dx)) % shopColors.length]); solid(x + dx, z + side * 13.5, 5.8, 3.2);
      box(x + dx, 3.2, z + side * 11.7, 6, 1, 0.3, [lacquer, jade, canopyYellow][Math.abs(Math.round(dx / 7.7)) % 3]);
    }
    for (let dx = -24; dx < 25; dx += 12) { box(x + dx, 0.85, z, 4.4, 0.18, 2.2, stone); cylinder(x + dx, 0.45, z, 0.3, 0.9, dark); solid(x + dx, z, 4.6, 2.4); kit.obstacles[kit.obstacles.length - 1].maxY = 1; }
    sign('MAXWELL FOOD CENTRE', x, 6.2, z - 17.6, 30, 1.8, '#8c2f26').rotation.y = Math.PI;
  }

  /** Wide low hawker hall: vented roof, open sides and rows of tables. */
  function hawkerHall(x: number, z: number) {
    box(x, 0.2, z, 84, 0.4, 62, paving);
    // Open market interior: inhabited ground aisles and an upper dining circuit.
    for (const dx of [-35, 35]) for (const dz of [-24, 0, 24]) {
      box(x + dx, 5, z + dz, 0.8, 10, 0.8, plaster); solid(x + dx, z + dz, 0.8, 0.8);
    }
    for (const side of [-1, 1]) { const roof = box(x, 11.4, z + side * 13, 78, 0.6, 30, terra, scene, true); roof.rotation.x = side * 0.18; }
    box(x, 13.4, z, 78, 1.1, 10, tileDark);
    for (let dx = -32; dx < 34; dx += 6.5) { box(x + dx, 14.4, z, 3.6, 1.4, 8, stone); box(x + dx, 15.4, z, 4.2, 0.4, 9, dark); }
    for (const side of [-1, 1]) for (let dx = -34; dx < 36; dx += 8.5) {
      box(x + dx, 8.8, z + side * 26.2, 6.4, 1, 0.5, dark);
      box(x + dx, 7.4, z + side * 26.6, 7.2, 1.3, 0.8, [lacquer, jade, canopyYellow][Math.abs(Math.round(dx / 8.5)) % 3]);
    }
    for (const dz of [-16, 16]) for (const dx of [-28, 28]) {
      box(x + dx, 0.85, z + dz, 4.6, 0.18, 4.6, stone); cylinder(x + dx, 0.45, z + dz, 0.35, 0.9, dark); solid(x + dx, z + dz, 4.8, 4.8); kit.obstacles[kit.obstacles.length - 1].maxY = 1;
    }
    sign('CHINATOWN COMPLEX', x, 9.4, z + 27.4, 34, 2.2, '#8c2f26');
  }

  /** Street-level MRT entrance with a glass canopy and a line sign. */
  function stationEntrance(x: number, z: number) {
    box(x, 1.5, z, 14, 3, 8, dark); solid(x, z, 14, 8);
    box(x, 3.4, z, 16, 0.4, 10, glass, scene, true);
    for (const dx of [-6.4, 6.4]) { cylinder(x + dx, 1.7, z + 4.2, 0.28, 3.4, stone); solid(x + dx, z + 4.2, 0.7, 0.7); }
    box(x, 1.6, z + 4.3, 13, 2.8, 0.14, glass);
    sign('NE4 / DT19  CHINATOWN', x, 4.4, z + 5.2, 13, 1.3, '#7b2b8f');
  }

  // What stands where it did: the Hokien Street, Pagoda Street and Smith Street rows, the two lanes, Chinatown Complex.
  shophouseRow(-52, -114, 7, 1);
  shophouseRow(-52, -86, 7, -1);
  marketLane(-46, 22, -15, 'PAGODA STREET');
  shophouseRow(-52, -38, 7, 1, 12, true);
  shophouseRow(-52, 8, 7, -1, 12, true);
  marketLane(-46, 22, 80, 'SMITH STREET');
  shophouseRow(-52, 57, 7, 1);
  shophouseRow(-52, 103, 7, -1);
  shophouseRow(-52, 150, 6, 1, 11);
  shophouseRow(-52, -160, 6, -1, 11);
  hawkerHall(-120, -18);

  // Each lane ends at its own gate on South Bridge Road: the mosque, Sri Mariamman, and the tooth temple at the south end.
  mosque();
  gopuramTemple();
  reliquaryTemple(92, 146);
  stationEntrance(-151, -53);

  // New Bridge Road's far side: the old theatre and store fronts over a covered walk, then rows down to Bukit Pasoh.
  slabComplex();
  mass([[-246, -204], [-170, -204], [-178, -166], [-246, -166]], 10, concrete);
  arcade([-178, -166], [-170, -204], [canopyYellow, lacquer], ['PEOPLE’S PARK FOOD CENTRE', '#6b4a2e']);
  mass([[-246, -58], [-197, -58], [-199, -14], [-246, -14]], 16, plaster);
  arcade([-199, -14], [-197, -58], [lacquer, gold], ['大华 MAJESTIC', '#7a1f1a']);
  windows([-199, -14], [-197, -58], 9.5, 15, jade, 5.4, 4.4);
  mass([[-246, -4], [-199, -4], [-196, 44], [-246, 44]], 22, mat('#d8cdb6'));
  arcade([-196, 44], [-199, -4], [jade, lacquer], ['裕华国货 DEPARTMENT STORE', '#2f4a3c']);
  windows([-196, 44], [-199, -4], 8.6, 21, glass, 4.6, 3.4);
  terrace([[-188, 108], [-195, 54]], { back: 34 });
  terrace([[-246, 150], [-190, 150]], { back: 12 });
  terrace([[-192, 162], [-246, 162]], { back: 24 });

  // Mosque Street and Hokien Street carried west to New Bridge Road, where the slab used to stand.
  terrace([[-160, -106.5], [-80, -106.5]], { width: 12 });
  terrace([[-80, -93.5], [-160, -93.5]], { width: 12, back: 7 });

  // The north edge: the market under its flats, a row on Pickering's walk, the park and its stage, China Square.
  marketFlats();
  terrace([[-58, -186], [9, -186]]);
  parkStage();
  terrace([[160, -188], [246, -188]]);
  terrace([[246, -174], [162, -174]]);
  terrace([[246, -136], [204, -134]], { depth: 13 });

  // Between the back lane and South Bridge Road: rows that close the east end of every lane.
  terrace([[48, -108], [132, -108]], { width: 12, back: 7 });
  terrace([[136, -93.5], [48, -93.5]], { width: 12, back: 7 });
  terrace([[48, 64.5], [128, 64.5]], { width: 12, back: 9, pale: true });
  terrace([[124, 95.5], [48, 95.5]], { width: 12 });

  // East of South Bridge Road: a five-foot-way row along it, Ann Siang Road and Club Street curving over the hill.
  terrace([[163, -134], [163, -62]], { depth: 12 });
  terrace([[158, 26], [152, 94]], { depth: 12 });
  terrace([[160, -16], [178, -9], [200, 9]], { depth: 11, pale: true });
  terrace([[201, 35], [192, 23], [174, 9], [164, 6]], { depth: 10 });
  terrace([[160, 107], [172, 113.5], [197, 108.5], [215, 91], [222, 67]], { depth: 10 });
  terrace([[200, 126], [172, 132], [158, 126]], { depth: 12 });
  terrace([[236, 69], [227, 100], [207, 119]], { depth: 12, pale: true });
  hawkerShed(194, 171);

  // The south: Kreta Ayer Road's far side, and Keong Saik Road bending away to the south-west.
  terrace([[36, 183], [-44, 183]]);
  terrace([[124, 194], [48, 189]], { depth: 13 });
  terrace([[-116, 150], [-104, 172], [-96, 180]], { depth: 9 });
  terrace([[-81, 165], [-91, 149], [-112, 133]], { depth: 9, pale: true });
  terrace([[-150, 159], [-134, 147], [-132, 133]], { depth: 10 });
  terrace([[-57, 183], [-78, 187]], { depth: 12 });
  // The white corner house where Teck Lim Road leaves Keong Saik Road.
  mass([[-128, 159], [-119, 175], [-138, 188], [-152, 176]], 13, white);
  windows([-119, 175], [-128, 159], 3, 12, jade, 4.4, 4.2); windows([-128, 159], [-152, 176], 3, 12, jade, 4.6, 4.2);

  // Kreta Ayer square: paved forecourt, planting beds, benches and a stage wall.
  box(-124, 0.16, 78, 76, 0.3, 58, paving);
  for (let x = -158; x < -90; x += 5) for (let z = 52; z < 106; z += 5) if ((Math.round(x / 5) + Math.round(z / 5)) % 3 === 0) box(x, 0.32, z, 4.6, 0.02, 4.6, kerb);
  box(-150, 3.2, 78, 3, 6.4, 34, plaster, scene, true); solid(-150, 78, 3.2, 34);
  for (let z = 63; z < 95; z += 7) box(-148.2, 4.2, z, 0.5, 3.4, 4.4, lacquer);
  for (const z of [60, 96]) { kit.standOn(box(-110, 0.8, z, 10, 0.24, 3.4, wood)); }
  for (const x of [-140, -104]) for (const z of [58, 98]) tree(x, z, 8, wood, leaf);

  // Stalls where a lane is wider than its walk: Trengganu Street down the west side of the rows, Temple Street and
  // Sago Street. They keep clear of every crossing, the gateway, the murals and the square's way in.
  stalls('z', -78, 1, [-124, -112, -88, -76, -44, -32, -8, 4, 40, 56, 68, 92, 104]);
  stalls('z', -62, -1, [-121, -109, -90, -78, -44, -34]);
  stalls('x', 21.5, 1, [-50, -41, 10, 20]); stalls('x', 38.5, -1, [-48, -35, -22, -9, 4, 17]);
  stalls('x', 36, -1, [56, 71, 84, 97, 110]);
  stalls('x', 113.5, 1, [56, 69, 82, 95, 108]);
  // Temple Street carries its stalls west past the market, leaving a gap in each row where the lane from the market
  // comes out.
  stalls('x', 21.5, 1, [-152, -140, -100, -88]); stalls('x', 38.5, -1, [-150, -137, -103, -91]);
  // Flower and garland sellers along the temple's wall and the mosque's, down Pagoda Street to South Bridge Road.
  stalls('x', -1.6, -1, [57, 76, 100, 114]); stalls('x', -28.1, 1, [66, 86, 106]);
  // The market floor of Chinatown Complex: two lines of stalls across the hall, their gaps out of step, so the hall
  // is crossed by its aisles and not seen through end to end. The middle, under the open roof, stays clear.
  for (const z of [-41, -32, -11, -2, 5]) stall(-133, z, Math.PI / 2, Math.round(z / 9));
  for (const z of [-43, -34, -25, -4, 5]) stall(-107, z, -Math.PI / 2, Math.round(z / 9) + 1);
  // Where Temple Street crosses the back lane: a stall on the temple's side and a street altar on the corner opposite.
  stall(46, 22, -Math.PI / 2, 3);
  box(31, 0.6, 36, 1.6, 1.2, 1.2, lacquer); solid(31, 36, 1.6, 1.2); box(31, 1.28, 36, 1.9, 0.16, 1.5, gold); cylinder(31, 1.6, 36, 0.3, 0.5, dark);
  // The food street goes on east of the back lane to South Bridge Road: stalls along both sides and tables down the middle.
  stalls('x', 71.5, 1, [58, 84, 110]); stalls('x', 88.5, -1, [71, 97, 121]);
  for (const x of [64, 77, 90, 103, 116]) { box(x, 0.85, 80, 4.4, 0.18, 2.2, stone); cylinder(x, 0.45, 80, 0.3, 0.9, dark); solid(x, 80, 4.6, 2.4); kit.obstacles[kit.obstacles.length - 1].maxY = 1; }

  // Trees: the hill, the park, Duxton Plain, the green inside Club Street, and street trees where a road has room.
  for (const [x, z] of [[196, -92], [222, -88], [236, -58], [226, -30], [238, -6], [200, -56], [228, -72], [224, 6], [44, -190], [112, -196], [104, -166], [52, -166], [-150, 196], [-128, 204], [-116, 204], [184, 60], [192, 74], [182, 78]] as const) tree(x, z, 9, wood, leaf);
  for (const z of [-46, -24, 0, 70, 96]) tree(-164, z, 8, wood, leaf);
  for (const x of [-150, -120, -90, 60, 90, 120]) tree(x, -68, 7, wood, leaf);

  // Murals on four blank row ends, one to a corner of the two lanes: original scenes on the district's own themes.
  ([[0, -58.06, 8, -1], [1, -58.06, 57, -1], [2, 26.06, 103, 1], [3, 26.06, -38, 1]] as const).forEach(([index, x, z, side]) => {
    const mural = CHINATOWN_MURALS[index];
    box(x - side * 0.02, 5, z, 0.1, 7.6, 12.6, plaster);
    painting(x + side * 0.06, 5, z, 12, 7, side * Math.PI / 2, mural.ground, mural.draw).name = `mural:${mural.id}`;
  });

  // Gateway arch over the market lane approach; read from the main streets.
  for (const sx of [-1, 1]) { cylinder(-15 + sx * 14, 5.4, 22, 1.1, 10.8, lacquer); solid(-15 + sx * 14, 22, 2.4, 2.4); }
  box(-15, 11.4, 22, 34, 1.2, 3.4, tileDark, scene, true);
  box(-15, 13, 22, 29, 1, 2.6, gold);
  for (const sx of [-1, 1]) { const brace = box(-15 + sx * 16.6, 12.4, 22, 4.4, 0.6, 2.2, gold, scene, true); brace.rotation.z = sx * 0.45; }
  beam(new THREE.Vector3(-29, 10.4, 22), new THREE.Vector3(-1, 10.4, 22), 0.14, gold);

  const pedestrians = ['#e9e7d8', '#a8c3b0', '#cf9f93', '#9fb4c6'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-40 + index * 22, -15, shirt, skin, dark), walker(-34 + index * 20, 80, shirt, skin, dark)]);
  const car = kit.car(mat('#6f8f9c'), glass, mat('#dad6c8'), dark);
  const stamps = stampRings(CHINATOWN_STAMPS, orange);
  scene.userData.districtFeatures = ['shophouse-five-foot-way', 'pitched-tile-courses', 'market-canopy-lane', 'lantern-string', 'stacked-hipped-roofs', 'tiered-gopuram', 'slab-panel-grid', 'vented-hawker-roof', 'street-gateway-arch', 'bowed-main-roads', 'curved-hill-terraces', 'mosque-gate-towers', 'covered-walk-arcades', 'lane-stalls', 'pintu-pagar-half-doors', 'tiled-five-foot-way', 'trade-name-boards', 'row-end-murals'];
  scene.userData.referenceFeatures = ['south-bridge-stepped-parapets', 'pagoda-pale-colonnades', 'pagoda-brick-pedestrian-lane'];

  // Levolution (docs/LEVOLUTION.md): A roof over the east end of the food street, east of the market crossing.
  stageCanopy(kit, 'street-canopy', 11, 80, 14, 7);
  // A rain tree by the mosque's corner that comes down across Pagoda Street, and the market's shutters on Temple Street.
  stageTree(kit, 'pagoda-tree', 118, -27, 0, 13);
  stageShutters(kit, 'market-shutters', -155, -85, 9);
  joinPieces();
  return withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        const lane = index % 2 ? 80 : -15;
        person.position.x = -46 + ((time * 1.2 + index * 17) % 74);
        person.position.z = lane + (index % 4 - 1.5) * 1.6;
        person.rotation.y = -Math.PI / 2;
      });
    },
  }), [...shopInteriors,
  {
    "id": "complex-market",
    "name": "Chinatown Complex market and dining level",
    "note": "Authored connected playable interior in the existing compressed landmark footprint; not a surveyed interior or newly reference-verified layout.",
    "floors": [
      {
        "id": "dining-west",
        "x": -149.0,
        "z": -18,
        "y": 4.8,
        "width": 16.0,
        "depth": 52,
        "color": "#c8bdaa"
      },
      {
        "id": "dining-east",
        "x": -91.0,
        "z": -18,
        "y": 4.8,
        "width": 16.0,
        "depth": 52,
        "color": "#c8bdaa"
      },
      {
        "id": "dining-north",
        "x": -120,
        "z": -37.0,
        "y": 4.8,
        "width": 42,
        "depth": 14.0,
        "color": "#c8bdaa"
      },
      {
        "id": "dining-south",
        "x": -120,
        "z": 1.0,
        "y": 4.8,
        "width": 42,
        "depth": 14.0,
        "color": "#c8bdaa"
      }
    ],
    "connections": [
      {
        "id": "west-stair",
        "from": {
          "x": -126,
          "z": -24,
          "y": 0
        },
        "to": {
          "x": -141,
          "z": -24,
          "y": 4.8
        },
        "width": 4,
        "stairs": true
      },
      {
        "id": "east-stair",
        "from": {
          "x": -114,
          "z": -12,
          "y": 0
        },
        "to": {
          "x": -99,
          "z": -12,
          "y": 4.8
        },
        "width": 4,
        "stairs": true
      }
    ],
    "fixtures": [
      {
        "x": -149,
        "z": -35,
        "y": 0.65,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -149,
        "z": -18,
        "y": 0.65,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -149,
        "z": -1,
        "y": 0.65,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -91,
        "z": -35,
        "y": 0.65,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -91,
        "z": -18,
        "y": 0.65,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -91,
        "z": -1,
        "y": 0.65,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -149,
        "z": -35,
        "y": 5.45,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -149,
        "z": -18,
        "y": 5.45,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -149,
        "z": -1,
        "y": 5.45,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -91,
        "z": -35,
        "y": 5.45,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -91,
        "z": -18,
        "y": 5.45,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      },
      {
        "x": -91,
        "z": -1,
        "y": 5.45,
        "width": 3,
        "height": 1.3,
        "depth": 2,
        "color": "#896345",
        "solid": true
      }
    ]
  }
]);
}
