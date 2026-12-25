import * as THREE from 'three';
import { accelerateTerrainRaycast } from './terrain-raycast';
import { inLagoon, insideMarina, insideOutline, insideSentosaSea, ringDistance, seaDistance, SENTOSA_BATTERY, SENTOSA_FORT_FOOT, SENTOSA_HILL_PADS, SENTOSA_IMBIAH_FOOT, SENTOSA_STATION_BRIDGE, SENTOSA_ISLETS, SENTOSA_LOOKOUT, SENTOSA_PONTOONS, SENTOSA_PONTOON_LEVEL, SENTOSA_TUNNEL } from './sentosa-layout';

/**
 * Sentosa's ground off the level shore: Imbiah's hill in the middle of the island, Fort Siloso's at the north-west end
 * with a tunnel through it, and the south coast's sand, which rises from the grass, falls to the water's edge and goes
 * on under it. Every height is authored: the hills are about half their real height and nothing was surveyed. One
 * sampled grid for each serves the drawn mesh and the height the game walks on, so the two cannot drift apart.
 */
const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
type Hill = { foot: typeof SENTOSA_IMBIAH_FOOT; top: typeof SENTOSA_LOOKOUT };
const IMBIAH: Hill = { foot: SENTOSA_IMBIAH_FOOT, top: SENTOSA_LOOKOUT }, FORT: Hill = { foot: SENTOSA_FORT_FOOT, top: SENTOSA_BATTERY };

/** A hill before its level places are cut: nothing within two metres of its foot, then up to the clearing on its top. */
function slope({ foot, top }: Hill, x: number, z: number) {
  if (!insideOutline(foot, x, z)) return 0;
  const edge = Math.max(0, ringDistance(foot, x, z) - 2), away = Math.max(0, Math.hypot(x - top.x, z - top.z) - top.clearing);
  if (edge <= 0) return 0;
  const h = top.height * Math.pow(edge / (edge + away * .92), 1.1);
  // The ground is not a cone: low swells and gullies across it, dying out at the foot and at the top.
  return Math.max(0, h + (Math.sin(x * .1 + 2.1) * Math.cos(z * .085 + .7) + .5 * Math.sin(x * .21 - z * .17)) * 1.1 * smooth(h / 8) * (1 - smooth((h - top.height + 6) / 4)));
}
/** The height each level place is cut at. */
export const SENTOSA_PAD_LEVELS = SENTOSA_HILL_PADS.map(pad => ({ ...pad, y: Math.round(slope(pad.hill === 'fort' ? FORT : IMBIAH, pad.x, pad.z) * 10) / 10 }));
export const padLevel = (id: string) => SENTOSA_PAD_LEVELS.find(p => p.id === id)!.y;
function levelled(which: 'imbiah' | 'fort', x: number, z: number) {
  let h = slope(which === 'fort' ? FORT : IMBIAH, x, z);
  if (h <= 0) return 0;
  for (const pad of SENTOSA_PAD_LEVELS) if (pad.hill === which) { const d = Math.hypot(x - pad.x, z - pad.z), run = which === 'fort' ? 9 : 19; if (d < pad.r + run) h += (pad.y - h) * (1 - smooth((d - pad.r) / run)); }
  // Imbiah station's footbridge comes to the hill in a shallow cutting, level with its deck.
  if (which === 'imbiah') {
    const B = SENTOSA_STATION_BRIDGE, d = Math.hypot(Math.max(0, B.hillX - 5 - x, x - 6), Math.max(0, Math.abs(z - B.z) - 4)), floor = 9 - Math.max(0, x - B.hillX) * .35;
    if (d < 7 && h > floor) h += (floor - h) * (1 - smooth(d / 7));
  }
  return h;
}
/** The fort's hill with the tunnel's cutting in it: level where the hill stands higher than its floor. */
function fort(x: number, z: number) {
  const h = levelled('fort', x, z), T = SENTOSA_TUNNEL;
  return Math.abs(z - T.z) <= T.half + .01 ? Math.min(h, T.level) : h;
}
/** The hill's own height over the tunnel, which its roof and walls are built up to. */
export const fortSurface = (x: number, z: number) => levelled('fort', x, z);

