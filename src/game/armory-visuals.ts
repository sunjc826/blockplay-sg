import { fitEditionFinish } from './edition-finish';
import { createMaidModel, createTenPack } from './carrier-models';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { itemById, tierRank, type ShopItem } from './armory-catalog';
import type { EquippedWeapon } from './armory-state';
import { fitWeaponOptic } from './weapon-optics';
import { fitWeaponHardware } from './weapon-fittings';
import { fitWeaponAccessories } from './weapon-accessory-models';
import { buildWeaponBipod } from './weapon-bipod';
import { applyEnemyWeaponConfig } from './enemy-weapon-models';
import { fitMagazineAmmo } from './magazine-ammo';
import { effectStyleForWeapon } from './fps-effect-styles';
import { applyWeaponSurface } from './weapon-surface';
import { applyMP5Edition, paintMP5 } from './mp5-model';
import { festiveTexture, FESTIVE_PATTERNS, printedGeometry } from './festive-patterns';

/** Each preview owns its materials. Restore originals before disposing the source GLB. */
export function dressWeapon(root: THREE.Object3D, weapon: EquippedWeapon) {
  root.userData.wetSurface = true;
  const config = itemById(weapon.equipment.variant)?.config, removeEdition = applyMP5Edition(root, config);
  const skin = itemById(weapon.equipment.skin), originals: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
  const materials: THREE.Material[] = [], copies = new Map<THREE.Material, THREE.Material>();
  let texture: THREE.CanvasTexture | undefined;
  const print = skin?.pattern && FESTIVE_PATTERNS[skin.pattern], printed: [THREE.Mesh, THREE.BufferGeometry][] = [];
  if (skin?.palette && skin.pattern) texture = festiveTexture(skin.pattern, skin.palette);
  else if (skin?.palette) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = skin.palette[0]; ctx.fillRect(0, 0, 256, 256);
    let seed = 9021;
    for (let i = 0; i < 220; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      ctx.fillStyle = skin.palette[(seed >>> 16) % skin.palette.length];
      ctx.fillRect((seed % 32) * 8, ((seed >>> 8) % 32) * 8, (1 + (seed >>> 20) % 4) * 8, (1 + (seed >>> 24) % 3) * 8);
    }
    texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.magFilter = THREE.NearestFilter;
  }
  const toModel = new THREE.Matrix4(); if (print) root.updateMatrixWorld(true);
  const fromWorld = root.matrixWorld.clone().invert();
  root.traverse(object => {
    // Not the hands holding it: they are nobody's to dress, and a copy of their sleeve comes without its camouflage.
    if (!(object instanceof THREE.Mesh) || object.userData.sharedAsset) return;
    originals.push([object, object.material]);
    const dressed = (Array.isArray(object.material) ? object.material : [object.material]).map(source => {
      // One dressed copy per authored material, so parts that shared a material still do.
      const shared = copies.get(source); if (shared) return shared;
      const m = source.clone() as THREE.MeshStandardMaterial; materials.push(m); copies.set(source, m); paintMP5(root, m, config);
      if (/olive|polymer/i.test(source.name) && texture) { m.map = texture; m.color.set('#ffffff'); m.roughness = print?.roughness ?? (skin?.id === 'skin-gold' ? .32 : .72); m.metalness = print?.metalness ?? (skin?.id === 'skin-gold' ? .65 : .08); }
      if (!texture && weapon.equipment.variant === 'xm8-standard-bearer' && /polymer/i.test(source.name)) m.color.set('#b8bcb6');
      if (/machined|raised/i.test(source.name) && weapon.accent) { m.color.set(weapon.accent); m.metalness = .55; }
      return m;
    });
    object.material = Array.isArray(object.material) ? dressed : dressed[0];
    if (print && dressed.some(m => 'map' in m && m.map === texture)) { printed.push([object, object.geometry]); object.geometry = printedGeometry(object.geometry, toModel.multiplyMatrices(fromWorld, object.matrixWorld), print.tile); }
  });
  const accessories = new THREE.Group(); root.add(accessories);
  const addBand = (x: number, y: number, z: number, color: string) => {
    const part = new THREE.Mesh(new THREE.BoxGeometry(.038, .012, .05), new THREE.MeshStandardMaterial({ color, metalness: .55, roughness: .45 }));
    part.position.set(x, y, z); accessories.add(part);
  };
  // Replace the platform default with this variant's fixed support package.
  const originalBipod = root.getObjectByName(`${weapon.id}__bipod`);
  const bipodParent = originalBipod?.parent;
  originalBipod?.removeFromParent();
  const bipod = buildWeaponBipod(weapon.id, weapon.bipod ?? 'none');
  root.userData.bipodRevision = (root.userData.bipodRevision ?? 0) + 1;
  if (bipod) { bipod.userData.foldTime = weapon.handling?.foldTime; root.add(bipod); }
  // Platforms authored with several configurations show the one this variant is.
  const removeConfig = applyEnemyWeaponConfig(root, weapon.id, config);
  const removeOptic = fitWeaponOptic(root, weapon);
  // The variant's own hardware, which is what separates one tier from the next.
  const removeHardware = fitWeaponHardware(root, weapon);
  // Its muzzle device, rail device and brace, each with something the engine drives.
  const removeAccessories = fitWeaponAccessories(root, weapon);
  const removeFinish = fitEditionFinish(root, weapon);
  const removeMagazineAmmo = fitMagazineAmmo(root, weapon.id, weapon.capacity, effectStyleForWeapon(weapon).rounds);
  if (weapon.equipment.attachments.magazine) addBand(.036, .07, .13, '#b8a17a');
  if (weapon.equipment.attachments.handling) addBand(0, .07, -.20, '#555b5e');
  return () => {
    removeMagazineAmmo(); removeFinish();
    removeOptic(); removeHardware(); removeAccessories(); removeConfig();
    if (bipod) { bipod.removeFromParent(); disposeModel(bipod); }
    if (originalBipod && bipodParent) bipodParent.add(originalBipod);
    originals.forEach(([object, material]) => object.material = material); removeEdition();
    printed.forEach(([object, geometry]) => { object.geometry.dispose(); object.geometry = geometry; });
    materials.forEach(m => m.dispose()); texture?.dispose(); accessories.removeFromParent(); disposeModel(accessories);
  };
}
/** The first-person copy: dressed as issued, then given the close-range surface detail only it is seen with. */
export function dressCarriedWeapon(root: THREE.Object3D, weapon: EquippedWeapon) {
  const undress = dressWeapon(root, weapon), strip = applyWeaponSurface(root);
  return () => { strip(); undress(); };
}
/** Releases everything a model draws with, its texture images included. Meshes marked `sharedAsset` draw with something kept for the next match (the modelled hands). */
export function disposeModel(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
  root.traverse(o => { if (o instanceof THREE.Mesh && !o.userData.sharedAsset) { geometries.add(o.geometry); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { materials.add(m); Object.values(m).forEach(v => { if (v instanceof THREE.Texture) textures.add(v); }); }); } });
  geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => { t.dispose(); if (typeof ImageBitmap !== 'undefined' && t.source.data instanceof ImageBitmap) t.source.data.close(); });
}
function armorAccent(item: ShopItem) {
  return item.tier === 'Mythic' ? '#de967c' : item.tier === 'Legendary' ? '#b2a0d3' : item.tier === 'Ultra' ? '#77bcc8' : tierRank(item.tier) >= tierRank('Elite') ? '#b59856' : '#303b2c';
}

