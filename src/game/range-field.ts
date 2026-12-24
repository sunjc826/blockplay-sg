import { takeAllSteps, type Steps } from './district-standby';
import type { ZoneSector } from './zone-sectors';
import type { VehicleSpawn } from './vehicle-rules';

/**
 * The training range beyond its firing point. A district is hundreds of metres
 * across and the lane at the spawn fills thirty of them, so the rest of the map
 * had nothing to shoot at and nothing to drive: this plans targets standing out
 * in every named part of the district, and places to park the range's one
 * Humvee and one helicopter there.
 *
 * Both come from the sectors' curated anchors, which are already known to be
 * clear ground reachable from the spawn. A district still keeps one of each
 * hull (world-vehicles.ts), so a motor pool is a parking place the hull is
 * brought to, not a second vehicle.
 */
interface Point { x: number; z: number }
export interface RangeFieldTarget extends Point { sector: string }
export interface RangeMotorPool extends Point { id: string; name: string; car?: VehicleSpawn; helicopter?: VehicleSpawn }
export interface RangeFieldSetup {
  sectors: readonly ZoneSector[];
  spawn: Point;
  /** The lane's own targets. */
  lane: readonly Point[];
  /** Where the hulls start. */
  motorPool: readonly Point[];
  /** Ground the field leaves alone: gateways, the resupply crate, the gallery wall. */
  keepOut: readonly (Point & { radius: number })[];
  /** Whether a dummy fits standing here. */
  canStand(x: number, z: number): boolean;
  /** Whether a hull can be parked here and, for the helicopter, lift off. */
  canPark(kind: 'car' | 'helicopter', spot: VehicleSpawn): boolean;
}

export const RANGE_FIELD = {
  /** The director holds 64 slots; the lane takes eight of them. */
  maxTargets: 32, maxPools: 5,
  /** Field targets start beyond the lane's own ground. */
  clearOfSpawn: 45, targetSpacing: 12, poolSpacing: 110,
  /** A hull left further than this from you is brought to the pool you are nearer. */
  reclaimDistance: 70,
  /**
   * The drills that keep raising targets draw them from every position within
   * `reach` of you, near or far, and from the `nearby` nearest where a part of
   * the map has fewer than that in reach. Drawing only from the nearest made
   * every target a short shot in the same few places.
   */
  reach: 180, nearby: 8,
} as const;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const RING = [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * Math.PI / 4);

