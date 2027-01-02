import * as THREE from 'three';
import type { RoundsStyle } from './fps-effect-styles';

/** Case radius, in metres, and how many rounds lie side by side at the lips. */
const ROUNDS: Readonly<Record<string, readonly [radius: number, abreast: 1 | 2]>> = {
  'p30-inspired': [.0049, 1], 'mp5-inspired': [.0049, 2], 'm16-inspired': [.0047, 2], 'ff-scar-l': [.0047, 2],
  'ff-scar-h': [.0058, 2], 'ff-longwatch': [.0058, 2], 'ultimax-inspired': [.0047, 2], 'ff-oicw': [.0047, 2], 'cc-gatekeeper': [.0052, 2], 'cc-network': [.0052, 2], 'cc-qts11': [.0052, 2],
  'ff-intervention': [.0080, 1], 'ff-oicw-launcher': [.0102, 1],
};
const HOLES = 5;
/** A drum's holes go round its back instead: its middle, how far out they are, and how many. */
const DRUM = { y: .113, out: .046, holes: 9, from: .75, size: .0042 };

/**
 * What a solid magazine shows when it is taken out to be looked at: the rounds at its lips, and a row of sight holes down its
 * back, each with brass in it while the stack still reaches that far, so the lowest go dark first. The clear magazines of the
 * G36 and XM8 show their own rounds and need none of it. The holes' places are ours, not measured off the real magazines.
 */
