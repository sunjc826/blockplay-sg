/**
 * Bounced sunlight, baked into a grid of probes: the light a sunlit wall or pavement throws onto
 * what stands in shade beside it, followed for several bounces. Pure numbers and typed arrays
 * with no three.js, so the same code runs in a worker (`bounce-bake.worker.ts`) and in tests.
 *
 * Each open probe looks along `BOUNCE_RAYS` fixed directions and records what it sees: which
 * surface, facing which way, of what colour, and whether the sun reaches it. That is the only
 * tracing. The bounces are then repeated sums over those records: what a surface sends back is
 * its colour times the sun on it plus the previous pass's light at that spot.
 *
 * A probe stores the light arriving from all round as a colour (`mean`) and one direction
 * (`lean`): a face with normal n receives `mean * (1 + dot(lean, n))`, in units of the sun's
 * irradiance on a face turned square to it. The sun is white and of strength one here; the
 * shader multiplies by the hour's sun, so colour and weather never need a new bake. Its
 * direction does.
 */
export const BOUNCE_RAYS = 24;
/** Light followed off this many surfaces. */
export const BOUNCE_PASSES = 4;
/** Metres a probe looks: light from further off is too spread out to matter at street scale. */
const REACH = 150;
/** Floats per box in `BounceInput.boxes`: world box (6), local box (6), world-to-local matrix (16), transmission, albedo (3). */
export const BOX_STRIDE = 32;
/** What is under a ray that reaches the ground where nothing is laid on it. */
export const GROUND_ALBEDO = [.34, .33, .3] as const, WATER_ALBEDO = [.03, .05, .06] as const;
const GROUND = 0xffff, WATER = 0xfffe;

export interface BounceInput {
  boxes: Float32Array;
  /** The grid: `width` by `depth` cells over `bounds` (min x, min z, max x, max z), at each of `heights`. */
  bounds: readonly [number, number, number, number]; width: number; depth: number; heights: readonly number[];
  /** Layers above this are left dark: nothing stands that high to light or be lit. */
  top: number;
  /** Ground height per cell (the water's surface where there is water), and 1 where it is water. */
  ground: Float32Array; water: Uint8Array;
  /** Unit vector towards the sun. */
  sun: readonly [number, number, number];
}
export interface BounceOutput {
  width: number; depth: number; layers: number;
  /** RGBA half floats per cell, layer by layer: `mean` in RGB. */
  mean: Uint16Array;
  /** RGBA bytes per cell: `lean` in RGB, as value * 0.5 + 0.5. */
  lean: Uint8Array;
  rays: number; hits: number;
}

/** Evenly spread unit directions (a Fibonacci sphere), the same for every probe so neighbours agree. */
export function bounceDirections(count = BOUNCE_RAYS) {
  const out = new Float32Array(count * 3), golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * (i + .5) / count, r = Math.sqrt(1 - y * y), a = i * golden;
    out[i * 3] = Math.cos(a) * r; out[i * 3 + 1] = y; out[i * 3 + 2] = Math.sin(a) * r;
  }
  return out;
}

/** A non-negative number as a 16-bit float's bits. */
export function toHalf(value: number) {
  if (!(value > 0)) return 0;
  if (value < 2 ** -14) return Math.round(value * 2 ** 24);
  let e = Math.min(15, Math.floor(Math.log2(value))), m = Math.round((value / 2 ** e - 1) * 1024);
  if (m >= 1024) { if (e < 15) { e++; m = 0; } else m = 1023; }
  return ((e + 15) << 10) | m;
}

