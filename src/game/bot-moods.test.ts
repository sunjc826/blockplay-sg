import { describe, expect, it } from 'vitest';
import { TDM_AREAS } from './arena-match';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { DEFAULT_BOT_SIDE } from './bot-lobby-setting';
import { BOT_ERRANDS, BOT_MOODS, BOT_PRIDE, moodPlay } from './bot-moods';
import { NAMED_BOTS } from './bot-records';
import { BOT_TALENTS } from './bot-talent';

const talentOf = (name: string) => BOT_TALENTS.find(t => t.names.includes(name))!;

describe('what a mood does to each of them', () => {
  it('is written for everybody with a name, and nobody else', () => {
    expect(Object.keys(BOT_MOODS).sort()).toEqual([...NAMED_BOTS].sort());
    expect(moodPlay(undefined, 1, 1)).toEqual({ aim: 1, reaction: 1, notice: 1, bold: 0 }); expect(moodPlay('Blur', 0, 0)).toEqual(moodPlay(undefined, 0, 0));
  });
  it('makes some better and some worse, as their stories have it', () => {
    const sore = (name: string) => moodPlay(name, 1, 0);
    // Harimau and Badang come at you harder and shoot straighter for it; Blur and Singa come as hard and shoot worse.
    for (const name of ['Harimau', 'Badang']) { expect(sore(name).bold, name).toBeGreaterThan(.3); expect(sore(name).aim, name).toBeLessThan(1); }
    for (const name of ['Blur', 'Singa']) { expect(sore(name).bold, name).toBeGreaterThan(.3); expect(sore(name).aim, name).toBeGreaterThan(1.3); }
    // The calm ones get calmer and steadier. Sotong only gets frightened, and Rajawali does not do this.
    for (const name of ['Helang', 'Kancil', 'Garuda']) { expect(sore(name).bold, name).toBeLessThan(0); expect(sore(name).aim, name).toBeLessThan(1); }
    expect(sore('Sotong').bold).toBeLessThan(0); expect(sore('Sotong').aim).toBeGreaterThan(1); expect(sore('Rajawali')).toEqual(moodPlay('Rajawali', 0, 0));
    expect(moodPlay('Harimau', .5, 0).aim).toBeCloseTo((1 + BOT_MOODS.Harimau.sore.aim) / 2);
  });
  it('never makes a star as good as the next one up', () => {
    for (const name of NAMED_BOTS) {
      const own = talentOf(name), next = BOT_TALENTS[own.level + 1];
      if (!own.level || !next) continue;
      for (const sore of [0, 1]) for (const proud of [0, 1]) {
        const play = moodPlay(name, sore, proud);
        expect(own.aim * play.aim, `${name} aim`).toBeGreaterThan(next.aim); expect(own.reaction * play.reaction, `${name} reaction`).toBeGreaterThan(next.reaction); expect(own.notice * play.notice, `${name} eyes`).toBeLessThan(next.notice);
      }
    }
  });
});

