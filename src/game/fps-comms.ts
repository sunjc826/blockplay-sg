/** 'chat' is the match chat: what the named bots type to everybody or to their team (bot-characters). */
export type CommsChannel = 'radio' | 'chatter' | 'chat' | 'kills' | 'system' | 'cast';
export interface CommsEntry { id: number; at: number; channel: CommsChannel; source: string; text: string }
export const COMMS_HISTORY_LIMIT = 100;
/** Session history, carried across district engines; no browser storage or network chat. */
export function createFpsComms(seed: readonly CommsEntry[] = []) {
  let entries = seed.slice(-COMMS_HISTORY_LIMIT).map(entry => ({ ...entry }));
  let sequence = Math.max(0, ...entries.map(entry => entry.id));
  return {
    add(channel: CommsChannel, source: string, text: string, at = Date.now()) {
      const entry: CommsEntry = { id: ++sequence, at, channel, source, text };
      entries = [...entries.slice(-(COMMS_HISTORY_LIMIT - 1)), entry];
      return entry;
    },
    snapshot(): readonly CommsEntry[] { return entries; },
    /** Takes up a log begun elsewhere, in place of this one. */
    restore(from: readonly CommsEntry[]) { entries = from.slice(-COMMS_HISTORY_LIMIT).map(entry => ({ ...entry })); sequence = Math.max(sequence, ...entries.map(entry => entry.id)); },
    clear() { entries = []; },
  };
}
