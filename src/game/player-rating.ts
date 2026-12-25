/**
 * How good the player is, apart from how long they have played. A level
 * (progression) only ever goes up and says what has been unlocked; this is a
 * number on the same scale as the bots' ratings (bot-talent), moved by the
 * result of each finished bounded match and by who it was against. Beating a
 * side of recruits moves it hardly at all once it is above theirs; beating a
 * side with a master on it moves it a good deal.
 *
 * The bots' ratings never move: such a number only settles over a great many
 * games, and a bot plays the same whoever it meets. So the bots are the fixed
 * marks the player is measured against, and the player takes a star's title
 * on reaching that star's rating.
 *
 * Kept in this browser's storage and, signed in, carried with the account
 * (`SAVE_KEYS` in lib/account-save). Other people in a match are left out of
 * the sum: nothing in a match says how good they are.
 */
import { useSyncExternalStore } from 'react';
import type { ArenaSnapshot } from './arena-rules';
import { TEAM_NAMES } from './arena-match';
import { BOT_RATING, BOT_TALENTS } from './bot-talent';
import { actorRating } from './kite-operators';
import { scoreboardActors } from './scoreboard-standing';

export const PLAYER_RATING = {
  /** Where everybody starts: an ordinary bot's rating. */
  start: BOT_RATING.base,
  /** The most one match can move it, while it is still finding its place and after. */
  early: 40, settled: 24,
  /** Matches before it counts as settled. */
  placement: 10,
  floor: 100, ceiling: 3500,
} as const;

export interface PlayerRating {
  rating: number; peak: number;
  /** Finished matches that counted, and those won. */
  matches: number; wins: number;
}
export const newPlayerRating = (): PlayerRating => ({ rating: PLAYER_RATING.start, peak: PLAYER_RATING.start, matches: 0, wins: 0 });

/** The share of games the one rated `own` is expected to take off the one rated `other`. */
export const expectedScore = (own: number, other: number) => 1 / (1 + 10 ** ((other - own) / 400));

export interface RatingChange {
  /** What the match added or took away, and the rating after it. */
  delta: number; rating: number;
  /** 1 for a win, a half for a draw, 0 for a loss; in a free-for-all, the share of the bots finished ahead of. */
  score: number;
  /** What was expected of the player, 0 to 1, and the rating of the bots it was measured against. */
  expected: number; opposition: number;
}

const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * What a finished match does to a rating, or nothing when it cannot be judged:
 * the player was not in it, or there was no bot against them.
 *
 * With teams, the player is measured against the average of the bots on the
 * other side, given a start or a handicap by how much better or worse the bots
 * on their own side are than those. In a free-for-all each bot is a game of
 * its own: won by finishing above it on the board, lost by finishing below.
 */
export function ratingChange(current: Pick<PlayerRating, 'rating' | 'matches'>, snapshot: Pick<ArenaSnapshot, 'actors' | 'winner' | 'finished' | 'hardpoint' | 'teamDeathmatch' | 'score'>, selfId: string): RatingChange | undefined {
  const self = snapshot.actors.find(actor => actor.id === selfId);
  if (!snapshot.finished || !self || self.bot) return undefined;
  const rated = (actor: ArenaSnapshot['actors'][number]) => actorRating(actor);
  const bots = snapshot.actors.filter(actor => actor.bot);
  let score: number, expected: number, opposition: number;
  if (self.team) {
    const against = bots.filter(actor => actor.team && actor.team !== self.team).map(rated), mates = bots.filter(actor => actor.team === self.team).map(rated);
    if (!against.length) return undefined;
    opposition = mean(against);
    score = snapshot.winner === 'Draw' || !snapshot.winner ? .5 : snapshot.winner === TEAM_NAMES[self.team] ? 1 : 0;
    expected = expectedScore(current.rating + (mates.length ? mean(mates) - opposition : 0), opposition);
  } else {
    if (!bots.length) return undefined;
    const board = scoreboardActors(snapshot as ArenaSnapshot), place = board.findIndex(actor => actor.id === selfId);
    const games = bots.map(bot => ({ won: board.findIndex(actor => actor.id === bot.id) > place ? 1 : 0, expected: expectedScore(current.rating, rated(bot)) }));
    opposition = mean(bots.map(rated)); score = mean(games.map(game => game.won)); expected = mean(games.map(game => game.expected));
  }
  const most = current.matches < PLAYER_RATING.placement ? PLAYER_RATING.early : PLAYER_RATING.settled;
  const rating = Math.max(PLAYER_RATING.floor, Math.min(PLAYER_RATING.ceiling, Math.round(current.rating + most * (score - expected))));
  return { delta: rating - current.rating, rating, score, expected, opposition: Math.round(opposition) };
}

