import * as THREE from 'three';
import type { CaseShape } from './fps-effect-styles';

/**
 * What some skins throw from the ejection port in place of brass. It flies, bounces and rings as the case it stands in
 * for (fps-casings): only the model differs. Colours are on the vertices, so each is one material and one draw.
 */
const paint = (geometry: THREE.BufferGeometry, at: (x: number, y: number, z: number, face: number) => string) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.getAttribute('position'), out = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) { const mid = (get: (n: number) => number) => (get(i) + get(i + 1) + get(i + 2)) / 3; c.set(at(mid(n => p.getX(n)), mid(n => p.getY(n)), mid(n => p.getZ(n)), i / 3)); for (let k = 0; k < 3; k++) out.set([c.r, c.g, c.b], (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); g.deleteAttribute('uv'); return g;
};
const join = (parts: THREE.BufferGeometry[]) => {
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
};
export function createFestiveCasings(shape: CaseShape, count: number) {
  const geometry = SHAPES[shape](), material = shape === 'bulb' ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, forceSinglePass: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: 0 });
  const mesh = new THREE.InstancedMesh(geometry, material, count); mesh.name = `fps-casing-${shape}`; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.userData.fpsEffect = true;
  return {
    mesh,
    /** A case's own width and length become the stick's; the others are as wide all round as the case is big. */
    size(casing: { diameter: number; length: number }, out: THREE.Vector3) { if (shape === 'candy') return out.set(casing.diameter, casing.length, casing.diameter); return out.setScalar(Math.cbrt(casing.diameter * casing.diameter * casing.length) * (shape === 'gift' ? 1.5 : 1.7)); },
    dispose() { mesh.removeFromParent(); mesh.dispose(); geometry.dispose(); material.dispose(); },
  };
}
