import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment, type ArenaPoint } from './arena-rules';
import { FPS_WEAPONS } from './fps-rules';

/** A wall a metre high across the field, its near face `gap` metres in front of the player at the origin. */
function lowWall(gap: number, top = 1) {
  const near = gap, far = gap + .4;
  return (p: ArenaPoint, ray: ArenaPoint, range: number) => {
    if (Math.abs(ray.z) < 1e-9) return range;
    let t0 = (near - p.z) / ray.z, t1 = (far - p.z) / ray.z; if (t0 > t1) [t0, t1] = [t1, t0];
    const yTop = ray.y > 0 ? (top - p.y) / ray.y : ray.y < 0 ? -Infinity : (p.y <= top ? Infinity : -Infinity);
    const yBottom = ray.y < 0 ? (top - p.y) / ray.y : ray.y > 0 ? -Infinity : (p.y <= top ? -Infinity : Infinity);
    const enter = Math.max(0, t0, ray.y < 0 ? yBottom : -Infinity), leave = Math.min(t1, ray.y > 0 ? yTop : Infinity);
    return enter <= leave && enter < range ? enter : range;
  };
}

function fight(eye: number, gap = .9, top = 1, walled = true, steps = 400) {
  const environment: ArenaEnvironment = {
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, spawns: [{ x: 0, z: 25 }],
    playerSpawn: { x: 0, z: 0 }, endless: true,
    move: (p, dx, dz) => p.z === 25 ? p : { x: p.x + dx, z: p.z + dz },
  };
  const arena = createArena([], 1, 'assault', environment, undefined, undefined, walled ? lowWall(gap, top) : (_p, _r, range) => range);
  arena.addPlayer('you', 'You', 0, 0, FPS_WEAPONS, undefined, true);
  const start = () => arena.snapshot().actors.find(a => a.id === 'you')!;
  let taken = 0, hits = 0, hardest = 0, last = Infinity, firstShot = -1, shotsBefore = 0, wasAlive = true;
  const lives: number[] = [];
  for (let i = 0; i < steps; i++) {
    const you = start(), pool = you.alive ? you.health + you.armor : 0, fired = arena.snapshot().actors.find(a => a.bot)!.shots;
    // Seconds from the bot's first round at a life to that life's end: how long someone lasts under its fire.
    if (you.alive && firstShot < 0 && fired > shotsBefore) firstShot = i;
    if (wasAlive && !you.alive && firstShot >= 0) { lives.push((i - firstShot) * .05); firstShot = -1; }
    wasAlive = you.alive; shotsBefore = fired;
    if (last < Infinity && pool < last) { taken += last - pool; hits++; hardest = Math.max(hardest, last - pool); }
    last = you.alive ? pool : Infinity;
    arena.setInput('you', { ...you, x: 0, z: 0, y: eye, yaw: 0, pitch: 0, prone: false, playing: true });
    arena.step(.05);
  }
  const bot = arena.snapshot().actors.find(a => a.bot)!;
  return { shots: bot.shots, hurt: taken > 0, taken, hits, hardest, lasts: lives.reduce((a, b) => a + b, 0) / Math.max(1, lives.length) };
}

describe('bots against someone kneeling behind a low wall', () => {
  it('fire on a head that shows over the top, and hit it', () => {
    const kneeling = fight(1.15);
    expect(kneeling.shots).toBeGreaterThan(0);
    expect(kneeling.hurt).toBe(true);
  });
  it('land fewer rounds on someone over cover than in the open, the head still counting as a head', () => {
    const covered = fight(1.15, .9, 1, true, 2400), open = fight(1.15, .9, 1, false, 2400), standing = fight(1.75, .9, 1, false, 2400);
    // Many of its bursts go into the wall, so the same soldier lasts about twice as long under its fire.
    for (const exposed of [open, standing]) {
      expect(covered.hits / covered.shots).toBeLessThan(exposed.hits / exposed.shots * .6);
      expect(covered.lasts).toBeGreaterThan(exposed.lasts * 1.6);
    }
    // Those at the head that land are headshots, harder than any body hit on the same soldier in the open.
    expect(covered.hardest).toBeGreaterThan(open.hardest);
  });
  it('still lose someone whose head is below the top', () => {
    expect(fight(1.15, .9, 1.4).shots).toBe(0);
  });
});
