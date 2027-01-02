import * as THREE from 'three';

/** What the hand animation needs to know of a rifle whose bolt can be seen: read from `userData.action` of its model. */
export interface RifleAction {
  /** How far a hand can draw the bolt, and how far back its catch holds it, in metres. */
  stroke: number; lock: number;
  /** The charging handle is fixed to the bolt and goes wherever it goes. */
  handle: boolean;
  /** A handle that hooks up into a notch at the back of its slot: how far it turns to get there, in radians. The bolt stops at `lock`, short of it. */
  hook?: number;
  /** Where the left hand is when it strikes or presses the bolt catch, and how it is turned. */
  catch?: { at: readonly [number, number, number]; turn: readonly [number, number, number] };
}
interface Port {
  /** The middle of the opening and the outer face it is cut in, in metres. */
  x: number; y: number; z: number; length: number; height: number;
  /** The gun's own steel and dark parts, which the chamber and the walls are drawn with. */
  steel: THREE.Material; dark: THREE.Material;
  /** The radius of its cases, where they are not a rifle's. */
  round?: number;
}
/** How deep a port is cut: past the middle of the gun, so the bolt lies inside it. */
const DEPTH = -.006;
const FIXED = /__(dust-cover|port-hatch|magazine|charging-handle|study_box|study_handle)$/;

/** `geometry` without whatever of it lies inside `box`, given in the frame `matrix` takes it to; null when none of it does. */
export function cutAway(geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, box: THREE.Box3): THREE.BufferGeometry | null {
  const source = geometry.index ? geometry.toNonIndexed() : geometry, { position, normal, uv } = source.attributes;
  // A corner is its place in the box's frame, then everything drawn with it in its own.
  const corner = (i: number) => {
    const p = new THREE.Vector3().fromBufferAttribute(position, i), q = p.clone().applyMatrix4(matrix);
    return [q.x, q.y, q.z, p.x, p.y, p.z, normal.getX(i), normal.getY(i), normal.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0];
  };
  const planes = [0, 1, 2].flatMap(axis => [[axis, 1, box.min.getComponent(axis)], [axis, -1, box.max.getComponent(axis)]] as const);
  const kept: number[][] = []; let cut = false;
  for (let i = 0; i < position.count; i += 3) {
    let inside = [corner(i), corner(i + 1), corner(i + 2)];
    if (planes.some(([axis, sign, at]) => inside.every(c => (c[axis] - at) * sign <= 0))) { kept.push(...inside); continue; }
    cut = true;
    // Shave off what lies beyond each face in turn; what is left at the end is in the box.
    for (const [axis, sign, at] of planes) {
      const within: number[][] = [], beyond: number[][] = [];
      inside.forEach((a, k) => {
        const b = inside[(k + 1) % inside.length], da = (a[axis] - at) * sign, db = (b[axis] - at) * sign;
        (da >= 0 ? within : beyond).push(a);
        if (da * db < 0) { const s = da / (da - db), mid = a.map((v, j) => v + (b[j] - v) * s); within.push(mid); beyond.push(mid); }
      });
      for (let k = 1; k < beyond.length - 1; k++) kept.push(beyond[0], beyond[k], beyond[k + 1]);
      inside = within; if (inside.length < 3) break;
    }
  }
  if (source !== geometry) source.dispose();
  if (!cut) return null;
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(kept.flatMap(c => c.slice(3, 6)), 3));
  result.setAttribute('normal', new THREE.Float32BufferAttribute(kept.flatMap(c => c.slice(6, 9)), 3));
  result.setAttribute('uv', new THREE.Float32BufferAttribute(kept.flatMap(c => c.slice(9, 11)), 2));
  return result;
}

/**
 * Cuts a rifle's ejection port through its right side and puts the works behind it: the walls of the receiver, the chamber,
 * the bolt (`__bolt`, which slides back), and what stands in the magazine's mouth while the bolt is off it, its empty
 * follower (`__follower`) or its top round (`__port-round`). Call it before the model's parts are merged.
 */
