import { takeAllSteps, type Steps } from './district-standby';
import * as THREE from 'three';
import type { RegionWorld } from './regions';
import { isWaterObject, type WaterMaterial } from './water';
import { BED_DEPTH } from './bed-light';

/**
 * Marina Bay's water is translucent over a modelled bed, which is what lets
 * Ultra refract it, colour it by depth, soften its edge and light it with
 * caustics. A district's water is authored as solid slabs with nothing
 * underneath. This lays a bed under those slabs — a shelf falling from every
 * bank to a silt floor, and a kerb behind the slab's rim — and then switches the
 * material to the bay's translucent surface.
 *
 * It runs last in the district build: the slabs have to be opaque while
 * ground-cover gives each patch of ground one owner, and the boundary sea has
 * to exist. Falls, flood sheets and anything with no surface left stay solid.
 */
export const WATER_BED = {
  /** Depth at the bank, and of the floor below the lowest ground-level surface. */
  edge: .1, depth: 1.6,
  /** Metres from a bank to the floor. */
  shelf: 6,
  /** The same for a raised basin: a rooftop pool, a fountain. */
  poolDepth: .35, poolShelf: 1.5,
  /** Surfaces within this of the ground share one floor, so a strait and the sea beyond it meet. */
  ground: .6,
  clarity: .55,
  /** The longest side of a piece of an uneven bed (`relief`), in a garden pond and in anything wider than 400 square metres. */
  grain: .9, broadGrain: 2.2,
  /** Water wider than this in square metres is uneven only on the shelf by its banks: out in the middle nobody sees it. */
  broad: 3000,
  /** Ground this close under a ground-level surface means the water was drawn onto it. */
  clearance: .3,
  /** Ground within this, but deeper than that, is a basin the district modelled itself: no bed is added. */
  modelled: 4,
};

/** A number from nought to one for a place, the same every time. */
export const lump = (x: number, z: number) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
const swell = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = THREE.MathUtils.smoothstep(x - i, 0, 1), v = THREE.MathUtils.smoothstep(z - j, 0, 1); return THREE.MathUtils.lerp(THREE.MathUtils.lerp(lump(i, j), lump(i + 1, j), u), THREE.MathUtils.lerp(lump(i, j + 1), lump(i + 1, j + 1), u), v); };
/** How far a bed `depth` deep stands up here where its water asks for an uneven one (`relief`, the highest mound in metres). It stays under water. */
export const bedRelief = (x: number, z: number, depth: number, relief: number) => relief && Math.min((swell(x * .55, z * .55) * .65 + swell(x * 1.6 + 9, z * 1.6) * .35) * relief * Math.min(1, depth / .7), depth * .5);

interface Face { ax: number; az: number; bx: number; bz: number; cx: number; cz: number; y: number; bottom: number; material: WaterMaterial; sheet: string }
interface Segment { ax: number; az: number; bx: number; bz: number; y: number }

const isSlabWater = (object: THREE.Object3D): object is THREE.Mesh<THREE.BufferGeometry, WaterMaterial> =>
  object instanceof THREE.Mesh && !Array.isArray(object.material) && object.material.userData.slabs === true;

function cellsOf(minX: number, minZ: number, maxX: number, maxZ: number, size: number, visit: (key: number) => void) {
  for (let x = Math.floor(minX / size); x <= Math.floor(maxX / size); x++)
    for (let z = Math.floor(minZ / size); z <= Math.floor(maxZ / size); z++) visit(x * 73856093 ^ z * 19349663);
}

