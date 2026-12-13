/** The finished piece for the museum proposal (marina-museum.ts), for the review's orbit view only.
 * The game does not load this file. World metres. */
import * as THREE from 'three';
import { MUSEUM, fingerAngle, fingerHeight, museumPoint } from './marina-museum';
import { MARINA_MUSEUM } from '../game/marina-museum';
import { block, figures, lambert } from './marina-esplanade-corner';

const SHELL = '#ece8df', GLASS = '#4f7285', STONE = '#d8d2c2', WATER = '#4d8a96', STEEL = '#8d9094';
const m = MUSEUM, RAD = Math.PI / 180;
const at = (radius: number, degrees: number, y: number) => { const [x, z] = museumPoint(radius, degrees); return new THREE.Vector3(x, y, z); };
const flatDisc = (inner: number, outer: number, y: number, color: string, name: string, more: THREE.MeshLambertMaterialParameters = {}) => {
  const mesh = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 48).rotateX(-Math.PI / 2), lambert(color, { side: THREE.DoubleSide, ...more }));
  mesh.position.set(m.x, y, m.z); mesh.name = name; return mesh;
};

/** One finger: thick and as wide as its slot at the foot, so the ring is closed to above head height, then leaning
 * out and narrowing to a glazed tip. A finger over a door starts at the door's head. */
function finger(group: THREE.Object3D, i: number) {
  const mid = fingerAngle(i), top = fingerHeight(i), foot = m.doors.includes(i) ? m.clear : 0, split = m.gallery + .8;
  const heights = [...new Set([foot, m.clear, split, ...[.35, .5, .65, .8, .92, 1].map(t => top * t)])].filter(y => y >= foot).sort((a, b) => a - b);
  const rows = heights.map(y => {
    const t = y / top, rise = Math.max(0, (y - split) / (top - split));
    const outer = m.body + 3 * t * t, inner = m.hall + (outer - 2.2 - m.hall) * rise * rise * (3 - 2 * rise), half = m.slot / 2 * (1 - .5 * rise) + (y <= split ? .2 : 0);
    return [at(inner, mid - half, y), at(inner, mid + half, y), at(outer, mid + half, y), at(outer, mid - half, y)];
  });
  const points: THREE.Vector3[] = [], quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => points.push(a, b, c, a, c, d);
  for (let r = 0; r + 1 < rows.length; r++) for (let k = 0; k < 4; k++) quad(rows[r][k], rows[r][(k + 1) % 4], rows[r + 1][(k + 1) % 4], rows[r + 1][k]);
  quad(...rows[0] as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]);
  const geometry = new THREE.BufferGeometry().setFromPoints(points); geometry.computeVertexNormals();
  const shell = new THREE.Mesh(geometry, lambert(SHELL, { side: THREE.DoubleSide, flatShading: true })); shell.name = `Finger ${i + 1}`; group.add(shell);
  // The tip is a skylight.
  const tip = rows[rows.length - 1], glass = new THREE.BufferGeometry().setFromPoints([tip[0], tip[1], tip[2], tip[0], tip[2], tip[3]]); glass.computeVertexNormals();
  const light = new THREE.Mesh(glass, lambert(GLASS, { side: THREE.DoubleSide })); light.position.y = .05; light.name = 'Skylight'; group.add(light);
}

/** A stair along the hall wall, as short treads, from the floor up to the gallery. */
function stair(group: THREE.Object3D, from: number, sweep: number, name: string) {
  const steps = 24, holder = new THREE.Group(); holder.name = name; group.add(holder);
  for (let k = 0; k < steps; k++) {
    const angle = from + sweep * (k + .5) / steps, y = m.gallery * (k + 1) / steps, tread = block(holder, 0, y - .25, 0, 2.2, .25, 1.1, STONE);
    tread.position.copy(at(m.hall - 1.2, angle, y - .125)); tread.rotation.y = -angle * RAD;
  }
}

export async function buildMuseumCorner(): Promise<THREE.Object3D> {
  const group = new THREE.Group(); group.name = 'Museum corner';
  block(group, m.x, -.2, m.z, 64, .2, 60, '#8ea272', 'Lawn');
  group.add(flatDisc(0, m.pond, .08, WATER, 'Lily pond'), flatDisc(m.pond, m.pond + .6, .3, STONE, 'Pond rim'), flatDisc(0, m.hall + .3, .5, '#ece6d8', 'Hall floor'));
  for (let i = 0; i < 10; i++) finger(group, i);
  // A bridge over the pond to each door.
  for (const i of m.doors) {
    const deck = block(group, 0, .2, 0, m.pond + 2 - m.hall, .4, m.doorWidth, STONE, 'Door bridge');
    deck.position.copy(at((m.pond + 2 + m.hall) / 2, fingerAngle(i), .4)); deck.rotation.y = -fingerAngle(i) * RAD;
  }
  // The roof is a bowl. Rain runs to the hole in the middle and falls into a pool in the hall.
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(m.hall + .4, m.rain, 3.4, 32, 1, true), lambert(SHELL, { side: THREE.DoubleSide }));
  bowl.position.set(m.x, 11.8, m.z); bowl.name = 'Roof bowl'; group.add(bowl);
  const rain = new THREE.Mesh(new THREE.CylinderGeometry(m.rain * .7, m.rain * .7, 10.2, 16), lambert('#a9d3da', { transparent: true, opacity: .7 }));
  rain.position.set(m.x, 5.4, m.z); rain.name = 'Falling rain'; group.add(rain);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, .5, 24), lambert(STONE)); pool.position.set(m.x, .75, m.z); pool.name = 'Rain pool'; group.add(pool);
  group.add(flatDisc(0, 2.3, 1.02, WATER, 'Pool water'));
  // The gallery: a ring upstairs against the wall, with a rail on its open side and two stairs up to it.
  // The gallery is over the south and west doors, between the heads of the two stairs.
  const from = MARINA_MUSEUM.gallery.from, to = MARINA_MUSEUM.gallery.to, piece = (inner: number, outer: number, y: number, color: string, name: string) => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 32, 1, -to * RAD, (to - from) * RAD).rotateX(-Math.PI / 2), lambert(color, { side: THREE.DoubleSide })); mesh.position.set(m.x, y, m.z); mesh.name = name; return mesh;
  };
  group.add(piece(m.hall - 3, m.hall + .3, m.gallery, STONE, 'Gallery'), piece(m.hall - 3.05, m.hall - 2.95, m.gallery + 1, STEEL, 'Gallery rail'));
  for (let a = from; a <= to; a += 12) { const post = block(group, 0, 0, 0, .08, 1, .08, STEEL); post.position.copy(at(m.hall - 3, a, m.gallery + .5)); }
  MARINA_MUSEUM.stairs.forEach((flight, n) => stair(group, flight.foot, flight.top - flight.foot, n ? 'West stair' : 'East stair'));
  figures(group, [museumPoint(m.pond + 3, fingerAngle(3)), museumPoint(m.body - 2, fingerAngle(3)), museumPoint(4.5, 60), museumPoint(5, 250), museumPoint(m.pond + 4, fingerAngle(5)), museumPoint(m.pond + 6, fingerAngle(9))].map(([x, z]) => [x, .5, z] as const));
  figures(group, [museumPoint(m.hall - 1.5, 160), museumPoint(m.hall - 1.5, 110), museumPoint(m.hall - 1.6, 215)].map(([x, z]) => [x, m.gallery, z] as const));
  return group;
}