export function openPort(root: THREE.Object3D, id: string, { x, y, z, length, height, steel: barrel, dark: shadow, round = .0044 }: Port, action: RifleAction) {
  const box = new THREE.Box3(new THREE.Vector3(DEPTH, y - height / 2, z - length / 2), new THREE.Vector3(x + .02, y + height / 2, z + length / 2));
  const cut = (node: THREE.Object3D, toRoot: THREE.Matrix4) => {
    for (const child of node.children) {
      if (FIXED.test(child.name)) continue;
      child.updateMatrix(); const matrix = toRoot.clone().multiply(child.matrix);
      if (child instanceof THREE.Mesh) { const geometry = cutAway(child.geometry, matrix, box); if (geometry) { child.geometry.dispose(); child.geometry = geometry; } }
      cut(child, matrix);
    }
  };
  cut(root, new THREE.Matrix4());
  const material = (name: string, color: string, roughness: number, metalness: number) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); m.name = name; return m; };
  const steel = material('Bolt steel', '#4d5458', .46, .7), bright = material('Bolt head steel', '#7d868a', .36, .8);
  const add = (name: string, geometry: THREE.BufferGeometry, m: THREE.Material, px: number, py: number, pz: number, parent: THREE.Object3D = root) => {
    const part = new THREE.Mesh(geometry, m); part.name = `${id}__${name}`; part.position.set(px, py, pz); parent.add(part); return part;
  };
  const along = (radius: number, long: number, turns = 20) => new THREE.CylinderGeometry(radius, radius, long, turns).rotateX(Math.PI / 2);
  // Five walls seen from inside; the sixth side is the opening.
  const face = x - .0012, walls = new THREE.BoxGeometry(face - DEPTH, height, length).toNonIndexed();
  for (const key of ['position', 'normal', 'uv'] as const) {
    const from = walls.attributes[key], size = from.itemSize, turned = new Float32Array((from.count - 6) * size);
    for (let i = 6; i < from.count; i++) { const to = i - 6, swap = to % 3 === 1 ? i + 1 : to % 3 === 2 ? i - 1 : i; for (let k = 0; k < size; k++) turned[to * size + k] = from.getComponent(swap, k) * (key === 'normal' ? -1 : 1); }
    walls.setAttribute(key, new THREE.BufferAttribute(turned, size));
  }
  walls.clearGroups(); add('port-walls', walls, shadow, (face + DEPTH) / 2, y, z);
  const radius = Math.min(.0105, height * .62), middle = face - .0026 - radius, front = z - length / 2;
  add('chamber', along(radius * .95, .006), barrel, middle, y, front + .003); add('chamber-bore', along(.0042, .0064, 14), shadow, middle, y, front + .0031);
  const bolt = new THREE.Group(); bolt.name = `${id}__bolt`; root.add(bolt);
  const body = length - .016; add('bolt-carrier', along(radius, body, 24), steel, middle, y, front + .022 + body / 2, bolt);
  add('bolt-head', along(radius * .72, .014), bright, middle, y, front + .016, bolt); add('bolt-extractor', new THREE.BoxGeometry(.0016, .0034, .020), bright, middle + radius * .72, y + .001, front + .020, bolt);
  const floor = y - height / 2;
  add('follower', new THREE.BoxGeometry(.011, .003, length * .55), material('Magazine follower', '#3b4036', .8, .05), middle, floor + .001, z).visible = false;
  add('port-round', along(round, length * .6, 14), material('Brass round', '#aa8746', .45, .65), middle, floor + .0015, z).visible = false;
  root.userData.action = action;
}

/** The two guns that come as files have their ports painted on: this cuts them, once, as the file arrives. Any other model is left as it is. */
export function openLoadedPort<T extends THREE.Object3D>(root: T, id: string): T {
  const port = id === 'sar21-inspired' ? { x: .0249, y: .2005, z: .236, length: .046, height: .020 } : id === 'ultimax-inspired' ? { x: .0214, y: .2040, z: .030, length: .060, height: .021 } : undefined;
  if (!port || root.userData.action) return root;
  const material = (name: string, color: string, roughness: number, metalness: number) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); m.name = name; return m; };
  openPort(root, id, { ...port, steel: material('Port steel', '#33383a', .46, .6), dark: material('Port shadow', '#15181a', .7, .3) }, { stroke: .075, lock: .066, handle: false });
  return root;
}
