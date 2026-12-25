/**
 * Changi Airport station, built from its drawing (changi-station-layout.ts): a glass hall on the street, two ticket
 * halls six metres down with a bridge and a row of shops between them, the platform and its two tracks at thirteen,
 * a train standing on the south one, and the staff corridor behind the north one. All of it can be walked.
 *
 * Everything is boxes gathered by material into one mesh for each part of the station, with the same call adding the
 * wall a body meets. What is glass is drawn clear, so it stops a body and neither a round nor a look (scene-cover).
 * Its light is its own (cellar-light.ts): the sun and the sky reach only what stands under the opening in its roof.
 * Drawn from general knowledge of the place, not from reviewed references.
 */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lazyRaycast } from './heartland-street-ground';
import type { SceneKit } from './scene-kit';
import type { CellarLight } from './cellar-light';
import type { TraversalObstacle, WalkSurface } from './vertical-routes';
import {
  STATION_ATRIUM as ATRIUM, STATION_BOX as BOX, STATION_BRIDGE as BRIDGE, STATION_CORRIDOR as CORRIDOR, STATION_CORRIDOR_DOORS, STATION_DECK as DECK, STATION_EAST_HALL, STATION_GALLERY as GALLERY, STATION_GATES,
  STATION_GLASS_HALL as GLASS, STATION_LEVELS as L, STATION_PLATFORM as PLATFORM, STATION_SCREENS as SCREENS, STATION_SLAB as SLAB, STATION_STAIRS, STATION_TRAIN as TRAIN, STATION_WEST_HALL,
  stairRect, stationCars, stationOpenings, stationScreenDoors, withoutRects, type StationRect, type StationStair,
} from './changi-station-layout';

const MIDDLE = -70, EXIT = '#1f7a4c', LINE = '#0f8a4a', INK = '#22343b';
type Solid = boolean | 'top';
/** Where the light of the station's own lamps falls short: the staff corridor, the tracks and the tunnels past them. */
export const STATION_LIGHT: CellarLight = {
  box: { minX: BOX.minX - 32, maxX: BOX.maxX + 32, minZ: BOX.minZ - 1, maxZ: BOX.maxZ + 1 }, top: -.2, well: ATRIUM,
  color: '#fff3e0', level: 2.5, above: { ...GLASS, height: 13, level: 1.5, color: '#ffeccf' },
  dim: [
    { minX: BOX.minX - 40, maxX: BOX.minX, minZ: BOX.minZ, maxZ: BOX.maxZ, below: 0, level: .1, color: '#9fc0d8' },
    { minX: BOX.maxX, maxX: BOX.maxX + 40, minZ: BOX.minZ, maxZ: BOX.maxZ, below: 0, level: .1, color: '#9fc0d8' },
    { minX: CORRIDOR.minX - 1, maxX: CORRIDOR.maxX + 1, minZ: BOX.minZ - 1, maxZ: CORRIDOR.maxZ + .1, below: -7, level: .46, color: '#e2edf0' },
    { minX: BOX.minX, maxX: BOX.maxX, minZ: CORRIDOR.maxZ + .7, maxZ: PLATFORM.minZ, below: L.hall - 1, level: .48, color: '#dcecf5' },
  ],
};

