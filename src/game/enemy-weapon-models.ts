import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeStaticParts } from './weapon-part-merge';
import { ENEMY_WEAPON_LAYOUT, isEnemyWeaponId, type EnemyWeaponId } from './enemy-weapon-layout';

/**
 * Enemy-issue platforms: authored low-poly silhouettes, not dimensional
 * replicas. Local -Z is forward and the bore runs along `axisY`.
 *
 * One model per platform carries every configuration's parts. A part shared by
 * all of them is plain; a part only some use sits in a group tagged with
 * `userData.configs`, and `applyEnemyWeaponConfig` shows the selected set.
 * Reload nodes keep the names the viewmodel animates: `__magazine`,
 * `__charging-handle`, and on the belt-fed gun `__feed-cover` and `__feed-belt`.
 */
export function buildEnemyWeapon(id: string): THREE.Group | undefined {
  if (!isEnemyWeaponId(id)) return undefined;
  const root = new THREE.Group(); root.name = id;
  const kit = createKit(root, id);
  if (id === 'xm8-inspired') buildXm8(kit);
  else if (id === 'g36-inspired') buildG36(kit);
  else buildMg4(kit);
  mergeStaticParts(root);
  applyEnemyWeaponConfig(root, id, ENEMY_WEAPON_LAYOUT[id].defaultConfig);
  return root;
}

/** Shows one configuration's parts and moves the muzzle to its flash hider. Reversible. */
export function applyEnemyWeaponConfig(root: THREE.Object3D, id: string, config: string | undefined) {
  if (!isEnemyWeaponId(id)) return () => {};
  const layout = ENEMY_WEAPON_LAYOUT[id];
  const configs = layout.configs as Readonly<Record<string, { muzzle: number }>>;
  const selected = config && configs[config] ? config : layout.defaultConfig;
  const tagged: [THREE.Object3D, boolean][] = [];
  root.traverse(node => { if (Array.isArray(node.userData.configs)) tagged.push([node, node.visible]); });
  tagged.forEach(([node]) => node.visible = (node.userData.configs as string[]).includes(selected));
  const muzzle = root.getObjectByName(`${id}__socket_muzzle`), home = muzzle?.position.z ?? 0;
  if (muzzle) muzzle.position.z = configs[selected].muzzle;
  // weapon-optics reads this to fit the glass and reticle of the sight shown.
  const previous = root.userData.enemyConfig; root.userData.enemyConfig = selected;
  return () => { tagged.forEach(([node, visible]) => node.visible = visible); if (muzzle) muzzle.position.z = home; root.userData.enemyConfig = previous; };
}

