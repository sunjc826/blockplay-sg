import { describe, expect, it } from 'vitest';
import { createVerticalMovement } from './vertical-movement';
import { INFANTRY_GRAVITY, INFANTRY_JUMP_SPEED, INFANTRY_SPEED } from './fps-movement';
import { advanceBelly, createDive, diving, landDive, meetRise, startDive } from './fps-dive';
import { advanceSlide, createSlide, startSlide } from './fps-slide';
import { GRADE_MAX, groundGrade, type GroundSupport } from './ground-grade';
import type { Obstacle } from './region-collision';

type Mover = ReturnType<typeof createVerticalMovement>;
const terrain = (groundHeight: (x: number, z: number) => number, obstacles: Obstacle[] = []) =>
  createVerticalMovement({ bounds: { minX: -80, maxX: 80, minZ: -80, maxZ: 80, groundHeight }, obstacles, surfaces: [], traversalObstacles: [] });
const slope = (grade: number) => terrain(x => x * grade);
const feel = (mover: Mover): GroundSupport => (x, z, maxY) => mover.supportHeight(x, z, maxY, .38, .6);

/** The engine's own order of work for each move, along +x. */
function slideOver(mover: Mover, fps = 60, sprint: number = INFANTRY_SPEED.sprint, floor: number = INFANTRY_SPEED.crouch) {
  const state = createSlide(), support = feel(mover); startSlide(state, sprint, 0, sprint, floor);
  let at = { x: 0, y: mover.supportHeight(0, 0, .3)!, z: 0, velocityY: 0 }, frames = 0, grounded = true;
  while (state.active && frames++ < 2000) {
    const step = advanceSlide(state, 0, 0, grounded, 1 / fps, grounded ? groundGrade(support, at.x, at.y, at.z, state.x, state.z) : 0);
    const next = mover.move(at, step.x, step.z, 1 / fps, .38, 1, [], INFANTRY_GRAVITY); at = next; grounded = next.grounded;
  }
  return { distance: at.x, seconds: frames / fps, speed: state.speed };
}
function diveOver(mover: Mover, fps = 60) {
  const state = createDive(), support = feel(mover), start = mover.supportHeight(0, 0, .3)!;
  const thrown = startDive(state, INFANTRY_SPEED.sprint, 0, groundGrade(support, 0, start, 0, 1, 0));
  let at = { x: 0, y: start, z: 0, velocityY: thrown.lift }, speed = thrown.x, frames = 0, flight = 0, impact = 0, touchdown = 0, grounded = false;
  while (diving(state) && frames++ < 2000) {
    if (grounded && state.flying) { landDive(state, speed, 0); flight = at.x; touchdown = speed; if (!state.belly) break; }
    const step = state.belly ? advanceBelly(state, 1 / fps, groundGrade(support, at.x, at.y, at.z, 1, 0)).x : speed / fps;
    const rise = state.flying ? meetRise(support, at.x, at.y, 0, step, 0, at.velocityY, 1 / fps) : null;
    if (rise) at = { ...at, y: rise.feet, velocityY: rise.impact === undefined ? at.velocityY : 0 };
    const next = mover.move(at, step, 0, 1 / fps, .38, .6, [], INFANTRY_GRAVITY);
    if (state.flying) { impact = Math.max(impact, next.impactSpeed, rise?.impact ?? 0); if (Math.abs(next.x - at.x - step) > .001) speed = (next.x - at.x) * fps; }
    at = next; grounded = next.grounded;
  }
  return { distance: at.x, flight, touchdown, impact, lift: thrown.lift };
}
const GRADES = [-.5, -.3, -.2, -.1, 0, .1, .2, .3, .5];

