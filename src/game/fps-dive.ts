import { INFANTRY_GRAVITY, INFANTRY_JUMP_SPEED } from './fps-movement';
import { glide, gradeClock, type GroundSupport } from './ground-grade';
/**
 * The dive: prone out of a real sprint throws the body forward through the air,
 * flat and with no steering, and it lands on its chest and carries on along
 * the ground on its belly until friction stops it. The engine owns when one
 * may start (the same real run a slide needs) and the prone stance it ends in.
 * Down a slope the ground falls away under the flight and the belly runs on;
 * up one the leap is steeper and shorter and the belly soon stops.
 */
/** M/s up on take-off: lower than a jump (6.2), so it is a long flat leap and not a hop. */
export const DIVE_LIFT = 4.8;
/** The leap is this much faster than the run it came from. */
export const DIVE_BOOST = 1.2;
/** Up a slope, the share of the climb the legs add to the lift, never past a jump's, and the share of the speed the climb takes. */
const DIVE_CLIMB = .4, DIVE_CLIMB_COST = .5;
/** Share of the flight's ground speed the chest keeps on touchdown. */
export const BELLY_KEEP = .8;
/** Per second, towards a stop: from a 9 m/s dive about 3 m on level ground. */
export const BELLY_FRICTION = 2.6;
/** The slide is over below this; the crawl takes over. */
export const BELLY_STOP = 1.2;
export const BELLY_SECONDS = 1;
/** Below this share of the wanted travel the slide has run into something rather than along it. */
const BELLY_STOPPED_SHARE = .35;
/** Seconds the chest's impact takes to reach the eye and settle again. */
const THUMP_PEAK = .07, THUMP_SECONDS = .5;

export interface DiveState {
  /** In the air after take-off. */
  flying: boolean;
  /** On the ground after touchdown, still carried by the dive. */
  belly: boolean;
  x: number; z: number; speed: number; start: number; elapsed: number;
  /** Seconds since touchdown; Infinity before the first. */
  thump: number;
}
export const createDive = (): DiveState => ({ flying: false, belly: false, x: 0, z: 0, speed: 0, start: 0, elapsed: 0, thump: Infinity });
export const diving = (state: DiveState) => state.flying || state.belly;

/** Take-off from ground that rises `grade` along the run (see ground-grade). Returns the body's new velocity, `lift` going up. */
export function startDive(state: DiveState, velocityX: number, velocityZ: number, grade = 0) {
  Object.assign(state, { flying: true, belly: false, elapsed: 0, thump: Infinity });
  const climb = Math.max(0, grade), boost = DIVE_BOOST * (1 - DIVE_CLIMB_COST * climb);
  const lift = Math.min(INFANTRY_JUMP_SPEED, DIVE_LIFT + DIVE_CLIMB * climb * boost * Math.hypot(velocityX, velocityZ));
  return { x: velocityX * boost, z: velocityZ * boost, lift };
}
/** Steepest rise over run a flight skims or lands on; anything steeper is a wall to it. */
const RISE_MAX = .8;
/** The movement's own tolerance for standing on something. */
const LAND_SNAP = .025;
/** How far above the slope the chest may still be as it touches down. */
const RISE_GAP = .2;
/**
 * Flying at a slope that rises to meet the body. The movement treats ground
 * above the feet as a wall to anyone in the air, which would stop a dive dead
 * against a hill, so this frame's step is looked at first. `null`: nothing in
 * the way. Otherwise the height to put the feet at before the step, and, when
 * this is the touchdown, `impact`: how fast the two came together.
 */