export function armorInsertModel(item: ShopItem, trim = new THREE.MeshStandardMaterial({ color: armorAccent(item), roughness: .7 })) {
  const elite = tierRank(item.tier) >= tierRank('Elite');
  const shape = new THREE.Shape(); shape.moveTo(-.13, -.20); shape.lineTo(.13, -.20); shape.lineTo(.14, .12); shape.lineTo(.075, .20); shape.lineTo(-.075, .20); shape.lineTo(-.14, .12); shape.closePath();
  const material = new THREE.MeshStandardMaterial({ color: item.secondWind ? '#345c5f' : item.id === 'plate-strider' ? '#406a73' : item.id === 'plate-guardian' ? '#655a80' : elite ? '#363c44' : item.id === 'plate-soft' ? '#788268' : '#393c3b', roughness: .78, metalness: .08 });
  const depth = item.id === 'plate-strider' ? .018 : item.id === 'plate-pillbox' ? .06 : .026;
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .012, bevelThickness: .008, bevelSegments: 2, steps: 1 }), material);
  const detail = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, d / 5), trim);
    mesh.position.set(x, y, z); plate.add(mesh);
  };
  detail(.15, .06, .004, 0, .055, .015 + depth);
  if (item.secondWind) {
    const pad = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .017, bevelEnabled: true, bevelSize: .009, bevelThickness: .008, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: '#c5c4a5', roughness: .97 }));
    pad.position.z = -.026; pad.scale.set(1.06, 1.04, 1); plate.add(pad);
  }
  if (item.id === 'plate-strider' || item.id === 'plate-guardian') {
    for (const x of [-.075, 0, .075]) detail(.012, .15, .008, x, -.07, .02 + depth);
  }
  return plate;
}

