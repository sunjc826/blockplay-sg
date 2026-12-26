/**
 * A bot that has lost an enemy behind something may shoot the gas cylinder
 * standing there instead (docs/BOT-AI-PLAN.md, "The gas cylinder"). It goes
 * by where it last saw them, never by where they are, and it has to have a
 * clear shot at the cylinder. A thrown grenade, in short, that somebody left
 * lying about.
 */
import { livePropPoint, LIVE_PROP, LIVE_PROPS, type LivePropSite, type LivePropState } from './live-props';

export const BOT_GAS = {
  /** Seconds after losing sight of somebody that it still thinks of it, and how often it looks for a shot. */
  memory: 5, look: .3,
  /** Metres from where they were last seen that a cylinder is worth it: a kill right beside it, a bad burn at the edge. */
  near: 4.5,
  /** Never one this close to itself, nor further off than this. */
  apart: LIVE_PROP.danger + 1, reach: 60,
  /** Seconds from the thought to the first round, and rounds before it gives up on hitting it. */
  think: .45, rounds: 8,
  /** Metres up the cylinder it aims. */
  aim: .2,
  /** Seconds on a still target its aim counts as having had. */
  settled: 1.2,
  /** Seconds after the first hole that a second round goes in, from those who fire one. */
  again: .4,
} as const;

/** Chance that it thinks of it, once each time it loses somebody beside a cylinder. A dud never does. */
export function gasThought(bot: { grade?: number; talent?: number; elite?: boolean }) {
  if (bot.elite) return .8;
  if (bot.talent !== undefined) return bot.talent <= 0 ? 0 : bot.talent >= 3 ? .95 : .8;
  return .2 * Math.max(1, Math.min(3, bot.grade ?? 1));
}
/** Only the best do not wait for the hiss: a second round sets it off at once. Everybody else leaves the warning. */
export const gasTwice = (bot: { talent?: number }) => (bot.talent ?? 0) >= 3;

type Point = { x: number; y: number; z: number };
/** Where to aim at one: the belly, since a hit on the valve sends it off along the ground. */
export const gasBelly = (site: LivePropSite, state: LivePropState | undefined, now: number): Point => {
  const at = livePropPoint(site, state, now); return { x: at.x, y: at.y + LIVE_PROPS.gas.base + BOT_GAS.aim, z: at.z };
};
/** Whole cylinders beside a point (`seen`, at eye height), nearest it first, that `from` could shoot without being caught by one. */
export function gasBeside(sites: readonly LivePropSite[], states: ReadonlyMap<number, LivePropState>, now: number, from: Point, seen: Point) {
  const found: { i: number; at: Point; d: number }[] = [];
  for (let i = 0; i < sites.length; i++) {
    const site = sites[i]; if (site.kind !== 'gas' || states.has(i) || Math.abs(site.x - seen.x) > BOT_GAS.near || Math.abs(site.z - seen.z) > BOT_GAS.near) continue;
    const at = gasBelly(site, undefined, now), d = Math.hypot(at.x - seen.x, at.z - seen.z), own = Math.hypot(at.x - from.x, at.z - from.z);
    if (d <= BOT_GAS.near && Math.abs(site.y - (seen.y - 1.75)) < 1.5 && own >= BOT_GAS.apart && own <= BOT_GAS.reach) found.push({ i, at, d });
  }
  return found.sort((a, b) => a.d - b.d);
}
/** What a bot has in mind: whom it lost and when, whether it thought of it, and the cylinder it is shooting at. */
export interface BotGas { id: string; lost: number; keen: boolean; looked: number; i?: number; ready: number; rounds: number }
