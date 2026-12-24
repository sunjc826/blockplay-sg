/**
 * What of one district can be seen from its neighbour across the water, taken from the district as it is really built.
 * `scripts/bake-far-shores.mjs` runs this and writes what it returns to `src/game/far-shores/`; the game never does.
 */
import * as THREE from 'three';
import { getRegion } from '../../src/game/regions';
import type { RegionId } from '../../src/game/region-ids';
import { isWaterObject } from '../../src/game/water';
import { buildingSized } from '../../src/game/world-night-lights';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { FAR_SHORES, type FarShore, type FarShoreId } from '../../src/game/far-shores';
import { FAR_COLUMNS, FAR_UNIT, type FarHeader, type FarSign, type FarSurface, type FarTree } from '../../src/game/far-shore-format';

/**
 * What is not looked at: what moves, what the neighbour draws for itself, and the furniture every district shares, which is
 * a few pixels from over the water, and would have every shore baked again whenever a bench or a lamp was redrawn.
 */
const SKIP = new Set(['district-set-pieces', 'district-passages', 'Singapore habitat animals', 'world-atmosphere', 'far-shore', 'cable-cabin', 'sentosa-train',
  'District street props', 'Reactive street decorations', 'Reactive prop instances', 'Street fixtures', 'Street fixture instances', 'Live props']);
interface Box { surface: number; matrix: THREE.Matrix4; tint: THREE.Color | null }
interface Face { surface: number; at: number[]; tint: THREE.Color | null; sign?: FarSign }

const WHITE = new THREE.Color(1, 1, 1);
/** Fewest pixels a thing takes up in some view, of 1280 across, to be kept. */
const LEAST = 2;
/** And for a sign to be lettered. */
const LEAST_SIGN = 40;
/**
 * A district as it would be stored, or nothing when that is what `had` was baked from already. Looking for what can be seen
 * is most of the work, and is only done for a district that has changed.
 */
