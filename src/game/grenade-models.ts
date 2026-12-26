import * as THREE from 'three';
import { GRENADE_CATALOG } from './grenade-catalog';
import { HAND_PINCH, heldGrenadeMotion, releasedGrenadeMotion, type GrenadeHold, type GrenadeMotion, type GrenadeRelease } from './fps-grenade-motion';
import type { Point, Pose } from './fps-healing';
import { FESTIVE_THROWABLES, type Dressed, type ThrowableSet } from './festive-throwables';
import { DRESSED_GRENADES } from './grenade-system';
import { createViewmodelHand } from './fps-viewmodel-hand';
/** Festival bodies already built. The slowest takes 14 ms, and one is wanted at every throw; a copy takes a fraction of that. Copies, so that no renderer's
 * buffers outlive it here. */
const bodies = new Map<string, { geometry: THREE.BufferGeometry; top: number }>();
function festiveBody(set: ThrowableSet, id: Dressed) {
  const key = `${set}/${id}`, known = bodies.get(key); if (known) return known;
  const { top: given, build } = FESTIVE_THROWABLES[set][id], geometry = build(), p = geometry.getAttribute('position');
  let top = given ?? 0; if (!top) for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < .02) top = Math.max(top, p.getY(i));
  const made = { geometry, top }; bodies.set(key, made); return made;
}
/** Hand-sized physical props. No insignia or national event imagery. */
export function buildGrenadeModel(id: string, set?: ThrowableSet) {
  if (!GRENADE_CATALOG.some(i => i.id === id) && id !== 'grenade-oicw') return null;
  const root = new THREE.Group(); root.name = id; root.userData.fpsEffect = true;
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [];
  const mat = (color: string, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .65, metalness }); materials.push(m); return m; };
  const olive = mat('#526044'), steel = mat('#77807b', .65), red = mat('#b34226'), gold = mat('#d7ac58'), paper = mat('#eee3c5');
  const mesh = (geo: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => { geometries.push(geo); const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); root.add(m); return m; };
  const box = (x: number, y: number, z: number, m: THREE.Material, px = 0, py = 0, pz = 0) => mesh(new THREE.BoxGeometry(x, y, z), m, px, py, pz);
  const ball = (r: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.SphereGeometry(r, 16, 12), m, x, y, z);
  const cylinder = (r: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.CylinderGeometry(r, r, h, 16), m, x, y, z);
  const ring = (r: number, m: THREE.Material, x = 0, y = 0, z = 0) => mesh(new THREE.TorusGeometry(r, .003, 5, 18), m, x, y, z);
  const pin = (lift = 0) => { box(.025, .025, .028, steel, 0, .065 + lift); const spoon = box(.013, .09, .008, steel, .035, .025 + lift); spoon.rotation.z = -.2; spoon.name = 'grenade-spoon'; ring(.015, steel, -.022, .07 + lift).name = 'grenade-pin'; };
  const worn = set && FESTIVE_THROWABLES[set][id as Dressed];
  if (worn) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .05, side: THREE.DoubleSide }); materials.push(m);
    const { geometry, top } = festiveBody(set, id as Dressed), body = mesh(geometry.clone(), m); body.name = 'festive-body'; body.rotation.y = worn.turn ?? -Math.PI / 2;
    pin(top - .054);
  } else if (id === 'grenade-oicw') {
    cylinder(.018, .065, gold); cylinder(.019, .008, steel, 0, -.031);
    const tip = mesh(new THREE.ConeGeometry(.018, .03, 12), olive, 0, .047);
    tip.rotation.z = 0;
  } else if (id === 'grenade-durian') {
    const husk = mat('#6c793c'); ball(.13, husk).scale.y = 1.15;
    for (let row = 0; row < 8; row++) for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + row * .2, b = (row + 1) / 9 * Math.PI, n = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a));
      const thorn = mesh(new THREE.ConeGeometry(.017, .035, 5), husk, n.x * .13, n.y * .15, n.z * .13); thorn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    }
    for (let i = 0; i < 6; i++) { const net = ring(.144, paper); net.rotation.y = i / 6 * Math.PI; net.scale.y = 1.1; }
    cylinder(.009, .055, olive, 0, .18); ring(.04, paper, 0, .21).name = 'grenade-pin';
  } else if (id === 'grenade-oranges') {
    const orange = mat('#ec8a22');
    for (const x of [-.047, .047]) { ball(.05, orange, x); cylinder(.007, .007, olive, x, .051); box(.021, .025, .002, red, x, 0, .049); }
  } else if (id === 'grenade-chope') {
    box(.105, .025, .065, mat('#4b9999')); box(.08, .002, .045, paper, 0, .014); box(.04, .004, .02, paper, 0, .018);
  } else if (id === 'grenade-firecrackers') {
    box(.16, .006, .008, gold);
    for (let i = 0; i < 8; i++) { const c = cylinder(.008, .044, red, (i - 3.5) * .02, 0, i % 2 ? .02 : -.02); c.rotation.x = Math.PI / 2; ring(.008, gold, (i - 3.5) * .02, 0, i % 2 ? .041 : -.041); }
  } else if (id === 'grenade-finale') {
    box(.2, .018, .17, olive, 0, -.08);
    for (const x of [-.075, .075]) box(.018, .16, .018, olive, x);
    cylinder(.065, .18, mat('#373746')); cylinder(.066, .018, gold, 0, .08); box(.05, .04, .003, gold, 0, 0, .065);
  } else if (id === 'grenade-whistle') {
    cylinder(.023, .1, olive); box(.035, .024, .045, steel, .025, .045); cylinder(.017, .03, steel, .008, .055).rotation.z = Math.PI / 2; pin();
  } else if (id === 'grenade-sambal') {
    cylinder(.055, .075, mat('#a65a38')); cylinder(.057, .005, steel, 0, .04); cylinder(.05, .018, steel, 0, -.047); box(.06, .035, .002, paper, 0, 0, .055); const tab = ring(.018, steel, 0, .045); tab.rotation.x = Math.PI / 2; tab.name = 'grenade-pin';
  } else if (['grenade-smoke', 'grenade-red-smoke', 'grenade-fogging', 'grenade-stun'].includes(id)) {
    cylinder(.035, .13, id === 'grenade-stun' ? steel : olive); cylinder(.036, .018, id === 'grenade-red-smoke' ? red : paper, 0, .025);
    if (id === 'grenade-stun') for (let i = 0; i < 4; i++) { cylinder(.036, .006, olive, 0, -.045 + i * .025); }
    pin();
  } else {
    const body = ball(id === 'grenade-chilli' ? .035 : .045, olive); body.scale.y = 1.2;
    for (let i = 0; i < 4; i++) { const line = ring(.044, steel, 0, -.03 + i * .02); line.rotation.x = Math.PI / 2; line.scale.setScalar(.8); }
    pin();
  }
  return { root, dispose() { geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); } };
}
/** The three grenades of a set side by side, facing the viewer: the shop's picture of a grenade skin. */
export function buildGrenadeSet(set?: ThrowableSet) {
  const root = new THREE.Group(), models = DRESSED_GRENADES.map(id => buildGrenadeModel(id, set)!);
  models.forEach((m, i) => { m.root.position.x = (i - 1) * .16; m.root.rotation.y = set ? Math.PI / 2 - .5 : -.5; root.add(m.root); });
  return { root, dispose() { models.forEach(m => m.dispose()); } };
}
/** What the hands are doing: holding an item (`hold`) or just done with it (`release`). */
export type GrenadeView = { id: string; hold: Omit<GrenadeHold, 'ring'> } | { id: string; release: GrenadeRelease };
export function createGrenadeViewmodel(parent: THREE.Object3D, set?: ThrowableSet) {
  const root = new THREE.Group(); root.name = 'grenade-hands'; parent.add(root); root.visible = false;
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [];
  const material = (color: string, roughness = .8, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); materials.push(m); return m; };
  const mesh = (into: THREE.Object3D, geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { geometries.push(geometry); const object = new THREE.Mesh(geometry, m); object.position.set(x, y, z); into.add(object); return object; };
  const kit = { glove: material('#474b39'), pad: material('#202722'), sleeve: material('#626a50'), mesh };
  const right = createViewmodelHand(false, kit), left = createViewmodelHand(true, kit); root.add(right.group, left.group);
  type Held = NonNullable<ReturnType<typeof buildGrenadeModel>> & { ring: THREE.Object3D | null; spoon: THREE.Object3D | null; ringAt: Point | null; width: number; closed: number; pulled: THREE.Group };
  // The pin once it's out, on the left finger and thumb; the lever once it's off.
  const steel = material('#8b9490', .4, .7), pulled = new THREE.Group(); pulled.position.set(HAND_PINCH.x, HAND_PINCH.y, HAND_PINCH.z); left.group.add(pulled);
  pulled.name = 'pulled-grenade-pin';
  const lever = new THREE.CylinderGeometry(.0018, .0018, .038, 6); geometries.push(lever);
  // Each item sits against the palm, however big it is, and the fingers close as far as it lets them.
  const hold = (id: string): Held => {
    const model = buildGrenadeModel(id, set)!, size = new THREE.Box3().setFromObject(model.root).getSize(new THREE.Vector3()), reach = size.z / 2;
    model.root.position.set(0, .03, -.026 - reach); right.group.add(model.root);
    const parts = { ring: model.root.getObjectByName('grenade-pin') ?? null, spoon: model.root.getObjectByName('grenade-spoon') ?? null };
    const ring: Point | null = parts.ring && { x: parts.ring.position.x, y: parts.ring.position.y + .03, z: parts.ring.position.z - .026 - reach };
    const out = new THREE.Group(); out.name = `pulled-${id}`; pulled.add(out);
    if (parts.ring) { const copy = parts.ring.clone(); copy.position.set(.012, .006, 0); out.add(copy); }
    if (parts.spoon) { const off = new THREE.Mesh(lever, steel); off.position.set(.031, -.012, 0); off.rotation.z = .9; out.add(off); }
    return { ...model, ...parts, ringAt: ring, width: size.x, closed: Math.max(.2, Math.min(.85, .92 - reach * 9)), pulled: out };
  };
  const models = GRENADE_CATALOG.map(i => hold(i.id));
  let framingDepth = 0;
  const spoon = mesh(root, new THREE.BoxGeometry(.015, .09, .006), steel);
  const place = (object: THREE.Object3D, p: Pose) => { object.position.set(p.x, p.y, p.z); object.rotation.set(p.rx, p.ry, p.rz); };
  return {
    root, get framingDepth() { return framingDepth; },
    /** Dresses the frag, smoke and stun as another festival's, or as issued. Safe to call every frame: nothing happens unless it changes. */
    wear(next?: ThrowableSet) {
      if (next === set) return; set = next;
      models.forEach((old, i) => { const id = old.root.name; if (!DRESSED_GRENADES.includes(id)) return; old.root.removeFromParent(); old.pulled.removeFromParent(); old.dispose(); models[i] = hold(id); models[i].root.visible = false; });
    },
    /** Which of the parts that make a sound this item actually has. */
    parts(id: string) { const model = models.find(m => m.root.name === id); return { pin: !!model?.ring, spoon: !!model?.spoon }; },
    /** Poses the hands for this frame, or hides them with null; the motion tells the engine where the weapon and view should be. */
    update(view: GrenadeView | null, aspect = 1): GrenadeMotion | null {
      root.visible = !!view;
      if (!view) { framingDepth = 0; root.position.z = 0; return null; }
      const model = models.find(m => m.root.name === view.id);
      if (!model) { root.visible = false; return null; }
      framingDepth = -.95 * (1 - Math.min(1, Math.max(.3, aspect) / .8)) - Math.max(0, model.width - .16) * .45;
      root.position.z = framingDepth;
      const raw = 'hold' in view ? heldGrenadeMotion({ ...view.hold, ring: model.ringAt }) : releasedGrenadeMotion(view.release);
      const motion = { ...raw, pinOut: raw.pinOut && !!model.ring, leftPinch: model.ring ? raw.leftPinch : 0, spoon: model.spoon ? raw.spoon : null };
      models.forEach(m => m.root.visible = m === model && motion.itemVisible);
      place(right.group, motion.right); place(left.group, motion.left);
      right.setGrip((model?.closed ?? .6) * motion.grip); left.setGrip(motion.leftGrip, model.ring ? motion.leftPinch : 0);
      if (model?.ring) model.ring.visible = !motion.pinOut;
      const hasPin = !!model?.ring;
      pulled.visible = motion.pinOut && hasPin;
      models.forEach(m => { m.pulled.visible = m === model; });
      left.group.visible = 'hold' in view ? true : view.release.thrown;
      spoon.visible = !!motion.spoon && !!model?.spoon;
      if (motion.spoon) place(spoon, motion.spoon);
      return motion;
    },
    dispose() { root.removeFromParent(); models.forEach(m => m.dispose()); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); },
  };
}
