import { describe, expect, it } from 'vitest';
import type { BuiltMapFeature } from './built-map';
import { changedNear, decodeFeatures, decodeRoads, encodeLevel, levelChanges, parseSnapshot, sameLevel, snapshotKey } from './level-snapshot';
import { emptyReview, mergeReviews, parseReview, threadSnapshot, type ReviewThread } from './level-review';

const region = { id: 'marina-bay' as const, bounds: { minX: -200, maxX: 200, minZ: -150, maxZ: 150 }, roadWidth: 12, mapRoads: [{ points: [{ x: -180, z: 0 }, { x: 180, z: 0 }] }] };
const box = (x: number, z: number, w: number, d: number, kind: BuiltMapFeature['kind'] = 'solid', top?: number): BuiltMapFeature =>
  ({ kind, outline: [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], area: w * d, ...(top === undefined ? {} : { top }) });
const level = [box(10, 10, 20, 30, 'solid', 40), box(-60, 5, 4, 4, 'low', 1.2), { kind: 'water' as const, outline: [[0, -40], [30, -60], [50, -30]] as [number, number][], area: 1500 }];
const snap = (features: BuiltMapFeature[], seen = '2026-12-10T09:00:00.000Z', schematic = 'schematic-aaaa') => encodeLevel(region, features, schematic, seen);

describe('level snapshots', () => {
  it('round-trips the flat map to the decimetre', () => {
    const back = decodeFeatures(snap(level));
    expect(back).toHaveLength(3);
    expect(back.find(f => f.kind === 'solid')).toMatchObject({ outline: [[10, 10], [30, 10], [30, 40], [10, 40]], top: 40, area: 600 });
    expect(back.find(f => f.kind === 'water')!.outline).toEqual([[0, -40], [30, -60], [50, -30]]);
    expect(decodeRoads(snap(level))).toEqual([[{ x: -180, z: 0 }, { x: 180, z: 0 }]]);
  });
  it('names a version by its ground, not by when or in what order it was read', () => {
    expect(snapshotKey(snap(level))).toMatch(/^level-[0-9a-f]+$/);
    expect(snapshotKey(snap([...level].reverse(), '2027-01-01T00:00:00.000Z'))).toBe(snapshotKey(snap(level)));
    expect(snapshotKey(snap([...level, box(100, 100, 5, 5)]))).not.toBe(snapshotKey(snap(level)));
  });
  it('finds what moved, and ignores rounding', () => {
    const moved = [box(10, 10, 20, 30, 'solid', 40), box(-60, 5, 4, 4, 'low', 1.2), level[2], box(120, 80, 10, 10)];
    const changes = levelChanges(snap(level), snap(moved));
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ x: 125, z: 85 });
    expect(changedNear(changes, [{ x: 110, z: 85 }], 25)).toBe(true);
    expect(changedNear(changes, [{ x: -100, z: -100 }], 25)).toBe(false);
    expect(sameLevel(snap(level), snap([box(10.1, 10, 20, 30, 'solid', 40), level[1], level[2]]))).toBe(true);
    expect(sameLevel(snap(level), snap([box(12, 10, 20, 30, 'solid', 40), level[1], level[2]]))).toBe(false);
  });
  it('counts a moved road and a taller building as changes', () => {
    expect(levelChanges(snap(level), encodeLevel({ ...region, mapRoads: [{ points: [{ x: -180, z: 20 }, { x: 180, z: 20 }] }] }, level, 's', '2026-12-10T09:00:00.000Z')).length).toBe(2);
    expect(sameLevel(snap(level), snap([box(10, 10, 20, 30, 'solid', 60), level[1], level[2]]))).toBe(false);
  });
  it('rejects a malformed snapshot', () => {
    expect(parseSnapshot(JSON.parse(JSON.stringify(snap(level))))).toEqual(snap(level));
    expect(parseSnapshot({ ...snap(level), district: 'atlantis' })).toBeNull();
    expect(parseSnapshot({ ...snap(level), features: [[0, -1, 1, 2, 3]] })).toBeNull();
    expect(parseSnapshot({ ...snap(level), features: [[9, -1, 1, 2, 3, 4]] })).toBeNull();
  });
});

describe('snapshots on the review board', () => {
  const thread = (id: string, mapRevision: string): ReviewThread => ({ id, district: 'marina-bay', title: 'T', kind: 'discussion', mapRevision, anchor: { x: 0, z: 0, level: 'Ground' }, events: [{ id: `${id}-e`, at: '2026-12-10T09:00:00.000Z', author: 'ai', body: 'b' }] });
  const first = snap(level), key = snapshotKey(first), later = snap([...level, box(100, 100, 5, 5)], '2026-12-20T09:00:00.000Z'), laterKey = snapshotKey(later);
  it('keeps them through parse and merge, first copy standing', () => {
    const a = { ...emptyReview(), threads: [thread('a', key)], maps: { [key]: first } }, b = { ...emptyReview(), threads: [thread('b', laterKey)], maps: { [laterKey]: later, [key]: { ...first, seen: '2030-01-01T00:00:00.000Z' } } };
    const merged = mergeReviews(a, b);
    expect(Object.keys(merged.maps!).sort()).toEqual([key, laterKey].sort());
    expect(merged.maps![key].seen).toBe(first.seen);
    expect(parseReview(JSON.stringify(merged)).maps).toEqual(merged.maps);
    expect(mergeReviews(emptyReview(), { ...emptyReview(), threads: [thread('a', key)] }).maps).toBeUndefined();
  });
  it('refuses a snapshot filed under the wrong key, and any on the model board', () => {
    expect(() => parseReview(JSON.stringify({ ...emptyReview(), maps: { 'level-1234': first } }))).toThrow(/snapshot/);
    expect(() => parseReview(JSON.stringify({ ...emptyReview('asset'), maps: { [key]: first } }))).toThrow(/snapshot/);
  });
  it('finds the map a thread was written on, by key or by the older fingerprint', () => {
    const maps = { [key]: first, [laterKey]: later };
    expect(threadSnapshot(thread('a', laterKey), maps)?.key).toBe(laterKey);
    expect(threadSnapshot(thread('old', 'schematic-aaaa'), maps)?.key).toBe(key);
    expect(threadSnapshot(thread('older', 'schematic-zzzz'), maps)).toBeUndefined();
  });
});
