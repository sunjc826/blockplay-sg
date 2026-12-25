import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { TDM_AREAS, matchRules } from './arena-match';
import { HARDPOINT_AREA, HARDPOINT_RULES } from './hardpoint';
import { validArenaSnapshot } from './arena-runtime';
import { getArenaRole } from './arena-roles';
import { itemById } from './armory-catalog';
import { DEFAULT_BOT_LOBBY, DEFAULT_BOT_SIDE } from './bot-lobby-setting';
import { FPS_WEAPONS } from './fps-rules';
import { COMMANDER, commanderDue, validCommander, type CommanderView } from './commander-arrival';
import { COMMANDER_CARD, commanderWorth, createCommanderScene } from './commander-scene';
import { actorRating, actorTitle, castKiteCommander, castName, KITE_COMMANDERS, KITE_OPERATORS, kiteFigure, kiteOperator } from './kite-operators';

const bounds = { minX: -150, maxX: 150, minZ: -150, maxZ: 150 };
const rolls = Array.from({ length: 400 }, (_, i) => i / 400), rollFor = (name: string) => rolls.find(roll => castKiteCommander(roll)?.name === name)!;
/** A match in which nobody can see anybody, so that the only deaths are the ones a test asks for. */
function match(roll: number, over: Partial<ArenaEnvironment> = {}, roof = false) {
  const spawns = { alpha: [-60, -20, 20, 60].map(z => ({ x: -12, z })), bravo: [-60, -20, 20, 60].map(z => ({ x: 12, z })) };
  const area = { ...TDM_AREAS.find(a => a.size === undefined)!, bounds, spawns, patrols: [{ x: -6, z: 0 }, { x: 6, z: 0 }] } as unknown as (typeof TDM_AREAS)[number];
  const environment: ArenaEnvironment = { bounds, spawns: [...spawns.alpha, ...spawns.bravo], move: (p, dx, dz) => ({ x: p.x + dx, z: p.z + dz }), teamDeathmatch: area, story: 'not-a-drill', lobby: { ...DEFAULT_BOT_LOBBY, roll }, ...over };
  // Walls everywhere, but for the moment a test fires a round.
  let clear = false;
  const arena = createArena([], 0, 'mixed', environment, undefined, undefined, (_from, ray, range = 240) => ray.y > .9 ? roof ? 3 : range : clear ? range : 0);
  const actors = () => arena.snapshot().actors, find = (id: string) => actors().find(a => a.id === id)!;
  const step = (seconds: number) => { for (let t = 0; t < seconds - 1e-6; t += .05) arena.step(.05); };
  for (const [i, id] of ['one', 'two'].entries()) { arena.addPlayer(id, id, 0, 0, FPS_WEAPONS.map(w => ({ ...w, damage: 250, capacity: 200 }))); arena.placePlayer(id, { x: -140, y: 1.75, z: -140 + i * 5 }); }
  /** One of the two players puts rounds into him from beside him, and goes back to a far corner. */
  const hit = (id: string, by: string) => { const at = find(id); clear = true; arena.placePlayer(by, { x: at.x - 2, y: at.y, z: at.z }); arena.shoot(by, find(by), { x: 1, y: 0, z: 0 }, find(by).weapon); arena.step(.02); clear = false; };
  const kill = (id: string, by = 'one') => { for (let i = 0; i < 40 && find(id).alive; i++) { hit(id, by); step(.2); } arena.placePlayer(by, { x: -140, y: 1.75, z: by === 'one' ? -140 : -135 }); expect(find(id).alive).toBe(false); };
  /** Runs to when he is due and has a rifleman killed for him. */
  const send = () => {
    step(matchRules(area).duration * COMMANDER.due + .1);
    const plain = actors().filter(a => a.team === 'bravo' && !a.operator), soldier = plain.find(a => a.role === 'assault') ?? plain[0]; kill(soldier.id); step(.05); return soldier;
  };
  return { arena, environment, actors, find, step, hit, kill, send, view: () => arena.snapshot().commander };
}

