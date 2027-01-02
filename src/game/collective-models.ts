import * as THREE from 'three';
import type { ProxyWeaponModel, ProxyWeaponStudy } from './proxy-weapon-models';
import type { Traced } from './traced-parts';
import { curvedMagazine, tracedProxy, type ProxyMode } from './traced-proxy';
import { openPort } from './weapon-action';
import { buildOpenReflex, windowRadius, type SightWindow } from './weapon-sight-housings';

/**
 * The Collective Corps' three rifles, in millimetres back from the muzzle and up from the bore (docs/ARMORY.md): the QBZ-95-1 from a
 * museum's side photo and the 743 mm on its card, the QBZ-191 from a side photo scaled to 950 mm with its stock out, and the QTS-11
 * from photos of both its sides, taken at an angle and averaged, scaled to 950 mm.
 */
const PALETTE = { receiver: '#252c2b', furniture: '#1d2423', steel: '#2c3031', feed: '#212827', trim: '#48655a', accent: '#bf5547' };
const S = [-1, 1] as const;
const vent = (from: number, to: number, y: number, h: number): Traced[] => [[to, y + h / 4], [to - h / 3, y + h / 2], [from + h / 3, y + h / 2], [from, y + h / 4], [from, y - h / 4], [from + h / 3, y - h / 2], [to - h / 3, y - h / 2], [to, y - h / 4]];
const moved = (points: readonly Traced[], dx: number, dy: number) => points.map(([x, y]) => [x + dx, y + dy] as const);
// The ribbed thirty-round magazine the QBZ-95-1 and the QTS-11 share.
const FRONT: Traced[] = [[517, -28], [516, -44], [513, -60], [507, -76], [499, -93], [489, -109], [478, -123], [466, -135]], REAR: Traced[] = [[578, -28], [578, -46], [576, -64], [572, -82], [565, -102], [555, -123], [541, -146], [521, -168]], SPINE: Traced[] = [[586, -40], [585, -66], [580, -88], [572, -110], [561, -133], [546, -157], [530, -176]];

