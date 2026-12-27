import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeStaticParts } from './weapon-part-merge';

export const MP5_EDITIONS = ['post', 'ic', 'roadblock', 'plainclothes', 'kopi', 'crime'] as const;
/** What a version wears; the gun under it is the same. A shop variant names its own with `config`. */
export type MP5Edition = typeof MP5_EDITIONS[number];
/** A version's colours. Which parts it has is tagged on the parts themselves. */
interface Dress { steel: string; furniture: string; accent: string; grip?: string; pale?: true }
const DRESS: Record<MP5Edition, Dress> = {
  post: { steel: '#33383b', furniture: '#2a2e30', accent: '#15181a' },
  ic: { steel: '#2b3034', furniture: '#14213c', accent: '#e9edf0' },
  roadblock: { steel: '#2b3034', furniture: '#141f35', accent: '#ff6a14' },
  plainclothes: { steel: '#1e2123', furniture: '#191b1d', accent: '#15181a' },
  kopi: { steel: '#2f2620', furniture: '#3d2415', accent: '#c9a063' },
  crime: { steel: '#e4e8ea', furniture: '#12307a', accent: '#d8b04a', grip: '#1a1d20', pale: true },
};
const FIXED: MP5Edition[] = ['post', 'kopi'], SLIDING: MP5Edition[] = ['ic', 'roadblock', 'crime'], CLOSED: MP5Edition[] = ['plainclothes'];
const OPEN = MP5_EDITIONS.filter(e => e !== 'plainclothes'), DOT: MP5Edition[] = ['kopi', 'crime'], IRONS = MP5_EDITIONS.filter(e => !DOT.includes(e));
const TORCH: MP5Edition[] = ['roadblock', 'crime'], STRIPED: MP5Edition[] = ['ic', 'roadblock', 'kopi', 'crime'];

type Pt = readonly [number, number];
/** The barrel's axis and the line of sight over it, in the gun's own frame: metres, muzzle towards -z. */
const AXIS = .185, SIGHT = .2475, DOT_HEIGHT = .2525;

/**
 * An MP5 drawn for the game at its real size: a silhouette with the parts that move or are looked through, not a replica.
 * One model carries every version's parts, as the enemy guns do: a part only some versions have sits in a group tagged
 * with `userData.configs`, and `applyMP5Edition` shows the set for one of them.
 */