describe('who commands', () => {
  it('is one of two, Brahminy about one match in four, and the same for the same roll', () => {
    const names = rolls.map(roll => castKiteCommander(roll)!.name), rare = names.filter(name => name === 'Brahminy').length / names.length;
    expect(new Set(names)).toEqual(new Set(['Shrike', 'Brahminy'])); expect(rare).toBeGreaterThan(.18); expect(rare).toBeLessThan(.32);
    expect(rolls.map(roll => castKiteCommander(roll)!.name)).toEqual(names); expect(castKiteCommander(NaN)).toBeUndefined();
  });
  it('is somebody apart from the operators, with a model, a picture, a gun of its own and a name that fits its label', () => {
    for (const man of KITE_COMMANDERS) {
      expect(KITE_OPERATORS).not.toContain(man); expect(kiteOperator(man.name)).toBe(man); expect(man.skill.rating).toBeGreaterThan(Math.max(...KITE_OPERATORS.map(o => o.skill.rating)));
      expect(`${man.title} ${man.name}`.length).toBeLessThanOrEqual(20);
      for (const file of [`models/people/${kiteFigure(man.name)}.glb`, `models/people/${kiteFigure(man.name)}-far.glb`, `commanders/${man.name.toLowerCase()}.webp`]) expect(existsSync(`public/${file}`), file).toBe(true);
      for (const { variant } of man.armament) expect(itemById(variant)?.tier).toBe('Legendary');
      const { arrives, returns, welcome, fallen, seen, orders } = man.commander!;
      for (const line of [arrives, ...returns, ...welcome, ...fallen, ...seen, ...(orders ?? [])]) expect(line.length).toBeLessThanOrEqual(140);
    }
  });
});

describe('his coming', () => {
  it('waits until a third of the way in and for a soldier to fall, and takes that soldier’s place and row', () => {
    const { arena, environment, actors, find, step, send, view } = match(rollFor('Shrike'));
    step(5); expect(view()).toBeUndefined();
    const soldier = send();
    expect(view()).toMatchObject({ name: 'Shrike', actor: soldier.id, phase: 'inbound', arrivals: 0, air: true });
    expect(arena.snapshot().events?.map(e => e.kind)).toContain('commander-drop'); expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
    // Nobody else is short of a place meanwhile, and he is not back in three seconds like anybody else.
    step(COMMANDER.warning - 1); expect(find(soldier.id).alive).toBe(false); expect(actors().filter(a => a.team === 'bravo')).toHaveLength(4);
    step(1.5);
    const up = find(soldier.id); expect(up).toMatchObject({ alive: true, parachuting: true, operator: 'Shrike', name: 'Commander Shrike', health: 150, armor: 150, deaths: 1, variant: 'xm8-sovereign' });
    expect(up.y).toBeGreaterThan(30); expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
    step(COMMANDER.descent); const down = find(soldier.id);
    expect(down.parachuting).toBeUndefined(); expect(down.y).toBeLessThan(2); expect(view()).toMatchObject({ phase: 'here', arrivals: 1 }); expect(view()!.at).toBeUndefined();
    expect(castName(down)).toBe('Shrike'); expect(actorTitle(down)).toBe('Commander'); expect(actorRating(down)).toBe(2100);
    expect(actors().filter(a => a.team === 'bravo')).toHaveLength(4); expect(actors().filter(a => kiteOperator(a.operator)?.commander)).toHaveLength(1);
    expect(arena.snapshot().barks?.some(b => kiteOperator('Shrike')!.commander!.seen.includes(b.text))).toBe(true);
  });
  it('cannot be ended before he lands', () => {
    const { find, step, send, hit } = match(rollFor('Shrike')), { id } = send(); step(COMMANDER.warning + 2);
    for (let i = 0; i < 4; i++) { hit(id, 'one'); step(.2); } expect(find(id)).toMatchObject({ alive: true, health: 150 });
  });
  it('is on foot where there is a roof over everything', () => {
    const { step, send, view, find } = match(rollFor('Shrike'), {}, true), { id } = send();
    expect(view()).toMatchObject({ phase: 'inbound' }); expect(view()!.air).toBeUndefined();
    step(COMMANDER.warning + .5); expect(view()).toMatchObject({ phase: 'here', arrivals: 1 }); expect(find(id).parachuting).toBeUndefined();
  });
  it('happens in no other kind of match, nor where nobody out of the ordinary was asked for', () => {
    const none = { ...DEFAULT_BOT_SIDE, stars: 0, duds: 0 };
    for (const over of [{ story: 'war-games' as const }, { lobby: { ...DEFAULT_BOT_LOBBY, friendly: none, enemy: none, roll: .3 } }]) {
      const { step, actors, kill, view } = match(.3, over); step(101); for (const a of actors().filter(a => a.team === 'bravo')) kill(a.id); step(1); expect(view()).toBeUndefined();
    }
  });
});

