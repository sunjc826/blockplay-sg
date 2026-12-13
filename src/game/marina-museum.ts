/** The ArtScience Museum north of the hotel: ten tall fingers in a ring, closed to the ground, standing in a moat.
 * Three doors lead into a round hall with a pool in the middle that rain falls into from the roof. Two stairs by the
 * east door climb to a gallery over the south and west doors. World metres. Built by hand from the agreed plan
 * (src/plans/marina-museum.ts); the game reads this file, not the plan. The tapering shells with glazed tips follow
 * the accepted museum-shell reference; the hall, gallery and doors are authored for play, not surveyed. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Obstacle } from './region-collision';
import type { PlaceConnection, PlaceFixture, VerticalPlace } from './vertical-places';

/** Angles are degrees from east, turning towards south. */
export const MARINA_MUSEUM = {
  x: 84, z: -68,
  /** The hall wall, the outside of the fingers at the ground, and the outer edge of the moat. */
  hall: 8.4, body: 14, pond: 16, slot: 36, first: -4,
  /** The fingers with a door under them: towards the Shoppes street, the Esplanade and the Flyer forecourt. */
  doors: [3, 5, 9], doorWidth: 5, clear: 3.2,
  /** The gallery upstairs, and the two stairs that climb to its ends from either side of the east door. Both stop
   * short of the wall: it is ten flat faces, and a walker's shoulder would catch on them. */
  gallery: { y: 3.6, inner: 5, outer: 7.6, from: 84, to: 232 },
  stairs: [{ foot: 0, top: 84 }, { foot: 316, top: 232 }], stairInner: 5.1, stairParts: 12,
  /** The pool in the middle of the hall, and the roof the rain runs off. */
  pool: 2.4, roof: 13.4, rainHole: .8,
};
const m = MARINA_MUSEUM, RAD = Math.PI / 180, STONE = '#d8d2c2';
/** How far a finger's tip leans out past its foot. Kept short of the tower that stands north-west of the moat. */
const LEAN = 3.8;
export const museumPoint = (radius: number, degrees: number) => ({ x: m.x + Math.cos(degrees * RAD) * radius, z: m.z + Math.sin(degrees * RAD) * radius });
/** The middle of a finger, in degrees. */
export const fingerAngle = (i: number) => m.first + m.slot * (i + .5);
/** The tallest fingers face the bay; the lowest are on the hotel side. Every other one is a little shorter. */
export const fingerHeight = (i: number) => Math.round(22 + 7 * Math.cos((fingerAngle(i) - 190) * RAD) + (i % 2 ? -2 : 1));
export const museumHeight = () => Math.max(...Array.from({ length: 10 }, (_, i) => fingerHeight(i)));
/** The path from the east door to the Flyer forecourt. */
export const MUSEUM_EAST_PATH = [museumPoint(m.pond + 2, fingerAngle(9)), { x: 107, z: -88 }, { x: 114, z: -100 }, { x: 122, z: -106 }];
/** How far round the ring half a doorway reaches, at a radius. */
const jamb = (radius: number, half = m.doorWidth / 2) => Math.asin(half / radius) / RAD;
const quad = (inner: number, outer: number, from: number, to: number, innerTo = to, outerTo = to, innerFrom = from, outerFrom = from) =>
  [museumPoint(inner, innerFrom), museumPoint(inner, innerTo), museumPoint(outer, outerTo), museumPoint(outer, outerFrom)];
const solid = (footprint: { x: number; z: number }[], maxY: number): Obstacle => ({
  minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), maxY, footprint });

/** What stops a walker and a shot at ground level: the fingers (a door finger is two jambs), the moat between the
 * door bridges, and the rim of the pool. The moat and the rim are low, so shots pass over them. */
