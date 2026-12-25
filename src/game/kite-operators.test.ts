import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { TDM_AREAS } from './arena-match';
import { arenaCharacterLook } from './character-looks';
import { paintNameLabel, validArenaSnapshot } from './arena-runtime';
import { DEFAULT_BOT_LOBBY, DEFAULT_BOT_SIDE } from './bot-lobby-setting';
import { namedBotLook } from './bot-looks';
import { NAMED_BOTS } from './bot-records';
import { createBotTactics, decideBotTactic, type BotTacticContext } from './bot-tactics';
import { CALLSIGNS } from './bot-names';
import { FPS_WEAPONS } from './fps-rules';
import { isEnemyIssue, itemById, tierRank } from './armory-catalog';
import { actorRating, actorTitle, castKiteOperators, castName, heardFrom, isCall, KITE_OPERATORS, kiteFigure, kiteOperator } from './kite-operators';
import { lineupCard, lineupRows } from './match-lineup';
import { BARK_RANGE, barkKey, barkLines } from './npc-barks';

const rolls = Array.from({ length: 200 }, (_, i) => i / 200);
/** A roll that puts exactly this one in a small match. */
const rollFor = (name: string) => rolls.find(roll => { const cast = [...castKiteOperators(roll, 4).values()]; return cast.length === 1 && cast[0].name === name; })!;
const bounds = { minX: -150, maxX: 150, minZ: -150, maxZ: 150 };
function match(roll: number, over: Partial<ArenaEnvironment> = {}, sight = 0, size?: 'large') {
  const wide = size ? [-105, -75, -45, -15, 15, 45, 75, 105] : [-60, -20, 20, 60];
  const spawns = { alpha: wide.map(z => ({ x: -12, z })), bravo: wide.map(z => ({ x: 12, z })) };
  const area = { ...TDM_AREAS.find(a => a.size === size)!, bounds, spawns, patrols: [{ x: -6, z: 0 }, { x: 6, z: 0 }] } as unknown as (typeof TDM_AREAS)[number];
  const environment: ArenaEnvironment = { bounds, spawns: [...spawns.alpha, ...spawns.bravo], move: (p, dx, dz) => ({ x: p.x + dx, z: p.z + dz }), teamDeathmatch: area, story: 'not-a-drill', lobby: { ...DEFAULT_BOT_LOBBY, roll }, ...over };
  const see = { far: sight }, arena = createArena([], 0, 'mixed', environment, undefined, undefined, () => see.far);
  const actors = () => arena.snapshot().actors, find = (id: string) => actors().find(a => a.id === id)!;
  return { arena, environment, see, actors, find, step: (seconds: number) => { for (let t = 0; t < seconds; t += .05) arena.step(.05); } };
}

