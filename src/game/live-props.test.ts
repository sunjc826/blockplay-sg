import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment, type ArenaSimulation } from './arena-rules';
import { TDM_AREAS } from './arena-match';
import { validArenaSnapshot } from './arena-runtime';
import { grenadeSmokeBetween } from './grenade-system';
import { shootAndLand } from './arena-test-shots';
import { stepPastBodies } from './body-blocking';
import { createRegionMovement } from './region-collision';
import { atShutter, canPoint, createLiveProps, curtainDistance, cylinderDistance, shutterClosed, shutterSolids, throughShutter, waterPush, drumLevel, livePropBody, LIVE_PROP, LIVE_PROPS, underRack, validLiveProps, type LivePropKind, type LivePropSite } from './live-props';

const area = TDM_AREAS[0], bounds = area.bounds, cx = 50, cz = -50;
const site = (kind: LivePropKind, x: number, z: number): LivePropSite => ({ kind, x, y: 0, z, yaw: 0 });
/** Open ground, the player at (cx, cz). `passive` bots never shoot, for a test that a stray round of theirs would spoil. */
function match(props: LivePropSite[], passive = false) {
  const environment: ArenaEnvironment = { bounds, teamDeathmatch: area, spawns: [...area.spawns.alpha, ...area.spawns.bravo], liveProps: props, ...(passive && { passive }),
    move: createRegionMovement(bounds).move };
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
  const door: LivePropSite = { ...site('shutter', 0, 0), wide: 4, tall: 3, wall: .2 }, through = { x: 0, y: 1.2, z: 5 };
  it('a shutter comes down, stops rounds and feet, and goes up again', () => {
    const p = createLiveProps([door], host()); expect(curtainDistance(through, ray, door, undefined, 0)).toBe(Infinity);
    expect(p.pull(0, 1)).toBe(true); expect(p.pull(0, 1.1)).toBe(false); const s = () => p.states.get(0);
    expect(shutterClosed(s(), 1 + LIVE_PROP.fall / 2)).toBeCloseTo(.5); expect(p.solids({ x: 0, y: 1.7, z: 2 }, 1.05)).toHaveLength(0);
    expect(p.curtain(through, ray, 50, 3)).toBeCloseTo(5, 0); expect(p.curtain({ ...through, x: 2.4 }, ray, 50, 3)).toBe(50); expect(p.solids({ x: 0, y: 1.7, z: 2 }, 3)).toHaveLength(1);
    // Whoever it came down on can still step out.
    expect(shutterSolids([door], p.states, 3, { x: 0, z: .2 })).toHaveLength(0);
    expect(validLiveProps([s()!], [door], 3)).toBe(true); expect(validLiveProps([{ ...s()!, i: 0 }], [site('gas', 0, 0)], 3)).toBe(false);
    expect(p.pull(0, 4)).toBe(true); expect(p.curtain(through, ray, 50, 4 + LIVE_PROP.lift)).toBe(50); expect(p.solids({ x: 0, y: 1.7, z: 2 }, 6)).toHaveLength(0);
  });
  it('a shutter is not pulled down on anybody, and goes up by itself once everybody has gone', () => {
    let there = true; const p = createLiveProps([door], { ...host(), under: () => there, near: () => there });
    expect(p.pull(0, 1)).toBe(false); there = false; expect(p.pull(0, 1)).toBe(true); there = true; p.step(1 + LIVE_PROP.back + 1); expect(p.states.get(0)!.shut).toBe(true);
    there = false; p.step(2 + LIVE_PROP.back + 1); expect(p.states.get(0)!.shut).toBe(false);
  });
  it('enough holes close together wear one through that rounds pass and feet do not', () => {
    const p = createLiveProps([door], host()); p.pull(0, 0); const shot = (x: number, now: number) => p.hit(0, { x, y: 1.2, z: .04 }, ray, 'you', now);
    for (let n = 0; n < LIVE_PROP.worn - 1; n++) shot(n % 2 * .2 - .1, 2 + n * .1); expect(p.states.get(0)!.tear).toBeUndefined(); shot(0, 4); expect(p.states.get(0)!.tear).toBeDefined();
    expect(p.curtain(through, ray, 50, 5)).toBe(50); expect(p.curtain({ ...through, x: 1.5 }, ray, 50, 5)).toBeLessThan(6); expect(p.solids({ x: 0, y: 1.7, z: 2 }, 5)).toHaveLength(1);
    expect(validLiveProps([...p.states.values()], [door], 5)).toBe(true);
    // It keeps the hole when it is lifted and dropped again.
    p.pull(0, 6); p.pull(0, 9); expect(p.curtain(through, ray, 50, 11)).toBe(50);
  });
  it('a vehicle that goes into a shutter takes it with it, and it can be worked again later', () => {
    let hit = false; const p = createLiveProps([door], { ...host(), rammed: () => hit }); p.pull(0, 0); p.step(1); expect(p.states.get(0)!.phase).toBe('leak');
    hit = true; p.step(2); expect(p.states.get(0)!.phase).toBe('gone'); expect(p.curtain(through, ray, 50, 3)).toBe(50); expect(p.pull(0, 3)).toBe(false);
    hit = false; p.step(3 + LIVE_PROP.back); p.step(4 + LIVE_PROP.back * 2); expect(p.pull(0, 5 + LIVE_PROP.back * 2)).toBe(true);
  });
  it('knows who can reach a shutter and which walks go through it', () => {
    expect(atShutter(door, { x: 0, y: 1.75, z: 1.2 })).toMatchObject({ side: 1, under: false }); expect(atShutter(door, { x: 0, y: 1.75, z: .1 })!.under).toBe(true);
    expect(atShutter(door, { x: 0, y: 1.75, z: 4 })).toBeUndefined(); expect(atShutter(door, { x: 0, y: 5, z: 1 })).toBeUndefined();
    expect(throughShutter(door, { x: 0, y: 0, z: 2 }, { x: .5, y: 0, z: -2 })).toBe(true); expect(throughShutter(door, { x: 3, y: 0, z: 2 }, { x: 3, y: 0, z: -2 })).toBe(false);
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
describe('the hydrant, the parked car and the drinks machine', () => {
  const ray = { x: 0, y: 0, z: -1 }, eyes = (x: number, z: number) => ({ x, y: 1.75, z });
  const make = (kind: LivePropKind, over: Partial<Parameters<typeof createLiveProps>[1]> = {}) => { const bursts: string[] = [], sites = [site(kind, 0, 0)]; return { bursts, sites, p: createLiveProps(sites, { burst: id => { bursts.push(id); }, slide: (_f, _h, far) => far, clear: () => true, near: () => false, ...over }) }; };
  it('a hydrant loses the outlet that was shot and its water carries people away from it, until it runs down', () => {
    const { p, sites, bursts } = make('hydrant'); p.hit(0, { x: .15, y: .7, z: 0 }, ray, 'you', 1);
    expect(bursts).toEqual(['grenade-prop-water']); expect(p.states.get(0)!.heading).toBeCloseTo(Math.PI / 2);
    const close = p.push(eyes(.5, 0), 2)!, far = p.push(eyes(3, 0), 2)!; expect(close.x).toBeGreaterThan(far.x); expect(far.x).toBeGreaterThan(1); expect(close.z).toBeCloseTo(0);
    for (const at of [eyes(-1, 0), eyes(1, 1.2), eyes(4, 0)]) expect(p.push(at, 2)).toBeUndefined();
    expect(p.wet(eyes(1, 0), 2)).toBe(true); expect(waterPush(sites, p.states, 1 + LIVE_PROP.flow, eyes(1, 0))).toBeUndefined();
    p.step(1 + LIVE_PROP.flow); expect(p.states.get(0)!.phase).toBe('gone'); p.hit(0, { x: .15, y: .7, z: 0 }, ray, 'you', 30); expect(bursts).toHaveLength(1);
  });
  it('a hydrant with a wall on the side that was shot sends its water the other way', () => {
    const { p } = make('hydrant', { slide: (_f, heading, far) => Math.sin(heading) > 0 ? .5 : far }); p.hit(0, { x: .15, y: .7, z: 0 }, ray, 'you', 1); expect(Math.sin(p.states.get(0)!.heading!)).toBeCloseTo(-1);
  });
  it('a car wails when shot or when something goes off down the street, and can be set off again', () => {
    const { p } = make('car'); p.blast({ x: 10, y: 1, z: 0 }, 6, 'you', 1); expect(p.alarms(2)).toHaveLength(1); expect(p.states.get(0)!.holes).toBeUndefined();
    expect(p.drowned(eyes(10, 0), 2)).toBe(true); expect(p.drowned(eyes(30, 0), 2)).toBe(false);
    p.step(1 + LIVE_PROP.alarm); expect(p.alarms(1 + LIVE_PROP.alarm)).toHaveLength(0); expect(p.states.get(0)!.phase).toBe('leak');
    p.hit(0, { x: .885, y: .7, z: 0 }, ray, 'you', 30); expect(p.alarms(31)).toHaveLength(1); expect(p.states.get(0)!.holes).toHaveLength(1);
    // Another round while it sounds does not make it last longer.
    p.hit(0, { x: .885, y: .7, z: 0 }, ray, 'you', 40); expect(p.states.get(0)!.until).toBe(30 + LIVE_PROP.alarm);
    const far = make('car').p; far.blast({ x: 20, y: 1, z: 0 }, 6, 'you', 1); expect(far.states.size).toBe(0);
  });
  it('stops a round at the bodywork, over the bonnet but not through the cabin, whichever way it is turned', () => {
    for (const yaw of [0, Math.PI / 2, .7]) {
      const p = createLiveProps([{ ...site('car', 0, 0), yaw }], { burst: () => {}, slide: () => 0, clear: () => true, near: () => false }), c = Math.cos(yaw), s = Math.sin(yaw), at = (x: number, y: number, z: number) => ({ x: x * c + z * s, y, z: -x * s + z * c }), across = { x: -c, y: 0, z: s };
      expect(p.meet(at(5, .7, 0), across, 20, 0)!.distance).toBeCloseTo(5 - .885); expect(p.meet(at(5, 1.3, .3), across, 20, 0)!.distance).toBeCloseTo(4.25);
      expect(p.meet(at(5, 1.2, -1.8), across, 20, 0)).toBeUndefined(); expect(p.meet(at(5, 1.6, .3), across, 20, 0)).toBeUndefined();
    }
  });
  it('a drinks machine lets out two cans a hit and goes dark with the last, and each can is drunk once', () => {
    const { p, sites } = make('vending'); p.hit(0, { x: 0, y: 1.2, z: .37 }, ray, 'you', 1); p.hit(0, { x: 0, y: 1.2, z: .37 }, ray, 'you', 1.05); expect(p.states.get(0)!.cans).toBe(0b11);
    p.hit(0, { x: 0, y: 1.2, z: .37 }, ray, 'you', 2); p.hit(0, { x: 0, y: 1.2, z: .37 }, ray, 'you', 3); expect(p.states.get(0)).toMatchObject({ phase: 'gone', cans: 0b111111 });
    const lying = canPoint(sites[0], 0), can = p.can({ ...lying, y: 1.75 }, LIVE_PROP.grab, 5)!; expect(can.n).toBe(0); p.take(can.i, can.n); expect(p.states.get(0)!.cans).toBe(0b111110);
    expect(p.can({ ...lying, y: 5 }, LIVE_PROP.grab, 5)).toBeUndefined(); for (let n = 0; n < LIVE_PROP.cans; n++) expect(canPoint(sites[0], n).z).toBeGreaterThan(.5);
    expect(validLiveProps(p.snapshot(), sites, 5)).toBe(true); expect(validLiveProps([{ i: 0, phase: 'gone', at: 1, cans: 64 }], sites, 5)).toBe(false);
  });
  it('a durian rack creaks, then comes down once on whoever is in front, and no longer stops a round', () => {
    const spilt: string[] = [], sites = [{ ...site('durian', 0, 0), yaw: Math.PI / 2 }], p = createLiveProps(sites, { burst: () => {}, slide: () => 0, clear: () => true, near: () => false, spill: (_s, by) => { spilt.push(by); } });
    const from = { x: 5, y: 1.4, z: 0 }, toward = { x: -1, y: 0, z: 0 }; expect(p.meet(from, toward, 20, 0)!.distance).toBeCloseTo(4.58);
    p.hit(0, { x: .4, y: 1.4, z: 0 }, toward, 'you', 1); p.hit(0, { x: .4, y: 1.4, z: 0 }, toward, 'foe', 1.2); p.step(1.3); expect(spilt).toEqual([]);
    p.step(1 + LIVE_PROP.give); p.step(3); expect(spilt).toHaveLength(1); expect(p.states.get(0)!.phase).toBe('gone');
    expect(p.meet(from, toward, 20, 4)).toBeUndefined(); expect(p.meet({ ...from, y: .5 }, toward, 20, 4)!.distance).toBeCloseTo(4.36);
    for (const [q, under] of [[eyes(1.5, 0), true], [eyes(1.5, 1.2), true], [eyes(-1, 0), false], [eyes(3, 0), false], [eyes(1.5, 2), false]] as const) expect(underRack(sites[0], q)).toBe(under);
    expect(validLiveProps(p.snapshot(), sites, 5)).toBe(true);
  });
});
describe('street props in a match', () => {
  it('durians take the same off anybody under them, armour or not, and never the last of it', () => {
    const { arena, put } = goOff(0, [{ ...site('durian', cx + 20, cz), yaw: 0 }]), drop = (id: string) => { put(id, cx + 20, cz + 1.5); return find(arena, id); };
    put('you', cx + 20, cz + 9); const before = drop('foe'); shoot(arena, { x: cx + 19, y: 1.5, z: cz + .4 }); for (let i = 0; i < 12; i++) arena.step(.05);
    const after = find(arena, 'foe'); expect(before.health - after.health).toBeCloseTo(LIVE_PROP.spikes); expect(after.armor).toBe(before.armor); expect(after.deaths).toBe(0);
    expect(find(arena, 'you').health).toBe(100);
  });
  /** The foe `far` metres past a cylinder that goes off, both shields long down. */
  function goOff(far: number, extra: LivePropSite[] = []) {
    const m = match([site('gas', cx, cz), ...extra], true); const { arena } = m;
    for (let t = 0; t < 3.2; t += .1) arena.step(.1);
    const put = (id: string, x: number, z: number) => { const a = find(arena, id); for (let n = 0; n < 400; n++) { const now = find(arena, id), dx = x - now.x, dz = z - now.z, d = Math.hypot(dx, dz); if (d < .02) break; const k = Math.min(1, .5 / d); arena.setInput(id, { x: now.x + dx * k, y: a.y, z: now.z + dz * k, yaw: 0, pitch: 0, weapon: a.weapon, playing: true }); arena.step(.1); } };
    return { ...m, put, far };
  }
  it('a can heals whoever is hurt and walks over it, and is left lying by anybody who is not', () => {
    const machine = site('vending', cx + 20, cz), { arena, environment, put } = goOff(3, [machine]), can = canPoint(machine, 0), at = props.bind(null, arena);
    put('you', cx + 20, cz + 5); shoot(arena, { x: cx + 20, y: 1.2, z: cz + .37 }); put('you', can.x, can.z); for (let i = 0; i < 12; i++) arena.step(.05);
    expect(find(arena, 'you').health).toBe(100); expect(at()[0].cans).toBe(0b11);
    put('you', cx, cz + 12); put('foe', cx + 5.5, cz); shoot(arena, { x: cx, y: .3, z: cz }); for (let t = 0; t < 3.3; t += .05) arena.step(.05);
    const hurt = find(arena, 'foe').health; expect(hurt).toBeLessThan(90); expect(find(arena, 'foe').deaths).toBe(0);
    put('foe', can.x, can.z + .2); arena.step(.05); expect(at().find(s => s.i === 1)!.cans).toBeLessThan(0b11); expect(find(arena, 'foe').health).toBeGreaterThan(hurt);
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  });
  it('a shutter answers to somebody beside it, stops their rounds and their feet, and opens again', () => {
    const door: LivePropSite = { ...site('shutter', cx + 20, cz), wide: 4, tall: 3, wall: .2 }, { arena, environment, put } = goOff(0, [door]), run = (n: number) => { for (let i = 0; i < n; i++) arena.step(.05); };
    put('you', cx + 20, cz + 8); arena.pullShutter('you', 1); expect(props(arena)).toEqual([]);
    put('you', cx + 20, cz + 1.2); put('foe', cx + 20, cz); arena.pullShutter('you', 1); expect(props(arena)).toEqual([]);
    put('foe', cx + 20, cz - 4); arena.pullShutter('you', 1); run(20); expect(props(arena)).toMatchObject([{ i: 1, shut: true }]); expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
    const before = find(arena, 'foe').health, foe = find(arena, 'foe'); shoot(arena, { x: foe.x, y: foe.y - .4, z: foe.z }); run(6); expect(find(arena, 'foe').health).toBe(before); expect(props(arena)[0].holes).toHaveLength(1);
    put('you', cx + 20, cz - 2); expect(find(arena, 'you').z).toBeGreaterThan(cz);
    arena.pullShutter('you', 1); run(40); expect(props(arena).some(s => s.shut)).toBe(false); put('you', cx + 20, cz - 2); expect(find(arena, 'you').z).toBeLessThan(cz);
  });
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