/** Strong Objection No. 496: the QBZ-95-1. */
const DOT: SightWindow = { width: .044, height: .034, corner: .005, top: .0125 }, DOT_UP = 97, DOT_AT = 452;
export function buildGatekeeper(study: ProxyWeaponStudy, playable: boolean): ProxyWeaponModel {
  const { root, t, m, magazine, handle, finish } = tracedProxy(study, playable, -.395, PALETTE), { receiver, furniture, dark, steel, feed, trim, accent, glass } = m;
  t.birdcage('hider', .0104, 0, 42, 5, steel, dark, { reach: .82 }); for (const px of [44, 49, 54]) t.tube('hider-ring', .0104, px - 1.6, px + 1.6, steel); t.tube('hider-neck', .0092, 41, 64, steel); t.tube('barrel', .0068, 63, 166, steel); t.tube('barrel-collar', .0098, 128, 141, dark); t.side('barrel-lug', [[138, -8], [136, -17], [130, -17], [128, -8]], .0060, dark); t.tube('barrel-root', .0088, 146, 168, steel); t.side('barrel-ear', [[151, 4], [150, 16], [147, 20], [144, 18], [142, 4]], .0050, dark);

  // Fore-end, ribbed all round, under the long hull that carries the handle.
  t.side('fore-end', [[304, 24], [168, 24], [161, 20], [157, -10], [162, -20], [167, -25], [304, -25]], .0470, furniture, { round: .007 });
  for (let i = 0; i < 21; i++) t.side('fore-rib', [[184 + i * 5.5, 20], [181 + i * 5.5, 20], [177 + i * 5.5, 0], [177 + i * 5.5, -23], [180 + i * 5.5, -23], [180 + i * 5.5, 0]], .0490, furniture, { round: .0008 });
  t.side('hull', [[488, 28], [272, 31], [166, 31], [159, 24], [166, 20], [300, 20], [306, 14], [304, -13], [408, -14], [440, -14], [470, -19], [488, -20]], .0450, receiver, { round: .005 }); for (const s of S) { for (const px of [191, 208, 225, 242, 259]) t.side('hull-vent', vent(px - 6.4, px + 6.4, 28, 4), .0016, dark, { x: s * .0186, round: .0004 }); t.box('hull-seam', .0012, .0016, .186, 393, 25, dark, { x: s * .0224 }); }
  for (const s of S) t.side('hull-recess', [[446, -11], [438, -4], [430, 0], [304, 0], [304, -10], [410, -11]], .0014, dark, { x: s * .0224, round: .0004 });
  // The raised carrying handle, open beneath, and the sight tower ahead of it.
  t.side('carry-handle', [[508, 27], [508, 31], [502, 36], [498, 43], [488, 68], [481, 72.4], [316, 69], [306, 67], [299, 60], [283, 40], [271, 31], [271, 24]], .0270, receiver, { round: .0026, holes: [[[469, 44], [468, 57], [460, 62.6], [332, 62.6], [328, 59], [309, 59], [302, 57], [296, 50], [293, 42], [296, 34], [302, 31.6], [457, 31.6], [465, 36]]] });
  t.side('scope-foot', [[198, 30], [188, 41], [166, 41], [166, 30]], .0220, receiver, { round: .002 }); t.side('scope-tower', [[189, 40], [181, 55], [183, 63], [179, 71], [167, 72], [165, 60], [168, 40]], .0130, dark, { round: .0009, holes: [[[178, 66], [178, 61], [171, 61], [171, 66]]] });

  // Behind the grip: the action's housing down to a stepped butt.
  t.side('housing', [[731, 29], [723, 33.6], [700, 32.6], [688, 30], [506, 30], [486, 27], [486, -19], [502, -20], [672, -20], [682, -27], [691, -41], [698, -52], [702, -61], [710, -64], [732, -62], [732, 0]], .0470, receiver, { round: .006 });
  t.side('housing-foot', [[694, -18], [690, -38], [600, -40], [510, -39], [486, -36], [462, -27], [436, -15], [440, -8], [694, -8]], .0350, furniture, { round: .003 });
  t.side('butt-pad', [[728, 31], [733, 27], [734, 10], [738, -6], [742, -29], [743, -45], [740, -57], [733, -64], [724, -65], [724, 31]], .0490, dark, { round: .005 }); for (let i = 0; i < 9; i++) t.box('butt-line', .0400, .0012, .0030, 732.7 + i, 14 - i * 6, dark);
  for (const s of S) {
    t.side('housing-panel', [[686, -15], [680, -4], [518, -3], [504, -17]], .0014, dark, { x: s * .0234, round: .0004 }); t.side('housing-plate', [[676, -17], [673, -7], [522, -6], [512, -17], [516, -21], [598, -21], [604, -17]], .0030, receiver, { x: s * .0232, round: .001 }); t.box('housing-seam', .0012, .0016, .226, 602, 6.4, dark, { x: s * .0236 });
    t.pin('takedown-ring', .0112, .0024, 474, -7, dark, { x: s * .0226 }); t.pin('takedown-pin', .0062, .0036, 474, -7, steel, { x: s * .0230 }); t.pin('rear-pin', .0070, .0024, 713, -7, dark, { x: s * .0236 }); t.pin('rear-pin-head', .0046, .0034, 713, -7, steel, { x: s * .0238 });
    t.pin('selector', .0074, .0044, 390, -8.4, dark, { x: s * .0228 }); t.box('selector-lever', .0036, .0050, .014, 402, -7, steel, { x: s * .0238 }); t.box('faction-panel', .0010, .0100, .046, 340, 12, trim, { x: s * .0226 }); t.box('faction-mark', .0012, .0100, .0070, 372, 12, accent, { x: s * .0226 });
  }
  t.side('ejection-port', [[574, 6], [571, 9], [507, 9], [504, 12], [504, 22], [507, 25], [571, 25], [574, 22]], .0016, dark, { x: .0236, round: .0005 }); t.tube('bolt-body', .0066, 510, 570, steel, { x: .0180, y: 16 }); t.side('sling-loop', [[726, 20], [722, 21], [719, 10], [719, 0], [724, -4], [727, 2]], .0040, steel, { x: -.0250, round: .001 });
  // The later rifle's guard is separate from its grip.
  t.side('trigger-guard', [[381, -12], [380, -46], [366, -52], [357, -57], [325, -56], [315, -50], [308, -36], [306, -21], [297, -19], [299, -12]], .0200, furniture, { round: .0009, holes: [[[374, -22], [372, -30], [374, -38], [367, -43], [356, -48.6], [326, -48.6], [315, -42], [310.6, -31], [312, -20], [319, -15.6], [366, -15.6]]] });
  t.side('trigger', [[351, -14], [350.6, -28], [345, -37], [336.4, -42.6], [335.6, -40.6], [341, -34.6], [343.6, -26], [343, -14]], .0080, dark, { round: .001 });
  t.grip('pistol-grip', [[-14, 372, 410, .0150], [-26, 377, 410, .0150], [-40, 381, 412, .0152], [-55, 385, 416, .0154], [-70, 388, 423, .0156], [-85, 390, 430, .0158], [-97, 391, 437, .0160], [-106, 391, 439, .0162], [-112, 393, 432, .0158], [-117.6, 397, 420, .0136]], furniture); for (let i = 0; i < 13; i++) t.side('grip-groove', [[404 + i * 1.2, -38.6 - i * 3.4], [391 + i * 1.1, -38.6 - i * 3.4], [391 + i * 1.1, -39.8 - i * 3.4], [404 + i * 1.2, -39.8 - i * 3.4]], .0304 + i * .00006, dark, { round: .0003 });

  const { parent, kit } = magazine(540); curvedMagazine(kit, parent, FRONT, REAR, .0236, feed, { ribs: [.16, .50, .84], bars: [2.2, 4.4, 6.6] }); kit.side('magazine-spine', [...SPINE, ...[...REAR.slice(1)].reverse()], .0150, feed, { parent, round: .0016 }); kit.side('magazine-floor', [[466, -131], [461, -135], [462, -143], [512, -181], [529, -181], [533, -173], [520, -166]], .0262, dark, { parent, round: .0014 }); t.side('magazine-catch', [[606, -38], [604, -46], [598, -52], [594, -50], [592, -38]], .0140, dark);
  // The cocking hook rides under the handle.
  const pull = handle(0, 338, 31), hook = t.mesh('handle-hook', new THREE.CylinderGeometry(.0050, .0062, .014, 14), dark, pull); hook.position.y = .006; const bar = t.mesh('handle-bar', new THREE.CylinderGeometry(.0036, .0036, .030, 12), steel, pull); bar.rotation.z = Math.PI / 2; bar.position.y = .011;
  const lens = t.z(DOT_AT), at = new THREE.Group(); root.add(at); t.box('reflex-base', .0220, .0060, .064, DOT_AT - 14, 73.6, dark);
  buildOpenReflex((geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) => { const part = t.mesh('reflex-frame', geometry, material, at); part.position.set(x, y, z); part.rotation.set(rx, ry, rz); }, DOT, t.up(0, DOT_UP), lens, t.up(0, 75), { body: dark, dark, edge: trim }); if (!playable) t.box('reflex-pane', DOT.width, DOT.height, .001, DOT_AT - 3, DOT_UP, glass);
  if (playable) openPort(root, study.id, { x: .0246, y: t.up(0, 17), z: t.z(539), length: .072, height: .018, steel, dark }, { stroke: .075, lock: .066, handle: false });
  return finish({ grip: 398, fore: 240, magazine: 540, eject: [540, 16], hands: { right: [.0230, 402, -62], support: [-.031, 238, -36], magazine: [-.027, 532, -88] }, optic: { kind: 'reflex', up: DOT_UP, lens: DOT_AT, radius: windowRadius(DOT), window: DOT, relief: .183 } });
}