describe('who is in a match', () => {
  it('has one or two in a small match and two or three in a large one, each in a place of its own trade, the same for the same roll', () => {
    const seen = new Set<string>(), sizes = { 4: new Set<number>(), 8: new Set<number>() };
    for (const roll of rolls) for (const size of [4, 8] as const) {
      const cast = castKiteOperators(roll, size), names = [...cast.values()].map(o => o.name); names.forEach(name => seen.add(name)); sizes[size].add(cast.size);
      expect(new Set(names).size).toBe(names.length); expect(castKiteOperators(roll, size)).toEqual(cast);
      for (const [place, operator] of cast) expect(operator.slot === 'heavy' ? [3] : [0, 1, 4, 5, 6, 7].slice(0, size === 4 ? 2 : 6)).toContain(place);
    }
    expect([...seen].sort()).toEqual(KITE_OPERATORS.map(o => o.name).sort()); expect([...sizes[4]].sort()).toEqual([1, 2]); expect([...sizes[8]].sort()).toEqual([2, 3]);
    expect(castKiteOperators(NaN, 4).size).toBe(0);
  });
  it.each([undefined, 'large' as const])('takes ordinary soldiers’ places on Black Kite’s side of a %s match, which stays full and keeps its support and heavy gunner', size => {
    for (const roll of [.05, .3, .55, .8]) {
      const { arena, environment, actors } = match(roll, {}, 0, size), side = actors().filter(a => a.team === 'bravo'), own = side.filter(a => a.operator);
      expect(side).toHaveLength(size ? 8 : 4); expect(own.map(a => a.operator).sort()).toEqual([...castKiteOperators(roll, size ? 8 : 4).values()].map(o => o.name).sort());
      expect(actors().filter(a => a.team === 'alpha').every(a => a.operator === undefined)).toBe(true);
      expect(side.filter(a => a.role === 'tank')).toHaveLength(1); expect(side.filter(a => a.role === 'heavy')).toHaveLength(1);
      for (const actor of own) {
        const operator = kiteOperator(actor.operator)!;
        expect(actor).toMatchObject({ name: `${operator.title} ${operator.name}`, role: operator.role, rank: 3 }); expect(actor.talent).toBeUndefined();
        expect(operator.armament.map(c => c.variant)).toContain(actor.variant); expect(actor.name.length).toBeLessThanOrEqual(20);
      }
      expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
      arena.addPlayer('one', 'One'); arena.reset(); expect(actors().filter(a => a.operator).map(a => a.operator).sort()).toEqual(own.map(a => a.operator).sort());
    }
  });
  it('is nobody in War games, nor where nobody out of the ordinary was asked for', () => {
    const none = { ...DEFAULT_BOT_SIDE, stars: 0, duds: 0 };
    expect(match(.3, { story: 'war-games' }).actors().some(a => a.operator)).toBe(false);
    expect(match(.3, { lobby: { roll: .3, friendly: none, enemy: none } }).actors().some(a => a.operator)).toBe(false);
    expect(match(.3, { lobby: undefined }).actors().some(a => a.operator)).toBe(false);
  });
  it('refuses a snapshot with an operator nobody has heard of, or on the wrong side', () => {
    const { arena, environment } = match(.3), good = arena.snapshot(), change = (at: (a: (typeof good.actors)[number]) => boolean, operator: string) => ({ ...good, actors: good.actors.map(a => at(a) ? { ...a, operator } : a) });
    expect(validArenaSnapshot(good, environment)).toBe(true);
    expect(validArenaSnapshot(change(a => !!a.operator, 'Magpie'), environment)).toBe(false); expect(validArenaSnapshot(change(a => a.team === 'alpha', 'Koel'), environment)).toBe(false);
  });
});

describe('what they are', () => {
  it('have names nobody else goes by, better guns than the issue, and are no tougher than a veteran in the job', () => {
    for (const operator of KITE_OPERATORS) {
      expect([...NAMED_BOTS, ...CALLSIGNS]).not.toContain(operator.name);
      for (const { variant } of operator.armament) expect(isEnemyIssue(itemById(variant))).toBe(true);
      if (!operator.takes) for (const { variant } of operator.armament) expect(tierRank(itemById(variant)!.tier)).toBeGreaterThanOrEqual(tierRank('Elite'));
      expect(operator.skill.grade).toBe(3);
    }
  });
  it('wear models of their own, near and far, over Black Kite’s uniform', () => {
    for (const { name, role } of KITE_OPERATORS) {
      const base = arenaCharacterLook({ bot: true, role, id: name, faction: 'mercenaries', rank: 3 }), look = namedBotLook(name, base);
      expect(look.figure).toBe(kiteFigure(name)); expect(look.figureSkin).toBe(true); expect(look.patches).toEqual(base.patches);
      const near = readFileSync(`public/models/people/${kiteFigure(name)}.glb`).length, far = readFileSync(`public/models/people/${kiteFigure(name)}-far.glb`).length; expect(far).toBeLessThan(near * .5);
    }
  });
  it('are shown with a title, a rating, a diamond in place of chevrons, and a stop in the lineup', () => {
    const { arena, actors } = match(rollFor('Koel')); arena.addPlayer('one', 'One');
    const koel = actors().find(a => a.operator)!; expect([castName(koel), actorTitle(koel), actorRating(koel)]).toEqual(['Koel', 'Marksman', kiteOperator('Koel')!.skill.rating]);
    const row = lineupRows(arena.snapshot(), 'one')[1], member = row.members.find(m => m.named === 'Koel')!;
    expect(lineupCard(row, member)).toMatchObject({ name: 'Koel', title: 'Marksman', operator: true, star: false, side: 'Against you' });
    const drawn: string[] = [], context = new Proxy({}, { get: (_, key) => key === 'measureText' ? () => ({ width: 100 }) : () => { drawn.push(String(key)); }, set: () => true }) as CanvasRenderingContext2D;
    paintNameLabel(context, koel, '#fff'); expect(drawn.filter(k => k === 'closePath')).toHaveLength(1); expect(drawn).not.toContain('stroke');
  });
  it('say their own lines on the radio, and never type in the chat', () => {
    const speaker = { faction: 'mercenaries', role: 'heavy', rank: 3, operator: 'Hornbill' };
    expect(barkLines(speaker, 'contact')).toEqual(kiteOperator('Hornbill')!.lines.contact); expect(barkKey(speaker, 'contact', barkLines(speaker, 'contact')[0])).toBe('hornbill.contact.0');
    // An event they have no words of their own for is said as anybody would.
    expect(barkLines(speaker, 'man-down')).toEqual(barkLines({ ...speaker, operator: undefined }, 'man-down'));
    for (const { lines, takes, call } of KITE_OPERATORS) for (const line of [...Object.values(lines).flat(), ...takes?.says ?? [], ...call ? [call.line] : []]) expect(line.length).toBeLessThanOrEqual(90);
  });
});

