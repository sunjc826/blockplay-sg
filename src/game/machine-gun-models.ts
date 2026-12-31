import * as THREE from 'three';
import { buildWeaponBipod } from './weapon-bipod';
import { mergeStaticParts } from './weapon-part-merge';
import { MACHINE_GUN_LAYOUT, type MachineGunId } from './machine-gun-layout';
import { traceKit, type Traced } from './traced-parts';

function workshop(id: MachineGunId, tone: { steel: string; edge: string; polymer: string; box: string }) {
  const layout = MACHINE_GUN_LAYOUT[id], root = new THREE.Group(); root.name = id;
  const material = (name: string, color: string, roughness: number, metalness = 0, grain?: number) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); m.name = name; if (grain !== undefined) m.userData.grain = grain; return m;
  };
  const steel = material('Metal anodised', tone.steel, .52, .5), edge = material('Machined edges', tone.edge, .38, .7), dark = material('Dark metal', '#14181a', .72, .2);
  const polymer = material('Polymer', tone.polymer, .82, 0, .4), can = material('Ammunition box polymer', tone.box, .84, .1), brass = material('Cartridge brass', '#aa8746', .42, .65), copper = material('Bullet jacket', '#80583b', .5, .6), mark = material('Sight index', '#b5b9aa', .8);
  const group = (name: string, x: number, y: number, z: number, parent: THREE.Object3D = root) => { const node = new THREE.Group(); node.name = `${id}__${name}`; node.position.set(x, y, z); parent.add(node); return node; };
  const t = traceKit(root, id, { muzzle: layout.muzzle, bore: layout.axisY });
  /** The same photo coordinates, for parts that hang from a node of their own. */
  const inside = (node: THREE.Object3D) => traceKit(root, id, { muzzle: layout.muzzle - node.position.z, bore: layout.axisY - node.position.y });
  const rod = (name: string, a: readonly [number, number, number], b: readonly [number, number, number], radius: number, m: THREE.Material, parent: THREE.Object3D = root, taper = radius) => {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), part = t.mesh(name, new THREE.CylinderGeometry(taper, radius, from.distanceTo(to), 16), m, parent);
    part.position.copy(from).add(to).multiplyScalar(.5); part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize()); return part;
  };
  const socket = (name: string, x: number, y: number, z: number) => { const node = new THREE.Object3D(); node.name = `${id}__socket_${name}`; node.position.set(x, y, z); root.add(node); };
  /** Eight rounds from the box mouth to the tray, each its own node so a reload can peel the belt out and let it hang. */
  const belt = (at: (share: number) => readonly [number, number], px: number, radius: number, length: number) => {
    const line = group('feed-belt', 0, 0, 0);
    for (let i = 0; i < 8; i++) {
      const [x, y] = at(i / 7), round = group('belt-round', x, y, t.z(px), line), shell = length * .72, nose = length - shell;
      const shoulder = t.mesh('belt-case', new THREE.LatheGeometry([[0, 0], [radius * .94, 0], [radius, .002], [radius * .95, shell * .76], [radius * .56, shell * .87], [radius * .56, shell], [0, shell]].map(([r, v]) => new THREE.Vector2(r, v)), 14), brass, round); shoulder.rotation.x = -Math.PI / 2; shoulder.position.z = length / 2;
      const tip = t.mesh('belt-projectile', new THREE.LatheGeometry([[radius * .52, 0], [radius * .5, nose * .3], [radius * .3, nose * .72], [0, nose]].map(([r, v]) => new THREE.Vector2(r, v)), 12), copper, round); tip.rotation.x = -Math.PI / 2; tip.position.z = length / 2 - shell;
      t.mesh('belt-link', new THREE.CylinderGeometry(radius * 1.13, radius * 1.13, length * .3, 12, 1, true), dark, round).rotation.x = Math.PI / 2;
    }
  };
  return { id, layout, root, t, steel, edge, dark, polymer, can, brass, mark, group, inside, rod, socket, belt };
}
type Workshop = ReturnType<typeof workshop>;

/**
 * The two machine guns. The FN MAG is traced from a photo of its left side scaled to the published 1,263 mm, in millimetres back
 * from the muzzle and up from the bore. No side-on photo of the CIS 50MG was found: it is set out from its published 1,670 mm and
 * its 1,143 mm barrel, with the rest read off two angled photos and one from above (docs/ARMORY.md).
 */
