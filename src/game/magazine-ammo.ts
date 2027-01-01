import * as THREE from 'three';
import type { RoundsStyle } from './fps-effect-styles';
import { fillMagazineLook } from './magazine-look';

interface Stack {
  group: THREE.Group;
  cases: THREE.InstancedMesh;
  tips: THREE.InstancedMesh;
  follower: THREE.Mesh;
  top: number; travel: number; z: number; curve: number; spread: number;
  rounds: number; capacity: number; look?: RoundsStyle;
}
const stacks = new WeakMap<THREE.Object3D, Stack[]>();
/** Witness holes down the back of a magazine that stands out of the grip: brass shows while a round sits behind one. */
interface Witness { group: THREE.Group; brass: THREE.InstancedMesh; holes: number[]; fitted: number; lit: number }
const witnesses = new WeakMap<THREE.Object3D, Witness>();
/** Where the top round sits in the P30's magazine, in the magazine's own frame. */
const PISTOL_FEED_TOP = .104;
const MAX_ROUNDS = 200;

/** Two instanced draws for all cartridges, plus one follower. No per-round physics. */
/** `look` is a skin's own colours for the rounds (fps-effect-styles). */
export function fitMagazineAmmo(root: THREE.Object3D, id: string, capacity?: number, look?: RoundsStyle) {
  root.userData.roundsStyle = look;
  if (id === 'p30-inspired') return fitWitnessHoles(root, id, capacity);
  if (!['sar21-inspired', 'xm8-inspired', 'g36-inspired'].includes(id)) return () => {};
  const magazine = root.getObjectByName(`${id}__magazine`);
  if (!magazine) return () => {};
  const owned: Stack[] = [], hidden: [THREE.Object3D, boolean][] = [];
  const replaced: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
  const resources: (THREE.BufferGeometry | THREE.Material | THREE.InstancedMesh)[] = [];
  const brass = new THREE.MeshStandardMaterial({ name: 'Cartridge brass', color: '#c5a25b', roughness: .4, metalness: .65 });
  const copper = new THREE.MeshStandardMaterial({ name: 'Cartridge copper', color: '#a86e47', roughness: .45, metalness: .6 });
  // Painted rounds take their colours one by one, over plain enamel.
  if (look) for (const material of [brass, copper]) { material.color.set('#ffffff'); material.metalness = .1; material.roughness = .35; }
  const polymer = new THREE.MeshStandardMaterial({ name: 'Magazine follower', color: '#7e8758', roughness: .75 });
  const caseGeometry = new THREE.CylinderGeometry(.0035, .0038, .032, 8);
  const tipGeometry = new THREE.CylinderGeometry(.0008, .0035, .012, 8);
  caseGeometry.rotateX(Math.PI / 2); tipGeometry.rotateX(-Math.PI / 2);
  const followerGeometry = new THREE.BoxGeometry(.019, .005, .046);
  resources.push(brass, copper, polymer, caseGeometry, tipGeometry, followerGeometry);
  function add(parent: THREE.Object3D, top: number, travel: number, z: number, curve: number, spread: number, capacity: number) {
    const group = new THREE.Group(); group.name = 'magazine-ammunition'; parent.add(group);
    const cases = new THREE.InstancedMesh(caseGeometry, brass, MAX_ROUNDS);
    const tips = new THREE.InstancedMesh(tipGeometry, copper, MAX_ROUNDS);
    cases.name = 'magazine-cartridges'; tips.name = 'magazine-cartridge-tips';
    // The matrices change only on shots/reloads. Bounds follow the magazine's
    // parent; disabling per-instance bounds also avoids stale full/empty bounds.
    for (const mesh of [cases, tips]) { mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); resources.push(mesh); }
    const follower = new THREE.Mesh(followerGeometry, polymer); follower.name = 'magazine-follower';
    group.add(cases, tips, follower);
    owned.push({ group, cases, tips, follower, top, travel, z, curve, spread, rounds: -1, capacity, look });
  }
  function smoke(mesh: THREE.Mesh, match: (material: THREE.Material) => boolean) {
    const original = mesh.material;
    const materials = (Array.isArray(original) ? original : [original]).map(source => {
      if (!match(source)) return source;
      const material = new THREE.MeshStandardMaterial({ name: 'Translucent magazine polymer', color: '#7a6947',
        roughness: .38, metalness: .02, transparent: true, opacity: .38, depthWrite: false,
        side: THREE.DoubleSide, forceSinglePass: true });
      resources.push(material); return material;
    });
    replaced.push([mesh, original]); mesh.material = Array.isArray(original) ? materials : materials[0];
  }
  if (id === 'sar21-inspired') {
    // The shipped GLB has offset vertices and three material groups. Change
    // only the shell; the raised ribs and rubber floorplate remain solid.
    magazine.traverse(node => {
      if (node instanceof THREE.Mesh && (Array.isArray(node.material) ? node.material : [node.material]).some(material => /parkerized/i.test(material.name)))
        smoke(node, material => /parkerized/i.test(material.name));
    });
    add(magazine, .146, .110, .187, -.028, .005, 30);
  } else {
    const bodies: THREE.Mesh[] = [];
    magazine.traverse(node => { if (node instanceof THREE.Mesh && node.name === `${id}__magazine-body`) bodies.push(node); });
    for (const body of bodies) {
      const parent = body.parent!;
      body.geometry.computeBoundingBox();
      const depth = -body.geometry.boundingBox!.min.y;
      smoke(body, () => true);
      for (const node of parent.children) if (node.name === `${id}__magazine-rounds` || node.name === `${id}__magazine-top-round`) {
        hidden.push([node, node.visible]); node.visible = false;
      }
      // A magazine drawn to its own curve says where its rounds lie; the others share one.
      const own = body.userData.rounds as { z: number; curve: number; travel: number; capacity: number } | undefined;
      add(parent, body.geometry.boundingBox!.max.y - .004, own?.travel ?? depth - .023, own?.z ?? -.007, own?.curve ?? -depth * .14, .0045, own?.capacity ?? (depth < .15 ? 20 : 30));
    }
  }
  stacks.set(root, owned);
  for (const stack of owned) updateStack(stack, capacity ?? stack.capacity, capacity ?? stack.capacity);
  return () => {
    if (stacks.get(root) === owned) stacks.delete(root);
    owned.forEach(stack => stack.group.removeFromParent());
    hidden.forEach(([node, visible]) => node.visible = visible);
    replaced.forEach(([mesh, material]) => mesh.material = material);
    resources.forEach(resource => resource.dispose());
  };
}