export function fitMagazineLook(root: THREE.Object3D, id: string) {
  const kind = ROUNDS[id], magazine = root.getObjectByName(`${id}__magazine`);
  const bodies: THREE.Mesh[] = [];
  magazine?.traverse(node => { if (node instanceof THREE.Mesh && node.name === `${id}__magazine-body`) bodies.push(node); });
  // A drum comes as a file, in one piece for each of its materials: the one with the lips.
  if (!bodies.length && id === 'ultimax-inspired') magazine?.traverse(node => { if (node instanceof THREE.Mesh && node.visible && /parkerized/i.test((node.material as THREE.Material).name)) bodies.push(node); });
  const drum = id === 'ultimax-inspired' && !bodies[0]?.name.endsWith('magazine-body');
  if (!kind || !bodies.length) return undefined;
  /** Whether this body is shown and hangs straight under the gun, rather than beside the one that does. */
  const inGun = (body: THREE.Mesh) => {
    let aside = 0; for (let node = body.parent; node && node !== magazine; node = node.parent) { if (!node.visible) return false; aside += node.position.x; }
    return Math.abs(aside) < .001;
  };
  const shell = bodies[0], [radius, abreast] = kind, group = new THREE.Group(), owned: (THREE.BufferGeometry | THREE.Material)[] = [];
  group.name = 'magazine-look'; shell.parent!.add(group); group.position.copy(shell.position); group.quaternion.copy(shell.quaternion); group.scale.copy(shell.scale);
  shell.geometry.computeBoundingBox();
  const { min, max } = shell.geometry.boundingBox!, position = shell.geometry.attributes.position, mouth = new THREE.Box3(), corner = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) if (corner.fromBufferAttribute(position, i).y > max.y - .006) mouth.expandByPoint(corner);
  const material = (name: string, color: string, roughness: number, metalness: number) => { const m = new THREE.MeshStandardMaterial({ name, color, roughness, metalness }); owned.push(m); return m; };
  const dark = material('Magazine mouth', '#050606', 1, 0), lips = material('Magazine lips', '#3d4247', .5, .5), follower = material('Magazine follower', '#565d40', .75, 0);
  const brass = material('Cartridge brass', '#c99a4a', .35, .7), copper = material('Cartridge copper', '#a5603a', .4, .6);
  const put = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const part = new THREE.Mesh(geometry, m); owned.push(geometry); part.position.set(x, y, z); parent.add(part); return part;
  };
  // The mouth, drawn just proud of the solid block the magazine is.
  const top = new THREE.Group(); top.visible = false; group.add(top);
  const half = (mouth.max.x - mouth.min.x) / 2, deep = mouth.max.z - mouth.min.z, middle = (mouth.max.z + mouth.min.z) / 2, y = max.y + .0012, long = deep * .68;
  put(top, new THREE.BoxGeometry(half * 1.7, .0016, deep * .94), dark, 0, max.y, middle);
  for (const side of [-1, 1]) put(top, new THREE.BoxGeometry(.0016, .006, deep * .62), lips, side * (half - .0008), max.y + .0015, middle + deep * .16);
  const plate = put(top, new THREE.BoxGeometry(half * 1.35, .0022, deep * .80), follower, 0, max.y + .0012, middle);
  const rounds = (abreast === 1 ? [[0, 0]] : [[radius * .8, 0], [-radius * .9, -radius * .65]]).map(([x, down]) => {
    const round = new THREE.Group(); round.position.set(x, y + down, middle + deep * .13); top.add(round);
    put(round, new THREE.CylinderGeometry(radius, radius, long, 16).rotateX(Math.PI / 2), brass, 0, 0, 0);
    const tip = deep * (abreast === 1 || deep < .04 ? .26 : .24); put(round, new THREE.CylinderGeometry(deep < .04 ? radius * .5 : .0006, radius * .92, tip, 16).rotateX(-Math.PI / 2), copper, 0, 0, -long / 2 - tip / 2);
    return round;
  });
  // Found by looking at the back of the magazine, so they follow its curve.
  const ray = new THREE.Raycaster(), inverse = new THREE.Matrix4(), dot = new THREE.Object3D(), parts: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
  shell.updateWorldMatrix(true, false); inverse.copy(shell.matrixWorld).invert();
  const backs = shell.parent!.children.filter((node): node is THREE.Mesh => node instanceof THREE.Mesh && node.visible);
  const from = max.y - .012, to = min.y + .016;
  for (let i = 0; i < (drum ? DRUM.holes : HOLES); i++) {
    const round = DRUM.from + (Math.PI * 2 - DRUM.from * 2) * i / (DRUM.holes - 1);
    const across = drum ? Math.sin(round) * DRUM.out : 0, at = drum ? DRUM.y + Math.cos(round) * DRUM.out : from + (to - from) * i / (HOLES - 1);
    ray.set(new THREE.Vector3(across, at, max.z + .1).applyMatrix4(shell.matrixWorld), new THREE.Vector3(0, 0, -1).transformDirection(shell.matrixWorld));
    // A rib or a spine down its back stands in front of the body itself.
    const hit = ray.intersectObjects(backs, false)[0]; if (!hit?.face) continue;
    dot.position.copy(hit.point).applyMatrix4(inverse); dot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hit.face.normal.clone().transformDirection(hit.object.matrixWorld).transformDirection(inverse));
    for (const [k, size] of [[0, drum ? DRUM.size : half * .34], [1, drum ? DRUM.size * .8 : half * .27]] as const) { dot.updateMatrix(); parts[k].push(new THREE.CircleGeometry(size, 16).translate(0, 0, .0004 + k * .0003).applyMatrix4(dot.matrix)); }
  }
  const merge = (list: THREE.BufferGeometry[]) => {
    const all = new THREE.BufferGeometry(), index: number[] = [], points: number[] = [], normals: number[] = [];
    for (const g of list) { const start = points.length / 3; points.push(...g.attributes.position.array); normals.push(...g.attributes.normal.array); index.push(...Array.from(g.index!.array, v => v + start)); g.dispose(); }
    all.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); all.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); all.setIndex(index); return all;
  };
  const count = parts[0].length, each = count ? parts[1][0].index!.count : 0;
  put(group, merge(parts[0]), dark, 0, 0, 0).name = 'magazine-look-holes';
  const showing = merge(parts[1]), lit = put(group, showing, brass, 0, 0, 0), full = put(group, showing.clone(), brass, 0, 0, 0);
  lit.name = 'magazine-look-brass'; full.name = 'magazine-look-full'; full.visible = false;
  let held = -1;
  return {
    /** How many holes show brass, of how many, and whether the mouth is drawn. */
    get state() { return { lit: held, holes: count, open: top.visible }; },
    update(loaded: number, capacity: number, out: boolean) {
      // Of two clamped together, it is the one in the gun.
      const fed = bodies.length < 2 ? shell : bodies.find(inGun) ?? shell;
      if (group.parent !== fed.parent) fed.parent!.add(group);
      top.visible = out; rounds.forEach((round, i) => { round.visible = loaded > i; }); plate.visible = loaded <= 0;
      const now = Math.floor(Math.min(1, Math.max(0, loaded) / Math.max(1, capacity)) * count + 1e-6);
      if (now !== held) { held = now; showing.setDrawRange(0, now * each); }
      const look = root.userData.roundsStyle as RoundsStyle | undefined;
      brass.color.set(look?.cases[0] ?? '#c99a4a'); copper.color.set(look?.tips[0] ?? '#a5603a'); brass.metalness = look ? .1 : .7;
    },
    dispose() { group.removeFromParent(); owned.forEach(o => o.dispose()); },
  };
}
/** How many folds of belt stand in a box's window. */
const FOLDS = 7;
/**
 * A window in the near side of a belt gun's box, with the belt folded up inside it: the folds go from the top as it is fired.
 * The window is ours, like the holes above: the real boxes are shut.
 */
