import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { validArenaInput, validArenaSnapshot } from './arena-runtime';
import { TDM_AREAS } from './arena-match';
import { fromBehind, KNIFE, knifeReach, knifeStroke } from './knife';
import { createSceneCover } from './scene-cover';

const AHEAD = { x: 0, y: 0, z: -1 };
/** Me at the origin looking down -z, and somebody `gap` metres on, facing `yaw` (0 is away from me). */
function pair(gap: number, yaw: number, { parts = [] as THREE.Object3D[], armor = 0 } = {}) {
  const scene = new THREE.Scene(); parts.forEach(p => scene.add(p)); scene.updateMatrixWorld(true);
  const bounds = { minX: -60, maxX: 60, minZ: -60, maxZ: 60 };
  const environment: ArenaEnvironment = { bounds, spawns: [{ x: 0, z: 0 }, { x: 0, z: -gap }], move: p => p, endless: true };
  const arena = createArena([], 0, 'mixed', environment, undefined, undefined, createSceneCover(scene).distance);
  const see = (id: string) => arena.snapshot().actors.find(a => a.id === id)!;
  arena.addPlayer('a', 'A', armor); arena.addPlayer('b', 'B', armor);
  const me = see('a').z > see('b').z ? 'a' : 'b', you = me === 'a' ? 'b' : 'a';
  const play = (extra = {}) => { arena.setInput(me, { ...see(me), yaw: 0, weapon: 0, playing: true, knife: false, ...extra }); arena.setInput(you, { ...see(you), yaw, weapon: 0, playing: true }); };
  const run = (seconds: number, extra = {}) => { for (let t = 0; t < seconds - 1e-9; t += .05) { play(extra); arena.step(.05); } };
  run(6);
  return { arena, me: () => see(me), you: () => see(you), run, stab: (ray = AHEAD) => arena.stab(me, see(me), ray), shoot: () => arena.shoot(me, see(me), AHEAD, 0) };
}
const wall = (material: string, depth: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(6, 6, depth), new THREE.MeshStandardMaterial({ name: material })); m.position.set(0, 1, -z); return m; };

