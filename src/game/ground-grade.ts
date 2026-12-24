/**
 * How the ground slopes along a line of travel, for a body sliding on it: the
 * combat slide (fps-slide) and the dive (fps-dive) run further down a slope
 * and stop sooner going up one.
 */
/** Where the feet would stand at x, z, no higher than `maxY`; null where there is no room or no floor. */
export type GroundSupport = (x: number, z: number, maxY: number) => number | null;

/** Metres each way the ground is felt. */
const GRADE_REACH = .5;
/** The steepest rise the feet follow over that reach; the same as one step up. */
const GRADE_STEP = .35;
/** Steeper than this, a stair, pulls no harder. */
export const GRADE_MAX = .5;
/** M/s² along a slope of 1:1. Gentler than the fall of a jump: cloth on concrete holds some of it back. */
export const GRADE_PULL = 10;

/**
 * Rise over run in the direction of travel (a unit vector): positive uphill.
 * Both the ground behind and the ground ahead have to slope the same way, and
 * the gentler of the two counts, so a kerb, a step or the lip of a drop is level.
 */
export function groundGrade(support: GroundSupport, x: number, y: number, z: number, dirX: number, dirZ: number) {
  const ahead = support(x + dirX * GRADE_REACH, z + dirZ * GRADE_REACH, y + GRADE_STEP);
  if (ahead === null || Math.abs(ahead - y) < 1e-4) return 0;
  const behind = support(x - dirX * GRADE_REACH, z - dirZ * GRADE_REACH, y + GRADE_STEP);
  if (behind === null) return 0;
  const on = (ahead - y) / GRADE_REACH, back = (y - behind) / GRADE_REACH;
  if (on * back <= 0) return 0;
  return Math.sign(on) * Math.min(Math.abs(on), Math.abs(back), GRADE_MAX);
}
/** How fast a slide's time runs: slower downhill, so it lasts longer, and quicker uphill. */
export const gradeClock = (grade: number) => 1 + grade;
/** Speed and distance after `dt` of friction towards `rest`, with the slope pulling. Integrated exactly, so distance does not depend on frame rate. */
export function glide(speed: number, rest: number, friction: number, grade: number, dt: number) {
  const settle = rest - GRADE_PULL * grade / friction, decay = Math.exp(-friction * dt);
  return { speed: settle + (speed - settle) * decay, distance: settle * dt + (speed - settle) * (1 - decay) / friction };
}
