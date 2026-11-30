/**
 * The drop-down console: a command registry, a scrollback and an input
 * history, with no knowledge of what the commands do. `console-commands.ts`
 * registers the game's commands; `components/GameConsole.tsx` draws it.
 *
 * A line is split on `;` into commands and on spaces into arguments; double
 * quotes keep spaces. Commands marked `cheat` run only while `cheats` is on.
 */
export type ConsoleTone = 'input' | 'info' | 'ok' | 'warn' | 'error';
export interface ConsoleLine { id: number; tone: ConsoleTone; text: string }
export interface ConsoleContext {
  print(text: string, tone?: ConsoleTone): void;
  /** Puts the console away, for commands that hand the screen to something else. */
  close(): void;
}
export interface ConsoleCommand {
  name: string;
  /** Arguments as shown by `help`, such as `<district> [training|world]`. */
  usage?: string;
  summary: string;
  group: string;
  cheat?: boolean;
  /** Left out of `help` and completion. */
  hidden?: boolean;
  run(args: string[], context: ConsoleContext): void | Promise<void>;
  /** Candidates for argument `index` (0 is the first after the name). */
  complete?(index: number, args: string[]): readonly string[];
}

const MAX_LINES = 300, MAX_HISTORY = 50;
const HISTORY_KEY = 'blockplay-sg-console-history-v1', CHEATS_KEY = 'blockplay.console-cheats.v1';
const commands = new Map<string, ConsoleCommand>();
const listeners = new Set<() => void>(), toggleListeners = new Set<(open: boolean) => void>(), cheatListeners = new Set<(on: boolean) => void>();
let lines: readonly ConsoleLine[] = [], open = false, serial = 0, history: string[] | undefined, cheats: boolean | undefined;
let snapshot = { open, lines };
const emit = () => { snapshot = { open, lines }; listeners.forEach(listener => listener()); };

export function subscribeConsole(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const getConsoleState = () => snapshot;
/** Told after the console opens or closes, so a running game can pause for it. */
export function onConsoleToggle(listener: (open: boolean) => void) { toggleListeners.add(listener); return () => { toggleListeners.delete(listener); }; }
export function setConsoleOpen(next: boolean) {
  if (open === next) return;
  open = next; emit();
  toggleListeners.forEach(listener => listener(next));
}
export const toggleConsole = () => setConsoleOpen(!open);

export function consolePrint(text: string, tone: ConsoleTone = 'info') {
  const added = text.split('\n').map(part => ({ id: ++serial, tone, text: part }));
  lines = [...lines, ...added].slice(-MAX_LINES); emit();
}
export function clearConsole() { lines = []; emit(); }

export function registerCommand(command: ConsoleCommand) {
  commands.set(command.name, command);
  return () => { if (commands.get(command.name) === command) commands.delete(command.name); };
}
export const getCommand = (name: string) => commands.get(name.toLowerCase());
export const listCommands = () => [...commands.values()].filter(command => !command.hidden).sort((a, b) => a.name.localeCompare(b.name));

/** Cheats last for the tab, like the debug health settings they unlock. */
export function getCheats(): boolean {
  if (cheats === undefined) {
    try { cheats = sessionStorage.getItem(CHEATS_KEY) === 'on'; } catch { cheats = false; }
  }
  return cheats;
}
export function setCheats(on: boolean) {
  if (getCheats() === on) return;
  cheats = on;
  try { sessionStorage.setItem(CHEATS_KEY, on ? 'on' : 'off'); } catch { /* Storage is optional. */ }
  cheatListeners.forEach(listener => listener(on));
}
export function onCheatsChange(listener: (on: boolean) => void) { cheatListeners.add(listener); return () => { cheatListeners.delete(listener); }; }

/** `a "b c"; d` → [['a', 'b c'], ['d']]. An unclosed quote runs to the end of the line. */
export function parseConsoleLine(line: string): string[][] {
  const result: string[][] = [];
  let args: string[] = [], word = '', quoted = false, started = false;
  const endWord = () => { if (started) args.push(word); word = ''; started = false; };
  const endCommand = () => { endWord(); if (args.length) result.push(args); args = []; };
  for (const char of line) {
    if (char === '"') { quoted = !quoted; started = true; }
    else if (!quoted && char === ';') endCommand();
    else if (!quoted && /\s/.test(char)) endWord();
    else { word += char; started = true; }
  }
  endCommand();
  return result;
}

export function getConsoleHistory(): readonly string[] {
  if (!history) {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
      history = Array.isArray(saved) ? saved.filter((entry): entry is string => typeof entry === 'string').slice(-MAX_HISTORY) : [];
    } catch { history = []; }
  }
  return history;
}
function remember(line: string) {
  const past = getConsoleHistory().filter(entry => entry !== line);
  history = [...past, line].slice(-MAX_HISTORY);
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch { /* The history still lasts for this visit. */ }
}

const context: ConsoleContext = { print: consolePrint, close: () => setConsoleOpen(false) };

/** Runs a typed line: echoes it, remembers it, then runs each command in turn. */
export async function executeConsole(line: string) {
  const text = line.trim();
  if (!text) return;
  consolePrint(`] ${text}`, 'input');
  remember(text);
  for (const [name, ...args] of parseConsoleLine(text)) {
    const command = getCommand(name);
    if (!command) { consolePrint(`Unknown command "${name}". Type help for the list.`, 'error'); continue; }
    if (command.cheat && !getCheats()) { consolePrint(`${command.name} is a cheat. Type cheats 1 first; no credits or XP are earned while cheats are on.`, 'warn'); continue; }
    try { await command.run(args, context); }
    catch (error) { consolePrint(`${command.name} failed: ${error instanceof Error ? error.message : String(error)}`, 'error'); }
  }
}

const commonPrefix = (words: readonly string[]) => words.reduce((prefix, word) => {
  let length = 0;
  while (length < prefix.length && length < word.length && prefix[length].toLowerCase() === word[length].toLowerCase()) length++;
  return prefix.slice(0, length);
});

/**
 * Tab: completes the word under the end of the input. One match is filled in
 * with a space after it; several extend the word as far as they agree and are
 * returned for the console to list.
 */
export function completeConsole(input: string): { value: string; options: string[] } {
  const cut = input.lastIndexOf(';') + 1, head = input.slice(0, cut), tail = input.slice(cut).replace(/^\s+/, '');
  const lead = input.slice(cut, input.length - tail.length);
  const fresh = tail === '' || /\s$/.test(tail), words = parseConsoleLine(tail)[0] ?? [];
  const partial = fresh ? '' : words[words.length - 1], before = fresh ? words : words.slice(0, -1);
  let candidates: readonly string[];
  if (!before.length) candidates = listCommands().map(command => command.name);
  else candidates = getCommand(before[0])?.complete?.(before.length - 1, before.slice(1)) ?? [];
  const options = candidates.filter(candidate => candidate.toLowerCase().startsWith(partial.toLowerCase()));
  if (!options.length) return { value: input, options: [] };
  const quote = (word: string) => /\s/.test(word) ? `"${word}"` : word;
  const stem = `${head}${lead}${before.map(quote).join(' ')}${before.length ? ' ' : ''}`;
  if (options.length === 1) return { value: `${stem}${quote(options[0])} `, options: [] };
  const shared = commonPrefix(options);
  return { value: `${stem}${shared.length > partial.length ? shared : partial}`, options: [...options] };
}

/** For tests. */
export function resetConsole() { lines = []; open = false; history = undefined; cheats = undefined; commands.clear(); emit(); }