interface Tree { min: Float32Array; max: Float32Array; left: Int32Array; right: Int32Array; start: Int32Array; count: Int32Array; order: Int32Array }
function buildTree(boxes: Float32Array, n: number): Tree {
  const cap = Math.max(1, n * 2), order = new Int32Array(n).map((_, i) => i);
  const tree: Tree = { min: new Float32Array(cap * 3), max: new Float32Array(cap * 3), left: new Int32Array(cap).fill(-1), right: new Int32Array(cap).fill(-1), start: new Int32Array(cap), count: new Int32Array(cap), order };
  let nodes = 0;
  function build(from: number, to: number): number {
    const node = nodes++;
    for (let a = 0; a < 3; a++) {
      let lo = Infinity, hi = -Infinity;
      for (let i = from; i < to; i++) { const b = order[i] * BOX_STRIDE; lo = Math.min(lo, boxes[b + a]); hi = Math.max(hi, boxes[b + 3 + a]); }
      tree.min[node * 3 + a] = lo; tree.max[node * 3 + a] = hi;
    }
    if (to - from <= 4) { tree.start[node] = from; tree.count[node] = to - from; return node; }
    let axis = 0, span = -1;
    for (let a = 0; a < 3; a++) { const s = tree.max[node * 3 + a] - tree.min[node * 3 + a]; if (s > span) { span = s; axis = a; } }
    const part = Array.from(order.subarray(from, to)).sort((p, q) => boxes[p * BOX_STRIDE + axis] + boxes[p * BOX_STRIDE + 3 + axis] - boxes[q * BOX_STRIDE + axis] - boxes[q * BOX_STRIDE + 3 + axis]);
    order.set(part, from);
    const mid = (from + to) >> 1;
    tree.left[node] = build(from, mid); tree.right[node] = build(mid, to);
    return node;
  }
  if (n) build(0, n);
  return tree;
}

