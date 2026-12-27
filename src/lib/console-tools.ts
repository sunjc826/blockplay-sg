/**
 * The console's unix tools: the filters that sit on a pipe (`grep`, `head`,
 * `sort`, `wc`), the ones that search the file tree (`find`, `grep -r`, `du`),
 * and the system ones that treat a match as a machine (`ps`, `top`, `kill`,
 * `watch`, `df`). `console-files.ts` owns the tree and hands over what these
 * need of it.
 */
import type { ArenaActor } from '../game/arena-rules';
import { ladderClimbed } from '../game/weapon-ladder';
import type { FpsEngine, FpsHud } from '../game/fps-engine';
import type { ConsoleGame } from './console-commands';
import { FsError, globMatcher, resolveFile, resolveNode, writeFile, type FsDir, type FsNode } from './console-fs';
import { getCheats, getCommand, getConsoleHistory, runConsoleCommand, type ConsoleCommand, type ConsoleContext } from './game-console';
import { getWatch, startWatch, stopWatch } from './console-watch';

export interface Shell {
  root: FsDir;
  absolute(path: string): string;
  /** Runs `action`, naming `path` in any FsError that does not name one. */
  at<T>(path: string, action: () => T): T;
  /** Wraps a command body so an FsError prints as `name: path: reason`. */
  shell(name: string, body: (args: string[], context: ConsoleContext) => void | Promise<void>): ConsoleCommand['run'];
  completePath(partial: string, only?: 'dir'): string[];
  live(): { game: ConsoleGame; engine: FpsEngine; hud: FpsHud } | null;
  /** Removes a living hostile bot from a solo match, or throws an FsError saying why not. */
  eliminate(actor: ArenaActor): void;
  /** An opponent in an online match, whose state and health are not shown. */
  concealed(actor: ArenaActor): boolean;
  /** Runs something as root, for `sudo`. */
  asRoot(action: () => void | Promise<void>): Promise<void>;
}

const FORTUNES = [
  'A setting typed alone shows its value. So does cat on its file under /cfg.',
  'watch cat /game/player/position keeps your coordinates on screen while you walk.',
  'Lines in ~/autoexec.cfg run every time the game starts.',
  'tree /game is the whole running game on one screen.',
  'cat /game/actors/*/state | grep -c alive counts who is still standing.',
  'showfps fps, then watch cat /proc/fps: two frame counters are better than one.',
  'There is no rm -rf / here. Someone tried.',
  'The pause menu is for people who do not know about the ` key.',
  'ps numbers the match. kill takes a number. Cheats 1 takes your credits.',
  'A .cfg file in your home directory is a command of your own.',
];
const MAX_WALK = 2000;
const clock = (seconds: number) => {
  const whole = Math.floor(seconds), hours = Math.floor(whole / 3600), rest = `${String(Math.floor(whole / 60) % 60).padStart(hours ? 2 : 1, '0')}:${String(whole % 60).padStart(2, '0')}`;
  return hours ? `${hours}:${rest}` : rest;
};
const rows = (text: string) => text === '' ? [] : text.split('\n');
const quote = (word: string) => /[\s;|>]/.test(word) ? `"${word}"` : word;

/** `-rn`, `-n 5` and `-5` apart from the other words. Letters in `valued` take what follows them. */
function options(args: string[], valued = '') {
  const flags = new Set<string>(), values: Record<string, string> = {}, rest: string[] = [];
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (/^-\d+$/.test(arg)) values.n = arg.slice(1);
    else if (/^-[a-zA-Z]+$/.test(arg)) {
      for (const [at, letter] of [...arg.slice(1)].entries()) {
        if (valued.includes(letter)) { values[letter] = arg.slice(at + 2) || (args[++index] ?? ''); break; }
        flags.add(letter);
      }
    } else rest.push(arg);
  }
  return { flags, values, rest };
}

