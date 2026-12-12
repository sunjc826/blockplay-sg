/** The finished pieces for the Esplanade and conservatory proposals (marina-esplanade.ts), for the review's orbit
 * view only. The game does not load this file. Everything is in world metres, where the pieces would stand. */
import * as THREE from 'three';
import { ESPLANADE_LOT, ESPLANADE_SHELLS, ESPLANADE_TODAY, GLASSHOUSES, shellHalfWidth, shellPoint, type EsplanadeShell, type Glasshouse } from './marina-esplanade';

const lambert = (color: string, more: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...more });
function block(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: string, name = '') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lambert(color)); mesh.position.set(x, y + h / 2, z); mesh.name = name; parent.add(mesh); return mesh;
}
/** People, for scale. */
function figures(parent: THREE.Object3D, spots: readonly (readonly [number, number, number])[]) {
  for (const [x, y, z] of spots) { block(parent, x, y, z, .5, 1.45, .35, '#a8322a', 'Person'); block(parent, x, y + 1.45, z, .3, .3, .3, '#d9b08c'); }
}
/** A flat ring on the ground: what stands there today. */
function ring(parent: THREE.Object3D, x: number, y: number, z: number, rx: number, rz: number) {
  const mesh = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e0701a', side: THREE.DoubleSide }));
  mesh.position.set(x, y, z); mesh.scale.set(rx, 1, rz); mesh.name = 'Today'; parent.add(mesh);
}

/** A shell's surface: `s` runs from the landward end (−1) to the bay end (1), `across` from one foot (0) over the top to the other (1).
 * The shell is highest behind its middle and drops towards the bay. Local metres: x across, z along. */
function shellSurface(shell: EsplanadeShell, s: number, across: number, swell = 1) {
  const angle = across * Math.PI, half = shellHalfWidth(shell, s) * swell, rise = shell.height * Math.pow(Math.max(0, 1 - s * s), .55) * (1 - .2 * s) * swell;
  return new THREE.Vector3(Math.cos(angle) * half, Math.sin(angle) * rise, s * shell.length / 2);
}
function esplanadeShell(shell: EsplanadeShell, y: number) {
  const group = new THREE.Group(); group.name = shell.name; group.position.set(shell.x, y, shell.z); group.rotation.y = shell.yaw;
  const ALONG = 22, ACROSS = 14, glassAt: number[] = [], shadeAt: number[] = [], put = (list: number[], ...points: THREE.Vector3[]) => points.forEach(p => list.push(p.x, p.y, p.z));
  // The ends stop just short of their points, so no pane closes to nothing.
  const along = (i: number) => (i / ALONG * 2 - 1) * .985;
  for (let i = 0; i < ALONG; i++) for (let j = 0; j < ACROSS; j++) {
    const s0 = along(i), s1 = along(i + 1), a0 = j / ACROSS, a1 = (j + 1) / ACROSS;
    const g = [shellSurface(shell, s0, a0, .97), shellSurface(shell, s1, a0, .97), shellSurface(shell, s1, a1, .97), shellSurface(shell, s0, a1, .97)];
    put(glassAt, g[0], g[1], g[2], g[0], g[2], g[3]);
    // One sunshade to a pane: a folded hood standing off the glass, opened wider near the top of the shell than at its feet.
    const c = [shellSurface(shell, s0, a0), shellSurface(shell, s1, a0), shellSurface(shell, s1, a1), shellSurface(shell, s0, a1)];
    const middle = c[0].clone().add(c[1]).add(c[2]).add(c[3]).multiplyScalar(.25), out = c[1].clone().sub(c[0]).cross(c[3].clone().sub(c[0])).normalize();
    if (out.dot(middle) < 0) out.negate();
    const open = .45 + .75 * Math.sin((a0 + a1) / 2 * Math.PI), peak = middle.clone().lerp(c[0].clone().add(c[3]).multiplyScalar(.5), .35).addScaledVector(out, open);
    put(shadeAt, c[0], c[1], peak, c[1], c[2], peak, c[2], c[3], peak, c[3], c[0], peak);
  }
  const made = (positions: number[], material: THREE.Material, name: string) => {
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material); mesh.name = name; group.add(mesh);
  };
  made(glassAt, lambert('#5d7479', { side: THREE.DoubleSide }), `${shell.name} glass`);
  made(shadeAt, lambert('#cfd0c2', { side: THREE.DoubleSide, flatShading: true }), `${shell.name} sunshades`);
  // The foyer at the bay end: a glazed front under a flat canopy, where the shell comes down to the concourse.
  const front = shell.length / 2 * .8, wide = shellHalfWidth(shell, .8) * 2 + 5;
  block(group, 0, 0, front + 2, wide, 3.6, 4, '#3d4f58', `${shell.name} foyer`);
  block(group, 0, 3.6, front + 3.5, wide + 3, .4, 8, '#e4e0d4', `${shell.name} canopy`);
  for (const side of [-1, 1]) block(group, side * (wide / 2 + .8), 0, front + 6.8, .35, 3.6, .35, '#8d9094');
  return group;
}

