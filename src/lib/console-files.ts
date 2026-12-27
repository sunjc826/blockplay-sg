/**
 * The console's file system: the game laid out as files, and the shell
 * commands that walk it. Reading a file reads the game and writing one changes
 * it, by the same routes the named commands take:
 *
 *   /bin      every command; `cat` explains one, its path runs it
 *   /cfg      saved settings by group: `echo 70 > /cfg/video/r_scale`
 *   /dev      null, random, console
 *   /game     the game on screen: mode, player, actors, events. Empty at the menus
 *   /home     your own files, kept on this device; a `.cfg` is a script, and `autoexec.cfg` runs at start-up
 *   /maps     the districts; a district's path loads it in the mode you are in
 *   /modes    the ways to play, each holding where: `/modes/tdm/bishan/shelter-court` starts that match
 *   /proc     the frame counter, the renderer and memory
 *   /var/log  the kill feed of the match on screen
 *
 * The text and system tools that work on these (`grep`, `find`, `watch`, `ps`)
 * are in `console-tools.ts`.
 *
 * Anything that changes a running game (health, position, removing a bot,
 * calling an event) needs `cheats 1`, exactly as the commands do.
 *
 * An actor is a directory of one-value files, as in sysfs, with `stat` as the
 * whole of it in one read. Online, the files that would say where an opponent
 * is or how hurt are closed (`----`, Permission denied). `sudo`, which needs
 * cheats on, reads them anyway and may remove a bot on your own side or you; it never
 * changes an online match.
 */
import type { FpsEngine, FpsHud } from '../game/fps-engine';
import { locations } from '../data/locations';
import { AMBIENT_KINDS } from '../game/ambient-sky';
import type { ArenaActor } from '../game/arena-rules';
import { compassBearing } from '../game/compass';
import { DEBUG_EVENTS } from '../game/fps-debug';
import { perfSnapshot } from '../game/perf-overlay';
import type { ConsoleGame } from './console-commands';
import { districtName, isMatchMode, MODE_NAMES, modeRules, PLAY_MODES, zoneDistricts, zonesOf } from './console-modes';
import { createConsoleTools } from './console-tools';
import { baseName, decorate, dir, file, fixedDir, FsError, globPaths, HOME, lookup, modeOf, normalizePath, parentPath, resolveDir, resolveFile, resolveNode, storedDir, tildePath, writeFile, type FsDir, type FsFile, type FsNode } from './console-fs';
import { getCheats, listCommands, runConsoleCommand, runConsoleLine, setConsolePrompt, type ConsoleCommand, type ConsoleContext, type ConsoleFiles } from './game-console';

export interface FilesHost {
  game(): ConsoleGame | null;
  /** The settings shown under /cfg; writing one runs the command of the same name. */
  variables(): readonly { name: string; group: string; get(): string }[];
}

const HOME_KEY = 'blockplay-sg-console-home-v1', HOME_LIMIT = 64 * 1024, MAX_SCRIPT_DEPTH = 8;
const HOME_SEED = () => ({
  'autoexec.cfg': '# Runs each time the game starts. One command a line; # starts a comment.\n# r_preset low\n# s_music 40\n',
  'readme.txt': [
    'The game is laid out as files. Look around with ls, cd, cat and tree.',
    '',
    '  cat /game/player/health          read some state',
    '  echo 70 > /cfg/video/r_scale     change a setting',
    '  /modes/tdm/bishan/shelter-court  run a file: this one starts that match',
    '  ls /modes                        the ways to play, and where',
    '  tree /game                       everything about the game on screen',
    '',
    'With cheats 1, in a solo game:',
    '  echo 500 > /game/player/health',
    '  echo 0 > /game/player/health     ownself kill ownself',
    '  echo -300 > /game/player/health  the same, with 300 of overkill',
    '  echo 12 -40 > /game/player/position',
    '  rm /game/actors/<name>           removes a hostile bot (sudo rm: one on your side, or you)',
    '  touch /game/events/artillery     calls it in',
    '  kill 3                           the same as rm, by the number ps gives',
    '',
    'Commands join up with | and file names take * and ?:',
    '  cat /game/actors/*/state | grep -c alive',
    '  cat /game/actors/*/stat          each actor in one read',
    '  grep -r mercenaries /game/actors',
    '  find /cfg -name "r_*"',
    '  watch cat /game/player/position  pins it to the screen; unwatch takes it down',
    '  fortune | cowsay',
    '',
    'This directory is yours. Save commands to a .cfg file and run it by name:',
    '  echo "weather squall; time night" > storm.cfg',
    '  storm.cfg',
  ].join('\n'),
});

