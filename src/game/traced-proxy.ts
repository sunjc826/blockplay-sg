import * as THREE from 'three';
import type { ProxyWeaponModel, ProxyWeaponStudy } from './proxy-weapon-models';
import { traceKit, type Traced } from './traced-parts';
import { mergeStaticParts } from './weapon-part-merge';
import type { SightWindow } from './weapon-sight-housings';

export const PLAYABLE_BORE = .223;
export type ProxyMode = 'rifle' | 'launcher';
interface Palette { receiver: string; furniture: string; steel: string; feed: string; trim: string; accent: string }
/** Millimetres back from the muzzle and up from the bore, and metres out to the right. */
type At = readonly [across: number, back: number, up: number];
interface Fittings {
  grip: number; fore: number; magazine: number; eject: Traced;
  hands: { right: At; support: At; magazine: At };
  optic: { kind: 'scope' | 'reflex'; reticle?: string; up: number; lens: number; radius: number; window?: SightWindow; /** How far ahead of the eye the glass is held when aiming, in metres. */ relief: number };
  launcher?: { muzzle: Traced; magazine: number; hand: At; eject: Traced };
}

/**
 * What the traced faction guns share: their materials, the group their moving magazine and handle go in, and the points the hands,
 * sight and shots are placed by. An art study stands with its bore where the other studies have theirs. In launcher mode the
 * launcher's magazine is the one that comes out.
 */
export function tracedProxy(study: ProxyWeaponStudy, playable: boolean, muzzle: number, colours: Palette, mode: ProxyMode = 'rifle') {
  const id = study.id, root = new THREE.Group(), drop = playable ? 0 : .14, bore = PLAYABLE_BORE - drop, launching = playable && mode === 'launcher'; root.name = id;
  const material = (name: string, color: string, roughness: number, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); m.name = name; m.userData.grain = .35; return m; };
  const m = {
    receiver: material('Study receiver', colours.receiver, .6, .18), furniture: material('Study furniture', colours.furniture, .82, .04), dark: material('Study dark hardware', '#1f2325', .6, .4),
    steel: material('Study barrel', colours.steel, .5, .55), feed: material('Study magazine', colours.feed, .66, .12), trim: material('Study faction panels', colours.trim, .66, .2),
    accent: material('Study identification', colours.accent, .7, .1), glass: material('Study opaque lens', '#1c414d', .14, .45),
  };
  const t = traceKit(root, id, { muzzle, bore });
  /** A magazine in its own frame, so it can be pulled out; `moving` is the one this mode reloads. */
  const magazine = (px: number, moving = true) => {
    const group = new THREE.Group(); group.name = `${id}__${playable ? moving ? 'magazine' : 'other-magazine' : moving ? 'study_box' : 'study_other_box'}`; group.position.set(0, bore - .055, t.z(px)); root.add(group);
    return { parent: group, kit: traceKit(root, id, { muzzle: muzzle - t.z(px), bore: .055 }) };
  };
  const handle = (x: number, px: number, py: number) => { const group = new THREE.Group(); group.name = `${id}__${playable ? 'charging-handle' : 'study_handle'}`; group.position.set(x, t.up(px, py), t.z(px)); root.add(group); return group; };
  const finish = (fit: Fittings): ProxyWeaponModel => {
    const socket = (name: string, x: number, y: number, z: number) => { const node = new THREE.Object3D(); node.name = `${id}__${playable ? 'socket' : 'study'}_${name}`; node.position.set(x, y, z); root.add(node); return node; };
    const at = ([x, px, py]: At) => [x, t.up(px, py), t.z(px)], well = launching && fit.launcher ? fit.launcher.magazine : fit.magazine;
    const sockets: ProxyWeaponModel['sockets'] = {
      grip: socket('grip', 0, .14 - drop, t.z(fit.grip)), foregrip: socket('foregrip', 0, bore - .030, t.z(fit.fore)), magazine: socket('magazine', 0, bore - .063, t.z(well)), muzzle: socket('muzzle', 0, bore, muzzle - .002),
      ...(fit.launcher ? { launcherMuzzle: socket('launcher_muzzle', 0, t.up(0, fit.launcher.muzzle[1]), t.z(fit.launcher.muzzle[0]) - .002), launcherMagazine: socket('launcher_magazine', 0, bore - .063, t.z(fit.launcher.magazine)) } : {}),
    };
    if (launching && sockets.launcherMuzzle) sockets.muzzle.position.copy(sockets.launcherMuzzle.position);
    root.userData.heat = 'none'; root.userData.artStudy = !playable;
    if (playable) {
      const [ex, ey] = launching && fit.launcher ? fit.launcher.eject : fit.eject; socket('eject', .034, t.up(ex, ey), t.z(ex));
      root.userData.proxyHands = { right: at(fit.hands.right), support: at(fit.hands.support), magazine: at(launching && fit.launcher ? fit.launcher.hand : fit.hands.magazine) };
      const { kind, reticle, up, lens, radius, window, relief } = fit.optic, z = t.z(lens);
      root.userData.proxyOptic = { kind, ...(reticle ? { reticle } : {}), height: PLAYABLE_BORE + up / 1000, lens: z, radius, window, aimDepth: -(z + relief) };
    }
    mergeStaticParts(root);
    if (launching) root.traverse(node => { node.name = node.name.replace(id, `${id}-launcher`); });
    let disposed = false;
    return { root, sockets, dispose() {
      if (disposed) return; disposed = true; root.removeFromParent();
      const used = new Set<THREE.Material>(); root.traverse(node => { if (node instanceof THREE.Mesh) { node.geometry.dispose(); used.add(node.material as THREE.Material); } });
      used.forEach(material => material.dispose());
    } };
  };
  return { id, root, t, m, material, launching, magazine, handle, finish };
}

/** A curved box magazine between its traced front and rear edges, listed from the top down in pairs, with ribs down it and bars across. */
export function curvedMagazine(kit: ReturnType<typeof traceKit>, parent: THREE.Object3D, front: readonly Traced[], rear: readonly Traced[], width: number, m: THREE.Material, { ribs = [], bars = [], thick = 4 }: { ribs?: readonly number[]; bars?: readonly number[]; thick?: number } = {}) {
  kit.side('magazine-body', [...rear, ...[...front].reverse()], width, m, { parent, round: .0022 });
  const between = (i: number, share: number): Traced => { const low = Math.min(front.length - 2, Math.floor(i)), f = i - low, mix = (list: readonly Traced[], k: 0 | 1) => list[low][k] + (list[low + 1][k] - list[low][k]) * f; return [mix(front, 0) + (mix(rear, 0) - mix(front, 0)) * share, mix(front, 1) + (mix(rear, 1) - mix(front, 1)) * share]; };
  for (const share of ribs) { const line = front.map((_, i) => between(i, share)); kit.side('magazine-rib', [...line.map(([x, y]) => [x + thick / 2, y] as const), ...line.map(([x, y]) => [x - thick / 2, y] as const).reverse()], width + .0022, m, { parent, round: .0008 }); }
  for (const bar of bars) { const a = between(bar, .06), b = between(bar, .94); kit.side('magazine-bar', [[a[0], a[1] + thick / 2], [b[0], b[1] + thick / 2], [b[0], b[1] - thick / 2], [a[0], a[1] - thick / 2]], width + .0022, m, { parent, round: .0008 }); }
}