/** The scene's boxes, answering what a ray meets first and how much sun gets through to a point. */
export function createBounceTracer(boxes: Float32Array) {
  const n = Math.floor(boxes.length / BOX_STRIDE), tree = buildTree(boxes, n), stack = new Int32Array(128);
  /** Filled by `nearest`: the box met, the distance, and the world normal of the face. */
  const found = { box: -1, t: 0, nx: 0, ny: 0, nz: 0 };
  let lt = 0, lf = 0, axis = 0, sign = 0;
  function slab(lo: number, hi: number, p: number, d: number, a: number) {
    if (Math.abs(d) < 1e-9) return p >= lo && p <= hi;
    let t0 = (lo - p) / d, t1 = (hi - p) / d, s = -1;
    if (t0 > t1) { const swap = t0; t0 = t1; t1 = swap; s = 1; }
    if (t0 > lt) { lt = t0; axis = a; sign = s; }
    if (t1 < lf) lf = t1;
    return lf >= lt;
  }
  function node(i: number, px: number, py: number, pz: number, dx: number, dy: number, dz: number, far: number) {
    let near = 0; const o = i * 3;
    for (let a = 0; a < 3; a++) {
      const p = a === 0 ? px : a === 1 ? py : pz, d = a === 0 ? dx : a === 1 ? dy : dz;
      if (Math.abs(d) < 1e-9) { if (p < tree.min[o + a] || p > tree.max[o + a]) return false; continue; }
      const t0 = (tree.min[o + a] - p) / d, t1 = (tree.max[o + a] - p) / d;
      near = Math.max(near, Math.min(t0, t1)); far = Math.min(far, Math.max(t0, t1));
    }
    return far >= near;
  }
  /** Enters box `b` at `lt` through face `axis`/`sign`, or false. A ray that starts inside a box does not meet it. */
  function enter(b: number, px: number, py: number, pz: number, dx: number, dy: number, dz: number, far: number) {
    const o = b * BOX_STRIDE, e = 12 + o;
    const x = boxes[e] * px + boxes[e + 4] * py + boxes[e + 8] * pz + boxes[e + 12], y = boxes[e + 1] * px + boxes[e + 5] * py + boxes[e + 9] * pz + boxes[e + 13], z = boxes[e + 2] * px + boxes[e + 6] * py + boxes[e + 10] * pz + boxes[e + 14];
    const u = boxes[e] * dx + boxes[e + 4] * dy + boxes[e + 8] * dz, v = boxes[e + 1] * dx + boxes[e + 5] * dy + boxes[e + 9] * dz, w = boxes[e + 2] * dx + boxes[e + 6] * dy + boxes[e + 10] * dz;
    lt = -Infinity; lf = far; axis = -1;
    return slab(boxes[o + 6], boxes[o + 9], x, u, 0) && slab(boxes[o + 7], boxes[o + 10], y, v, 1) && slab(boxes[o + 8], boxes[o + 11], z, w, 2) && lt > 1e-4 && axis >= 0;
  }
  return {
    count: n, found,
    /** The first solid box along the ray within `far`; foliage is passed through. */
    nearest(px: number, py: number, pz: number, dx: number, dy: number, dz: number, far: number) {
      found.box = -1; found.t = far;
      if (!n) return false;
      let top = 0; stack[top++] = 0;
      while (top) {
        const i = stack[--top];
        if (!node(i, px, py, pz, dx, dy, dz, found.t)) continue;
        if (tree.left[i] >= 0) { stack[top++] = tree.left[i]; stack[top++] = tree.right[i]; continue; }
        for (let k = tree.start[i], end = k + tree.count[i]; k < end; k++) {
          const b = tree.order[k];
          if (boxes[b * BOX_STRIDE + 28] > 0 || !enter(b, px, py, pz, dx, dy, dz, found.t)) continue;
          // The face's world normal is the matching row of the world-to-local matrix.
          const e = b * BOX_STRIDE + 12 + axis, nx = boxes[e] * sign, ny = boxes[e + 4] * sign, nz = boxes[e + 8] * sign, l = Math.hypot(nx, ny, nz) || 1;
          found.box = b; found.t = lt; found.nx = nx / l; found.ny = ny / l; found.nz = nz / l;
        }
      }
      return found.box >= 0;
    },
    /** How much light travels from the point along the ray: 0 behind a solid, part through foliage. */
    through(px: number, py: number, pz: number, dx: number, dy: number, dz: number, far: number) {
      if (!n) return 1;
      let amount = 1, top = 0; stack[top++] = 0;
      while (top) {
        const i = stack[--top];
        if (!node(i, px, py, pz, dx, dy, dz, far)) continue;
        if (tree.left[i] >= 0) { stack[top++] = tree.left[i]; stack[top++] = tree.right[i]; continue; }
        for (let k = tree.start[i], end = k + tree.count[i]; k < end; k++) {
          const b = tree.order[k], o = b * BOX_STRIDE, e = 12 + o;
          const x = boxes[e] * px + boxes[e + 4] * py + boxes[e + 8] * pz + boxes[e + 12], y = boxes[e + 1] * px + boxes[e + 5] * py + boxes[e + 9] * pz + boxes[e + 13], z = boxes[e + 2] * px + boxes[e + 6] * py + boxes[e + 10] * pz + boxes[e + 14];
          const u = boxes[e] * dx + boxes[e + 4] * dy + boxes[e + 8] * dz, v = boxes[e + 1] * dx + boxes[e + 5] * dy + boxes[e + 9] * dz, w = boxes[e + 2] * dx + boxes[e + 6] * dy + boxes[e + 10] * dz;
          lt = .02; lf = far;
          if (!(slab(boxes[o + 6], boxes[o + 9], x, u, 0) && slab(boxes[o + 7], boxes[o + 10], y, v, 1) && slab(boxes[o + 8], boxes[o + 11], z, w, 2))) continue;
          amount = Math.min(amount, boxes[o + 28]);
          if (amount <= 0) return 0;
        }
      }
      return amount;
    },
    /** Whether the point is inside a solid box. */
    inside(px: number, py: number, pz: number) {
      if (!n) return false;
      let top = 0; stack[top++] = 0;
      while (top) {
        const i = stack[--top], o = i * 3;
        if (px < tree.min[o] || px > tree.max[o] || py < tree.min[o + 1] || py > tree.max[o + 1] || pz < tree.min[o + 2] || pz > tree.max[o + 2]) continue;
        if (tree.left[i] >= 0) { stack[top++] = tree.left[i]; stack[top++] = tree.right[i]; continue; }
        for (let k = tree.start[i], end = k + tree.count[i]; k < end; k++) {
          const b = tree.order[k] * BOX_STRIDE, e = b + 12;
          if (boxes[b + 28] > 0) continue;
          const x = boxes[e] * px + boxes[e + 4] * py + boxes[e + 8] * pz + boxes[e + 12], y = boxes[e + 1] * px + boxes[e + 5] * py + boxes[e + 9] * pz + boxes[e + 13], z = boxes[e + 2] * px + boxes[e + 6] * py + boxes[e + 10] * pz + boxes[e + 14];
          if (x >= boxes[b + 6] && x <= boxes[b + 9] && y >= boxes[b + 7] && y <= boxes[b + 10] && z >= boxes[b + 8] && z <= boxes[b + 11]) return true;
        }
      }
      return false;
    },
  };
}