const fixed = (value: number, digits = 1) => value.toFixed(digits);
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'actor';
/** Reads numbers out of what was written: `12 -40`, `12,-40`. */
const numbers = (text: string) => text.trim().split(/[\s,]+/).filter(Boolean).map(Number);

export function createConsoleFiles(host: FilesHost) {
  let cwd = HOME, scriptDepth = 0, rootDepth = 0;
  /** Runs something as root: what `sudo` does. Closed files open, and a bot on your side, or you, can be removed. */
  const asRoot = async (action: () => void | Promise<void>) => { rootDepth++; try { await action(); } finally { rootDepth--; } };
  const absolute = (path: string) => normalizePath(path, cwd);
  const command = (args: string[]) => (context: ConsoleContext, rest: string[] = []) => runConsoleCommand([...args, ...rest], context);
  /** A file that runs a command when its path is typed, or when it is touched. */
  const runs = (about: string, args: string[]): FsFile => file(() => about, { exec: (rest, context) => command(args)(context, rest) });

  async function runScript(text: string, context: ConsoleContext) {
    if (scriptDepth >= MAX_SCRIPT_DEPTH) throw new Error('Scripts are running each other in a circle.');
    scriptDepth++;
    try { for (const line of text.split('\n')) if (line.trim() && !/^\s*(#|\/\/)/.test(line)) await runConsoleLine(line, context); }
    finally { scriptDepth--; }
  }

  // ── /game ────────────────────────────────────────────────────────────────

  const live = (): { game: ConsoleGame; engine: FpsEngine; hud: FpsHud } | null => {
    const game = host.game(), engine = game?.engine(), hud = game?.hud();
    return game && engine && hud && hud.phase !== 'loading' && hud.phase !== 'error' ? { game, engine, hud } : null;
  };
  /** Changing a running game is a cheat, and never done to an online match. */
  const cheating = () => {
    const current = live();
    if (!current) throw new FsError('ENOENT');
    if (!current.hud.debugAvailable) throw new FsError('EPERM', '', 'not in an online match');
    if (!getCheats()) throw new FsError('EPERM', '', 'needs cheats 1');
    return current;
  };
  const moveTo = (x: number, z: number) => {
    const { engine } = cheating();
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw new FsError('EINVAL', '', 'takes metres, such as 12 -40');
    if (!engine.debugTeleport(x, z)) throw new FsError('EINVAL', '', 'nowhere to stand there, or you are not on foot');
  };
  const playerDir = (hud: FpsHud) => fixedDir({
    health: file(() => String(Math.round(hud.health)), {
      write(text) {
        const { engine } = cheating(), [value] = numbers(text);
        if (!Number.isFinite(value)) throw new FsError('EINVAL', '', `takes up to ${hud.maxHealth}; 0 takes you out, less is overkill`);
        if (hud.health <= 0 || hud.arenaSelf?.alive === false) throw new FsError('EBUSY', '', 'not while down');
        if (value <= 0 && hud.phase !== 'playing' && hud.phase !== 'paused') throw new FsError('EBUSY', '', 'the game is not under way');
        if (!engine.debugSetHealth(value)) throw new FsError('EPERM', '', value <= 0 ? 'this mode keeps you standing' : 'not now');
      },
    }),
    max_health: file(() => String(hud.maxHealth)),
    armor: file(() => String(Math.round(hud.armor))),
    magazine: file(() => String(hud.magazine)),
    reserve: file(() => String(hud.reserve)),
    position: file(() => `${fixed(hud.x, 2)} ${fixed(hud.z, 2)}`, { write: text => { const [x, z] = numbers(text); moveTo(x, z); } }),
    x: file(() => fixed(hud.x, 2), { write: text => moveTo(numbers(text)[0], hud.z) }),
    z: file(() => fixed(hud.z, 2), { write: text => moveTo(hud.x, numbers(text)[0]) }),
    yaw: file(() => fixed(hud.yaw, 3)),
    pitch: file(() => fixed(hud.pitch, 3)),
    bearing: file(() => String(compassBearing(hud.yaw))),
    sector: file(() => hud.sector),
    vehicle: file(() => hud.vehicle),
  });
  const sameSide = (actor: ArenaActor, self: ArenaActor | null | undefined) => !!self && !self.freeForAll && actor.faction === self.faction && actor.team === self.team;
  /** Online, an opponent's files say no more than the scoreboard does: not where they are or how hurt. */
  const closed = (actor: ArenaActor) => {
    const hud = live()?.hud, self = hud?.arenaSelf;
    return !!hud && !hud.debugAvailable && actor.id !== self?.id && !sameSide(actor, self);
  };
  /** Closed, and not being read as root. */
  const concealed = (actor: ArenaActor) => !rootDepth && closed(actor);
  /** One value a file, and `stat` for all of them at one moment. */
  const actorDir = (actor: ArenaActor, self: boolean): FsDir => {
    const open: [string, () => string][] = [['name', () => actor.name], ['kind', () => actor.bot ? 'bot' : 'player'], ['faction', () => actor.faction], ['role', () => actor.role]];
    const guarded: [string, () => string][] = [
      ['state', () => actor.alive ? 'alive' : `down, back in ${Math.ceil(actor.respawnIn)} s`], ['health', () => String(Math.round(actor.health))],
      ['armor', () => String(Math.round(actor.armor))], ['position', () => `${fixed(actor.x)} ${fixed(actor.z)}`],
    ];
    const score: [string, () => string][] = [['kills', () => String(actor.kills)], ['deaths', () => String(actor.deaths)]];
    const stat = () => [...open, ...(concealed(actor) ? [] : guarded), ...score].map(([name, read]) => `${name.padEnd(8)} ${read()}${name === 'name' && self ? ' (you)' : ''}`).join('\n');
    return { ...fixedDir(Object.fromEntries<FsNode>([
      ...[...open, ...score].map(([name, read]): [string, FsNode] => [name, file(read)]),
      ...guarded.map(([name, read]): [string, FsNode] => [name, file(() => { if (concealed(actor)) throw new FsError('EACCES', '', 'an opponent, in an online match'); return read(); }, { locked: () => closed(actor) })]),
      ['stat', file(stat)],
    ])), single: true };
  };
  /** Takes a living hostile bot out of a solo match, as the player's kill. */
  const eliminate = (actor: ArenaActor) => {
    const { engine, hud: { arenaSelf: self } } = cheating();
    const own = actor.id === self?.id;
    if (!actor.bot && !own) throw new FsError('EPERM', '', 'a player, not a bot');
    if (!actor.alive) throw new FsError('EBUSY', '', 'already down');
    if ((own || sameSide(actor, self)) && !rootDepth) throw new FsError('EPERM', '', `${own ? 'that is you' : 'on your side'}; sudo insists`);
    if (!engine.debugEliminate(actor.id)) throw new FsError('EPERM', '', 'this mode keeps its actors');
  };
  const actorsDir = (hud: FpsHud) => {
    const named = new Map<string, ArenaActor>();
    for (const actor of hud.arena?.actors ?? []) {
      let name = slug(actor.name);
      for (let n = 2; named.has(name); n++) name = `${slug(actor.name)}-${n}`;
      named.set(name, actor);
    }
    const self = hud.arenaSelf;
    return dir(() => Object.fromEntries([...named].map(([name, actor]) => [name, actorDir(actor, actor.id === self?.id)])), {
      remove(name) { eliminate(named.get(name)!); },
    });
  };
  const gameDir = dir(() => {
    const current = live();
    if (!current) return {};
    const { game, hud } = current;
    const entries: Record<string, FsNode> = {
      mode: file(() => game.mode),
      phase: file(() => hud.phase),
      online: file(() => hud.debugAvailable ? '0' : '1'),
      elapsed: file(() => fixed(hud.elapsed)),
      district: file(() => hud.expeditionZone ?? game.district?.() ?? '', { write: (text, context) => { void command(['map', text.trim()])(context); } }),
      player: playerDir(hud),
      sky: fixedDir(Object.fromEntries(AMBIENT_KINDS.map(kind => [kind, runs(`Stages ${kind} in the distant sky. Scenery only.`, ['sky', kind])]))),
    };
    if (hud.arena) entries.actors = actorsDir(hud);
    if (hud.combatEventsAvailable) entries.events = fixedDir(Object.fromEntries(DEBUG_EVENTS.map(([kind, label, note]) => [kind, runs(`${label}: ${note}`, ['event', kind])])));
    if (hud.levolutionEvents.length) entries.levolution = fixedDir(Object.fromEntries(hud.levolutionEvents.map(event => [event.id, runs(event.name, ['levolution', event.id])])));
    return entries;
  });

  // ── The rest of the tree ─────────────────────────────────────────────────

  const binDir = dir(() => Object.fromEntries(listCommands().map(entry => [entry.name,
    runs(`${entry.name}${entry.usage ? ` ${entry.usage}` : ''}\n  ${entry.summary}${entry.cheat ? '\n  Needs cheats 1.' : ''}`, [entry.name])])));
  const cfgDir = dir(() => {
    const groups: Record<string, Record<string, FsNode>> = {};
    for (const variable of host.variables()) {
      (groups[variable.group.toLowerCase()] ??= {})[variable.name] = file(variable.get, {
        write(text, context) {
          const value = text.trim();
          if (!value || /\s/.test(value)) throw new FsError('EINVAL', '', 'takes one value');
          void command([variable.name, value])(context);
        },
      });
    }
    return Object.fromEntries(Object.entries(groups).map(([group, members]) => [group, fixedDir(members)]));
  });
  const mapsDir = fixedDir(Object.fromEntries(locations.map(place => [place.id,
    runs(`${place.name} · ${place.subtitle}\n${place.district}${place.tags.length ? ` · ${place.tags.join(', ')}` : ''}\n${place.description}`, ['map', place.id])])));
  // A district is a directory under a match mode even with one zone in it, so a second zone moves nothing.
  const modesDir = fixedDir(Object.fromEntries(PLAY_MODES.map(mode => [mode, fixedDir(isMatchMode(mode)
    ? { rules: file(() => modeRules(mode)), ...Object.fromEntries(zoneDistricts(mode).map(id => [id, fixedDir(Object.fromEntries(zonesOf(mode, id).map(zone => [zone.slug,
      runs(`${districtName(id)} · ${zone.name}\n${MODE_NAMES[mode]}`, ['play', mode, `${id}/${zone.slug}`])])))])) }
    : Object.fromEntries(locations.map(place => [place.id, runs(`${place.name} · ${MODE_NAMES[mode]}\n${place.description}`, ['play', mode, place.id])])))])));
  const devDir = fixedDir({
    null: file(() => '', { write() { /* Gone. */ } }),
    random: file(() => String(Math.floor(Math.random() * 256))),
    console: file(() => '', { write: (text, context) => context.print(text) }),
  });
  const idle = 'idle (needs showfps fps and a game being drawn)';
  const procDir = fixedDir({
    fps: file(() => { const perf = perfSnapshot(); return perf ? `${fixed(perf.fps)} (1% low ${fixed(perf.lowFps)})` : idle; }),
    frametime: file(() => { const perf = perfSnapshot(); return perf ? `${fixed(perf.frameMs, 2)} ms a frame, ${fixed(perf.workMs, 2)} ms of it on the main thread, worst ${fixed(perf.worstMs, 2)} ms` : idle; }),
    renderer: file(() => { const counts = perfSnapshot()?.renderer; return counts ? Object.entries(counts).map(([name, value]) => `${name.padEnd(11)} ${value}`).join('\n') : idle; }),
    meminfo: file(() => {
      const memory = (performance as Performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
      return memory ? `heap used  ${fixed(memory.usedJSHeapSize / 1048576)} MB\nheap limit ${fixed(memory.jsHeapSizeLimit / 1048576)} MB` : 'This browser does not report its memory.';
    }),
    uptime: file(() => fixed(performance.now() / 1000)),
  });
  // The match keeps only its last few feed lines, so they are gathered here whenever the log is read.
  let feedOf: object | null = null, feedSeen = new Set<string>(), feedLog: string[] = [];
  const killfeed = file(() => {
    const current = live(), arena = current?.hud.arena;
    if (current?.game !== feedOf) { feedOf = current?.game ?? null; feedSeen = new Set(); feedLog = []; }
    for (const entry of arena?.feed ?? []) if (!feedSeen.has(entry.id)) { feedSeen.add(entry.id); feedLog.push(`[${fixed(arena!.elapsed).padStart(6)}] ${entry.text}`); }
    feedLog = feedLog.slice(-200);
    return feedLog.join('\n');
  });
  const varDir = fixedDir({ log: fixedDir({ killfeed }) });
  const homeDir = storedDir(HOME_KEY, HOME_LIMIT, HOME_SEED, name => name.endsWith('.cfg'), (text, _, context) => runScript(text, context));
  const root = fixedDir({ bin: binDir, cfg: cfgDir, dev: devDir, game: gameDir, home: homeDir, maps: mapsDir, modes: modesDir, proc: procDir, var: varDir });

  // ── Shell commands ───────────────────────────────────────────────────────

  /** An FsError names its path; anything else is passed on as it is. */
  const at = <T,>(path: string, action: () => T): T => {
    try { return action(); }
    catch (error) { throw error instanceof FsError && !error.path ? new FsError(error.code, path, error.detail) : error; }
  };
  /** Runs a command body, printing a refusal the way a shell does: `cat: /x: No such file or directory`. */
  const shell = (name: string, body: (args: string[], context: ConsoleContext) => void | Promise<void>): ConsoleCommand['run'] => async (args, context) => {
    try { await body(args, context); }
    catch (error) { if (error instanceof FsError) context.print(`${name}: ${error.message}`, 'error'); else throw error; }
  };
  /** Does each path in turn; one that is refused says so and the rest still go ahead, as with `rm *`. */
  const each = (name: string, targets: string[], context: ConsoleContext, action: (path: string) => void) => {
    for (const path of targets.map(absolute)) {
      try { at(path, () => action(path)); }
      catch (error) { if (error instanceof FsError) context.print(`${name}: ${error.message}`, 'error'); else throw error; }
    }
  };
  const flags = (args: string[]) => ({ options: args.filter(arg => /^-[a-zA-Z]+$/.test(arg)).join(''), paths: args.filter(arg => !/^-[a-zA-Z]+$/.test(arg)) });
  const preview = (node: FsNode) => {
    if (node.kind === 'dir') return '';
    let text = ''; try { text = node.read(); } catch { /* Shown without a value. */ }
    const [first, ...rest] = text.split('\n');
    return rest.length || first.length > 48 ? `${first.slice(0, 48)}…` : first;
  };
  const completePath = (partial: string, only?: 'dir') => {
    const cut = partial.lastIndexOf('/') + 1, head = partial.slice(0, cut);
    try {
      const parent = lookup(root, absolute(head || '.'));
      if (parent?.kind !== 'dir') return [];
      return Object.entries(parent.entries()).filter(([, node]) => !only || node.kind === only).map(([name, node]) => `${head}${name}${node.kind === 'dir' ? '/' : ''}`);
    } catch { return []; }
  };
  const paths: ConsoleCommand['complete'] = (_index, _args, partial) => completePath(partial);
  const remove = (path: string, recursive: boolean, context: ConsoleContext) => at(path, () => {
    if (path === '/') throw new FsError('EPERM', path, 'it is a game, not a hard drive');
    const node = resolveNode(root, path), parent = resolveDir(root, parentPath(path));
    if (node.kind === 'dir' && !recursive && !node.single) throw new FsError('EISDIR', path, 'rm -r removes directories');
    if (!parent.remove) throw new FsError('EACCES', path);
    parent.remove(baseName(path), context);
  });
  const copy = (from: string, to: string, context: ConsoleContext) => {
    const text = at(from, () => resolveFile(root, from).read());
    const target = lookup(root, to)?.kind === 'dir' ? `${to === '/' ? '' : to}/${baseName(from)}` : to;
    at(target, () => writeFile(root, target, text, false, context));
  };
  const walk = (node: FsDir, prefix: string, depth: number, out: string[]) => {
    const entries = Object.entries(node.entries());
    entries.forEach(([name, child], index) => {
      if (out.length >= 200) return;
      const last = index === entries.length - 1, value = preview(child);
      out.push(`${prefix}${last ? '└── ' : '├── '}${decorate(name, child)}${child.kind === 'file' && value && !value.endsWith('…') ? ` = ${value}` : ''}`);
      if (child.kind === 'dir' && depth < 5) walk(child, `${prefix}${last ? '    ' : '│   '}`, depth + 1, out);
    });
  };

  const commands: ConsoleCommand[] = [
    { name: 'pwd', summary: 'The directory you are in.', group: 'Files', run: (_, context) => context.print(cwd) },
    {
      name: 'cd', usage: '[directory]', summary: 'Change directory; alone, goes home. Try cd /game.', group: 'Files', complete: (_index, _args, partial) => completePath(partial, 'dir'),
      run: shell('cd', ([path = '~']) => { const next = absolute(path); at(next, () => resolveDir(root, next)); cwd = next; setConsolePrompt(`${tildePath(cwd)} ]`); }),
    },
    {
      name: 'ls', usage: '[-l] [path]…', summary: 'List a directory; -l shows what each file holds.', group: 'Files', complete: paths,
      run: shell('ls', (args, context) => {
        const { options, paths: given } = flags(args), long = options.includes('l');
        const listing = (entries: [string, FsNode][]) => {
          // Down a pipe, as a real ls: bare names, one a line.
          if (context.piped && !long) return entries.map(([name]) => name).join('\n');
          if (!long) return entries.map(([name, child]) => decorate(name, child)).join('   ');
          const width = Math.max(...entries.map(([name, child]) => decorate(name, child).length));
          return entries.map(([name, child]) => `${modeOf(child)}  ${decorate(name, child).padEnd(width)}  ${preview(child)}`.trimEnd()).join('\n');
        };
        if (given.length < 2) {
          const target = absolute(given[0] ?? '.'), node = at(target, () => resolveNode(root, target));
          // A file goes by the path typed, as a real ls has it, so `ls /maps/bishan | xargs cat` finds it again.
          const entries = node.kind === 'dir' ? Object.entries(node.entries()) : [[given[0], node] as [string, FsNode]];
          if (!entries.length) { if (target === '/game') context.print('No game is running. Start one first, for example: play world bishan', 'warn'); return; }
          context.print(listing(entries)); return;
        }
        // Several paths, as `ls /modes/*/bishan` gives: the files by the paths typed, then each directory under its own.
        const nodes = given.map(path => { const target = absolute(path); return [path, at(target, () => resolveNode(root, target))] as [string, FsNode]; });
        const plain = nodes.filter(([, node]) => node.kind === 'file');
        context.print([...(plain.length ? [listing(plain)] : []), ...nodes.flatMap(([path, node]) => node.kind === 'dir' ? [`${path}:\n${listing(Object.entries(node.entries()))}`.trimEnd()] : [])].join('\n\n'));
      }),
    },
    {
      name: 'cat', usage: '<file>…', summary: 'Print a file: cat /game/player/health.', group: 'Files', complete: paths,
      run: (args, context) => {
        if (!args.length && context.stdin !== undefined) { context.print(context.stdin); return; }
        if (!args.length) { context.print('Usage: cat <file>', 'warn'); return; }
        each('cat', args, context, path => context.print(resolveFile(root, path).read()));
      },
    },
    {
      name: 'tree', usage: '[path]', summary: 'Everything under a directory, with values: tree /game.', group: 'Files', complete: (_index, _args, partial) => completePath(partial, 'dir'),
      run: shell('tree', ([path = '.'], context) => {
        const target = absolute(path), out = [target];
        walk(at(target, () => resolveDir(root, target)), '', 1, out);
        context.print(out.join('\n'));
      }),
    },
    {
      name: 'touch', usage: '<file>', summary: 'Make an empty file, or set off one that runs: touch /game/events/drone.', group: 'Files', complete: paths,
      run: shell('touch', async (args, context) => {
        if (!args.length) { context.print('Usage: touch <file>', 'warn'); return; }
        for (const path of args.map(absolute)) {
          const node = at(path, () => lookup(root, path));
          if (!node) at(path, () => { const parent = resolveDir(root, parentPath(path)); if (!parent.create) throw new FsError('EACCES', path); parent.create(baseName(path), 'file'); });
          else if (node.kind === 'file' && node.exec && !node.write) await node.exec([], context);
        }
      }),
    },
    {
      name: 'mkdir', usage: '<directory>', summary: 'Make a directory, under /home.', group: 'Files', complete: paths,
      run: shell('mkdir', (args, context) => {
        if (!args.length) { context.print('Usage: mkdir <directory>', 'warn'); return; }
        for (const path of args.map(absolute)) at(path, () => {
          if (lookup(root, path)) throw new FsError('EEXIST', path);
          const parent = resolveDir(root, parentPath(path));
          if (!parent.create) throw new FsError('EACCES', path);
          parent.create(baseName(path), 'dir');
        });
      }),
    },
    {
      name: 'rm', usage: '[-r] <path>…', summary: 'Remove a file of yours, or (a cheat) a hostile bot from /game/actors.', group: 'Files', complete: paths,
      run: shell('rm', (args, context) => {
        const { options, paths: targets } = flags(args);
        if (!targets.length) { context.print('Usage: rm [-r] <path>', 'warn'); return; }
        each('rm', targets, context, path => remove(path, options.includes('r'), context));
      }),
    },
    {
      name: 'cp', usage: '<from> <to>', summary: 'Copy a file. Copying onto a setting sets it.', group: 'Files', complete: paths,
      run: shell('cp', ([from, to], context) => {
        if (!from || !to) { context.print('Usage: cp <from> <to>', 'warn'); return; }
        copy(absolute(from), absolute(to), context);
      }),
    },
    {
      name: 'mv', usage: '<from> <to>', summary: 'Move or rename a file of yours. mv /game/player /maps/bishan travels.', group: 'Files', complete: paths,
      run: shell('mv', async ([from, to], context) => {
        if (!from || !to) { context.print('Usage: mv <from> <to>', 'warn'); return; }
        const source = absolute(from), target = absolute(to);
        // Moving yourself into a district is travelling there.
        if (source === '/game/player' && parentPath(target) === '/maps') { await at(target, () => resolveFile(root, target)).exec!([], context); return; }
        const node = at(source, () => resolveNode(root, source));
        if (node.kind === 'dir') throw new FsError('EISDIR', source, 'mv moves files');
        if (!at(source, () => resolveDir(root, parentPath(source))).remove) throw new FsError('EACCES', source);
        copy(source, target, context); remove(source, false, context);
      }),
    },
    {
      name: 'exec', usage: '<file>', summary: 'Run the commands in a file, one a line.', group: 'Files', complete: paths,
      run: shell('exec', async ([path], context) => {
        if (!path) { context.print('Usage: exec <file>', 'warn'); return; }
        const target = absolute(path);
        await runScript(at(target, () => resolveFile(root, target).read()), context);
      }),
    },
  ];

  const files: ConsoleFiles = {
    write(path, text, append, context) { const target = absolute(path); at(target, () => writeFile(root, target, text, append, context)); },
    async run(name, args, context) {
      // A bare name is looked for in the working directory, and only a file that runs counts.
      let node: FsNode | null = null;
      try { node = lookup(root, absolute(name)); } catch { return false; }
      if (!node || !name.includes('/') && !(node.kind === 'file' && node.exec)) return false;
      if (node.kind === 'dir') throw new FsError('EISDIR', absolute(name), 'cd goes into it');
      if (!node.exec) throw new FsError('EACCES', absolute(name), 'cat prints it');
      await node.exec(args, context); return true;
    },
    complete: partial => completePath(partial),
    glob: pattern => globPaths(root, pattern, cwd),
  };
  commands.push(...createConsoleTools({ root, absolute, at, shell, completePath, live, eliminate, concealed, asRoot }));

  /** Runs ~/autoexec.cfg, saying so only when it holds a command. */
  async function autoexec(context: ConsoleContext) {
    let text = '';
    try { const node = lookup(root, `${HOME}/autoexec.cfg`); if (node?.kind === 'file') text = node.read(); } catch { return; }
    if (!text.split('\n').some(line => line.trim() && !/^\s*(#|\/\/)/.test(line))) return;
    context.print('exec ~/autoexec.cfg', 'input');
    try { await runScript(text, context); } catch (error) { context.print(error instanceof Error ? error.message : String(error), 'error'); }
  }

  setConsolePrompt(`${tildePath(cwd)} ]`);
  return { commands, files, autoexec, root, cwd: () => cwd };
}