export function bakeFarShore(id: FarShoreId, had?: string) {
  const shore: FarShore = FAR_SHORES[id], world = getRegion(id as RegionId).build({ farShore: false }), { scene } = world;
  scene.updateMatrixWorld(true);
  const surfaces: FarSurface[] = [], known = new Map<string, number>(), boxes: Box[] = [], faces: Face[] = [], ground: Face[] = [];
  const surfaceOf = (m: THREE.MeshStandardMaterial, tinted: boolean) => {
    const keep = Object.fromEntries(Object.entries(m.userData).filter(([k, v]) => ['nightWindow', 'nightShopWindow', 'nightRooms', 'impactSurface'].includes(k) && typeof v !== 'function'));
    const made: FarSurface = { color: m.color?.getHexString() ?? 'ffffff', roughness: m.roughness ?? 1, metalness: m.metalness ?? 0, ...(m.emissive?.getHex() ? { emissive: m.emissive.getHexString(), glow: m.emissiveIntensity } : {}),
      ...(m.transparent ? { opacity: m.opacity } : {}), ...(m.side === THREE.DoubleSide ? { double: true } : {}), ...(tinted ? { tinted: true } : {}), ...(Object.keys(keep).length ? { data: keep } : {}) };
    return listed(made);
  };
  const listed = (made: FarSurface) => {
    const key = JSON.stringify(made); let n = known.get(key); if (n === undefined) { n = surfaces.push(made) - 1; known.set(key, n); }
    return n;
  };
  /** One of three plain finishes for whatever only has a colour, which each box and face then carries itself: one draw for all of a finish. */
  const plain = (m: THREE.MeshStandardMaterial) => !m.transparent && !m.emissive?.getHex() && !['nightWindow', 'nightShopWindow', 'nightRooms'].some(k => m.userData[k]);
  const finish = (m: THREE.MeshStandardMaterial, dyed: 'tinted' | 'dyed') => listed({ color: 'ffffff', ...((m.metalness ?? 0) >= .3 ? { roughness: .35, metalness: .5 } : (m.roughness ?? 1) >= .6 ? { roughness: .88, metalness: 0 } : { roughness: .4, metalness: .1 }),
    ...(dyed === 'tinted' && m.side === THREE.DoubleSide ? { double: true } : {}), [dyed]: true });
  /** The surface of a material's faces, worked out once: there are hundreds of thousands of them. */
  const faced = [new Map<THREE.Material, number>(), new Map<THREE.Material, number>()];
  const facing = (m: THREE.MeshStandardMaterial, painted: boolean) => {
    const known = faced[+painted]; let n = known.get(m); if (n === undefined) known.set(m, n = plain(m) ? finish(m, 'tinted') : surfaceOf(m, painted)); return n;
  };
  const counts: Record<string, number> = {}, count = (k: string, n = 1) => { counts[k] = (counts[k] ?? 0) + n; };
  const at = new THREE.Matrix4(), full = new THREE.Matrix4(), bounds = new THREE.Box3(), v = new THREE.Vector3();
  /** The district's own side of the border, less the strip of boardwalk the neighbour draws for itself. */
  const outside = (b: THREE.Box3) => shore.holes.some(h => b.min.x >= h.minX && b.max.x <= h.maxX && b.min.z >= h.minZ && b.max.z <= h.maxZ && b.max.y <= (h.maxY ?? Infinity) && b.min.y >= (h.minY ?? -Infinity));
  const straddles = (b: THREE.Box3) => shore.holes.find(h => b.max.x > h.minX && b.min.x < h.maxX && b.max.z > h.minZ && b.min.z < h.maxZ && b.max.y > (h.minY ?? -Infinity) && b.min.y < (h.maxY ?? Infinity));
  const visit = (object: THREE.Object3D) => {
    if (!object.visible || SKIP.has(object.name)) return;
    if (object instanceof THREE.Mesh && !isWaterObject(object) && object.geometry.getAttribute('position') && !object.geometry.getAttribute('treeRootHeight') && !object.userData.treePart) {
      const g = object.geometry as THREE.BufferGeometry, p = g.getAttribute('position'), index = g.index, colors = g.getAttribute('color'), materials = [object.material].flat() as THREE.MeshStandardMaterial[];
      if (materials.some(m => (m as unknown as THREE.ShaderMaterial).isShaderMaterial)) { count('shader'); return; }
      const paving = !!(object.userData.groundPaving || object.userData.groundSurface || object.userData.terrain);
      const places = object instanceof THREE.InstancedMesh ? object.count : 1, total = index ? index.count : p.count;
      const plate = (g as THREE.PlaneGeometry).parameters, sign: FarSign | undefined = object.userData.lettering && { lettering: object.userData.lettering, w: plate.width, h: plate.height, matrix: object.matrixWorld.toArray().map(n => Math.round(n * 1e4) / 1e4) };
      const corners: THREE.Vector3[] = [], tint = new THREE.Color();
      for (let n = 0; n < places; n++) {
        if (object instanceof THREE.InstancedMesh) { object.getMatrixAt(n, at); full.multiplyMatrices(object.matrixWorld, at); } else full.copy(object.matrixWorld);
        if (g.type === 'BoxGeometry' && materials.length === 1 && !materials[0].map && !paving) {
          const size = (g as THREE.BoxGeometry).parameters, matrix = full.clone().scale(v.set(size.width, size.height, size.depth));
          bounds.set(new THREE.Vector3(-.5, -.5, -.5), new THREE.Vector3(.5, .5, .5)).applyMatrix4(matrix);
          if (outside(bounds)) { count('beyond'); continue; }
          const hole = straddles(bounds);
          if (hole) {
            // Cut back to the border where it runs square to it, left out where it does not.
            const e = matrix.elements, square = Math.abs(e[8]) + Math.abs(e[9]) < 1e-4 && Math.abs(e[2]) + Math.abs(e[6]) < 1e-4; if (!square) { count('askew over border'); continue; }
            const lo = shore.towards > 0 ? bounds.min.z : hole.maxZ, hi = shore.towards > 0 ? hole.minZ : bounds.max.z; if (hi - lo < .05) continue;
            e[10] = Math.sign(e[10] || 1) * (hi - lo); e[14] = (lo + hi) / 2;
          }
          // A building keeps a material of its own, for its windows at night (world-night-lights.ts).
          const shared = plain(materials[0]) && !buildingSized(bounds);
          boxes.push({ surface: shared ? finish(materials[0], 'dyed') : surfaceOf(materials[0], false), matrix, tint: shared ? materials[0].color.clone() : null }); continue;
        }
        corners.length = 0; for (let i = 0; i < p.count; i++) corners.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(full));
        const flip = full.determinant() < 0;
        for (let i = 0; i < total; i += 3) {
          const ia = index ? index.getX(i) : i, ib = index ? index.getX(i + 1) : i + 1, ic = index ? index.getX(i + 2) : i + 2, a = corners[ia], b = corners[ib], c = corners[ic];
          bounds.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c);
          if (outside(bounds)) { count('faces beyond'); continue; }
          const hole = straddles(bounds), border = shore.holes[0], clip = !!hole && (shore.towards > 0 ? bounds.max.z > border.minZ : bounds.min.z < border.maxZ);
          if (hole && !clip && !paving) { count('faces cut out'); continue; }
          const material = materials.length === 1 ? materials[0] : materials[g.groups.find(group => i >= group.start && i < group.start + group.count)?.materialIndex ?? 0];
          if (colors) tint.setRGB((colors.getX(ia) + colors.getX(ib) + colors.getX(ic)) / 3, (colors.getY(ia) + colors.getY(ib) + colors.getY(ic)) / 3, (colors.getZ(ia) + colors.getZ(ib) + colors.getZ(ic)) / 3); else tint.setRGB(1, 1, 1);
          // Cut off at the border, in as many pieces as that leaves.
          let ring = flip ? [a, c, b] : [a, b, c];
          if (clip) {
            const at = shore.towards > 0 ? border.minZ : border.maxZ, kept: THREE.Vector3[] = [];
            ring.forEach((p, k) => { const q = ring[(k + 1) % 3], dp = (at - p.z) * shore.towards, dq = (at - q.z) * shore.towards; if (dp >= 0) kept.push(p); if (dp * dq < 0) kept.push(p.clone().lerp(q, dp / (dp - dq))); });
            ring = kept;
          }
          const surface = facing(material, !!colors), own = !!surfaces[surface].tinted; if (own && plain(material)) tint.multiply(material.color ?? WHITE);
          for (let k = 1; k + 1 < ring.length; k++) { const [p, q, r] = [ring[0], ring[k], ring[k + 1]]; (paving ? ground : faces).push({ surface, at: [p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z], tint: own ? tint.clone() : null, ...(sign ? { sign } : {}) }); }
        }
      }
    }
    object.children.forEach(visit);
  };
  visit(scene);
  const trees: { species: FarTree; at: [number, number, number]; height: number }[] = [];
  scene.traverse(object => {
    if (!(object instanceof THREE.InstancedMesh) || !object.userData.species) return;
    for (let up: THREE.Object3D | null = object; up; up = up.parent) if (SKIP.has(up.name)) return;
    const roots = object.geometry.getAttribute('treeRootHeight');
    for (let n = 0; n < object.count; n++) {
      object.getMatrixAt(n, at); v.setFromMatrixPosition(full.multiplyMatrices(object.matrixWorld, at)); bounds.min.copy(v); bounds.max.copy(v);
      if (!outside(bounds)) trees.push({ species: object.userData.species, at: [v.x, v.y, v.z], height: roots.getW(n) });
    }
  });
  const print = printOf(shore, surfaces, boxes, [...faces, ...ground], trees);
  if (print === had) { world.dispose(); return null; }
  // An identity picture from each place a player looks across from: what shows in none of them is left out.
  const all = [...faces, ...ground], seen = lookAcross(shore, boxes, all, trees), signs = [...new Set(all.flatMap((f, i) => f.sign && seen.most[boxes.length + i] >= LEAST_SIGN ? [f.sign] : []))];
  const shownBoxes = boxes.filter((_, i) => seen.most[i] >= LEAST).sort((a, b) => a.surface - b.surface), shownFaces = all.filter((f, i) => seen.most[boxes.length + i] >= LEAST && !(f.sign && signs.includes(f.sign))).sort((a, b) => a.surface - b.surface);
  const shownTrees = trees.filter((_, i) => seen.trees[i]);
  // Only the surfaces still used, and each once.
  const used = [...new Set([...shownBoxes, ...shownFaces].map(thing => thing.surface))].sort((a, b) => a - b), kinds = [...new Set(shownTrees.map(t => JSON.stringify(t.species)))].sort();
  shownTrees.sort((a, b) => kinds.indexOf(JSON.stringify(a.species)) - kinds.indexOf(JSON.stringify(b.species)));
  const header: FarHeader = { print, corners: [], signs, surfaces: used.map(n => surfaces[n]), boxes: used.map(n => shownBoxes.filter(b => b.surface === n).length), faces: used.map(n => shownFaces.filter(f => f.surface === n).length),
    trees: kinds.map(k => JSON.parse(k)), planted: kinds.map(k => shownTrees.filter(t => JSON.stringify(t.species) === k).length) };
  // The land round a district runs on for a kilometre and more: it ends here where nobody can see.
  const across = (n: number) => whole(THREE.MathUtils.clamp(n, -655, 655) / FAR_UNIT.across, -32768, 32767), up = (n: number) => whole((n - FAR_UNIT.floor) / FAR_UNIT.up, 0, 65535), side = (n: number) => whole(Math.max(n, .01) / FAR_UNIT.side, 0, 65535);
  const place = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), numbers: number[] = [];
  const laid = shownBoxes.map(b => { b.matrix.decompose(place, turn, size); if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w); return [across(place.x), up(place.y), across(place.z), side(Math.abs(size.x)), side(Math.abs(size.y)), side(Math.abs(size.z)), ...turn.toArray().map(q => Math.round(q / FAR_UNIT.turn))]; });
  for (let k = 0; k < 10; k++) for (const row of laid) numbers.push(row[k]);
  // Each corner of a surface once, in the order the faces come to them.
  const corners: number[][] = [], codes: number[] = [];
  used.forEach((surface, n) => {
    const seen = new Map<string, number>(); let last = [0, 0, 0];
    for (const f of shownFaces) if (f.surface === surface) for (let k = 0; k < 3; k++) {
      const c = [across(f.at[k * 3]), up(f.at[k * 3 + 1]), across(f.at[k * 3 + 2])], key = c.join(); let at = seen.get(key);
      if (at === undefined) { seen.set(key, at = seen.size); corners.push(c.map((v, i) => v - last[i])); last = c; codes.push(0); } else codes.push(whole(seen.size - at, 1, 65535));
    }
    header.corners[n] = seen.size;
  });
  for (let k = 0; k < 3; k++) for (const c of corners) numbers.push(c[k]);
  for (const code of codes) numbers.push(code);
  for (let k = 0; k < 4; k++) for (const t of shownTrees) numbers.push([across(t.at[0]), up(t.at[1]), across(t.at[2]), side(t.height)][k]);
  const text = Buffer.from(JSON.stringify(header)), head = Buffer.alloc(8), low = Buffer.from(numbers.map(n => n & 255)), high = Buffer.from(numbers.map(n => n >> 8 & 255));
  head.writeUInt32LE(text.length, 0); head.writeUInt32LE(numbers.length, 4);
  const tints = Buffer.from(used.flatMap(n => [...surfaces[n].dyed ? shownBoxes.filter(b => b.surface === n) : [], ...surfaces[n].tinted ? shownFaces.filter(f => f.surface === n) : []]).flatMap(thing => { const hex = thing.tint!.getHex(); return [hex >> 16 & 255, hex >> 8 & 255, hex & 255]; }));
  const packed = gzipSync(Buffer.concat([head, text, low, high, tints]), { level: 9 }); world.dispose();
  return { file: packed, report: { boxes: `${shownBoxes.length} of ${boxes.length}`, faces: `${shownFaces.length} of ${all.length}`, trees: `${shownTrees.length} of ${trees.length}`, surfaces: used.length, signs: signs.map(s => s.lettering.text).join(', '), kilobytes: Math.round(packed.length / 1024), counts } };
}
/** Added before rounding: few of the districts' measures lie near where that rounds the other way. */
const OFF = .137;
/**
 * The district's own look on its water side, as a fingerprint: everything gathered from it, to the centimetre, and how it is
 * looked at and stored. What is behind something else counts too, since only the looking could tell.
 */
