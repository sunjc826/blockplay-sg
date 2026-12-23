import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment, type ArenaSimulation } from './arena-rules';
import { TDM_AREAS } from './arena-match';
import { validArenaInput, validArenaSnapshot } from './arena-runtime';
import { CALLOUT_COOLDOWN } from './player-callouts';
import { ORDER_TUNING } from './squad-orders';
import { BODY, bodySolid, steerPastBodies, stepPastBodies } from './body-blocking';

const at = (x: number, z: number, y = 1.75) => ({ x, y, z });
describe('a step past other people', () => {
  it('stops head on, slides past at an angle, and leaves an empty street alone', () => {
    const head = stepPastBodies(at(0, 1), 0, -1, [at(0, 0)]);
    expect(head.dz).toBeCloseTo(-(1 - BODY.gap)); expect(head.dx).toBeCloseTo(0); expect(head.by).toBeDefined();
    const side = stepPastBodies(at(.3, .7), 0, -.2, [at(0, 0)]);
    expect(side.dx).toBeGreaterThan(0); expect(side.dz).toBeLessThan(0);
    expect(Math.hypot(.3 + side.dx, .7 + side.dz)).toBeGreaterThanOrEqual(BODY.gap - 1e-6);
    expect(stepPastBodies(at(0, 1), 0, -.2, [at(3, 0)])).toEqual({ dx: 0, dz: -.2 });
    expect(stepPastBodies(at(0, 1), 0, -1, [at(0, 0, 4.5)])).toEqual({ dx: 0, dz: -1 });
  });
  it('never holds two people who are already inside each other, and never pushes', () => {
    const out = stepPastBodies(at(0, .1), 0, .2, [at(0, 0)]);
    expect(out.dz).toBeCloseTo(.2);
    const deeper = stepPastBodies(at(0, .1), 0, -.05, [at(0, 0)]);
    expect(Math.hypot(deeper.dx, .1 + deeper.dz)).toBeGreaterThanOrEqual(.1 - 1e-6);
    expect(stepPastBodies(at(0, .1), 0, 0, [at(0, 0)])).toEqual({ dx: 0, dz: 0 });
  });
  it('stays put between two people with no room', () => {
    const r = stepPastBodies(at(0, .7), 0, -.5, [at(-.35, 0), at(.35, 0)]);
    for (const x of [-.35, .35]) expect(Math.hypot(r.dx - x, .7 + r.dz)).toBeGreaterThanOrEqual(BODY.gap - 1e-3);
  });
  it('sends two walkers who meet head on past each other', () => {
    const a = at(0, 4), b = at(0, -4);
    for (let i = 0; i < 160; i++) {
      for (const [me, other, dz] of [[a, b, -.1], [b, a, .1]] as const) {
        const s = steerPastBodies(me, 0, dz, [other]), r = stepPastBodies(me, s.dx, s.dz, [other]);
        me.x += r.dx; me.z += r.dz;
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(BODY.gap - 1e-6);
      }
    }
    expect(a.z).toBeLessThan(-4); expect(b.z).toBeGreaterThan(4);
  });
  it('takes nobody lying down, riding, swimming, dead or just respawned for an obstacle', () => {
    const b = { ...at(0, 0), alive: true };
    expect(bodySolid(b)).toBe(true);
    for (const no of [{ alive: false }, { prone: true }, { swimming: true }, { vehicle: 'car' }, { shield: 2 }, { horse: { mounted: true } }]) expect(bodySolid({ ...b, ...no })).toBe(false);
  });
});

