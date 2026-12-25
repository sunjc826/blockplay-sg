import { takeAllSteps } from './district-standby';
import { clearOfPassages } from './passages';
import { leafShape } from './tree-wind';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { addGardenStoneDetail, fitStoneBoxUVs } from './garden-stone-detail';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces, type VerticalPlace } from './vertical-places';
import { stageCanopy, stageTree } from './stage-props';
import { BOTANIC_GARDENS_STAMPS } from '../data/region-stamps';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { BOTANIC_STREETS, BOTANIC_KERBED, BOTANIC_STREET_LAND, BOTANIC_STREET_RUN } from './botanic-gardens-streets';
import { streetGroundSteps } from './street-ground';
import { streetKeepClear } from './street-furniture';
import { arenaPoints } from './heartland-streets';
import { lazyRaycast } from './heartland-street-ground';
import { PALM_SPECS } from './palm-species';
import type { PlanPoint } from './level-plan';
import {
  BOTANIC_EDGE, insideBotanicEdge, BOTANIC_EXTENT, BOTANIC_PADS, BOTANIC_RING, STAGE_ISLET, SWAN_ISLAND, SWAN_LAKE, SYMPHONY_LAKE, LAKE_SURFACE, WATERFALL_TOP,
  botanicGroundHeight as ground, buildBotanicGround, distanceToRing, inLake, lakeSpans, type GroundRibbon,
} from './botanic-gardens-ground';
import {
  BOTANIC_GARDENS_BUILDINGS, BOTANIC_GARDENS_PATHS, BOTANIC_GROVES, BOTANIC_OUTCROPS, BOTANIC_RANGE, BOTANIC_ROOMS, BOTANIC_SHELTERS, CANOPY_WALK, COURT_AWNING, PALM_PLOTS, SOUND_TENT, SUN_ROCKERY, VALLEY_SHELTER, WEDDING_TENT,
  distanceToPaths, inRect, type Rect,
} from './botanic-gardens-layout';
export { BOTANIC_GARDENS_BUILDINGS, BOTANIC_GARDENS_PATHS } from './botanic-gardens-layout';

export const BOTANIC_GARDENS_SPAWN = { x: 56, z: 244, yaw: 0 };
/** The ground's height: the gardens' own, with the town roads round them a kerb below their pavements. */
export const BOTANIC_GARDENS_BOUNDS = { ...BOTANIC_EXTENT, groundHeight: (x: number, z: number) => ground(x, z) + BOTANIC_KERBED.height(x, z) };
const E = BOTANIC_EDGE;
const mapLine = (id: string) => BOTANIC_STREETS.find(s => s.id === id)!.line.filter(([x, z]) => x > BOTANIC_EXTENT.minX && x < BOTANIC_EXTENT.maxX && z > BOTANIC_EXTENT.minZ && z < BOTANIC_EXTENT.maxZ).map(([x, z]) => ({ x, z }));
export const BOTANIC_GARDENS_MAP_ROADS = [
  { points: mapLine('cluny-road') },
  { points: [{ x: -E.x, z: E.z }, { x: E.x, z: E.z }] },
  { points: [{ x: -E.x, z: E.z }, { x: -E.x, z: -E.z }] },
  { points: mapLine('bukit-timah-road') }, { points: mapLine('adam-road') }, { points: mapLine('nassim-road') },
  { points: BOTANIC_RING },
];
const hash = (x: number, z: number, salt = 0) => { const n = Math.sin(x * 127.1 + z * 311.7 + salt * 74.7) * 43758.5453; return n - Math.floor(n); };
/** An item of a list by a number that may be less than nothing. */
const pick = <T,>(list: readonly T[], n: number) => list[(Math.floor(n) % list.length + list.length) % list.length];
/** An opening in a wall: its middle along the wall, its width, and a door, an open window or a glazed one. */
type Opening = readonly [at: number, width: number, kind: 'door' | 'window' | 'glass'];
type Openings = { n?: readonly Opening[]; s?: readonly Opening[]; e?: readonly Opening[]; w?: readonly Opening[] };

/**
 * The Tanglin and Central cores of the Singapore Botanic Gardens, compressed to 430 m by 530 m. The hills, the valley,
 * the lakes and the landmarks come from the November 2026 plan; the curved paths, the garden rooms, the woods on the
 * lawns, the insides of the buildings and the canopy walk from the `garden-rooms` plan (src/plans/botanic-gardens-rooms.ts).
 * Trees, palms and herbs are the modelled species (plant-species.ts, palm-species.ts). Named places are stylised
 * counterparts, not surveys (docs/BOTANIC-GARDENS.md).
 */
