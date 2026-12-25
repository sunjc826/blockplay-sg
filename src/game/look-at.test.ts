import { describe, expect, it } from 'vitest';
import { bearingTo, createLookAt } from './look-at';

const run = (look: ReturnType<typeof createLookAt>, view: { yaw: number; pitch: number }, target: { yaw: number; pitch: number } | null, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) view = look.step(1 / 60, view, target) ?? view; return view;
};
describe('looking at what an alert is about', () => {
  it('faces the way the game does: yaw 0 is towards -z, and up is a positive pitch', () => {
    expect(bearingTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -5 }).yaw).toBeCloseTo(0); expect(bearingTo({ x: 0, y: 0, z: 0 }, { x: -5, y: 5, z: 0 })).toMatchObject({ yaw: Math.PI / 2, pitch: expect.closeTo(Math.PI / 4) });
    expect(bearingTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 50, z: 0 }).pitch).toBeLessThan(1.4);
  });
  it('swings there while held, the short way round, and back again when let go', () => {
    const look = createLookAt(), start = { yaw: 3, pitch: .1 }, target = { yaw: -3, pitch: .6 };
    look.press(start); const soon = run(look, start, target, .1); expect(soon.yaw).toBeGreaterThan(3); expect(look.holding).toBe(true);
    const there = run(look, soon, target, 1.5); expect(Math.cos(there.yaw - target.yaw)).toBeCloseTo(1, 3); expect(there.pitch).toBeCloseTo(.6, 2);
    look.release(); const back = run(look, there, target, 1.5); expect(Math.cos(back.yaw - 3)).toBeCloseTo(1, 4); expect(back.pitch).toBeCloseTo(.1); expect(look.active).toBe(false);
    expect(look.step(1 / 60, back, target)).toBeNull();
  });
  it('brings it nearer only while there is something to look at, and lets go all the way', () => {
    const look = createLookAt(); look.settle(1, true); expect(look.closeness).toBe(0);
    look.press({ yaw: 0, pitch: 0 }); for (let i = 0; i < 90; i++) look.settle(1 / 60, true); expect(look.closeness).toBeGreaterThan(.98);
    for (let i = 0; i < 90; i++) look.settle(1 / 60, false); expect(look.closeness).toBe(0);
    look.settle(1, true); look.clear(); expect(look.closeness).toBe(0);
  });
  it('comes back by itself when there is nothing left to see, and gives way to the player on the way back', () => {
    const look = createLookAt(), start = { yaw: 0, pitch: 0 }; look.press(start); const there = run(look, start, { yaw: 1, pitch: 0 }, 1);
    expect(run(look, there, null, 1.5).yaw).toBeCloseTo(0);
    look.turned(); expect(look.active).toBe(true); look.release(); look.turned(); expect(look.active).toBe(false);
  });
});