export function buildMachineGun(id: MachineGunId) {
  const root = id === 'mag-inspired' ? buildMag() : buildCis50();
  mergeStaticParts(root); root.add(buildWeaponBipod(id)!); return root;
}

function buildMag() {
  const w = workshop('mag-inspired', { steel: '#42474a', edge: '#a3a49c', polymer: '#1b1e20', box: '#454b34' }), { t, steel, edge, dark, polymer, can, root } = w, y = w.layout.axisY, sight = (w.layout.sightHeight - y) * 1000;

  // Receiver: two riveted plates with the feed cut out of the top, the block the rear sight stands on, and a narrower box for the gas piston ahead.
  t.side('receiver', [[1006, 27], [990, 31], [920, 34], [920, 19], [682, 19], [682, 41], [632, 41], [614, 24], [614, -52], [1006, -52]], .058, steel, { round: .0012 });
  t.side('piston-housing', [[616, -18], [513, -18], [508, -23], [508, -56], [520, -59], [592, -61], [616, -52]], .046, steel, { round: .0012 });
  t.pin('mount-eye', .0155, .050, 607, -58, steel); t.pin('mount-hole', .0078, .0512, 607, -58, dark);
  t.side('rear-block', [[1003, 14], [992, 35], [921, 36], [919, 14]], .063, steel);
  t.side('tail-plate', [[1010, 26], [992, 30], [992, -54], [1010, -54]], .061, steel, { round: .001 });
  for (const s of [-1, 1]) {
    t.box('receiver-strip', .0018, .0125, .332, 834, -44.5, steel, { x: s * .0296 }); t.box('receiver-seam', .0012, .0012, .332, 834, -37.6, dark, { x: s * .0292 });
    t.box('receiver-panel', .0014, .046, .133, 721, 1, steel, { x: s * .0293 });
    const rivet = (px: number, py: number, r = .0030) => t.pin('rivet', r, .0032, px, py, steel, { x: s * .0296 });
    for (const px of [675, 720, 765, 809, 853, 897, 941, 984]) t.pin('rivet', .0030, .0042, px, -44.5, steel, { x: s * .0296 });
    for (const px of [840, 871, 903, 933, 971]) rivet(px, -20); for (const px of [926, 947, 960, 987]) t.pin('rivet', .0032, .0030, px, 20, steel, { x: s * .0318 });
    rivet(642, 26, .0060); rivet(642, -19, .0060); rivet(809, -20, .0090); rivet(663, 3); rivet(663, -8); rivet(780, -8); t.pin('sear-hole', .0040, .0034, 885, -20, dark, { x: s * .0296 }); t.pin('receiver-screw', .0056, .0032, 978, -11, dark, { x: s * .0294 });
    for (const px of [523, 556, 588, 616]) t.pin('rivet', .0034, .0030, px, -24, steel, { x: s * .0234 }); t.box('housing-slot', .0012, .0030, .012, 540, -53, dark, { x: s * .0230 });
  }
  t.side('ejection-cover', [[808, -51], [806, -57], [770, -59], [740, -57], [690, -59], [668, -57], [668, -51]], .036, dark, { round: .001 });
  // The cocking handle runs in a slot down the right side.
  t.box('charging-track', .0020, .0070, .200, 800, -4, dark, { x: .0292 });
  const handle = w.group('charging-handle', .0360, t.up(0, -4), t.z(752)), arm = t.mesh('handle-arm', new THREE.BoxGeometry(.016, .009, .017), steel, handle); arm.position.x = 0;
  const knob = t.mesh('handle-knob', new THREE.CylinderGeometry(.0085, .0075, .024, 16), dark, handle); knob.rotation.z = Math.PI / 2; knob.position.x = .019;

  // Feed: a bright tray standing out to the left, under a stepped cover hinged at its front.
  t.side('feed-tray', [[781, 24], [774, 24], [772, 10], [700, 10], [698, 24], [686, 24], [686, 1], [691, -13], [771, -13], [781, 1]], .024, edge, { x: -.0400, round: .001 });
  t.box('feed-tray-floor', .076, .0040, .088, 734, 11, edge, { x: -.010 }); t.box('feed-channel', .042, .0024, .070, 736, 14, dark); t.box('feed-mouth', .0060, .0170, .070, 736, 22, dark, { x: -.0265 });
  const cover = w.group('feed-cover', 0, t.up(0, 40), t.z(683)), c = w.inside(cover);
  c.side('cover-shell', [[921, 24], [921, 43], [806, 40], [788, 45.4], [684, 44], [679, 38], [681, 26], [780, 27], [800, 23]], .062, steel, { parent: cover, narrow: .80, round: .0018 });
  c.side('cover-pawls', [[762, 43], [742, 49], [716, 49], [706, 47], [698, 43]], .034, steel, { parent: cover, round: .0016 });
  c.side('cover-lip', [[774, 28], [776, 41], [772, 43.4], [698, 43.4], [695, 41], [695, 28]], .0100, steel, { parent: cover, x: -.0320, round: .003 });
  for (const s of [-1, 1]) c.box('cover-seam', .0010, .0018, .100, 862, 30, dark, { parent: cover, x: s * .0300 });
  c.side('cover-latch', [[875, 40], [871, 46.5], [853, 46.5], [847, 40]], .030, dark, { parent: cover, round: .0012 });
  t.pin('cover-hinge', .0050, .063, 672, 33, steel);

  // Barrel, with its bright gas collar, and the piston tube and regulator that hang under it.
  t.birdcage('flash-hider', .0102, 0, 84, 5, steel, dark, { reach: .86 }); t.tube('hider-nut', .0134, 84, 112, steel, { turns: 8 });
  t.tube('barrel', .0114, 110, 256, steel, { taper: .0122 }); t.tube('gas-collar', .0158, 252, 320, edge); t.side('gas-lug', [[300, -8], [300, -30], [273, -30], [272, -8]], .0180, edge);
  t.tube('barrel-rear', .0136, 318, 556, steel, { taper: .0146 }); t.tube('barrel-swell', .0146, 555, 569, steel, { taper: .0172 }); t.tube('barrel-knuckle', .0176, 568, 597, steel); t.tube('barrel-socket', .0140, 596, 622, edge);
  t.tube('gas-cylinder', .0126, 322, 476, steel, { y: -39 }); t.tube('gas-cylinder-swell', .0126, 474, 492, steel, { y: -39, taper: .0172 }); t.tube('gas-cylinder-end', .0172, 490, 512, steel, { y: -39 });
  t.side('bipod-block', [[326, -18], [320, -18], [304, -19], [300, -26], [300, -58], [325, -60]], .034, dark, { round: .003 }); t.side('bipod-ear', [[345, -4], [328, -3], [324, -8], [324, -30], [345, -30]], .012, steel); t.pin('bipod-ear-pin', .0052, .018, 335, -23, dark);
  t.tube('regulator-knob', .0172, 223, 242, dark, { y: -39, turns: 18 }); t.tube('regulator-body', .0118, 242, 277, steel, { y: -39 }); t.tube('regulator-ring', .0148, 276, 289, dark, { y: -39, turns: 16 }); t.tube('regulator-neck', .0108, 288, 302, edge, { y: -39 });
  // The barrel's carrying handle, swung down to the right out of the sight line. Its own node, so it can lift and rattle.
  const carry = w.group('carry-handle', .012, t.up(0, 10), t.z(588)), lean = [.0300, .0140] as const;
  w.rod('carry-handle-stem', [0, 0, 0], [lean[0], lean[1], -.006], .0056, steel, carry); w.rod('carry-handle-collar', [lean[0], lean[1], -.022], [lean[0], lean[1], -.006], .0165, polymer, carry);
  w.rod('carry-handle-grip', [lean[0], lean[1], -.008], [lean[0], lean[1], .040], .0108, polymer, carry, .0136); w.rod('carry-handle-grip', [lean[0], lean[1], .040], [lean[0], lean[1], .084], .0136, polymer, carry, .0110); w.rod('carry-handle-end', [lean[0], lean[1], .082], [lean[0], lean[1], .092], .0142, polymer, carry);

  // Trigger group and its slim raked grip, then the fishtail stock.
  t.side('trigger-housing', [[1000, -50], [990, -60], [980, -70], [970, -76], [956, -78], [905, -78], [884, -74], [872, -62], [852, -50]], .034, steel);
  for (const px of [886, 974]) t.pin('housing-pin', .0062, .0372, px, -63, edge);
  t.side('trigger-guard', [[930, -60], [930, -110], [918, -117], [884, -117], [872, -111], [864, -99], [864, -60]], .0135, dark, { round: .0012, holes: [[[922, -84], [923, -100], [916, -110], [886, -111], [877, -104], [874, -94], [875, -80], [884, -74], [914, -74]]] });
  t.side('trigger', [[916, -72], [916, -92], [911, -103], [898, -112], [905, -101], [906, -91], [899, -76]], .0085, steel, { round: .001 });
  t.grip('pistol-grip', [[-58, 906, 960, .0140], [-72, 910, 966, .0150], [-84, 922, 967, .0154], [-98, 931, 965, .0156], [-112, 932, 969, .0158], [-128, 938, 979, .0162], [-143, 946, 988, .0165], [-158, 949, 990.6, .0166], [-168, 948, 990, .0164], [-175, 952, 986, .0140]], polymer);
  for (const s of [-1, 1]) for (const [px, py] of [[949, -96], [974, -143]]) t.pin('grip-screw', .0042, .0016, px, py, steel, { x: s * .0160 });
  t.loft('stock', [[1007, -57, 27, .0270], [1016, -58, 28, .0262], [1026, -58.4, 23, .0240], [1038, -58.6, 11.5, .0222], [1054, -57.4, -.5, .0212], [1072, -57.2, -8, .0208], [1088, -61, -10.8, .0208], [1099, -70, -11.6, .0210], [1107, -84, -11.6, .0212], [1118, -94, -11, .0214], [1140, -97, -8.6, .0218], [1165, -100.4, -2, .0222], [1185, -103.2, 4.4, .0226], [1204, -106, 9, .0230], [1231, -107.6, 8, .0232]], polymer, { power: .58, turns: 32 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) t.side('stock-groove', [[1175 + i * 11.6, -36 + i * 3.4], [1170 + i * 11.6, -36 + i * 3.4], [1166 + i * 11, -86 - i * 1.6], [1171 + i * 11, -86 - i * 1.6]], .0012, dark, { x: s * .0222, round: .0004 });
  t.side('buttplate', [[1228, 8], [1244, 12], [1252, 12], [1243, -8], [1239, -40], [1236, -76], [1232, -104], [1227, -107]], .0450, dark, { round: .006 });
  const eye = Array.from({ length: 12 }, (_, i) => [1249 + Math.cos(i / 6 * Math.PI) * 5, 20 + Math.sin(i / 6 * Math.PI) * 5] as const);
  t.side('sling-loop', [[1212, 7], [1226, 12], [1238, 26], [1249, 32], [1258, 27], [1261, 18], [1258, 8], [1240, -4], [1226, -4]], .0090, polymer, { round: .002, holes: [eye] });

  // Sights: a post between two leaning ears near the muzzle, and a leaf standing at the back of its folded base.
  const sights = w.group('iron-sights', 0, 0, 0), s = { parent: sights };
  t.side('front-sight-base', [[136, -12], [136, 33], [130, 33], [128, 36], [112, 36], [109, 32], [109, -12]], .0250, steel, s);
  for (const x of [-1, 1]) t.side('front-sight-ear', [[131, 32], [130, sight - 2], [126, sight + 3], [118, sight + 3], [113, sight - 3], [112, 32]], .0026, steel, { ...s, x: x * .0098, round: .0007 });
  t.box('front-sight', .0028, (sight - 34) / 1000, .0034, 122, (sight + 34) / 2, dark, s);
  t.side('rear-sight-foot', [[992, 34], [992, 42], [976, 45], [914, 47], [912, 36]], .036, steel, s); for (let i = 0; i < 5; i++) t.box('rear-sight-step', .0120, .0012, .0022, 926 + i * 9, 47.4, w.mark, s);
  for (const x of [-1, 1]) { t.side('rear-sight-wing', [[991, 38], [990, 53], [986, 55], [978, 55], [975, 50], [973, 38]], .0036, steel, { ...s, x: x * .0165, round: .0008 }); t.pin('rear-sight-knob', .0052, .0044, 984, 47, dark, { ...s, x: x * .0205 }); }
  leaf(w, sights, 983, sight, .0128, .0078, .0140, 44);

  // A hundred rounds in a tin that hangs from the tray.
  const magazine = w.group('magazine', -.088, .146, t.z(736)), m = w.inside(magazine), tin = { parent: magazine };
  m.box('ammo-box', .094, .124, .100, 736, -76, can, tin); m.box('ammo-box-lid', .098, .012, .104, 736, -12.6, can, tin); m.box('ammo-box-mouth', .058, .0020, .080, 736, -6, dark, { ...tin, x: .0120 }); m.box('ammo-box-seam', .0955, .0030, .1015, 736, -20.5, dark, tin); m.box('ammo-box-foot', .0955, .0050, .1015, 736, -134, can, tin);
  for (const px of [710, 736, 762]) m.box('ammo-box-rib', .0964, .088, .0060, px, -78, can, tin); for (const px of [686.4, 785.6]) m.box('ammo-box-panel', .066, .072, .0024, px, -78, can, tin); m.box('ammo-box-catch', .0030, .026, .018, 736, -22, edge, { ...tin, x: -.0490 });
  const line = new THREE.SplineCurve(([[-.098, -10], [-.094, 2], [-.081, 13], [-.062, 20.6], [-.0368, 23]] as const).map(([x, up]) => new THREE.Vector2(x, y + up / 1000)));
  w.belt(share => { const p = line.getPointAt(share); return [p.x, p.y]; }, 737, .0060, .070);

  root.userData.weaponHands = { right: [.0230, t.up(0, -128), t.z(964)], support: [-.031, t.up(0, -52), t.z(560)], magazine: [-.115, .115, t.z(736)] };
  w.socket('muzzle', 0, y, w.layout.muzzle); w.socket('eject', .0300, t.up(0, -56), t.z(740));
  return root;
}

/** A peep standing on a narrow leaf: `half` its half-width, `hole` the radius looked through. */
function leaf(w: Workshop, parent: THREE.Object3D, px: number, sight: number, half: number, hole: number, head: number, foot: number) {
  const drop = (foot - sight) / 1000, shape = new THREE.Shape(([[-half, drop], [half, drop], [half, .003], [half * .78, head * .78], [half * .36, head], [-half * .36, head], [-half * .78, head * .78], [-half, .003]] as const).map(([x, at]) => new THREE.Vector2(x, at)));
  const opening = new THREE.Path(); opening.absarc(0, 0, hole, 0, Math.PI * 2, true); shape.holes.push(opening);
  w.t.mesh('rear-sight', new THREE.ExtrudeGeometry(shape, { depth: .0036, bevelEnabled: true, bevelSize: .0005, bevelThickness: .0005, bevelSegments: 1, curveSegments: 28 }), w.dark, parent).position.set(0, w.layout.axisY + sight / 1000, w.t.z(px) - .0018);
}

/** A sheet bent across the gun along `path` (metres across, millimetres up), `long` along it, with rows of slots cut through. */
function chute(path: readonly Traced[], bore: number, side: number, from: number, to: number, slots: boolean, thick = .0018) {
  const curve = new THREE.SplineCurve(path.map(([x, up]) => new THREE.Vector2(x, bore + up / 1000))), along = slots ? 20 : 10, across = slots ? 13 : 1, positions: number[] = [];
  const cut = (i: number, j: number) => slots && j % 2 === 1 && i > 1 && i < along - 2 && (i + (j % 4 === 1 ? 0 : 5)) % 9 > 1;
  const at = (i: number, j: number, inner: boolean) => {
    const u = i / along, p = curve.getPoint(u), n = curve.getTangent(u), d = inner ? thick : 0; let v = from + (to - from) * j / across;
    if (slots) { const pitch = (to - from) / 13; v = from + pitch * (j + (j % 2 === 1 ? .16 : 0) * (j > 0 && j < 13 ? 1 : 0)); }
    return [side * (p.x - Math.abs(n.y) * d), p.y - Math.abs(n.x) * d, v] as const;
  };
  const quad = (a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]) => { for (const p of side > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) positions.push(...p); };
  for (let j = 0; j < across; j++) for (let i = 0; i < along; i++) {
    if (cut(i, j)) continue;
    const o = [at(i, j, false), at(i + 1, j, false), at(i + 1, j + 1, false), at(i, j + 1, false)], n = [at(i, j, true), at(i + 1, j, true), at(i + 1, j + 1, true), at(i, j + 1, true)];
    quad(o[3], o[2], o[1], o[0]); quad(n[0], n[1], n[2], n[3]);
    if (j === 0 || cut(i, j - 1)) quad(o[0], o[1], n[1], n[0]); if (j === across - 1 || cut(i, j + 1)) quad(o[2], o[3], n[3], n[2]);
    if (i === 0 || cut(i - 1, j)) quad(o[3], o[0], n[0], n[3]); if (i === along - 1 || cut(i + 1, j)) quad(o[1], o[2], n[2], n[1]);
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2)); geometry.computeVertexNormals(); return geometry;
}

