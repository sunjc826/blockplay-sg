import { describe, expect, it } from 'vitest';
import { inStory, matchStory, overtimeRule, TDM_AREAS, validArenaMatch, type TeamDeathmatchArea } from './arena-match';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { matchMode, createMatchAnnouncer, matchResultEvent } from './match-callouts';
import { spreadSigns, stockList, stockSigns, stockTask } from './stock-signs';
import { createStockTake, isHeavy, stockErrands, stockGuards, stockRooms, stockRules, stockShelf, STOCK_ITEMS, STOCK_RULES, type StockActor, type StockItem } from './stock-take';
import { createRegionMovement } from './region-collision';
import { advanceCarry, createCarryHold } from './carry-viewmodel';

const rooms = { alpha: { x: 0, y: 0, z: 0 }, bravo: { x: 60, y: 0, z: 0 } };
const soldier = (id: string, team: 'alpha' | 'bravo', x: number, z = 0): StockActor => ({ id, team, x, y: 1.75, z, alive: true });
const take = (random = () => 0) => createStockTake('dragon-courtyard', rooms, stockRules(), random);
const ground = () => 0;

describe('Stock take rules', () => {
  it('starts both sides with the same list, no sort twice', () => {
    const items = take(Math.random).items(), of = (side: string) => items.filter(i => i.side === side).map(i => i.kind);
    expect(of('alpha')).toEqual(of('bravo')); expect(new Set(of('alpha')).size).toBe(STOCK_RULES.slots);
    expect(items.every(i => i.at === 'stores')).toBe(true);
  });
  it('is carried off by the other side, brought home for its points, and made up by another sort', () => {
    const game = take(), item = game.items().find(i => i.side === 'bravo')!, thief = soldier('a', 'alpha', item.x, item.z);
    expect(game.step(1, [thief], ground)).toEqual([{ type: 'taken', kind: item.kind, side: 'bravo', by: 'a' }]);
    expect(game.carrying('a')).toBe(item.kind);
    thief.x = 30; thief.z = 0; expect(game.step(2, [thief], ground)).toEqual([]);
    thief.x = STOCK_RULES.home - .1; expect(game.step(3, [thief], ground)).toEqual([{ type: 'home', kind: item.kind, side: 'bravo', by: 'a' }]);
    expect(game.scores()).toEqual({ alpha: STOCK_ITEMS[item.kind].points, bravo: 0 });
    game.step(3 + STOCK_RULES.restock - .1, [], ground); expect(game.items().filter(i => i.side === 'bravo')).toHaveLength(STOCK_RULES.slots - 1);
    game.step(3 + STOCK_RULES.restock, [], ground);
    const now = game.items().filter(i => i.side === 'bravo'); expect(now).toHaveLength(STOCK_RULES.slots); expect(now.map(i => i.kind)).not.toContain(item.kind);
  });
  it('lies where its carrier fell, until its own side touches it or the time is up', () => {
    const game = take(), item = game.items().find(i => i.side === 'bravo')!, thief = soldier('a', 'alpha', item.x, item.z);
    game.step(1, [thief], ground); thief.x = 25; game.step(2, [thief], ground); thief.alive = false;
    expect(game.step(3, [thief], ground)[0]).toMatchObject({ type: 'down', by: 'a' });
    expect(game.items().find(i => i.id === item.id)).toMatchObject({ at: 'down', x: 25 });
    expect(game.step(4, [soldier('b', 'bravo', 25.5)], ground)[0]).toMatchObject({ type: 'back', by: 'b' });
    expect(game.items().find(i => i.id === item.id)).toMatchObject({ at: 'stores', x: item.x });
    thief.alive = true; thief.x = item.x; game.step(20, [thief], ground); thief.alive = false; game.step(21, [thief], ground);
    expect(game.step(21 + STOCK_RULES.lies - .1, [], ground)).toEqual([]);
    expect(game.step(21 + STOCK_RULES.lies, [], ground)[0]).toMatchObject({ type: 'back', by: undefined });
  });
  it('gives nobody two things, and nothing heavy to somebody shooting', () => {
    const game = take(), theirs = game.items().filter(i => i.side === 'bravo'), thief = soldier('a', 'alpha', theirs[0].x, theirs[0].z);
    game.step(1, [thief], ground); thief.x = theirs[1].x; thief.z = theirs[1].z; game.step(2, [thief], ground);
    expect(game.items().filter(i => i.by === 'a')).toHaveLength(1);
    const other = createStockTake('dragon-courtyard', rooms, stockRules(), () => .999), load = other.items().find(i => i.side === 'bravo' && isHeavy(i.kind))!;
    other.fired('a', 1); const shooter = soldier('a', 'alpha', load.x, load.z);
    expect(other.step(1 + STOCK_RULES.busy - .1, [shooter], ground)).toEqual([]); expect(other.step(1 + STOCK_RULES.busy, [shooter], ground)).toHaveLength(1);
  });
  it('is only a War games mode, in every arena', () => {
    for (const { id } of TDM_AREAS) { const match = { mode: 'stock-take', area: id } as const; expect(validArenaMatch(match)).toBe(true); expect(matchStory(inStory(match, 'not-a-drill'))).toBe('war-games'); }
    expect(validArenaMatch({ mode: 'stock-take', area: 'nowhere' })).toBe(false); expect(validArenaMatch({ mode: 'stock-take', area: 'dragon-courtyard', story: 'not-a-drill' })).toBe(false);
    expect(overtimeRule('stock-take')).toMatch(/home/i);
  });
  it('has each side’s stores inside the arena, on its own half, with room between the two', () => {
    for (const area of TDM_AREAS) {
      const at = stockRooms(area.id)!, mid = (team: 'alpha' | 'bravo') => ({ x: area.spawns[team].reduce((n, p) => n + p.x, 0) / area.spawns[team].length, z: area.spawns[team].reduce((n, p) => n + p.z, 0) / area.spawns[team].length });
      for (const team of ['alpha', 'bravo'] as const) {
        const { x, z } = at[team], far = (p: { x: number; z: number }) => Math.hypot(p.x - x, p.z - z);
        expect(x > area.bounds.minX && x < area.bounds.maxX && z > area.bounds.minZ && z < area.bounds.maxZ, area.id).toBe(true);
        expect(far(mid(team)), area.id).toBeLessThan(far(mid(team === 'alpha' ? 'bravo' : 'alpha')));
        const shelves = Array.from({ length: stockRules(area).slots }, (_, i) => stockShelf(at, team, i, stockRules(area).slots));
        expect(shelves.every(s => Math.hypot(s.x - x, s.z - z) < STOCK_RULES.home), area.id).toBe(true);
      }
      expect(Math.hypot(at.alpha.x - at.bravo.x, at.alpha.z - at.bravo.z), area.id).toBeGreaterThan(20);
    }
  });
});

