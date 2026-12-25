import { describe, expect, it } from 'vitest';
import * as S from './changi-station-layout';
import { deepestFloor, groundUnder } from './region-collision';

const within = (inner: S.StationRect, outer: S.StationRect) => inner.minX >= outer.minX && inner.maxX <= outer.maxX && inner.minZ >= outer.minZ && inner.maxZ <= outer.maxZ;
const overlap = (a: S.StationRect, b: S.StationRect) => a.minX < b.maxX - .01 && a.maxX > b.minX + .01 && a.minZ < b.maxZ - .01 && a.maxZ > b.minZ + .01;

describe('Changi Airport station’s drawing', () => {
  it('keeps every floor and stair inside its walls, and no stair steeper than one in two', () => {
    for (const r of [S.STATION_WEST_HALL, S.STATION_EAST_HALL, S.STATION_BRIDGE, S.STATION_GALLERY, S.STATION_PLATFORM, S.STATION_NORTH_TRACK, S.STATION_SOUTH_TRACK, S.STATION_CORRIDOR, S.STATION_GLASS_HALL, ...S.STATION_CROSSOVERS]) expect(within(r, S.STATION_BOX)).toBe(true);
    for (const s of S.STATION_STAIRS) {
      expect(within(S.stairRect(s), S.STATION_BOX), s.id).toBe(true);
      expect(Math.abs(s.from.y - s.to.y) / Math.abs(s.from.x - s.to.x), s.id).toBeLessThanOrEqual(.5 + 1e-9);
      expect(s.width, s.id).toBeGreaterThanOrEqual(2.4);
    }
  });
  it('is the same at both ends', () => {
    const west = S.STATION_STAIRS.filter(s => s.id.startsWith('west')), east = S.STATION_STAIRS.filter(s => s.id.startsWith('east'));
    expect(east).toHaveLength(west.length);
    for (const s of west) { const m = east.find(e => e.id === s.id.replace('west', 'east'))!; expect(m.from.x + s.from.x).toBeCloseTo(-140); expect(m.to.x + s.to.x).toBeCloseTo(-140); expect(m.z).toBe(s.z); }
  });
  it('has no two holes in one floor running into each other', () => {
    for (const level of ['street', 'hall'] as const) { const holes = S.stationOpenings(level); holes.forEach((a, i) => holes.slice(i + 1).forEach(b => expect(overlap(a, b), `${level} ${JSON.stringify([a, b])}`).toBe(false))); }
  });
  it('stands the train beside the platform with every door at a screen door', () => {
    const cars = S.stationCars(), doors = S.stationScreenDoors();
    expect(cars[0].minX).toBeGreaterThan(S.STATION_PLATFORM.minX); expect(cars.at(-1)!.maxX).toBeLessThan(S.STATION_PLATFORM.maxX);
    expect(doors.south.map(d => d.x)).toEqual(cars.flatMap(c => c.doors));
    expect(S.STATION_TRAIN.minZ).toBeGreaterThanOrEqual(S.STATION_PLATFORM.maxZ); expect(S.STATION_TRAIN.maxZ).toBeLessThan(S.STATION_SOUTH_TRACK.maxZ);
    expect(doors.north.some(d => d.open)).toBe(true); expect(doors.north.some(d => !d.open)).toBe(true);
  });
  it('has the ground under a body right: the street over it, and its own floor inside it or over an opening', () => {
    const bounds = { cellars: [S.STATION_CELLAR] };
    expect(groundUnder(bounds, -70, 150, 0)).toBe(0); expect(groundUnder(bounds, -120, 180, 0)).toBe(0); expect(groundUnder(bounds, -120, 180, -6)).toBe(-14.2);
    expect(groundUnder(bounds, -70, 190, 0)).toBe(-14.2); expect(groundUnder(bounds, -70, 150, -6)).toBe(0); expect(deepestFloor(bounds)).toBe(-14.2); expect(deepestFloor({})).toBe(0);
    expect(S.stationOpenToStreet(-70, 190)).toBe(true); expect(S.stationOpenToStreet(-100, 190)).toBe(true); expect(S.stationOpenToStreet(-93, 190)).toBe(false); expect(S.stationOpenToStreet(-120, 180)).toBe(false);
  });
  it('cuts holes out of a floor without losing or doubling any of it', () => {
    const area = (r: S.StationRect) => (r.maxX - r.minX) * (r.maxZ - r.minZ), sum = (list: S.StationRect[]) => list.reduce((a, r) => a + area(r), 0), holes = S.stationOpenings('street'), parts = S.withoutRects(S.STATION_BOX, holes, 22);
    expect(sum(parts)).toBeCloseTo(area(S.STATION_BOX) - sum(holes), 4); parts.forEach((a, i) => { for (const b of [...parts.slice(i + 1), ...holes]) expect(overlap(a, b)).toBe(false); });
  });
});