type Kit = ReturnType<typeof createKit>;
type Pt = readonly [number, number];
function createKit(root: THREE.Group, id: EnemyWeaponId) {
  const material = (name: string, color: string, roughness: number, metalness: number, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }); m.name = name; return m;
  };
  // Material names matter: armory-visuals paints skins onto "Polymer" and the
  // variant accent onto "Machined edges".
  const polymer = material('Polymer', id === 'xm8-inspired' ? '#7b7967' : id === 'g36-inspired' ? '#24282a' : '#2b2f2c', .82, .04);
  const steel = material('Metal anodised', '#363e42', .46, .6);
  const dark = material('Dark metal', '#14191b', .72, .2);
  const edge = material('Machined edges', '#5f6a6e', .4, .68);
  const rubber = material('Rubber', '#16191a', .95, 0);
  const smoke = material('Magazine smoke', '#5d4f36', .32, .05, { transparent: true, opacity: .8 });
  const brass = material('Brass', '#aa8746', .45, .65);
  const copper = material('Copper', '#80583b', .5, .6);
  const interior = material('Sight interior', '#101618', .78, .15, { side: THREE.DoubleSide });
  // Lens faces you look at but never through: a scope's objective, a laser window.
  const lens = material('Lens', '#18262e', .08, .4, { envMapIntensity: 1.4 });
  // The unaimed reflex on a G36's handle: tinted, coated, and seen through.
  const tint = new THREE.MeshPhysicalMaterial({ color: '#c99a5a', roughness: .1, metalness: 0, clearcoat: 1, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  tint.name = 'Reflex glass';

  const mesh = (name: string, geometry: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = root) => {
    const part = new THREE.Mesh(geometry, m); part.name = `${id}__${name}`; part.position.set(x, y, z); parent.add(part); return part;
  };
  const box = (name: string, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = steel, parent: THREE.Object3D = root) =>
    mesh(name, new RoundedBoxGeometry(w, h, d, 1, Math.min(.003, w / 5, h / 5, d / 5)), m, x, y, z, parent);
  /** A cylinder lying along Z, centred at z. */
  const cylinder = (name: string, radius: number, length: number, x: number, y: number, z: number, m: THREE.Material = steel, parent: THREE.Object3D = root, segments = 18) => {
    const part = mesh(name, new THREE.CylinderGeometry(radius, radius, length, segments), m, x, y, z, parent); part.rotation.x = Math.PI / 2; return part;
  };
  /** A cylinder lying along X, as a drum or a hinge pin. */
  const crosswise = (name: string, radius: number, length: number, x: number, y: number, z: number, m: THREE.Material = steel, parent: THREE.Object3D = root) => {
    const part = mesh(name, new THREE.CylinderGeometry(radius, radius, length, 22), m, x, y, z, parent); part.rotation.z = Math.PI / 2; return part;
  };
  const rod = (name: string, a: THREE.Vector3, b: THREE.Vector3, radius: number, m: THREE.Material = steel, parent: THREE.Object3D = root) => {
    const part = mesh(name, new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 10), m, 0, 0, 0, parent);
    part.position.copy(a).add(b).multiplyScalar(.5); part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return part;
  };
  /**
   * A side profile, given as [z, y] points, extruded across the gun. Holes are
   * real openings: the stock and carry handle are read by what is missing.
   */
  const side = (name: string, points: readonly Pt[], width: number, m: THREE.Material = polymer, parent: THREE.Object3D = root, holes: readonly (readonly Pt[])[] = [], x = 0) => {
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y))); shape.closePath();
    for (const hole of holes) { const path = new THREE.Path(hole.map(([z, y]) => new THREE.Vector2(-z, y))); path.closePath(); shape.holes.push(path); }
    const bevel = Math.min(.004, width / 6);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel * .8, bevelThickness: bevel, bevelSegments: 2, steps: 1, curveSegments: 6 });
    geometry.translate(0, 0, -(width - bevel * 2) / 2);
    const part = mesh(name, geometry, m, x, 0, 0, parent); part.rotation.y = Math.PI / 2; return part;
  };
  /** A hollow tube along Z: a sight housing you can look through, or a flash hider with a bore. */
  const tube = (name: string, outer: number, inner: number, length: number, y: number, z: number, m: THREE.Material = steel, parent: THREE.Object3D = root, segments = 28) => {
    const h = length / 2, lip = Math.min(.003, (outer - inner) / 2);
    const profile = [[inner, -h], [outer - lip, -h], [outer, -h + lip], [outer, h - lip], [outer - lip, h], [inner, h], [inner, -h]];
    const part = mesh(name, new THREE.LatheGeometry(profile.map(([r, v]) => new THREE.Vector2(r, v)), segments), m, 0, y, z, parent);
    part.rotation.x = Math.PI / 2; return part;
  };
  /** A grip rounded front to back: each row is a height, the front and rear edges there and the half-width. */
  const upright = (name: string, rows: readonly (readonly [number, number, number, number])[], m: THREE.Material = polymer, parent: THREE.Object3D = root) => {
    const turns = 26, bend = (v: number) => Math.sign(v) * Math.abs(v) ** .76, positions: number[] = [], uvs: number[] = [], index: number[] = [];
    for (const [y, front, back, half] of rows) for (let i = 0; i <= turns; i++) { const a = i / turns * Math.PI * 2; positions.push(bend(Math.sin(a)) * half, y, (front + back) / 2 - bend(Math.cos(a)) * (back - front) / 2); uvs.push(i / turns, y * 6); }
    const n = turns + 1, last = (rows.length - 1) * n;
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < turns; i++) { const a = r * n + i, c = a + n; index.push(a, a + 1, c, a + 1, c + 1, c); }
    for (let i = 1; i < turns - 1; i++) index.push(0, i + 1, i, last, last + i, last + i + 1);
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index); geometry.computeVertexNormals(); return mesh(name, geometry, m, 0, 0, 0, parent);
  };
  /** Parts belonging to only some configurations. */
  const variant = (name: string, configs: readonly string[], parent: THREE.Object3D = root) => {
    const group = new THREE.Group(); group.name = `${id}__config-${name}`; group.userData.configs = [...configs]; parent.add(group); return group;
  };
  const socket = (name: string, x: number, y: number, z: number) => {
    const node = new THREE.Object3D(); node.name = `${id}__socket_${name}`; node.position.set(x, y, z); root.add(node);
  };
  /** Slotted flash hider ending at `front`. */
  const flashHider = (name: string, radius: number, length: number, front: number, parent: THREE.Object3D, cage = false) => {
    const y = ENEMY_WEAPON_LAYOUT[id].axisY, centre = front + length / 2;
    tube(name, radius, radius * .45, length, y, centre, steel, parent, 20);
    const slots = cage ? 6 : 4;
    for (let i = 0; i < slots; i++) {
      const angle = i / slots * Math.PI * 2;
      const slot = box(`${name}-slot`, .0025, radius * .7, length * .62, Math.sin(angle) * (radius + .0004), y + Math.cos(angle) * (radius + .0004), centre - length * .08, dark, parent);
      slot.rotation.z = -angle;
    }
  };
  /** A curved box magazine hanging from (0,0,0) of its parent, curving forward as it descends. */
  const boxMagazine = (name: string, parent: THREE.Object3D, depth: number, m: THREE.Material) => {
    const curve = depth * .2;
    side(`${name}-body`, [[.028, 0], [.028, -.02], [.004 - curve * .2, -depth], [-.058 - curve * .25, -depth + .006], [-.034, -.02], [-.034, 0]], .026, m, parent);
    // The stack of rounds behind the smoked polymer; only a translucent body shows it.
    box(`${name}-rounds`, .011, depth * .82, .044, 0, -depth * .43, -.004 - curve * .1, brass, parent).rotation.x = .16;
    box(`${name}-floorplate`, .031, .011, .072, 0, -depth + .002, -.026 - curve * .22, dark, parent).rotation.x = -.04;
    box(`${name}-top-round`, .008, .006, .036, 0, .003, -.004, brass, parent);
  };
  /** Two drums side by side behind one feed tower: the hundred-round twin drum. */
  const twinDrum = (name: string, parent: THREE.Object3D) => {
    box(`${name}-tower`, .03, .07, .05, 0, -.03, -.005, dark, parent);
    for (const sideX of [-1, 1]) {
      crosswise(`${name}-drum`, .058, .048, sideX * .046, -.085, -.01, rubber, parent);
      crosswise(`${name}-cap`, .05, .052, sideX * .046, -.085, -.01, dark, parent);
      crosswise(`${name}-winder`, .012, .062, sideX * .046, -.085, -.01, edge, parent);
    }
    box(`${name}-bridge`, .05, .03, .045, 0, -.085, -.01, dark, parent);
  };
  /**
   * A face outline, given as [x, y] points, extruded along Z from `front` to
   * `rear`: a sight body with its window cut right through it.
   */
  const section = (name: string, outline: readonly Pt[], front: number, rear: number, m: THREE.Material = polymer, holes: readonly (readonly Pt[])[] = [], parent: THREE.Object3D = root) => {
    const bevel = .002, length = rear - front - bevel * 2;
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))); shape.closePath();
    for (const hole of holes) {
      // The bevel closes a (convex) window in by its size, so open it out by as much first.
      const centre = hole.reduce((sum, [x, y]) => sum.add(new THREE.Vector2(x, y)), new THREE.Vector2()).divideScalar(hole.length);
      const path = new THREE.Path(hole.map(([x, y]) => { const p = new THREE.Vector2(x, y), out = p.clone().sub(centre); return p.add(out.setLength(bevel * .8)); }));
      path.closePath(); shape.holes.push(path);
    }
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: true, bevelSize: bevel * .8, bevelThickness: bevel, bevelSegments: 2, steps: 1, curveSegments: 8 });
    return mesh(name, geometry, m, 0, 0, front + bevel, parent);
  };
  /** A rounded rectangle centred on (x, y), as [x, y] points. */
  const rounded = (x: number, y: number, w: number, h: number, r: number): Pt[] => {
    const points: Pt[] = [];
    for (const [cx, cy, start] of [[x + w / 2 - r, y + h / 2 - r, 0], [x - w / 2 + r, y + h / 2 - r, .5], [x - w / 2 + r, y - h / 2 + r, 1], [x + w / 2 - r, y - h / 2 + r, 1.5]] as const)
      for (let i = 0; i <= 4; i++) { const a = (start + i / 8) * Math.PI; points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return points;
  };
  const circle = (x: number, y: number, r: number, n = 28): Pt[] => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r] as Pt);
  return { root, id, polymer, steel, dark, edge, rubber, smoke, brass, copper, lens, tint, interior, mesh, box, cylinder, crosswise, rod, side, upright, tube, section, rounded, circle, variant, socket, flashHider, boxMagazine, twinDrum };
}

