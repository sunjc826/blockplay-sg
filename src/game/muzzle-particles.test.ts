import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { advanceBurst, burstWidth, emitBurst, MAX_BURST, PICTURES, SHAPE_MOTION, type BurstParticle, type BurstShot } from './muzzle-particles';

const shot = (over: Partial<BurstShot> = {}): BurstShot => ({ at: new THREE.Vector3(1, 1.5, -2), right: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), ahead: new THREE.Vector3(0, 0, -1), carry: { x: 0, y: 0, z: 0 }, power: 1.1, size: 1, aimed: 0, reduced: false, ...over });
const seeded = (seed = 7) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const of = (pool: BurstParticle[], kind: string) => pool.filter(p => p.kind === kind);
const fire = (over?: Partial<BurstShot>, seed?: number) => { const pool: BurstParticle[] = []; emitBurst(pool, shot(over), seeded(seed)); return pool; };
/** How much of the view its fire and shapes cover, summed over their lives. */
const cover = (pool: BurstParticle[]) => pool.filter(p => p.kind !== 'spark').reduce((n, p) => n + burstWidth(p, .5) ** 2 * p.alpha * p.life, 0);

describe('what a shot throws from the muzzle', () => {
  it('leaves forwards, slows, and is gone within a second', () => {
    const pool = fire({ shape: 'snowflake' }); expect(of(pool, 'flame').length).toBeGreaterThan(8); expect(of(pool, 'shape')).toHaveLength(6);
    for (const p of pool) expect(p.vz).toBeLessThan(0);
    const speed = Math.max(...of(pool, 'flame').map(p => Math.hypot(p.vx, p.vy, p.vz))); advanceBurst(pool, .04); expect(Math.max(...of(pool, 'flame').map(p => Math.hypot(p.vx, p.vy, p.vz)))).toBeLessThan(speed * .7);
    for (let i = 0; i < 60; i++) advanceBurst(pool, 1 / 60); expect(pool).toHaveLength(0);
  });
  it('is never the same twice, and moves off with whoever fired', () => {
    expect(fire({}, 3).map(p => p.vx)).not.toEqual(fire({}, 4).map(p => p.vx));
    const still = fire(), walking = fire({ carry: { x: 3, y: 0, z: 0 } }); walking.forEach((p, i) => expect(p.vx - still[i].vx).toBeCloseTo(3, 6));
  });
  it('is small through a suppressor, and gets out of the way when aimed', () => {
    for (const shape of [undefined, 'snowflake', 'peppermint', 'bow', 'star', 'coin', 'orange', 'tart', 'paper', 'ketupat', 'lapis', 'songket', 'flame', 'shell', 'mosaic', 'vanda', 'washing', 'coil', 'marigold', 'paisley', 'feather', 'grin', 'skull', 'bat', 'petal'] as const) {
      const mean = (over: Partial<BurstShot>) => { let n = 0; for (let s = 1; s <= 40; s++) n += cover(fire({ shape, ...over }, s * 31)); return n / 40; }, open = mean({});
      expect(mean({ size: .1 }), shape).toBeLessThan(open * .25); expect(mean({ aimed: 1 }), shape).toBeLessThan(open * .5); expect(mean({ reduced: true }), shape).toBeLessThan(open * .8);
    }
  });
  it('has a picture for every shape, within the room its code has for them', () => {
    const cells = (Object.keys(SHAPE_MOTION) as (keyof typeof SHAPE_MOTION)[]).map(shape => of(fire({ shape }), 'shape')[0].cell); expect(new Set(cells).size).toBe(cells.length); expect(Math.min(...cells)).toBe(0); expect(Math.max(...cells)).toBeLessThan(PICTURES);
  });
  it('never holds more than its pool, however long the trigger is held', () => {
    const pool: BurstParticle[] = [], random = seeded(); for (let i = 0; i < 200; i++) { emitBurst(pool, shot({ shape: 'star', size: 1.3 }), random); advanceBurst(pool, .02); expect(pool.length).toBeLessThanOrEqual(MAX_BURST); }
  });
});
