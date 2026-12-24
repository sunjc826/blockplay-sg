import { describe, expect, it } from 'vitest';
import { createStepRunner, takeAllSteps, type Steps } from './district-standby';

function* counting(to: number, log: string[] = [], word?: string): Steps<number> {
  try { for (let i = 0; i < to; i++) { log.push(String(i)); yield word; } return to; } finally { log.push('end'); }
}
const ticking = (each: number) => { let at = 0; return () => (at += each); };

describe('building a district ahead', () => {
  it('takes every step at once for an ordinary load', () => {
    const log: string[] = [];
    expect(takeAllSteps(counting(3, log))).toBe(3);
    expect(log).toEqual(['0', '1', '2', 'end']);
  });
  it('stops at its budget and carries on the next time', async () => {
    const log: string[] = [], runner = createStepRunner(ticking(1)), done = runner.run(counting(20, log));
    runner.tick(4); const first = log.length;
    expect(first).toBeGreaterThan(0); expect(first).toBeLessThan(20);
    while (!runner.idle) runner.tick(4);
    expect(await done).toBe(20);
  });
  it('waits for the next frame when a step asks to', () => {
    const log: string[] = [], runner = createStepRunner(ticking(1)); void runner.run(counting(5, log, 'frame'));
    runner.tick(100); expect(log).toEqual(['0']);
    runner.tick(100); expect(log).toEqual(['0', '1']);
  });
  it('settles only while there is time to', () => {
    const log: string[] = [], runner = createStepRunner(ticking(1)); void runner.run(counting(5, log, 'settle'));
    runner.tick(100); expect(log).toEqual(['0']);
    runner.tick(100, true); expect(log.at(-1)).toBe('end');
  });
  it('lets go of half-done work, and reports work that fails', async () => {
    const log: string[] = [], runner = createStepRunner(ticking(1)); void runner.run(counting(50, log));
    runner.tick(3); runner.stop(); expect(log.at(-1)).toBe('end'); expect(runner.idle).toBe(true);
    const other = createStepRunner(ticking(1)), failed = other.run((function* (): Steps { yield; throw new Error('no'); })());
    other.tick(100); await expect(failed).rejects.toThrow('no');
  });
});
