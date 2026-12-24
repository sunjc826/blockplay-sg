import { expect, it } from 'vitest';
import { BOT_HABIT_LINES, noticeHabits, normalizeBotHabits } from './bot-habits';
import { ACCUSE, BLOCKING, BOT_HABITS, COACH, COMPLIMENT, DISGUISE, DOORWAY, NUDGE, QUIRKS, RAGE_QUIT, TOILET } from './bot-manners';
import { BOT_ERRANDS } from './bot-moods';
import { NAMED_BOTS } from './bot-records';

it('has a line for every habit each of them can be caught at, and for no other', () => {
  const can = new Map<string, Set<string>>(NAMED_BOTS.map(name => [name, new Set()])), add = (names: readonly string[], habit: string) => names.forEach(name => can.get(name)!.add(habit));
  add(Object.keys(RAGE_QUIT.who), 'quit'); add(Object.keys(BLOCKING.who), 'block'); add([...Object.keys(NUDGE.who), NUDGE.accident.name], 'nudge');
  add([BOT_ERRANDS.stabBody.name], 'stab-body'); add(BOT_ERRANDS.dance.names, 'dance'); add(Object.keys(BOT_ERRANDS.knife), 'knife');
  for (const [name, quirks] of Object.entries(QUIRKS.who)) quirks.forEach(quirk => add([name], quirk));
  add(Object.keys(DOORWAY.says), 'doorway'); add([TOILET.name], 'toilet'); add([DISGUISE.name], 'disguise'); add([COACH.name], 'coach'); add(['Mahaguru'], 'clock'); add(Object.keys(COMPLIMENT.who), 'compliment'); add([ACCUSE.name], 'accuse');
  for (const name of NAMED_BOTS) expect(Object.keys(BOT_HABIT_LINES[name]).sort(), name).toEqual([...can.get(name)!].sort());
  expect(new Set([...can.values()].flatMap(set => [...set]))).toEqual(new Set(BOT_HABITS));
});
it('adds nothing twice, and reads nothing it does not know from storage', () => {
  const s = { actors: [{ id: 'me', name: 'Me', x: 0, y: 0, z: 0 }, { id: 'b', name: 'Cpl Kancil', bot: true, talent: 1, x: 3, y: 0, z: 0, habit: 'hop' }] } as never;
  const once = noticeHabits({}, s, 'me'); expect(once).toEqual({ Kancil: ['hop'] }); expect(noticeHabits(once, s, 'me')).toBe(once);
  expect(normalizeBotHabits({ Kancil: ['hop', 'hop', 'fly', 'quit'], Nobody: ['hop'], Blur: 'quit' })).toEqual({ Kancil: ['hop'] });
  expect(normalizeBotHabits(null)).toEqual({});
});
