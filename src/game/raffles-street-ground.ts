/**
 * Raffles Place's streets at street level, as the CBD's are (Robinson Road and Raffles Place photographs, 2024 and
 * 2026): carriageways a kerb below the pavements, kerbs painted in black and white blocks on some streets and grey on
 * others, a planted verge of hedges and trees behind the kerb on some, granite pavers or plain concrete footways,
 * double yellow lines, gully gratings at the kerb, and zebra crossings with dropped kerbs, tactile tiles and yellow
 * zigzags where walks and the square meet a street.
 *
 * Built as a handful of merged meshes; the pavement level meshes are marked as ground paving so the ground cover
 * leaves their levels alone. Which street does what is in raffles-layout (`RafflesStreetFinish`, `RAFFLES_CROSSINGS`).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { smoothPlanLine, type PlanPoint } from './level-plan';
import { createRoadField } from './road-field';
import { cutBands, flatGeometry, joinCuts, kerbFaceGeometry, meshTriangles, outlineTriangles, type FlatTriangles } from './kerbed-ground';
import { accelerateMeshRaycast } from './mesh-raycast';
import { boundedRaycast } from './ray-bounds-tree';
import {
  CROSSING, RAFFLES_CROSSINGS, RAFFLES_GREENS, RAFFLES_LAND, RAFFLES_ROADS, RAFFLES_ROAD_DROP, crossingFrame, insideRafflesWater, rafflesCarriageway,
  rafflesCarriageways, rafflesCrossingAt, rafflesKerbDrop, rafflesRoadLine, stations, type RafflesCrossing,
} from './raffles-layout';

/** The level the ground cover lays the district's broad ground at, and the carriageway a kerb below it. */
export const PAVE = -0.018, ROAD = PAVE - RAFFLES_ROAD_DROP;
/** Kerb stones, the planted verge behind them and the footway, measured out from the kerb line. */
const KERB_STONE = .3, VERGE = 1.5, FOOTWAY = 3;
/** Double yellow lines: two 0.1 m lines, the nearer 0.45 m out from the kerb. */
const YELLOW = [[.45, .55], [.65, .75]] as const;
const CUT = 2, GRATING_STEP = 12, TREE_STEP = 12;

const linear = (hex: string) => new THREE.Color(hex).toArray() as [number, number, number];
const COLORS = {
  kerb: linear('#a9a8a2'), concrete: linear('#b6b5af'), soil: linear('#5d4c3b'), white: linear('#e9e7d8'), yellow: linear('#e2b52e'), tactile: linear('#dcae2a'),
  iron: linear('#24282a'), hedge: [linear('#3e6a33'), linear('#4a7a3b'), linear('#365f2e'), linear('#52813f')],
};
const hash = (x: number, z: number) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };

/** Triangles of the two strips running beside a line, from `inner` to `outer` metres out on each side: a quad for
 * each step of the line, so they are already short where they are cut. */
function besideLine(line: readonly PlanPoint[], inner: number, outer: number): FlatTriangles {
  const normal = line.map((_, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [-dz / l, dx / l] as const;
  });
  const out: FlatTriangles = [];
  for (const side of [1, -1]) for (let i = 1; i < line.length; i++) {
    const at = (j: number, w: number) => [line[j][0] + normal[j][0] * side * w, line[j][1] + normal[j][1] * side * w];
    const a = at(i - 1, inner), b = at(i, inner), c = at(i, outer), d = at(i - 1, outer);
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return out;
}

/** A point `along` metres down a crossing's street from it, following the street's line, and `across` out from it. */
function onStreet(c: RafflesCrossing, along: number, across: number) {
  const line = rafflesRoadLine(RAFFLES_ROADS.find(r => r.id === c.road)!);
  // Where the crossing sits on the line, then walk from there.
  let at = 0, best = Infinity, walked = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az), t = Math.max(0, Math.min(1, ((c.x - ax) * (bx - ax) + (c.z - az) * (bz - az)) / (l * l)));
    const d = Math.hypot(c.x - ax - (bx - ax) * t, c.z - az - (bz - az) * t); if (d < best) { best = d; at = walked + t * l; }
    walked += l;
  }
  // The crossing's own direction is the line's where it sits (raffles-layout), so along runs with the line.
  const target = Math.max(0, Math.min(walked, at + along)); walked = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az);
    if (walked + l >= target || i === line.length - 1) {
      const t = Math.min(1, (target - walked) / l), tx = (bx - ax) / l, tz = (bz - az) / l;
      return [ax + (bx - ax) * t - tz * across, az + (bz - az) * t + tx * across] as const;
    }
    walked += l;
  }
  return [c.x, c.z] as const;
}

