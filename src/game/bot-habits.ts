/**
 * What the player here has caught each named bot doing, and how its card on The Pros puts it. A line is blank until
 * the habit has been seen in a match, and then it stays. Kept in this browser, beside the records (bot-records) and
 * what they remember (bot-memory). The habits themselves are in bot-manners and bot-moods.
 */
import type { ArenaActor, ArenaSnapshot } from './arena-rules';
import { isBotHabit, type BotHabit } from './bot-manners';
import { NAMED_BOTS, namedBot } from './bot-records';

export const BOT_HABIT_LINES: Readonly<Record<string, Partial<Record<BotHabit, string>>>> = {
  Badang: { rush: 'Runs straight at you. There is no second part to the plan.' },
  Mahaguru: { block: 'Stands in front of you until he has finished explaining.', coach: 'Tells you what you did wrong, straight after it killed you.', clock: 'Well ahead, he has the whole team sit down and wait for the bell.' },
  Rajawali: { doorway: 'Stops in doorways to make sure everybody is all right. Nobody can get through.' },
  Singa: { dance: 'Crouches up and down over whoever he has just killed.', block: 'Steps into your view when people are looking at you instead of him.', nudge: 'Shoots you in the back for taking his kill.', steal: 'Waits for you to nearly finish somebody, then finishes them.' },
  Garuda: { compliment: '“Unlucky.” He does not mean it.' },
  Naga: { knife: 'Puts the gun away and walks up behind somebody who is nearly dead.', disguise: 'Joins under an ordinary name, and waits to be noticed.' },
  Harimau: { 'stab-body': 'Runs all the way over to stab a body, if it was somebody he was angry with.', quit: 'Leaves when he keeps dying. The connection is always to blame. He is always back.', block: 'Stands in the way of anybody he thinks is playing badly.', nudge: 'Shoots teammates who stand still.', hog: 'The weapon crate is his, whatever else is going on.' },
  Buaya: { bait: 'Lets you go in first, then thanks you for it.', compliment: 'Is very kind about having killed you.' },
  Kancil: { hop: 'Hops everywhere. It is supposed to make her hard to hit.' },
  Helang: {},
  Sotong: { toilet: 'Not at the keyboard when the match starts. It was the toilet.', reload: 'Reloads after every burst, just in case.', doorway: 'Stops in doorways, not on purpose.' },
  Blur: { dance: 'Crouches up and down over a body, for a long time.', knife: 'Charges with a knife from much too far away.', quit: 'Quits when he keeps dying, and comes back as if nothing happened.', block: 'Gets in the way of anybody carrying the team instead of him.', nudge: 'Shoots you by accident, and says so.', solo: 'Will not stand on the station. Complains that nobody is on the station.', accuse: 'Calls you a cheat. You are just better than him.' },
};
/** The ones the whole match hears about, wherever they happen. The rest have to be seen from this many metres or less. */
const TOLD: ReadonlySet<BotHabit> = new Set<BotHabit>(['quit', 'disguise', 'accuse', 'toilet', 'compliment', 'coach', 'clock', 'solo']);
export const HABIT_SEEN = { within: 40 } as const;

export type BotHabits = Record<string, readonly BotHabit[]>;
export function normalizeBotHabits(value: unknown): BotHabits {
  const habits: BotHabits = {};
  if (!value || typeof value !== 'object') return habits;
  for (const name of NAMED_BOTS) {
    const saved = (value as Record<string, unknown>)[name];
    const seen = Array.isArray(saved) ? [...new Set(saved.filter(isBotHabit))].filter(habit => BOT_HABIT_LINES[name]?.[habit]) : [];
    if (seen.length) habits[name] = seen;
  }
  return habits;
}
/** The habits with whatever `selfId` can see in this snapshot added; the same object when that is nothing new. */
export function noticeHabits(habits: BotHabits, snapshot: Pick<ArenaSnapshot, 'actors'>, selfId: string): BotHabits {
  let next = habits, self: ArenaActor | undefined;
  for (const actor of snapshot.actors) {
    const habit = actor.habit, name = habit ? namedBot(actor) : undefined;
    if (!habit || !name || !BOT_HABIT_LINES[name]?.[habit] || next[name]?.includes(habit)) continue;
    if (!TOLD.has(habit)) {
      self ??= snapshot.actors.find(a => a.id === selfId);
      if (!self || Math.hypot(self.x - actor.x, self.y - actor.y, self.z - actor.z) > HABIT_SEEN.within) continue;
    }
    next = { ...next, [name]: [...next[name] ?? [], habit] };
  }
  return next;
}

const KEY = 'blockplay-sg-bot-habits-v1';
const listeners = new Set<() => void>();
let current: BotHabits | undefined;
export function getBotHabits(): BotHabits {
  if (!current) {
    try { const saved = localStorage.getItem(KEY); current = normalizeBotHabits(saved ? JSON.parse(saved) : undefined); }
    catch { current = {}; }
  }
  return current;
}
export function observeBotHabits(snapshot: Pick<ArenaSnapshot, 'actors'>, selfId: string) {
  const next = noticeHabits(getBotHabits(), snapshot, selfId);
  if (next === current) return;
  current = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* Keep this session's when storage is blocked. */ }
  listeners.forEach(listener => listener());
}
export function subscribeBotHabits(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
