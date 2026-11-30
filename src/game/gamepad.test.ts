import { describe, expect, it } from 'vitest';
import { createTapHold, NEUTRAL_PAD, nextWeapon, PAD, PAD_DEAD_ZONE, padBusy, padSprint, padStick, readPad, TRIGGER_PULL, TRIGGER_RELEASE } from './gamepad';
import { resolveMovement, stickKeys } from './touch-controls';

const raw = (axes: number[], buttons: Record<number, number> = {}) => ({
  axes, buttons: Array.from({ length: 17 }, (_, index) => ({ pressed: (buttons[index] ?? 0) > 0, value: buttons[index] ?? 0 })),
});

describe('padStick', () => {
  it('reads a resting stick as centred and flips the browser axis so forward is positive', () => {
    expect(padStick(PAD_DEAD_ZONE * .7, -PAD_DEAD_ZONE * .6).magnitude).toBe(0);
    const forward = padStick(0, -1);
    expect(forward.y).toBeCloseTo(1); expect(forward.x).toBeCloseTo(0); expect(forward.magnitude).toBe(1);
  });
  it('creeps just past the dead zone and never exceeds one on a diagonal', () => {
    expect(padStick(PAD_DEAD_ZONE + .01, 0).magnitude).toBeLessThan(.02);
    const corner = padStick(1, 1);
    expect(corner.magnitude).toBe(1); expect(Math.hypot(corner.x, corner.y)).toBeCloseTo(1);
  });
  it('survives a pad that reports nonsense', () => { expect(padStick(NaN, Infinity).magnitude).toBe(0); });
});

describe('readPad', () => {
  it('maps the standard layout and holds a trigger between its pull and release points', () => {
    const pulled = readPad(raw([0, 0, .8, 0], { [PAD.rt]: TRIGGER_PULL + .05, [PAD.a]: 1 }));
    expect(pulled.held[PAD.rt]).toBe(true); expect(pulled.held[PAD.a]).toBe(true); expect(pulled.look.x).toBeGreaterThan(.7);
    const between = raw([0, 0, 0, 0], { [PAD.rt]: (TRIGGER_PULL + TRIGGER_RELEASE) / 2 });
    expect(readPad(between, pulled).held[PAD.rt]).toBe(true);
    expect(readPad(between).held[PAD.rt]).toBe(false);
  });
  it('treats a digital-only trigger as fully pulled', () => {
    expect(readPad({ axes: [], buttons: Array.from({ length: 8 }, (_, i) => ({ pressed: i === PAD.lt, value: 0 })) }).held[PAD.lt]).toBe(true);
  });
  it('knows an untouched pad from one in use', () => {
    expect(padBusy(NEUTRAL_PAD)).toBe(false);
    expect(padBusy(readPad(raw([0, .5, 0, 0])))).toBe(true);
  });
});

describe('sprint', () => {
  it('toggles on a stick click and drops when the stick comes back', () => {
    expect(padSprint(false, true, 1)).toBe(true);
    expect(padSprint(true, false, .8)).toBe(true);
    expect(padSprint(true, true, 1)).toBe(false);
    expect(padSprint(true, false, .2)).toBe(false);
  });
  it('lets a full push walk until the stick is clicked, unlike a thumb stick at its rim', () => {
    const keys = new Set<string>(), full = { x: 0, y: 1, magnitude: 1 };
    expect(resolveMovement(keys, full).sprint).toBe(true);
    expect(resolveMovement(keys, { ...full, sprint: false }).sprint).toBe(false);
    expect(resolveMovement(keys, { ...full, magnitude: .5, y: .5, sprint: true }).sprint).toBe(true);
    expect(stickKeys({ ...full, sprint: false })).toEqual(['w']);
    expect(stickKeys({ ...full, magnitude: .5, y: .5, sprint: true })).toEqual(['w', 'shift']);
  });
});

describe('tap or hold', () => {
  it('reports a tap on a short release', () => {
    const button = createTapHold(.3);
    expect(button.step(true, .1)).toBeNull();
    expect(button.step(false, .016)).toBe('tap');
    expect(button.step(false, .016)).toBeNull();
  });
  it('reports the hold once as it matures, then its release', () => {
    const button = createTapHold(.3);
    expect(button.step(true, .2)).toBeNull();
    expect(button.step(true, .2)).toBe('hold');
    expect(button.step(true, .2)).toBeNull();
    expect(button.step(false, .016)).toBe('release');
  });
});

it('walks the carried weapons in order and wraps', () => {
  expect(nextWeapon([0, 2, 5], 0)).toBe(2);
  expect(nextWeapon([0, 2, 5], 5)).toBe(0);
  expect(nextWeapon([0, 2], 7)).toBe(0);
  expect(nextWeapon([], 3)).toBe(3);
});
