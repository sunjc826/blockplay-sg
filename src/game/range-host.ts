import { hitDamage } from './fps-rules';
import { createRangeDamageMeter, damageRangeDummy, expireRangeDamage, RANGE_ARMOR_TIERS, type RangeArmorTier, type RangeDamageMeter } from './range-damage';
import { createRangeDirector, rangeTargetHeight, RANGE_DURATION, validRangeDrill, type RangeDrillId, type RangeDrillView, type RangeTargetSlot } from './range-drills';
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
  /** The dummies shoot back. */
  fires?: boolean;
  /** Every dummy is the plain one, without armour: a recruit's first targets. */
  bare?: boolean;
}
export interface RangeDummyView { phase: RangeTargetSlot['phase']; activation: number; since: number; health: number; armor: number; yaw: number; meter: RangeDamageMeter }
export interface RangeView { drill: RangeDrillId; dummies: RangeDummyView[]; spawned: number; cleared: number; finished: boolean; early: boolean;
  /** Every dummy put down, those out in the district too. */
  down: number;
  /** Where the dummies shoot back: whether one is taking aim, how many shots they have fired, and the last of them. */
  fire?: { aiming: boolean; shots: number; last?: { i: number; from: Point; aim: Point } } }
/** What a round or a blast did to a dummy, as a soldier's `ArenaShot` says it. */
export interface RangeHit { hitId: string; killed: boolean; damage: number; headshot?: boolean }
interface Point { x: number; y: number; z: number }

/** A dummy stands on a base, so its eyes are this far above the ground: a soldier's height and the base's. */
export const RANGE_DUMMY_EYE = 1.88;
export const rangeDummyTier = (i: number, bare = false): RangeArmorTier => RANGE_ARMOR_TIERS[bare ? 0 : i % RANGE_ARMOR_TIERS.length];
export const rangeHitId = (i: number) => `range-${i}`;
/** A dummy that shoots back: a warning, then one round at where the player was. Moving on is what makes it miss. */
export const RANGE_FIRE = { first: 3, every: 2.2, warning: .7, range: 65, damage: 18, hull: 36, calibre: 5.56, miss: .75 };
/** Closer than this to the player, a dummy is not raised under them. */
const UNDERFOOT = 4;

