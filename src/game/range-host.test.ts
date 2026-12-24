import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { variantSpec } from './armory-state';
import { itemById } from './armory-catalog';
import { FPS_WEAPONS } from './fps-rules';
import { RANGE_DUMMY_EYE, rangeDummyTier, type RangeSetup } from './range-host';
import { buildTutorialWorld } from './tutorial-world';
import { COURSE_STEPS, TUTORIAL_DISTRICT, tutorialCheckpoint } from './tutorial-course';

const targets = [0, 4, 8, 12, 16, 20, 24, 28].map(x => ({ x, y: 0, z: -20, yaw: 0 }));
function stand(drill: RangeSetup['drill'] = 'classic', field: RangeSetup['targets'] = [], guns = FPS_WEAPONS, fires = false) {
  const environment: ArenaEnvironment = { bounds: { minX: -300, maxX: 300, minZ: -300, maxZ: 300 }, spawns: [{ x: 0, z: 0 }], playerSpawn: { x: 0, z: 0 }, move: (p, dx, dz) => ({ x: p.x + dx, z: p.z + dz }), passive: true,
    range: { drill, seed: 7, lane: targets.length, targets: [...targets, ...field], ...(fires ? { fires } : {}) } };
  const arena = createArena([], 0, 'mixed', environment);
  arena.addPlayer('me', 'Me', 0, 0, guns, undefined, true);
  const me = () => arena.snapshot().actors.find(a => a.id === 'me')!, range = () => arena.snapshot().range!;
  const hold = () => arena.setInput('me', { ...me(), playing: true });
  /** Fires at a height on a dummy and waits for the round to arrive. */
  function shoot(i: number, height: number, side = 0, weapon = 0) {
    hold(); const from = { x: me().x, y: me().y, z: me().z }, at = [...targets, ...field][i], d = { x: at.x + side - from.x, y: height - from.y, z: at.z - from.z }, l = Math.hypot(d.x, d.y, d.z);
    arena.setInput('me', { ...me(), weapon, playing: true });
    arena.shoot('me', from, { x: d.x / l, y: d.y / l, z: d.z / l }, weapon, 200);
    for (let n = 0; n < 40; n++) { hold(); arena.step(.05); }
    return arena.takeHits('me');
  }
  /** Goes there at a run: the host pulls back anybody who simply appears somewhere. */
  function walk(x: number, z: number) {
    for (let n = 0; n < 400 && Math.hypot(x - me().x, z - me().z) > .02; n++) { const far = Math.hypot(x - me().x, z - me().z), go = Math.min(1, .25 / far); arena.setInput('me', { ...me(), x: me().x + (x - me().x) * go, z: me().z + (z - me().z) * go, playing: true }); arena.step(.05); }
  }
  return { arena, environment, walk, me, range, hold, shoot, pass(seconds: number) { for (let t = 0; t < seconds; t += .05) { hold(); arena.step(.05); } } };
}

