import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { EquippedWeapon } from './armory-state';
import { FPS_WEAPONS } from './fps-rules';
import { weaponHardware, type WeaponHardware } from './weapon-hardware';

/**
 * The hardware a variant is built from, as geometry on the platform's own model.
 *
 * There is one GLB per family, so every tier used to reach the preview as the
 * same silhouette in a different accent. `weapon-hardware` says what a variant
 * wears; this bolts it on. The shop preview and the FPS viewmodel both get it,
 * because both dress their weapons through `dressWeapon`.
 *
 * Every fitting lands in a zone the authored mesh leaves empty — the bare barrel
 * ahead of the handguard, past the muzzle, under that barrel, on the magazine
 * node, or off the back of the butt — so nothing has to intersect geometry it
 * cannot see. The numbers are measured off the GLBs; `docs/ARMORY.md` says how.
 */
interface Anchors {
  /** Height of the barrel's axis, which the model points down -Z. */
  axisY: number;
  /** How far a heavier barrel stands out, for a gun slimmer than the first ones these were drawn on. */
  bulk?: number;
  /** The run of bare barrel between handguard and muzzle, and its radius. */
  barrel: { from: number; to: number; radius: number };
  muzzle: number; gas: number;
  /** Just behind the butt, where a recoil pad would sit. */
  rear: { y: number; z: number; width: number; height: number };
  /**
   * A box magazine grows down from `bottom`, by `perRound` for each round over the issued count where that is given. A drum centred
   * at `bottom` grows from its `top`, where it meets the gun, and wears a band on `face`.
   */
  magazine: { name: string; drum: boolean; bottom: number; top?: number; perRound?: number; width: number; depth: number; face: number; band: number; /** A curved magazine's lean where it ends, and its own finish. */ rake?: number; tone?: string };
  /** The gas tube runs unseen under the handguard, and the block is a collar at the foot of the front sight. */
  hiddenGas?: boolean;
}
const ANCHORS: Record<string, Anchors> = {
  'm16-inspired': {
    axisY: .188, bulk: .15, barrel: { from: -.424, to: -.544, radius: .0068 }, muzzle: -.590, gas: -.402,
    rear: { y: .142, z: .396, width: .040, height: .118 },
    magazine: { name: 'm16-inspired__magazine', drum: false, bottom: -.150, perRound: .0048, width: .0228, depth: .058, face: -.022, band: 0, rake: .235, tone: '#5d646a' }, hiddenGas: true,
  },
  'sar21-inspired': {
    axisY: .197, barrel: { from: -.258, to: -.392, radius: .0095 }, muzzle: -.398, gas: -.306,
    rear: { y: .168, z: .413, width: .045, height: .134 },
    magazine: { name: 'sar21-inspired__magazine', drum: false, bottom: .024, width: .031, depth: .071, face: .158, band: 0 },
  },
  'ultimax-inspired': {
    axisY: .198, bulk: .4, barrel: { from: -.30, to: -.50, radius: .0090 }, muzzle: -.5525, gas: -.27,
    rear: { y: .150, z: .4735, width: .041, height: .108 },
    magazine: { name: 'ultimax-inspired__magazine', drum: true, bottom: .113, top: .181, width: .136, depth: .067, face: .065, band: .050 },
  },
  'p30-inspired': {
    axisY: .197, bulk: .15, barrel: { from: -.060, to: -.066, radius: .0076 }, muzzle: -.067, gas: -.02,
    rear: { y: .195, z: .110, width: .028, height: .028 },
    magazine: { name: 'p30-inspired__magazine', drum: false, bottom: .003, width: .0265, depth: .037, face: 0, band: 0, perRound: .0055 },
  },
  'mag-inspired': {
    axisY: .22, bulk: .3, barrel: { from: -.265, to: -.492, radius: .0146 }, muzzle: -.815, gas: -.528,
    rear: { y: .172, z: .428, width: .046, height: .112 },
    magazine: { name: 'mag-inspired__magazine', drum: false, bottom: -.0625, width: .094, depth: .100, face: 0, band: 0, tone: '#454b34' }, hiddenGas: true,
  },
  'cis50-inspired': {
    axisY: .25, bulk: .5, barrel: { from: -.80, to: -1.262, radius: .0205 }, muzzle: -1.365, gas: -.675,
    rear: { y: .222, z: .244, width: .080, height: .058 },
    magazine: { name: 'cis50-inspired__magazine', drum: false, bottom: -.092, width: .150, depth: .150, face: 0, band: 0, tone: '#454b34' }, hiddenGas: true,
  },
};

