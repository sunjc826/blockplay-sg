/** Marina Bay's two conservatories: leaning glass shells with white arches standing outside the glass, and a garden
 * modelled inside each that is seen through the glass. Nobody goes in: each is one solid oval to walk and shoot round.
 * World metres. The arches and the grey-green glazing follow the accepted conservatory-road-03-90 reference; the
 * lean, the proportions and everything inside were drawn from general knowledge of the buildings. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Obstacle } from './region-collision';

/** `rx` and `rz` are the oval's half sizes on the ground; `lean` is how far the top stands off-centre along x. */
export interface MarinaGlasshouse { id: string; name: string; x: number; z: number; rx: number; rz: number; height: number; lean: number }
export const MARINA_GLASSHOUSES: readonly MarinaGlasshouse[] = [
  { id: 'flower-dome', name: 'Flower Dome', x: 172, z: -100, rx: 14, rz: 21, height: 13, lean: -6 },
  { id: 'cloud-forest', name: 'Cloud Forest', x: 173, z: -57, rx: 13, rz: 14, height: 22, lean: -7 },
];
/** The closed lobby at the south end of each shell: half width, depth and height. */
const LOBBY = { half: 5, depth: 3, height: 3.4 };

/** The oval a shell stands on, as a convex outline. */
export function glasshouseFootprint(house: MarinaGlasshouse, points = 20) {
  return Array.from({ length: points }, (_, i) => { const a = i / points * Math.PI * 2; return { x: house.x + Math.cos(a) * house.rx, z: house.z + Math.sin(a) * house.rz }; });
}
/** What stops a walker and a shot: the oval, as tall as the shell, and the lobby. The lean overhangs the oval a little on its high side. */
export function glasshouseObstacles(house: MarinaGlasshouse): Obstacle[] {
  return [
    { minX: house.x - house.rx, maxX: house.x + house.rx, minZ: house.z - house.rz, maxZ: house.z + house.rz, maxY: house.height, footprint: glasshouseFootprint(house) },
    { minX: house.x - LOBBY.half, maxX: house.x + LOBBY.half, minZ: house.z + house.rz - 1, maxZ: house.z + house.rz + LOBBY.depth - 1, maxY: LOBBY.height },
  ];
}

/** Whether a spot inside a shell has `clear` metres of room under the glass. Metres from the shell's centre. */
function under(house: MarinaGlasshouse, x: number, y: number, z: number, clear = .6) {
  const up = (y + clear) / house.height, across = (x - house.lean * up) / house.rx, along = z / house.rz;
  return across * across + up * up + along * along < .92;
}
/** A point on the shell: half an oval dome pushed over, so its top stands towards one side and that side rises steeply. */
const onShell = (house: MarinaGlasshouse, x: number, y: number, z: number, swell = 1) => new THREE.Vector3((house.rx * x + house.lean * y) * swell, house.height * y * swell, house.rz * z * swell);

/** Solid parts are gathered by colour and merged into one mesh for each shell. */
class Parts {
  readonly list: THREE.BufferGeometry[] = [];
  add(geometry: THREE.BufferGeometry, color: string) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry; if (flat !== geometry) geometry.dispose();
    flat.deleteAttribute('uv'); flat.computeVertexNormals();
    const c = new THREE.Color(color), count = flat.getAttribute('position').count, colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3);
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3)); this.list.push(flat); return flat;
  }
  /** A box standing on `y`, turned by `yaw`. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, yaw = 0) { return this.add(new THREE.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y + h / 2, z), color); }
  /** An upright round post or trunk standing on `y`. */
  post(x: number, y: number, z: number, low: number, high: number, tall: number, color: string, sides = 12) { return this.add(new THREE.CylinderGeometry(high, low, tall, sides).translate(x, y + tall / 2, z), color); }
}

/** Inside the Flower Dome: one path down the middle, flower beds on the low side, and a planted bank under
 * the tall side with fat-trunked trees on it. */
/** Heights of the Flower Dome's planted bank, step by step from the path. */
const FLOWER_BANK = [1.2, 2.4, 1.2];
function flowerDome(parts: Parts, house: MarinaGlasshouse) {
  const colours = ['#c9567a', '#e0a13c', '#8a5fb0', '#d9d26a', '#cf4f3f'];
  parts.box(0, .04, 0, 3.2, .06, house.rz * 2 - 3, '#e2d9c3');
  for (let i = -3; i <= 3; i++) for (const x of [4.2, 8]) { const z = i * 5.2; if (under(house, x + 1.4, .9, z)) { parts.box(x, 0, z, 2.8, .7, 3.6, '#8a7d68'); parts.box(x, .7, z, 2.4, .35, 3.2, colours[(i + 7 + Math.round(x)) % 5]); } }
  // A planted bank along the tall side: it rises to a ridge and falls again, so neither side looks at a blank wall.
  const bank = FLOWER_BANK;
  bank.forEach((top, i) => { const x = -5.5 - i * 3.1, length = (house.rz - 6 - i * 2.6) * 2; parts.box(x, 0, 0, 3.1, top, length, '#b3a78f'); parts.box(x, top, 0, 3.1, .08, length, '#6f9160'); });
}
/** The trees on the Flower Dome's bank, in world metres. The scene plants them from the species kit. */
export function flowerDomeTrees() {
  const house = MARINA_GLASSHOUSES[0], out: { x: number; z: number; base: number; height: number }[] = [];
  for (const [x, z, tall] of [[-5.5, -9, 5], [-8.6, 3, 6.5], [-5.5, 11, 4.5], [-11.7, -3, 4.5]] as const) {
    const base = FLOWER_BANK[Math.round((-5.5 - x) / 3.1)]; if (!under(house, x, base + tall + 1.5, z)) continue;
    out.push({ x: house.x + x, z: house.z + z, base, height: tall + 2.2 });
  }
  return out;
}
/** Inside the Cloud Forest: a planted mountain under the high point of the shell, a ramp winding once and a half
 * round it to a ring walk near the top, and a waterfall down the south face. */