export function bakeBounce(input: BounceInput): BounceOutput {
  const { boxes, width, depth, heights, ground, water, sun } = input, [minX, minZ, maxX, maxZ] = input.bounds;
  const layers = heights.length, plane = width * depth, cells = plane * layers, R = BOUNCE_RAYS;
  const tracer = createBounceTracer(boxes), dirs = bounceDirections(R);
  const cellX = (maxX - minX) / width, cellZ = (maxZ - minZ) / depth;
  let lit = 0; while (lit < layers && heights[lit] <= input.top) lit++;
  const column = (x: number, z: number) => {
    const ix = Math.floor((x - minX) / cellX), iz = Math.floor((z - minZ) / cellZ);
    return ix < 0 || iz < 0 || ix >= width || iz >= depth ? -1 : iz * width + ix;
  };
  const layerOf = (y: number) => { let best = 0; for (let l = 1; l < lit; l++) if (Math.abs(heights[l] - y) < Math.abs(heights[best] - y)) best = l; return best; };

  // 0 open, 1 solid (inside a building or under the ground).
  const solid = new Uint8Array(cells);
  // Per ray: the cell whose light falls on what it met (-1: nothing met), that surface, its normal and the sun on it.
  const at = new Int32Array(cells * R).fill(-1), surface = new Uint16Array(cells * R), normal = new Int8Array(cells * R * 3), direct = new Uint8Array(cells * R);
  let rays = 0, hits = 0;
  for (let layer = 0; layer < lit; layer++) for (let cz = 0; cz < depth; cz++) for (let cx = 0; cx < width; cx++) {
    const col = cz * width + cx, cell = layer * plane + col;
    const px = minX + (cx + .5) * cellX, py = heights[layer], pz = minZ + (cz + .5) * cellZ;
    if (py < ground[col] || tracer.inside(px, py, pz)) { solid[cell] = 1; continue; }
    for (let r = 0; r < R; r++) {
      const dx = dirs[r * 3], dy = dirs[r * 3 + 1], dz = dirs[r * 3 + 2], k = cell * R + r;
      rays++;
      let t = REACH, nx = 0, ny = 1, nz = 0, what = -1;
      if (tracer.nearest(px, py, pz, dx, dy, dz, REACH)) { t = tracer.found.t; nx = tracer.found.nx; ny = tracer.found.ny; nz = tracer.found.nz; what = tracer.found.box; }
      if (dy < -1e-3) {
        // The ground under the probe first, then once more with the ground where that lands.
        let tg = (ground[col] - py) / dy;
        const landed = column(px + dx * tg, pz + dz * tg);
        if (landed >= 0) tg = (ground[landed] - py) / dy;
        if (tg > 0 && tg < t) { t = tg; nx = 0; ny = 1; nz = 0; what = landed >= 0 && water[landed] ? WATER : GROUND; }
      }
      if (what < 0) continue;
      hits++;
      const hx = px + dx * t, hy = py + dy * t, hz = pz + dz * t;
      // Faces turned from the probe are the far side of something thin: no light from there.
      if (nx * dx + ny * dy + nz * dz > 0) continue;
      const facing = nx * sun[0] + ny * sun[1] + nz * sun[2];
      const sunlit = facing > 0 ? facing * tracer.through(hx + nx * .06, hy + ny * .06, hz + nz * .06, sun[0], sun[1], sun[2], 400) : 0;
      // The cell standing 1.5 m off the surface: its light is what falls on that spot in later passes.
      const beside = column(hx + nx * 1.5, hz + nz * 1.5);
      at[k] = beside < 0 ? -2 : layerOf(hy + ny * 1.5) * plane + beside;
      surface[k] = what; normal[k * 3] = Math.round(nx * 127); normal[k * 3 + 1] = Math.round(ny * 127); normal[k * 3 + 2] = Math.round(nz * 127);
      direct[k] = Math.round(Math.min(1, sunlit) * 255);
    }
  }

  // mean (RGB) and lean (XYZ) per cell, of the previous pass and the one being summed.
  let mean = new Float32Array(cells * 3), lean = new Float32Array(cells * 3), nextMean = new Float32Array(cells * 3), nextLean = new Float32Array(cells * 3);
  const albedo = [0, 0, 0];
  function fillSolid(m: Float32Array, l: Float32Array) {
    // A roof's cell takes the open air above it; a wall's cell the street beside it. Sampling never reads the dark inside.
    const state = new Uint8Array(solid);
    for (let layer = lit - 2; layer >= 0; layer--) for (let c = 0; c < plane; c++) {
      const i = layer * plane + c, above = i + plane;
      if (state[i] === 1 && state[above] !== 1) { for (let a = 0; a < 3; a++) { m[i * 3 + a] = m[above * 3 + a]; l[i * 3 + a] = l[above * 3 + a]; } state[i] = 2; }
    }
    for (let pass = 0; pass < 3; pass++) {
      const filled: number[] = [];
      for (let layer = 0; layer < lit; layer++) for (let z = 0; z < depth; z++) for (let x = 0; x < width; x++) {
        const i = layer * plane + z * width + x; if (state[i] !== 1) continue;
        let count = 0; const sum = [0, 0, 0, 0, 0, 0];
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const qx = x + dx, qz = z + dz; if ((!dx && !dz) || qx < 0 || qz < 0 || qx >= width || qz >= depth) continue;
          const j = layer * plane + qz * width + qx; if (state[j] === 1) continue;
          for (let a = 0; a < 3; a++) { sum[a] += m[j * 3 + a]; sum[3 + a] += l[j * 3 + a]; }
          count++;
        }
        if (count) filled.push(i, ...sum.map(v => v / count));
      }
      for (let f = 0; f < filled.length; f += 7) { const i = filled[f]; for (let a = 0; a < 3; a++) { m[i * 3 + a] = filled[f + 1 + a]; l[i * 3 + a] = filled[f + 4 + a]; } state[i] = 3; }
      if (!filled.length) break;
    }
  }
  for (let pass = 0; pass < BOUNCE_PASSES; pass++) {
    for (let cell = 0; cell < lit * plane; cell++) {
      if (solid[cell]) continue;
      let r0 = 0, g0 = 0, b0 = 0, lx = 0, ly = 0, lz = 0;
      for (let r = 0; r < R; r++) {
        const k = cell * R + r, from = at[k];
        if (from === -1) continue;
        const what = surface[k];
        if (what === GROUND) { albedo[0] = GROUND_ALBEDO[0]; albedo[1] = GROUND_ALBEDO[1]; albedo[2] = GROUND_ALBEDO[2]; }
        else if (what === WATER) { albedo[0] = WATER_ALBEDO[0]; albedo[1] = WATER_ALBEDO[1]; albedo[2] = WATER_ALBEDO[2]; }
        else { const o = what * BOX_STRIDE + 29; albedo[0] = boxes[o]; albedo[1] = boxes[o + 1]; albedo[2] = boxes[o + 2]; }
        let er = direct[k] / 255, eg = er, eb = er;
        if (pass > 0 && from >= 0) {
          const facing = Math.max(0, 1 + (lean[from * 3] * normal[k * 3] + lean[from * 3 + 1] * normal[k * 3 + 1] + lean[from * 3 + 2] * normal[k * 3 + 2]) / 127);
          er += mean[from * 3] * facing; eg += mean[from * 3 + 1] * facing; eb += mean[from * 3 + 2] * facing;
        }
        const br = albedo[0] * er, bg = albedo[1] * eg, bb = albedo[2] * eb, y = .2126 * br + .7152 * bg + .0722 * bb;
        r0 += br; g0 += bg; b0 += bb; lx += y * dirs[r * 3]; ly += y * dirs[r * 3 + 1]; lz += y * dirs[r * 3 + 2];
      }
      r0 /= R; g0 /= R; b0 /= R;
      // lean = 2 * (mean of luminance * direction) / luminance, kept inside the unit ball so no face goes negative.
      const y = .2126 * r0 + .7152 * g0 + .0722 * b0, scale = y > 1e-6 ? 2 / (R * y) : 0;
      lx *= scale; ly *= scale; lz *= scale;
      const length = Math.hypot(lx, ly, lz), fit = length > 1 ? 1 / length : 1;
      nextMean[cell * 3] = r0; nextMean[cell * 3 + 1] = g0; nextMean[cell * 3 + 2] = b0;
      nextLean[cell * 3] = lx * fit; nextLean[cell * 3 + 1] = ly * fit; nextLean[cell * 3 + 2] = lz * fit;
    }
    fillSolid(nextMean, nextLean);
    [mean, nextMean] = [nextMean, mean]; [lean, nextLean] = [nextLean, lean];
  }

  const outMean = new Uint16Array(cells * 4), outLean = new Uint8Array(cells * 4);
  for (let i = 0; i < cells; i++) {
    for (let a = 0; a < 3; a++) { outMean[i * 4 + a] = toHalf(mean[i * 3 + a]); outLean[i * 4 + a] = Math.round((lean[i * 3 + a] * .5 + .5) * 255); }
    outMean[i * 4 + 3] = toHalf(1); outLean[i * 4 + 3] = 255;
  }
  return { width, depth, layers, mean: outMean, lean: outLean, rays, hits };
}