type RangeFieldPlan = { targets: RangeFieldTarget[]; pools: RangeMotorPool[] };
export function rangeFieldPlan(setup: RangeFieldSetup): RangeFieldPlan { return takeAllSteps(rangeFieldSteps(setup)); }
/** `rangeFieldPlan`, able to stop between places. */
export function* rangeFieldSteps(setup: RangeFieldSetup): Steps<RangeFieldPlan> {
  const pools: RangeMotorPool[] = [];
  // Farthest first, so the pools spread to the far corners before they fill in.
  const candidates = setup.sectors.filter(s => !s.parent && s.anchors.length).map(sector => ({ sector, centre: sector.anchors[0] }));
  while (pools.length < RANGE_FIELD.maxPools) {
    const taken = [...setup.motorPool, ...pools];
    const reach = (p: Point) => Math.min(...taken.map(t => apart(t, p)));
    const next = candidates.filter(c => !pools.some(p => p.id === c.sector.id) && reach(c.centre) >= RANGE_FIELD.poolSpacing)
      .sort((a, b) => reach(b.centre) - reach(a.centre));
    let placed = false;
    for (const { sector } of next) {
      const free = (p: Point, radius: number) => setup.keepOut.every(k => apart(k, p) > k.radius + radius);
      const bays: VehicleSpawn[] = [], pads: VehicleSpawn[] = [];
      for (const anchor of sector.anchors) {
        if (reach(anchor) < RANGE_FIELD.poolSpacing * .6) continue;
        for (const radius of [0, 12, 18]) pads.push(...(radius ? RING : [0]).map(turn => ({ x: anchor.x + Math.sin(turn) * radius, z: anchor.z + Math.cos(turn) * radius, yaw: 0 }))
          .filter(p => free(p, 7) && setup.canPark('helicopter', p)).slice(0, 2));
        const bay = [0, Math.PI / 2].map(yaw => ({ x: anchor.x, z: anchor.z, yaw })).find(p => free(p, 4) && setup.canPark('car', p));
        if (bay) bays.push(bay);
        yield 'range place';
      }
      // A sector can be a long place: park the two as near each other as its ground allows.
      const pairs = bays.flatMap(bay => pads.filter(pad => apart(bay, pad) > 10).map(pad => ({ bay, pad }))).sort((a, b) => apart(a.bay, a.pad) - apart(b.bay, b.pad));
      const car = pairs[0]?.bay ?? bays[0], helicopter = pairs[0]?.pad ?? (bays.length ? undefined : pads[0]);
      if (!car && !helicopter) { candidates.splice(candidates.findIndex(c => c.sector === sector), 1); continue; }
      const at = car ?? helicopter!;
      pools.push({ id: sector.id, name: sector.name, x: at.x, z: at.z, car, helicopter }); placed = true;
      break;
    }
    if (!placed) break;
  }

  const targets: RangeFieldTarget[] = [];
  const parked = pools.flatMap(p => [...(p.car ? [{ ...p.car, radius: 6 }] : []), ...(p.helicopter ? [{ ...p.helicopter, radius: 9 }] : [])]);
  const blocked = [...setup.keepOut, ...parked, ...setup.motorPool.map(p => ({ ...p, radius: 9 }))];
  // One anchor from every sector in turn, so a capped field still reaches all of them.
  const deepest = Math.max(0, ...setup.sectors.map(s => s.anchors.length));
  for (let turn = 0; turn < deepest && targets.length < RANGE_FIELD.maxTargets; turn++) for (const sector of setup.sectors) {
    const p = sector.anchors[turn];
    if (!p || targets.length >= RANGE_FIELD.maxTargets || apart(p, setup.spawn) < RANGE_FIELD.clearOfSpawn ||
      [...setup.lane, ...targets].some(t => apart(t, p) < RANGE_FIELD.targetSpacing) ||
      blocked.some(k => apart(k, p) < k.radius + 1) || !setup.canStand(p.x, p.z)) continue;
    targets.push({ x: p.x, z: p.z, sector: sector.name });
  }
  return { targets, pools };
}

/** The slots a drill may raise next: every one within reach that is not underfoot, and never fewer than the nearest few. */
export function nearbyRangeSlots(targets: readonly Point[], player: Point, reach: number = RANGE_FIELD.reach, least: number = RANGE_FIELD.nearby) {
  return targets.map((p, i) => ({ i, distance: apart(p, player) })).filter(t => t.distance >= 4)
    .sort((a, b) => a.distance - b.distance).filter((t, order) => order < least || t.distance <= reach).map(t => t.i);
}

/**
 * Which parking place a hull standing at `hull` should be brought to, if any:
 * the one nearest the player, when the hull has been left well behind and that
 * place is clearly nearer. `places` includes where the hull started.
 */
export function reclaimRangeHull<T extends Point>(player: Point, hull: Point | null, places: readonly T[]): T | null {
  if (hull && apart(hull, player) < RANGE_FIELD.reclaimDistance) return null;
  const nearest = places.reduce<T | null>((best, p) => !best || apart(p, player) < apart(best, player) ? p : best, null);
  if (!nearest || hull && (apart(nearest, hull) < 1 || apart(nearest, player) > apart(hull, player) - 20)) return null;
  // Never set a hull down on top of whoever is waiting for it.
  return apart(nearest, player) >= 6 ? nearest : null;
}