/** The rating after a match, with the match counted. */
export function applyRatingChange(current: PlayerRating, change: RatingChange): PlayerRating {
  return { rating: change.rating, peak: Math.max(current.peak, change.rating), matches: current.matches + 1, wins: current.wins + (change.score === 1 ? 1 : 0) };
}

/** The title of the best star whose rating the player has reached, or nothing below the first. */
export function ratingTitle(rating: number): string | undefined {
  return [...BOT_TALENTS].reverse().find(talent => talent.level > 0 && rating >= talent.rating)?.title;
}
/** The next title up and the rating it takes, or nothing at the top. */
export function nextRatingTitle(rating: number): { title: string; rating: number } | undefined {
  const next = BOT_TALENTS.find(talent => talent.level > 0 && rating < talent.rating);
  return next && { title: next.title, rating: next.rating };
}

const whole = (value: unknown, least: number, most: number, fallback: number) => typeof value === 'number' && Number.isFinite(value) ? Math.max(least, Math.min(most, Math.round(value))) : fallback;
/** A rating with everything unexpected put right: storage is read through this. */
export function normalizePlayerRating(value: unknown): PlayerRating {
  const fresh = newPlayerRating();
  if (!value || typeof value !== 'object') return fresh;
  const saved = value as Record<string, unknown>;
  const rating = whole(saved.rating, PLAYER_RATING.floor, PLAYER_RATING.ceiling, fresh.rating), matches = whole(saved.matches, 0, Number.MAX_SAFE_INTEGER, 0);
  return { rating, peak: Math.max(rating, whole(saved.peak, PLAYER_RATING.floor, PLAYER_RATING.ceiling, rating)), matches, wins: whole(saved.wins, 0, matches, 0) };
}

/** Watches one match and judges it once, when it finishes. A restart, or the match after, is judged afresh. */
export function createRatingRecorder(selfId: string) {
  let done = false;
  return {
    observe(snapshot: ArenaSnapshot, current: PlayerRating): RatingChange | undefined {
      if (!snapshot.finished) { done = false; return undefined; }
      if (done) return undefined;
      done = true;
      return ratingChange(current, snapshot, selfId);
    },
  };
}

export const PLAYER_RATING_KEY = 'blockplay-sg-player-rating-v1';
const listeners = new Set<() => void>();
let current: PlayerRating | undefined;
export function getPlayerRating(): PlayerRating {
  if (!current) {
    try { const saved = localStorage.getItem(PLAYER_RATING_KEY); current = normalizePlayerRating(saved ? JSON.parse(saved) : undefined); }
    catch { current = newPlayerRating(); }
  }
  return current;
}
export function savePlayerRating(rating: PlayerRating) {
  current = normalizePlayerRating(rating);
  try { localStorage.setItem(PLAYER_RATING_KEY, JSON.stringify(current)); } catch { /* Keep this session's rating when storage is blocked. */ }
  listeners.forEach(listener => listener());
}
export function subscribePlayerRating(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const usePlayerRating = () => useSyncExternalStore(subscribePlayerRating, getPlayerRating, getPlayerRating);
