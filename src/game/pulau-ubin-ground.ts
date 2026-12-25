import * as THREE from 'three';
import { accelerateTerrainRaycast } from './terrain-raycast';
import { accelerateMeshRaycast } from './mesh-raycast';
import {
  PEKAN_QUARRY, PEKAN_QUARRY_WATER, PUAKA_TOP, UBIN_BUILDINGS, UBIN_EXTENT, UBIN_HOUSES, UBIN_LANDINGS, UBIN_LANES, UBIN_PONDS, UBIN_QUARRY, UBIN_QUARRY_WATER, UBIN_RANGE, UBIN_SHELTERS,
  inland, inLot, insideRing, lanesNear, lineDistance, type Lot,
} from './pulau-ubin-layout';

/**
 * Pulau Ubin's ground: level by the shore and in the village, rolling inland, with Puaka Hill over the big quarry's
 * eastern face, the two quarries cut down into it, lanes worn below the ground beside them and the ponds banked up.
 * Every height is authored. One sampled grid serves the drawn mesh and the height the game walks on, so the two
 * cannot drift apart; it carries on under the sea as its bed.
 */
/** The water's level everywhere: the sea, the creek, the ponds and the quarries. The shore stands half a metre over it. */
export const UBIN_WATER = -.5, SEA_FLOOR = -2.1;
const BED = SEA_FLOOR;
const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
interface Mound { x: number; z: number; rx: number; rz: number; h: number }
const MOUNDS: readonly Mound[] = [
  { x: -112, z: -26, rx: 84, rz: 46, h: 5.4 }, { x: -120, z: -122, rx: 76, rz: 34, h: 4.6 }, { x: -184, z: -68, rx: 25, rz: 34, h: 7.4 }, { x: -186, z: 34, rx: 30, rz: 30, h: 4.4 }, { x: -230, z: 8, rx: 20, rz: 40, h: 3 },
  { x: -74, z: 16, rx: 44, rz: 26, h: 4.6 }, { x: 8, z: 34, rx: 62, rz: 54, h: 2.6 }, { x: 80, z: -96, rx: 46, rz: 36, h: 7 }, { x: 156, z: -88, rx: 36, rz: 34, h: 8.6 }, { x: 178, z: -8, rx: 34, rz: 42, h: 6 }, { x: 150, z: 6, rx: 26, rz: 30, h: 4 },
  { x: 100, z: 60, rx: 26, rz: 20, h: 2.4 }, { x: 24, z: -72, rx: 26, rz: 34, h: 3.4 }, { x: 150, z: -138, rx: 26, rz: 16, h: 3.4 }, { x: 70, z: -144, rx: 26, rz: 16, h: 2.4 }, { x: -96, z: -158, rx: 28, rz: 16, h: 3.6 }, { x: -190, z: -130, rx: 26, rz: 18, h: 3.2 }, { x: -160, z: 40, rx: 18, rz: 22, h: 2 },
];
/** A quarry's face falls away behind the cut blocks that stand along its outline, so that they hide the slope of it. */
const PIT_BACK = 2.2, PIT_FACE = 1.8;

/** The ground before a lane is worn in it or a floor levelled on it. */
function natural(x: number, z: number) {
  const d = inland(x, z), up = smooth((d - 5) / 20);
  if (up <= 0) return 0;
  // The village, the arrival square and the stage's court lie on made ground, level with the jetty.
  const village = 1 - smooth(Math.max((82 - z) / 16, (x - 78) / 18, (-104 - x) / 14, 0));
  let h = (1.1 + 1.25 * Math.sin(x * .071 + 1.3 * Math.sin(z * .043)) * Math.sin(z * .083 + .9 * Math.sin(x * .037)) + .55 * Math.sin(x * .17 + z * .11) * Math.sin(z * .19 - x * .07)) * up * (1 - village);
  for (const m of MOUNDS) h += m.h * smooth(1.08 - Math.hypot((x - m.x) / m.rx, (z - m.z) / m.rz)) * up * (1 - village);
  // Puaka Hill: steep at its foot, broad and bare over its top, and still high where the quarry was cut into it.
  const west = x < PUAKA_TOP.x ? .72 : 1, r = Math.hypot((x - PUAKA_TOP.x) * west, z - PUAKA_TOP.z);
  h = Math.max(h, PUAKA_TOP.y * (1 - smooth((r - 7) / 55)) * up);
  const range = Math.max(0, Math.abs(x - UBIN_RANGE.x) - UBIN_RANGE.halfX + 4, z - 28, UBIN_RANGE.far + 4 - z);
  return Math.max(0, h * smooth(range / 12) * (d > 0 ? 1 : 0));
}
/** How far down a quarry's face a point is: 0 at the rim, 1 on its floor. */
const pit = (outline: typeof UBIN_QUARRY, x: number, z: number) => { const d = lineDistance(outline, x, z, true); return insideRing(outline, x, z) ? 1 : d < PIT_BACK ? smooth((PIT_BACK - d) / PIT_FACE) : 0; };

