import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { battleConditions, botHearing, botSight, botTube, CLEAR_DAY, type BattleConditions } from './bot-night';
import { FPS_WEAPONS } from './fps-rules';
import { minimapContactRange, MINIMAP_CONTACT_RANGE } from './minimap';
import { WEATHER, type WeatherId } from './world-events';

const NIGHT: BattleConditions = { darkness: 1, weather: 'sunny' };

describe('what a bot wears against the dark', () => {
  it('goes to the better soldiers only, and the better the soldier the better the tube', () => {
    expect([1, 2, 3].map(grade => botTube({ grade }))).toEqual([0, 0, 1]);
    // A dud holds a rank too, and a star always holds the top one: talent decides for both.
    expect([0, 1, 2, 3, 4, 5].map(talent => botTube({ grade: talent ? 3 : 1, talent }))).toEqual([0, 2, 2, 3, 3, 3]);
    expect(botTube({ grade: 3, elite: true })).toBe(3);
    expect(botTube({ grade: 3, talent: 2, commander: true })).toBe(3);
  });
});

describe('sight and hearing', () => {
  it('sees as far as the player\'s own minimap does with bare eyes', () => {
    for (const weather of Object.keys(WEATHER) as WeatherId[]) for (const darkness of [0, .5, 1])
      expect(Math.round(MINIMAP_CONTACT_RANGE * botSight({ darkness, weather }, 0))).toBe(minimapContactRange(darkness, weather));
  });
  it('gives back more of the dark with each generation, never better than day, and nothing of the weather', () => {
    const night = ([0, 1, 2, 3] as const).map(tube => botSight(NIGHT, tube));
    for (let i = 1; i < 4; i++) expect(night[i]).toBeGreaterThan(night[i - 1]);
    expect(night[3]).toBeLessThan(1);
    expect(botSight({ darkness: 0, weather: 'haze' }, 3)).toBe(botSight({ darkness: 0, weather: 'haze' }, 0));
    expect(botSight(CLEAR_DAY, 0)).toBe(1);
  });
  it('drowns sound in rain, and only in rain', () => {
    expect(botHearing(NIGHT)).toBe(1); expect(botHearing({ darkness: 0, weather: 'haze' })).toBe(1);
    expect(botHearing({ darkness: 0, weather: 'squall' })).toBeLessThan(botHearing({ darkness: 0, weather: 'showers' }));
  });
  it('makes a clear day of nonsense', () => {
    expect(battleConditions(undefined)).toEqual(CLEAR_DAY);
    expect(battleConditions({ darkness: NaN, weather: 'snow' as WeatherId })).toEqual(CLEAR_DAY);
    expect(battleConditions({ darkness: 7, weather: 'haze' })).toEqual({ darkness: 1, weather: 'haze' });
  });
});

const EVERYWHERE = { minX: -500, maxX: 500, minZ: -500, maxZ: 500 };
/** Seconds until a lone rifleman fires at somebody standing in the open, and its rank. Each one that falls first may be followed by one of another rank. */
function firstShot(fallen: number, conditions?: BattleConditions, below = false) {
  const distance = 90;
  const environment: ArenaEnvironment = {
    bounds: { ...EVERYWHERE, ...(below ? { groundHeight: () => -8, cellars: [{ ...EVERYWHERE, floor: -8, ceiling: -1, openings: [] }] } : {}) },
    spawns: [{ x: 0, z: distance }], playerSpawn: { x: 0, z: 0 }, endless: true,
    move: (p, dx, dz) => p.z === distance ? p : { x: p.x + dx, z: p.z + dz },
  };
  let hidden = true;
  const arena = createArena([], 1, 'assault', environment, undefined, undefined, (_p, _ray, range) => hidden ? 0 : range);
  if (conditions) arena.setConditions(conditions);
  const bot = () => arena.snapshot().actors.find(a => a.bot)!, steps = (n: number) => { for (let i = 0; i < n; i++) arena.step(.05); };
  arena.addPlayer('you', 'You', 0, 0, FPS_WEAPONS, undefined, true); arena.setPlayerHealthMultiplier('you', 10);
  for (let i = 0; i < fallen; i++) { arena.eliminateActor('you', bot().id); for (let n = 0; n < 2000 && !bot().alive; n++) arena.step(.05); }
  // Spawn protection runs out behind cover.
  steps(64); hidden = false;
  const before = bot().shots;
  for (let i = 0; i < 1200; i++) {
    const player = arena.snapshot().actors.find(a => a.id === 'you')!;
    arena.setInput('you', { ...player, playing: true }); arena.step(.05);
    if (bot().shots > before) return { seconds: (i + 1) * .05, rank: bot().rank!, y: bot().y };
  }
  throw Error('No detection in a minute');
}

describe('in a match', () => {
  const slower = (fallen: number, conditions: BattleConditions) => firstShot(fallen, conditions).seconds - firstShot(fallen).seconds;
  it('takes longer to make somebody out at night and in haze, and a veteran less so', () => {
    const ranks = new Map<number, number>();
    for (let fallen = 0; fallen < 20 && !(ranks.has(2) && ranks.has(3)); fallen++) { const { rank } = firstShot(fallen); if (!ranks.has(rank)) ranks.set(rank, fallen); }
    expect([...ranks.keys()]).toEqual(expect.arrayContaining([2, 3]));
    const regular = ranks.get(2)!, veteran = ranks.get(3)!;
    expect(slower(regular, NIGHT)).toBeGreaterThan(1);
    expect(slower(veteran, NIGHT)).toBeGreaterThan(0);
    expect(slower(veteran, NIGHT)).toBeLessThan(slower(regular, NIGHT) * .6);
    expect(slower(regular, { darkness: 0, weather: 'haze' })).toBeGreaterThan(1);
  });
  it('has neither night nor weather down in a station', () => {
    const below = firstShot(0, undefined, true); expect(below.y).toBeLessThan(-3);
    expect(firstShot(0, { darkness: 1, weather: 'squall' }, true).seconds).toBe(below.seconds);
  });
});
