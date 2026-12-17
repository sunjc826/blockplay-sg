/**
 * How much of the named bots' match chat (bot-characters) this player sees:
 * all of it, all but the crude lines, or none. Saved on this device and
 * applied on this screen only: the match types the same lines for everybody.
 */
export const BOT_CHAT_MODES = ['full', 'clean', 'off'] as const;
export type BotChatMode = typeof BOT_CHAT_MODES[number];
export const DEFAULT_BOT_CHAT: BotChatMode = 'full';
export const normalizeBotChat = (value: unknown): BotChatMode => (BOT_CHAT_MODES as readonly unknown[]).includes(value) ? value as BotChatMode : DEFAULT_BOT_CHAT;

const KEY = 'blockplay-sg-bot-chat-v1';
let current: BotChatMode | undefined;
const listeners = new Set<() => void>();

export function getBotChatMode(): BotChatMode {
  if (current === undefined) { try { current = normalizeBotChat(localStorage.getItem(KEY)); } catch { current = DEFAULT_BOT_CHAT; } }
  return current;
}
export function setBotChatMode(mode: BotChatMode) {
  current = normalizeBotChat(mode);
  try { localStorage.setItem(KEY, current); } catch { /* Keep the session preference when storage is blocked. */ }
  listeners.forEach(listener => listener());
}
export function subscribeBotChatMode(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
