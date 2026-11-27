import { observedSpot } from './pilot-target-motion';
import type { PilotAction, PilotContact, PilotGoal, PilotObservation, PilotSkill } from './fps-pilot';

export const AIM_MODES = ['Reactive', 'Predictive', 'Lucky reads'] as const;
export type AimMode = typeof AIM_MODES[number];
export const DEFAULT_AIM_MODE: AimMode = 'Predictive';
export function readAimMode(value: unknown): AimMode {
  return AIM_MODES.find(mode => mode === value) ?? DEFAULT_AIM_MODE;
}

type Opening = { x: number; z: number; heightFromEye: number };
export type HoldHint = (opening: Readonly<Opening>) => boolean;

interface Sighting {
  anchor: Opening;
  lastSpot: Opening;
  observer: PilotObservation['position'];
  lastSeen: number;
  appearances: number;
  previousGap: number;
  consistent: boolean;
}

const memorySeconds = 5;
const openingRadius = 3;

/** Remember one observed opening. A hint can extend a chosen hold once per disappearance. */
export function openingMemory(skill: PilotSkill, hint?: HoldHint, random = Math.random) {
  let sighting: Sighting | undefined;
  let missing = false, hintPending = false, holdUntil = 0;

  function clear() {
    sighting = undefined;
    missing = hintPending = false;
    holdUntil = 0;
  }

  function see(o: PilotObservation, contact: PilotContact) {
    const spot = observedSpot(o, contact);
    const gap = sighting ? o.time - sighting.lastSeen : Infinity;
    const anchor = sighting?.anchor;
    const sameOpening = anchor && Math.hypot(spot.x - anchor.x, spot.z - anchor.z, spot.heightFromEye - anchor.heightFromEye) <= openingRadius;
    const anticipated = !!sameOpening && missing && o.time < holdUntil;
    if (!sighting || !sameOpening || gap > memorySeconds || gap < 0) {
      sighting = {anchor: spot, lastSpot: spot, observer: {...o.position}, lastSeen: o.time, appearances: 1, previousGap: 0, consistent: false};
    } else {
      // Consecutive visible frames are one appearance. Ignore brief sensor flicker.
      if (missing && gap >= .25) {
        sighting.appearances++;
        sighting.consistent = sighting.previousGap === 0 || Math.abs(gap - sighting.previousGap) <= .6;
        sighting.previousGap = gap;
      }
      sighting.lastSpot = spot;
      sighting.observer = {...o.position};
      sighting.lastSeen = o.time;
    }
    missing = hintPending = false;
    return anticipated;
  }

  function hold(o: PilotObservation, goal: PilotGoal, useHint = true): PilotAction | undefined {
    if (!sighting) return;
    const age = o.time - sighting.lastSeen;
    const movedAway = Math.hypot(o.position.x - sighting.observer.x, o.position.z - sighting.observer.z) > openingRadius;
    if (age > memorySeconds || age < 0 || movedAway || o.reloading || o.usingSupply || o.magazine < 5 ||
        o.health < o.maxHealth * .65 || goal === 'resupply' || goal === 'travel') {
      clear();
      return;
    }
    if (!missing) {
      missing = true;
      holdUntil = 0;
      const repeat = sighting.appearances >= 2;
      const commit = skill === 'Rookie' ? repeat || random() < .35 : repeat && (skill !== 'Expert' || sighting.consistent);
      if (commit && age < .65) {
        const duration = skill === 'Rookie' ? 1.7 : skill === 'Practiced' ? 1.25 : Math.min(1.4, sighting.previousGap + .4);
        holdUntil = sighting.lastSeen + duration;
        hintPending = !!hint && random() < .3;
      }
    }
    // Let an existing hold age behind a wall read. Only visible sightings teach the opening.
    if (!useHint) { hintPending = false; return; }
    // Check only as this hold runs out. An abandoned guess never consults the game.
    if (hintPending && o.time >= holdUntil - .15) {
      hintPending = false;
      if (o.time < holdUntil + .65 && hint?.(sighting.lastSpot)) holdUntil += .65;
    }
    if (o.time >= holdUntil) return;
    const spot = sighting.lastSpot;
    const dx = spot.x - o.position.x, dz = spot.z - o.position.z;
    const yawError = Math.atan2(-dx, -dz) - o.yaw;
    const pitchError = Math.atan2(spot.heightFromEye, Math.hypot(dx, dz)) - o.pitch;
    const sensitivity = o.aiming ? .0013 : .0023;
    return {
      aim: true,
      lookX: -Math.atan2(Math.sin(yawError), Math.cos(yawError)) * .7 / sensitivity,
      lookY: -pitchError * .7 / sensitivity,
    };
  }

  return {see, hold, clear};
}
