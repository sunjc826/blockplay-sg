import * as THREE from 'three';
import type { ProxyWeaponModel, ProxyWeaponStudy } from './proxy-weapon-models';
import { tracedProxy } from './traced-proxy';
import { openPort } from './weapon-action';

/**
 * Smart Power: the SCAR 20S, traced from its maker's side photo. The rail's teeth, ten millimetres apart, put it at 1,048 mm, the shorter
 * of the lengths FN gives (docs/ARMORY.md). It carries the twenty-round magazine of Hard Power.
 */
const SIGHT = 87, EYE = 812, GLASS = .0185;
export function buildLongwatch(study: ProxyWeaponStudy, playable: boolean): ProxyWeaponModel {
  const { root, t, m, material, magazine, handle, finish } = tracedProxy(study, playable, -.752, { receiver: '#7a6950', furniture: '#6f5e44', steel: '#3d4040', feed: '#594c2f', trim: '#526f85', accent: '#e7bc68' });
  const { receiver, furniture, dark, steel, feed, trim, accent, glass } = m;

  // Brake with two windows cut right through it, and a heavy barrel.
  t.side('brake', [[34, 10.4], [2, 10.4], [0, 8], [0, -8], [2, -10.4], [34, -10.4]], .0208, steel, { round: .0042, holes: [[[14, 6.6], [14, -6.6], [5.4, -6.6], [5.4, 6.6]], [[32, 6.6], [32, -6.6], [19.4, -6.6], [19.4, 6.6]]] });
  t.tube('brake-body', .0106, 32, 68, steel); for (const px of [52, 56, 60]) t.tube('brake-band', .0111, px - 1, px + 1, dark, { turns: 14 }); t.tube('brake-collar', .0114, 67, 71.5, dark); t.tube('barrel', .0092, 70, 196, steel); for (const s of [-1, 1]) t.pin('brake-hole', .0016, .0020, 38, 0, dark, { x: s * .0102 });

  // One long upper from the fore-end to the hinge: a wide foot with slots in it, flanks leaning in to the rail.
  t.bar('upper', [[.0232, -13], [.0236, -11], [.0236, 7], [.0216, 9], [.0208, 16], [.0212, 24], [.0182, 35], [.0170, 38.4], [.0108, 40], [.0106, 42]], 188, 800, receiver); t.bar('fore-end', [[.0130, -25], [.0236, -13.4], [.0236, -11]], 184, 552, receiver);
  t.side('upper-nose', [[196, 38], [189, 38], [178.4, 10], [178.4, -13], [184, -25], [196, -25]], .0300, receiver, { round: .003 }); t.rail('top-rail', 192, 798, 39, 'up', receiver);
  const slots = [185, 225.5, 265.7, 305.9, 346.1, 386.3, 426.5].map(from => [from, from + 32.4] as const); for (const s of [-1, 1] as const) {
    const flank = s * .0236, high = s * .0208;
    for (const [from, to] of [...slots, [467, 483] as const]) {
      t.side('key-slot', [[to, -.4], [to - 1.6, .6], [from + 1.6, .6], [from, -.4], [from, -6], [from + 1.6, -7], [to - 1.6, -7], [to, -6]], .0012, dark, { x: flank, round: .0003 });
      const low = t.box('key-slot-low', .0012, .0066, (to - from) / 1000, (from + to) / 2 + 1, -19.2, dark, { x: s * .0183, crisp: true }); low.rotation.z = s * -.74;
    }
    t.side('sling-plate', [[228, 31], [225, 37], [205, 37.4], [194, 35], [185, 30], [191, 26.4], [205, 23.8], [223, 23.6]], .0062, dark, { x: s * .0205, round: .0015 }); for (const px of [205.5, 219]) t.pin('sling-plate-screw', .0034, .0014, px, 30.4, steel, { x: s * .0236 });
    t.side('side-plate', [[574, 4], [570, 8], [520, 8], [507, 5], [495, 0], [507, -4.6], [520, -7], [570, -7], [574, -3]], .0050, dark, { x: s * .0246, round: .0016 }); for (const px of [519.5, 531.6, 544, 556.3, 568.6]) t.pin('side-plate-screw', .0034, .0012, px, 0, steel, { x: s * .0270 });
    for (const px of [381, 392]) t.pin('barrel-screw', .0036, .0014, px, 31, dark, { x: s * .0200 }); for (const [px, py] of [...(s < 0 ? [[621, 3], [694.5, 3]] : []), [772, 3], [784.6, 1], [796, 1]]) t.pin('receiver-screw', .0036, .0014, px, py, dark, { x: flank });
    t.side('gas-window', [[347, 34], [324, 34], [323, 29], [304, 29], [303, 15], [346, 15]], .0014, dark, { x: high, round: .0004 }); t.box('gas-block', .0030, .0150, .014, 332, 24, steel, { x: s * .0202 });
    t.box('handle-slot', .0016, .0070, .150, 595, 28.4, dark, { x: s * .0203 });
    t.box('faction-panel', .0010, .0100, .036, 735, 3, trim, { x: flank }); t.box('faction-mark', .0012, .0100, .0060, 710, 3, accent, { x: flank });
    // Lower's fittings.
    t.side('selector', [[750, -36], [749, -39], [736, -38], [731, -40.4], [724, -38], [721, -32], [724, -26.4], [731, -24.4], [737, -27], [740, -33]], .0032, dark, { x: s * .0172, round: .0008 }); t.pin('receiver-pin', .0045, .0020, 743.6, -20.6, dark, { x: s * .0168 }); t.pin('receiver-pin', .0041, .0020, 710.4, -47, dark, { x: s * .0168 });
    t.pin('takedown-pin', .0038, .0022, 568.5, -22, dark, { x: s * .0168 }); t.side('release-frame', [[684, -26], [658, -26], [658, -32], [664, -34], [664, -46], [658, -47], [658, -52], [684, -52]], .0034, receiver, { x: s * .0178, round: .001 }); t.side('magazine-release', [[684, -39], [682, -46], [673, -47.4], [663, -43], [640, -42.6], [637, -39.4], [640, -36.4], [662, -36], [668, -33.6], [680, -35]], .0040, dark, { x: s * .0192, round: .0014 });
  }
  // In FN's drawing the port opens behind the side plate, over the magazine, and runs back to the deflector.
  t.side('deflector', [[696, -4], [694, 7], [684, 10], [677, 10], [677, -7], [688, -7]], .0074, dark, { x: .0246, round: .0016 }); t.box('bolt-release', .0044, .0300, .0060, 671.5, -13, dark, { x: -.0226 }); t.box('bolt-release-pad', .0058, .0110, .0088, 671.5, -3, dark, { x: -.0250 });

  // Lower with its deep well, guard and trigger.
  t.side('lower', [[802, -12], [802, -44], [790, -41.4], [780, -42.4], [772, -48], [766, -56], [668, -56], [667, -86], [579, -72.4], [577, -69], [580.4, -61], [581, -52], [579, -39], [573, -32.6], [563, -31], [559, -27], [559, -12]], .0330, receiver, { round: .0026 });
  t.side('well-lip', [[668, -76], [668, -87.6], [578.4, -73.6], [577, -68], [584, -66]], .0352, receiver, { round: .0014 });
  t.side('trigger-guard', [[732, -54], [731, -82], [724, -88], [664, -88], [663, -54]], .0150, receiver, { round: .001, holes: [[[722, -60], [721, -79], [715, -84], [674, -84], [669, -79], [669, -61], [674, -56.6], [718, -56.6]]] });
  t.side('trigger', [[708, -54], [708, -65], [706, -73], [700, -81.4], [698.4, -80.4], [702, -72], [702.6, -64], [700, -54]], .0076, dark, { round: .001 });
  t.grip('pistol-grip', [[-54, 730, 766.6, .0140], [-68, 730, 770, .0144], [-78, 728, 777, .0150], [-84, 725, 781, .0154], [-90, 733, 785, .0156], [-97, 739, 789, .0158], [-105, 738.6, 792.6, .0160], [-114, 744.6, 795.6, .0160], [-122, 745, 798.6, .0161], [-131, 750, 801.6, .0162], [-141, 752.6, 805.4, .0164], [-150, 754, 809, .0168], [-156, 755.6, 808.6, .0164], [-160.4, 763, 797, .0130]], furniture);
  t.grip('grip-texture', [[-79, 742, 768, .0147], [-85, 738, 777, .0159], [-97, 745, 784, .0163], [-105, 746, 787, .0164], [-118, 751, 791, .0166], [-132, 756, 797, .0168], [-146, 760, 803, .0172], [-151, 766, 799, .0168]], material('Grip texture', '#5c4d38', 1));

  // Folding stock: hinge, strut frame, cheek piece, the block with its knob and rail, and a tall adjustable butt.
  t.side('hinge-plate', [[817, 47.6], [802, 47.6], [802, -43], [816, -43], [816, 40]], .0400, dark, { round: .0016 }); t.side('hinge', [[831, -32], [828, 24], [820, 31], [812, 40], [807, 38], [807, -42], [817, -42], [818, -34]], .0420, dark, { round: .003 }); for (const s of [-1, 1]) t.pin('sling-cup', .0078, .0060, 797, 31, dark, { x: s * .0200 });
  t.side('stock-frame', [[1014, -20], [905, -20], [852, 14], [848, 27], [836, 30], [815, 30], [815, -43], [884, -44], [899, -51], [908, -61], [913, -74], [912, -85], [1014, -85]], .0360, furniture,
    { round: .004, holes: [[[881, -11], [878, -15], [856, -15], [852.6, -9], [850, 4], [854, 8], [860, 7]], [[892.4, -26], [889, -34], [863, -34], [858, -28], [861, -23.4], [889, -23.4]]] });
  t.side('cheek-piece', [[1015, -17], [1014, 27], [1009, 30], [852, 31], [844, 30], [846, 25], [900, -14], [904, -18], [1010, -18]], .0430, dark, { round: .007, narrow: .78 });
  for (const s of [-1, 1]) { t.side('stock-panel', [[977, -19], [977, -77], [931, -77], [931, -19]], .0020, furniture, { x: s * .0182, round: .0006 }); t.side('stock-latch', [[965, -36], [961, -28], [954, -25.4], [947, -28], [943.6, -36], [943.6, -70], [946, -72.6], [962, -72.6], [965, -70]], .0026, furniture, { x: s * .0194, round: .001 }); t.pin('stock-knob', .0114, .0050, 996.6, -56.6, dark, { x: s * .0196 }); t.pin('stock-knob-bolt', .0026, .0054, 996.6, -56.6, steel, { x: s * .0200 }); t.pin('stock-pin', .0024, .0020, 973.4, -26, dark, { x: s * .0190 }); }
  t.rail('stock-rail', 916, 1012, -82.4, 'down', furniture, { crisp: true }); t.side('butt-plate', [[1031, 8], [1016, 8.4], [1013, 4], [1013, -88], [1011, -94], [1011, -122], [1015, -129], [1031, -129]], .0280, furniture, { round: .003 }); t.pin('butt-bolt', .0040, .0300, 1024.6, -57, dark);
  t.side('butt-pad', [[1049, 12], [1046, 16.4], [1032, 14.6], [1027.4, 10], [1030, 0], [1030, -118], [1025.6, -131], [1036, -136], [1045, -138], [1047, -132], [1045, -108], [1041.6, -60], [1043, -24]], .0400, dark, { round: .005 });

  // Twenty rounds in a straight box with a wire foot.
  const { parent, kit } = magazine(625);
  kit.side('magazine-body', [[664.4, -62], [664.4, -158], [653, -158.4], [585, -144], [585, -62]], .0280, feed, { parent, round: .0018 }); kit.ribs('magazine-rib', [[-88, 585, 664.4], [-140, 585, 664.4]], [.24, .44, .80], .0292, feed, { parent, thick: 3 });
  kit.side('magazine-floor', [[661.4, -160], [661, -165.6], [632, -167.4], [602, -166.6], [585.4, -163.6], [583.8, -159], [586.4, -146.4]], .0300, furniture, { parent, round: .0012, holes: [[[645, -162], [612, -163], [588.4, -160], [588.4, -150.4]]] });
  const pull = handle(-.0212, 523, 28); const arm = t.mesh('handle-arm', new THREE.CylinderGeometry(.0044, .0052, .022, 14), dark, pull); arm.rotation.z = Math.PI / 2; arm.position.x = -.010; const knob = t.mesh('handle-knob', new THREE.CylinderGeometry(.0062, .0054, .022, 14), dark, pull); knob.position.set(-.0190, -.0060, 0);

  // A bipod folded forward under the fore-end.
  t.side('folded-block', [[342, -24], [342, -38], [334, -44], [318, -44], [312, -38], [312, -24]], .0300, dark, { round: .002 }); t.pin('folded-axle', .0044, .0440, 326, -36, steel);
  for (const s of [-1, 1]) { t.tube('folded-leg', .0056, 218, 326, dark, { x: s * .0190, y: -36, turns: 12 }); t.tube('folded-shin', .0042, 176, 220, steel, { x: s * .0190, y: -36, turns: 12 }); t.tube('folded-foot', .0064, 164, 178, dark, { x: s * .0190, y: -36, turns: 12 }); }

  // Scope in a one-piece mount.
  const at = { y: SIGHT, turns: 32 };
  t.side('scope-mount', [[756, 46], [752, SIGHT - 12], [736, SIGHT - 12], [732, 60], [664, 60], [660, SIGHT - 12], [646, SIGHT - 12], [643, 46]], .0280, dark, { holes: [[[722, 56], [722, 51], [674, 51], [674, 56]]] }); for (const [a, b] of [[646, 661], [737, 752]]) t.tube('scope-ring', .0188, a, b, dark, at); for (const px of [664, 736]) t.pin('scope-mount-bolt', .0044, .0350, px, 52, steel);
  t.tube('scope-bell', .0272, 500, 566, dark, { ...at, inner: .0242 }); t.tube('scope-taper', .0272, 565, 632, dark, { ...at, taper: .0160 }); t.tube('scope-tube', .0160, 631, 772, dark, at); t.tube('scope-objective', .0244, 511, 514, glass, at); t.tube('scope-saddle', .0194, 680, 718, dark, at);
  t.post('scope-elevation', .0132, 699, SIGHT + 10, SIGHT + 24, dark); t.post('scope-elevation-cap', .0118, 699, SIGHT + 23, SIGHT + 38, dark); t.pin('scope-windage', .0116, .0200, 699, SIGHT, dark, { x: .0240 }); t.pin('scope-parallax', .0126, .0140, 699, SIGHT, dark, { x: -.0220 });
  t.tube('scope-power', .0160, 754, 768, dark, { ...at, taper: .0212 }); t.tube('scope-power-ring', .0217, 767, 782, dark, { y: SIGHT, turns: 22 }); t.tube('scope-eyepiece', .0214, 781, EYE, dark, { ...at, inner: GLASS + .0004 }); if (!playable) t.tube('scope-ocular', GLASS, EYE - 3, EYE - 1, glass, at);

  openPort(root, study.id, { x: .0249, y: t.up(0, 2), z: t.z(625), length: .096, height: .016, steel, dark },
    { stroke: .091, lock: .086, handle: true, catch: { at: [-.0525, t.up(0, -28), t.z(701)], turn: [-.4, -1.2, -.3] } });
  return finish({ grip: 770, fore: 420, magazine: 625, eject: [626, 2], hands: { right: [.0230, 772, -92], support: [-.031, 430, -37], magazine: [-.027, 613, -123] }, optic: { kind: 'scope', reticle: 'tmr', up: SIGHT, lens: EYE - 4, radius: GLASS, relief: .0865 } });
}
