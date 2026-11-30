/**
 * The drop-down console: a command registry, a scrollback and an input
 * history, with no knowledge of what the commands do. `console-commands.ts`
 * registers the game's commands; `components/GameConsole.tsx` draws it.
 *
 * A line is split on `;` into commands and on spaces into arguments; double
 * quotes keep spaces. Commands marked `cheat` run only while `cheats` is on.
 * `a | b` hands what `a` prints to `b` as its input. `> path` and `>> path` send
 * what a command prints to a file instead, an unquoted `*` or `?` is matched
 * against file names, and a name that is no command may be a file to run: those
 * three are the business of whoever calls `setConsoleFiles` (`console-files.ts`).
 */
export type ConsoleTone = 'input' | 'info' | 'ok' | 'warn' | 'error';
export interface ConsoleLine { id: number; tone: ConsoleTone; text: string }
export interface ConsoleContext {
  print(text: string, tone?: ConsoleTone): void;
  /** Puts the console away, for commands that hand the screen to something else. */
  close(): void;
  /** What the command before a `|` printed. Undefined when nothing is piped in. */
  stdin?: string;
  /** What is printed goes to another command or a file, not the screen. */
  piped?: boolean;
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
  /** Candidates for argument `index` (0 is the first after the name); `partial` is what is typed of it so far. */
  complete?(index: number, args: string[], partial: string): readonly string[];
}
/** The file system behind redirection, running a file by name, and completing paths. */
export interface ConsoleFiles {
  /** `command > path`: throws with a message when the file cannot take it. */
  write(path: string, text: string, append: boolean, context: ConsoleContext): void;
  /** A name that is no command: true when it was a file and has been run. */
  run(name: string, args: string[], context: ConsoleContext): boolean | Promise<boolean>;
  complete(partial: string): readonly string[];
  /** The paths an unquoted `*` or `?` pattern picks out; none leaves the word as typed. */
  glob(pattern: string): readonly string[];
}
/** One command, the commands it pipes into, and the file the last of them writes to. */
export interface ConsoleInvocation { args: string[]; pipe?: string[][]; redirect?: { path: string; append: boolean } }

const MAX_LINES = 300, MAX_HISTORY = 50;
const HISTORY_KEY = 'blockplay-sg-console-history-v1', CHEATS_KEY = 'blockplay.console-cheats.v1';
const commands = new Map<string, ConsoleCommand>();
const listeners = new Set<() => void>(), toggleListeners = new Set<(open: boolean) => void>(), cheatListeners = new Set<(on: boolean) => void>();
let lines: readonly ConsoleLine[] = [], open = false, serial = 0, history: string[] | undefined, cheats: boolean | undefined, prompt = ']', files: ConsoleFiles | null = null, running = 0;
let snapshot = { open, lines, prompt, busy: false };
const emit = () => { snapshot = { open, lines, prompt, busy: running > 0 }; listeners.forEach(listener => listener()); };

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
/** What stands before the input: `]`, or the working directory and `]`. */
export function setConsolePrompt(next: string) { if (prompt !== next) { prompt = next; emit(); } }
export function setConsoleFiles(next: ConsoleFiles | null) { files = next; return () => { if (files === next) files = null; }; }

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

// An unquoted * or ? is kept apart from a quoted one until the words are matched against file names.
const STAR = '\uE000', MARK = '\uE001';
const plain = (word: string) => word.replaceAll(STAR, '*').replaceAll(MARK, '?');
function parse(line: string): ConsoleInvocation[] {
  const result: ConsoleInvocation[] = [];
  let stages: string[][] = [[]], word = '', quoted = false, started = false, redirect: { path: string; append: boolean } | undefined, target = false;
  const endWord = () => {
    if (started) { if (target && redirect) { redirect.path = plain(word); target = false; } else stages[stages.length - 1].push(word); }
    word = ''; started = false;
  };
  const endCommand = () => {
    endWord();
    const [args, ...pipe] = stages.filter(stage => stage.length);
    if (args) result.push({ args, ...(pipe.length ? { pipe } : {}), ...(redirect?.path ? { redirect } : {}) });
    stages = [[]]; redirect = undefined; target = false;
  };
  for (const char of line) {
    if (char === '"') { quoted = !quoted; started = true; }
    else if (!quoted && char === ';') endCommand();
    else if (!quoted && char === '|') { endWord(); stages.push([]); }
    else if (!quoted && char === '>') {
      endWord();
      // A second > straight after the first appends.
      if (target && redirect) redirect.append = true; else { redirect = { path: '', append: false }; target = true; }
    }
    else if (!quoted && /\s/.test(char)) endWord();
    else { word += quoted ? char : char === '*' ? STAR : char === '?' ? MARK : char; started = true; }
  }
  endCommand();
  return result;
}
/** As `parseConsoleLine`, keeping each command's `| next` and `> path` or `>> path`. */
export function parseConsoleInvocations(line: string): ConsoleInvocation[] {
  return parse(line).map(({ args, pipe, ...rest }) => ({ args: args.map(plain), ...(pipe ? { pipe: pipe.map(stage => stage.map(plain)) } : {}), ...rest }));
}
/** `a "b c"; d` → [['a', 'b c'], ['d']]. An unclosed quote runs to the end of the line. */
export const parseConsoleLine = (line: string): string[][] => parseConsoleInvocations(line).map(command => command.args);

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
const failure = (error: unknown) => error instanceof Error ? error.message : String(error);

