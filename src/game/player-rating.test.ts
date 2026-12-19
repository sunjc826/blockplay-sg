import { describe, expect, it } from 'vitest';
import type { ArenaActor, ArenaSnapshot } from './arena-rules';
import { SAVE_KEYS } from '../lib/account-save';
import { PLAYER_RATING, PLAYER_RATING_KEY, applyRatingChange, createRatingRecorder, expectedScore, newPlayerRating, nextRatingTitle, normalizePlayerRating, ratingChange, ratingTitle } from './player-rating';

const actor = (id: string, extra: Partial<ArenaActor> = {}): ArenaActor => ({ id, name: id, bot: id !== 'me', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, health: 100, armor: 0, kills: 0, deaths: 0, alive: true, respawnIn: 0, weapon: 0, shots: 0, role: 'assault', faction: 'mercenaries', rank: 2, ...extra });
const match = (actors: ArenaActor[], winner: string, finished = true) => ({ actors, winner, finished, feed: [], elapsed: 300 }) as unknown as ArenaSnapshot;
/** The player and `mates` on bravo against `foes` on alpha. */
const teams = (winner: string, foes: Partial<ArenaActor>[] = [{}, {}, {}, {}], mates: Partial<ArenaActor>[] = [{}, {}, {}]) => match([
  actor('me', { team: 'bravo', rank: undefined }), ...mates.map((extra, i) => actor(`m${i}`, { team: 'bravo', ...extra })), ...foes.map((extra, i) => actor(`f${i}`, { team: 'alpha', ...extra })),
], winner);
const settled = { rating: 1000, matches: PLAYER_RATING.placement };