export function buildChangiStation(kit: SceneKit) {
  const { scene, geo, mat, sign } = kit, root = new THREE.Group(); root.name = 'changi-station';
  const surfaces: WalkSurface[] = [], obstacles: TraversalObstacle[] = [];
  // Five materials in all: what is polished, what is dull, metal, glass and what shines. A piece's colour is in its points.
  const own = (m: THREE.Material) => { (m as THREE.MeshStandardMaterial).vertexColors = true; return m; };
  const polished = own(mat('#ffffff', .5)), dull = own(mat('#fffffe', .86)), metal = own(mat('#ffffff', .36, .55)), shining = own(kit.keep(new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })));
  const glass = own(mat('#ffffff', .12, .1)); glass.transparent = true; glass.opacity = .26; glass.depthWrite = false; glass.userData.bulletGlass = true;
  type Paint = { material: THREE.Material; color: THREE.Color };
  const paint = (material: THREE.Material, color: string): Paint => ({ material, color: new THREE.Color(color) });
  const granite = paint(polished, '#c9c2b4'), wallPanel = paint(dull, '#d9cdb6'), rib = paint(metal, '#b99a6b'), ceiling = paint(dull, '#e6e1d4'), concrete = paint(dull, '#9a978d'), bed = paint(dull, '#6f6c64');
  const steel = paint(metal, '#b4babd'), dark = paint(dull, '#333d42'), black = paint(polished, '#1b2023'), white = paint(polished, '#eceae2'), green = paint(polished, LINE), red = paint(polished, '#b8342c'), yellow = paint(dull, '#e0b62e');
  const wood = paint(dull, '#8b6a48'), leaf = paint(dull, '#4d7a48'), seat = paint(dull, '#3f7f6d'), tan = paint(dull, '#a98f6c'), blue = paint(polished, '#33617f'), pane = paint(glass, '#b9d3d6');
  const lamp = paint(shining, '#fff6e6'), shopLight = paint(shining, '#ffe2b0'), screenBlue = paint(shining, '#7fd0f0'), workLamp = paint(shining, '#ffc36b');

  // --- What everything is made of -------------------------------------------------------------------------------
  const parts = new Map<string, { material: THREE.Material; pieces: THREE.BufferGeometry[]; shadow: boolean }>();
  /** Part of the station a piece is drawn with: its level, and which third of its length. */
  const partOf = (x: number, y: number) => `${y > -.7 ? 'street' : y > L.hall - .6 ? 'hall' : 'platform'}-${x < STATION_WEST_HALL.maxX ? 'west' : x > STATION_EAST_HALL.minX ? 'east' : 'middle'}`;
  function put(piece: THREE.BufferGeometry, { material, color }: Paint, x: number, y: number, shadow = false) {
    const n = piece.getAttribute('position').count, colors = new Float32Array(n * 3); for (let i = 0; i < n; i++) color.toArray(colors, i * 3); piece.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const key = `${partOf(x, y)}:${material.uuid}:${shadow}`, part = parts.get(key) ?? { material, pieces: [], shadow };
    part.pieces.push(piece); parts.set(key, part);
  }
  const stop = (minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number, top = false) => {
    obstacles.push({ minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX), minZ, maxZ, minY, maxY, ...(top ? { supportsTop: true } : {}) });
  };
  /** A box between two corners, and unless told otherwise only something to look at. */
  function box(material: Paint, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solid: Solid = false, shadow = false) {
    const piece = new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, z1 - z0); piece.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    put(piece, material, (x0 + x1) / 2, (y0 + y1) / 2, shadow);
    if (solid) stop(x0, x1, y0, y1, z0, z1, solid === 'top');
  }
  function drum(material: Paint, x: number, y0: number, y1: number, z: number, r: number, solid = false, sides = 20) {
    const piece = new THREE.CylinderGeometry(r, r, y1 - y0, sides); piece.translate(x, (y0 + y1) / 2, z); put(piece, material, x, (y0 + y1) / 2);
    if (solid) stop(x - r * .9, x + r * .9, y0, y1, z - r * .9, z + r * .9);
  }
  /** A bar that slopes along x: `y0` and `y1` are its underside at each end, `h` how tall it is. */
  function slope(material: Paint, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, h: number) {
    const piece = new THREE.BoxGeometry(1, 1, z1 - z0), at = piece.getAttribute('position');
    for (let i = 0; i < at.count; i++) { const t = at.getX(i) + .5, up = at.getY(i) + .5; at.setXYZ(i, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + up * h, at.getZ(i) + (z0 + z1) / 2); }
    // A bar drawn from east to west comes out inside out.
    if (x1 < x0) { const index = piece.index!; for (let i = 0; i < index.count; i += 3) { const a = index.getX(i); index.setX(i, index.getX(i + 1)); index.setX(i + 1, a); } }
    piece.computeVertexNormals(); put(piece, material, (x0 + x1) / 2, (y0 + y1) / 2);
  }
  const floorAt = (id: string, r: StationRect, y: number, longest = 22) => withoutRects(r, [], longest).forEach((p, i) => surfaces.push({ id: `${id}-${i}`, routeId: 'changi-station', ...p, axis: 'x', startHeight: y, endHeight: y }));
  /** The same thing at both ends of the station. `x` gives a place's x at this end, `out` is -1 at the west and 1 at the east. */
  const both = (build: (x: (at: number) => number, out: -1 | 1, id: 'west' | 'east') => void) => { build(at => at, -1, 'west'); build(at => 2 * MIDDLE - at, 1, 'east'); };
  const board = (text: string, x: number, y: number, z: number, w: number, h: number, yaw: number, color = INK, ink = '#fff9e8') => { const panel = sign(text, x, y, z, w, h, color, ink, { parent: root }); panel.rotation.y = yaw; return panel; };
  /** Words on both sides of a hanging board, with the board. */
  function hanging(text: string, x: number, y: number, z: number, w: number, h: number, across: boolean, color = INK) {
    if (across) { box(black, x - .07, x + .07, y - h / 2 - .06, y + h / 2 + .06, z - w / 2 - .06, z + w / 2 + .06); for (const s of [-1, 1]) { board(text, x + s * .085, y, z, w, h, s * Math.PI / 2, color); } for (const d of [-.4, .4]) box(steel, x - .03, x + .03, y + h / 2, y + h / 2 + 1.2, z + d * w - .03, z + d * w + .03); }
    else { box(black, x - w / 2 - .06, x + w / 2 + .06, y - h / 2 - .06, y + h / 2 + .06, z - .07, z + .07); for (const s of [0, 1]) board(text, x, y, z + (s ? -.085 : .085), w, h, s * Math.PI, color); for (const d of [-.4, .4]) box(steel, x + d * w - .03, x + d * w + .03, y + h / 2, y + h / 2 + 1.2, z - .03, z + .03); }
  }
  /** A glass guard with a rail along its top, on a floor at `y`. Its bottom rail covers the edge of the floor. */
  function guard(x0: number, x1: number, z0: number, z1: number, y: number) {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), a = Math.min(x0, x1), b = Math.max(x0, x1);
    const [px0, px1, pz0, pz1] = alongX ? [a, b, z0 - .03, z0 + .03] : [x0 - .03, x0 + .03, z0, z1];
    box(pane, px0, px1, y + .1, y + 1.02, pz0, pz1); box(steel, px0 - .03, px1 + .03, y + 1.02, y + 1.1, pz0 - .03, pz1 + .03); box(steel, px0 - .02, px1 + .02, y - .02, y + .1, pz0 - .02, pz1 + .02);
    stop(px0 - .03, px1 + .03, y, y + 1.1, pz0 - .03, pz1 + .03);
  }
  function stair(s: StationStair) {
    const { minX, maxX, minZ, maxZ } = stairRect(s), rise = s.from.y - s.to.y, run = Math.abs(s.to.x - s.from.x), n = Math.round(rise / (s.kind === 'escalator' ? .21 : .17)), way = Math.sign(s.to.x - s.from.x);
    const west = s.from.x < s.to.x;
    surfaces.push({ id: s.id, routeId: 'changi-station', minX, maxX, minZ, maxZ, axis: 'x', startHeight: west ? s.from.y : s.to.y, endHeight: west ? s.to.y : s.from.y });
    const tread = s.kind === 'escalator' ? dark : granite;
    for (let i = 0; i < n; i++) { const top = s.from.y - rise * (i + .5) / n, x = s.from.x + way * run * i / n; box(tread, x, x + way * run / n, top - .3, top, minZ, maxZ); if (s.kind !== 'escalator') box(yellow, x + way * (run / n - .06), x + way * run / n, top, top + .006, minZ, maxZ); }
    if (s.kind === 'steps') return;
    slope(s.kind === 'escalator' ? steel : concrete, s.from.x, s.from.y - .62, s.to.x, s.to.y - .62, minZ - .06, maxZ + .06, .42);
    // Its sides, and for a wide bank of escalators the sides between them.
    const lanes = s.kind === 'escalator' ? Math.max(1, Math.floor(s.width / 2)) : 1;
    for (let k = 0; k <= lanes; k++) {
      const z = minZ + (maxZ - minZ) * k / lanes, half = k === 0 || k === lanes ? .07 : .16;
      slope(steel, s.from.x, s.from.y - .3, s.to.x, s.to.y - .3, z - half, z + half, .5); slope(pane, s.from.x, s.from.y + .2, s.to.x, s.to.y + .2, z - .03, z + .03, .72); slope(black, s.from.x, s.from.y + .92, s.to.x, s.to.y + .92, z - .06, z + .06, .1);
      const steps = Math.ceil(run / 1);
      for (let i = 0; i < steps; i++) { const t0 = i / steps, t1 = (i + 1) / steps; stop(s.from.x + way * run * t0, s.from.x + way * run * t1, s.from.y - rise * t1 - .5, s.from.y - rise * t0 + 1.02, z - half, z + half); }
    }
  }

  // --- The ground over it, the hall floors and the walls ----------------------------------------------------------
  // The slab under the street keeps the sun out of everything but the opening, so it is the one thing down here that
  // throws a shadow. A body stands on the street over it as on any other ground.
  for (const p of withoutRects(BOX, stationOpenings('street'), 22)) {
    surfaces.push({ id: `street-${surfaces.length}`, routeId: 'changi-station', ...p, axis: 'x', startHeight: L.street, endHeight: L.street });
    box(ceiling, p.minX, p.maxX, -SLAB.street, -.25, p.minZ, p.maxZ, true, true);
  }
  for (const [id, r] of [['west-hall', STATION_WEST_HALL], ['east-hall', STATION_EAST_HALL], ['bridge', { ...BRIDGE, maxX: DECK.minX }], ['deck', DECK], ['bridge', { ...BRIDGE, minX: DECK.maxX }], ['gallery', GALLERY]] as const) for (const p of withoutRects(r, stationOpenings('hall'), 22)) {
    floorAt(`${id}-${surfaces.length}`, p, L.hall);
    box(granite, p.minX, p.maxX, L.hall - SLAB.hall, L.hall, p.minZ, p.maxZ); stop(p.minX, p.maxX, L.hall - SLAB.hall, L.hall - .25, p.minZ, p.maxZ);
  }
  const lowCeiling = L.hall - SLAB.hall, highCeiling = -SLAB.street;
  // The four outside walls: warm panels above, bare concrete where only the tracks are.
  for (const [z0, z1] of [[BOX.minZ - .5, BOX.minZ], [BOX.maxZ, BOX.maxZ + .5]] as const) { box(wallPanel, BOX.minX, BOX.maxX, L.hall - .5, highCeiling, z0, z1, true); }
  box(concrete, BOX.minX, BOX.maxX, L.track - .3, L.hall - .5, BOX.minZ - .5, BOX.minZ, true);
  both((x, out) => {
    const edge = x(BOX.minX); box(wallPanel, edge, edge + out * .5, L.hall - .5, highCeiling, BOX.minZ - .5, BOX.maxZ + .5, true);
    // Below, the end wall has a mouth for each track, with a gate across it and the tunnel going on into the dark.
    const mouths = [[177.5, 181.7], [198.3, 202.5]] as const, top = -9.8;
    for (const [z0, z1] of [[BOX.minZ, mouths[0][0]], [mouths[0][1], mouths[1][0]], [mouths[1][1], BOX.maxZ]] as const) box(concrete, edge, edge + out * .5, L.track, lowCeiling, z0, z1, true);
    for (const [z0, z1] of mouths) {
      box(concrete, edge, edge + out * .5, top, lowCeiling, z0, z1, true); stop(edge, edge + out * .5, L.track, top, z0, z1);
      for (let z = z0 + .3; z < z1; z += .38) box(steel, edge + out * .2, edge + out * .25, L.track, top, z, z + .05);
      for (const y of [L.track + .4, L.track + 2.2, top - .2]) box(steel, edge + out * .18, edge + out * .27, y, y + .08, z0, z1);
      const far = edge + out * 30; box(concrete, edge + out * .5, far, L.track - .3, L.track, z0 - .3, z1 + .3); box(concrete, edge + out * .5, far, top, top + .3, z0 - .3, z1 + .3);
      for (const z of [z0 - .3, z1]) box(concrete, edge + out * .5, far, L.track, top, z, z + .3); box(black, far, far + out * .2, L.track, top, z0, z1);
      for (const z of [(z0 + z1) / 2 - .72, (z0 + z1) / 2 + .72]) box(steel, edge, far, L.track + .1, L.track + .24, z - .04, z + .04);
      for (let d = 4; d < 30; d += 8) box(workLamp, edge + out * d, edge + out * (d + .5), top - .5, top - .4, z0, z0 + .12);
    }
  });
  // South of the south track there is only rock: its face, clad in panels where the hall is open to the roof.
  stop(BOX.minX, BOX.maxX, L.track - 1, L.hall - .25, 202.8, BOX.maxZ); stop(BRIDGE.minX, BRIDGE.maxX, L.hall - .25, highCeiling, 202.8, BOX.maxZ);
  box(concrete, BOX.minX, BOX.maxX, L.track, L.platform + 3.2, 202.8, 203); box(wallPanel, BOX.minX, BOX.maxX, L.platform + 3.2, lowCeiling, 202.8, 203);
  box(wallPanel, BRIDGE.minX, BRIDGE.maxX, lowCeiling, highCeiling, 202.8, 203);
  both(x => box(wallPanel, x(-92), x(-91.6), L.hall, highCeiling, 202.8, BOX.maxZ, true));
  for (let x = -89; x <= -51; x += 3.8) box(rib, x - .14, x + .14, L.platform + 3.2, highCeiling, 202.5, 202.8);
  // The wall between the north track and the staff corridor, under the gallery and the halls.
  {
    const doors = STATION_CORRIDOR_DOORS.map(x => ({ minX: x - 1, maxX: x + 1, minZ: 176.4, maxZ: 177.2 })), wall = { minX: BOX.minX, maxX: BOX.maxX, minZ: 176.4, maxZ: 177.2 };
    for (const p of withoutRects(wall, doors)) box(concrete, p.minX, p.maxX, L.track, lowCeiling, p.minZ, p.maxZ, true);
    for (const d of doors) {
      box(concrete, d.minX, d.maxX, L.platform + 2.4, lowCeiling, d.minZ, d.maxZ, true); box(yellow, d.minX - .12, d.maxX + .12, L.platform + 2.4, L.platform + 2.52, 177.2, 177.26);
      for (const x of [d.minX - .12, d.maxX]) box(yellow, x, x + .12, L.platform, L.platform + 2.4, 177.2, 177.26);
      box(workLamp, d.minX + .6, d.maxX - .6, L.platform + 2.7, L.platform + 2.86, 177.2, 177.34);
      // A landing at the door and a ramp down to the track.
      const mid = (d.minX + d.maxX) / 2, way = mid < MIDDLE ? 1 : -1, end = mid + way * 1.2;
      box(concrete, mid - way * 1.2, end, L.track, L.platform, 177.2, 178.5, 'top'); surfaces.push({ id: `corridor-door-${mid}`, routeId: 'changi-station', minX: d.minX - .2, maxX: d.maxX + .2, minZ: 176.4, maxZ: 178.5, axis: 'x', startHeight: L.platform, endHeight: L.platform });
      const foot = end + way * 2.6; slope(concrete, end, L.platform - 1.2, foot, L.track - 1.2, 177.2, 178.5, 1.2);
      surfaces.push({ id: `corridor-ramp-${mid}`, routeId: 'changi-station', minX: Math.min(end, foot), maxX: Math.max(end, foot), minZ: 177.2, maxZ: 178.5, axis: 'x', startHeight: way > 0 ? L.platform : L.track, endHeight: way > 0 ? L.track : L.platform });
    }
  }
  // Ceiling panels under the halls, over the platform, with a line of light down each side of it.
  for (const s of STATION_STAIRS) stair(s);
  both((x, out, id) => {
    // The guards round the holes in the hall's floor, and along the edge of it over the tracks.
    for (const name of ['end', 'staff']) {
      const s = STATION_STAIRS.find(s => s.id === `${id}-${name}`)!, r = stairRect(s);
      for (const z of [r.minZ - .05, r.maxZ + .05]) if (z > BOX.minZ + .8) guard(r.minX, r.maxX, z, z, L.hall);
      guard(s.to.x - out * .05, s.to.x - out * .05, r.minZ, r.maxZ, L.hall);
    }
    for (const [z0, z1] of [[GALLERY.maxZ, 182.8], [185.8, BRIDGE.minZ], [BRIDGE.maxZ, 194.2], [197.2, 202.8]] as const) guard(x(-92.05), x(-92.05), z0, z1, L.hall);
    box(steel, x(-92), x(-91.92), lowCeiling, L.hall, GALLERY.maxZ, 202.8);
  });
  // The bridge's edges, out and back round the deck in its middle.
  for (const s of [-1, 1] as const) {
    const edge = s < 0 ? BRIDGE.minZ + .05 : BRIDGE.maxZ - .05, out = s < 0 ? DECK.minZ + .05 : DECK.maxZ - .05;
    const run = (x0: number, x1: number, z0: number, z1: number) => { guard(x0, x1, z0, z1, L.hall); box(rib, x0 - (x0 === x1 ? .1 : 0), x1 + (x0 === x1 ? .1 : 0), L.hall - .9, L.hall - .02, z0 - (z0 === z1 ? .1 : 0), z1 + (z0 === z1 ? .1 : 0)); };
    run(BRIDGE.minX, DECK.minX, edge, edge); run(DECK.maxX, BRIDGE.maxX, edge, edge); run(DECK.minX, DECK.maxX, out, out);
    for (const x of [DECK.minX + .05, DECK.maxX - .05]) run(x, x, Math.min(edge, out), Math.max(edge, out));
  }
  guard(GALLERY.minX, GALLERY.maxX, GALLERY.maxZ - .05, GALLERY.maxZ - .05, L.hall); box(steel, GALLERY.minX, GALLERY.maxX, lowCeiling, L.hall, GALLERY.maxZ - .02, GALLERY.maxZ + .06);

  // --- The ticket halls -------------------------------------------------------------------------------------------
  const leaves = [leaf, paint(dull, '#5d8a4c'), paint(dull, '#3d6a41'), paint(dull, '#6f9a52')];
  /** A clump of leaves: a ball pushed about at every point, so that no two are alike. */
  function shrub(x: number, y: number, z: number, h: number, seed: number) {
    const ball = new THREE.IcosahedronGeometry(1, 1); ball.deleteAttribute('uv'); ball.deleteAttribute('normal');
    const piece = mergeVertices(ball), at = piece.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const a = at.getX(i), b = at.getY(i), c = at.getZ(i), r = .84 + .3 * Math.abs(Math.sin(a * 7.1 + b * 5.3 + c * 9.7 + seed * 1.9));
      at.setXYZ(i, x + a * r * .4, y + Math.max(0, b * r * .5 + .42) * h, z + c * r * .36);
    }
    piece.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(at.count * 2), 2)); piece.computeVertexNormals(); put(piece, leaves[Math.abs(seed) % leaves.length], x, y);
  }
  /** A long planter to kneel behind. */
  const planter = (x: number, y: number, z: number, w: number, d: number) => { box(white, x - w / 2, x + w / 2, y, y + .62, z - d / 2, z + d / 2); for (let i = 0; i < Math.round(Math.max(w, d) / .5); i++) { const t = (i + .5) / Math.round(Math.max(w, d) / .5) - .5, px = x + (w >= d ? t * (w - .3) : 0), pz = z + (d > w ? t * (d - .3) : 0), h = .45 + (i * 7 % 5) * .09; shrub(px, y + .6, pz, h, i + Math.round(x * 3 + z)); } stop(x - w / 2, x + w / 2, y, y + 1.05, z - d / 2, z + d / 2, true); };
  const bench = (x: number, y: number, z: number, w: number, d: number) => { box(wood, x - w / 2, x + w / 2, y + .36, y + .46, z - d / 2, z + d / 2, 'top'); stop(x - w / 2, x + w / 2, y, y + .36, z - d / 2, z + d / 2); const long = w >= d; for (const t of [-.38, .38]) box(steel, x + (long ? t * w : 0) - .06, x + (long ? t * w : 0) + .06, y, y + .36, z + (long ? 0 : t * d) - .18, z + (long ? 0 : t * d) + .18); };
  const bin = (x: number, y: number, z: number) => { drum(steel, x, y, y + .9, z, .26, true); drum(black, x, y + .9, y + .94, z, .2); };
  /** A freestanding board with a lit face each side: taller than a person, wide enough for one. */
  function totem(x: number, y: number, z: number, w: number, alongX: boolean, text: string) {
    const [a, b, c, d] = alongX ? [x - w / 2, x + w / 2, z - .14, z + .14] : [x - .14, x + .14, z - w / 2, z + w / 2];
    box(black, a, b, y, y + 2.25, c, d, true);
    for (const s of [-1, 1]) {
      if (alongX) { box(screenBlue, a + .1, b - .1, y + .7, y + 1.75, s < 0 ? c - .012 : d, s < 0 ? c : d + .012); board(text, x, y + 2, z + s * .16, w - .2, .3, s > 0 ? 0 : Math.PI, LINE); }
      else { box(screenBlue, s < 0 ? a - .012 : b, s < 0 ? a : b + .012, y + .7, y + 1.75, c + .1, d - .1); }
    }
  }
  const machine = (x: number, y: number, z: number, w: number, d: number, h: number, body: Paint, face: Paint, front: 'n' | 's' | 'e' | 'w') => {
    box(body, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, true);
    const [fx, fz] = front === 'n' ? [0, -1] : front === 's' ? [0, 1] : front === 'e' ? [1, 0] : [-1, 0];
    if (fz) box(face, x - w / 2 + .12, x + w / 2 - .12, y + .8, y + h - .15, z + fz * d / 2 - (fz < 0 ? .015 : 0), z + fz * d / 2 + (fz < 0 ? 0 : .015));
    else box(face, x + fx * w / 2 - (fx < 0 ? .015 : 0), x + fx * w / 2 + (fx < 0 ? 0 : .015), y + .8, y + h - .15, z - d / 2 + .12, z + d / 2 - .12);
  };
  both((x, out, id) => {
    const Y = L.hall, name = id === 'west' ? 'Terminal 3' : 'Terminal 2';
    for (const [cx, cz] of [[-119, 180], [-119, 200.5], [-100, 180], [-100, 200.5]] as const) { drum(wallPanel, x(cx), Y, highCeiling, cz, .62, true, 24); drum(rib, x(cx), Y, Y + .25, cz, .7); drum(rib, x(cx), highCeiling - .3, highCeiling, cz, .8); }
    // Fare gates: a row each side of the escalator, low enough to fire over, with a way through between each two.
    const gate = STATION_GATES[id === 'west' ? 0 : 1];
    for (const [z0, z1] of gate.runs) {
      const n = Math.floor((z1 - z0) / 1.25);
      for (let i = 0; i <= n; i++) {
        const z = z0 + (z1 - z0) * i / n; box(steel, gate.x - .8, gate.x + .8, Y, Y + 1, z - .15, z + .15, 'top'); box(black, gate.x - .8, gate.x + .8, Y + 1, Y + 1.03, z - .13, z + .13);
        for (const s of [-1, 1]) box(i % 2 ? red : green, gate.x + s * .5 - .14, gate.x + s * .5 + .14, Y + 1.03, Y + 1.05, z - .08, z + .08);
        if (i < n) for (const s of [0, 1]) { const at = z + (z1 - z0) / n * (s ? 1 : 0); box(pane, gate.x - .03, gate.x + .03, Y + .3, Y + .95, s ? at - .3 : at + .15, s ? at - .15 : at + .3); }
      }
      hanging(z0 < 190 ? 'TO TRAINS' : 'EXIT  A  B', gate.x, Y + 3.3, (z0 + z1) / 2, 4.6, .6, true, z0 < 190 ? LINE : '#c79a1c');
    }
    // The service booth at the gates' south end: its counter can be fired over, its glass shot through.
    const b0 = x(-110.2), b1 = x(-105.8);
    for (const [zz0, zz1] of [[203.8, 203.95], [207.7, 207.85]] as const) { box(wood, b0, b1, Y, Y + 1.05, zz0, zz1, true); box(pane, b0, b1, Y + 1.05, Y + 2.5, zz0, zz1); stop(b0, b1, Y + 1.05, Y + 2.5, zz0, zz1); }
    box(wood, b0, b0 - out * .15, Y, Y + 1.05, 203.95, 207.7, true); box(pane, b0, b0 - out * .15, Y + 1.05, Y + 2.5, 203.95, 207.7); stop(b0, b0 - out * .15, Y + 1.05, Y + 2.5, 203.95, 207.7);
    box(white, b0 + out * .2, b1 - out * .2, Y + 2.5, Y + 2.72, 203.6, 208.05, true); board('PASSENGER SERVICE', (b0 + b1) / 2, Y + 2.95, 203.75, 4, .42, Math.PI, LINE); box(dark, x(-109.4), x(-108.7), Y, Y + .78, 205, 206.8, 'top');
    // Ticket machines along the north wall.
    for (let i = 0; i < 5; i++) machine(x(-110.5 + i * 1.7), Y, BOX.minZ + .45, 1.25, .8, 1.95, i % 2 ? green : white, screenBlue, 's');
    board('TICKETS AND TOP-UP', x(-107.1), Y + 2.5, BOX.minZ + .06, 7, .55, 0, LINE);
    // A convenience store in the south corner, with a door at each end of its glass front.
    {
      const s0 = -104, s1 = -92.4, front = 204.6;
      for (const [a, b] of [[s0, -103.4], [-101.6, -95], [-93.2, s1]] as const) { box(steel, x(a), x(b), Y, Y + .5, front, front + .12, true); box(pane, x(a), x(b), Y + .5, Y + 2.7, front, front + .12); stop(x(a), x(b), Y + .5, Y + 2.7, front, front + .12); }
      box(wallPanel, x(s0), x(s0 + .2), Y, Y + 3.4, front, BOX.maxZ, true); box(green, x(s0), x(s1), Y + 2.7, Y + 3.4, front - .1, front + .2, true); board('24-HOUR MART', x((s0 + s1) / 2), Y + 3.05, front - .12, 6, .55, Math.PI, LINE);
      box(ceiling, x(s0), x(s1), Y + 3.4, Y + 3.5, front, BOX.maxZ, true); box(shopLight, x(s0 + 1), x(s1 - 1), Y + 3.33, Y + 3.39, 207, 207.5); box(shopLight, x(s0 + 1), x(s1 - 1), Y + 3.33, Y + 3.39, 209.3, 209.8);
      for (const zz of [206.6, 208.6]) { box(white, x(-100.8), x(-95.6), Y, Y + 1.45, zz - .32, zz + .32, true); for (const h of [.35, .75, 1.15]) for (let k = 0; k < 9; k++) for (const s of [-1, 1]) box([red, yellow, blue, green, tan][(k + h * 4 | 0) % 5], x(-100.6 + k * .56), x(-100.2 + k * .56), Y + h, Y + h + .24, zz + s * .33 - .03, zz + s * .33 + .03); }
      box(white, x(s0 + .3), x(-93), Y, Y + 2.1, BOX.maxZ - .7, BOX.maxZ, true); for (let k = 0; k < 7; k++) box(screenBlue, x(s0 + .7 + k * 1.5), x(s0 + 1.8 + k * 1.5), Y + .3, Y + 1.9, BOX.maxZ - .73, BOX.maxZ - .7);
      box(wood, x(-94.6), x(-93.9), Y, Y + 1.02, 205.6, 209, 'top'); box(black, x(-94.5), x(-94.1), Y + 1.02, Y + 1.32, 206.2, 206.6);
    }
    // The lift, standing at the top.
    { const a = x(-98.2), b = x(-95.4); box(steel, a, b, Y, highCeiling, 175.4, 175.55, true); for (const px of [a, b]) box(steel, px - .08, px + .08, Y, highCeiling, 175.4, 178.2); for (const px of [a, b]) { box(pane, px - .04, px + .04, Y, highCeiling, 175.5, 178.1); stop(px - .08, px + .08, Y, highCeiling, 175.4, 178.2); } box(steel, a, b, Y, Y + 2.4, 178.1, 178.2, true); box(pane, a, b, Y + 2.4, highCeiling, 178.1, 178.2); stop(a, b, Y + 2.4, highCeiling, 178.1, 178.2); box(black, (a + b) / 2 - .02, (a + b) / 2 + .02, Y, Y + 2.4, 178.2, 178.22); board('LIFT', (a + b) / 2, Y + 2.7, 178.23, 1.6, .35, 0, INK); }
    // The far end, where a side starts: benches, planters, trolleys and a map of the line, and nothing taller than a person but the boards.
    planter(x(-124.5), Y, 184.5, 4.4, 1); planter(x(-124.5), Y, 196, 4.4, 1); bench(x(-122), Y, 179, 3, .55); bench(x(-122), Y, 203, 3, .55); totem(x(-114.5), Y, 184.6, 2.4, false, 'MAP'); totem(x(-114.5), Y, 198, 2.4, false, 'MAP');
    for (let k = 0; k < 6; k++) { const tx = x(-131.5), tz = 194.5 + k * .55; box(steel, tx - .42, tx + .42, Y + .2, Y + .3, tz - .2, tz + .5); box(steel, tx - .42, tx + .42, Y + .3, Y + .95, tz - .2, tz - .14); box(red, tx - .44, tx + .44, Y + .95, Y + 1.02, tz - .24, tz - .14); } stop(x(-131.5) - .5, x(-131.5) + .5, Y, Y + 1, 194.2, 197.9);
    // Between the gates and the platform: a flower stall and a money changer, set off the line between the stairs.
    box(wood, x(-98.6), x(-95.8), Y, Y + 1.05, 197.8, 199.6, 'top'); box(red, x(-98.9), x(-95.5), Y + 2.4, Y + 2.56, 197.5, 199.9, true); for (const [px, pz] of [[-98.7, 197.7], [-95.7, 197.7], [-98.7, 199.7], [-95.7, 199.7]] as const) box(steel, x(px) - .05, x(px) + .05, Y, Y + 2.4, pz - .05, pz + .05); for (let k = 0; k < 8; k++) box([red, yellow, white, leaf][k % 4], x(-98.4 + k * .32), x(-98.2 + k * .32), Y + 1.05, Y + 1.4, 198 + (k % 3) * .5, 198.25 + (k % 3) * .5);
    box(blue, x(-97.8), x(-94.6), Y, Y + 2.6, 180.6, 182, true); box(shopLight, x(-97.5), x(-94.9), Y + 1.1, Y + 1.9, 180.58, 180.6); board('MONEY CHANGER', x(-96.2), Y + 2.25, 180.57, 2.9, .4, Math.PI, '#33617f'); board('MONEY CHANGER', x(-96.2), Y + 2.25, 182.02, 2.9, .4, 0, '#33617f');
    planter(x(-104.8), Y, 183.6, 1, 3); planter(x(-104.8), Y, 196.6, 1, 3); bin(x(-103.2), Y, 200.2); bin(x(-112.4), Y, 178.4);
    // Light: long panels between ribs that run across the hall.
    for (let cx = -131; cx <= -94; cx += 4.1) box(rib, x(cx) - .1, x(cx) + .1, highCeiling - .35, highCeiling, BOX.minZ, BOX.maxZ);
    for (const cz of [175.5, 184, 196.5, 205.5]) for (let cx = -129; cx < -94; cx += 4.1) { if (cx < -107.5 || cx > -96.5 || Math.abs(cz - 190) > 5) box(lamp, x(cx - 1.2), x(cx + 1.2), highCeiling - .06, highCeiling - .01, cz - .16, cz + .16); }
    hanging(`EXITS  ${name.toUpperCase()}`, x(-113), Y + 3.4, 190, 5, .6, true, '#c79a1c'); hanging('PLATFORMS  A  B', x(-93.2), Y + 3.4, 184.3, 3.4, .5, true, LINE); hanging('PLATFORMS  A  B', x(-93.2), Y + 3.4, 195.7, 3.4, .5, true, LINE);
    // A mural on the end wall: the coast before the runway, in bands.
    for (const [k, colour] of ([[0, blue], [1, seat], [2, tan], [3, yellow], [4, red]] as const)) for (let j = 0; j < 9; j++) { const z0 = 175 + j * 3.5, lift = Math.sin(j * .9 + k * 1.3) * .28; box(colour, x(BOX.minX), x(BOX.minX + .05), Y + 1 + k * .62 + lift, Y + 1.55 + k * .62 + lift, z0, z0 + 3.42); }
  });

  // --- The bridge and the shops beside it -------------------------------------------------------------------------
  {
    const Y = L.hall;
    // Something stands on every line along the bridge, and there is always a way past it on the other side.
    // The deck in the middle is open but for its edges: the board of departures on one side, seats and plants on the other.
    totem(MIDDLE, Y, 184, 2.4, true, 'DEPARTURES'); planter(MIDDLE - 3.6, Y, 184.1, 2.6, .9); planter(MIDDLE + 3.6, Y, 184.1, 2.6, .9); bench(MIDDLE, Y, 195.9, 3, .6); planter(MIDDLE - 3.6, Y, 195.9, 2.6, .9); planter(MIDDLE + 3.6, Y, 195.9, 2.6, .9);
    both(x => { planter(x(-75.8), Y, 186.4, .9, 2.8); planter(x(-75.8), Y, 193.6, .9, 2.8); });
    both((x) => { planter(x(-83.5), Y, 188, 3.2, 1); bench(x(-79.6), Y, 192.4, 3, .6); box(white, x(-88), x(-86.4), Y, Y + 1.1, 191.6, 193.2, 'top'); box(green, x(-88.2), x(-86.2), Y + 2.3, Y + 2.42, 191.4, 193.4, true); box(steel, x(-87.25), x(-87.15), Y + 1.1, Y + 2.3, 192.35, 192.45); });
    const shops = [['KAYA TOAST', tan, -88.6], ['BAKERY', wood, -79.3], ['BOOKS', blue, -70], ['TEA', seat, -60.7], ['GIFTS', red, -51.4]] as const;
    for (const [name, colour, cx] of shops) {
      box(colour, cx - 4.4, cx + 4.4, Y + 2.7, Y + 3.5, BOX.minZ, BOX.minZ + .5, true); board(name, cx, Y + 3.1, BOX.minZ + .52, 4.4, .55, 0, INK);
      box(shopLight, cx - 3.9, cx + 3.9, Y + .9, Y + 2.6, BOX.minZ + .01, BOX.minZ + .05); for (const dx of [-4.4, -1.4, 1.4, 4.4]) box(steel, cx + dx - .08, cx + dx + .08, Y, Y + 2.7, BOX.minZ, BOX.minZ + .3);
      box(white, cx - 3.8, cx - 1.6, Y, Y + 1.05, BOX.minZ + .05, BOX.minZ + .75, 'top'); box(white, cx + 1.6, cx + 3.8, Y, Y + 1.05, BOX.minZ + .05, BOX.minZ + .75, 'top');
    }
    both((x) => { planter(x(-85), Y, 175.2, 3, .9); drum(wood, x(-80), Y + .7, Y + .76, 174, .45); drum(steel, x(-80), Y, Y + .7, 174, .06); stop(x(-80) - .35, x(-80) + .35, Y, Y + .76, 173.65, 174.35, true); box(tan, x(-76.4), x(-74), Y, Y + 1.1, 172.6, 173.9, 'top'); box(tan, x(-76.6), x(-73.8), Y + 2.2, Y + 2.32, 172.4, 174.1, true); for (const px of [-76.4, -74]) box(steel, x(px) - .04, x(px) + .04, Y + 1.1, Y + 2.2, 173.2, 173.3); });
    bench(MIDDLE, Y, 175.3, 3.2, .55); bin(MIDDLE + 2.4, Y, 175.4);
    for (let cx = -90; cx <= -50; cx += 5) box(lamp, cx - 1.6, cx + 1.6, highCeiling - .06, highCeiling - .01, 172.6, 172.9);
    for (const cz of [178.6, 201]) for (let cx = -90; cx <= -50; cx += 5) box(lamp, cx - 1.6, cx + 1.6, highCeiling - .06, highCeiling - .01, cz - .15, cz + .15);
    // The edge of the opening to the glass hall, faced and lit from below.
    for (const [z0, z1] of [[ATRIUM.minZ, ATRIUM.minZ + .2], [ATRIUM.maxZ - .2, ATRIUM.maxZ]] as const) box(rib, ATRIUM.minX, ATRIUM.maxX, -.75, -.03, z0, z1); for (const [x0, x1] of [[ATRIUM.minX, ATRIUM.minX + .2], [ATRIUM.maxX - .2, ATRIUM.maxX]] as const) box(rib, x0, x1, -.75, -.03, ATRIUM.minZ, ATRIUM.maxZ);
    hanging('CHANGI AIRPORT', MIDDLE - 14, Y + 4, 190, 6.4, .8, true, LINE); hanging('CHANGI AIRPORT', MIDDLE + 14, Y + 4, 190, 6.4, .8, true, LINE);
  }

  // --- The platform -----------------------------------------------------------------------------------------------
  {
    const Y = L.platform;
    box(granite, PLATFORM.minX, PLATFORM.maxX, L.track, Y, PLATFORM.minZ, PLATFORM.maxZ); stop(PLATFORM.minX, PLATFORM.maxX, L.track, Y - .01, PLATFORM.minZ, PLATFORM.maxZ); floorAt('platform', PLATFORM, Y);
    for (const z of [SCREENS.north, SCREENS.south]) {
      const inside = z < 190 ? 1 : -1, doors = stationScreenDoors()[z < 190 ? 'north' : 'south'], half = SCREENS.doorWidth / 2;
      let from = PLATFORM.minX;
      for (const door of [...doors, null]) {
        const to = door ? door.x - half : PLATFORM.maxX;
        box(steel, from, to, Y, Y + .3, z - .07, z + .07); box(pane, from, to, Y + .3, Y + 2.3, z - .03, z + .03); stop(from, to, Y, Y + 2.7, z - .08, z + .08);
        for (let x = from; x <= to + .01; x += Math.max(.6, (to - from) / Math.max(1, Math.round((to - from) / 1.9)))) box(steel, x - .04, x + .04, Y + .3, Y + 2.3, z - .06, z + .06);
        if (!door) break;
        from = door.x + half; stop(door.x - half, door.x + half, Y + 2.3, Y + 2.7, z - .08, z + .08);
        for (const s of [-1, 1]) box(yellow, door.x + s * half - .05, door.x + s * half + .05, Y, Y + 2.3, z - .09, z + .09);
        if (door.open) box(green, door.x - .5, door.x + .5, Y + 2.38, Y + 2.46, z + inside * .1, z + inside * .12);
        else { box(steel, door.x - half, door.x + half, Y, Y + .3, z - .05, z + .05); box(pane, door.x - half, door.x + half, Y + .3, Y + 2.3, z - .03, z + .03); box(steel, door.x - .05, door.x + .05, Y, Y + 2.3, z - .05, z + .05); box(red, door.x - .5, door.x + .5, Y + 2.38, Y + 2.46, z + inside * .1, z + inside * .12); stop(door.x - half, door.x + half, Y, Y + 2.3, z - .08, z + .08); }
        for (const dx of [-1.6, 1.6]) box(yellow, door.x + dx - .12, door.x + dx + .12, Y, Y + .008, z + inside * .8 - .5, z + inside * .8 + .5);
      }
      box(white, PLATFORM.minX, PLATFORM.maxX, Y + 2.3, Y + 2.7, z - .1, z + .1); box(green, PLATFORM.minX, PLATFORM.maxX, Y + 2.56, Y + 2.62, z + inside * .1, z + inside * .115);
      box(yellow, PLATFORM.minX, PLATFORM.maxX, Y, Y + .006, z + inside * .36 - .09, z + inside * .36 + .09);
      for (const x of [-110, -84, -56, -30]) board(z < 190 ? 'PLATFORM A   LINE CLOSED' : 'PLATFORM B   TANAH MERAH', x, Y + 2.46, z + inside * .125, 4.6, .26, z < 190 ? 0 : Math.PI, z < 190 ? '#8a2f28' : LINE);
    }
    // The ends of the platform: a guard, with the steps to the track at each side of it.
    both(x => { guard(x(-125.95), x(-125.95), 185.6, 194.4, Y); for (const z of [182.35, 197.65]) box(red, x(-126), x(-125.9), Y, Y + 1.1, z - .1, z + .1); });
    // What holds the halls up: pairs of columns under each, and a broad pier under the bridge at each side of its middle.
    both((x) => {
      for (const cx of [-112, -102]) for (const cz of [186.2, 193.8]) { drum(wallPanel, x(cx), Y, lowCeiling, cz, .55, true, 24); drum(rib, x(cx), Y, Y + .22, cz, .62); drum(rib, x(cx), lowCeiling - .25, lowCeiling, cz, .7); }
      box(wallPanel, x(-84.2), x(-81.8), Y, L.hall - .9, 189.2, 190.8, true); box(rib, x(-84.3), x(-81.7), Y, Y + .22, 189.1, 190.9);
      box(rib, x(-84.6), x(-81.4), L.hall - .9, lowCeiling, 187, 193);
      // Under the hall's end: a waiting room of glass and benches, vending machines, and room to walk round both.
      machine(x(-107), Y, 189.3, 1.7, .85, 2, red, screenBlue, 'n'); machine(x(-107), Y, 190.7, 1.7, .85, 2, blue, screenBlue, 's');
      bench(x(-117.6), Y, 186.4, 3, .6); bench(x(-117.6), Y, 193.6, 3, .6); bench(x(-97.5), Y, 190, .7, 3.4); box(steel, x(-97.5) - .04, x(-97.5) + .04, Y + .46, Y + 1.15, 188.4, 191.6, true);
      totem(x(-94), Y, 188.4, 1.8, true, 'EXITS  A  B'); planter(x(-89.6), Y, 190.4, 3, 1); bin(x(-104.6), Y, 188); bin(x(-104.6), Y, 192);
      // Behind the foot of each flight, a hose cabinet and a kiosk, so nobody comes down it looking at an empty floor.
      box(red, x(-76.6), x(-75.9), Y, Y + 1.35, 186.4, 187.5, 'top'); box(tan, x(-77), x(-75.2), Y, Y + 1.1, 194.1, 195.3, 'top'); box(tan, x(-77.2), x(-75), Y + 2.25, Y + 2.37, 193.9, 195.5, true); for (const px of [-77, -75.2]) box(steel, x(px) - .04, x(px) + .04, Y + 1.1, Y + 2.25, 194.65, 194.75);
      bench(x(-79.5), Y, 187.6, 2.8, .6);
    });
    // The platform supervisor's booth, against the shut line in the middle, with a door on each long side. The floor south of it is clear.
    {
      const x0 = -72.6, x1 = -67.4, z0 = 183.7, z1 = 186.7;
      for (const [z, gap] of [[z0, -71.4], [z1, -68.6]] as const) for (const [a, b] of [[x0, gap - .65], [gap + .65, x1]] as const) { box(white, a, b, Y, Y + 1.05, z - .07, z + .07, true); box(pane, a, b, Y + 1.05, Y + 2.4, z - .04, z + .04); stop(a, b, Y + 1.05, Y + 2.4, z - .07, z + .07); }
      for (const x of [x0, x1]) { box(white, x - .07, x + .07, Y, Y + 1.05, z0, z1, true); box(pane, x - .04, x + .04, Y + 1.05, Y + 2.4, z0, z1); stop(x - .07, x + .07, Y + 1.05, Y + 2.4, z0, z1); }
      box(white, x0 - .3, x1 + .3, Y + 2.4, Y + 2.62, z0 - .3, z1 + .3, true); box(green, x0 - .32, x1 + .32, Y + 2.45, Y + 2.52, z0 - .32, z1 + .32); box(lamp, x0 + 1, x1 - 1, Y + 2.36, Y + 2.39, 185, 185.4); box(dark, -70.9, -69.1, Y, Y + .8, 185.4, 186.2, 'top'); for (const x of [-70.5, -69.6]) box(screenBlue, x - .3, x + .3, Y + .86, Y + 1.22, 185.78, 185.82);
    }
    // Light under the halls, and the names of the place over the platform.
    both((x) => {
      for (const cz of [185, 195]) box(lamp, x(-126), x(-93), lowCeiling - .06, lowCeiling - .01, cz - .14, cz + .14); for (const cz of [190]) for (let cx = -113; cx < -93; cx += 5) box(lamp, x(cx - 1.4), x(cx + 1.4), lowCeiling - .06, lowCeiling - .01, cz - .14, cz + .14);
      for (const cz of [179.6]) for (let cx = -130; cx < -93; cx += 9) box(workLamp, x(cx - .5), x(cx + .5), lowCeiling - .1, lowCeiling - .02, cz - .1, cz + .1);
      box(ceiling, x(BOX.minX), x(-92), lowCeiling - .02, lowCeiling, 182, 198); hanging('CHANGI AIRPORT', x(-99), Y + 3.6, 190, 5.4, .7, true, LINE); hanging('WAY OUT', x(-90.4), Y + 3.3, 190, 3, .5, true, '#c79a1c');
    });
  }

  // --- The tracks -------------------------------------------------------------------------------------------------
  {
    const Y = L.track; box(bed, BOX.minX, BOX.maxX, Y - .3, Y, 177.2, 202.8); floorAt('north-track', { minX: BOX.minX, maxX: BOX.maxX, minZ: 177.2, maxZ: 182 }, Y, 11); floorAt('south-track', { minX: BOX.minX, maxX: BOX.maxX, minZ: 198, maxZ: 202.8 }, Y);
    both(x => floorAt(`crossover-${x(-131)}`, { minX: Math.min(x(-134), x(-128.4)), maxX: Math.max(x(-134), x(-128.4)), minZ: 182, maxZ: 198 }, Y));
    for (const z of [179.6, 199.75]) {
      for (const dz of [-.72, .72]) box(steel, BOX.minX, BOX.maxX, Y + .1, Y + .24, z + dz - .04, z + dz + .04);
      for (let x = BOX.minX + .6; x < BOX.maxX; x += z < 190 ? 1 : 2) box(concrete, x - .13, x + .13, Y, Y + .1, z - 1.2, z + 1.2);
    }
    // The shut line: a works trolley, sleepers in stacks, cable drums and a generator, so its length is walked in stages.
    both((x) => {
      box(yellow, x(-92), x(-88.6), Y + .45, Y + .62, 178.6, 180.6, 'top'); stop(x(-92), x(-88.6), Y, Y + .45, 178.6, 180.6); for (const px of [-91.4, -89.2]) for (const pz of [178.9, 180.3]) drum(black, x(px), Y + .12, Y + .45, pz, .2); box(tan, x(-91.7), x(-90.2), Y + .62, Y + 1.5, 178.8, 180.4, 'top');
      for (let k = 0; k < 4; k++) box(k % 2 ? concrete : wood, x(-116.4), x(-113.8), Y + k * .27, Y + k * .27 + .24, 179.9, 181.5); stop(x(-116.4), x(-113.8), Y, Y + 1.05, 179.9, 181.5, true);
      drum(wood, x(-124.6), Y, Y + 1.15, 178.2, .7, true); drum(wood, x(-121), Y, Y + 1.15, 181, .7, true);
      box(yellow, x(-83.4), x(-81), Y, Y + 1.5, 180.2, 181.6, 'top'); box(black, x(-83.2), x(-81.2), Y + .4, Y + 1.1, 180.18, 180.2);
      for (let k = 0; k < 3; k++) { const cx = -99.5 - k * 1.1; box(red, x(cx) - .16, x(cx) + .16, Y, Y + .7, 180.9, 181.2); box(white, x(cx) - .165, x(cx) + .165, Y + .35, Y + .5, 180.89, 181.21); }
      box(steel, x(-108.6), x(-106.8), Y, Y + 1.9, 177.25, 177.95, true); box(green, x(-108.5), x(-106.9), Y + .3, Y + 1.7, 177.95, 177.97);
    });
    box(concrete, MIDDLE - 1.5, MIDDLE + 1.5, Y, Y + 1.1, 178.4, 179.4, 'top'); box(red, MIDDLE - 1.5, MIDDLE + 1.5, Y + .7, Y + .85, 179.4, 179.42); box(workLamp, MIDDLE - .15, MIDDLE + .15, Y + 1.1, Y + 1.35, 178.8, 179);
    for (const [x, text, colour] of [[-118, 'MIND THE GAP', '#0f8a4a'], [-80, 'NEXT STOP  THE SEA', '#33617f'], [-60, 'LAKSA AFTER LANDING', '#b0552f'], [-22, 'STAND BEHIND THE YELLOW LINE', '#8a6a14']] as const) board(text, x, L.platform + 1.5, 177.24, 6, 1.5, 0, colour);
    // Pipes and trays along the tunnel wall.
    for (const [y, m] of [[-8, steel], [-8.35, dark], [-7.6, red]] as const) box(m, BOX.minX, BOX.maxX, y, y + .14, 177.2, 177.38);
  }

  // --- The train --------------------------------------------------------------------------------------------------
  {
    const Y = L.platform, { minZ, maxZ } = TRAIN, T = .1, roof = Y + 2.35, half = .75, cars = stationCars(), end = cars[0].minX, last = cars.at(-1)!.maxX;
    stop(end, last, L.track, Y - .01, minZ, maxZ); floorAt('train', { minX: end, maxX: last, minZ: PLATFORM.maxZ - .01, maxZ }, Y);
    box(dark, end, last, Y - .7, Y - .12, minZ + .1, maxZ - .1); box(granite, end, last, Y - .12, Y, minZ, maxZ); box(steel, end, last, Y - .16, Y - .02, PLATFORM.maxZ, minZ + .02);
    box(white, end, last, roof, roof + .22, minZ, maxZ, 'top'); box(steel, end + 1, last - 1, roof + .22, roof + .42, minZ + .7, maxZ - .7); for (const z of [minZ + .9, maxZ - 1.05]) box(lamp, end + .5, last - .5, roof - .05, roof - .01, z, z + .15);
    for (let x = end + 3; x < last; x += 5.6) for (const s of [-1, 1]) box(black, x - .5, x + .5, L.track + .24, L.track + 1, 199.75 + s * .72 - .06, 199.75 + s * .72 + .06);
    /** One length of the car's side: red below, a window, white above. */
    const side = (x0: number, x1: number, z0: number, z1: number, window = true) => {
      box(white, x0, x1, Y, Y + .85, z0, z1); box(window ? pane : white, x0, x1, Y + .85, Y + 1.85, window ? (z0 + z1) / 2 - .02 : z0, window ? (z0 + z1) / 2 + .02 : z1); box(white, x0, x1, Y + 1.85, roof, z0, z1); stop(x0, x1, Y, roof, z0, z1);
      const outer = z0 < 199.75 ? [z0 - .012, z0] : [z1, z1 + .012]; box(green, x0, x1, Y + .5, Y + .68, outer[0], outer[1]); box(red, x0, x1, Y + .36, Y + .46, outer[0], outer[1]);
    };
    for (const [i, car] of cars.entries()) {
      const edges = [car.minX, ...car.doors.flatMap(d => [d - half, d + half]), car.maxX];
      for (let k = 0; k < edges.length; k += 2) {
        const a = edges[k], b = edges[k + 1]; side(a, b, minZ, minZ + T); side(a, b, maxZ - T, maxZ);
        const s0 = a + (k === 0 ? .9 : .5), s1 = b - (k === edges.length - 2 ? .9 : .5);
        // Seats down both sides between the doors, and a screen beside each door to stand behind.
        for (const [z0, z1] of [[minZ + T, minZ + T + .46], [maxZ - T - .46, maxZ - T]] as const) { box(seat, s0, s1, Y + .32, Y + .45, z0, z1, 'top'); stop(s0, s1, Y, Y + .32, z0, z1); box(seat, s0, s1, Y + .45, Y + .84, z0 < 199 ? z0 : z1 - .06, z0 < 199 ? z0 + .06 : z1); }
        for (const [x, near] of [[a, k > 0], [b, k < edges.length - 2]] as const) if (near) for (const [z0, z1] of [[minZ + T, minZ + .75], [maxZ - .75, maxZ - T]] as const) { const at = x === a ? a + .05 : b - .05; box(steel, at - .035, at + .035, Y, Y + .9, z0, z1, true); box(pane, at - .02, at + .02, Y + .9, Y + 1.9, z0, z1); stop(at - .035, at + .035, Y + .9, Y + 1.9, z0, z1); }
        drum(yellow, (a + b) / 2, Y, roof, 199.75, .025, false, 8);
      }
      for (const d of car.doors) { box(white, d - half, d + half, Y + 2.02, roof, minZ, minZ + T); stop(d - half, d + half, Y + 2.02, roof, minZ, minZ + T); side(d - half, d + half, maxZ - T, maxZ); box(black, d - .015, d + .015, Y, Y + 2, maxZ - T - .01, maxZ - T); for (const s of [-1, 1]) box(red, d + s * (half + .02) - .02, d + s * (half + .02) + .02, Y, Y + 2.02, minZ - .02, minZ + T); drum(yellow, d, Y, roof, 199.75, .025, false, 8); }
      // Between two cars: the wall narrows to the gangway.
      if (i < cars.length - 1) { const x0 = car.maxX - .1, x1 = cars[i + 1].minX + .1; for (const [z0, z1] of [[minZ, minZ + .8], [maxZ - .8, maxZ]] as const) box(dark, x0, x1, Y, roof, z0, z1, true); }
      board(i === 3 ? 'CHANGI AIRPORT' : 'TANAH MERAH', car.x + 3.7, Y + 2.1, minZ - .014, 2.2, .22, Math.PI, '#101416', '#ffc45c');
    }
    // Each end of it: a cab front with its door down as a ramp to the track.
    both((x, out) => {
      const at = x(end), back = at - out * .25;
      for (const [z0, z1] of [[minZ, 199.15], [200.35, maxZ]] as const) { box(white, at, back, Y - .5, Y + 1, z0, z1, true); box(pane, at, back, Y + 1, Y + 1.95, z0 + .1, z1 - .1); box(white, at, back, Y + 1.95, roof, z0, z1); stop(at, back, Y + 1, roof, z0, z1); box(workLamp, at, at + out * .03, Y + .35, Y + .55, (z0 + z1) / 2 - .25, (z0 + z1) / 2 + .25); }
      box(green, at, back, Y + 2, roof, 199.15, 200.35, true); const foot = at + out * 2.5; slope(steel, at, Y - .1, foot, L.track - .1, 199.2, 200.3, .1);
      surfaces.push({ id: `train-ramp-${out < 0 ? 'west' : 'east'}`, routeId: 'changi-station', minX: Math.min(at, foot), maxX: Math.max(at, foot), minZ: 199.2, maxZ: 200.3, axis: 'x', startHeight: out < 0 ? L.track : Y, endHeight: out < 0 ? Y : L.track });
    });
  }

  // --- The staff corridor -----------------------------------------------------------------------------------------
  {
    const Y = L.platform, C = CORRIDOR; box(concrete, C.minX, C.maxX, Y - .3, Y, C.minZ, C.maxZ); stop(C.minX, C.maxX, L.track - 1, Y - .01, C.minZ, C.maxZ); floorAt('corridor', C, Y);
    both(x => { box(concrete, x(BOX.minX), x(C.minX), L.track, lowCeiling, C.minZ, C.maxZ, true); });
    for (const [z, y, m] of [[171, -7.2, steel], [171.5, -7.3, dark], [172.2, -7.1, steel], [175.6, -7.4, red]] as const) box(m, C.minX, C.maxX, y, y + .28, z - .14, z + .14);
    // Walls across it with their openings on alternate sides, so no shot runs its length.
    both((x) => { for (const [cx, z0, z1] of [[-112, 170, 173.6], [-97, 172.9, 176.4], [-84, 170, 173.4]] as const) { box(concrete, x(cx - .15), x(cx + .15), Y, lowCeiling, z0, z1, true); box(yellow, x(cx - .18), x(cx + .18), Y, Y + 2.2, z0 > 171 ? z0 - .06 : z1, z0 > 171 ? z0 : z1 + .06); } });
    both((x) => {
      for (const [cx, z] of [[-107, 170.6], [-91, 170.6], [-78.5, 175.8]] as const) { for (let k = 0; k < 4; k++) box(k % 2 ? steel : white, x(cx + k * .82), x(cx + .78 + k * .82), Y, Y + 2, z - .4, z + .4); stop(x(cx), x(cx + 3.28), Y, Y + 2, z - .4, z + .4); }
      box(green, x(-101.6), x(-99.2), Y, Y + 1.5, 171.4, 172.8, 'top'); box(dark, x(-101.4), x(-99.4), Y + .5, Y + 1.1, 172.8, 172.82); box(steel, x(-88.4), x(-86.8), Y, Y + 1.2, 174.6, 175.9, 'top');
      for (let k = 0; k < 3; k++) box(tan, x(-81.4 + k * .1), x(-80.3 + k * .1), Y + k * .5, Y + .48 + k * .5, 171.2, 172.3); stop(x(-81.4), x(-80.1), Y, Y + 1.5, 171.2, 172.3, true);
      for (let cx = -124; cx < -72; cx += 7) box(workLamp, x(cx - .6), x(cx + .6), lowCeiling - .7, lowCeiling - .6, 173.7, 173.9);
      board('STAFF ONLY', x(-118), Y + 2.2, 176.37, 2.4, .4, Math.PI, '#8a2f28');
    });
    box(dark, MIDDLE - 1.6, MIDDLE + 1.6, Y, Y + 2.4, 170.4, 172.6, true); for (let k = 0; k < 4; k++) box(k % 2 ? workLamp : green, MIDDLE - 1.2 + k * .7, MIDDLE - .9 + k * .7, Y + 1.6, Y + 1.75, 172.6, 172.62);
  }

  // --- The glass hall on the street -------------------------------------------------------------------------------
  {
    const G = GLASS, H = 6.4, bay = 8, mid = (G.minZ + G.maxZ) / 2;
    // Bays of glass between the columns, every third one a way in, and the ends open under their canopies.
    for (const z of [G.minZ, G.maxZ]) for (let i = 0; i < 11; i++) {
      const x0 = G.minX + i * bay, x1 = x0 + bay, open = i % 3 === 1;
      box(steel, x0 - .16, x0 + .16, 0, H, z - .2, z + .2, true, true);
      if (!open) { box(steel, x0 + .16, x1 - .16, 0, .35, z - .06, z + .06); box(pane, x0 + .16, x1 - .16, .35, H - .4, z - .03, z + .03); stop(x0, x1, 0, H, z - .08, z + .08); for (const y of [2.4, 4.4]) box(steel, x0, x1, y, y + .08, z - .05, z + .05); box(steel, (x0 + x1) / 2 - .05, (x0 + x1) / 2 + .05, .35, H - .4, z - .05, z + .05); }
      else for (const dx of [2.2, 4, 5.8]) drum(steel, x0 + dx, 0, .95, z, .12, true, 12);
    }
    both((x, out) => {
      const ex = x(G.minX); box(steel, ex - .16, ex + .16, 0, H, G.maxZ - .2, G.maxZ + .2, true, true);
      for (const [z0, z1] of [[G.minZ, 186.5], [193.5, G.maxZ]] as const) { box(steel, ex - .06, ex + .06, 0, .35, z0, z1); box(pane, ex - .03, ex + .03, .35, H - .4, z0, z1); stop(ex - .08, ex + .08, 0, H, z0, z1); box(steel, ex - .16, ex + .16, 0, H, z0 < 190 ? z1 - .16 : z0 - .16, z0 < 190 ? z1 + .16 : z0 + .16, true, true); }
      for (const z of [188, 190, 192]) drum(steel, ex + out * .5, 0, .95, z, .12, true, 12);
      box(steel, ex, ex + out * 6, 3.6, 3.85, 185.6, 194.4, false, true); for (const z of [186.2, 193.8]) drum(steel, ex + out * 5.4, 0, 3.6, z, .14, true, 12);
      const words = board(out < 0 ? 'CG2  CHANGI AIRPORT  A' : 'CG2  CHANGI AIRPORT  B', ex + out * 6.05, 4.5, 190, 7.4, 1, out * Math.PI / 2, LINE); words.name = 'changi-station-sign'; box(black, ex + out * 5.9, ex + out * 6, 3.9, 5.1, 186.1, 193.9);
      // Its fire stair comes up in a low kiosk on the lawn, open at its head.
      const s = STATION_STAIRS.find(s => s.id === (out < 0 ? 'west-fire' : 'east-fire'))!, r = stairRect(s);
      for (const z of [r.minZ - .12, r.maxZ + .12]) { box(wallPanel, r.minX - .1, r.maxX + .1, 0, 1.05, z - .1, z + .1, true, true); box(pane, r.minX, r.maxX, 1.05, 2.5, z - .04, z + .04); stop(r.minX, r.maxX, 1.05, 2.5, z - .1, z + .1); }
      const far = s.to.x; box(wallPanel, far - out * .02, far - out * .2, 0, 2.5, r.minZ - .2, r.maxZ + .2, true, true); box(steel, r.minX - .5, r.maxX + .5, 2.5, 2.72, r.minZ - .5, r.maxZ + .5, true, true); board('EXIT', s.from.x + out * .52, 2.61, s.z, 1.6, .3, out * Math.PI / 2, EXIT);
      // The guards round the escalators' well, and a line of seats and a planter each side of it.
      const e = stairRect(STATION_STAIRS.find(s => s.id === (out < 0 ? 'west-street' : 'east-street'))!);
      for (const z of [e.minZ - .05, e.maxZ + .05]) guard(e.minX, e.maxX, z, z, 0); guard(x(-108.05), x(-108.05), e.minZ, e.maxZ, 0);
      planter(x(-101), 0, 182.4, 4, 1); planter(x(-101), 0, 197.8, 4, 1); bench(x(-93), 0, 180, 3, .6); bench(x(-93), 0, 200, 3, .6);
      machine(x(-111.6), 0, 182.6, 1, 1.8, 2, green, screenBlue, out < 0 ? 'e' : 'w'); machine(x(-111.6), 0, 197.4, 1, 1.8, 2, white, screenBlue, out < 0 ? 'e' : 'w');
    });
    // The well: a guard all round it, with seats and planters behind so the edge is held as well as looked over.
    for (const z of [ATRIUM.minZ - .05, ATRIUM.maxZ + .05]) guard(ATRIUM.minX, ATRIUM.maxX, z, z, 0); for (const x of [ATRIUM.minX - .05, ATRIUM.maxX + .05]) guard(x, x, ATRIUM.minZ, ATRIUM.maxZ, 0);
    for (const x of [-82, -58]) { planter(x, 0, 179.7, 4, .8); planter(x, 0, 200.3, 4, .8); } totem(MIDDLE, 0, 179.8, 2.6, true, 'CHANGI AIRPORT'); totem(MIDDLE, 0, 200.2, 2.6, true, 'CHANGI AIRPORT');
    // The roof: a shallow vault of glass on ribs, over a gutter down each side.
    const n = 8, rise = 3.2, wide = mid - G.minZ + .6, arc = (k: number) => ({ z: mid - wide * Math.cos(Math.PI * k / n), y: H + rise * Math.sin(Math.PI * k / n) });
    for (const z of [G.minZ, G.maxZ]) box(steel, G.minX - .6, G.maxX + .6, H - .4, H + .1, z - .4, z + .4, false, true);
    for (let k = 0; k < n; k++) {
      const a = arc(k), b = arc(k + 1), long = Math.hypot(b.z - a.z, b.y - a.y), tilt = -Math.atan2(b.y - a.y, b.z - a.z);
      const sheet = new THREE.BoxGeometry(G.maxX - G.minX + 1, .05, long); sheet.rotateX(tilt); sheet.translate(MIDDLE, (a.y + b.y) / 2, (a.z + b.z) / 2); put(sheet, pane, MIDDLE, 8);
      for (let i = 0; i <= 11; i++) { const beam = new THREE.BoxGeometry(.22, .3, long + .1); beam.rotateX(tilt); beam.translate(G.minX + i * bay, (a.y + b.y) / 2 - .1, (a.z + b.z) / 2); put(beam, steel, G.minX + i * bay, 8, true); }
      if (k) box(steel, G.minX - .4, G.maxX + .4, a.y - .1, a.y + .06, a.z - .06, a.z + .06, false, true);
    }
    for (let i = 0; i < 11; i++) box(lamp, G.minX + i * bay + 2, G.minX + i * bay + 6, H - .5, H - .42, G.minZ + .5, G.minZ + .66); for (let i = 0; i < 11; i++) box(lamp, G.minX + i * bay + 2, G.minX + i * bay + 6, H - .5, H - .42, G.maxZ - .66, G.maxZ - .5);
    const name = board('CHANGI AIRPORT STATION', MIDDLE, H + .15, G.minZ - .5, 18, 1.3, Math.PI, LINE); name.name = 'changi-station-sign'; box(black, MIDDLE - 9.2, MIDDLE + 9.2, H - .6, H + .9, G.minZ - .47, G.minZ - .4);
  }

  // One mesh for each material in each part of the station.
  // Every look and every round down here meets these meshes: each finds its triangles by where they are.
  const undo: (() => void)[] = [];
  for (const [key, { material, pieces, shadow }] of parts) {
    let vertices = 0, indices = 0; for (const p of pieces) { vertices += p.getAttribute('position').count; indices += p.index!.count; }
    const position = new Float32Array(vertices * 3), normal = new Float32Array(vertices * 3), color = new Float32Array(vertices * 3), uv = new Float32Array(vertices * 2), index = new Uint32Array(indices); let v = 0, i = 0;
    for (const p of pieces) { position.set(p.getAttribute('position').array, v * 3); normal.set(p.getAttribute('normal').array, v * 3); color.set(p.getAttribute('color').array, v * 3); uv.set(p.getAttribute('uv').array, v * 2); for (let k = 0; k < p.index!.count; k++) index[i++] = p.index!.getX(k) + v; v += p.getAttribute('position').count; p.dispose(); }
    const whole = geo(new THREE.BufferGeometry()); whole.setAttribute('position', new THREE.BufferAttribute(position, 3)); whole.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); whole.setAttribute('color', new THREE.BufferAttribute(color, 3)); whole.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); whole.setIndex(new THREE.BufferAttribute(index, 1));
    const mesh = new THREE.Mesh(whole, material); mesh.name = `changi-station:${key.split(':')[0]}`; mesh.castShadow = shadow; mesh.receiveShadow = material !== glass; if (!shadow) mesh.userData.noShadowCast = true; root.add(mesh); undo.push(lazyRaycast(mesh, 12));
  }
  scene.add(root);
  return { root, surfaces, obstacles, dispose: () => undo.forEach(done => done()) };
}