describe('who goes where', () => {
  const item = (id: string, side: 'alpha' | 'bravo', at: StockItem['at'], x: number, by?: string): StockItem => ({ id, kind: 'generator', side, at, x, y: 0, z: 0, ...(by ? { by } : {}) });
  it('sends one after what is being carried off, one to each prize, and leaves one by the stores', () => {
    const bots = [soldier('a1', 'alpha', 5), soldier('a2', 'alpha', 20), soldier('a3', 'alpha', 25), soldier('a4', 'alpha', 30)], items = [item('mine', 'alpha', 'stores', 0), item('x', 'bravo', 'stores', 60), item('y', 'bravo', 'stores', 61)];
    const errands = stockErrands('alpha', bots, items, rooms, bots);
    expect(errands.size).toBe(4); expect([...errands.values()].filter(e => e.duty === 'guard')).toHaveLength(stockGuards(4)); expect(errands.get('a1')!.duty).toBe('guard');
    expect(new Set([...errands.values()].filter(e => e.duty === 'fetch').map(e => e.item))).toEqual(new Set(['x', 'y']));
    const thief = soldier('b1', 'bravo', 28), later = stockErrands('alpha', bots, [item('mine', 'alpha', 'carried', 28, 'b1'), item('x', 'bravo', 'carried', 25, 'a3'), item('y', 'bravo', 'stores', 61)], rooms, [...bots, thief], errands);
    expect(later.get('a3')).toMatchObject({ duty: 'carry', to: rooms.alpha }); expect([...later.values()].some(e => e.duty === 'chase' && e.item === 'mine')).toBe(true);
  });
  it('is the same whichever order the bots are listed in', () => {
    const bots = [soldier('a1', 'alpha', 5), soldier('a2', 'alpha', 20), soldier('a3', 'alpha', 25)], items = [item('x', 'bravo', 'stores', 60)];
    const of = (list: StockActor[]) => Object.fromEntries([...stockErrands('alpha', list, items, rooms, list)].sort());
    expect(of(bots)).toEqual(of([...bots].reverse()));
  });
});