describe('the slope under a slide or a dive', () => {
  it('reads the slope along the way it is going, and nothing across it', () => {
    const support = feel(slope(.2));
    expect(groundGrade(support, 0, 0, 0, 1, 0)).toBeCloseTo(.2);
    expect(groundGrade(support, 0, 0, 0, -1, 0)).toBeCloseTo(-.2);
    expect(groundGrade(support, 0, 0, 0, 0, 1)).toBe(0);
    expect(groundGrade(feel(slope(.65)), 0, 0, 0, -1, 0)).toBe(-GRADE_MAX);
  });
  it('takes a kerb, a crest and a drop for level ground', () => {
    const kerb = terrain(() => 0, [{ minX: 1, maxX: 40, minZ: -5, maxZ: 5, minY: 0, maxY: .15, supportsTop: true }]);
    for (let x = -1; x < 3; x += .05) for (const dir of [-1, 1]) expect(groundGrade(feel(kerb), x, kerb.supportHeight(x, 0, .3)!, 0, dir, 0)).toBe(0);
    expect(groundGrade(feel(terrain(x => -Math.abs(x) * .3)), 0, 0, 0, 1, 0)).toBe(0);
    expect(groundGrade(feel(terrain(x => x > .2 ? -3 : 0)), 0, 0, 0, 1, 0)).toBe(0);
  });
  it('carries both further the steeper it goes down, and less far the steeper it goes up', () => {
    for (const over of [slideOver, diveOver]) {
      const far = GRADES.map(grade => over(slope(grade)).distance);
      for (let i = 1; i < far.length; i++) expect(far[i], `${over.name} at ${GRADES[i]}`).toBeLessThan(far[i - 1] - .15);
      const level = far[GRADES.indexOf(0)];
      expect(far[GRADES.indexOf(-.2)]).toBeGreaterThan(level * 1.2); expect(far[GRADES.indexOf(.2)]).toBeLessThan(level * .85);
      expect(far[0]).toBeLessThan(level * 2.6); expect(far.at(-1)).toBeGreaterThan(2.5);
    }
  });
  it('slides a little further than it dives on level ground', () => {
    const slid = slideOver(slope(0)).distance, dived = diveOver(slope(0)).distance;
    expect(slid).toBeGreaterThan(dived); expect(slid).toBeLessThan(dived * 1.15);
  });
  it('covers the same ground at any frame rate', () => {
    for (const over of [slideOver, diveOver]) for (const grade of GRADES) {
      const [slow, fast] = [30, 144].map(fps => over(slope(grade), fps).distance);
      expect(Math.abs(slow - fast), `${over.name} at ${grade}`).toBeLessThan(.75);
    }
  });
  it('never leaves a slide going faster than it began, nor slower than a crouch walk by more than a frame', () => {
    for (const grade of GRADES) { const { speed } = slideOver(slope(grade)); expect(speed).toBeLessThan(INFANTRY_SPEED.sprint); expect(speed).toBeGreaterThan(INFANTRY_SPEED.crouch - .3); }
  });
  it('a dive up a slope keeps its speed to the touchdown, lands with a thump and leaps no higher than a jump', () => {
    for (const grade of [.05, .1, .15, .2, .25, .3, .35, .4, .5, .65]) {
      const { touchdown, impact, flight, lift } = diveOver(slope(grade));
      expect(touchdown, `at ${grade}`).toBeGreaterThan(INFANTRY_SPEED.sprint * .8);
      expect(impact).toBeGreaterThan(1.5); expect(flight).toBeGreaterThan(1); expect(lift).toBeLessThanOrEqual(INFANTRY_JUMP_SPEED);
    }
  });
  it('a wall is still a wall to a dive', () => {
    const wall = terrain(() => 0, [{ minX: 3, maxX: 4, minZ: -5, maxZ: 5, minY: 0, maxY: 3 }]);
    expect(diveOver(wall).distance).toBeLessThan(2.63);
    expect(meetRise(feel(wall), 2.6, .3, 0, .18, 0, -1, 1 / 60)).toBeNull();
    expect(meetRise(feel(slope(1.2)), 0, .01, 0, .18, 0, 1, 1 / 60)).toBeNull();
  });
});
