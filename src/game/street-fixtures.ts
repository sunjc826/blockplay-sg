import { takeAllSteps, type Steps } from './district-standby';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Obstacle, Position2D } from './region-collision';
import type { RegionDefinition, RegionWorld } from './regions';
import type { KerbedStreets } from './kerbed-streets';
import { getFpsDistrict } from './fps-districts';
import { HARDPOINT_ARENAS } from './hardpoint';
import { arenaPoints } from './heartland-streets';
import { accelerateMeshRaycast } from './mesh-raycast';
import { boundedRaycast } from './ray-bounds-tree';
import { FIXTURES, planStreetFixtures, type FlatPiece, type StreetFixturePlan } from './street-fixtures-plan';
import { linkwayLines } from './street-linkways';
import { getVerticalPlaces } from './vertical-places';
import { getVerticalRoutes } from './vertical-routes';
import { getWorldZone, WORLD_GATEWAYS } from './world-zones';
import { zoneSectors } from './zone-sectors';

/**
 * Builds what street-fixtures-plan.ts plans along a district's kerbed streets, and gives the posts and railings their
 * colliders. Everything of one material is merged by 128 m squares; the traffic lights and the zebras' globes change
 * through one uniform, for show: nothing obeys them. See docs/STREET-DETAIL.md.
 */
type Region = Pick<RegionDefinition, 'id' | 'bounds' | 'spawn' | 'stamps'>;
const CELL = 128;
const COLORS = { pole: '#c3c7c8', dark: '#17191b', yellow: '#e2b422', black: '#1d1d1d', rail: '#3f7a5c', red: '#b3271f', iron: '#55595b', white: '#e6e6e1', concrete: '#a9a69c' } as const;
type Paint = keyof typeof COLORS;

/** Where in the 40 s round each lamp is lit: two turns of green, amber and all red. Slots, per phase: green, amber, red
 * (and the walkers' green, who cross while the cars are held), then the zebras' globe and the walkers' red. */
export const LIGHT_SLOTS = 9;
export function lightSlots(time: number, still = false) {
  const t = ((time % 40) + 40) % 40, green = [t < 15, t >= 20 && t < 35], amber = [t >= 15 && t < 18, t >= 35 && t < 38], on = new Array<number>(LIGHT_SLOTS).fill(0);
  for (const phase of [0, 1]) {
    const held = !green[phase] && !amber[phase];
    on[phase * 3] = +green[phase]; on[phase * 3 + 1] = +amber[phase]; on[phase * 3 + 2] = +held; on[7 + phase] = +!held;
  }
  on[6] = still || time % 1.2 < .7 ? 1 : .25;
  return on;
}

/** Drain gratings, covers and channel concrete, painted a pixel at a time: `u` runs along the street, `v` across it. */
const TILE = 128, KINDS = ['grating', 'mesh', 'chamber', 'channel', 'tactile'] as const;
function flatTexture() {
  const data = new Uint8Array(TILE * KINDS.length * TILE * 4), noise = (x: number, y: number) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
  KINDS.forEach((kind, k) => {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const edge = Math.min(x, y, TILE - 1 - x, TILE - 1 - y), grain = (noise(x + k * 131, y) - .5) * 10;
      let c: readonly number[] = [168, 165, 155];
      if (kind === 'grating') c = edge < 6 ? [122, 125, 126] : (x - 6) % 9.7 < 5 ? [118, 121, 123] : Math.abs(y - TILE / 2) < 3 ? [102, 105, 106] : [24, 26, 27];
      if (kind === 'mesh') c = y < 9 || y > TILE - 10 ? [112, 115, 116] : x % 8 < 3 || y % 16 < 4 ? [98, 101, 103] : [22, 24, 25];
      if (kind === 'channel') c = x < 2 ? [92, 90, 84] : [150 - Math.abs(y - 64) * .25, 148 - Math.abs(y - 64) * .25, 139 - Math.abs(y - 64) * .25];
      if (kind === 'chamber' || kind === 'tactile') {
        const rim = kind === 'tactile' ? 24 : 0, dot = Math.hypot((x % 12) - 6, (y % 12) - 6) < 3.2;
        c = edge < rim ? (dot ? [226, 172, 44] : [206, 152, 34]) : edge < rim + 5 ? [96, 99, 101] : Math.abs(x - TILE / 2) < 1.5 ? [84, 86, 87] : [152, 150, 142];
      }
      const i = (y * TILE * KINDS.length + k * TILE + x) * 4;
      for (let n = 0; n < 3; n++) data[i + n] = Math.max(0, Math.min(255, c[n] + grain));
      data[i + 3] = 255;
    }
  });
  const texture = new THREE.DataTexture(data, TILE * KINDS.length, TILE, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace; texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter; texture.anisotropy = 8; texture.needsUpdate = true;
  return texture;
}