describe('where a jab reaches', () => {
  const at = (x: number, z: number, yaw = 0) => ({ x, y: 1.75, z, yaw });
  it('is arm\'s length, and only ahead', () => {
    expect(knifeReach(at(0, 0), AHEAD, at(0, -1.9))).toBeCloseTo(1.9); expect(knifeReach(at(0, 0), AHEAD, at(0, -2.1))).toBe(Infinity);
    expect(knifeReach(at(0, 0), AHEAD, at(1.5, 0))).toBe(Infinity); expect(knifeReach(at(0, 0), AHEAD, at(0, 1.5))).toBe(Infinity); expect(knifeReach(at(0, 0), AHEAD, at(.6, -1.5))).toBeLessThan(2);
  });
  it('finds somebody lying at your feet, but not on the floor above', () => {
    expect(knifeReach(at(0, 0), { x: 0, y: -1, z: 0 }, { x: 0, y: .4, z: -.2, prone: true })).toBeLessThan(2); expect(knifeReach(at(0, 0), AHEAD, { x: 0, y: 5.75, z: -.5 })).toBe(Infinity);
  });
  it('tells a back from a front and a side', () => {
    expect(fromBehind({ x: 0, z: 0 }, at(0, -1.5, 0))).toBe(true); expect(fromBehind({ x: 0, z: 0 }, at(0, -1.5, Math.PI))).toBe(false); expect(fromBehind({ x: 0, z: 0 }, at(0, -1.5, Math.PI / 2))).toBe(false);
    expect(fromBehind({ x: 0, z: 0 }, at(0, -1.5, Math.PI / 4))).toBe(true);
    expect(knifeStroke(at(0, 0), AHEAD, at(0, -1.5, 0))).toBe('back'); expect(knifeStroke(at(0, 0), AHEAD, at(0, -1.5, Math.PI))).toBe('front'); expect(knifeStroke(at(0, 0), AHEAD, at(0, -3))).toBeNull();
  });
});
describe('a jab in a match', () => {
  it('takes two from the front, armour or none', () => {
    for (const armor of [0, 150]) {
      const p = pair(1.5, Math.PI, { armor }), first = p.stab();
      expect(first).toMatchObject({ killed: false, damage: 50 }); expect(p.you().health).toBe(50); expect(p.you().armor).toBe(armor);
      p.run(KNIFE.interval); expect(p.stab().killed).toBe(true); expect(p.you().alive).toBe(false); expect(p.me().kills).toBe(1);
    }
  });
  it('takes one from behind, armour or none, and drops the body where it stood', () => {
    for (const armor of [0, 150]) { const p = pair(1.5, 0, { armor }); expect(p.stab().killed).toBe(true); expect(p.me().stabs).toEqual({ count: 1, back: true }); expect(p.you().overkill).toBeUndefined(); expect(p.arena.snapshot().feed.at(-1)?.text ?? '').toContain('eliminated'); }
  });
  it('does not reach further than an arm, or through anything, thin or thick', () => {
    expect(pair(2.6, 0).stab().hitId).toBeNull();
    for (const part of [wall('wood', .1, .8), wall('concrete', .3, .8)]) expect(pair(1.6, 0, { parts: [part] }).stab().hitId).toBeNull();
  });
  it('cannot be hurried', () => { const p = pair(1.5, Math.PI); p.stab(); p.run(.3); expect(p.stab().hitId).toBeNull(); expect(p.me().stabs?.count).toBe(1); expect(p.you().health).toBe(50); });
  it('keeps the gun quiet for a moment after, and for as long as the knife is out', () => {
    const p = pair(1.5, Math.PI), shots = () => p.me().shots;
    p.stab(); p.shoot(); expect(shots()).toBe(0); p.run(KNIFE.recover); p.shoot(); expect(shots()).toBe(1);
    p.run(1, { knife: true }); expect(p.me().knife).toBe(true); p.shoot(); expect(shots()).toBe(1);
    p.run(.1); expect(p.me().knife).toBeUndefined(); p.shoot(); expect(shots()).toBe(2);
  });
  it('is told to every screen, within bounds', () => {
    const p = pair(1.5, 0); p.run(.1, { knife: true }); p.stab(); expect(p.me()).toMatchObject({ knife: true, stabs: { count: 1, back: true } });
    const match = createArena([], 2), plain = match.snapshot(), as = (extra: object) => ({ ...plain, actors: plain.actors.map((a, n) => n ? a : { ...a, ...extra }) });
    expect(validArenaSnapshot(as({ knife: true, stabs: { count: 3, back: true } }))).toBe(true);
    for (const extra of [{ knife: false }, { stabs: { count: 0 } }, { stabs: { count: 1, back: false } }, { stabs: 3 }]) expect(validArenaSnapshot(as(extra))).toBe(false);
    const input = { x: 0, y: 1.75, z: 0, yaw: 0, pitch: 0, weapon: 0, playing: true }; expect(validArenaInput({ ...input, knife: true })).toBe(true); expect(validArenaInput({ ...input, knife: 1 })).toBe(false);
  });
});
describe('teammates and bots', () => {
  const bounds = { minX: -60, maxX: 60, minZ: -60, maxZ: 60 };
  it('makes a teammate jump and takes nothing off them', () => {
    const area = TDM_AREAS[0], arena = createArena([], 0, 'mixed', { bounds: area.bounds, teamDeathmatch: area, spawns: [...area.spawns.alpha, ...area.spawns.bravo], move: (p, dx, dz) => ({ x: p.x + dx, z: p.z + dz }), passive: true });
    arena.addPlayer('me', 'Me'); const see = (id: string) => arena.snapshot().actors.find(a => a.id === id)!, team = see('me').team;
    for (let t = 0; t < 120; t++) { arena.setInput('me', { ...see('me'), weapon: 0, playing: true }); arena.step(.05); }
    const mate = arena.snapshot().actors.filter(a => a.team === team && a.id !== 'me').sort((a, b) => Math.hypot(a.x - see('me').x, a.z - see('me').z) - Math.hypot(b.x - see('me').x, b.z - see('me').z))[0];
    // Up to the nearest teammate, a step at a time.
    for (let t = 0; t < 400; t++) { const m = see('me'), to = see(mate.id), d = Math.hypot(to.x - m.x, to.z - m.z); if (d < 1.4) break; arena.setInput('me', { ...m, x: m.x + (to.x - m.x) / d * .2, z: m.z + (to.z - m.z) / d * .2, weapon: 0, playing: true }); arena.step(.05); }
    const m = see('me'), to = see(mate.id), d = Math.hypot(to.x - m.x, to.z - m.z), before = to.health + to.armor; expect(d).toBeLessThan(1.6);
    expect(arena.stab('me', m, { x: (to.x - m.x) / d, y: 0, z: (to.z - m.z) / d }).hitId).toBeNull();
    expect(see(mate.id).health + see(mate.id).armor).toBe(before); expect(see(mate.id).jolt).toBeDefined();
  });
  it('has a bot jab at somebody in arm\'s reach whose back is turned', () => {
    let stabbed = false;
    for (const spot of [1.2, 1.6]) {
      const arena = createArena([], 1, 'mixed', { bounds, spawns: [{ x: 0, z: 0 }, { x: 0, z: -spot }], move: p => p } as ArenaEnvironment); arena.addPlayer('me', 'Me'); arena.setPlayerHealthMultiplier('me', 10);
      const see = (bot: boolean) => arena.snapshot().actors.find(a => a.bot === bot)!;
      for (let t = 0; t < 400 && !stabbed; t++) { const me = see(false), bot = see(true); arena.setInput('me', { ...me, x: bot.x, z: bot.z - 1.2, yaw: 0, weapon: 0, playing: true }); arena.step(.05); stabbed = !!see(true).stabs; }
    }
    expect(stabbed).toBe(true);
  });
});
