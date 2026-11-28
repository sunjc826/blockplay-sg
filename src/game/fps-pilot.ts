import type { wallPeekCommentary } from './streamer-wall-peek';
import type { openingMemory } from './streamer-prediction';
import { validWeaponIndex } from './fps-rules';
/** Controller contract: no scene objects, authoritative actors, or hidden coordinates. */
import { sampleTarget, type AimSample } from './pilot-target-motion';
import { dropCompensation, flightTime, type BallisticSpec } from './fps-ballistics';
export type PilotGoal = 'engage' | 'resupply' | 'travel' | 'explore';
/** `distance` is what lets a controller compensate for a round's drop; without it
 * the sensor gives angles alone and the bot can only point straight at a target. */
export interface PilotContact { id: string; yawError: number; pitchError: number; angularRadius: number; distance: number }
export interface PilotWaypoint { id: string; x: number; z: number; kind: 'medical' | 'ammo' | 'armor' | 'weapon' | 'checkpoint' | 'target' }
export const PILOT_HEALING_KINDS = ['food', 'bandage', 'first-aid'] as const;
export type PilotHealingKind = typeof PILOT_HEALING_KINDS[number];
export interface PilotSupply { kind: PilotHealingKind; health: number; seconds: number }
export interface PilotObservation {
  time: number; alive: boolean; health: number; maxHealth: number; armor: number;
  availableWeapons?: readonly number[]; magazine: number; reserve: number; reloading: boolean; aiming: boolean; weapon: number;
  position: { x: number; z: number }; yaw: number; pitch: number;
  contacts: readonly PilotContact[]; waypoints: readonly PilotWaypoint[];
  lootPrompt: string; travelPrompt: string;
  /** Own belt options and hands, plus danger already signalled by the HUD or nearby gunfire. */
  grenades?: readonly { x: number; z: number; radius: number; remaining: number }[];
  supplies?: readonly PilotSupply[]; usingSupply?: boolean; underThreat?: boolean;
  /** The equipped weapon's ballistics, so the controller can work out its own hold-over. */
  ballistics: BallisticSpec;
}
export interface PilotAction {
  forward?: boolean; backward?: boolean; left?: boolean; right?: boolean;
  sprint?: boolean; crouch?: boolean; aim?: boolean; fire?: boolean;
  lookX?: number; lookY?: number; reload?: boolean; jump?: boolean;
  interact?: boolean; travel?: boolean; weapon?: number;
  useSupply?: PilotHealingKind; cancelSupply?: boolean;
  callout?: 'contact' | 'moving' | 'stuck';
}
export interface PilotDecision { goal: PilotGoal; status: string; action: PilotAction; snapAim?: { yaw:number; pitch:number } }
/** A future strategic planner chooses intentions; only this action path drives the player. */
export interface PilotPlanner { chooseGoal(observation: Readonly<PilotObservation>): PilotGoal; preferredWaypoint?(): string | null; blocked?(): void; preferredSector?(): {name:string;x:number;z:number} | null }
export interface PlayerPilot {
  decide(observation: Readonly<PilotObservation>, covered?: readonly PilotContact[]): PilotDecision;
  /** A world heading read from the player's hit indicator at impact, in game-camera yaw. */
  noticeShot?(yaw: number, time: number): void;
  reset(): void;
}
export const PILOT_SKILLS = ['Rookie', 'Practiced', 'Expert'] as const;
export type PilotSkill = typeof PILOT_SKILLS[number];
export const DEFAULT_PILOT_SKILL: PilotSkill = 'Practiced';
const handling = {
  Rookie: { tracking: .38, reactionSeconds: .7 },
  Practiced: { tracking: .7, reactionSeconds: .35 },
  Expert: { tracking: .9, reactionSeconds: .15 },
} satisfies Record<PilotSkill, { tracking: number; reactionSeconds: number }>;