/** Visual game interpretation of a carrying rig and removable insert, not a protection specification. */
export function armorModel(item: ShopItem) {
  const group = new THREE.Group(), elite = tierRank(item.tier) >= tierRank('Elite');
  const accent = armorAccent(item);
  const cloth = document.createElement('canvas'); cloth.width = cloth.height = 64;
  const ctx = cloth.getContext('2d')!; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 64; i += 4) { ctx.fillStyle = '#9a9a9a'; ctx.fillRect(i, 0, 1, 64); ctx.fillStyle = '#666666'; ctx.fillRect(0, i, 64, 1); }
  const weave = new THREE.CanvasTexture(cloth); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(8, 8);
  const fabric = new THREE.MeshStandardMaterial({ color: elite ? '#383d35' : '#626b47', roughness: .95, bumpMap: weave, bumpScale: .002 });
  const trim = new THREE.MeshStandardMaterial({ color: accent, roughness: .7 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, material = fabric) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(.012, w / 5, h / 5, d / 5)), material); mesh.position.set(x, y, z); group.add(mesh); return mesh;
  };
  box(.46, .52, .09, 0, 0, 0); box(.44, .5, .06, 0, .01, -.19);
  for (const x of [-.15, .15]) { box(.085, .19, .065, x, .33, -.045); box(.09, .045, .085, x, .30, .002, trim); }
  for (const x of [-.265, .265]) box(.09, .2, .23, x, -.06, -.09);
  for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) box(.055, .014, .016, -.175 + col * .07, .18 - row * .065, .053, trim);
  if (item.category === 'rig') {
    const count = 6 + Math.ceil((item.carry ?? 0) / 30);
    for (let i = 0; i < count; i++) {
      const x = i < 6 ? (i % 3 - 1) * .14 : i % 2 ? .30 : -.30;
      const y = i < 6 ? i < 3 ? .07 : -.12 : i < 8 ? -.12 : i < 10 ? .07 : -.31;
      const z = i < 6 ? .095 : .05;
      box(.11, .15, .08, x, y, z).name = `magazine-pouch-${i}`;
      box(.116, .025, .085, x, y + .055, z + .005, trim);
    }
  } else if (item.id !== 'plate-none') {
    const plate = armorInsertModel(item, trim);
    plate.position.set(.36, .015, .30); plate.rotation.y = -.20; group.add(plate);
  }
  if (item.reserveCarrier === 'pack') {
    const pack = createTenPack(); pack.position.set(.65, -.04, .02); pack.rotation.y = -.3; group.add(pack);
  } else if (item.reserveCarrier === 'maid') {
    const maid = createMaidModel(); maid.root.scale.setScalar(.72); maid.root.position.set(.62, -.5, .03); maid.root.rotation.y = Math.PI - .25; group.add(maid.root);
  }
  return group;
}

/**
 * Helmet-mounted vision devices for the shop preview: one tube, then a
 * binocular, then a four-tube panoramic; a thermal monocular with its dark
 * germanium window, and a fused thermal-and-tube housing; a clear IFF visor,
 * and the panoramic with an IFF reader on top. Built facing +Z.
 */