/**
 * A pistol magazine is steel and hidden up the grip, so its rounds only show
 * where an extended one hangs below the frame. Each hole is numbered by depth:
 * the stack hangs from the feed lips, so the lowest holes go dark first and
 * every shot empties one until the follower has risen into the grip.
 */
function fitWitnessHoles(root: THREE.Object3D, id: string, capacity?: number) {
  const extension = root.getObjectByName(`${id}__magazine`)?.getObjectByName('magazine-extension');
  if (!(extension instanceof THREE.Mesh)) return () => {};
  extension.geometry.computeBoundingBox();
  const box = extension.geometry.boundingBox!, top = extension.position.y + box.max.y, bottom = extension.position.y + box.min.y;
  const length = PISTOL_FEED_TOP - bottom - .004;
  // Without a count to go by, the rounds are as deep as the standard fifteen are in the standard body.
  const fitted = Math.max(1, Math.floor(capacity ?? 15 * length / (PISTOL_FEED_TOP - top)));
  const pitch = length / fitted, step = Math.ceil(.0055 / pitch);
  const holes: number[] = [], heights: number[] = [];
  for (let round = fitted; round > 0; round -= step) {
    const y = PISTOL_FEED_TOP - (round - .5) * pitch;
    if (y > top - .004) break;
    if (y > bottom + .005) { holes.unshift(round); heights.unshift(y); }
  }
  if (!holes.length) return () => {};
  const group = new THREE.Group(); group.name = 'magazine-witness-holes';
  group.position.set(extension.position.x, 0, extension.position.z + box.max.z); extension.parent!.add(group);
  const lift = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const shadow = new THREE.MeshStandardMaterial({ name: 'Witness hole', color: '#050607', roughness: .9, ...lift });
  const brass = new THREE.MeshStandardMaterial({ name: 'Cartridge brass', color: '#c5a25b', roughness: .4, metalness: .65, ...lift, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const holeGeometry = new THREE.CircleGeometry(.0027, 14), caseGeometry = new THREE.CircleGeometry(.0021, 12);
  const dark = new THREE.InstancedMesh(holeGeometry, shadow, holes.length), cases = new THREE.InstancedMesh(caseGeometry, brass, holes.length);
  dark.name = 'magazine-witness-shadows'; cases.name = 'magazine-witness-rounds';
  // The staggered columns of a double stack: odd rounds one side, even the other.
  holes.forEach((round, i) => {
    transform.position.set((round % 2 ? 1 : -1) * .0055, heights[i], .0003); transform.updateMatrix(); dark.setMatrixAt(i, transform.matrix);
    transform.position.z = .0006; transform.updateMatrix(); cases.setMatrixAt(i, transform.matrix);
  });
  transform.position.set(0, 0, 0);
  for (const mesh of [dark, cases]) mesh.frustumCulled = false;
  group.add(dark, cases);
  const witness: Witness = { group, brass: cases, holes, fitted, lit: holes.length };
  witnesses.set(root, witness);
  return () => {
    if (witnesses.get(root) === witness) witnesses.delete(root);
    group.removeFromParent();
    for (const resource of [shadow, brass, holeGeometry, caseGeometry, dark, cases]) resource.dispose();
  };
}

const transform = new THREE.Object3D(), tint = new THREE.Color();
function updateStack(stack: Stack, rounds: number, capacity: number) {
  capacity = Math.max(1, Math.min(MAX_ROUNDS, Math.floor(capacity)));
  rounds = Math.max(0, Math.min(capacity, Math.floor(rounds)));
  if (stack.rounds === rounds && stack.capacity === capacity) return;
  stack.rounds = rounds; stack.capacity = capacity;
  const pitch = stack.travel / Math.ceil(capacity / 2);
  // Counted from the bottom, so a round keeps its colour as those above it are fired.
  if (stack.look) for (const [mesh, colours] of [[stack.cases, stack.look.cases], [stack.tips, stack.look.tips]] as const) { for (let i = 0; i < rounds; i++) mesh.setColorAt(i, tint.set(colours[(rounds - i) % colours.length])); if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  for (let i = 0; i < rounds; i++) {
    // Staggered columns feed alternately. The top stays at the feed lips as
    // the bottom rises, rather than leaving a gap above the remaining rounds.
    const along = i / 2 * pitch;
    transform.position.set((i % 2 ? 1 : -1) * stack.spread, stack.top - along, stack.z + stack.curve * along / stack.travel);
    transform.updateMatrix(); stack.cases.setMatrixAt(i, transform.matrix);
    transform.position.z -= .022; transform.updateMatrix(); stack.tips.setMatrixAt(i, transform.matrix);
  }
  stack.cases.count = stack.tips.count = rounds;
  stack.cases.instanceMatrix.needsUpdate = stack.tips.instanceMatrix.needsUpdate = true;
  const depth = rounds / 2 * pitch;
  stack.follower.position.set(0, stack.top - depth - .006, stack.z + stack.curve * depth / stack.travel - .005);
}

/** Counts magazine rounds only; the engine subtracts the chambered round. */
export function updateMagazineAmmo(root: THREE.Object3D, rounds: number, capacity: number) {
  for (const stack of stacks.get(root) ?? []) updateStack(stack, rounds, capacity);
  const witness = witnesses.get(root);
  if (witness) {
    // Holes are listed from the top down, so the lit ones are always the first few.
    const held = Math.max(0, rounds) * witness.fitted / Math.max(1, capacity);
    witness.lit = witness.brass.count = witness.holes.filter(round => held >= round).length;
  }
}

/** A full copy of a gun's `magazine`, for the hand to carry: it shares the shapes and paint, but not the rounds, which it owns. */
export function copyLoadedMagazine(root: THREE.Object3D, magazine: THREE.Object3D) {
  const loaded = stacks.get(root) ?? [], before = loaded.map(stack => stack.rounds), witness = witnesses.get(root), lit = witness?.brass.count;
  for (const stack of loaded) updateStack(stack, stack.capacity, stack.capacity);
  if (witness) witness.brass.count = witness.holes.length;
  const copy = magazine.clone(true); copy.visible = true; fillMagazineLook(copy);
  loaded.forEach((stack, i) => updateStack(stack, before[i], stack.capacity));
  if (witness) witness.brass.count = lit!;
  return { copy, dispose() { copy.removeFromParent(); copy.traverse(node => { if (node instanceof THREE.InstancedMesh) node.dispose(); }); } };
}

/** The round each witness hole is numbered for, top hole first, and how many show brass. */
export function magazineWitnessState(root: THREE.Object3D) {
  const witness = witnesses.get(root);
  return witness ? { holes: [...witness.holes], lit: witness.lit } : null;
}

export function magazineAmmoState(root: THREE.Object3D) {
  return (stacks.get(root) ?? []).filter(stack => {
    for (let node: THREE.Object3D | null = stack.group; node && node !== root; node = node.parent) if (!node.visible) return false;
    return true;
  }).map(stack => ({ rounds: stack.rounds, capacity: stack.capacity, followerY: stack.follower.position.y }));
}