export function createRangeHost(setup: RangeSetup) {
  const { targets, lane } = setup, field = targets.length > lane, tierOf = (i: number) => rangeDummyTier(i, setup.bare);
  let drill = setup.drill, director = createRangeDirector(drill, targets.length, setup.seed, lane), down = 0;
  const dummies = targets.map((t, i) => ({ health: tierOf(i).health, armor: tierOf(i).armor, yaw: t.yaw, activation: 0, meter: createRangeDamageMeter() }));
  let early = false, shots = 0, wait = RANGE_FIRE.first, attack: { i: number; activation: number; left: number; aim: Point } | undefined, last: NonNullable<RangeView['fire']>['last'];
  const standing = (i: number) => director.slots[i].phase === 'active' && !director.finished;
  // A dummy's front is its +z and a soldier's is -z, so as a soldier it looks the other way for the same angle.
  const eye = (i: number): Point & { yaw: number } => ({ x: targets[i].x, y: targets[i].y + RANGE_DUMMY_EYE, z: targets[i].z, yaw: dummies[i].yaw + Math.PI });
  /** Counts a dummy down, once. */
  function fell(i: number, now: number) { const out = director.eliminate(i, director.slots[i].activation, now); if (out) down++; return out; }
  function hurt(i: number, damage: number, now: number, calibre?: number, shred = 0): RangeHit | null {
    if (!standing(i) || !(damage > 0)) return null;
    const dummy = dummies[i], result = damageRangeDummy(dummy.meter, tierOf(i), dummy.health, dummy.armor, damage, now, calibre, shred);
    dummy.health = result.health; dummy.armor = result.armor;
    const killed = dummy.health <= 0 && fell(i, now);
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
      const dummy = dummies[i], tier = tierOf(i), { health } = damageRangeDummy(dummy.meter, tier, dummy.health, 0, Math.min(dummy.health, tier.health * share), now);
      dummy.health = health;
      return { hitId: rangeHitId(i), killed: health <= 0 && fell(i, now), damage: dummy.meter.last };
    },
    /** Those a blast can reach, measured to the body as a standing soldier is. */
    blastPoints: () => targets.flatMap((_, i) => standing(i) ? [{ i, point: { ...eye(i), y: eye(i).y - .62 } }] : []),
    /** Dummies are solid while they stand. */
    bodies: (x: number, z: number) => targets.flatMap((t, i) => standing(i) && Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3 ? [{ x: t.x, y: t.y + 1.75, z: t.z, gap: .7, top: t.y + rangeTargetHeight(director.slots[i], director.slots[i].since) }] : []),
    /** And they stop a car. */
    boxes: () => targets.flatMap((t, i) => standing(i) ? [{ minX: t.x - .42, maxX: t.x + .42, minZ: t.z - .42, maxZ: t.z + .42, minY: t.y, maxY: t.y + 2.08 }] : []),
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
        dummy.activation = slot.activation; dummy.health = tierOf(i).health; dummy.armor = tierOf(i).armor;
        if (player && (drill !== 'classic' || i >= lane)) dummy.yaw = Math.atan2(player.x - targets[i].x, player.z - targets[i].z);
      });
      if (drill === 'classic' && director.laneCleared || drill === 'timed' && now >= RANGE_DURATION) director.finish();
    },
    /** Shooting back. `sees` is whether a dummy has the player in sight; `fire` sends the round at where they were when it took aim. */
    stepFire(dt: number, player: Point | undefined, sees: (from: Point) => boolean, fire: (from: Point, aim: Point) => void) {
      if (!setup.fires || director.finished) { attack = undefined; return; }
      const sight = (i: number) => standing(i) && !!player && sees(eye(i));
      if (attack) {
        if (!player || !standing(attack.i) || director.slots[attack.i].activation !== attack.activation) { attack = undefined; return; }
        if ((attack.left -= dt) > 0) return;
        const { i, aim } = attack; attack = undefined;
        if (sight(i)) { const { x, y, z } = eye(i), from = { x, y, z }; shots++; last = { i, from, aim }; fire(from, aim); }
        return;
      }
      if ((wait -= dt) > 0) return;
      wait = RANGE_FIRE.every;
      const i = targets.findIndex((_, i) => sight(i));
      if (i >= 0) attack = { i, activation: director.slots[i].activation, left: RANGE_FIRE.warning, aim: { x: player!.x, y: player!.y, z: player!.z } };
    },
    /** Another drill, from its start. */
    choose(next: RangeDrillId, seed: number) { if (!validRangeDrill(next)) return; setup.drill = drill = next; director = createRangeDirector(drill, targets.length, seed, lane); this.reset(seed); },
    /** Ends a drill that has no end of its own, or one stopped before it. A classic one is only ever cleared. */
    end() { if (drill !== 'classic' && !director.finished) { early = true; director.finish(); } },
    reset(seed: number) {
      early = false; down = shots = 0; wait = RANGE_FIRE.first; attack = last = undefined; director.reset(seed);
      dummies.forEach((dummy, i) => Object.assign(dummy, { health: tierOf(i).health, armor: tierOf(i).armor, yaw: targets[i].yaw, activation: 0, meter: createRangeDamageMeter() }));
    },
    get finished() { return director.finished; },
    snapshot(now: number): RangeView {
      const view = director.view(now);
      return { drill, spawned: view.spawned, cleared: view.cleared, finished: director.finished, early, down,
        ...(setup.fires ? { fire: { aiming: !!attack, shots, ...(last ? { last: { i: last.i, from: { ...last.from }, aim: { ...last.aim } } } : {}) } } : {}),
        dummies: dummies.map((d, i) => { const { phase, activation, since } = director.slots[i]; return { phase, activation, since, health: d.health, armor: d.armor, yaw: d.yaw, meter: { ...d.meter } }; }) };
    },
  };
}
/** What the drill's panel shows, from what the host says. */
export const rangeDrillView = (v: RangeView, lane: number, now: number): RangeDrillView => ({ mode: v.drill, active: v.dummies.filter(d => d.phase === 'active').length, spawned: v.spawned,
  goal: v.drill === 'classic' ? lane : null, cleared: v.cleared, remaining: v.drill === 'timed' ? Math.max(0, RANGE_DURATION - now) : null, endedEarly: v.early });
const PHASES: ReadonlySet<string> = new Set(['inactive', 'appearing', 'active', 'falling', 'cooldown']);
export function validRangeView(value: unknown, setup: RangeSetup | undefined): value is RangeView {
  const v = value as RangeView; const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
  return !!setup && !!v && validRangeDrill(v.drill) && v.drill === setup.drill && typeof v.finished === 'boolean' && typeof v.early === 'boolean' && finite(v.spawned) && finite(v.cleared) && finite(v.down) && (v.fire === undefined || !!v.fire && typeof v.fire.aiming === 'boolean' && finite(v.fire.shots)) && Array.isArray(v.dummies) && v.dummies.length === setup.targets.length &&
    v.dummies.every((d, i) => !!d && PHASES.has(d.phase) && Number.isInteger(d.activation) && finite(d.since) && finite(d.yaw) && finite(d.health) && d.health >= 0 && d.health <= rangeDummyTier(i, setup.bare).health && finite(d.armor) && d.armor >= 0 && d.armor <= rangeDummyTier(i, setup.bare).armor && !!d.meter && finite(d.meter.total) && finite(d.meter.last));
}