export function museumObstacles(): Obstacle[] {
  const out: Obstacle[] = [];
  for (let i = 0; i < 10; i++) {
    const from = m.first + m.slot * i, to = from + m.slot, mid = fingerAngle(i), height = fingerHeight(i);
    if (!m.doors.includes(i)) {
      out.push(solid(quad(m.hall, m.body, from, to), height));
      for (let k = 0; k < 3; k++) out.push(solid(quad(m.body - .2, m.pond, from + k * 12, from + k * 12 + 12), .5));
      continue;
    }
    out.push(solid(quad(m.hall, m.body, from, to, mid - jamb(m.hall), mid - jamb(m.body)), height));
    out.push(solid(quad(m.hall, m.body, from, to, to, to, mid + jamb(m.hall), mid + jamb(m.body)), height));
    // The moat stops either side of the door's bridge.
    out.push(solid(quad(m.body - .2, m.pond, from, to, mid - jamb(m.body - .2), mid - jamb(m.pond)), .5));
    out.push(solid(quad(m.body - .2, m.pond, from, to, to, to, mid + jamb(m.body - .2), mid + jamb(m.pond)), .5));
  }
  out.push(solid(Array.from({ length: 8 }, (_, k) => museumPoint(m.pool, k * 45)), .7));
  return out;
}

/** The upstairs: the gallery and its stairs as walking surfaces, with what guards them. */
export function museumPlace(): VerticalPlace {
  const g = m.gallery, arcOf = (from: number, to: number) => ({ x: m.x, z: m.z, start: from * RAD, end: to * RAD });
  /** A box standing on a chord of the ring, or across it. */
  const chord = (radius: number, from: number, to: number, y0: number, y1: number, thick: number, more: Partial<PlaceFixture> = {}): PlaceFixture => {
    const a = museumPoint(radius, from), b = museumPoint(radius, to);
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: (y0 + y1) / 2, width: thick, height: y1 - y0, depth: Math.hypot(b.x - a.x, b.z - a.z) + .05, yaw: Math.atan2(b.x - a.x, b.z - a.z), color: STONE, ...more };
  };
  const spoke = (angle: number, inner: number, outer: number, y0: number, y1: number, thick: number, more: Partial<PlaceFixture> = {}): PlaceFixture => {
    const a = museumPoint(inner, angle), b = museumPoint(outer, angle);
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: (y0 + y1) / 2, width: thick, height: y1 - y0, depth: outer - inner, yaw: Math.atan2(b.x - a.x, b.z - a.z), color: STONE, ...more };
  };
  const connections: PlaceConnection[] = [], fixtures: PlaceFixture[] = [];
  const parts = 8, step = (g.to - g.from) / parts, middle = (g.inner + g.outer) / 2;
  for (let k = 0; k < parts; k++) {
    const from = g.from + step * k, to = from + step;
    connections.push({ id: `gallery-${k}`, from: { ...museumPoint(middle, from), y: g.y }, to: { ...museumPoint(middle, to), y: g.y }, width: g.outer - g.inner, rails: false, color: STONE, arc: arcOf(from, to) });
    // A parapet on the open side, a little off the walking width so a shoulder does not catch on the bend.
    fixtures.push(chord(g.inner - .3, from, to, g.y, g.y + 1.1, .12, { color: '#506266' }));
  }
  m.stairs.forEach((stair, n) => {
    const sweep = (stair.top - stair.foot) / m.stairParts, centre = (m.stairInner + g.outer) / 2;
    for (let k = 0; k < m.stairParts; k++) {
      const from = stair.foot + sweep * k, to = from + sweep, low = g.y * k / m.stairParts, high = g.y * (k + 1) / m.stairParts;
      connections.push({ id: `stair-${n}-${k}`, from: { ...museumPoint(centre, from), y: low }, to: { ...museumPoint(centre, to), y: high }, width: g.outer - m.stairInner, stairs: true, rails: false, color: STONE, arc: arcOf(from, to) });
      // A stepped wall on the open side, from the floor up: nobody gets under the flight or onto it from the side.
      fixtures.push(chord(m.stairInner - .3, from, to, 0, high + .9, .14));
      // What the flight stands on. It is only seen; the wall above is what stops people.
      if (low > .3) fixtures.push(chord(centre, from, to, 0, low - .2, g.outer - m.stairInner + .5, { solid: false }));
    }
    // Under the head of the flight, a wall shuts the space beneath it off from the space under the gallery.
    const head = stair.top + Math.sign(stair.top - stair.foot) * 1.2;
    fixtures.push(spoke(head, m.stairInner - .4, m.hall, 0, g.y - .5, .3, { render: false }), spoke(head, m.stairInner - .4, m.hall, 0, g.y - .3, .3, { solid: false }));
    // The gallery is a little wider than the stair; close the step between them.
    fixtures.push(spoke(stair.top, g.inner - .4, m.stairInner - .25, g.y, g.y + 1.1, .12, { color: '#506266' }));
  });
  // Over each door the finger is solid from the door's head up.
  for (const i of m.doors) fixtures.push(spoke(fingerAngle(i), m.hall, m.body, m.clear, fingerHeight(i), m.doorWidth + .3, { render: false }));
  return { id: 'artscience-museum', name: 'ArtScience Museum hall and gallery',
    note: 'A round hall behind three doors, with a gallery upstairs reached by two curved stairs. Authored for play; the real museum has no such hall.',
    floors: [], connections, fixtures };
}

