import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeStaticParts } from './weapon-part-merge';
import { traceKit, type Traced } from './traced-parts';
import { openPort } from './weapon-action';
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

/**
 * The XM8's integrated sighting module, sat on the front of the carry handle:
 * a squared body with a round window cut through it, a rubber eyepiece, a
 * hood round the front glass, a laser pod on the right with its two emitters,
 * and the battery cap on the left. weapon-optics fits the glass and the dot.
 */
function integratedSightingModule(k: Kit, parent: THREE.Object3D) {
  const { height: y, radius } = ENEMY_WEAPON_LAYOUT['xm8-inspired'].configs.carbine.optic, front = -.062, rear = .030, rearRadius = radius - .0022;
  k.section('ism-body', k.rounded(0, y - .0005, .044, .0385, .010), front, rear, k.polymer, [k.circle(0, y, radius + .0006, 64)], parent);
  // The tunnel opens towards the front, so its rim frames the glass; seen from inside, so an open double-sided wall rather than a tube's outward faces.
  k.mesh('ism-liner', new THREE.CylinderGeometry(rearRadius, radius + .0004, rear - front - .002, 64, 1, true), k.interior, 0, y, (front + rear) / 2, parent).rotation.x = Math.PI / 2;
  k.tube('ism-shade', radius + .0026, radius + .0010, .018, y, front - .008, k.rubber, parent, 40);
  k.tube('ism-eyepiece', radius + .0014, rearRadius, .013, y, rear + .006, k.rubber, parent, 40);
  for (const [z, x] of [[-.004, -.008], [-.018, .008]] as const) k.box('ism-button', .009, .003, .009, x, y + .0188, z, k.rubber, parent);
  k.crosswise('ism-battery-cap', .0085, .005, -.0235, y - .002, -.030, k.dark, parent);
  k.box('ism-laser-pod', .013, .019, .062, .0265, y - .006, -.030, k.polymer, parent);
  for (const dy of [.0045, -.0045]) k.cylinder('ism-laser-window', .0034, .003, .0265, y - .006 + dy, front + .001, k.lens, parent);
}

/**
 * The sharpshooter's 3.5x telescope in place of the ISM: a rail along the
 * carry handle, two rings, a straight tube with turrets at its middle, a bell
 * at each end, and a rubber eyecup. The objective is dark glass seen from the
 * front; weapon-optics fits the live picture to the eyepiece.
 */