function printOf(shore: FarShore, surfaces: readonly FarSurface[], boxes: readonly Box[], faces: readonly Face[], trees: readonly { species: FarTree; at: readonly number[]; height: number }[]) {
  // Two machines do not agree on the last digit of a sine, and what hangs on that digit is the order things come in too.
  // So every number is rounded, off the measures that many share, and things are added up: a sum has no order.
  const cm = (n: number) => Math.round(n * 100 + OFF), words: unknown[] = [readFileSync(new URL(import.meta.url), 'utf8'), shore, FAR_UNIT, FAR_COLUMNS, surfaces], sums = new Uint32Array(6);
  const mix = (h: number, n: number) => { h = Math.imul(h ^ n, 0x9e3779b1); return h ^ h >>> 15; };
  const add = (kind: number, seed: number, of: (h: number) => number) => { sums[kind] += of(seed); sums[kind + 3] += of(~seed); };
  for (const b of boxes) add(0, 1, h => { h = mix(mix(h, b.surface), b.tint?.getHex() ?? -1); for (const e of b.matrix.elements) h = mix(h, cm(e)); return h; });
  for (const f of faces) {
    add(1, 2, h => { let corners = 0; for (let i = 0; i < f.at.length; i += 3) corners = corners + mix(mix(mix(h, cm(f.at[i])), cm(f.at[i + 1])), cm(f.at[i + 2])) | 0; return mix(mix(mix(h, f.surface), f.tint?.getHex() ?? -1), corners); });
    if (f.sign) words.push([f.sign.lettering, cm(f.sign.w), cm(f.sign.h)]);
  }
  for (const t of trees) { words.push(t.species); add(2, 3, h => { for (const c of t.at) h = mix(h, cm(c)); return mix(h, cm(t.height)); }); }
  return createHash('sha256').update(JSON.stringify(words, (_, v) => typeof v === 'number' ? Math.round(v * 1e4 + OFF) : v)).update(sums).digest('hex').slice(0, 16);
}
function whole(n: number, low: number, high: number) { const r = Math.round(n); if (r < low || r > high) throw new Error(`${n} does not fit what a far shore is stored in`); return r; }

