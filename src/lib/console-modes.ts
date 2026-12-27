/**
 * The ways to play and where each can be played, for the console's `play`,
 * `host` and `map` commands and its `/modes` directory.
 *
 * Open World and Training load a whole district. A match mode is played in a
 * zone, a fought-over part of a district, and a district may hold several: a
 * mode lists only the zones it has a layout for.
 */
import { locations } from '../data/locations';
import ARENA_CATALOG from '../game/arena-catalog.json';
import { stockRules, STOCK_RULES } from '../game/stock-take';
import { FFA_RULES, ffaArea, STORY_NAMES, TDM_RULES, tdmArea, type ArenaAreaId } from '../game/arena-match';
import { HARDPOINT_RULES, hardpointArena } from '../game/hardpoint';
import { LADDER_RULES, LADDER_STEPS } from '../game/weapon-ladder';
import type { WorldZoneId } from '../game/world-zones';
import type { Route } from './routes';

export const PLAY_MODES = ['world', 'training', 'tdm', 'hardpoint', 'stock-take', 'ladder', 'ffa', 'drill-tdm', 'drill-hardpoint'] as const;
export type PlayMode = typeof PLAY_MODES[number];
export type MatchMode = Exclude<PlayMode, 'world' | 'training'>;
export const MODE_NAMES: Record<PlayMode, string> = { world: 'Open World', training: 'Training', tdm: 'Team Deathmatch', hardpoint: 'Hardpoint', 'stock-take': 'Stock take', ladder: 'Weapon ladder', ffa: 'Free-for-all', 'drill-tdm': `${STORY_NAMES['not-a-drill']} · Team Deathmatch`, 'drill-hardpoint': `${STORY_NAMES['not-a-drill']} · Hardpoint` };
const ALIASES: Record<string, PlayMode> = { 'open-world': 'world', 'team-deathmatch': 'tdm', 'free-for-all': 'ffa', 'weapon-ladder': 'ladder', 'not-a-drill': 'drill-tdm', 'not-a-drill-team-deathmatch': 'drill-tdm', 'not-a-drill-hardpoint': 'drill-hardpoint' };
export const findMode = (word: string | undefined): PlayMode | null => {
  const wanted = word?.toLowerCase() ?? '';
  return (PLAY_MODES as readonly string[]).includes(wanted) ? wanted as PlayMode : ALIASES[wanted] ?? null;
};
export const isMatchMode = (mode: PlayMode): mode is MatchMode => mode !== 'world' && mode !== 'training';

export const DISTRICTS = locations.map(place => place.id) as readonly WorldZoneId[];
export const districtName = (id: string) => locations.find(place => place.id === id)?.name ?? id;
/** The one entry a word names: exactly, or as the only one it begins. Otherwise every entry it begins. */
function pick<T>(entries: readonly T[], word: string, names: (entry: T) => readonly string[]): T | readonly T[] {
  const wanted = word.toLowerCase(), matches = (test: (name: string) => boolean) => entries.filter(entry => names(entry).some(name => test(name.toLowerCase())));
  const exact = matches(name => name === wanted);
  if (exact.length === 1) return exact[0];
  const begun = matches(name => name.startsWith(wanted));
  return begun.length === 1 ? begun[0] : begun;
}
/** An id, or the one id or name a prefix picks out. */
export const findDistrict = (word: string) => pick(DISTRICTS, word, id => [id, districtName(id)]);