export function buildMP5(edition: MP5Edition = 'post') {
  const id = 'mp5-inspired', dress = DRESS[edition];
  const root = new THREE.Group(); root.name = id;
  const finish = (name: string, color: string, roughness: number, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more }); m.name = name; return m;
  };
  const steel = finish('Metal anodised', dress.steel, .5, .6), furniture = finish('Polymer', dress.furniture, .78), dark = finish('Dark metal', '#15181a', .7, .2);
  const grip = finish('Grip texture', dress.furniture, .95), bright = finish('Bright steel', '#9aa3a8', .34, .85), accent = finish('Accent', dress.accent, .42);
  const mesh = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = root) => {
    const part = new THREE.Mesh(geometry, material); part.name = `${id}__${name}`; part.position.set(x, y, z); parent.add(part); return part;
  };
  /** A group shown only on these versions. */
  const only = (editions: readonly MP5Edition[], name: string, parent: THREE.Object3D = root) => {
    const group = new THREE.Group(); group.name = `${id}__${name}`; group.userData.configs = [...editions]; parent.add(group); return group;
  };
  const box = (name: string, w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material = steel, parent: THREE.Object3D = root, round = .0015) =>
    mesh(name, new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 3, h / 3, d / 3)), material, x, y, z, parent);
  /** Round about the gun's length: `front` and `back` radii, its middle at z. */
  const tube = (name: string, front: number, back: number, length: number, y: number, z: number, material: THREE.Material = steel, x = 0, parent: THREE.Object3D = root, sides = 22) => {
    const part = mesh(name, new THREE.CylinderGeometry(back, front, length, sides), material, x, y, z, parent); part.rotation.x = Math.PI / 2; return part;
  };
  /** A side outline of [z, y] points, as thick as `width`, its edges rounded. */
  const side = (name: string, points: readonly Pt[], width: number, material: THREE.Material, options: { hole?: readonly Pt[]; round?: number; smooth?: boolean; x?: number; parent?: THREE.Object3D } = {}) => {
    const round = options.round ?? Math.min(.004, width / 5), at = points.map(([z, y]) => new THREE.Vector2(z, y));
    const shape = options.smooth ? new THREE.Shape(new THREE.SplineCurve([...at, at[0]]).getPoints(at.length * 6)) : new THREE.Shape(at);
    if (options.hole) shape.holes.push(new THREE.Path(options.hole.map(([z, y]) => new THREE.Vector2(z, y))));
    const depth = width - round * 2, geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: round * .6, bevelOffset: options.hole ? 0 : -round * .6, bevelThickness: round, bevelSegments: 3, steps: 1 });
    geometry.rotateY(-Math.PI / 2); geometry.translate(depth / 2 + (options.x ?? 0), 0, 0);
    // Extrusions are mapped in metres; a skin's pattern is drawn for a part-sized square.
    const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 5);
    return mesh(name, geometry, material, 0, 0, 0, options.parent);
  };
  const socket = (name: string, x: number, y: number, z: number) => { const node = new THREE.Object3D(); node.name = `${id}__socket_${name}`; node.position.set(x, y, z); root.add(node); };

  // The pressed-steel receiver: a keyhole in section, its narrow top running into the cocking tube.
  const section = new THREE.Shape(), r = .0128, top = .2085;
  section.moveTo(-.0165, .1655); section.lineTo(.0165, .1655); section.quadraticCurveTo(.0195, .1665, .0195, .171); section.lineTo(.0195, .189);
  section.quadraticCurveTo(.019, .197, r, .2005); section.lineTo(r, top); section.absarc(0, top, r, 0, Math.PI, false); section.lineTo(-r, .2005);
  section.quadraticCurveTo(-.019, .197, -.0195, .189); section.lineTo(-.0195, .171); section.quadraticCurveTo(-.0195, .1665, -.0165, .1655);
  const body = new THREE.ExtrudeGeometry(section, { depth: .205, bevelEnabled: false, curveSegments: 10 }); body.translate(0, 0, -.045);
  mesh('receiver', body, steel, 0, 0, 0);
  // Pressed ribs along the side, the port on the right with the bolt in it, and the claw-mount lugs on top.
  for (const x of [-1, 1]) { box('rib', .0024, .0034, .15, x * .0197, .1795, .066); box('rib', .002, .003, .10, x * .0195, .1885, .09); }
  box('port', .0016, .0165, .05, .0191, .1865, .0, dark); box('bolt', .0022, .0125, .043, .0192, .1865, .002, bright);
  for (const z of [.012, .078]) { box('mount-lug', .023, .0035, .014, 0, .2205, z); box('mount-lug', .007, .0065, .006, 0, .2215, z); }

  // Trigger group and grip in one moulding.
  side('grip-frame', [[-.004, .1685], [.158, .1685], [.1595, .150], [.150, .131], [.1465, .118], [.1505, .098], [.1555, .074], [.158, .050], [.152, .0375], [.122, .0345], [.1155, .040], [.1125, .058], [.1095, .072], [.110, .083], [.1035, .097], [.101, .112], [.094, .1255], [.060, .1275], [.022, .1315], [.012, .143], [-.002, .147]], .032, furniture, { round: .0062 });
  side('grip-panel', [[.1185, .046], [.1500, .049], [.1475, .074], [.1425, .099], [.1385, .116], [.1125, .112], [.1165, .097], [.119, .078]], .0334, grip, { round: .0016 });
  side('trigger-guard', [[.012, .134], [.0135, .108], [.022, .0955], [.036, .091], [.074, .0905], [.092, .093], [.108, .098], [.106, .1045], [.090, .0985], [.074, .0965], [.038, .097], [.027, .1005], [.020, .110], [.0195, .134]], .014, furniture, { round: .0022 });
  side('trigger', [[.064, .130], [.073, .130], [.0735, .117], [.0705, .107], [.0635, .1005], [.0605, .1025], [.065, .110], [.0655, .119]], .008, dark, { round: .0016 });
  const marks = only(OPEN, 'selector-marks'), markWhite = finish('Mark white', '#e8ebec', .6), markRed = finish('Mark red', '#d23a2a', .6);
  // Safety lever, and the marks it points at, on both sides.
  for (const x of [-1, 1]) {
    mesh('selector', new THREE.CylinderGeometry(.0055, .0055, .003, 16), dark, x * .0172, .148, .096).rotation.z = Math.PI / 2;
    box('selector', .0026, .0045, .022, x * .0182, .1525, .088, dark).rotation.x = .42;
    [.151, .1425, .134].forEach((y, i) => mesh('mark', new THREE.BoxGeometry(.0006, .0032, .0032), i ? markRed : markWhite, x * .0163, y, .112 + i * .002, marks));
  }

  // Magazine well, its catch, and the curved magazine, pivoting where it is pulled from.
  side('well', [[-.0445, .170], [.012, .170], [.012, .136], [-.0445, .1335]], .0335, steel, { round: .003 });
  side('magazine-catch', [[.013, .147], [.0185, .146], [.0165, .124], [.0115, .122]], .013, dark, { round: .0014 });
  const magazine = new THREE.Group(); magazine.name = `${id}__magazine`; magazine.position.set(0, .152, -.0165); root.add(magazine);
  const stick = (into: THREE.Object3D) => {
    const front: Pt[] = [], back: Pt[] = [], length = .176;
    for (let i = 0; i <= 10; i++) { const t = i / 10, lean = -.047 * t ** 1.75; front.push([-.0195 + lean, -t * length]); back.push([.0165 + lean - .001 * t, -t * length + .0035 * t]); }
    side('magazine-body', [...front, ...back.reverse()], .0215, steel, { round: .0024, parent: into });
    const plain = only(MP5_EDITIONS.filter(e => !STRIPED.includes(e)), 'magazine-plain', into), striped = only(STRIPED, 'magazine-stripe', into);
    for (const s of [-1, 1]) for (const [from, w] of [[-.0065, .0042], [.0045, .0026]] as const) {
      const rib: Pt[] = [], ribBack: Pt[] = [];
      for (let i = 1; i <= 9; i++) { const t = i / 10, lean = -.047 * t ** 1.75; rib.push([from + lean, -t * length]); ribBack.push([from + w + lean, -t * length]); }
      const outline = [...rib, ...ribBack.reverse()], wide = w > .004;
      side('magazine-rib', outline, .0016, dark, { round: .0003, x: s * .0108, parent: wide ? plain : into });
      if (wide) side('magazine-rib', outline, .0016, accent, { round: .0003, x: s * .0108, parent: striped });
    }
    const foot = box('magazine-foot', .0245, .007, .0405, 0, -length + .001, -.0487, dark, into, .002); foot.rotation.x = -.09;
  };
  const first = new THREE.Group(); first.name = `${id}__magazine-first`; magazine.add(first); stick(first);
  // A second one clamped beside it: `poseMP5Pair` puts whichever is in use under the well.
  const pair = only(['crime'], 'magazine-pair', magazine), second = new THREE.Group(); second.name = `${id}__magazine-second`; pair.add(second); stick(second);
  const clamp = new THREE.Group(); clamp.name = `${id}__magazine-clamp`; pair.add(clamp); box('clamp', .056, .022, .046, 0, -.075, -.0115, dark, clamp, .003);
  poseMP5Pair(root, false);

  // Barrel, cocking tube and what is round them.
  tube('cocking-tube', .0112, .0112, .232, .2095, -.158);
  tube('tube-cap', .0102, .0122, .012, .2095, -.279, dark);
  const bore = finish('Bore', '#050606', 1);
  {
    const quiet = only(['plainclothes'], 'silencer');
    // The barrel is inside the can, and the ribbed fore-end round the back of it.
    tube('can', .0198, .0198, .285, AXIS, -.2915, steel, 0, quiet, 30); tube('can-cap', .0178, .0198, .006, AXIS, -.4365, dark, 0, quiet, 30); tube('bore', .0055, .0055, .003, AXIS, -.4396, bore, 0, quiet, 16);
    tube('fore-end', .0262, .0262, .198, AXIS - .0025, -.1465, furniture, 0, quiet, 30);
    for (let i = 0; i < 19; i++) tube('fore-end-rib', .0276, .0276, .0052, AXIS - .0025, -.055 - i * .0102, grip, 0, quiet, 30);
    const open = only(OPEN, 'open-barrel');
    tube('barrel', .0082, .0082, .075, AXIS, -.297, dark, 0, open); tube('bore', .0046, .0046, .002, AXIS, -.3344, bore, 0, open, 16);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 2, lug = box('lug', .006, .005, .0095, Math.cos(a) * .0096, AXIS + Math.sin(a) * .0096, -.306, dark, open); lug.rotation.z = a; }
    // The wide fore-end: round below, cut away above for the cocking tube, swelling towards the hand.
    const shell = new THREE.Shape(); shell.moveTo(-.0205, .205); shell.quadraticCurveTo(-.0265, .200, -.0265, .188); shell.quadraticCurveTo(-.0265, .1515, 0, .1505); shell.quadraticCurveTo(.0265, .1515, .0265, .188); shell.quadraticCurveTo(.0265, .200, .0205, .205); shell.lineTo(.0135, .2055); shell.lineTo(-.0135, .2055); shell.closePath();
    const fore = new THREE.ExtrudeGeometry(shell, { depth: .206, steps: 8, bevelEnabled: true, bevelSize: .0022, bevelOffset: -.0022, bevelThickness: .003, bevelSegments: 2, curveSegments: 12 }), p = fore.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const t = Math.max(0, Math.min(1, p.getZ(i) / .206)), swell = .86 + .14 * Math.sin(t * Math.PI * .62 + .25); p.setX(i, p.getX(i) * swell); p.setY(i, .2055 + (p.getY(i) - .2055) * (swell * (.88 + .12 * t))); }
    // Printed at the same size as the rest of the furniture, round the curve rather than flat on either face of it.
    const print = fore.getAttribute('uv'); for (let i = 0; i < p.count; i++) print.setXY(i, Math.atan2(p.getX(i), .2 - p.getY(i)) * .115, (1 - p.getZ(i)) * 5);
    fore.computeVertexNormals(); fore.translate(0, 0, -.254); mesh('fore-end', fore, furniture, 0, 0, 0, open);
    for (const x of [-1, 1]) mesh('fore-end-pin', new THREE.CylinderGeometry(.0036, .0036, .002, 14), dark, x * .0232, .192, -.236, open).rotation.z = Math.PI / 2;
  }
  // Cocking handle, folded forward on the left of its tube.
  const cock = new THREE.Group(); cock.name = `${id}__charging-handle`; cock.position.set(-.0105, .2125, -.168); root.add(cock);
  box('handle-root', .012, .009, .013, -.003, .001, 0, dark, cock, .003); const knob = mesh('handle-knob', new THREE.CapsuleGeometry(.0062, .016, 5, 12), dark, -.0135, .003, -.006, cock); knob.rotation.set(Math.PI / 2, 0, .35);
  box('handle-slot', .0012, .0045, .082, -.0113, .2095, -.116, dark);

  // The front sight's tower and ring, its post inside, and the drum behind.
  side('sight-tower', [[-.283, .197], [-.257, .197], [-.2585, .221], [-.263, .2355], [-.277, .2355], [-.2815, .221]], .0205, dark, { round: .004 });
  const ring = mesh('front-sight-ring', new THREE.TorusGeometry(.0133, .0021, 10, 30), dark, 0, SIGHT, -.270); ring.scale.z = 3.4;
  box('front-sight', .0022, .0155, .0035, 0, SIGHT - .0078, -.270, dark, root, .0004);
  box('rear-sight-base', .021, .0085, .031, 0, .2255, .118, dark, root, .002);
  // The drum turns on a slanted pin; what is looked through is a plain ring, wide enough for the front sight's own to
  // sit inside it with a rim of daylight. With a red dot on, it is off the gun.
  const irons = only(IRONS, 'drum-sight');
  mesh('rear-sight-drum', new THREE.CylinderGeometry(.0098, .0118, .0066, 20), dark, 0, .2325, .118, irons);
  mesh('rear-sight', new THREE.TorusGeometry(.0121, .0016, 9, 34), dark, 0, SIGHT, .118, irons);

  // The stock.
  {
    const fixed = only(FIXED, 'fixed-stock');
    box('end-cap', .041, .06, .014, 0, .1925, .167, furniture, fixed, .005);
    side('stock', [[.168, .2165], [.215, .2095], [.300, .2125], [.362, .2150], [.369, .2050], [.371, .150], [.366, .0855], [.357, .0835], [.338, .0905], [.292, .1225], [.236, .1505], [.190, .1625], [.168, .1655]], .036, furniture, { round: .0085, parent: fixed });
    side('butt-pad', [[.366, .2145], [.3765, .2125], [.379, .150], [.3745, .085], [.363, .0845], [.3685, .150]], .0365, grip, { round: .003, parent: fixed });
  }
  for (const [editions, back] of [[SLIDING, .345], [CLOSED, .195]] as const) {
    const stock = only(editions, editions === SLIDING ? 'sliding-stock' : 'closed-stock');
    box('end-cap', .041, .06, .014, 0, .1925, .167, dark, stock, .005);
    for (const x of [-1, 1]) box('stock-rail', .005, .0125, back - .10, x * .0232, .1845, (back + .10) / 2, dark, stock, .0018);
    side('butt', [[back - .012, .2205], [back + .006, .2235], [back + .016, .214], [back + .0165, .168], [back + .021, .122], [back + .0165, .108], [back + .005, .1065], [back - .003, .117], [back - .005, .160], [back - .012, .178]], .0345, grip, { round: .006, parent: stock });
    box('butt-bridge', .0515, .024, .017, 0, .1865, back + .001, dark, stock, .004);
  }
  // A sling loop at the back of the receiver.
  const loop = mesh('sling-loop', new THREE.TorusGeometry(.0068, .0014, 8, 18), dark, -.0225, .176, .163); loop.rotation.y = Math.PI / 2;

  // --- What sets the versions apart.
  let trim: THREE.Object3D = root;
  const flat = (name: string, material: THREE.Material, w: number, h: number, z: number, y: number, x = .0205) => { for (const s of [-1, 1]) mesh(name, new THREE.BoxGeometry(.0006, h, w), material, s * x, y, z, trim); };
  /** Bands round the fore-end, following its swell. */
  const band = (material: THREE.Material, z: number, width: number, proud = .0009) => {
    const t = (z + .254) / .206, swell = .86 + .14 * Math.sin(t * Math.PI * .62 + .25), deep = swell * (.88 + .12 * t), shape = new THREE.Shape(), w = .0265 * swell + proud, low = .2055 - .055 * deep - proud, mid = .2055 - .0175 * deep;
    shape.moveTo(-w * .8, .2045); shape.quadraticCurveTo(-w, .200, -w, mid); shape.quadraticCurveTo(-w, low + .001, 0, low); shape.quadraticCurveTo(w, low + .001, w, mid); shape.quadraticCurveTo(w, .200, w * .8, .2045); shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 14 }); geometry.translate(0, 0, z - width / 2); mesh('band', geometry, material, 0, 0, 0, trim);
  };
  /** One square of a chequer on either side of the fore-end, bent to it: the lower row or the upper. */
  const patch = (material: THREE.Material, z: number, width: number, row: number) => {
    const at = (end: number, turn: number, s: number) => { const t = (end + .254) / .206, swell = .86 + .14 * Math.sin(t * Math.PI * .62 + .25), deep = swell * (.88 + .12 * t), low = .2055 - .055 * deep, mid = .2055 - .0175 * deep;
      return turn > 1 ? [s * (.0265 * swell + .0012), mid + (turn - 1) * .011, end] : [s * ((2 * turn - turn * turn) * .0265 * swell + .0012), low + turn * turn * (mid - low) - .0006, end]; };
    for (const s of [-1, 1]) {
      const points: number[] = [], index: number[] = [], steps = 6, from = row ? .74 : .42, to = row ? 1.35 : .74;
      for (let i = 0; i <= steps; i++) for (const end of [z, z + width]) points.push(...at(end, from + (to - from) * i / steps, s));
      for (let i = 0; i < steps; i++) { const k = i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); geometry.setIndex(s > 0 ? index.map((_, i) => index[i - i % 3 + (i % 3 ? 3 - i % 3 : 0)]) : index); geometry.computeVertexNormals();
      material.side = THREE.DoubleSide; mesh('square', geometry, material, 0, 0, 0, trim);
    }
  };
  const white = finish('Band white', '#eef1f2', .35);
  {
    trim = only(['post'], 'trim-post');
    // Years of being signed in and out: bare metal where hands and doorframes have been, and tape round the stock.
    const bare = finish('Worn steel', '#8b9296', .42, .8), tape = finish('Tape', '#cfc6a4', .95);
    for (const x of [-1, 1]) { box('wear', .0012, .0016, .05, x * .0197, .166, .06, bare, trim); box('wear', .0012, .0014, .022, x * .0172, .1345, -.02, bare, trim); }
    box('wear', .008, .0008, .06, 0, .2213, .045, bare, trim); box('wear', .012, .0008, .016, 0, .2212, -.03, bare, trim);
    box('tape', .0385, .0565, .02, 0, .1860, .232, tape, trim, .006); const marker = finish('Marker', '#23303f', .9);
    flat('tape-writing', marker, .011, .0028, .232, .196, .0194); flat('tape-writing', marker, .008, .0028, .232, .189, .0194);
  }
  trim = only(['ic'], 'trim-ic'); band(white, -.092, .007); flat('stripe', white, .11, .0032, .072, .1737, .01985);
  {
    trim = only(['roadblock'], 'trim-roadblock');
    const orange = finish('Band orange', '#ff5a0a', .32, 0, { emissive: '#ff4a00', emissiveIntensity: .22 }), silver = finish('Band silver', '#f3f6f7', .22, .1, { emissive: '#cfd6da', emissiveIntensity: .16 });
    [-.085, -.111, -.137, -.163, -.189].forEach((z, i) => band(i % 2 ? silver : orange, z, .026, .0011));
    flat('stripe', orange, .11, .0036, .072, .1737, .01985);
  }
  {
    trim = only(['kopi'], 'trim-kopi');
    band(accent, -.062, .004); band(accent, -.236, .004); flat('stripe', accent, .11, .0018, .072, .1737, .01985);
    // Kopi, dabao: a bag on its string under the front sight, where both sides and whoever holds it can see it.
    box('charm-ring', .012, .016, .008, 0, .168, -.262, dark, trim, .003);
    const bag = new THREE.Group(); bag.name = `${id}__charm`; bag.position.set(0, .163, -.262); trim.add(bag);
    const string = finish('String', '#c9302c', .8), clear = finish('Bag', '#e9eef0', .15, 0, { transparent: true, opacity: .22 }), coffee = finish('Kopi', '#2e1406', .3);
    for (const z of [-1, 1]) { const cord = mesh('string', new THREE.CylinderGeometry(.0007, .0007, .034, 6), string, 0, -.0165, z * .0035, bag); cord.rotation.x = z * -.2; }
    const swell = (r: number, h: number, from: number) => new THREE.LatheGeometry([[0, 0], [r * .7, .0015], [r, h * .25], [r * .98, h * .55], [r * .55, h * .92], [r * .5, h]].map(([x, y]) => new THREE.Vector2(x, y + from)), 18);
    mesh('kopi', swell(.0125, .026, -.074), coffee, 0, 0, 0, bag); mesh('bag', swell(.0138, .043, -.0755), clear, 0, 0, 0, bag); mesh('bag-neck', new THREE.TorusGeometry(.0062, .0011, 6, 14), string, 0, -.034, 0, bag).rotation.x = Math.PI / 2;
    const straw = mesh('straw', new THREE.CylinderGeometry(.0013, .0013, .046, 8), finish('Straw', '#e8d44a', .5), .002, -.040, .003, bag); straw.rotation.x = .16;
  }
  {
    trim = only(['crime'], 'trim-crime');
    // A patrol car's colours: blue and white squares along the side, gilt at the ends.
    const blue = finish('Square blue', '#12357f', .35);
    flat('stripe', blue, .148, .008, .078, .1716, .0201); flat('stripe', accent, .148, .0014, .078, .1767, .0201);
    for (let i = 0; i < 8; i++) for (let row = 0; row < 2; row++) patch((i + row) % 2 ? blue : white, -.204 + i * .0165, .0165, row);
    for (const z of [-.2145, -.070]) band(accent, z, .004, .0016);
    const red = finish('Lamp red', '#c8130a', .2, 0, { emissive: '#ff0a00', emissiveIntensity: .75 }), lamp = finish('Lamp blue', '#0062d8', .2, 0, { emissive: '#006cff', emissiveIntensity: .8 });
    for (const s of [-1, 1]) for (const [z, m] of [[-.2395, red], [-.2255, lamp]] as const) box('lamp', .006, .017, .0135, s * .0225, .1845, z, m, trim, .002);
  }
  {
    // A police fore-end: the light is part of it, under the barrel. The lens and the emitter carry the names the engine
    // drives (weapon-accessory-models), so it works as any fitted torch does.
    const torch = only(TORCH, 'torch');
    side('torch-body', [[-.262, .166], [-.150, .166], [-.156, .146], [-.180, .139], [-.262, .139]], .029, dark, { round: .006, parent: torch });
    tube('torch-head', .0152, .0138, .024, .1525, -.268, dark, 0, torch);
    const lens = mesh('torch-lens', new THREE.CircleGeometry(.0128, 22), finish('Torch lens', '#d8dccf', .15, .1, { emissive: '#fff6dd', emissiveIntensity: 0 }), 0, .1525, -.2806, torch);
    lens.rotation.y = Math.PI; lens.name = 'fps-light-lens';
    const emitter = new THREE.Object3D(); emitter.name = 'fps-light-emitter'; emitter.position.set(0, .1525, -.283); torch.add(emitter);
  }
  {
    // A small red dot on a low mount, over the iron sights' own line. `weapon-optics` puts the glass and the dot in it.
    const sight = only(DOT, 'red-dot');
    box('dot-mount', .022, .009, .05, 0, .2245, .045, dark, sight, .002); box('dot-base', .026, .01, .036, 0, .2325, .045, dark, sight, .003);
    const tubeShape = new THREE.LatheGeometry([[.0158, -.019], [.0182, -.019], [.0186, -.016], [.0174, 0], [.0186, .016], [.0182, .019], [.0158, .019], [.0158, -.019]].map(([x, y]) => new THREE.Vector2(x, y)), 30);
    mesh('dot-sight', tubeShape, dark, 0, DOT_HEIGHT, .045, sight).rotation.x = Math.PI / 2;
    mesh('dot-sight-knob', new THREE.CylinderGeometry(.005, .005, .006, 14), accent, .0205, DOT_HEIGHT, .045, sight).rotation.z = Math.PI / 2;
  }
  socket('muzzle', 0, AXIS, MUZZLE.open); socket('eject', .021, .1865, 0);
  root.userData.weaponHands = { right: [.022, .088, .128], support: [-.03, .158, -.155], magazine: [-.022, .07, -.03] };
  // A plain flag: a cloned model keeps its userData only as far as JSON does, so no materials in here.
  root.userData.mp5 = true;
  mergeStaticParts(root);
  applyMP5Edition(root, edition); [steel, furniture, grip, accent].forEach(material => paintMP5(root, material, edition));
  return root;
}

