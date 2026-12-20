/**
 * A district's terrain grid cut back to the kerb where its streets run (kerbed-streets), for a district whose own
 * ground is one sloped grid (Queenstown's hillside, the Botanic Gardens' hills), as Bishan's park ground is
 * (bishan-ground.ts). The grid's cells clear of every kerb stay the grid, so rays still find them through its tiles
 * (terrain-raycast.ts); the cells a kerb runs through are cut into pieces of their own, which keep the grid's surface,
 * colour and shading where they fall, and come down with the dropped kerbs at the crossings. Cells on the carriageway
 * are left out. Under the streets' kerbs, verges and footways the ground lies a little lower, so the two do not flicker.
 */
import * as THREE from 'three';
import { cutBands } from './kerbed-ground';
import { createRoadField, type RoadField } from './road-field';
import { CROSSING, type KerbedStreets } from './kerbed-streets';

const NAMES = ['position', 'color', 'normal'] as const;
const kept = new Map<string, { positions: Float32Array; index: Uint32Array; pieces: Float32Array[] }>();

export interface TerrainCutOptions {
  /** Names the district's kept geometry: the cut is the same every build, so it is worked out once. */
  key: string;
}

/** The kerb stone's width (street-ground.ts, `KERB_STONE`), and the verge and footway a street has when it does not say. */
const STONE = .3, VERGE = 1.5, FOOTWAY = 3;
/** How much lower the terrain lies under a street's kerb, verge and footway; it comes back up over the next metre. */
const UNDER = .015, RAMP = 1;

/**
 * The grid (indexed, as `source`, with the cells a kerb runs through and those on the carriageway left out of its
 * index) and the pieces cut from the cells by the kerbs (not indexed). The caller disposes `source`.
 */
export function cutTerrainToKerb(source: THREE.BufferGeometry, streets: KerbedStreets, options: TerrainCutOptions): { grid: THREE.BufferGeometry; pieces: THREE.BufferGeometry } {
  let saved = kept.get(options.key);
  if (!saved) saved = cut(source, streets);
  kept.set(options.key, saved);
  const grid = new THREE.BufferGeometry(), pieces = new THREE.BufferGeometry();
  grid.setAttribute('position', new THREE.Float32BufferAttribute(saved.positions.slice(), 3));
  for (const name of NAMES.slice(1)) grid.setAttribute(name, (source.getAttribute(name) as THREE.BufferAttribute).clone());
  grid.setIndex(new THREE.BufferAttribute(saved.index.slice(), 1));
  NAMES.forEach((name, n) => pieces.setAttribute(name, new THREE.Float32BufferAttribute(saved!.pieces[n].slice(), 3)));
  return { grid, pieces };
}

/**
 * The back of the streets' footways, as a field (road-field's shape): `signed` is the distance past the back of the
 * nearest street's kerb stones, verge and footway, negative over them and on the carriageway; within a few metres of
 * them it is exact, and beyond it is clamped. For the district's own ground and paving to stop where the street
 * ground's footways do. Built once for each set of streets.
 */
const behind = new WeakMap<KerbedStreets, RoadField>();
export function behindFootways(streets: KerbedStreets): RoadField {
  const made = behind.get(streets); if (made) return made;
  const reaches = streets.streets.map(s => STONE + (s.verge === 'none' ? 0 : s.vergeWidth ?? VERGE) + (s.footwayWidth ?? FOOTWAY));
  const wide = createRoadField(streets.streets.map((_, i) => streets.carriageway(i)), { reach: Math.max(...reaches) + RAMP + .5 });
  const signed = (x: number, z: number) => { const near = wide.nearest(x, z); return near < 0 ? wide.signed(x, z) : wide.signed(x, z) - reaches[near]; };
  const field: RoadField = { outlines: wide.outlines, reach: wide.reach, signed, inside: (x, z) => signed(x, z) < 0, nearest: wide.nearest, near: wide.near };
  behind.set(streets, field); return field;
}