export function visionModel(item: ShopItem) {
  const group = new THREE.Group(), elite = item.tier === 'Elite' || item.tier === 'Ultra';
  const polymer = new THREE.MeshStandardMaterial({ color: '#2a2f2c', roughness: .72, metalness: .08 });
  const anodised = new THREE.MeshStandardMaterial({ color: elite ? '#6f6650' : '#3b4033', roughness: .45, metalness: .55 });
  const tubeGlass = new THREE.MeshPhysicalMaterial({ color: item.id === 'nvg-gen3' || item.id === 'nvg-iff' ? '#38404f' : '#1d4a3b', roughness: .08, metalness: .2, clearcoat: 1 });
  const germanium = new THREE.MeshPhysicalMaterial({ color: '#2c2735', roughness: .15, metalness: .85, clearcoat: .6, iridescence: .6 });
  const combiner = new THREE.MeshPhysicalMaterial({ color: '#a9d8e6', roughness: .04, metalness: .1, transmission: .6, transparent: true, opacity: .45, clearcoat: 1 });
  const signal = new THREE.MeshStandardMaterial({ color: '#5a1d1a', emissive: '#ff4a3a', emissiveIntensity: .8 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0) => {
    // Yaw after pitch, so a tube laid along +Z can then fan out sideways.
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, 0, 'YXZ'); group.add(mesh); return mesh;
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material = polymer) =>
    add(new RoundedBoxGeometry(w, h, d, 2, Math.min(.006, w / 5, h / 5, d / 5)), material, x, y, z);
  const tube = (x: number, y: number, yaw = 0, radius = .021, length = .11) => {
    const forward = Math.cos(yaw), side = Math.sin(yaw);
    add(new THREE.CylinderGeometry(radius, radius * 1.06, length, 24), anodised, x + side * length / 2, y, length / 2 * forward, Math.PI / 2, yaw);
    add(new THREE.CylinderGeometry(radius * .82, radius * .82, .006, 24), tubeGlass, x + side * (length + .002), y, (length + .002) * forward, Math.PI / 2, yaw);
    add(new THREE.TorusGeometry(radius * .92, .003, 6, 24), polymer, x + side * length, y, length * forward, 0, yaw);
  };
  /** An IFF reader: a small camera block with a status light, looking forward. */
  const iffReader = (y: number, z: number) => {
    box(.044, .022, .04, 0, y, z, polymer);
    add(new THREE.CylinderGeometry(.009, .009, .012, 20), anodised, 0, y, z + .026, Math.PI / 2);
    add(new THREE.CylinderGeometry(.0065, .0065, .003, 20), tubeGlass, 0, y, z + .033, Math.PI / 2);
    box(.007, .004, .004, .015, y + .005, z + .02, signal);
  };
  // The helmet shroud and arm every device hangs from; with no device, it is all there is.
  box(.07, .045, .016, 0, .07, -.03); box(.03, .055, .02, 0, .035, -.02, anodised);
  if (item.id === 'vision-none') return group;
  if (item.id === 'nvg-gen1') { box(.05, .04, .05, 0, 0, .0); tube(0, 0, 0, .026, .12); box(.03, .028, .06, .045, .005, .01); }
  else if (item.id === 'nvg-gen2') { box(.1, .03, .04, 0, .005, 0); tube(-.033, 0); tube(.033, 0); }
  else if (item.id === 'nvg-gen3') { box(.13, .032, .045, 0, .005, 0); tube(-.022, 0, 0, .017, .1); tube(.022, 0, 0, .017, .1); tube(-.058, -.002, -.32, .016, .09); tube(.058, -.002, .32, .016, .09); box(.035, .03, .05, 0, .01, -.05, anodised); }
  else if (item.id === 'nvg-iff') {
    box(.13, .032, .045, 0, .005, 0); tube(-.022, 0, 0, .017, .1); tube(.022, 0, 0, .017, .1); tube(-.058, -.002, -.32, .016, .09); tube(.058, -.002, .32, .016, .09); box(.035, .03, .05, 0, .01, -.05, anodised);
    iffReader(.04, .03);
  } else if (item.id === 'iff-1') {
    // A slim frame round a clear combiner, the reader on its brow.
    box(.13, .01, .018, 0, .036, .04); box(.13, .007, .014, 0, -.036, .042); box(.008, .08, .016, -.065, 0, .041); box(.008, .08, .016, .065, 0, .041);
    add(new THREE.BoxGeometry(.122, .066, .003), combiner, 0, 0, .044);
    iffReader(.052, .03);
  }
  else if (item.id === 'thermal-t1') { box(.06, .055, .1, 0, -.005, .04); add(new THREE.CylinderGeometry(.024, .024, .008, 24), germanium, 0, -.005, .094, Math.PI / 2); box(.022, .012, .03, .025, .028, .02, anodised); }
  else { box(.11, .06, .095, 0, -.005, .04); add(new THREE.CylinderGeometry(.026, .026, .008, 24), germanium, -.025, -.005, .09, Math.PI / 2); tube(.03, -.005, 0, .016, .1); box(.05, .014, .03, 0, .03, .0, anodised); }
  return group;
}
