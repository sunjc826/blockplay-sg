/**
 * Night vision on a soldier's head, over the eyes: what tells you after dark
 * that this one can see you. The three devices are the exchange's own
 * (fps-vision-mount) at life size: a fat olive tube over one eye, an olive
 * goggle with one lens in the middle, and a tan pair of tubes. A helmet
 * carries it on a mount above the brow, anything else on a strap round the
 * head. Fitted to each model's head once, and shared by everybody with
 * that head. Looks only: nothing here can be hit.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { TubeGeneration } from './bot-night';
import { FIGURE_JOINTS, FIGURE_REST, type FigurePart, type FigureTemplate } from './character-models';

export type WornTube = Exclude<TubeGeneration, 0>;
export interface TubeFit {
  /** Mount or strap, arm and device in one, coloured by vertex and skinned to the head. */
  device: THREE.BufferGeometry;
  /** The light of the picture on the eyes behind it, drawn additively. */
  glow: THREE.BufferGeometry;
}
/** Darkness at which they come down over the eyes, and at which they go away again: apart, so that dusk does not flicker. */
export const TUBE_DARKNESS = { on: .5, off: .4 } as const;
export const tubesWorn = (darkness: number, worn: boolean) => darkness >= (worn ? TUBE_DARKNESS.off : TUBE_DARKNESS.on);

const COLOR = { olive: '#4c5239', tan: '#8a7a58', black: '#17191a', steel: '#3b4042', web: '#23261f', glass: '#1c1636' } as const;
/** Green phosphor in the first two, white in the third. */
const GLOW: Readonly<Record<WornTube, string>> = { 1: '#7dff8a', 2: '#7dff8a', 3: '#cfe9ff' };
const HEAD = FIGURE_JOINTS.indexOf('head'), { headY: HEAD_Y } = FIGURE_REST;

/**
 * The head at rest, asked where its surface is: what a strap lies on and a
 * mount sits against. Heights are from the head's joint. Every question is
 * about a flat cut through the head, so triangles are cut rather than hit with
 * rays, which takes a twentieth of the time.
 */
