import { expect, it } from 'vitest';
import * as THREE from 'three';
import { advanceStreaks, createBulletStreaks, EASED, endStreak, followRounds, MAX_STREAKS, streakBuild, streakPaint, streakPoint, type Streak, type StreakRound } from './bullet-streaks';
import { ISSUED_STYLE, resolveEffectStyle } from './fps-effect-styles';
import { advanceRound, createRound } from './fps-projectiles';
import { FPS_WEAPONS } from './fps-rules';

const EYE = { x: 0, y: 1.7, z: 0 }, MUZZLE = { x: .2, y: 1.5, z: -.8 }, PLAIN = streakPaint(ISSUED_STYLE);
const from = (more: Partial<StreakRound> = {}) => (): StreakRound => ({ origin: EYE, velocity: 500, drop: 0, paint: PLAIN, ...more });
const at = (id: number, z: number, y = 1.7) => ({ id, position: { x: 0, y, z } });
const apart = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

it('starts at the muzzle and has met the real, falling path of the round by the time the gun is behind it', () => {
  const streaks: Streak[] = [], ballistics = { velocity: 400, drop: 9.8 }, round = createRound(1, 0, EYE, { x: 0, y: 0, z: -1 }, ballistics), path: { d: number; at: typeof EYE }[] = [];
  for (let i = 0; i < 20; i++) { advanceRound(round, .01, 1000); path.push({ d: round.travelled, at: { ...round.position } }); }
  followRounds(streaks, [round], () => ({ origin: EYE, start: MUZZLE, ...ballistics, paint: PLAIN }));
  expect(apart(streakPoint(streaks[0], 0), MUZZLE)).toBeLessThan(1e-6);
  expect(path[path.length - 1].at.y).toBeLessThan(1.6);
  for (const p of path) if (p.d > EASED) expect(apart(streakPoint(streaks[0], p.d), p.at)).toBeLessThan(.01);
});
it('leaves what hangs in the air where it is as the round flies on', () => {
  const streaks: Streak[] = [], round = createRound(1, 0, EYE, { x: 0, y: 0, z: -1 }, { velocity: 400, drop: 9.8 }), describe = () => ({ origin: EYE, start: MUZZLE, velocity: 400, drop: 9.8, paint: PLAIN });
  advanceRound(round, .05, 1000); followRounds(streaks, [round], describe); const before = streakPoint(streaks[0], 6);
  advanceRound(round, .2, 1000); followRounds(streaks, [round], describe); expect(apart(streakPoint(streaks[0], 6), before)).toBeLessThan(.01);
});
it('ends where the round struck, even within a step of the muzzle', () => {
  const streaks: Streak[] = []; followRounds(streaks, [at(1, 0)], from({ start: MUZZLE })); followRounds(streaks, [at(1, -9)], from());
  endStreak(streaks, 1, { x: 0, y: 1.7, z: -3 }); expect(streaks[0].length).toBeCloseTo(3); expect(apart(streakPoint(streaks[0], 3), { x: 0, y: 1.7, z: -3 })).toBeLessThan(1e-6);
});
it('is shown once as it was at the strike, then settles and is gone', () => {
  const streaks: Streak[] = []; followRounds(streaks, [at(1, -9)], from()); endStreak(streaks, 1, { x: 0, y: 1.7, z: -9 });
  // The caller lists what is still flying after the strike; that must not count as stopping a second time.
  followRounds(streaks, [], from()); advanceStreaks(streaks, .05); expect(streaks[0].stopped).toBe(0);
  followRounds(streaks, [], from()); advanceStreaks(streaks, .05); expect(streaks[0].stopped).toBeCloseTo(.05);
  for (let i = 0; i < 20; i++) advanceStreaks(streaks, .05); expect(streaks).toHaveLength(0);
});
it('never holds more than its pool, and drops the oldest', () => {
  const streaks: Streak[] = [], many = Array.from({ length: MAX_STREAKS + 5 }, (_, i) => at(i, -5)); followRounds(streaks, many, from()); expect(streaks).toHaveLength(MAX_STREAKS); expect(streaks[0].id).toBe(5);
});
it('gives a bigger round a bigger trail, and a pistol the smallest', () => {
  const [pistol, rifle, battle, magnum, heavy] = [9, 5.56, 7.62, 10.36, 12.7].map(streakBuild);
  for (const part of ['glint', 'lasts', 'air', 'vapour'] as const) { const sizes = [pistol, rifle, battle, magnum, heavy].map(b => b[part]); expect([...sizes].sort((a, b) => a - b)).toEqual(sizes); expect(new Set(sizes).size).toBe(5); }
  expect(streakBuild(undefined)).toBe(rifle);
  for (const weapon of FPS_WEAPONS) expect(streakBuild(weapon.caliberMm).glint).toBeGreaterThan(0);
});
it('takes its colours from the skin, then the tier, and leaves issued and camouflage guns colourless', () => {
  const paint = (skin?: string, variant = 'sar-issued') => streakPaint(resolveEffectStyle({ variant, skin }));
  expect(paint().dye).toBeLessThan(.2); expect(paint('skin-jungle').dye).toBeLessThan(.2); expect(paint('skin-jungle').stripe).toBeUndefined();
  const candy = paint('skin-candy'); expect(candy.dye).toBeGreaterThan(.6); expect(candy.stripe).toBeTruthy(); expect(candy.colour).toBe(resolveEffectStyle({ variant: 'sar-issued', skin: 'skin-candy' }).tracer.colour);
  expect(paint('skin-gold').dye).toBeGreaterThan(.6);
});
it('draws nothing and churns no air until a round flies, none with reduced effects, and nothing after a reset', () => {
  let calm = false; const scene = new THREE.Scene(), trail = createBulletStreaks(scene, { reduced: () => calm });
  expect(trail.mesh.userData.fpsEffect).toBe(true); trail.update(.01); expect(trail.churning).toBe(false); expect(trail.mesh.visible).toBe(false);
  trail.follow([at(1, -20)], from()); trail.update(.01); expect(trail.churning).toBe(true); expect(trail.mesh.visible).toBe(true);
  for (const a of Object.values(trail.mesh.geometry.attributes)) expect([...a.array].every(Number.isFinite)).toBe(true);
  calm = true; trail.update(.01); expect(trail.churning).toBe(false); expect(trail.mesh.visible).toBe(true);
  calm = false; trail.update(.01); trail.reset(); expect(trail.churning).toBe(false); expect(trail.mesh.visible).toBe(false); expect(trail.streaks).toHaveLength(0);
  trail.dispose(); expect(scene.children).toHaveLength(0);
});
it('keeps a pixel on the path before working out its age, which past the tip of a streak would be infinite', () => {
  const trail = createBulletStreaks(new THREE.Scene()), { fragmentShader } = trail.mesh.material as THREE.ShaderMaterial, main = fragmentShader.slice(fragmentShader.indexOf('void main'));
  for (const name of ['vBehind', 'vAlong']) { expect(main).toContain(`clamp(${name}, 0.0, 4000.0)`); expect(main.split(name)).toHaveLength(2); }
  trail.dispose();
});