function sharpshooterScope(k: Kit, parent: THREE.Object3D) {
  const { height: y, lens, radius } = ENEMY_WEAPON_LAYOUT['xm8-inspired'].configs.sharpshooter.optic;
  const top = .2725, objective = -.165;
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

/** A cocking lever that lies forward along the top of the gun and swings out to the hand from a pivot at its rear end, on the bolt. */
function swingHandle(k: Kit, w: number, h: number, y: number, z: number, long: number) {
  const handle = new THREE.Group(), lever = new THREE.Group(); handle.name = `${k.id}__charging-handle`; lever.name = `${k.id}__charging-lever`; handle.position.set(0, y, z); k.root.add(handle); handle.add(lever);
  k.box('lever', w, h, long, 0, 0, -long / 2, k.dark, lever); k.cylinder('lever-pivot', w * .55, h * 1.2, 0, 0, 0, k.steel, lever, 14).rotation.set(0, 0, 0);
}

/** The XM8 is traced from its maker's side photo scaled to the published 838 mm, in millimetres back from the carbine's muzzle and up from the bore (docs/ARMORY.md). */
function buildXm8(k: Kit) {
  const layout = ENEMY_WEAPON_LAYOUT['xm8-inspired'], { axisY: y } = layout;
  const t = traceKit(k.root, k.id, { muzzle: layout.configs.carbine.muzzle, bore: y });
  k.polymer.color.set('#545240'); k.polymer.userData.grain = .4; k.smoke.color.set('#3c4138'); k.smoke.opacity = .86;
  // One smooth shell: the stock's tube, the receiver over the grip and the magazine well, with the sight's tower rising out of it.
  t.side('receiver', [[724, 10.5], [713, -35], [580, -35], [568, -38], [561, -45], [559, -54], [518, -54], [514, -49], [508, -46], [460, -46], [458, -77], [376, -61], [376, -52], [372, -43], [364, -38.5], [336, -38.5], [336, 27], [572, 27], [578, 10.5]], .044, k.polymer, { round: .004 });
  t.side('receiver-belly', [[545, -40], [500, -46], [460, -46], [458, -76.5], [376, -60.5], [378, -44], [366, -37], [350, -30], [540, -30]], .040, k.polymer, { round: .003 });
  t.side('sight-tower', [[578, 8], [566, 44], [561, 53], [557, 73], [463, 73], [457, 58], [451, 24], [451, 8]], .040, k.polymer, { round: .004, narrow: .86 });
  t.side('cheek-piece', [[725, 21], [690, 23], [660, 27.5], [630, 34], [600, 42.5], [586, 46.5], [562, 46.5], [577, 9.5], [725, 9.5]], .037, k.rubber, { round: .005, narrow: .8 });
  integratedSightingModule(k, k.variant('ism', ['carbine', 'compact', 'automatic']));
  sharpshooterScope(k, k.variant('telescope', ['sharpshooter']));
  swingHandle(k, .0135, .0085, t.up(372, 31.5), t.z(372), .066); t.box('charging-bar', .0135, .0085, .084, 413, 31.5, k.dark, { parent: k.root.getObjectByName('xm8-inspired__charging-handle')! }).position.sub(new THREE.Vector3(0, t.up(372, 31.5), t.z(372))); t.box('charging-track', .024, .003, .19, 392, 27.6, k.polymer);
  for (const s of [-1, 1]) {
    t.box('port-frame', .002, .021, .088, 418, 1.5, k.polymer, { x: s * .0220 }); t.box('shell-seam', .0014, .0022, .11, 404, -5.8, k.dark, { x: s * .0222 });
    t.side('selector', [[540, -26], [529, -25.5], [524, -18], [515, -16.5], [510, -22], [511, -30], [517, -33], [541, -32.5]], .003, k.dark, { x: s * .0228, round: .0008 });
    t.pin('stock-pin', .003, .002, 591.5, 0, k.dark, { x: s * .0222 }); t.pin('sight-bolt', .0062, .004, 524, 62.5, k.dark, { x: s * .0182 });
  }
  t.side('deflector', [[471, 11], [463, 11], [462, -9], [469, -10]], .006, k.polymer, { x: .0232, round: .001 }); t.box('port-blank', .0026, .013, .070, 418, 1, k.dark, { x: -.0222 });
  // The grip leans well back and ends in a rubber foot; the guard is one piece with the magazine catch behind it.
  t.grip('pistol-grip', [[-42, 512, 560, .0152], [-58, 514.5, 560.5, .0154], [-72, 516.5, 567, .0157], [-86, 522, 575.5, .0160], [-102, 531.5, 586, .0164], [-118, 541, 596.5, .0167], [-130, 547.5, 605, .0168]], k.polymer);
  t.grip('grip-foot', [[-119, 543, 595, .0168], [-128, 545.5, 604, .0176], [-137, 548.5, 616, .0180], [-142.5, 549.5, 619, .0180], [-149, 556, 607, .0170], [-155, 566, 587, .0140]], k.rubber);
  t.side('trigger-guard', [[520, -45], [519, -66], [514, -76], [506, -82], [490, -83], [470, -80], [458, -77], [458, -45]], .0125, k.polymer, { round: .001, holes: [[[515, -50], [515, -64], [511, -73], [504, -78.5], [490, -79.5], [478, -77.5], [467, -73], [467, -48], [511, -48]]] });
  t.side('trigger', [[509, -46], [506, -58], [505, -68], [500, -76], [495, -79.5], [493.6, -78.6], [498, -70], [499.4, -60], [494, -46]], .0076, k.dark, { round: .001 });
  t.side('magazine-release', [[459, -77], [457, -103], [452, -104], [447, -78], [452, -75]], .0085, k.dark, { round: .001 }); t.side('bolt-catch', [[488, -82], [488, -86], [480, -86.8], [461, -82.4], [460, -78], [470, -78]], .0125, k.dark, { round: .001 });

  // The stock slides on its tube: right out for all but the compact, which carries it pushed home.
  for (const [name, configs, home] of [['stock-full', ['carbine', 'sharpshooter', 'automatic'], 0], ['stock-short', ['compact'], 66]] as const) {
    const parent = k.variant(name, configs), at = (points: readonly Traced[]) => points.map(([px, py]) => [px - home, py] as const);
    t.side('stock', at([[806, 18.5], [716, 18.5], [712, 6], [712, -30.5], [792, -30.5], [797, -38], [812, -96], [822, -96], [823, 8]]), .035, k.polymer, { parent, round: .004 });
    t.side('butt-pad', at([[837.6, 21], [834, 27], [829, 28.4], [821, 24.6], [812, 22.2], [801, 22], [803, 10.4], [812, 9.6], [819, 5], [823, -10], [822, -60], [817, -84], [811, -99], [814, -104.6], [831, -104.6], [836.6, -101], [836, -84], [831.4, -52], [832, -22], [835, 4]]), .040, k.rubber, { parent, round: .004 });
    for (let i = 0; i < 5; i++) { const px = 790 - i * 11.6 - home; t.side('stock-groove', [[px, 0], [px + 2, 0], [px - 4, -23], [px - 6, -23]], .0356, k.dark, { parent, round: .0004 }); }
  }
  const riser = k.variant('cheek-riser', ['sharpshooter']);
  t.side('cheek-riser', [[716, 20], [716, 36], [710, 40], [610, 47], [600, 44], [604, 36]], .034, k.polymer, { parent: riser, round: .004 });

  // The bridge from the sight runs down into the handguard as one sweep. Everything ahead of its opening is drawn out or in for the other barrels.
  const handguard = (name: string, configs: readonly string[], nose: number) => {
    const parent = k.variant(name, configs), stretch = (262 - nose) / (262 - 55), at = (points: readonly Traced[]) => points.map(([px, py]) => [px >= 262 ? px : 262 - (262 - px) * stretch, py] as const);
    const vents = [[261, 234], [227, 199], [192, 164], [157.5, 129]].map(([back, front], i) => at([[back, 36.6 - i], [front, 36 - i], [front, 28.6 - i * .5], [back - 3, 29.6 - i * .5]]));
    t.side('handguard', at([[466, 70.6], [420, 71], [380, 70.2], [340, 68.6], [300, 66.4], [260, 63], [220, 58], [180, 51.6], [140, 42.8], [100, 32.8], [86, 27.6], [77, 20], [70, 10], [62, -4], [55, -21], [55.4, -24.5], [76, -24.5], [85, -5], [92, -1.5], [338, -1.5], [338, 27], [284, 27], [275, 29.6], [268, 37], [261.6, 57.6], [300, 61], [380, 63.6], [466, 64]]), .050, k.polymer, { parent, round: .0028, narrow: .5, holes: vents });
    t.side('handguard-skirt', at([[338, 27], [300, 27], [110, 22], [82, 14], [66, -6], [60, -22], [77, -23], [86, -4], [338, -1]]), .0505, k.polymer, { parent, round: .004, narrow: .9 });
    t.side('handguard-grip', at([[336, -40], [319, -7], [312, -1.8], [92, -1.8], [84, -6], [75, -27]]), .049, k.rubber, { parent, round: .006 });
    const ribs = Math.round(11 * stretch); for (let i = 0; i < ribs; i++) { const px = 296 - i * (296 - (262 - (262 - 92) * stretch)) / Math.max(1, ribs - 1), foot = -31 + (296 - px) * .035 / stretch; t.side('grip-rib', [[px + 3, -11], [px, -11], [px + 5, foot], [px + 9, foot]], .0502, k.dark, { parent, round: .0006 }); }
    for (const px of [243, 164]) t.pin('handguard-bolt', .0058, .0510, at([[px, 10.5]])[0][0], 10.5, k.dark, { parent });
    return parent;
  };
  const front = (config: keyof typeof layout.configs) => Math.round((layout.configs[config].muzzle - layout.configs.carbine.muzzle) * 1000);
  const barrel = (parent: THREE.Object3D, config: keyof typeof layout.configs, nose: number, radius: number) => { t.tube('barrel', radius, front(config) + 38, nose + 40, k.steel, { parent }); };
  const carbine = handguard('handguard-carbine', ['carbine'], 55), compact = handguard('handguard-compact', ['compact'], 128), marksman = handguard('handguard-long', ['sharpshooter'], -40), automatic = handguard('handguard-long', ['automatic'], -40);
  barrel(carbine, 'carbine', 55, .0080); t.birdcage('flash-hider', .0102, front('carbine'), front('carbine') + 46, 5, k.steel, k.dark, { parent: carbine, reach: .86 });
  barrel(compact, 'compact', 128, .0080); t.birdcage('flash-hider', .0102, front('compact'), front('compact') + 40, 5, k.steel, k.dark, { parent: compact, reach: .86 });
  barrel(marksman, 'sharpshooter', -40, .0086); t.birdcage('muzzle-brake', .0112, front('sharpshooter'), front('sharpshooter') + 46, 5, k.steel, k.dark, { parent: marksman, reach: .86 });
  barrel(automatic, 'automatic', -40, .0100); t.birdcage('flash-hider', .0112, front('automatic'), front('automatic') + 46, 5, k.steel, k.dark, { parent: automatic, reach: .86 });
  for (let i = 0; i < 4; i++) t.tube('barrel-flute', .0105, -136 + i * 18, -132 + i * 18, k.dark, { parent: automatic });

  const magazine = new THREE.Group(); magazine.name = 'xm8-inspired__magazine'; magazine.position.set(0, .143, t.z(409)); k.root.add(magazine);
  const m = traceKit(k.root, k.id, { muzzle: layout.configs.carbine.muzzle - t.z(409), bore: y - .143 });
  const box = (name: string, configs: readonly string[], cut: number) => {
    const group = k.variant(name, configs, magazine);
    const rows = ([[-50, 377, 441], [-64, 377, 441], [-90, 373, 438.6], [-115, 367.4, 433.8], [-140, 360.4, 428.4], [-163, 354, 422.4]] as const).filter(([py]) => py >= cut), [foot, front, back] = rows[rows.length - 1];
    const body = m.side('magazine-body', [...rows.map(([py, , b]) => [b, py] as const), [back - 3, foot - 15], ...rows.map(([py, f]) => [f, py] as const).reverse()], .0232, k.smoke, { parent: group, round: .0016 });
    body.userData.rounds = cut < -160 ? { z: .004, curve: -.019, travel: .098, capacity: 30 } : { z: .004, curve: -.007, travel: .050, capacity: 20 };
    m.side('magazine-rounds', [...rows.map(([py, , b]) => [b - 8, py] as const), [back - 11, foot - 9], ...rows.map(([py, f]) => [f + 9, py] as const).reverse()], .015, k.brass, { parent: group, round: .001 });
    m.side('magazine-floorplate', [[back - .5, foot - 13], [back - 2, foot - 24], [back - 9, foot - 25.5], [front - 1.4, foot - 7], [front - 1, foot + 1]], .0265, k.dark, { parent: group, round: .0015 });
    m.box('magazine-top-round', .008, .006, .036, 405, -49, k.brass, { parent: group });
    for (const s of [-1, 1]) for (const [px, py] of [[411, -86], [397, -148]] as const) if (py > cut) m.pin('magazine-stud', .0036, .003, px, py, k.smoke, { x: s * .0126, parent: group });
  };
  box('magazine-30', ['carbine', 'compact'], -170); box('magazine-20', ['sharpshooter'], -120);
  k.twinDrum('drum', k.variant('twin-drum', ['automatic'], magazine));
  k.socket('muzzle', 0, y, layout.configs.carbine.muzzle); k.socket('eject', .032, t.up(418, 2), t.z(418));
  openPort(k.root, k.id, { x: .0238, y: t.up(420, 1), z: t.z(420), length: .078, height: .0155, steel: k.steel, dark: k.dark }, { stroke: .075, lock: .068, handle: true });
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
  box('brass-deflector', .008, .018, .013, .0268, 634, 208.5, k.polymer);
  for (const s of [-1, 1]) {
    k.crosswise('selector', .0074, .0024, s * .0262, ...(([z, up]) => [up, z] as const)(g36(684, 184)), k.dark);
    const lever = box('selector-lever', .0026, .0052, .0240, s * .0276, 693, 183, k.edge); lever.rotation.x = .1;
    pin('receiver-pin', .0040, .0535, 623, 168); pin('receiver-pin', .0036, .0535, 731, 191);
  }
  { const [z, up] = g36(532, 230.4); swingHandle(k, .010, .0062, up, z, .078); }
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
  openPort(k.root, k.id, { x: .0266, y: g36(0, 208.5)[1], z: g36(600, 0)[0], length: .056, height: .0175, steel: k.steel, dark: k.dark }, { stroke: .075, lock: .068, handle: true });
  k.socket('muzzle', 0, y, muzzle('rifle')); k.socket('eject', .032, g36(0, 222)[1], g36(600, 0)[0]);
}

/** The MG4 is traced from a photo of the whole gun scaled to the published 1,030 mm, in millimetres back from the muzzle and up from the bore (docs/ARMORY.md). */
function buildMg4(k: Kit) {
  const layout = ENEMY_WEAPON_LAYOUT['mg4-inspired'], { axisY: y, sightHeight: sightY } = layout;
  const t = traceKit(k.root, k.id, { muzzle: layout.configs.standard.muzzle, bore: y }), sight = (sightY - y) * 1000;
  k.steel.color.set('#2c3236'); k.polymer.color.set('#22272a'); k.polymer.userData.grain = .4;
  const pouch = new THREE.MeshStandardMaterial({ name: 'Belt pouch polymer', color: '#34362a', roughness: .96 });

  // Receiver: a long stamped box with two raised strips and a recess between them, and the trunnion block at its tail.
  t.side('receiver', [[830, 20], [822, 26], [500, 26], [496, 9], [246, 8], [246, -34], [258, -37], [262, -48], [830, -48]], .046, k.steel);
  for (const s of [-1, 1]) {
    t.box('receiver-strip', .003, .0125, .570, 531, -4, k.steel, { x: s * .0240 }); t.box('receiver-strip', .003, .0095, .570, 531, -33, k.steel, { x: s * .0240 });
    t.box('receiver-recess', .0012, .0135, .560, 531, -19, k.dark, { x: s * .0232 }); t.box('receiver-seam', .0014, .0020, .30, 660, 6.6, k.dark, { x: s * .0232 });
    t.pin('trunnion', .0072, .003, 808, 11, k.edge, { x: s * .0240 }); t.box('fore-slot', .0014, .0060, .024, 294, -16.5, k.dark, { x: s * .0236 });
    t.side('housing-plate', [[656, -39], [656, -68], [651, -74], [638, -74], [633.5, -68], [633.5, -39]], .003, k.steel, { x: s * .0200, round: .0008 }); t.pin('housing-pin', .0058, .003, 646, -65, k.dark, { x: s * .0212 });
    t.side('selector', [[757, -71], [755, -67], [741, -66], [734, -59], [727, -58], [722, -64], [729, -73], [737, -74]], .0026, k.edge, { x: s * .0184, round: .0006 });
  }
  t.side('trigger-housing', [[799, -46], [799, -58], [791, -67], [770, -75], [755, -80], [749, -90], [702, -90], [695, -80], [684, -77.5], [633, -77.5], [633, -46]], .035, k.polymer, { round: .003 });
  t.grip('pistol-grip', [[-76, 696, 750, .0148], [-92, 702, 750, .0150], [-106, 703.6, 753, .0154], [-122, 708, 763, .0159], [-140, 716.5, 776.5, .0164], [-158, 725.5, 789.5, .0168], [-171, 732, 798, .0170], [-178, 734.5, 777, .0165], [-185, 732.5, 754, .0155], [-191, 733, 739, .0120]], k.polymer);
  t.side('trigger-guard', [[705, -86], [705, -113], [698, -118], [655, -119], [644, -115], [637, -106], [633.5, -90], [633.5, -76], [705, -76]], .0135, k.polymer, { round: .001, holes: [[[699.5, -90], [702, -104], [699, -112], [655, -113], [646, -110], [640, -101], [639.6, -87], [644, -81], [690, -80.5]]] });
  t.side('trigger', [[694, -78], [692, -94], [688, -105], [681, -111], [673, -112], [678, -106], [681, -97], [680, -88], [674, -78]], .0090, k.dark, { round: .001 });
  t.box('ejection-port', .030, .0016, .056, 578, -48.4, k.dark);
  const handle = new THREE.Group(); handle.name = 'mg4-inspired__charging-handle'; handle.position.set(.0320, t.up(500, -1), t.z(500)); k.root.add(handle);
  k.box('handle-arm', .023, .008, .012, .0025, 0, 0, k.edge, handle); k.box('handle-grip', .008, .011, .022, .016, 0, .004, k.dark, handle);

  // Feed cover, hinged at its front edge so its rear lifts on a belt change; its sight rail goes with it.
  const cover = new THREE.Group(); cover.name = 'mg4-inspired__feed-cover'; cover.position.set(0, t.up(507, 30), t.z(507)); k.root.add(cover);
  const c = traceKit(k.root, k.id, { muzzle: layout.configs.standard.muzzle - t.z(507), bore: y - t.up(507, 30) });
  c.side('cover-shell', [[771, 15], [771, 36.5], [520, 38], [510, 34], [508, 24], [516, 15]], .058, k.steel, { parent: cover, round: .003, narrow: .78 }); c.rail('cover-rail', 516, 748, 38, 'up', k.dark, { parent: cover });
  for (const s of [-1, 1]) c.box('cover-rib', .0014, .0030, .22, 640, 24, k.dark, { x: s * .0268, parent: cover });
  c.side('cover-latch', [[779, 33], [778, 42], [774, 43.5], [757, 38], [757, 28], [776, 27]], .026, k.dark, { parent: cover, round: .001 });
  t.box('feed-tray', .066, .0070, .150, 592, 12, k.steel); t.box('feed-port', .010, .018, .070, 566, 20, k.dark, { x: -.0245 });
  t.side('front-block', [[512, 39], [503, 40.5], [497, 34], [455, 34], [455, 6], [512, 6]], .044, k.steel); t.pin('front-block-pin', .0105, .049, 472, 18, k.edge); t.pin('cover-hinge', .0046, .052, 505, 34, k.edge);
  t.side('barrel-lever', [[470, 9], [456, 9], [430, -9], [424, -8], [421, -2], [432, 10], [452, 24], [470, 26]], .004, k.steel, { x: .0240, round: .001 });

  // Folding stock: a deep hollow comb, a stepped toe, three raised ribs and a hinge down its left side.
  t.side('stock', [[1027, 20], [1021, 26], [1000, 28.5], [988, 26.5], [970, 19], [950, 12.5], [930, 9], [905, 7.4], [880, 8.6], [858, 12.6], [842, 18], [833, 21], [833, -52], [838, -58], [920, -59], [928, -62], [931, -68], [931, -82], [934, -89.5], [941, -93], [1010, -104], [1021, -104], [1027, -98]], .038, k.polymer, { round: .006 });
  t.side('butt-pad', [[1030, 17], [1025, 24], [1017, 27], [1009, 27.6], [1008, -103.6], [1021, -105.4], [1028, -99], [1030.6, -86], [1027, -22]], .0405, k.rubber, { round: .004 });
  for (const px of [1001, 984, 967]) for (const s of [-1, 1]) t.box('stock-rib', .003, .057, .0062, px, -41 - (1001 - px) * .02, k.polymer, { x: s * .0186 });
  t.side('hinge-plate', [[846, -8], [846, -42], [826, -42], [826, -8]], .040, k.steel); t.post('stock-hinge', .0072, 836.5, -52, 20, k.steel, { x: -.0205 }); t.post('hinge-barrel', .0092, 836.5, -39, 8, k.dark, { x: -.0205 });

  // Handguard: two moulded shells with slanted grooves and a hand stop behind them, the legs lying folded in the channel beneath.
  t.side('handguard', [[314.5, 5], [320, 7], [408, 7], [414, -4], [427, -23], [441, -34], [460, -38], [492, -39], [497, -44], [496.6, -86], [492.4, -86], [490, -58], [485, -51], [472, -49.6], [461, -56], [456.6, -72], [450, -80], [426, -80], [416, -74], [400, -70], [331, -69.4], [320, -64], [315, -52]], .054, k.polymer, { round: .006 });
  for (let i = 0; i < 6; i++) { const px = 326 + i * 17, foot = i === 0 ? -37 : -63; for (const s of [-1, 1]) t.side('handguard-groove', [[px, -8], [px + 2.6, -9], [px + 2.6 + (-9 - foot) * .60, foot], [px - .4 + (-9 - foot) * .60, foot]], .0010, k.dark, { x: s * .0269, round: .0003 }); }
  for (const s of [-1, 1] as const) t.rail('side-rail', 246, 313, 2, s, k.dark, { x: s * .0200 });
  t.side('gas-block', [[226, 14], [200, 14], [198, 8], [198, -20], [197, -38], [212, -39], [217, -44], [226, -44]], .025, k.steel); t.tube('gas-tube', .0105, 224, 252, k.steel, { y: -29 }); t.tube('barrel-root', .0108, 225, 250, k.steel);
  t.side('leg-pivot', [[262, -38], [246, -38], [243, -52], [232, -54], [226, -62], [236, -66], [262, -62]], .024, k.steel);

  // Rear peep behind the cover. The front post folds up off the gas block, between two ears.
  t.box('rear-sight-foot', .028, .0070, .026, 792, 28.5, k.steel); for (const side of [-1, 1]) t.pin('rear-sight-knob', .0062, .0040, 792, 34, k.dark, { x: side * .0130 });
  const leaf = new THREE.Shape(([[-.0105, -.041], [.0105, -.041], [.0105, .002], [.0085, .0085], [.004, .0112], [-.004, .0112], [-.0085, .0085], [-.0105, .002]] as const).map(([x, at]) => new THREE.Vector2(x, at)));
  const opening = new THREE.Path(); opening.absarc(0, 0, .0066, 0, Math.PI * 2, true); leaf.holes.push(opening);
  t.mesh('rear-sight', new THREE.ExtrudeGeometry(leaf, { depth: .0034, bevelEnabled: true, bevelSize: .0005, bevelThickness: .0005, bevelSegments: 1, curveSegments: 28 }), k.dark).position.set(0, sightY, t.z(792) - .0017);
  t.side('front-sight-base', [[227, 12], [226, 20], [222, 30], [226, 36], [225, 52], [208, 52], [207, 17], [200, 12]], .0135, k.steel, { round: .001 });
  for (const s of [-1, 1]) t.side('front-sight-ear', [[225, 50], [225, 60], [222, 69], [217, 75], [212, 74], [207, 66], [208, 50]], .0026, k.steel, { x: s * .0070, round: .0006 });
  t.box('front-sight-blade', .0028, (sight - 50) / 1000, .0030, 215, (sight + 50) / 2, k.dark);

  const barrel = (name: string, configs: string[], config: keyof typeof layout.configs, radius: number) => {
    const group = k.variant(name, configs), front = Math.round((layout.configs[config].muzzle - layout.configs.standard.muzzle) * 1000);
    t.tube('barrel', radius * .86, front + 48, 200, k.steel, { parent: group, taper: radius });
    t.birdcage('flash-hider', .0112, front, front + 45, 5, k.steel, k.dark, { parent: group, reach: .56 }); t.tube('flash-hider-collar', .0118, front + 45, front + 53, k.steel, { parent: group });
    // The barrel's carry handle folds out to the right, below the sight line. Its own node, hinged on the barrel, so it can lift and rattle.
    const grip = new THREE.Group(); grip.name = 'mg4-inspired__carry-handle'; grip.position.set(.014, t.up(441, 16), t.z(441)); group.add(grip);
    k.rod('barrel-handle-post', new THREE.Vector3(0, 0, 0), new THREE.Vector3(.036, .016, 0), .0062, k.dark, grip);
    k.rod('barrel-handle-grip', new THREE.Vector3(.040, .017, -.010), new THREE.Vector3(.043, .018, .098), .0098, k.polymer, grip);
    for (let i = 0; i < 4; i++) k.rod('barrel-handle-ridge', new THREE.Vector3(.0408 + i * .0005, .0172, .012 + i * .022), new THREE.Vector3(.0411 + i * .0005, .0173, .022 + i * .022), .0106, k.polymer, grip);
    return group;
  };
  barrel('barrel-standard', ['standard'], 'standard', .0100); barrel('barrel-short', ['short'], 'short', .0100);
  const heavy = barrel('barrel-heavy', ['heavy'], 'heavy', .0132); for (let i = 0; i < 5; i++) t.tube('barrel-flute', .0137, 72 + i * 25, 76 + i * 25, k.dark, { parent: heavy });

  // The belt hangs in a soft pouch under the left of the feed tray; the heavier variant carries the bigger one.
  const magazine = new THREE.Group(); magazine.name = 'mg4-inspired__magazine'; magazine.position.set(-.052, .085, t.z(568)); k.root.add(magazine);
  const p = traceKit(k.root, k.id, { muzzle: layout.configs.standard.muzzle - t.z(568), bore: y - .085 });
  const bag = (name: string, configs: string[], w: number, low: number, long: number) => {
    const parent = k.variant(name, configs, magazine), shape = (points: readonly Traced[]) => points.map(([px, py]) => [568 + (px - 568) * long, py < -40 ? -40 + (py + 40) * low : py] as const);
    p.side('ammo-box', shape([[604, 6], [610, -20], [628, -34], [629, -80], [626, -140], [614, -156], [610, -178], [600, -188], [520, -191], [510, -184], [514, -150], [516, -30], [511, 6]]), w, pouch, { parent, round: .009 });
    p.side('ammo-box-flap', shape([[608, 8], [612, -28], [604, -66], [560, -78], [524, -70], [514, -30], [508, 8]]), w + .004, pouch, { parent, round: .006 });
    p.side('ammo-box-strap', shape([[574, -30], [582, -80], [574, -150], [566, -178], [556, -178], [562, -150], [568, -80], [562, -30]]), w + .006, k.dark, { parent, round: .0015 });
    p.box('ammo-box-clip', w * .7, .010, .062, 560, 9, k.steel, { parent });
  };
  bag('box-100', ['standard', 'short'], .054, 1, 1); bag('box-200', ['heavy'], .066, 1.16, 1.14);
  const belt = new THREE.Group(); belt.name = 'mg4-inspired__feed-belt'; k.root.add(belt);
  for (let i = 0; i < 6; i++) {
    const along = i / 5, x = THREE.MathUtils.lerp(-.060, -.0340, along), up = THREE.MathUtils.lerp(5, 21, Math.sin(along * Math.PI / 2));
    const round = new THREE.Group(); round.name = 'mg4-inspired__belt-round'; round.position.set(x, t.up(566, up), t.z(566) + .054); belt.add(round);
    k.cylinder('belt-case', .0045, .042, 0, 0, -.05, k.brass, round);
    const tip = k.mesh('belt-projectile', new THREE.ConeGeometry(.0038, .016, 10), k.copper, 0, 0, -.079, round); tip.rotation.x = -Math.PI / 2;
    k.box('belt-link', .012, .004, .016, 0, .0045, -.046, k.dark, round);
  }
  k.socket('muzzle', 0, y, layout.configs.standard.muzzle); k.socket('eject', .030, t.up(578, -44), t.z(578));
}
