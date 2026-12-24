import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment, type ArenaSimulation, type ArenaWeapon } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { variantSpec } from './armory-state';
import { itemById } from './armory-catalog';
import { FPS_WEAPONS } from './fps-rules';
import { createSceneCover } from './scene-cover';

const FAMILY = 4, gun = variantSpec(itemById('cis50-summit')!)!, find = (arena: ArenaSimulation, id: string) => arena.snapshot().actors.find(a => a.id === id)!;
/** The shooter at z 0 and the others down -z of them, with `parts` standing between. */
function line(others: number[], parts: THREE.Object3D[] = [], weapon: ArenaWeapon = gun) {
  const scene = new THREE.Scene(); parts.forEach(p => scene.add(p)); scene.updateMatrixWorld(true);
  const environment: ArenaEnvironment = { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, spawns: [{ x: 0, z: 0 }, ...others.map(z => ({ x: 0, z: -z }))], move: p => p, endless: true };
  const arena = createArena([], 0, 'mixed', environment, undefined, undefined, createSceneCover(scene).distance);
  arena.addPlayer('me', 'Me', 0, 0, FPS_WEAPONS.map((w, i) => i === FAMILY ? weapon : w)); others.forEach((_, i) => arena.addPlayer(`p${i}`, `P${i}`));
  others.forEach((_, i) => arena.setPlayerHealthMultiplier(`p${i}`, 10));
  const me = find(arena, 'me'); arena.setInput('me', { ...me, weapon: FAMILY, prone: true, playing: true }); for (let t = 0; t < 100; t++) arena.step(.05);
  const from = find(arena, 'me'), to = { x: 0, y: .7, z: -60 }, d = Math.hypot(to.y - from.y, to.z - from.z);
  arena.shoot('me', from, { x: 0, y: (to.y - from.y) / d, z: (to.z - from.z) / d }, FAMILY);
  const passes = arena.snapshot().rounds?.[0]?.passes;
  for (let t = 0; t < 100; t++) arena.step(.01);
  // Named by how far down the line they stand, since spawns are handed out in no set order.
  const order = arena.snapshot().actors.filter(a => a.id !== 'me').sort((a, b) => b.z - a.z).map(a => a.id);
  return { hits: arena.takeHits('me').map(h => [`p${order.indexOf(h.hitId!)}`, Math.round(h.damage)]), passes };
}
const wall = (material: string, depth: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(6, 6, depth), new THREE.MeshStandardMaterial({ name: material })); m.position.set(0, 1, -z); return m; };

describe('the Bukit Timah in a match', () => {
  it('goes through everybody in a line, a share weaker each time', () => {
    const { hits, passes } = line([20, 24, 28]); expect(hits.map(h => h[0])).toEqual(['p0', 'p1', 'p2']); expect(passes).toBe(3);
    const [a, b, c] = hits.map(h => h[1] as number); expect(a).toBe(gun.damage); expect(b / a).toBeCloseTo(.7, 1); expect(c / b).toBeCloseTo(.7, 1);
  });
  it('tells every screen how much its round goes through, within bounds', () => {
    const arena = createArena([], 0); arena.addPlayer('me', 'Me', 0, 0, FPS_WEAPONS.map((w, i) => i === FAMILY ? gun : w)); arena.addPlayer('you', 'You');
    for (let t = 0; t < 100; t++) { arena.setInput('me', { ...find(arena, 'me'), weapon: FAMILY, prone: true, playing: true }); arena.step(.05); }
    arena.shoot('me', find(arena, 'me'), { x: 0, y: 1, z: 0 }, FAMILY);
    const s = arena.snapshot(); expect(s.rounds?.[0]?.passes).toBe(3); expect(validArenaSnapshot(s)).toBe(true);
    for (const passes of [0, 4, 1.5]) expect(validArenaSnapshot({ ...s, rounds: [{ ...s.rounds![0], passes }] })).toBe(false);
  });
  it('stops at the fourth', () => { expect(line([20, 23, 26, 29, 32]).hits.map(h => h[0])).toEqual(['p0', 'p1', 'p2', 'p3']); });
  it('reaches somebody behind a crate or sheet metal, weaker for it', () => {
    const [[, open]] = line([20]).hits;
    for (const part of [wall('wood', 1, 12), wall('metal', .04, 12)]) { const { hits } = line([20], [part]); expect(hits).toHaveLength(1); expect((hits[0][1] as number) / (open as number)).toBeCloseTo(.7, 1); }
  });
  it('does not reach anybody behind a thick wall, or behind a crate that stands against one', () => {
    expect(line([20], [wall('concrete', .3, 12)]).hits).toEqual([]); expect(line([20], [wall('wood', 1, 12), wall('concrete', .3, 12.65)]).hits).toEqual([]);
  });
  it('leaves every other gun stopping at the first thing', () => {
    const plain = { ...FPS_WEAPONS[FAMILY] }; expect(line([20, 24], [], plain).hits.map(h => h[0])).toEqual(['p0']); expect(line([20], [wall('wood', 1, 12)], plain).hits).toEqual([]);
  });
});