/** Trigger, guard and pistol grip, with the grip's centre at about (z, .095). */
function lowerGroup(k: Kit, z: number, top: number) {
  k.side('pistol-grip', [[z - .035, top], [z - .016, .05], [z - .008, .038], [z + .027, .042], [z + .03, .056], [z + .012, top]], .034);
  for (let i = 0; i < 3; i++) k.box('grip-groove', .036, .004, .006, 0, .07 + i * .022, z - .024 + i * .004, k.dark);
  const g = z - .07;
  k.side('trigger-guard', [[g - .02, top], [g - .02, top - .026], [g, top - .05], [g + .04, top - .05], [g + .046, top]], .02, k.polymer, k.root,
    [[[g - .008, top - .007], [g - .008, top - .024], [g + .006, top - .038], [g + .034, top - .038], [g + .036, top - .007]]]);
  k.box('trigger', .006, .022, .008, 0, top - .02, g + .018, k.dark).rotation.x = -.3;
  k.crosswise('selector', .007, .006, -.033, top + .022, z - .03, k.edge);
}

/**
 * The XM8's integrated sighting module, sat on the front of the carry handle:
 * a squared body with a round window cut through it, a rubber eyepiece, a
 * shade over the front glass, a laser pod on the right with its two emitters,
 * and the battery cap on the left. weapon-optics fits the glass and the dot.
 */
function integratedSightingModule(k: Kit, parent: THREE.Object3D) {
  const { height: y, radius } = ENEMY_WEAPON_LAYOUT['xm8-inspired'].configs.carbine.optic;
  const front = -.095, rear = .005, window = radius + .0006;
  k.section('ism-body', k.rounded(0, y, .078, .078, .016), front, rear, k.polymer, [k.circle(0, y, window, 64)], parent);
  // Seen from inside, so an open double-sided wall rather than a tube's outward faces.
  k.mesh('ism-liner', new THREE.CylinderGeometry(window - .0002, window - .0002, rear - front - .004, 64, 1, true), k.interior, 0, y, (front + rear) / 2, parent).rotation.x = Math.PI / 2;
  k.section('ism-shade', k.rounded(0, y + .002, .082, .084, .018), front - .016, front + .002, k.polymer, [k.circle(0, y, radius + .0045, 32)], parent);
  k.tube('ism-bezel', radius + .004, window, .004, y, front + .001, k.edge, parent);
  k.tube('ism-eyepiece', radius + .0065, window, .011, y, rear + .004, k.rubber, parent);
  for (const [z, x] of [[-.012, -.012], [-.034, .012]] as const) k.box('ism-button', .013, .005, .013, x, y + .041, z, k.rubber, parent);
  k.box('ism-mode-switch', .008, .004, .02, 0, y + .041, -.065, k.edge, parent);
  k.crosswise('ism-battery-cap', .012, .008, -.041, y - .004, -.045, k.edge, parent);
  k.crosswise('ism-battery-grip', .0125, .003, -.045, y - .004, -.045, k.dark, parent);
  k.box('ism-laser-pod', .018, .03, .072, .046, y - .012, -.052, k.polymer, parent);
  for (const dy of [-.004, -.02]) k.cylinder('ism-laser-window', .0055, .004, .046, y + dy + .004, front - .002, k.lens, parent);
  k.box('ism-seam', .08, .002, .1, 0, y - .028, -.045, k.dark, parent);
}

/**
 * The sharpshooter's 3.5x telescope in place of the ISM: a rail along the
 * carry handle, two rings, a straight tube with turrets at its middle, a bell
 * at each end, and a rubber eyecup. The objective is dark glass seen from the
 * front; weapon-optics fits the live picture to the eyepiece.
 */
function sharpshooterScope(k: Kit, parent: THREE.Object3D) {
  const { height: y, lens, radius } = ENEMY_WEAPON_LAYOUT['xm8-inspired'].configs.sharpshooter.optic;
  const top = .276, objective = -.19;
  k.box('scope-rail', .024, .007, .19, 0, top + .0035, -.06, k.dark, parent);
  for (let i = 0; i < 11; i++) k.box('scope-rail-tooth', .028, .004, .006, 0, top + .009, -.14 + i * .016, k.dark, parent);
  for (const z of [-.105, -.012]) {
    k.box('scope-ring-base', .03, y - .0135 - top - .007, .02, 0, (y - .0135 + top + .007) / 2, z, k.steel, parent);
    k.tube('scope-ring', .0165, .0135, .018, y, z, k.steel, parent, 24);
    k.crosswise('scope-ring-clamp', .0045, .042, 0, top + .014, z, k.edge, parent);
  }
  k.tube('scope-tube', .0135, .012, .17, y, -.065, k.dark, parent, 28);
  // Objective bell: a cone up to the front glass, then a short sunshade.
  const bell = (name: string, frontRadius: number, rearRadius: number, length: number, z: number) => {
    const h = length / 2, wall = .002;
    const profile = [[frontRadius - wall, -h], [frontRadius, -h], [rearRadius, h], [rearRadius - wall, h], [frontRadius - wall, -h]];
    k.mesh(name, new THREE.LatheGeometry(profile.map(([r, v]) => new THREE.Vector2(r, v)), 32), k.dark, 0, y, z, parent).rotation.x = Math.PI / 2;
  };
  bell('scope-objective-bell', .0225, .0135, .04, objective + .045);
  k.tube('scope-sunshade', .0235, .0205, .025, y, objective + .0125, k.dark, parent, 28);
  k.cylinder('scope-objective', .0205, .003, 0, y, objective + .022, k.lens, parent, 28);
  // Turrets: elevation on top, windage on the right, parallax on the left.
  k.tube('scope-turret-housing', .017, .0125, .03, y, -.06, k.dark, parent, 20);
  k.mesh('scope-elevation', new THREE.CylinderGeometry(.0105, .0105, .014, 18), k.dark, 0, y + .022, -.06, parent);
  k.mesh('scope-elevation-cap', new THREE.CylinderGeometry(.011, .011, .006, 18), k.edge, 0, y + .031, -.06, parent);
  k.crosswise('scope-windage', .0095, .014, .022, y, -.06, k.dark, parent);
  k.crosswise('scope-parallax', .0095, .012, -.021, y, -.06, k.dark, parent);
  // Eyepiece bell and the power ring, then the rubber eyecup the lens sits in.
  bell('scope-eyepiece-bell', .0135, radius + .0035, .025, .0325);
  k.tube('scope-power-ring', radius + .0045, radius + .0005, .014, y, .045, k.rubber, parent, 28);
  k.tube('scope-eyecup', radius + .006, radius + .0005, .022, y, lens + .001, k.rubber, parent, 28);
}