describe('what the player is shown', () => {
  const state = (items: StockItem[]) => ({ area: 'dragon-courtyard', scores: { alpha: 0, bravo: 0 }, items }), base = { y: 0, z: 0 };
  const mine: StockItem = { ...base, id: 'm', kind: 'rice-cooker', side: 'alpha', at: 'stores', x: 0 }, theirs: StockItem = { ...base, id: 't', kind: 'generator', side: 'bravo', at: 'stores', x: 60 };
  it('points at their stores, then home once something is carried', () => {
    const self = { id: 'me', team: 'alpha' as const }, name = () => 'Lim';
    expect(stockSigns(state([mine, theirs]), rooms, self, name).map(s => s.name)).toEqual(["Bravo's stores"]);
    const carrying = state([mine, { ...theirs, at: 'carried', by: 'me' }]);
    expect(stockSigns(carrying, rooms, self, name).map(s => s.id)).toEqual(['stock-home']); expect(stockTask(carrying, self).title).toBe('Carrying the generator');
  });
  it('says what of ours is gone and who has it', () => {
    const self = { id: 'me', team: 'alpha' as const }, lost = state([{ ...mine, at: 'carried', by: 'b' }, theirs]);
    expect(stockSigns(lost, rooms, self, () => 'Lim').find(s => s.id === 'm')).toMatchObject({ name: 'Our rice cooker', note: 'LIM HAS IT', tone: 'lost' });
    expect(stockTask(lost, self).title).toBe('Our rice cooker is missing'); expect(stockList(lost, 'alpha')).toEqual([{ id: 'm', name: 'Rice cooker', state: 'taken', points: 1 }]);
  });
  it('keeps signs off one another and off the panel at the top', () => {
    const at = spreadSigns([{ x: 50, y: 22 }, { x: 51, y: 23 }, { x: 52, y: 40 }, { x: 90, y: 22 }], 844, 390), px = at.map(s => s.y / 100 * 390);
    expect(px[0]).toBeGreaterThan(104); expect(at[3].y).toBe(22);
    for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) if (i !== j) expect(Math.abs(px[i] - px[j])).toBeGreaterThanOrEqual(41.9);
  });
  it('raises a heavy load into the player’s arms and lets go of it quicker', () => {
    const hold = createCarryHold(); advanceCarry(hold, 'rice-cooker', 1); expect(hold).toEqual({ kind: null, up: 0 });
    advanceCarry(hold, 'generator', .4); expect(hold).toEqual({ kind: 'generator', up: 1 }); advanceCarry(hold, undefined, .05); expect(hold.kind).toBe('generator'); expect(hold.up).toBeLessThan(1); advanceCarry(hold, undefined, 1); expect(hold).toEqual({ kind: null, up: 0 });
  });
});

