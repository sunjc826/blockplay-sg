// Where can a body walk through something the district draws?
//
// Builds each district as the game does, lays a grid over it, and for every pair of
// neighbouring cells the collision world lets a standing body occupy, casts rays between
// them through the rendered scene at body heights. A hit means a drawn surface stands
// across a straight line a player can walk: a wall with no collider, or one whose
// collider is smaller than (or offset from) what is drawn.
//
// It reports candidates, not verdicts. Deliberately collider-free things (lamp posts,
// signs, thin railings, foliage) show up too and need a reader. Only ground level is swept:
// walls met from a raised deck or an upper floor are not covered.
//
// Run: node --experimental-strip-types scripts/passthrough-audit.mjs --district bishan [--out dir] [--step 0.5]
import { register } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
register('./ts-extension-hook.mjs', import.meta.url);
const THREE = await import('three');
const { REGIONS, getRegion } = await import('../src/game/regions.ts');
const { createSceneCover } = await import('../src/game/scene-cover.ts');
const { createVerticalMovement } = await import('../src/game/vertical-movement.ts');
const { getPhysicalWalkSurfaces, getTraversalObstacles } = await import('../src/game/vertical-routes.ts');

const flag = name => { const at = process.argv.indexOf(`--${name}`); return at >= 0 ? process.argv[at + 1] : undefined; };
const only = flag('district'), out = flag('out'), STEP = Number(flag('step') ?? 0.5);
const RADIUS = 0.38, HEIGHTS = [0.7, 1.4];

