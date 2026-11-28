import { expect, it } from 'vitest';
import { advanceSecondWind, hitSecondWind, type SecondWind } from './second-wind';
import { createArena } from './arena-rules';
import { shootAndLand } from './arena-test-shots';
import { insertTraits } from './armor-inserts';
import { itemById } from './armory-catalog';
import { FPS_WEAPONS } from './fps-rules';

const insert = insertTraits(itemById('plate-second-wind'));
it('banks half of eligible HP, caps at 25 and only heals the time beyond four quiet seconds', () => {
  const vitals: { health: number; secondWind?: SecondWind } = { health: 50 };
  hitSecondWind(vitals, 100, 20);
  expect(vitals.secondWind).toEqual({ recoverable: 10, delay: 4 });
  hitSecondWind(vitals, 100, 40);
  expect(vitals.secondWind?.recoverable).toBe(25);
  advanceSecondWind(vitals, 100, 3.9);
  expect(vitals.health).toBe(50);
  hitSecondWind(vitals, 100, 0);
  advanceSecondWind(vitals, 100, 4.5);
  expect(vitals.health).toBe(52);
  expect(vitals.secondWind?.recoverable).toBe(23);
  advanceSecondWind(vitals, 100, 10);
  expect(vitals.health).toBe(75);
  expect(vitals.secondWind).toBeUndefined();
});

it('credits an actual plate hit through the arena damage path', () => {
  const sim = createArena([], 0);
  sim.addPlayer('one', 'One');
  sim.addPlayer('two', 'Two', 125, .78, FPS_WEAPONS, undefined, false, [0], insert);
  const actors = () => sim.snapshot().actors;
  const a = actors().find(a => a.id === 'one')!, b = actors().find(a => a.id === 'two')!;
  const dx = b.x-a.x, dy = b.y-.6-a.y, dz = b.z-a.z, length = Math.hypot(dx,dy,dz);
  expect(shootAndLand(sim, a.id, a, { x: dx/length, y: dy/length, z: dz/length }, 0).hitId).toBe(b.id);
  const hit = actors().find(a => a.id === b.id)!;
  expect(hit.armor).toBeLessThan(125);
  expect(hit.secondWind!.recoverable).toBeCloseTo((100 - hit.health) / 2);
  sim.setPlayerVitals('two', { health: 100, armor: 0 });
  expect(actors().find(a => a.id === b.id)?.secondWind).toBeUndefined();
  for (let i = 0; i < 6; i++) sim.step(.05);
  expect(shootAndLand(sim, a.id, a, { x: dx/length, y: dy/length, z: dz/length }, 0).hitId).toBe(b.id);
  const unprotected = actors().find(a => a.id === b.id)!;
  expect(unprotected.health).toBeLessThan(100);
  expect(unprotected.secondWind).toBeUndefined();
});

it('preserves checkpoint progress and adds to match regen starting at seven seconds', () => {
  const sim = createArena([], 0);
  sim.addPlayer('two', 'Two', 125, .78, FPS_WEAPONS, { health: 40, armor: 80, secondWind: { recoverable: 25, delay: 4 } }, false, [0], insert);
  const actor = () => sim.snapshot().actors.find(a => a.id === 'two')!;
  const step = (seconds: number) => { for (let i = 0; i < seconds * 20; i++) sim.step(.05); };
  step(4); expect(actor().health).toBeCloseTo(40);
  step(3); expect(actor().health).toBeCloseTo(52);
  step(1); expect(actor().health).toBeCloseTo(66);
  expect(actor().secondWind!.recoverable).toBeCloseTo(9);
  expect(actor().armor).toBe(80);
  sim.setPlayerVitals('two', { health: 0 });
  expect(actor().secondWind).toBeUndefined();
});

it('stacks with optional three-second regen in an endless exercise', () => {
  const sim = createArena([], 0, undefined, { endless: true, bounds: {minX:-100,maxX:100,minZ:-100,maxZ:100}, spawns:[{x:0,z:0}], move: p=>p });
  sim.addPlayer('me', 'Me', 125, .78, FPS_WEAPONS, { health: 30, armor: 50, secondWind: { recoverable: 20, delay: 4 } }, true, [0], insert);
  sim.setPlayerHealthMultiplier('me', 1, true);
  for (let i=0;i<100;i++) sim.step(.05);
  const me = sim.snapshot().actors.find(a=>a.id==='me')!;
  expect(me.health).toBeCloseTo(54);
  expect(me.secondWind!.recoverable).toBeCloseTo(16);
});