/** A part of a district a match is fought in. */
export interface Zone { id: ArenaAreaId; district: WorldZoneId; /** Its name as a file: `shelter-court`. */ slug: string; name: string }
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ZONES: readonly Zone[] = (Object.entries(ARENA_CATALOG) as [ArenaAreaId, { name: string; region: string }][]).map(([id, { name, region }]) => {
  const own = name.split(' · ')[1] ?? name;
  return { id, district: region as WorldZoneId, slug: slug(own), name: own };
});
const HAS_LAYOUT: Record<MatchMode, (id: string) => boolean> = { tdm: id => !!tdmArea(id), hardpoint: id => !!hardpointArena(id), 'stock-take': id => !!tdmArea(id), ladder: id => !!ffaArea(id), ffa: id => !!ffaArea(id), 'drill-tdm': id => !!tdmArea(id), 'drill-hardpoint': id => !!hardpointArena(id) };
/** The zones a mode can be played in, in one district or in all of them. */
export const zonesOf = (mode: MatchMode, district?: string) => ZONES.filter(zone => (!district || zone.district === district) && HAS_LAYOUT[mode](zone.id));
/** The districts a mode has a zone in, in the menu's order. */
export const zoneDistricts = (mode: MatchMode) => DISTRICTS.filter(id => zonesOf(mode, id).length);
export const findZone = (zones: readonly Zone[], word: string) => pick(zones, word, zone => [zone.slug, zone.name]);

const PREFIX: Record<MatchMode, string> = { tdm: '', hardpoint: 'hardpoint-', 'stock-take': 'stock-take-', ladder: 'weapon-ladder-', ffa: 'free-for-all-', 'drill-tdm': 'not-a-drill-', 'drill-hardpoint': 'not-a-drill-hardpoint-' };
/** The screen that plays a zone, alone against bots or as the host of an online room. */
export const matchRoute = (mode: MatchMode, zone: Zone, host = false) => `${host ? 'host-' : ''}${PREFIX[mode]}${zone.id}` as Route;
/** The mode a screen is playing, where it is one a player can stay in while changing place. Hosted rooms are not. */
export function modeOfRoute(route: Route): PlayMode | null {
  if (route === 'world' || route === 'training') return route;
  const known = (id: string) => Object.hasOwn(ARENA_CATALOG, id);
  if (known(route)) return 'tdm';
  return (['hardpoint', 'stock-take', 'ladder', 'ffa', 'drill-hardpoint', 'drill-tdm'] as const).find(mode => route.startsWith(PREFIX[mode]) && known(route.slice(PREFIX[mode].length))) ?? null;
}
/** Screens `goto` still opens by their old names without listing them: a zone has `play` and `host` now. */
export const isZoneRoute = (route: string) => Object.hasOwn(ARENA_CATALOG, route.replace(/^(host-)?(not-a-drill-)?(hardpoint-|free-for-all-|stock-take-|weapon-ladder-)?/, ''));

const seconds = (value: number) => `${value} s`;
const table = (rows: [string, string][]) => rows.map(([name, value]) => `${name.padEnd(12)} ${value}`).join('\n');
/** What decides a match in this mode, as the simulation has it. */
export function modeRules(mode: MatchMode): string {
  if (mode === 'tdm' || mode === 'drill-tdm') return table([['teams', `2 of ${TDM_RULES.teamSize}`], ['score_limit', `${TDM_RULES.scoreLimit} kills`], ['duration', seconds(TDM_RULES.duration)], ['respawn', seconds(TDM_RULES.respawnSeconds)], ['shield', seconds(TDM_RULES.shieldSeconds)]]);
  if (mode === 'hardpoint' || mode === 'drill-hardpoint') return table([['teams', `2 of ${TDM_RULES.teamSize}`], ['score_limit', `${HARDPOINT_RULES.scoreLimit} seconds held`], ['duration', seconds(HARDPOINT_RULES.duration)], ['rotation', seconds(HARDPOINT_RULES.rotationSeconds)], ['preview', seconds(HARDPOINT_RULES.previewSeconds)]]);
  if (mode === 'stock-take') return table([['teams', `2 of ${TDM_RULES.teamSize}`], ['score_limit', `${stockRules().scoreLimit} points`], ['duration', seconds(stockRules().duration)], ['respawn', seconds(STOCK_RULES.respawn)], ['restock', seconds(STOCK_RULES.restock)]]);
  if (mode === 'ladder') return table([['teams', 'none'], ['steps', LADDER_STEPS.map(step => step.name).join(' > ')], ['score_limit', `${LADDER_RULES.total} kills, the last with the knife`], ['duration', seconds(LADDER_RULES.duration)]]);
  return table([['teams', 'none'], ['score_limit', `${FFA_RULES.killLimit} kills`], ['duration', seconds(FFA_RULES.duration)]]);
}
