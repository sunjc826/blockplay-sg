import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { BOT_CHAT, isCrudeChat } from './bot-characters';
import { DEFAULT_BOT_SIDE, type BotSideSettings } from './bot-lobby-setting';
import { BOT_GRUDGE, BOT_GRUDGES, matchesToForget, normalizeBotMemory, rememberMatch, soreAfter, soreAfterMatch, soreLine, type BotMemory } from './bot-memory';
import { NAMED_BOTS } from './bot-records';
import { castBotLobby } from './bot-talent';
import { createSceneCover } from './scene-cover';

const DAY = 86400000, bot = (name: string, talent: number, sore?: { id: string; level: number }) => ({ id: name, name: `SSG ${name}`, bot: true, talent, sore }) as never;
const killed = (name: string, times: number) => { let sore = 0; for (let i = 0; i < times; i++) sore = soreAfter(name, sore, i ? 'again' : 'first'); return sore; };

describe('what a named bot holds against a player', () => {
  it('has a way of being sore for everybody with a name, and words for it that anybody may read', () => {
    expect(Object.keys(BOT_GRUDGES).sort()).toEqual([...NAMED_BOTS].sort());
    for (const [name, nature] of Object.entries(BOT_GRUDGES)) for (const line of [...nature.back, ...nature.square]) { expect(line, name).toContain(line.includes('everybody') || line.includes('ladies') ? '{you}' : ''); expect(line.length).toBeLessThanOrEqual(100); expect(isCrudeChat(line), line).toBe(false); }
  });
  it('grows with each kill it has not answered, and faster when it is laughed at', () => {
    expect(killed('Harimau', 1)).toBe(0); expect(killed('Harimau', 3)).toBeGreaterThan(killed('Harimau', 2));
    expect(soreAfter('Harimau', .25, 'rubbed')).toBeGreaterThan(soreAfter('Harimau', .25, 'again'));
    // One kill is enough for Blur, and one back is enough to forget it. Buaya likes the attention. Rajawali does not do this.
    expect(killed('Blur', 1)).toBeGreaterThan(0); expect(soreAfter('Blur', 1, 'even')).toBe(0);
    expect(soreAfter('Buaya', .5, 'rubbed')).toBeLessThan(.5); expect(killed('Rajawali', 20)).toBe(0);
    expect(soreAfter('Sotong', .9, 'praised')).toBe(0); for (const name of NAMED_BOTS) expect(killed(name, 99)).toBeLessThanOrEqual(1);
  });
  it('is over in about three matches at the angriest, one more for Naga, and at once for whoever came out ahead', () => {
    const after = (name: string) => { let sore = 1, matches = 0; while (sore) { sore = soreAfterMatch(name, sore); matches++; } return matches; };
    expect(after('Harimau')).toBe(3); expect(after('Naga')).toBe(4); expect(after('Garuda')).toBe(2); expect(after('Mahaguru')).toBe(1);
    expect(soreAfterMatch('Harimau', 1, true)).toBe(0); expect(matchesToForget('Harimau', soreAfterMatch('Harimau', 1))).toBe(2);
    expect(soreLine('Harimau', .5)).toBe('Hunting you. Two more matches, or one kill that everybody hears about.'); expect(soreLine('Harimau', undefined)).toBeUndefined();
  });
});
describe('the memory in the browser', () => {
  it('takes what each bot leaves the match with, and lets the rest cool by a match', () => {
    const memory: BotMemory = { Harimau: { sore: .5, at: 1 }, Naga: { sore: .5, at: 1 }, Blur: { sore: .4, at: 1 }, Kancil: { sore: .2, at: 1 }, Singa: { sore: .5, at: 1 } };
    const next = rememberMatch(memory, { actors: [bot('Harimau', 2, { id: 'me', level: .45 }), bot('Blur', 0), bot('Singa', 4, { id: 'friend', level: .9 }), { id: 'x', name: 'Cpl Lim', bot: true } as never] }, 'me', 9);
    // Blur was there and is square; Kancil has forgotten; Singa is busy with somebody else.
    expect(next).toEqual({ Harimau: { sore: .45, at: 9 }, Naga: { sore: .25, at: 1 }, Singa: { sore: .25, at: 1 } });
  });
  it('forgets after a week away, and reads nothing it does not expect', () => {
    const at = 100 * DAY;
    expect(normalizeBotMemory({ Naga: { sore: 7, at }, Blur: { sore: .5, at: at - (BOT_GRUDGE.days + 1) * DAY }, Helang: { sore: .5, at: at + 9 * DAY }, Kancil: { sore: 'x', at }, Garuda: { sore: .1, at }, Hacker: { sore: 1, at }, Buaya: null }, at)).toEqual({ Naga: { sore: 1, at } });
    expect(normalizeBotMemory('nonsense', at)).toEqual({});
  });
});
describe('coming to find the player', () => {
  const rolls = Array.from({ length: 600 }, (_, i) => (i * .6180339887) % 1), sides = { friendly: 4, enemy: 4 };
  const cast = (roll: number, bots: Record<string, number> = {}, enemy: Partial<BotSideSettings> = {}) => castBotLobby({ roll, enemy: { ...DEFAULT_BOT_SIDE, ...enemy }, friendly: DEFAULT_BOT_SIDE, sore: { by: 'me', bots } }, sides);
  const found = (name: string, bots: Record<string, number>, enemy = {}) => rolls.filter(roll => [...cast(roll, bots, enemy)].some(([i, c]) => i >= 4 && c.name === name)).length / rolls.length;
  it('is much likelier for a sore bot, star or dud, and only on the other side', () => {
    expect(found('Naga', {})).toBeLessThan(.1); expect(found('Naga', { Naga: .5 })).toBeGreaterThan(.55); expect(found('Blur', { Blur: .5 })).toBeGreaterThan(.55);
    for (const roll of rolls) for (const [i, c] of cast(roll, { Naga: .5 })) if (c.name === 'Naga') expect(i).toBeGreaterThanOrEqual(4);
  });
  it('never brings one the settings rule out, nor one more than they allow', () => {
    expect(found('Mahaguru', { Mahaguru: 1 })).toBe(0); expect(found('Naga', { Naga: 1 }, { star: 0 })).toBe(0); expect(found('Naga', { Naga: 1 }, { stars: 0 })).toBe(0); expect(found('Blur', { Blur: 1 }, { dud: 0 })).toBe(0);
    for (const roll of rolls) expect([...cast(roll, { Naga: 1, Harimau: 1, Kancil: 1 })].filter(([i, c]) => i >= 4 && c.talent.level).length).toBeLessThanOrEqual(1);
  });
  it('changes nothing for anybody when nobody is sore', () => { for (const roll of rolls) expect([...cast(roll)]).toEqual([...castBotLobby({ roll, enemy: DEFAULT_BOT_SIDE, friendly: DEFAULT_BOT_SIDE }, sides)]); });
});
describe('in a match', () => {
  /** Me and six bots in an open field, one of them Blur or Sotong: whichever is sore, or Blur. */
  function field(sore: Record<string, number> = {}, dud = 'Blur', passive = true) {
    const spawns = [[0, 30], [0, -30], [30, 0], [-30, 0], [25, 25], [-25, -25], [25, -25], [-25, 25]].map(([x, z]) => ({ x, z })), scene = new THREE.Scene();
    const side = { star: 0, dud: 1, stars: 0, duds: 1, from: 1, to: 3 };
    const make = (roll: number) => createArena([], 6, 'mixed', { bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 60 }, spawns, move: (p: { x: number; z: number }, dx: number, dz: number) => ({ x: p.x + dx, z: p.z + dz }), passive, lobby: { roll, enemy: side, friendly: side, ...(Object.keys(sore).length ? { sore: { by: 'me', bots: sore } } : {}) } } as ArenaEnvironment, undefined, undefined, createSceneCover(scene).distance);
    let arena = make(0); for (let i = 1; !arena.snapshot().actors.some(a => a.name.endsWith(dud)); i++) arena = make((i * .618) % 1);
    if (passive) arena.addPlayer('me', 'Mei');
    const see = (id: string) => arena.snapshot().actors.find(a => a.id === id)!, him = () => arena.snapshot().actors.find(a => a.name.endsWith(dud))!;
    const said: string[] = [], step = (seconds: number, extra = {}) => { for (let t = 0; t < seconds - 1e-9; t += .05) { arena.setInput('me', { ...see('me'), weapon: 0, playing: true, ...extra }); arena.step(.05); for (const b of arena.snapshot().barks ?? []) if (b.kind === 'chat' && !said.includes(`${b.id} ${b.text}`)) said.push(`${b.id} ${b.text}`); } };
    const kill = () => { const deaths = him().deaths; for (let n = 0; n < 900 && him().deaths === deaths; n++) { const target = him(); if (target.alive) { const me = see('me'), d = { x: target.x - me.x, y: target.y - .5 - me.y, z: target.z - me.z }, l = Math.hypot(d.x, d.y, d.z); arena.shoot('me', me, { x: d.x / l, y: d.y / l, z: d.z / l }, 0); } step(.1); } return him().deaths > deaths; };
    /** Walks up to it, as fast as anybody may. */
    const close = (alive = true) => { for (let n = 0; n < 900; n++) { const me = see('me'), target = him(), dx = target.x - me.x, dz = target.z - me.z, l = Math.hypot(dx, dz); if (l < 1.6) return target.alive === alive; if (target.alive !== alive) { if (!alive) return false; step(.05); continue; } const go = Math.min(.25, Math.max(0, l - 1.2)); step(.05, { x: me.x + dx / l * go, z: me.z + dz / l * go }); } return false; };
    return { arena, see, him, step, kill, close, said };
  }
  it('gets sorer each time the same player kills it, and shows who at', () => {
    const f = field({}, 'Sotong'); expect(f.him().sore).toBeUndefined();
    expect(f.kill()).toBe(true); expect(f.him().sore).toBeUndefined(); expect(f.kill()).toBe(true); expect(f.him().sore).toEqual({ id: 'me', level: .25 });
    expect(f.kill()).toBe(true); expect(f.him().sore!.level).toBe(.5); expect(validArenaSnapshot(f.arena.snapshot())).toBe(true);
  });
  it('takes a taunt, or a dance over the body, as meant for the one on the floor, once a kill', () => {
    const f = field(), first = () => { expect(f.kill()).toBe(true); return f.him().sore!.level; };
    const before = first(); f.arena.callout('me', 'ez'); expect(f.him().sore!.level).toBeCloseTo(before + BOT_GRUDGES.Blur.rubbed, 2); f.arena.callout('me', 'ez'); expect(f.him().sore!.level).toBeCloseTo(before + BOT_GRUDGES.Blur.rubbed, 2);
    for (const [near, more] of [[true, BOT_GRUDGES.Blur.rubbed], [false, 0]] as const) {
      const g = field(); if (near) expect(g.close()).toBe(true); expect(g.kill()).toBe(true); if (near) expect(g.close(false)).toBe(true); const was = g.him().sore!.level;
      for (let i = 0; i < 6; i++) g.step(.15, { y: i % 2 ? 1.75 : 1.15 });
      expect(g.him().sore!.level, `${near}`).toBeCloseTo(was + more, 2);
    }
  });
  it('comes in as sore as it was, says so, and starts the next match from there', () => {
    const f = field({ Blur: .5 }); expect(f.him().sore).toEqual({ id: 'me', level: .5 });
    f.step(BOT_CHAT.hello[1] + BOT_CHAT.typing[1] + 1);
    const words = BOT_GRUDGES.Blur.back.map(line => line.replace('{you}', 'Mei')); expect(f.said.some(line => words.some(word => line.endsWith(word)))).toBe(true);
    expect(f.kill()).toBe(true); expect(f.him().sore!.level).toBe(.85);
    // Cut short, that match never happened.
    f.arena.reset(); expect(f.him().sore).toEqual({ id: 'me', level: .5 });
  });
  it('takes half of it out of a finished match, and half again out of the next, until it has forgotten', () => {
    // I am not even there, so nothing passes between us but the time.
    const f = field({ Harimau: 1, Blur: 1 }, 'Blur', false), levels: (number | undefined)[] = [];
    for (let match = 0; match < 3; match++) { for (let n = 0; n < 9000 && !f.arena.snapshot().finished; n++) f.arena.step(.25); expect(f.arena.snapshot().finished).toBe(true); levels.push(f.him().sore?.level); f.arena.reset(); }
    expect(levels).toEqual([.5, .25, undefined]);
  });
});
