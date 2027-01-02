import * as THREE from 'three';
import type { ProxyWeaponModel, ProxyWeaponStudy } from './proxy-weapon-models';
import type { Traced } from './traced-parts';
import { tracedProxy, type ProxyMode } from './traced-proxy';
import { openPort } from './weapon-action';

/**
 * Peace Offering: the XM29, traced from side photos of the whole gun and of its two halves apart, scaled to the published 890 mm
 * (docs/ARMORY.md). The launcher, its barrel and the stock are one shell; the carbine hangs beneath it.
 */
const K = 890 / 876, SIGHT = 148, EYE = 662, GLASS = .0200, TOP = 49.5;
/** The photo of the whole gun runs a little short, with its bore two millimetres low. */
const p = (points: readonly Traced[]) => points.map(([x, y]) => [x * K, (y + 2) * K] as const);
export function buildOicw(study: ProxyWeaponStudy, playable: boolean, mode: ProxyMode): ProxyWeaponModel {
  const { root, t, m, launching, magazine, handle, finish } = tracedProxy(study, playable, -.505, { receiver: '#7a6950', furniture: '#6b5b43', steel: '#3d4040', feed: '#3a3c3a', trim: '#526f85', accent: '#e7bc68' }, mode);
  const { receiver, furniture, dark, steel, feed, trim, accent, glass } = m, S = [-1, 1] as const;

  // Two muzzles: the 20 mm barrel with its brake over the carbine's pronged one.
  t.tube('launcher-brake', .0140, 0, 32, dark, { inner: .0102, y: TOP, turns: 28 }); t.tube('launcher-neck', .0126, 31, 37, dark, { inner: .0102, y: TOP }); t.tube('launcher-barrel', .0150, 36, 98, steel, { inner: .0102, y: TOP, turns: 28 }); t.tube('launcher-dark', .0102, 40, 43, dark, { y: TOP });
  for (const s of S) t.box('launcher-port', .0020, .0060, .014, 18, TOP, dark, { x: s * .0134 }); t.birdcage('hider', .0092, 2, 48, 4, steel, dark, { reach: .8 }); t.tube('hider-nut', .0098, 47, 56, dark); t.tube('barrel', .0074, 55, 90, steel);

  // The shell: launcher on top, stock behind, all one long moulding.
  t.side('shell', p([[876, 95], [676, 95], [668, 97], [642, 114], [628, 117], [300, 102], [288, 98], [246, 93], [238, 87], [180, 84], [100, 74], [92, 68], [84, 45], [88, 27], [500, 28], [505, 24], [505, -8], [556, -10], [556, -29], [700, -45], [862, -59], [872, -59], [870, 0]]), .0560, receiver, { round: .008, narrow: .86 });
  // In the launcher's hands the right hatch is the door over its port, hinged along its foot.
  const door = playable && launching ? new THREE.Group() : undefined; if (door) { door.name = `${study.id}__port-hatch`; door.position.set(.0258, t.up(0, 40 * K), t.z(699 * K)); root.add(door); }
  t.side('butt-pad', p([[868, 96], [878, 96], [874, 40], [872, 0], [880, -58], [878, -61], [862, -60], [864, 0]]), .0520, dark, { round: .004 });
  for (const s of S) {
    const skin = s * .0266, slot = (from: number, to: number, y: number, x = skin) => t.side('vent', p([[to, y + 2], [to - 2, y + 3.4], [from + 2, y + 3.4], [from, y + 2], [from, y - 2], [from + 2, y - 3.4], [to - 2, y - 3.4], [to, y - 2]]), .0016, dark, { x, round: .0004 });
    for (const [a, b] of [[96, 113], [124, 142], [162, 181], [190, 210], [221, 240]]) slot(a, b, 58, s * .0252); for (const [a, b] of [[96, 113], [124, 142], [165, 186]]) slot(a, b, 40, s * .0258);
    t.side('track', p([[533, 92], [290, 92], [286, 88], [286, 74], [290, 70], [533, 70]]), .0014, dark, { x: s * .0246, round: .0005 }); t.side('track-cover', p([[530, 89], [294, 89], [294, 74], [530, 74]]), .0022, furniture, { x: s * .0248, round: .0008 });
    t.side('stock-frame', p([[764, 74], [759, 78], [638, 72], [632, 66], [632, 32], [636, 28], [646, 28], [652, 34], [745, 34], [750, 28], [762, 28]]), .0014, dark, { x: s * .0260, round: .0005 }); const hatch = t.side('stock-hatch', p([[759, 70], [640, 66], [640, 38], [759, 38]]), .0026, furniture, { x: s * .0258, round: .001, parent: s > 0 && door ? door : root }); if (s > 0 && door) hatch.position.sub(door.position);
    t.box('stock-seam', .0014, .0018, .108, 830, 19, dark, { x: s * .0268 }); t.side('stock-line', p([[768, 16], [765, 16], [765, -52], [768, -52]]), .0012, dark, { x: s * .0276, round: .0003 });
    for (const [px, py, r] of [[604, -2, .0082], [750, -20, .0078]]) { t.pin('stock-pin', r, .0026, px * K, (py + 2) * K, dark, { x: s * .0274 }); t.pin('stock-pin-head', r * .55, .0034, px * K, (py + 2) * K, steel, { x: s * .0278 }); } t.pin('stock-pin', .0040, .0020, 822, 56, dark, { x: s * .0258 }); t.pin('front-pin', .0056, .0024, 175 * K, 40 * K, dark, { x: s * .0258 });
    t.box('faction-panel', .0010, .0110, .042, 545, 56, trim, { x: s * .0258 }); t.box('faction-mark', .0012, .0110, .0070, 517, 56, accent, { x: s * .0258 });
  }
  t.side('shell-shadow', p([[500, 28], [90, 27], [86, 20], [500, 16]]), .0380, dark);

  // Carbine: a slotted fore-end running back into its receiver, well and guard.
  t.side('fore-end', p([[330, 14], [92, 20], [84, 12], [78, -8], [76, -26], [84, -28], [150, -32], [300, -38], [318, -46], [330, -48]]), .0460, receiver, { round: .006, narrow: .9 });
  t.side('carbine', p([[505, 16], [326, 14], [326, -50], [400, -52], [480, -54], [512, -54], [517, -43], [526, -31], [540, -26], [556, -25], [556, -9], [505, -8]]), .0420, receiver, { round: .003 }); t.side('carbine-top', p([[505, 26], [398, 25], [398, 12], [505, 12]]), .0300, dark);
  for (const s of S) {
    for (const [a, b] of [[97, 116], [125, 142], [163, 184]]) t.box('fore-vent', .0014, .0062, (b - a) / 1000, (a + b) / 2 * K, -9, dark, { x: s * .0226 }); for (const px of [165, 236]) { t.pin('fore-knob', .0070, .0060, px * K, 13, dark, { x: s * .0208 }); t.pin('fore-knob-head', .0046, .0072, px * K, 13, steel, { x: s * .0214 }); }
    t.box('carbine-track', .0014, .0050, .118, 340 * K, 14, dark, { x: s * .0212 }); t.side('port-cover', p([[386, -12], [330, -11], [330, -24], [386, -26]]), .0020, s > 0 ? dark : furniture, { x: s * .0212, round: .0006 }); t.pin('carbine-pin', .0050, .0022, 398 * K, -21, dark, { x: s * .0212 }); t.pin('carbine-pin', .0042, .0022, 452 * K, -36, dark, { x: s * .0212 });
    t.side('selector', p([[490, -17], [488, -21], [478, -25], [470, -23], [467, -18], [471, -13], [479, -12], [486, -14]]), .0030, dark, { x: s * .0218, round: .0008 }); t.pin('selector-head', .0030, .0038, 476 * K, -16, steel, { x: s * .0222 });
    for (const [px, py, mat] of [[407, -60, accent], [410, -79, dark], [425, -87, dark]] as const) t.box('mode-button', .0022, .0110, .011, px * K, (py + 2) * K, mat, { x: s * .0118 });
  }
  t.side('well', p([[402, -48], [402, -91], [384, -88], [326, -78], [324, -72], [324, -44]]), .0310, receiver, { round: .002 });
  t.side('trigger-guard', p([[482, -50], [482, -73], [471, -76], [446, -91], [433, -97], [414, -93], [400, -90], [400, -48]]), .0220, receiver, { round: .0014, holes: [p([[474, -70], [462, -52], [454, -47], [424, -46], [419, -50], [418, -74], [448, -80], [462, -74]])] });
  t.side('trigger', p([[461, -48], [462, -60], [461, -70], [454, -79], [451, -78], [456, -69], [457, -60], [453, -48]]), .0080, dark, { round: .001 });
  t.grip('pistol-grip', ([[-52, 477, 516, .0142], [-64, 478, 517, .0144], [-76, 484, 524, .0146], [-88, 493, 531, .0148], [-98, 499, 537, .0150], [-104, 495, 541, .0150], [-108, 501, 544, .0151], [-120, 509, 552, .0154], [-134, 517, 562, .0158], [-142, 522, 570, .0160], [-149, 525, 558, .0150], [-152, 528, 542, .0120]] as const).map(([y, a, b, half]) => [(y + 2) * K, a * K, b * K, half] as const), dark);

  // Magazines: forty rounds of 5.56 ahead of the guard, six of 20 mm in the stock. The mode in hand is the one that comes out.
  const rifle = magazine(360, !launching), grenade = magazine(698, launching), curve = [[-60, 336, 400], [-90, 336, 400], [-122, 334, 398], [-152, 328, 393], [-180, 319, 386], [-206, 309, 376]] as const;
  rifle.kit.side('magazine-body', [...curve.map(([y, , b]) => [b, y] as const), [373, -213], [308, -209], ...curve.map(([y, f]) => [f, y] as const).reverse()], .0226, feed, { parent: rifle.parent, round: .0016 }); rifle.kit.ribs('magazine-rib', curve.slice(1), [.14, .42, .72], .0238, feed, { parent: rifle.parent }); rifle.kit.side('magazine-floor', [[377, -209], [375, -217], [305, -212], [306, -204]], .0256, dark, { parent: rifle.parent, round: .0012 });
  grenade.kit.side(launching ? 'magazine-body' : 'launcher-box', [[750, -36], [750, -152], [647, -152], [647, -30]], .0400, feed, { parent: grenade.parent, round: .0030 }); grenade.kit.ribs('launcher-rib', [[-56, 647, 750], [-146, 647, 750]], [.34, .62], .0412, feed, { parent: grenade.parent, thick: 5 }); grenade.kit.side('launcher-floor', [[753, -148], [753, -155], [644, -155], [644, -147]], .0430, dark, { parent: grenade.parent, round: .0014 });
  t.side('launcher-catch', p([[758, -50], [754, -62], [750, -62], [746, -49]]), .0180, dark);

  // Each barrel is cocked by its own knob, both in tracks on the right.
  const pull = launching ? handle(.0252, 276, 82) : handle(.0212, 280, 16), arm = t.mesh('handle-arm', new THREE.CylinderGeometry(.0044, .0052, .018, 14), dark, pull); arm.rotation.z = Math.PI / 2; arm.position.x = .008; const knob = t.mesh('handle-knob', new THREE.CylinderGeometry(.0072, .0066, .010, 14), dark, pull); knob.rotation.z = Math.PI / 2; knob.position.x = .020;
  t.pin('other-knob', .0068, .0140, 280, launching ? 16 : 82, dark, { x: launching ? .0260 : .0290 });

  // The sight: camera and rangefinder ahead, a long ribbed housing with its dials, and the eyepiece the player looks into.
  const half = .0310, body = p([[612, 122], [618, 134], [617, 172], [608, 184], [560, 185], [340, 176], [326, 172], [312, 158], [300, 140], [296, 130], [296, 104], [600, 116]]);
  t.side('scope-housing', body, half * 2, dark, { round: .006 });
  for (let i = 0; i < 9; i++) t.box('scope-fin', .0480, .0040, .0060, 372 + i * 24, 180 + i * .9, dark); t.side('scope-foot', p([[606, 118], [300, 105], [300, 98], [606, 112]]), .0400, dark);
  t.tube('camera', .0165, 285, 316, dark, { inner: .0130, x: -.0100, y: SIGHT - 1, turns: 28 }); t.tube('camera-lens', .0132, 292, 295, glass, { x: -.0100, y: SIGHT - 1 }); t.tube('range-lens', .0070, 288, 312, dark, { inner: .0050, x: .0160, y: SIGHT + 4 }); t.tube('range-glass', .0052, 293, 296, glass, { x: .0160, y: SIGHT + 4 });
  for (const s of S) { t.side('scope-panel', p([[600, 164], [466, 157], [462, 153], [462, 126], [600, 130]]), .0020, furniture, { x: s * half, round: .0008 }); for (const [px, r] of [[475, .0082], [505, .0056], [539, .0060], [573, .0060]]) { t.pin('scope-dial', r, .0050, px * K, SIGHT - 2, dark, { x: s * (half + .0024) }); t.box('scope-dial-mark', .0056, r * 1.5, .0016, px * K, SIGHT - 2, accent, { x: s * (half + .0024) }); } t.box('scope-stripe', .0012, .0120, .070, 410, SIGHT + 2, trim, { x: s * half }); }
  t.tube('eye-tube', GLASS + .0036, 612, 648, dark, { inner: GLASS + .0004, y: SIGHT, turns: 32 }); t.tube('eye-cup', GLASS + .0036, 646, EYE, dark, { inner: GLASS + .0004, y: SIGHT, turns: 32, taper: GLASS + .0070 }); if (!playable) t.tube('eye-glass', GLASS, EYE - 4, EYE - 2, glass, { y: SIGHT });

  if (playable) {
    const action = { stroke: .075, lock: .066, handle: false };
    if (launching) openPort(root, study.id, { x: .0272, y: t.up(0, 56 * K), z: t.z(699 * K), length: .104, height: .027, steel, dark, round: .0102 }, action);
    else openPort(root, study.id, { x: .0224, y: t.up(0, -16.3 * K), z: t.z(358 * K), length: .058, height: .0165, steel, dark }, action);
  }
  return finish({ grip: 508, fore: 230, magazine: 360, eject: [365, -14], hands: { right: [.0230, 512, -96], support: [-.031, 240, -40], magazine: [-.027, 352, -128] }, optic: { kind: 'scope', up: SIGHT, lens: EYE - 5, radius: GLASS, relief: .151 },
    launcher: { muzzle: [0, TOP], magazine: 698, hand: [-.033, 692, -100], eject: [610, 52] } });
}
