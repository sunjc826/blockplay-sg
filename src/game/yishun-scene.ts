import { leafShape } from './tree-wind';
import { roundMetalBars } from './metal-bar';
import { batchRigidMeshes } from './rigid-batches';
import { RAIL_ROUTES, railState } from './rail-routes';
import { addRailTerminals } from './rail-stations';
import * as THREE from 'three';
import { YISHUN_STAMPS } from '../data/region-stamps';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageSubstation } from './stage-props';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { planOutline, planPath, planRibbon, streetPavement, type PlanPoint } from './level-plan';
import { insideYishunWater, slabPoint, SLAB_FOOT, waterRows, YISHUN_AREAS, YISHUN_DAM, YISHUN_GRANDSTAND, YISHUN_INTERCHANGE, YISHUN_LOOKOUT, YISHUN_PAVILION, YISHUN_PITCH, YISHUN_SLABS, YISHUN_BAY, YISHUN_LAND, YISHUN_POND, YISHUN_STREETS, YISHUN_WATERS, type YishunSlab } from './yishun-layout';
export { YISHUN_MAP_ROADS } from './yishun-layout';

export const YISHUN_SPAWN = { x: 0, z: 70, yaw: 0 };
export const YISHUN_BOUNDS = { minX: -260, maxX: 260, minZ: -220, maxZ: 220 };
/** An authored heartland with a fictional, deliberately over-the-top combat preset.
 * Landmark selection is researched; geometry is schematic, with no accepted
 * photograph claims or paid captures. See docs/YISHUN.md for sources and scope.
 */