function headSurface(template: FigureTemplate) {
  const kinds: FigurePart['kind'][] = ['hat', 'helmet', 'hair', 'skin', 'mask', 'band', 'glasses'], corners: number[] = [], of: FigurePart['kind'][] = [];
  for (const { kind, geometry } of template.parts) {
    if (!kinds.includes(kind)) continue;
    // From the mouth up: a body is thousands more that no cut here meets.
    const position = geometry.getAttribute('position'), { index } = geometry, xyz = new Float32Array(position.count * 3), count = index ? index.count : position.count;
    for (let i = 0; i < position.count; i++) { xyz[i * 3] = position.getX(i); xyz[i * 3 + 1] = position.getY(i) - HEAD_Y; xyz[i * 3 + 2] = position.getZ(i); }
    for (let i = 0; i < count; i += 3) {
      const a = (index ? index.getX(i) : i) * 3, b = (index ? index.getX(i + 1) : i + 1) * 3, c = (index ? index.getX(i + 2) : i + 2) * 3;
      if (Math.max(xyz[a + 1], xyz[b + 1], xyz[c + 1]) < 0) continue;
      for (const v of [a, b, c]) corners.push(xyz[v], xyz[v + 1], xyz[v + 2]);
      of.push(kind);
    }
  }
  const xyz = new Float32Array(corners);
  /** Each triangle's crossing of the plane where coordinate `axis` is `level`, by its other two coordinates. */
  const cut = (axis: 0 | 1, level: number, visit: (u0: number, w0: number, u1: number, w1: number, kind: FigurePart['kind']) => void) => {
    const u = axis ? 0 : 1;
    for (let t = 0; t < of.length; t++) {
      const o = t * 9, a = xyz[o + axis] - level, b = xyz[o + 3 + axis] - level, c = xyz[o + 6 + axis] - level;
      if (a > 0 && b > 0 && c > 0 || a <= 0 && b <= 0 && c <= 0) continue;
      // The corner on its own side, and where the two edges from it cross.
      const lone = a > 0 === b > 0 ? 6 : a > 0 === c > 0 ? 3 : 0, p = o + lone, q = o + (lone + 3) % 9, r = o + (lone + 6) % 9, h = xyz[p + axis] - level;
      const s = h / (h - (xyz[q + axis] - level)), e = h / (h - (xyz[r + axis] - level));
      visit(xyz[p + u] + (xyz[q + u] - xyz[p + u]) * s, xyz[p + 2] + (xyz[q + 2] - xyz[p + 2]) * s, xyz[p + u] + (xyz[r + u] - xyz[p + u]) * e, xyz[p + 2] + (xyz[r + 2] - xyz[p + 2]) * e, of[t]);
    }
  };
  return {
    /** How far out from the middle each surface is at a height and a bearing (0 is the front). */
    around(angle: number, y: number) {
      const dx = Math.sin(angle), dz = -Math.cos(angle), found: { r: number; kind: FigurePart['kind'] }[] = [];
      cut(1, y, (x0, z0, x1, z1, kind) => {
        const side0 = x0 * dz - z0 * dx, side1 = x1 * dz - z1 * dx; if (side0 > 0 === side1 > 0) return;
        const k = side0 / (side0 - side1), r = (x0 + (x1 - x0) * k) * dx + (z0 + (z1 - z0) * k) * dz; if (r > 0) found.push({ r, kind });
      });
      return found;
    },
    /** The top of the head along the middle, at a depth. */
    above(z: number) {
      let top: number | undefined;
      cut(0, 1e-5, (y0, z0, y1, z1) => { if (z0 > z === z1 > z) return; const y = y0 + (y1 - y0) * (z - z0) / (z1 - z0); if (top === undefined || y > top) top = y; });
      return top;
    },
  };
}
/** Where the eyes are. A covered face has none modelled, and its goggles or visor say instead. */
function eyesOf(template: FigureTemplate) {
  const cover = template.parts.find(p => p.kind === 'glasses');
  if (!cover || template.parts.some(p => p.kind === 'eyes')) return template.fit.eyes;
  const box = new THREE.Box3().setFromBufferAttribute(cover.geometry.getAttribute('position') as THREE.BufferAttribute);
  return { y: (box.min.y + box.max.y) / 2 - HEAD_Y, z: box.min.z, span: .044 };
}