/**
 * The rifle's 3x telescope, on the rail: a squared prism body between a short objective and a rubber eyecup, with a small reflex
 * riding on top for close work. Only the telescope is aimed through; weapon-optics fits its live picture to the eyecup.
 */
const G36_RAIL = .2645;
function g36Scope(k: Kit, parent: THREE.Object3D) {
  const { height: y, lens, radius } = ENEMY_WEAPON_LAYOUT['g36-inspired'].configs.rifle.optic, front = lens - .145, middle = lens - .072;
  k.box('scope-clamp', .030, .010, .070, 0, G36_RAIL + .003, middle, k.dark, parent);
  for (const z of [middle - .022, middle + .022]) k.crosswise('scope-clamp-bolt', .0048, .040, 0, G36_RAIL + .003, z, k.edge, parent);
  k.side('scope-body', [[lens - .022, y - .017], [lens - .022, y + .016], [lens - .034, y + .023], [front + .040, y + .023], [front + .026, y + .017], [front + .026, y - .015], [front + .040, y - .027], [lens - .036, y - .027]], .044, k.dark, parent);
  k.cylinder('scope-tube', radius + .002, .034, 0, y, lens - .018, k.dark, parent, 28);
  k.tube('scope-eyecup', radius + .0055, radius + .0005, .026, y, lens - .005, k.rubber, parent);
  k.tube('scope-eyepiece-ring', radius + .0035, radius + .0005, .006, y, lens - .006, k.dark, parent);
  k.tube('scope-objective-bell', .0205, .0165, .034, y, front + .014, k.dark, parent); k.cylinder('scope-objective', .0168, .003, 0, y, front + .008, k.lens, parent);
  k.crosswise('scope-windage', .0085, .012, .027, y, middle, k.edge, parent); k.crosswise('scope-battery', .0085, .012, -.027, y, middle, k.dark, parent);
  // The reflex: a hooded frame with a tinted, slightly raked glass at its front.
  const base = y + .022, rear = middle + .030, nose = middle - .026;
  k.box('reflex-base', .029, .007, rear - nose, 0, base + .0035, (rear + nose) / 2, k.dark, parent);
  for (const s of [-1, 1]) k.box('reflex-wall', .0026, .024, .020, s * .0132, base + .018, nose + .012, k.dark, parent);
  k.box('reflex-hood', .029, .0030, .022, 0, base + .0305, nose + .012, k.dark, parent);
  const glass = k.mesh('reflex-glass', new THREE.PlaneGeometry(.0238, .0220), k.tint, 0, base + .0185, nose + .010, parent); glass.rotation.x = -.12;
}

/** The G36C's tube red dot, clamped to the same rail: rubber ring at the back, turrets on top and right, battery on the left, the dot fitted by weapon-optics at its front. */
function railDot(k: Kit, parent: THREE.Object3D) {
  const { height: y, lens, radius } = ENEMY_WEAPON_LAYOUT['g36-inspired'].configs.c.optic;
  const outer = radius + .003, front = lens - .003, rear = lens + .067, centre = (front + rear) / 2;
  k.box('dot-mount', .028, y - outer - G36_RAIL + .006, .034, 0, (y - outer + G36_RAIL) / 2, centre, k.steel, parent);
  k.crosswise('dot-mount-knob', .006, .008, .018, G36_RAIL + .004, centre, k.edge, parent);
  k.tube('dot-tube', outer, radius + .0005, rear - front, y, centre, k.steel, parent, 32);
  k.tube('dot-front-ring', outer + .0012, radius + .0005, .005, y, front + .002, k.edge, parent, 32);
  k.tube('dot-rear-ring', outer + .001, radius + .0005, .007, y, rear - .003, k.rubber, parent, 32);
  k.mesh('dot-elevation', new THREE.CylinderGeometry(.008, .008, .010, 18), k.steel, 0, y + outer + .004, centre, parent);
  k.mesh('dot-elevation-cap', new THREE.CylinderGeometry(.0066, .0066, .003, 18), k.edge, 0, y + outer + .010, centre, parent);
  k.crosswise('dot-windage', .008, .010, outer + .004, y, centre, k.steel, parent);
  k.crosswise('dot-battery', .0072, .010, -outer - .004, y, centre, k.steel, parent);
}