export async function buildEsplanadeCorner(): Promise<THREE.Object3D> {
  const group = new THREE.Group(), lot = ESPLANADE_LOT, midX = (lot.minX + lot.maxX) / 2, width = lot.maxX - lot.minX; group.name = 'Esplanade corner';
  // The concourse, the terrace below it and the waterfront paving, as plain steps.
  block(group, midX, 0, (lot.minZ + lot.maxZ) / 2, width, lot.y, lot.maxZ - lot.minZ, '#c9c5b8', 'Concourse');
  block(group, midX, 0, -91, width - 4, 1.8, 6.4, '#bdb9ac', 'Upper steps'); block(group, midX, 0, -88, width - 4, 1.2, 6, '#c6c2b5', 'Terrace'); block(group, midX, 0, -83.5, width - 4, .6, 3.4, '#bdb9ac', 'Lower steps');
  block(group, midX, -.2, -100, width + 50, .2, 110, '#b9b4a8', 'Ground'); block(group, midX, 0, -143, width + 50, .06, 12, '#4a4d52', 'Marina Boulevard'); block(group, midX, 0, -66, width + 50, .06, 8, '#4a4d52', 'Esplanade Drive');
  for (const shell of ESPLANADE_SHELLS) group.add(esplanadeShell(shell, lot.y));
  // A roof over the lane where it passes between the shells, so the way through is covered from above.
  const [west, east] = ESPLANADE_SHELLS, from = shellPoint(west, -4, shellHalfWidth(west, -.2))[0] - 1, to = shellPoint(east, -4, -shellHalfWidth(east, -.25))[0] + 1;
  block(group, (from + to) / 2, lot.y + 4.6, -119, to - from, .5, 9, '#e4e0d4', 'Lane roof');
  for (const x of [from + 2.5, to - 2.5]) for (const z of [-122.5, -115.5]) block(group, x, lot.y, z, .45, 4.6, .45, '#8d9094');
  for (const today of ESPLANADE_TODAY) ring(group, today.x, lot.y + .08, today.z, today.rx, today.rz);
  figures(group, [[-17, lot.y, -100], [-15.5, lot.y, -100.6], [-16, lot.y, -119], [-44, lot.y, -96.4], [10, lot.y, -96.6], [-20, 0, -78], [-18.6, 0, -78.4], [4, 1.2, -88]]);
  return group;
}

/** Whether a spot inside a shell has `clear` metres of room under the glass. Local metres. */
function under(house: Glasshouse, x: number, y: number, z: number, clear = .6) {
  const up = (y + clear) / house.height, across = (x - house.lean * up) / house.rx, along = z / house.rz;
  return across * across + up * up + along * along < .92;
}
const tube = (parent: THREE.Object3D, x: number, y: number, z: number, low: number, high: number, tall: number, color: string, name = '') => {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(high, low, tall, 14), lambert(color, { flatShading: true })); mesh.position.set(x, y + tall / 2, z); mesh.name = name; parent.add(mesh); return mesh;
};
/** Inside the Flower Dome: one path down the middle from door to door, flower beds either side of it, and three
 * planted terraces stepping up under the tall side, each reached by its own short stair. */
