import { describe, expect, it } from 'vitest';
import { BOT_CHARACTERS, BOT_CHAT, BOT_RIVALRIES, BOT_TILT, CHAT_EVENTS, CHAT_LADDERS, chatPool, createChatDirector, isCrudeChat, isFeeding, rivalLines, temperedAggression, tiltAfterDeath, tiltAfterKill } from './bot-characters';
import { BOT_TALENTS } from './bot-talent';

const seeded = (seed = 7) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const RUNGS = { deathAgain: 5, dominate: 4, streak: BOT_CHAT.streaks.length, flame: 3, flamed: 3 } as const;

describe('the named bots', () => {
  it('gives every star and dud name a character with something to say at every moment and on every rung', () => {
    expect(Object.keys(BOT_CHARACTERS).sort()).toEqual(BOT_TALENTS.flatMap(t => t.names).sort());
    for (const [name, c] of Object.entries(BOT_CHARACTERS)) {
      for (const trait of [c.temper, c.bravado, c.chatty]) { expect(trait, name).toBeGreaterThanOrEqual(0); expect(trait, name).toBeLessThanOrEqual(1); }
      const pools = [...CHAT_EVENTS.map(event => [event, c.lines[event]] as const), ...CHAT_LADDERS.flatMap(event => { expect(c.ladders[event].length, `${name} ${event}`).toBe(RUNGS[event]); return c.ladders[event].map((pool, rung) => [`${event} ${rung}`, pool] as const); })];
      for (const [where, pool] of pools) {
        expect(pool.length, `${name} ${where}`).toBeGreaterThan(0);
        // Short enough to send.
        for (const line of pool) expect(line.length, line).toBeLessThanOrEqual(100);
      }
      // Something for a match with no teams, wherever a match with no teams can get to.
      for (const event of ['join', 'kill', 'killPlayer', 'death', 'revenge', 'idle', 'leading', 'trailing', 'won', 'lost'] as const) expect(c.lines[event].some(line => !line.startsWith('~')), `${name} ${event}`).toBe(true);
      for (const event of ['deathAgain', 'dominate', 'streak'] as const) for (const pool of c.ladders[event]) expect(pool.some(line => !line.startsWith('~')), `${name} ${event}`).toBe(true);
      // And nobody to name where nobody is meant.
      for (const event of ['join', 'idle', 'leading', 'trailing', 'won', 'lost'] as const) for (const line of c.lines[event]) expect(line, name).not.toContain('{you}');
      for (const pool of c.ladders.streak) for (const line of pool) expect(line, name).not.toContain('{you}');
    }
  });
  it('climbs a ladder a rung at a time and stays on the top one', () => {
    const blur = BOT_CHARACTERS.Blur;
    expect(chatPool(blur, 'deathAgain', 0)).toBe(blur.ladders.deathAgain[0]);
    expect(chatPool(blur, 'deathAgain', 3)).toBe(blur.ladders.deathAgain[3]);
    expect(chatPool(blur, 'deathAgain', 40)).toBe(blur.ladders.deathAgain[4]);
    expect(chatPool(blur, 'deathAgain', -2)).toBe(blur.ladders.deathAgain[0]);
    expect(chatPool(blur, 'kill', 9)).toBe(blur.lines.kill);
    const director = createChatDirector(() => 0);
    const said = [0, 1, 2, 3, 4, 9].map((step, i) => director.offer('a', blur, 'deathAgain', i * 100, { you: 'Mei', step })!.text);
    said.forEach((text, i) => expect(blur.ladders.deathAgain[Math.min(i, 4)].map(line => line.replace(/^~/, '').replaceAll('{you}', 'Mei'))).toContain(text));
    // Every rung is its own words.
    for (const c of Object.values(BOT_CHARACTERS)) for (const event of CHAT_LADDERS) { const all = c.ladders[event].flat(); expect(new Set(all).size).toBe(all.length); }
  });
  it('speaks after a moment, names the other party, and keeps team lines to the team', () => {
    const director = createChatDirector(seeded()), blur = BOT_CHARACTERS.Blur, pool = blur.ladders.deathAgain[3];
    const texts = new Set<string>(), channels = new Set<string>();
    for (let now = 0; now < 4000; now += 20) {
      const line = director.offer('bot-1', blur, 'deathAgain', now, { you: 'Mei', step: 3 });
      if (!line) continue;
      expect(line.delay).toBeGreaterThanOrEqual(BOT_CHAT.typing[0]); expect(line.delay).toBeLessThanOrEqual(BOT_CHAT.typing[1]);
      expect(line.text).not.toContain('{you}'); expect(line.text.startsWith('~')).toBe(false);
      texts.add(line.text); channels.add(line.channel);
    }
    expect(texts.size).toBe(pool.length); expect([...texts].some(t => t.includes('Mei'))).toBe(true);
    expect([...channels].sort()).toEqual(['all', 'team']);
    // With no teams, nothing is addressed to one; with nobody to name, nobody is named.
    const alone = createChatDirector(seeded(3));
    for (let now = 0; now < 4000; now += 20) expect(alone.offer('bot-1', blur, 'deathAgain', now, { you: 'Mei', step: 3, teams: false })?.channel ?? 'all').toBe('all');
    for (let now = 0; now < 4000; now += 20) expect(alone.offer('bot-2', blur, 'deathAgain', now + 5000, { step: 3 })?.text ?? '').not.toContain('{you}');
  });
  it('does not let a bot talk over itself, nor the whole chat at once, nor say the same thing twice running', () => {
    const director = createChatDirector(() => 0), singa = BOT_CHARACTERS.Singa;
    expect(director.offer('a', singa, 'kill', 10)).toBeDefined();
    expect(director.offer('a', singa, 'kill', 10 + BOT_CHAT.again - 1)).toBeUndefined();
    expect(director.offer('b', singa, 'kill', 10 + BOT_CHAT.anyone - 1)).toBeUndefined();
    expect(director.offer('b', singa, 'kill', 10 + BOT_CHAT.anyone)).toBeDefined();
    // An answer in an exchange does not wait for quiet; a last word comes at once.
    expect(director.offer('a', singa, 'flamed', 11, { you: 'Blur', answer: true })).toBeDefined();
    expect(director.offer('a', singa, 'won', 11, { answer: true, now: true })!.delay).toBe(0);
    const again = createChatDirector(seeded(11)); let before = '';
    for (let now = 0; now < 2000; now += 20) { const line = again.offer('a', singa, 'kill', now); if (line) { expect(line.text).not.toBe(before); before = line.text; } }
    // The quiet say less than the talkative, and the cool-headed do not flame.
    const count = (name: string, event: 'death' | 'flame') => { const d = createChatDirector(seeded(5)); let n = 0; for (let now = 0; now < 4000; now += 20) if (d.offer('a', BOT_CHARACTERS[name], event, now, { you: 'Mei' })) n++; return n; };
    expect(count('Naga', 'death')).toBeLessThan(count('Blur', 'death'));
    expect(count('Mahaguru', 'flame')).toBe(0); expect(count('Rajawali', 'flame')).toBeLessThan(count('Blur', 'flame'));
  });
  it('knows a crude line from banter, and leaves a clean chat something to read from everybody', () => {
    for (const crude of ['KNN Mei AGAIN', 'ccb Mei camping whole day', 'Mei your mother say hi', 'wtf', 'HAHA Mei EAT SHIT', 'gg, tell your mothers i said hello', 'Mei KNNBCCB']) expect(isCrudeChat(crude), crude).toBe(true);
    for (const clean of ['gg wp all', 'Mei never check corners, deserve', 'class dismissed', 'kneel, Mei', 'walao eh', 'smother them']) expect(isCrudeChat(clean), clean).toBe(false);
    // Every character still has a clean line for every moment and rung, so Clean thins the chat and does not gag anyone.
    for (const [name, c] of Object.entries(BOT_CHARACTERS)) {
      for (const event of CHAT_EVENTS) expect(c.lines[event].some(line => !isCrudeChat(line)), `${name} ${event}`).toBe(true);
      for (const event of CHAT_LADDERS) c.ladders[event].forEach((pool, rung) => expect(pool.some(line => !isCrudeChat(line)), `${name} ${event} ${rung}`).toBe(true));
    }
    // The polite two never are.
    for (const name of ['Sotong', 'Rajawali']) { const c = BOT_CHARACTERS[name]; expect([...Object.values(c.lines).flat(), ...Object.values(c.ladders).flat(2)].some(isCrudeChat), name).toBe(false); }
  });
  it('pairs every named bot with one rival, each with words for the other alone', () => {
    const paired = BOT_RIVALRIES.flatMap(r => r.pair);
    expect([...paired].sort()).toEqual(Object.keys(BOT_CHARACTERS).sort());
    for (const { pair: [a, b], lines } of BOT_RIVALRIES) for (const [me, other] of [[a, b], [b, a]]) for (const moment of ['kill', 'death'] as const) {
      const pool = rivalLines(me, other, moment)!;
      expect(pool).toBe(lines[me][moment]); expect(pool.length).toBeGreaterThan(1);
      // Each names the rival outright, goes to everybody, and leaves a clean chat something to show.
      for (const line of pool) { expect(line.toLowerCase(), line).toContain(other.toLowerCase()); expect(line.length).toBeLessThanOrEqual(100); expect(line).not.toMatch(/[{~]/); }
      expect(pool.some(line => !isCrudeChat(line)), `${me} ${moment}`).toBe(true);
    }
    expect(rivalLines('Kancil', 'Harimau', 'kill')).toBeUndefined(); expect(rivalLines('Kancil', undefined, 'kill')).toBeUndefined(); expect(rivalLines(undefined, 'Buaya', 'death')).toBeUndefined();
    // A rivalry's lines come with the offer and are said like any others.
    const director = createChatDirector(() => 0), line = director.offer('a', BOT_CHARACTERS.Kancil, 'rival', 0, { you: 'Buaya', pool: rivalLines('Kancil', 'Buaya', 'kill') })!;
    expect(rivalLines('Kancil', 'Buaya', 'kill')).toContain(line.text);
    expect(director.offer('b', BOT_CHARACTERS.Kancil, 'rival', 100)).toBeUndefined();
  });
  it('knows feeding when it sees it', () => {
    expect(isFeeding(0, 3)).toBe(false); expect(isFeeding(0, 4)).toBe(true); expect(isFeeding(2, 4)).toBe(false); expect(isFeeding(2, 5)).toBe(true); expect(isFeeding(6, 9)).toBe(false);
  });
  it('tilts the hot-tempered when the same enemy kills them again, and cools them with a kill', () => {
    expect(tiltAfterDeath(0, 1, 1)).toBe(0);
    expect(tiltAfterDeath(0, 1, 2)).toBeCloseTo(BOT_TILT.perDeath);
    expect(tiltAfterDeath(.8, 1, 3)).toBe(1);
    expect(tiltAfterDeath(0, BOT_CHARACTERS.Mahaguru.temper, 5)).toBe(0);
    expect(tiltAfterDeath(0, BOT_CHARACTERS.Blur.temper, 2)).toBeGreaterThan(tiltAfterDeath(0, BOT_CHARACTERS.Kancil.temper, 2));
    expect(tiltAfterKill(.9, false)).toBeCloseTo(.9 - BOT_TILT.perKill); expect(tiltAfterKill(.2, false)).toBe(0); expect(tiltAfterKill(1, true)).toBe(0);
    // Bolder by character, bolder still in a mood that makes it so, and never off the scale.
    const calm = temperedAggression(.5, BOT_CHARACTERS.Sotong, 0), bold = temperedAggression(.5, BOT_CHARACTERS.Singa, 0), sore = temperedAggression(.5, BOT_CHARACTERS.Singa, .3);
    expect(calm).toBe(.5); expect(bold).toBeGreaterThan(calm); expect(sore).toBeGreaterThan(bold); expect(temperedAggression(.9, BOT_CHARACTERS.Singa, 1)).toBe(.95);
  });
});