/** Draws every box and face as its own number from each viewpoint, and says the most pixels each ever took. */
function lookAcross(shore: FarShore, boxes: readonly Box[], faces: readonly Face[], trees: readonly { at: readonly number[]; height: number }[]) {
  const shown = trees.map(() => false), W = 1280, H = 400, most = new Uint32Array(boxes.length + faces.length), id = new Int32Array(W * H), depth = new Float32Array(W * H);
  const unit = new THREE.BoxGeometry(1, 1, 1), up = unit.getAttribute('position'), ui = unit.index!, corner = new THREE.Vector3();
  const view = new THREE.PerspectiveCamera(75 * .5, W / H, 1, 1200), clip = new THREE.Matrix4();
  // Every triangle once, with the number it is drawn as.
  const soup: number[] = [], owner: number[] = [];
  boxes.forEach((b, n) => { for (let i = 0; i < ui.count; i++) { corner.fromBufferAttribute(up, ui.getX(i)).applyMatrix4(b.matrix); soup.push(corner.x, corner.y, corner.z); if (i % 3 === 0) owner.push(n); } });
  faces.forEach((f, n) => { for (const c of f.at) soup.push(c); owner.push(boxes.length + n); });
  const points = Float32Array.from(soup), px = new Float64Array(3), py = new Float64Array(3), pz = new Float64Array(3);
  for (const from of shore.from) {
    view.position.set(from[0], from[1], from[2]); view.lookAt(from[3], from[4], from[5]); view.updateMatrixWorld(true); view.updateProjectionMatrix();
    clip.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse); const e = clip.elements;
    id.fill(-1); depth.fill(Infinity);
    for (let t = 0; t < owner.length; t++) {
      let behind = false;
      for (let k = 0; k < 3; k++) {
        const o = t * 9 + k * 3, x = points[o], y = points[o + 1], z = points[o + 2], w = e[3] * x + e[7] * y + e[11] * z + e[15];
        if (w < 1) { behind = true; break; }
        px[k] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * .5 + .5) * W; py[k] = (.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w * .5) * H; pz[k] = -1 / w;
      }
      if (behind) continue;
      const x0 = Math.max(0, Math.floor(Math.min(px[0], px[1], px[2]))), x1 = Math.min(W - 1, Math.ceil(Math.max(px[0], px[1], px[2]))), y0 = Math.max(0, Math.floor(Math.min(py[0], py[1], py[2]))), y1 = Math.min(H - 1, Math.ceil(Math.max(py[0], py[1], py[2])));
      const area = (px[1] - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (py[1] - py[0]); if (!area || x0 > x1 || y0 > y1) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const a = ((px[1] - x - .5) * (py[2] - y - .5) - (px[2] - x - .5) * (py[1] - y - .5)) / area, b = ((px[2] - x - .5) * (py[0] - y - .5) - (px[0] - x - .5) * (py[2] - y - .5)) / area, c = 1 - a - b;
        if (a < 0 || b < 0 || c < 0) continue;
        const d = a * pz[0] + b * pz[1] + c * pz[2], at = y * W + x; if (d < depth[at]) { depth[at] = d; id[at] = owner[t]; }
      }
    }
    // A tree by a few points of its crown, over whatever is built in front of it.
    trees.forEach((tree, n) => {
      if (shown[n]) return;
      for (const [dx, h, dz] of [[0, .95, 0], [0, .7, 0], [.25, .8, 0], [-.25, .8, 0], [0, .8, .25], [0, .8, -.25], [0, .4, 0]]) {
        const x = tree.at[0] + dx * tree.height, y = tree.at[1] + h * tree.height, z = tree.at[2] + dz * tree.height, w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w < 1) continue;
        const sx = Math.floor(((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * .5 + .5) * W), sy = Math.floor((.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w * .5) * H);
        if (sx >= 0 && sx < W && sy >= 0 && sy < H && -1 / w <= depth[sy * W + sx]) { shown[n] = true; break; }
      }
    });
    const here = new Map<number, number>(); for (const n of id) if (n >= 0) here.set(n, (here.get(n) ?? 0) + 1);
    for (const [n, c] of here) if (c > most[n]) most[n] = c;
  }
  return { most, trees: shown };
}
