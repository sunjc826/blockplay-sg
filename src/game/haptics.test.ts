import { expect, it } from 'vitest';
import { buzzFor, fireStrength, PHONE_FIRE_FLOOR, rumbleFor } from './haptics';

it('kicks harder and longer for a heavier weapon, and keeps a round shorter than an automatic cycle', () => {
  const rifle = rumbleFor('fire', fireStrength(.018))!, heavy = rumbleFor('fire', fireStrength(.12))!;
  expect(heavy.weak).toBeGreaterThan(rifle.weak); expect(heavy.strong).toBeGreaterThan(rifle.strong); expect(heavy.trigger).toBeGreaterThan(rifle.trigger);
  // 700 rpm is 86 ms a round.
  expect(rifle.duration).toBeLessThan(86);
});

it('scales a hit by what it took and ranks effects so a shot never cuts a hit short', () => {
  expect(rumbleFor('damage', .9)!.strong).toBeGreaterThan(rumbleFor('damage', .1)!.strong);
  const levels = (['fire', 'damage', 'blast', 'death'] as const).map(kind => rumbleFor(kind, .5)!.level);
  expect(levels).toEqual([...levels].sort((a, b) => a - b)); expect(new Set(levels).size).toBe(4);
});

it('keeps every magnitude a motor can take', () => {
  for (const kind of ['fire', 'damage', 'blast', 'death', 'land'] as const) for (const strength of [-1, 0, .5, 1, 9, NaN]) {
    const effect = rumbleFor(kind, strength);
    if (effect) for (const value of [effect.weak, effect.strong, effect.trigger]) { expect(value).toBeGreaterThanOrEqual(0); expect(value).toBeLessThanOrEqual(1); }
  }
});

it('ignores a soft landing', () => { expect(rumbleFor('land', .05)).toBeNull(); expect(rumbleFor('land', .8)).not.toBeNull(); });

it('keeps a phone still through automatic fire and landings, and buzzes it for hits', () => {
  expect(buzzFor('fire', fireStrength(.018))).toBeNull();
  expect(buzzFor('fire', PHONE_FIRE_FLOOR)).toBeGreaterThan(0);
  expect(buzzFor('land', 1)).toBeNull();
  expect(buzzFor('damage', 1)).toBeGreaterThan(buzzFor('damage', .1) as number);
  expect(buzzFor('death')).toHaveLength(3);
});
