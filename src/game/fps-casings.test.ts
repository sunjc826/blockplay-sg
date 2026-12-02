import { expect, it } from 'vitest';
import { advanceCasings, caseHeft, caseSize, casingFade, CASING_FADE, ejectCasing, MAX_CASINGS, SERVICE_CASE, type Casing } from './fps-casings';
import { FPS_WEAPONS } from './fps-rules';
import { resolveEffectStyle } from './fps-effect-styles';

const right = { x: 1, y: 0, z: 0 }, up = { x: 0, y: 1, z: 0 }, back = { x: 0, y: 0, z: 1 };
const port = { x: 0, y: 1.4, z: 0 };
const eject = (list: Casing[], carry = { x: 0, y: 0, z: 0 }) => ejectCasing(list, port, right, up, back, carry, () => .5);
const settle = (list: Casing[], seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) advanceCasings(list, 1 / 60); };

it('throws the case out of the port and up, on the weapon\'s own axes', () => {
  const list: Casing[] = [];
  const casing = eject(list);
  expect(casing.vx).toBeGreaterThan(0);
  expect(casing.vy).toBeGreaterThan(0);
  // Held sideways, the port still throws along the weapon's right.
  const sideways = ejectCasing([], port, { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }, back, undefined, () => .5);
  expect(sideways.vy).toBeLessThan(0);
  expect(sideways.vx).toBeGreaterThan(0);
});

it('carries the shooter\'s ground speed so walking fire does not drop brass in place', () => {
  const still = eject([]), walking = eject([], { x: 0, y: 0, z: -4 });
  expect(walking.vz).toBeCloseTo(still.vz - 4, 10);
});

it('falls, bounces lower each time and comes to rest', () => {
  const list: Casing[] = []; eject(list);
  const apex = list[0].y;
  settle(list, .4);
  expect(list[0].y).toBeLessThan(apex);
  settle(list, 1.2);
  expect(list[0].resting).toBe(true);
  expect(list[0].y).toBeCloseTo(0, 6);
  const still = { ...list[0] };
  settle(list, .2);
  // A resting case keeps its pose; only its age moves.
  expect(list[0]?.x).toBeCloseTo(still.x, 10);
  expect(list[0]?.angle).toBeCloseTo(still.angle, 10);
});

it('lands on a raised floor rather than through it', () => {
  const list: Casing[] = []; eject(list);
  for (let t = 0; t < 2; t += 1 / 60) advanceCasings(list, 1 / 60, 1.2);
  expect(list[0]?.y ?? 1.2).toBeGreaterThanOrEqual(1.2 - 1e-6);
});

it('recycles the oldest case instead of growing the pool', () => {
  const list: Casing[] = [];
  for (let i = 0; i < MAX_CASINGS; i++) { eject(list); advanceCasings(list, 1 / 60); }
  expect(list.length).toBe(MAX_CASINGS);
  const oldest = Math.max(...list.map(c => c.age));
  eject(list);
  expect(list.length).toBe(MAX_CASINGS);
  expect(Math.max(...list.map(c => c.age))).toBeLessThan(oldest);
});

it('fades out before it expires, and drops off the list when it does', () => {
  const list: Casing[] = []; const casing = eject(list);
  expect(casingFade(casing)).toBe(1);
  casing.age = casing.life - CASING_FADE / 2;
  expect(casingFade(casing)).toBeCloseTo(.5, 6);
  settle(list, 6);
  expect(list).toHaveLength(0);
});

it('sizes a case by its cartridge: a .50 dwarfs a rifle case, a pistol case is a stub', () => {
  const rifle = caseSize(5.56), general = caseSize(7.62), heavy = caseSize(12.7), pistol = caseSize(9);
  expect(rifle).toEqual(SERVICE_CASE);
  expect(heavy.diameter / rifle.diameter).toBeGreaterThan(2); expect(heavy.length / rifle.length).toBeGreaterThan(2);
  expect(general.diameter).toBeGreaterThan(rifle.diameter); expect(general.length).toBeGreaterThan(rifle.length);
  expect(pistol.length).toBeLessThan(rifle.length / 2);
  expect(caseHeft(rifle)).toBeCloseTo(1, 10); expect(caseHeft(heavy)).toBeGreaterThan(2); expect(caseHeft(pistol)).toBeLessThan(1);
  // An unlisted bore borrows the nearest cartridge's proportions; nonsense falls back to the rifle.
  expect(caseSize(6.5).diameter).toBeGreaterThan(rifle.diameter); expect(caseSize(6.5).diameter).toBeLessThan(heavy.diameter);
  expect(caseSize(0)).toEqual(SERVICE_CASE); expect(caseSize(NaN)).toEqual(SERVICE_CASE);
  // Every platform resolves a case in order of its bore.
  for (const weapon of FPS_WEAPONS) { const size = caseSize(weapon.caliberMm); expect(size.diameter).toBeGreaterThan(.008); expect(size.length).toBeLessThan(.11); }
});

it('throws a heavy case less far, turns it more slowly and lands it with less bounce', () => {
  const light: Casing[] = [], big: Casing[] = [];
  const small = ejectCasing(light, port, right, up, back, undefined, () => .5);
  const large = ejectCasing(big, port, right, up, back, undefined, () => .5, 'heavy', caseSize(12.7));
  expect(small.diameter).toBe(SERVICE_CASE.diameter); expect(large.diameter).toBeCloseTo(.0204, 6); expect(large.length).toBeCloseTo(.099, 6);
  expect(large.vx).toBeLessThan(small.vx); expect(large.vx).toBeGreaterThan(small.vx * .6);
  expect(large.spin).toBeLessThan(small.spin * .7);
  const firstBounce = (list: Casing[]) => { for (let i = 0; i < 600 && !list[0].bounces; i++) advanceCasings(list, 1 / 240); return list[0].vy; };
  const lightFall = light[0], heavyFall = big[0]; lightFall.vx = heavyFall.vx = 0; lightFall.vy = heavyFall.vy = 0;
  expect(firstBounce(big)).toBeLessThan(firstBounce(light) * .8);
});

it('gives each weapon the case of its own bore', () => {
  const rifle = resolveEffectStyle({ variant: 'sar-issued' }), heavy = resolveEffectStyle({ variant: 'cis50-issued' }), general = resolveEffectStyle({ variant: 'mag-issued' });
  expect(rifle.casing).toEqual(caseSize(5.56)); expect(general.casing).toEqual(caseSize(7.62)); expect(heavy.casing).toEqual(caseSize(12.7));
  expect(resolveEffectStyle({ variant: 'sar-issued', caliberMm: 12.7 }).casing).toEqual(caseSize(12.7));
});
