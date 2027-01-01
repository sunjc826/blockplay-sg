import * as THREE from 'three';
import { traceKit } from './traced-parts';
import { openPort } from './weapon-action';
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

/** The barrel's axis in the gun's own frame, and the red dot's: metres. The iron sights are so many millimetres over the barrel. */
const AXIS = .185, DOT_HEIGHT = .2525, SIGHT_UP = 51.5;
/** How far over to the left the cocking handle stands from upright, in radians. */
const HANDLE_TILT = 1.05;
/** The wide fore-end: millimetres from the muzzle, its foot and top from the barrel, and its half-width in metres. */
const FORE_END = [[54, -14, 21, .0180], [72, -16, 21, .0200], [110, -20, 21, .0222], [160, -25.5, 21, .0245], [204, -32, 21, .0258], [212, -33, 21, .0255]] as const, FORE_POWER = .78;

/**
 * An MP5 traced from side photographs and scaled to its published lengths (docs/ARMORY.md). The outline is the real gun's;
 * nothing inside it is, beyond the bolt that shows in its port.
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
  const grip = finish('Grip texture', dress.furniture, .95), accent = finish('Accent', dress.accent, .42), bright = finish('Bright steel', '#9aa3a8', .34, .85), bore = finish('Bore', '#050606', 1), shade = finish('Shade', '#07090a', .9, .2);
  const K = traceKit(root, id, { muzzle: MUZZLE.open, bore: AXIS });
  /** Pixels of the left-hand photograph to millimetres. */
  const px = (list: readonly (readonly [number, number])[]) => list.map(([x, y]) => [(x - 16) * .5763, (334 - y) * .5763] as const);
  /** A group shown only on these versions. */
  const only = (editions: readonly MP5Edition[], name: string, parent: THREE.Object3D = root) => {
    const group = new THREE.Group(); group.name = `${id}__${name}`; group.userData.configs = [...editions]; parent.add(group); return group;
  };
  // Receiver.
  K.bar('receiver', [[.003, 37], [.0075, 35.5], [.0105, 31], [.0115, 26], [.0142, 20.5], [.0168, 13], [.0190, 6], [.0190, -6], [.0180, -12], [.0150, -14.5]], 193, 404, steel);
  K.bar('receiver-front', [[.0100, 18], [.0165, 14], [.0198, 6], [.0198, -7], [.0180, -14], [.0145, -17]], 193, 246, steel);
  for (const s of [-1, 1]) {
    K.box('groove', .0012, .0098, .142, 321, 2.2, shade, { x: s * .0188, crisp: true }); K.box('groove-rib', .0022, .0026, .142, 321, 2.2, steel, { x: s * .0188, crisp: true });
    for (const y of [8.4, -4]) K.box('rib', .0016, .0022, .146, 321, y, steel, { x: s * .0189, crisp: true });
    K.box('seam', .0008, .0012, .15, 325, 19.4, shade, { x: s * .0145, crisp: true });
    for (const at of [250, 310]) K.box('claw-plate', .0016, .0085, .0165, at, 26, steel, { x: s * .0113 });
    K.pin('receiver-pin', .0024, .0012, 207, -9.5, bore, { x: s * .0197 });
  }
  for (const at of [290.5, 307.5]) K.box('mount-lug', .010, .0042, .0025, at, 38.6, dark);
  K.box('mount-bed', .012, .0014, .019, 299, 37, dark);
  openPort(root, id, { x: .0152, y: AXIS + .0132, z: K.z(266), length: .038, height: .0148, steel, dark }, { stroke: .058, lock: .046, handle: false, hook: .6 });
  // Trigger group and grip.
  K.side('grip-frame', px([[482, 355], [729, 355], [731, 398], [716, 405], [708, 424], [711, 450], [720, 466], [690, 470], [650, 478], [632, 470], [624, 440], [520, 440], [472, 438], [477, 400]]), .031, furniture, { round: .004 });
  K.side('grip', px([[628, 440], [712, 440], [722, 466], [738, 489], [757, 520], [770, 545], [771, 552], [700, 593], [693, 595], [689, 588], [686, 567], [675, 548], [671, 530], [660, 513], [656, 498], [643, 486], [630, 478]]), .033, furniture, { round: .0095 });
  K.side('trigger-guard', px([[496, 426], [519, 450], [530, 483], [540, 499], [552, 506], [600, 506], [622, 498], [648, 486], [640, 458], [630, 426]]), .013, furniture, { round: .0014, holes: [px([[521, 438], [530, 466], [540, 489], [552, 499], [600, 499], [615, 491], [630, 477], [619, 438]])] });
  K.side('trigger', px([[575, 436], [598, 436], [597, 462], [588, 481], [576, 494], [573, 493], [583, 474], [584, 458]]), .008, dark, { round: .0014 });
  K.side('magazine-catch', px([[478, 436], [485, 436], [489, 464], [485, 463]]), .012, dark, { round: .001 });
  const markWhite = finish('Mark white', '#e8ebec', .6), markRed = finish('Mark red', '#d23a2a', .6);
  for (const s of [-1, 1]) {
    const x = s * .0158;
    K.pin('selector', .0068, .0034, (609 - 16) * .5763, (334 - 396) * .5763, dark, { x }); K.box('selector-arm', .003, .006, .030, (635 - 16) * .5763, (334 - 397) * .5763, dark, { x: s * .0172 });
    for (const [mx, my, m] of [[658, 371, markWhite], [673, 410, markRed], [646, 432, markRed]] as const) K.box('mark', .0005, .0040, .0032, (mx - 16) * .5763, (334 - my) * .5763, m, { x: s * .0157, crisp: true });
    K.pin('frame-pin', .0042, .0014, (485 - 16) * .5763, (334 - 426) * .5763, steel, { x: s * .0157 });
    K.side('frame-panel', px([[522, 372], [576, 372], [576, 377], [524, 400]]), .0012, furniture, { x: s * .0154, round: .0003 });
  }
  // Magazine well and magazine.
  K.side('well', px([[396, 352], [482, 352], [470, 438], [409, 413], [414, 400], [413, 378], [405, 367]]), .032, steel, { round: .003 });
  K.side('well-lip', px([[408, 407], [470, 433], [470, 440], [407, 414]]), .0335, steel, { round: .0008 });
  const magazine = new THREE.Group(); magazine.name = `${id}__magazine`; magazine.position.set(0, .152, K.z(246)); root.add(magazine);
  const stick = (into: THREE.Object3D) => {
    // Traced where it stands in the gun, then hung from the magazine's own frame.
    const at = (name: string, parent: THREE.Object3D, editions?: readonly MP5Edition[]) => { const group = editions ? only(editions, name, parent) : new THREE.Group(); group.name = `${id}__${name}`; if (!editions) parent.add(group); return group; };
    const hung = at('magazine-hung', into); hung.position.copy(magazine.position).negate();
    K.side('magazine-body', px([[414, 385], [413, 420], [401, 480], [381, 545], [353, 610], [330, 655], [373, 678], [408, 622], [435, 560], [452, 500], [463, 440], [465, 385]]), .0215, steel, { round: .0022, parent: hung });
    const rib = (share: number, thick: number, m: THREE.Material, parent: THREE.Object3D) => K.ribs('magazine-rib', [[-46, 228.5, 257.5], [-84, 222, 251], [-122, 210.5, 241.5], [-159, 194, 226], [-184, 183.5, 211]], [share], .0232, m, { parent, thick });
    rib(.38, 1.6, dark, hung); rib(.20, 3.2, dark, at('magazine-plain', hung, MP5_EDITIONS.filter(e => !STRIPED.includes(e)))); rib(.20, 3.2, accent, at('magazine-stripe', hung, STRIPED));
    K.side('magazine-foot', px([[330, 651], [375, 674], [374, 682], [327, 658]]), .0242, dark, { round: .0012, parent: hung });
  };
  const first = new THREE.Group(); first.name = `${id}__magazine-first`; magazine.add(first); stick(first);
  // A second one clamped beside it: `poseMP5Pair` puts whichever is in use under the well.
  const pair = only(['crime'], 'magazine-pair', magazine), second = new THREE.Group(); second.name = `${id}__magazine-second`; pair.add(second); stick(second);
  const clamp = new THREE.Group(); clamp.name = `${id}__magazine-clamp`; pair.add(clamp); const jaws = K.box('clamp', .056, .022, .042, 0, 0, dark, { parent: clamp }); jaws.position.set(0, -.083, -.0145);
  poseMP5Pair(root, false);

  // Cocking tube, barrel and front sight.
  K.tube('cocking-tube', .0085, 50, 196, steel, { y: 28 }); K.tube('tube-collar', .0092, 54, 69, steel, { y: 28 });
  const open = only(OPEN, 'open-barrel');
  K.tube('barrel', .0066, 0, 60, dark, { inner: .0046, parent: open }); K.tube('bore', .0047, 1.5, 3, bore, { parent: open });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + Math.PI / 2, lug = K.box('lug', .0055, .0045, .0095, 25, 0, dark, { parent: open });
    lug.position.x = Math.cos(a) * .0076; lug.position.y = AXIS + Math.sin(a) * .0076; lug.rotation.z = a - Math.PI / 2;
  }
  K.tube('barrel-collar', .0108, 36, 51, dark, { parent: open }); K.tube('tube-cap', .0112, 33, 51, dark, { y: 28 });
  K.side('sight-web', px([[78, 268], [105, 268], [104, 345], [81, 345]]), .0125, dark, { round: .002 });
  K.side('sight-neck', px([[76, 276], [105, 276], [104, 263], [81, 263]]), .0165, dark, { round: .003, narrow: .8 });
  K.tube('front-sight-ring', .0131, 36, 50, dark, { inner: .0108, y: SIGHT_UP, turns: 32 });
  K.box('front-sight', .0020, .0118, .003, 43, SIGHT_UP - 5.9, dark, { crisp: true });
  // The wide fore-end, from the right-hand photographs.
  K.loft('fore-end', [[52, -12, 20, .0150], ...FORE_END, [216, -31, 20, .0235]], furniture, { power: FORE_POWER, turns: 32, parent: open });
  for (const s of [-1, 1]) { K.pin('fore-end-pin', .0044, .002, 60, 12, steel, { x: s * .0178, parent: open }); K.pin('fore-end-pin', .0020, .0022, 60, 12, bore, { x: s * .0180, parent: open }); }
  {
    // The barrel is inside the can, and the ribbed fore-end round the back of it.
    const quiet = only(['plainclothes'], 'silencer');
    K.tube('can', .0198, -103, 62, steel, { parent: quiet, turns: 30 }); K.tube('can-cap', .0182, -106, -102, dark, { inner: .0058, parent: quiet, turns: 30 }); K.tube('bore', .0060, -104.6, -102, bore, { parent: quiet });
    K.tube('fore-end', .0240, 56, 212, furniture, { y: -4, parent: quiet, turns: 30 }); for (let i = 0; i < 15; i++) K.tube('fore-end-rib', .0256, 61 + i * 10.1, 66.2 + i * 10.1, grip, { y: -4, parent: quiet, turns: 30 });
  }
  // Cocking handle: out to the left and up, at about 45 degrees.
  const cock = new THREE.Group(); cock.name = `${id}__charging-handle`; cock.position.set(-.0062, AXIS + .0315, K.z(121.6)); root.add(cock);
  const arm = new THREE.Group(); arm.rotation.z = HANDLE_TILT; cock.add(arm);
  const turn = (name: string, r: number, from: number, to: number, m: THREE.Material) => { const part = new THREE.Mesh(new THREE.CylinderGeometry(r, r, to - from, 18), m); part.name = `${id}__${name}`; part.position.y = (from + to) / 2; arm.add(part); return part; };
  turn('handle-root', .0048, -.002, .007, dark); turn('handle-knob', .0074, .005, .0165, dark); turn('handle-end', .0080, .0100, .0155, steel);
  for (const [name, at, long, y, x] of [['handle-slot', 147, .052, 32.6, -.0072], ['handle-notch', 181, .016, 35.4, -.0046]] as const) { const slot = K.box(name, .0012, name === 'handle-notch' ? .0085 : .0042, long, at, y, shade, { x, crisp: true }); slot.rotation.z = -Math.atan2(y - 28, -x * 1000) ; }
  // Rear sight: a slanted drum in its housing, with the plain ring that is looked through standing on it.
  K.box('rear-sight-bed', .0205, .0085, .0335, (679 - 16) * .5763, 37, dark); K.box('rear-sight-base', .0190, .0050, .0300, (680 - 16) * .5763, 41.5, dark);
  const irons = only(IRONS, 'drum-sight');
  const at = (664 - 16) * .5763;
  const drum = K.post('rear-sight-drum', .0098, at + 1, 38, 43, dark, { parent: irons }); drum.rotation.x = .30;
  K.tube('rear-sight', .0112, at - 5, at + 5, dark, { inner: .0091, y: SIGHT_UP, turns: 34, parent: irons });
  for (const s of [-1, 1]) K.side('rear-sight-housing', px([[668, 268], [706, 268], [705, 252], [698, 243], [688, 241], [676, 247], [668, 256]]), .0028, dark, { x: s * .0098, round: .0008, parent: irons });
  for (const s of [-1, 1]) K.pin('rear-sight-screw', .0030, .0012, (695 - 16) * .5763, 42, steel, { x: s * .0112, parent: irons });
  // Stock.
  const fixed = only(FIXED, 'fixed-stock');
  K.side('stock', px([[697, 318], [697, 352], [729, 359], [731, 401], [778, 401], [797, 396], [824, 393], [850, 397], [900, 404], [950, 421], [1000, 441], [1050, 461], [1100, 483], [1150, 507], [1166, 514], [1172, 323], [1100, 325], [950, 324], [900, 322], [880, 319], [855, 309], [830, 295], [800, 279], [778, 267], [768, 263], [740, 261], [728, 264], [721, 273], [714, 300]]), .0385, furniture, { round: .0095, parent: fixed });
  K.side('butt-pad', px([[1171, 322], [1184, 324], [1195, 332], [1196, 340], [1188, 506], [1183, 515], [1166, 516], [1164, 502]]), .0375, grip, { round: .004, parent: fixed });
  K.side('sling-plate', px([[974, 384], [1009, 363], [1062, 363], [1101, 385], [1102, 398], [1064, 423], [1004, 421], [972, 399]]), .002, dark, { x: -.0192, round: .0006, parent: fixed });
  K.side('sling-well', px([[1008, 367], [1064, 367], [1064, 417], [1008, 417]]), .0012, bore, { x: -.0200, round: .0003, parent: fixed }); K.box('sling-bar', .002, .028, .003, (1046 - 16) * .5763, (334 - 392) * .5763, steel, { x: -.0204, parent: fixed });
  for (const s of [-1, 1]) for (const [hx, hy] of [[984, 389], [1088, 395]] as const) { K.pin('stock-screw', .0046, .0012, (hx - 16) * .5763, (334 - hy) * .5763, bright, { x: s * (s < 0 ? .0203 : .0192), parent: fixed }); K.pin('stock-screw', .0026, .0016, (hx - 16) * .5763, (334 - hy) * .5763, bore, { x: s * (s < 0 ? .0204 : .0193), parent: fixed }); }
  for (const s of [-1, 1]) { K.pin('stock-pin', .0050, .002, (748 - 16) * .5763, (334 - 376) * .5763, steel, { x: s * .0188, parent: fixed }); K.pin('stock-pin', .0022, .0026, (748 - 16) * .5763, (334 - 376) * .5763, bore, { x: s * .0188, parent: fixed }); }
  // The other stock slides along the receiver's grooves: drawn out to its full length, or shut.
  for (const [editions, name, back] of [[SLIDING, 'sliding-stock', 679], [CLOSED, 'closed-stock', 529]] as const) {
    const stock = only(editions, name), from = back === 679 ? 384 : 292;
    K.side('end-cap', [[403, 33], [413, 30], [416, 22], [416, -10], [411, -17], [396, -17], [396, -14], [403, -14]], .0410, dark, { round: .003, parent: stock });
    for (const s of [-1, 1]) K.box('stock-rail', .0046, .0086, (back - from) / 1000, (back + from) / 2, 1.2, dark, { x: s * .0216, parent: stock });
    K.side('butt', [[back - 12, 31], [back + 6, 34], [back + 16, 25], [back + 16.5, -17], [back + 21, -63], [back + 16.5, -77], [back + 5, -78.5], [back - 3, -68], [back - 5, -25], [back - 12, -7]], .0345, grip, { round: .006, parent: stock });
    K.box('butt-bridge', .0480, .022, .017, back + 1, 1.5, dark, { parent: stock });
    K.box('sling-loop', .003, .016, .010, 410, -5, steel, { x: -.0222, parent: stock });
  }

  // --- What sets the versions apart.
  const white = finish('Band white', '#eef1f2', .35);
  /** A stripe down both sides of the receiver, under its groove. */
  const stripe = (parent: THREE.Object3D, m: THREE.Material, from: number, to: number, y: number, high: number, proud = 0) => { for (const s of [-1, 1]) K.box('stripe', .0022, high / 1000, (to - from) / 1000, (from + to) / 2, y, m, { x: s * (.0182 + proud), parent, crisp: true }); };
  /** The fore-end's foot, top and half-width at a point along it, and its surface there: `turn` is the angle round from the top. */
  const foreEnd = (at: number) => {
    const i = Math.max(1, FORE_END.findIndex(([px]) => at <= px)), a = FORE_END[i - 1], b = FORE_END[i], t = (at - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t] as const;
  };
  const band = (parent: THREE.Object3D, m: THREE.Material, at: number, width: number, proud = .9) =>
    K.loft('band', [at - width / 2, at, at + width / 2].map(px => { const [foot, top, half] = foreEnd(px); return [px, foot - proud, top + proud * .4, half + proud / 1000] as const; }), m, { power: FORE_POWER, turns: 32, parent });
  const bent = (v: number) => Math.sign(v) * Math.abs(v) ** FORE_POWER;
  /** One square of a chequer on either side of the fore-end, bent to it: the lower row or the upper. */
  const square = (parent: THREE.Object3D, m: THREE.Material, from: number, to: number, row: number) => {
    for (const s of [-1, 1]) {
      const points: number[] = [], index: number[] = [], steps = 6, start = row ? 1.28 : 1.72, end = row ? 1.72 : 2.16;
      for (let i = 0; i <= steps; i++) for (const px of [from, to]) {
        const a = start + (end - start) * i / steps, [foot, top, half] = foreEnd(px);
        points.push(s * (bent(Math.sin(a)) * half + .0010), AXIS + ((foot + top) / 2 + bent(Math.cos(a)) * ((top - foot) / 2 + .8)) / 1000, K.z(px));
      }
      for (let i = 0; i < steps; i++) { const k = i * 2; index.push(...(s > 0 ? [k, k + 1, k + 2, k + 1, k + 3, k + 2] : [k, k + 2, k + 1, k + 1, k + 2, k + 3])); }
      const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); geometry.setIndex(index); geometry.computeVertexNormals();
      m.side = THREE.DoubleSide; K.mesh('square', geometry, m, parent);
    }
  };
  {
    // Years of being signed in and out: bare metal where hands and doorframes have been, and tape round the stock.
    const trim = only(['post'], 'trim-post'), tape = finish('Tape', '#cfc6a4', .95), marker = finish('Marker', '#23303f', .9), bare = finish('Worn steel', '#8b9296', .42, .8);
    K.loft('tape', [[497, -38.5, 6.5, .0196], [497.1, -39.2, 7.4, .0200], [517, -43.5, 6.4, .0200], [517.1, -42.8, 5.6, .0196]], tape, { power: .5, parent: trim });
    for (const s of [-1, 1]) {
      for (const [y, w] of [[-8, .011], [-15, .008]] as const) K.box('tape-writing', .0006, .0028, w, 507, y, marker, { x: s * .0200, parent: trim, crisp: true });
      K.box('wear', .0010, .0012, .044, 330, -6.4, bare, { x: s * .0187, parent: trim, crisp: true }); K.box('wear', .0010, .0012, .020, 236, -6.6, bare, { x: s * .0196, parent: trim, crisp: true });
    }
  }
  { const trim = only(['ic'], 'trim-ic'); band(trim, white, 176, 7); stripe(trim, white, 262, 372, -9, 3.2); }
  {
    const trim = only(['roadblock'], 'trim-roadblock');
    const orange = finish('Band orange', '#ff5a0a', .32, 0, { emissive: '#ff4a00', emissiveIntensity: .22 }), silver = finish('Band silver', '#f3f6f7', .22, .1, { emissive: '#cfd6da', emissiveIntensity: .16 });
    for (let i = 0; i < 5; i++) band(trim, i % 2 ? silver : orange, 191 - i * 24, 24, 1.1);
    stripe(trim, orange, 262, 372, -9, 3.6);
  }
  {
    const trim = only(['kopi'], 'trim-kopi');
    band(trim, accent, 200, 4); band(trim, accent, 66, 4); stripe(trim, accent, 262, 372, -9, 1.8);
    // Kopi, dabao: a bag on its string under the front sight, where both sides and whoever holds it can see it.
    K.box('charm-ring', .010, .010, .008, 43, -13, dark, { parent: trim });
    const bag = new THREE.Group(); bag.name = `${id}__charm`; bag.position.set(0, K.up(43, -16), K.z(43)); trim.add(bag);
    const string = finish('String', '#c9302c', .8), clear = finish('Bag', '#e9eef0', .15, 0, { transparent: true, opacity: .22 }), coffee = finish('Kopi', '#2e1406', .3);
    for (const z of [-1, 1]) { const cord = K.mesh('string', new THREE.CylinderGeometry(.0007, .0007, .034, 6), string, bag); cord.position.set(0, -.0165, z * .0035); cord.rotation.x = z * -.2; }
    const swell = (r: number, h: number, from: number) => new THREE.LatheGeometry([[0, 0], [r * .7, .0015], [r, h * .25], [r * .98, h * .55], [r * .55, h * .92], [r * .5, h]].map(([x, y]) => new THREE.Vector2(x, y + from)), 18);
    K.mesh('kopi', swell(.0125, .026, -.074), coffee, bag); K.mesh('bag', swell(.0138, .043, -.0755), clear, bag);
    const neck = K.mesh('bag-neck', new THREE.TorusGeometry(.0062, .0011, 6, 14), string, bag); neck.position.y = -.034; neck.rotation.x = Math.PI / 2;
    const straw = K.mesh('straw', new THREE.CylinderGeometry(.0013, .0013, .046, 8), finish('Straw', '#e8d44a', .5), bag); straw.position.set(.002, -.040, .003); straw.rotation.x = .16;
  }
  {
    // A patrol car's colours: blue and white squares along the side, gilt at the ends.
    const trim = only(['crime'], 'trim-crime'), blue = finish('Square blue', '#12357f', .35);
    stripe(trim, blue, 254, 402, -9.2, 7, .0003); stripe(trim, accent, 254, 402, -4.9, 1.4, .0007);
    for (let i = 0; i < 8; i++) for (let row = 0; row < 2; row++) square(trim, (i + row) % 2 ? blue : white, 88 + i * 13.5, 101.5 + i * 13.5, row);
    for (const px of [85, 199]) band(trim, accent, px, 4, 1.6);
    const red = finish('Lamp red', '#c8130a', .2, 0, { emissive: '#ff0a00', emissiveIntensity: .75 }), lamp = finish('Lamp blue', '#0062d8', .2, 0, { emissive: '#006cff', emissiveIntensity: .8 });
    for (const s of [-1, 1]) for (const [px, m] of [[62, red], [74, lamp]] as const) K.box('lamp', .006, .015, .0115, px, 2, m, { x: s * .0195, parent: trim });
  }
  {
    // A police fore-end: the light is part of it, under the barrel. The lens and the emitter carry the names the engine
    // drives (weapon-accessory-models), so it works as any fitted torch does.
    const torch = only(TORCH, 'torch');
    K.side('torch-body', [[54, -8], [158, -20], [152, -37], [130, -43], [54, -43]], .028, dark, { round: .006, parent: torch });
    K.tube('torch-head', .0148, 34, 58, dark, { y: -29, parent: torch });
    const lens = K.mesh('torch-lens', new THREE.CircleGeometry(.0126, 22), finish('Torch lens', '#d8dccf', .15, .1, { emissive: '#fff6dd', emissiveIntensity: 0 }), torch);
    lens.position.set(0, K.up(33, -29), K.z(33.4)); lens.rotation.y = Math.PI; lens.name = 'fps-light-lens';
    const emitter = new THREE.Object3D(); emitter.name = 'fps-light-emitter'; emitter.position.set(0, K.up(30, -29), K.z(30)); torch.add(emitter);
  }
  {
    // A small red dot on a low mount, over the iron sights' own line. `weapon-optics` puts the glass and the dot in it.
    const sight = only(DOT, 'red-dot'), high = (DOT_HEIGHT - AXIS) * 1000;
    K.box('dot-mount', .022, .009, .05, 299, 40.5, dark, { parent: sight }); K.box('dot-base', .026, .010, .036, 299, 47.5, dark, { parent: sight });
    const tubeShape = new THREE.LatheGeometry([[.0158, -.019], [.0182, -.019], [.0186, -.016], [.0174, 0], [.0186, .016], [.0182, .019], [.0158, .019], [.0158, -.019]].map(([x, y]) => new THREE.Vector2(x, y)), 30);
    const glass = K.mesh('dot-sight', tubeShape, dark, sight); glass.position.set(0, DOT_HEIGHT, K.z(299)); glass.rotation.x = Math.PI / 2;
    K.pin('dot-sight-knob', .005, .006, 299, high, accent, { x: .0205, parent: sight });
  }
  const socket = (name: string, x: number, y: number, z: number) => { const node = new THREE.Object3D(); node.name = `${id}__socket_${name}`; node.position.set(x, y, z); root.add(node); };
  socket('muzzle', 0, AXIS, MUZZLE.open); socket('eject', .021, AXIS + .0132, K.z(266));
  root.userData.weaponHands = { right: [.022, .088, .122], support: [-.03, .158, -.120], magazine: [-.022, .07, -.03] };
  // A plain flag: a cloned model keeps its userData only as far as JSON does, so no materials in here.
  root.userData.mp5 = true;
  mergeStaticParts(root);
  applyMP5Edition(root, edition); [steel, furniture, grip, accent].forEach(material => paintMP5(root, material, edition));
  return root;
}

const MUZZLE = { open: -.262, silenced: -.368 };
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
