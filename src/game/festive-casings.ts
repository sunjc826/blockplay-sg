import * as THREE from 'three';
import type { CaseShape } from './fps-effect-styles';

/**
 * What some skins throw from the ejection port in place of brass. It flies, bounces and rings as the case it stands in
 * for (fps-casings): only the model differs. Colours are on the vertices, so each is one material and one draw.
 */
export const paint = (geometry: THREE.BufferGeometry, at: (x: number, y: number, z: number, face: number) => string) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.getAttribute('position'), out = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) { const mid = (get: (n: number) => number) => (get(i) + get(i + 1) + get(i + 2)) / 3; c.set(at(mid(n => p.getX(n)), mid(n => p.getY(n)), mid(n => p.getZ(n)), i / 3)); for (let k = 0; k < 3; k++) out.set([c.r, c.g, c.b], (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); g.deleteAttribute('uv'); return g;
};
export const join = (parts: THREE.BufferGeometry[]) => {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) { const all = parts.flatMap(p => Array.from(p.getAttribute(name).array)); out.setAttribute(name, new THREE.Float32BufferAttribute(all, 3)); }
  parts.forEach(p => p.dispose()); return out;
};
const RED = '#c8202e', WHITE = '#fbf5ea', GREEN = '#1f7a46', GOLD = '#e8b84a';
const SHAPES: Record<CaseShape, () => THREE.BufferGeometry> = {
  // A stick of rock: one unit across and one long, as a case is, with the stripe winding round it.
  candy() {
    // Coloured in straight columns and then wrung, so the stripe's edge is the mesh's own and stays clean.
    const rows = 8, sides = 12, g = paint(new THREE.CylinderGeometry(.5, .5, 1, sides, rows), (_x, y, _z, face) => Math.abs(y) > .499 || Math.floor(face / (rows * 2) / 2) % 2 ? WHITE : RED);
    for (const name of ['position', 'normal']) { const v = g.getAttribute(name), p = g.getAttribute('position'), turned = new Float32Array(v.count * 3); for (let k = 0; k < v.count; k++) { const a = p.getY(k) * 4.4, c = Math.cos(a), n = Math.sin(a); turned.set([v.getX(k) * c + v.getZ(k) * n, v.getY(k), v.getZ(k) * c - v.getX(k) * n], k * 3); } v.array.set(turned); }
    return g;
  },
  // A parcel a unit wide, with its ribbon and two loops of bow.
  gift() {
    const loop = (side: number) => { const g = new THREE.SphereGeometry(.17, 7, 5); g.scale(1.25, .7, .55); g.rotateZ(side * .5); g.translate(side * .19, .56, 0); return paint(g, () => GOLD); };
    return join([paint(new THREE.BoxGeometry(.92, .92, .92), () => RED), paint(new THREE.BoxGeometry(.96, .96, .2), () => GREEN), paint(new THREE.BoxGeometry(.2, .96, .96), () => GREEN), loop(1), loop(-1)]);
  },
  // A bulb on its brass cap, lit.
  bulb() {
    const glass = new THREE.LatheGeometry([[0, .62], [.2, .56], [.36, .36], [.38, .16], [.28, -.08], [.17, -.24]].map(([x, y]) => new THREE.Vector2(x, y)), 10), cap = new THREE.CylinderGeometry(.18, .15, .3, 8); cap.translate(0, -.38, 0);
    return join([paint(glass, (_x, y) => y > .5 ? '#fff8e2' : y > .28 ? '#ffe9b4' : y > .02 ? '#ffcf72' : '#e8952c'), paint(cap, () => '#6b5426')]);
  },
  // A gold ingot, boat-shaped, its two ends turned up round a dome.
  ingot() {
    const hull = new THREE.SphereGeometry(.5, 14, 8), p = hull.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * 1.25, Math.min(y, .02) * .8 + 1.5 * x * x * (y > -.2 ? 1 : .5), p.getZ(i) * .72); } hull.computeVertexNormals();
    const dome = new THREE.SphereGeometry(.26, 10, 6); dome.scale(1.1, .9, .9); dome.translate(0, .08, 0); return join([paint(hull, (_x, y) => y > .12 ? '#ffe08a' : '#dca436'), paint(dome, () => '#ffe9a6')]);
  },
  // A small mandarin with a leaf on.
  mandarin() {
    const fruit = new THREE.SphereGeometry(.46, 12, 8); fruit.scale(1, .86, 1); const leaves = [-1, 1].map(side => { const g = new THREE.SphereGeometry(.2, 6, 4); g.scale(1.2, .22, .6); g.rotateZ(side * .45); g.translate(side * .2, .44, 0); return paint(g, () => '#3f9a3c'); });
    return join([paint(fruit, (_x, y) => y > .2 ? '#ff9f2c' : '#f2811a'), ...leaves]);
  },
  // A spent cracker: a red paper tube with a gold band at each end, as long as the case is.
  cracker() {
    return paint(new THREE.CylinderGeometry(.5, .5, 1, 10, 6), (_x, y) => Math.abs(y) > .499 ? '#5a4a40' : Math.abs(y) > .33 ? '#edb848' : '#cc1720');
  },
  // A ketupat on its corner: four strips a side, over and under.
  ketupat() {
    const g = new THREE.BoxGeometry(.72, .72, .5, 4, 4, 2), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, y, p.getZ(i) * (1 - .55 * Math.max(Math.abs(x), Math.abs(y)) / .36)); } g.computeVertexNormals();
    const body = paint(g, (x, y, z) => (Math.floor((x + .36) / .18) + Math.floor((y + .36) / .18) + (z > 0 ? 1 : 0)) % 2 ? '#7cae30' : '#ece07c'); body.rotateZ(Math.PI / 4);
    return join([body, ...[-1, 1].map(side => paint(new THREE.BoxGeometry(.07, .4, .03).rotateZ(side * .35).translate(side * .08, -.6, 0), () => '#c8cc64'))]);
  },
  // A slice of layer cake.
  lapis() { return paint(new THREE.BoxGeometry(.9, .8, .6, 1, 8, 1), (_x, y) => ['#de2f6e', '#f7eedd', '#34a056', '#fbb834'][Math.max(0, Math.min(7, Math.floor((y + .4) / .1))) % 4]); },
  // A reel of gold thread on a wooden bobbin.
  spool() {
    return join([paint(new THREE.CylinderGeometry(.3, .3, .62, 12, 6), (_x, y) => Math.floor((y + .31) / .103) % 2 ? '#ffd76a' : '#e0a63a'), ...[-1, 1].map(side => paint(new THREE.CylinderGeometry(.42, .42, .12, 12).translate(0, side * .37, 0), () => '#7a4a26'))]);
  },
  // An oil lamp, blown out.
  lamp() {
    const bowl = new THREE.LatheGeometry([[0, -.42], [.3, -.42], [.36, -.2], [.4, .06], [.26, .2], [.1, .24], [.08, .42], [0, .42]].map(([x, y]) => new THREE.Vector2(x, y)), 12); return paint(bowl, (_x, y) => y > .3 ? '#3a2a1c' : y > .1 ? '#f0b85a' : '#c47a30');
  },
  // A spent rocket: a striped tube with its nose still on.
  rocket() {
    return join([paint(new THREE.CylinderGeometry(.3, .3, .7, 10, 5), (_x, y) => Math.abs(y) > .349 ? '#3a3038' : Math.floor((y + .35) / .14) % 2 ? '#ffd06a' : '#d8262c'), paint(new THREE.ConeGeometry(.36, .36, 10).translate(0, .52, 0), () => '#22306a')]);
  },
  // A chip of glazed tile.
  tile() { return paint(new THREE.BoxGeometry(.8, .26, .8, 2, 1, 2), (x, y, z) => y < .129 ? '#cdbfa4' : x * z > 0 ? '#e0601e' : '#2f8a92'); },
  // An orchid bud on a bit of stem.
  bud() {
    return join([paint(new THREE.SphereGeometry(.34, 10, 8).scale(1, 1.35, 1).translate(0, .14, 0), (_x, y) => y > .34 ? '#f0bdea' : y > .06 ? '#cf74c8' : '#8a2f82'), paint(new THREE.CylinderGeometry(.09, .07, .42, 6).translate(0, -.42, 0), () => '#3f8a4a')]);
  },
  // A wooden clothes peg.
  peg() {
    return join([...[-1, 1].map(side => paint(new THREE.BoxGeometry(.2, 1.1, .3).rotateZ(side * .1).translate(side * .17, 0, 0), (_x, y) => y > .3 ? '#d9a86a' : '#e8c08a')), paint(new THREE.CylinderGeometry(.15, .15, .36, 8).rotateX(Math.PI / 2).translate(0, .1, 0), () => '#9aa0a8')]);
  },
  // A broken bit of murukku: a third of a coil, ridged.
  crumb() {
    const g = new THREE.TorusGeometry(.5, .19, 6, 9, Math.PI * .95); g.translate(0, -.2, 0); return paint(g, (_x, _y, z, face) => Math.floor(face / 2) % 2 ? '#d8963c' : z > 0 ? '#f0ba62' : '#b06a20');
  },
  // A marigold bud, just opening, on its green cup.
  marigold() {
    return join([paint(new THREE.IcosahedronGeometry(.4, 1).scale(1, .9, 1).translate(0, .12, 0), (_x, y, _z, face) => y > .3 ? '#ffc23a' : face % 2 ? '#ff8f1a' : '#e8660a'), paint(new THREE.CylinderGeometry(.26, .1, .34, 8).translate(0, -.32, 0), () => '#4f8a34')]);
  },
  // Two glass bangles, one in gold.
  bangle() {
    return join([paint(new THREE.TorusGeometry(.5, .07, 5, 18).translate(0, 0, .09), (_x, _y, _z, face) => Math.floor(face / 30) % 2 ? '#e0287e' : '#f05a9e'), paint(new THREE.TorusGeometry(.5, .07, 5, 18).rotateX(.22).translate(0, 0, -.08), () => '#f2c24e')]);
  },
  // A little clay lamp, burnt out, with a painted lip.
  diya() {
    const bowl = new THREE.LatheGeometry([[0, -.24], [.24, -.24], [.46, .06], [.5, .16], [.4, .14], [.2, -.04], [0, -.08]].map(([x, y]) => new THREE.Vector2(x, y)), 12), p = bowl.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getX(i) > .3 && Math.abs(p.getZ(i)) < .3) p.setX(i, p.getX(i) * 1.35); bowl.computeVertexNormals();
    return join([paint(bowl, (x, y, z) => y > .1 ? '#f2c24e' : Math.hypot(x, z) < .3 && y > -.12 ? '#6a3a1c' : '#b85a2e'), paint(new THREE.CylinderGeometry(.04, .04, .26, 5).rotateZ(-1).translate(.44, .16, 0), () => '#3a2a20')]);
  },
  // A sweet in a twist of orange paper.
  sweet() {
    return join([paint(new THREE.SphereGeometry(.34, 12, 8).scale(1, 1.15, 1), (_x, _y, _z, face) => Math.floor(face / 4) % 2 ? '#ff8a1e' : '#8a3cf0'), ...[-1, 1].map(side => paint(new THREE.CylinderGeometry(side > 0 ? .3 : .06, side > 0 ? .06 : .3, .3, 8, 1, true).translate(0, side * .5, 0), () => '#ffb45a'))]);
  },
  // A finger bone, knobbed at both ends.
  knuckle() {
    return join([paint(new THREE.CylinderGeometry(.13, .13, .8, 8), () => '#e8e0c4'), ...[-1, 1].flatMap(side => [-1, 1].map(k => paint(new THREE.SphereGeometry(.18, 8, 6).translate(k * .12, side * .42, 0), () => '#f4eeda')))]);
  },
  // A toy spider with its legs drawn up.
  spider() {
    const legs = [-1, 1].flatMap(side => [-.24, -.08, .08, .24].flatMap(z => [paint(new THREE.CylinderGeometry(.03, .03, .34, 4).rotateZ(side * -1).translate(side * .32, .1, z), () => '#2c1a40'), paint(new THREE.CylinderGeometry(.03, .02, .36, 4).rotateZ(side * .35).translate(side * .5, .02, z * 1.3), () => '#2c1a40')]));
    return join([paint(new THREE.SphereGeometry(.26, 10, 8).scale(1, .85, 1.15).translate(0, 0, -.2), (x, y, z) => y > .1 && Math.abs(x) < .03 + Math.abs(z + .2) * .5 ? '#ff2a22' : '#1a0e28'), paint(new THREE.SphereGeometry(.16, 8, 6).translate(0, -.02, .16), () => '#332048'), ...legs]);
  },
  // A whole frangipani flower: five petals, turned like a propeller.
  frangipani() {
    return join(Array.from({ length: 5 }, (_, i) => paint(new THREE.SphereGeometry(.26, 9, 6).scale(.72, .16, 1.15).rotateZ(.35).translate(0, 0, .3).rotateY(i / 5 * Math.PI * 2), (x, _y, z) => Math.hypot(x, z) < .25 ? '#f6b82c' : '#fffaf0')));
  },
};
export function createFestiveCasings(shape: CaseShape, count: number) {
  const geometry = SHAPES[shape](), material = shape === 'bulb' ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, forceSinglePass: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: 0 });
  const mesh = new THREE.InstancedMesh(geometry, material, count); mesh.name = `fps-casing-${shape}`; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.userData.fpsEffect = true;
  return {
    mesh,
    /** A case's own width and length become the stick's; the others are as wide all round as the case is big. */
    size(casing: { diameter: number; length: number }, out: THREE.Vector3) { if (shape === 'candy' || shape === 'cracker') return out.set(casing.diameter, casing.length, casing.diameter); return out.setScalar(Math.cbrt(casing.diameter * casing.diameter * casing.length) * (shape === 'gift' ? 1.5 : 1.7)); },
    dispose() { mesh.removeFromParent(); mesh.dispose(); geometry.dispose(); material.dispose(); },
  };
}
