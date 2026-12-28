import { expect, it } from 'vitest';
import * as THREE from 'three';
import { createCarEngine, tyreSlip } from './vehicle-engine';
import { createWheelDust, tyreGround, type TyreGround } from './vehicle-dust';
import { createSharedVehicle } from './vehicle-seats';
import { driveVehicle, type VehicleWorldBounds } from './vehicle-rules';

const bounds = { minX: -900, maxX: 900, minZ: -900, maxZ: 900 } as VehicleWorldBounds;
/** Drives off flat out from a stop, with the engine listening. */
function launch(seconds: number, throttle?: number) {
  const engine = createCarEngine(), log: { t: number; gear: number; revs: number; rate: number; level: number }[] = [];
  let v = createSharedVehicle('car', { x: 0, z: 0, yaw: 0 });
  for (let i = 0; i < seconds * 60; i++) { v = { ...v, ...driveVehicle(v, 1, 0, false, 1 / 60, [], bounds).state }; const s = engine.advance(v, 1 / 60, throttle); log.push({ t: i / 60, gear: engine.gear, revs: engine.revs, ...s }); }
  return { engine, log, v };
}
it('goes up through the gears, dropping its revs at each, and once only', () => {
  for (const throttle of [1, undefined]) {
    const { log } = launch(6, throttle), changes = log.filter((l, i) => i && l.gear !== log[i - 1].gear);
    expect(changes.map(c => c.gear)).toEqual([1, 2]);
    for (const change of changes) { const at = log.indexOf(change); expect(log[at + 12].revs).toBeLessThan(log[at - 1].revs - .1); }
    expect(log.at(-1)!.revs).toBeGreaterThan(.85);
  }
});
it('answers the foot before the car has gathered speed, and is quieter and duller off it', () => {
  const engine = createCarEngine(), idle = { ...engine.sound }; for (let i = 0; i < 12; i++) engine.advance({ speed: .1 }, 1 / 60, 1);
  expect(engine.sound.rate).toBeGreaterThan(idle.rate + .1); expect(engine.sound.level).toBeGreaterThan(idle.level + .15);
  const { engine: fast, v } = launch(6, 1), on = { ...fast.sound }; for (let i = 0; i < 30; i++) fast.advance(v, 1 / 60, 0);
  expect(fast.sound.rate).toBeCloseTo(on.rate, 1); expect(fast.sound.level).toBeLessThan(on.level - .2); expect(fast.sound.cutoff).toBeLessThan(on.cutoff / 2);
});
it('comes back down to idle when it stops, without hunting between gears', () => {
  const { engine } = launch(6, 1); let last = engine.gear, changes = 0;
  for (let speed = 20; speed > 0; speed -= 10 / 60) { engine.advance({ speed }, 1 / 60, 0); if (engine.gear !== last) { changes++; expect(engine.gear).toBeLessThan(last); last = engine.gear; } }
  for (let i = 0; i < 120; i++) engine.advance({ speed: 0 }, 1 / 60, 0); expect(changes).toBe(2); expect(engine.revs).toBeCloseTo(.2, 2);
});
it('drags the tyres in a slide or under the handbrake, not in an ordinary bend', () => {
  expect(tyreSlip({ speed: 20, lateralSpeed: 1.2 })).toBe(0); expect(tyreSlip({ speed: 15, lateralSpeed: 6 })).toBeGreaterThan(.7);
  expect(tyreSlip({ speed: 18 }, true)).toBeGreaterThan(.7); expect(tyreSlip({ speed: 0 }, true)).toBe(0);
});
it('raises dust off earth by speed, less off grass, spray in the wet, and smoke on a road only in a slide', () => {
  const puffs = (surface: TyreGround, speed: number, wet = 0, slip = 0, share = 1) => { const dust = createWheelDust(() => .5), out = []; for (let i = 0; i < 120; i++) out.push(...dust.step({ x: 0, y: .13, z: 0, yaw: 0, speed }, { surface, wet, slip }, 1 / 60, share)); return out; };
  expect(puffs('earth', 18).length).toBeGreaterThan(puffs('earth', 7).length); expect(puffs('grass', 18).length).toBeLessThan(puffs('earth', 18).length); expect(puffs('grass', 18).length).toBeGreaterThan(10);
  expect(puffs('hard', 18)).toHaveLength(0); expect(puffs('hard', 18, 0, .8).length).toBeGreaterThan(20); expect(puffs('earth', 0)).toHaveLength(0); expect(puffs('earth', 18, 0, 0, 0)).toHaveLength(0);
  const spray = puffs('hard', 18, .8); expect(spray.length).toBeGreaterThan(20); expect(spray[0].colour).not.toBe(puffs('earth', 18)[0].colour); expect(spray[0].life).toBeLessThan(1);
  // Off the back wheels of a car facing -z, and low enough, slowed by the air as the smoke pool slows it, to pass under the camera behind it.
  for (const p of puffs('earth', 18)) { expect(p.z).toBeGreaterThan(1.4); expect(Math.abs(p.x)).toBeGreaterThan(.8); expect(p.y + p.vy * (1 - Math.exp(-1.1 * p.life)) / 1.1 + (p.size + p.grow * 3) / 2).toBeLessThan(3.2); }
  // Never more at once than the pool has room for, however slow the frame.
  expect(createWheelDust().step({ x: 0, y: 0, z: 0, yaw: 0, speed: 20 }, { surface: 'earth', wet: 0, slip: 1 }, 2).length).toBeLessThanOrEqual(12);
});
it('tells grass and earth from paving by the colour they are painted, in the material or in the vertices', () => {
  const read = (colour: string, name = '', painted?: string) => {
    const geometry = new THREE.PlaneGeometry(), material = new THREE.MeshStandardMaterial({ color: painted ? '#ffffff' : colour, vertexColors: !!painted, name });
    if (painted) { const c = new THREE.Color(painted); geometry.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [c.r, c.g, c.b]), 3)); }
    return tyreGround({ object: new THREE.Mesh(geometry, material), face: { a: 0, b: 1, c: 2, normal: new THREE.Vector3(0, 1, 0), materialIndex: 0 } });
  };
  // Lawns, roads and paving as the districts have them.
  for (const lawn of ['#7d9761', '#8e9d70', '#829767', '#91a477']) { expect(read(lawn)).toBe('grass'); expect(read('', '', lawn)).toBe('grass'); }
  for (const hard of ['#575d60', '#b6b5af', '#c6bfae', '#c9c2b0', '#ddd6c4', '#cdbfa4', '#a39d8e']) expect(read(hard)).toBe('hard');
  expect(read('#8a6b48')).toBe('earth'); expect(read('#e8dcc0', 'beach sand')).toBe('earth'); expect(tyreGround(null)).toBe('hard');
});