/** A flat strip of webbing through points, `outs` the outward side at each. */
function webbing(points: THREE.Vector3[], outs: THREE.Vector3[], width: number, closed: boolean) {
  const position: number[] = [], index: number[] = [], n = points.length;
  points.forEach((p, i) => {
    const next = points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], last = points[closed ? (i + n - 1) % n : Math.max(0, i - 1)];
    const across = next.clone().sub(last).normalize().cross(outs[i]).normalize().multiplyScalar(width / 2);
    for (const [side, lift] of [[-1, 0], [-1, .0025], [1, .0025], [1, 0]]) { const v = p.clone().addScaledVector(across, side).addScaledVector(outs[i], lift); position.push(v.x, v.y, v.z); }
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 4; k++) {
    const a = i * 4 + k, b = i * 4 + (k + 1) % 4, c = (i + 1) % n * 4 + k, d = (i + 1) % n * 4 + (k + 1) % 4; index.push(a, b, d, a, d, c);
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setIndex(index); geometry.computeVertexNormals();
  return geometry;
}
/** Evens out a ring without ever cutting into what it goes round. */
function eased(ring: number[]) {
  for (let pass = 0; pass < 3; pass++) ring = ring.map((r, i) => Math.max(r, (ring[(i + ring.length - 1) % ring.length] + r + ring[(i + 1) % ring.length]) / 3));
  return ring;
}

function buildTube(template: FigureTemplate, generation: WornTube): TubeFit {
  const surface = headSurface(template), eyes = eyesOf(template), covered = eyes !== template.fit.eyes, body: THREE.BufferGeometry[] = [], light: THREE.BufferGeometry[] = [];
  const at = new THREE.Matrix4(), tint = new THREE.Color();
  const finish = (list: THREE.BufferGeometry[], source: THREE.BufferGeometry, color: (i: number, x: number, y: number) => THREE.Color) => {
    const geometry = source.index ? source.toNonIndexed() : source.clone(), count = geometry.getAttribute('position').count; source.dispose();
    const colors = new Float32Array(count * 3), joints = new Uint16Array(count * 4), weights = new Float32Array(count * 4), p = geometry.getAttribute('position');
    for (let i = 0; i < count; i++) { color(i, p.getX(i), p.getY(i)).toArray(colors, i * 3); joints[i * 4] = HEAD; weights[i * 4] = 1; }
    for (const name of Object.keys(geometry.attributes)) if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geometry.setAttribute('skinIndex', new THREE.BufferAttribute(joints, 4)); geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
    list.push(geometry); return geometry;
  };
  const add = (geometry: THREE.BufferGeometry, color: keyof typeof COLOR, x = 0, y = 0, z = 0, turn?: THREE.Matrix4) => {
    const paint = tint.set(COLOR[color]).clone(), made = finish(body, geometry, () => paint);
    if (turn) made.applyMatrix4(turn);
    return made.applyMatrix4(at.makeTranslation(x, y + HEAD_Y, z));
  };
  const box = (w: number, h: number, d: number, color: keyof typeof COLOR, x: number, y: number, z: number) => add(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .22), color, x, y, z);

  // Where it hangs from.
  let mountY: number, mountZ: number, brim = 0;
  const front = (y: number) => surface.around(0, y), face = Math.max(-eyes.z, ...front(eyes.y).filter(h => h.kind === 'glasses').map(h => h.r));
  if (template.parts.some(p => p.kind === 'helmet')) {
    let edge = eyes.y; while (edge < eyes.y + .16 && !front(edge).some(h => h.kind === 'helmet')) edge += .003;
    mountY = edge + .03; mountZ = -Math.max(.08, ...front(mountY).map(h => h.r));
  } else {
    // Above a brim, where the outermost cloth falls back to the crown.
    const reach = (y: number) => Math.max(0, ...front(y).map(h => h.r));
    mountY = eyes.y + .05;
    for (let y = eyes.y + .02; y < eyes.y + .11; y += .003) if (reach(y) > face + .03) { brim = Math.max(brim, reach(y)); mountY = y + .022; }
    // Round the head, lower at the back; past a brim it lies on the crown.
    const n = 48, back = brim ? mountY - .004 : eyes.y + .035, turn = (i: number) => i / n * Math.PI * 2, level = (i: number) => back + (mountY - back) * (1 + Math.cos(turn(i))) / 2;
    const ring = eased(Array.from({ length: n }, (_, i) => Math.min(.14, Math.max(.07, ...surface.around(turn(i), level(i)).map(h => h.r).filter(r => !brim || r < .125)))));
    const outs = ring.map((_, i) => new THREE.Vector3(Math.sin(turn(i)), 0, -Math.cos(turn(i))));
    add(webbing(ring.map((r, i) => outs[i].clone().multiplyScalar(r + .001).setY(level(i))), outs, .024, true), 'web');
    mountZ = -ring[0];
    // And one over the top, front to back.
    const over = [new THREE.Vector3(0, mountY, mountZ)], up = [new THREE.Vector3(0, 0, -1)], z1 = ring[n / 2];
    for (let i = 1; i < 16; i++) {
      const z = mountZ + (z1 - mountZ) * (.5 - Math.cos(i / 16 * Math.PI) / 2), y = surface.above(z);
      if (y !== undefined && y >= mountY) { over.push(new THREE.Vector3(0, y + .001, z)); up.push(new THREE.Vector3(0, 1, (z - (mountZ + z1) / 2) * 6).normalize()); }
    }
    over.push(new THREE.Vector3(0, back, z1)); up.push(new THREE.Vector3(0, 0, 1)); add(webbing(over, up, .02, false), 'web');
  }

  // A plate, an arm out past any brim to the hinge, and a stem down to eye level. `eye` is the eyepiece; forward is -z.
  const eye = -face - (covered ? .012 : .02), length = generation === 1 ? .118 : .108;
  const hingeZ = Math.min(mountZ - .03, brim ? -brim - .012 : 0, eye - .045), hingeY = mountY + (brim ? .004 : -.004), drop = hingeY - eyes.y;
  box(.046, .044, .012, 'black', 0, mountY, mountZ - .005);
  box(.03, .02, mountZ - hingeZ, 'black', 0, hingeY, (mountZ + hingeZ) / 2);
  for (const side of [-1, 1]) box(.006, .026, (mountZ - hingeZ) * .7, 'steel', side * .017, hingeY, (mountZ + hingeZ) / 2);
  add(new THREE.CylinderGeometry(.011, .011, .05, 14), 'black', 0, hingeY, hingeZ, new THREE.Matrix4().makeRotationZ(Math.PI / 2));
  box(.03, drop + .018, .013, 'black', 0, hingeY - drop / 2, hingeZ); box(.016, drop + .024, .02, 'steel', 0, hingeY - drop / 2, hingeZ);

  const along = new THREE.Matrix4().makeRotationX(-Math.PI / 2), away = new THREE.Matrix4().makeRotationY(Math.PI), shell = generation === 3 ? 'tan' : 'olive';
  /** A turned shape: [distance forward of the eyepiece, radius]. */
  const turned = (profile: [number, number][], color: keyof typeof COLOR, x: number) => add(new THREE.LatheGeometry(profile.map(([z, r]) => new THREE.Vector2(r, z)), 20), color, x, eyes.y, eye, along);
  const part = (w: number, h: number, d: number, color: keyof typeof COLOR, x: number, y: number, z: number) => box(w, h, d, color, x, eyes.y + y, eye + z);
  const phosphor = new THREE.Color(GLOW[generation]);
  const shine = (geometry: THREE.BufferGeometry, x: number, z: number, strength: (d: number) => number) =>
    finish(light, geometry, (_i, px, py) => tint.copy(phosphor).multiplyScalar(strength(Math.hypot(px, py)))).applyMatrix4(at.makeTranslation(x, eyes.y + HEAD_Y, eye + z));
  const eyepiece = (x: number, r: number) => {
    turned([[-.004, r * .74], [-.004, r + .003], [.004, r + .004], [.012, r - .001], [.026, r - .002]], 'black', x);
    add(new THREE.CircleGeometry(r * .74, 20), 'black', x, eyes.y, eye);
    // The lit lens, and what it throws on the face round it, fading out.
    shine(new THREE.CircleGeometry(r * .74, 20), x, .001, () => .7);
    shine(new THREE.RingGeometry(.004, .038, 20, 4), x, .011, d => .5 * Math.max(0, 1 - d / .038) ** 1.5);
  };
  const tube = (x: number, r: number, from: number, color: keyof typeof COLOR) => {
    turned([[from, r * .8], [from + .006, r], [length - .034, r], [length - .032, r - .002]], color, x);
    const ribs: [number, number][] = [[length - .033, r - .003]];
    for (let i = 0; i < 5; i++) ribs.push([length - .031 + i * .0044, r + .002], [length - .0288 + i * .0044, r + .0005]);
    turned([...ribs, [length - .008, r + .0015], [length, r + .0015], [length, r - .004], [length - .006, r - .005]], 'black', x);
    add(new THREE.CircleGeometry(r - .0045, 20), 'glass', x, eyes.y, eye - length + .0055, away);
  };
  const clamp = hingeZ - eye;
  if (generation === 1) {
    const x = eyes.span * .62;
    eyepiece(x, .021); tube(x, .0235, .024, shell); part(.022, .024, .052, shell, x + .03, .004, -.052);
    add(new THREE.CylinderGeometry(.009, .009, .012, 12), 'black', x + .03, eyes.y + .004, eye - .083, along);
    part(x + .012, .014, .026, 'steel', x / 2, .024, clamp); part(.02, .02, .03, 'black', x, .026, clamp);
  } else if (generation === 2) {
    const x = eyes.span * .62;
    for (const side of [-1, 1]) eyepiece(side * x, .019);
    part(x * 2 + .044, .044, .03, shell, 0, 0, -.036); part(.058, .05, .026, shell, 0, 0, -.055); tube(0, .024, .06, shell);
    part(.026, .018, .034, 'black', x + .004, .028, -.044); part(.024, .016, .026, 'steel', 0, .026, clamp);
  } else {
    const x = eyes.span * .66;
    for (const side of [-1, 1]) { eyepiece(side * x, .02); tube(side * x, .0215, .024, shell); part(.014, .018, .03, shell, side * (x - .018), .02, clamp); }
    part(x * 2 - .01, .013, .03, 'black', 0, .025, clamp); part(.03, .02, .026, 'steel', 0, .031, clamp);
  }
  const device = mergeGeometries(body, false)!, glow = mergeGeometries(light, false)!;
  for (const geometry of [...body, ...light]) geometry.dispose();
  return { device, glow };
}