/** A flat rectangle in a frame: centre, direction along it, half lengths along and across. Two triangles. */
function quad(out: number[], x: number, z: number, tx: number, tz: number, halfAlong: number, halfAcross: number) {
  const nx = -tz, nz = tx, p = (u: number, v: number) => [x + tx * u + nx * v, z + tz * u + nz * v];
  out.push(...p(-halfAlong, -halfAcross), ...p(halfAlong, -halfAcross), ...p(halfAlong, halfAcross), ...p(-halfAlong, -halfAcross), ...p(halfAlong, halfAcross), ...p(-halfAlong, halfAcross));
}

/** Granite pavers on a canvas, when there is a document to draw on; headless copies of the district go without. */
function paverTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'), size = 2.4, px = 512, s = px / size; canvas.width = canvas.height = px;
  const g = canvas.getContext('2d'); if (!g) return null;
  g.fillStyle = '#6a6a67'; g.fillRect(0, 0, px, px);
  // 600 by 300 granite in a stretcher bond, a few greys and the odd darker stone, 6 mm joints.
  const tones = ['#a9aaa6', '#a0a19d', '#b3b3ae', '#a5a6a2', '#91928f'];
  for (let row = 0; row * .3 < size; row++) for (let col = -1; col * .6 < size; col++) {
    g.fillStyle = tones[Math.floor(hash(row * 7.3, col * 3.1) * tones.length)];
    g.fillRect(((col + (row % 2) * .5) * .6) * s + 1.5, row * .3 * s + 1.5, .6 * s - 3, .3 * s - 3);
  }
  const texture = new THREE.CanvasTexture(canvas); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}
/** Black and white kerb paint, a metre a block along the kerb (the texture's two texels). */
function kerbPaint() {
  const texture = new THREE.DataTexture(new Uint8Array([40, 42, 43, 255, 231, 230, 223, 255]), 2, 1);
  texture.magFilter = texture.minFilter = THREE.NearestFilter; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true;
  return texture;
}

/**
 * The geometry built the first time, kept for the next: the streets are fixed, and cutting them is most of the cost
 * of building the district. Each build gets its own copies of the arrays.
 */
const saved = new Map<string, [string, Float32Array, number][]>();
let placed: { trees: { x: number; z: number; species: number }[]; bollards: { x: number; z: number }[] } | undefined;
function remembered(name: string, make: () => THREE.BufferGeometry) {
  const kept = saved.get(name);
  if (kept) { const geometry = new THREE.BufferGeometry(); for (const [key, array, size] of kept) geometry.setAttribute(key, new THREE.BufferAttribute(array.slice(), size)); return geometry; }
  const geometry = make();
  saved.set(name, Object.entries(geometry.attributes).map(([key, a]) => [key, (a.array as Float32Array).slice(), a.itemSize]));
  return geometry;
}

export interface RafflesStreetKit {
  scene: THREE.Scene;
  geo: <T extends THREE.BufferGeometry>(geometry: T) => T;
  material: (material: THREE.Material) => void;
  texture: (texture: THREE.Texture) => void;
}

/**
 * Lays the streets' ground into the scene. Walks and other paving laid on the pavement are handed over with
 * `addPaving` and become part of the pavers; `finish` builds them and hands back what the scene places itself
 * (verge trees and crossing bollards, which have colliders) and an undo for the raycast broadphases.
 */