/** A baked probe's light on a face with normal n, for tests and checks (nearest cell, no filtering). */
export function bounceAt(out: BounceOutput, input: Pick<BounceInput, 'bounds' | 'heights'>, p: { x: number; y: number; z: number }, n: { x: number; y: number; z: number }) {
  const [minX, minZ, maxX, maxZ] = input.bounds;
  const ix = Math.max(0, Math.min(out.width - 1, Math.floor((p.x - minX) / (maxX - minX) * out.width))), iz = Math.max(0, Math.min(out.depth - 1, Math.floor((p.z - minZ) / (maxZ - minZ) * out.depth)));
  let layer = 0; for (let l = 1; l < out.layers; l++) if (Math.abs(input.heights[l] - p.y) < Math.abs(input.heights[layer] - p.y)) layer = l;
  const i = ((layer * out.depth + iz) * out.width + ix) * 4;
  const facing = Math.max(0, 1 + (out.lean[i] / 127.5 - 1) * n.x + (out.lean[i + 1] / 127.5 - 1) * n.y + (out.lean[i + 2] / 127.5 - 1) * n.z);
  return [0, 1, 2].map(a => fromHalf(out.mean[i + a]) * facing) as [number, number, number];
}
export function fromHalf(h: number) {
  const e = (h >> 10) & 0x1f, m = h & 0x3ff;
  return e === 0 ? m * 2 ** -24 : (1 + m / 1024) * 2 ** (e - 15);
}
