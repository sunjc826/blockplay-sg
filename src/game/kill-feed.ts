import type { ArenaActor, ArenaFeed } from './arena-rules';

/**
 * The kill feed of a match: who, with what, whom. The host's list holds only its last eight lines, which a full arena
 * goes through in seconds, so each screen keeps its own and lets every line stand for a while.
 */
export const KILL_FEED = { rows: 5, seconds: 7, /** Seconds for a line about you, which you may not have had time to read. */ own: 11 } as const;
export interface FeedName { name: string; side?: 'alpha' | 'bravo'; self?: true }
export interface FeedRow {
  id: string; at: number; /** Said in words, for whatever is not a kill, and for a screen reader. */ text: string;
  killer?: FeedName; victim?: FeedName; cause?: string; gun?: string; headshot?: true; own?: 'kill' | 'death';
}

const nameOf = (id: string, actors: readonly ArenaActor[], self: string, fallback: string): FeedName => {
  const actor = actors.find(a => a.id === id);
  return { name: actor?.name ?? fallback, ...(actor?.team ? { side: actor.team } : {}), ...(id === self ? { self: true as const } : {}) };
};

export function feedRow(event: ArenaFeed, actors: readonly ArenaActor[], self: string, at: number): FeedRow {
  const row: FeedRow = { id: event.id, at, text: event.text };
  if (!event.victimId) return row;
  // Whoever has left by the time the line is read is still named in its words.
  const [, first, second] = /^(.*?) (?:eliminated|killed) (.*?)(?: · .*)?$/.exec(event.text) ?? [];
  row.victim = nameOf(event.victimId, actors, self, second ?? 'Somebody');
  if (event.killerId && event.killerId !== event.victimId) row.killer = nameOf(event.killerId, actors, self, first ?? 'Somebody');
  if (event.cause) row.cause = event.cause;
  if (event.gun) row.gun = event.gun;
  if (event.headshot) row.headshot = true;
  if (event.victimId === self) row.own = 'death'; else if (event.killerId === self) row.own = 'kill';
  return row;
}

/** The lines to show at `now` (seconds), given those shown before and the host's list. The same list twice changes nothing. */
export function advanceKillFeed(rows: readonly FeedRow[], feed: readonly ArenaFeed[], actors: readonly ArenaActor[], self: string, now: number): FeedRow[] {
  // Another match may count its lines from one again: the same number then says something else, or they are all long past.
  const said = new Map(rows.map(row => [row.id, row.text])), latest = rows.reduce((most, row) => Math.max(most, Number(row.id)), 0);
  const restarted = feed.some(event => said.has(event.id) && said.get(event.id) !== event.text) || feed.length > 0 && feed.every(event => Number(event.id) < latest - 8);
  const kept = restarted ? [] : rows, known = new Set(kept.map(row => row.id));
  return [...kept, ...feed.filter(event => !known.has(event.id)).map(event => feedRow(event, actors, self, now))];
}
export const visibleKillFeed = (rows: readonly FeedRow[], now: number) => rows.filter(row => now - row.at < (row.own ? KILL_FEED.own : KILL_FEED.seconds)).slice(-KILL_FEED.rows);
/** Lines the host still lists have to be remembered, or they would come back as new. */
export const pruneKillFeed = (rows: readonly FeedRow[], feed: readonly ArenaFeed[], now: number) => {
  const listed = new Set(feed.map(event => event.id));
  return rows.filter(row => listed.has(row.id) || now - row.at < KILL_FEED.own);
};