/** Each lane's own height every few metres: the ground's, evened out along it, and worn down where it is sunk. */
const PROFILES = new Map(UBIN_LANES.map(lane => {
  const points = lane.points, own = points.map(([x, z]) => natural(x, z)), at = [0]; for (let i = 1; i < points.length; i++) at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = at.at(-1)!;
  let heights = own.map((_, i) => { let sum = 0, weight = 0; own.forEach((h, j) => { const w = Math.max(0, 1 - Math.abs(at[j] - at[i]) / (lane.kind === 'trail' ? 24 : 18)); sum += h * w; weight += w; }); return sum / weight; });
  if (lane.sunk) heights = heights.map((h, i) => Math.max(0, h - lane.sunk! * smooth(Math.min(at[i], total - at[i]) / 16)));
  if (lane.levels) {
    const step = (points.length - 1) / (lane.control.length - 1), level = lane.levels.map((v, i) => v ?? own[Math.round(i * step)]);
    heights = heights.map((_, i) => { const n = Math.min(level.length - 2, Math.floor(i / step)), t = i / step - n; return level[n] + (level[n + 1] - level[n]) * t; });
  }
  return [lane, heights] as const;
}));
/** Level floors: under every building, where a place meets, and where a stage of a match needs one. `y` is the ground's own where it is not given. */
export interface Pad extends Lot { y?: number; ease?: number }
const PADS: readonly Pad[] = [
  // The old plantation's field, levelled at the island's lowest ground.
  { x: UBIN_RANGE.x, z: -3, w: 48, d: 66, y: 0, ease: 14 },
  ...Object.entries(UBIN_BUILDINGS).map(([id, b]) => ({ ...b, w: b.w + 5, d: b.d + 6, ...(id === 'engineHouse' ? { w: b.w + 3, d: b.d + 1, y: 0, ease: 2 } : {}) })), ...UBIN_HOUSES.map(h => ({ ...h, w: h.w + 5, d: h.d + (h.raised ? 11 : 8), ...(h.id === 'fruit-house' || h.id === 'stump-house' ? { y: 2.9 } : {}) })), ...UBIN_SHELTERS.map(s => ({ ...s, w: s.w + 2, d: s.d + 2 })),
  { x: PUAKA_TOP.x, z: PUAKA_TOP.z, w: 17, d: 13, y: PUAKA_TOP.y },
  { x: -104.6, z: -33.4, w: 6, d: 5, ease: 3 }, { x: -165.6, z: -66.4, w: 7.5, d: 7, ease: 3 },
  ...UBIN_LANDINGS.map(l => ({ ...l, y: 0, ease: 6 })),
  // Level yards where a match has a ring.
  { x: 0, z: 50.5, w: 19, d: 11, y: 1.4, ease: 3 }, { x: 8, z: 18.25, w: 18, d: 11.5, y: 3.8, ease: 2.5 }, { x: 16, z: -18.5, w: 18, d: 14 },
  { x: -122, z: -23, w: 18, d: 12 }, { x: -124, z: 10, w: 18, d: 12 }, { x: 178, z: 41, w: 19, d: 15 }, { x: 167, z: 9.5, w: 18, d: 14, y: 5.6 },
];
const PAD_LEVELS = PADS.map(p => p.y ?? Math.round(natural(p.x, p.z) * 10) / 10);
export const ubinPadLevel = (x: number, z: number) => { const i = PADS.findIndex(p => inLot(p, x, z)); return i < 0 ? undefined : PAD_LEVELS[i]; };