/** Consensus Builder: the QBZ-191. */
const NET_SIGHT = 87, NET_EYE = 682, NET_GLASS = .0180;
export function buildNetwork(study: ProxyWeaponStudy, playable: boolean): ProxyWeaponModel {
  const { root, t, m, magazine, handle, finish } = tracedProxy(study, playable, -.625, PALETTE), { receiver, furniture, dark, steel, feed, trim, accent, glass } = m;
  // The photo leans: the bore drops 45 mm in a metre.
  const p = (points: readonly Traced[]) => points.map(([x, y]) => [x, y - 5 + .045 * x] as const);
  t.birdcage('hider', .0122, 0, 49, 6, steel, dark, { reach: .84 }); t.tube('hider-ring', .0122, 51, 63, dark); t.tube('hider-nut', .0128, 65, 75, steel); t.tube('hider-neck', .0100, 48, 66, dark); t.tube('barrel', .0088, 74, 226, steel); t.tube('bayonet-ring', .0114, 184, 197, dark); t.side('bayonet-lug', p([[197, -10], [195, -23], [185, -23], [185, -10]]), .0070, dark);
  t.side('gas-block', p([[252, 26], [218, 26], [215, 20], [198, 5], [198, -13], [252, -15]]), .0220, steel, { round: .004 }); t.tube('gas-regulator', .0078, 201, 220, dark, { y: 23, turns: 12 }); t.side('gas-lever', p([[207, 20], [207, 29], [203, 31], [197, 30], [195, 22], [199, 18]]), .0060, dark);

  // Ribbed handguard under a rail that runs unbroken to the rear sight.
  t.bar('handguard', [[.0110, -30], [.0200, -26.4], [.0245, -14], [.0245, 12], [.0212, 24], [.0130, 31]], 250, 472, furniture); t.side('handguard-nose', p([[262, 31], [252, 34], [247, 22], [241, -13], [232, -16], [235, -36], [241, -39], [258, -40], [266, -36]]), .0400, furniture, { round: .004, holes: [p([[246, -18], [245, -30], [239, -28], [238, -18]])] });
  t.side('handguard-heel', p([[472, 20], [466, 20], [466, -46], [455, -46], [438, -42], [472, -42]]), .0460, furniture, { round: .003 }); t.rail('top-rail', 256, 642, 30.6, 'up', dark);
  for (const s of S) { const flank = s * .0245; for (let i = 0; i < 10; i++) t.box('handguard-rib', .0030, .0330, .0042, 324 + i * 12.4, -5, furniture, { x: flank }); t.box('handguard-line', .0024, .0030, .150, 392, -18.6, furniture, { x: s * .0236 }); for (const [a, b] of [[302, 332], [340, 370]]) t.side('handguard-vent', vent(a, b, 18, 6), .0020, dark, { x: s * .0226, round: .0004 }); for (const px of [264, 288]) t.pin('handguard-screw', .0040, .0020, px, 19, dark, { x: s * .0226 });
    for (let i = 0; i < 4; i++) t.box('key-slot', .0016, .0044, .024, 276, 7 - i * 7.6, dark, { x: flank });
    t.side('port-line', p([[560, -30], [538, -33], [476, -36], [476, -39], [538, -36], [560, -34]]), .0012, dark, { x: s * .0196, round: .0003 }); t.pin('front-pin', .0056, .0024, 475, -27, steel, { x: s * .0186 }); t.pin('rear-pin', .0050, .0024, 680, 31, dark, { x: s * .0188 });
    t.pin('selector', .0082, .0036, 642, -25, dark, { x: s * .0194 }); t.side('selector-lever', p([[660, -46], [660, -50], [650, -51], [640, -52], [640, -48], [650, -46]]), .0060, steel, { x: s * .0206, round: .0008 }); t.pin('badge', .0068, .0016, 545, -27, trim, { x: s * .0192 }); t.pin('badge-mark', .0036, .0020, 545, -27, accent, { x: s * .0192 }); t.box('faction-panel', .0010, .0090, .040, 615, 9, trim, { x: s * .0192 }); t.box('faction-mark', .0012, .0090, .0060, 588, 9, accent, { x: s * .0192 }); }
  t.side('upper', p([[690, 25], [668, 31], [652, 30], [645, 22], [640, 14], [470, 22], [470, -26], [690, -34]]), .0380, receiver, { round: .004 }); t.side('receiver-tail', p([[694, 9], [703, 0], [712, -5], [715, -12], [702, -40], [700, -58], [684, -61], [678, -66], [664, -66], [676, -40], [676, 24], [688, 22]]), .0390, receiver, { round: .004 });
  t.side('lower', p([[690, -22], [690, -56], [672, -67], [584, -64], [579, -70], [563, -70], [556, -65], [476, -62], [470, -57], [462, -55], [458, -47], [470, -42], [470, -22]]), .0350, receiver, { round: .003 });
  t.side('ejection-port', p([[559, 2], [554, 5], [492, 5], [488, 1], [486, -13], [555, -14], [560, -9]]), .0020, dark, { x: .0186, round: .0005 }); t.tube('bolt-body', .0064, 494, 552, steel, { x: .0140, y: 14 }); t.side('deflector', p([[568, -10], [564, 2], [556, 5], [553, 5], [557, -3], [557, -12], [564, -14]]), .0060, receiver, { x: .0204, round: .0014 });
  t.side('front-sight', p([[284, 36], [282, 49], [276, 50], [272, 46], [256, 42], [250, 34]]), .0190, dark, { round: .002 }); t.tube('front-hood', .0090, 286, 311, dark, { inner: .0070, y: 48 }); t.side('rear-sight', p([[694, 14], [694, 22], [686, 27], [664, 28], [656, 24], [656, 18]]), .0240, dark, { round: .0014 }); for (const s of S) t.pin('rear-knob', .0052, .0040, 670, 49, dark, { x: s * .0130 });
  t.side('trigger-guard', p([[634, -62], [633, -90], [629, -101], [603, -106], [577, -99], [572, -92], [568, -66]]), .0150, receiver, { round: .001, holes: [p([[626, -69], [627, -86], [623, -96], [603, -101], [581, -96], [577, -88], [580, -70]])] }); t.side('trigger', p([[613, -62], [612, -78], [604, -95], [599, -95], [605, -80], [605, -62]]), .0078, dark, { round: .001 }); t.side('magazine-catch', p([[568, -68], [577, -104], [575, -112], [570, -112], [565, -100], [557, -70]]), .0150, dark, { round: .0014 });
  t.grip('pistol-grip', ([[-62, 631, 677, .0144], [-78, 632, 675, .0146], [-92, 630, 678, .0148], [-100, 634, 681, .0150], [-108, 639, 685, .0150], [-122, 643, 690, .0152], [-138, 647, 695, .0154], [-154, 652, 702, .0156], [-168, 656, 709, .0158], [-176, 658, 712, .0160], [-184, 660, 706, .0154], [-191, 663, 685, .0130]] as const).map(([y, a, b, half]) => [y + 24, a, b, half] as const), furniture); for (const s of S) t.side('grip-pad', p([[671, -101], [659, -103], [677, -168], [682, -169], [699, -163]]), .0026, feed, { x: s * .0148, round: .0008 });

  // Telescoping stock with an open triangle behind the cheek.
  t.side('stock-tube', p([[794, -11], [704, -8], [700, -20], [702, -55], [794, -58]]), .0330, furniture, { round: .005 });
  t.side('stock', p([[952, -28], [948, -17], [941, -11], [926, -10], [916, -14], [790, -8], [785, -12], [788, -26], [781, -42], [778, -54], [770, -57], [776, -63], [820, -65], [876, -112], [884, -127], [893, -137], [901, -139], [926, -135], [935, -129], [942, -104], [949, -70]]), .0380, furniture, { round: .006, holes: [p([[912, -68], [911, -107], [905, -110], [872, -84], [868, -74], [873, -66], [882, -64], [904, -65]])] });
  t.side('butt-pad', p([[953, -28], [949, -16], [942, -10.6], [930, -10], [934, -40], [930, -90], [922, -135], [930, -133], [937, -128], [944, -104], [950, -70]]), .0410, dark, { round: .004 }); for (const s of S) t.side('stock-groove', p([[934, -39], [790, -31], [787, -36], [930, -46]]), .0016, dark, { x: s * .0186, round: .0005 }); t.pin('stock-swivel', .0070, .0420, 888, -92, dark);

  const front = p([[476, -56], [474, -78], [469, -100], [461, -124], [450, -147], [437, -168], [424, -184], [411, -197]]), rear = p([[553, -60], [551, -84], [546, -110], [537, -138], [525, -165], [510, -191], [494, -214], [478, -233]]), { parent, kit } = magazine(505);
  curvedMagazine(kit, parent, front, rear, .0240, feed, { ribs: [.34, .64], bars: [1.6, 3.0, 4.4, 5.8], thick: 3 }); kit.side('magazine-floor', p([[411, -193], [406, -197], [410, -206], [474, -243], [484, -238], [482, -228]]), .0268, dark, { parent, round: .0016 });
  const pull = handle(.0192, 505, 2), arm = t.mesh('handle-arm', new THREE.CylinderGeometry(.0042, .0050, .020, 14), dark, pull); arm.rotation.z = Math.PI / 2; arm.position.x = .009; const knob = t.mesh('handle-knob', new THREE.CylinderGeometry(.0058, .0066, .010, 14), dark, pull); knob.rotation.z = Math.PI / 2; knob.position.x = .020;

  // Its own 3× sight: an eight-sided casing with a toothed hood, on a quick-release foot.
  const y = NET_SIGHT, tunnel = { y, turns: 32 };
  t.side('scope-foot', [[634, 37], [634, 49], [562, 50], [556, 47], [556, 37]], .0300, dark, { round: .0014 }); for (const [a, b] of [[571, 584], [613, 628]]) t.side('scope-leg', [[b, 48], [b, 66], [a, 66], [a, 48]], .0220, dark); t.pin('scope-lever', .0056, .0400, 602, 43, steel);
  const eight = Array.from({ length: 9 }, (_, i) => { const a = (i - .5) / 8 * Math.PI * 2; return new THREE.Vector2(Math.sin(a) * .0262, Math.cos(a) * .0262); });
  const casing = (name: string, from: number, to: number, scale: number, inner: number, colour: THREE.Material) => { const shape = new THREE.Shape(eight.slice(0, 8).map(v => v.clone().multiplyScalar(scale))); shape.closePath(); const hole = new THREE.Path(); hole.absarc(0, 0, inner, 0, Math.PI * 2, true); shape.holes.push(hole); const g = new THREE.ExtrudeGeometry(shape, { depth: (to - from) / 1000, bevelEnabled: true, bevelSize: -.0012, bevelOffset: 0, bevelThickness: .0010, bevelSegments: 1, curveSegments: 20 }); g.translate(0, t.up(0, y), t.z(from)); return t.mesh(name, g, colour); };
  casing('scope-casing', 562, 641, 1, .0190, trim); casing('scope-casing-rear', 641, 661, .96, .0190, dark); t.tube('scope-hood', .0258, 532, 563, dark, { ...tunnel, inner: .0222 }); for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI, tooth = t.box('scope-tooth', .0070, .0032, .0060, 530, y, dark, { x: Math.sin(a) * .0240 }); tooth.position.y += Math.cos(a) * .0240; tooth.rotation.z = -a; }
  t.pin('scope-windage', .0088, .0120, 622, y, dark, { x: .0290 }); t.pin('scope-windage', .0088, .0080, 622, y, dark, { x: -.0270 }); t.post('scope-elevation', .0100, 610, y + 22, y + 32, dark); t.post('scope-elevation-cap', .0088, 610, y + 31, y + 39, steel); t.tube('scope-eyepiece', NET_GLASS + .0030, 660, NET_EYE, dark, { ...tunnel, inner: NET_GLASS + .0004 }); t.tube('scope-eyecup', NET_GLASS + .0046, 672, 678, dark, { ...tunnel, inner: NET_GLASS + .0010 }); if (!playable) t.tube('scope-ocular', NET_GLASS, NET_EYE - 4, NET_EYE - 2, glass, tunnel);
  // Front glass, so no daylight shows down it.
  t.tube('scope-objective', .0222, 537, 539, glass, tunnel);
  if (playable) openPort(root, study.id, { x: .0200, y: t.up(0, 14.5), z: t.z(523), length: .078, height: .0205, steel, dark }, { stroke: .075, lock: .066, handle: false });
  return finish({ grip: 660, fore: 340, magazine: 505, eject: [522, 12], hands: { right: [.0230, 662, -82], support: [-.031, 345, -40], magazine: [-.027, 494, -118] }, optic: { kind: 'scope', up: NET_SIGHT, lens: NET_EYE - 4, radius: NET_GLASS, relief: .213 } });
}

