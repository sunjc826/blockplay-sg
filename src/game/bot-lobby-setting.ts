/**
 * The player's say over the odd bots in a match (bot-talent): how often one
 * turns up, how many at most, and how good a star may be. Saved on this
 * device; a match reads it once as it starts, since the bots it starts with
 * are the bots it ends with.
 */
export interface BotLobbySettings {
  /** Chance, 0 to 1, that each place for a star is filled, and each place for a dud. */
  star: number; dud: number;
  /** The most stars and the most duds one match may have, 0 to BOT_LOBBY_LIMITS.most. */
  stars: number; duds: number;
  /** The highest level a star may be, 1 to 3. */
  top: 1 | 2 | 3;
}
export const BOT_LOBBY_LIMITS = { most: 4 } as const;
export const DEFAULT_BOT_LOBBY: BotLobbySettings = { star: .4, dud: .4, stars: 1, duds: 1, top: 3 };

const share = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
const whole = (value: unknown, low: number, high: number, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? Math.max(low, Math.min(high, Math.round(value))) : fallback;
/** Whatever was saved or passed in, made into settings a match can use. */
export function normalizeBotLobby(value: unknown): BotLobbySettings {
  const given = value && typeof value === 'object' ? value as Record<string, unknown> : {}, d = DEFAULT_BOT_LOBBY;
  return { star: share(given.star, d.star), dud: share(given.dud, d.dud), stars: whole(given.stars, 0, BOT_LOBBY_LIMITS.most, d.stars), duds: whole(given.duds, 0, BOT_LOBBY_LIMITS.most, d.duds),
    top: whole(given.top, 1, 3, d.top) as 1 | 2 | 3 };
}

const KEY = 'blockplay-sg-bot-lobby-v1';
let current: BotLobbySettings | undefined;
const listeners = new Set<() => void>();

export function getBotLobbySettings(): BotLobbySettings {
  if (current === undefined) {
    try { const saved = localStorage.getItem(KEY); current = normalizeBotLobby(saved ? JSON.parse(saved) : undefined); }
    catch { current = { ...DEFAULT_BOT_LOBBY }; }
  }
  return current;
}
export function setBotLobbySettings(change: Partial<BotLobbySettings>) {
  current = normalizeBotLobby({ ...getBotLobbySettings(), ...change });
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* Keep the session preference when storage is blocked. */ }
  listeners.forEach(listener => listener());
}
export function subscribeBotLobbySettings(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