export function fitBoxWindow(root: THREE.Object3D, id: string) {
  const box = root.getObjectByName(`${id}__magazine`); if (!box) return undefined;
  const shown = (node: THREE.Object3D) => { for (let o: THREE.Object3D | null = node; o && o !== box; o = o.parent) if (!o.visible) return false; return true; };
  root.updateWorldMatrix(true, true);
  const inverse = box.matrixWorld.clone().invert(), bounds = new THREE.Box3(), part = new THREE.Box3(), toBox = new THREE.Matrix4();
  box.traverse(node => { if (node instanceof THREE.Mesh && shown(node)) { node.geometry.computeBoundingBox(); bounds.union(part.copy(node.geometry.boundingBox!).applyMatrix4(toBox.multiplyMatrices(inverse, node.matrixWorld))); } });
  const size = bounds.getSize(new THREE.Vector3()), middle = bounds.getCenter(new THREE.Vector3()), wide = size.z * .62, tall = size.y * .56, low = bounds.min.y + size.y * .14;
  const owned: (THREE.BufferGeometry | THREE.Material)[] = [], group = new THREE.Group(); group.name = 'box-window'; group.position.set(bounds.min.x, low, middle.z); box.add(group);
  const material = (name: string, color: string, roughness: number, metalness: number) => { const m = new THREE.MeshStandardMaterial({ name, color, roughness, metalness }); owned.push(m); return m; };
  // Not part of the box when it is fitted to the hand.
  const put = (geometry: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => { const mesh = new THREE.Mesh(geometry, m); owned.push(geometry); mesh.userData.pouchDecoration = true; mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
  const dark = material('Box window', '#08090a', 1, 0), frame = material('Box window frame', '#23272a', .6, .4), brass = material('Cartridge brass', '#c99a4a', .35, .7), copper = material('Cartridge copper', '#a5603a', .4, .6);
  put(new THREE.BoxGeometry(.0012, tall, wide), dark, 0, tall / 2, 0);
  const rim = .0042; for (const end of [0, 1]) { put(new THREE.BoxGeometry(.0052, rim, wide + rim * 2), frame, -.0012, end * tall + (end - .5) * rim, 0); put(new THREE.BoxGeometry(.0052, tall, rim), frame, -.0012, tall / 2, (end - .5) * (wide + rim)); }
  const pitch = tall / FOLDS, radius = pitch * .46, long = wide * .70, tip = wide * .24;
  const shell = new THREE.CylinderGeometry(radius, radius, long, 14).rotateX(Math.PI / 2), point = new THREE.CylinderGeometry(radius * .18, radius * .9, tip, 14).rotateX(-Math.PI / 2); owned.push(shell, point);
  // Pressed nearly flat, so that they lie within the frame.
  const folds = Array.from({ length: FOLDS }, (_, i) => { const fold = new THREE.Group(); fold.name = 'box-window-fold'; fold.scale.x = .0026 / radius; fold.position.set(-.0006, (i + .5) * pitch, 0); group.add(fold); put(shell, brass, 0, 0, (wide - long) / 2 - .001, fold); put(point, copper, 0, 0, (wide - long) / 2 - .001 - long / 2 - tip / 2, fold); return fold; });
  let held = -1;
  return {
    /** The underside of the box, in its own frame: a hand goes under it, however deep this version's is. */
    foot: bounds.min.y,
    get state() { return { lit: held, holes: FOLDS, open: false }; },
    update(loaded: number, capacity: number) {
      const now = loaded <= 0 ? 0 : Math.max(1, Math.round(Math.min(1, loaded / Math.max(1, capacity)) * FOLDS));
      if (now !== held) { held = now; folds.forEach((fold, i) => { fold.visible = i < now; }); }
      const look = root.userData.roundsStyle as RoundsStyle | undefined;
      brass.color.set(look?.cases[0] ?? '#c99a4a'); copper.color.set(look?.tips[0] ?? '#a5603a'); brass.metalness = look ? .1 : .7;
    },
    dispose() { group.removeFromParent(); owned.forEach(o => o.dispose()); },
  };
}
/** A copy of a magazine that is a full one: every hole shows brass. */
export function fillMagazineLook(copy: THREE.Object3D) {
  const lit = copy.getObjectByName('magazine-look-brass'), full = copy.getObjectByName('magazine-look-full');
  if (lit && full) { lit.visible = false; full.visible = true; }
}