describe('the player\'s rating', () => {
  it('goes up for a win and down for a loss by the same amount against bots of its own rating, and stays for a draw', () => {
    const won = ratingChange(settled, teams('Bravo'), 'me')!, lost = ratingChange(settled, teams('Alpha'), 'me')!;
    expect(won).toMatchObject({ delta: PLAYER_RATING.settled / 2, score: 1, expected: .5, opposition: 1000 });
    expect(lost.delta).toBe(-won.delta);
    expect(ratingChange(settled, teams('Draw'), 'me')!.delta).toBe(0);
  });
  it('moves faster while it is still finding its place', () => {
    expect(ratingChange({ rating: 1000, matches: 0 }, teams('Bravo'), 'me')!.delta).toBe(PLAYER_RATING.early / 2);
  });
  it('gives more for beating a side with a star on it, and takes less for losing to one', () => {
    const star = [{ rank: 3, talent: 3 }, {}, {}, {}];
    expect(ratingChange(settled, teams('Bravo', star), 'me')!.delta).toBeGreaterThan(ratingChange(settled, teams('Bravo'), 'me')!.delta);
    expect(ratingChange(settled, teams('Alpha', star), 'me')!.delta).toBeGreaterThan(ratingChange(settled, teams('Alpha'), 'me')!.delta);
  });
  it('gives less for a win a star on the player\'s own side helped with', () => {
    expect(ratingChange(settled, teams('Bravo', undefined, [{ rank: 3, talent: 3 }, {}, {}]), 'me')!.delta).toBeLessThan(ratingChange(settled, teams('Bravo'), 'me')!.delta);
  });
  it('cannot be run up on recruits: a good player gains next to nothing from them and loses a lot to them', () => {
    const recruits = [{ rank: 1 }, { rank: 1 }, { rank: 1 }, { rank: 1 }], good = { rating: 1800, matches: 50 };
    expect(ratingChange(good, teams('Bravo', recruits), 'me')!.delta).toBeLessThanOrEqual(1);
    expect(ratingChange(good, teams('Alpha', recruits), 'me')!.delta).toBeLessThan(-20);
    let rating = 1000;
    for (let i = 0; i < 400; i++) rating = ratingChange({ rating, matches: 50 }, teams('Bravo', recruits), 'me')!.rating;
    expect(rating).toBeLessThan(1600);
  });
  it('in a free-for-all counts each bot finished above as a win and each below as a loss', () => {
    const board = (kills: number) => match([actor('me', { kills, rank: undefined }), actor('a', { kills: 9 }), actor('b', { kills: 6 }), actor('c', { kills: 3 })], 'a');
    const top = ratingChange(settled, board(12), 'me')!, middle = ratingChange(settled, board(7), 'me')!, last = ratingChange(settled, board(0), 'me')!;
    expect(top.score).toBe(1); expect(middle.score).toBeCloseTo(2 / 3); expect(last.score).toBe(0);
    expect(top.delta).toBeGreaterThan(middle.delta); expect(middle.delta).toBeGreaterThan(0); expect(last.delta).toBe(-top.delta);
  });
  it('leaves other people out, and does not judge a match with no bot against the player, an unfinished one, or one they were not in', () => {
    const person = actor('friend', { bot: false, team: 'alpha', rank: undefined });
    expect(ratingChange(settled, match([actor('me', { team: 'bravo' }), person], 'Bravo'), 'me')).toBeUndefined();
    expect(ratingChange(settled, match([actor('me', { team: 'bravo' }), person, actor('f', { team: 'alpha' })], 'Bravo'), 'me')!.opposition).toBe(1000);
    expect(ratingChange(settled, match(teams('Bravo').actors, '', false), 'me')).toBeUndefined();
    expect(ratingChange(settled, teams('Bravo'), 'nobody')).toBeUndefined();
  });
  it('stays between its floor and ceiling', () => {
    expect(ratingChange({ rating: PLAYER_RATING.floor, matches: 50 }, teams('Alpha'), 'me')!.rating).toBe(PLAYER_RATING.floor);
    expect(ratingChange({ rating: PLAYER_RATING.ceiling, matches: 50 }, teams('Bravo', [{ rank: 3, talent: 5 }]), 'me')!.rating).toBe(PLAYER_RATING.ceiling);
  });
  it('counts the match, the win and the best it has been', () => {
    const start = newPlayerRating(), won = applyRatingChange(start, ratingChange(start, teams('Bravo'), 'me')!), lost = applyRatingChange(won, ratingChange(won, teams('Alpha'), 'me')!);
    expect(won).toEqual({ rating: 1020, peak: 1020, matches: 1, wins: 1 });
    expect(lost).toMatchObject({ peak: 1020, matches: 2, wins: 1 }); expect(lost.rating).toBeLessThan(1020);
  });
  it('takes a star\'s title on reaching that star\'s rating', () => {
    expect(ratingTitle(1000)).toBeUndefined(); expect(ratingTitle(1599)).toBeUndefined(); expect(ratingTitle(1600)).toBe('Star');
    expect(ratingTitle(2499)).toBe('Master'); expect(ratingTitle(3000)).toBe('World champion');
    expect(nextRatingTitle(1000)).toEqual({ title: 'Star', rating: 1600 }); expect(nextRatingTitle(2000)).toEqual({ title: 'Grandmaster', rating: 2500 }); expect(nextRatingTitle(3000)).toBeUndefined();
  });
  it('expects half of an equal, and nearly everything of somebody far below', () => {
    expect(expectedScore(1200, 1200)).toBe(.5); expect(expectedScore(1600, 1200)).toBeCloseTo(.909, 3); expect(expectedScore(1200, 1600) + expectedScore(1600, 1200)).toBeCloseTo(1);
  });
  it('judges a match once, and the next one afresh', () => {
    const recorder = createRatingRecorder('me'), rating = newPlayerRating(), playing = match(teams('').actors, '', false);
    expect(recorder.observe(playing, rating)).toBeUndefined();
    expect(recorder.observe(teams('Bravo'), rating)).toBeDefined(); expect(recorder.observe(teams('Bravo'), rating)).toBeUndefined();
    expect(recorder.observe(playing, rating)).toBeUndefined(); expect(recorder.observe(teams('Alpha'), rating)!.delta).toBeLessThan(0);
  });
  it('follows a signed-in player to another machine', () => {
    expect(SAVE_KEYS).toContain(PLAYER_RATING_KEY);
  });
  it('makes a usable rating of whatever was saved', () => {
    expect(normalizePlayerRating(undefined)).toEqual(newPlayerRating()); expect(normalizePlayerRating('x')).toEqual(newPlayerRating());
    expect(normalizePlayerRating({ rating: 99999, peak: 5, matches: 3.2, wins: 40 })).toEqual({ rating: PLAYER_RATING.ceiling, peak: PLAYER_RATING.ceiling, matches: 3, wins: 3 });
    expect(normalizePlayerRating({ rating: NaN, matches: -1 })).toEqual(newPlayerRating());
  });
});
