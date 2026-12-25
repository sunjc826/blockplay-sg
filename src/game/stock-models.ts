import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { StockKind } from './stock-take';

/**
 * The four things a side's stores are short of (stock-take). Life size, standing on their own base with their front
 * to -z, each a single mesh with its colours in the vertices. The shapes are shared by the ones on the ground, on a
 * soldier's back and in the player's own hands.
 */
type Part = THREE.BufferGeometry;
const paint = (geometry: Part, color: string, x = 0, y = 0, z = 0, turn?: readonly [number, number, number]): Part => {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry; if (flat !== geometry) geometry.dispose();
  if (turn) flat.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
  flat.translate(x, y, z); flat.deleteAttribute('uv');
  const c = new THREE.Color(color), n = flat.attributes.position.count, colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3)); return flat;
};
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rod = (r: number, l: number, sides = 8) => new THREE.CylinderGeometry(r, r, l, sides);

/** A manpack radio: a green box with its dials and sockets on top, a handset on its hook and the long whip up. */
function signalSet(): Part[] {
  const green = '#56603f', dark = '#23271f', metal = '#8d9184';
  const parts = [paint(box(.32, .4, .13), green, 0, .2, 0), paint(box(.335, .02, .145), '#474f34', 0, .06, 0), paint(box(.335, .02, .145), '#474f34', 0, .34, 0), paint(box(.28, .03, .11), dark, 0, .412, 0),
    paint(box(.1, .035, .004), '#d8c25a', -.05, .27, -.067), paint(box(.12, .09, .012), dark, .08, .16, -.068)];
  for (const [x, r] of [[-.1, .022], [-.04, .016], [.02, .022]] as const) parts.push(paint(rod(r, .035, 12), metal, x, .443, 0));
  // The whip on its base, and a bend in it from being caught in every tree so far.
  parts.push(paint(rod(.016, .07), dark, .12, .46, .02), paint(rod(.0045, .55, 5), '#30352a', .12, .75, .02), paint(rod(.0035, .5, 5), '#30352a', .15, 1.26, .02, [0, 0, -.12]));
  // Handset and its curly cord.
  parts.push(paint(box(.045, .17, .035), dark, -.19, .24, -.02), paint(box(.055, .04, .05), dark, -.19, .315, -.03), paint(box(.055, .04, .05), dark, -.19, .165, -.03));
  for (let i = 0; i < 6; i++) parts.push(paint(new THREE.TorusGeometry(.012, .004, 4, 8), dark, -.185 + i * .012, .39 + Math.sin(i / 5 * Math.PI) * .03, -.02, [0, Math.PI / 2, 0]));
  return parts;
}
/** The cookhouse's own, white enamel gone cream, with a red switch and a lid that has never quite shut. */
function riceCooker(): Part[] {
  const body = '#ece4cf', steel = '#aeb3b3', dark = '#2a2a2a';
  const profile = [[.0, .03], [.165, .03], [.195, .07], [.205, .16], [.2, .25], [.192, .27]].map(([x, y]) => new THREE.Vector2(x, y)), lid = [[.2, .275], [.19, .3], [.13, .332], [.05, .345], [0, .346]].map(([x, y]) => new THREE.Vector2(x, y));
  const parts = [paint(new THREE.LatheGeometry(profile, 24), body), paint(new THREE.LatheGeometry(lid, 24), steel), paint(new THREE.TorusGeometry(.2, .008, 6, 24), steel, 0, .272, 0, [Math.PI / 2, 0, 0]),
    paint(rod(.03, .035, 12), dark, 0, .362, 0), paint(box(.11, .085, .03), dark, 0, .1, -.197), paint(box(.05, .022, .02), '#d23b2c', 0, .085, -.214), paint(rod(.007, .008, 8), '#ffb23e', -.03, .122, -.214, [Math.PI / 2, 0, 0]), paint(rod(.007, .008, 8), '#7bd06b', .03, .122, -.214, [Math.PI / 2, 0, 0]),
    // A band of roses, as they all have.
    paint(new THREE.CylinderGeometry(.2075, .2075, .012, 24, 1, true), '#c8655c', 0, .205, 0)];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .35; if (Math.cos(a) > .8) continue; parts.push(paint(new THREE.IcosahedronGeometry(.016, 0), i % 2 ? '#c8655c' : '#7f9b57', Math.sin(a) * .205, .17, -Math.cos(a) * .205)); }
  for (const s of [-1, 1]) parts.push(paint(box(.05, .022, .09), dark, s * .225, .2, 0));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; parts.push(paint(rod(.016, .03), dark, Math.sin(a) * .13, .015, Math.cos(a) * .13)); }
  return parts;
}
/** A petrol generator in its tube frame: tank on top, engine one end, sockets on the front. */
function generator(): Part[] {
  const frame = '#2b2d2f', red = '#b5361f', metal = '#85898a', dark = '#1d1e1f';
  const parts = [paint(box(.5, .12, .36), red, 0, .4, 0), paint(box(.44, .03, .3), '#96291a', 0, .472, 0), paint(rod(.035, .03, 12), dark, .12, .5, 0),
    paint(box(.22, .24, .24), metal, .1, .2, .01), paint(box(.18, .2, .3), '#5f6364', -.13, .19, 0), paint(rod(.09, .05, 16), dark, .235, .2, .01, [0, 0, Math.PI / 2]), paint(rod(.045, .16, 10), '#6d6154', .1, .12, .17, [0, 0, Math.PI / 2]),
    paint(box(.26, .16, .02), '#d9d6cb', -.08, .22, -.17), paint(box(.05, .05, .012), dark, -.16, .24, -.183), paint(box(.05, .05, .012), dark, -.08, .24, -.183), paint(rod(.014, .014, 10), '#c33', .01, .25, -.183, [Math.PI / 2, 0, 0]), paint(box(.16, .02, .006), red, -.09, .17, -.182)];
  for (let i = 0; i < 5; i++) parts.push(paint(box(.23, .008, .25), '#6c7071', .1, .12 + i * .04, .01));
  // Tube frame: two hoops and the rails between them.
  for (const z of [-.2, .2]) { for (const y of [.03, .5]) parts.push(paint(rod(.0155, .6), frame, 0, y, z, [0, 0, Math.PI / 2])); for (const x of [-.3, .3]) parts.push(paint(rod(.0155, .48), frame, x, .265, z)); }
  for (const x of [-.3, .3]) for (const y of [.03, .5]) parts.push(paint(rod(.0155, .4), frame, x, y, 0, [Math.PI / 2, 0, 0]));
  return parts;
}
/** Five Mao Shan Wang in a slatted crate, one of them already looked at. */
function durians(): Part[] {
  const wood = ['#b98f5b', '#a87f4e', '#c39a66'], parts: Part[] = [paint(box(.58, .018, .4), '#8f6a3f', 0, .012, 0)];
  let n = 0;
  for (const y of [.06, .15, .24]) { for (const z of [-.2, .2]) parts.push(paint(box(.62, .062, .014), wood[n++ % 3], 0, y, z)); for (const x of [-.305, .305]) parts.push(paint(box(.014, .062, .4), wood[n++ % 3], x, y, 0)); }
  for (const x of [-.29, .29]) for (const z of [-.187, .187]) parts.push(paint(box(.03, .28, .024), '#8f6a3f', x, .14, z));
  parts.push(paint(box(.26, .05, .006), '#f1ead2', 0, .15, -.21), paint(box(.18, .012, .006), '#3e5a2c', 0, .155, -.2125));
  const golden = Math.PI * (3 - Math.sqrt(5)), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), quat = new THREE.Quaternion();
  for (const [x, y, z, r, tone] of [[-.18, .2, -.06, .115, '#87883a'], [.02, .19, .07, .12, '#7a8436'], [.19, .2, -.05, .11, '#928b3c'], [-.07, .31, -.03, .105, '#828638'], [.11, .31, .05, .1, '#8c8a3b']] as const) {
    parts.push(paint(new THREE.SphereGeometry(r, 9, 7).scale(1, 1.08, 1), '#6d7230', x, y, z));
    for (let i = 0; i < 64; i++) {
      const h = 1 - (i + .5) / 32, a = i * golden, s = Math.sqrt(1 - h * h); dir.set(Math.cos(a) * s, h, Math.sin(a) * s);
      const thorn = new THREE.ConeGeometry(r * .17, r * .26, 4); thorn.applyQuaternion(quat.setFromUnitVectors(up, dir));
      parts.push(paint(thorn, tone, x + dir.x * r * 1.06, y + dir.y * r * 1.14, z + dir.z * r * 1.06));
    }
    parts.push(paint(rod(.011, .05, 6), '#6b4f2d', x, y + r * 1.18, z));
  }
  return parts;
}
const BUILD: Record<StockKind, () => Part[]> = { 'signal-set': signalSet, 'rice-cooker': riceCooker, generator, durians };
/** Width, height and depth, for hands and backs to go round. The radio's whip is not counted. */
export const STOCK_SIZE = { 'signal-set': [.33, .44, .15], 'rice-cooker': [.42, .37, .42], generator: [.62, .52, .43], durians: [.63, .42, .42] } as const satisfies Record<StockKind, readonly [number, number, number]>;

export function createStockModels() {
  const shapes = new Map<StockKind, THREE.BufferGeometry>(), material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .08 });
  const shape = (kind: StockKind) => {
    let geometry = shapes.get(kind);
    if (!geometry) { const parts = BUILD[kind](); geometry = mergeGeometries(parts)!; parts.forEach(p => p.dispose()); geometry.computeBoundingSphere(); shapes.set(kind, geometry); }
    return geometry;
  };
  return {
    /** One to put somewhere. Nothing is hit by a round or a look: it is in the way of nobody. */
    create(kind: StockKind) {
      const mesh = new THREE.Mesh(shape(kind), material); mesh.name = `stock-${kind}`; mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.fpsEffect = true; mesh.raycast = () => {}; return mesh;
    },
    dispose() { shapes.forEach(g => g.dispose()); material.dispose(); },
  };
}
export type StockModels = ReturnType<typeof createStockModels>;
