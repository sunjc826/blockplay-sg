import { describe, expect, it } from 'vitest';
import { BELLY_KEEP, BELLY_STOP, DIVE_BOOST, DIVE_LIFT, advanceBelly, createDive, diveView, diving, endDive, landDive, looksLikeDive, resolveBellyContact, startDive, tickDive } from './fps-dive';
import { INFANTRY_GRAVITY, INFANTRY_JUMP_SPEED, INFANTRY_SPEED } from './fps-movement';

const flightSeconds = DIVE_LIFT / INFANTRY_GRAVITY.rise + Math.sqrt(2 * (DIVE_LIFT ** 2 / (2 * INFANTRY_GRAVITY.rise)) / INFANTRY_GRAVITY.fall);
const belly = (fps: number, speed = 9) => {
  const state = createDive(); startDive(state, speed, 0); landDive(state, speed * DIVE_BOOST, 0);
  let x = 0, frames = 0;
  while (state.belly && frames < 1000) { x += advanceBelly(state, 1 / fps).x; frames++; }
  return { state, x, frames };
};
describe('dive', () => {
  it('leaps faster than the run, lower than a jump but a long way', () => {
    const state = createDive(), thrown = startDive(state, 0, -INFANTRY_SPEED.sprint);
    expect(diving(state)).toBe(true);
    expect(thrown.z).toBeCloseTo(-INFANTRY_SPEED.sprint * DIVE_BOOST);
    expect(DIVE_LIFT).toBeLessThan(INFANTRY_JUMP_SPEED);
    expect(INFANTRY_SPEED.sprint * DIVE_BOOST * flightSeconds).toBeGreaterThan(4);
  });
  it('lands on the belly and slides on, slowing to a stop, the same at any frame rate', () => {
    const at60 = belly(60), at20 = belly(20);
    expect(at60.x).toBeGreaterThan(2); expect(at60.x).toBeLessThan(4);
    expect(Math.abs(at60.x - at20.x)).toBeLessThan(.25);
    expect(at60.state.speed).toBeLessThan(BELLY_STOP + .1);
    expect(diving(at60.state)).toBe(false);
  });
  it('keeps only part of the flight on touchdown, along the way it was going', () => {
    const state = createDive(); startDive(state, 6, 0); landDive(state, 3, 4);
    expect(state.belly).toBe(true); expect(state.speed).toBeCloseTo(5 * BELLY_KEEP);
    expect(state.x).toBeCloseTo(.6); expect(state.z).toBeCloseTo(.8);
  });
  it('has no slide left from a dive that has lost its speed in the air', () => {
    const state = createDive(); startDive(state, 6, 0); landDive(state, .5, 0);
    expect(state.belly).toBe(false); expect(state.thump).toBe(0);
  });
  it('follows a wall it slides along and stops at one it hits square', () => {
    const along = createDive(); startDive(along, 8, 0); landDive(along, 8, 0);
    resolveBellyContact(along, .1, 0, .07, .03);
    expect(along.belly).toBe(true); expect(along.z).toBeGreaterThan(0);
    const square = createDive(); startDive(square, 8, 0); landDive(square, 8, 0);
    resolveBellyContact(square, .1, 0, .01, 0);
    expect(square.belly).toBe(false); expect(square.speed).toBe(0);
  });
  it('dips the view in the flight, knocks it on landing and lets it settle', () => {
    const state = createDive(); startDive(state, 8, 0);
    expect(diveView(state, 1).pitch).toBeLessThan(-.1);
    expect(diveView(state, 1).fov).toBeGreaterThan(10);
    landDive(state, 8, 0);
    tickDive(state, .07); const knock = diveView(state, 0);
    expect(knock.pitch).toBeLessThan(-.08); expect(knock.eyeDrop).toBeGreaterThan(.1);
    tickDive(state, .6); endDive(state);
    for (const value of Object.values(diveView(state, 0))) expect(Math.abs(value)).toBe(0);
  });
  it('reads a remote figure as diving only when prone and too fast to crawl', () => {
    expect(looksLikeDive(true, INFANTRY_SPEED.prone * 1.5)).toBe(false);
    expect(looksLikeDive(true, 6)).toBe(true);
    expect(looksLikeDive(false, 6)).toBe(false);
  });
});