describe('in a match', () => {
  /** A team match in an open field with `who` on the other side, sore at me or not. I only stand there. */
  function field(who: string, sore = 0, roll0 = 0) {
    const level = talentOf(who).level, line = (z: number) => [-15, -9, -3, 3, 9, 15].map(x => ({ x, z })), sides = { alpha: line(20), bravo: line(-20) }, bounds = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
    const enemy = level ? { ...DEFAULT_BOT_SIDE, star: 1, stars: 1, dud: 0, duds: 0, from: level, to: level } : { ...DEFAULT_BOT_SIDE, star: 0, stars: 0, dud: 1, duds: 1 };
    const environment = (roll: number) => ({ bounds, spawns: [...sides.alpha, ...sides.bravo], teamDeathmatch: { ...TDM_AREAS[0], bounds, spawns: sides, patrols: [{ x: 0, z: 0 }, { x: 12, z: 0 }] }, move: (p: { x: number; z: number }, dx: number, dz: number) => ({ x: p.x + dx, z: p.z + dz }),
      lobby: { roll, enemy, friendly: { ...DEFAULT_BOT_SIDE, star: 0, dud: 0 }, ...(sore ? { sore: { by: 'me', bots: { [who]: sore } } } : {}) } }) as unknown as ArenaEnvironment, make = (roll: number) => createArena([], 0, 'mixed', environment(roll));
    let arena = make(roll0); for (let i = 1; !arena.snapshot().actors.some(a => a.name.endsWith(who)); i++) arena = make((roll0 + i * .618) % 1);
    arena.addPlayer('me', 'Mei');
    const see = (id: string) => arena.snapshot().actors.find(a => a.id === id)!, him = () => arena.snapshot().actors.find(a => a.name.endsWith(who))!;
    return { arena, see, him, environment: environment(0), step: () => { arena.setInput('me', { ...see('me'), weapon: 0, playing: true }); arena.step(.05); } };
  }
  /** Runs matches until `wanted` is seen, or gives up. */
  function until(who: string, sore: number, wanted: (f: ReturnType<typeof field>) => boolean, matches = 24) {
    for (let match = 0; match < matches; match++) {
      const f = field(who, sore, match * .618 % 1);
      for (let n = 0; n < 2400 && !f.arena.snapshot().finished; n++) { f.step(); if (wanted(f)) return true; }
    }
    return false;
  }
  it('tells the others in a match how full of itself a bot is, and believes nothing out of range', () => {
    const f = field('Singa'), told = (proud: unknown) => { const s = f.arena.snapshot(); (s.actors.find(a => a.name.endsWith('Singa')) as { proud?: unknown }).proud = proud; return validArenaSnapshot(s, f.environment); };
    expect(told(undefined)).toBe(true); expect(told(.7)).toBe(true); for (const wrong of [0, -1, 1.2, NaN, 'very']) expect(told(wrong), String(wrong)).toBe(false);
  });
  it('shows when somebody is full of itself, and a death takes it away', () => {
    let proud = 0;
    expect(until('Singa', 0, f => {
      const him = f.him(), me = f.see('me');
      if (him.proud && him.alive) { proud = him.proud; expect(proud).toBeGreaterThanOrEqual(BOT_PRIDE.strength[0]); }
      // From then on I am after him, wherever he is looking.
      if (proud && him.alive && me.alive) { const d = { x: him.x - me.x, y: him.y - .5 - me.y, z: him.z - me.z }, l = Math.hypot(d.x, d.y, d.z); f.arena.shoot('me', me, { x: d.x / l, y: d.y / l, z: d.z / l }, 0); }
      return !!proud && !him.alive && !him.proud;
    })).toBe(true);
  });
  it('sends Harimau over to the body of the one he is sore at, with the knife, and that settles it', () => {
    let ran = false, jabs = 0;
    expect(until('Harimau', 1, f => {
      const him = f.him(); if (him.alive && him.knife && !f.see('me').alive) ran = true;
      jabs = Math.max(jabs, him.stabs?.count ?? 0); return ran && jabs >= BOT_ERRANDS.stabBody.jabs && him.alive && !him.sore && !him.knife;
    })).toBe(true);
  });
  it('has Blur put the gun away and charge at somebody nearly dead', () => {
    expect(until('Blur', 0, f => { const him = f.him(); return him.alive && !!him.knife; })).toBe(true);
  });
  it('leaves nobody holding a knife for good', () => {
    let held = 0, most = 0; const f = field('Blur', 1);
    for (let n = 0; n < 4000 && !f.arena.snapshot().finished; n++) { f.step(); held = f.him().knife && f.him().alive ? held + .05 : 0; most = Math.max(most, held); }
    expect(most).toBeLessThanOrEqual(BOT_ERRANDS.longest + .2);
  });
});