export function meetRise(support: GroundSupport, x: number, y: number, z: number, stepX: number, stepZ: number, velocityY: number, dt: number): { feet: number; impact?: number } | null {
  const travel = Math.hypot(stepX, stepZ);
  if (!(travel > 1e-5) || !(dt > 0)) return null;
  // A falling body is taken for landed this close to the ground.
  const end = y + (velocityY - INFANTRY_GRAVITY.fall * dt) * dt - (velocityY > 0 ? 0 : LAND_SNAP);
  const here = support(x, z, y + 1e-3), ahead = support(x + stepX, z + stepZ, y + travel * RISE_MAX);
  if (here === null || ahead === null || ahead <= Math.min(y, end)) return null;
  const rise = ahead - here;
  if (rise <= 1e-5 || rise > travel * RISE_MAX || y - here > RISE_GAP) return null;
  // Past the top of its arc it is coming down on the slope, not over it.
  return ahead < end && velocityY > INFANTRY_GRAVITY.fall * dt ? { feet: ahead } : { feet: here, impact: rise / dt - velocityY };
}
/** Touchdown with the body's horizontal velocity as it hit. */
export function landDive(state: DiveState, velocityX: number, velocityZ: number) {
  if (!state.flying) return;
  const hit = Math.hypot(velocityX, velocityZ), speed = hit * BELLY_KEEP;
  state.flying = false; state.thump = 0; state.elapsed = 0;
  state.belly = speed > BELLY_STOP;
  if (state.belly) Object.assign(state, { x: velocityX / hit, z: velocityZ / hit, speed, start: speed });
}
export function endDive(state: DiveState) { state.flying = state.belly = false; }
export function tickDive(state: DiveState, dt: number) { state.thump += dt; }
/** This frame's travel on the belly, over ground that rises `grade` along it. */
export function advanceBelly(state: DiveState, dt: number, grade = 0) {
  if (!state.belly || !(dt > 0)) return { x: 0, z: 0 };
  const run = glide(state.speed, 0, BELLY_FRICTION, grade, dt), distance = Math.max(0, run.distance);
  state.speed = Math.max(0, run.speed); state.elapsed += dt * gradeClock(grade);
  if (state.speed < BELLY_STOP || state.elapsed >= BELLY_SECONDS) state.belly = false;
  return { x: state.x * distance, z: state.z * distance };
}
/** Along a wall the slide follows it, losing what the wall took; square into one it stops. */
export function resolveBellyContact(state: DiveState, wantedX: number, wantedZ: number, movedX: number, movedZ: number) {
  const wanted = Math.hypot(wantedX, wantedZ), moved = Math.hypot(movedX, movedZ);
  if (wanted < 1e-6 || moved >= wanted - .001) return;
  if (moved < wanted * BELLY_STOPPED_SHARE) { state.belly = false; state.speed = 0; return; }
  state.x = movedX / moved; state.z = movedZ / moved; state.speed *= moved / wanted;
}
/**
 * What the dive does to the eye and the gun, before reduced motion and aim.
 * `flight` is the caller's eased weight of being in the air (0 to 1).
 * Nose down towards the landing in the flight, the gun thrown out in front;
 * the chest's impact knocks the view down and back up; the belly slide keeps
 * a wide view while it is fast.
 */
export function diveView(state: DiveState, flight: number) {
  const t = state.thump / THUMP_PEAK;
  const thump = state.thump < THUMP_SECONDS ? t * Math.exp(1 - t) * (1 - state.thump / THUMP_SECONDS) : 0;
  const belly = state.belly && state.start > 0 ? state.speed / state.start : 0;
  return {
    pitch: -.11 * flight - .1 * thump,
    roll: .035 * flight + .03 * thump + .02 * belly,
    eyeDrop: .12 * thump,
    fov: 11 * flight + 7 * belly,
    gunDrop: .05 * flight + .09 * thump,
    gunPush: .09 * flight,
    tuck: .18 * flight + .25 * thump,
  };
}
/** Only a dive moves a prone figure this fast, so a remote body can be read without another field on the wire. */
export const DIVE_READ_SPEED = 2.5;
export const looksLikeDive = (prone: boolean, speed: number) => prone && speed > DIVE_READ_SPEED;