const area = TDM_AREAS[0], bounds = area.bounds;
function match() {
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const environment: ArenaEnvironment = { bounds, teamDeathmatch: area, spawns: [...area.spawns.alpha, ...area.spawns.bravo],
    move: (p, dx, dz, r) => ({ x: clamp(p.x + dx, bounds.minX + r, bounds.maxX - r), z: clamp(p.z + dz, bounds.minZ + r, bounds.maxZ - r) }) };
  // A wall between everybody: nobody sees anybody, so the bots only walk.
  const arena = createArena([], 0, 'mixed', environment, undefined, undefined, () => 0);
  arena.addPlayer('you', 'You');
  return { arena, environment };
}
const find = (arena: ArenaSimulation, id: string) => arena.snapshot().actors.find(a => a.id === id)!;
/** Walks the player straight at an actor, as the player's own game would: stopping at arm's length and saying who is in the way. */
function walkAt(arena: ArenaSimulation, id: string, seconds: number, tell = true) {
  let nearest = Infinity, moved = 0; const start = find(arena, id);
  for (let t = 0; t < seconds; t += .05) {
    const me = find(arena, 'you'), other = find(arena, id), dx = other.x - me.x, dz = other.z - me.z, d = Math.hypot(dx, dz);
    const step = stepPastBodies(me, dx / d * .2, dz / d * .2, [other]);
    arena.setInput('you', { x: me.x + step.dx, y: me.y, z: me.z + step.dz, yaw: Math.atan2(-dx, -dz), pitch: 0, weapon: me.weapon, playing: true, ...(tell && step.by ? { against: id } : {}) });
    arena.step(.05);
    const now = find(arena, id), mine = find(arena, 'you'); nearest = Math.min(nearest, Math.hypot(now.x - mine.x, now.z - mine.z)); moved = Math.max(moved, Math.hypot(now.x - start.x, now.z - start.z));
  }
  return { nearest, moved };
}
describe('people in a match', () => {
  it('keeps a player out of everybody once the spawn shields are down', () => {
    const { arena, environment } = match();
    for (let t = 0; t < 4; t += .05) { const me = find(arena, 'you'); arena.setInput('you', { x: me.x, y: me.y, z: me.z, yaw: 0, pitch: 0, weapon: me.weapon, playing: true }); arena.step(.05); }
    const me = find(arena, 'you'), mate = arena.snapshot().actors.filter(a => a.team === me.team && a.id !== 'you').sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
    // A guest whose game does not stop them is still held off by the host.
    let nearest = Infinity;
    for (let t = 0; t < 12; t += .05) {
      const a = find(arena, 'you'), b = find(arena, mate.id), d = Math.hypot(b.x - a.x, b.z - a.z);
      arena.setInput('you', { x: a.x + (b.x - a.x) / d * .35, y: a.y, z: a.z + (b.z - a.z) / d * .35, yaw: 0, pitch: 0, weapon: a.weapon, playing: true });
      const c = find(arena, 'you'); nearest = Math.min(nearest, Math.hypot(b.x - c.x, b.z - c.z)); arena.step(.05);
    }
    expect(nearest).toBeLessThan(1.2); expect(nearest).toBeGreaterThanOrEqual(BODY.hostGap - 1e-3);
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  });
  it('gets a teammate who is holding a spot to step aside when you keep walking at them, and only then', () => {
    const squad = () => {
      const ring = Array.from({ length: 8 }, (_, i) => ({ x: Math.sin(i / 8 * Math.PI * 2) * 60, z: Math.cos(i / 8 * Math.PI * 2) * 60 }));
      const arena = createArena([], 0, 'assault', { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, spawns: [{ x: 0, z: 0 }, ...ring], move: (p, dx, dz) => ({ x: p.x + dx, z: p.z + dz }), endless: true, playerSpawn: { x: 0, z: 0 }, reinforcements: true });
      arena.addPlayer('you', 'You', 100, .5, undefined, undefined, true); arena.callout('you', 'reinforce');
      const allies = () => arena.snapshot().actors.filter(a => a.bot && a.alive && !a.transport && a.faction === 'armed-forces');
      for (let t = 0; t < 120 && allies().length < ORDER_TUNING.reinforce.squad; t += .1) arena.step(.1);
      for (let t = 0; t < CALLOUT_COOLDOWN + .1; t += .1) arena.step(.1);
      expect(arena.callout('you', 'hold-position')).toBeTruthy(); for (let t = 0; t < 8; t += .1) arena.step(.1);
      return { arena, id: allies()[0].id };
    };
    const told = squad(), asked = walkAt(told.arena, told.id, 15), quiet = squad(), ignored = walkAt(quiet.arena, quiet.id, 15, false);
    expect(asked.nearest).toBeLessThan(BODY.gap + .1);
    expect(asked.moved).toBeGreaterThan(.7); expect(ignored.moved).toBeLessThan(.3);
  });
  it('keeps bots from standing in each other as they walk', () => {
    const { arena } = match(); let inside = 0, pairs = 0;
    for (let t = 0; t < 40; t += .05) {
      arena.step(.05); if (t < 5) continue;
      const bots = arena.snapshot().actors.filter(a => a.bot && bodySolid(a));
      for (let i = 0; i < bots.length; i++) for (let j = i + 1; j < bots.length; j++) { pairs++; if (Math.hypot(bots[i].x - bots[j].x, bots[i].z - bots[j].z) < BODY.gap - .02 && Math.abs(bots[i].y - bots[j].y) < BODY.height) inside++; }
    }
    expect(inside / pairs).toBeLessThan(.002);
  });
  it('reads who you walk into as a short name or nothing', () => {
    const input = { x: 0, y: 1.75, z: 0, yaw: 0, pitch: 0, weapon: 0, playing: true };
    expect(validArenaInput({ ...input, against: 'bot-1' })).toBe(true);
    expect(validArenaInput({ ...input, against: 4 })).toBe(false); expect(validArenaInput({ ...input, against: 'x'.repeat(200) })).toBe(false);
  });
});