/** Shared by the shop preview and the viewmodel: one group per weapon, fully reversible. */
export function fitWeaponHardware(root: THREE.Object3D, weapon: EquippedWeapon) {
  const anchors = ANCHORS[weapon.id], hardware = weaponHardware(weapon.equipment.variant);
  if (!anchors || !hardware.length) return () => {};
  const group = new THREE.Group(); group.name = 'equipped-hardware'; root.add(group);
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [];
  const material = (color: string, roughness: number, metalness: number) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); materials.push(m); return m;
  };
  const steel = material('#1e2427', .34, .72), cut = material('#0a0d0f', .62, .35);
  // The same accent the armoury paints the receiver in, so added hardware reads
  // as part of the weapon rather than a bolt-on from somebody else's kit.
  const accent = material(weapon.accent ?? '#8e979c', .30, .82);
  const use = <T extends THREE.BufferGeometry>(geometry: T) => { geometries.push(geometry); return geometry; };
  const restore: (() => void)[] = [];
  const mesh = (geometry: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const object = new THREE.Mesh(geometry, m); object.position.set(x, y, z); parent.add(object);
    // Anything hung off the model's own nodes rather than off the group has to
    // be taken back off by hand, or it would survive the next dressing.
    if (parent !== group && !group.getObjectById(parent.id)) restore.push(() => object.removeFromParent());
    return object;
  };
  /** A cylinder on the barrel's axis. */
  const sleeve = (radius: number, length: number, z: number, m: THREE.Material, segments = 24) => {
    const object = mesh(use(new THREE.CylinderGeometry(radius, radius, length, segments)), m, 0, anchors.axisY, z);
    object.rotation.x = Math.PI / 2; return object;
  };
  const ring = (radius: number, thickness: number, z: number, m: THREE.Material) =>
    mesh(use(new THREE.TorusGeometry(radius, thickness, 8, 24)), m, 0, anchors.axisY, z);
  /** One geometry, `count` copies spaced around the barrel, each rolled outwards. */
  const around = (count: number, radius: number, z: number, geometry: THREE.BufferGeometry, m: THREE.Material) => {
    use(geometry);
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      mesh(geometry, m, Math.sin(angle) * radius, anchors.axisY + Math.cos(angle) * radius, z).rotation.z = -angle;
    }
  };
  // What the barrel ends up measuring, so a gas block clears the sleeve in front
  // of it instead of disappearing inside a heavy profile.
  let outer = anchors.barrel.radius;
  const bulk = anchors.bulk ?? 1, cuts = Math.max(.45, bulk);

  function barrel({ weight, extended, lightened }: WeaponHardware) {
    const zone = anchors.barrel, length = Math.abs(zone.to - zone.from), mid = (zone.from + zone.to) / 2;
    outer = zone.radius + (.004 + weight * (lightened ? .004 : .012)) * bulk;
    sleeve(outer, length, mid, steel);
    if (lightened) {
      // Weight taken out has to show as material missing, not added: cooling ports.
      const port = new THREE.BoxGeometry(.009 * cuts, .006 * cuts, .022);
      for (let i = 0; i < 3; i++) around(4, outer - .001, mid + (i - 1) * length / 4, port, cut);
      ring(outer + .002 * bulk, .004 * cuts, zone.to + .012, accent);
    } else {
      // A heavier profile is thickest at the chamber, and flutes are how a match
      // barrel keeps that weight from costing it stiffness.
      sleeve(outer + .005 * bulk, .036, zone.from - .014, steel);
      if (weight > .45) around(6, outer, mid, new THREE.BoxGeometry(.007 * cuts, .005 * cuts, Math.max(.001, length - .03)), cut);
    }
    // A fitted can or compensator is the muzzle; the barrel stops behind it.
    if (weapon.accessories?.muzzle) return;
    if (extended) {
      const brake = anchors.muzzle - .030;
      sleeve(outer + .007 * bulk, .058, brake, steel);
      const port = new THREE.BoxGeometry(.007 * cuts, .014 * cuts, .010);
      for (let i = 0; i < 3; i++) around(2, outer + .007 * bulk, brake - .017 + i * .017, port, cut);
      ring(outer + .006 * bulk, .005 * cuts, brake - .032, accent);
    } else if (weight > .1) {
      sleeve(outer + .004 * bulk, .024, anchors.muzzle - .008, steel);
      ring(outer + .004 * bulk, .004 * cuts, anchors.muzzle - .021, accent);
    }
  }
  function gas({ weight }: WeaponHardware) {
    const block = mesh(use(new RoundedBoxGeometry(.030, .026, .052, 2, .004)), steel, 0, anchors.axisY + outer + .010, anchors.gas);
    // The regulator faces forward, where a rifleman would reach for it.
    mesh(use(new THREE.CylinderGeometry(.006, .006, .014, 12)), accent, 0, 0, -.030, block).rotation.x = Math.PI / 2;
    const vent = use(new THREE.BoxGeometry(.020, .004, .006));
    for (let i = 0; i <= Math.round(weight * 2); i++) mesh(vent, cut, 0, .013, -.015 + i * .013, block);
    if (anchors.hiddenGas) { block.scale.set(.62, .55, .62); return; }
    // The tube runs back along the top of the barrel towards the receiver.
    mesh(use(new THREE.CylinderGeometry(.004, .004, .09, 10)), steel, 0, anchors.axisY + outer + .026, anchors.gas + .048).rotation.x = Math.PI / 2;
  }
  function magazine({ weight, feed }: WeaponHardware) {
    const node = root.getObjectByName(anchors.magazine.name), spec = anchors.magazine;
    if (!node) return;
    if (feed === 'magazine' && spec.drum) return boxForDrum(node);
    const scale = node.scale.clone();
    restore.push(() => node.scale.copy(scale));
    // A drum has nowhere to grow but its own diameter, and a box magazine grows
    // down. Either way the reload animation only reads position and rotation, so
    // the magazine swap still plays over the change.
    if (spec.drum || weight < 0) {
      const factor = Math.max(.86, Math.min(1.28, 1 + weight * (spec.drum ? .8 : .5)));
      if (spec.drum && spec.top !== undefined) for (const part of node.children) {
        const { x, y, z } = part.scale, height = part.position.y;
        part.scale.set(x * factor, y * factor, z); part.position.y = height + spec.top * (1 - factor);
        restore.push(() => { part.scale.set(x, y, z); part.position.y = height; });
      } else if (spec.drum) node.scale.multiplyScalar(factor); else node.scale.setY(factor);
    }
    if (weight <= 0) return;
    if (spec.drum) {
      const factor = Math.min(1.28, 1 + weight * .8), top = spec.top;
      mesh(use(new THREE.TorusGeometry(top === undefined ? spec.band : spec.band * factor, top === undefined ? .006 : .0022, 8, 40)), accent, 0,
        top === undefined ? spec.bottom : top - (top - spec.bottom) * factor, spec.face, node);
    }
    else {
      const extra = weapon.capacity - (FPS_WEAPONS.find(base => base.id === weapon.id)?.capacity ?? weapon.capacity);
      const height = spec.perRound && extra > 0 ? extra * spec.perRound + .008 : weight * .09 + .012;
      if (spec.rake !== undefined) {
        const end = new THREE.Group(); end.position.set(0, spec.bottom, spec.face); end.rotation.x = spec.rake; node.add(end); restore.push(() => end.removeFromParent());
        mesh(use(new RoundedBoxGeometry(spec.width, height, spec.depth, 2, .003)), spec.tone ? material(spec.tone, .5, .45) : steel, 0, -height / 2, 0, end).name = 'magazine-extension';
        mesh(use(new THREE.BoxGeometry(spec.width + .003, .006, spec.depth + .003)), accent, 0, -height, 0, end); return;
      }
      // Named for the witness holes magazine-ammo.ts cuts in its back.
      mesh(use(new RoundedBoxGeometry(spec.width, height, spec.depth, 2, .004)), spec.tone ? material(spec.tone, .84, .1) : steel, 0, spec.bottom - height / 2, spec.face, node).name = 'magazine-extension';
      mesh(use(new THREE.BoxGeometry(spec.width + .003, .006, spec.depth + .003)), accent, 0, spec.bottom - height, spec.face, node);
    }
  }
  /**
   * A rifle magazine in the drum's place. The drum's own meshes are hidden and
   * the box hangs off the same node, so the reload still swaps it; the box
   * rises into the well the drum's neck sits in.
   */
  function boxForDrum(node: THREE.Object3D) {
    const shown = node.children.filter(child => child.visible);
    shown.forEach(child => { child.visible = false; });
    restore.push(() => shown.forEach(child => { child.visible = true; }));
    const box = new THREE.Group(); box.rotation.x = -.10; box.position.set(0, .188, .034); node.add(box);
    restore.push(() => box.removeFromParent());
    mesh(use(new RoundedBoxGeometry(.0255, .19, .062, 2, .004)), cut, 0, -.095, 0, box).name = `${weapon.id}__magazine-body`;
    for (const side of [-1, 1]) mesh(use(new THREE.BoxGeometry(.002, .13, .045)), steel, side * .0125, -.105, 0, box);
    mesh(use(new RoundedBoxGeometry(.029, .010, .067, 2, .003)), accent, 0, -.194, -.001, box);
  }
  function freefloat() {
    // The nut, and daylight behind it: the handguard carries no load on the barrel.
    ring(outer + .011, .008, anchors.barrel.from - .006, steel);
    ring(outer + .009, .004, anchors.barrel.from - .020, accent);
  }
  function bipod() {
    if (weapon.bipod === 'none' || root.getObjectByName(`${weapon.id}__bipod`)) return;
    mesh(use(new RoundedBoxGeometry(.028, .024, .046, 2, .004)), steel, 0, anchors.axisY - outer - .014, anchors.barrel.from - .026);
    const leg = use(new THREE.CylinderGeometry(.005, .004, .115, 10)), foot = use(new THREE.CylinderGeometry(.009, .009, .006, 12));
    for (const side of [-1, 1]) {
      // Stowed forward along the barrel: the only run of clear air the authored
      // mesh leaves under the weapon.
      const stowed = new THREE.Group();
      stowed.position.set(side * .013, anchors.axisY - outer - .028, anchors.barrel.from - .086);
      stowed.rotation.set(Math.PI / 2 - .12, 0, side * .10); group.add(stowed);
      mesh(leg, steel, 0, 0, 0, stowed);
      mesh(foot, cut, 0, -.058, 0, stowed);
    }
  }
  function buffer({ weight }: WeaponHardware) {
    const { y, z, width, height } = anchors.rear;
    mesh(use(new RoundedBoxGeometry(width, height, .024 + weight * .010, 2, .006)), cut, 0, y, z);
    mesh(use(new THREE.BoxGeometry(width + .002, .008, .007)), accent, 0, y + height / 2 - .014, z);
  }

  // Accessories are built by `weapon-accessory-models`, which also leaves the
  // emitters and the muzzle exit the engine reads.
  const accessory = () => {};
  const build: Record<WeaponHardware['kind'], (entry: WeaponHardware) => void> = {
    barrel, gas, magazine, freefloat, bipod, buffer,
    suppressor: accessory, compensator: accessory, laser: accessory, light: accessory, 'laser-light': accessory, brace: accessory, sling: accessory, livery: accessory,
  };
  // Barrel first, so the fittings that sit on it know how thick it ended up.
  for (const entry of [...hardware].sort((a, b) => (a.kind === 'barrel' ? -1 : 0) - (b.kind === 'barrel' ? -1 : 0))) build[entry.kind](entry);
  return () => {
    restore.forEach(undo => undo());
    group.removeFromParent();
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(m => m.dispose());
  };
}