function cut(source: THREE.BufferGeometry, streets: KerbedStreets) {
  const back = behindFootways(streets);
  const under = (x: number, z: number) => { const s = back.signed(x, z); return s < 0 ? UNDER : s < RAMP ? UNDER * (RAMP - s) / RAMP : 0; };
  const field = streets.field(), index = source.index!, arrays = NAMES.map(name => source.getAttribute(name).array as ArrayLike<number>), p = arrays[0];
  // The grid's own vertices, lowered under the footways.
  const positions = new Float32Array(p);
  for (let i = 0; i < positions.length; i += 3) positions[i + 1] -= under(positions[i], positions[i + 2]);
  // The ramps of the crossings' dropped kerbs, either side of each: cut fine there, so the ground follows them.
  const ramps = streets.crossings.flatMap(c => [-1, 1].map(side => {
    const nx = -c.tz, nz = c.tx, along = CROSSING.half + CROSSING.flare + .5;
    const corners = [-1, 1].flatMap(u => [0, 1].map(v => {
      const out = c.half - .5 + v * (CROSSING.reach + 1);
      return [c.x + c.tx * u * along + nx * side * out, c.z + c.tz * u * along + nz * side * out] as const;
    }));
    return [Math.min(...corners.map(q => q[0])), Math.min(...corners.map(q => q[1])), Math.max(...corners.map(q => q[0])), Math.max(...corners.map(q => q[1]))] as const;
  }));
  const fine = (minX: number, minZ: number, maxX: number, maxZ: number) => ramps.some(([x0, z0, x1, z1]) => maxX > x0 && minX < x1 && maxZ > z0 && minZ < z1);
  const whole: number[] = [], toCut: number[] = [], tags: number[] = [];
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    const ax = p[a * 3], az = p[a * 3 + 2], bx = p[b * 3], bz = p[b * 3 + 2], cx = p[c * 3], cz = p[c * 3 + 2];
    const minX = Math.min(ax, bx, cx), minZ = Math.min(az, bz, cz), maxX = Math.max(ax, bx, cx), maxZ = Math.max(az, bz, cz);
    // Clear of every kerb and every ramp: the cell stays in the grid, or is left out when it lies on the carriageway.
    if (!field.near(minX, minZ, maxX, maxZ) && !fine(minX, minZ, maxX, maxZ)) { if (!field.inside((ax + bx + cx) / 3, (az + bz + cz) / 3)) whole.push(a, b, c); continue; }
    toCut.push(ax, az, bx, bz, cx, cz); tags.push(t);
  }
  // The pieces are cut on triangles as large as the cells, halved where the kerb bends (cutBands), and on half a
  // metre on the ramps.
  const cutPieces = cutBands(toCut, field, [0], { maxEdge: 6, tags, fine, fineEdge: .5 }).bands[1];
  const out: number[][] = NAMES.map(() => []);
  cutPieces.tags.forEach((t, n) => {
    // Each piece's corners take the cell's own surface, colour and normal where they fall in it.
    const i0 = index.getX(t) * 3, i1 = index.getX(t + 1) * 3, i2 = index.getX(t + 2) * 3;
    const ax = p[i0], az = p[i0 + 2], bx = p[i1], bz = p[i1 + 2], cx = p[i2], cz = p[i2 + 2];
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    for (let k = 0; k < 3; k++) {
      const x = cutPieces.triangles[n * 6 + k * 2], z = cutPieces.triangles[n * 6 + k * 2 + 1];
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area, w = 1 - u - v;
      for (let m = 0; m < 3; m++) {
        const a = arrays[m], at = (axis: number) => w * a[i0 + axis] + u * a[i1 + axis] + v * a[i2 + axis];
        if (m === 0) out[0].push(x, at(1) + streets.kerbDrop(x, z) - under(x, z), z);
        else out[m].push(at(0), at(1), at(2));
      }
    }
  });
  return { positions, index: new Uint32Array(whole), pieces: out.map(values => new Float32Array(values)) };
}

/**
 * A mesh's triangles cut back to where `field` is not negative (behind the footways, say), every attribute carried
 * over to the pieces where they fall in the triangle they were cut from. Triangles clear of the field's edge are kept
 * as they are. Not indexed.
 */
export function clipToField(source: THREE.BufferGeometry, field: RoadField): THREE.BufferGeometry {
  const names = Object.keys(source.attributes), attributes = names.map(name => source.getAttribute(name)), index = source.index;
  const corner = (t: number) => index ? index.getX(t) : t, p = attributes[names.indexOf('position')], count = index ? index.count : p.count;
  const out: number[][] = names.map(() => []), toCut: number[] = [], tags: number[] = [];
  const copy = (i: number) => attributes.forEach((a, n) => { for (let k = 0; k < a.itemSize; k++) out[n].push(a.getComponent(i, k)); });
  for (let t = 0; t < count; t += 3) {
    const a = corner(t), b = corner(t + 1), c = corner(t + 2), ax = p.getX(a), az = p.getZ(a), bx = p.getX(b), bz = p.getZ(b), cx = p.getX(c), cz = p.getZ(c);
    if (!field.near(Math.min(ax, bx, cx), Math.min(az, bz, cz), Math.max(ax, bx, cx), Math.max(az, bz, cz))) { if (!field.inside((ax + bx + cx) / 3, (az + bz + cz) / 3)) { copy(a); copy(b); copy(c); } continue; }
    toCut.push(ax, az, bx, bz, cx, cz); tags.push(t);
  }
  const pieces = cutBands(toCut, field, [0], { maxEdge: 3, tags }).bands[1];
  const position = out[names.indexOf('position')];
  pieces.tags.forEach((t, n) => {
    const i0 = corner(t), i1 = corner(t + 1), i2 = corner(t + 2);
    const ax = p.getX(i0), az = p.getZ(i0), bx = p.getX(i1), bz = p.getZ(i1), cx = p.getX(i2), cz = p.getZ(i2), area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(area) < 1e-12) return;
    for (let k = 0; k < 3; k++) {
      const x = pieces.triangles[n * 6 + k * 2], z = pieces.triangles[n * 6 + k * 2 + 1];
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area, v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area, w = 1 - u - v;
      attributes.forEach((a, m) => { for (let axis = 0; axis < a.itemSize; axis++) out[m].push(w * a.getComponent(i0, axis) + u * a.getComponent(i1, axis) + v * a.getComponent(i2, axis)); });
      // The cut corner lies where it was cut in x and z, exactly.
      position[position.length - 3] = x; position[position.length - 1] = z;
    }
  });
  const geometry = new THREE.BufferGeometry();
  names.forEach((name, n) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(out[n], attributes[n].itemSize)));
  return geometry;
}
