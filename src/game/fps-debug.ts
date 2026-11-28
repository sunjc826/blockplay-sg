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
