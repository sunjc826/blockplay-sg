import { expect, it } from 'vitest';
import { reloadLength } from './fps-rules';
import { gunHold, wallHold } from './weapon-hold';
import { WALL_PRESS } from './viewmodel-wall-press';

const SAR = 'sar21-inspired', AXES = ['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const;

it('leaves every other gun at arm\'s length, whatever the hands are doing', () => {
  const rest = gunHold('cis50-inspired');
  expect(rest).toEqual({ x: .20, y: -.32, z: -.78, pitch: 0, yaw: 0, roll: 0 });
  expect(gunHold('cis50-inspired', { reload: .4 })).toEqual(rest); expect(gunHold('cis50-inspired', { inspect: .4 })).toEqual(rest); expect(gunHold('cis50-inspired', { ready: .4 })).toEqual(rest);
  expect(wallHold('cis50-inspired').z).toBe(WALL_PRESS.back);
});

it('starts and ends every job at the carry, without a jump on the way', () => {
  const rest = gunHold(SAR);
  for (const job of [{ job: 'reload', empty: false }, { job: 'reload', empty: true }, { job: 'inspect', empty: false }, { job: 'ready', empty: false }]) {
    const at = (p: number) => gunHold(SAR, { [job.job]: p, empty: job.empty }), ends = job.job === 'ready' ? [1] : [0, 1];
    for (const end of ends) for (const axis of AXES) expect(at(end)[axis], `${job.job} ${axis} at ${end}`).toBeCloseTo(rest[axis], 6);
    for (let p = 0; p < 1; p += .005) for (const axis of AXES) expect(Math.abs(at(p + .005)[axis] - at(p)[axis]), `${job.job} ${axis} at ${p.toFixed(3)}`).toBeLessThan(.03);
  }
});

it('brings the SAR 21 up and across while its magazine is out, unless it is rested on something', () => {
  const rest = gunHold(SAR);
  for (const empty of [false, true]) {
    const out = gunHold(SAR, { reload: .4 / reloadLength(empty), empty });
    expect(out.y).toBeGreaterThan(rest.y + .1); expect(out.z).toBeLessThan(rest.z - .1); expect(out.yaw).toBeGreaterThan(.15);
    expect(gunHold(SAR, { reload: .4 / reloadLength(empty), empty, free: 0 })).toEqual(rest);
  }
});

it('does not pull a gun already at the chest back through the eye at a wall', () => {
  expect(gunHold(SAR).z + wallHold(SAR).z).toBeLessThan(-.4);
});