describe('what each of them does', () => {
  const lost: BotTacticContext = { visible: false, trail: true, wounded: false, magazine: 1, reloading: false, targetWeak: false, allies: 1, foes: 1 };
  const choices = (name: string) => { const seen: Record<string, number> = {}; let n = 0; const random = () => (n += .618034) % 1;
    for (let i = 0; i < 200; i++) { const state = createBotTactics(random, kiteOperator(name)!.profile); state.lost = 2; const tactic = decideBotTactic(state, lost, random); seen[tactic] = (seen[tactic] ?? 0) + 1; } return seen; };
  it('Nightjar goes round when he loses sight of you, and Hornbill never follows', () => {
    expect(choices('Nightjar').flank).toBeGreaterThan(170);
    expect(choices('Hornbill')).toEqual({ fallback: 200 });
    let n = 0; const random = () => (n += .618034) % 1, state = createBotTactics(random, kiteOperator('Hornbill')!.profile);
    for (let i = 0; i < 100; i++) expect(['fight', 'fallback']).toContain(decideBotTactic(state, { ...lost, visible: true, targetWeak: true, distance: 10 }, random));
  });
  it('Koel is heard before he fires, from further off than talk', () => {
    const { arena, see, actors } = match(rollFor('Koel')); see.far = Infinity;
    const id = actors().find(a => a.operator)!.id, whistle = kiteOperator('Koel')!.call!.line; let heard = -1, shot = -1;
    for (let t = 0; t < 30 && shot < 0; t += .05) { arena.step(.05); const s = arena.snapshot(); if (heard < 0 && s.barks?.some(b => b.actor === id && b.text === whistle)) heard = t; if (s.actors.find(a => a.id === id)!.shots > 0) shot = t; }
    expect(heard).toBeGreaterThanOrEqual(0); expect(shot - heard).toBeGreaterThan(.5);
    const koel = actors().find(a => a.id === id)!; expect(isCall(koel, whistle)).toBe(true); expect(heardFrom(koel, whistle, BARK_RANGE.overheard)).toBe(90); expect(heardFrom(koel, 'New perch.', BARK_RANGE.overheard)).toBe(BARK_RANGE.overheard);
  });
  it('Drongo goes and gets the gun of a player he has killed, uses it, and drops it when he dies', () => {
    const { arena, environment, see, actors, find } = match(rollFor('Drongo')), item = 'sar-vanguard', drongo = actors().find(a => a.operator)!.id;
    const weapons = FPS_WEAPONS.map((w, i) => i === 0 ? { ...w, equipment: { variant: item } } : w);
    arena.addPlayer('one', 'One', 0, 0, weapons, undefined, false, [0]);
    // Only the two of them have anything to do with it.
    let said = false, took = false;
    for (let t = 0; t < 240 && !took; t += .05) {
      const him = find(drongo), me = find('one'); see.far = me.alive ? Infinity : 0;
      if (me.alive) arena.setInput('one', { ...me, x: him.x + 6, z: him.z, playing: true });
      arena.step(.05); took = find(drongo).variant === item; said ||= (arena.snapshot().barks ?? []).some(b => b.actor === drongo && kiteOperator('Drongo')!.takes!.says.includes(b.text));
    }
    const deaths = find(drongo).deaths; let dropped = false; see.far = Infinity;
    for (let t = 0; t < 120 && find(drongo).deaths === deaths; t += .05) { arena.step(.05); dropped = !!arena.snapshot().weaponDrops?.some(d => d.catalogId === item); }
    expect(took).toBe(true); expect(said).toBe(true); expect(dropped).toBe(true); expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  });
});
