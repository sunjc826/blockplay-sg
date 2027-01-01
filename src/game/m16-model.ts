import * as THREE from 'three';
import { traceKit } from './traced-parts';
import { openPort } from './weapon-action';
import { mergeStaticParts } from './weapon-part-merge';

/**
 * The M16A1, traced from a museum's side photo scaled to its published 986 mm (docs/ARMORY.md). The photo rises half a degree
 * towards the muzzle, which `level` takes out. The bore stays at .188, where the game's rounds leave.
 */
export const M16_SIGHT_LINE = .2513;

export function buildM16() {
  const id = 'm16-inspired', root = new THREE.Group(); root.name = id;
  // Material names matter: armory-visuals paints skins onto "Polymer".
  const material = (name: string, color: string, roughness: number, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); m.name = name; return m; };
  const steel = material('Metal anodised', '#3b4144', .5, .55), furniture = material('Polymer', '#26292a', .62), dark = material('Dark metal', '#16191a', .7, .3);
  const grey = material('Magazine grey', '#565d60', .55, .45), bright = material('Machined edges', '#7b8486', .4, .7), texture = material('Grip texture', '#141617', 1);
  furniture.userData.grain = .35;
  const t = traceKit(root, id, { muzzle: -.59, bore: .188, level: [.6, .0095] });

  // Stock: slab-sided with rounded edges, thinner at the wrist, and a rubber butt plate raked to follow the shoulder.
  t.loft('stock', [[733, -42, 7, .0162], [760, -47, 7.5, .0168], [790, -54, 7.5, .0174], [820, -65, 7.5, .018], [870, -84.5, 7.5, .0188], [930, -103.5, 7.5, .0196], [968, -117, 7.2, .02, -2], [976, -118, 6.6, .02, -4]], furniture, { power: .6 });
  t.loft('butt-plate', [[975, -118.5, 7, .0205, -4], [982, -118, 5, .0203, -6], [986.4, -112, -2, .0175, -9]], dark, { power: .6 });
  t.side('stock-collar', [[736, 9.5], [728, 9.5], [728, -26], [736, -20]], .031, steel);

  // Receiver: the forging in two halves, the magazine well under it and the trigger guard cut right through.
  t.side('lower', [[731, -24], [731, -41], [722, -41.5], [714, -45], [709, -52], [708, -58], [612, -58], [616, -84], [548, -71], [547, -66], [548.5, -36], [546, -31], [540, -29], [537, -24]], .0232, steel);
  t.side('well', [[602, -36], [604, -60], [613, -72], [616, -82], [548, -69], [548.5, -36]], .0262, steel);
  t.side('well-lip', [[616, -79], [617, -87], [606, -86], [546.5, -74.5], [546, -70], [548, -67]], .0288, steel, { round: .001 });
  t.side('fence', [[627, -25], [540, -25], [538, -29], [542, -33], [601, -33], [604, -44], [610, -50], [614, -57], [628, -55], [629, -30]], .029, steel, { round: .0015 });
  t.side('trigger-guard', [[673, -56], [672, -88], [663, -87.5], [614, -87], [611, -84], [612, -56]], .0125, steel, { round: .001, holes: [[[667, -58], [666, -72], [662, -80], [657, -84], [622, -84], [617, -78], [615, -67], [618, -58]]] });
  t.side('trigger', [[656, -56], [656.5, -66], [654.5, -75], [649.8, -82], [648.6, -81.4], [651.5, -74], [652.6, -66], [650, -60], [645, -56]], .0068, dark, { round: .001 });
  t.side('grip-tang', [[708, -56], [707, -72], [674, -72], [674, -56]], .0245, steel);
  t.grip('pistol-grip', [[-60, 674, 708, .0124], [-72, 674, 707.4, .0128], [-86, 677.5, 715, .0134], [-100, 684.5, 725.5, .014], [-118, 692, 738.5, .0146], [-134, 699, 750, .0149], [-143, 703.5, 756.5, .0149], [-149, 705, 735, .0144], [-154.5, 706, 713, .012]], furniture);
  t.grip('grip-texture', [[-82, 683, 709, .0136], [-86, 684, 710.5, .0140], [-100, 690, 720.5, .0147], [-118, 697.5, 733.5, .0153], [-134, 704.5, 745, .0156], [-140, 707.5, 748, .0156], [-142.5, 716, 742, .0153]], texture);
  t.side('receiver', [[731, 9], [545, 13], [539, 12], [537, 8], [537, -24.5], [731, -24.5]], .0262, steel);
  t.side('receiver-top', [[711, 5], [711, 18], [706, 22], [537, 20.5], [537, 5]], .019, steel);
  for (const s of [-1, 1]) { t.pin('pin', .0036, .0022, 683, -41, bright, { x: s * .0118 }); t.pin('pin', .0028, .0022, 655, -46, bright, { x: s * .0118 }); t.pin('pin', .0042, .0024, 541, -27, dark, { x: s * .0142 }); }
  t.box('magazine-catch', .003, .016, .013, 619, -43, dark, { x: .0148 }); t.pin('magazine-button', .0045, .003, 619, -43, bright, { x: .0158 });
  t.box('bolt-catch', .003, .026, .010, 625, -30, dark, { x: -.0142 }); t.pin('selector', .0066, .004, 683, -31, dark, { x: -.0126 }); t.box('selector-lever', .003, .0042, .020, 675, -31, dark, { x: -.0148 });
  // Forward assist and its long fairing, and the cocking handle behind the carry handle.
  t.tube('assist-fairing', .0088, 640, 712, steel, { y: 1, x: .0135, taper: .0092 }); t.tube('assist-plunger', .0062, 711, 727, bright, { y: 1, x: .0165 });
  t.box('charging-handle', .040, .0072, .012, 719, 14.5, dark); t.box('charging-handle-shaft', .011, .006, .026, 706, 14.5, dark);
  // The port, a raised lip round it, and its sprung cover: shut until the first shot throws it open, hinged along its lower edge.
  t.box('port-lip', .0022, .036, .0034, 631, -4, steel, { x: .0136 });
  const cover = new THREE.Group(); cover.name = `${id}__dust-cover`; cover.position.set(.0144, t.up(588, -14), t.z(588)); root.add(cover);
  const flap = (name: string, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const part = t.mesh(name, new THREE.BoxGeometry(w, h, d), m, cover); part.position.set(x, y, z); };
  flap('cover', .0016, .0185, .076, 0, .0098, 0, steel); for (const s of [-1, 1]) flap('cover-panel', .0022, .0125, .027, 0, .0098, s * .022, grey); flap('cover-catch', .0032, .004, .012, .0004, .0125, 0, bright);

  // Carry handle: two thin walls either side of the sighting channel, so the eye looks along the middle of it.
  const under: [number, number][] = [[673, 20.5], [676.5, 25], [675, 33], [670.5, 42], [664, 47.5], [655, 49], [552, 49], [545, 45.5], [541, 38], [541.5, 29], [545.5, 23], [552, 20.5]];
  t.side('carry-handle', [[711, 18], [703, 25], [695, 37], [690, 47], [686, 53], [640, 53], [550, 52.4], [543, 48.5], [538.3, 38], [537, 30], [537, 18]], .0165, steel, { holes: [under], round: .0009 });
  for (const s of [-1, 1]) {
    t.side('handle-wall', [[692, 44], [685.5, 57], [681, 62], [675, 63.5], [640, 59.5], [600, 56], [551, 53], [544, 48.5], [548, 48], [655, 48], [664, 46], [670, 40]], .0032, steel, { x: s * .0076, round: .0008 });
    t.pin('windage-drum', .0080, .003, 679, 50.5, dark, { x: s * .0106 }); t.pin('windage-screw', .0028, .0012, 679, 50.5, bright, { x: s * .0124 });
  }
  const peep = new THREE.Shape(); peep.absarc(0, 0, .0064, 0, Math.PI * 2, false); const eye = new THREE.Path(); eye.absarc(0, 0, .0044, 0, Math.PI * 2, true); peep.holes.push(eye);
  t.mesh('rear-sight', new THREE.ExtrudeGeometry(peep, { depth: .0018, bevelEnabled: false, curveSegments: 24 }), dark).position.set(0, M16_SIGHT_LINE, t.z(680));

  // Handguard: two ribbed halves, three-cornered and tapering, between the sprung ring and the front cap.
  for (const [from, to, r] of [[516, 531, .0202], [518, 520, .0212], [522, 524, .0212], [526, 528, .0212]] as const) t.tube('delta-ring', r, from, to, steel, { turns: 28 });
  t.tube('barrel-nut', .0165, 509, 540, dark);
  const guard: [number, number, number, number][] = [[214, -18.4, 19.4, .0184]];
  for (let px = 218; px <= 496; px += 4) { const ridge = px < 478 ? (1 - Math.cos((px - 226) / 24.4 * Math.PI * 2)) / 2 : 1; guard.push([px, -37 + (500 - px) * .064, 24 - (500 - px) * .0148 - 2.2 * (1 - ridge), .0186 + (px - 218) / 278 * .0076 - .0008 * (1 - ridge)]); }
  guard.push([502, -36.5, 24, .0263], [507, -33, 22.4, .025], [510.5, -28, 18.5, .0215]);
  t.loft('handguard', guard, furniture, { power: .84, peak: .4 });
  t.loft('handguard-cap', [[209.5, -18, 18.5, .0178], [217, -20, 20.6, .0192]], steel, { power: .84, peak: .4 });

  // Barrel, the forged front sight tower with its bayonet lug, and the birdcage.
  t.tube('barrel', .0068, 47, 170, steel); t.tube('barrel-root', .0078, 168, 214, steel);
  t.side('front-tower', [[212, 18], [211.5, 24], [189.5, 53], [184, 51], [180, 49], [169, 49], [168, 12], [168, -14], [176, -14], [178, -10], [201, -10], [203, -14], [205, -21], [211, -19]], .0112, steel, { round: .0012, holes: [[[205.5, 20], [190, 43], [186, 46], [180.6, 45], [180.4, 37], [174, 34.5], [173.4, 22], [177, 17.6], [201, 17.6]], [[201.5, 9.6], [201.5, 4.8], [179.5, 4.8], [179.5, 9.6]]] });
  for (const px of [206.5, 173]) t.tube('sight-band', .0106, px - 4.6, px + 4.6, steel);
  for (const s of [-1, 1]) t.side('front-sight-ear', [[193, 48], [185, 60], [180.5, 63.7], [174, 63.7], [169.2, 58.5], [169, 48]], .0026, steel, { x: s * .0058, round: .0006 });
  const post = t.box('front-sight', .0028, M16_SIGHT_LINE - t.up(176, 47), .0028, 176, 0, dark); post.position.y = (M16_SIGHT_LINE + t.up(176, 47)) / 2;
  t.side('bayonet-lug', [[177, -12], [177, -26], [169, -26], [168.6, -22.5], [160, -22], [158, -20], [158.4, -14], [166, -11.5]], .0094, steel, { round: .001 });
  t.birdcage('birdcage', .0098, 0, 30.5, 6, steel, dark); t.tube('birdcage-neck', .0076, 30, 48, dark); t.tube('birdcage-ring', .0096, 33.5, 38, steel); t.tube('birdcage-nut', .0102, 40.5, 48, steel, { turns: 6 });

  // The thirty-round magazine curves forward below its straight top; ribs pressed down each flank.
  const magazine = new THREE.Group(); magazine.name = `${id}__magazine`; magazine.position.set(0, .16, -.010); root.add(magazine);
  // Drawn in its own frame, which is where the hand takes it from.
  const m = traceKit(root, id, { muzzle: -.59 + .010, bore: .188 - .16, level: [.6, .0095] });
  const rows = [[-60, 549.5, 610], [-85, 549.5, 610], [-108, 546, 608], [-130, 540.5, 603.5], [-152, 534, 597.5], [-173, 528.5, 590.5]] as const;
  m.side('magazine-body', [...rows.map(([y, , back]) => [back, y] as const), [587, -187], [583, -190.5], [528.4, -174], ...rows.map(([y, front]) => [front, y] as const).reverse().slice(1)], .0222, grey, { parent: magazine, round: .0016 });
  m.ribs('magazine-rib', rows.slice(1), [.12, .42, .66, .88], .0234, grey, { parent: magazine }); m.side('magazine-floor', [[588, -186], [583.5, -192], [527.6, -175.4], [527.4, -171]], .0238, dark, { parent: magazine, round: .0008 });
  for (const [name, x, y, z] of [['muzzle', 0, .188, -.59], ['eject', .031, t.up(588, -4), t.z(588)]] as const) { const node = new THREE.Object3D(); node.name = `${id}__socket_${name}`; node.position.set(x, y, z); root.add(node); }
  root.userData.weaponHands = { right: [.0225, .098, .118], support: [-.028, .160, -.215], magazine: [-.025, .055, -.030] };
  // The cocking handle only hooks the bolt, which leaves it behind: it stays forward when the bolt does not.
  openPort(root, id, { x: .0142, y: t.up(588, -4.5), z: t.z(588), length: .072, height: .0175, steel, dark }, { stroke: .075, lock: .070, handle: false, catch: { at: [-.045, .160, .060], turn: [-.15, -1.2, .3] } });
  mergeStaticParts(root);
  return root;
}