export function buildYishunScene() {
  const kit = createSceneKit({ look: 'heartland', background: '#d7d9cb', fogNear: 320, fogFar: 1050,
    sun: { x: -130, y: 210, z: 100 }, shadow: { extent: 280, far: 750 } });
  const { scene, box, cylinder, solid, sign, blob, mat } = kit;
  const grass = mat('#91a66e'), lawn = mat('#a2b57b'), asphalt = mat('#555b5b');
  const concrete = mat('#b9b9ad'), pale = mat('#e5dfcf'), white = mat('#f0ecdd');
  const dark = mat('#34454a'), glass = mat('#72949a', .24, .3), steel = roundMetalBars(mat('#a6b2b1', .4, .45));
  const red = mat('#b44a3d'), ochre = mat('#d1ad69'), wood = mat('#806444'), leaf = mat('#4e7747');
  const pond = kit.water('#4c8d89'), reed = mat('#8caa65');
  const panels = ['#d5b37d', '#afc8b4', '#d5a99a', '#acbdc9'].map(c => mat(c));
  const { geo } = kit;
  // Ground. The estate is grass from edge to edge; every street, pavement and square of the town plan is laid flat
  // on it (yishun-layout.ts). Nothing here collides.
  // Flat layers a few centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const layer = (color: string, order: number) => { const material = mat(color, .9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const turf = layer('#9db476', 1), square = layer('#c9c2b0', 2), pavement = layer('#bdbcae', 3), lane = layer('#ddd6c4', 4), tarmac = layer(`#${asphalt.color.getHexString()}`, 5);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  // The land is one sheet with the water cut out of it, so nothing lies under the pond or the reservoir and each
  // gets a modelled bed (water-beds.ts). A box under everything would leave the water a film over grass.
  {
    const land = shapeOf(YISHUN_LAND); land.holes.push(shapeOf(YISHUN_POND), shapeOf(YISHUN_BAY));
    const ground = new THREE.Mesh(geo(new THREE.ShapeGeometry(land).rotateX(-Math.PI / 2)), grass);
    ground.position.y = -.02; ground.receiveShadow = true; scene.add(ground);
  }
  // Flat patches are gathered by material and added as one piece each, so draws do not grow with the streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number) {
    const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  for (const area of YISHUN_AREAS) flat(planOutline(area), square, .004);
  for (const street of YISHUN_STREETS) if (streetPavement(street)) flat(planRibbon(planPath(street), street.width + streetPavement(street) * 2), pavement, .008);
  for (const street of YISHUN_STREETS) flat(planRibbon(planPath(street), street.width), street.kind === 'road' ? tarmac : lane, street.kind === 'road' ? .02 : .012);
  // The pitch is mown shorter than the lawns round it.
  flat(Array.from({ length: 28 }, (_, i) => [YISHUN_PITCH.x + Math.cos(i / 28 * Math.PI * 2) * YISHUN_PITCH.halfX, YISHUN_PITCH.z + Math.sin(i / 28 * Math.PI * 2) * YISHUN_PITCH.halfZ] as const), turf, .002);
  for (const [material, parts] of pieces) {
    const mesh = new THREE.Mesh(geo(mergeGeometries(parts, false)!), material);
    // Draped paving: ground cover keeps grass off exactly where it lies and leaves its height alone.
    mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
  }
  // A broken centre line down each road.
  for (const street of YISHUN_STREETS) if (street.kind === 'road') {
    const line = planPath(street); let carry = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      for (let d = carry; d < length; d += 9) { const dash = box(ax + (bx - ax) * d / length, .07, az + (bz - az) * d / length, 3.4, .03, .16, white); dash.rotation.y = yaw; }
      carry = (carry - length) % 9; if (carry < 0) carry += 9;
    }
  }
  /** A box turned on the spot, with its footprint as a convex outline. */
  const turned = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, material: THREE.Material, shadow = false) => { const mesh = box(x, y, z, w, h, d, material, scene, shadow); mesh.rotation.y = yaw; return mesh; };
  const footprint = (corners: readonly PlanPoint[], maxY?: number) => {
    const points = corners.map(([x, z]) => ({ x, z }));
    kit.obstacles.push({ minX: Math.min(...points.map(q => q.x)), maxX: Math.max(...points.map(q => q.x)), minZ: Math.min(...points.map(q => q.z)), maxZ: Math.max(...points.map(q => q.z)), footprint: points, ...(maxY === undefined ? {} : { minY: 0, maxY }) });
  };
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. */
  const shade = (x: number, z: number, height: number) => { kit.plant('rain-tree', x, z, height); solid(x, z, .9, .9); };

  // Northpoint-inspired twin retail wings: stepped roofs, red fins, glazed
  // shopfronts and a public terrace, rather than a duplicate estate slab.
  // Every level of the wings' glazing is a run of shop units (world-night-lights SHOP_LAYOUTS).
  const mallGlass = mat('#72949a', .24, .3);
  mallGlass.userData.nightShopWindow = ['fashion', 'electronics', 'bookshop', 'cafe', 'sports', 'beauty', 'toys', 'bakery', 'salon', 'clinic'];
  for (const [x, width, height] of [[-95, 46, 23], [-44, 46, 29]]) {
    box(x, height / 2, -145, width, height, 64, pale, scene, true); solid(x, -145, width, 64);
    for (const y of [4, 9, 14, 19]) {
      box(x, y, -112.7, width - 3, 3.4, .4, mallGlass);
      box(x, y, -177.3, width - 3, 3.4, .4, mallGlass);
    }
    for (let dx = -width / 2 + 3; dx < width / 2; dx += 7) { box(x + dx, 14, -112.2, 1.3, 28, 1, red); solid(x + dx, -112.35, 1.3, 1.3); }
    box(x, height + 1, -145, width + 3, 1.8, 67, steel);
    for (let dx = -16; dx <= 16; dx += 16) box(x + dx, height + 2.5, -145, 10, 1.2, 12, lawn);
  }
  sign('NORTHPOINT', -70, 12, -111.5, 37, 3.2, '#a33e34');
  // Low plaza seats with finite-height collision; the terrace above is added
  // by the shared walking-surface builder, with stairs at both ends.
  for (const x of [-96, -72, -48]) {
    box(x, .65, -57, 7, 1.3, 2.2, ochre);
    kit.obstacles.push({ minX: x - 3.5, maxX: x + 3.5, minZ: -58.1, maxZ: -55.9, minY: 0, maxY: 1.3 });
  }

  // NS13: north-south elevated railway with a barrel-like segmented canopy.
  // Piers are beside the road, leaving all lanes and the station forecourt clear.
  const railRoute = RAIL_ROUTES.yishun;
  scene.userData.railRoute = railRoute;
  box(railRoute.cross, 10, 0, 12, 1.4, railRoute.max - railRoute.min, concrete);
  for (const x of [20, 26]) box(x, 10.85, 0, .22, .18, railRoute.max - railRoute.min, steel);
  for (let z = -185; z <= 185; z += 50) {
    box(23, 4.6, z, 2.8, 9.2, 2.8, concrete); solid(23, z, 2.8, 2.8);
  }
  for (const x of [13, 33]) box(x, 11.2, -145, 10, 1.2, 72, pale);
  addRailTerminals({ box, sign }, railRoute, { platform: pale, roof: white, warning: ochre, dark }, [null, 'SOUTH TERMINAL']);
  for (const side of [-1, 1]) {
    const roof = box(23 + side * 7, 17.4, -145, 18, .6, 77, white, scene, true); roof.rotation.z = side * .18;
    box(23 + side * 14, 14, -145, .5, 4.8, 70, glass);
    for (const z of [-173, -145, -117]) box(23 + side * 13, 14, z, .5, 5.5, .5, steel);
  }
  sign('NS13  YISHUN', 23, 15, -106, 24, 2.5, '#ac3837');
  // Train remains a group so the scene kit can batch all static geometry.
  const train = new THREE.Group(); train.name = 'yishun-train'; scene.add(train);
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 15;
    box(23, 12.7, z, 5, 2.8, 14, white, train);
    for (const side of [-1, 1]) {
      box(23 + side * 2.52, 12.7, z, .08, .5, 13, red, train);
      for (let dz = -5; dz <= 5; dz += 3.3) box(23 + side * 2.57, 13.4, z + dz, .08, .65, 2.3, glass, train);
    }
  }

  batchRigidMeshes(train, { trackGeometry: kit.geo });
  train.position.z = railState(railRoute, 0).position;

  // Chong Pang-inspired market: two banks of stalls, a clear centre aisle and
  // a pitched roof held above head height. No invisible solid market box.
  for (const side of [-1, 1]) {
    const roof = box(-194, 8.5, -145 + side * 16, 70, .5, 34, red, scene, true); roof.rotation.x = side * -.18;
    for (const x of [-224, -194, -164]) {
      box(x, 3.8, -145 + side * 26, .7, 7.6, .7, pale); solid(x, -145 + side * 26, .8, .8);
    }
    for (let x = -216; x <= -168; x += 12) {
      box(x, 1.1, -145 + side * 19, 10, 2.2, 6, pale); solid(x, -145 + side * 19, 10, 6);
      box(x, 3.4, -145 + side * 17, 10, .3, 9, ochre);
      for (let dx = -3; dx <= 3; dx += 3) blob(x + dx, 2.5, -145 + side * 19, 1.1, .4, .8, panels[(Math.round(x / 12) + 20) % panels.length]);
    }
  }
  sign('CHONG PANG MARKET', -194, 6, -113, 42, 2.7, '#315d50');

  // A row of shops beside the market and tables on the square in front of it: a neighbourhood centre, not a shed.
  box(-145, 5, -146, 14, 10, 60, pale, scene, true); solid(-145, -146, 14, 60);
  box(-152.2, 2.2, -146, .4, 3.4, 56, mallGlass); box(-153.6, 4.5, -146, 3, .3, 58, ochre);
  box(-145, 10.4, -146, 15, .8, 61, red);
  for (const x of [-216, -206, -182, -172, -160]) {
    box(x, .45, -104, 2.2, .9, 2.2, ochre);
    kit.obstacles.push({ minX: x - 1.1, maxX: x + 1.1, minZ: -105.1, maxZ: -102.9, minY: 0, maxY: .9 });
  }

  // Flats. Each block still stands on a void deck you can walk through, but a shop fills one end of its foot and a
  // lift lobby the middle, so a block hides a person standing behind it. Upper volumes do not wall off the ground.
  function flats(slab: YishunSlab, index: number) {
    const yaw = -slab.turn * Math.PI / 180, half = slab.long / 2, deep = slab.deep, panel = panels[index % panels.length];
    const put = (u: number, y: number, v: number, w: number, h: number, d: number, material: THREE.Material, shadow = false) => { const [x, z] = slabPoint(slab, u, v); return turned(x, y, z, w, h, d, yaw, material, shadow); };
    const foot = (u0: number, u1: number, v0: number, v1: number, maxY?: number) => footprint([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => slabPoint(slab, u, v)), maxY);
    const bays = Math.max(2, Math.round((slab.long - 4) / 12));
    for (let i = 0; i <= bays; i++) for (const v of [-deep / 2 + 1.2, deep / 2 - 1.2]) {
      const u = -half + 2 + (slab.long - 4) * i / bays;
      put(u, 3.2, v, 1.4, 6.4, 1.4, concrete); foot(u - .7, u + .7, v - .7, v + .7);
    }
    put(0, slab.height / 2 + 6.4, 0, slab.long, slab.height, deep, pale, true);
    const corners = [[-half, -deep / 2], [half, -deep / 2], [half, deep / 2], [-half, deep / 2]].map(([u, v]) => slabPoint(slab, u, v));
    (scene.userData.traversalObstacles ??= []).push({ minX: Math.min(...corners.map(q => q[0])), maxX: Math.max(...corners.map(q => q[0])), minZ: Math.min(...corners.map(q => q[1])), maxZ: Math.max(...corners.map(q => q[1])), minY: 6.4, maxY: slab.height + 6.4 });
    for (let y = 9; y < slab.height + 5; y += 3.2) for (const side of [-1, 1]) {
      put(0, y, side * (deep / 2 + .2), slab.long - 2, 2.6, .3, panel);
      for (let u = -half + 5; u <= half - 5; u += 8) put(u, y, side * (deep / 2 + .4), 3.6, 1.6, .3, glass);
    }
    put(half - 4, slab.height / 2 + 7, 0, 6, slab.height + 1, deep + 1, panel);
    // The lift lobby, and a coffee shop or a row of shop units where the block is long enough to hold one.
    const [lobbyFrom, lobbyTo] = SLAB_FOOT.lobby;
    put((lobbyFrom + lobbyTo) / 2, 3.2, 0, lobbyTo - lobbyFrom, 6.4, deep - 3.4, dark); foot(lobbyFrom, lobbyTo, -deep / 2 + 1.7, deep / 2 - 1.7);
    const shopTo = half - 1.2;
    if (shopTo - SLAB_FOOT.shopFrom >= 6) {
      const middle = (SLAB_FOOT.shopFrom + shopTo) / 2, length = shopTo - SLAB_FOOT.shopFrom;
      put(middle, 3.2, 0, length, 6.4, deep - 1.6, white); foot(SLAB_FOOT.shopFrom, shopTo, -deep / 2 + .8, deep / 2 - .8);
      for (const side of [-1, 1]) { put(middle, 2.1, side * (deep / 2 - .7), length - 1.6, 2.6, .2, glass); put(middle, 4.3, side * (deep / 2 + .1), length, .25, 2, index % 2 ? ochre : red); }
    }
    const [sx, sz] = slabPoint(slab, -half + 5, deep / 2 + .75);
    sign(String(slab.number), sx, slab.height + 3, sz, 5, 2.6, '#526457').rotation.y = yaw;
  }
  YISHUN_SLABS.forEach(flats);

  // The four courts: a playground on rubber, a hedge down two sides for cover, and shade trees on the lawn.
  for (const [x, z] of [[-186, -26], [132, -28], [-172, 108]] as const) {
    for (const [dx, colour] of [[-6, red], [0, ochre], [6, panels[1]]] as const) {
      box(x + dx, .7, z, 2.4, 1.4, 2.4, colour);
      kit.obstacles.push({ minX: x + dx - 1.2, maxX: x + dx + 1.2, minZ: z - 1.2, maxZ: z + 1.2, minY: 0, maxY: 1.4 });
    }
    for (const side of [-1, 1]) {
      box(x, .6, z + side * 12, 22, 1.2, 1.2, leaf);
      kit.obstacles.push({ minX: x - 11, maxX: x + 11, minZ: z + side * 12 - .6, maxZ: z + side * 12 + .6, minY: 0, maxY: 1.2 });
    }
    for (const [dx, dz] of [[-17, -9], [17, 9], [-16, 10]] as const) shade(x + dx, z + dz, 10);
  }

  // Covered linkways along three of the walks: a flat roof on posts, the estate's own shelter from rain and from above.
  for (const id of ['market-linkway', 'khatib-linkway', 'central-walk', 'station-walk']) {
    const line = planPath(YISHUN_STREETS.find(street => street.id === id)!, 2);
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      turned((ax + bx) / 2, 3.4, (az + bz) / 2, length + .6, .3, 4.4, yaw, pale);
      const nx = -(bz - az) / length * 1.9, nz = (bx - ax) / length * 1.9;
      if (i % 2) for (const side of [-1, 1]) { box(ax + nx * side, 1.65, az + nz * side, .35, 3.3, .35, concrete); solid(ax + nx * side, az + nz * side, .5, .5); }
    }
  }

  // The bus interchange: one big roof on columns beside the viaduct, bays between railed islands, a ticket office.
  {
    const { minX, maxX, minZ, maxZ } = YISHUN_INTERCHANGE, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    box(cx, 7.6, cz, maxX - minX + 4, .6, maxZ - minZ + 4, white, scene, true);
    box(cx, 8.7, cz, maxX - minX - 10, .5, 10, red, scene, true);
    for (const x of [minX + 3, minX + 17, maxX - 17, maxX - 3]) for (const z of [minZ + 3, maxZ - 3]) { cylinder(x, 3.65, z, .5, 7.3, concrete); solid(x, z, 1, 1); }
    for (const z of [cz - 7, cz + 7]) {
      box(cx - 4, .5, z, 26, 1, .8, steel);
      kit.obstacles.push({ minX: cx - 17, maxX: cx + 9, minZ: z - .4, maxZ: z + .4, minY: 0, maxY: 1 });
    }
    box(maxX - 9, 1.6, cz, 6, 3.2, 8, pale, scene, true); solid(maxX - 9, cz, 6, 8);
    box(maxX - 12.2, 1.9, cz, .3, 1.6, 6, glass);
    sign('YISHUN BUS INTERCHANGE', cx, 6.4, maxZ + 2.2, 34, 2, '#315d50');
  }

  // The hospital: two wings and a bridge block over a way through, round a garden court that opens to the pond.
  for (const x of [134, 160]) {
    box(x, 15, 63, 12, 30, 34, pale, scene, true); solid(x, 63, 12, 34);
    for (let y = 4; y < 29; y += 4) { box(x + (x < 147 ? -6.2 : 6.2), y, 63, .3, 1.6, 30, glass); box(x, y, 80.2, 9, 1.6, .3, glass); }
  }
  box(147, 17.5, 52, 14, 25, 10, panels[1], scene, true);
  (scene.userData.traversalObstacles ??= []).push({ minX: 140, maxX: 154, minZ: 47, maxZ: 57, minY: 5, maxY: 30 });
  for (let y = 8; y < 29; y += 4) box(147, y, 46.8, 12, 1.6, .3, glass);
  sign('YISHUN HOSPITAL', 147, 26, 57.3, 13, 2, '#a33e34');
  for (const z of [64, 74]) { box(147, .5, z, 6, 1, 2, leaf); kit.obstacles.push({ minX: 144, maxX: 150, minZ: z - 1, maxZ: z + 1, minY: 0, maxY: 1 }); }

  // Water. The pond keeps its place and loses its corners; the reservoir lies each side of the dam. Water is outside
  // every road and cannot be walked on.
  for (const outline of YISHUN_WATERS) {
    const sheet = new THREE.Mesh(geo(new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, .13, 0)), pond);
    sheet.receiveShadow = true; scene.add(sheet);
    for (const row of waterRows(outline)) kit.obstacles.push({ ...row, maxY: .2 });
  }
  for (const [x, z] of [[58, 90], [70, 82], [92, 80], [108, 92], [110, 118], [98, 134], [76, 138], [56, 126]]) leafShape(blob(x, .6, z, 2.4, 1.2, 1.4, reed));
  for (const [x, z] of [[46, 62], [118, 62], [130, 96], [124, 142], [52, 172], [36, 126]]) shade(x, z, 9);
  sign('YISHUN POND PARK', 58, 4.5, 168, 24, 2.2, '#315d50');

  // The dam: a straight road over the water with a low parapet and lamp posts, and nothing to hide behind.
  {
    const [ax, az] = YISHUN_DAM.from, [bx, bz] = YISHUN_DAM.to, length = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / length, uz = (bz - az) / length;
    const yaw = Math.atan2(-uz, ux), edge = YISHUN_DAM.width / 2 + YISHUN_DAM.footway + .3;
    for (const side of [-1, 1]) {
      const ox = -uz * edge * side, oz = ux * edge * side, from = 12, to = length - 12;
      turned(ax + ux * (from + to) / 2 + ox, .35, az + uz * (from + to) / 2 + oz, to - from, .7, .5, yaw, concrete);
      footprint([[from, -.25], [to, -.25], [to, .25], [from, .25]].map(([d, w]) => [ax + ux * d + ox - uz * w, az + uz * d + oz + ux * w] as const), .7);
      for (let d = 20 + (side > 0 ? 11 : 0); d < length - 14; d += 22) {
        const x = ax + ux * d + ox * .86, z = az + uz * d + oz * .86;
        cylinder(x, 3.6, z, .14, 7.2, steel); box(x, 7.3, z, .5, .2, .5, white); solid(x, z, .4, .4);
      }
    }
    sign('YISHUN DAM', 236, 4, 34, 16, 2, '#315d50');
  }

  // Yishun Park: a wood with a track winding through it. The trees stand close enough to break a long view.
  {
    const park = planOutline({ outline: [[156, -176], [200, -190], [240, -170], [246, -120], [226, -100], [190, -102], [162, -112], [150, -140]] }, 3);
    const inside = (x: number, z: number) => { let hit = false; for (let i = 0, j = park.length - 1; i < park.length; j = i++) { const a = park[i], b = park[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; } return hit; };
    const track = planPath(YISHUN_STREETS.find(street => street.id === 'park-track')!, 4);
    for (let gx = 152; gx < 246; gx += 11) for (let gz = -188; gz < -98; gz += 11) {
      const jitter = Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453, x = gx + (jitter - Math.floor(jitter) - .5) * 7, z = gz + ((jitter * 1.7) - Math.floor(jitter * 1.7) - .5) * 7;
      if (inside(x, z) && track.every(([px, pz]) => Math.hypot(px - x, pz - z) > 4)) shade(Math.round(x * 10) / 10, Math.round(z * 10) / 10, 9 + (gx + gz) % 5);
    }
    sign('YISHUN PARK', 176, 3.6, -96.5, 16, 1.8, '#315d50');
  }

  // Reservoir park: a lawn on the bay's north shore with the neighbourhood pavilion under four trees.
  {
    const { x, z, width, depth } = YISHUN_PAVILION;
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) { cylinder(x + dx * (width / 2 - 2), 3.2, z + dz * (depth / 2 - 1), .35, 6.4, steel); solid(x + dx * (width / 2 - 2), z + dz * (depth / 2 - 1), .8, .8); }
    box(x, 6.6, z, width + 4, .5, depth + 2, ochre, scene, true);
    for (const [tx, tz] of [[192, 30], [228, 52], [190, 56], [222, 28]]) shade(tx, tz, 10);
  }

  // Rower's Bay: a boathouse on the south bank where the dam sets off, with two racks of boats beside it.
  box(120, 2.5, 197, 14, 5, 6, wood, scene, true); solid(120, 197, 14, 6); box(120, 5.2, 197, 15.5, .4, 7.5, red);
  for (const z of [193.4, 200.6]) box(120, 2, z, 12, 2.6, .25, glass);
  for (const x of [131, 135]) { box(x, .6, 195, 1.2, 1.2, 8, white); kit.obstacles.push({ minX: x - .6, maxX: x + .6, minZ: 191, maxZ: 199, minY: 0, maxY: 1.2 }); }
  sign('ROWER’S BAY', 120, 6.4, 201, 12, 1.6, '#315d50');

  // The stadium: a roofed stand you climb by a stair at each end, a kiosk in the concourse under it, and a pool.
  {
    const { x, z, width, depth, deck } = YISHUN_GRANDSTAND;
    for (let dx = -width / 2 + 2; dx <= width / 2 - 2; dx += 16) for (const dz of [-depth / 2 + .6, depth / 2 - .6]) { cylinder(x + dx, 5.25, z + dz, .4, 10.5, concrete); solid(x + dx, z + dz, .8, .8); }
    box(x, 10.8, z, width + 4, .5, depth + 4, red, scene, true);
    box(x, 1.6, z - 1.5, 10, 3.2, 4, pale, scene, true); solid(x, z - 1.5, 10, 4);
    sign('YISHUN STADIUM', x, deck + 4.2, z + depth / 2 + 2.2, 26, 2, '#a33e34');
    box(-198, .03, 189, 40, .2, 18, kit.water('#5aa7b5')); kit.obstacles.push({ minX: -218, maxX: -178, minZ: 180, maxZ: 198, maxY: .2 });
    box(-198, 2, 175.5, 30, 4, 4, pale, scene, true); solid(-198, 175.5, 30, 4);
  }

  // Shade trees on the verge of the ring road and the two avenues, clear of the carriageway and of the water.
  for (const id of ['ring-north', 'ring-south', 'avenue-1', 'avenue-2']) {
    const street = YISHUN_STREETS.find(item => item.id === id)!, line = planPath(street, 3), offset = street.width / 2 + streetPavement(street) + 3;
    let travelled = 18;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
      for (; travelled < length; travelled += 46) {
        const side = Math.round(ax + az) % 2 ? 1 : -1, x = ax + (bx - ax) * travelled / length - (bz - az) / length * offset * side, z = az + (bz - az) * travelled / length + (bx - ax) / length * offset * side;
        const free = Math.abs(x) < 250 && Math.abs(z) < 210 && !insideYishunWater(x, z) && !kit.obstacles.some(o => x > o.minX - 3 && x < o.maxX + 3 && z > o.minZ - 3 && z < o.maxZ + 3)
          && YISHUN_STREETS.every(other => planPath(other, 2).every(([px, pz]) => Math.hypot(px - x, pz - z) > other.width / 2 + 3.5));
        if (free) shade(Math.round(x * 10) / 10, Math.round(z * 10) / 10, 9);
      }
      travelled -= length;
    }
  }

  sign('WELCOME TO YISHUN — GOOD LUCK', 0, 9, 20, 42, 3.3, '#a64234');
  for (const x of [-18, 18]) { box(x, 4.2, 20, .5, 8.4, .5, steel); solid(x, 20, .6, .6); }
  sign('GAME THREAT: HIGH / KOPI: STILL HOT', -194, 4, -109, 36, 1.8, '#6f4733');
  const car = kit.car(ochre, glass, white, dark), stamps = kit.stampRings(YISHUN_STAMPS, mat('#f1a23b'));
  scene.userData.districtFeatures = ['northpoint-twin-retail-wings', 'walkable-retail-terrace', 'north-south-elevated-mrt', 'chong-pang-market-aisle', 'open-void-deck-housing', 'pond-park-loop', 'fictional-high-threat', 'flats-round-courts', 'curved-ring-road', 'bus-interchange-hall', 'reservoir-and-dam', 'pond-lookout-deck', 'stadium-grandstand'];
  scene.userData.referenceFeatures = [];
  // Levolution (docs/LEVOLUTION.md): The courts' substation, by the north edge.
  stageSubstation(kit, 'substation', 0, 24);
  return withVerticalPlaces(kit.finish({ car, stamps, animate(time) {
    train.position.z = railState(railRoute, time).position;
    train.visible = true;
  } }), [{
    id: 'yishun-retail-terrace', name: 'Northpoint-inspired public terrace',
    note: 'Authored outdoor retail floor with two stair approaches; not a surveyed mall access plan.',
    floors: [{ id: 'terrace', x: -70, z: -103, y: 5.4, width: 100, depth: 14, color: '#c9c0ac' }],
    connections: [
      { id: 'west-stairs', from: { x: -114, z: -65, y: 0 }, to: { x: -114, z: -96, y: 5.4 }, width: 5, stairs: true },
      { id: 'east-stairs', from: { x: -26, z: -65, y: 0 }, to: { x: -26, z: -96, y: 5.4 }, width: 5, stairs: true },
    ],
    fixtures: [-90, -70, -50].map(x => ({ x, z: -107, y: 6, width: 5, height: 1.2, depth: 2, color: '#7c9567' })),
  }, {
    id: 'yishun-pond-lookout', name: 'Yishun Pond lookout deck',
    note: 'Authored raised deck on the pond’s south bank with one stair; not a survey of the real lookout tower.',
    floors: [{ id: 'deck', x: YISHUN_LOOKOUT.x, z: YISHUN_LOOKOUT.z, y: YISHUN_LOOKOUT.deck, width: YISHUN_LOOKOUT.size, depth: YISHUN_LOOKOUT.size, color: '#b9a98a' }],
    connections: [{ id: 'stair', from: { x: YISHUN_LOOKOUT.stairFromX, z: YISHUN_LOOKOUT.z, y: 0 }, to: { x: YISHUN_LOOKOUT.x - YISHUN_LOOKOUT.size / 2, z: YISHUN_LOOKOUT.z, y: YISHUN_LOOKOUT.deck }, width: 3, stairs: true }],
  }, {
    id: 'yishun-grandstand', name: 'Yishun Stadium grandstand',
    note: 'Authored stand over an open concourse, with a stair at each end; not a survey of the real stadium.',
    floors: [{ id: 'stand', x: YISHUN_GRANDSTAND.x, z: YISHUN_GRANDSTAND.z, y: YISHUN_GRANDSTAND.deck, width: YISHUN_GRANDSTAND.width - 4, depth: YISHUN_GRANDSTAND.depth - 1, color: '#c9c0ac' }],
    connections: [-1, 1].map(side => ({ id: side < 0 ? 'west-stair' : 'east-stair', from: { x: YISHUN_GRANDSTAND.x + side * (YISHUN_GRANDSTAND.width / 2 + 24), z: YISHUN_GRANDSTAND.z, y: 0 }, to: { x: YISHUN_GRANDSTAND.x + side * (YISHUN_GRANDSTAND.width / 2 - 2), z: YISHUN_GRANDSTAND.z, y: YISHUN_GRANDSTAND.deck }, width: 4, stairs: true })),
    fixtures: [-22, 0, 22].map(dx => ({ x: YISHUN_GRANDSTAND.x + dx, z: YISHUN_GRANDSTAND.z - 2.5, y: YISHUN_GRANDSTAND.deck + .5, width: 16, height: .9, depth: 1.4, color: '#a64234' })),
  }]);
}