function flowerDome(group: THREE.Object3D, house: Glasshouse) {
  const name = house.name, colours = ['#c9567a', '#e0a13c', '#8a5fb0', '#d9d26a', '#cf4f3f'];
  block(group, 0, 0, 0, 3.2, .08, house.rz * 2 - 1, '#e2d9c3', `${name} path`);
  // Beds on the low side: knee-high boxes with gaps between them, cover without closing the view.
  for (let i = -3; i <= 3; i++) for (const x of [4.2, 8]) { const z = i * 5.2; if (under(house, x + 1.4, .9, z)) { block(group, x, 0, z, 2.8, .7, 3.6, '#8a7d68', `${name} bed`); block(group, x, .7, z, 2.4, .35, 3.2, colours[(i + 7 + Math.round(x)) % 5]); } }
  // Terraces on the tall side: each is a walkable step 1.2 m above the last, faced in stone.
  for (let step = 1; step <= 3; step++) {
    const x = -2.4 - step * 3.1, length = (house.rz - 3.5 - step * 2.6) * 2;
    block(group, x, 0, 0, 3.1, step * 1.2, length, '#b3a78f', `${name} terrace ${step}`); block(group, x, step * 1.2, 0, 3.1, .08, length, '#7f9f6a');
    for (const end of [-1, 1]) block(group, x + 1.55 + .7, (step - 1) * 1.2, end * (length / 2 - 1.6), 1.4, .6, 2.4, '#c6c2b5', `${name} stair`);
  }
  // Fat-trunked trees on the terraces, standing up into the high part of the shell.
  for (const [x, z, tall] of [[-6, -9, 5], [-8.6, 3, 6.5], [-6, 11, 4.5], [-11.6, -3, 5]] as const) {
    const base = Math.round((-2.4 - x) / 3.1 + .49) * 1.2; if (!under(house, x, base + tall + 1.5, z)) continue;
    tube(group, x, base, z, .9, .55, tall, '#8b6f52', `${name} tree`); const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 0), lambert('#5f8a4e', { flatShading: true })); crown.position.set(x, base + tall + .9, z); group.add(crown);
  }
}
/** Inside the Cloud Forest: a planted mountain under the high point of the shell, a ramp winding once and a half
 * round it to a ring walk near the top, and a waterfall down the side that faces the door. */
function cloudForest(group: THREE.Object3D, house: Glasshouse) {
  const name = house.name, cx = house.lean * .45, top = 12;
  block(group, 0, 0, 0, house.rx * 1.5, .08, house.rz * 1.7, '#cfc8b4', `${name} floor`);
  ([[5.4, 4.6, 5, '#5f7f58'], [4.4, 3.4, 5, '#55744f'], [3.2, 2, 5, '#4b6947']] as const).forEach(([low, high, tall, color], i) => tube(group, cx, i * 5, 0, low, high, tall, color, `${name} mountain`));
  // The ramp: short flat decks, each a little higher and further round than the last.
  const turns = 1.5, decks = 30, radius = 7.2;
  for (let i = 0; i < decks; i++) {
    const t = (i + .5) / decks, angle = Math.PI / 2 + t * turns * Math.PI * 2, y = t * top, x = cx + Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    if (!under(house, x + Math.cos(angle), y + 2.2, z + Math.sin(angle))) continue;
    const deck = block(group, x, y, z, 2, .25, radius * turns * Math.PI * 2 / decks + .5, '#d8d2c2', `${name} ramp`); deck.rotation.y = -angle;
    if (i % 3 === 0) tube(group, cx + Math.cos(angle) * (radius - .6), 0, Math.sin(angle) * (radius - .6), .14, .14, y, '#8d9094');
  }
  // The ring walk at the top of the ramp, with a rail, looking down on both doors.
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 1.1, radius + 1.1, 36).rotateX(-Math.PI / 2), lambert('#d8d2c2', { side: THREE.DoubleSide })); ring.position.set(cx, top, 0); ring.name = `${name} ring walk`; group.add(ring);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(radius + 1.05, .06, 5, 40).rotateX(Math.PI / 2), lambert('#8d9094')); rail.position.set(cx, top + 1.05, 0); group.add(rail);
  block(group, cx, 0, 5.2, 2.2, 14, .3, '#bfe3ea', `${name} waterfall`); block(group, cx, 0, 7, 5, .3, 3.4, '#6fb3c2', `${name} pool`);
}