/** Runs one command, already split into words, printing through `to`. A name that is no command may be a file. */
export async function runConsoleCommand([name, ...args]: string[], to: ConsoleContext = context) {
  const command = getCommand(name);
  if (!command) {
    try { if (await files?.run(name, args, to)) return; }
    catch (error) { to.print(failure(error), 'error'); return; }
    to.print(`Unknown command "${name}". Type help for the list.`, 'error'); return;
  }
  if (command.cheat && !getCheats()) { to.print(`${command.name} is a cheat. Type cheats 1 first; no credits or XP are earned while cheats are on.`, 'warn'); return; }
  try { await command.run(args, to); }
  catch (error) { to.print(`${command.name} failed: ${failure(error)}`, 'error'); }
}

/** The words with file patterns filled in. The command's own name is left alone. */
const expand = (words: string[]) => words.flatMap((word, index) => {
  if (!index || !word.includes(STAR) && !word.includes(MARK)) return [plain(word)];
  const found = files?.glob(plain(word)) ?? [];
  return found.length ? found : [plain(word)];
});

/** Runs a line without echoing or remembering it, as a script file does for each of its lines. */
export async function runConsoleLine(line: string, to: ConsoleContext = context) {
  for (const [index, { args, pipe = [], redirect }] of parse(line).entries()) {
    // A turn of the event loop between commands, so the next one sees what the last one changed
    // once the screen has caught up: `echo 500 > /game/player/health; cat /game/player/health`.
    if (index) await new Promise(resolve => setTimeout(resolve));
    const stages = [args, ...pipe];
    let said: string[] = [], stdin: string | undefined;
    for (const [at, stage] of stages.entries()) {
      // Only what a command says goes down the pipe or to the file; warnings and errors still reach the screen.
      const kept = at < stages.length - 1 || !!redirect, heard: string[] = [];
      await runConsoleCommand(expand(stage), kept
        ? { ...to, stdin, piped: true, print: (text, tone = 'info') => { if (tone === 'info' || tone === 'ok') heard.push(text); else to.print(text, tone); } }
        : { ...to, stdin });
      said = heard; stdin = heard.join('\n');
    }
    if (!redirect) continue;
    if (!files) { to.print('There is nowhere to write to.', 'error'); continue; }
    try { files.write(redirect.path, said.join('\n'), redirect.append, to); }
    catch (error) { to.print(failure(error), 'error'); }
  }
}

/** Runs a typed line: echoes it, remembers it, then runs each command in turn. */
export async function executeConsole(line: string) {
  const text = line.trim();
  if (!text) return;
  consolePrint(`${prompt} ${text}`, 'input');
  remember(text);
  // Busy while a typed line is still running, which a line of several commands is for a moment.
  running++; emit();
  try { await runConsoleLine(text); } finally { running--; emit(); }
}

const commonPrefix = (words: readonly string[]) => words.reduce((prefix, word) => {
  let length = 0;
  while (length < prefix.length && length < word.length && prefix[length].toLowerCase() === word[length].toLowerCase()) length++;
  return prefix.slice(0, length);
});

/**
 * Tab: completes the word under the end of the input. One match is filled in
 * with a space after it; several extend the word as far as they agree and are
 * returned for the console to list. A directory is left without the space, so
 * the next Tab goes on into it.
 */
export function completeConsole(input: string): { value: string; options: string[] } {
  const cut = Math.max(input.lastIndexOf(';'), input.lastIndexOf('|')) + 1, head = input.slice(0, cut), tail = input.slice(cut).replace(/^\s+/, '');
  const lead = input.slice(cut, input.length - tail.length);
  const fresh = tail === '' || /\s$/.test(tail), words = parseConsoleLine(tail)[0] ?? [];
  // After a > the word is a file to write to, whatever the command.
  const redirect = /^(.*>>?\s*)([^\s>"]*)$/.exec(tail);
  if (redirect) {
    const options = (files?.complete(redirect[2]) ?? []).filter(option => option.startsWith(redirect[2]));
    if (!options.length) return { value: input, options: [] };
    const stem = `${head}${lead}${redirect[1]}`;
    if (options.length === 1) return { value: `${stem}${options[0]}${options[0].endsWith('/') ? '' : ' '}`, options: [] };
    return { value: `${stem}${commonPrefix(options)}`, options: [...options] };
  }
  const partial = fresh ? '' : words[words.length - 1], before = fresh ? words : words.slice(0, -1);
  let candidates: readonly string[];
  if (!before.length) candidates = partial.includes('/') ? files?.complete(partial) ?? [] : listCommands().map(command => command.name);
  else candidates = getCommand(before[0])?.complete?.(before.length - 1, before.slice(1), partial) ?? [];
  const options = candidates.filter(candidate => candidate.toLowerCase().startsWith(partial.toLowerCase()));
  if (!options.length) return { value: input, options: [] };
  const quote = (word: string) => /\s/.test(word) ? `"${word}"` : word;
  const stem = `${head}${lead}${before.map(quote).join(' ')}${before.length ? ' ' : ''}`;
  if (options.length === 1) return { value: `${stem}${quote(options[0])}${options[0].endsWith('/') ? '' : ' '}`, options: [] };
  const shared = commonPrefix(options);
  return { value: `${stem}${shared.length > partial.length ? shared : partial}`, options: [...options] };
}

/** For tests. */
export function resetConsole() { lines = []; open = false; history = undefined; cheats = undefined; prompt = ']'; files = null; running = 0; commands.clear(); emit(); }
