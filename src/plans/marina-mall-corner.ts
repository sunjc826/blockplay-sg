/** The finished pieces for the arcade and tower proposal (marina-mall.ts), for the review's orbit view only.
 * The game does not load this file. World metres. */
import * as THREE from 'three';
import { MALL, TOWER } from './marina-mall';
import { block, figures, lambert } from './marina-esplanade-corner';

const WALL = '#e6dccb', TILE = '#b5553c', SHOP = '#2f4650', STONE = '#c9c5b8', POST = '#f1ede2', STEEL = '#8d9094';
/** A flight of steps as one sloped slab, from the foot to the head. */
function flight(parent: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, width: number, name: string) {
  const run = to.clone().sub(from), length = run.length(), mesh = new THREE.Mesh(new THREE.BoxGeometry(width, .3, length), lambert(STONE));
  mesh.position.copy(from).add(to).multiplyScalar(.5); mesh.lookAt(to); mesh.name = name; parent.add(mesh);
}

function arcade(group: THREE.Object3D) {
  const m = MALL, gallery = m.minX + m.walk, shopEast = m.maxX - m.walk, midX = (m.minX + m.maxX) / 2;
  for (const [z0, z1, name] of [[m.minZ, m.passage.minZ, 'north'], [m.passage.maxZ, m.maxZ, 'south']] as const) {
    const z = (z0 + z1) / 2, depth = z1 - z0;
    // Shops behind glass on the ground floor, standing back from both fronts.
    block(group, (gallery + shopEast) / 2, 0, z, shopEast - gallery, m.storey - .4, depth - .6, SHOP, `Arcade shops, ${name}`);
    // The floor between: it is the roof of both covered walks and the deck of the gallery.
    block(group, midX, m.storey - .4, z, m.maxX - m.minX, .4, depth, STONE, `Arcade floor, ${name}`);
    // Upstairs: set back on the west for the gallery, out to the columns on the east, under a tiled roof.
    block(group, (gallery + m.maxX) / 2, m.storey, z, m.maxX - gallery, m.height - m.storey - .6, depth, WALL, `Arcade upper floor, ${name}`);
    block(group, (gallery + m.maxX) / 2 - .4, m.height - .6, z, m.maxX - gallery + 1.6, .6, depth + 1, TILE, `Arcade roof, ${name}`);
    for (let c = z0 + .5; c <= z1 - .4; c += (depth - 1) / Math.round((depth - 1) / m.bay)) for (const x of [m.minX + .4, m.maxX - .4]) block(group, x, 0, c, .6, m.storey - .4, .6, POST);
    // Tall windows upstairs on the west, so the gallery wall is not blank.
    for (let c = z0 + 3; c < z1 - 2; c += 4) block(group, gallery - .05, m.storey + .5, c, .12, 3, 2.2, SHOP);
    // The gallery rail.
    block(group, m.minX + .1, m.storey + 1, z, .1, .1, depth, STEEL);
    for (let c = z0; c <= z1; c += 2) block(group, m.minX + .1, m.storey, c, .08, 1, .08, STEEL);
  }
  // The passage: open to the sky under a glass vault, with a bridge joining the two galleries.
  const p = m.passage, pz = (p.minZ + p.maxZ) / 2, wide = p.maxZ - p.minZ;
  block(group, m.minX + m.walk / 2, m.storey - .4, pz, m.walk, .4, wide, STONE, 'Gallery bridge');
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(wide / 2 + .3, wide / 2 + .3, m.maxX - gallery, 16, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2), lambert('#a9cdd2', { side: THREE.DoubleSide, transparent: true, opacity: .45, depthWrite: false }));
  vault.position.set((gallery + m.maxX) / 2, m.height - .6, pz); vault.name = 'Passage vault'; vault.renderOrder = 2; group.add(vault);
  // Two ways up to the gallery: a flight inside the passage, and one down the north end.
  flight(group, new THREE.Vector3(gallery + m.storey * 8 / 3, 0, p.minZ + .9), new THREE.Vector3(gallery, m.storey, p.minZ + .9), 1.8, 'Passage stair');
  flight(group, new THREE.Vector3(gallery + m.storey * 8 / 3, 0, m.minZ - 1), new THREE.Vector3(gallery, m.storey, m.minZ - 1), 2, 'North stair');
  block(group, m.minX + m.walk / 2, m.storey - .4, m.minZ - 1, m.walk, .4, 2, STONE, 'North landing');
}