function cloudForest(parts: Parts, house: MarinaGlasshouse) {
  const cx = house.lean * .45, top = 12, turns = 1.5, decks = 30, radius = 7.2;
  ([[5.4, 4.6, '#5f7f58'], [4.4, 3.4, '#55744f'], [3.2, 2, '#4b6947']] as const).forEach(([low, high, color], i) => parts.post(cx, i * 5, 0, low, high, 5, color, 14));
  for (let i = 0; i < decks; i++) {
    const t = (i + .5) / decks, angle = Math.PI / 2 + t * turns * Math.PI * 2, y = t * top, x = cx + Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    if (!under(house, x + Math.cos(angle), y + 2.2, z + Math.sin(angle))) continue;
    parts.box(x, y, z, 2, .25, radius * turns * Math.PI * 2 / decks + .5, '#d8d2c2', -angle);
    if (i % 3 === 0 && y > .5) parts.post(cx + Math.cos(angle) * (radius - .6), 0, Math.sin(angle) * (radius - .6), .14, .14, y, '#8d9094', 6);
  }
  parts.add(new THREE.RingGeometry(radius - 1.1, radius + 1.1, 36).rotateX(-Math.PI / 2).translate(cx, top, 0), '#d8d2c2');
  parts.add(new THREE.TorusGeometry(radius + 1.05, .06, 5, 40).rotateX(Math.PI / 2).translate(cx, top + 1.05, 0), '#8d9094');
  parts.box(cx, 0, 5.2, 2.2, 14, .3, '#bfe3ea'); parts.box(cx, .04, 7, 5, .3, 3.4, '#6fb3c2');
}

/** One conservatory, standing where it belongs: the solid parts as one mesh, the glazing bars as one set of lines
 * and the glass as one see-through mesh. `bars` is how many glazing bars were drawn. */
export function buildMarinaGlasshouse(house: MarinaGlasshouse) {
  const group = new THREE.Group(), parts = new Parts(); group.name = house.name; group.position.set(house.x, 0, house.z);
  // A pale floor inside the oval, so the inside reads apart from the lawn round it.
  parts.add(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(house.rx - .5, 1, house.rz - .5).translate(0, .03, 0), '#cfc8b4');
  (house.id === 'cloud-forest' ? cloudForest : flowerDome)(parts, house);
  // White arches standing outside the glass, one after another down the length of the shell.
  const ribs = Math.round(house.rz / 2.4);
  for (let r = -ribs + 1; r < ribs; r++) {
    const f = r / ribs, radius = Math.sqrt(1 - f * f), curve: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i++) { const angle = i / 18 * Math.PI; curve.push(onShell(house, Math.cos(angle) * radius, Math.sin(angle) * radius, f, 1.035)); }
    parts.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 28, .24, 5), '#f1efe8');
  }
  parts.box(0, 0, house.rz + LOBBY.depth / 2 - 1, LOBBY.half * 2, LOBBY.height, LOBBY.depth, '#3d4f58'); parts.box(0, LOBBY.height, house.rz + .8, LOBBY.half * 2 + 2, .35, 5, '#e4e0d4');
  const solid = new THREE.Mesh(mergeGeometries(parts.list)!, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true }));
  parts.list.forEach(g => g.dispose()); solid.name = `${house.name} frame and garden`; solid.receiveShadow = true; group.add(solid);
  // The glass, and a dark glazing bar along every edge of every pane.
  const AROUND = 30, UP = 9, at = (i: number, j: number) => { const polar = (1 - j / UP) * Math.PI / 2, a = i / AROUND * Math.PI * 2; return onShell(house, Math.sin(polar) * Math.cos(a), Math.cos(polar), Math.sin(polar) * Math.sin(a)); };
  const panes: number[] = [], lines: number[] = [], put = (list: number[], ...points: THREE.Vector3[]) => points.forEach(p => list.push(p.x, p.y, p.z));
  for (let i = 0; i < AROUND; i++) for (let j = 0; j < UP; j++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    put(panes, a, c, b, a, d, c); put(lines, a, b, a, d);
  }
  const glazing = new THREE.BufferGeometry(); glazing.setAttribute('position', new THREE.Float32BufferAttribute(panes, 3)); glazing.computeVertexNormals();
  const glass = new THREE.Mesh(glazing, new THREE.MeshStandardMaterial({ color: '#8fb0ad', roughness: .12, metalness: .15, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide, flatShading: true }));
  glass.name = `${house.name} glass`; glass.renderOrder = 2;
  const grid = new THREE.BufferGeometry(); grid.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  const bars = new THREE.LineSegments(grid, new THREE.LineBasicMaterial({ color: '#46545a', transparent: true, opacity: .6 })); bars.name = `${house.name} glazing bars`; bars.renderOrder = 1;
  group.add(bars, glass);
  return { group, bars: lines.length / 6 };
}
