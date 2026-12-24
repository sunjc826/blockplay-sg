import { expect, it } from 'vitest';
import { addBotRecords, createBotRecorder, namedBot, NAMED_BOTS, normalizeBotRecords } from './bot-records';
import { BOT_PROFILES } from './bot-profiles';
import type { ArenaSnapshot } from './arena-rules';

const actor = (id: string, name: string, more: object = {}) => ({ id, name, kills: 0, deaths: 0, ...more });
const snapshot = (more: object): ArenaSnapshot => ({ elapsed: 30, feed: [], finished: false, winner: '', actors: [], ...more }) as unknown as ArenaSnapshot;
const cast = [
  actor('me', 'Me', { team: 'alpha' }), actor('pal', 'Pal', { team: 'alpha' }),
  actor('b1', 'Veteran Kancil', { bot: true, talent: 1, team: 'bravo', kills: 7, deaths: 3 }),
  actor('b2', 'Recruit Sotong', { bot: true, talent: 0, team: 'alpha', kills: 1, deaths: 9 }),
  actor('b3', 'Cpl Lim', { bot: true, team: 'bravo', kills: 4, deaths: 4 }),
];

it('gives every named bot a profile, and nobody else one', () => {
  expect(Object.keys(BOT_PROFILES).sort()).toEqual([...NAMED_BOTS].sort());
  for (const profile of Object.values(BOT_PROFILES)) { expect(profile.story.length).toBeGreaterThan(80); expect(profile.highlights.length).toBeGreaterThanOrEqual(3); }
});

it('knows a named bot by its name under any rank, and nobody else', () => {
  expect(namedBot(cast[2])).toBe('Kancil'); expect(namedBot(cast[3])).toBe('Sotong');
  expect(namedBot(cast[4])).toBeUndefined();
  // A player who calls themself Kancil is not the bot.
  expect(namedBot(actor('p', 'Kancil'))).toBeUndefined();
});

it('counts each kill in the feed once, and settles the match when it ends', () => {
  const recorder = createBotRecorder('me');
  const kill = (id: string, killerId: string, victimId: string) => ({ id, text: '', killerId, victimId });
  expect(recorder.observe(snapshot({ actors: cast, feed: [kill('1', 'b1', 'me'), kill('2', 'me', 'b1')] }))).toBeUndefined();
  // The feed still holds the first two; only the new ones count.
  expect(recorder.observe(snapshot({ actors: cast, feed: [kill('1', 'b1', 'me'), kill('2', 'me', 'b1'), kill('3', 'b1', 'pal'), kill('4', 'b3', 'b2'), kill('5', 'b1', 'me')] }))).toBeUndefined();
  const done = recorder.observe(snapshot({ actors: cast, finished: true, winner: 'Bravo', feed: [kill('5', 'b1', 'me')] }))!;
  expect(done.local).toEqual({
    Kancil: { matches: 1, wins: 1, kills: 7, deaths: 3, slew: 2, fell: 1 },
    Sotong: { matches: 1, wins: 0, kills: 1, deaths: 9, slew: 0, fell: 0 },
  });
  // Everybody's count has the other player's death in it too.
  expect(done.shared.Kancil).toMatchObject({ slew: 3, fell: 1 });
  // Finished is reported once, and a new match starts from nothing.
  expect(recorder.observe(snapshot({ actors: cast, finished: true, winner: 'Bravo' }))).toBeUndefined();
  expect(recorder.observe(snapshot({ actors: cast, elapsed: 0 }))).toBeUndefined();
  expect(recorder.observe(snapshot({ actors: cast, finished: true, winner: 'Alpha', feed: [kill('1', 'me', 'b1')] }))!.local.Kancil).toMatchObject({ wins: 0, slew: 0, fell: 1 });
});

it('adds matches up, and reads nothing it does not expect from storage', () => {
  const one = { Kancil: { matches: 1, wins: 1, kills: 7, deaths: 3, slew: 2, fell: 1 } };
  expect(addBotRecords(addBotRecords({}, one), one).Kancil).toEqual({ matches: 2, wins: 2, kills: 14, deaths: 6, slew: 4, fell: 2 });
  expect(normalizeBotRecords({ Kancil: { matches: 2, wins: 'x', kills: -4, deaths: 1.9 }, Hacker: { matches: 9 }, Blur: { matches: 0, kills: 5 }, Naga: null })).toEqual({ Kancil: { matches: 2, wins: 0, kills: 0, deaths: 1, slew: 0, fell: 0 } });
  expect(normalizeBotRecords('nonsense')).toEqual({});
});

it('counts what Naga did before anybody knew it was Naga', () => {
  const recorder = createBotRecorder('me'), me = actor('me', 'Me', { team: 'alpha' });
  const feed = [{ id: '1', text: '', killerId: 'n', victimId: 'me' }];
  recorder.observe(snapshot({ actors: [me, actor('n', 'Cpl Bedok', { bot: true, team: 'bravo', kills: 1 })], feed }));
  const done = recorder.observe(snapshot({ actors: [me, actor('n', '2WO Naga', { bot: true, talent: 3, team: 'bravo', kills: 3 })], feed, finished: true, winner: 'Bravo' }))!;
  expect(done.local).toEqual({ Naga: { matches: 1, wins: 1, kills: 3, deaths: 0, slew: 1, fell: 0 } });
});