export const PILOT_INTERVAL = .1;
export const MAX_PILOT_MOUSE_DELTA = 100;
/** Wait for a sustained lull rather than treating a lost sight picture as safety. */
export const PILOT_RECOVERY_QUIET = 4;
const finiteDelta = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? Math.max(-MAX_PILOT_MOUSE_DELTA, Math.min(MAX_PILOT_MOUSE_DELTA, value)) : 0;
export function normalizePilotAction(action: PilotAction): PilotAction {
  const safe: PilotAction = { lookX: finiteDelta(action.lookX), lookY: finiteDelta(action.lookY) };
  for (const key of ['forward', 'backward', 'left', 'right', 'sprint', 'crouch', 'aim', 'fire', 'reload', 'jump', 'interact', 'travel', 'cancelSupply'] as const) safe[key] = action[key] === true;
  if (PILOT_HEALING_KINDS.includes(action.useSupply as PilotHealingKind)) safe.useSupply = action.useSupply;
  if (validWeaponIndex(action.weapon)) safe.weapon = action.weapon;
  if (action.callout === 'contact' || action.callout === 'moving' || action.callout === 'stuck') safe.callout = action.callout;
  return safe;
}
const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
export const localPilotPlanner: PilotPlanner = {
  chooseGoal(o) {
    if (o.contacts.length && o.magazine > 0 && !o.reloading) return 'engage';
    if (o.health < o.maxHealth * .65 || o.reserve < 20) return 'resupply';
    if (o.waypoints.some(p => p.kind === 'checkpoint')) return 'travel';
    return 'explore';
  },
};