function authored(x: number, z: number) {
  const d = inland(x, z);
  if (d <= 0) return BED * smooth(-d / 11) - .8 * Math.min(1, -d / 1.6) * (1 - smooth(-d / 11));
  let h = natural(x, z);
  const big = pit(UBIN_QUARRY, x, z), small = pit(PEKAN_QUARRY, x, z); h *= 1 - Math.max(big, small);
  // The ponds' banks: three quarters of a metre of earth thrown up round each.
  for (const pond of UBIN_PONDS) { const p = insideRing(pond, x, z) ? 0 : lineDistance(pond, x, z, true); if (p < 7) h = Math.max(h, .8 * smooth(Math.min(p - .6, 6.4 - p) / 2)); }
  let sum = 0, weight = 0, most = 0; const seen = new Map<string, { distance: number; at: number; lane: (typeof UBIN_LANES)[number] }>();
  for (const near of lanesNear(x, z)) { const known = seen.get(near.lane.id); if (!known || near.distance < known.distance) seen.set(near.lane.id, near); }
  for (const near of seen.values()) {
    const w = 1 - smooth((near.distance - near.lane.width / 2 - .9) / 4.6); if (w <= 0) continue;
    const line = PROFILES.get(near.lane)!, i = Math.min(line.length - 2, Math.floor(near.at)), own = line[i] + (line[i + 1] - line[i]) * (near.at - i), share = w * w * w;
    sum += own * share; weight += share; most = Math.max(most, w);
  }
  if (weight) h += (sum / weight - h) * most;
  PADS.forEach((pad, i) => { const c = Math.cos(pad.yaw ?? 0), s = Math.sin(pad.yaw ?? 0), dx = x - pad.x, dz = z - pad.z, off = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - pad.w / 2), Math.max(0, Math.abs(dx * s + dz * c) - pad.d / 2)), ease = pad.ease ?? 5; if (off < ease) h += (PAD_LEVELS[i] - h) * (1 - smooth(off / ease)); });
  // Nothing by the shore stands above the reach of the water's edge, so that the bank is one line.
  return Math.max(0, h) * smooth(d / 5);
}
/** How far the beds of the quarries and the ponds lie under the ground they are cut in. */
function basin(x: number, z: number) {
  for (const [outline, depth, run] of [[UBIN_QUARRY_WATER, 2.4, 4], [PEKAN_QUARRY_WATER, 2.2, 4], ...UBIN_PONDS.map(p => [p, 1.2, 3] as const)] as const) if (insideRing(outline, x, z)) { const d = lineDistance(outline, x, z, true); return .2 * Math.min(1, d / .5) + (depth - .2) * smooth(d / run); }
  return 0;
}

const STEP = 2.5, COLUMNS = Math.round((UBIN_EXTENT.maxX - UBIN_EXTENT.minX) / STEP) + 1, ROWS = Math.round((UBIN_EXTENT.maxZ - UBIN_EXTENT.minZ) / STEP) + 1, heights = new Float32Array(COLUMNS * ROWS);
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLUMNS; i++) { const x = UBIN_EXTENT.minX + i * STEP, z = UBIN_EXTENT.minZ + j * STEP; heights[j * COLUMNS + i] = authored(x, z) - basin(x, z); }

/** Height of the drawn ground, read off the same triangles the mesh draws, down to the bed under the water. */
export function ubinBedHeight(x: number, z: number) {
  const u = (x - UBIN_EXTENT.minX) / STEP, v = (z - UBIN_EXTENT.minZ) / STEP;
  if (!(u >= 0 && v >= 0 && u < COLUMNS - 1 && v < ROWS - 1)) return 0;
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, n = j * COLUMNS + i, a = heights[n], b = heights[n + 1], c = heights[n + COLUMNS], d = heights[n + COLUMNS + 1];
  return fu + fv <= 1 ? a + (b - a) * fu + (c - a) * fv : d + (c - d) * (1 - fu) + (b - d) * (1 - fv);
}
/** The same, but under water it is the shore's level, which is the decks' too. */
export const ubinGroundHeight = (x: number, z: number) => Math.max(0, ubinBedHeight(x, z));
/** How steep the drawn ground is, as rise over run. */
export const ubinSlope = (x: number, z: number) => Math.hypot(ubinGroundHeight(x + 1.2, z) - ubinGroundHeight(x - 1.2, z), ubinGroundHeight(x, z + 1.2) - ubinGroundHeight(x, z - 1.2)) / 2.4;

