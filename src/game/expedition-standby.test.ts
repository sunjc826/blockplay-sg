import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApproach, createExpeditionStandby, createFramePace, nearestBorder, standbyBudget, standbySuits } from './expedition-standby';
import { WORLD_GATEWAYS } from './world-zones';
import type { FpsEngineOptions } from './fps-engine';

/** An engine that takes `STEPS` steps, and each step a while. */
const STEPS = 40;
vi.mock('./fps-engine', () => ({
  fpsEngineSteps: function* (_host: unknown, _hud: unknown, options: { fail?: boolean }) {
    for (let i = 0; i < STEPS; i++) { const until = performance.now() + 1; while (performance.now() < until); if (options.fail && i === 20) throw new Error('no'); yield 'piece'; }
    return { waiting: true, putAway: function* () {} };
  },
}));
afterEach(() => { vi.restoreAllMocks(); });
const gateway = WORLD_GATEWAYS.find(g => g.border)!;
const standbyWith = (options: object = {}) => createExpeditionStandby<object>({ kit: () => gateway, dress: function* () {}, options: () => ({ host: null as never, onHud: () => {}, options: options as FpsEngineOptions }) });
describe('a player at the border before the district beyond it is ready', () => {
  it('has the rest of it done there, without beginning again', async () => {
    const standby = standbyWith(); standby.frame(gateway.from, gateway.position, true);
    expect(standby.ready(gateway.to)).toBe(false);
    const mark = vi.spyOn(performance, 'mark'); await standby.finish(gateway.to);
    expect(mark).not.toHaveBeenCalledWith('blockplay-standby:start');
    expect(standby.finish(gateway.to)).toBeNull(); expect(standby.take(gateway.to)).toMatchObject({ waiting: true }); standby.dispose();
  });
  it('gets the ordinary load when nothing was under way, or it failed, or was dropped', async () => {
    const idle = standbyWith(); expect(idle.finish(gateway.to)).toBeNull();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const failing = standbyWith({ fail: true }); failing.frame(gateway.from, gateway.position, true); await failing.finish(gateway.to);
    expect(failing.finish(gateway.to)).toBeNull(); expect(failing.take(gateway.to)).toBeNull();
    const dropped = standbyWith(); dropped.frame(gateway.from, gateway.position, true); const waiting = dropped.finish(gateway.to); dropped.drop(); await waiting;
    expect(dropped.take(gateway.to)).toBeNull();
  });
  it('has it begun on the start screen, but not while this district is still loading', () => {
    const standby = standbyWith(), mark = vi.spyOn(performance, 'mark'), begun = () => mark.mock.calls.filter(([name]) => name === 'blockplay-standby:start').length;
    standby.frame(gateway.from, gateway.position, false, false); expect(begun()).toBe(0);
    standby.frame(gateway.from, gateway.position, false, true); expect(begun()).toBe(1); standby.dispose();
  });
  it('is left alone while the view comes down to the player, and taken up again on landing', () => {
    const standby = standbyWith(); let steps = 0; const spent = () => { const now = performance.now(); return () => performance.now() - now; };
    let took = spent(); for (let i = 0; i < 20; i++) standby.frame(gateway.from, gateway.position, true, true, true); expect(took()).toBeLessThan(1);
    // Two frames are the player's own after a step that ran over, so it is given several.
    took = spent(); while (!standby.longest().length && steps++ < 400) standby.frame(gateway.from, gateway.position, true, true); expect(took()).toBeGreaterThan(1); standby.dispose();
  });
});
describe('the district waiting beyond a border', () => {
  it('is the one across the nearest border that can be walked through', () => {
    for (const gateway of WORLD_GATEWAYS.filter(g => g.border)) {
      const near = nearestBorder(gateway.from, gateway.position)!;
      expect(near.metres).toBe(0); expect(near.gateway.to).toBe(gateway.to);
    }
    const without = WORLD_GATEWAYS.find(g => !WORLD_GATEWAYS.some(other => other.from === g.from && other.border));
    if (without) expect(nearestBorder(without.from, without.position)).toBeNull();
  });
  it('is given more of each frame as the player nears its border, and less on a faster screen', () => {
    expect(standbyBudget(2, true)).toBeGreaterThan(standbyBudget(20, true));
    expect(standbyBudget(20, false)).toBeGreaterThan(standbyBudget(2, true));
    for (const seconds of [2, 8, 20]) expect(standbyBudget(seconds, true, 7)).toBeLessThan(standbyBudget(seconds, true, 16.7));
    expect(standbyBudget(20, true, 7)).toBeLessThan(2);
  });
  it('hurries only for a player who is coming, not one who has just walked away from it', () => {
    const gateway = WORLD_GATEWAYS.find(g => g.border)!, seconds = createApproach();
    expect(seconds(gateway, 20, 0)).toBe(Infinity);
    expect(seconds(gateway, 17, 500)).toBeCloseTo(17 / 6, 5);
    expect(seconds(gateway, 20, 1000)).toBe(Infinity); expect(seconds(gateway, 20, 1500)).toBe(Infinity);
  });
  it('goes by the screen’s own rate and not by a frame that was held up', () => {
    const pace = createFramePace(); let now = 0, frame = 0;
    for (let i = 0; i < 30; i++) frame = pace(now += i % 6 === 5 ? 90 : 7);
    expect(frame).toBeCloseTo(7, 5);
  });
  it('is not asked of phones or of devices short of memory', () => {
    expect(standbySuits({ coarse: false, memory: 8 })).toBe(true); expect(standbySuits({ coarse: false })).toBe(true);
    expect(standbySuits({ coarse: true, memory: 8 })).toBe(false); expect(standbySuits({ coarse: false, memory: 4 })).toBe(false);
  });
});