function tower(group: THREE.Object3D) {
  const t = TOWER, p = t.podium, midX = (p.minX + p.maxX) / 2, s = t.shaft, GLASS = '#5f7f96', RIB = '#d9dde0';
  for (const [z0, z1, name] of [[p.minZ, t.lobby.minZ, 'north'], [t.lobby.maxZ, p.maxZ, 'south']] as const) {
    block(group, midX, 0, (z0 + z1) / 2, p.maxX - p.minX, p.height, z1 - z0, '#cfd3d2', `Podium, ${name}`);
    for (const x of [p.minX - .05, p.maxX + .05]) for (let c = z0 + 2.5; c < z1 - 1.5; c += 4) block(group, x, .6, c, .12, 4.4, 2.6, SHOP);
  }
  // The lobby: open at both ends, a floor of pale stone, and the podium carried across above it.
  const lz = (t.lobby.minZ + t.lobby.maxZ) / 2, wide = t.lobby.maxZ - t.lobby.minZ;
  block(group, midX, 0, lz, p.maxX - p.minX, .06, wide, '#ece6d8', 'Lobby floor'); block(group, midX, t.lobby.clear, lz, p.maxX - p.minX, p.height - t.lobby.clear, wide, '#cfd3d2', 'Podium over the lobby');
  // Four fat columns carry the tower down through the lobby, and give cover inside it.
  for (const x of [s.x - 7, s.x + 7]) for (const z of [t.lobby.minZ + 1.2, t.lobby.maxZ - 1.2]) block(group, x, 0, z, 1.6, t.lobby.clear, 1.6, '#b9bcba', 'Lobby column');
  block(group, s.x, 0, lz, 5, 1.1, 1.4, '#7c6a58', 'Lobby desk');
  // The shaft, with pale ribs up each face, two set-backs near the top and a pointed crown.
  block(group, s.x, p.height, s.z, s.side, s.top - p.height - 8, s.side, GLASS, 'Tower shaft');
  for (const side of [-1, 1]) for (let o = -s.side / 2 + 2; o <= s.side / 2 - 2; o += 4) { block(group, s.x + o, p.height, s.z + side * (s.side / 2 + .1), .7, s.top - p.height - 8, .25, RIB); block(group, s.x + side * (s.side / 2 + .1), p.height, s.z + o, .25, s.top - p.height - 8, .7, RIB); }
  block(group, s.x, s.top - 8, s.z, s.side - 4, 4, s.side - 4, GLASS, 'Tower set-back'); block(group, s.x, s.top - 4, s.z, s.side - 8, 4, s.side - 8, GLASS, 'Tower set-back');
  const crown = new THREE.Mesh(new THREE.ConeGeometry((s.side - 8) / Math.SQRT2, t.crown, 4).rotateY(Math.PI / 4), lambert('#e9ecec', { flatShading: true })); crown.position.set(s.x, s.top + t.crown / 2, s.z); crown.name = 'Tower crown'; group.add(crown);
}

export async function buildMallCorner(): Promise<THREE.Object3D> {
  const group = new THREE.Group(); group.name = 'Arcade and tower corner';
  block(group, 66, -.2, -102, 130, .2, 90, '#8ea272', 'Lawn'); block(group, 42, 0, -100, 28, .05, 54, '#d8d2c2', 'Arcade court'); block(group, 89.5, 0, -102, 41, .05, 42, '#d8d2c2', 'Tower court');
  block(group, 61.8, 0, -102, 9.5, .06, 90, '#4a4d52', 'Bayfront Road'); block(group, 40, 0, -67.2, 80, .06, 9.5, '#4a4d52', 'Esplanade Drive'); block(group, 96, 0, -130.8, 70, .06, 9.5, '#4a4d52', 'North road');
  // The east end of the Esplanade concourse and its stair, where the passage is aimed.
  block(group, 17, 0, -112, 10, 2.4, 36, '#f1efe8', 'Esplanade concourse'); block(group, 25.2, 0, -108, 6.4, 1.2, 6, '#f1efe8', 'Esplanade east stair');
  arcade(group); tower(group);
  figures(group, [[30, 0, -108], [31.2, 0, -107.4], [35.5, 0, -90], [35.5, MALL.storey, -96], [35.4, MALL.storey, -118], [44, 0, -108], [52.5, 0, -84], [68, 0, -97], [89, 0, -94.5], [84, 0, -97], [110, 0, -96]]);
  return group;
}
