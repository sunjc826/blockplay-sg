import * as THREE from 'three';
import type { ProxyWeaponModel, ProxyWeaponStudy } from './proxy-weapon-models';
import { traceKit } from './traced-parts';
import { openPort } from './weapon-action';
import { mergeStaticParts } from './weapon-part-merge';

/**
 * Foreign Intervention: the CheyTac M200, traced from a photo of its right side scaled to the published 1,346 mm with its stock
 * drawn out, in millimetres back from the muzzle and up from the bore (docs/ARMORY.md).
 */
const BORE = .223, SIGHT = .2935, MUZZLE = -.985, EYE = 1064, GLASS = .0185;

export function buildIntervention(study: ProxyWeaponStudy, playable: boolean): ProxyWeaponModel {
  const id = study.id, root = new THREE.Group(); root.name = id;
  // An art study stands with its bore where the other studies have theirs.
  const drop = playable ? 0 : .14, bore = BORE - drop, up = (SIGHT - BORE) * 1000;
  const material = (name: string, color: string, roughness: number, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); m.name = name; m.userData.grain = .35; return m; };
  const metal = material('Study receiver', '#7d7058', .58, .2), furniture = material('Study furniture', '#6e624b', .8, .06), dark = material('Study dark hardware', '#1d2124', .58, .4);
  const steel = material('Study barrel', '#33383a', .46, .6), feed = material('Study magazine', '#2b2f30', .6, .25), trim = material('Study faction panels', '#526f85', .66, .2), accent = material('Study identification', '#e7bc68', .7, .1), glass = material('Study opaque lens', '#1c414d', .14, .45);
  const t = traceKit(root, id, { muzzle: MUZZLE, bore });

  // Barrel: a drilled brake, a long plain run with one collar, and flutes where it goes into the shroud.
  t.tube('brake', .0162, 0, 62, steel, { inner: .0058, turns: 28 }); t.tube('brake-neck', .0162, 61, 74, steel, { taper: .0126, turns: 28 }); t.tube('brake-shadow', .0058, 9, 11, dark);
  for (const s of [-1, 1]) { t.box('brake-port', .0020, .0150, .0085, 14, 0, dark, { x: s * .0156 }); t.box('brake-port', .0020, .0150, .0085, 28, 0, dark, { x: s * .0156 }); for (const px of [41, 49]) for (const py of [-5, 0, 5]) t.pin('brake-hole', .0017, .0020, px, py, dark, { x: s * .0154 }); }
  t.tube('barrel', .0126, 72, 350, steel, { turns: 26 }); t.tube('barrel-collar', .0126, 222, 228, steel, { taper: .0152, turns: 26 }); t.tube('barrel-collar', .0152, 227, 254, steel, { turns: 26 }); t.tube('barrel-collar', .0152, 253, 260, steel, { taper: .0126, turns: 26 });

  // Shroud: a faceted nose with a rail on it, then a round tube with rings clamped round it.
  t.bar('shroud-nose', [[.0110, -27], [.0225, -18], [.0265, -6], [.0265, 8], [.0225, 19], [.0120, 26]], 346, 402, metal); t.tube('shroud-chin', .0180, 338, 348, metal, { taper: .0250, turns: 24 }); t.rail('nose-rail', 352, 400, 25, 'up', metal);
  t.tube('shroud', .0236, 400, 752, metal, { turns: 36 }); t.tube('shroud-shadow', .0170, 336, 340, dark);
  for (const s of [-1, 1]) for (const [py, x] of [[8, .0218], [-7, .0224]] as const) t.box('shroud-slot', .0020, .0042, .118, 512, py, dark, { x: s * x }); t.box('shroud-window', .0480, .0110, .013, 628, 0, dark);
  for (const [from, to] of [[402, 436], [550, 613], [674, 694], [738, 751]]) t.tube('shroud-ring', .0262, from, to, furniture, { turns: 36 });
  t.side('bipod-lug', [[435, -20], [435, -46], [403, -46], [403, -20]], .0260, furniture); t.pin('bipod-lug-pin', .0048, .0300, 419, -37, steel); t.side('ring-lug', [[694, -22], [694, -47], [676, -47], [676, -22]], .0160, dark); t.pin('ring-lug-pin', .0040, .0220, 685, -39, steel);
  for (const px of [581, 595]) t.post('ring-screw', .0040, px, 24, 30, steel);

  // The carrying handle hangs under the shroud: a braced foot, a drilled bar with a scalloped top, and a catch at its rear.
  t.side('carry-handle', [[613, -22], [611, -74], [617, -81], [627, -81], [632, -76], [640, -82], [650, -83], [657, -77], [664, -83], [675, -84], [682, -78], [689, -84], [700, -84], [707, -78], [714, -84], [724, -84], [730, -77], [740, -74], [748, -74], [748, -20], [775, -20], [775, -111], [590, -109], [553, -71], [552, -22]], .0215, metal,
    { round: .0022, holes: [...[626, 650, 674, 700, 725].map(px => Array.from({ length: 12 }, (_, i) => [px + Math.cos(i / 6 * Math.PI) * 6.2, -97 + Math.sin(i / 6 * Math.PI) * 6.2] as const)), [[599, -46], [598, -92], [592, -94], [566, -67], [566, -46]]] });
  t.tube('handle-peg', .0034, 774, 794, steel, { y: -92 }); t.post('handle-peg-head', .0040, 790, -103, -81, steel); for (const s of [-1, 1]) for (const [px, py] of [[562, -36], [602, -36], [762, -60], [762, -86]]) t.pin('handle-screw', .0036, .0020, px, py, dark, { x: s * .0106 });

  // Receiver: a squared upper with the rail along it, and the chassis below that carries magazine, trigger and stock rods.
  t.bar('receiver', [[.0205, -26], [.0235, -22], [.0235, 6], [.0195, 15], [.0140, 20]], 750, 1002, metal); t.rail('top-rail', 750, 998, 19, 'up', dark);
  t.side('receiver-tail', [[1026, 16], [1000, 18.6], [1000, -26], [1028, -26], [1030, -18]], .0390, metal);
  t.side('chassis', [[1060, -30], [1058, -58], [1000, -61], [924, -61], [916, -56], [786, -58], [780, -62], [750, -62], [750, -24], [1040, -24]], .0400, metal, { round: .0022 });
  for (const s of [-1, 1]) {
    t.box('receiver-seam', .0012, .0018, .274, 888, -23.4, dark, { x: s * .0230 }); for (const px of [764, 812, 902, 1016]) t.pin('chassis-screw', .0036, .0020, px, -42, dark, { x: s * .0198 });
    t.box('faction-panel', .0010, .0100, .046, 850, -40, trim, { x: s * .0202 }); t.box('faction-mark', .0012, .0100, .0070, 822, -40, accent, { x: s * .0202 });
  }
  t.side('ejection-port', [[942, 3], [935, 9], [819, 9], [812, 3], [812, -7], [819, -13], [935, -13], [942, -7]], .0020, dark, { x: .0232, round: .0006 }); t.tube('bolt-body', .0085, 816, 938, steel, { y: -2, x: .0158 });
  t.tube('bolt-shroud', .0150, 1008, 1040, dark, { y: -1, turns: 24 }); t.tube('bolt-cap', .0128, 1038, 1050, steel, { y: -1, turns: 24 });

  // Trigger guard, magazine catch and the slim waisted grip with its palm shelf.
  t.side('trigger-guard', [[1060, -50], [1060, -92], [928, -94], [918, -90], [917, -52]], .0220, metal, { round: .0014, holes: [[[1000, -63], [1000, -85], [992, -90], [958, -90], [952, -85], [961, -63]]] });
  t.side('trigger', [[990, -58], [989, -72], [982, -84], [979, -83], [984, -72], [981, -58]], .0070, steel, { round: .0008 }); t.side('magazine-catch', [[942, -90], [954, -115], [949, -117], [934, -90]], .0140, dark);
  t.grip('pistol-grip', [[-54, 1026, 1066, .0150], [-70, 1032, 1080, .0158], [-84, 1039, 1090, .0162], [-98, 1043, 1095, .0156], [-112, 1052, 1101, .0162], [-126, 1058, 1104, .0158], [-140, 1064, 1114, .0168], [-150, 1062, 1124, .0190]], dark);
  t.loft('grip-shelf', [[1040, -171, -164, .0120], [1046, -176, -161, .0200], [1062, -183, -158, .0245], [1080, -186, -155, .0262], [1098, -186, -151, .0268], [1114, -180, -146, .0262], [1130, -170, -142, .0245], [1142, -161, -142, .0205], [1149, -156, -148, .0120]], dark, { power: .75, turns: 28 });

  // Stock: a cheek piece and butt that slide on two rods, with a leg folded beneath.
  t.side('rod-block', [[1062, -26], [1056, -26], [1046, -30], [1046, -58], [1062, -58]], .0620, metal);
  for (const s of [-1, 1]) { t.tube('stock-rod', .0078, 1040, 1340, steel, { y: -49, x: s * .0220 }); for (let i = 0; i < 5; i++) t.tube('stock-rod-notch', .0082, 1090 + i * 18, 1093 + i * 18, dark, { y: -49, x: s * .0220 }); }
  t.side('cheek-piece', [[1266, 28], [1172, 29], [1163, 26], [1159, 18], [1159, -8], [1164, -14], [1230, -15], [1244, -18], [1252, -28], [1266, -30]], .0420, furniture, { round: .008 });
  t.side('butt-upper', [[1346, 24], [1338, 28], [1264, 28], [1264, -40], [1330, -40], [1336, -20], [1346, 0]], .0460, furniture, { round: .005 }); t.side('butt-lower', [[1334, -58], [1338, -100], [1334, -117], [1276, -119], [1266, -108], [1256, -76], [1254, -58]], .0440, furniture, { round: .005 }); t.box('butt-clamp', .0600, .0190, .080, 1296, -49, metal);
  t.side('butt-pad', [[1350, 26], [1342, 28], [1332, 27], [1332, -36], [1330, -58], [1332, -117], [1341, -118], [1342, -90], [1344, -40]], .0480, dark, { round: .003 }); for (const s of [-1, 1]) { t.pin('stock-knob', .0085, .0090, 1308, -27, dark, { x: s * .0250 }); t.pin('stock-knob', .0085, .0090, 1292, -107, dark, { x: s * .0240 }); }
  t.post('monopod-post', .0085, 1288, -150, -116, steel); t.post('monopod-sleeve', .0128, 1288, -187, -148, dark); t.post('monopod-foot', .0060, 1288, -198, -186, steel); t.post('monopod-pad', .0160, 1288, -204, -197, dark);

  // Magazine: seven long rounds in a deep pressed box.
  const magazine = new THREE.Group(); magazine.name = `${id}__${playable ? 'magazine' : 'study_box'}`; magazine.position.set(0, bore - .055, t.z(869)); root.add(magazine);
  const m = traceKit(root, id, { muzzle: MUZZLE - t.z(869), bore: .055 }), inner = { parent: magazine };
  m.side('magazine-body', [[927, -48], [927, -154], [811, -149], [811, -48]], .0270, feed, { ...inner, round: .0024 }); m.ribs('magazine-rib', [[-64, 811, 927], [-148, 811, 927]], [.10, .22, .34, .46, .58, .70, .82, .93], .0288, feed, { ...inner, thick: 6 });
  m.side('magazine-floor', [[929, -152], [929, -158.4], [809, -153.2], [809, -147]], .0300, dark, { ...inner, round: .0014 });

  // The bolt handle: a long arm down and out to the right, ending in a tapered knob.
  const handle = new THREE.Group(); handle.name = `${id}__${playable ? 'charging-handle' : 'study_handle'}`; handle.position.set(.0140, t.up(0, -2), t.z(1022)); root.add(handle);
  const lever = new THREE.Group(); lever.rotation.z = -2.02; handle.add(lever);
  for (const [name, wide, narrow, from, to, colour] of [['handle-root', .0085, .0070, -.002, .016, dark], ['handle-arm', .0056, .0052, .014, .046, steel], ['handle-knob', .0064, .0100, .044, .080, dark], ['handle-end', .0100, .0086, .080, .084, dark]] as const) {
    const part = t.mesh(name, new THREE.CylinderGeometry(narrow, wide, to - from, 18), colour, lever); part.position.y = (from + to) / 2;
  }

  // Scope: a big bell, turrets over a one-piece mount, and the eyepiece the player looks into.
  const at = { y: up, turns: 32 };
  t.side('scope-mount', [[962, 28], [960, up - 12], [943, up - 12], [940, 40], [862, 40], [860, up - 12], [846, up - 12], [846, 33], [856, 28]], .0270, dark); for (const [a, b] of [[847, 861], [943, 959]]) t.tube('scope-ring', .0182, a, b, dark, { ...at, inner: .0148 }); for (const px of [866, 936]) t.pin('scope-mount-bolt', .0044, .0350, px, 33, steel);
  t.tube('scope-bell', .0270, 642, 748, dark, { ...at, inner: .0240 }); t.tube('scope-taper', .0270, 747, 832, dark, { ...at, taper: .0152 }); t.tube('scope-tube', .0152, 831, 992, dark, at); t.tube('scope-objective', .0242, 654, 657, glass, at); t.tube('scope-ring-band', .0276, 706, 716, steel, at);
  t.post('scope-elevation', .0130, 906, up + 10, up + 27, dark); t.post('scope-elevation-cap', .0114, 906, up + 26, up + 46, dark); t.pin('scope-windage', .0114, .0200, 906, up, dark, { x: .0230 }); t.pin('scope-parallax', .0125, .0140, 906, up, dark, { x: -.0210 }); t.tube('scope-saddle', .0186, 888, 924, dark, at);
  t.tube('scope-power', .0152, 988, 1000, dark, { ...at, taper: .0212 }); t.tube('scope-power-ring', .0216, 1000, 1016, dark, { y: up, turns: 22 }); t.tube('scope-eyepiece', .0214, 1015, EYE, dark, { ...at, inner: GLASS + .0004 }); if (!playable) t.tube('scope-ocular', GLASS, EYE - 3, EYE - 1, glass, at);

  if (playable) openPort(root, id, { x: .0244, y: t.up(0, -2), z: t.z(877), length: .132, height: .024, steel, dark, round: .0080 }, { stroke: .075, lock: .070, handle: true });

  const socket = (name: string, x: number, y: number, z: number) => { const node = new THREE.Object3D(); node.name = `${id}__${playable ? 'socket' : 'study'}_${name}`; node.position.set(x, y, z); root.add(node); return node; };
  const grip = t.z(1070), fore = t.z(500);
  const sockets = { grip: socket('grip', 0, .14 - drop, grip), foregrip: socket('foregrip', 0, bore - .030, fore), magazine: socket('magazine', 0, bore - .063, t.z(869)), muzzle: socket('muzzle', 0, bore, MUZZLE - .002) };
  root.userData.heat = 'none'; root.userData.artStudy = !playable;
  if (playable) {
    socket('eject', .032, t.up(0, -2), t.z(870));
    root.userData.proxyHands = { right: [.0230, t.up(0, -98), t.z(1072)], support: [-.031, t.up(0, -92), t.z(676)], magazine: [-.027, t.up(0, -118), t.z(866)] };
    root.userData.proxyOptic = { kind: 'scope', reticle: 'mil-dot', height: SIGHT, lens: t.z(EYE - 4), radius: GLASS, aimDepth: -(t.z(EYE - 4) + .0789) };
  }
  mergeStaticParts(root);
  let disposed = false;
  return { root, sockets, dispose() {
    if (disposed) return; disposed = true; root.removeFromParent();
    const used = new Set<THREE.Material>(); root.traverse(node => { if (node instanceof THREE.Mesh) { node.geometry.dispose(); used.add(node.material as THREE.Material); } });
    used.forEach(m => m.dispose());
  } };
}