export function buildRafflesStreetGround(kit: RafflesStreetKit, materials: { tarmac: THREE.Material }) {
  const field = rafflesCarriageways(), dense: THREE.Mesh[] = [];
  const material = <T extends THREE.Material>(m: T) => { kit.material(m); return m; };
  const texture = <T extends THREE.Texture>(t: T) => { kit.texture(t); return t; };
  const add = (geometry: THREE.BufferGeometry, m: THREE.Material, paving = true, parent: THREE.Object3D = kit.scene, hit = true) => {
    const mesh = new THREE.Mesh(kit.geo(geometry), m); mesh.receiveShadow = true; if (paving) mesh.userData.groundPaving = true;
    if (hit) dense.push(mesh); else mesh.raycast = boundedRaycast(() => {});
    parent.add(mesh); return mesh;
  };
  const offset = (m: THREE.MeshStandardMaterial, order: number) => { m.polygonOffset = true; m.polygonOffsetFactor = -order; m.polygonOffsetUnits = -order * 4; return m; };
  // Ground that is not flat (a dropped kerb) is cut finer and laid on its slope.
  const boxes = RAFFLES_CROSSINGS.map(c => {
    const r = Math.hypot(CROSSING.half + CROSSING.flare, c.half + CROSSING.reach) + 1;
    return [c.x - r, c.z - r, c.x + r, c.z + r] as const;
  });
  const fine = (minX: number, minZ: number, maxX: number, maxZ: number) => boxes.some(([x0, z0, x1, z1]) => maxX > x0 && minX < x1 && maxZ > z0 && minZ < z1);
  const lift = rafflesKerbDrop;
  const world = (x: number, z: number) => [x / 2.4, z / 2.4] as const;
  /** The street whose kerb is nearest a point; -1 where none is near. */
  const street = (x: number, z: number) => field.nearest(x, z);
  /** How far along its street's line a point lies, for the kerb paint's blocks. */
  const lines = RAFFLES_ROADS.map(road => {
    const line = rafflesRoadLine(road), walked = [0];
    for (let i = 1; i < line.length; i++) walked.push(walked[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    return { line, walked };
  });
  const along = (road: number, x: number, z: number) => {
    const { line, walked } = lines[road]; let best = Infinity, at = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) { best = d; at = walked[i - 1] + t * Math.sqrt(l); }
    }
    return at;
  };

  // Tarmac kerb to kerb, a kerb down, with its own bed under it.
  add(remembered('tarmac', () => {
    const parts = RAFFLES_ROADS.flatMap(road => { const t = outlineTriangles(rafflesCarriageway(road)); return [flatGeometry(t, ROAD), flatGeometry(t, ROAD - .04)]; });
    const merged = mergeGeometries(parts, false)!; parts.forEach(part => part.dispose()); return merged;
  }), materials.tarmac);

  // The land, cut into bands along the kerb line: carriageway, the two yellow lines, the kerb stones, and the rest.
  // Worked out only when the geometry has not been kept from an earlier build.
  let cutLand: { stones: FlatTriangles; rest: FlatTriangles; kerbLine: number[] } | undefined;
  const land = () => {
    if (cutLand) return cutLand;
    const cut = cutBands(outlineTriangles(RAFFLES_LAND), field, [0, KERB_STONE], { maxEdge: CUT, fine });
    // The kerb line, joined into straight runs, the carriageway on the right walking each; kept fine at crossings.
    return cutLand = { stones: cut.bands[1].triangles, rest: cut.bands[2].triangles, kerbLine: joinCuts(cut.cuts[0], .01, (x, z) => !!rafflesCrossingAt(x, z, .5)) };
  };
  const approach = (x: number, z: number) => RAFFLES_CROSSINGS.some(c => { const f = crossingFrame(c, x, z); return Math.abs(f.along) < CROSSING.half + 13 && Math.abs(f.across) < c.half + 1; });

  // The pavement everywhere else: plain concrete. Its depth bias is nil; it marks it as laid ground, which the
  // surface ownership pass leaves to the ground cover, as it does the paving laid on it. One piece with the quay
  // wall down to the river.
  add(remembered('concrete', () => {
    const shape = new THREE.Shape(); RAFFLES_LAND.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
    const extruded = new THREE.ExtrudeGeometry(shape, { depth: -PAVE + 2.504, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -2.504, 0);
    const sides = extruded.groups.find(g => g.materialIndex === 1)!, wall = new THREE.BufferGeometry();
    for (const name of ['position', 'normal'] as const) wall.setAttribute(name, new THREE.BufferAttribute((extruded.getAttribute(name).array as Float32Array).slice(sides.start * 3, (sides.start + sides.count) * 3), 3));
    extruded.dispose();
    // Not under the greens: concrete there would be paving under the lawn, and the ground cover grows no grass where
    // paving lies. Their outlines as the scene lays the turf.
    const greens = createRoadField(RAFFLES_GREENS.map(green => smoothPlanLine(green.outline, true, 5)));
    const open = cutBands(land().rest, greens, [0], { maxEdge: CUT, fine }).bands[1].triangles;
    const top = flatGeometry(open, PAVE, { lift }), merged = mergeGeometries([top, wall], false)!;
    top.dispose(); wall.dispose(); return merged;
  }), offset(material(new THREE.MeshStandardMaterial({ color: '#b6b5af', roughness: .88 })), 0));

  // Footways of pavers along the streets that have them, out past the verge where there is one; the verge's
  // soil, and pavers in its place at a crossing. A strip belongs to its own street: where it runs on past a
  // junction into another's, that street's is kept.
  const paving: FlatTriangles = [], soil: FlatTriangles = [];
  if (!saved.has('pavers')) RAFFLES_ROADS.forEach((road, index) => {
    const line = rafflesRoadLine(road), half = road.width / 2;
    const own = (triangles: FlatTriangles, into: (t: number[]) => void) => {
      for (let o = 0; o < triangles.length; o += 6) {
        const t = triangles.slice(o, o + 6), x = (t[0] + t[2] + t[4]) / 3, z = (t[1] + t[3] + t[5]) / 3, near = street(x, z);
        if (near === -1 || near === index) into(t);
      }
    };
    const strips = (inner: number, outer: number) => cutBands(besideLine(line, half + inner, half + outer), field, [KERB_STONE], { maxEdge: CUT, fine }).bands[1].triangles;
    if (road.verge) {
      own(strips(KERB_STONE, KERB_STONE + VERGE), t => {
        const x = (t[0] + t[2] + t[4]) / 3, z = (t[1] + t[3] + t[5]) / 3;
        if (rafflesCrossingAt(x, z, .5) || insideRafflesWater(x, z)) paving.push(...t); else soil.push(...t);
      });
      if (road.footway === 'pavers') own(strips(KERB_STONE + VERGE, KERB_STONE + VERGE + FOOTWAY), t => paving.push(...t));
    } else if (road.footway === 'pavers') own(strips(KERB_STONE, KERB_STONE + FOOTWAY), t => paving.push(...t));
  });

  // Kerb stones, their face down to the road and the verges' soil: one piece, painted black and white in metre
  // blocks along the streets that have it (a texture of two texels), grey elsewhere.
  {
    const painted = (x: number, z: number) => { const s = street(x, z); return s >= 0 && RAFFLES_ROADS[s].kerb === 'painted' ? s : -1; };
    const uv = (x: number, z: number) => { const s = painted(x, z); return s >= 0 ? [along(s, x, z) / 2, .5] as const : [.75, .5] as const; };
    const color = (_t: number, x: number, z: number) => painted(x, z) >= 0 ? [1, 1, 1] as const : COLORS.kerb;
    const m = offset(material(new THREE.MeshStandardMaterial({ vertexColors: true, map: texture(kerbPaint()), roughness: .82, side: THREE.FrontSide })), 3);
    add(remembered('kerbs', () => {
      const top = flatGeometry(land().stones, PAVE, { lift, uv, color });
      const face = kerbFaceGeometry(land().kerbLine, (x, z) => PAVE + lift(x, z), ROAD, { uv, color });
      const bed = flatGeometry(soil, PAVE, { lift, uv: () => [.75, .5], color: () => COLORS.soil });
      const merged = mergeGeometries([top, face, bed], false)!; top.dispose(); face.dispose(); bed.dispose(); return merged;
    }), m);
  }

  // Paint on the road: double yellow lines (left off on a crossing's approach), the centre line, zebras, zigzags,
  // tactile tiles on the crossings' landings, and gully gratings at the kerb. One piece, coloured by the corner.
  const roadPaint = remembered('paint', () => {
  const paint: { triangles: number[]; color: readonly [number, number, number] }[] = [];
  {
    // The double yellow lines follow the kerb line out onto the road; a crossing's approach has zigzags instead.
    const lines: number[] = [];
    const kerbLine = land().kerbLine;
    for (let o = 0; o < kerbLine.length; o += 4) {
      const [ax, az, bx, bz] = kerbLine.slice(o, o + 4), l = Math.hypot(bx - ax, bz - az), rx = (bz - az) / l, rz = -(bx - ax) / l;
      const mx = (ax + bx) / 2 + rx * .6, mz = (az + bz) / 2 + rz * .6;
      if (approach(mx, mz) || !field.inside(mx, mz)) continue;
      for (const [near, far] of YELLOW) lines.push(ax + rx * near, az + rz * near, bx + rx * near, bz + rz * near, bx + rx * far, bz + rz * far, ax + rx * near, az + rz * near, bx + rx * far, bz + rz * far, ax + rx * far, az + rz * far);
    }
    paint.push({ triangles: lines, color: COLORS.yellow });
  }
  {
    const dashes: number[] = [];
    for (const road of RAFFLES_ROADS) for (const p of stations(rafflesRoadLine(road), 9, 4)) {
      if (approach(p.x, p.z) && RAFFLES_CROSSINGS.some(c => Math.hypot(c.x - p.x, c.z - p.z) < CROSSING.half + 2)) continue;
      quad(dashes, p.x, p.z, Math.cos(p.yaw), -Math.sin(p.yaw), 1.7, .08);
    }
    paint.push({ triangles: dashes, color: COLORS.white });
  }
  const zebras: number[] = [], zigzags: number[] = [], tactile: number[] = [];
  for (const c of RAFFLES_CROSSINGS) {
    const nx = -c.tz, nz = c.tx, at = (u: number, v: number) => [c.x + c.tx * u + nx * v, c.z + c.tz * u + nz * v] as const;
    for (let v = -c.half + .7; v < c.half - .4; v += 1) { const [x, z] = at(0, v + .25); quad(zebras, x, z, c.tx, c.tz, CROSSING.half, .25); }
    for (const side of [-1, 1]) {
      const [x, z] = at(0, side * (c.half + CROSSING.landing / 2)); quad(tactile, x, z, c.tx, c.tz, CROSSING.half, CROSSING.landing / 2);
      // The zigzags follow the street's own line, which can bend over their length.
      for (const dir of [-1, 1]) for (let i = 0; i < 9; i++) {
        const [ax, az] = onStreet(c, dir * (CROSSING.half + 1 + i * 1.2), side * (c.half - (i % 2 ? .75 : .35)));
        const [bx, bz] = onStreet(c, dir * (CROSSING.half + 1 + (i + 1) * 1.2), side * (c.half - (i % 2 ? .35 : .75))), l = Math.hypot(bx - ax, bz - az);
        quad(zigzags, (ax + bx) / 2, (az + bz) / 2, (bx - ax) / l, (bz - az) / l, l / 2 + .05, .05);
      }
    }
  }
  paint.push({ triangles: zebras, color: COLORS.white }, { triangles: zigzags, color: COLORS.yellow }, { triangles: tactile, color: COLORS.tactile });
  {
    const gratings: number[] = [];
    RAFFLES_ROADS.forEach((road, index) => {
      for (const p of stations(rafflesRoadLine(road), GRATING_STEP, 6)) for (const side of [-1, 1]) {
        const tx = Math.cos(p.yaw), tz = -Math.sin(p.yaw), x = p.x - tz * side * (road.width / 2 - .22), z = p.z + tx * side * (road.width / 2 - .22);
        // Only along a straight run of its own kerb: not in a junction, not on a crossing's approach.
        if (street(x, z) !== index || Math.abs(field.signed(x, z) + .22) > .06 || approach(x, z)) continue;
        quad(gratings, x, z, tx, tz, .45, .2);
      }
    });
    paint.push({ triangles: gratings, color: COLORS.iron });
  }
  const parts = paint.filter(p => p.triangles.length).map(p => flatGeometry(p.triangles, ROAD + .002, { color: () => p.color }));
  const merged = mergeGeometries(parts, false)!; parts.forEach(part => part.dispose()); return merged;
  });
  // Paint lies on the tarmac, which a shot finds; it is not looked for itself.
  add(roadPaint, offset(material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 })), 7), true, kit.scene, false);

  // Hedges along the verges: a low clipped hedge of shrubs, lumpy on top, broken at crossings and junctions, with a
  // tree in it every so often. Under a group of their own, so the ground cover does not take them for paving. The
  // land's bed rides in the same piece (below).
  const trees: { x: number; z: number; species: number }[] = placed?.trees ?? [], bollards: { x: number; z: number }[] = placed?.bollards ?? [];
  const hedges = remembered('hedges', () => {
    const positions: number[] = [], colors: number[] = [], mid = KERB_STONE + VERGE / 2;
    RAFFLES_ROADS.forEach((road, index) => {
      if (!road.verge) return;
      for (const side of [-1, 1]) {
        let run: { x: number; z: number; tx: number; tz: number; h: number }[] = [];
        const flush = () => {
          for (let i = 1; i < run.length; i++) hedge(positions, colors, run[i - 1], run[i], i === 1, i === run.length - 1);
          run = [];
        };
        for (const p of stations(rafflesRoadLine(road), 1)) {
          const tx = Math.cos(p.yaw), tz = -Math.sin(p.yaw), x = p.x - tz * side * (road.width / 2 + mid), z = p.z + tx * side * (road.width / 2 + mid);
          const ok = street(x, z) === index && Math.abs(field.signed(x, z) - mid) < .2 && !rafflesCrossingAt(x, z, 1) && !insideRafflesWater(x, z)
            && x > -288 && x < 288 && z > -132 && z < 263;
          if (!ok) { flush(); continue; }
          run.push({ x, z, tx, tz, h: .45 + hash(x, z) * .2 });
          if (Math.round(p.at) % TREE_STEP === 6) trees.push({ x, z, species: Math.floor(hash(z, x) * 3) });
        }
        flush();
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    // The land's bed a little under the road, in the same piece: a hairline where a surface is cut round paint or
    // kerb stones then shows the pavement's colour and not the sky. It is here because the ground cover does not read
    // this piece; laid in with the paving it would count as paving under every lawn.
    const bed = flatGeometry(outlineTriangles(RAFFLES_LAND), ROAD - .08, { color: () => COLORS.concrete }), merged = mergeGeometries([geometry, bed], false)!;
    geometry.dispose(); bed.dispose(); return merged;
  });
  {
    const group = new THREE.Group(); group.name = 'Verge hedges'; kit.scene.add(group);
    // A shot goes through a hedge, as it does through grass.
    const mesh = add(hedges, material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })), false, group, false); mesh.castShadow = true;
    // Nor does it close the air above it, or count as cover: no bounds for the flight and cover passes, which
    // would otherwise take its district-wide box for one solid block.
    mesh.userData.flightBounds = [];
  }
  // Two bollards either side of each crossing, on the footway by the kerb.
  if (!placed) for (const c of RAFFLES_CROSSINGS) for (const side of [-1, 1]) for (const dir of [-1, 1]) {
    const u = dir * (CROSSING.half + CROSSING.flare + .5), v = side * (c.half + .6);
    bollards.push({ x: c.x + c.tx * u - c.tz * v, z: c.z + c.tz * u + c.tx * v });
  }

  return {
    /** Paving laid on the pavement elsewhere (walks, courts, aprons): pavers too, cut back to the kerb. */
    addPaving(geometry: THREE.BufferGeometry) { if (!saved.has('pavers')) paving.push(...cutBands(meshTriangles(geometry).triangles, field, [0], { maxEdge: CUT, fine }).bands[1].triangles); geometry.dispose(); },
    /** A flat piece of something else laid on the pavement (lawns), cut back to the kerb and laid on any slope. */
    offRoad(name: string, geometry: THREE.BufferGeometry) {
      const cut = remembered(name, () => {
        const { triangles, heights } = meshTriangles(geometry), cut = cutBands(triangles, field, [0], { maxEdge: CUT, fine, tags: heights }).bands[1];
        return flatGeometry(cut.triangles, t => cut.tags[t], { lift });
      });
      geometry.dispose(); return cut;
    },
    finish() {
      const pavers = paverTexture(); if (pavers) texture(pavers);
      const m = offset(material(new THREE.MeshStandardMaterial({ color: pavers ? '#ffffff' : '#a6a7a3', map: pavers, roughness: .85 })), 2);
      add(remembered('pavers', () => flatGeometry(paving, PAVE, { lift, uv: world })), m);
      placed = { trees, bollards };
      // Shots find the dense ground through a triangle broadphase, as the ground cover's own paving does: built the
      // first time a ray comes near, so a district that is only looked at does not pay for it.
      const undo = dense.filter(mesh => mesh.geometry.getAttribute('position').count > 300).map(mesh => {
        const own = mesh.raycast; let built: (() => void) | undefined;
        mesh.raycast = boundedRaycast((raycaster, hits) => { mesh.raycast = own; built = accelerateMeshRaycast(mesh); mesh.raycast(raycaster, hits); });
        return () => built?.();
      });
      return { trees, bollards, dispose: () => undo.forEach(u => u()) };
    },
  };
}


