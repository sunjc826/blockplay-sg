/**
 * What the named bots have actually done: the real figures beside the made-up
 * player cards (bot-profiles). Two sets are kept. This browser's own, in its
 * storage: how each named bot has done in the matches played here, and how it
 * and the player have done against each other. And everybody's, on the server
 * (cloudflare/telemetry.js, `/api/bots`): the same counts added up over every
 * finished match a solo player or a host reports.
 *
 * A report names bots and counts kills. It says nothing of who played.
 */
import type { ArenaSnapshot } from './arena-rules';
import { TEAM_NAMES } from './arena-match';
import { BOT_TALENTS } from './bot-talent';

/** Every name a named bot goes by. */
export const NAMED_BOTS: readonly string[] = BOT_TALENTS.flatMap(talent => talent.names);

export interface BotRecord {
  /** Finished matches it was in, and those its side (or it alone) won. */
  matches: number; wins: number;
  /** Its own score over those matches. */
  kills: number; deaths: number;
  /** Players it killed, and times a player killed it. In this browser's set, the player here. */
  slew: number; fell: number;
}
export type BotRecords = Record<string, BotRecord>;
export const emptyBotRecord = (): BotRecord => ({ matches: 0, wins: 0, kills: 0, deaths: 0, slew: 0, fell: 0 });
const FIELDS = ['matches', 'wins', 'kills', 'deaths', 'slew', 'fell'] as const;
/** The most one match can add to a count: a report that claims more is a mistake or a lie. */
export const BOT_RECORD_LIMITS = { kills: 200 } as const;

const count = (value: unknown, most: number) => typeof value === 'number' && Number.isFinite(value) ? Math.min(most, Math.max(0, Math.floor(value))) : 0;
/** Records with everything unexpected dropped: storage and the network are both read through this. */
export function normalizeBotRecords(value: unknown, most = Number.MAX_SAFE_INTEGER): BotRecords {
  const records: BotRecords = {};
  if (!value || typeof value !== 'object') return records;
  for (const name of NAMED_BOTS) {
    const saved = (value as Record<string, unknown>)[name];
    if (!saved || typeof saved !== 'object') continue;
    const record = emptyBotRecord();
    for (const field of FIELDS) record[field] = count((saved as Record<string, unknown>)[field], most);
    if (record.matches) records[name] = record;
  }
  return records;
}
export function addBotRecords(into: BotRecords, more: BotRecords): BotRecords {
  const sum: BotRecords = { ...into };
  for (const [name, record] of Object.entries(more)) {
    const total = { ...(sum[name] ?? emptyBotRecord()) };
    for (const field of FIELDS) total[field] += record[field];
    sum[name] = total;
  }
  return sum;
}

/** The name a named bot goes by, without its rank, or nothing for anybody else. */
export function namedBot(actor: { name: string; bot?: boolean; talent?: number }): string | undefined {
  if (!actor.bot || actor.talent === undefined) return undefined;
  return NAMED_BOTS.find(name => actor.name === name || actor.name.endsWith(` ${name}`));
}

/**
 * Watches one match. The kill feed only holds the last few kills, so it is
 * read every frame and each kill counted once; the rest is read off the final
 * scoreboard. `local` is the named bots against the player here, `shared`
 * against every player in the match.
 */
export function createBotRecorder(selfId: string) {
  const seen = new Set<string>();
  // By id, not by name: somebody may be found out to be Naga only after the third kill.
  let duels = new Map<string, { slewSelf: number; fellSelf: number; slew: number; fell: number }>();
  let done = false;
  return {
    observe(snapshot: ArenaSnapshot): { local: BotRecords; shared: BotRecords } | undefined {
      // A restart begins the count again; so does the match after one that finished.
      if (!snapshot.feed.length && snapshot.elapsed < 1 && (seen.size || done)) { seen.clear(); duels = new Map(); done = false; }
      if (done) return undefined;
      const actors = new Map(snapshot.actors.map(actor => [actor.id, actor]));
      for (const event of snapshot.feed) {
        if (seen.has(event.id) || !event.killerId || !event.victimId) continue;
        seen.add(event.id);
        const killer = actors.get(event.killerId), victim = actors.get(event.victimId);
        if (!killer || !victim) continue;
        const duel = (id: string) => { let d = duels.get(id); if (!d) duels.set(id, d = { slewSelf: 0, fellSelf: 0, slew: 0, fell: 0 }); return d; };
        if (killer.bot && !victim.bot) { duel(killer.id).slew++; if (victim.id === selfId) duel(killer.id).slewSelf++; }
        if (victim.bot && !killer.bot) { duel(victim.id).fell++; if (killer.id === selfId) duel(victim.id).fellSelf++; }
      }
      if (!snapshot.finished) return undefined;
      done = true;
      const local: BotRecords = {}, shared: BotRecords = {};
      for (const actor of snapshot.actors) {
        const name = namedBot(actor);
        if (!name) continue;
        const won = actor.team ? TEAM_NAMES[actor.team] === snapshot.winner : actor.name === snapshot.winner, d = duels.get(actor.id);
        const base = { matches: 1, wins: won ? 1 : 0, kills: count(actor.kills, BOT_RECORD_LIMITS.kills), deaths: count(actor.deaths, BOT_RECORD_LIMITS.kills) };
        local[name] = { ...base, slew: d?.slewSelf ?? 0, fell: d?.fellSelf ?? 0 };
        shared[name] = { ...base, slew: d?.slew ?? 0, fell: d?.fell ?? 0 };
      }
      return { local, shared };
    },
  };
}

const KEY = 'blockplay-sg-bot-records-v1';
const listeners = new Set<() => void>();
let current: BotRecords | undefined;
export function getBotRecords(): BotRecords {
  if (!current) {
    try { const saved = localStorage.getItem(KEY); current = normalizeBotRecords(saved ? JSON.parse(saved) : undefined); }
    catch { current = {}; }
  }
  return current;
}
export function saveBotMatch(match: BotRecords) {
  if (!Object.keys(match).length) return;
  current = addBotRecords(getBotRecords(), match);
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* Keep this session's count when storage is blocked. */ }
  listeners.forEach(listener => listener());
}
export function subscribeBotRecords(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }

/** Sends a finished match to everybody's count. Not from a development build, an automated browser, or one that asks not to be tracked. */
export function reportBotMatch(match: BotRecords) {
  if (!Object.keys(match).length || !import.meta.env.PROD || typeof navigator === 'undefined' || navigator.webdriver) return;
  if (navigator.doNotTrack === '1' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
  void fetch('/api/bots', { method: 'POST', body: JSON.stringify({ bots: match }), keepalive: true }).catch(() => { /* counts are best-effort */ });
}
/** Everybody's count, or nothing when the server cannot be reached. */
export async function fetchGlobalBotRecords(signal?: AbortSignal): Promise<BotRecords | undefined> {
  try {
    const response = await fetch('/api/bots', { signal });
    if (!response.ok) return undefined;
    return normalizeBotRecords((await response.json() as { bots?: unknown }).bots);
  } catch { return undefined; }
}