describe('after that', () => {
  const landed = (name: string) => { const m = match(rollFor(name)), { id, role: slot } = m.send(); m.step(COMMANDER.warning + COMMANDER.descent + 2); expect(m.view()!.phase).toBe('here'); return { ...m, id, slot }; };
  it('drops his gun when he is killed, is half a minute coming back, and comes back every time', () => {
    const { arena, id, kill, step, find, view } = landed('Shrike');
    for (let life = 2; life <= 3; life++) {
      kill(id); expect(view()).toMatchObject({ phase: 'down' }); expect(arena.snapshot().weaponDrops?.some(d => d.catalogId === 'xm8-sovereign')).toBe(true);
      step(COMMANDER.back - 1); expect(find(id).alive).toBe(false);
      step(1.5); expect(find(id)).toMatchObject({ alive: true, name: 'Commander Shrike', armor: 150 }); expect(find(id).parachuting).toBeUndefined(); expect(view()).toMatchObject({ phase: 'here', arrivals: life });
      step(3);
    }
  });
  it('is worth three to the side that kills him, where a soldier is one, and never takes a side past the limit', () => {
    const { arena, environment, actors, step, send, kill } = match(rollFor('Shrike')), { id } = send(), scores = () => arena.snapshot().teamDeathmatch!.scores;
    expect(scores()).toEqual({ alpha: 1, bravo: 0 }); step(COMMANDER.warning + COMMANDER.descent + 3); kill(id); expect(scores()).toEqual({ alpha: 1 + COMMANDER.worth.kills, bravo: 0 });
    expect(actors().find(a => a.id === 'one')!.kills).toBe(2); expect(arena.snapshot().score!.events.flatMap(e => e.parts.map(p => p[0]))).toContain('commander');
    const limit = matchRules(environment.teamDeathmatch!).scoreLimit;
    while (scores().alpha < limit - 1) { const next = actors().find(a => a.team === 'bravo' && a.alive && a.id !== id); if (next) kill(next.id); else step(1); }
    for (let i = 0; i < 60 && !actors().find(a => a.id === id)!.alive; i++) step(1);
    step(4); kill(id); expect(scores().alpha).toBe(limit); expect(arena.snapshot().finished).toBe(true); expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  });
  it('is worth ten seconds held in Hardpoint, where a soldier is worth nothing', () => {
    const { arena, step, send, kill, view } = match(rollFor('Shrike'), { teamDeathmatch: undefined, hardpoint: { area: { ...HARDPOINT_AREA, bounds } as typeof HARDPOINT_AREA, sites: [{ id: 'far', name: 'Far', x: 140, y: 0, z: 140, radius: 3 }] } as unknown as ArenaEnvironment['hardpoint'] });
    const alpha = () => arena.snapshot().hardpoint!.scores.alpha; step(HARDPOINT_RULES.duration * COMMANDER.due);
    const { id } = send(); expect(view()).toMatchObject({ phase: 'inbound', actor: id }); expect(alpha()).toBe(0);
    step(COMMANDER.warning + COMMANDER.descent + 3); expect(alpha()).toBe(0); kill(id); expect(alpha()).toBe(COMMANDER.worth.held);
  });
  it('goes after whoever has killed the most of his side', () => {
    const { id, actors, kill, step, view } = landed('Shrike'); step(COMMANDER.every + 1); expect(view()!.quarry).toBe('one');
    const [first, second] = actors().filter(a => a.team === 'bravo' && a.id !== id);
    kill(first.id, 'two'); step(COMMANDER.every + 1); kill(second.id, 'two'); step(COMMANDER.every + 1);
    expect(actors().find(a => a.id === 'two')!.kills).toBeGreaterThan(actors().find(a => a.id === 'one')!.kills); expect(view()!.quarry).toBe('two');
  });
  it('gives the soldier his place back when the match starts over', () => {
    const { arena, environment, id, slot, find, step, view } = landed('Brahminy'); arena.reset(); step(.1);
    expect(view()).toBeUndefined(); const again = find(id), usual = getArenaRole(again.role)!; expect(again.operator).toBeUndefined(); expect(again.name).not.toContain('Brahminy'); expect(again).toMatchObject({ role: slot, health: usual.health, deaths: 0 }); expect(again.variant).not.toBe('g36-regent');
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  });
});

