import { hitDamage } from './fps-rules';
import { createRangeDamageMeter, damageRangeDummy, expireRangeDamage, RANGE_ARMOR_TIERS, type RangeArmorTier, type RangeDamageMeter } from './range-damage';
import { createRangeDirector, rangeTargetHeight, RANGE_DURATION, validRangeDrill, type RangeDrillId, type RangeTargetSlot } from './range-drills';
import { nearbyRangeSlots, RANGE_FIELD } from './range-field';

/**
 * The training range as the match host keeps it: its dummies, what has hit them and its drill. They are not soldiers,
 * so nothing that picks out, scores or replaces soldiers sees them, but rounds and blasts find them by the same shapes
 * and hurt them by the same sums (`arena-rules.ts`), so what a gun does here is what it does in a match.
 */
export interface RangeSetup {
  drill: RangeDrillId; seed: number;
  /** Where the dummies' feet are. The first `lane` of them are the lane at the firing point. */
  targets: readonly { x: number; y: number; z: number; yaw: number }[]; lane: number;
}
export interface RangeDummyView { phase: RangeTargetSlot['phase']; activation: number; since: number; health: number; armor: number; yaw: number; meter: RangeDamageMeter }
export interface RangeView { drill: RangeDrillId; dummies: RangeDummyView[]; spawned: number; cleared: number; finished: boolean; early: boolean }
/** What a round or a blast did to a dummy, as a soldier's `ArenaShot` says it. */
export interface RangeHit { hitId: string; killed: boolean; damage: number; headshot?: boolean }
interface Point { x: number; y: number; z: number }

/** A dummy stands on a base, so its eyes are this far above the ground: a soldier's height and the base's. */
export const RANGE_DUMMY_EYE = 1.88;
export const rangeDummyTier = (i: number): RangeArmorTier => RANGE_ARMOR_TIERS[i % RANGE_ARMOR_TIERS.length];
export const rangeHitId = (i: number) => `range-${i}`;
/** Closer than this to the player, a dummy is not raised under them. */
const UNDERFOOT = 4;

