/**
 * The player's say over the odd bots in a match (bot-talent): how often one
 * turns up, how many at most, and how good a star may be, set apart for the
 * side the player fights on and the side they fight against. Saved on this
 * device; a match reads it once as it starts, since the bots it starts with
 * are the bots it ends with.
 */
export interface BotSideSettings {
  /** Chance, 0 to 1, that each place for a star is filled, and each place for a dud. */
  star: number; dud: number;
  /** The most stars and the most duds this side may have, 0 to BOT_LOBBY_LIMITS.most. */
  stars: number; duds: number;
  /** The lowest and highest level a star here may be, 1 to BOT_LOBBY_LIMITS.levels. */
  from: number; to: number;
}
export type BotSide = 'enemy' | 'friendly';
/** `friendly` is the host's own team; where there are no teams every bot is an enemy. */
export type BotLobbySettings = Record<BotSide, BotSideSettings>;
export const BOT_LOBBY_LIMITS = { most: 4, levels: 5 } as const;
/** Out of the box a star is one of the lower three levels: the top two are asked for. */
export const DEFAULT_BOT_SIDE: BotSideSettings = { star: .4, dud: .4, stars: 1, duds: 1, from: 1, to: 3 };
export const DEFAULT_BOT_LOBBY: BotLobbySettings = { enemy: { ...DEFAULT_BOT_SIDE }, friendly: { ...DEFAULT_BOT_SIDE } };

const share = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
const whole = (value: unknown, low: number, high: number, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? Math.max(low, Math.min(high, Math.round(value))) : fallback;
/** Whatever was saved or passed in for one side, made into settings a match can use. */
export function normalizeBotSide(value: unknown): BotSideSettings {
  const given = value && typeof value === 'object' ? value as Record<string, unknown> : {}, d = DEFAULT_BOT_SIDE, top = BOT_LOBBY_LIMITS.levels;
  const from = whole(given.from, 1, top, d.from), to = whole(given.to, 1, top, d.to);
  return { star: share(given.star, d.star), dud: share(given.dud, d.dud), stars: whole(given.stars, 0, BOT_LOBBY_LIMITS.most, d.stars), duds: whole(given.duds, 0, BOT_LOBBY_LIMITS.most, d.duds),
    from: Math.min(from, to), to: Math.max(from, to) };
}
export function normalizeBotLobby(value: unknown): BotLobbySettings {
  const given = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return { enemy: normalizeBotSide(given.enemy), friendly: normalizeBotSide(given.friendly) };
}

const KEY = 'blockplay-sg-bot-lobby-v2';
let current: BotLobbySettings | undefined;
const listeners = new Set<() => void>();

export function getBotLobbySettings(): BotLobbySettings {
  if (current === undefined) {
    try { const saved = localStorage.getItem(KEY); current = normalizeBotLobby(saved ? JSON.parse(saved) : undefined); }
    catch { current = normalizeBotLobby(undefined); }
  }
  return current;
}
/**
 * Changes one side's settings. Moving one end of the range past the other
 * takes the other with it, so the range asked for last is the one kept.
 */
export function setBotLobbySettings(side: BotSide, change: Partial<BotSideSettings>) {
  const before = getBotLobbySettings(), next = { ...before[side], ...change };
  if (change.from !== undefined && change.to === undefined) next.to = Math.max(next.to, next.from);
  if (change.to !== undefined && change.from === undefined) next.from = Math.min(next.from, next.to);
  current = normalizeBotLobby({ ...before, [side]: next });
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* Keep the session preference when storage is blocked. */ }
  listeners.forEach(listener => listener());
}
export function subscribeBotLobbySettings(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