/** The museum as a handful of draws, one for each material. */
export function buildMarinaMuseum(options: { water?: THREE.Material } = {}) {
  const parts: Record<'shell' | 'glass' | 'stone' | 'bed' | 'water' | 'rain', THREE.BufferGeometry[]> = { shell: [], glass: [], stone: [], bed: [], water: [], rain: [] };
  const v = (radius: number, degrees: number, y: number) => { const p = museumPoint(radius, degrees); return new THREE.Vector3(p.x, y, p.z); };
  const mesh = (list: THREE.BufferGeometry[], points: THREE.Vector3[]) => { const g = new THREE.BufferGeometry().setFromPoints(points); list.push(g); };
  const plain = (g: THREE.BufferGeometry) => { const flat = g.index ? g.toNonIndexed() : g; if (flat !== g) g.dispose(); flat.deleteAttribute('uv'); flat.deleteAttribute('normal'); return flat; };
  /** A flat piece of a ring, facing up. */
  const sector = (list: THREE.BufferGeometry[], inner: number, outer: number, from: number, to: number, y: number) => {
    const points: THREE.Vector3[] = [], steps = Math.max(1, Math.ceil(Math.abs(to - from) / 6));
    for (let k = 0; k < steps; k++) { const a = from + (to - from) * k / steps, b = from + (to - from) * (k + 1) / steps; points.push(v(inner, a, y), v(outer, b, y), v(outer, a, y), v(inner, a, y), v(inner, b, y), v(outer, b, y)); }
    mesh(list, points);
  };
  /** A curved wall, a piece of a drum. */
  const band = (list: THREE.BufferGeometry[], radius: number, from: number, to: number, y0: number, y1: number) => {
    const points: THREE.Vector3[] = [], steps = Math.max(1, Math.ceil(Math.abs(to - from) / 6));
    for (let k = 0; k < steps; k++) { const a = from + (to - from) * k / steps, b = from + (to - from) * (k + 1) / steps; points.push(v(radius, a, y0), v(radius, b, y0), v(radius, b, y1), v(radius, a, y0), v(radius, b, y1), v(radius, a, y1)); }
    mesh(list, points);
  };

  // The fingers: thick and as wide as their slot at the foot, so the ring is closed, then leaning out and narrowing
  // to a glazed tip. A finger over a door starts at the door's head.
  const split = m.gallery.y + 1.6;
  for (let i = 0; i < 10; i++) {
    const mid = fingerAngle(i), top = fingerHeight(i), foot = m.doors.includes(i) ? m.clear : 0;
    const heights = [...new Set([foot, m.clear, split, ...[.35, .5, .65, .8, .92, 1].map(t => top * t)])].filter(y => y >= foot).sort((a, b) => a - b);
    const rows = heights.map(y => {
      const t = y / top, rise = Math.max(0, (y - split) / (top - split));
      const outer = m.body + LEAN * t * t, inner = m.hall + (outer - 2.2 - m.hall) * rise * rise * (3 - 2 * rise), half = m.slot / 2 * (1 - .58 * rise) + (y <= split ? .15 : 0);
      return [v(inner, mid - half, y), v(inner, mid + half, y), v(outer, mid + half, y), v(outer, mid - half, y)];
    });
    const points: THREE.Vector3[] = [], face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => points.push(a, b, c, a, c, d);
    for (let r = 0; r + 1 < rows.length; r++) for (let k = 0; k < 4; k++) face(rows[r][k], rows[r][(k + 1) % 4], rows[r + 1][(k + 1) % 4], rows[r + 1][k]);
    if (foot) face(rows[0][0], rows[0][1], rows[0][2], rows[0][3]);
    mesh(parts.shell, points);
    const tip = rows[rows.length - 1].map(p => p.clone().setY(p.y + .04));
    mesh(parts.glass, [tip[0], tip[1], tip[2], tip[0], tip[2], tip[3]]);
    // The door: its two cheeks, a dark frame round the opening outside, and a deck across the moat.
    if (foot) {
      for (const side of [-1, 1]) mesh(parts.shell, [[m.hall, 0], [m.body, 0], [m.body, foot], [m.hall, 0], [m.body, foot], [m.hall, foot]].map(([r, y]) => v(r, mid + side * jamb(r), y)));
      const deck = [[m.hall - .6, -1], [m.pond + 2.2, -1], [m.pond + 2.2, 1], [m.hall - .6, 1]].map(([r, side]) => v(r, mid + side * jamb(r, m.doorWidth / 2 + .1), .07));
      mesh(parts.stone, [deck[0], deck[2], deck[1], deck[0], deck[3], deck[2]]);
      const out = m.body + LEAN * (foot / top) ** 2 + .06, a = jamb(out), b = jamb(out, m.doorWidth / 2 + .35);
      for (const side of [-1, 1]) mesh(parts.glass, [v(out, mid + side * a, 0), v(out, mid + side * b, 0), v(out, mid + side * b, foot + .35), v(out, mid + side * a, 0), v(out, mid + side * b, foot + .35), v(out, mid + side * a, foot + .35)]);
      mesh(parts.glass, [v(out, mid - a, foot), v(out, mid + a, foot), v(out, mid + a, foot + .35), v(out, mid - a, foot), v(out, mid + a, foot + .35), v(out, mid - a, foot + .35)]);
    }
  }
  // Behind the fingers a glazed drum shows in the gaps between them, under a roof that is a bowl.
  band(parts.glass, m.hall + .6, 0, 360, split, m.roof);
  parts.shell.push(plain(new THREE.CylinderGeometry(m.hall + .7, m.rainHole, 3, 36, 1, true).translate(m.x, m.roof - 1.5, m.z)));
  // The hall: its floor, the pool and the rain falling into it.
  sector(parts.stone, 0, m.hall + .3, 0, 360, .06);
  band(parts.stone, m.pool, 0, 360, 0, .7); band(parts.stone, m.pool - .35, 0, 360, .5, .7); sector(parts.stone, m.pool - .35, m.pool, 0, 360, .7);
  sector(parts.water, 0, m.pool - .35, 0, 360, .55);
  parts.rain.push(plain(new THREE.CylinderGeometry(m.rainHole * .45, m.rainHole * .5, m.roof - 3.5, 12, 1, true).translate(m.x, (m.roof - 3 + .5) / 2, m.z)));
  // The gallery's deck, carried to the wall, with its edge and underside.
  const g = m.gallery;
  sector(parts.stone, g.inner - .38, m.hall + .2, g.from, g.to, g.y + .012); sector(parts.stone, g.inner - .38, m.hall + .2, g.to, g.from, g.y - .3);
  band(parts.stone, g.inner - .38, g.from, g.to, g.y - .3, g.y + .012);
  for (const end of [g.from, g.to]) mesh(parts.stone, [v(g.inner - .38, end, g.y - .3), v(m.hall + .2, end, g.y - .3), v(m.hall + .2, end, g.y), v(g.inner - .38, end, g.y - .3), v(m.hall + .2, end, g.y), v(g.inner - .38, end, g.y)]);
  // The moat: a bed, the water, and a stone kerb round it. All three stop at each door's bridge.
  for (let n = 0; n < m.doors.length; n++) {
    const from = fingerAngle(m.doors[n]) + jamb(m.pond, m.doorWidth / 2 + .1), to = fingerAngle(m.doors[(n + 1) % m.doors.length]) - jamb(m.pond, m.doorWidth / 2 + .1) + (n + 1 === m.doors.length ? 360 : 0);
    sector(parts.bed, m.body - 1, m.pond, from, to, .03); sector(parts.water, m.body - 1, m.pond, from, to, .114);
    band(parts.stone, m.pond, from, to, 0, .32); band(parts.stone, m.pond + .4, from, to, 0, .32); sector(parts.stone, m.pond, m.pond + .4, from, to, .32);
  }

  // A paved path from the east door across the lawn to the Flyer forecourt.
  for (let k = 0; k + 1 < MUSEUM_EAST_PATH.length; k++) {
    const a = MUSEUM_EAST_PATH[k], b = MUSEUM_EAST_PATH[k + 1], length = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / length * 2, nz = (b.x - a.x) / length * 2, ux = (b.x - a.x) / length * .9, uz = (b.z - a.z) / length * .9;
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([end, side]) => new THREE.Vector3((end < 0 ? a.x - ux : b.x + ux) + nx * side, .045, (end < 0 ? a.z - uz : b.z + uz) + nz * side));
    mesh(parts.stone, [c[0], c[2], c[1], c[0], c[3], c[2]]);
  }

  const group = new THREE.Group(); group.name = 'ArtScience Museum';
  const materials: Record<keyof typeof parts, THREE.Material> = {
    shell: new THREE.MeshStandardMaterial({ color: '#efefeb', roughness: .55, side: THREE.DoubleSide, flatShading: true }),
    glass: new THREE.MeshStandardMaterial({ color: '#4a6a78', roughness: .22, metalness: .3, side: THREE.DoubleSide }),
    stone: new THREE.MeshStandardMaterial({ color: STONE, roughness: .9, side: THREE.DoubleSide }),
    bed: new THREE.MeshStandardMaterial({ color: '#3d4b43', roughness: 1 }),
    // The district's own water shader when it is given one.
    water: options.water ?? new THREE.MeshStandardMaterial({ color: '#4d8a96', roughness: .12, metalness: .1, transparent: true, opacity: .82 }),
    rain: new THREE.MeshStandardMaterial({ color: '#cfe6ea', roughness: .1, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }),
  };
  for (const key of Object.keys(parts) as (keyof typeof parts)[]) {
    const geometry = mergeGeometries(parts[key].map(plain))!; parts[key].forEach(g => g.dispose()); geometry.computeVertexNormals();
    const part = new THREE.Mesh(geometry, materials[key]); part.name = key === 'water' ? 'marina-pond-water' : `Museum ${key}`;
    part.castShadow = key === 'shell' || key === 'stone'; part.receiveShadow = key !== 'rain';
    if (key === 'water') { part.userData.fpsWater = true; part.userData.rainContact = 'water'; part.renderOrder = 1; }
    if (key === 'rain') part.renderOrder = 2;
    group.add(part);
  }
  return { group };
}