describe('a match of it', () => {
  const bounds = { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, home = { alpha: { x: -30, y: 0, z: 0 }, bravo: { x: 30, y: 0, z: 0 } };
  const area: TeamDeathmatchArea = { ...TDM_AREAS[0], bounds, spawns: { alpha: [-120, -80, -40, 80].map(z => ({ x: -100, z })), bravo: [-120, -80, -40, 80].map(z => ({ x: 100, z })) }, patrols: [{ x: 0, z: 150 }] };
  function setup(seed: number) {
    const environment: ArenaEnvironment = { bounds, move: createRegionMovement(bounds).move, spawns: [...area.spawns.alpha, ...area.spawns.bravo], stockTake: { area, rooms: home }, story: 'war-games', seed };
    // Nobody sees anybody, so only the errands decide what happens.
    const arena = createArena([], 0, 'mixed', environment, undefined, undefined, () => 0); arena.addPlayer('me', 'Me', 0, 0, [{ damage: 40, interval: .06, capacity: 100, reload: .4 }]);
    const self = () => arena.snapshot().actors.find(a => a.id === 'me')!, state = () => arena.snapshot().stockTake!;
    const walk = (to: { x: number; z: number }, done: () => boolean, letGo?: true) => { for (let t = 0; t < 1200 && !done() && !arena.snapshot().finished; t++) { const a = self(), dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), m = Math.min(d, .2); arena.setInput('me', { x: a.x + (d ? dx / d * m : 0), y: a.y, z: a.z + (d ? dz / d * m : 0), yaw: 0, pitch: 0, weapon: 0, playing: true, ...(letGo ? { letGo } : {}) }); arena.step(.05); } };
    return { arena, environment, self, state, walk };
  }
  it('gives a player what they walk up to, and takes a heavy one out of their arms when they let go', () => {
    const { arena, environment, self, state, walk } = setup(4), theirs = () => state().items.filter(i => i.side !== self().team && i.at === 'stores');
    const load = theirs().find(i => isHeavy(i.kind)) ?? theirs()[0]; walk(load, () => !!self().carrying);
    expect(self().carrying).toBeDefined(); expect(state().items.some(i => i.by === 'me' && i.at === 'carried')).toBe(true);
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true); expect(matchMode(arena.snapshot())).toBe('stock-take');
    const kind = self().carrying!, was = state().scores[self().team!];
    if (isHeavy(kind)) { walk(self(), () => !self().carrying, true); expect(self().carrying).toBeUndefined(); expect(state().items.find(i => i.kind === kind && i.at === 'down')).toBeDefined(); }
    else { walk(home[self().team!], () => !self().carrying); expect(state().scores[self().team!]).toBeGreaterThan(was); }
  });
  it('is played by the bots by themselves to the limit, every snapshot of it one a guest would take', () => {
    const { arena, environment, state } = setup(9);
    for (let t = 0; t < 520 * 20 && !arena.snapshot().finished; t++) { arena.step(.05); if (t % 100 === 0) expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true); }
    const end = arena.snapshot(); expect(end.finished).toBe(true); expect(Math.max(...Object.values(state().scores))).toBe(STOCK_RULES.scoreLimit);
    expect(matchResultEvent(end, 'me')).toBe(end.winner === 'Alpha' ? 'win' : 'loss');
    expect(Object.values(end.score!.players).some(p => p.score > 0)).toBe(true);
    arena.reset(); expect(arena.snapshot().stockTake!.scores).toEqual({ alpha: 0, bravo: 0 }); expect(arena.snapshot().actors.some(a => a.carrying)).toBe(false);
  });
  it('warns of the last points', () => {
    const { arena, self } = setup(4), announcer = createMatchAnnouncer(), now = arena.snapshot(); announcer.update(now, 'me');
    expect(announcer.update({ ...now, tick: now.tick + 1, stockTake: { ...now.stockTake!, scores: { alpha: 9, bravo: 0 } } }, 'me')).toEqual(expect.arrayContaining([self().team === 'alpha' ? 'near-win' : 'near-loss']));
  });
});