/** The plates' names and the crossing sign on one sheet: a row a name, and the sign in the corner. */
const SHEET = 1024, ROW = 64, ICON = 192;
const plateLength = (text: string) => Math.min(2.2, .34 + text.length * .105);
function signTexture(names: readonly string[]) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SHEET;
  const g = canvas.getContext('2d'); if (!g) return null;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  names.forEach((name, i) => {
    const w = plateLength(name) / .3 * ROW; let size = 46;
    g.fillStyle = '#0f8a63'; g.fillRect(0, i * ROW, w, ROW); g.fillStyle = '#fff';
    do g.font = `600 ${size--}px "Helvetica Neue", Arial, sans-serif`; while (g.measureText(name).width > w - 26);
    g.fillText(name, w / 2, (i + .5) * ROW + 3);
  });
  // Pedestrian crossing: a blue square, a white triangle and someone walking.
  g.save(); g.translate(SHEET - ICON, SHEET - ICON); g.scale(ICON / 256, ICON / 256);
  g.fillStyle = '#0c5fb3'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 26); g.lineTo(234, 218); g.lineTo(22, 218); g.fill();
  g.strokeStyle = g.fillStyle = '#15181b'; g.lineCap = 'round'; g.lineWidth = 15; g.beginPath(); g.arc(131, 96, 13, 0, 7); g.fill();
  g.beginPath(); g.moveTo(129, 116); g.lineTo(124, 156); g.lineTo(146, 200); g.moveTo(124, 156); g.lineTo(100, 200); g.moveTo(129, 122); g.lineTo(156, 146); g.moveTo(129, 122); g.lineTo(103, 144); g.stroke(); g.restore();
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; return texture;
}

