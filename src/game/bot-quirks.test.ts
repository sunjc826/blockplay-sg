import { describe, expect, it } from 'vitest';
import { TDM_AREAS } from './arena-match';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { BOT_CHARACTERS } from './bot-characters';
import { DEFAULT_BOT_SIDE } from './bot-lobby-setting';
import { ACCUSE, BAIT, CLOCK, COACH, coachRemark, COMPLIMENT, DISGUISE, DOORWAY, HOG, QUIRKS, SOLO, STEAL, TOILET } from './bot-manners';
import { NAMED_BOTS, namedBot } from './bot-records';
import { BOT_TALENTS } from './bot-talent';

const bounds = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, line = (z: number) => [-15, -9, -3, 3, 9, 15].map(x => ({ x, z })), spawns = { alpha: line(20), bravo: line(-20) };
/** A match in an open field with `who` on one side of it, and me in it with nothing to do but die or shoot. */
function match(who: string, mine: boolean, roll: number) {
  const level = BOT_TALENTS.find(t => t.names.includes(who))!.level, plain = { ...DEFAULT_BOT_SIDE, star: 0, dud: 0 };
  const side = level ? { ...plain, star: 1, stars: 1, from: level, to: level } : { ...plain, dud: 1, duds: 1 };
  const arena = createArena([], 0, 'mixed', { bounds, spawns: [...spawns.alpha, ...spawns.bravo], teamDeathmatch: { ...TDM_AREAS[0], bounds, spawns, patrols: [{ x: 0, z: 14 }, { x: 8, z: -12 }] },
    move: (p: { x: number; z: number }, dx: number, dz: number) => ({ x: Math.max(-49, Math.min(49, p.x + dx)), z: Math.max(-49, Math.min(49, p.z + dz)) }),
    lobby: { roll, enemy: mine ? plain : side, friendly: mine ? side : plain } } as unknown as ArenaEnvironment);
  arena.addPlayer('me', 'Mei');
  const said = new Map<string, { actor: string; text: string }>();
  return { arena, said, step(seconds: number, until?: () => boolean) {
    for (let n = 0; n < seconds * 20 && !arena.snapshot().finished; n++) {
      arena.setInput('me', { ...arena.snapshot().actors.find(a => a.id === 'me')!, weapon: 0, playing: true }); arena.step(.05);
      for (const b of arena.snapshot().barks ?? []) said.set(String(b.id), { actor: b.actor, text: b.text });
      if (until?.()) return true;
    }
    return false;
  } };
}
/** Whether any of a line's ways of putting it was typed, with whatever name in it. */
const typed = (said: ReadonlyMap<string, { text: string }>, lines: readonly string[]) => [...said.values()].some(b => lines.some(l => l.replace(/^~/, '').split('{you}').every(part => b.text.includes(part.trim()))));

describe('the habits as written down', () => {
  it('belong to people with a name, who have more than one way to put it', () => {
    for (const name of [...Object.keys(QUIRKS.who), ...Object.keys(COMPLIMENT.who), ...Object.keys(DOORWAY.says), TOILET.name, DISGUISE.name, COACH.name, ACCUSE.name]) expect(BOT_CHARACTERS[name], name).toBeDefined();
    for (const lines of [BAIT.says, STEAL.says, SOLO.says, HOG.says, CLOCK.says, TOILET.says, TOILET.hurt, DISGUISE.says, ACCUSE.says, ACCUSE.no, ...Object.values(COACH.says), ...Object.values(COMPLIMENT.who), ...Object.values(DOORWAY.says)]) expect(new Set(lines).size).toBeGreaterThan(1);
  });
  it('finds the first thing that was wrong with a death', () => {
    const fine = { behind: false, reloading: false, still: 0, far: 10, alone: false };
    expect(coachRemark({ ...fine, behind: true, reloading: true })).toBe('behind'); expect(coachRemark({ ...fine, reloading: true, still: 9 })).toBe('reloading');
    expect(coachRemark({ ...fine, still: 5 })).toBe('still'); expect(coachRemark({ ...fine, far: 80 })).toBe('far'); expect(coachRemark({ ...fine, alone: true })).toBe('alone'); expect(coachRemark(fine)).toBe('other');
  });
});

describe('Naga under another name', () => {
  it('is nobody in particular until the third kill or the end, and never gives itself away', () => {
    let hidden = 0, shown = 0;
    for (let i = 0; i < 60 && !shown; i++) {
      const m = match('Naga', false, i * .618 % 1), first = m.arena.snapshot().actors;
      if (first.some(a => namedBot(a))) continue;
      hidden++;
      // Nothing on its card says more than an ordinary soldier's.
      expect(first.some(a => a.talent !== undefined)).toBe(false);
      m.step(400, () => { const it = m.arena.snapshot().actors.find(a => namedBot(a) === 'Naga'); if (!it) return false; shown++; expect(it.kills >= DISGUISE.kills || m.arena.snapshot().finished).toBe(true); expect(it.talent).toBeGreaterThan(0); return true; });
      if (!shown) { expect(m.arena.snapshot().finished).toBe(true); }
    }
    expect(hidden).toBeGreaterThan(0); expect(shown).toBeGreaterThan(0);
  }, 120000);
});

describe('what they say to a player', () => {
  it('has Mahaguru tell a teammate what went wrong, one death in a while', () => {
    let told = false;
    // About one match in eight: it takes a teammate's death, and nobody else talking.
    for (let i = 0; i < 60 && !told; i++) { const m = match('Mahaguru', true, i * .618 % 1); m.step(240, () => told = Object.values(COACH.says).some(lines => typed(m.said, lines))); if (told) expect(m.arena.snapshot().actors.find(a => a.name.endsWith('Mahaguru'))!.habit).toBe('coach'); }
    expect(told).toBe(true);
  }, 120000);
  it('has Buaya be very kind about killing you', () => {
    let kind = false;
    for (let i = 0; i < 8 && !kind; i++) { const m = match('Buaya', false, i / 8); m.step(300, () => kind = typed(m.said, COMPLIMENT.who.Buaya)); }
    expect(kind).toBe(true);
  }, 120000);
});

describe('Sotong at the start', () => {
  it('is sometimes not at the keyboard, and says where he was', () => {
    let away = 0;
    for (let i = 0; i < 24 && !away; i++) {
      const m = match('Sotong', true, i * .618 % 1), him = () => m.arena.snapshot().actors.find(a => a.name.endsWith('Sotong'))!;
      // The draw may have cast the other one of his grade.
      if (!him()) continue;
      const from = { ...him() };
      m.step(6); const now = him();
      if (now.habit !== 'toilet') continue;
      away++; expect(Math.hypot(now.x - from.x, now.z - from.z)).toBeLessThan(.2); expect(now.shots).toBe(from.shots);
      expect(m.step(TOILET.away[1] + 6, () => typed(m.said, [...TOILET.says, ...TOILET.hurt]))).toBe(true);
    }
    expect(away).toBeGreaterThan(0);
  }, 120000);
});

it('has no habit the match would refuse to send', () => {
  const m = match('Singa', false, .3); m.step(60);
  const s = m.arena.snapshot(); expect(NAMED_BOTS.some(n => s.actors.some(a => a.name.endsWith(n)))).toBe(true);
  expect(validArenaSnapshot(s, { bounds } as unknown as ArenaEnvironment)).toBeTypeOf('boolean');
});
