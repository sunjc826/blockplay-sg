import { FORCES_ARMAMENT } from './arena-roles';
import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { ARENA_TEAMS, EXERCISE_COLORS, FFA_AREAS, inStory, matchStory, sameArenaMatch, TDM_AREAS, validArenaMatch, type ArenaMatch, type MatchStory } from './arena-match';
import { alongside, hostile } from './arena-factions';
import { arenaCharacterLook } from './character-looks';
import { validArenaSnapshot } from './arena-runtime';
import { createRegionMovement } from './region-collision';
import { castBotLobby, togetherLobby } from './bot-talent';
import { DEFAULT_BOT_LOBBY, DEFAULT_BOT_SIDE } from './bot-lobby-setting';
import { matchSummary, MATCH_STORIES, storyModes } from './match-menu';
import { soloMatchPath } from './match-link';

const small = TDM_AREAS.find(area => !area.size)!, large = TDM_AREAS.find(area => area.size === 'large')!;
const everybody = { ...DEFAULT_BOT_SIDE, star: 1, dud: 1, stars: 2, duds: 1 };
const lobby = { roll: .37, enemy: everybody, friendly: everybody };
function match(story: MatchStory | undefined, area = small, over: Partial<ArenaEnvironment> = {}) {
  const environment: ArenaEnvironment = { bounds: area.bounds, move: createRegionMovement(area.bounds).move, spawns: [...area.spawns.alpha, ...area.spawns.bravo], teamDeathmatch: area, ...(story ? { story } : {}), lobby, ...over };
  return { environment, arena: createArena([], 0, 'mixed', environment, undefined, undefined, () => 0) };
}
const alone = () => {
  const area = FFA_AREAS.find(area => area.id === small.id)!;
  return match('war-games', small, { teamDeathmatch: undefined, freeForAll: area, spawns: area.spawns });
};

describe('what a match is about', () => {
  it('is War games unless it says otherwise, and a Free for All cannot say otherwise', () => {
    const tdm: ArenaMatch = { mode: 'team-deathmatch', area: small.id }, real = inStory(tdm, 'not-a-drill');
    expect([matchStory(tdm), matchStory(real), matchStory(inStory(real, 'war-games'))]).toEqual(['war-games', 'not-a-drill', 'war-games']);
    expect(inStory(real, 'war-games')).toEqual(tdm);
    expect(sameArenaMatch(tdm, real)).toBe(false); expect(sameArenaMatch(real, { ...real })).toBe(true);
    expect([tdm, real].every(validArenaMatch)).toBe(true);
    for (const bad of [{ ...tdm, story: 'war-games' }, { ...tdm, story: 'invasion' }, { mode: 'free-for-all', area: small.id, story: 'not-a-drill' }]) expect(validArenaMatch(bad)).toBe(false);
    expect(soloMatchPath(tdm)).toBe(`/play/team-deathmatch/${small.id}`); expect(soloMatchPath(real)).toBe(`/play/not-a-drill/team-deathmatch/${small.id}`);
    expect(storyModes('war-games').map(m => m.mode)).toEqual([...MATCH_STORIES['war-games'].modes]); expect(storyModes('not-a-drill').map(m => m.mode)).not.toContain('free-for-all');
    expect(matchSummary(real)).toMatchObject({ story: 'Not a Drill', capacity: expect.stringContaining('all on one side') });
  });
});

