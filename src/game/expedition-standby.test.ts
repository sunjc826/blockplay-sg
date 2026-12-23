import { describe, expect, it } from 'vitest';
import { nearestBorder, standbyBudget, standbySuits } from './expedition-standby';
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
  it('is given more of each frame as its border nears', () => {
    expect(standbyBudget(10, true)).toBeGreaterThan(standbyBudget(100, true));
    expect(standbyBudget(100, false)).toBeGreaterThan(standbyBudget(10, true));
  });
  it('is not asked of phones or of devices short of memory', () => {
    expect(standbySuits({ coarse: false, memory: 8 })).toBe(true); expect(standbySuits({ coarse: false })).toBe(true);
    expect(standbySuits({ coarse: true, memory: 8 })).toBe(false); expect(standbySuits({ coarse: false, memory: 4 })).toBe(false);
  });
});
