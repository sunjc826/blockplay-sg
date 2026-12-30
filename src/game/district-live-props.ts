import { DRINKS_MACHINES, DURIAN_STALLS, LIVE_PROP_SITES, SHUTTERS } from './live-prop-sites';
import { propFinish } from './live-prop-finish';
import { createLivePropVisuals } from './live-prop-visuals';
import { LIVE_PROPS, type LivePropSite } from './live-props';
import { parkedCars } from './parked-cars';
import * as THREE from 'three';
import type { RegionId } from './region-ids';
import type { RegionWorld } from './regions';
import type { StreetFixturePlan } from './street-fixtures-plan';

/** Everything live in a district: what is placed by hand, the hydrants its streets were planned with, and the cars it has parked. */
export function districtLiveProps(id: RegionId, scene: THREE.Scene): LivePropSite[] {
  const plan = scene.userData.streetFixtures as StreetFixturePlan | undefined;
  return [...LIVE_PROP_SITES[id] ?? [], ...(DRINKS_MACHINES[id] ?? []).map(([x, y, z, yaw]) => ({ kind: 'vending' as const, x, y, z, yaw })), ...(DURIAN_STALLS[id] ?? []).map(([x, y, z, yaw]) => ({ kind: 'durian' as const, x, y, z, yaw })), ...(SHUTTERS[id] ?? []).map(([x, y, z, yaw, wide, tall, wall]) => ({ kind: 'shutter' as const, x, y, z, yaw, wide, tall, wall })), ...(plan?.hydrants ?? []).map(h => ({ kind: 'hydrant' as const, x: h.x, y: h.y ?? 0, z: h.z, yaw: Math.atan2(h.dx, h.dz) })),
    ...parkedCars(scene).map(c => ({ kind: 'car' as const, ...c }))];
}
/** The boxes of a car and a drinks machine, undrawn and a finger inside the ones rounds are checked against: what they hide and shelter, on every thread. */
function boxCover(sites: readonly LivePropSite[]) {
  const group = new THREE.Group(), material = new THREE.MeshBasicMaterial({ visible: false, colorWrite: false }), shapes = new Map<object, THREE.BufferGeometry>(); group.name = 'Live prop cover';
  for (const [index, site] of sites.entries()) for (const box of LIVE_PROPS[site.kind].boxes ?? []) if (!box.loose) {
    let shape = shapes.get(box); if (!shape) shapes.set(box, shape = new THREE.BoxGeometry(box.w - .06, box.high - box.low - .03, box.d - .06));
    const mesh = new THREE.Mesh(shape, material); mesh.position.set(site.x + Math.sin(site.yaw) * box.z, site.y + (box.low + box.high) / 2, site.z + Math.cos(site.yaw) * box.z); mesh.rotation.y = site.yaw; group.add(mesh);
    mesh.userData.struckAs = (at: THREE.Vector3, normalY: number) => propFinish(site, index, at.y, normalY);
  }
  return { group, dispose() { group.removeFromParent(); shapes.forEach(s => s.dispose()); material.dispose(); } };
}
/** Stands a district's live props in its scene. What they do is the host's business (live-props). */
export function withLiveProps<T extends RegionWorld>(id: RegionId, world: T): T {
  const sites = districtLiveProps(id, world.scene); if (!sites.length) return world;
  world.liveProps = createLivePropVisuals(world.scene, sites);
  const cover = boxCover(sites); world.scene.add(cover.group);
  // A drinks machine or a stall placed by hand is in nobody's way until it says so; a parked car's footprint is its district's.
  for (const s of sites) if (s.kind === 'vending' || s.kind === 'durian') {
    const { w, d, z: ahead, high } = LIVE_PROPS[s.kind].boxes![0], px = s.x + Math.sin(s.yaw) * ahead, pz = s.z + Math.cos(s.yaw) * ahead, c = Math.abs(Math.cos(s.yaw)), n = Math.abs(Math.sin(s.yaw)), x = (w * c + d * n) / 2, z = (w * n + d * c) / 2;
    world.obstacles.push({ minX: px - x, maxX: px + x, minZ: pz - z, maxZ: pz + z, minY: s.y, maxY: s.y + high });
  }
  const dispose = world.dispose; world.dispose = () => { world.liveProps?.dispose(); cover.dispose(); dispose(); };
  return world;
}
/** The ones a match can reach, in the order its snapshots count them. */
export const livePropsWithin = (world: Pick<RegionWorld, 'liveProps'>, b: { minX: number; maxX: number; minZ: number; maxZ: number }): LivePropSite[] =>
  (world.liveProps?.sites ?? []).filter(s => s.x > b.minX && s.x < b.maxX && s.z > b.minZ && s.z < b.maxZ);
