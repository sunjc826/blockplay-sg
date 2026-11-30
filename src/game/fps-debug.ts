export interface FpsDebugSettings { healthMultiplier: 1 | 5 | 10; regeneration: boolean;
  /** Random combat events in the open world: strikes and reinforcement transports. */
  combatEvents: boolean }
export const DEFAULT_FPS_DEBUG: FpsDebugSettings = { healthMultiplier: 1, regeneration: false, combatEvents: true };
export const FPS_REGEN_DELAY = 3;
const key = 'blockplay.fps-debug.v1';
export function normalizeFpsDebug(value: Partial<FpsDebugSettings>): FpsDebugSettings {
  return { healthMultiplier: value.healthMultiplier === 5 ? 5 : value.healthMultiplier === 10 ? 10 : 1, regeneration: value.regeneration === true, combatEvents: value.combatEvents !== false };
}
export function readFpsDebug(): FpsDebugSettings {
  try { return normalizeFpsDebug(JSON.parse(sessionStorage.getItem(key) || '{}') ?? {}); }
  catch { return { ...DEFAULT_FPS_DEBUG }; }
}
export function saveFpsDebug(value: FpsDebugSettings) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage is optional. */ }
}
/** Foreground exercise time, excluding pauses and loading. */
export function regenerateActiveHealth(health: number, maximum: number, seconds: number) {
  return health > 0 ? Math.min(maximum, health + maximum * .1 * Math.max(0, seconds)) : 0;
}
export function regenerateHealth(health: number, maximum: number, dt: number) {
  return regenerateActiveHealth(health, maximum, Math.min(dt, .1));
}
/** Every combat event the debug panel and the console can call in, with where it lands. */
export const DEBUG_EVENTS = [
  ['artillery', 'Artillery', '35 m ahead'], ['artillery-creeping', 'Moving barrage', '3 advancing salvos'], ['mortar', 'Mortar', '35 m ahead'], ['air-raid', 'Air raid', '35 m ahead'],
  ['helicopter-raid', 'Gunship', 'hunts you'], ['drone', 'Drone', 'hunts you'], ['sniper', 'Sniper', 'overlooks you'],
  ['elite-sweep', 'Elite sweep', '4 Ultra-equipped veterans'], ['command-hunt', 'Command hunt', 'legendary squad leader'],
  ['tear-gas', 'Tear gas', '35 m ahead'], ['smoke-screen', 'Smoke', '25 m ahead'], ['supply-drop', 'Supply drop', '30 m ahead'],
  ['blackout', 'Blackout', 'jams the map'], ['transport-land', 'Truck', 'reinforce'], ['transport-air', 'Helicopter', 'reinforce'], ['transport-sea', 'Landing craft', 'Sentosa coast'], ['paratroopers', 'Paratroopers', 'inland drop'],
] as const;
/** The ambient sky's set pieces: scenery only, so they can be called anywhere, in any mode. */
export const SKY_EVENTS = [['skyline', 'Skyline battle'], ['flyby', 'Jet pass'], ['rockets', 'Rocket salvo'], ['flak', 'Flak'], ['shootdown', 'Jet shot down'], ['naval', 'Warships']] as const;