/** One metre of hedge between two stations: a rounded mound in cross-section, capped at the ends of a run. */
function hedge(positions: number[], colors: number[], a: { x: number; z: number; tx: number; tz: number; h: number }, b: typeof a, start: boolean, end: boolean) {
  const profile = [[-.6, 0], [-.52, .55], [-.3, 1], [.3, 1], [.52, .55], [.6, 0]] as const;
  const ring = (p: typeof a) => profile.map(([w, h]) => [p.x - p.tz * w * (1 + (p.h - .55)), PAVE + h * p.h, p.z + p.tx * w * (1 + (p.h - .55))] as const);
  const ra = ring(a), rb = ring(b), color = COLORS.hedge[Math.floor(hash(a.x * .3, a.z * .3) * COLORS.hedge.length)];
  const tri = (p: readonly number[], q: readonly number[], r: readonly number[]) => { positions.push(...p, ...q, ...r); for (let i = 0; i < 3; i++) colors.push(...color); };
  for (let i = 0; i + 1 < profile.length; i++) { tri(ra[i], rb[i], rb[i + 1]); tri(ra[i], rb[i + 1], ra[i + 1]); }
  // Ends face out of the run; their winding follows the run's direction.
  if (start) for (let i = 1; i + 1 < profile.length; i++) tri(ra[0], ra[i + 1], ra[i]);
  if (end) for (let i = 1; i + 1 < profile.length; i++) tri(rb[0], rb[i], rb[i + 1]);
}

export type { RafflesCrossing };