describe('the range on the match host', () => {
  it('stands the lane up and says so in a valid snapshot', () => {
    const { arena, range, environment, pass } = stand(); pass(.2);
    expect(range().dummies.map(d => d.phase)).toEqual(Array(8).fill('active'));
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
    expect(validArenaSnapshot(arena.snapshot(), { ...environment, range: undefined })).toBe(false);
  });
  /** What the same round does to a soldier in a match, bare of armour as the first dummy is. */
  function onSoldier(below: number) {
    const arena = createArena([], 0, 'mixed', { bounds: { minX: -300, maxX: 300, minZ: -300, maxZ: 300 }, spawns: [{ x: 0, z: 0 }, { x: 0, z: -20 }], move: (p, dx, dz) => ({ x: p.x + dx, z: p.z + dz }) });
    arena.addPlayer('me', 'Me', 0, 0, FPS_WEAPONS); arena.addPlayer('you', 'You', 0, 0, FPS_WEAPONS);
    const who = (id: string) => arena.snapshot().actors.find(a => a.id === id)!, tick = () => { for (const id of ['me', 'you']) arena.setInput(id, { ...who(id), playing: true }); arena.step(.05); };
    for (let i = 0; i < 80; i++) tick();
    const a = who('me'), b = who('you'), d = { x: b.x - a.x, y: b.y - below - a.y, z: b.z - a.z }, l = Math.hypot(d.x, d.y, d.z);
    arena.shoot('me', { x: a.x, y: a.y, z: a.z }, { x: d.x / l, y: d.y / l, z: d.z / l }, 0, 200);
    for (let i = 0; i < 40; i++) tick();
    return arena.takeHits('me')[0];
  }
  it('hurts a dummy exactly as it would a soldier in a match, head, body and leg', () => {
    for (const [below, zone] of [[.06, 'head'], [.62, undefined], [1.18, 'limb']] as const) {
      const { shoot, range, pass } = stand(); pass(4);
      const [hit] = shoot(0, RANGE_DUMMY_EYE - below), soldier = onSoldier(below); expect(hit, String(zone)).toBeDefined();
      expect(hit.hitId).toBe('range-0'); expect(!!hit.headshot).toBe(zone === 'head');
      expect(!!soldier.headshot).toBe(zone === 'head');
      expect(hit.damage).toBeCloseTo(soldier.damage, 3); expect(range().dummies[0].health).toBeCloseTo(100 - soldier.damage, 3);
    }
  });
  it('misses what is not there and leaves a fallen dummy alone', () => {
    const { shoot, range, pass } = stand(); pass(4);
    expect(shoot(0, 1.3, 1.5)).toEqual([]);
    while (range().dummies[0].phase === 'active') shoot(0, 1.3);
    expect(range().cleared).toBe(1); expect(shoot(0, 1.3)).toEqual([]);
  });
  it('is knifed as a soldier is: half from the front, all of it from behind, armour or no armour', () => {
    const armoured = targets.findIndex((_, i) => rangeDummyTier(i).armor > 0), at = targets[armoured];
    for (const [side, left] of [[1.2, .5], [-1.2, 0]] as const) {
      const { arena, range, pass, me, walk } = stand(); pass(4);
      walk(at.x + 2, at.z + 4); walk(at.x + 2, at.z + side); walk(at.x, at.z + side); expect(me().z).toBeCloseTo(at.z + side, 1);
      const hit = arena.stab('me', me(), { x: at.x - me().x, y: 0, z: at.z - me().z > 0 ? 1 : -1 }), tier = rangeDummyTier(armoured);
      expect(hit).toMatchObject({ hitId: `range-${armoured}`, killed: left === 0 });
      expect(range().dummies[armoured].health).toBeCloseTo(tier.health * left, 3); expect(range().dummies[armoured].armor).toBe(tier.armor);
    }
  });
  it('lets the heavy rifle through one dummy into the next', () => {
    const heavy = 4, guns = FPS_WEAPONS.map((w, i) => i === heavy ? variantSpec(itemById('cis50-summit')!)! : w);
    const { range, pass, shoot } = stand('classic', [{ x: 0, y: 0, z: -24, yaw: 0 }], guns); pass(4);
    shoot(0, 1.4, 0, heavy); expect(range().dummies[0].phase).not.toBe('active');
    const behind = range().dummies[8], tier = rangeDummyTier(8); expect(behind.health + behind.armor).toBeLessThan(tier.health + tier.armor);
  });
  it('is over once the lane is cleared, and starts afresh on a reset', () => {
    const { arena, shoot, range, pass } = stand(); pass(4);
    for (let i = 0; i < 8; i++) for (let n = 0; n < 30 && range().dummies[i].phase === 'active'; n++) shoot(i, RANGE_DUMMY_EYE - .06);
    expect(range()).toMatchObject({ cleared: 8, finished: true, early: false });
    expect(arena.snapshot().finished).toBe(false);
    arena.reset(); expect(range()).toMatchObject({ cleared: 0, finished: false });
  });
  it('fells the ones round a grenade', () => {
    const { arena, me, range, hold, pass } = stand(); pass(4);
    arena.setPlayerGrenades('me', { 'grenade-frag': 1 });
    hold(); const d = { x: 0, y: -.05, z: -1 }, l = Math.hypot(d.y, d.z);
    arena.throwGrenade('me', { id: 'grenade-frag', origin: { x: me().x, y: me().y, z: me().z }, direction: { x: 0, y: d.y / l, z: d.z / l }, under: false, cooked: 0 });
    pass(6);
    const hurt = range().dummies.filter((q, i) => q.health < rangeDummyTier(i).health || q.armor < rangeDummyTier(i).armor);
    expect(hurt.length).toBeGreaterThan(0); expect(hurt.length).toBeLessThan(8);
  });
  it('keeps raising targets round the player, and ends when told', () => {
    const { arena, range, pass } = stand('continuous', [{ x: 60, y: 0, z: 40, yaw: 0 }, { x: -60, y: 0, z: 40, yaw: 0 }]);
    pass(2); expect(range().dummies.filter(d => d.phase === 'active')).toHaveLength(3);
    arena.endRangeDrill(); expect(range()).toMatchObject({ finished: true, early: true });
  });
  it('stops a timed drill on the dot', () => {
    const { range, pass } = stand('timed'); pass(89); expect(range().finished).toBe(false); pass(2); expect(range()).toMatchObject({ finished: true, early: false });
  });
  it('shoots back at where you were: standing still is hit, moving on is not', () => {
    const still = stand('classic', [], FPS_WEAPONS, true); let warned = false;
    for (let t = 0; t < 5; t += .05) { still.pass(.05); warned ||= still.range().fire!.aiming; }
    expect(warned).toBe(true); expect(still.range().fire!.shots).toBe(1);
    expect(still.arena.snapshot().actors[0]).toMatchObject({ health: 82, hurtFrom: { z: -20 } });
    expect(validArenaSnapshot(still.arena.snapshot(), still.environment)).toBe(true);
    const mover = stand('classic', [], FPS_WEAPONS, true);
    for (let n = 0; n < 5; n++) mover.walk(n % 2 ? 0 : 5, 0);
    expect(mover.range().fire!.shots).toBeGreaterThan(0); expect(mover.me().health).toBe(100);
    const quiet = stand(); quiet.pass(6); expect(quiet.range().fire).toBeUndefined(); expect(quiet.me().health).toBe(100);
  });
  it('changes drill from its start, and counts every dummy put down', () => {
    const { arena, range, shoot, pass, environment } = stand(); pass(4);
    while (range().dummies[0].phase === 'active') shoot(0, 1.3);
    expect(range()).toMatchObject({ down: 1, cleared: 1 });
    arena.setRangeDrill('continuous'); arena.reset(); pass(1);
    expect(range()).toMatchObject({ drill: 'continuous', down: 0, cleared: 0 });
    expect(range().dummies.filter(d => d.phase === 'active')).toHaveLength(3);
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  });
  it('can be put somewhere outright, for the console', () => {
    const { arena, me, hold } = stand(); hold(); arena.step(.05);
    arena.placePlayer('me', { x: 40, y: 1.75, z: 40 }); hold(); arena.step(.05); expect(me()).toMatchObject({ x: 40, z: 40 });
  });
  it('parks an empty hull again but never moves one from under somebody', () => {
    const { arena } = (() => { const kit = stand(); const made = createArena([], 0, 'mixed', kit.environment, { spawns: { car: { x: 3, z: 0, yaw: 0 }, helicopter: { x: 60, z: 60, yaw: 0 } } }); made.addPlayer('me', 'Me', 0, 0, FPS_WEAPONS, undefined, true); return { arena: made }; })();
    const me = () => arena.snapshot().actors[0], car = () => arena.snapshot().vehicles!.find(v => v.kind === 'car')!;
    arena.stationVehicle('car', { x: 2, z: 1, yaw: 1 }); expect(car()).toMatchObject({ x: 2, z: 1, yaw: 1 });
    arena.setInput('me', { ...me(), playing: true }); arena.step(.05);
    expect(arena.vehicleAction('me', 'enter', 'car')).toBe(true);
    // Alone at the wheel is a whole crew: training's borders are crossed that way.
    expect(arena.vehicleTravel('me', 'marina-bay')).toMatchObject({ crew: [], playerId: 'me' });
    arena.stationVehicle('car', { x: 40, z: 40, yaw: 0 }); expect(car()).toMatchObject({ x: 2, z: 1 });
  });
  it('gives a recruit plain dummies, and puts them where a skipped lesson leads', () => {
    const world = buildTutorialWorld();
    try {
      const { spawn, targets: at } = TUTORIAL_DISTRICT, environment: ArenaEnvironment = { ...world.environment!, passive: true, playerSpawn: spawn, range: { drill: 'classic', seed: 1, lane: at.length, bare: true, targets: at.map(t => ({ ...t, y: 0, yaw: 0 })) } };
      const arena = createArena(world.obstacles, 0, 'mixed', environment); arena.addPlayer('me', 'Me', 0, 0, FPS_WEAPONS, undefined, true);
      const me = () => arena.snapshot().actors[0], tick = () => { arena.setInput('me', { ...me(), playing: true }); arena.step(.05); };
      tick(); expect(me()).toMatchObject({ x: spawn.x, z: spawn.z });
      expect(arena.snapshot().range!.dummies.map(d => [d.phase, d.health, d.armor])).toEqual(at.map(() => ['active', 100, 0]));
      expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
      for (let step = 1; step < COURSE_STEPS.length; step++) { const to = tutorialCheckpoint(step); arena.placePlayer('me', { ...to, y: 1.75 }); tick(); tick(); expect(me(), COURSE_STEPS[step].id).toMatchObject(to); }
    } finally { world.dispose(); }
  });
});