function buildXm8(k: Kit) {
  const { axisY: y } = ENEMY_WEAPON_LAYOUT['xm8-inspired'];
  // One smooth shell from the stock joint to the handguard joint, with the
  // carry handle rising out of it. The sight sits on top of the handle.
  k.side('receiver', [[.10, .148], [.10, .232], [.08, .246], [-.20, .246], [-.20, .155], [-.09, .150], [-.085, .136], [-.025, .136], [-.02, .146]], .062);
  k.side('carry-handle', [[.075, .246], [.05, .276], [-.16, .276], [-.20, .246]], .036, k.polymer, k.root,
    [[[.034, .252], [.024, .268], [-.125, .268], [-.155, .252]]]);
  integratedSightingModule(k, k.variant('ism', ['carbine', 'compact', 'automatic']));
  sharpshooterScope(k, k.variant('telescope', ['sharpshooter']));
  k.box('charging-handle', .018, .01, .03, 0, .255, -.03, k.edge);
  k.box('ejection-port', .004, .02, .05, .032, .215, -.035, k.dark);
  k.box('shell-seam', .064, .003, .26, 0, .19, -.05, k.dark);
  k.box('magazine-release', .01, .012, .012, .033, .155, -.02, k.dark);
  lowerGroup(k, .07, .146);

  const fullStock = k.variant('stock-full', ['carbine', 'sharpshooter', 'automatic']);
  k.side('stock', [[.10, .236], [.31, .222], [.335, .218], [.335, .085], [.30, .085], [.20, .14], [.10, .15]], .044, k.polymer, fullStock,
    [[[.16, .205], [.27, .2], [.27, .15], [.21, .17]]]);
  k.box('butt-pad', .046, .135, .012, 0, .152, .34, k.rubber, fullStock);
  const riser = k.variant('cheek-riser', ['sharpshooter']);
  k.box('cheek-riser', .036, .018, .11, 0, .238, .24, k.polymer, riser);
  const shortStock = k.variant('stock-short', ['compact']);
  k.side('stock', [[.10, .236], [.25, .226], [.27, .222], [.27, .095], [.24, .095], [.17, .14], [.10, .15]], .044, k.polymer, shortStock);
  k.box('butt-pad', .046, .125, .012, 0, .158, .275, k.rubber, shortStock);

  // Handguards in three lengths, each with its barrel and muzzle device.
  const handguard = (name: string, configs: string[], end: number) => {
    const group = k.variant(name, configs);
    k.side('handguard', [[-.20, .240], [end + .017, .236], [end, .222], [end, .17], [end + .012, .155], [-.20, .152]], .058, k.polymer, group);
    const vents = Math.max(2, Math.round((-.2 - end) / .035));
    for (let i = 0; i < vents; i++) for (const sideX of [-1, 1])
      k.box('handguard-vent', .003, .024, .016, sideX * .03, .2, -.22 + (end + .04 + .22) * i / Math.max(1, vents - 1), k.dark, group);
    return group;
  };
  const carbine = handguard('handguard-carbine', ['carbine'], -.342);
  k.cylinder('barrel', .0105, .14, 0, y, -.405, k.steel, carbine);
  k.flashHider('flash-hider', .0135, .05, -.525, carbine);
  const compact = handguard('handguard-compact', ['compact'], -.257);
  k.cylinder('barrel', .0105, .08, 0, y, -.29, k.steel, compact);
  k.flashHider('flash-hider', .0135, .045, -.375, compact);
  const marksman = handguard('handguard-long', ['sharpshooter'], -.432);
  k.cylinder('barrel', .012, .185, 0, y, -.5175, k.steel, marksman);
  k.flashHider('muzzle-brake', .016, .045, -.655, marksman);
  const automatic = handguard('handguard-long', ['automatic'], -.432);
  k.cylinder('heavy-barrel', .015, .175, 0, y, -.5125, k.steel, automatic);
  for (let i = 0; i < 4; i++) k.cylinder('barrel-flute', .0158, .004, 0, y, -.46 - i * .03, k.dark, automatic);
  k.flashHider('flash-hider', .016, .045, -.645, automatic);

  const magazine = new THREE.Group(); magazine.name = 'xm8-inspired__magazine'; magazine.position.set(0, .143, -.055); k.root.add(magazine);
  k.boxMagazine('magazine', k.variant('magazine-30', ['carbine', 'compact'], magazine), .17, k.smoke);
  k.boxMagazine('magazine', k.variant('magazine-20', ['sharpshooter'], magazine), .12, k.smoke);
  k.twinDrum('drum', k.variant('twin-drum', ['automatic'], magazine));
  k.socket('muzzle', 0, y, -.525); k.socket('eject', .04, .215, -.035);
}

