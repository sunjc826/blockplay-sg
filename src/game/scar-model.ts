import * as THREE from 'three';
import type { ProxyWeaponModel, ProxyWeaponStudy } from './proxy-weapon-models';
import { traceKit, type Traced } from './traced-parts';
import { openPort } from './weapon-action';
import { mergeStaticParts } from './weapon-part-merge';
import { buildOpenReflex, windowRadius, type SightWindow } from './weapon-sight-housings';

/**
 * Soft Power and Hard Power: the SCAR-L and SCAR-H, each traced from a side photo scaled to its maker's published length (889 and
 * 969 mm), in millimetres back from the muzzle and up from the bore (docs/ARMORY.md). They share their stock, grip and upper; the
 * heavy one is longer at both ends of its receiver, with a deeper well and a straight magazine.
 */
const BORE = .223, SIGHT = .3065;
const DOT_WINDOW: SightWindow = { width: .044, height: .034, corner: .005, top: .0125 };
const move = (points: readonly Traced[], dx: number, dy = 0) => points.map(([x, y]) => [x + dx, y + dy] as const);

export function buildScar(study: ProxyWeaponStudy, playable: boolean): ProxyWeaponModel {
  const id = study.id, heavy = id === 'ff-scar-h', root = new THREE.Group(); root.name = id;
  // An art study stands with its bore where the other studies have theirs.
  const drop = playable ? 0 : .14, bore = BORE - drop, sight = SIGHT - drop, muzzle = heavy ? -.64 : -.56;
  const material = (name: string, color: string, roughness: number, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); m.name = name; m.userData.grain = .35; return m; };
  const receiver = material('Study receiver', '#7a6950', .6, .18), furniture = material('Study furniture', '#6f5e44', .84), dark = material('Study dark hardware', '#1f2325', .6, .4);
  const steel = material('Study barrel', '#3d4040', .5, .55), feed = material('Study magazine', '#594c2f', .66, .1), trim = material('Study faction panels', '#526f85', .66, .2), accent = material('Study identification', '#e7bc68', .7, .1), glass = material('Study opaque lens', '#1c414d', .14, .45);
  const t = traceKit(root, id, { muzzle, bore });
  // Everything from the trigger back is the same on both, only further from the muzzle on the heavy one; so is everything ahead of the receiver.
  const back = heavy ? 80 : 0, front = heavy ? 57 : 0, nose = 210 + front, tail = 611 + back, wide = heavy ? .0015 : 0;

  // Upper: one long extrusion, its flanks leaning in to the rail along the top.
  t.bar('upper', [[.0212 + wide, -12], [.0225 + wide, -9], [.0225 + wide, 13], [.0208 + wide, 20], [.0182 + wide, 24.5], [.0176 + wide, 36], [.0160 + wide, 39.4], [.0106, 41], [.0106, 43]], nose, tail - 1, receiver);
  t.rail('top-rail', nose + 1, tail - 12, 40, 'up', receiver);
  t.box('lower-rail-spine', .0205, .0080, (heavy ? 174 : 170) / 1000, nose + (heavy ? 88 : 88), -15.4, dark); t.rail('lower-rail', nose + 2, nose + (heavy ? 175 : 173), -19, 'down', dark);
  for (const s of [-1, 1] as const) {
    const at = s * (.0225 + wide), high = s * (.0181 + wide);
    t.rail('side-rail', nose + 2, nose + 103, 0, s, dark, { x: at - s * .0008 });
    for (const px of heavy ? [292, 353] : [237, 297]) t.pin('rail-screw', .0040, .0016, px, 0, steel, { x: at + s * .0080 });
    const slot = (from: number, to: number, y = 29, h = .0062) => t.box('slot', .0014, h, (to - from) / 1000, (from + to) / 2, y, dark, { x: high });
    slot(heavy ? 406 : 339, heavy ? 558 : 483); for (const [a, b] of heavy ? [[368, 396], [333, 361], [297, 325]] : [[303, 327], [272, 297], [242, 266]]) slot(a, b);
    for (const [px, py] of heavy ? [[683, 1], [672, 1], [589, 1]] : [[602, 2], [590.5, 2], [520, 2]]) t.pin('receiver-screw', .0036, .0014, px, py, dark, { x: at }); t.pin('receiver-screw', .0040, .0014, nose + 13.5, 31.5, dark, { x: high });
    t.pin('takedown-pin', .0044, .0020, heavy ? 455 : 398, -21.5, dark, { x: s * (heavy ? .0172 : .0155) });
    const pivot = heavy ? 618 : 543; t.side('selector', move([[554, -32], [553, -34], [545, -34.4], [542, -39.6], [536, -38], [532.6, -32], [537, -26], [543, -24.4], [548, -28], [550, -31]], pivot - 543), .0030, dark, { x: s * .0162, round: .0008 });
    t.box('faction-panel', .0010, .0100, .034, heavy ? 631 : 560, 2.5, trim, { x: at }); t.box('faction-mark', .0012, .0100, .0060, heavy ? 607 : 536, 2.5, accent, { x: at });
  }
  // The port is on the right, between a deflector and a long fairing.
  const right = .0225 + wide;
  t.side('deflector', heavy ? [[588, -3], [587, 3], [571, 9], [562, 9.6], [562, -7], [573, -7]] : [[507, -1], [505, 7], [498, 10.4], [493, 10.6], [493, -5.6], [500, -6]], .0068, dark, { x: right + .0018, round: .0015 });
  t.side('port-fairing', heavy ? [[461, 5], [458, 7.6], [430, 7.6], [417, 3.4], [410, -.6], [418, -5], [430, -7.4], [458, -7], [462, -3]] : [[405, 5], [401, 8.6], [374, 8.6], [359, 4], [353.6, .4], [360, -3.6], [374, -6.4], [401, -6.2], [405, -2]], .0060, dark, { x: right + .0012, round: .0018 });
  const release = heavy ? 560 : 485; t.side('release-frame', move([[503, -24], [492, -24], [487, -20], [479, -20], [476, -24], [469, -28], [466, -44], [471, -50], [503, -50]], release - 485), .0030, receiver, { x: heavy ? .0172 : .0158, round: .001 });
  t.pin('magazine-release', .0060, .0036, release - 3, -38, dark, { x: heavy ? .0182 : .0168 });
  // On the left, the bolt release: a ribbed pad standing up over the edge of the upper, on a lever down to the magazine catch.
  t.box('bolt-release', .0050, .0140, .0110, release, -3, dark, { x: -right - .0012 }); for (let i = -2; i < 3; i++) t.box('bolt-release-rib', .0058, .0011, .0112, release, -3 + i * 2.6, steel, { x: -right - .0012, crisp: true });
  t.box('bolt-release-lever', .0044, .0240, .0060, release, -20, dark, { x: heavy ? -.0180 : -.0164 });

  // Lower: the well, the guard cut through, and the tang the grip hangs from.
  t.side('lower', heavy
    ? [[690, -11], [690, -44], [671, -44.6], [661, -49], [655, -57], [556, -57], [555, -87], [466, -72], [465, -67], [468, -60], [468, -42], [463, -34], [455, -31], [449, -27], [448, -20], [448, -11]]
    : [[610, -11], [610, -43], [590, -43.6], [582, -49], [578, -56], [481, -56], [480, -83], [409.4, -71], [408.4, -66], [411, -61], [411, -38], [406, -31], [398, -29], [392, -25], [390, -19], [390, -11]], heavy ? .0325 : .0290, receiver, { round: .0024 });
  t.side('well-lip', heavy ? [[555.6, -80], [556, -89], [548, -87.6], [465, -74], [464.6, -67], [470, -66]] : [[481, -75], [482, -85], [472, -83], [409, -72.4], [408.4, -66], [414, -64]], heavy ? .0350 : .0312, receiver, { round: .0014 });
  const guard = heavy ? 1.6 : 0;
  t.side('trigger-guard', move([[541, -54], [541, -87.5], [490, -87.5], [483, -85], [479, -80], [479, -54]], heavy ? 76.5 : 0, -guard), .0145, receiver, { round: .001, holes: [move([[535, -58], [534, -78], [528, -84], [490, -84], [483, -79.4], [482, -60], [488, -55.4], [529, -55.4]], heavy ? 76 : 0, -guard)] });
  t.side('trigger', move([[525, -53], [525, -64], [522.6, -74], [517, -82], [515.6, -81], [518.6, -73], [520, -65], [516, -58], [507, -53]], heavy ? 77 : 0, -guard), .0075, dark, { round: .001 });
  const pistol = heavy ? 78 : 0, foot = heavy ? -2 : 0, rows = (list: readonly (readonly [number, number, number, number])[]) => list.map(([y, a, b, half]) => [y + foot, a + pistol, b + pistol, half] as const);
  t.grip('pistol-grip', rows([[-53, 542, 578, .0136], [-68, 542, 579.4, .0140], [-84, 544, 589, .0144], [-97, 552.4, 598, .0148], [-105, 551.4, 602.6, .0149], [-110, 549, 606, .0149], [-114.6, 560, 609, .0150], [-128, 569, 618, .0153], [-139, 575.6, 627, .0156], [-146, 573, 609, .0150], [-153, 575, 585, .0120]]), furniture);
  t.grip('grip-texture', rows([[-79, 560, 579, .0139], [-84, 558, 584, .0149], [-97, 561, 593, .0155], [-114, 568, 604, .0157], [-128, 576, 613.5, .0160], [-137, 581.5, 618, .0162], [-141, 584, 606, .0157]]), material('Grip texture', '#55472f', 1));

  // Folding stock: the hinge and its plate, a cheek piece that lifts, the tube, and the butt drawn out on it.
  t.side('stock-plate', move([[610, 47.6], [622, 48], [626.6, 44], [626.6, 33], [622.6, 33], [621, 41], [614.6, 41], [614.6, -43], [607, -43], [607, 38]], back), .0400, dark, { round: .001 });
  t.side('stock-hinge', move([[636, -42.6], [614, -42.6], [614, 41], [624, 41], [627, 31], [633, 29], [636, 14], [637, -8]], back), .0365, furniture, { round: .003 });
  t.post('stock-hinge-pin', .0068, 629 + back, -34, 14, furniture, { x: -.0195 }); t.box('stock-latch', .0440, .0052, .017, 604 + back, 31, dark);
  t.side('stock-tube', move([[757, 14], [752, 12], [739, -42.4], [634, -42.4], [635, 14]], back), .0370, furniture, { round: .005 });
  t.side('stock-cheek', move([[762, 20], [757, 23.4], [735, 30], [728, 31.4], [650, 38.4], [641, 42], [628, 42], [631, 30], [637, 14], [638, -6.8], [752, -6.8], [756, -4], [760, 10]], back), .0420, furniture, { round: .005, narrow: .82 });
  for (const s of [-1, 1]) { t.side('cheek-catch', move([[757, 20], [741, 24], [741, 13], [745, 8], [752, 8]], back), .0014, dark, { x: s * .0192, round: .0004 }); t.pin('stock-screw', .0032, .0016, 640.6 + back, 18, dark, { x: s * .0192 }); t.pin('stock-screw', .0028, .0016, 860 + back, -47.6, dark, { x: s * .0170 }); }
  t.side('stock-butt', move([[867, 16.6], [748, 17.4], [738, -39.6], [800, -39.6], [806, -38], [811, -44], [842, -107], [849, -116], [860, -119.4], [871, -119.4]], back), .0335, furniture, { round: .005, holes: [move([[862, 12.6], [829, 12.6], [829, 8], [862, 8]], back)] });
  for (let i = 0; i < 8; i++) t.box('stock-step', .0240, .0030, .0075, 814 + i * 4.3 + back, -48.6 - i * 7.9, furniture).rotation.x = .52;
  t.side('butt-pad', move([[864.6, 21], [882.4, 24.6], [883.4, 18], [880, 0], [878.4, -40], [881, -78], [887, -110], [889, -121], [887, -125], [871, -123.6], [869, -118], [867.4, -80], [865.4, -20]], back), .0385, dark, { round: .004 });

  // Gas block and its regulator, the barrel, and a pronged hider on a toothed collar. Both sights lie folded under the optic.
  const reach = heavy ? 59 : 0; t.box('front-plate', .0290, .025, .0040, nose + 2, 24, dark); t.tube('barrel-root', .0086, 163 + reach, nose + 4, steel);
  t.side('gas-block', move([[201, 15], [190, 17], [164, 17], [164, 11], [166.6, 9], [166.6, -11.4], [201, -11.4]], reach), .0225, steel, { round: .003 }); t.tube('gas-tube', .0074, 172 + reach, nose + 2, steel, { y: 21.6 });
  t.tube('gas-regulator', .0092, 163 + reach, 173 + reach, dark, { y: 24, turns: 10 }); t.side('flip-up-foot', move([[204, 38], [182, 38], [182, 31], [192, 28], [204, 28]], reach), .0210, steel);
  t.side('flip-up-front', move([[190, 37], [186, 46], [189, 53], [200, 56.6], [238, 56.6], [245, 60], [246, 52], [240, 50.4], [206, 50], [201, 46], [201, 37]], reach), .0130, dark, { round: .0015 });
  t.side('flip-up-rear', move([[600, 48], [566, 48], [566, 57], [582, 58.4], [594, 62], [601, 58]], back), .0230, dark, { round: .002 }); for (const s of [-1, 1]) t.pin('flip-up-knob', .0088, .0050, 591 + back, 54.4, dark, { x: s * .0132 });
  const collar = heavy ? 105 : 55; t.tube('barrel', .0072, collar - 4, 166 + reach, steel); t.tube('collar', .0136, collar - 3.4, collar + 3.4, dark, { turns: 12 });
  if (heavy) { t.tube('hider-body', .0108, 37, 101, dark); for (const px of [96, 86, 42]) t.tube('hider-band', .0120, px - 2, px + 2, dark); } else { t.tube('hider-nut', .0116, 57, 64, steel); t.tube('hider-body', .0108, 34, 52, dark); t.tube('hider-band', .0118, 45, 48, dark); }
  t.birdcage('hider-prongs', .0100, 0, 38, 4, dark, dark, { reach: .84 });

  // Magazine, in its own frame: thirty rounds on a curve, or twenty of the bigger ones in a straight box with a wire foot.
  const middle = heavy ? 512 : 445, magazine = new THREE.Group(); magazine.name = `${id}__${playable ? 'magazine' : 'study_box'}`; magazine.position.set(0, bore - .055, t.z(middle)); root.add(magazine);
  const m = traceKit(root, id, { muzzle: muzzle - t.z(middle), bore: .055 }), parent = magazine;
  if (heavy) {
    m.side('magazine-body', [[552, -62], [552, -160], [541, -160.4], [472, -146], [472, -62]], .0280, feed, { parent, round: .0018 }); m.ribs('magazine-rib', [[-90, 472, 552], [-142, 472, 552]], [.24, .44, .80], .0292, feed, { parent, thick: 3 });
    m.side('magazine-floor', [[549, -162], [548.4, -167.6], [520, -169.4], [490, -168.6], [473, -165.6], [471.4, -161], [474, -148.4]], .0300, furniture, { parent, round: .0012, holes: [[[533, -164], [500, -165], [476, -162], [476, -152.4]]] });
  } else {
    const curve = [[-60, 414.5, 477], [-86, 414.5, 477], [-108, 412.4, 475], [-130, 408, 471.4], [-152, 402.6, 466.6], [-170, 398.4, 462.4]] as const;
    m.side('magazine-body', [...curve.map(([y, , b]) => [b, y] as const), [459, -184.6], [455, -184.6], ...curve.map(([y, f]) => [f, y] as const).reverse()], .0224, feed, { parent, round: .0016 }); m.ribs('magazine-rib', curve.slice(1), [.14, .42, .72], .0236, feed, { parent });
  }
  const handle = new THREE.Group(); handle.name = `${id}__${playable ? 'charging-handle' : 'study_handle'}`; handle.position.set(-(.0182 + wide), t.up(0, 29), t.z(heavy ? 414 : 346)); root.add(handle);
  const arm = t.mesh('handle-arm', new THREE.CylinderGeometry(.0044, .0052, .022, 14), dark, handle); arm.rotation.z = Math.PI / 2; arm.position.x = -.010; const knob = t.mesh('handle-knob', new THREE.CylinderGeometry(.0062, .0062, .009, 14), dark, handle); knob.rotation.z = Math.PI / 2; knob.position.x = -.019;

  // Soft Power wears an open red dot, Hard Power a short prism telescope.
  const lens = heavy ? -.004 : -.062, rail = bore + .0488;
  if (heavy) {
    const r = .0165, up = (sight - bore) * 1000, eye = 636;
    t.side('scope-clamp', [[628, 48], [628, 57], [540, 57], [540, 48]], .0270, dark); for (const px of [612, 556]) t.pin('scope-clamp-bolt', .0046, .036, px, 52, steel);
    t.side('scope-body', [[eye - 14, up - 17], [eye - 14, up + 15], [eye - 26, up + 21], [548, up + 21], [536, up + 16], [536, up - 16], [548, up - 27], [eye - 26, up - 27]], .0390, dark, { round: .005 });
    t.tube('scope-tube', r + .0024, eye - 34, eye - 4, dark, { y: up, turns: 32 }); t.tube('scope-eyecup', r + .0050, eye - 12, eye + 9, dark, { inner: r + .0005, y: up, turns: 36 });
    t.tube('scope-bell', .0205, 512, 540, dark, { inner: .0168, y: up, turns: 32 }); t.tube('scope-objective', .0169, 520, 523, glass, { y: up, turns: 32 }); if (!playable) t.tube('scope-ocular', r, eye - 1, eye + 1, glass, { y: up });
    t.pin('scope-windage', .0082, .012, 584, up, dark, { x: .0240 }); t.post('scope-elevation', .0084, 584, up + 18, up + 29, dark);
  } else {
    const at = new THREE.Group(); root.add(at);
    buildOpenReflex((geometry, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const part = t.mesh('reflex-frame', geometry, mat, at); part.position.set(x, y, z); part.rotation.set(rx, ry, rz); }, DOT_WINDOW, sight, lens, rail, { body: dark, dark, edge: dark });
    if (!playable) t.box('reflex-pane', DOT_WINDOW.width, DOT_WINDOW.height, .001, (lens - .003 - muzzle) * 1000, (sight - bore) * 1000, glass);
  }

  const socket = (name: string, x: number, y: number, z: number) => { const node = new THREE.Object3D(); node.name = `${id}__${playable ? 'socket' : 'study'}_${name}`; node.position.set(x, y, z); root.add(node); return node; };
  const grip = t.z(heavy ? 660 : 582), fore = t.z(heavy ? 372 : 316);
  const sockets = { grip: socket('grip', 0, .14 - drop, grip), foregrip: socket('foregrip', 0, bore - .030, fore), magazine: socket('magazine', 0, bore - .063, t.z(middle)), muzzle: socket('muzzle', 0, bore, muzzle - .002) };
  root.userData.heat = 'none'; root.userData.artStudy = !playable;
  if (playable) {
    socket('eject', .032, t.up(0, 2), t.z(middle));
    root.userData.proxyHands = { right: [.0230, .133, grip + .008], support: [-.031, .186, fore], magazine: [-.027, .10, t.z(middle) - .012] };
    root.userData.proxyOptic = { kind: heavy ? 'scope' : 'reflex', height: SIGHT, lens, radius: heavy ? .0165 : windowRadius(DOT_WINDOW), window: heavy ? undefined : DOT_WINDOW, aimDepth: heavy ? -.17 : -.22 };
  }
  const pad = [-right, t.up(0, -3), t.z(release)];
  openPort(root, id, { x: right + .0013, y: t.up(0, 1.6), z: t.z(heavy ? 512 : 449), length: heavy ? .096 : .082, height: .015, steel, dark },
    { stroke: heavy ? .091 : .077, lock: heavy ? .086 : .072, handle: true, catch: { at: [pad[0] - .0275, pad[1] - .025, pad[2] + .030], turn: [-.4, -1.2, -.3] } });
  mergeStaticParts(root);
  let disposed = false;
  return { root, sockets, dispose() {
    if (disposed) return; disposed = true; root.removeFromParent();
    const used = new Set<THREE.Material>(); root.traverse(node => { if (node instanceof THREE.Mesh) { node.geometry.dispose(); used.add(node.material as THREE.Material); } });
    used.forEach(m => m.dispose());
  } };
}