/** A ribbon laid on the ground: a lane, its worn edge, or (with `square`) a floor exactly `width` deep. Later ribbons lie over earlier ones. */
export interface UbinRibbon { points: readonly (readonly [number, number])[]; width: number; color: string; square?: boolean; lift?: number; /** Metres the edge wanders in and out. */ ragged?: number; /** Two worn wheel tracks with weeds between them. */ ruts?: boolean; /** Where another ribbon covers this one, so that none of it is drawn there to show through. */ covered?: (x: number, z: number) => boolean }

/** The ground and everything laid on it. `shade` says how deep in the trees a point is, from 0 to 1. */
export function buildUbinGround(ribbons: readonly UbinRibbon[], shade: (x: number, z: number) => number) {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const C = Object.fromEntries(Object.entries({ grass: '#83994f', dry: '#a0a261', litter: '#6d6242', fern: '#5b6f3c', sand: '#cdbd92', wet: '#9b8f6c', silt: '#5d6250', rock: '#a09c90', dark: '#7f7c73', stain: '#8a7f6a', mud: '#6a6248' }).map(([k, v]) => [k, new THREE.Color(v)])) as Record<string, THREE.Color>;
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLUMNS; i++) {
    const x = UBIN_EXTENT.minX + i * STEP, z = UBIN_EXTENT.minZ + j * STEP, y = heights[j * COLUMNS + i], d = inland(x, z);
    const slope = Math.hypot(heights[j * COLUMNS + Math.min(COLUMNS - 1, i + 1)] - heights[j * COLUMNS + Math.max(0, i - 1)], heights[Math.min(ROWS - 1, j + 1) * COLUMNS + i] - heights[Math.max(0, j - 1) * COLUMNS + i]) / (STEP * 2);
    const mottle = .5 + .5 * Math.sin(x * .31 + 1.7 * Math.sin(z * .19)) * Math.sin(z * .27 + 1.3 * Math.sin(x * .13)), color = C.grass.clone().lerp(C.dry, mottle * .5);
    const wood = shade(x, z); color.lerp(mottle > .55 ? C.fern : C.litter, wood * .85);
    const pits = Math.max(pit(UBIN_QUARRY, x, z), pit(PEKAN_QUARRY, x, z), smooth((slope - .85) / .5), 1 - smooth((Math.hypot(x - PUAKA_TOP.x, z - PUAKA_TOP.z) - 9 - mottle * 7) / 5)); if (d > 0) color.lerp(C.rock.clone().lerp(mottle > .6 ? C.stain : C.dark, mottle * .55), pits);
    if (d > 0 && d < 9) color.lerp(C.sand, (1 - smooth((d - 2 - mottle * 3) / 4)) * (z > 60 && x > 142 || Math.abs(x + 131) < 22 && z > 20 ? 0 : .9));
    if (d > 0 && d < 12 && (z > 40 && z < 145 && x > 136 || Math.abs(x + 134) < 20 && z > 20)) color.lerp(C.mud, (1 - smooth((d - 3) / 7)) * .8);
    if (y < 0) color.lerp(C.wet, smooth(-y / .4)).lerp(C.silt, smooth((-y - .5) / 1.2));
    color.multiplyScalar(.95 + .05 * Math.sin(x * .9 + z * 1.7)); positions.push(x, y, z); colors.push(color.r, color.g, color.b);
    if (i < COLUMNS - 1 && j < ROWS - 1) { const n = j * COLUMNS + i; indices.push(n, n + COLUMNS, n + 1, n + COLUMNS + 1, n + 1, n + COLUMNS); }
  }
  const geometry = new THREE.BufferGeometry(); geometry.setIndex(indices); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97 }), mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Pulau Ubin ground'; mesh.userData.waterBed = UBIN_WATER; mesh.receiveShadow = true; mesh.userData.groundSurface = mesh.userData.terrain = true;
  const disposeRaycast = accelerateTerrainRaycast(mesh, COLUMNS, ROWS);

  // Lanes are draped a hand's width over the ground, a row of points every metre, so that they follow it and bend without a notch.
  const at: number[] = [], tint: number[] = [], faces: number[] = [], noise = (x: number, z: number) => Math.sin(x * .83 + 2.1 * Math.sin(z * .47)) * .5 + Math.sin(z * 1.31 + x * .29) * .5;
  /** How far a straight piece laid from here to its neighbours would cut into a ridge between them. */
  const ridge = (x: number, z: number, y: number) => { let rise = 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) rise = Math.max(rise, ubinGroundHeight(x + dx * .6, z + dz * .6) - (y + ubinGroundHeight(x + dx * 1.2, z + dz * 1.2)) / 2); return Math.min(.16, rise * 1.2); };
  for (const ribbon of ribbons) {
    const color = new THREE.Color(ribbon.color), lift = ribbon.lift ?? .1, across = Math.max(4, Math.ceil(ribbon.width / (ribbon.ruts ? .7 : .9))), rows: [number, number, number, number][] = [];
    ribbon.points.forEach((p, s) => {
      const a = ribbon.points[Math.max(0, s - 1)], c = ribbon.points[Math.min(ribbon.points.length - 1, s + 1)], turn = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / turn, nz = (c[0] - a[0]) / turn, last = rows.at(-1);
      if (last) for (let n = 1, steps = Math.max(1, Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]))), [x, z, lx, lz] = last; n <= steps; n++) { const t = n / steps, ux = lx + (nx - lx) * t, uz = lz + (nz - lz) * t, unit = Math.hypot(ux, uz) || 1; rows.push([x + (p[0] - x) * t, z + (p[1] - z) * t, ux / unit, uz / unit]); }
      else rows.push([p[0], p[1], nx, nz]);
    });
    if (!ribbon.square) for (const end of [0, 1]) { const [x, z, nx, nz] = end ? rows.at(-1)! : rows[0], out = end ? 1 : -1, half = ribbon.width / 2, cap = [.35, .65, .87, .98].map(t => [x + nz * out * half * t, z - nx * out * half * t, nx * Math.sqrt(1 - t * t), nz * Math.sqrt(1 - t * t)] as [number, number, number, number]); if (end) rows.push(...cap); else rows.unshift(...cap.reverse()); }
    const first = at.length / 3, under: boolean[] = [];
    rows.forEach(([x, z, nx, nz]) => { for (let k = 0; k <= across; k++) {
      const edge = k === 0 || k === across ? (ribbon.ragged ?? 0) * noise(x + (k ? 40 : 0), z) : 0, side = (k / across - .5) * (ribbon.width + edge * 2), px = x + nx * side, pz = z + nz * side, off = Math.abs(side) / (ribbon.width / 2), track = ribbon.ruts ? off > .3 && off < .62 ? 1.07 : off < .2 ? .9 : 1 : 1, light = (.95 + .09 * noise(px * .7, pz * .7) + .04 * noise(px * 2.3, pz * 1.9)) * track;
      const y = ubinGroundHeight(px, pz); at.push(px, y + ridge(px, pz, y) + lift, pz); tint.push(color.r * light, color.g * light, color.b * light * (track < 1 ? .86 : 1));
      under.push(ribbon.covered?.(px, pz) ?? false);
    } });
    for (let n = 0; n < rows.length - 1; n++) for (let k = 0; k < across; k++) { const own = n * (across + 1) + k, v = first + own; if (!(under[own] && under[own + 1] && under[own + across + 1] && under[own + across + 2])) faces.push(v, v + 1, v + across + 1, v + 1, v + across + 2, v + across + 1); }
  }
  const laid = new THREE.BufferGeometry(); laid.setIndex(faces); laid.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); laid.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); laid.computeVertexNormals();
  const laidMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), paths = new THREE.Mesh(laid, laidMaterial);
  paths.name = 'Pulau Ubin lanes'; paths.receiveShadow = true; paths.userData.groundSurface = paths.userData.groundPaving = true;
  const disposePaths = accelerateMeshRaycast(paths);
  return { mesh, paths, dispose() { disposeRaycast(); disposePaths(); geometry.dispose(); material.dispose(); laid.dispose(); laidMaterial.dispose(); } };
}