describe('War games', () => {
  it.each([small, large])('puts one uniform on both sides of $id, and each side\'s colours over it', area => {
    const { arena, environment } = match('war-games', area);
    for (const id of ['one', 'two', 'three']) arena.addPlayer(id, id);
    const snapshot = arena.snapshot(), { actors } = snapshot;
    expect(validArenaSnapshot(snapshot, environment)).toBe(true);
    expect(actors.every(a => a.faction === 'armed-forces' && a.exercise)).toBe(true);
    expect(ARENA_TEAMS.map(team => [...new Set(actors.filter(a => a.team === team).map(a => arenaCharacterLook(a).team))])).toEqual([[EXERCISE_COLORS.alpha], [EXERCISE_COLORS.bravo]]);
    // Players are shared between the sides, and one uniform makes nobody friends.
    expect(['one', 'two', 'three'].map(id => actors.find(a => a.id === id)!.team)).toEqual(['alpha', 'bravo', 'alpha']);
    const alpha = actors.filter(a => a.team === 'alpha'), bravo = actors.filter(a => a.team === 'bravo');
    expect(alpha.every(a => bravo.every(b => hostile(a, b) && !alongside(a, b)))).toBe(true);
    expect(alpha.every(a => alpha.every(b => a === b || !hostile(a, b) && alongside(a, b)))).toBe(true);
    // The forces' own weapons for all, in whichever version, and no two of one name.
    expect(actors.filter(a => a.bot).every(a => FORCES_ARMAMENT[a.role!]!.some(c => c.variant === a.variant))).toBe(true);
    expect(new Set(actors.map(a => a.name)).size).toBe(actors.length);
    arena.removePlayer('two');
    const after = arena.snapshot(); expect(validArenaSnapshot(after, environment)).toBe(true); expect(new Set(after.actors.map(a => a.name)).size).toBe(after.actors.length);
  });
  it('has named bots on either side', () => {
    const teams = new Set(Array.from({ length: 12 }, (_, i) => match('war-games', small, { lobby: { ...lobby, roll: i / 12 } }).arena.snapshot().actors.filter(a => a.talent !== undefined).map(a => a.team)).flat());
    expect([...teams].sort()).toEqual(['alpha', 'bravo']);
  });
  it('is everybody for themselves in a Free for All, in uniform and without colours, each with a weapon of its own choosing', () => {
    const { environment } = alone(), arena = createArena([], 4, 'mixed', environment, undefined, undefined, () => 0);
    arena.addPlayer('one', 'One');
    const snapshot = arena.snapshot(), { actors } = snapshot;
    expect(validArenaSnapshot(snapshot, environment)).toBe(true);
    expect(actors).toHaveLength(5); expect(actors.every(a => a.faction === 'armed-forces' && !a.exercise && !arenaCharacterLook(a).team)).toBe(true);
    expect(actors.every(a => actors.every(b => a === b || hostile(a, b) && !alongside(a, b)))).toBe(true);
    expect(actors.filter(a => a.bot).map(a => a.role)).toEqual(['assault', 'heavy', 'sniper', 'tank']);
    expect(actors.filter(a => a.bot).every(a => a.variant)).toBe(true);
  });
});

describe('Not a Drill', () => {
  it.each([small, large])('has every player and every named bot on Alpha in $id, against Black Kite', area => {
    for (let i = 0; i < 6; i++) {
      const { arena, environment } = match('not-a-drill', area, { lobby: { ...lobby, roll: i / 6 } });
      const before = arena.snapshot().actors.filter(a => a.talent !== undefined);
      expect(before.length).toBeGreaterThan(0); expect(before.every(a => a.team === 'alpha')).toBe(true);
      for (const id of ['one', 'two', 'three', 'four']) arena.addPlayer(id, id);
      const snapshot = arena.snapshot(), { actors } = snapshot;
      expect(validArenaSnapshot(snapshot, environment)).toBe(true);
      expect(actors.filter(a => !a.bot).map(a => a.team)).toEqual(['alpha', 'alpha', 'alpha', 'alpha']);
      expect(actors.every(a => a.faction === (a.team === 'alpha' ? 'armed-forces' : 'mercenaries') && !a.exercise && !arenaCharacterLook(a).team)).toBe(true);
      expect(actors.filter(a => a.talent !== undefined).every(a => a.team === 'alpha')).toBe(true);
      arena.removePlayer('two'); arena.reset(); expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
    }
  });
  it('has nobody sore at a player who is now beside them', () => {
    const { arena } = match('not-a-drill', small, { lobby: { ...lobby, sore: { by: 'one', bots: Object.fromEntries(['Harimau', 'Badang', 'Naga', 'Kancil', 'Sotong', 'Blur', 'Helang'].map(name => [name, 1])) } } });
    arena.addPlayer('one', 'One');
    expect(arena.snapshot().actors.some(a => a.sore)).toBe(false);
  });
  it('asks for as many as both sides were set to together, and for nobody when nobody is wanted', () => {
    const none = { ...DEFAULT_BOT_SIDE, stars: 0, duds: 0 };
    expect(togetherLobby({ enemy: { ...everybody, from: 4, to: 5 }, friendly: none }).friendly).toEqual({ ...everybody, from: 4, to: 5 });
    expect(castBotLobby({ roll: .5, ...togetherLobby({ enemy: none, friendly: none }) }, { friendly: 8, enemy: 0 }).size).toBe(0);
    expect(togetherLobby(DEFAULT_BOT_LOBBY).friendly).toEqual({ ...DEFAULT_BOT_SIDE, stars: DEFAULT_BOT_SIDE.stars * 2, duds: DEFAULT_BOT_SIDE.duds * 2 });
  });
});

it('refuses a snapshot of one story in a match of the other', () => {
  const games = match('war-games'), real = match('not-a-drill'), old = match(undefined);
  for (const a of [games, real, old]) for (const b of [games, real, old]) {
    // Black Kite's operators are in Not a Drill and nowhere else, so a match of no story will not have them either.
    const same = a === b || a === old && b === real;
    expect(validArenaSnapshot(a.arena.snapshot(), b.environment)).toBe(same);
  }
});
