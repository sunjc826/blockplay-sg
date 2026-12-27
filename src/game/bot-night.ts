/**
 * What night and weather do to a bot's eyes and ears, and which bots wear
 * something against the dark. The eyes follow the player's own minimap: dark
 * halves how far off somebody is picked up, and each kind of weather takes its
 * share. A tube gives back part of what the dark took and nothing of what rain
 * or haze did, as for a player wearing one. Rain covers footsteps and shots.
 * Only noticing changes: never aim, health or damage. See docs/BOT-AI-PLAN.md,
 * "Night, weather and night vision".
 */
import { isEliteRole } from './elite-squads';
import { kiteOperator } from './kite-operators';
import { visibilityScale } from './minimap';
import { validWeather, WEATHER, type WeatherId } from './world-events';

/** The hour and weather the host's own screen shows. `darkness` is 0 by day, 1 at night, between the two at dawn and dusk. */
export interface BattleConditions { darkness: number; weather: WeatherId }
export const CLEAR_DAY: Readonly<BattleConditions> = { darkness: 0, weather: 'sunny' };

/** The generations of tube the exchange sells (vision-devices): 0 is bare eyes. */
export type TubeGeneration = 0 | 1 | 2 | 3;
export const BOT_NIGHT = {
  /** Share of what the dark takes that each generation of tube gives back. */
  recovers: [0, .5, .75, .9],
  /** Share of how far steps and shots carry that the heaviest rain drowns out. */
  rain: .45,
  /** How much more a muzzle flash gives away in full dark, on top of what it does by day. */
  flash: 1,
} as const;

/** Conditions from the engine, or from another thread, made safe. */
export function battleConditions(value: Partial<BattleConditions> | undefined): BattleConditions {
  const darkness = value?.darkness;
  return { darkness: typeof darkness === 'number' && Number.isFinite(darkness) ? Math.max(0, Math.min(1, darkness)) : 0, weather: validWeather(value?.weather) ? value.weather : 'sunny' };
}

/**
 * What a bot has over its eyes at night. Recruits, regulars and duds have
 * nothing; a veteran has the cheapest tube; a star, an ace or one of Black
 * Kite's operators a better one; and the best go to the masters and above,
 * the elite squads and the commanders.
 */
export function botTube(bot: { grade?: number; talent?: number; elite?: boolean; commander?: boolean }): TubeGeneration {
  if (bot.elite || bot.commander) return 3;
  if (bot.talent !== undefined) return bot.talent >= 3 ? 3 : bot.talent >= 1 ? 2 : 0;
  return (bot.grade ?? 0) >= 3 ? 1 : 0;
}

/**
 * The tube somebody on this screen is seen to wear, from what every screen is
 * told about them. A star playing under a borrowed name is told of as an
 * ordinary bot, and so is seen in an ordinary bot's.
 */
export function shownTube(actor: { bot: boolean; role: string; rank?: number; talent?: number; operator?: string }): TubeGeneration {
  if (!actor.bot) return 0;
  const operator = actor.operator ? kiteOperator(actor.operator) : undefined;
  return botTube({ grade: actor.rank, talent: operator?.skill.level ?? actor.talent, elite: isEliteRole(actor.role), commander: !!operator?.commander });
}

/** Share of its daylight sight a bot has left. */
export const botSight = (conditions: Readonly<BattleConditions>, tube: TubeGeneration) =>
  visibilityScale(conditions.darkness * (1 - BOT_NIGHT.recovers[tube]), conditions.weather);
/** Share of the usual distance that footsteps and gunfire carry. */
export const botHearing = (conditions: Readonly<BattleConditions>) => 1 - BOT_NIGHT.rain * WEATHER[conditions.weather].rain;
/** Multiplier on how much a muzzle flash gives its shooter away. */
export const flashInTheDark = (conditions: Readonly<BattleConditions>) => 1 + BOT_NIGHT.flash * conditions.darkness;
