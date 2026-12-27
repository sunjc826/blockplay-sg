/**
 * A link that opens a solo match against bots with the settings it was copied
 * with: the arena and mode in its path, the bots and how they play in its
 * query. Only the player's equipment is their own. What a link sets lasts for
 * the matches it starts and is never saved over the player's own settings.
 *
 *   /play/free-for-all/<area>?bots=5&squad=sniper&ai=hard&foe=1-40-1-40-1-3&ally=…&chat=clean
 *
 * `foe` and `ally` are a side's star and dud bots (bot-lobby-setting): most
 * stars, chance of each star in percent, most duds, chance of each dud, and the
 * weakest and strongest level a star may be. A value left out of a link is the
 * player's own.
 */
import { matchRules, matchStory, tdmArea, type ArenaMatch } from './arena-match';
import { normalizeBotDifficulty, type BotDifficulty } from './bot-difficulty';
import { normalizeBotSide, type BotLobbySettings, type BotSideSettings } from './bot-lobby-setting';
import { BOT_CHAT_MODES, type BotChatMode } from './bot-chat-setting';

export const MATCH_LINK_SQUADS = ['mixed', 'assault', 'tank', 'heavy', 'sniper'] as const;
export type MatchLinkSquad = typeof MATCH_LINK_SQUADS[number];

export interface MatchLinkSettings {
  /** Free for All only: team modes fill their teams with bots. */
  bots?: number;
  squad?: MatchLinkSquad;
  difficulty?: BotDifficulty;
  /** Either side may be missing, and is then the player's own. */
  lobby?: Partial<BotLobbySettings>;
  chat?: BotChatMode;
}

/** Everything a copied link carries. */
export type FullMatchLink = Required<Omit<MatchLinkSettings, 'lobby'>> & { lobby: BotLobbySettings };

/** The route path a solo match is played at. */
export function soloMatchPath(match: ArenaMatch): string | undefined {
  if (!match.area) return undefined;
  return `/play/${matchStory(match) === 'not-a-drill' ? 'not-a-drill/' : ''}${match.mode}/${match.area}`;
}

/** Most bots a solo Free for All on this arena may start with. */
export function mostLinkBots(match: ArenaMatch) {
  return Math.max(6, match.area ? matchRules(tdmArea(match.area)).ffaBots : 0);
}

const side = (value: BotSideSettings) => [value.stars, Math.round(value.star * 100), value.duds, Math.round(value.dud * 100), value.from, value.to].join('-');
function readSide(text: string | null): BotSideSettings | undefined {
  if (!text) return undefined;
  const parts = text.split('-').map(Number);
  if (parts.length !== 6 || parts.some(part => !Number.isFinite(part))) return undefined;
  const [stars, star, duds, dud, from, to] = parts;
  return normalizeBotSide({ stars, star: star / 100, duds, dud: dud / 100, from, to });
}

/** The full address of a link to this match with these settings. */
export function matchLinkUrl(origin: string, match: ArenaMatch, settings: FullMatchLink): string | undefined {
  const path = soloMatchPath(match);
  if (!path) return undefined;
  const url = new URL(path, origin), query = url.searchParams;
  if (match.mode === 'free-for-all') { query.set('bots', String(settings.bots)); query.set('squad', settings.squad); }
  // On the ladder everybody carries the same class of gun, so there is no squad to choose.
  if (match.mode === 'weapon-ladder') query.set('bots', String(settings.bots));
  query.set('ai', settings.difficulty);
  query.set('foe', side(settings.lobby.enemy));
  // Free for All has no side of the player's: every bot is a foe.
  if (match.mode !== 'free-for-all' && match.mode !== 'weapon-ladder') query.set('ally', side(settings.lobby.friendly));
  query.set('chat', settings.chat);
  return url.toString();
}

/** What a link's query sets for a match, or nothing when it sets nothing. */
export function readMatchLink(search: string, match: ArenaMatch): MatchLinkSettings | undefined {
  const query = new URLSearchParams(search), settings: MatchLinkSettings = {};
  if (match.mode === 'free-for-all' || match.mode === 'weapon-ladder') {
    const bots = Number(query.get('bots') ?? NaN);
    if (query.has('bots') && Number.isInteger(bots)) settings.bots = Math.max(0, Math.min(mostLinkBots(match), bots));
    const squad = query.get('squad');
    if (match.mode === 'free-for-all' && (MATCH_LINK_SQUADS as readonly (string | null)[]).includes(squad)) settings.squad = squad as MatchLinkSquad;
  }
  const ai = query.get('ai');
  if (ai === 'easy' || ai === 'normal' || ai === 'hard') settings.difficulty = normalizeBotDifficulty(ai);
  const enemy = readSide(query.get('foe')), friendly = readSide(query.get('ally'));
  if (enemy || friendly) settings.lobby = { ...enemy && { enemy }, ...friendly && { friendly } };
  const chat = query.get('chat');
  if ((BOT_CHAT_MODES as readonly (string | null)[]).includes(chat)) settings.chat = chat as BotChatMode;
  return Object.keys(settings).length ? settings : undefined;
}