const fits = new WeakMap<FigureTemplate, Map<WornTube, TubeFit>>();
/** The device fitted to one model's head: built the first time and kept as long as the model is. */
export function tubeFit(template: FigureTemplate, generation: WornTube): TubeFit {
  let made = fits.get(template); if (!made) fits.set(template, made = new Map());
  let fit = made.get(generation); if (!fit) made.set(generation, fit = buildTube(template, generation));
  return fit;
}

const bare = new WeakMap<FigurePart, THREE.BufferGeometry>();
/**
 * A helmet's rails and mount without the pair of tubes Freedom Force's have
 * folded up on them, for when they are down over the eyes instead. The same geometry where there is nothing to take off.
 */
export function withoutFoldedTubes(part: FigurePart): THREE.BufferGeometry {
  let geometry = bare.get(part); if (geometry) return geometry;
  const { index } = part.geometry, p = part.geometry.getAttribute('position'), kept: number[] = []; geometry = part.geometry;
  if (index) {
    // Whole pieces go: each is joined by its triangles, and by corners in the same place.
    const parent = Array.from({ length: p.count }, (_, i) => i), root = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; }, places = new Map<string, number>();
    for (let i = 0; i < p.count; i++) { const key = `${p.getX(i).toFixed(4)} ${p.getY(i).toFixed(4)} ${p.getZ(i).toFixed(4)}`, first = places.get(key); if (first === undefined) places.set(key, i); else parent[root(i)] = root(first); }
    for (let i = 0; i < index.count; i += 3) { const a = root(index.getX(i)); parent[root(index.getX(i + 1))] = a; parent[root(index.getX(i + 2))] = a; }
    const boxes = new Map<number, THREE.Box3>(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const k = root(i); let box = boxes.get(k); if (!box) boxes.set(k, box = new THREE.Box3()); box.expandByPoint(v.fromBufferAttribute(p, i)); }
    // On the brow, each tube is off to one side, and the arm that holds them is a little wider than the plate it comes from.
    const folded = new Set<number>();
    for (const [k, box] of boxes) if (box.max.x < .07 && box.min.x > -.07 && box.max.z < .02 && box.min.y > HEAD_Y + .1 && (Math.abs(box.max.x + box.min.x) > .02 || box.max.x > .024)) folded.add(k);
    if (folded.size) {
      for (let i = 0; i < index.count; i++) if (!folded.has(root(index.getX(i - i % 3)))) kept.push(index.getX(i));
      geometry = new THREE.BufferGeometry(); for (const [name, attribute] of Object.entries(part.geometry.attributes)) geometry.setAttribute(name, attribute);
      geometry.setIndex(kept);
    }
  }
  bare.set(part, geometry); return geometry;
}