const MUZZLE = { open: -.336, silenced: -.442 };
const editionOf = (config: string | undefined) => MP5_EDITIONS.find(e => e === config) ?? 'post';
/** Shows one version's parts, with its muzzle and sight. Reversible, and safe on any other gun; `paintMP5` does the colours. */
export function applyMP5Edition(root: THREE.Object3D, config: string | undefined) {
  if (!root.userData.mp5) return () => {};
  const edition = editionOf(config);
  const tagged: [THREE.Object3D, boolean][] = []; root.traverse(node => { if (Array.isArray(node.userData.configs)) tagged.push([node, node.visible]); });
  tagged.forEach(([node]) => { node.visible = (node.userData.configs as string[]).includes(edition); });
  const muzzle = root.getObjectByName('mp5-inspired__socket_muzzle'), home = muzzle?.position.z ?? 0, optic = root.userData.proxyOptic;
  if (muzzle) muzzle.position.z = edition === 'plainclothes' ? MUZZLE.silenced : MUZZLE.open;
  root.userData.proxyOptic = DOT.includes(edition) ? { kind: 'reflex', height: DOT_HEIGHT, lens: .031, radius: .0158, aimDepth: -.3 } : undefined;
  return () => {
    tagged.forEach(([node, visible]) => { node.visible = visible; });
    if (muzzle) muzzle.position.z = home; root.userData.proxyOptic = optic; poseMP5Pair(root, false);
  };
}