/** The authored beach in gameplay metres, not surveyed bathymetry: `surface` is the sea's level and `wade` how far out
 * from the water's edge a person can walk before it is too deep. */
export const SENTOSA_BEACH = { minX: -300, maxX: 300, minZ: 120, maxZ: 350, surface: .14, wade: 12.3 };
/** The two lanes the landing craft come in by, one to the middle of Siloso's bay and one to Tanjong's: deep water right
 * up to the edge of the sand (naval-landing-sites.ts). */
export const SENTOSA_LANES: readonly { x: number; shore: number }[] = [{ x: -178, shore: 0 }, { x: 126, shore: 0 }].map(lane => {
  let z = 120; while (!insideSentosaSea(lane.x, z)) z += .1;
  return { x: lane.x, shore: Math.round(z * 10) / 10 };
});
const DEEP = [[0, .14], [1.3, -.06], [3.3, -.14], [7.3, -.32], [11.3, -.48], [13.3, -.54], [17.3, -.85], [23.3, -1.6], [33, -3.2], [63, -4], [400, -4]] as const;
/** How wide the sand is: narrow round the headland where Ocean Drive ends. */
const sandWidth = (x: number) => x > 236 ? 5 : 22 - 15 * smooth((x - 136) / 14);
function sand(x: number, z: number) {
  if (insideMarina(x, z, 8) && x > 188 && z < 205) return insideSentosaSea(x, z) ? -2.6 : 0;
  const d = seaDistance(x, z);
  if (d <= 0) {
    const islet = SENTOSA_ISLETS.find(i => Math.hypot((x - i.x) / i.rx, (z - i.z) / i.rz) < 1.06);
    if (islet) return .14 + (islet.rise + .19) * smooth(-d / (islet.rz * .33));
    const w = sandWidth(x);
    // From the grass up to the dry sand, level for most of its width, then down to the water's edge.
    return d <= -w ? 0 : d < -w * .75 ? .33 * (d + w) / (w * .25) : d < -1.7 ? .33 : .14 + .19 * -d / 1.7;
  }
  let y: number = DEEP[DEEP.length - 1][1];
  for (let i = 1; i < DEEP.length; i++) if (d <= DEEP[i][0]) { const [a, ya] = DEEP[i - 1], [b, yb] = DEEP[i]; y = ya + (yb - ya) * (d - a) / (b - a); break; }
  if (inLagoon(x, z)) y = Math.max(y, -.46);
  for (const lane of SENTOSA_LANES) {
    const across = 1 - smooth((Math.abs(x - lane.x) - 5 - (z - lane.shore) * .25) / 22), out = smooth((z - lane.shore + 1) / 6);
    y += (Math.min(y, -2.6) - y) * across * out;
  }
  return y;
}
/** Whether the sea is too deep to stand in at a point: past wading depth, in a landing craft's lane, or in the marina. */
export function tooDeep(x: number, z: number) {
  if (!insideSentosaSea(x, z)) return false;
  if (insideMarina(x, z)) return !SENTOSA_PONTOONS.some(p => x > p.minX && x < p.maxX && z > p.minZ && z < p.maxZ);
  return seaDistance(x, z) > SENTOSA_BEACH.wade && !inLagoon(x, z) || SENTOSA_LANES.some(l => Math.abs(x - l.x) < 14 && z > l.shore - 1);
}