/** The G36's points are millimetres in the maker's side photo scaled to its published 999 mm: back from the muzzle, up from the foot of the magazine (docs/ARMORY.md, "The G36's shape"). */
const g36 = (x: number, y: number): Pt => [(x - 640) / 1000, (y + 1.5) / 1000];
function buildG36(k: Kit) {
  const { axisY: y } = ENEMY_WEAPON_LAYOUT['g36-inspired'], at = (points: readonly Pt[]) => points.map(([px, py]) => g36(px, py));
  const side = (name: string, points: readonly Pt[], width: number, m: THREE.Material = k.polymer, parent: THREE.Object3D = k.root, holes: readonly (readonly Pt[])[] = [], x = 0) => k.side(name, at(points), width, m, parent, holes.map(at), x);
  const box = (name: string, w: number, h: number, long: number, x: number, px: number, py: number, m: THREE.Material = k.dark, parent: THREE.Object3D = k.root) => { const [z, up] = g36(px, py); return k.box(name, w, h, long, x, up, z, m, parent); };
  const pin = (name: string, radius: number, length: number, px: number, py: number, m: THREE.Material = k.edge, parent: THREE.Object3D = k.root) => { const [z, up] = g36(px, py); return k.crosswise(name, radius, length, 0, up, z, m, parent); };
  // The issued magazine is moulded clear, with a green cast.
  k.smoke.color.set('#a8b79c'); k.smoke.opacity = .42;
  // Receiver: a deep moulded shell, stepped in above, with the magazine well and the grip housing hung under it.
  side('receiver', [[430, 170], [430, 216], [438, 221.5], [627, 221.5], [634, 233], [756, 233], [771, 226], [772, 162], [744, 158.8], [738, 156], [505, 167.5]], .047);
  side('receiver-top', [[452, 220], [452, 226], [513, 229], [627, 230.5], [634, 240], [756, 240], [758, 226]], .034);
  side('receiver-flank', [[500, 172], [520, 205], [545, 214], [752, 214], [758, 206], [758, 168], [736, 160], [512, 168]], .051);
  side('magazine-well', [[509, 172], [519.5, 160.4], [527.5, 154.3], [535.5, 145.4], [540.8, 135.4], [632, 117.5], [634, 150], [637, 172]], .041);
  side('well-rim', [[539, 139.5], [540.8, 134.6], [631, 117], [631.4, 122]], .0435);
  side('grip-housing', [[633, 172], [633.6, 146.5], [664, 146.5], [690, 122], [735, 134], [733, 146], [735, 152.5], [740, 157], [744, 172]], .036);
  box('ejection-port', .003, .017, .052, .0248, 600, 208.5); box('brass-deflector', .008, .018, .013, .0268, 634, 208.5, k.polymer);
  for (const s of [-1, 1]) {
    k.crosswise('selector', .0074, .0024, s * .0262, ...(([z, up]) => [up, z] as const)(g36(684, 184)), k.dark);
    const lever = box('selector-lever', .0026, .0052, .0240, s * .0276, 693, 183, k.edge); lever.rotation.x = .1;
    pin('receiver-pin', .0040, .0535, 623, 168); pin('receiver-pin', .0036, .0535, 731, 191);
  }
  box('charging-handle', .010, .0062, .080, 0, 494, 230.4, k.dark);
  // The grip is rounded front to back and leans well back.
  k.upright('pistol-grip', ([[136, 688, 733.5, .0145], [124, 693, 742, .0150], [112, 698, 749, .0156], [98, 704.5, 757, .0162], [84, 711, 765.5, .0166], [74, 716, 771, .0168], [66, 719, 767, .0168], [57, 722.4, 750, .0164], [48, 723.5, 731, .0140]] as const).map(([py, front, back, half]) => [g36(0, py)[1], g36(front, 0)[0], g36(back, 0)[0], half] as const));
  side('trigger-guard', [[633.5, 150], [633.5, 113.5], [645, 109.6], [674, 108.8], [690.3, 117.9], [697, 122], [692, 150]], .013, k.polymer, k.root, [[[638.6, 149], [638.2, 120.4], [647, 116], [659.4, 113.8], [674.2, 113], [682.7, 117], [690, 121.4], [683.5, 143], [679, 149]]]);
  side('trigger', [[672, 152], [676, 140], [677, 134.8], [675.5, 121], [670, 115.8], [664.6, 114.6], [663.6, 116.4], [667.4, 119.6], [670.4, 127.6], [670, 137], [665, 152]], .0075, k.dark);
  side('magazine-release', [[620, 124], [630.6, 112], [635.2, 91.6], [633.6, 89.6], [631.2, 90.2], [617.5, 119]], .012, k.dark);

  // Carry handle: a long bridge with a sight rail along it, its rear block bolted through.
  side('carry-handle', [[395, 226], [396, 237], [413.4, 254], [741, 256], [745, 252], [756, 251.5], [756.5, 224], [420, 222]], .032, k.polymer, k.root, [[[453.3, 252.4], [441.4, 249], [438, 240], [444, 224], [627.6, 224], [627.2, 246.8], [624, 250.6], [620.6, 252]]]);
  side('handle-block', [[630, 238], [630, 253.5], [752, 253.5], [752, 238]], .038);
  side('handle-foot', [[398, 214], [398, 236], [414, 252], [428, 252], [443, 232], [470, 200], [470, 190], [398, 190]], .0505, k.dark);
  for (const [px, py] of [[420, 246], [407, 227], [641, 245.5], [716, 245.5]] as const) pin('handle-bolt', .0052, px < 430 ? .053 : .041, px, py, k.edge);
  const rail = (name: string, from: number, to: number, low: number, teeth: number, parent: THREE.Object3D = k.root) => {
    box(name, .0155, .0036, (to - from) / 1000, 0, (from + to) / 2, low + 1.4, k.dark, parent);
    for (let i = 0, n = Math.floor((to - from) / 10.1); i < n; i++) box(`${name}-tooth`, .0212, .0034, .0056, 0, from + 5 + i * 10.1, teeth, k.dark, parent);
  };
  rail('rail', 428, 741, 256.5, 261.2);
  g36Scope(k, k.variant('dual-optic', ['rifle', 'k', 'mg']));
  railDot(k, k.variant('rail-handle', ['c']));

  // Folding stock: a hinge block, the arm with its cheek piece, and the open frame behind it.
  side('stock-hinge-block', [[762, 232], [776, 228], [786, 216], [788, 172], [780, 160], [762, 160]], .040, k.dark);
  pin('stock-hinge', .0062, .046, 767, 191); pin('stock-latch', .0092, .043, 801, 197, k.dark);
  side('stock', [[772, 230], [803, 226], [835, 224.5], [881, 225.6], [925, 219.4], [938.4, 219.4], [955, 224.6], [966, 232], [984, 231], [990, 224], [994, 204.8], [996.4, 185], [997, 159], [995.8, 135.7], [991, 107.7], [987, 91], [971, 86.6], [960.8, 91], [922, 130], [840, 159.6], [831, 160], [828, 163.6], [808, 163.6], [798, 162], [772, 163]], .030, k.polymer, k.root,
    [[[917, 209.6], [912, 205.4], [840.6, 205], [834.4, 200], [821.4, 185], [821.6, 182.6], [844, 182.2], [849, 186.4], [959.6, 186.4], [960.6, 192], [960.4, 205], [941.6, 205.6], [935, 209.6]]]);
  side('cheek-piece', [[776.5, 234], [803, 227.6], [834.5, 226.4], [881, 227.6], [929.4, 233.6], [930.6, 230.6], [913, 212], [836, 209], [806, 214], [784, 226]], .038);
  side('stock-rib', [[846, 180], [846, 170], [918, 170], [918, 180]], .0335); for (let i = 0; i < 5; i++) { const px = 886 + i * 15; side('stock-groove', [[px, 164], [px + 5, 164], [px + 27 - i * 2, 128 - i * 7], [px + 22 - i * 2, 128 - i * 7]], .0320, k.dark); }
  side('butt-pad', [[979, 233], [984.4, 232.4], [988.4, 229.6], [992.4, 224], [996, 205], [998, 185], [999, 159], [997.6, 135.7], [993, 107.7], [988.6, 90.4], [984, 85.4], [976, 86], [978, 100], [983.5, 135], [985, 165], [983, 200]], .037, k.rubber);
  for (let i = 0; i < 6; i++) box('butt-web', .0385, .0030, .0125, 0, 987.5 - Math.abs(i - 3) * 1.1, 112 + i * 19.5, k.dark).rotation.x = i % 2 ? .6 : -.6;

  /** Handguards in four lengths, each with its barrel and muzzle device; `nose` is where the handguard's raked face comes down to, `front` the muzzle. */
  const handguard = (name: string, configs: string[], nose: number, front: number, heavy = false) => {
    const group = k.variant(name, configs), shift = nose - 167;
    // Eight-sided: a narrow full-height core inside a wider band, which leaves the corners cut.
    side('handguard', [[167 + shift, 190], [167 + shift, 206.5], [185 + shift, 233], [430, 231.5], [432, 172], [193 + shift, 172], [192 + shift, 178]], .030, k.polymer, group);
    side('handguard-band', [[169 + shift, 191.4], [169 + shift, 206], [181 + shift, 224], [430, 223], [430, 181], [189 + shift, 181]], .046, k.polymer, group);
    rail('handguard-rail', 199 + shift, 397, 231.6, 235.2, group); rail('lower-rail', 195 + shift, 503, 169.4, 168.6, group);
    const upper = Math.floor((370 - 198 - shift) / 20.2), lower = Math.floor((378 - 205 - shift) / 28);
    for (const s of [-1, 1]) {
      for (let i = 0; i < upper; i++) box('handguard-vent', .0022, .0062, .0110, s * .0229, 372 - i * 20.2, 208, k.dark, group);
      for (let i = 0; i < lower; i++) box('handguard-vent', .0022, .0070, .0215, s * .0229, 368 - i * 28, 190, k.dark, group);
    }
    const tube = (part: string, r: number, from: number, to: number, m: THREE.Material = k.steel) => k.cylinder(part, r, (to - from) / 1000, 0, y, g36((from + to) / 2, 0)[0], m, group);
    tube(heavy ? 'heavy-barrel' : 'barrel', heavy ? .0098 : .0074, front + 36, nose + 30);
    if (nose - front > 90) { tube('barrel-collar', .0098, front + 55.5, front + 67.5); tube('gas-journal', .0102, front + 138, nose + 6); }
    if (heavy) for (let i = 0; i < 3; i++) tube('barrel-flute', .0103, front + 76 + i * 16, front + 80 + i * 16, k.dark);
    return group;
  };
  const muzzle = (config: 'rifle' | 'k' | 'c' | 'mg') => ENEMY_WEAPON_LAYOUT['g36-inspired'].configs[config].muzzle, front = (config: 'rifle' | 'k' | 'c' | 'mg') => muzzle(config) * 1000 + 640;
  k.flashHider('flash-hider', .0112, .041, muzzle('rifle'), handguard('handguard-rifle', ['rifle'], 167, front('rifle')));
  k.flashHider('birdcage', .0116, .041, muzzle('k'), handguard('handguard-k', ['k'], 232, front('k')), true);
  k.flashHider('flash-hider', .0112, .036, muzzle('c'), handguard('handguard-c', ['c'], 328, front('c')));
  k.flashHider('flash-hider', .0122, .041, muzzle('mg'), handguard('handguard-mg', ['mg'], 167, front('mg'), true));

  // The smoked magazine curves forward as it goes down; two clip side by side by the lugs on their flanks.
  const magazine = new THREE.Group(); magazine.name = 'g36-inspired__magazine'; magazine.position.set(0, .148, -.07); k.root.add(magazine);
  const boxed = k.variant('magazine-30', ['rifle', 'k', 'c'], magazine), own = (points: readonly Pt[]) => at(points).map(([z, up]) => [z + .07, up - .148] as Pt);
  k.side('magazine-body', own([[543, 146.5], [543.4, 134], [534.4, 80], [518, 25], [583, 5], [600.4, 67.8], [609.6, 120.4], [610, 146.5]]), .0232, k.smoke, boxed).userData.rounds = { z: .0125, curve: -.0225, travel: .113, capacity: 30 };
  k.side('magazine-spine', own([[540, 134], [533.6, 79.7], [517, 23], [521.5, 21.6], [538.5, 79], [545.4, 134]]), .0250, k.dark, boxed);
  k.side('magazine-floorplate', own([[514.6, 24.4], [515.4, 19.6], [578.4, -.2], [585, .6], [587, 5], [585.4, 11], [518, 31]]), .0275, k.dark, boxed);
  k.box('magazine-top-round', .008, .006, .036, 0, .003, -.004, k.brass, boxed);
  // A plain stack for the guns whose rounds are not counted: a figure's, or one lying about.
  k.side('magazine-rounds', own([[552, 140], [551, 132], [543, 80], [530, 28], [566, 17], [584, 70], [593, 120], [594, 140]]), .016, k.brass, boxed);
  for (const s of [-1, 1]) for (const [px, py] of [[566, 108], [556, 58]] as const) { const [z, up] = own([[px, py]])[0]; k.box('magazine-lug', .0050, .0120, .0100, s * .0135, up, z, k.smoke, boxed); }
  k.twinDrum('drum', k.variant('twin-drum', ['mg'], magazine));
  k.socket('muzzle', 0, y, muzzle('rifle')); k.socket('eject', .032, g36(0, 222)[1], g36(600, 0)[0]);
}