/** An open drain drawn on a flat strip: the ray through the strip is followed to the drain's wall or floor. */
function drainMaterial() {
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9 });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 drain;\nattribute vec2 drainAxis;\nvarying vec4 vDrain;\nvarying vec2 vDrainAxis;\nvarying vec3 vDrainWorld;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDrain = drain; vDrainAxis = drainAxis; vDrainWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vDrain;\nvarying vec2 vDrainAxis;\nvarying vec3 vDrainWorld;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec3 drainRay = normalize(vDrainWorld - cameraPosition);
    vec2 drainAlong = normalize(vDrainAxis);
    float across = dot(drainRay.xz, vec2(-drainAlong.y, drainAlong.x)), down = max(-drainRay.y, 0.02), halfWide = vDrain.z * 0.5;
    if (abs(across) < 1e-4) across = 1e-4;
    float toWall = ((across > 0.0 ? halfWide : -halfWide) - vDrain.x) / across, toFloor = vDrain.w / down, reach = min(toWall, toFloor);
    float deep = clamp(reach * down / vDrain.w, 0.0, 1.0), side = vDrain.x + across * reach, along = vDrain.y + dot(drainRay.xz, drainAlong) * reach;
    vec3 tone = mix(vec3(0.36, 0.35, 0.32), vec3(0.13, 0.15, 0.09), smoothstep(0.45, 0.95, deep));
    if (toFloor < toWall) tone = abs(side) < vDrain.z * 0.2 ? vec3(0.05, 0.065, 0.06) : vec3(0.15, 0.15, 0.13);
    else {
      vec2 weep = vec2(mod(along, 3.0) - 1.5, (deep - 0.45) * vDrain.w);
      tone *= 1.0 - 0.75 * (1.0 - smoothstep(0.03, 0.045, length(weep)));
    }
    tone *= mix(0.78, 0.24, smoothstep(0.0, 0.85, deep));
    float rim = smoothstep(halfWide - 0.05, halfWide - 0.04, abs(vDrain.x));
    diffuseColor.rgb = mix(tone, vec3(0.42, 0.41, 0.37), rim);
  }`);
  };
  material.customProgramCacheKey = () => 'street-open-drain';
  return material;
}

/**
 * The places a district keeps open, each with the room it needs: a post that stood in one would push a pad, a
 * capture point or a crate off its ground, or stop a car there. Circles, and strips along stairs and ramps.
 */
function keptOpen(region: Region, scene: THREE.Scene) {
  const id = region.id, zone = getWorldZone(id), range = getFpsDistrict(id), spots: { x: number; z: number; r: number }[] = [];
  const keep = (points: readonly { x: number; z: number }[], r: number) => { for (const { x, z } of points) spots.push({ x, z, r }); };
  // Room for a car's body.
  keep([region.spawn, ...region.stamps, zone.spawn, ...zone.encounterSpawns, ...range.targets, ...WORLD_GATEWAYS.flatMap(g => [...(g.from === id ? [g.position] : []), ...(g.to === id ? [g.arrival] : [])])], 3.2);
  keep(zoneSectors(id).flatMap(sector => [...sector.anchors, ...sector.foodAnchors ?? []]), 3.4);
  keep([range.spawn, range.vehicles.helicopter], 9.5); keep([range.vehicles.car], 5.5);
  keep(arenaPoints(id), 1.8);
  // A capture point's circle, its station and the ways into it.
  keep(HARDPOINT_ARENAS.filter(arena => arena.area.region === id).flatMap(arena => arena.sites), 9);
  const strips = [...getVerticalRoutes(scene).flatMap(route => route.points.slice(1).map((b, i) => ({ a: route.points[i], b, r: route.width / 2 + 2.4 }))),
    ...getVerticalPlaces(scene).flatMap(place => place.connections.map(c => ({ a: c.from, b: c.to, r: c.width / 2 + 2.4 })))];
  return (x: number, z: number, room: number) => !spots.some(p => Math.hypot(p.x - x, p.z - z) < p.r + room) && !strips.some(({ a, b, r }) => {
    const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l)) : 0;
    return Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < r + room;
  });
}

export function withStreetFixtures<T extends RegionWorld>(world: T, region: Region): T { return takeAllSteps(streetFixtureSteps(world, region)); }
/** `withStreetFixtures`, able to stop between its pieces. */
export function* streetFixtureSteps<T extends RegionWorld>(world: T, region: Region): Steps<T> {
  const streets = world.scene.userData.kerbedStreets as KerbedStreets | undefined;
  if (!streets) return world;
  const ground = region.bounds.groundHeight ?? (() => 0), open = keptOpen(region, world.scene), { bounds } = region;
  // Solid things by 8 m squares.
  const cells = new Map<string, Obstacle[]>(), key = (x: number, z: number) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
  for (const o of world.obstacles) {
    if ((o.minY ?? 0) > 2.4 || (o.maxY ?? 9) < .3) continue;
    for (let x = Math.floor((o.minX - 1.5) / 8); x <= Math.floor((o.maxX + 1.5) / 8); x++) for (let z = Math.floor((o.minZ - 1.5) / 8); z <= Math.floor((o.maxZ + 1.5) / 8); z++) { const k = `${x},${z}`, list = cells.get(k); if (list) list.push(o); else cells.set(k, [o]); }
  }
  const clear = (x: number, z: number, room: number) => x > bounds.minX + 3 && x < bounds.maxX - 3 && z > bounds.minZ + 3 && z < bounds.maxZ - 3
    && !cells.get(key(x, z))?.some(o => x > o.minX - room && x < o.maxX + room && z > o.minZ - room && z < o.maxZ + room);
  const free = (x: number, z: number, room: number) => clear(x, z, room) && open(x, z, room);
  const plan = planStreetFixtures(region.id, streets, { clear, free, linkways: linkwayLines(region.id) });
  yield 'fixtures planned';
  const built = yield* fixtureSteps(plan, ground);
  // No grass through a drain, a grating or a sump.
  const bare = new Map<string, { x: number; z: number; r: number }[]>(), lay = (x: number, z: number, r: number) => { const k = key(x, z), list = bare.get(k); if (list) list.push({ x, z, r }); else bare.set(k, [{ x, z, r }]); };
  for (const p of [...plan.flats, ...plan.sumps]) lay(p.x, p.z, Math.max(p.along, p.across) / 2 + .12);
  for (const run of plan.drains) for (const [x, z] of run.points) lay(x, z, run.width / 2 + .2);
  world.scene.userData.bareGround = (x: number, z: number) => {
    for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) if (bare.get(key(x + dx, z + dz))?.some(b => Math.hypot(b.x - x, b.z - z) < b.r)) return true;
    return false;
  };
  world.obstacles.push(...built.obstacles); world.scene.add(built.root); world.scene.userData.streetFixtures = plan;
  const { animate, dispose } = world;
  world.animate = function (this: unknown, time: number, ...rest: []) { animate.call(world, time, ...rest); built.update(time); };
  world.dispose = () => { built.dispose(); dispose.call(world); };
  return world;
}

export function buildStreetFixtures(plan: StreetFixturePlan, ground: (x: number, z: number) => number) { return takeAllSteps(fixtureSteps(plan, ground)); }
function* fixtureSteps(plan: StreetFixturePlan, ground: (x: number, z: number) => number) {
  const root = new THREE.Group(); root.name = 'Street fixtures';
  const obstacles: Obstacle[] = [], names = [...new Set(plan.plates.map(p => p.text))].slice(0, Math.floor((SHEET - ICON) / ROW));
  type Layer = 'posts' | 'lamps' | 'signs' | 'flats' | 'drains';
  const parts = new Map<string, { layer: Layer; list: THREE.BufferGeometry[]; bounds: THREE.Box3[]; limits: number[] }>();
  const cellOf = (layer: Layer, x: number, z: number) => { const id = `${layer}:${Math.floor(x / CELL)},${Math.floor(z / CELL)}`, at = parts.get(id) ?? { layer, list: [], bounds: [], limits: [] }; parts.set(id, at); return at; };
  /** `limit` is the radius of the largest bullet mark the part has room for. */
  const put = (layer: Layer, geometry: THREE.BufferGeometry, x: number, z: number, limit = 1) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry; if (flat !== geometry) geometry.dispose();
    const cell = cellOf(layer, x, z); cell.list.push(flat);
    for (let i = flat.getAttribute('position').count / 3; i > 0; i--) cell.limits.push(limit);
  };
  /** From a part's own size: half its middle dimension, less a little, so a mark on a bar or a post stays on it. */
  const room = (geometry: THREE.BufferGeometry) => { geometry.computeBoundingBox(); const s = geometry.boundingBox!.getSize(new THREE.Vector3()); return [s.x, s.y, s.z].sort((a, b) => a - b)[1] * .42; };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), tint = new THREE.Color();
  const fill = (geometry: THREE.BufferGeometry, name: string, size: number, value: readonly number[]) => {
    const n = geometry.getAttribute('position').count, array = new Float32Array(n * size); for (let i = 0; i < n; i++) array.set(value, i * size);
    geometry.setAttribute(name, new THREE.BufferAttribute(array, size)); return geometry;
  };
  /** A thing standing at (x, z), its front (local -z) turned to face (dx, dz). */
  const standing = (x: number, z: number, dx: number, dz: number) => {
    const y = ground(x, z), frame = new THREE.Matrix4().makeRotationY(Math.atan2(-dx, -dz)).setPosition(x, y, z);
    const place = (geometry: THREE.BufferGeometry, px: number, py: number, pz: number, rx = 0, ry = 0, rz = 0) =>
      geometry.applyMatrix4(m.compose(new THREE.Vector3(px, py, pz), q.setFromEuler(e.set(rx, ry, rz)), one)).applyMatrix4(frame);
    return {
      y,
      part: (geometry: THREE.BufferGeometry, paint: Paint, px: number, py: number, pz: number, rx = 0, ry = 0, rz = 0, limit = room(geometry)) => {
        geometry.deleteAttribute('uv'); tint.set(COLORS[paint]); put('posts', fill(place(geometry, px, py, pz, rx, ry, rz), 'color', 3, [tint.r, tint.g, tint.b]), x, z, limit);
      },
      lamp: (geometry: THREE.BufferGeometry, color: string, slot: number, px: number, py: number, pz: number, rx = 0, ry = 0) => {
        geometry.deleteAttribute('uv'); tint.set(color); put('lamps', fill(fill(place(geometry, px, py, pz, rx, ry), 'color', 3, [tint.r, tint.g, tint.b]), 'lampSlot', 1, [slot]), x, z);
      },
      /** A face of the sign sheet, given in sheet pixels from its top left. */
      sign: (w: number, h: number, [u, v, uw, vh]: readonly [number, number, number, number], px: number, py: number, pz: number, ry = 0) => {
        const geometry = new THREE.PlaneGeometry(w, h), uv = geometry.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (u + uv.getX(i) * uw) / SHEET, 1 - (v + (1 - uv.getY(i)) * vh) / SHEET);
        put('signs', place(geometry, px, py, pz, 0, ry), x, z);
      },
    };
  };
  const cylinder = (r: number, h: number, sides = 8, top = r) => new THREE.CylinderGeometry(top, r, h, sides, 1), box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const post = (x: number, z: number, y: number, r: number, height: number) => {
    obstacles.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, minY: y, maxY: y + height });
    cellOf('posts', x, z).bounds.push(new THREE.Box3(new THREE.Vector3(x - r, y, z - r), new THREE.Vector3(x + r, y + height, z + r)));
  };

  for (const s of plan.signals) {
    yield 'fixture';
    const { y, part, lamp } = standing(s.x, s.z, s.dx, s.dz), slot = s.phase * 3;
    part(cylinder(.09, 3.5, 10, .075), 'pole', 0, 1.75, 0); part(cylinder(.17, .24, 10), 'pole', 0, .12, 0); part(box(.14, .26, .12), 'yellow', 0, 1.05, -.12);
    const head = (hx: number, hy: number, hz: number) => {
      part(box(.36, 1.02, .2), 'dark', hx, hy, hz); part(box(.56, 1.24, .04), 'dark', hx, hy, hz + .09);
      (['#ff2b18', '#ffab00', '#16e27a'] as const).forEach((color, i) => {
        lamp(new THREE.CircleGeometry(.115, 14), color, slot + 2 - i, hx, hy + .32 - i * .32, hz - .108, 0, Math.PI);
        part(box(.28, .03, .16), 'dark', hx, hy + .45 - i * .32, hz - .17);
      });
    };
    head(0, 2.9, -.12);
    // The walkers' lights, on the post's road side.
    part(box(.2, .62, .3), 'dark', -.2, 2.05, 0);
    lamp(new THREE.PlaneGeometry(.2, .2), '#ff3520', 7 + s.phase, -.305, 2.2, 0, 0, -Math.PI / 2); lamp(new THREE.PlaneGeometry(.2, .2), '#1cf08a', slot + 2, -.305, 1.92, 0, 0, -Math.PI / 2);
    if (s.reach) {
      const arm = new THREE.CatmullRomCurve3([[0, 3.4, 0], [0, 4.9, 0], [-.25, 5.55, 0], [-1, 5.85, 0], [-s.reach, 6, 0]].map(p => new THREE.Vector3(...p)));
      part(new THREE.TubeGeometry(arm, 14, .06, 6), 'pole', 0, 0, 0, 0, 0, 0, .045); head(-s.reach, 5.55, -.1);
      // The arm, for anything that flies: out to the post's left as it faces, which is over the road.
      const ex = s.x + s.dz * s.reach, ez = s.z - s.dx * s.reach;
      cellOf('posts', s.x, s.z).bounds.push(new THREE.Box3(new THREE.Vector3(Math.min(s.x, ex) - .2, y + 4.8, Math.min(s.z, ez) - .2), new THREE.Vector3(Math.max(s.x, ex) + .2, y + 6.3, Math.max(s.z, ez) + .2)));
    }
    post(s.x, s.z, y, .12, 3.6);
  }
  for (const b of plan.beacons) {
    yield 'fixture';
    const { y, part, lamp, sign } = standing(b.x, b.z, b.dx, b.dz), band = FIXTURES.beaconHeight / 9.5;
    for (let i = 0; i < 9; i++) part(cylinder(.055, band), i % 2 ? 'yellow' : 'black', 0, band * (i + .5), 0);
    lamp(new THREE.SphereGeometry(.17, 12, 8), '#ffa51f', 6, 0, FIXTURES.beaconHeight, 0);
    part(box(.62, .62, .04), 'white', 0, 2.16, -.075); sign(.6, .6, [SHEET - ICON, SHEET - ICON, ICON, ICON], 0, 2.16, -.098, Math.PI);
    post(b.x, b.z, y, .1, 3);
  }
  for (const p of plan.plates) {
    yield 'fixture';
    // The frame's own x runs along the street the plate names.
    const { y, part, sign } = standing(p.x, p.z, -p.tz, p.tx), row = names.indexOf(p.text), w = plateLength(p.text), h = .3;
    part(cylinder(.05, FIXTURES.plateHeight + .1), 'pole', 0, (FIXTURES.plateHeight + .1) / 2, 0); part(box(w, h, .04), 'white', w / 2 - .08, FIXTURES.plateHeight - .08, 0);
    if (row >= 0) for (const back of [0, 1]) sign(w - .01, h - .01, [0, row * ROW, w / h * ROW, ROW], w / 2 - .08, FIXTURES.plateHeight - .08, back ? .023 : -.023, back ? 0 : Math.PI);
    post(p.x, p.z, y, .1, FIXTURES.plateHeight);
  }
  for (const h of plan.hydrants) {
    yield 'fixture';
    const { y, part } = standing(h.x, h.z, 1, 0);
    part(cylinder(.17, .08, 10), 'iron', 0, .04, 0); part(cylinder(.11, .56, 10), 'red', 0, .34, 0); part(new THREE.SphereGeometry(.12, 10, 6), 'red', 0, .62, 0); part(cylinder(.06, .4), 'red', 0, .46, 0, 0, 0, Math.PI / 2);
    post(h.x, h.z, y, .18, .74);
  }
  for (const points of plan.railings) {
    for (let i = 0; i < points.length; i++) {
      if (i % 8 === 0) yield 'railing';
      const [x, z] = points[i], { part } = standing(x, z, 0, -1); part(cylinder(.05, FIXTURES.railHeight), 'rail', 0, FIXTURES.railHeight / 2, 0);
      if (!i) continue;
      const [ax, az] = points[i - 1], dx = x - ax, dz = z - az, l = Math.hypot(dx, dz), mx = (ax + x) / 2, mz = (az + z) / 2, piece = standing(mx, mz, -dz / l, dx / l);
      for (const h of [FIXTURES.railHeight - .04, .16]) piece.part(box(l, .06, .05), 'rail', 0, h, 0);
      for (let k = 1, n = Math.round(l / .2); k < n; k++) piece.part(box(.025, FIXTURES.railHeight - .2, .025), 'rail', -l / 2 + l * k / n, FIXTURES.railHeight / 2 + .06, 0);
      const nx = -dz / l * .06, nz = dx / l * .06, footprint: Position2D[] = [{ x: ax + nx, z: az + nz }, { x: x + nx, z: z + nz }, { x: x - nx, z: z - nz }, { x: ax - nx, z: az - nz }], xs = footprint.map(p => p.x), zs = footprint.map(p => p.z);
      obstacles.push({ minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs), minY: piece.y, maxY: piece.y + FIXTURES.railHeight, footprint });
    }
  }

  const flat = (p: FlatPiece, index: number, up = .016, level?: number) => {
    const geometry = new THREE.BufferGeometry(), a = p.along / 2, c = p.across / 2, kind = p.kind === 'chamber' && index % 2 ? 'tactile' : p.kind, u = KINDS.indexOf(kind) / KINDS.length, pad = .004;
    const corner = (i: number, j: number) => {
      const x = p.x + p.tx * a * i - p.tz * c * j, z = p.z + p.tz * a * i + p.tx * c * j;
      // The ground a little inside the corner: a piece against the kerb must not take the height across it.
      return [x, (level ?? ground(p.x + (x - p.x) * .8, p.z + (z - p.z) * .8)) + up, z];
    };
    const [A, B, C, D] = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], [u0, u1] = [u + pad, u + 1 / KINDS.length - pad];
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...D, ...C, ...A, ...C, ...B], 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([u0, 0, u0, 1, u1, 1, u0, 0, u1, 1, u1, 0], 2));
    put('flats', geometry, p.x, p.z);
  };
  for (const [i, p] of plan.flats.entries()) { if (i % 40 === 0) yield 'fixture flats'; flat(p, i, p.kind === 'grating' ? .02 : .016); }
  plan.sumps.forEach((p, i) => {
    const { y, part } = standing(p.x, p.z, -p.tz, p.tx); part(box(p.along + .24, .16, p.across + .24), 'concrete', 0, .06, 0); flat(p, i, .145, y);
  });
  for (const run of plan.drains) {
    yield 'drain';
    const position: number[] = [], normal: number[] = [], drain: number[] = [], axis: number[] = []; let walked = 0;
    const edge = run.points.map((p, i) => {
      const a = run.points[Math.max(0, i - 1)], b = run.points[Math.min(run.points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
      if (i) walked += Math.hypot(p[0] - run.points[i - 1][0], p[1] - run.points[i - 1][1]);
      return { x: p[0], z: p[1], y: ground(p[0], p[1]) + .02, tx, tz, at: walked };
    });
    for (let i = 1; i < edge.length; i++) for (const [n, s] of [[i - 1, -1], [i - 1, 1], [i, 1], [i - 1, -1], [i, 1], [i, -1]] as const) {
      const p = edge[n], w = run.width / 2 * s;
      position.push(p.x - p.tz * w, p.y, p.z + p.tx * w); normal.push(0, 1, 0); drain.push(w, p.at, run.width, run.depth); axis.push(p.tx, p.tz);
    }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(position.length / 3 * 2), 2));
    geometry.setAttribute('drain', new THREE.Float32BufferAttribute(drain, 4)); geometry.setAttribute('drainAxis', new THREE.Float32BufferAttribute(axis, 2));
    put('drains', geometry, run.points[0][0], run.points[0][1]);
  }

  const lampOn = { value: lightSlots(0) }, lamps = new THREE.MeshBasicMaterial({ vertexColors: true });
  lamps.onBeforeCompile = shader => {
    shader.uniforms.lampOn = lampOn;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nattribute float lampSlot;\nuniform float lampOn[${LIGHT_SLOTS}];\nvarying float vLampOn;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLampOn = lampOn[int(lampSlot + 0.5)];');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLampOn;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.07, 1.7, vLampOn);');
  };
  lamps.customProgramCacheKey = () => 'street-lamps';
  const signs = signTexture(names), pieces = flatTexture();
  const lying = <M extends THREE.Material>(material: M, order: number) => { material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const materials: Record<Layer, THREE.Material> = {
    posts: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15 }), lamps,
    signs: new THREE.MeshStandardMaterial({ map: signs, color: signs ? '#ffffff' : '#0f8a63', roughness: .5 }),
    flats: lying(new THREE.MeshStandardMaterial({ map: pieces, roughness: .85 }), 9), drains: lying(drainMaterial(), 9),
  };
  materials.signs.userData.sign = true;
  const geometries: THREE.BufferGeometry[] = [], pass = boundedRaycast(() => {}), undo: (() => void)[] = [];
  for (const { layer, list, bounds, limits } of parts.values()) {
    if (!list.length) continue;
    const geometry = mergeGeometries(list, false); list.forEach(g => g.dispose()); if (!geometry) throw new Error(`Street fixtures: ${layer} did not merge`);
    geometries.push(geometry); const mesh = new THREE.Mesh(geometry, materials[layer]); mesh.name = `street-${layer}`;
    mesh.castShadow = layer === 'posts'; mesh.receiveShadow = layer !== 'lamps';
    if (layer === 'flats' || layer === 'drains') { mesh.raycast = pass; mesh.userData.coverApart = true; } else {
      // A round stops on the post, bar or sign itself and leaves its mark there; between two bars it passes.
      mesh.userData.impactSurface = 'metal'; undo.push(accelerateMeshRaycast(mesh));
      mesh.userData.markLimit = (hit: THREE.Intersection) => limits[hit.faceIndex ?? 0] ?? 1;
      // Merged by the square: what flies and what counts cover are told each post's own shape.
      mesh.userData.flightBounds = bounds;
    }
    root.add(mesh);
  }
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches; let shown = '';
  return {
    root, obstacles,
    update(time: number) { const on = lightSlots(time, still), state = on.join(); if (state !== shown) { shown = state; lampOn.value = on; } },
    dispose() { undo.forEach(u => u()); geometries.forEach(g => g.dispose()); Object.values(materials).forEach(material => material.dispose()); signs?.dispose(); pieces.dispose(); },
  };
}
