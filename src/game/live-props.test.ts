import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment, type ArenaSimulation } from './arena-rules';
import { TDM_AREAS } from './arena-match';
import { validArenaSnapshot } from './arena-runtime';
import { grenadeSmokeBetween } from './grenade-system';
import { shootAndLand } from './arena-test-shots';
import { stepPastBodies } from './body-blocking';
import { createLiveProps, cylinderDistance, drumLevel, livePropBody, LIVE_PROP, LIVE_PROPS, validLiveProps, type LivePropKind, type LivePropSite } from './live-props';

const area = TDM_AREAS[0], bounds = area.bounds, cx = 50, cz = -50;
const site = (kind: LivePropKind, x: number, z: number): LivePropSite => ({ kind, x, y: 0, z, yaw: 0 });
/** Open ground, the player at (cx, cz). `passive` bots never shoot, for a test that a stray round of theirs would spoil. */
function match(props: LivePropSite[], passive = false) {
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const environment: ArenaEnvironment = { bounds, teamDeathmatch: area, spawns: [...area.spawns.alpha, ...area.spawns.bravo], liveProps: props, ...(passive && { passive }),
    move: (p, dx, dz, r) => ({ x: clamp(p.x + dx, bounds.minX + r, bounds.maxX - r), z: clamp(p.z + dz, bounds.minZ + r, bounds.maxZ - r) }) };
  const arena = createArena([], 0, 'mixed', environment, undefined, undefined, (_p, _r, range) => range);
  arena.addPlayer('you', 'You'); arena.addPlayer('foe', 'Foe'); return { arena, environment };
}
const find = (arena: ArenaSimulation, id: string) => arena.snapshot().actors.find(a => a.id === id)!;
const props = (arena: ArenaSimulation) => arena.snapshot().props ?? [];
/** One round from the player at a point. */
function shoot(arena: ArenaSimulation, at: { x: number; y: number; z: number }) {
  const you = find(arena, 'you'), x = at.x - you.x, y = at.y - you.y, z = at.z - you.z, d = Math.hypot(x, y, z);
  return shootAndLand(arena, 'you', you, { x: x / d, y: y / d, z: z / d }, you.weapon);
}
describe('street props, on their own', () => {
  const host = (events: [string, string][] = []) => ({ burst: (id: string, by: string) => { events.push([id, by]); }, slide: (_f: unknown, _h: number, far: number) => far, clear: () => true, near: () => false });
  const ray = { x: 0, y: 0, z: -1 };
  it('hisses for three seconds and then goes, or at once for a second round', () => {
    const events: [string, string][] = [], p = createLiveProps([site('gas', 0, 0), site('gas', 40, 0)], host(events));
    p.hit(0, { x: 0, y: .3, z: .16 }, ray, 'you', 1); p.step(1 + LIVE_PROP.fuse - .1);
    expect(events).toEqual([]); expect(p.states.get(0)!.phase).toBe('leak'); expect(p.states.get(0)!.to).toBeUndefined(); expect(p.dangers(2)).toHaveLength(1);
    p.step(1 + LIVE_PROP.fuse); expect(events).toEqual([['grenade-prop-gas', 'you']]); expect(p.states.get(0)!.phase).toBe('gone');
    p.hit(1, { x: 40, y: .3, z: .16 }, ray, 'a', 10); p.hit(1, { x: 40, y: .3, z: .16 }, ray, 'b', 10.05); expect(events).toHaveLength(1);
    p.hit(1, { x: 40, y: .3, z: .16 }, ray, 'b', 11); expect(events[1]).toEqual(['grenade-prop-gas', 'b']);
  });
  it('takes off along the ground when the valve is hit', () => {
    const p = createLiveProps([site('gas', 0, 0)], host()); p.hit(0, { x: 0, y: .52, z: .16 }, ray, 'you', 1);
    expect(p.states.get(0)!.to![1]).toBeCloseTo(-LIVE_PROP.skid); expect(p.bodies(0, 0)).toHaveLength(0);
    p.step(4.1); expect(p.states.get(0)!.to![1]).toBeCloseTo(-LIVE_PROP.skid);
  });
  it('sets off the next cylinder a moment later, not a far one', () => {
    const events: [string, string][] = [], p = createLiveProps([site('gas', 0, 0), site('gas', 2, 0), site('gas', 20, 0), site('flour', 0, 2)], host(events));
    p.blast({ x: 0, y: .3, z: 0 }, 6.5, 'you', 1); expect(events).toEqual([['grenade-prop-flour', 'you']]);
    p.step(1.32); expect(events).toHaveLength(2); p.step(1.6); expect(events).toHaveLength(3); expect(p.states.has(2)).toBe(false);
  });
  it('runs a drum down to its lowest hole, and only a light one goes over', () => {
    expect(drumLevel(undefined, 50)).toBe(LIVE_PROP.water);
    expect(drumLevel([[0, .5, 1]], 2)).toBeCloseTo(LIVE_PROP.water - LIVE_PROP.drain); expect(drumLevel([[0, .5, 1]], 60)).toBeCloseTo(.5);
    expect(drumLevel([[0, .5, 1], [1, .2, 1]], 3)).toBeCloseTo(LIVE_PROP.water - 4 * LIVE_PROP.drain); expect(drumLevel([[0, .5, 1], [1, .2, 1]], 60)).toBeCloseTo(.2);
    const p = createLiveProps([site('drum', 0, 0)], host());
    p.hit(0, { x: 0, y: .6, z: .29 }, ray, 'you', 1); p.hit(0, { x: 0, y: .15, z: .29 }, ray, 'you', 2); expect(p.states.get(0)!.phase).toBe('leak'); expect(p.bodies(0, 0)).toHaveLength(1);
    p.hit(0, { x: 0, y: .6, z: .29 }, ray, 'you', 30); expect(p.states.get(0)!.phase).toBe('gone'); expect(p.states.get(0)!.to![1]).toBeLessThan(0); expect(p.bodies(0, 0)).toHaveLength(0);
  });
  it('puts spent props back once nobody is near, and not before', () => {
    let near = true; const p = createLiveProps([site('extinguisher', 0, 0)], { ...host(), near: () => near });
    p.hit(0, { x: 0, y: 1.1, z: .1 }, ray, 'you', 1); p.step(200); expect(p.states.size).toBe(1); near = false; p.step(201); expect(p.states.size).toBe(0);
  });
  it('meets an upright cylinder from the side and from above', () => {
    expect(cylinderDistance({ x: 0, y: .5, z: 5 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 0 }, .3, 0, 1)).toBeCloseTo(4.7);
    expect(cylinderDistance({ x: 0, y: 5, z: 0 }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 0 }, .3, 0, 1)).toBeCloseTo(4);
    expect(cylinderDistance({ x: 0, y: 1.2, z: 5 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 0 }, .3, 0, 1)).toBe(Infinity);
    expect(cylinderDistance({ x: 0, y: .5, z: -5 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 0, z: 0 }, .3, 0, 1)).toBe(Infinity);
  });
  it('blocks the way at the side but can be jumped over', () => {
    const body = livePropBody(site('drum', 0, 0), undefined)!;
    expect(stepPastBodies({ x: 0, y: 1.75, z: 1 }, 0, -1, [body]).dz).toBeCloseTo(-(1 - LIVE_PROPS.drum.radius - .32));
    expect(stepPastBodies({ x: 0, y: 1.75 + 1, z: 1 }, 0, -1, [body]).dz).toBe(-1);
  });
});
describe('street props in a match', () => {
  /** The foe `far` metres past a cylinder that goes off, both shields long down. */
  function goOff(far: number, extra: LivePropSite[] = []) {
    const m = match([site('gas', cx, cz), ...extra], true); const { arena } = m;
    for (let t = 0; t < 3.2; t += .1) arena.step(.1);
    const put = (id: string, x: number, z: number) => { const a = find(arena, id); for (let n = 0; n < 400; n++) { const now = find(arena, id), dx = x - now.x, dz = z - now.z, d = Math.hypot(dx, dz); if (d < .02) break; const k = Math.min(1, .5 / d); arena.setInput(id, { x: now.x + dx * k, y: a.y, z: now.z + dz * k, yaw: 0, pitch: 0, weapon: a.weapon, playing: true }); arena.step(.1); } };
    return { ...m, put, far };
  }
  it('publishes what was hit, and the snapshot is accepted only with props this place has', () => {
    const { arena, environment } = match([site('gas', cx, cz)]);
    expect(props(arena)).toEqual([]); shoot(arena, { x: cx, y: .3, z: cz });
    expect(props(arena)).toMatchObject([{ i: 0, phase: 'leak' }]); const s = arena.snapshot();
    expect(validArenaSnapshot(s, environment)).toBe(true); expect(validArenaSnapshot(s, { ...environment, liveProps: [] })).toBe(false);
    expect(validLiveProps([{ ...s.props![0], to: [cx + 40, cz] }], environment.liveProps!, s.elapsed)).toBe(false);
  });
  it('goes off as an ordinary blast credited to whoever hit it', () => {
    const { arena, environment } = match([site('gas', cx, cz)]); shoot(arena, { x: cx, y: .3, z: cz });
    for (let t = 0; t < LIVE_PROP.fuse + .2; t += .05) arena.step(.05);
    expect(props(arena)[0].phase).toBe('gone'); expect(arena.snapshot().grenadeEvents).toMatchObject([{ id: 'grenade-prop-gas', caller: 'you' }]);
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  });
  it('hides what is behind a burst sack for a few seconds', () => {
    const { arena } = match([site('turmeric', cx, cz)]); shoot(arena, { x: cx, y: .3, z: cz }); arena.step(.1);
    const s = arena.snapshot(), a = { x: cx - 8, y: 1.6, z: cz }, b = { x: cx + 8, y: 1.6, z: cz };
    expect(grenadeSmokeBetween(s.grenadeEvents!, s.elapsed, a, b)).toBe(true);
    for (let t = 0; t < 9; t += .1) arena.step(.1);
    expect(grenadeSmokeBetween(arena.snapshot().grenadeEvents ?? [], arena.snapshot().elapsed, a, b)).toBe(false);
  });
  it('will not let anybody throw one', () => {
    const { arena } = match([site('gas', cx, cz)]), you = find(arena, 'you');
    expect(arena.throwGrenade('you', { id: 'grenade-prop-gas', origin: you, direction: { x: 0, y: 0, z: -1 }, under: false, cooked: 0 })).toBe(false);
  });
  it('kills right beside it, hurts and burns further out, and leaves its own side alone', () => {
    const outcome = (far: number, victim: 'foe' | 'mate') => {
      const { arena, put } = goOff(far); const you = find(arena, 'you'), who = victim === 'foe' ? 'foe' : arena.snapshot().actors.find(a => a.bot && a.team === you.team)!.id;
      put('you', cx, cz + 12); if (victim === 'foe') put('foe', cx + far, cz);
      const before = find(arena, who); shoot(arena, { x: cx, y: .3, z: cz }); shoot(arena, { x: cx, y: .3, z: cz });
      let burned = false; for (let t = 0; t < 3.5; t += .05) { arena.step(.05); burned ||= !!find(arena, who).conditions?.burning; }
      const after = find(arena, who); return { before, after, burned };
    };
    expect(find(match([]).arena, 'you').team).not.toBe(find(match([]).arena, 'foe').team);
    expect(outcome(1.2, 'foe').after.deaths).toBe(1);
    const far = outcome(6, 'foe'); expect(far.after.deaths).toBe(0); expect(far.burned).toBe(true); expect(far.after.health + far.after.armor).toBeLessThan(far.before.health + far.before.armor - 20);
    const mate = outcome(1, 'mate'); expect(mate.burned).toBe(false);
  });
});
