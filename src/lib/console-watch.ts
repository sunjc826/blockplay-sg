/**
 * `watch`: one console line run again every so often, with what it prints kept
 * for a small panel that stays on screen while the console is away.
 * `components/GameConsole.tsx` draws the panel.
 */
import { runConsoleLine, type ConsoleContext } from './game-console';

export interface ConsoleWatch { line: string; seconds: number; text: string }
const MAX_LINES = 14, MIN_SECONDS = .5;
const listeners = new Set<() => void>();
let current: ConsoleWatch | null = null, timer: ReturnType<typeof setInterval> | undefined, busy = false, serial = 0;

export function subscribeWatch(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const getWatch = () => current;
const show = (next: ConsoleWatch | null) => { current = next; listeners.forEach(listener => listener()); };

async function tick() {
  if (busy || !current) return;
  const mine = serial, { line, seconds } = current, said: string[] = [];
  // Nothing a watched line does may put the console away or reach its scrollback.
  const context: ConsoleContext = { print: text => { said.push(text); }, close() {} };
  busy = true;
  try { await runConsoleLine(line, context); }
  catch (error) { said.push(error instanceof Error ? error.message : String(error)); }
  finally { busy = false; }
  if (mine !== serial) return;
  const lines = said.join('\n').split('\n');
  show({ line, seconds, text: lines.length > MAX_LINES ? [...lines.slice(0, MAX_LINES - 1), `… ${lines.length - MAX_LINES + 1} more`].join('\n') : lines.join('\n') });
}

/** Starts watching a line, in place of whatever was watched before. Returns the interval used. */
export function startWatch(line: string, seconds = 1) {
  stopWatch();
  const every = Math.max(MIN_SECONDS, Number.isFinite(seconds) ? seconds : 1);
  serial++; show({ line, seconds: every, text: '' });
  timer = setInterval(() => { void tick(); }, every * 1000);
  void tick();
  return every;
}
/** True when something was being watched. */
export function stopWatch() {
  if (!current) return false;
  clearInterval(timer); timer = undefined; serial++; show(null);
  return true;
}