/** Local finite-state pilot. Memory contains only prior observations and attempted movement. */
export function createPlayerPilot(planner: PilotPlanner = localPilotPlanner, skill: PilotSkill = DEFAULT_PILOT_SKILL, aimbot = false, prediction?: ReturnType<typeof openingMemory>, wallRead?: ReturnType<typeof wallPeekCommentary>): PlayerPilot {
  const { tracking, reactionSeconds } = handling[skill];
  let target = '', seenSince = 0, lastSeenAt = -Infinity, lastPosition: PilotObservation['position'] | undefined;
  let adsBlockedUntil = 0;
  let aimSample: AimSample | undefined;
  let stuck = 0, moving = false, evadeUntil = 0, previousTime = 0;
  let lastUnsafeAt: number | undefined, lastHealth: number | undefined, lastArmor: number | undefined;
  let hitFocus: { yaw: number; readyAt: number; expiresAt: number; bestError?: number; holdUntil?: number } | undefined;
  function noticeShot(yaw: number, time: number) {
    // Repeated hits can change the bearing, but never restart the recognition delay.
    const readyAt = hitFocus && time < hitFocus.expiresAt ? hitFocus.readyAt : time + reactionSeconds;
    hitFocus = { yaw, readyAt, expiresAt: time + 4 };
  }
  const reset = () => { wallRead?.reset(); aimSample = undefined; hitFocus = undefined; prediction?.clear(); target = ''; seenSince = 0; lastSeenAt = -Infinity; adsBlockedUntil = 0; lastPosition = undefined; stuck = 0; moving = false; evadeUntil = 0; previousTime = 0; lastUnsafeAt = lastHealth = lastArmor = undefined; };
  return { reset, noticeShot, decide(o, covered) {
    const previousAim = aimSample;
    aimSample = undefined; // Any non-engagement decision breaks the sequence of sightings.
    const dt = Math.min(.25, Math.max(0, o.time - previousTime)); previousTime = o.time;
    const goal = planner.chooseGoal(o);
    const unsafe = !!o.contacts.length || !!covered?.length || o.underThreat === true || (lastHealth !== undefined && o.health < lastHealth) || (lastArmor !== undefined && o.armor < lastArmor);
    if (lastUnsafeAt === undefined || unsafe) lastUnsafeAt = o.time;
    lastHealth = o.health; lastArmor = o.armor;
    const safeToRecover = !unsafe && o.time - lastUnsafeAt >= PILOT_RECOVERY_QUIET;
    let predictedPeek: string | undefined;
    const result = (status: string, action: PilotAction, watched?: string): PilotDecision => {
      wallRead?.observe(watched, o.contacts, covered ?? [], predictedPeek);
      moving = !!(action.forward || action.backward || action.left || action.right);
      lastPosition = { ...o.position };
      return { goal, status, action: normalizePilotAction({ ...action, cancelSupply: action.cancelSupply || !!o.usingSupply && !safeToRecover }) };
    };
    if (!o.alive) { reset(); return result('Waiting to respawn', {}); }
    const danger = o.grenades?.find(g => Math.hypot(g.x - o.position.x, g.z - o.position.z) < g.radius + 2);
    if (danger) { prediction?.clear(); const dx = o.position.x - danger.x, dz = o.position.z - danger.z; const forward = -Math.sin(o.yaw) * dx - Math.cos(o.yaw) * dz, side = Math.cos(o.yaw) * dx - Math.sin(o.yaw) * dz;
      return result('Dodging a live grenade', { forward: forward >= 0, backward: forward < 0, right: side >= 0, left: side < 0, sprint: true, cancelSupply: true }); }
    let hitContact: PilotContact | undefined;
    if (hitFocus && hitFocus.bestError === undefined && o.time >= hitFocus.expiresAt) hitFocus = undefined;
    if (hitFocus && o.time >= hitFocus.readyAt) {
      const turn = wrapAngle(hitFocus.yaw - o.yaw);
      // A HUD arc identifies a direction. Only the normal visibility sensor can acquire a target.
      hitContact = o.contacts.find(c => Math.abs(wrapAngle(c.yawError - turn)) < .32);
      if (hitContact) hitFocus = undefined;
      else {
        const error = Math.abs(turn);
        // Allow a bounded turn to finish on slower frames. A blocked turn still times out.
        if (hitFocus.bestError === undefined || error < hitFocus.bestError - .02) {
          hitFocus.bestError = error;
          hitFocus.expiresAt = o.time + 4;
        }
        if (error > .075) hitFocus.holdUntil = undefined;
        else hitFocus.holdUntil ??= o.time + .45;
        if (o.time < hitFocus.expiresAt && o.time < (hitFocus.holdUntil ?? Infinity)) {
          prediction?.clear(); target = ''; stuck = 0; evadeUntil = 0;
          const limit = MAX_PILOT_MOUSE_DELTA * (.5 + tracking / 2);
          const lookX = Math.max(-limit, Math.min(limit, -turn * tracking / .0023));
          return result('Checking incoming fire', { lookX, cancelSupply: !!o.usingSupply, reload: !o.magazine && o.reserve > 0 && !o.reloading });
        }
        hitFocus = undefined;
      }
    }
    if (safeToRecover && o.usingSupply) return result('Recovering while the area is quiet', { crouch: true });
    if (safeToRecover && !o.reloading && o.health <= o.maxHealth * .85) {
      const missing = o.maxHealth - o.health;
      const supplies = [...(o.supplies ?? [])].filter(s => s.health > 0 && s.seconds > 0);
      // Cover the wound with the smallest suitable item, or use the largest
      // available. Prefer the quicker use when two supplies heal equally.
      const covering = supplies.filter(s => s.health >= missing);
      const supply = (covering.length ? covering : supplies).sort((a, b) => (covering.length ? a.health - b.health : b.health - a.health) || a.seconds - b.seconds)[0];
      if (supply) return result(supply.kind === 'food' ? 'Eating while the area is quiet' : 'Applying first aid while the area is quiet', { useSupply: supply.kind, crouch: true });
    }
    if (moving && lastPosition && Math.hypot(o.position.x - lastPosition.x, o.position.z - lastPosition.z) < .04) stuck += dt;
    else stuck = 0;
    if (stuck > .8) { planner.blocked?.(); evadeUntil = o.time + 1.2; stuck = 0; }
    if (o.reloading || o.usingSupply || o.magazine < 5) prediction?.clear();
    if (!o.magazine && o.reserve) return result('Reloading', { reload: !o.reloading });
    const backup = (o.availableWeapons ?? [0, 1]).find(index => index !== o.weapon);
    if (!o.magazine && !o.reserve && backup !== undefined) return result('Trying carried backup', { weapon: backup });
    const nearSupply = [...o.waypoints].filter(p => !['checkpoint', 'target'].includes(p.kind) && Math.hypot(p.x - o.position.x, p.z - o.position.z) <= 2.8)
      .sort((a, b) => Math.hypot(a.x - o.position.x, a.z - o.position.z) - Math.hypot(b.x - o.position.x, b.z - o.position.z))[0];
    const canUseSupply = nearSupply && !(nearSupply.kind === 'medical' && o.health >= o.maxHealth) && !(nearSupply.kind === 'ammo' && o.reserve >= 999);
    if (o.lootPrompt && canUseSupply && (!o.contacts.length || !o.magazine && !o.reserve)) return result('Taking nearby supplies', { interact: true });
    if (!o.magazine && !o.reserve) {
      const ammo = o.waypoints.filter(p => p.kind === 'ammo').sort((a, b) => Math.hypot(a.x - o.position.x, a.z - o.position.z) - Math.hypot(b.x - o.position.x, b.z - o.position.z))[0];
      if (ammo) { const turn = wrapAngle(Math.atan2(-(ammo.x - o.position.x), -(ammo.z - o.position.z)) - o.yaw);
        return result('Returning for ammunition', { lookX: -turn / .0023 * .65, lookY: o.pitch / .0023 * .5, forward: Math.abs(turn) < .5 }); }
    }
    const watched = !o.contacts.length && covered?.length && o.magazine > 0 && !o.reloading
      ? covered.reduce((a, b) => Math.hypot(a.yawError, a.pitchError) <= Math.hypot(b.yawError, b.pitchError) ? a : b)
      : undefined;
    if (watched) target = '';
    if (prediction && !o.contacts.length) {
      const hold = prediction.hold(o, goal, !watched);
      if (hold) {
        // An opening prediction is a new reason to scope after ordinary reacquisition.
        target = '';
        return result('Watching the last seen opening', hold);
      }
    }
    // Raising the scope can briefly cover the current target. Hold the view rather
    // than snapping to a peripheral contact; do not shoot or track through cover.
    if (!hitContact && target && o.aiming && !((aimbot || prediction) && o.contacts.length) && !o.contacts.some(c => c.id === target) && !o.reloading) {
      if (o.time - lastSeenAt < .6) return result('Checking sight picture', { aim: true });
      // If the sight still hides the target, reacquire at hip for a full burst.
      // Immediately raising it again would recreate the same visibility loop.
      adsBlockedUntil = o.time + 3; target = '';
      return result('Reacquiring without scope', {});
    }
    const contact = hitContact ?? o.contacts.find(c => c.id === target) ?? [...o.contacts].sort((a, b) => Math.hypot(a.yawError, a.pitchError) - Math.hypot(b.yawError, b.pitchError))[0];
    if (contact && o.magazine > 0 && !o.reloading) {
      if (prediction?.see(o, contact)) predictedPeek = contact.id;
      lastSeenAt = o.time;
      if (target !== contact.id) { target = contact.id; seenSince = o.time; }
      const sensitivity = o.aiming ? .0013 : .0023;
      // Hold over by the round's drop at this range. A raised aim puts the target
      // lower in view, so the error to null is the sighting error plus that angle,
      // and the firing gate has to test the compensated error rather than the raw
      // one: on a dropping round the two disagree by more than the gate's floor.
      const holdOver = dropCompensation(contact.distance, o.ballistics);
      const aimPitch = contact.pitchError + holdOver;
      const motion = sampleTarget(o, contact, previousAim);
      const lead = motion.rate * Math.min(.4, flightTime(contact.distance, o.ballistics));
      const aimYaw = contact.yawError + lead;
      const follow = motion.rate * PILOT_INTERVAL / 2;
      const lookX = finiteDelta(-((aimYaw + follow) * tracking + motion.rate * PILOT_INTERVAL * (1 - tracking)) / sensitivity);
      const lookY = finiteDelta(-aimPitch * tracking / sensitivity);
      const error = Math.hypot(aimYaw, aimPitch);
      // Mouse movement and fire take effect in the same engine update. Check where the bounded
      // correction will put the crosshair while tracking a moving target.
      let firingError = error;
      if (motion.rate !== 0) firingError = aimbot ? 0 : Math.hypot(aimYaw + follow + lookX * sensitivity, aimPitch + lookY * sensitivity);
      const acquire = Math.max(.004, Math.min(.025, contact.angularRadius * .65));
      const tolerance = motion.wasFiring ? Math.max(acquire, Math.min(.06, contact.angularRadius * 1.4)) : acquire;
      const fire = firingError < tolerance && (aimbot || o.time - seenSince >= reactionSeconds) && !o.usingSupply;
      aimSample = motion.sample;
      aimSample.firing = fire;
      const decision = result('Engaging visible target', {
        callout: 'contact', lookX, lookY,
        aim: o.time >= adsBlockedUntil && error < (o.aiming ? .15 : .035), fire,
      });
      if (aimbot) decision.snapAim = {yaw:aimYaw, pitch:aimPitch};
      return decision;
    }
    target = ''; // Never track an enemy once it leaves view.
    if (!watched && o.aiming && o.time - lastSeenAt < .45 && !o.reloading) return result('Checking sight picture', { aim: true });
    if (o.reloading) return result('Reloading', {});
    if (o.magazine < 5 && o.reserve) return result('Reloading before moving', { reload: true });
    if (o.time < evadeUntil) return result('Finding a way around cover', { callout: 'stuck', backward: true, right: true, lookX: 50 });
    const preferred = planner.preferredWaypoint?.(), sector = planner.preferredSector?.();
    const priority = (p: PilotWaypoint) => {
      if (p.id === preferred) return -1;
      if ((sector || goal === 'resupply') && p.kind === 'medical' && o.health < o.maxHealth * .65) return 0;
      if ((sector || goal === 'resupply') && p.kind === 'ammo' && o.reserve < 20) return 0;
      if (!sector && goal === 'travel' && p.kind === 'checkpoint') return 0;
      return 1;
    };
    const waypoint = [...o.waypoints].filter(p => !(p.kind === 'medical' && o.health >= o.maxHealth) && !(p.kind === 'ammo' && o.reserve >= 999))
      .sort((a, b) => priority(a) - priority(b) || Math.hypot(a.x - o.position.x, a.z - o.position.z) - Math.hypot(b.x - o.position.x, b.z - o.position.z))[0];
    const urgentSupply = sector && waypoint && (waypoint.kind === 'medical' && o.health < o.maxHealth * .65 || waypoint.kind === 'ammo' && o.reserve < 20);
    const destination = sector && !urgentSupply ? sector : waypoint;
    const checkpoint = destination === waypoint && waypoint?.kind === 'checkpoint';
    if (checkpoint && o.travelPrompt) return result('Crossing checkpoint', { travel: true });
    const routeStatus = destination && destination === sector ? 'Heading to '+sector.name : checkpoint ? 'Following planned route' : 'Searching for supplies and targets';
    if (watched) {
      const sensitivity = o.aiming ? .0013 : .0023;
      const lookX = finiteDelta(-watched.yawError * tracking / sensitivity);
      const facing = o.yaw - lookX * sensitivity;
      // Walk the route in camera-relative keys even while looking across or away from it.
      // Without a destination, side-step to change the sightline on the cover.
      const heading = destination ? Math.atan2(o.position.x - destination.x, o.position.z - destination.z) - facing : -Math.PI / 2;
      const forward = Math.cos(heading), right = -Math.sin(heading);
      const threshold = Math.sin(Math.PI / 8); // nearest of eight walking directions
      return result(destination ? routeStatus : 'Looking for a clear view', {
        forward: forward > threshold, backward: forward < -threshold, right: right > threshold, left: right < -threshold,
        lookX, lookY: -watched.pitchError * tracking / sensitivity,
      }, watched.id);
    }
    if (destination) {
      const dx = destination.x - o.position.x, dz = destination.z - o.position.z;
      const turn = wrapAngle(Math.atan2(-dx, -dz) - o.yaw);
      return result(routeStatus, {
        callout: 'moving', lookX: -turn / .0023 * .65, lookY: o.pitch / .0023 * .5,
        forward: Math.abs(turn) < .5, sprint: goal === 'travel' && Math.abs(turn) < .15,
      });
    }
    return result('Scanning and patrolling', { forward: true, lookX: 15, lookY: o.pitch / .0023 * .5 });
  } };
}