export function buildBotanicGardensScene() { return takeAllSteps(buildBotanicGardensSteps()); }
/** `buildBotanicGardensScene`, able to stop between its parts. */
export function* buildBotanicGardensSteps() {
  const k = createSceneKit({ look: 'nature', background: '#cfe0d6', fogNear: 300, fogFar: 1050, shadow: { extent: 290, far: 760 }, module: true });
  const { scene, box, cylinder, blob, solid, mat, sign, plant } = k;
  const grass = mat('#7f9c5c'), asphalt = mat('#5b5d5c', .9), white = mat('#efe9da'), cream = mat('#e3d8bd'), ceiling = mat('#f3efe4');
  ceiling.emissive.set('#8d8779'); ceiling.emissiveIntensity = .55;
  const roof = mat('#7d4f3f'), slate = mat('#59625f'), timber = mat('#7b5d45'), rock = mat('#8f9186'), iron = mat('#3f4a47', .6, .3);
  const stone = mat('#b9b2a0'), soil = mat('#6b5440'), terracotta = mat('#b3684c'), canvas = mat('#f1ede2'), teal = mat('#2f6b62'), steel = mat('#aab2b2', .35, .6);
  const glass = mat('#a9cfc9', .15, .1); glass.transparent = true; glass.opacity = .38;
  const hedge = mat('#3c6b3b'), shrubs = [mat('#4d8040'), mat('#679647'), mat('#3f7138')], blooms = [mat('#b65aa6'), mat('#e6c64f'), mat('#e2dcea'), mat('#d9694a')], cactus = mat('#5d8a55');
  const pane = mat('#5d7b78', .3, .1); pane.userData.nightWindow = true;
  const shopGlass = mat('#6a8f9c', .24, .3); shopGlass.userData.nightShopWindow = ['souvenirs', 'cafe'];
  for (const m of [...shrubs, hedge, ...blooms]) m.userData.visualCover = true;
  // The plunge pool lies on the ground, so it is its own solid water; the lakes are seen into, over the beds cut in the terrain.
  const lake = k.water('#5d8f86', { choppiness: .7 }), plunge = k.water('#5d8f86', { choppiness: .5 }), falls = k.water('#9fc6c2', { falls: true });

  // The town roads round the gardens at street level (botanic-gardens-streets.ts): carriageways a kerb below their
  // pavements, with kerbs, verges, footways and road paint, running on past the map's edge.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [], ownRaycasts: (() => void)[] = [];
  const streets = yield* streetGroundSteps({ scene, geo: k.geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, BOTANIC_KERBED, {
    key: 'botanic-gardens', land: BOTANIC_STREET_LAND, tarmac: asphalt, base: ground,
  });
  // The plain beyond the graded ground, as a frame round it: nothing lies under the terrain, or the lake beds would stop at it.
  // Where the roads run on through it, it is cut back to their kerbs; past their run it is a plain box.
  {
    const R = BOTANIC_STREET_RUN, X = BOTANIC_EXTENT, rect = (x0: number, z0: number, x1: number, z1: number) => { const p = new THREE.Path(); p.moveTo(x0, -z0); p.lineTo(x1, -z0); p.lineTo(x1, -z1); p.lineTo(x0, -z1); p.closePath(); return p; };
    const shape = new THREE.Shape(rect(-R.x - 1, -R.z - 1, R.x + 1, R.z + 1).getPoints()); shape.holes.push(rect(X.minX, X.minZ, X.maxX, X.maxZ));
    const frame = new THREE.Mesh(k.geo(yield* streets.offRoadSteps('frame', new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, -.02, 0), false)), grass);
    // Its outline, with the carriageways out of it, is where grass grows.
    frame.userData.exactFootprint = true; frame.receiveShadow = true; scene.add(frame); ownRaycasts.push(lazyRaycast(frame));
    const [ox, oz] = [R.x + 1, R.z + 1];
    for (const [x, z, w, d] of [[-(ox + 450) / 2, 0, 450 - ox, 1000], [(ox + 450) / 2, 0, 450 - ox, 1000], [0, -(oz + 500) / 2, ox * 2, 500 - oz], [0, (oz + 500) / 2, ox * 2, 500 - oz]]) box(x, -.12, z, w, .2, d, grass);
  }
  const B = BOTANIC_GARDENS_BUILDINGS, plaza = BOTANIC_PADS.plaza;
  const FLOOR = '#cfc6ae', floor = (f: Rect, grow = 0, color = FLOOR): GroundRibbon => ({ points: [{ x: f.x - f.w / 2 - grow, z: f.z }, { x: f.x + f.w / 2 + grow, z: f.z }], width: f.d + grow * 2, color, square: true });
  const disc = (x: number, z: number, r: number, color: string, lift = .13): GroundRibbon => ({ points: [{ x: x - .1, z }, { x: x + .1, z }], width: r * 2, color, round: true, lift });
  const PATH = { avenue: ['#cbbd9c', '#a59a80'], garden: ['#d3c4a0', '#a89a7a'], forest: ['#9c8763', '#7d6c50'] } as const, gravel = '#c9b48c';
  // Everything paved is one mesh draped on the ground: the ring road, the paths' edgings and then the paths over it, then the floors.
  const ribbons: GroundRibbon[] = [{ points: BOTANIC_RING, width: 11, color: '#5b5d5c' },
    ...BOTANIC_GARDENS_PATHS.map((path): GroundRibbon => ({ points: path.points, width: path.width + .7, color: PATH[path.kind][1], round: true, lift: .075 })),
    ...BOTANIC_GARDENS_PATHS.map((path): GroundRibbon => ({ points: path.points, width: path.width, color: PATH[path.kind][0], round: true })),
    ...PALM_PLOTS.map(p => disc(p.x, p.z, 6.6, '#7a604a', .09)), disc(-60, 98, 5.5, FLOOR), disc(-156, -136, 7, FLOOR), disc(176, -168, 5, FLOOR), disc(-8, 168, 0, FLOOR),
    { points: [{ x: SUN_ROCKERY.x - 3, z: SUN_ROCKERY.z }, { x: SUN_ROCKERY.x + 3, z: SUN_ROCKERY.z }], width: SUN_ROCKERY.d, color: gravel, round: true, lift: .085 },
    { points: [{ x: 156, z: 63 }, { x: 160, z: 63 }], width: 12, color: PATH.forest[0], round: true, lift: .085 },
    floor(plaza), floor(B.botanyCentre), floor(B.botanyNorth), floor(B.holttum), floor(B.gallery, .6), floor(B.burkill, 2.5), floor(B.corner, 2.5), floor(B.coolHouse), floor(B.visitorCentre, 1), floor({ ...B.stage, z: B.stage.z + 2, d: B.stage.d + 4 }),
    floor({ ...B.bandstand, w: 12.4, d: 12.4 }), floor({ ...B.gazebo, w: 8, d: 8 }), floor({ x: 56, z: 243, w: 100, d: 12 }), floor(B.gingerCafe, 1), floor(B.orchidGate, 1), floor({ x: -62, z: -42, w: 16, d: 14 }), floor(B.mistHouse, .6),
    floor({ x: 172, z: 224, w: 34, d: 30 }, 0, '#b8b3a4'), floor({ x: 78, z: 191, w: 40, d: 21 }), ...BOTANIC_SHELTERS.map(f => floor(f, .3))].filter(r => r.width > .5);
  yield;
  const terrain = buildBotanicGround(ribbons, BOTANIC_KERBED); scene.add(terrain.mesh, terrain.kerbside!, terrain.paths);

  // Water. The drawn lake is an ellipse; its collision is rows of rectangles parted around the land in it.
  yield;
  for (const body of [SWAN_LAKE, SYMPHONY_LAKE]) {
    // Each its own shape, with its outline kept: the box round Symphony Lake takes in a stretch of Bukit Timah Road.
    const mesh = new THREE.Mesh(k.geo(new THREE.CylinderGeometry(1, 1, 1, 48).scale(body.rx, LAKE_SURFACE, body.rz)), lake); mesh.position.set(body.cx, LAKE_SURFACE / 2, body.cz); mesh.receiveShadow = true; mesh.userData.exactFootprint = true; scene.add(mesh);
    for (const span of lakeSpans(body)) k.obstacles.push({ ...span, maxY: .2 });
    yield;
  }

  // What everything is built from. Heights are the world's, so a piece on the hill says how high its foot is.
  const over = (scene.userData.traversalObstacles ??= []) as { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number; footprint?: { x: number; z: number }[]; supportsTop?: boolean }[];
  const extent = (x: number, z: number, w: number, d: number, yaw: number) => {
    if (!yaw) return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
    const c = Math.cos(yaw), s = Math.sin(yaw), footprint = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => ({ x: x + u * c + v * s, z: z - u * s + v * c }));
    return { minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), footprint };
  };
  /** Stops a walker from `y0` to `y1`, and holds up whoever jumps onto it unless `top` is false. Upstairs, `loft` keeps it off the floor below. */
  const stop = (x: number, z: number, w: number, d: number, y0: number, y1: number, yaw = 0, loft = false, top = true) => { (loft ? over : k.obstacles).push({ ...extent(x, z, w, d, yaw), minY: y0, maxY: y1, ...(top ? { supportsTop: true } : {}) }); };
  const piece = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material, yaw = 0, shadow = false) => k.freeform(() => { const mesh = box(x, y, z, w, h, d, m, scene, shadow); if (yaw) mesh.rotation.y = yaw; return mesh; });
  const round = (x: number, y: number, z: number, r: number, h: number, m: THREE.Material) => k.freeform(() => cylinder(x, y, z, r, h, m));
  /** Where a point `u` along and `v` across lies, from (x, z) turned by `yaw`. */
  const spot = (x: number, z: number, yaw: number, u: number, v: number) => [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)] as const;
  const post = (x: number, z: number, base: number, height: number, size: number, material: THREE.Material, loft = false) => { piece(x, base + height / 2, z, size, height, size, material, 0, true); stop(x, z, size, size, base - .4, base + height, 0, loft, false); };
  /** A wall along x or z from `from` to `to`, with its openings. A window's sill can be shot over; a glazed one is shut. */
  function wall(axis: 'x' | 'z', fixed: number, from: number, to: number, base: number, height: number, m: THREE.Material, openings: readonly Opening[] = [], loft = false, thick = .3) {
    const put = (a: number, b: number, y0: number, y1: number, material = m, t = thick) => { if (b - a > .05 && y1 - y0 > .02) piece(axis === 'x' ? (a + b) / 2 : fixed, base + (y0 + y1) / 2, axis === 'x' ? fixed : (a + b) / 2, axis === 'x' ? b - a : t, y1 - y0, axis === 'x' ? t : b - a, material, 0, true); };
    const bar = (a: number, b: number, h: number, top = false) => stop(axis === 'x' ? (a + b) / 2 : fixed, axis === 'x' ? fixed : (a + b) / 2, axis === 'x' ? b - a : thick, axis === 'x' ? thick : b - a, base - .3, base + h, 0, loft, top);
    let at = from;
    for (const [c, w, kind] of [...openings].sort((a, b) => a[0] - b[0])) {
      const a = Math.max(from, c - w / 2), b = Math.min(to, c + w / 2), head = Math.min(height, kind === 'door' ? 2.4 : 2.35);
      if (a - at > .05) { put(at, a, 0, height); bar(at, a, height); }
      put(a, b, head, height);
      if (kind === 'window') { put(a, b, 0, 1); bar(a, b, 1, true); }
      if (kind === 'glass') { put(a, b, 0, .5); put(a, b, .5, head, shopGlass, .12); bar(a, b, height); }
      at = b;
    }
    if (to - at > .05) { put(at, to, 0, height); bar(at, to, height); }
  }
  /** `n` openings evenly along a wall. */
  const row = (from: number, to: number, n: number, width: number, kind: Opening[2]): Opening[] => Array.from({ length: n }, (_, i) => [from + (to - from) * (i + .5) / n, width, kind]);
  function room(f: Rect, base: number, height: number, m: THREE.Material, openings: Openings, loft = false) {
    const [x0, x1, z0, z1] = [f.x - f.w / 2, f.x + f.w / 2, f.z - f.d / 2, f.z + f.d / 2];
    wall('x', z0 + .15, x0, x1, base, height, m, openings.n, loft); wall('x', z1 - .15, x0, x1, base, height, m, openings.s, loft);
    wall('z', x0 + .15, z0 + .3, z1 - .3, base, height, m, openings.w, loft); wall('z', x1 - .15, z0 + .3, z1 - .3, base, height, m, openings.e, loft);
  }
  /** A roof stops a flight and a climb, not a walk under it. */
  const shade = (f: Rect, y0: number, y1: number, grow = 0) => { over.push({ minX: f.x - f.w / 2 - grow, maxX: f.x + f.w / 2 + grow, minZ: f.z - f.d / 2 - grow, maxZ: f.z + f.d / 2 + grow, minY: y0, maxY: y1 }); };
  /** Two slopes meeting at a ridge along the longer side. */
  function pitched(f: Rect, eaves: number, material: THREE.Material, rise = 2.2, overhang = 1.4) {
    const alongX = f.w >= f.d, span = (alongX ? f.d : f.w) / 2 + overhang, length = (alongX ? f.w : f.d) + overhang * 2, angle = Math.atan2(rise, span);
    for (const side of [-1, 1]) {
      const slope = piece(f.x + (alongX ? 0 : side * span / 2), eaves + rise / 2, f.z + (alongX ? side * span / 2 : 0), alongX ? length : Math.hypot(span, rise), .25, alongX ? Math.hypot(span, rise) : length, material, 0, true);
      if (alongX) slope.rotation.x = side * angle; else slope.rotation.z = -side * angle;
    }
    piece(f.x, eaves + rise + .1, f.z, alongX ? length : .5, .25, alongX ? .5 : length, material);
    shade(f, eaves - .1, eaves + rise + .3, overhang);
  }
  /** An open, roofed pavilion on a ring of posts. */
  function pavilion(x: number, z: number, radius: number, posts: number, height: number) {
    const base = ground(x, z);
    for (let i = 0; i < posts; i++) { const a = (i + .5) / posts * Math.PI * 2; post(x + Math.cos(a) * radius, z + Math.sin(a) * radius, base, height, .3, white); }
    round(x, base + height + .15, z, radius + 1.3, .3, roof); round(x, base + height + .6, z, radius * .6, .6, roof); round(x, base + height + 1.2, z, radius * .22, .7, white);
    shade({ x, z, w: radius * 1.6, d: radius * 1.6 }, base + height, base + height + 1.5);
  }
  const signs = (text: string, x: number, y: number, z: number, w: number, h: number, yaw = 0, color = '#2f5a45') => { const panel = sign(text, x, y, z, w, h, color); panel.rotation.y = yaw; return panel; };

  // Garden furniture. Each stands on the ground where it is put.
  /** Walks a line in short pieces and builds each: skips a piece that would stand on a path. */
  function run(line: readonly PlanPoint[], build: (x: number, z: number, length: number, yaw: number, y: number) => void, gap = .9, step = 2.4, curved = false) {
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(length / step)), yaw = Math.atan2(-(bz - az), bx - ax);
      for (let j = 0; j < n; j++) {
        const at = (t: number) => [ax + (bx - ax) * t, az + (bz - az) * t] as const, [x, z] = at((j + .5) / n), ends = [at(j / n), at((j + 1) / n)];
        if ([[x, z], ...ends].some(p => distanceToPaths(p[0], p[1]) < gap)) continue;
        build(x, z, length / n + (curved ? .25 : 0), yaw, Math.min(...ends.map(p => ground(p[0], p[1]))));
      }
    }
  }
  /** A clipped hedge standing in a stone trough: the stone stops a round, the hedge above it only hides. */
  /** Leaves over the faces and the top of a clipped hedge, so that it reads as planting and not as a painted wall. */
  const clipped = (x: number, z: number, len: number, yaw: number, y: number, h: number, d: number) => {
    const n = Math.max(1, Math.round(len / .8));
    for (let i = 0; i < n; i++) { const [px, pz] = spot(x, z, yaw, ((i + .5) / n - .5) * len, 0), turn = hash(px, pz, 57); leafShape(k.freeform(() => { const leaves = blob(px, y, pz, len / n * 1.05, h * (.7 + turn * .08), d, hedge); leaves.rotation.y = yaw; return leaves; })); }
  };
  const hedgeRow = (line: readonly PlanPoint[], h = 1.9, curved = false) => run(line, (x, z, len, yaw, y) => {
    piece(x, y + .2, z, len + .03, 1.1, 1, stone, yaw, true); piece(x, y + .68 + (h - .76) / 2, z, len + .03, h - .8, .56, hedge, yaw, true); clipped(x, z, len, yaw, y + 1.3, h - .8, .62); stop(x, z, len, 1, y - .5, y + h, yaw, false, false);
  }, .9, 2.4, curved);
  /** A low box hedge, knee to waist high: something to crouch behind that stops nothing. */
  const edging = (line: readonly PlanPoint[], h = .8, curved = false) => run(line, (x, z, len, yaw, y) => { piece(x, y + h / 2 - .23, z, len + .03, h + .34, .42, hedge, yaw); clipped(x, z, len, yaw, y + h * .5, h * .86, .46); stop(x, z, len, .6, y - .5, y + h, yaw); }, .7, 2.4, curved);
  /** A garden wall of dressed stone with a coping, chest high to whoever stands above it. */
  const parapet = (line: readonly PlanPoint[], h = 1.05, curved = false) => run(line, (x, z, len, yaw, y) => {
    piece(x, y + h / 2 - .7, z, len, h + 1.4, .5, stone, yaw, true); piece(x, y + h + .06, z, len, .12, .7, cream, yaw); stop(x, z, len, .6, y - 1, y + h + .12, yaw);
  }, .8, 2.4, curved);
  /** A dwarf wall round a planted bed. */
  const edgingStone = (line: readonly PlanPoint[], h = .8) => run(line, (x, z, len, yaw, y) => { piece(x, y + h / 2 - .5, z, len, h + 1, .55, stone, yaw, true); stop(x, z, len, .55, y - .8, y + h, yaw); }, .7, 2.4, true);
  const ring = (cx: number, cz: number, rx: number, rz: number, from = 0, to = Math.PI * 2, n = 48): PlanPoint[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]; });
  const outline = (f: Rect): PlanPoint[] => [[f.x - f.w / 2, f.z - f.d / 2], [f.x + f.w / 2, f.z - f.d / 2], [f.x + f.w / 2, f.z + f.d / 2], [f.x - f.w / 2, f.z + f.d / 2], [f.x - f.w / 2, f.z - f.d / 2]];
  function bench(x: number, z: number, yaw = 0, y = ground(x, z), loft = false) {
    piece(x, y + .42, z, 1.9, .1, .5, timber, yaw); for (const u of [-.7, .7]) { const [px, pz] = spot(x, z, yaw, u, 0); piece(px, y + .16, pz, .12, .42, .46, iron, yaw); }
    const [bx, bz] = spot(x, z, yaw, 0, -.27); piece(bx, y + .72, bz, 1.9, .36, .08, timber, yaw); stop(x, z, 1.9, .6, y - .3, y + .5, yaw, loft);
  }
  function bin(x: number, z: number) { const y = ground(x, z); round(x, y + .4, z, .28, 1, teal); round(x, y + .93, z, .32, .1, iron); stop(x, z, .55, .55, y - .3, y + .98); }
  function lamp(x: number, z: number) { const y = ground(x, z); piece(x, y + 1.7, z, .14, 3.6, .14, iron, 0, true); piece(x, y + 3.5, z, .4, .5, .4, pane); piece(x, y + 3.82, z, .6, .14, .6, iron); stop(x, z, .3, .3, y - .3, y + 3.8, 0, false, false); }
  /** A species label on a short stake, and a map board under a little roof. */
  function label(x: number, z: number, yaw = 0) { const y = ground(x, z); piece(x, y + .3, z, .08, .8, .08, iron, yaw); const plate = piece(x, y + .74, z, .5, .3, .05, teal, yaw); plate.rotation.order = 'YXZ'; plate.rotation.x = -.5; }
  function board(x: number, z: number, yaw = 0) {
    const y = ground(x, z); for (const u of [-1, 1]) { const [px, pz] = spot(x, z, yaw, u, 0); piece(px, y + .95, pz, .14, 2.1, .14, timber, yaw); }
    piece(x, y + 1.35, z, 2, 1.1, .1, teal, yaw); const [fx, fz] = spot(x, z, yaw, 0, .07); piece(fx, y + 1.35, fz, 1.7, .85, .04, cream, yaw); piece(x, y + 2.1, z, 2.5, .12, .7, slate, yaw); stop(x, z, 2.2, .3, y - .3, y + 2.1, yaw, false, false);
  }
  /** A drinking tap on a stone post. */
  function tap(x: number, z: number) { const y = ground(x, z); piece(x, y + .4, z, .4, 1, .4, stone); round(x, y + .95, z, .26, .1, steel); stop(x, z, .5, .5, y - .3, y + 1); }
  function table(x: number, z: number, y = ground(x, z), loft = false, top = timber) {
    round(x, y + .74, z, .65, .08, top); round(x, y + .35, z, .08, .8, iron); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + hash(x, z) * 2; round(x + Math.cos(a) * 1.05, y + .24, z + Math.sin(a) * 1.05, .22, .5, terracotta); }
    stop(x, z, 1.5, 1.5, y - .2, y + .78, 0, loft);
  }
  function parasol(x: number, z: number) { const y = ground(x, z); table(x, z); piece(x, y + 1.5, z, .08, 2.4, .08, iron); const cap = round(x, y + 2.65, z, 1.6, .16, canvas); cap.castShadow = true; }
  /** A trough of flowers: waist high, stone below and blooms above. */
  function trough(x: number, z: number, w: number, d: number, yaw = 0, h = .8, colour = blooms[Math.floor(hash(x, z, 40) * 4)]) {
    if (d > w) { trough(x, z, d, w, yaw + Math.PI / 2, h, colour); return; }
    const y = Math.min(ground(...spot(x, z, yaw, -w / 2, 0)), ground(...spot(x, z, yaw, w / 2, 0)), ground(x, z)); piece(x, y + h / 2 - .25, z, w, h + .5, d, stone, yaw, true); piece(x, y + h + .02, z, w - .2, .1, d - .2, soil, yaw);
    for (let u = -w / 2 + .45; u < w / 2 - .2; u += .75) { const [px, pz] = spot(x, z, yaw, u, 0); leafShape(k.freeform(() => blob(px, y + h + .22, pz, .5, .34, Math.min(.5, d / 2), hash(px, pz) < .6 ? colour : shrubs[0]))); }
    stop(x, z, w, d, y - .5, y + h, yaw);
  }
  /** A shrub: leaves you can hide in and walk round, which stop nothing. */
  const shrub = (x: number, z: number, r: number, h: number, m: THREE.Material = shrubs[Math.floor(hash(x, z, 41) * 3)]) => { leafShape(k.freeform(() => blob(x, ground(x, z) + h * .42, z, r, h * .6, r, m))); };
  function cart(x: number, z: number, yaw: number) {
    const y = ground(x, z); piece(x, y + .62, z, 1.9, .5, 1, teal, yaw, true); piece(x, y + .9, z, 1.7, .16, .8, soil, yaw); for (const v of [-.55, .55]) { const [px, pz] = spot(x, z, yaw, -.4, v); const wheel = round(px, y + .34, pz, .34, .1, iron); wheel.rotation.set(Math.PI / 2, 0, yaw, 'YXZ'); wheel.rotation.y = yaw; }
    const [hx, hz] = spot(x, z, yaw, 1.2, 0); piece(hx, y + .75, hz, .7, .06, .7, iron, yaw); stop(x, z, 2, 1.1, y - .2, y + .98, yaw);
  }
  function rack(x: number, z: number, yaw = 0) {
    const y = ground(x, z); for (let i = -2; i <= 2; i++) { const [px, pz] = spot(x, z, yaw, i * .8, 0); piece(px, y + .4, pz, .08, .9, 1.2, steel, yaw); if (i % 2) { const [qx, qz] = spot(x, z, yaw, i * .8 + .2, 0); piece(qx, y + .62, qz, .1, .5, 1.5, i > 0 ? terracotta : teal, yaw); for (const v of [-.55, .55]) { const [wx, wz] = spot(x, z, yaw, i * .8 + .2, v); const wheel = round(wx, y + .36, wz, .34, .06, iron); wheel.rotation.order = 'YXZ'; wheel.rotation.set(0, yaw, Math.PI / 2); } } }
    stop(x, z, 4, 1.5, y - .2, y + .95, yaw);
  }
  const crate = (x: number, z: number, w: number, h: number, d: number, m: THREE.Material, y = ground(x, z), loft = false, yaw = 0) => { piece(x, y + h / 2, z, w, h, d, m, yaw, true); stop(x, z, w, d, y - .1, y + h, yaw, loft); };
  /** Four posts under a pitched roof, with a bench each side. */
  function shelter(f: Rect) {
    const base = ground(f.x, f.z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(f.x + sx * (f.w / 2 - .3), f.z + sz * (f.d / 2 - .3), base, 2.7, .25, timber);
    pitched(f, base + 2.7, roof, 1.5, .7); bench(f.x, f.z - f.d / 2 + 1, 0, base); bench(f.x, f.z + f.d / 2 - 1, Math.PI, base);
    wall('x', f.z - f.d / 2 + .3, f.x - f.w / 2 + .5, f.x + f.w / 2 - .5, base, .95, timber); label(f.x + f.w / 2 + .8, f.z);
  }
  const places: VerticalPlace[] = [];
  const lay = '#c9c1ab', deckColour = '#a07f58';

  // Tanglin Gate: the piers and the name over the way in, a map, bicycle racks and planters round the court.
  for (const x of [38, 74]) { piece(x, 1.6, 250, 1.2, 3.2, 1.2, cream, 0, true); stop(x, 250, 1.2, 1.2, 0, 3.2, 0, false, false); }
  for (const [x, z] of [[20, 240.5], [28, 252], [84, 240.5], [92, 252]] as const) { k.palm('footstool', x, z, 6 + hash(x, z) * 2); stop(x, z, .5, .5, 0, 6, 0, false, false); yield; }
  signs('SINGAPORE BOTANIC GARDENS · TANGLIN GATE', 56, 4.4, 250.7, 34, 2); board(70, 239.6); board(16, 236, .5);
  for (const [x, w] of [[24, 6], [44, 5], [68, 5], [88, 6]] as const) trough(x, 246.4, w, 1.2);
  rack(-12, 244, 0); rack(114, 243, 0); bench(34, 238.4, Math.PI); bench(78, 238, Math.PI); bin(37, 238.4); tap(81, 238);

  // The Botany Centre: two blocks raised over an open ground floor, with rooms upstairs and a bridge between them.
  const A = B.botanyCentre, N = B.botanyNorth, UP = 3.6, HIGH = 3.7;
  for (const f of [A, N]) {
    const alongX = f.w >= f.d, length = alongX ? f.w : f.d, breadth = alongX ? f.d : f.w, bays = Math.round(length / 8);
    for (let i = 0; i <= bays; i++) for (const side of [-1, 1]) {
      const along = -length / 2 + .6 + (length - 1.2) * i / bays, across = side * (breadth / 2 - .6);
      post(f.x + (alongX ? along : across), f.z + (alongX ? across : along), 0, 3.34, .6, cream);
    }
    piece(f.x, UP + HIGH + .15, f.z, f.w + 1.8, .3, f.d + 1.8, slate, 0, true); piece(f.x, UP + HIGH - .05, f.z, f.w - .4, .08, f.d - .4, ceiling); shade(f, UP + HIGH, UP + HIGH + .4, .8);
    for (const side of [-1, 1]) piece(f.x + (alongX ? 0 : side * (breadth / 2 + .5)), UP + 2.7, f.z + (alongX ? side * (breadth / 2 + .5) : 0), alongX ? length : 1, .12, alongX ? 1 : length, slate, 0, true);
  }
  // Under the first: a visitors' desk in the west room and a talks room in the east, with the way through between them.
  room({ x: 47, z: 214, w: 13, d: 17 }, 0, 3.3, white, { e: [[214, 3, 'door']], s: [[50.4, 3, 'door'], [43, 1.8, 'window']], w: row(207, 221, 3, 2.2, 'window'), n: [[47, 6, 'glass']] });
  room({ x: 85, z: 214, w: 13, d: 17 }, 0, 3.3, white, { w: [[214, 3, 'door']], n: [[81.6, 3, 'door'], [89.4, 1.8, 'window']], e: row(207, 221, 3, 2.2, 'window'), s: [[85, 6, 'glass']] });
  crate(46, 209.4, 5, 1.05, .9, timber); crate(42, 218, .7, 1.9, 5, timber); crate(45.4, 220.6, 3, 1.3, .7, timber); board(51.6, 209, -Math.PI / 2);
  crate(90, 209, 1.2, 1.05, 2.6, timber); for (const z of [212.4, 214.6, 216.8, 219]) for (const x of [82.6, 86.4]) bench(x, z, Math.PI);
  for (const [x, z] of [[58, 206], [74, 222]] as const) trough(x, z, 4.6, 1.1); bench(61, 223.4, 0); bench(71, 204.6, Math.PI); rack(66, 204.6); bin(57.4, 222.6); board(74.6, 206, 0);
  // Upstairs: a library, a room of specimen cases and the offices.
  const ends = row(204, 224, 4, 2.6, 'window');
  room(A, UP, HIGH, cream, { n: row(38, 94, 9, 3, 'window'), s: row(38, 94, 9, 3, 'window'), w: [[207, 2.6, 'window'], [214, 3.2, 'door'], [221, 2.6, 'window']], e: [[206, 3.6, 'door'], ...ends.slice(1)] }, true);
  wall('z', 56, 202.3, 225.7, UP, HIGH, white, [[208, 3, 'door'], [220, 3, 'door']], true); wall('z', 77, 202.3, 225.7, UP, HIGH, white, [[211, 3, 'door'], [222, 2.6, 'door']], true);
  for (const x of [42.5, 46, 49.5]) for (const z of [207.2, 220.8]) crate(x, z, .7, 2, 6, timber, UP, true); table(45, 214, UP, true); table(51, 214, UP, true);
  for (const [x, z] of [[61, 209], [67, 209], [73, 209], [64, 219], [70, 219]] as const) { crate(x, z, 2.6, .95, 1.1, timber, UP, true); piece(x, UP + 1.15, z, 2.5, .4, 1, glass); }
  for (const x of [81.5, 87.5]) for (const z of [213, 219.6]) { crate(x, z, 2.4, .76, 1.2, timber, UP, true); piece(x + .5, UP + 1, z, .7, .46, .06, iron); } crate(92.6, 219, .6, 1.9, 5, steel, UP, true);
  hedgeRow([[33, 179], [33, 206]]);
  // The north block: a store room and bicycles below, the herbarium's cabinets above.
  rack(122.8, 168, Math.PI / 2); rack(122.8, 175, Math.PI / 2);
  room({ x: 133.6, z: 169, w: 13, d: 13 }, 0, 3.3, white, { w: [[169, 3, 'door']], s: [[136, 3, 'door']], e: [[172.6, 2.2, 'window'], [165.4, 2.2, 'window']] }); crate(138.6, 169, .8, 1.9, 6, steel); crate(131, 164.6, 4, 1.1, 1, timber); crate(133, 190, 7, 1.1, 1, timber); trough(138, 180, 1.2, 6); trough(125, 186, 1.2, 5); bench(131, 180, Math.PI / 2); bin(129, 177.4);
  room(N, UP, HIGH, cream, { e: row(161, 199, 6, 3, 'window'), w: row(161, 199, 6, 3, 'window'), n: [[124.5, 2.6, 'window'], [132, 3.2, 'door'], [139.5, 2.6, 'window']], s: [[126, 3.6, 'door'], [132, 2.6, 'window'], [139, 2.6, 'window']] }, true);
  wall('x', 180, 120.3, 143.7, UP, HIGH, white, [[126, 3, 'door'], [138, 3, 'door']], true);
  for (const z of [165.4, 169.6, 173.8]) for (const x of [125.6, 137.4]) crate(x, z, 6.4, 2.1, .9, steel, UP, true);
  for (const z of [185, 190.5]) crate(132, z, 7, .95, 1.3, timber, UP, true); crate(141.6, 192, .7, 1.9, 7, timber, UP, true);
  for (const x of [101.5, 115.5]) for (const z of [204.4, 207.6]) post(x, z, 0, 3.34, .3, cream);
  places.push({ id: 'botany-centre', name: 'Botany Centre upper floors', note: 'Two blocks over an open ground floor, joined by a bridge over the forest walk; storey heights, stairs and rooms are authored.',
    floors: [{ id: 'library', x: A.x, z: A.z, y: UP, width: A.w, depth: A.d, rails: false, supports: false, color: lay }, { id: 'herbarium', x: N.x, z: N.z, y: UP, width: N.w, depth: N.d, rails: false, supports: false, color: lay },
      { id: 'bridge', x: 111, z: 206, y: UP, width: 34, depth: 4, supports: false, color: lay }, { id: 'bridge-end', x: 126, z: 202, y: UP, width: 4, depth: 4, supports: false, color: lay }],
    connections: [{ id: 'west-stair', from: { x: 28.6, y: 0, z: 214 }, to: { x: 38, y: UP, z: 214 }, width: 3, stairs: true, color: lay }, { id: 'north-stair', from: { x: 132, y: 0, z: 150.6 }, to: { x: 132, y: UP, z: 160 }, width: 3, stairs: true, color: lay }] });

  // Holttum Hall, an old two-storey bungalow, with its stair inside; and the green gallery beside it.
  const H = B.holttum, HUP = 3.3;
  room(H, 0, 3.3, white, { s: [[52, 3, 'door'], [46, 2, 'window']], n: [[52, 3, 'door'], [46, 2, 'window']], w: [[176, 3, 'door']], e: [[178.4, 2.2, 'window']] });
  room(H, HUP, 3.1, white, { s: row(44, 60, 4, 2, 'window'), n: row(44, 60, 4, 2, 'window'), w: row(170, 182, 3, 2.2, 'window'), e: row(170, 182, 3, 2.2, 'window') }, true); pitched(H, HUP + 3.1, roof, 2.4); piece(H.x, HUP + 3.06, H.z, H.w - .4, .08, H.d - .4, ceiling);
  crate(46, 179, 2.4, .95, 1.2, timber); piece(46, 1.15, 179, 2.3, .4, 1.1, glass); crate(46, 172.4, 2.4, .95, 1.2, timber); piece(46, 1.15, 172.4, 2.3, .4, 1.1, glass); crate(55.4, 176, .7, 1.9, 4, timber);
  crate(47, 176, 3.4, .76, 1.6, timber, HUP, true); crate(44, 171.4, 1.6, 1.9, .7, timber, HUP, true); crate(54.6, 181.6, 4, 1.9, .7, timber, HUP, true);
  places.push({ id: 'holttum-hall', name: 'Holttum Hall upstairs', note: 'The museum bungalow\'s upper floor and inside stair; authored.',
    floors: [{ id: 'floor', x: 50.55, z: H.z, y: HUP, width: 14.5, depth: H.d - .6, rails: false, supports: false, color: deckColour }, { id: 'landing', x: 59.25, z: 170.75, y: HUP, width: 2.9, depth: 2.9, supports: false, rails: false, color: deckColour }],
    connections: [{ id: 'stair', from: { x: 59.4, y: 0, z: 180.2 }, to: { x: 59.4, y: HUP, z: 172.2 }, width: 2.4, stairs: true, color: deckColour }] });
  piece(57.7, HUP + .5, 177.7, .1, 1, 10.6, timber); stop(57.7, 177.7, .2, 10.6, HUP, HUP + 1, 0, true);
  const Y = B.gallery;
  wall('x', Y.z - Y.d / 2, Y.x - Y.w / 2, Y.x + Y.w / 2, 0, 3.6, cream, [[74, 3, 'door'], [80, 3, 'window'], [86, 3, 'door']]); wall('x', Y.z + Y.d / 2, Y.x - Y.w / 2, Y.x + Y.w / 2, 0, 3.6, cream, [[72.6, 3, 'window'], [80, 4, 'door'], [87.4, 3, 'window']]);
  wall('z', Y.x - Y.w / 2 + .15, Y.z - Y.d / 2 + .15, Y.z + Y.d / 2 - .15, 0, 3.6, cream); wall('z', Y.x + Y.w / 2 - .15, Y.z - Y.d / 2 + .15, Y.z + Y.d / 2 - .15, 0, 3.6, cream, [[176, 3, 'door']]);
  piece(Y.x, 3.75, Y.z, Y.w + 2, .3, Y.d + 2, slate, 0, true); piece(Y.x, 4.05, Y.z, Y.w + 1.2, .4, Y.d + 1.2, hedge); shade(Y, 3.6, 4.2, 1);
  for (const x of [75.6, 84.4]) { crate(x, 176, .4, 2.3, 4.6, white); for (let v = -1.8; v < 2; v += .6) for (const y of [.6, 1.2, 1.8]) leafShape(k.freeform(() => blob(x + .32, y, 176 + v, .22, .34, .34, shrubs[Math.floor(hash(x + v, y) * 3)]))); }
  signs('GREEN GALLERY', 80, 3.1, 180.75, 7, .7);
  for (const [x, z, w, d] of [[92.6, 197, 1.2, 5], [70, 199.6, 5, 1.2]] as const) trough(x, z, w, d); bench(88, 184.4, Math.PI); bench(66.6, 199, 0); board(94, 187, -Math.PI / 2); tap(61, 199.4); bin(90.4, 184.2);

  // The lawn behind Holttum Hall is laid for a wedding: a marquee with its tables, rows of chairs and a flowered arch.
  {
    const T = WEDDING_TENT; for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) post(T.x + sx * (T.w / 2 - .2), T.z + sz * (T.d / 2 - .2), 0, 2.8, .16, white);
    pitched(T, 2.8, canvas, 1.8, .4); wall('x', T.z - T.d / 2, T.x - T.w / 2, T.x + T.w / 2, 0, 2.6, canvas, [[T.x, 3.4, 'door']], false, .12);
    for (const [x, z] of [[69.5, 134.4], [78.5, 134.4], [70.4, 138.2], [77.6, 138.2]] as const) table(x, z, 0, false, canvas); crate(74, 133.4, 3.6, .95, .8, canvas);
    for (const x of [59.5, 62.6, 65.7]) for (const side of [-1, 1]) { const z = 150 + side * 3; piece(x, .46, z, .5, .08, 3.4, canvas); piece(x + .22, .8, z, .06, .6, 3.4, canvas); for (const v of [-1.5, 0, 1.5]) piece(x, .2, z + v, .4, .44, .06, canvas); stop(x, z, .55, 3.4, 0, .5); }
    for (const v of [-1.4, 1.4]) { piece(55.6, 1.3, 150 + v, .16, 2.6, .16, white); stop(55.6, 150 + v, .3, .3, 0, 2.6, 0, false, false); for (let y = .5; y < 2.8; y += .55) leafShape(k.freeform(() => blob(55.6, y, 150 + v, .36, .34, .36, pick(blooms, Math.floor(y * 4) + 2)))); }
    piece(55.6, 2.65, 150, .16, .16, 3, white); for (let v = -1.2; v <= 1.3; v += .6) leafShape(k.freeform(() => blob(55.6, 2.7, 150 + v, .34, .3, .4, pick(blooms, Math.floor(v * 5) + 8))));
  }

  // The gardeners' yard in the south-east corner: a potting shed, a shade house, compost bays, a water tank and carts.
  {
    const P = B.pottingShed, S = B.shadeHouse;
    room(P, 0, 2.8, timber, { n: [[166.5, 2.4, 'door'], [173, 3, 'window']], w: [[234, 2, 'window']], e: [[234, 2.4, 'door']] }); pitched(P, 2.8, slate, 1.4, .7);
    crate(170.6, 236.4, 6, .95, .9, timber); crate(166, 236.6, 1.4, 1.8, .6, timber); for (let i = 0; i < 6; i++) round(168.4 + i * .8, 1.1, 236.4, .22, .3, terracotta);
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) post(S.x + sx * (S.w / 2 - .2), S.z + sz * (S.d / 2 - .2), 0, 3, .16, iron);
    piece(S.x, 3.08, S.z, S.w + .4, .1, S.d + .4, hedge, 0, true); shade(S, 3, 3.2); for (const x of [169.6, 173.8, 178.2, 182.4]) { crate(x, 216, 1.5, .8, 7, stone); for (let z = 213.2; z < 219.2; z += .9) { round(x, .95, z, .2, .3, terracotta); leafShape(k.freeform(() => blob(x, 1.35, z, .38, .4, .38, hash(x, z) < .4 ? blooms[Math.floor(hash(z, x) * 4)] : shrubs[Math.floor(hash(x, z) * 3)]))); } }
    for (let i = 0; i <= 3; i++) crate(158 + i * 3.6, 211.4, .4, 1.4, 3.4, stone); crate(163.4, 209.8, 11.2, 1.4, .4, stone); for (let i = 0; i < 3; i++) { k.freeform(() => blob(159.8 + i * 3.6, .3, 211.4, 1.5, .9, 1.4, soil)); stop(159.8 + i * 3.6, 211.3, 3, 2.6, 0, .9); }
    round(186.4, 1.5, 231, 1.5, 3, teal); round(186.4, 3.05, 231, 1.6, .16, iron); stop(186.4, 231, 2.7, 2.7, 0, 3.1, 0, false, false);
    cart(162, 224, .4); cart(168, 225, -1.2); cart(181, 226, 2.2); crate(178, 236, 2.4, 1.1, 1.4, timber); crate(181, 236.4, 1.6, 1.6, 1.4, timber); piece(159.6, .55, 229, 1.2, .3, 1.2, steel); round(159.6, .75, 229, .5, .6, teal); stop(159.6, 229, 1.2, 1.2, 0, 1.05);
    signs('GARDENERS\' YARD', 155.1, 1.7, 224, 4, .8, -Math.PI / 2); piece(155.2, 1.05, 224, .1, 2.1, 4.2, timber); stop(155.2, 224, .2, 4.2, 0, 2.1, 0, false, false);
    hedgeRow([[190, 209], [190, 239]]);
  }

  // The Bandstand on its hill, with a low rail round it and stands for a small band, and the gazebo on Swan Lake.
  pavilion(B.bandstand.x, B.bandstand.z, 5.4, 8, 3.4); pavilion(B.gazebo.x, B.gazebo.z, 3.2, 6, 2.8);
  {
    const [x, z] = [B.bandstand.x, B.bandstand.z], y = ground(x, z), P = ring(x, z, 5.4, 5.4, Math.PI / 8, Math.PI * 2 + Math.PI / 8, 8);
    for (let i = 0; i < 8; i++) { if (i % 2) continue; const [a, b] = [P[i], P[i + 1]], yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2; piece(cx, y + .5, cz, 3.8, .9, .14, white, yaw); stop(cx, cz, 3.8, .3, y - .2, y + .95, yaw); }
    for (const [dx, dz] of [[-1.8, -1.2], [0, -2], [1.8, -1.2]]) { piece(x + dx, y + .6, z + dz, .06, 1.2, .06, iron); const rest = piece(x + dx, y + 1.25, z + dz, .55, .4, .05, iron); rest.rotation.x = -.4; }
    piece(x, y + .3, z + 1.6, 1.4, .6, .5, timber); stop(x, z + 1.6, 1.4, .5, y - .2, y + .6);
    for (const [bx, bz, yaw] of [[-12, 80, .8], [11, 100, -2.3], [-10, 101, 2.4], [10, 79, -.8]] as const) bench(bx, bz, yaw); label(13, 86);
  }
  for (const [x, z, yaw] of [[-110, 236.4, Math.PI], [-90, 236.4, Math.PI], [-120, 142.6, 0], [-90, 141.4, 0], [-164, 166, Math.PI / 2], [-40.6, 172, -Math.PI / 2]] as const) bench(x, z, yaw);
  yield;

  // The two black-and-white houses: rooms below, rooms above inside an open verandah, and one stair outside.
  function villa(id: string, name: string, f: Rect & { y: number }, stairX: number) {
    const base = f.y, deck = base + 3.3, verandah = { x: f.x, z: f.z, w: f.w + 5, d: f.d + 5 }, upper = { x: f.x, z: f.z, w: f.w - 2, d: f.d - 2 }, [w, d] = [f.w / 2, f.d / 2];
    room(f, base, 3.04, white, { s: [[f.x - w * .55, 2, 'window'], [f.x, 3.2, 'door'], [f.x + w * .55, 2, 'window']], n: [[f.x - w * .55, 2, 'window'], [f.x, 3.2, 'door'], [f.x + w * .55, 2, 'window']], e: [[f.z, 3, 'door']], w: [[f.z, 3, 'door']] });
    wall('z', f.x - w * .3, f.z - d + .3, f.z + d - .3, base, 3.04, white, [[f.z, 3, 'door']]);
    crate(f.x - w * .68, f.z - d * .5, 3, .78, 1.6, timber, base); crate(f.x - w * .68, f.z + d * .62, 3.6, 1.9, .7, timber, base); crate(f.x + w * .5, f.z - d * .62, 4, 1, .9, timber, base); bench(f.x + w * .5, f.z + d * .6, Math.PI, base);
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) post(f.x + sx * (verandah.w / 2 - .5), f.z + sz * (verandah.d / 2 - .5), deck, 3, .24, iron, true);
    room(upper, deck, 3, white, { s: [[f.x - w * .5, 2.2, 'window'], [f.x, 3, 'door'], [f.x + w * .5, 2.2, 'window']], n: [[f.x - w * .5, 3, 'door'], [f.x + w * .5, 3, 'door']], e: [[f.z, 2.4, 'window']], w: [[f.z, 2.4, 'window']] }, true);
    crate(f.x - w * .5, f.z, 2.4, .8, 1.4, timber, deck, true); crate(f.x + w * .4, f.z, .8, 1.9, 4, timber, deck, true); bench(f.x - w * .95, f.z + verandah.d / 2 - 1.2, Math.PI, deck, true);
    // Black louvred blinds between the posts, down to head height.
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) piece(f.x + sx * verandah.w / 4, deck + 2.62, f.z + sz * (verandah.d / 2 - .5), verandah.w / 2 - .5, .7, .08, iron);
    pitched(verandah, deck + 3, roof, 2.6, .8);
    const foot = f.z + verandah.d / 2 + 9.5, head = f.z + verandah.d / 2;
    places.push({ id, name, note: 'Authored upper rooms, verandah and stair; storey height and stair position are not surveyed.',
      floors: [{ id: 'verandah', x: f.x, z: f.z, y: deck, width: verandah.w, depth: verandah.d, supports: false, color: '#d9d0b8' }],
      connections: [{ id: 'stair', from: { x: f.x + stairX, z: foot, y: ground(f.x + stairX, foot) }, to: { x: f.x + stairX, z: head, y: deck }, width: 3, stairs: true, color: '#d9d0b8' }] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(f.x + sx * (verandah.w / 2 - .4), f.z + sz * (verandah.d / 2 - .4), base, 3.04, .4, white);
  }
  villa('burkill-hall', 'Burkill Hall verandah', BOTANIC_PADS.burkill, 7); villa('corner-house', 'Corner House verandah', BOTANIC_PADS.corner, -6);
  for (const [x, z] of [[-146, -34], [-112, -62], [-122, -68]] as const) trough(x, z, 3.4, 1.2); edging([[-143, -65], [-117, -65]]); edging([[-112, -44], [-112, -59]]); bench(-138, -36.4, Math.PI); label(-114, -40);
  edging([[90, -203], [122, -203]]); edging([[120.5, -200], [120.5, -184]]); table(90, -176); table(94, -179); trough(112, -178, 5, 1.2); lamp(106, -174);

  // Orchid Plaza: the paved saddle at the head of Palm Valley, with its clock tower, fountain and garden shop, and the
  // Orchid Garden's ticket hall at the west end.
  {
    const y = plaza.y; post(26, 8, y, 9, 1.6, cream); piece(26, y + 9.4, 8, 2.2, .8, 2.2, slate, 0, true); for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const [fx, fz] = spot(26, 8, yaw, 0, .83); const dial = round(fx, y + 7.8, fz, .55, .06, white); dial.rotation.order = 'YXZ'; dial.rotation.set(Math.PI / 2, yaw, 0); yield; }
    round(-10, y + .3, 20, 3, .6, stone); k.freeform(() => { const pool = cylinder(-10, y + .62, 20, 2.6, .06, lake); pool.castShadow = false; }); round(-10, y + .9, 20, .5, 1.6, stone); round(-10, y + 1.7, 20, 1.1, .16, stone); stop(-10, 20, 5.6, 5.6, y - .3, y + .66); stop(-10, 20, .9, .9, y, y + 1.75, 0, false, false);
    const S = B.gardenShop; room(S, y, 3.4, cream, { s: [[37.4, 3.4, 'glass'], [42, 3, 'door'], [46.6, 3.4, 'glass']], w: [[7.5, 2.8, 'door']], n: [[38, 3, 'glass'], [44, 2.4, 'door']] }); piece(S.x, y + 3.55, S.z, S.w + 2.4, .3, S.d + 2.4, slate, 0, true); shade(S, y + 3.4, y + 3.8, 1.2);
    crate(47.6, 7, .9, 1.05, 4, timber); crate(40, 6.4, 2.6, 1.2, .8, timber); crate(40, 9.4, 2.6, 1.2, .8, timber); crate(44.4, 9.6, .8, 1.7, 2.6, timber); signs('GARDEN SHOP', 42, y + 3.1, 12.1, 6, .7);
    for (const [x, z] of [[34, 18], [40, 21], [46, 17.6]] as const) parasol(x, z); for (const [x, z, w, d] of [[-22, 27, 6, 1.2], [2, 27.4, 5, 1.2], [26, 27, 7, 1.2], [-20, 5, 5, 1.2], [22, 14.6, 1.2, 4], [0, 9, 4, 1.2]] as const) trough(x, z, w, d);
    bench(-4, 12.4, 0); bench(-17, 13, Math.PI / 2); bench(32, 26, Math.PI); board(4, 5.6, 0); tap(20, 26.8); bin(29.6, 26.4); bin(-19, 26.6); rack(50, 27);
    const G = B.orchidGate; for (const sx of [-1, 1]) for (const z of [5.6, 10, 15.6, 20.4]) post(G.x + sx * 3.6, z, y, 3.2, .3, white);
    pitched(G, y + 3.2, slate, 1.8, .8); wall('x', G.z - G.d / 2 + .3, G.x - 3.4, G.x + 3.4, y, 3, white, [[G.x, 2.4, 'window']]); wall('x', G.z + G.d / 2 - .3, G.x - 3.4, G.x + 3.4, y, 3, white, [[G.x, 2.4, 'window']]);
    for (const [z, d] of [[7.8, 2.2], [17.8, 2.6]] as const) { crate(G.x, z, 1.4, 1.05, d, timber); piece(G.x, y + 1.7, z, .08, 1.1, d, glass); } for (const z of [10.2, 15.2]) { piece(G.x, y + .5, z, .9, 1, .24, steel); stop(G.x, z, .9, .3, y - .1, y + 1); }
    signs('NATIONAL ORCHID GARDEN', -31.3, y + 3.75, 13, 12, 1, Math.PI / 2, '#5a3f66'); signs('PALM VALLEY', 14, y + 2.6, 2.1, 6, .8); for (const dx of [-3, 3]) post(14 + dx, 2.3, y, 3, .16, timber);
    hedgeRow([[-32, 2.6], [-14, 2.6]]); hedgeRow([[-12, 2.6], [1, 2.6]]); hedgeRow([[19, 2], [33, 2]]);
  }

  // The National Orchid Garden on its three terraces: a stone parapet along each crest, a court at the foot of the steps,
  // arches over the paths and beds of orchids beside them.
  {
    const crest = (r: number, build: (line: PlanPoint[]) => void, skip: (x: number, z: number) => boolean = () => false) => {
      const line = ring(-125, -50, 78 * r, 72 * r, 0, Math.PI * 2, Math.round(r * 170)); let part: PlanPoint[] = [];
      const flush = () => { if (part.length > 1) build(part); part = []; };
      // Every so often a bay is left open, so that a slope can be climbed between the paths.
      line.forEach((p, i) => { if (i % 13 > 10 || skip(p[0], p[1]) || inRect(B.mistHouse, p[0], p[1], 2) || inRect({ x: -62, z: -42, w: 17, d: 15 }, p[0], p[1], 1)) flush(); else part.push(p); }); flush();
    };
    yield;
    const near = (x: number, z: number) => Math.abs(x + 125) < 34 && Math.abs(z + 50) < 30;
    crest(.585, line => parapet(line, .95, true)); crest(.845, line => edging(line, .85, true), (x, z) => x < -182 || z > 8); crest(.315, line => edging(line, .8, true), (x, z) => near(x, z) && z > -40 && x > -125);
    // Trellis screens hung with orchids stand on the two lower terraces.
    const hung = (cx: number, cz: number, length: number, yaw: number, y: number) => { piece(cx, y + 1.05, cz, length, 2.3, .14, timber, yaw, true); stop(cx, cz, length, .4, y - .3, y + 2.2, yaw, false, false); for (let u = -length / 2 + .4; u < length / 2; u += .8) for (const h of [.6, 1.25, 1.85]) for (const side of [-.22, .22]) if (hash(cx + u, h, side * 9) < .6) { const [bx, bz] = spot(cx, cz, yaw, u, side); leafShape(k.freeform(() => blob(bx, y + h, bz, .34, .28, .2, blooms[Math.floor(hash(cx + u, h) * 3)]))); } };
    for (const [r, count, phase] of [[.505, 7, .2], [.785, 11, .5]] as const) for (let i = 0; i < count; i++) {
      const a = phase + i / count * Math.PI * 2, half = 4.4 / (75 * r); run(ring(-125, -50, 78 * r, 72 * r, a - half, a + half, 2), (x, z, len, yaw, y) => { if (inRect(B.mistHouse, x, z, 2.5) || inRect({ x: -62, z: -42, w: 17, d: 15 }, x, z, 2) || x < -186 || !open(x, z, .5)) return; hung(x, z, len - .2, yaw, y); }, 1.6, 4.6);
      yield;
    }
    for (const id of ['lane-hill', 'orchid', 'mist-walk'] as const) {
      const points = BOTANIC_GARDENS_PATHS.find(p => p.id === id)!.points, half = BOTANIC_GARDENS_PATHS.find(p => p.id === id)!.width / 2; let walked = 0, n = 0;
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i], length = Math.hypot(b.x - a.x, b.z - a.z); walked += length; if (walked < 5.2) continue; walked = 0; n++;
        const y = ground(b.x, b.z), r = Math.hypot((b.x + 125) / 78, (b.z + 50) / 72); if (r > .97 || y < 3.6 || inRect({ x: -62, z: -42, w: 17, d: 15 }, b.x, b.z, 2)) continue;
        const yaw = Math.atan2(-(b.z - a.z), b.x - a.x), clearOf = (x: number, z: number, m: number) => BOTANIC_GARDENS_PATHS.every(p => p.id === id || p.points.every(q => Math.hypot(q.x - x, q.z - z) > p.width / 2 + m)) && distanceToRing(x, z) > 9;
        if (id !== 'mist-walk') {
          const feet = [-1, 1].map(side => spot(b.x, b.z, yaw, 0, side * (half + .45))); if (!feet.every(([x, z]) => clearOf(x, z, .6))) continue;
          for (const [x, z] of feet) post(x, z, ground(x, z), 3, .14, iron); const tops = feet.map(([x, z]) => new THREE.Vector3(x, Math.max(...feet.map(f => ground(...f))) + 3, z));
          k.freeform(() => { k.beam(tops[0], tops[1], .07, iron); }); for (let t = 0; t <= 1; t += .2) { const p = tops[0].clone().lerp(tops[1], t); leafShape(k.freeform(() => blob(p.x, p.y + .1, p.z, .5, .3, .5, blooms[1]))); }
        }
        if (n % 2) for (const side of [-1, 1]) { const [x, z] = spot(b.x, b.z, yaw, 2.2, side * (half + 1.5)); if (clearOf(x, z, 1.4) && Math.hypot((x + 125) / 78 / .585, (z + 50) / 72 / .585) - 1 > -.99) trough(x, z, 3, 1.1, yaw, .75, blooms[Math.floor(hash(x, z, 9) * 3)]); }
      }
    }
    // The court: orchids on a wall each side, a pool with a crane fountain at the back, benches.
    for (const z of [-48.6, -35.4]) { for (const x of [-68.4, -56]) { crate(x, z, 3.4, 2.1, .4, timber); for (let u = -1.4; u <= 1.5; u += .7) for (const y of [.6, 1.3, 1.9]) leafShape(k.freeform(() => blob(x + u, 4.2 + y, z + (z < -42 ? .3 : -.3), .3, .26, .22, blooms[Math.floor(hash(x + u, y) * 4)]))); } yield; }
    hung(-52.2, -42, 6, Math.PI / 2, ground(-52.2, -42)); bench(-62, -47.6, 0); label(-58, -36.4); lamp(-70, -47.8); lamp(-55.4, -35.4);
    // Mist House: a small glasshouse with water in the air and a bed down the middle.
    const M = B.mistHouse, y = M.x && ground(M.x, M.z); room(M, y, .9, stone, { n: [[M.x, 2.6, 'door']], s: [[M.x, 2.6, 'door']], e: [[M.z, 2.6, 'door']] });
    for (const sx of [-1, 1]) for (let i = 0; i <= 4; i++) if (i !== 2) post(M.x + sx * (M.w / 2 - .15), M.z - M.d / 2 + .2 + i * (M.d - .4) / 4, y, 3.6, .14, white); pitched(M, y + 3.6, glass, 2, .3);
    for (const sx of [-1, 1]) for (const [z, d] of [[-54.6, 6.4], [-45.4, 6.4]] as const) piece(M.x + sx * (M.w / 2 - .15), y + 2.2, z, .06, 2.7, d, glass);
    crate(M.x, -54, 2.2, 1.1, 4.4, rock); crate(M.x, -46, 2.2, 1.1, 4.4, rock); for (let z = -56; z < -43.6; z += 1.2) if (Math.abs(z + 50) > 1.6) k.plant('heliconia', M.x + (hash(z, 3) - .5), z, 1.3, y + 1.1);
  }

  // The Cool House: a glasshouse with a rocky bank planted inside, a deck along the bank and a way through under it.
  const cool = B.coolHouse, coolBase = ground(cool.x, cool.z);
  {
    const y = coolBase, D = 3, [x0, x1, z0, z1] = [cool.x - cool.w / 2, cool.x + cool.w / 2, cool.z - cool.d / 2, cool.z + cool.d / 2];
    room(cool, y, .9, stone, { w: [[cool.z, 4, 'door']], e: [[cool.z, 4, 'door']], n: [[-114, 3, 'door']], s: [[-136, 3.4, 'door']] });
    const pane2 = (a: number, b: number, z: number) => { if (b - a > .1) piece((a + b) / 2, y + 3.9, z, b - a, 6, .08, glass); };
    for (const [z, c, w] of [[z0 + .15, -114, 3], [z1 - .15, -136, 3.4]] as const) { pane2(x0, c - w / 2, z); pane2(c + w / 2, x1, z); piece(c, y + 4.7, z, w, 4.4, .08, glass); }
    for (const x of [x0 + .15, x1 - .15]) { for (const side of [-1, 1]) piece(x, y + 3.9, cool.z + side * 6, .08, 6, 8, glass); piece(x, y + 4.7, cool.z, .08, 4.4, 4, glass); yield; }
    for (let i = 0; i <= 8; i++) for (const z of [z0, z1]) post(x0 + cool.w * i / 8, z, y, 7, .22, white); for (const x of [x0, x1]) for (const z of [-174, -170, -166, -162]) post(x, z, y, 7, .22, white);
    pitched(cool, y + 6.9, glass, 2.8, .3); shade(cool, y + 6.8, y + 7.1);
    // The bank under the deck's back, its foot shut and its front open.
    for (const [x, w] of [[-142, 7], [-134.4, 6], [-127, 6.4]] as const) crate(x, -176, w, 2.7, 3, rock); k.freeform(() => box(-131, y + 1.5, -174.3, 3, 3, .1, falls)); 
    crate(-140, -162, 5, 1.2, 3.4, rock); crate(-128, -162.4, 6, .9, 3, rock); crate(-118, -163, 4.4, 1.3, 3.4, rock); crate(-121.4, -169, 3, 1, 2, rock); crate(-136, -168.4, 3.4, .8, 1.8, rock);
    for (const [x, z, h, base] of [[-141, -162, 2.6, 1.2], [-139, -161.4, 1.8, 1.2], [-129, -162.6, 2.4, .9], [-126.6, -162, 1.8, .9], [-118.6, -163, 2.6, 1.3], [-117, -162, 1.7, 1.3], [-121.2, -169, 1.9, 1], [-136, -168.4, 1.9, .8]] as const) if (h > 2.3) k.palm('tree-fern', x, z, h, y + base); else k.plant('torch-ginger', x, z, h, y + base);
    for (const x of [-143.6, -138, -126]) k.palm('tree-fern', x, -176.6, 2, y + D); bench(-131, -170.6, 0);
    places.push({ id: 'cool-house', name: 'Cool House deck', note: 'A planted deck along the glasshouse\'s north side with a stair at the east end; authored.',
      floors: [{ id: 'deck', x: -134.6, z: -174, y: y + D, width: 22.4, depth: 7, supports: false, color: deckColour }],
      connections: [{ id: 'stair', from: { x: -116.2, y, z: -172.4 }, to: { x: -123.4, y: y + D, z: -172.4 }, width: 2.6, stairs: true, color: deckColour }] });
    signs('COOL HOUSE', x1 + .4, y + 3, cool.z, 4, .8, Math.PI / 2); trough(-105.6, -161, 1.1, 4); trough(-105.6, -175, 1.1, 4); bench(-104, -178.6, Math.PI / 2); trough(-150, -160.6, 1.1, 4); tap(-107, -157.4);
  }

  // The Symphony Stage on its islet: a raised platform under a shell, facing south up the valley.
  const stage = B.stage, stageBase = STAGE_ISLET.y;
  {
    const y = stageBase, D = .9, [x0, x1] = [stage.x - stage.w / 2, stage.x + stage.w / 2];
    wall('x', stage.z - stage.d / 2, x0, x1, y, 6.2, white, [[x0 + 4, 2.4, 'door']]); for (const x of [x0, x1]) wall('z', x, stage.z - stage.d / 2, stage.z + 1, y, 6.2, white);
    k.freeform(() => { const shell = box(stage.x, y + 7, stage.z + 1.5, stage.w + 2, .3, stage.d + 5, white, scene, true); shell.rotation.x = -.16; }); shade({ x: stage.x, z: stage.z + 1.5, w: stage.w, d: stage.d + 4 }, y + 6.2, y + 8.4);
    for (const x of [x0 + .4, x1 - .4]) post(x, stage.z + stage.d / 2 + 2, y, 7.4, .4, iron);
    // Rigging: a truss over the front with lamps on it, speakers either side, music stands and a piano.
    piece(stage.x, y + 6.1, stage.z + stage.d / 2 + 2, stage.w - .8, .4, .4, iron); for (let i = 0; i < 6; i++) piece(x0 + 3 + i * 3.2, y + 5.7, stage.z + stage.d / 2 + 1.9, .4, .5, .4, pane);
    for (const x of [x0 + 2, x1 - 2]) crate(x, stage.z + 3.4, 1.4, 2.4, 1.2, iron, y + D); crate(stage.x + 3.6, stage.z - .6, 2.2, 1, 1.5, iron, y + D);
    for (const dx of [-5, -3, -1, 1]) { piece(stage.x + dx, y + D + .6, stage.z - 1.4 + Math.abs(dx + 2) * .3, .06, 1.2, .06, iron); const rest = piece(stage.x + dx, y + D + 1.25, stage.z - 1.4 + Math.abs(dx + 2) * .3, .55, .4, .05, iron); rest.rotation.x = .4; }
    crate(stage.x - 8.6, stage.z - 2.6, 1.6, 1.3, 1.6, iron, y + D);
    places.push({ id: 'symphony-stage', name: 'Symphony Stage platform', note: 'The stage\'s platform with a ramp at each end; its height is authored.',
      floors: [{ id: 'platform', x: stage.x, z: stage.z, y: y + D, width: stage.w - .6, depth: stage.d - .6, rails: false, foundation: 'solid', color: '#8a6d4f' }],
      connections: [-1, 1].map((side, i) => ({ id: i ? 'east-steps' : 'west-steps', from: { x: stage.x + side * 5, y: ground(stage.x + side * 5, stage.z + 7.2), z: stage.z + 7.2 }, to: { x: stage.x + side * 5, y: y + D, z: stage.z + 4.7 }, width: 3, stairs: true, rails: false, color: '#8a6d4f' })) });
    signs('SYMPHONY STAGE', stage.x, y + 4.8, stage.z - stage.d / 2 + .3, 14, 1.2, 0, '#39524c');
    // The sound desk's tent, two speaker towers and picnic mats on the lawn.
    const S = SOUND_TENT, g = ground(S.x, S.z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(S.x + sx * (S.w / 2 - .1), S.z + sz * (S.d / 2 - .1), g - .2, 2.7, .12, white); pitched(S, g + 2.5, canvas, 1.2, .3); crate(S.x, S.z - .6, 4.6, 1, .9, iron, g); crate(S.x + 2.4, S.z + 1.6, 1, 1.4, .8, iron, g);
    for (const [x, z] of [[-34, -152], [20, -138]] as const) { const h = ground(x, z); crate(x, z, 1.7, .5, 1.7, iron, h); post(x, z, h, 5, .5, iron); piece(x, h + 4.4, z, 1, 1.8, .9, iron); }
    for (let i = 0; i < 13; i++) { const x = -34 + hash(i, 61) * 66, z = -120 - hash(i, 62) * 28; if (distanceToPaths(x, z) < 1.6 || inRect(S, x, z, 2)) continue; const m = piece(x, ground(x, z) + .05, z, 2, .03, 1.7, pick([terracotta, teal, canvas], i), hash(i, 63) * 3); m.castShadow = false; crate(x + .5, z + .3, .5, .36, .4, timber, ground(x + .5, z + .3)); }
    for (const x of [-30, -20, 4, 16]) bench(x, -160.6 + (x > 0 ? 0 : -1), 0);
  }
  yield;

  // Nassim Gate: a long roof over an open concourse, with the visitor desk on one side of the way in and a café on the other.
  {
    const V = B.visitorCentre, y = ground(V.x, V.z);
    for (let i = 0; i <= 6; i++) if (i !== 2) for (const side of [-1, 1]) post(V.x - V.w / 2 + 1 + (V.w - 2) * i / 6, V.z + side * (V.d / 2 - 1), 0, 5, .5, cream);
    piece(V.x, 5.2, V.z, V.w + 3, .4, V.d + 3, slate, 0, true); shade(V, 5, 5.5, 1.4);
    room({ x: 140, z: -214, w: 11, d: 14 }, y, 3.3, timber, { e: [[-214, 3, 'door'], [-218.6, 2.2, 'window'], [-209.4, 2.2, 'window']], n: [[140, 5, 'glass']], s: [[142, 2.6, 'door']], w: row(-220, -208, 3, 2, 'window') });
    room({ x: 167, z: -214, w: 22, d: 14 }, y, 3.3, timber, { w: [[-214, 3, 'door'], [-218.6, 2.2, 'window'], [-209.4, 2.2, 'window']], n: [[161, 5, 'glass'], [168, 2.6, 'door'], [174, 5, 'glass']], s: [[161, 5, 'glass'], [168, 3, 'door'], [174, 5, 'glass']], e: row(-219, -209, 2, 3, 'window') });
    crate(136.6, -214, .9, 1.05, 5, timber); crate(141, -218.6, 2.6, 1.3, .7, timber); board(142.6, -209, Math.PI); crate(175.4, -214, 1, 1.1, 7, timber); crate(177, -214, .6, 1.9, 5, steel);
    for (const [x, z] of [[160, -217], [160, -211], [165, -218], [165, -210], [170, -211], [170, -217]] as const) table(x, z); for (const [x, z] of [[160, -199], [168, -198.4], [176, -199.4], [166, -230]] as const) parasol(x, z);
    signs('NASSIM GATE VISITOR CENTRE', V.x, 6.4, V.z + V.d / 2 + 1.6, 26, 1.8); for (const [x, w] of [[140, 7], [160, 6], [172, 7]] as const) trough(x, -236, w, 1.2); trough(144.4, -199, 1.2, 5); trough(155.6, -199, 1.2, 5);
    rack(158, -244.4); rack(142, -244.4); board(156, -240, Math.PI); bin(145, -240); tap(146, -201); bench(141, -200.4, 0); bench(182, -200, -1); lamp(146, -231); lamp(154, -231);
  }

  // The Ginger Garden's waterfall: a rock wall, a curtain of water in front of it and a way through behind the water.
  const fall = B.waterfall, dampStone = mat('#868a82', .71);
  // Broad, shallow folds catch the light behind the water.
  const wallShape = k.geo(new THREE.BoxGeometry(fall.w, 5.2, 2, 7, 3, 1));
  fitStoneBoxUVs(wallShape, fall.w, 5.2, 2);
  const face = wallShape.getAttribute('position');
  for (let i = 0; i < face.count; i++) {
    const x = face.getX(i), y = face.getY(i), z = face.getZ(i);
    face.setZ(i, z + .26 * Math.sin(.84 * x + .7 * y) + .12 * Math.cos(x - y));
  }
  wallShape.computeVertexNormals();
  const wallMesh = new THREE.Mesh(wallShape, dampStone);
  wallMesh.position.set(fall.x, 2.5, fall.z - 3);
  wallMesh.castShadow = wallMesh.receiveShadow = true;
  scene.add(wallMesh); stop(fall.x, fall.z - 3, fall.w, 2, 0, 5, 0, false, false);
  const lipStone = mat('#8f9186'), lip = box(fall.x, 4.9, fall.z - .5, fall.w, .6, 7, lipStone, scene, true);
  lip.geometry = k.geo(lip.geometry.clone());
  fitStoneBoxUVs(lip.geometry, lip.scale.x, lip.scale.y, lip.scale.z);
  k.freeform(() => { box(fall.x, 2.45, fall.z + 3.1, fall.w - 9, 4.9, .12, falls); box(fall.x, .06, fall.z + 6.4, fall.w - 4, .1, 6, plunge); });
  // One gently sloped stone shape serves every rock in the Gardens, turned each way.
  const boulder = k.geo(new THREE.IcosahedronGeometry(1, 1));
  const points = boulder.getAttribute('position'), tints = [];
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    points.setY(i, Math.min(y, .86 + .13 * x));
    // A broad, muted change of tone that stays legible at the scale of the surrounding scenery.
    const tone = .95 + .07 * Math.sin(3 * x + z) * Math.cos(2 * y - z);
    tints.push(tone, tone, tone);
  }
  const uv = boulder.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 2.4);
  const rounded = boulder.getAttribute('normal').clone();
  boulder.computeVertexNormals();
  const facets = boulder.getAttribute('normal'), normal = new THREE.Vector3(), smooth = new THREE.Vector3();
  for (let i = 0; i < facets.count; i++) {
    smooth.fromBufferAttribute(rounded, i);
    normal.fromBufferAttribute(facets, i).lerp(smooth, .56).normalize();
    facets.setXYZ(i, normal.x, normal.y, normal.z);
  }
  boulder.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  const ravineStone = mat('#919287', .87);
  ravineStone.vertexColors = true;
  const disposeStoneDetail = addGardenStoneDetail([ravineStone, dampStone, lipStone]);
  /** A boulder `r` across from its middle and `h` high, set into the ground. */
  function rockAt(x: number, z: number, r: number, h: number, y = ground(x, z)) {
    const mesh = new THREE.Mesh(boulder, ravineStone), yaw = hash(x, z, 31) * Math.PI * 2; mesh.position.set(x, y + h * .3, z); mesh.scale.set(r, h * .8, r * .88); mesh.rotation.y = yaw;
    mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); stop(x, z, r * 1.66, r * 1.46, y - .5, y + h * .93, yaw);
  }
  // Rocks either side of the falls, and the top of the mound: a paved deck over the way through, with a rail along its
  // edge, a channel of water to the lip and a bench. You walk up it from the ring road side.
  for (const [x, z, r, h] of [[-163.6, 62.6, 2.6, 5.4], [-167.4, 61.4, 2.6, 4], [-171, 60.4, 2.2, 2.4], [-140.4, 62.6, 2.6, 5.4], [-136.6, 61.4, 2.6, 4], [-133, 60.4, 2.2, 2.4], [-164.6, 67, 1.8, 2.4], [-139.4, 67.4, 1.9, 2.2], [-162.6, 73.6, 1.3, .9], [-142, 74.6, 1.2, .8], [-158, 75, 1.1, .95]] as const) rockAt(x, z, r, h, 0);
  {
    const T = WATERFALL_TOP, z0 = 57.2, z1 = 68.3;
    places.push({ id: 'waterfall-top', name: 'Top of the Ginger Garden waterfall', note: 'A paved deck over the way behind the water, reached up the mound; authored.',
      floors: [{ id: 'deck', x: T.x, z: (z0 + z1) / 2, y: T.y, width: T.half * 2, depth: z1 - z0, rails: false, supports: false, color: '#a9a596' }], connections: [] });
    k.freeform(() => { const channel = box(T.x, T.y + .02, 63.4, 5, .05, 9.8, lake); channel.castShadow = false; });
    for (const [x, z, w, d] of [[T.x, z1 - .15, 20, .3], [T.x - 9.85, 64.6, .3, 7], [T.x + 9.85, 64.6, .3, 7]] as const) { piece(x, T.y + .45, z, w, .9, d, rock); stop(x, z, w, d, T.y - .2, T.y + .9, 0, true); }
    bench(T.x - 7, 60, Math.PI / 2, T.y, true); bench(T.x + 7, 60, -Math.PI / 2, T.y, true); shade({ x: T.x, z: 64.6, w: 20, d: 7 }, 4.55, 5.2);
    for (const x of [-159, -145]) k.palm('tree-fern', x, 58.4, 2.4, T.y); for (const [x, z] of [[-160, 50], [-145, 49], [-152, 45.6]] as const) rockAt(x, z, 1.2, 1.1);
  }
  // The café beside the Ginger Garden, and a lily pond in the middle of the beds.
  {
    const C = B.gingerCafe; for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) post(C.x + sx * (C.w / 2 - .3), C.z + sz * (C.d / 2 - .3), 0, 3, .3, timber); pitched(C, 3, roof, 2, 1.1);
    crate(-104.4, 76.6, 6, 1.1, .9, timber); wall('x', 75.3, -108, -98, 0, 2.6, timber, [[-99.4, 2, 'window']]); for (const [x, z] of [[-105.4, 81.6], [-101, 80.4], [-96.8, 82.6], [-97, 77.6]] as const) table(x, z); signs('GINGER GARDEN CAFE', -101, 3.4, 86.3, 8, .8);
    k.freeform(() => { const pond = cylinder(-142, .22, 98, 6, .44, stone); pond.scale.z = 4.6; const pool = cylinder(-142, .42, 98, 5.6, .1, plunge); pool.scale.z = 4.2; pool.castShadow = false; }); stop(-142, 98, 10.4, 6.4, 0, .46); for (let i = 0; i < 9; i++) { const pad = round(-142 + (hash(i, 71) - .5) * 8, .5, 98 + (hash(i, 72) - .5) * 5, .5, .04, shrubs[i % 3]); pad.castShadow = false; }
    for (const [x, z, r, h] of [[-149.4, 100.4, 1.5, 1.4], [-134.8, 95.4, 1.6, 1.5], [-128, 106, 1.8, 1.6], [-158, 92, 1.7, 1.5], [-152, 108, 1.6, 1.3], [-120, 108, 1.4, 1.2], [-116, 92.6, 1.5, 1.3]] as const) rockAt(x, z, r, h);
    bench(-148, 80.6, Math.PI); bench(-168, 93, Math.PI / 2); bench(-126, 115.4, 0); for (const [x, z] of [[-131, 81], [-170, 103], [-118, 102.4], [-146, 114.6]] as const) label(x, z);
  }
  yield;

  // The Sundial Garden: a hedged square with a sundial where its two walks cross, two lily ponds and two beds.
  {
    const R = BOTANIC_ROOMS.sundial; hedgeRow(outline(R));
    round(R.x, .2, R.z, 1.5, .4, stone); round(R.x, .7, R.z, .5, 1, stone); round(R.x, 1.25, R.z, .75, .12, cream); const blade = piece(R.x, 1.55, R.z, .06, .5, .7, steel); blade.rotation.x = .5; stop(R.x, R.z, 2.6, 2.6, 0, .4); stop(R.x, R.z, 1.3, 1.3, 0, 1.32);
    for (const [sx, sz] of [[-1, -1], [1, 1]]) { const [x, z] = [R.x + sx * 9.6, R.z + sz * 8.2]; crate(x, z, 9, .5, 6, stone); k.freeform(() => { const pool = box(x, .5, z, 8.2, .06, 5.2, plunge); pool.castShadow = false; }); for (let i = 0; i < 6; i++) { const pad = round(x + (hash(i, sx, 73) - .5) * 7, .55, z + (hash(i, sz, 74) - .5) * 4, .45, .04, shrubs[i % 3]); pad.castShadow = false; } yield; }
    for (const [sx, sz] of [[1, -1], [-1, 1]]) { const [x, z] = [R.x + sx * 9.6, R.z + sz * 8.2]; edging(outline({ x, z, w: 9.4, d: 6.6 }), .75); trough(x, z, 5.4, 1.4, 0, .9); round(x - 3.6, .8, z, .5, 1.6, terracotta); round(x + 3.6, .8, z, .5, 1.6, terracotta); for (const dx of [-3.6, 3.6]) { stop(x + dx, z, 1, 1, 0, 1.6); shrub(x + dx, z, .6, 1.2); } }
    bench(-73.6, 95, Math.PI / 2); bench(-46.4, 101, -Math.PI / 2); bench(-63, 85.6, 0); bench(-57, 110.4, Math.PI); board(-43, 94.6, Math.PI / 2); bin(-74, 101);
  }
  yield;
  // The Healing Garden: a hedged room with a bed of herbs in each corner and a trellis walk to the west.
  {
    const R = BOTANIC_ROOMS.healing; hedgeRow(outline(R));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [x, z] = [R.x + sx * 12.6, R.z + sz * 8.4]; trough(x, z, 6.6, 1.6, 0, .9, blooms[sx > 0 ? 0 : 2]); trough(x + sx * 2.6, z - sz * 3, 1.3, 3, 0, .9, blooms[sz > 0 ? 1 : 3]); }
    for (const x of [-171, -168, -165]) { for (const z of [-138.2, -133.8]) post(x, z, 0, 2.7, .2, timber); piece(x, 2.8, -136, .16, .2, 5.4, timber); } for (const z of [-138.2, -136.7, -135.3, -133.8]) piece(-168, 2.98, z, 7, .12, .16, timber); for (let i = 0; i < 9; i++) leafShape(k.freeform(() => blob(-171 + (i % 3) * 3, 3.05, -137.8 + Math.floor(i / 3) * 1.9, 1.1, .3, .9, pick([blooms[0], shrubs[0], shrubs[1]], i))));
    bench(-161, -126.4, Math.PI); bench(-151, -126.4, Math.PI); bench(-160.6, -146.4, 0); board(-140.4, -132.6, -Math.PI / 2); label(-150, -128); label(-162, -144); bin(-147.6, -146.6);
  }
  yield;
  // Clipped hedges close the Cool House's lawn off from the two ways on to it.
  for (const [x, a, b] of [[-179, -204, -176], [-89, -212, -186], [-83, -201, -187], [-168, -176, -166]] as const) hedgeRow([[x, a], [x, b]]);
  yield;
  // The Fragrant Garden near Nassim Gate: the same idea with a well-head in the middle.
  {
    const R = BOTANIC_ROOMS.fragrant; hedgeRow(outline(R)); round(R.x, .45, R.z, 1.3, .9, stone); round(R.x, .9, R.z, 1, .06, plunge); stop(R.x, R.z, 2.4, 2.4, 0, .9); for (const dx of [-1.2, 1.2]) post(R.x + dx, R.z, 0, 2.6, .16, timber); piece(R.x, 2.7, R.z, 3.2, .16, 1.6, slate);
    for (const [x, z, w, d] of [[168, -178, 5, 1.4], [184, -178, 5, 1.4], [168, -158, 5, 1.4], [184, -158, 5, 1.4], [184.6, -168, 1.4, 5], [170, -173.6, 1.3, 3], [182, -162.4, 1.3, 3]] as const) trough(x, z, w, d, 0, .9); bench(176, -154, Math.PI); bench(186, -173, -Math.PI / 2); label(173, -160);
  }
  yield;
  // The Sun Rockery: boulders and columns of cactus on gravel, below the forest ridge.
  {
    const R = SUN_ROCKERY; for (const [x, z, r, h] of [[56, 95, 2.4, 2.1], [59.4, 92, 1.7, 1.3], [66, 95.6, 2.2, 1.7], [63.4, 98.4, 1.4, 1], [58, 104, 1.6, 1.2], [70, 101, 1.8, 2], [80, 96, 2.3, 2.3], [79.6, 101.4, 1.5, 1.2], [70, 86.6, 1.7, 1.4], [62, 84.4, 2, 1.8], [77.6, 107, 2, 1.7], [56, 111, 1.8, 1.4], [52.6, 101, 1.5, 1.2], [81, 87, 1.8, 1.5]] as const) rockAt(x, z, r, h);
    for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / 46), x = R.x + Math.cos(a) * q * 17, z = R.z + Math.sin(a) * q * 15; if (distanceToPaths(x, z) < 1 || !open(x, z, .6)) continue;
      const y = ground(x, z), tall = hash(i, 75); if (tall < .45) { const h = 1.6 + tall * 4; round(x, y + h / 2, z, .24, h, cactus); k.freeform(() => blob(x, y + h, z, .24, .2, .24, cactus)); if (tall > .2) { round(x + .5, y + h * .62, z, .15, h * .45, cactus); piece(x + .27, y + h * .45, z, .4, .2, .2, cactus); } stop(x, z, .55, .55, y - .2, y + h, 0, false, false); }
      else if (tall < .75) { k.freeform(() => blob(x, y + .3, z, .5, .45, .5, cactus)); stop(x, z, .8, .8, y - .2, y + .68); } else k.palm('cycad', x, z, .9 + tall * .5, y);
      yield; }
    bench(48.6, 107, .6); board(46, 111, 2.8); label(61, 107.6); label(73.4, 97);
  }

  const BUGGIES = [[-98, 20.6, 0], [-60, 42, 3.1], [62, 23, 0], [70, 41.6, 3.2], [122, 41, 0], [-172, 38.6, 0]] as const;
  // The canopy walk: decks at tree height with a lookout over Palm Valley, and three stairs.
  {
    const W = CANOPY_WALK, K = W.lookout, w = W.half * 2, fall = (x: number, z: number) => ground(x, z);
    // A walk is laid in lengths of under 64 square metres: a longer one is taken for a floor that crates can lie on.
    const span = (id: string, from: number, to: number, z: number) => { const n = Math.ceil((to - from) / 20), length = (to - from) / n; return Array.from({ length: n }, (_, i) => ({ id: `${id}-${i + 1}`, x: from + (i + .5) * length, z, y: W.y, width: length, depth: w, supports: false, color: deckColour })); };
    places.push({ id: 'canopy-walk', name: 'Rain Forest canopy walk', note: 'A walk at tree height between the forest\'s two trails with a lookout over the valley; its line and height are authored.',
      floors: [{ id: 'lookout', x: K.x, z: K.z, y: W.y, width: K.w, depth: K.d, color: deckColour }, ...span('west', W.west.from, W.west.to, W.west.z),
        { id: 'link', x: W.link.x, z: (W.link.from + W.link.to) / 2 + 0, y: W.y, width: w, depth: W.link.from - W.link.to - w * 2 + 3, supports: false, color: deckColour }, ...span('east', W.link.x - W.half, W.east.to, W.east.z)],
      connections: [{ id: 'valley-stair', from: { x: 68.8, y: fall(68.8, K.z), z: K.z }, to: { x: K.x - K.w / 2, y: W.y, z: K.z }, width: 2.6, stairs: true, color: deckColour }, { id: 'walk-stair', from: { x: 112, y: fall(112, -4.2), z: -4.2 }, to: { x: 112, y: W.y, z: W.west.z + W.half }, width: 2.6, stairs: true, color: deckColour },
        { id: 'trail-stair', from: { x: 171.6, y: fall(171.6, -17.8), z: -17.8 }, to: { x: 171.6, y: W.y, z: W.east.z + W.half }, width: 2.6, stairs: true, color: deckColour }] });
    for (const [x, z] of [[98, -13], [106, -13], [116, -13], [130, -13], [139, -13], [140, -21], [148, -29], [156, -29], [164, -29], [172, -29]] as const) if (distanceToPaths(x, z) > .8) { const y = ground(x, z); for (const side of [-1, 1]) post(z === -21 ? x + side * 1.3 : x, z === -21 ? z : z + side * 1.3, y, W.y - y - .26, .26, timber); }
    bench(K.x + 1, K.z + 4, Math.PI, W.y, true); bench(K.x - 1, K.z - 4, 0, W.y, true); crate(K.x - 3.6, K.z - 3.4, .5, 1.1, 1.2, timber, W.y, true);
    shade({ x: K.x, z: K.z, w: K.w, d: K.d }, W.y - .3, W.y);
  }
  for (const f of BOTANIC_SHELTERS) shelter(f);

  // Planting. `clear` is every place a trunk may not stand; `open` is somewhere nothing stands yet.
  const kept = [...BOTANIC_GARDENS_STAMPS.map(p => ({ ...p, r: 6 })), ...arenaPoints('botanic-gardens').flatMap(p => [-7, 0, 7].map(dx => ({ x: p.x + dx, z: p.z, r: dx ? 2.4 : 3.4 }))), ...REGION_SECTORS['botanic-gardens'].flatMap(s => [...s.anchors, ...s.foodAnchors ?? []]).map(p => ({ ...p, r: 3.6 })), { ...BOTANIC_GARDENS_SPAWN, r: 7 }, { x: 60, z: -246, r: 6 }];
  const footprints: readonly Rect[] = [...Object.values(B), ...Object.values(BOTANIC_ROOMS), SUN_ROCKERY, ...BOTANIC_SHELTERS, COURT_AWNING, VALLEY_SHELTER, WEDDING_TENT, SOUND_TENT, { x: 60, z: 150, w: 16, d: 12 }, { x: 172, z: 224, w: 34, d: 30 }, { x: 78, z: 191, w: 36, d: 18 }, { x: -152, z: 57, w: 28, d: 22 }, { x: plaza.x, z: plaza.z, w: plaza.w, d: plaza.d }, { x: 56, z: 243, w: 110, d: 16 }];
  const W = CANOPY_WALK, decks: readonly Rect[] = [{ ...W.lookout }, { x: 116, z: W.west.z, w: 54, d: 3 }, { x: W.link.x, z: -21, w: 3, d: 20 }, { x: 156, z: W.east.z, w: 34, d: 3 }, { x: 75, z: W.lookout.z, w: 14, d: 3 }, { x: 112, z: -9, w: 3, d: 10 }, { x: 171.6, z: -23, w: 3, d: 12 }];
  const lawnRings: readonly Rect[] = [BOTANIC_PADS.orchidCourt, BOTANIC_PADS.valleyLawn, BOTANIC_PADS.forestLawn, BOTANIC_PADS.forestClearing, { x: -128, z: -194, w: 18, d: 14 }, { x: -92, z: -152, w: 16, d: 14 }];
  function clear(x: number, z: number, margin = 0) {
    if (insideBotanicEdge(x, z) < 11 + margin || !clearOfPassages('botanic-gardens', x, z, 1 + margin) || distanceToRing(x, z) < 9 + margin || distanceToPaths(x, z) < 1.6 + margin) return false;
    if (inLake(SWAN_LAKE, x, z, 3 + margin) || inLake(SYMPHONY_LAKE, x, z, 3 + margin) || Math.hypot(x - STAGE_ISLET.x, z - STAGE_ISLET.z) < 17) return false;
    if (x > BOTANIC_RANGE.minX && x < BOTANIC_RANGE.maxX && z > BOTANIC_RANGE.minZ && z < BOTANIC_RANGE.maxZ) return false;
    if (footprints.some(f => inRect(f, x, z, 2.6 + margin)) || decks.some(f => inRect(f, x, z, 2.2 + margin)) || lawnRings.some(f => inRect(f, x, z, 1))) return false;
    return !kept.some(p => Math.hypot(x - p.x, z - p.z) < p.r + margin);
  }
  function open(x: number, z: number, r: number) { const y = ground(x, z); return !k.obstacles.some(o => (o.minY ?? -9) < y + 2 && (o.maxY ?? 99) > y + .05 && x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r); }
  /** A broadleaf tree with a trunk that stops rounds; its crown only hides. */
  const tree = (species: Parameters<typeof plant>[0], x: number, z: number, height: number) => {
    const placed = plant(species, x, z, height, ground(x, z)), girth = Math.max(.7, placed.model.radius * placed.scale * 2.2);
    solid(x, z, girth, girth);
    return placed;
  };
  const palm = (species: Parameters<typeof k.palm>[0], x: number, z: number, height: number, girth = .5) => { k.palm(species, x, z, height, ground(x, z)); if (girth) solid(x, z, girth, girth); };
  /** One plant of the undergrowth: ginger, heliconia, a tree fern, a cycad or a shrub. All of it hides and none of it stops a round but a fern's stem. */
  function under(x: number, z: number, wild = false) {
    const n = hash(x, z, 50), y = ground(x, z);
    if (n < .2) plant('torch-ginger', x, z, 2 + hash(x, z, 51) * 1.4, y); else if (n < .42) plant('heliconia', x, z, 1.4 + hash(x, z, 51) * .6, y);
    else if (wild && n < .62) k.palm('tree-fern', x, z, 1.6 + hash(x, z, 51) * 2, y); else if (n < .7) k.palm('cycad', x, z, 1 + hash(x, z, 51) * .8, y); else shrub(x, z, .9 + hash(x, z, 51) * .6, 1.1 + hash(x, z, 52) * 1.1);
  }
  /** A fallen trunk, chest high to a crouching figure. */
  function log(x: number, z: number, length: number, yaw: number) {
    const [ax, az] = spot(x, z, yaw, -length / 2, 0), [bx, bz] = spot(x, z, yaw, length / 2, 0), ya = ground(ax, az) + .34, yb = ground(bx, bz) + .34; k.freeform(() => k.beam(new THREE.Vector3(ax, ya, az), new THREE.Vector3(bx, yb, bz), .5, timber));
    for (let i = 0; i < 3; i++) { const [px, pz] = spot(x, z, yaw, length * (i - 1) / 3, 0), y = ground(px, pz); stop(px, pz, length / 3, .9, y - .4, y + .82, yaw); }
  }
  // Secret Ravine: rock either side of the hill walk where it comes down to the Cool House, with gaps to climb out by.
  for (let z = -97, i = 0; z > -142; z -= 4.6, i++) for (const side of [-1, 1]) {
    const line = BOTANIC_GARDENS_PATHS[0].points, near = line.reduce((a, b) => Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a, line[line.length - 1]), x = near.x + side * (5 + hash(z, side) * 1.2); if (z > -100 && near.z > -90 || (i + (side > 0 ? 2 : 0)) % 5 === 4 || distanceToPaths(x, z) < 1.9) continue;
    rockAt(x, z, 2.5 + hash(z, side, 1) * .5, 1.7 + hash(z, side, 2) * 1.5);
    if (hash(z, side, 3) < .6) { const px = x + side * 3.4; if (distanceToPaths(px, z) > 1 && open(px, z, .4)) k.palm('tree-fern', px, z, 2 + hash(z, side, 4) * 1.6, ground(px, z)); }
  }

  const inForest = (x: number, z: number) => x > 86 && x < 197 && Math.abs(z) < 108;
  // Rain Forest: a closed canopy on the ridge, with emergents on buttress roots, undergrowth, fallen trunks and rocks.
  for (let x = 90; x <= 194; x += 8.6) for (let z = -104; z <= 104; z += 8.6) {
    const px = x + (hash(x, z) - .5) * 5, pz = z + (hash(x, z, 1) - .5) * 5;
    if (!clear(px, pz, .8)) continue;
    // One tree in six is an emergent Jelawai Jaha on plank buttresses; the buttresses are part of what stops a round.
    if (hash(x, z, 2) > .83 && clear(px, pz, 2.4)) { const giant = plant('jelawai-jaha', px, pz, 25 + hash(x, z, 3) * 6, ground(px, pz)); solid(px, pz, giant.model.footing * giant.scale * 1.1, giant.model.footing * giant.scale * 1.1); continue; }
    // Jelutong for the rest: a few grown ones with the lofty domed crown, most in the tiered young form.
    if (hash(x, z, 2) > .68) tree('jelutong', px, pz, 20 + hash(x, z, 3) * 7); else tree('jelutong-young', px, pz, 11 + hash(x, z, 3) * 7);
    yield;
  }
  for (let i = 0; i < 34; i++) { const x = 92 + hash(i, 81) * 98, z = -100 + hash(i, 82) * 200, yaw = hash(i, 83) * Math.PI; if (!clear(x, z, 1.4) || !open(x, z, 2.4)) continue; if (i % 2) rockAt(x, z, 1.3 + hash(i, 84) * 1.1, 1.1 + hash(i, 85) * 1); else if ([-3, 3].every(u => { const [px, pz] = spot(x, z, yaw, u, 0); return clear(px, pz, .4) && open(px, pz, .7); })) log(x, z, 6, yaw); }
  for (let x = 89; x <= 195; x += 4.6) for (let z = -106; z <= 106; z += 4.6) { const px = x + (hash(x, z, 53) - .5) * 3.4, pz = z + (hash(x, z, 54) - .5) * 3.4; if (hash(x, z, 55) < .52 && clear(px, pz, -.5) && open(px, pz, .5)) under(px, pz, true); yield; }

  // Woods on the lawns: trees a few metres apart with undergrowth between them, and a rock or a fallen trunk in each.
  for (const g of BOTANIC_GROVES) {
    let n = 0; const inside = (x: number, z: number) => ((x - g.x) / g.rx) ** 2 + ((z - g.z) / g.rz) ** 2 < 1;
    for (let x = g.x - g.rx; x <= g.x + g.rx; x += 7) for (let z = g.z - g.rz; z <= g.z + g.rz; z += 7) {
      const px = x + (hash(x, z, 5) - .5) * 4, pz = z + (hash(x, z, 6) - .5) * 4; if (!inside(px, pz) || !clear(px, pz, .4)) continue;
      const kind = pick(g.trees, n++); tree(kind, px, pz, (kind === 'rain-tree' ? 9 : kind === 'kapur' ? 14 : 11) + hash(x, z, 8) * 5);
      yield;
    }
    const yaw = hash(g.x, g.z, 7) * Math.PI; for (const [u, big] of [[-.45, true], [.5, false]] as const) { const x = g.x + u * g.rx, z = g.z - u * g.rz * .6; if (clear(x, z, 1.4) && open(x, z, 1.9)) { if (big) rockAt(x, z, 1.7, 1.5); else log(x, z, 5.4, yaw); } }
    for (let x = g.x - g.rx; x <= g.x + g.rx; x += 3.6) for (let z = g.z - g.rz; z <= g.z + g.rz; z += 3.6) { const px = x + (hash(x, z, 56) - .5) * 2.6, pz = z + (hash(x, z, 57) - .5) * 2.6; if (inside(px, pz) && hash(x, z, 58) < .5 && clear(px, pz, -.6) && open(px, pz, .5)) under(px, pz); yield; }
  }
  // The ring road: an avenue of trees, a buggy stop with its shelter, and the Gardens' own buggies drawn up beside it.
  for (let i = 1; i < BOTANIC_RING.length; i++) {
    const a = BOTANIC_RING[i - 1], b = BOTANIC_RING[i], length = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (let u = 8; u < length; u += 17) for (const side of [-1, 1]) { const [x, z] = spot(a.x, a.z, yaw, u + side * 4, side * 9.4); if (clear(x, z, -.4) && open(x, z, 1.4)) tree(hash(x, z) < .5 ? 'rain-tree' : 'tembusu', x, z, 10 + hash(x, z, 8) * 4); }
  }
  const buggy = (x: number, z: number, yaw: number) => {
    const y = ground(x, z), part = (u: number, v: number, h: number, w: number, tall: number, d: number, m: THREE.Material) => { const [px, pz] = spot(x, z, yaw, u, v); piece(px, y + h, pz, w, tall, d, m, yaw, true); };
    part(0, 0, .5, 4.2, .4, 1.6, teal); part(1.75, 0, .95, .5, .6, 1.5, teal); for (const u of [-1.4, -.3, .8]) { part(u, 0, .85, .6, .16, 1.4, canvas); part(u - .3, 0, 1.2, .1, .6, 1.4, canvas); }
    part(-.1, 0, 2.15, 4, .1, 1.7, white); for (const u of [-1.9, 1.7]) for (const v of [-.7, .7]) part(u, v, 1.4, .07, 1.5, .07, iron); for (const u of [-1.3, 1.4]) for (const v of [-.75, .75]) { const [px, pz] = spot(x, z, yaw, u, v), wheel = round(px, y + .3, pz, .3, .18, iron); wheel.rotation.order = 'YXZ'; wheel.rotation.set(Math.PI / 2, yaw, 0); }
    stop(x, z, 4.3, 1.7, y - .2, y + 1.3, yaw); over.push({ ...extent(x, z, 4, 1.7, yaw), minY: y + 2.1, maxY: y + 2.2 });
  };
  for (const [x, z, yaw] of BUGGIES) buggy(x, z, yaw);
  // Round beds edged in stone on the lawn north of the Cool House.
  for (const [x, z, r] of [[-111, -186, 4.4], [-166, -191, 3.6]] as const) {
    for (let i = 0; i < 3; i++) { const from = hash(x, z, 92) * 6.28 + i * 2.094; edgingStone(ring(x, z, r, r, from, from + 1.5, 3)); }
    rockAt(x, z, 1.3, 1.5); for (let i = 0; i < 7; i++) { const a2 = i * .9, px = x + Math.cos(a2) * r * .66, pz = z + Math.sin(a2) * r * .66; if (i % 2) under(px, pz); else shrub(px, pz, .7, .8, blooms[i % 4]); }
  }
  // Outcrops of rock on the open lawns, with ferns and ginger at their feet.
  for (const [x, z] of BOTANIC_OUTCROPS) {
    if (!clear(x, z, .4) || !open(x, z, 1.6)) continue; const turn = hash(x, z, 93) * 6.28; rockAt(x, z, 2 + hash(x, z, 94) * .8, 2 + hash(x, z, 95) * .7);
    for (let i = 0; i < 6; i++) { const a = turn + i * 1.05, r = i < 2 ? 3 : 3.3 + hash(x, i, 96) * 1.4, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!clear(px, pz, -.6) || !open(px, pz, .5)) continue; if (i < 2) rockAt(px, pz, 1.2 + hash(px, pz) * .6, .9 + hash(pz, px) * .7); else under(px, pz); yield; }
  }
  // Single trees over the rest of the lawns.
  for (let x = -190; x <= 190; x += 19) for (let z = -236; z <= 236; z += 19) {
    const px = x + (hash(x, z, 5) - .5) * 11, pz = z + (hash(x, z, 6) - .5) * 11, valley = px > -52 && px < 76 && pz > -168 && pz < 4;
    if (hash(x, z, 7) < (valley ? .8 : .3) || inForest(px, pz) || !clear(px, pz, 1.4) || !open(px, pz, 3) || Math.hypot(px + 1, pz - 89) < 24 || Math.hypot(px + 8, pz - 168) < 20) continue;
    // Half the lawn trees are Tembusu, half rain trees under their wide umbrella crowns.
    if (hash(x, z, 9) < .5) tree('tembusu', px, pz, 11 + hash(x, z, 8) * 6); else tree('rain-tree', px, pz, 9 + hash(x, z, 8) * 5);
    yield;
  }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .2, x = -1 + Math.cos(a) * 16, z = 89 + Math.sin(a) * 15; if (clear(x, z)) tree('yellow-rain-tree', x, z, 9 + hash(x, z, 20) * 1.5); }
  yield;
  // Kapur: the Gardens list heritage trees near the Bandstand (18 m) and near Swan Lake.
  tree('kapur', 30, 102, 18); tree('kapur', -43, 194, 16);
  // The heritage Tembusu on Lawn E: 20 m tall, 5 m in girth, with its long low limb (Heritage Tree register HT 2001-26),
  // inside its low fence.
  const tembusu = { x: -8, z: 168 }, lawn = ground(tembusu.x, tembusu.z), heritage = plant('tembusu-heritage', tembusu.x, tembusu.z, 20, lawn);
  solid(tembusu.x, tembusu.z, 2.2, 2.2);
  // Broadleaf crowns hide a figure and are not hard cover, like every other crown here.
  (heritage.leaf.material as THREE.Material).userData.visualCover = true;
  const limb = heritage.model.lowLimb;
  if (limb) {
    // The limb is turned and scaled with the tree, so its collider is read off the placed model.
    const turn = (q: readonly number[]) => ({ x: tembusu.x + (q[0] * Math.cos(heritage.yaw) + q[2] * Math.sin(heritage.yaw)) * heritage.scale, y: lawn + q[1] * heritage.scale, z: tembusu.z + (-q[0] * Math.sin(heritage.yaw) + q[2] * Math.cos(heritage.yaw)) * heritage.scale });
    const from = turn(limb.from), to = turn(limb.to);
    for (let i = 0; i < 4; i++) {
      const x = from.x + (to.x - from.x) * (i + .5) / 4, z = from.z + (to.z - from.z) * (i + .5) / 4, y = from.y + (to.y - from.y) * (i + .5) / 4;
      k.obstacles.push({ minX: x - 1, maxX: x + 1, minZ: z - 1, maxZ: z + 1, minY: y - .5, maxY: y + .5 });
    }
  }
  run(ring(tembusu.x, tembusu.z, 6.4, 6.4, 0, Math.PI * 2, 20), (x, z, len, yaw, y) => { piece(x, y + .5, z, len, .08, .08, timber, yaw); piece(x, y + .3, z, .12, .7, .12, timber, yaw); }, .4, 2.4);
  yield;
  bench(-2, 176.4, -2.5); bench(-16.4, 162, .9); label(-1.2, 170);

  // Palm Valley: island beds of palms on the open lawn, one mix of species to a bed, with a low wall along the step in it.
  for (const line of [[[-42, -59.4], [-20, -59.4]], [[-14, -59.4], [31, -59.4]], [[37, -59.4], [70, -59.4]]] as const) parapet(line, .75);
  yield;
  for (const { x, z, mix } of PALM_PLOTS) {
    // The bed is edged in stone, knee to waist high, with a way in every third of the round.
    for (let i = 0; i < 3; i++) { const a = hash(x, z, 92) * 6.28 + i * 2.094; edgingStone(ring(x, z, 6.6, 6.2, a, a + 1.45, 5)); yield; }
    for (let i = 0; i < 9; i++) {
      const a = i / 8 * Math.PI * 2 + hash(x, z), r = i ? 3 + hash(x, z, i) * 2.6 : 0, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, species = mix[i % mix.length];
      palm(species, px, pz, PALM_SPECS[species].height * (.78 + hash(px, pz) * .4), species === 'sealing-wax' ? 1.2 : .5);
      const [ux, uz] = [x + Math.cos(a + .45) * 4.8, z + Math.sin(a + .45) * 4.8]; if (hash(ux, uz) < .85 && open(ux, uz, .4)) under(ux, uz);
      yield;
    }
    const [rx, rz] = [x + 1.9 * Math.cos(hash(x, z) + 3.6), z + 1.9 * Math.sin(hash(x, z) + 3.6)]; rockAt(rx, rz, 1.4, 1.35);
  }
  // Loose palms between the beds.
  for (let i = 0; i < 34; i++) { const x = -52 + hash(i, 97) * 118, z = -8 - hash(i, 98) * 142, kind = pick(['royal', 'coconut', 'footstool'] as const, i); if (clear(x, z, .6) && open(x, z, 2)) palm(kind, x, z, PALM_SPECS[kind].height * (.75 + hash(i, 99) * .4)); }
  // Sealing wax palms, the palm of the Gardens' logo, by the water and at the Orchid Garden gate.
  for (const [x, z] of [[40, -168], [62, -168], [-29, 22], [-29, 4], [-62, 144], [-140, 148.6]] as const) if (open(x, z, .8)) palm('sealing-wax', x, z, 5 + hash(x, z) * 1.6, 1.2);
  // Nibong, the native clustering palm with spined trunks, on Swan Lake's island and at its shore.
  const island = SWAN_ISLAND;
  yield;
  for (const [x, z, h] of [[island.x, island.z, 12], [island.x + 4, island.z - 3, 9.5], [-168, 224, 10.5], [-46, 224, 10]] as const) palm('nibong', x, z, h, x === island.x + 4 ? 0 : 2);
  yield;
  // Rocks and waterside plants along the lakes' shores, so that neither edge is a clean curve.
  for (const [i, lakeBody] of [SWAN_LAKE, SYMPHONY_LAKE].entries()) for (let n = 0; n < 40; n++) {
    const a = n / 40 * Math.PI * 2, reach = 1.6 + hash(n, i, 86) * 1.4, x = lakeBody.cx + Math.cos(a) * (lakeBody.rx + reach), z = lakeBody.cz + Math.sin(a) * (lakeBody.rz + reach);
    if (distanceToPaths(x, z) < .7 || !open(x, z, .9) || Math.hypot(x - STAGE_ISLET.x, z - STAGE_ISLET.z) < 18 || inRect(B.gazebo, x, z, 3) || kept.some(p => Math.hypot(x - p.x, z - p.z) < 4)) continue;
    if (hash(n, i, 87) < .3) rockAt(x, z, .9 + hash(n, i, 88) * .7, .8 + hash(n, i, 89) * .5); else if (hash(n, i, 87) < .85) under(x, z);
  }

  // Ginger Garden: head-high clumps that hide a standing figure and stop nothing, and shrubs between them.
  for (let x = -180; x <= -90; x += 5) for (let z = 70; z <= 126; z += 5) {
    const px = x + (hash(x, z, 11) - .5) * 3, pz = z + (hash(x, z, 12) - .5) * 3;
    if (hash(x, z, 13) < .2 || distanceToPaths(px, pz) < 1 || !clear(px, pz, -1.4) || !open(px, pz, .5)) continue;
    if (hash(x, z, 14) < .6) plant('torch-ginger', px, pz, 2.4 + hash(x, z, 15) * 1.3, ground(px, pz)); else if (hash(x, z, 14) < .8) plant('heliconia', px, pz, 1.5 + hash(x, z, 15) * .5, ground(px, pz)); else shrub(px, pz, 1.3, 1.9);
    yield;
  }
  // The Heliwalk: hanging heliconias in drifts along the east rim of Palm Valley.
  for (let z = -4; z >= -140; z -= 4.4) for (const line of [0, 1]) {
    const t = (8 - z) / 158, x = 66 + 14 * t + line * 2.4 + (hash(z, line, 16) - .5) * 1.6, pz = z + (hash(z, line, 17) - .5) * 2;
    if (hash(z, line, 18) < .2 || !clear(x, pz, -1) || !open(x, pz, .5)) continue;
    plant('heliconia', x, pz, 1.5 + hash(z, line, 19) * .5, ground(x, pz));
  }
  // Evolution Garden: petrified trunks, cycads and tree ferns along the north edge, either side of Nassim Gate.
  for (let i = 0; i < 18; i++) {
    const x = i < 5 ? 108 + i * 6 : 164 + (i - 5) % 5 * 6, z = i < 5 ? -226 - hash(i, 3) * 3 - i % 2 * 6 : -232 - Math.floor((i - 5) / 5) * 5.4 - hash(i, 3) * 2;
    if (distanceToPaths(x, z) < 1.4 || !open(x, z, .9)) continue;
    if (i % 3 === 0) { const h = 2 + hash(i, 4) * 2.4, y = ground(x, z); round(x, y + h / 2, z, .5, h, rock); stop(x, z, .95, .95, y, y + h, 0, false, false); }
    else if (i % 3 === 1) palm('cycad', x, z, 1.1 + hash(x, z, 21) * .9, .7); else palm('tree-fern', x, z, 2.2 + hash(x, z, 21) * 1.4, .4);
  }
  yield;
  signs('EVOLUTION GARDEN', 172, 1.6, -228.4, 5, .8); piece(172, .8, -228.5, 5.2, 2.4, .12, timber); stop(172, -228.5, 5.2, .3, 0, 2, 0, false, false);
  signs('RAIN FOREST', 133, ground(133, 50) + 2.5, 49.6, 7, 1); for (const x of [129.8, 136.2]) if (distanceToPaths(x, 49.4) > .1) post(x, 49.4, ground(x, 49.4), 3, .2, timber);

  // Along the paths: a lamp or a bench every so often, a bin beside it, a map where walks meet, and drifts of planting on
  // the outside of the bends. Each stands clear of whatever is there already.
  BOTANIC_GARDENS_PATHS.forEach((path, index) => {
    if (path.kind === 'forest') return; let walked = 6 + index * 3 % 9, n = index;
    for (let i = 1; i < path.points.length; i++) {
      const a = path.points[i - 1], b = path.points[i], length = Math.hypot(b.x - a.x, b.z - a.z); walked += length; if (walked < 9.5) continue; walked = 0; n++;
      const yaw = Math.atan2(-(b.z - a.z), b.x - a.x), side = n % 2 ? 1 : -1, free = (x: number, z: number, r: number) => distanceToPaths(x, z) > .35 && distanceToRing(x, z) > 6.6 && Math.abs(x) < 193 && insideBotanicEdge(x, z) > 11 && open(x, z, r) && !kept.some(p => Math.hypot(p.x - x, p.z - z) < 3) && !lawnRings.some(f => inRect(f, x, z, 0));
      const at = (u: number, v: number) => spot(b.x, b.z, yaw, u, side * (path.width / 2 + v));
      if (n % 3 === 0) { const [x, z] = at(0, .9); if (free(x, z, .4)) lamp(x, z); }
      else if (n % 3 === 1) { const [x, z] = at(0, 1.2); if (free(x, z, 1.1)) { bench(x, z, side > 0 ? yaw + Math.PI : yaw); const [cx, cz] = at(1.7, 1.2); if (n % 2 && free(cx, cz, .4)) bin(cx, cz); else if (free(cx, cz, .4)) label(cx, cz, yaw); } }
      if (inForest(b.x, b.z)) continue;
      for (let j = 0; j < 5; j++) { const [x, z] = spot(b.x, b.z, yaw, 3 + j * 1.3, -side * (path.width / 2 + 1.7 + hash(n, j, 90) * 2.2)); if (hash(index, n, 91) < .55 && free(x, z, .5) && clear(x, z, -1.1)) under(x, z); }
    }
  });
  yield;

  // Levolution (docs/LEVOLUTION.md): the tree on the lawn north of the Cool House comes down across the open ground there,
  // and so do the awning in the gallery court and the shelter on Palm Valley's east lawn.
  stageTree(k, 'lawn-tree', -146, -190, Math.PI * .62, 12);
  stageCanopy(k, 'court-awning', COURT_AWNING.x, COURT_AWNING.z, COURT_AWNING.w, COURT_AWNING.d);
  yield;
  stageCanopy(k, 'valley-shelter', VALLEY_SHELTER.x, VALLEY_SHELTER.z, VALLEY_SHELTER.w, VALLEY_SHELTER.d, ground(VALLEY_SHELTER.x, VALLEY_SHELTER.z));
  // The verges' trees, one in two of the places the street ground offers, and the crossings' bollards: each stops a
  // bullet and a body, and stands clear of the spawn, the stamps, the arena's starts and patrols, and what is there.
  const laid = yield* streets.finishSteps(), unclaimed = streetKeepClear('botanic-gardens', [BOTANIC_GARDENS_SPAWN, ...BOTANIC_GARDENS_STAMPS, ...arenaPoints('botanic-gardens')]);
  const fits = (x: number, z: number, r: number) => clearOfPassages('botanic-gardens', x, z, r) && x > BOTANIC_EXTENT.minX + 1 && x < BOTANIC_EXTENT.maxX - 1 && z > BOTANIC_EXTENT.minZ + 1 && z < BOTANIC_EXTENT.maxZ - 1
    && !k.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const roadside = ['rain-tree', 'tembusu', 'rain-tree'] as const;
  // None in the ring road's mouth.
  laid.trees.forEach((t, i) => { if (i % 2 === 0 && fits(t.x, t.z, 2.5) && unclaimed(t.x, t.z, 4) && distanceToRing(t.x, t.z) > 9) { plant(roadside[t.species], t.x, t.z, 11 + t.species * 2, ground(t.x, t.z)); solid(t.x, t.z, .9, .9); } });
  yield;
  // Where the ring road comes out on Cluny Road and Tyersall Avenue, its mouth is paved in concrete across the footway
  // and the verge to the kerb, as a park gate's is.
  {
    const aprons = ([[BOTANIC_RING[0], 'tyersall-avenue', -1], [BOTANIC_RING.at(-1)!, 'cluny-road', 1]] as const).map(([end, id, side]) => {
      const street = BOTANIC_KERBED.streets.find(s => s.id === id)!, depth = .3 + (street.vergeWidth ?? 0) + (street.footwayWidth ?? 3);
      const inner = end.x - side * (street.width / 2 + .3), x = inner - side * (depth - .3) / 2;
      return new THREE.PlaneGeometry(depth - .3, 11).rotateX(-Math.PI / 2).translate(x, ground(x, end.z) + .009, end.z);
    });
    const apron = mat('#b9b8b1', .88); apron.polygonOffset = true; apron.polygonOffsetFactor = -3; apron.polygonOffsetUnits = -12;
    const merged = k.geo(mergeGeometries(aprons, false)!); aprons.forEach(a => a.dispose());
    const mesh = new THREE.Mesh(merged, apron); mesh.name = 'Ring road mouths'; mesh.receiveShadow = true; mesh.userData.groundPaving = true; scene.add(mesh);
  }
  const bollard = mat('#2b3230');
  k.freeform(() => { for (const b of laid.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5)) { const y = ground(b.x, b.z); box(b.x, y + .45, b.z, .2, .9, .2, bollard); solid(b.x, b.z, .25, .25); } });
  const car = k.car(mat('#93a886'), mat('#789c9c', .3, .2), white, mat('#3a403e')), stamps = k.stampRings(BOTANIC_GARDENS_STAMPS, mat('#eda047'));
  stamps.forEach((stamp, i) => { stamp.userData.baseY = ground(BOTANIC_GARDENS_STAMPS[i].x, BOTANIC_GARDENS_STAMPS[i].z); });
  // No reviewed photograph informed this geometry: positions come from the official visitor map and NParks pages, heights are authored.
  scene.userData.referenceFeatures = [];
  scene.userData.districtFeatures = ['graded-hills-and-valley', 'swan-lake', 'symphony-lake-stage', 'bandstand', 'palm-valley-species-beds', 'rain-forest-ridge', 'orchid-terraces', 'ginger-garden-waterfall', 'black-and-white-verandahs', 'cool-house'];
  const world = withVerticalPlaces(yield* k.finishSteps({ car, stamps, beforeBatch() {
    // One draw casts or does not, whichever piece of it is asked; and two materials' boxes on one floor share the plane of
    // their undersides, which the surface pass would cut up: each material's go into the ground by a different hair.
    const casting = new Set<string>(), size = new THREE.Box3(), order = new Map<string, number>();
    const plain = scene.children.filter((child): child is THREE.Mesh => child instanceof THREE.Mesh && !Array.isArray(child.material) && (child.geometry.type === 'BoxGeometry' || child.geometry.type === 'CylinderGeometry'));
    const key = (mesh: THREE.Mesh) => `${mesh.geometry.uuid}:${(mesh.material as THREE.Material).uuid}`;
    for (const mesh of plain) if (mesh.castShadow) casting.add(key(mesh));
    for (const mesh of plain) { const id = (mesh.material as THREE.Material).uuid, bottom = mesh.position.y - mesh.scale.y / 2; if (!order.has(id)) order.set(id, order.size + 1); if (Math.abs(bottom) < .001 && mesh.rotation.x === 0 && mesh.rotation.z === 0) { const sink = order.get(id)! * .002; mesh.scale.y += sink; mesh.position.y -= sink / 2; } }
    // The ground cover lays every low level piece flat, for paving's sake; one the least bit out of level is left standing.
    for (const mesh of plain) if (Math.abs(mesh.rotation.x) + Math.abs(mesh.rotation.z) < 1e-6) { size.setFromObject(mesh); if (size.max.y > .24 && size.max.y <= .61) mesh.rotation.z = 2e-4; }
    for (const mesh of plain) if (casting.has(key(mesh))) mesh.castShadow = true;
  }, animate: () => stamps.forEach(stamp => { stamp.position.y += stamp.userData.baseY; }) }), places);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { laid.dispose(); disposeStoneDetail(); terrain.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); ownRaycasts.forEach(undo => undo()); };
  return world;
}