function buildCis50() {
  const w = workshop('cis50-inspired', { steel: '#3b4145', edge: '#8d9291', polymer: '#1d2022', box: '#454b34' }), { t, steel, edge, dark, polymer, can, root } = w, y = w.layout.axisY, sight = (w.layout.sightHeight - y) * 1000;

  // Body: a deep trough that runs forward under the barrel, the receiver behind it and a slimmer tail for the buffer.
  t.side('trough', [[1484, -20], [1484, -106], [1446, -106], [1430, -88], [756, -88], [714, -58], [708, -46], [708, -20]], .112, steel, { round: .003 });
  t.bar('receiver', [[.0560, -40], [.0630, -34], [.0630, 14], [.0560, 26], [.0520, 32]], 1180, 1512, steel);
  t.side('tail', [[1592, 6], [1592, -52], [1584, -58], [1508, -62], [1508, 34], [1562, 32], [1572, 14]], .084, steel, { round: .003 });
  for (const s of [-1, 1]) {
    t.box('trough-lip', .0060, .0090, .770, 1094, -25, steel, { x: s * .0560 }); t.box('trough-seam', .0012, .0020, .690, 1090, -72, dark, { x: s * .0562 }); t.box('receiver-rail', .0060, .0130, .318, 1348, -6, steel, { x: s * .0640 }); t.box('receiver-seam', .0012, .0020, .318, 1348, -16, dark, { x: s * .0632 });
    for (const px of [1210, 1290, 1470]) t.pin('receiver-pin', .0060, .0040, px, -28, edge, { x: s * .0630 }); for (const px of [780, 960, 1150, 1330, 1462]) t.pin('trough-bolt', .0052, .0040, px, -50, dark, { x: s * .0562 }); t.pin('tail-pin', .0070, .0040, 1552, -34, edge, { x: s * .0424 });
    // One recoil tube each side of the barrel, banded, with its rod reaching the gas block.
    const at = { x: s * .0510, y: 2 };
    t.tube('gas-rod', .0088, 640, 700, edge, at); t.tube('gas-rod-nut', .0125, 668, 684, dark, { ...at, turns: 8 }); t.tube('recoil-tube', .0168, 696, 1182, steel, at);
    for (const px of [706, 772, 962, 1014, 1174]) t.tube('recoil-tube-band', .0186, px - 5, px + 5, steel, at);
  }
  t.box('mount-lug', .070, .034, .120, 1080, -102, dark); t.pin('mount-eye', .0140, .080, 1080, -112, edge);

  // Barrel: a plain sleeve at the muzzle, a long taper, the gas block, then a fluted length into its locking ring.
  t.tube('flash-hider', .0250, 0, 96, steel, { inner: .0090, turns: 28 }); t.tube('muzzle-lip', .0262, 3, 13, steel, { inner: .0092, turns: 28 }); t.tube('bore-shadow', .0092, 16, 18, dark);
  t.tube('barrel', .0168, 94, 584, steel, { taper: .0212, turns: 26 }); t.tube('barrel-core', .0196, 650, 1062, steel, { turns: 26 });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, flute = t.mesh('barrel-flute', new THREE.BoxGeometry(.0066, .0036, .390), steel); flute.position.set(Math.sin(a) * .0198, y + Math.cos(a) * .0198, t.z(856)); flute.rotation.z = -a; }
  t.tube('barrel-breech', .0230, 1056, 1072, steel, { taper: .0275 }); t.tube('barrel-breech', .0275, 1070, 1126, steel, { turns: 28 }); t.tube('barrel-lock-ring', .0330, 1126, 1160, dark, { turns: 14 }); t.tube('barrel-collar', .0290, 1160, 1186, edge, { turns: 28 });
  t.side('gas-block', [[656, 18], [644, 27], [598, 27], [584, 16], [582, -16], [594, -30], [598, -46], [648, -46], [656, -34]], .0520, steel, { round: .004 }); t.box('gas-block-yoke', .1240, .0200, .0220, 644, 2, steel); t.tube('gas-plug', .0110, 566, 600, edge, { y: -36 });
  // The carrying handle, swung over to the right.
  const carry = w.group('carry-handle', .0240, t.up(0, 14), t.z(624)), post = [.0500, .0340] as const;
  for (const z of [-.020, .020]) w.rod('carry-handle-stem', [0, 0, z], [post[0], post[1], z * .4], .0062, steel, carry); w.rod('carry-handle-collar', [...post, -.030], [...post, -.014], .0165, polymer, carry);
  w.rod('carry-handle-grip', [...post, -.016], [...post, .045], .0118, polymer, carry, .0142); w.rod('carry-handle-grip', [...post, .045], [...post, .094], .0142, polymer, carry, .0118); w.rod('carry-handle-end', [...post, .092], [...post, .104], .0165, polymer, carry);

  // Feed: a deep ribbed cover, and a chute of its own on either side. Only the left one is loaded.
  const shroud: Traced[] = [[.062, 52], [.100, 52], [.140, 42], [.172, 18], [.190, -14]], floor: Traced[] = [[.050, 22], [.094, 22], [.126, 14], [.150, -6], [.164, -28]], long = [t.z(1338), t.z(1484)] as const;
  t.box('feed-tray', .112, .0080, .176, 1410, 30, edge); t.box('feed-channel', .080, .0030, .140, 1410, 35, dark); for (const s of [-1, 1]) t.box('feed-mouth', .0040, .024, .142, 1411, 40, dark, { x: s * .0600 });
  const cover = w.group('feed-cover', 0, t.up(0, 44), t.z(1312)), c = w.inside(cover), on = { parent: cover };
  const shell = (grow: number): Traced[] => [[.0640 + grow, 40], [.0655 + grow, 60], [.0610 + grow, 74 + grow * 500], [.0500 + grow, 84 + grow * 800], [.0340, 88 + grow * 1000]];
  c.bar('cover-shell', shell(0), 1312, 1512, steel, on); for (const px of [1312, 1372, 1440, 1504]) c.bar('cover-rib', shell(.0016), px, px + 7, steel, on); for (const x of [-.026, .004, .034]) c.box('cover-rib', .0050, .0034, .196, 1412, 88.4, steel, { ...on, x });
  c.side('cover-latch', [[1526, 46], [1526, 60], [1518, 68], [1508, 68], [1508, 46]], .046, dark, on); for (const x of [-.030, .030]) c.pin('cover-latch-screw', .0055, .010, 1518, 56, edge, { ...on, x });
  t.pin('cover-hinge', .0070, .118, 1308, 42, edge); t.side('cover-hinge-block', [[1314, 28], [1314, 44], [1306, 52], [1286, 50], [1268, 30]], .054, dark);
  for (const s of [-1, 1] as const) {
    t.mesh('feed-guide', chute(floor, y, s, long[0], long[1], false), steel); for (const px of [1339, 1483]) t.mesh('feed-guide', chute([[.050, 36], [.096, 36], [.132, 27], [.158, 6], [.174, -18]], y, s, t.z(px - 1), t.z(px + 1), false, .013), steel);
    // The loaded side's shroud lifts with the cover, or the belt could not be laid in.
    const parent = s < 0 ? cover : root, part = t.mesh('feed-shroud', chute(shroud, y, s, long[0], long[1], true), steel, parent); if (s < 0) part.position.set(0, -cover.position.y, -cover.position.z);
    for (const px of [1376, 1446]) t.pin('shroud-hinge', .0050, .012, px, 55, dark, { x: s * .0700 });
  }
  t.box('charging-track', .0024, .0080, .170, 1420, 6, dark, { x: .0634 });
  const handle = w.group('charging-handle', .0740, t.up(0, 4), t.z(1372)), arm = t.mesh('handle-arm', new THREE.BoxGeometry(.022, .012, .022), steel, handle); arm.position.x = 0;
  const knob = t.mesh('handle-knob', new THREE.CylinderGeometry(.0110, .0095, .034, 16), polymer, handle); knob.rotation.z = Math.PI / 2; knob.position.x = .026;

  // Two spade grips on a cross-piece, with the thumb trigger between them.
  t.side('grip-yoke', [[1612, 16], [1604, 24], [1588, 20], [1588, 0], [1608, 0]], .1300, steel, { round: .003 }); t.tube('buffer', .0190, 1588, 1618, dark, { y: -30 }); t.side('thumb-trigger', [[1632, 6], [1628, 14], [1612, 12], [1604, 4], [1604, -8], [1614, -8]], .0340, dark, { round: .002 });
  for (const s of [-1, 1]) {
    const x = s * .0820, top = [x, t.up(0, 24), t.z(1652)] as const, foot = [x, t.up(0, -76), t.z(1628)] as const, along = (u: number) => [x, top[1] + (foot[1] - top[1]) * u, top[2] + (foot[2] - top[2]) * u] as const;
    w.rod('spade-arm', [s * .056, t.up(0, 12), t.z(1600)], along(-.02), .0085, steel); w.rod('spade-arm', [s * .034, t.up(0, -48), t.z(1590)], along(1.02), .0075, steel);
    w.rod('spade-grip', along(0), along(.5), .0150, polymer, root, .0125); w.rod('spade-grip', along(.5), along(1), .0128, polymer, root, .0150); for (const u of [-.04, .98]) w.rod('spade-cap', along(u), along(u + .06), .0172, steel);
  }

  // A tall post over the gas block, and a notch on a leaf behind the cover.
  const sights = w.group('iron-sights', 0, 0, 0), s = { parent: sights };
  t.side('front-sight-base', [[640, 24], [632, 60], [630, sight - 26], [612, sight - 26], [610, 60], [602, 24]], .0170, steel, s);
  for (const x of [-1, 1]) t.side('front-sight-ear', [[631, sight - 28], [630, sight + 2], [625, sight + 7], [617, sight + 7], [612, sight + 2], [611, sight - 28]], .0032, steel, { ...s, x: x * .0135, round: .0008 });
  t.box('front-sight-bridge', .0300, .0050, .0190, 621, sight - 27, steel, s); t.box('front-sight', .0036, .0270, .0040, 621, sight - 13.5, dark, s);
  t.side('rear-sight-foot', [[1582, 26], [1576, 44], [1534, 46], [1528, 28]], .046, steel, s); t.pin('rear-sight-knob', .0085, .013, 1556, 46, dark, { ...s, x: .0300 });
  t.side('rear-sight-pedestal', [[1563, 40], [1561, sight - 18], [1549, sight - 18], [1547, 40]], .0300, dark, s);
  const notch = new THREE.Shape(([[-.0215, -.024], [.0215, -.024], [.0215, .0075], [.0185, .0105], [.0105, .0105], [.0105, -.0085], [-.0105, -.0085], [-.0105, .0105], [-.0185, .0105], [-.0215, .0075]] as const).map(([x, at]) => new THREE.Vector2(x, at)));
  t.mesh('rear-sight', new THREE.ExtrudeGeometry(notch, { depth: .0040, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 1 }), dark, sights).position.set(0, w.layout.sightHeight, t.z(1555) - .002);
  for (const x of [-1, 1]) t.box('rear-index-mark', .0034, .0014, .0010, 1558.4, sight, w.mark, { ...s, x: x * .0160 });

  // Fifty rounds in a steel can, set under the end of the left chute.
  const magazine = w.group('magazine', -.196, .110, t.z(1411)), m = w.inside(magazine), tin = { parent: magazine };
  m.box('ammo-box', .150, .168, .150, 1411, -146, can, tin); m.box('ammo-box-lid', .156, .014, .156, 1411, -62, can, tin); m.box('ammo-box-mouth', .070, .0024, .141, 1411, -54.6, dark, { ...tin, x: .0260 }); m.box('ammo-box-seam', .1515, .0040, .1515, 1411, -72, dark, tin); m.box('ammo-box-foot', .1520, .0060, .1520, 1411, -229, can, tin);
  for (const px of [1335.4, 1486.6]) m.box('ammo-box-panel', .110, .104, .0026, px, -152, can, tin); for (const x of [-1, 1]) m.box('ammo-box-panel', .0026, .104, .108, 1411, -152, can, { ...tin, x: x * .0754 });
  m.box('ammo-box-catch', .034, .046, .0060, 1489, -84, edge, tin); m.box('ammo-box-hinge', .110, .0080, .0070, 1333, -66, dark, tin);
  const line = new THREE.SplineCurve(([[-.171, -52], [-.166, -22], [-.150, 4], [-.122, 27], [-.098, 35.4], [-.0735, 38]] as const).map(([x, up]) => new THREE.Vector2(x, y + up / 1000)));
  w.belt(share => { const p = line.getPointAt(share); return [p.x, p.y]; }, 1411, .0102, .138);

  root.userData.weaponHands = { right: [.0820, t.up(0, -26), t.z(1640)], support: [-.0820, t.up(0, -26), t.z(1640)], magazine: [-.232, .085, t.z(1411)] };
  w.socket('muzzle', 0, y, w.layout.muzzle); w.socket('eject', .0640, t.up(0, -8), t.z(1400));
  return root;
}
