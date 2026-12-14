import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { bakeBounce, bounceAt, bounceDirections, createBounceTracer, fromHalf, toHalf, BOUNCE_RAYS } from './bounce-bake';
import { bounceInput } from './bounce-volume';
import { collectNightBlockers, type NightBlocker } from './night-exposure';
import { buildMarinaScene } from './marina-scene';

function box(min: [number, number, number], max: [number, number, number], albedo: [number, number, number], transmission = 0): NightBlocker {
  const b = new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max));
  return { box: b, local: b.clone(), inverse: new THREE.Matrix4(), transmission, albedo };
}
const bounds = new THREE.Box3(new THREE.Vector3(-40, 0, -40), new THREE.Vector3(40, 30, 40));
const lum = (c: readonly number[]) => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
// A wall along z at x = 10..12, 20 m tall; the sun low in the west lights its west face.
const wall = (albedo: [number, number, number]) => [box([10, 0, -30], [12, 20, 30], albedo)];
const west = { x: -.8, y: .6, z: 0 }, east = { x: .8, y: .6, z: 0 };
const bake = (blockers: NightBlocker[], sun: { x: number; y: number; z: number }) => { const input = bounceInput(blockers, bounds, 20, 20, sun); return { input, out: bakeBounce(input) }; };

describe('bounce bake', () => {
  it('stores light as half floats', () => {
    for (const v of [0, 1e-6, .001, .0371, .5, 1, 3.75]) expect(fromHalf(toHalf(v))).toBeCloseTo(v, v < .01 ? 6 : 3);
  });
  it('spreads its rays evenly', () => {
    const d = bounceDirections(), sum = [0, 0, 0];
    for (let i = 0; i < BOUNCE_RAYS; i++) { expect(Math.hypot(d[i * 3], d[i * 3 + 1], d[i * 3 + 2])).toBeCloseTo(1, 5); for (let a = 0; a < 3; a++) sum[a] += d[i * 3 + a]; }
    for (const s of sum) expect(Math.abs(s)).toBeLessThan(.5);
  });
  it('finds the first face a ray meets, and its normal', () => {
    const tracer = createBounceTracer(bounceInput([...wall([.5, .5, .5]), box([20, 0, -30], [22, 20, 30], [.5, .5, .5])], bounds, 20, 20, west).boxes);
    expect(tracer.nearest(0, 2, 0, 1, 0, 0, 100)).toBe(true);
    expect(tracer.found.t).toBeCloseTo(10, 4); expect(tracer.found.nx).toBeCloseTo(-1, 4);
    expect(tracer.nearest(0, 2, 0, -1, 0, 0, 100)).toBe(false);
    expect(tracer.through(0, 2, 0, 1, 0, 0, 100)).toBe(0); expect(tracer.through(0, 2, 0, -1, 0, 0, 100)).toBe(1);
    expect(tracer.inside(11, 5, 0)).toBe(true); expect(tracer.inside(5, 5, 0)).toBe(false);
  });
  it('lights the shade beside a sunlit wall, from the wall\'s side', () => {
    const { input, out } = bake(wall([.7, .7, .7]), west), p = { x: 6, y: 2.5, z: 0 };
    const towards = bounceAt(out, input, p, { x: -1, y: 0, z: 0 }), away = bounceAt(out, input, p, { x: 1, y: 0, z: 0 });
    // A face looking at the lit wall gets more than one with its back to it.
    expect(lum(away)).toBeGreaterThan(lum(towards) * 1.5);
    expect(lum(away)).toBeGreaterThan(.05); expect(lum(away)).toBeLessThan(.8);
  });
  it('gives a shaded wall only what the ground sends up', () => {
    const lit = bake(wall([.7, .7, .7]), west), shaded = bake(wall([.7, .7, .7]), east), p = { x: 6, y: 2.5, z: 0 }, n = { x: 1, y: 0, z: 0 };
    expect(lum(bounceAt(lit.out, lit.input, p, n))).toBeGreaterThan(lum(bounceAt(shaded.out, shaded.input, p, n)) * 1.4);
  });
  it('carries the colour of what the light came off', () => {
    const { input, out } = bake(wall([.7, .1, .1]), west), c = bounceAt(out, input, { x: 6, y: 2.5, z: 0 }, { x: 1, y: 0, z: 0 });
    expect(c[0]).toBeGreaterThan(c[1] * 1.3); expect(c[0]).toBeGreaterThan(c[2] * 1.3);
  });
  it('never returns more light than arrived', () => {
    // Inside a white-walled court every pass adds less: the sum stays under what the sun put in.
    const court = [box([-22, 0, -20], [-20, 20, 20], [.8, .8, .8]), box([20, 0, -20], [22, 20, 20], [.8, .8, .8]), box([-20, 0, -22], [20, 20, -20], [.8, .8, .8]), box([-20, 0, 20], [20, 20, 22], [.8, .8, .8])];
    const { input, out } = bake(court, { x: 0, y: 1, z: 0 });
    for (const n of [{ x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }]) expect(lum(bounceAt(out, input, { x: 0, y: 2.5, z: 0 }, n))).toBeLessThan(1);
    expect(lum(bounceAt(out, input, { x: 0, y: 2.5, z: 0 }, { x: 0, y: -1, z: 0 }))).toBeGreaterThan(.1);
  });
  it('bakes Marina Bay in a few seconds', () => {
    const world = buildMarinaScene(), blockers = collectNightBlockers(world.scene), all = new THREE.Box3();
    for (const b of blockers) all.union(b.box);
    all.expandByScalar(4);
    const width = Math.ceil((all.max.x - all.min.x) / 4), depth = Math.ceil((all.max.z - all.min.z) / 4);
    const start = performance.now(), out = bakeBounce(bounceInput(blockers, all, width, depth, { x: .5, y: .7, z: .3 })), ms = performance.now() - start;
    console.log(`marina bounce bake: ${Math.round(ms)} ms, ${out.rays} rays, ${out.hits} hits, ${blockers.length} boxes`);
    expect(out.hits).toBeGreaterThan(out.rays * .3);
    let brightest = 0; for (let i = 0; i < out.mean.length; i += 4) brightest = Math.max(brightest, fromHalf(out.mean[i]));
    expect(brightest).toBeGreaterThan(.1); expect(brightest).toBeLessThan(1);
    world.dispose?.();
  }, 120000);
});