/** One of the gun's materials in a version's colours. Give it a copy: clones of the gun share the originals. */
export function paintMP5(root: THREE.Object3D, material: THREE.Material, config: string | undefined) {
  if (!root.userData.mp5) return;
  const edition = editionOf(config), dress = DRESS[edition], m = material as THREE.MeshStandardMaterial;
  if (m.name === 'Metal anodised') { m.color.set(dress.steel); m.roughness = dress.pale ? .38 : .5; m.metalness = dress.pale ? .15 : .6; }
  else if (m.name === 'Polymer') m.color.set(dress.furniture);
  else if (m.name === 'Grip texture') m.color.set(dress.grip ?? dress.furniture);
  else if (m.name === 'Accent') { m.color.set(dress.accent); m.metalness = DOT.includes(edition) ? .7 : 0; }
}

/** Which of two clamped magazines is up in the well: the first, or with `reverse` its neighbour. */
export function poseMP5Pair(root: THREE.Object3D | undefined, reverse: boolean) {
  const part = (name: string) => root?.getObjectByName(`mp5-inspired__magazine-${name}`), first = part('first'), second = part('second'), clamp = part('clamp');
  if (!first || !second || !clamp) return;
  const away = reverse ? -.0285 : .0285;
  (reverse ? second : first).position.set(0, 0, 0); (reverse ? first : second).position.set(away, -.02, 0); clamp.position.x = away / 2;
}