export function withWaterBeds<T extends RegionWorld>(world: T): T { return takeAllSteps(waterBedSteps(world)); }
/** `withWaterBeds`, able to stop between its parts. */
export function* waterBedSteps<T extends RegionWorld>(world: T): Steps<T> {
  world.scene.updateMatrixWorld(true);
  const faces: Face[] = [], meshes = new Map<WaterMaterial, THREE.Mesh[]>(), solid = new Set<WaterMaterial>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), normal = new THREE.Vector3(), side = new THREE.Vector3(), matrix = new THREE.Matrix4();
  const box = new THREE.Box3();
  let source = 0;
  world.scene.traverse(object => {
    if (!isSlabWater(object)) return;
    source++;
    const material = object.material;
    if (material.transparent || material.uniforms.uFalls.value) return;
    const position = object.geometry.getAttribute('position'), index = object.geometry.index;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    const instances = object instanceof THREE.InstancedMesh ? object.count : 1;
    let found = 0;
    for (let i = 0; i < instances; i++) {
      if (object instanceof THREE.InstancedMesh) { object.getMatrixAt(i, matrix); matrix.premultiply(object.matrixWorld); } else matrix.copy(object.matrixWorld);
      const bottom = box.copy(object.geometry.boundingBox!).applyMatrix4(matrix).min.y;
      for (let f = 0; f < (index?.count ?? position.count); f += 3) {
        [a, b, c].forEach((v, n) => v.fromBufferAttribute(position, index ? index.getX(f + n) : f + n).applyMatrix4(matrix));
        const size = normal.subVectors(b, a).cross(side.subVectors(c, a)).length();
        if (size < 1e-9 || normal.y < size * .99) continue;
        const y = (a.y + b.y + c.y) / 3;
        // Open water is one sheet. A raised basin is its own, so a rooftop pool does not stretch one mesh's bounds up from the sea.
        faces.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, cx: c.x, cz: c.z, y, bottom, material, sheet: Math.abs(y) > WATER_BED.ground ? `pool-${source}` : 'open' }); found++;
      }
    }
    // A sheet with no surface (a flood waiting below the street) has nothing to lay a bed under.
    if (!found) solid.add(material);
    meshes.set(material, [...meshes.get(material) ?? [], object]);
  });
  // Water drawn straight onto modelled ground (a pool over graded lawn) has no room
  // for a bed: seen through, it would be a film over grass. It stays solid. Water over
  // a basin the district carved itself (the Botanic Gardens' lakes) is translucent as it is.
  /** A swimming pool, whose floor is pale tile where other water has silt. */
  const isTiled = (face: Face) => face.material.userData.waterKind === 'pool';
  const raised = (y: number) => Math.abs(y) > WATER_BED.ground;
  const cover: THREE.Mesh[] = [], reach = new THREE.Box3(), ray = new THREE.Raycaster();
  ray.far = WATER_BED.modelled;
  const carved = new Set<WaterMaterial>();
  for (const [material] of meshes) {
    if (solid.has(material)) continue;
    const own = faces.filter(face => face.material === material && !raised(face.y));
    if (!own.length) continue;
    reach.makeEmpty();
    for (const f of own) reach.expandByPoint(a.set(f.ax, f.y - WATER_BED.modelled, f.az)).expandByPoint(a.set(f.bx, f.y, f.bz)).expandByPoint(a.set(f.cx, f.y, f.cz));
    cover.length = 0;
    world.scene.traverse(object => {
      if (!(object instanceof THREE.Mesh) || !object.visible || isWaterObject(object)) return;
      if ((Array.isArray(object.material) ? object.material : [object.material]).some(m => m.transparent)) return;
      const bounds = object instanceof THREE.InstancedMesh ? (object.boundingBox ?? (object.computeBoundingBox(), object.boundingBox!)) : (object.geometry.boundingBox ?? (object.geometry.computeBoundingBox(), object.geometry.boundingBox!));
      if (box.copy(bounds).applyMatrix4(object.matrixWorld).intersectsBox(reach)) cover.push(object);
    });
    yield 'water found';
    let blocked = 0, floored = 0, tried = 0;
    const stride = Math.max(1, Math.ceil(own.length / 24));
    for (let i = 0; i < own.length && cover.length; i += stride) {
      const f = own[i], cx = (f.ax + f.bx + f.cx) / 3, cz = (f.az + f.bz + f.cz) / 3;
      for (const [x, z] of [[cx, cz], [(cx + f.ax) / 2, (cz + f.az) / 2], [(cx + f.bx) / 2, (cz + f.bz) / 2], [(cx + f.cx) / 2, (cz + f.cz) / 2]]) {
        ray.set(a.set(x, f.y + .01, z), b.set(0, -1, 0)); tried++;
        const [hit] = ray.intersectObjects(cover, false);
        if (hit) { floored++; if (hit.distance <= WATER_BED.clearance) blocked++; }
      }
      yield 'water floor';
    }
    // An island's sheet runs in under its banks, where a ray finds no floor: the district says it has carved the bed itself (`modelledBed`).
    if (blocked > tried * .25) solid.add(material); else if (material.userData.modelledBed || floored > tried * .6) carved.add(material);
  }
  const beds = faces.filter(face => !solid.has(face.material) && !(carved.has(face.material) && !raised(face.y)));
  if (![...meshes.keys()].some(material => !solid.has(material))) return world;

  // Which faces cover a point, at about a height: neighbouring slabs are one body of water.
  const FACE_CELL = 24, faceCells = new Map<number, Face[]>();
  for (const face of beds) cellsOf(Math.min(face.ax, face.bx, face.cx), Math.min(face.az, face.bz, face.cz), Math.max(face.ax, face.bx, face.cx), Math.max(face.az, face.bz, face.cz), FACE_CELL,
    key => { const cell = faceCells.get(key); if (cell) cell.push(face); else faceCells.set(key, [face]); });
  const edge = (px: number, pz: number, qx: number, qz: number, x: number, z: number) => (qx - px) * (z - pz) - (qz - pz) * (x - px);
  const wet = (x: number, z: number, y: number) => {
    for (const face of faceCells.get(Math.floor(x / FACE_CELL) * 73856093 ^ Math.floor(z / FACE_CELL) * 19349663) ?? []) {
      if (Math.abs(face.y - y) > WATER_BED.ground) continue;
      const e0 = edge(face.ax, face.az, face.bx, face.bz, x, z), e1 = edge(face.bx, face.bz, face.cx, face.cz, x, z), e2 = edge(face.cx, face.cz, face.ax, face.az, x, z);
      if ((e0 >= -1e-4 && e1 >= -1e-4 && e2 >= -1e-4) || (e0 <= 1e-4 && e1 <= 1e-4 && e2 <= 1e-4)) return true;
    }
    return false;
  };

  // Each water's own size, and all of it together.
  const areas = new Map<THREE.Material, number>();
  for (const f of beds) areas.set(f.material, (areas.get(f.material) ?? 0) + Math.abs(edge(f.ax, f.az, f.bx, f.bz, f.cx, f.cz)) / 2);
  const area = [...areas.values()].reduce((sum, own) => sum + own, 0);
  // Fine where the bed slopes, coarse where it lies flat.
  const step = THREE.MathUtils.clamp(Math.sqrt(area / 4000), 2.5, 5), FLAT = 48;
  const divisions = (f: Face) => Math.max(1, Math.ceil(Math.max(Math.hypot(f.bx - f.ax, f.bz - f.az), Math.hypot(f.cx - f.bx, f.cz - f.bz), Math.hypot(f.ax - f.cx, f.az - f.cz)) / step));
  const groundLevels = beds.filter(f => !raised(f.y)).map(f => f.y);
  const floor = groundLevels.length ? groundLevels.reduce((low, y) => Math.min(low, y)) - WATER_BED.depth : 0;

  // The outline: every stretch of a face's edge with no water just beyond it.
  const SEGMENT_CELL = WATER_BED.shelf, segmentCells = new Map<number, Segment[]>(), outline: (Segment & { nx: number; nz: number; bottom: number; sheet: string; tiled: boolean })[] = [];
  let edges = 0;
  for (const face of beds) {
    if (++edges % 200 === 0) yield 'water edges';
    const n = divisions(face), corners = [[face.ax, face.az], [face.bx, face.bz], [face.cx, face.cz]];
    for (let e = 0; e < 3; e++) {
      const [px, pz] = corners[e], [qx, qz] = corners[(e + 1) % 3], [ox, oz] = corners[(e + 2) % 3];
      const length = Math.hypot(qx - px, qz - pz); if (length < 1e-6) continue;
      // Inward is towards the face's third corner.
      let nx = -(qz - pz) / length, nz = (qx - px) / length;
      if ((ox - px) * nx + (oz - pz) * nz < 0) { nx = -nx; nz = -nz; }
      for (let i = 0; i < n; i++) {
        const sx = px + (qx - px) * i / n, sz = pz + (qz - pz) * i / n, tx = px + (qx - px) * (i + 1) / n, tz = pz + (qz - pz) * (i + 1) / n;
        if (wet((sx + tx) / 2 - nx * .05, (sz + tz) / 2 - nz * .05, face.y)) continue;
        const segment = { ax: sx, az: sz, bx: tx, bz: tz, y: face.y, nx, nz, bottom: face.bottom, sheet: face.sheet, tiled: isTiled(face) };
        outline.push(segment);
        const reach = raised(face.y) ? WATER_BED.poolShelf : WATER_BED.shelf;
        cellsOf(Math.min(sx, tx) - reach, Math.min(sz, tz) - reach, Math.max(sx, tx) + reach, Math.max(sz, tz) + reach, SEGMENT_CELL,
          key => { const cell = segmentCells.get(key); if (cell) cell.push(segment); else segmentCells.set(key, [segment]); });
      }
    }
  }
  const bankDistance = (x: number, z: number, y: number, reach: number) => {
    let best = reach * reach;
    for (const s of segmentCells.get(Math.floor(x / SEGMENT_CELL) * 73856093 ^ Math.floor(z / SEGMENT_CELL) * 19349663) ?? []) {
      if (Math.abs(s.y - y) > WATER_BED.ground) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = THREE.MathUtils.clamp(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz), 0, 1);
      const ex = x - s.ax - dx * t, ez = z - s.az - dz * t; best = Math.min(best, ex * ex + ez * ez);
    }
    return Math.sqrt(best);
  };

  const sheets = new Map<string, { positions: number[]; colors: number[]; depths: number[]; indices: number[]; surface: number }>();
  let positions: number[] = [], colors: number[] = [], depths: number[] = [], indices: number[] = [], surface = 0;
  const draw = (name: string, height: number) => {
    let sheet = sheets.get(name); if (!sheet) { sheet = { positions: [], colors: [], depths: [], indices: [], surface: height }; sheets.set(name, sheet); }
    ({ positions, colors, depths, indices } = sheet); surface = height;
  };
  const bank = new THREE.Color('#9a9278'), silt = new THREE.Color('#3d4b43'), tile = new THREE.Color('#aab9b8'), pale = new THREE.Color('#d5ebee'), blue = new THREE.Color('#b2d6de'), color = new THREE.Color();
  const vertex = (x: number, y: number, z: number, depth: number, pool: boolean, tiled: boolean) => {
    if (tiled) color.lerpColors(pale, blue, depth); else if (pool) color.copy(tile).multiplyScalar(1 - depth * .25); else color.lerpColors(bank, silt, depth);
    // Broad mottling, so a flat floor is not one flat colour.
    color.multiplyScalar(.94 + .06 * Math.sin(x * .31 + z * .17) * Math.sin(z * .23 - x * .11));
    positions.push(x, y, z); colors.push(color.r, color.g, color.b); depths.push(surface - y);
    return positions.length / 3 - 1;
  };
  const shared = new Map<string, number>(); let pieces = 0;
  for (const face of beds) {
    draw(face.sheet, face.y);
    const pool = raised(face.y), tiled = isTiled(face), reach = pool ? WATER_BED.poolShelf : WATER_BED.shelf;
    // A district may ask for shallow water (`depth`): a mangrove pool its trees stand in.
    const shallow = face.material.userData.bedDepth;
    const top = face.y - Math.min(WATER_BED.edge, (shallow ?? 1) * .7), bottom = pool ? face.y - WATER_BED.poolDepth : shallow !== undefined ? face.y - shallow : floor;
    const level = Math.round(face.y * 10), relief: number = pool ? 0 : face.material.userData.bedRelief ?? 0, own = areas.get(face.material)!, wide = own > WATER_BED.broad, grain = relief ? own > 400 ? WATER_BED.broadGrain : WATER_BED.grain : step;
    const point = (x: number, z: number) => {
      const key = `${Math.round(x * 200)}/${Math.round(z * 200)}/${level}/${face.sheet}`, known = shared.get(key); if (known !== undefined) return known;
      const depth = THREE.MathUtils.smoothstep(bankDistance(x, z, face.y, reach) / reach, 0, 1);
      const y = THREE.MathUtils.lerp(top, bottom, depth), made = vertex(x, y + bedRelief(x, z, face.y - y, relief) * (wide ? 1 - depth : 1), z, depth, pool, tiled); shared.set(key, made); return made;
    };
    const sloping = (px: number, pz: number, qx: number, qz: number) => {
      const samples = Math.max(1, Math.ceil(Math.hypot(qx - px, qz - pz) / (reach / 2)));
      for (let i = 0; i <= samples; i++) if (bankDistance(px + (qx - px) * i / samples, pz + (qz - pz) * i / samples, face.y, reach) < reach - 1e-6) return true;
      return false;
    };
    // Halve the longest side until a piece is small enough for the slope it carries.
    const stack = [[face.ax, face.az, face.bx, face.bz, face.cx, face.cz, 0]];
    for (let piece = stack.pop(); piece; piece = stack.pop()) {
      if (++pieces % 300 === 0) yield 'water bed';
      const [ax, az, bx, bz, cx, cz, depth] = piece;
      const ab = Math.hypot(bx - ax, bz - az), bc = Math.hypot(cx - bx, cz - bz), ca = Math.hypot(ax - cx, az - cz), longest = Math.max(ab, bc, ca);
      const fine = longest > grain && depth < 28 && (relief && !wide || longest > FLAT || sloping(ax, az, bx, bz) || sloping(bx, bz, cx, cz) || sloping(cx, cz, ax, az));
      if (!fine) {
        const up = edge(ax, az, bx, bz, cx, cz) < 0, i = point(ax, az), j = point(bx, bz), k = point(cx, cz);
        if (i !== j && j !== k && k !== i) indices.push(i, up ? j : k, up ? k : j);
        continue;
      }
      if (ab >= bc && ab >= ca) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; stack.push([ax, az, mx, mz, cx, cz, depth + 1], [mx, mz, bx, bz, cx, cz, depth + 1]); }
      else if (bc >= ca) { const mx = (bx + cx) / 2, mz = (bz + cz) / 2; stack.push([ax, az, bx, bz, mx, mz, depth + 1], [ax, az, mx, mz, cx, cz, depth + 1]); }
      else { const mx = (cx + ax) / 2, mz = (cz + az) / 2; stack.push([ax, az, bx, bz, mx, mz, depth + 1], [mx, mz, bx, bz, cx, cz, depth + 1]); }
    }
    // Pieces meet their neighbours at different points along a shared side, which
    // can leave hairline slits on the slope. A flat sheet under the floor fills them.
    const under = bottom - .08, first = vertex(face.ax, under, face.az, 1, pool, tiled); vertex(face.bx, under, face.bz, 1, pool, tiled); vertex(face.cx, under, face.cz, 1, pool, tiled);
    const up = edge(face.ax, face.az, face.bx, face.bz, face.cx, face.cz) < 0;
    indices.push(first, first + (up ? 1 : 2), first + (up ? 2 : 1));
  }
  // The kerb: a wall a centimetre behind the slab's own rim, from just under the
  // surface to below both the bed's edge and the slab, so neither the rim nor a
  // low view across the water shows the space under the ground.
  for (const s of outline) {
    draw(s.sheet, s.y);
    const pool = raised(s.y), top = s.y - .006, bottom = Math.min(s.bottom, s.y - WATER_BED.edge) - .05;
    const ax = s.ax + s.nx * .01, az = s.az + s.nz * .01, bx = s.bx + s.nx * .01, bz = s.bz + s.nz * .01;
    const first = vertex(ax, top, az, 0, pool, s.tiled); vertex(bx, top, bz, 0, pool, s.tiled); vertex(bx, bottom, bz, .3, pool, s.tiled); vertex(ax, bottom, az, .3, pool, s.tiled);
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .96, vertexColors: true, side: THREE.DoubleSide });
  const built: THREE.Mesh[] = [];
  for (const sheet of sheets.values()) {
    const geometry = new THREE.BufferGeometry(); geometry.setIndex(sheet.indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(sheet.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(sheet.colors, 3)); geometry.setAttribute(BED_DEPTH, new THREE.Float32BufferAttribute(sheet.depths, 1)); geometry.computeVertexNormals();
    const bed = new THREE.Mesh(geometry, material); bed.name = 'water-bed'; bed.receiveShadow = true;
    // Scenery to look at through the water: a round stops at the surface above it.
    bed.raycast = THREE.Object3D.prototype.raycast; bed.userData.noShadowCast = true; bed.userData.waterBed = sheet.surface;
    world.scene.add(bed); built.push(bed);
  }

  const restore: (() => void)[] = [];
  for (const [water, users] of meshes) {
    if (solid.has(water)) continue;
    const clarity = water.uniforms.uClarity.value, orders = users.map(mesh => mesh.renderOrder);
    water.transparent = true; water.depthWrite = false; water.uniforms.uClarity.value = water.userData.clarity ?? WATER_BED.clarity; water.userData.bedded = true; water.needsUpdate = true;
    for (const mesh of users) mesh.renderOrder = 1;
    restore.push(() => {
      water.transparent = false; water.depthWrite = true; water.uniforms.uClarity.value = clarity; water.userData.bedded = false; water.needsUpdate = true;
      users.forEach((mesh, i) => { mesh.renderOrder = orders[i]; });
    });
  }
  const dispose = world.dispose.bind(world);
  world.dispose = () => { for (const bed of built) { bed.removeFromParent(); bed.geometry.dispose(); } material.dispose(); restore.forEach(undo => undo()); dispose(); };
  return world;
}