for (const region of (only ? only.split(',').map(getRegion) : REGIONS)) {
  const started = Date.now();
  const world = region.build();
  world.scene.updateMatrixWorld(true);
  const cover = createSceneCover(world.scene);
  const { bounds } = region, ground = bounds.groundHeight ?? (() => 0);
  // The first-person game's own footing at ground level: base obstacles, height-limited traversal obstacles and decks overhead.
  const feet = createVerticalMovement({ bounds, obstacles: world.obstacles, surfaces: getPhysicalWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
  const nx = Math.floor((bounds.maxX - bounds.minX) / STEP), nz = Math.floor((bounds.maxZ - bounds.minZ) / STEP);
  const open = new Uint8Array((nx + 1) * (nz + 1));
  const X = i => bounds.minX + i * STEP, Z = j => bounds.minZ + j * STEP;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) open[i * (nz + 1) + j] = feet.canOccupy(X(i), ground(X(i), Z(j)), Z(j), RADIUS) ? 1 : 0;
  const hits = [];
  const describe = hit => {
    const mesh = hit.object, material = Array.isArray(mesh.material) ? mesh.material[hit.face?.materialIndex ?? 0] : mesh.material;
    const chain = [];
    for (let n = mesh; n && n !== world.scene && chain.length < 4; n = n.parent) chain.push([n.name || n.type, ...Object.keys(n.userData).slice(0, 5)].join(':'));
    const normal = hit.face ? hit.face.normal.clone().transformDirection(mesh.matrixWorld) : null;
    return { what: chain.join(' < '), geometry: mesh.geometry?.type, material: `${material?.name || material?.type || ''} #${material?.color?.getHexString?.() ?? ''}${material?.transparent ? ' transparent' : ''}`,
      normalY: normal ? +normal.y.toFixed(2) : null };
  };
  // One ray per run of open cells rather than one per pair: a run is a straight line a body can walk,
  // so anything drawn across it is a candidate. Past each hit the ray starts again just beyond it.
  // On graded ground a run is cut into 1 m pieces so the ray stays at body height over the slope.
  const PIECE = bounds.groundHeight ? 1 : Infinity;
  const sweep = (ax, az, bx, bz) => {
    const length = Math.hypot(bx - ax, bz - az), dir = { x: (bx - ax) / length, y: 0, z: (bz - az) / length };
    const base = Math.max(ground(ax, az), ground(bx, bz));
    for (const h of HEIGHTS) for (const s of [1, -1]) {
      const ox = s > 0 ? ax : bx, oz = s > 0 ? az : bz;
      for (let from = 0, guard = 0; from < length && guard < 400; guard++) {
        const hit = cover.trace({ x: ox + dir.x * s * from, y: base + h, z: oz + dir.z * s * from }, { x: dir.x * s, y: 0, z: dir.z * s }, length - from, false, true);
        if (!hit) break;
        from += hit.distance + 0.05;
        const info = describe(hit);
        if (info.normalY !== null && Math.abs(info.normalY) > 0.7) continue; // floors, ramps and roofs, not walls
        hits.push({ x: +hit.point.x.toFixed(2), y: +(hit.point.y - base).toFixed(2), z: +hit.point.z.toFixed(2), h, ...info });
      }
    }
  };
  const cast = (ax, az, bx, bz) => {
    const length = Math.hypot(bx - ax, bz - az), pieces = Math.max(1, Math.ceil(length / PIECE));
    for (let p = 0; p < pieces; p++) sweep(ax + (bx - ax) * p / pieces, az + (bz - az) * p / pieces, ax + (bx - ax) * (p + 1) / pieces, az + (bz - az) * (p + 1) / pieces);
  };
  const frozen = performance.now(), clock = performance.now; performance.now = () => frozen; // keep the cover's mesh list for the whole sweep
  for (let i = 0; i <= nx; i++) for (let j = 0, start = -1; j <= nz + 1; j++) {
    const here = j <= nz && open[i * (nz + 1) + j];
    if (here && start < 0) start = j;
    if (!here && start >= 0) { if (j - 1 > start) cast(X(i), Z(start), X(i), Z(j - 1)); start = -1; }
  }
  for (let j = 0; j <= nz; j++) for (let i = 0, start = -1; i <= nx + 1; i++) {
    const here = i <= nx && open[i * (nz + 1) + j];
    if (here && start < 0) start = i;
    if (!here && start >= 0) { if (i - 1 > start) cast(X(start), Z(j), X(i - 1), Z(j)); start = -1; }
  }
  performance.now = clock;
  // The two heights and two directions find the same wall up to four times.
  { const once = new Map(); for (const hit of hits) once.set(`${Math.round(hit.x * 4)},${Math.round(hit.z * 4)}`, hit); hits.length = 0; hits.push(...once.values()); }
  // Cluster hits that sit within 1.5 m of one another: one wall is one finding.
  const CELL = 1.5, cells = new Map(), key = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  hits.forEach((hit, n) => { const k = key(hit.x, hit.z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(n); });
  const seen = new Set(), clusters = [];
  for (const start of cells.keys()) {
    if (seen.has(start)) continue;
    const queue = [start], members = []; seen.add(start);
    while (queue.length) {
      const [cx, cz] = queue.pop().split(',').map(Number);
      members.push(...cells.get(`${cx},${cz}`));
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const k = `${cx + dx},${cz + dz}`;
        if (cells.has(k) && !seen.has(k)) { seen.add(k); queue.push(k); }
      }
    }
    const of = members.map(n => hits[n]), tally = field => Object.entries(of.reduce((t, h) => (t[h[field]] = (t[h[field]] ?? 0) + 1, t), {})).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([v, c]) => `${v} x${c}`);
    const xs = of.map(h => h.x), zs = of.map(h => h.z);
    clusters.push({ hits: of.length, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs), lowOnly: of.every(h => h.h === HEIGHTS[0]),
      materials: tally('material'), what: tally('what'), geometry: tally('geometry') });
  }
  clusters.sort((a, b) => b.hits - a.hits);
  const summary = { district: region.id, bounds: { minX: bounds.minX, maxX: bounds.maxX, minZ: bounds.minZ, maxZ: bounds.maxZ }, graded: !!bounds.groundHeight,
    obstacles: world.obstacles.length, step: STEP, radius: RADIUS, heights: HEIGHTS, hits: hits.length, clusters };
  if (out) { mkdirSync(out, { recursive: true }); writeFileSync(`${out}/${region.id}.json`, JSON.stringify(summary, null, 1)); }
  console.log(`${region.id}: ${hits.length} hits in ${clusters.length} clusters (${world.obstacles.length} obstacles, ${((Date.now() - started) / 1000).toFixed(1)}s)`);
  if (!out) for (const c of clusters.slice(0, 25)) console.log(`  ${c.hits} hits  x ${c.minX}..${c.maxX}  z ${c.minZ}..${c.maxZ}  ${c.materials[0]}  ${c.what[0]}`);
  world.dispose();
}
void THREE;
