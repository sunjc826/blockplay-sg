import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createArena } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { createRegionMovement } from './region-collision';
import { advanceGesture, createGestureHold, createGestureViewmodel, startGesture } from './gesture-viewmodel';
import { answerTo, GESTURE, GESTURE_IDS, GESTURE_SECONDS, validGesture } from './gestures';
import { CALLOUT_PAGES } from './player-callouts';
import type { TeamDeathmatchArea } from './arena-match';

const bounds = { minX: -200, maxX: 200, minZ: -200, maxZ: 200 };
/** Two sides too far apart to meet, so nothing but the gesture happens. */
function field(foesAt = 150) {
  const line = (z: number) => [-6, -2, 2, 6, 10, 14].map(x => ({ x, z }));
  const area = { id: 'smith-street', region: 'chinatown', name: 'Field', detail: '', bounds, spawns: { alpha: line(0), bravo: line(foesAt) }, patrols: [{ x: 0, z: 0 }] } as unknown as TeamDeathmatchArea;
  const env = { bounds, move: createRegionMovement(bounds).move, spawns: [...area.spawns.alpha, ...area.spawns.bravo], teamDeathmatch: area };
  const a = createArena([], 0, 'mixed', env, undefined, undefined, () => Infinity);
  a.addPlayer('me', 'Me', 0, 0, [{ damage: 20, interval: .1, capacity: 30, reload: 1 }]);
  a.preparePlayer('me'); for (let i = 0; i < 80; i++) a.step(.05);
  const me = () => a.snapshot().actors.find(x => x.id === 'me')!, run = (s: number, each?: () => void) => { for (let t = 0; t < s; t += .05) { a.step(.05); each?.(); } };
  return { a, env, me, run };
}
describe('gestures', () => {
  it('are on the wheel, one slot each', () => {
    expect(CALLOUT_PAGES.find(p => p.id === 'gestures')!.callouts.map(c => c.gesture)).toEqual(GESTURE_IDS);
  });
  it('show on whoever makes one, without a word, and end by themselves', () => {
    const { a, env, me, run } = field(); const said = a.snapshot().barks?.length ?? 0;
    expect(a.callout('me', 'salute')).toMatchObject({ callout: 'salute' }); expect(me().gesture).toMatchObject({ id: 'salute' });
    expect((a.snapshot().barks ?? []).filter(b => b.actor === 'me')).toHaveLength(0); void said;
    expect(validArenaSnapshot(a.snapshot(), env)).toBe(true);
    expect(a.callout('me', 'wave')).toBeNull();
    run(GESTURE_SECONDS.salute + .1); expect(me().gesture).toBeUndefined();
  });
  it('get the same back from one teammate who can see it, and a thumbs up for sitting down', () => {
    for (const [callout, id] of [['wave', 'wave'], ['salute', 'salute'], ['sit-down', 'sit']] as const) {
      const { a, me, run } = field(), back = new Map<string, string>(); expect(a.snapshot().actors.some(x => x.bot && x.team === me().team && Math.hypot(x.x - me().x, x.z - me().z) < GESTURE.mate)).toBe(true);
      a.callout('me', callout); run(1.6, () => { for (const x of a.snapshot().actors) if (x.bot && x.gesture) back.set(x.id, x.gesture.id); });
      expect([...back.values()], callout).toEqual([answerTo(id)]);
    }
  });
  it('whoever answers turns to face them', () => {
    const { a, me, run } = field(); let facing = -1;
    a.callout('me', 'wave'); run(2.6, () => { for (const x of a.snapshot().actors) if (x.bot && x.gesture) { const p = me(), d = Math.hypot(p.x - x.x, p.z - x.z); facing = Math.max(facing, (-(p.x - x.x) * Math.sin(x.yaw) - (p.z - x.z) * Math.cos(x.yaw)) / d); } });
    expect(facing).toBeGreaterThan(.95);
  });
  it('sitting lasts until they get up or move off', () => {
    const { a, me, run } = field(); const spot = me();
    const input = (y: number, dx = 0) => a.setInput('me', { x: spot.x + dx, y, z: spot.z, yaw: 0, pitch: 0, prone: false, weapon: 0, playing: true, reloading: false } as never);
    a.callout('me', 'sit-down'); run(6, () => input(1.15)); expect(me().gesture?.id).toBe('sit');
    run(.6, () => input(1.75)); expect(me().gesture).toBeUndefined();
    run(1.5, () => input(1.75)); a.callout('me', 'sit-down'); run(2, () => input(1.15)); expect(me().gesture?.id).toBe('sit');
    let dx = 0; run(1, () => input(1.15, dx = Math.min(1, dx + .06))); expect(me().gesture).toBeUndefined();
  });
  it('end when the gun is fired', () => {
    const { a, me, run } = field(); const p = me();
    a.setInput('me', { x: p.x, y: p.y, z: p.z, yaw: 0, pitch: 0, prone: false, weapon: 0, playing: true, reloading: false } as never); run(.1);
    a.callout('me', 'wave'); expect(me().gesture?.id).toBe('wave');
    a.shoot('me', p, { x: 0, y: 0, z: 1 }, 0); run(.1); expect(me().shots).toBe(1); expect(me().gesture).toBeUndefined();
  });
  it('are checked in a state from the host', () => {
    expect(validGesture({ id: 'wave', at: 3 }, 3)).toBe(true);
    for (const bad of [null, 'wave', { id: 'moon', at: 1 }, { id: 'wave' }, { id: 'wave', at: 9 }, { id: 'wave', at: NaN }]) expect(validGesture(bad, 3)).toBe(false);
  });
});
describe('the player\'s own hand', () => {
  it('comes up as the gun goes down, and both go back', () => {
    const view = createGestureViewmodel(new THREE.Group());
    for (const id of GESTURE_IDS) {
      const hold = createGestureHold(); expect(view.update(hold)).toBe(0); expect(view.root.visible).toBe(false);
      startGesture(hold, id); for (let i = 0; i < 20; i++) advanceGesture(hold, true, .02);
      expect(view.update(hold)).toBe(1); expect(view.root.visible).toBe(id !== 'sit');
      for (let i = 0; i < 20; i++) advanceGesture(hold, false, .02);
      expect(hold.id).toBeNull(); expect(view.update(hold)).toBe(0); expect(view.root.visible).toBe(false);
    }
    view.dispose();
  });
});
