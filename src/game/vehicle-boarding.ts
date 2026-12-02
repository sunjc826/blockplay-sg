import * as THREE from 'three';
import { isDragonBoat } from './marina-water';
import type { SfxGroup } from './sfx-bank';
import type { VehicleKind } from './vehicle-rules';

/** Past this the change of view is a teleport (respawn, travel), not someone climbing in. */
export const BOARDING_GLIDE_REACH = 20;

/** Seconds the view takes to travel `distance` metres between the eye and the seat or chase camera. */
export const boardingGlideSeconds = (distance: number) => THREE.MathUtils.clamp(.26 + distance * .02, .26, .48);

/**
 * Eases the view from where it was to wherever the camera is placed now, so
 * boarding and leaving a vehicle is a short move instead of a cut. The target
 * is read fresh each frame: a hull that pulls away mid-glide is still caught.
 * Input is never held; this only moves the picture.
 */
export function createBoardingGlide() {
  const fromPosition = new THREE.Vector3(), fromQuaternion = new THREE.Quaternion();
  let elapsed = 0, duration = 0;
  return {
    get active() { return elapsed < duration; },
    /** 0 at the old view, 1 once the camera is left alone again. */
    get progress() { return duration ? Math.min(1, elapsed / duration) : 1; },
    /** Start from `from` towards the camera's present placement. False when the jump is too far to be a boarding. */
    begin(from: { position: THREE.Vector3; quaternion: THREE.Quaternion }, to: THREE.Vector3) {
      const distance = from.position.distanceTo(to);
      if (distance > BOARDING_GLIDE_REACH) { duration = 0; return false; }
      fromPosition.copy(from.position); fromQuaternion.copy(from.quaternion); elapsed = 0; duration = boardingGlideSeconds(distance);
      return true;
    },
    cancel() { duration = 0; },
    /** Call after the camera has been placed for this frame. A zero `dt` re-applies the same blend. */
    apply(camera: THREE.Camera, dt: number) {
      if (elapsed >= duration) return;
      elapsed += Math.max(0, dt);
      if (elapsed >= duration) return;
      const t = elapsed / duration, eased = t * t * (3 - 2 * t);
      camera.position.lerpVectors(fromPosition, camera.position, eased);
      camera.quaternion.copy(fromQuaternion.clone().slerp(camera.quaternion, eased));
      camera.updateMatrixWorld(true);
    },
  };
}

export type BoardingCue = { at: number; group: SfxGroup; level: number; pan: number; rate?: number };

/**
 * What the rider hears getting in or out, in seconds from the key press.
 * In: a foot on the vehicle, then the door (or the paddle) as they settle.
 * Out: the door first, then a foot on the ground. A dragon boat has no door.
 * Steps sit near the level of the rider's own landing footsteps.
 */
export function boardingCues(kind: VehicleKind, entered: boolean): BoardingCue[] {
  if (isDragonBoat(kind)) return entered
    ? [{ at: .001, group: 'combat-step-wood', level: .4, pan: -.15 }, { at: .26, group: 'world-paddle', level: .35, pan: .25, rate: 1.15 }]
    : [{ at: .001, group: 'combat-step-wood', level: .4, pan: .15 }];
  // The same door take, slower and heavier for the helicopter's sliding cabin door.
  const door = { group: 'world-vehicle-door' as SfxGroup, level: 1, pan: 0, ...(kind === 'helicopter' ? { rate: .82 } : {}) };
  const step = { group: 'combat-step-metal' as SfxGroup, level: kind === 'helicopter' ? .4 : .3, pan: -.2 };
  return entered ? [{ at: .001, ...step }, { at: .22, ...door }] : [{ at: .001, ...door }, { at: .24, group: 'walk', level: .35, pan: .2 }];
}
/** The cues crossed in this step, in order. */
export const boardingCuesBetween = (cues: readonly BoardingCue[], from: number, to: number) => cues.filter(cue => from < cue.at && cue.at <= to);