/** A leaning glass shell: half an oval dome pushed over, so its top stands towards one side and that side rises steeply. */
function glasshouse(house: Glasshouse) {
  const group = new THREE.Group(); group.name = house.name; group.position.set(house.x, 0, house.z);
  const at = (x: number, y: number, z: number, swell = 1) => new THREE.Vector3((house.rx * x + house.lean * y) * swell, house.height * y * swell, house.rz * z * swell);
  const dome = new THREE.SphereGeometry(1, 30, 9, 0, Math.PI * 2, 0, Math.PI / 2), position = dome.getAttribute('position');
  for (let i = 0; i < position.count; i++) { const p = at(position.getX(i), position.getY(i), position.getZ(i)); position.setXYZ(i, p.x, p.y, p.z); }
  // The glass is drawn see-through, so the inside can be read from outside. It goes in last, over what stands inside.
  const glass = new THREE.Mesh(dome.toNonIndexed(), lambert('#a7ccd2', { flatShading: true, side: THREE.DoubleSide, transparent: true, opacity: .3, depthWrite: false })); glass.geometry.computeVertexNormals(); glass.name = `${house.name} glass`; glass.renderOrder = 2; dome.dispose();
  (house.id === 'cloud-forest' ? cloudForest : flowerDome)(group, house);
  group.add(glass);
  // White arches standing outside the glass, one after another down the length of the shell.
  const ribs = Math.round(house.rz / 2.4);
  for (let r = -ribs + 1; r < ribs; r++) {
    const f = r / ribs, radius = Math.sqrt(1 - f * f), curve: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i++) { const angle = i / 18 * Math.PI; curve.push(at(Math.cos(angle) * radius, Math.sin(angle) * radius, f, 1.035)); }
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 28, .22, 5), lambert('#f1efe8')); rib.name = `${house.name} arch`; group.add(rib);
  }
  // A door at each end, so nobody inside is shut in: an open frame under a flat canopy.
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) block(group, side * 3, 0, end * (house.rz + .4), .5, 3.4, 2.4, '#3d4f58', `${house.name} door`);
    block(group, 0, 3.4, end * (house.rz + 1), 9, .35, 5, '#e4e0d4');
  }
  return group;
}
/** Today's domes, as the game builds them: centre and half sizes. */
const DOMES_TODAY = [{ x: 172.2, z: -100.8, rx: 13.2, rz: 19.2 }, { x: 173.4, z: -57, rx: 15, rz: 15.6 }];

export async function buildGlasshouseCorner(): Promise<THREE.Object3D> {
  const group = new THREE.Group(); group.name = 'Conservatory corner';
  block(group, 174, -.2, -80, 80, .2, 120, '#7f9f6a', 'Garden'); block(group, 194.4, 0, -80, 6, .06, 120, '#e2d9c3', 'Conservatory Avenue'); block(group, 150, 0, -80, 10, .06, 120, '#4a4d52', 'Marina Boulevard');
  for (const house of GLASSHOUSES) group.add(glasshouse(house));
  for (const today of DOMES_TODAY) ring(group, today.x, .1, today.z, today.rx, today.rz);
  figures(group, [[194, 0, -70], [195, 0, -71], [158, 0, -78], [172, 0, -92], [172.8, 0, -106], [162.5, 3.6, -100], [176.5, 0, -50.5], [173, 12, -49.6], [194, 0, -108]]);
  return group;
}