describe('what the screen makes of it', () => {
  const view = (over: Partial<CommanderView>): CommanderView => ({ name: 'Shrike', actor: 'a', phase: 'inbound', since: 100, arrivals: 0, ...over }), where = () => '40 m left';
  it('warns with a countdown, names him once he lands, and says when he is down and back', () => {
    const scene = createCommanderScene(); scene.update(undefined, 99, 'me', where);
    const inbound = view({ at: { x: 0, z: 0 }, air: true });
    expect(scene.update(inbound, 100, 'me', where)).toMatchObject({ moment: 'inbound', card: null, banner: { text: 'BLACK KITE COMMANDER INBOUND · 16s · 40 m left' } });
    expect(scene.update(inbound, 101, 'me', where).moment).toBeUndefined();
    expect(scene.update(inbound, 110, 'me', where).banner?.text).toBe('SHRIKE IS COMING DOWN · 40 m left');
    const here = view({ phase: 'here', since: 116, arrivals: 1 }), landed = scene.update(here, 116, 'me', where);
    expect(landed).toMatchObject({ moment: 'landed', card: { name: 'Shrike', title: 'Commander', line: 'Which one of you is costing me money?' } }); expect(landed.banner).toBeUndefined();
    expect(scene.update(here, 116 + COMMANDER_CARD.seconds, 'me', where).card).toBeNull();
    expect(scene.update(view({ phase: 'down', since: 130, arrivals: 1 }), 130, 'me', where)).toMatchObject({ moment: 'down', banner: { text: 'SHRIKE IS DOWN · BLACK KITE’S AIM IS SHAKEN' } });
    expect(scene.update(view({ phase: 'here', since: 160, arrivals: 2 }), 160, 'me', where)).toMatchObject({ moment: 'back', card: null, banner: { text: 'SHRIKE IS BACK' } });
  });
  it('says what he is worth in the match being played', () => {
    expect(commanderWorth({ teamDeathmatch: {} })).toBe('3 points'); expect(commanderWorth({ hardpoint: {} })).toBe('10 points'); expect(commanderWorth({})).toBeUndefined();
    const scene = createCommanderScene(), at = () => '', view = { name: 'Shrike', actor: 'x', since: 0, arrivals: 0 } as const;
    scene.update({ ...view, phase: 'inbound' }, 0, 'me', at, '3 points'); expect(scene.update({ ...view, phase: 'here', arrivals: 1, since: 16 }, 16.1, 'me', at, '3 points').card).toMatchObject({ worth: '3 points' });
    expect(scene.update({ ...view, phase: 'down', arrivals: 1, since: 40 }, 40.1, 'me', at, '3 points').banner?.text).toContain('3 POINTS');
  });
  it('tells the one he is after, once', () => {
    const scene = createCommanderScene(), after = view({ phase: 'here', since: 100, arrivals: 1, quarry: 'me' }); scene.update(view({ phase: 'here', arrivals: 1 }), 110, 'me', where);
    expect(scene.update(after, 111, 'me', where)).toMatchObject({ moment: 'hunted', banner: { text: 'SHRIKE IS COMING FOR YOU' } });
    expect(scene.update(after, 112, 'me', where).moment).toBeUndefined(); expect(scene.update(after, 120, 'me', where).banner).toBeUndefined();
    expect(createCommanderScene().update(after, 111, 'somebody else', where).moment).toBeUndefined();
  });
  it('does not play the entrance to somebody who joins after it', () => {
    expect(createCommanderScene().update(view({ phase: 'here', since: 100, arrivals: 1 }), 140, 'me', where)).toEqual({ card: null });
  });
  it('believes only a commander who could be there', () => {
    const actors = new Set(['a']), known = (name: string) => name === 'Shrike', good = view({ at: { x: 1, z: 2 }, air: true });
    expect(validCommander(good, 100, known, actors)).toBe(true); expect(commanderDue(good, 100)).toBe(COMMANDER.warning + COMMANDER.descent);
    for (const bad of [{ name: 'Koel' }, { actor: 'b' }, { phase: 'away' }, { since: 200 }, { arrivals: -1 }, { at: { x: NaN, z: 0 } }, { quarry: 'b' }]) expect(validCommander({ ...good, ...bad }, 100, known, actors)).toBe(false);
    expect(validCommander(null, 100, known, actors)).toBe(false);
  });
});