interface Grid { xs: readonly number[]; zs: readonly number[]; authored: (x: number, z: number) => number; heights?: Float32Array }
const steps = (from: number, to: number, step: number, extra: readonly number[] = []) => [...new Set([...Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step), ...extra])].sort((a, b) => a - b);
const HILL: Grid = { xs: steps(-134, 30, 2), zs: steps(-104, 98, 2), authored: (x, z) => levelled('imbiah', x, z) };
// The tunnel's cutting has upright sides: a row of samples just inside each wall and one just outside it.
const T = SENTOSA_TUNNEL, FORT_GRID: Grid = { xs: steps(-250, -154, 1.5), zs: steps(-190, -52, 1.5, [T.z - T.half - .4, T.z - T.half, T.z + T.half, T.z + T.half + .4]), authored: fort };
const M = [195.7, 196.3, 240.7, 241.3], BEACH: Grid = { xs: steps(-300, 300, 4, M), zs: [...steps(120, 216, 2, [87.7, 88.3].map(z => z + 40)), 219, 223, 229, 237, 250, 270, 350], authored: sand };
const QUAY: Grid = { xs: steps(192, 244, 4, M), zs: [84, 87.7, 88.3, 92, 104, 120], authored: sand };
function heights(g: Grid) {
  if (g.heights) return g.heights;
  g.heights = new Float32Array(g.xs.length * g.zs.length);
  g.zs.forEach((z, j) => g.xs.forEach((x, i) => { g.heights![j * g.xs.length + i] = Math.round(g.authored(x, z) * 1000) / 1000; }));
  return g.heights;
}
function cell(line: readonly number[], v: number) { let lo = 0, hi = line.length - 1; while (hi - lo > 1) { const mid = lo + hi >> 1; if (line[mid] <= v) lo = mid; else hi = mid; } return lo; }
/** The height on a grid: the same diagonal split and samples as the drawn ground. */
function sample(g: Grid, x: number, z: number) {
  if (x <= g.xs[0] || z <= g.zs[0] || x >= g.xs[g.xs.length - 1] || z >= g.zs[g.zs.length - 1]) return 0;
  const h = heights(g), n = g.xs.length, i = cell(g.xs, x), j = cell(g.zs, z), u = (x - g.xs[i]) / (g.xs[i + 1] - g.xs[i]), v = (z - g.zs[j]) / (g.zs[j + 1] - g.zs[j]);
  const a = h[j * n + i], b = h[j * n + i + 1], c = h[(j + 1) * n + i], d = h[(j + 1) * n + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** The sand's height, dry or under water, and nothing inland of it. */
export const sentosaBeachHeight = (x: number, z: number) => z > 120 ? sample(BEACH, x, z) : z > 84 && x > 192 ? sample(QUAY, x, z) : 0;
/** The ground's height over the shore's level: the two hills, the sand, the marina's pontoons, and nothing elsewhere. */
export function sentosaGroundHeight(x: number, z: number) {
  if (z > 84 && x > 200 && x < 236 && SENTOSA_PONTOONS.some(p => x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ)) return SENTOSA_PONTOON_LEVEL;
  return x < -154 && z < -52 ? sample(FORT_GRID, x, z) : z < 98 && x < 30 && x > -134 ? sample(HILL, x, z) : sentosaBeachHeight(x, z);
}

/** Where the sea is too deep to walk: rows of rectangles two metres deep over the district's own ground. */
export function* sentosaSeaSteps() {
  const rows: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
  let open: typeof rows = [];
  for (let z = 88; z < 214; z += 2) {
    yield 'sea';
    const runs: typeof rows = [];
    for (let x = -254; x < 254; x++) if ([z + .5, z + 1.5].some(q => tooDeep(x + .5, q))) { const last = runs[runs.length - 1]; if (last && last.maxX === x) last.maxX = x + 1; else runs.push({ minX: x, maxX: x + 1, minZ: z, maxZ: z + 2 }); }
    // A run as wide as the one before it is the same rectangle carried on.
    const next: typeof rows = [];
    for (const run of runs) { const same = open.find(o => o.minX === run.minX && o.maxX === run.maxX && o.maxZ === run.minZ); if (same) { same.maxZ = run.maxZ; next.push(same); } else { rows.push(run); next.push(run); } }
    open = next;
  }
  return rows;
}

/** The hills and the sand as meshes, painted vertex by vertex: leaf litter on the hills, darker towards their tops, and
 * sand that darkens at the water's edge. A vertex at the shore's level lies a little under the island's own ground,
 * which covers the join. */
export function buildSentosaGround() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96 });
  const litter = new THREE.Color('#74864f'), deep = new THREE.Color('#5c7145'), rock = new THREE.Color('#a39c8d'), grass = new THREE.Color('#89a76a');
  const dry = new THREE.Color('#e6d2a4'), wet = new THREE.Color('#b9aa83'), submerged = new THREE.Color('#ded1ab'), silt = new THREE.Color('#8e9180');
  const undo: (() => void)[] = [], geometries: THREE.BufferGeometry[] = [];
  const mesh = (g: Grid, name: string, tone: (x: number, z: number, y: number, steep: number, color: THREE.Color) => void) => {
    const h = heights(g), n = g.xs.length, positions: number[] = [], colors: number[] = [], indices: number[] = [], color = new THREE.Color();
    g.zs.forEach((z, j) => g.xs.forEach((x, i) => {
      const y = h[j * n + i], east = h[j * n + Math.min(n - 1, i + 1)], south = h[Math.min(g.zs.length - 1, j + 1) * n + i];
      tone(x, z, y, Math.hypot(east - y, south - y) / 2, color);
      positions.push(x, y === 0 ? -.06 : y, z); colors.push(color.r, color.g, color.b);
      if (i < n - 1 && j < g.zs.length - 1) { const k = j * n + i; if (h[k] || h[k + 1] || h[k + n] || h[k + n + 1]) indices.push(k, k + n, k + 1, k + n + 1, k + 1, k + n); }
    }));
    const geometry = new THREE.BufferGeometry(); geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geometry.computeVertexNormals();
    const ground = new THREE.Mesh(geometry, material); ground.name = name; ground.receiveShadow = true; ground.userData.groundSurface = ground.userData.terrain = true;
    undo.push(accelerateTerrainRaycast(ground, n, g.zs.length)); geometries.push(geometry);
    return ground;
  };
  const wood = (height: number) => (x: number, z: number, y: number, steep: number, color: THREE.Color) => {
    color.copy(litter).lerp(deep, Math.min(1, y / height) * .7 + (Math.sin(x * 1.7 + z * 2.3) * .5 + .5) * .2).lerp(rock, smooth((steep - 1.1) / .5)); if (y <= 0) color.copy(grass);
  };
  const shore = (x: number, z: number, y: number, _steep: number, color: THREE.Color) => {
    if (y >= .25) color.copy(dry); else if (y > 0) color.copy(y > .14 || seaDistance(x, z) < -3 ? dry : wet); else color.copy(wet).lerp(submerged, smooth((.14 - y) / .55)).lerp(silt, smooth((-1 - y) / 2));
    color.multiplyScalar(.96 + .04 * Math.sin(x * .37 + z * .6) * Math.sin(z * 1.2));
  };
  const beach = mesh(BEACH, 'sentosa-sandy-shelf', shore), quay = mesh(QUAY, 'sentosa-marina-bed', shore);
  beach.userData.terrainCover = quay.userData.terrainCover = 'sand';
  // Pale sand shows the light on it more than a pond's floor does.
  beach.userData.waterBed = quay.userData.waterBed = SENTOSA_BEACH.surface; beach.userData.waterBedLight = quay.userData.waterBedLight = .75;
  return { hills: [mesh(HILL, 'Imbiah hill', wood(SENTOSA_LOOKOUT.height)), mesh(FORT_GRID, 'Fort Siloso hill', wood(SENTOSA_BATTERY.height))], beach, quay,
    dispose() { undo.forEach(u => u()); geometries.forEach(g => g.dispose()); material.dispose(); } };
}
