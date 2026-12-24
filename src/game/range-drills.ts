/**
 * Range targets are reusable slots; each appearance is a distinct activation.
 * The first `core` slots are the lane at the firing point and are what a
 * classic drill counts. Any after them are field targets standing out in the
 * district: in a classic drill they are free practice that stands back up, and
 * in the other drills they join the pool the next target is drawn from.
 */
export const RANGE_DRILLS = {
  classic: { name: 'Classic', description: 'Clear the eight targets at the firing point. Targets out in the district are free practice and stand back up.' },
  continuous: { name: 'Continuous', description: 'Targets keep appearing around you, near and far, wherever in the district you go. End the drill whenever you like.' },
  timed: { name: '90-second challenge', description: 'Clear as many targets as you can in 90 seconds. They rise around you, near and far, wherever you are.' },
} as const;
export type RangeDrillId = keyof typeof RANGE_DRILLS;
export const RANGE_DURATION = 90;
export const RANGE_RAISE_SECONDS = .45;
const RANGE_DROP_SECONDS = .45;
export const RANGE_DESPAWN_SECONDS = 1.8;
/** How long a field target stays down in a classic drill before it stands again. */
export const RANGE_FIELD_RESTAND_SECONDS = 8;
export type RangeTargetPhase = 'inactive' | 'appearing' | 'active' | 'falling' | 'cooldown';
export interface RangeTargetSlot { phase: RangeTargetPhase; activation: number; since: number; readyAt: number }
export interface RangeDrillView { mode: RangeDrillId; active: number; spawned: number; goal: number | null; /** Lane targets down in a classic drill; every target cleared in the others. */ cleared: number; remaining: number | null; endedEarly: boolean }
export const validRangeDrill = (value: unknown): value is RangeDrillId => typeof value === 'string' && Object.hasOwn(RANGE_DRILLS, value);
type Standing = Pick<RangeTargetSlot, 'phase' | 'since'>;
export function rangeTargetRise(slot: Standing, now: number) {
  const t = Math.max(0, Math.min(1, (now - slot.since) / RANGE_RAISE_SECONDS)), eased = t * t * (3 - 2 * t);
  return slot.phase === 'active' ? 1 : slot.phase === 'appearing' ? eased : 0;
}
export function rangeTargetHeight(slot: Standing, now: number) { return Math.max(0, 2.08 - (1 - rangeTargetRise(slot, now)) * 2.3); }
/** Quarter-turn about the dummy's feet, then hold the fallen pose. */
export function rangeTargetDrop(slot: Standing, now: number) {
  if (slot.phase !== 'falling' || now >= slot.since + RANGE_DESPAWN_SECONDS) return null;
  return Math.min(1, Math.max(0, now - slot.since) / RANGE_DROP_SECONDS) ** 2;
}
export function createRangeDirector(mode: RangeDrillId, count: number, seed: number, core = count) {
  if (!validRangeDrill(mode) || !Number.isInteger(count) || count < 1 || count > 64 || !Number.isInteger(core) || core < 1 || core > count) throw new Error('Invalid range drill.');
  const slots: RangeTargetSlot[] = Array.from({ length: count }, () => ({ phase: 'inactive', activation: 0, since: 0, readyAt: 0 }));
  let randomState = seed >>> 0, serial = 0, clock = 0, finished = false, eliminations = 0;
  const laneCleared = new Set<number>();
  const random = () => { randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; return randomState / 4294967296; };
  function activate(slot: RangeTargetSlot, now: number, standing = mode === 'classic') { slot.phase = standing ? 'active' : 'appearing'; slot.activation = ++serial; slot.since = now; }
  function reset(nextSeed = seed) {
    randomState = nextSeed >>> 0; serial = clock = eliminations = 0; finished = false; laneCleared.clear();
    for (const slot of slots) Object.assign(slot, { phase: 'inactive', activation: 0, since: 0, readyAt: 0 });
    if (mode === 'classic') slots.forEach(slot => activate(slot, 0));
    // The first targets up are the lane's, where a drill starts.
    else step(0, slots.flatMap((_, i) => i < core ? [i] : []));
  }
  function step(now: number, eligible: readonly number[] = slots.map((_, i) => i)) {
    if (finished || !Number.isFinite(now) || now < clock) return;
    clock = now;
    for (const slot of slots) {
      if (slot.phase === 'appearing' && now - slot.since >= RANGE_RAISE_SECONDS) { slot.phase = 'active'; slot.since = now; }
      if (slot.phase === 'falling' && rangeTargetDrop(slot, now) === null) { slot.phase = mode === 'classic' && slots.indexOf(slot) < core ? 'inactive' : 'cooldown'; slot.since = now; }
    }
    if (mode === 'classic') slots.forEach((slot, i) => { if (slot.phase === 'cooldown' && now >= slot.readyAt && eligible.includes(i)) activate(slot, now, false); });
    if (mode === 'classic' || mode === 'timed' && now >= RANGE_DURATION) return;
    const live = () => slots.filter(s => s.phase === 'appearing' || s.phase === 'active').length;
    while (live() < Math.min(3, count)) {
      const ready = slots.map((slot, i) => ({ slot, i })).filter(({ slot, i }) => eligible.includes(i) && (slot.phase === 'inactive' || slot.phase === 'cooldown' && now >= slot.readyAt));
      if (!ready.length) break;
      // Prefer anchors not used yet, then the least recently used ready group.
      const oldest = Math.min(...ready.map(({ slot }) => slot.activation)), fresh = ready.filter(({ slot }) => !oldest ? !slot.activation : slot.activation <= oldest + 2);
      activate(fresh[Math.floor(random() * fresh.length)].slot, now);
    }
  }
  function eliminate(index: number, activation: number, now: number) {
    const slot = slots[index];
    if (finished || !slot || slot.phase !== 'active' || slot.activation !== activation || !Number.isFinite(now) || now < clock || mode === 'timed' && now >= RANGE_DURATION) return false;
    slot.phase = 'falling'; slot.since = now; slot.readyAt = mode === 'classic' ? now + RANGE_FIELD_RESTAND_SECONDS : now + 2 + random() * 3;
    eliminations++; if (index < core) laneCleared.add(index);
    return true;
  }
  /** Stands down a live target the shooter has walked away from, so the next can rise nearer them. Not a clearance. */
  function retire(index: number, now: number) {
    const slot = slots[index];
    if (finished || mode === 'classic' || !slot || slot.phase !== 'active' && slot.phase !== 'appearing') return false;
    slot.phase = 'cooldown'; slot.since = slot.readyAt = now;
    return true;
  }
  function view(now: number, endedEarly = false): RangeDrillView {
    return { mode, active: slots.filter(s => s.phase === 'active').length, spawned: serial, goal: mode === 'classic' ? core : null, cleared: mode === 'classic' ? laneCleared.size : eliminations,
      remaining: mode === 'timed' ? Math.max(0, RANGE_DURATION - now) : null, endedEarly };
  }
  reset();
  return { slots, step, eliminate, retire, reset, view, finish: () => { finished = true; }, get finished() { return finished; },
    /** Every lane target of a classic drill is down. */
    get laneCleared() { return laneCleared.size === core; } };
}