/** Win-Win Cooperation: the QTS-11, a rifle under a bolt-action 20 mm launcher. */
const QTS_SIGHT = 170, QTS_EYE = 812, QTS_GLASS = .0185, TUBE = 46;
export function buildQts(study: ProxyWeaponStudy, playable: boolean, mode: ProxyMode): ProxyWeaponModel {
  const { root, t, m, material, launching, magazine, handle, finish } = tracedProxy(study, playable, -.722, PALETTE, mode), { receiver, furniture, dark, steel, feed, trim, accent, glass } = m, bright = material('Study bright steel', '#8b9190', .38, .7);
  t.birdcage('hider', .0112, 0, 50, 5, steel, dark, { reach: .8 }); for (const px of [58, 71, 85, 95]) t.tube('hider-ring', .0114, px - 3, px + 3, steel); t.tube('barrel', .0076, 49, 215, steel); t.tube('barrel-sleeve', .0094, 118, 178, steel); t.tube('gas-tube', .0072, 112, 215, steel, { y: 21 }); t.tube('gas-cap', .0084, 112, 142, dark, { y: 21, turns: 12 }); t.side('gas-link', [[178, 24], [178, -2], [150, -2], [150, 24]], .0120, steel);
  t.tube('launcher-barrel', .0186, 140, 214, steel, { inner: .0104, y: TUBE, turns: 32 }); t.tube('launcher-band', .0192, 180, 184, dark, { inner: .0160, y: TUBE, turns: 32 }); t.tube('launcher-dark', .0106, 152, 155, dark, { y: TUBE });

  // One deep shell holds both barrels, stepping up to the sight and down to the magazine.
  t.side('shell', [[470, -24], [470, 90], [352, 90], [342, 84], [334, 72], [214, 66], [205, 62], [203, 0], [208, -16], [216, -19], [456, -20], [464, -23]], .0480, furniture, { round: .007, narrow: .86 });
  t.side('shell', [[774, 28], [736, 30], [728, 36], [728, 88], [722, 90], [466, 90], [456, -18], [472, -40], [482, -47], [600, -52], [626, -52], [700, -54], [728, -50], [745, -36], [762, -22], [774, -14]], .0500, receiver, { round: .006, narrow: .88 });
  t.side('shell-chin', [[212, 0], [206, -12], [198, -14], [194, -4], [196, 4]], .0300, furniture, { round: .002 });
  for (const s of S) {
    for (const px of [240, 277, 313]) t.side('shell-vent', vent(px - 11, px + 11, 40, 7), .0018, dark, { x: s * .0228, round: .0005 }); for (let i = 0; i < 7; i++) t.box('shell-rib', .0034, .0200, .0048, 262 + i * 32, 5, furniture, { x: s * .0236 });
    t.side('body-plate', [[790, 18], [640, 24], [630, 14], [486, 12], [486, -22], [600, -28], [624, -12], [752, -12], [764, -34], [782, -34], [790, -20]], .0026, furniture, { x: s * .0240, round: .001 }); t.pin('body-pin', .0066, .0040, 468, -34, dark, { x: s * .0238 }); t.pin('body-pin-head', .0036, .0052, 468, -34, steel, { x: s * .0240 }); t.pin('body-pin', .0060, .0040, 768, -20, dark, { x: s * .0246 }); t.pin('body-pin-head', .0034, .0052, 768, -20, steel, { x: s * .0248 }); for (const px of [802, 812]) t.pin('stock-stud', .0038, .0026, px, 26, steel, { x: s * .0204 });
    t.side('selector', [[688, -36], [684, -40], [672, -34], [668, -28], [674, -25], [680, -30]], .0034, steel, { x: s * .0252, round: .0008 }); t.box('faction-panel', .0010, .0110, .050, 560, 66, trim, { x: s * .0226 }); t.box('faction-mark', .0012, .0110, .0080, 526, 66, accent, { x: s * .0226 });
  }
  t.side('ejection-port', vent(536, 618, 26, 23), .0020, dark, { x: .0236, round: .0006 }); t.box('port-bolt', .0060, .0130, .070, 578, 25, steel, { x: .0218 }); t.box('handle-slot', .0016, .0060, .150, 592, 6, dark, { x: .0252 }); for (const [i, px] of [320, 336, 356, 376, 392].entries()) t.pin('shell-button', .0064, .0028, px, 34 + [0, 10, 20, 20, 6][i], dark, { x: -.0226 });

  // The launcher's own bolt lies in the top of the stock, its long handle turned down on the right.
  t.side('launcher-bed', [[834, 70], [720, 70], [720, 32], [834, 32]], .0100, dark, { x: .0158, round: .001 }); t.tube('launcher-bolt', .0150, 722, 830, bright, { x: .0085, y: 51, turns: 28 });
  t.side('stock-arm', [[916, 72], [908, 74], [774, 74], [740, 84], [720, 88], [720, 20], [762, 16], [762, -12], [776, -14], [790, -4], [806, 2], [892, 8], [916, 10]], .0380, furniture, { round: .006 }); t.side('stock-step', [[880, 34], [812, 34], [806, 26], [806, 4], [886, 8]], .0400, furniture, { round: .002 });
  t.side('butt', [[950, 66], [944, 74], [926, 77], [910, 74], [906, 12], [890, 6], [884, -10], [886, -44], [896, -58], [928, -59], [936, -50], [944, -10], [949, 30]], .0420, dark, { round: .006 }); for (const s of S) for (let row = 0; row < 8; row++) for (const px of row % 2 ? [920, 936] : [928]) t.pin('butt-hole', .0030, .0018, px - row * .5, 64 - row * 14, steel, { x: s * .0206 });

  t.side('trigger-guard', [[716, -48], [714, -78], [700, -94], [656, -99], [642, -90], [634, -70], [634, -48]], .0160, receiver, { round: .0012, holes: [[[708, -56], [707, -76], [697, -88], [658, -93], [648, -86], [642, -70], [644, -56]]] }); t.side('trigger', [[680, -50], [679, -68], [672, -83], [665, -87], [664, -84], [670, -76], [672, -64], [670, -50]], .0080, steel, { round: .001 }); t.side('magazine-catch', [[640, -48], [638, -88], [630, -92], [620, -84], [618, -48]], .0160, dark, { round: .0014 });
  t.grip('pistol-grip', [[-46, 703, 746, .0150], [-60, 706, 744, .0150], [-76, 710, 749, .0152], [-94, 714, 757, .0154], [-112, 717, 766, .0156], [-130, 720, 774, .0158], [-150, 724, 782, .0162], [-164, 725, 787, .0166], [-172, 726, 776, .0160], [-179, 732, 752, .0132]], furniture); for (let i = 0; i < 12; i++) t.side('grip-groove', [[741 + i * 1.8, -82 - i * 5], [721 + i * 1.6, -82 - i * 5], [721 + i * 1.6, -83.6 - i * 5], [741 + i * 1.8, -83.6 - i * 5]], .0306 + i * .0001, dark, { round: .0003 });

  const rifle = magazine(556, !launching), dx = 14, dy = -15; curvedMagazine(rifle.kit, rifle.parent, moved(FRONT, dx, dy), moved(REAR, dx, dy), .0236, feed, { ribs: [.16, .50, .84], bars: [2.2, 4.4, 6.6] }); rifle.kit.side('magazine-spine', [...moved(SPINE, dx, dy), ...[...moved(REAR.slice(1), dx, dy)].reverse()], .0150, feed, { parent: rifle.parent, round: .0016 }); rifle.kit.side('magazine-floor', moved([[466, -131], [461, -135], [462, -143], [512, -181], [529, -181], [533, -173], [520, -166]], dx, dy), .0262, dark, { parent: rifle.parent, round: .0014 });
  // One grenade at a time goes in under the launcher's bolt.
  const shell = magazine(784, launching); shell.kit.tube('launcher-round', .0098, 742, 822, feed, { parent: shell.parent, x: .0060, y: 52 }); shell.kit.tube('launcher-round-tip', .0099, 736, 760, accent, { parent: shell.parent, x: .0060, y: 52 });
  // The handle in hand is the one that is worked: the rifle's small knob, or the launcher's lever.
  const lever = new THREE.Group(), knob = new THREE.Group(), pull = launching ? handle(.0210, 741, 50) : handle(.0240, 526, 6), still = new THREE.Group();
  still.position.set(launching ? .0240 : .0210, t.up(0, launching ? 6 : 50), t.z(launching ? 526 : 741)); root.add(still); (launching ? pull : still).add(lever); (launching ? still : pull).add(knob); lever.rotation.z = -2.86;
  for (const [name, wide, narrow, from, to] of [['lever-root', .0085, .0070, -.006, .012], ['lever-arm', .0056, .0048, .010, .060], ['lever-knob', .0056, .0092, .058, .080], ['lever-end', .0092, .0070, .080, .083]] as const) t.mesh(name, new THREE.CylinderGeometry(narrow, wide, to - from, 16), bright, lever).position.y = (from + to) / 2;
  const stub = t.mesh('rifle-knob', new THREE.CylinderGeometry(.0050, .0064, .020, 14), bright, knob); stub.rotation.z = Math.PI / 2; stub.position.x = .009;

  // Rangefinder box along the top, and the big sight clamped over it.
  t.side('computer', [[738, 90], [738, 134], [704, 138], [392, 138], [372, 134], [366, 90]], .0500, dark, { round: .003 }); for (const s of S) t.tube('computer-eye', .0115, 366, 374, glass, { x: s * .0125, y: 114, turns: 24 }); for (let i = 0; i < 6; i++) t.pin('computer-button', .0032, .0024, 448 + i * 13, 122, steel, { x: -.0256 }); t.box('computer-stripe', .0014, .0070, .120, 560, 120, trim, { x: .0252 }); for (const px of [428, 664]) t.pin('computer-latch', .0066, .0060, px, 102, steel, { x: .0270 });
  t.side('scope-foot', [[672, 137], [672, 145], [534, 145], [534, 137]], .0320, dark); t.side('scope-leg', [[646, 144], [642, 154], [590, 154], [584, 144]], .0240, dark); t.pin('scope-clamp', .0070, .0420, 616, 143, steel);
  const at = { y: QTS_SIGHT, turns: 34 };
  t.tube('scope-bell', .0290, 446, 494, dark, { ...at, inner: .0250 }); for (const [a, b] of [[492, 504], [542, 552]]) { t.tube('scope-focus', .0300, a, b, dark, { ...at, turns: 18, inner: .0220 }); } t.tube('scope-neck', .0240, 502, 516, dark, { ...at, inner: .0215 }); t.tube('scope-sleeve', .0272, 514, 544, dark, { ...at, inner: .0220 }); t.tube('scope-objective', .0252, 454, 457, glass, at); t.tube('scope-barrel', .0232, 550, 612, dark, { ...at, inner: .0204 });
  t.bar('scope-body', [[.0170, QTS_SIGHT - 28], [.0262, QTS_SIGHT - 20], [.0262, QTS_SIGHT - 19.8], [.0204, QTS_SIGHT - 19.6]], 606, 724, trim); for (const s of S) t.side('scope-side', [[724, QTS_SIGHT - 20], [724, QTS_SIGHT + 20], [716, QTS_SIGHT + 26], [616, QTS_SIGHT + 28], [606, QTS_SIGHT + 20], [606, QTS_SIGHT - 20]], .0060, trim, { x: s * .0236, round: .002 }); t.side('scope-roof', [[718, QTS_SIGHT + 21], [716, QTS_SIGHT + 27], [616, QTS_SIGHT + 29], [610, QTS_SIGHT + 21]], .0470, trim, { round: .003 });
  t.tube('scope-ring', .0232, 722, 744, dark, { ...at, turns: 18, inner: .0200 }); t.tube('scope-eyepiece', .0222, 743, 790, dark, { ...at, inner: QTS_GLASS + .0004 }); t.tube('scope-eyecup', .0222, 788, QTS_EYE, dark, { ...at, inner: QTS_GLASS + .0004, taper: .0280 });
  // In launcher mode the upgraded one is aimed through the scope beside this, so this one always has its own glass.
  t.tube('scope-ocular', QTS_GLASS, QTS_EYE - 22, QTS_EYE - 20, glass, at);
  if (playable && !launching) openPort(root, study.id, { x: .0248, y: t.up(0, 25), z: t.z(577), length: .084, height: .025, steel, dark }, { stroke: .075, lock: .066, handle: false });
  return finish({ grip: 732, fore: 330, magazine: 556, eject: [578, 25], hands: { right: [.0230, 736, -98], support: [-.031, 335, -30], magazine: [-.027, 548, -102] }, optic: { kind: 'scope', up: QTS_SIGHT, lens: QTS_EYE - 6, radius: QTS_GLASS, relief: .1566 }, launcher: { muzzle: [140, TUBE], magazine: 784, hand: [.018, 784, 66], eject: [780, 56] } });
}