function buildMg4(k: Kit) {
  const { axisY: y, sightHeight: sightY } = ENEMY_WEAPON_LAYOUT['mg4-inspired'];
  k.side('receiver', [[.10, .165], [.10, .258], [-.20, .258], [-.20, .17], [-.02, .165]], .08, k.steel);
  for (const sideX of [-1, 1]) {
    k.box('receiver-panel', .004, .05, .22, sideX * .041, .215, -.05, k.dark);
    for (const z of [-.13, -.02, .06]) k.crosswise('receiver-pin', .004, .088, 0, .2, z, k.edge);
  }
  k.side('trigger-housing', [[.11, .166], [.11, .14], [-.04, .14], [-.06, .166]], .06);
  lowerGroup(k, .08, .14);
  k.box('charging-handle', .03, .012, .02, .052, .225, -.10, k.edge);
  k.box('charging-track', .004, .008, .12, .041, .225, -.07, k.dark);
  k.box('ejection-port', .05, .004, .06, 0, .163, -.04, k.dark);

  // Feed cover, hinged at its front edge so its rear lifts on a belt change.
  const cover = new THREE.Group(); cover.name = 'mg4-inspired__feed-cover'; cover.position.set(0, .258, -.19); k.root.add(cover);
  k.box('cover-shell', .086, .022, .25, 0, .011, .125, k.steel, cover);
  for (const sideX of [-1, 1]) k.box('cover-rib', .006, .005, .2, sideX * .022, .024, .12, k.edge, cover);
  k.box('cover-latch', .03, .012, .014, 0, .01, .245, k.dark, cover);
  k.crosswise('cover-hinge', .007, .094, 0, .262, -.19, k.edge);
  k.box('feed-port', .012, .03, .07, -.045, .232, -.05, k.dark);

  // Rear aperture behind the cover; the front post rides on whichever barrel is fitted.
  const rearZ = .078;
  k.box('rear-sight-foot', .05, .012, .03, 0, .264, rearZ, k.steel);
  k.box('rear-sight-pedestal', .03, sightY - .019 - .27, .018, 0, (sightY - .019 + .27) / 2, rearZ, k.dark);
  const ring = new THREE.Shape(); ring.absarc(0, 0, .02, 0, Math.PI * 2, false);
  const opening = new THREE.Path(); opening.absarc(0, 0, .013, 0, Math.PI * 2, true); ring.holes.push(opening);
  k.mesh('rear-sight', new THREE.ExtrudeGeometry(ring, { depth: .006, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 1, curveSegments: 28 }), k.dark, 0, sightY, rearZ - .003);
  const frontSight = (parent: THREE.Object3D, z: number) => {
    k.cylinder('front-sight-base', .017, .022, 0, y, z, k.steel, parent);
    k.box('front-sight-post', .012, sightY - y - .012, .012, 0, (sightY + y) / 2 - .008, z, k.dark, parent);
    k.box('front-sight-blade', .0035, .014, .004, 0, sightY - .007, z, k.dark, parent);
    for (const sideX of [-1, 1]) k.box('front-sight-ear', .004, .03, .012, sideX * .013, sightY - .01, z, k.steel, parent);
  };

  k.side('stock', [[.10, .25], [.40, .235], [.43, .228], [.43, .10], [.40, .098], [.24, .16], [.10, .17]], .04, k.polymer, k.root,
    [[[.15, .232], [.39, .222], [.40, .215], [.40, .12], [.38, .118], [.25, .172], [.15, .18]]]);
  k.box('butt-pad', .042, .135, .012, 0, .164, .435, k.rubber);
  k.side('handguard', [[-.20, .21], [-.33, .205], [-.335, .165], [-.20, .16]], .07);

  const barrel = (name: string, configs: string[], end: number, radius: number, sightZ: number) => {
    const group = k.variant(name, configs), length = -.20 - end;
    k.cylinder('barrel', radius, length, 0, y, -.20 - length / 2, k.steel, group);
    const gas = Math.min(.24, length - .09);
    k.cylinder('gas-tube', .009, gas, 0, .183, -.20 - gas / 2, k.steel, group);
    k.box('gas-block', .03, .05, .03, 0, .195, -.20 - gas, k.dark, group);
    // The barrel's carry handle folds flat, below the sight line.
    // Its own node, hinged on the barrel, so it can lift and rattle.
    const handle = new THREE.Group(); handle.name = 'mg4-inspired__carry-handle'; handle.position.set(0, y + radius, -.31); group.add(handle);
    const lift = .268 - y - radius;
    for (const z of [.02, -.02]) k.rod('barrel-handle-post', new THREE.Vector3(0, 0, z), new THREE.Vector3(.04, lift, z), .005, k.steel, handle);
    k.rod('barrel-handle-grip', new THREE.Vector3(.04, lift, .025), new THREE.Vector3(.04, lift, -.025), .009, k.polymer, handle);
    frontSight(group, sightZ);
    return group;
  };
  k.flashHider('flash-hider', .016, .045, -.665, barrel('barrel-standard', ['standard'], -.62, .0115, -.56));
  k.flashHider('flash-hider', .016, .045, -.535, barrel('barrel-short', ['short'], -.49, .0115, -.445));
  const heavy = barrel('barrel-heavy', ['heavy'], -.63, .0145, -.57);
  for (let i = 0; i < 5; i++) k.cylinder('barrel-flute', .0152, .005, 0, y, -.37 - i * .035, k.dark, heavy);
  k.flashHider('flash-hider', .017, .045, -.675, heavy);

  // Belt box hung under the left of the receiver; the heavier variant carries the bigger one.
  const magazine = new THREE.Group(); magazine.name = 'mg4-inspired__magazine'; magazine.position.set(-.055, .085, -.04); k.root.add(magazine);
  const ammoBox = (name: string, configs: string[], w: number, h: number, d: number) => {
    const group = k.variant(name, configs, magazine);
    k.box('ammo-box', w, h, d, 0, -h / 2 + .06, 0, k.polymer, group);
    k.box('ammo-box-lid', w + .006, .01, d + .006, 0, .062, 0, k.steel, group);
    for (const z of [-d * .3, d * .3]) k.box('ammo-box-rib', w + .004, h * .7, .006, 0, -h / 2 + .06, z, k.dark, group);
    k.box('ammo-box-catch', .02, .024, .008, 0, .04, d / 2 + .004, k.edge, group);
  };
  ammoBox('box-100', ['standard', 'short'], .09, .13, .16);
  ammoBox('box-200', ['heavy'], .1, .17, .2);
  const belt = new THREE.Group(); belt.name = 'mg4-inspired__feed-belt'; k.root.add(belt);
  for (let i = 0; i < 6; i++) {
    const t = i / 5, x = THREE.MathUtils.lerp(-.07, -.057, t), yy = THREE.MathUtils.lerp(.152, .232, t) + Math.sin(t * Math.PI) * .01;
    const round = new THREE.Group(); round.name = 'mg4-inspired__belt-round'; round.position.set(x, yy, 0); belt.add(round);
    k.cylinder('belt-case', .0045, .042, 0, 0, -.05, k.brass, round);
    const tip = k.mesh('belt-projectile', new THREE.ConeGeometry(.0038, .016, 10), k.copper, 0, 0, -.079, round); tip.rotation.x = -Math.PI / 2;
    k.box('belt-link', .012, .004, .016, 0, .0045, -.046, k.dark, round);
  }
  k.socket('muzzle', 0, y, -.665); k.socket('eject', .045, .2, -.04);
}