export function createRangeHost(setup: RangeSetup) {
  const { targets, lane } = setup, drill = setup.drill, director = createRangeDirector(drill, targets.length, setup.seed, lane), field = targets.length > lane;
  const dummies = targets.map((t, i) => ({ health: rangeDummyTier(i).health, armor: rangeDummyTier(i).armor, yaw: t.yaw, activation: 0, meter: createRangeDamageMeter() }));
  let early = false;
  const standing = (i: number) => director.slots[i].phase === 'active' && !director.finished;
  // A dummy's front is its +z and a soldier's is -z, so as a soldier it looks the other way for the same angle.
  const eye = (i: number): Point & { yaw: number } => ({ x: targets[i].x, y: targets[i].y + RANGE_DUMMY_EYE, z: targets[i].z, yaw: dummies[i].yaw + Math.PI });
  function hurt(i: number, damage: number, now: number, calibre?: number, shred = 0): RangeHit | null {
    if (!standing(i) || !(damage > 0)) return null;
    const dummy = dummies[i], result = damageRangeDummy(dummy.meter, rangeDummyTier(i), dummy.health, dummy.armor, damage, now, calibre, shred);
    dummy.health = result.health; dummy.armor = result.armor;
    const killed = dummy.health <= 0 && director.eliminate(i, director.slots[i].activation, now);
    return { hitId: rangeHitId(i), killed, damage: dummy.meter.last + dummy.meter.lastArmor };
  }
  return {
    eye, hurt,
    /** The nearest standing dummy along a ray, by whatever shape a soldier has. */
    meet(reach: number, distanceTo: (eye: Point & { yaw: number }) => number, except?: ReadonlySet<string>) {
      let hit: { i: number; distance: number } | undefined;
      for (let i = 0; i < targets.length; i++) { if (!standing(i) || except?.has(rangeHitId(i))) continue; const d = distanceTo(eye(i)); if (d < (hit?.distance ?? reach)) hit = { i, distance: d }; }
      return hit;
    },
    shoot(i: number, spec: Parameters<typeof hitDamage>[0] | undefined, damage: number, travelled: number, zone: 'head' | 'limb' | undefined, now: number, calibre?: number) {
      const hit = hurt(i, spec ? hitDamage(spec, travelled, zone) : damage, now, calibre);
      return hit && { ...hit, headshot: zone === 'head' };
    },
    /** A knife goes round the armour, as it does on a soldier: a share of what a whole dummy has, never more than is left. */
    stab(i: number, share: number, now: number): RangeHit | null {
      if (!standing(i)) return null;
      const dummy = dummies[i], tier = rangeDummyTier(i), { health } = damageRangeDummy(dummy.meter, tier, dummy.health, 0, Math.min(dummy.health, tier.health * share), now);
      dummy.health = health;
      return { hitId: rangeHitId(i), killed: health <= 0 && director.eliminate(i, director.slots[i].activation, now), damage: dummy.meter.last };
    },
    /** Those a blast can reach, measured to the body as a standing soldier is. */
    blastPoints: () => targets.flatMap((_, i) => standing(i) ? [{ i, point: { ...eye(i), y: eye(i).y - .62 } }] : []),
    /** Dummies are solid while they stand. */
    bodies: (x: number, z: number) => targets.flatMap((t, i) => standing(i) && Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3 ? [{ x: t.x, y: t.y + 1.75, z: t.z, gap: .7, top: t.y + rangeTargetHeight(director.slots[i], director.slots[i].since) }] : []),
    step(now: number, player: { x: number; z: number } | undefined) {
      if (director.finished) return;
      const far = (i: number) => !player || Math.hypot(targets[i].x - player.x, targets[i].z - player.z) >= UNDERFOOT;
      const roaming = field && drill !== 'classic' && player;
      if (roaming) {
        const kept = new Set(nearbyRangeSlots(targets, player, RANGE_FIELD.reach + 40, RANGE_FIELD.nearby + 4));
        targets.forEach((_, i) => { if (!kept.has(i) && far(i)) director.retire(i, now); });
      }
      director.step(now, roaming ? nearbyRangeSlots(targets, player) : targets.flatMap((_, i) => far(i) ? [i] : []));
      dummies.forEach((dummy, i) => {
        expireRangeDamage(dummy.meter, now);
        const slot = director.slots[i]; if (dummy.activation === slot.activation) return;
        dummy.activation = slot.activation; dummy.health = rangeDummyTier(i).health; dummy.armor = rangeDummyTier(i).armor;
        if (player && (drill !== 'classic' || i >= lane)) dummy.yaw = Math.atan2(player.x - targets[i].x, player.z - targets[i].z);
      });
      if (drill === 'classic' && director.laneCleared || drill === 'timed' && now >= RANGE_DURATION) director.finish();
    },
    /** Ends a drill that has no end of its own, or one stopped before it. A classic one is only ever cleared. */
    end() { if (drill !== 'classic' && !director.finished) { early = true; director.finish(); } },
    reset(seed: number) {
      early = false; director.reset(seed);
      dummies.forEach((dummy, i) => Object.assign(dummy, { health: rangeDummyTier(i).health, armor: rangeDummyTier(i).armor, yaw: targets[i].yaw, activation: 0, meter: createRangeDamageMeter() }));
    },
    get finished() { return director.finished; },
    snapshot(now: number): RangeView {
      const view = director.view(now);
      return { drill, spawned: view.spawned, cleared: view.cleared, finished: director.finished, early,
        dummies: dummies.map((d, i) => { const { phase, activation, since } = director.slots[i]; return { phase, activation, since, health: d.health, armor: d.armor, yaw: d.yaw, meter: { ...d.meter } }; }) };
    },
  };
}
const PHASES: ReadonlySet<string> = new Set(['inactive', 'appearing', 'active', 'falling', 'cooldown']);
export function validRangeView(value: unknown, setup: RangeSetup | undefined): value is RangeView {
  const v = value as RangeView; const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
  return !!setup && !!v && validRangeDrill(v.drill) && v.drill === setup.drill && typeof v.finished === 'boolean' && typeof v.early === 'boolean' && finite(v.spawned) && finite(v.cleared) && Array.isArray(v.dummies) && v.dummies.length === setup.targets.length &&
    v.dummies.every((d, i) => !!d && PHASES.has(d.phase) && Number.isInteger(d.activation) && finite(d.since) && finite(d.yaw) && finite(d.health) && d.health >= 0 && d.health <= rangeDummyTier(i).health && finite(d.armor) && d.armor >= 0 && d.armor <= rangeDummyTier(i).armor && !!d.meter && finite(d.meter.total) && finite(d.meter.last));
}
