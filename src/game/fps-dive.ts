/**
 * The dive: prone out of a real sprint throws the body forward through the air,
 * flat and with no steering, and it lands on its chest and carries on along
 * the ground on its belly until friction stops it. The engine owns when one
 * may start (the same real run a slide needs) and the prone stance it ends in.
 */
/** M/s up on take-off: lower than a jump (6.2), so it is a long flat leap and not a hop. */
export const DIVE_LIFT = 4.8;
/** The leap is this much faster than the run it came from. */
export const DIVE_BOOST = 1.2;
/** Share of the flight's ground speed the chest keeps on touchdown. */
export const BELLY_KEEP = .8;
/** Per second, towards a stop: from a 9 m/s dive about 2.5 m on the ground. */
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

/** Take-off. Returns the body's new horizontal velocity; the caller sets `DIVE_LIFT` going up. */
export function startDive(state: DiveState, velocityX: number, velocityZ: number) {
  Object.assign(state, { flying: true, belly: false, elapsed: 0, thump: Infinity });
  return { x: velocityX * DIVE_BOOST, z: velocityZ * DIVE_BOOST };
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
/** This frame's travel on the belly. The exponential is integrated exactly, so distance does not depend on frame rate. */
export function advanceBelly(state: DiveState, dt: number) {
  if (!state.belly || !(dt > 0)) return { x: 0, z: 0 };
  const decay = Math.exp(-BELLY_FRICTION * dt), distance = state.speed * (1 - decay) / BELLY_FRICTION;
  state.speed *= decay; state.elapsed += dt;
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
