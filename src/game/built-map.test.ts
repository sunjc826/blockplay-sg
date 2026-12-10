import { describe, expect, it } from 'vitest';
import { builtMapCounts, builtMapFeatures, builtMapKind, splitBuiltMap } from './built-map';
import { getRegion } from './regions';

describe('today’s map, generated from collision', () => {
  it('sorts an obstacle by what it does to a person on foot', () => {
    const box = { minX: 0, maxX: 4, minZ: 0, maxZ: 4 };
    expect(builtMapKind(box)).toBe('solid');
    expect(builtMapKind({ ...box, maxY: 12 })).toBe('solid');
    expect(builtMapKind({ ...box, maxY: 1.1 })).toBe('low');
    expect(builtMapKind({ ...box, minY: 3.4, maxY: 4 })).toBe('overhead');
    expect(builtMapKind({ ...box, maxY: 2, water: true })).toBe('water');
  });
  it('keeps authored footprints, boxes the rest, and drops what has no area', () => {
    const features = builtMapFeatures([
      { minX: 0, maxX: 2, minZ: 0, maxZ: 2, maxY: 9 },
      { minX: 10, maxX: 30, minZ: 0, maxZ: 20, maxY: 9, footprint: [{ x: 10, z: 0 }, { x: 30, z: 0 }, { x: 10, z: 20 }] },
      { minX: -50, maxX: 50, minZ: -50, maxZ: 50, water: true }, { minX: 5, maxX: 5, minZ: 0, maxZ: 3 }, { minX: 0, maxX: 1, minZ: 0, maxZ: Number.NaN },
    ]);
    expect(features.map(f => f.kind)).toEqual(['water', 'solid', 'solid']);
    // Water is drawn first, and the larger solid before the smaller one inside it.
    expect(features[1].outline).toEqual([[10, 0], [30, 0], [10, 20]]); expect(features[2].outline).toEqual([[0, 0], [2, 0], [2, 2], [0, 2]]);
    expect(features[1].top).toBe(9); expect(features[0].top).toBeUndefined();
    expect(builtMapCounts(features)).toEqual({ water: 1, low: 0, solid: 2, overhead: 0 });
  });
  it('hands a plan the real shapes standing inside a landmark it keeps', () => {
    const features = builtMapFeatures([{ minX: 0, maxX: 10, minZ: 0, maxZ: 10, maxY: 20 }, { minX: 2, maxX: 3, minZ: 2, maxZ: 3, maxY: 1 }, { minX: 40, maxX: 50, minZ: 0, maxZ: 10, maxY: 20 }, { minX: -5, maxX: 15, minZ: -5, maxZ: 15, water: true }]);
    const { within, outside } = splitBuiltMap(features, [[[-1, -1], [12, -1], [12, 12], [-1, 12]]]);
    expect(within.map(f => f.kind)).toEqual(['low', 'solid']); expect(outside.map(f => f.kind)).toEqual(['water', 'solid']);
    expect(splitBuiltMap(features, []).within).toEqual([]);
  });
  it('draws Marina Bay from its real level: water, buildings, low cover and decks, all inside the district', () => {
    const region = getRegion('marina-bay'), world = region.build(), features = builtMapFeatures(world.obstacles), counts = builtMapCounts(features); world.dispose();
    expect(counts.water).toBeGreaterThan(5); expect(counts.solid).toBeGreaterThan(100); expect(counts.low).toBeGreaterThan(20); expect(counts.overhead).toBeGreaterThan(3);
    const margin = 60, b = region.bounds;
    for (const f of features) for (const [x, z] of f.outline) expect(x > b.minX - margin && x < b.maxX + margin && z > b.minZ - margin && z < b.maxZ + margin).toBe(true);
  });
});