export function createConsoleTools({ root, absolute, at, shell, completePath, live, eliminate, concealed, asRoot }: Shell): ConsoleCommand[] {
  const paths: ConsoleCommand['complete'] = (_index, _args, partial) => completePath(partial);
  const read = (path: string) => { const target = absolute(path); return at(target, () => resolveFile(root, target).read()); };
  /** What a filter works on: the files named, or what was piped in. */
  const input = (name: string, files: string[], context: ConsoleContext): string | null => {
    if (files.length) return files.map(read).join('\n');
    if (context.stdin !== undefined) return context.stdin;
    context.print(`${name}: nothing to read. Name a file, or pipe something in: ls | ${name}`, 'warn');
    return null;
  };
  /** Every node at or under a path, parents first, with the path each is at. */
  const under = (start: string) => {
    const found: [string, FsNode][] = [];
    const visit = (path: string, node: FsNode, depth: number) => {
      if (found.length >= MAX_WALK) return;
      found.push([path, node]);
      if (node.kind === 'dir' && depth < 8) for (const [name, child] of Object.entries(node.entries())) visit(`${path === '/' ? '' : path}/${name}`, child, depth + 1);
    };
    const target = absolute(start);
    visit(target, at(target, () => resolveNode(root, target)), 0);
    return found;
  };
  const text = (node: FsNode) => { if (node.kind === 'dir') return ''; try { return node.read(); } catch { return ''; } };
  /** A filter that takes lines in and gives lines out. */
  const filter = (name: string, usage: string, summary: string, valued: string, change: (lines: string[], given: ReturnType<typeof options>) => string[]): ConsoleCommand => ({
    name, usage, summary, group: 'Text', complete: paths,
    run: shell(name, (args, context) => {
      const given = options(args, valued), source = input(name, given.rest, context);
      if (source !== null) context.print(change(rows(source), given).join('\n'));
    }),
  });
  const count = (given: ReturnType<typeof options>, fallback: number) => { const wanted = Number(given.values.n ?? fallback); return Number.isFinite(wanted) && wanted >= 0 ? Math.floor(wanted) : fallback; };

  // ── The match as a process table ─────────────────────────────────────────

  const actors = () => live()?.hud.arena?.actors ?? null;
  const table = (list: readonly [number, ArenaActor][], self: string | undefined) => [
    ' PID  STAT   HP  KILLS  DEATHS  SIDE          NAME',
    ...list.map(([pid, actor]) => `${String(pid).padStart(4)}  ${concealed(actor) ? '?   ' : actor.alive ? 'R   ' : 'Z   '}  ${(concealed(actor) ? '-' : String(Math.round(actor.health))).padStart(3)}  ${String(actor.kills).padStart(5)}  ${String(actor.deaths).padStart(6)}  ${actor.faction.padEnd(12)}  ${actor.name}${actor.id === self ? ' (you)' : ''}`),
  ].join('\n');
  const nobody = (name: string, context: ConsoleContext) => context.print(`${name}: no match is running, so there is nobody to list.`, 'warn');

  return [
    // ── Text ───────────────────────────────────────────────────────────────
    {
      name: 'grep', usage: '[-ivcnr] <pattern> [path…]', summary: 'Lines that match: grep -r hostile /game/actors, or after a |.', group: 'Text', complete: paths,
      run: shell('grep', (args, context) => {
        const { flags, rest: [pattern, ...files] } = options(args);
        if (pattern === undefined) { context.print('Usage: grep [-i] [-v] [-c] [-n] [-r] <pattern> [path…]', 'warn'); return; }
        let test: RegExp;
        try { test = new RegExp(pattern, flags.has('i') ? 'i' : ''); } catch { test = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags.has('i') ? 'i' : ''); }
        const sources: [string, string][] = [];
        if (flags.has('r')) for (const start of files.length ? files : ['.']) for (const [path, node] of under(start)) { if (node.kind === 'file') sources.push([path, text(node)]); }
        else if (files.length) for (const path of files) {
          try { sources.push([path, read(path)]); }
          catch (error) { if (error instanceof FsError) context.print(`grep: ${error.message}`, 'error'); else throw error; }
        }
        else { const piped = input('grep', [], context); if (piped === null) return; sources.push(['', piped]); }
        const labelled = flags.has('r') || files.length > 1, out: string[] = [];
        for (const [path, body] of sources) {
          const label = labelled ? `${path}:` : '';
          const hits = rows(body).map((line, index) => [index + 1, line] as const).filter(([, line]) => test.test(line) !== flags.has('v'));
          if (flags.has('c')) out.push(`${label}${hits.length}`);
          else out.push(...hits.map(([number, line]) => `${label}${flags.has('n') ? `${number}:` : ''}${line}`));
        }
        if (out.length) context.print(out.join('\n'));
      }),
    },
    filter('head', '[-n lines] [file…]', 'The first lines, ten unless told.', 'n', (lines, given) => lines.slice(0, count(given, 10))),
    {
      name: 'tail', usage: '[-n lines] [-f] [file…]', summary: 'The last lines; -f keeps a file on screen: tail -f /var/log/killfeed.', group: 'Text', complete: paths,
      run: shell('tail', (args, context) => {
        const given = options(args, 'n'), last = count(given, 10);
        if (given.flags.has('f')) {
          if (given.rest.length !== 1) { context.print('tail -f follows one file: tail -f /var/log/killfeed', 'warn'); return; }
          const target = absolute(given.rest[0]);
          at(target, () => resolveFile(root, target));
          startWatch(`tail -n ${last} ${quote(target)}`);
          context.print(`Following ${target} on screen. unwatch stops it.`, 'ok');
          return;
        }
        const source = input('tail', given.rest, context);
        if (source !== null) context.print(last ? rows(source).slice(-last).join('\n') : '');
      }),
    },
    {
      name: 'wc', usage: '[-l|-w|-c] [file…]', summary: 'Count lines, words and characters: ls /game/actors | wc -l.', group: 'Text', complete: paths,
      run: shell('wc', (args, context) => {
        const { flags, rest } = options(args), source = input('wc', rest, context);
        if (source === null) return;
        const counts = { l: rows(source).length, w: source.split(/\s+/).filter(Boolean).length, c: source.length };
        const wanted = (['l', 'w', 'c'] as const).filter(letter => flags.has(letter));
        context.print((wanted.length ? wanted : ['l', 'w', 'c'] as const).map(letter => counts[letter]).join(' '));
      }),
    },
    filter('sort', '[-r] [-n] [-u] [file…]', 'Put lines in order; -n by number, -r backwards, -u without repeats.', '', (lines, { flags }) => {
      const number = (line: string) => { const value = parseFloat(line); return Number.isFinite(value) ? value : 0; };
      const sorted = [...lines].sort(flags.has('n') ? (a, b) => number(a) - number(b) || a.localeCompare(b) : (a, b) => a.localeCompare(b));
      if (flags.has('r')) sorted.reverse();
      return flags.has('u') ? sorted.filter((line, index) => line !== sorted[index - 1]) : sorted;
    }),
    filter('uniq', '[-c] [file…]', 'Drop repeated neighbouring lines; -c counts them.', '', (lines, { flags }) => {
      const runs: [string, number][] = [];
      for (const line of lines) { const last = runs[runs.length - 1]; if (last?.[0] === line) last[1]++; else runs.push([line, 1]); }
      return runs.map(([line, times]) => flags.has('c') ? `${String(times).padStart(4)} ${line}` : line);
    }),
    {
      name: 'tee', usage: '[-a] <file>', summary: 'Write what is piped in to a file and pass it on.', group: 'Text', complete: paths,
      run: shell('tee', (args, context) => {
        const { flags, rest: [path] } = options(args);
        if (!path || context.stdin === undefined) { context.print('Usage: <command> | tee [-a] <file>', 'warn'); return; }
        const target = absolute(path);
        at(target, () => writeFile(root, target, context.stdin!, flags.has('a'), context));
        context.print(context.stdin);
      }),
    },
    {
      name: 'xargs', usage: '<command…>', summary: 'Run a command on the words piped in: ls | grep tmp | xargs rm.', group: 'Text',
      async run(args, context) {
        if (context.stdin === undefined) { context.print('Usage: <command> | xargs <command…>', 'warn'); return; }
        const words = context.stdin.split(/\s+/).filter(Boolean);
        if (words.length) await runConsoleCommand([...(args.length ? args : ['echo']), ...words], { ...context, stdin: undefined });
      },
    },
    {
      name: 'find', usage: '[path…] [-name pattern] [-type f|d]', summary: 'Every path under a directory: find /cfg -name "r_*".', group: 'Text', complete: (_index, _args, partial) => completePath(partial, 'dir'),
      run: shell('find', (args, context) => {
        const starts: string[] = []; let name: ((name: string) => boolean) | undefined, type = '';
        for (let index = 0; index < args.length; index++) {
          if (args[index] === '-name') name = globMatcher(args[++index] ?? '*');
          else if (args[index] === '-type') type = args[++index] ?? '';
          else if (args[index].startsWith('-')) { context.print(`find: ${args[index]} is not something this find knows. It has -name and -type.`, 'warn'); return; }
          else starts.push(args[index]);
        }
        if (type && type !== 'f' && type !== 'd') { context.print('find: -type takes f or d.', 'warn'); return; }
        const out = (starts.length ? starts : ['.']).flatMap(under)
          .filter(([path, node]) => (!type || (type === 'd') === (node.kind === 'dir')) && (!name || name(path.slice(path.lastIndexOf('/') + 1))))
          .map(([path]) => path);
        if (out.length) context.print(out.join('\n'));
      }),
    },

    // ── System ─────────────────────────────────────────────────────────────
    {
      name: 'watch', usage: '[-n seconds] <command…>', summary: 'Run a command every second and pin what it says to the screen.', group: 'System',
      run(args, context) {
        const { values, rest } = options(args, 'n');
        if (!rest.length) {
          const current = getWatch();
          context.print(current ? `Watching "${current.line}" every ${current.seconds} s. unwatch stops it.` : 'Usage: watch [-n seconds] <command…>   e.g. watch cat /game/player/position', current ? 'info' : 'warn');
          return;
        }
        // One quoted word is a whole line, pipes and all: watch "ls /game/actors | wc -l".
        const line = rest.length === 1 ? rest[0] : rest.map(quote).join(' ');
        const every = startWatch(line, values.n === undefined ? 1 : Number(values.n));
        context.print(`Watching "${line}" every ${every} s. It stays up when the console is put away; unwatch stops it.`, 'ok');
      },
    },
    { name: 'unwatch', summary: 'Take the watch panel down.', group: 'System', run: (_, context) => context.print(stopWatch() ? 'Stopped watching.' : 'Nothing is being watched.', 'ok') },
    {
      name: 'ps', summary: 'Everyone in the match, numbered. R is up, Z is down.', group: 'System',
      run(_, context) {
        const list = actors(); if (!list) { nobody('ps', context); return; }
        context.print(table(list.map((actor, index) => [index + 1, actor]), live()?.hud.arenaSelf?.id));
      },
    },
    {
      name: 'top', summary: 'The match by kills: the scoreboard, as a process table.', group: 'System',
      run(_, context) {
        const current = live(), list = actors(); if (!current || !list) { nobody('top', context); return; }
        const ranked = list.map((actor, index) => [index + 1, actor] as [number, ArenaActor]).sort(([, a], [, b]) => ladderClimbed(b.ladder) - ladderClimbed(a.ladder) || b.kills - a.kills || a.deaths - b.deaths);
        context.print(`up ${clock(current.hud.elapsed)} · ${list.length} in the match${list.some(concealed) ? '' : `, ${list.filter(actor => actor.alive).length} standing`}\n${table(ranked.slice(0, 12), current.hud.arenaSelf?.id)}`);
      },
    },
    {
      name: 'kill', usage: '<pid>…', summary: 'Remove a hostile bot by its number in ps. A cheat, like rm on its file.', group: 'System',
      run(args, context) {
        const list = actors(), pids = args.filter(arg => !arg.startsWith('-'));
        if (!pids.length) { context.print('Usage: kill <pid>   (ps lists them)', 'warn'); return; }
        if (!list) { nobody('kill', context); return; }
        for (const pid of pids) {
          const actor = /^\d+$/.test(pid) ? list[Number(pid) - 1] : undefined;
          if (!actor) { context.print(`kill: (${pid}) - No such process`, 'error'); continue; }
          try { eliminate(actor); context.print(`Killed ${actor.name}.`, 'ok'); }
          catch (error) { if (error instanceof FsError) context.print(`kill: (${pid}) - ${error.message}`, 'error'); else throw error; }
        }
      },
    },
    {
      name: 'df', summary: 'How full your home directory is.', group: 'System',
      run(_, context) {
        const size = (bytes: number) => `${(bytes / 1024).toFixed(1)}K`;
        context.print(['Filesystem      Size    Used   Avail  Use%  Mounted on', ...Object.entries(root.entries()).map(([name, node]) => {
          const usage = node.kind === 'dir' ? node.usage?.() : undefined;
          return usage
            ? `${'localStorage'.padEnd(12)}  ${size(usage.limit).padStart(6)}  ${size(usage.used).padStart(6)}  ${size(usage.limit - usage.used).padStart(6)}  ${`${Math.round(usage.used / usage.limit * 100)}%`.padStart(4)}  /${name}`
            : `${'gamefs'.padEnd(12)}  ${'-'.padStart(6)}  ${'-'.padStart(6)}  ${'-'.padStart(6)}  ${'-'.padStart(4)}  /${name}`;
        })].join('\n'));
      },
    },
    {
      name: 'du', usage: '[path]', summary: 'The size of what a directory holds, in characters.', group: 'System', complete: paths,
      run: shell('du', ([path = '.'], context) => {
        const target = absolute(path), node = at(target, () => resolveNode(root, target));
        const weigh = (start: string) => under(start).reduce((sum, [, child]) => sum + text(child).length, 0);
        const lines = node.kind === 'dir' ? Object.keys(node.entries()).map(name => { const child = `${target === '/' ? '' : target}/${name}`; return `${String(weigh(child)).padStart(7)}  ${child}`; }) : [];
        context.print([...lines, `${String(weigh(target)).padStart(7)}  ${target}`].join('\n'));
      }),
    },
    {
      name: 'uptime', summary: 'How long the game has been open, and the round running.', group: 'System',
      run(_, context) { const current = live(); context.print(`up ${clock(performance.now() / 1000)} on this page${current ? `, ${clock(current.hud.elapsed)} into this ${current.game.mode === 'world' ? 'deployment' : 'round'}` : ''}`); },
    },
    { name: 'free', summary: 'Memory in use, where the browser says.', group: 'System', run: (_, context) => context.print(read('/proc/meminfo')) },
    { name: 'date', summary: 'The date and time.', group: 'System', run: (_, context) => context.print(new Date().toString()) },
    { name: 'whoami', summary: 'Who is at the keyboard.', group: 'System', run: (_, context) => context.print(getCheats() ? 'root' : 'recruit') },
    {
      name: 'uname', usage: '[-a]', summary: 'What this is running on.', group: 'System',
      run: (args, context) => context.print(args.includes('-a') && typeof navigator !== 'undefined' ? `BlockplaySG web ${navigator.userAgent}` : 'BlockplaySG'),
    },
    {
      name: 'history', summary: 'The lines typed lately; ↑ recalls them.', group: 'System',
      run: (_, context) => context.print(getConsoleHistory().map((line, index) => `${String(index + 1).padStart(4)}  ${line}`).join('\n')),
    },
    {
      name: 'which', usage: '<name>', summary: 'Where a command lives.', group: 'System',
      run([name], context) {
        if (!name) { context.print('Usage: which <name>', 'warn'); return; }
        const command = getCommand(name);
        if (command && !command.hidden) context.print(`/bin/${command.name}`); else context.print(`which: no ${name} in (/bin)`, 'error');
      },
    },
    { name: 'man', usage: '<command>', summary: 'The manual page for a command; the same as help.', group: 'System', run: (args, context) => runConsoleCommand(['help', ...args], context) },

    // ── Unlisted ───────────────────────────────────────────────────────────
    {
      name: 'sudo', summary: '', group: 'System', hidden: true,
      async run(args, context) {
        if (!getCheats()) { context.print('recruit is not in the sudoers file. This incident will be reported to Encik.\n(cheats 1 is the nearest thing to root here.)', 'warn'); return; }
        if (args.length) await asRoot(() => runConsoleCommand(args, context));
      },
    },
    ...['vim', 'vi', 'nano', 'emacs'].map((name): ConsoleCommand => ({
      name, summary: '', group: 'System', hidden: true,
      run: (_, context) => context.print(`${name}: there is no editor here, which at least means you can get out of it.\nWrite a file a line at a time: echo "weather squall" >> storm.cfg`, 'warn'),
    })),
    { name: 'fortune', summary: '', group: 'System', hidden: true, run: (_, context) => context.print(FORTUNES[Math.floor(Math.random() * FORTUNES.length)]) },
    {
      name: 'cowsay', summary: '', group: 'System', hidden: true,
      run(args, context) {
        const lines = rows(args.join(' ') || context.stdin || 'moo'), width = Math.max(...lines.map(line => line.length));
        context.print([` ${'_'.repeat(width + 2)}`, ...lines.map(line => `${lines.length > 1 ? '|' : '<'} ${line.padEnd(width)} ${lines.length > 1 ? '|' : '>'}`), ` ${'-'.repeat(width + 2)}`,
          '        \\   ^__^', '         \\  (oo)\\_______', '            (__)\\       )\\/\\', '                ||----w |', '                ||     ||'].join('\n'));
      },
    },
  ];
}
