import { describe, expect, it } from 'vitest';
import { OVERKILL_LIMIT, OVERKILL_TAGS, overkillThrow, overkillTier, publishedOverkill } from './overkill';

describe('overkill', () => {
  it('sorts what is left over into tiers', () => {
    expect([undefined, 0, 24, 25, 99, 100, 299, 300, 5000, NaN].map(overkillTier)).toEqual(['down', 'down', 'down', 'thrown', 'thrown', 'apart', 'apart', 'vaporised', 'vaporised', 'down']);
    expect(OVERKILL_TAGS.down).toBe('');
  });
  it('publishes only what is enough to show, and never more than the limit', () => {
    expect([-5, 0, 24.4, 24.6, 180.2, 1e6, NaN].map(publishedOverkill)).toEqual([undefined, undefined, undefined, 25, 180, OVERKILL_LIMIT, undefined]);
  });
  it('throws a body away from what hit it, harder for more', () => {
    const light = overkillThrow(25, { x: 0, z: 0, yaw: 0 }, { x: 0, z: -10 }), heavy = overkillThrow(99, { x: 0, z: 0, yaw: 0 }, { x: 0, z: -10 });
    expect(light.x).toBeCloseTo(0); expect(light.z).toBeGreaterThan(0); expect(light.y).toBeGreaterThan(0);
    expect(heavy.z).toBeGreaterThan(light.z); expect(heavy.y).toBeGreaterThan(light.y);
    // With nothing to be thrown from, backwards: a figure at yaw 0 faces -z.
    const alone = overkillThrow(60, { x: 3, z: 3, yaw: 0 });
    expect(alone.z).toBeGreaterThan(0); expect(alone.x).toBeCloseTo(0);
    expect(overkillThrow(60, { x: 3, z: 3, yaw: 0 }, { x: 3, z: 3 })).toEqual(alone);
  });
});
