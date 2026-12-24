import { describe, expect, it } from 'vitest';
import { createApproach, createFramePace, nearestBorder, standbyBudget, standbySuits } from './expedition-standby';
import { WORLD_GATEWAYS } from './world-zones';

describe('the district waiting beyond a border', () => {
  it('is the one across the nearest border that can be walked through', () => {
    for (const gateway of WORLD_GATEWAYS.filter(g => g.border)) {
      const near = nearestBorder(gateway.from, gateway.position)!;
      expect(near.metres).toBe(0); expect(near.gateway.to).toBe(gateway.to);
    }
    const without = WORLD_GATEWAYS.find(g => !WORLD_GATEWAYS.some(other => other.from === g.from && other.border));
    if (without) expect(nearestBorder(without.from, without.position)).toBeNull();
  });
  it('is given more of each frame as the player nears its border, and less on a faster screen', () => {
    expect(standbyBudget(2, true)).toBeGreaterThan(standbyBudget(20, true));
    expect(standbyBudget(20, false)).toBeGreaterThan(standbyBudget(2, true));
    for (const seconds of [2, 8, 20]) expect(standbyBudget(seconds, true, 7)).toBeLessThan(standbyBudget(seconds, true, 16.7));
    expect(standbyBudget(20, true, 7)).toBeLessThan(2);
  });
  it('hurries only for a player who is coming, not one who has just walked away from it', () => {
    const gateway = WORLD_GATEWAYS.find(g => g.border)!, seconds = createApproach();
    expect(seconds(gateway, 20, 0)).toBe(Infinity);
    expect(seconds(gateway, 17, 500)).toBeCloseTo(17 / 6, 5);
    expect(seconds(gateway, 20, 1000)).toBe(Infinity); expect(seconds(gateway, 20, 1500)).toBe(Infinity);
  });
  it('goes by the screen’s own rate and not by a frame that was held up', () => {
    const pace = createFramePace(); let now = 0, frame = 0;
    for (let i = 0; i < 30; i++) frame = pace(now += i % 6 === 5 ? 90 : 7);
    expect(frame).toBeCloseTo(7, 5);
  });
  it('is not asked of phones or of devices short of memory', () => {
    expect(standbySuits({ coarse: false, memory: 8 })).toBe(true); expect(standbySuits({ coarse: false })).toBe(true);
    expect(standbySuits({ coarse: true, memory: 8 })).toBe(false); expect(standbySuits({ coarse: false, memory: 4 })).toBe(false);
  });
});
