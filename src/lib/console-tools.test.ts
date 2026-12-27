import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FpsEngine, FpsHud } from '../game/fps-engine';
import { DEFAULT_FPS_DEBUG } from '../game/fps-debug';
import { attachConsoleGame, installConsoleCommands } from './console-commands';
import { getWatch } from './console-watch';
import { clearConsole, completeConsole, executeConsole, getConsoleState, parseConsoleInvocations, resetConsole } from './game-console';

const store = () => { const data = new Map<string, string>(); return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } }; };
const run = async (line: string) => { clearConsole(); await executeConsole(line); return getConsoleState().lines.slice(1).map(entry => entry.text).join('\n'); };

let detach: (() => void) | undefined;
const actor = (id: string, name: string, faction: string, rest: object = {}) => ({ id, name, bot: true, faction, role: 'rifleman', alive: true, health: 100, armor: 0, x: 1, z: 2, kills: 0, deaths: 0, respawnIn: 0, ...rest });
function fakeGame(overrides: Partial<FpsHud> = {}) {
  const self = actor('me', 'You', 'saf', { bot: false, kills: 2 });
  const hud = { phase: 'playing', debugAvailable: true, debug: { ...DEFAULT_FPS_DEBUG }, health: 40, maxHealth: 100, armor: 0, magazine: 30, reserve: 90, x: 12.345, z: -6.5, yaw: 0, pitch: 0, sector: 'Junction 8', vehicle: 'on-foot', elapsed: 75, expeditionZone: null,
    arena: { elapsed: 75, feed: [{ id: '1', text: 'You dropped Merc Vane' }], actors: [self, actor('b1', 'Cpl Tan', 'saf'), actor('b2', 'Merc Vane', 'mercenaries', { kills: 5 }), actor('b3', 'Merc Vane', 'mercenaries', { alive: false })] }, arenaSelf: self,
    combatEventsAvailable: true, levolutionEvents: [], pilotEnabled: false, ...overrides } as unknown as FpsHud;
  const engine = { configureDebug: vi.fn(), pause: vi.fn(), holdForConsole: vi.fn(), start: vi.fn(), debugSetHealth: vi.fn(() => true), debugTeleport: vi.fn(() => true), debugEliminate: vi.fn(() => true) };
  detach = attachConsoleGame({ mode: 'match', engine: () => engine as unknown as FpsEngine, hud: () => hud, district: () => 'bishan' });
  return { hud, engine };
}

let uninstall: (() => void) | undefined;
beforeEach(() => {
  vi.stubGlobal('localStorage', store()); vi.stubGlobal('sessionStorage', store());
  vi.stubGlobal('window', { location: { pathname: '/', search: '' }, history: { state: null, pushState() {}, replaceState() {}, back() {} }, scrollY: 0, matchMedia: () => ({ matches: true }) });
  vi.stubGlobal('document', { activeElement: null, body: null });
  uninstall?.(); resetConsole(); uninstall = installConsoleCommands();
});
afterEach(() => { detach?.(); detach = undefined; uninstall?.(); uninstall = undefined; vi.useRealTimers(); });

describe('pipes', () => {
  it('parses | between commands and leaves a quoted one alone', () => {
    expect(parseConsoleInvocations('ls / | grep "a|b" | wc -l > n; echo x')).toEqual([
      { args: ['ls', '/'], pipe: [['grep', 'a|b'], ['wc', '-l']], redirect: { path: 'n', append: false } },
      { args: ['echo', 'x'] },
    ]);
  });
  it('hands what one command prints to the next', async () => {
    fakeGame();
    expect(await run('ls /game/actors | wc -l')).toBe('4');
    expect(await run('ls / | grep a')).toBe('game\nmaps\nvar');
    expect(await run('ls / | grep -v a | sort -r | head -2')).toBe('proc\nmodes');
    expect(await run('cat /game/actors/*/stat | grep -c "state +alive"; cat /game/actors/*/state | grep -c alive')).toBe('3\n3');
    expect(await run('echo hello | cat')).toBe('hello');
    expect(await run('wc')).toMatch(/nothing to read/);
  });
  it('keeps errors out of the pipe, and writes the end of one to a file', async () => {
    expect(await run('cat /nowhere | wc -l')).toBe('cat: /nowhere: No such file or directory\n0');
    expect(await run('ls / | grep a > names.txt; cat names.txt')).toBe('game\nmaps\nvar');
    expect(await run('echo hi | tee out.txt; cat out.txt')).toBe('hi\nhi');
    expect(await run('ls | grep -e txt | xargs rm; ls')).toBe('autoexec.cfg*');
  });
  it('lists a file by the path typed, so what reads the list can find it from anywhere', async () => {
    expect(await run('ls /maps/marina-bay')).toBe('/maps/marina-bay*');
    expect(await run('ls /maps/marina-bay | cat')).toBe('/maps/marina-bay');
    expect(await run('ls /maps/marina-bay | xargs cat')).toBe(await run('cat /maps/marina-bay'));
    expect(await run('ls /maps/b* | xargs cat')).toBe(await run('cat /maps/b*'));
    expect(await run('cd /maps; ls marina-bay | xargs cat')).toBe(await run('cat /maps/marina-bay'));
  });
  it('completes a command after a |', () => {
    expect(completeConsole('ls / | gre')).toEqual({ value: 'ls / | grep ', options: [] });
  });
});

describe('file name patterns', () => {
  it('fills in * and ? unless quoted, and leaves a pattern nothing matches', async () => {
    expect(await run('cd /cfg/video; echo r_s*')).toBe('r_scale r_shadows r_smaa');
    expect(await run('echo /cfg/*/r_sca?e /dev/nul*')).toBe('/cfg/video/r_scale /dev/null');
    expect(await run('echo "r_s*" zz*')).toBe('r_s* zz*');
  });
  it('removes every hostile bot standing with rm *, and says who it left', async () => {
    const { engine } = fakeGame();
    const said = await run('cheats 1; rm /game/actors/*');
    expect(engine.debugEliminate.mock.calls).toEqual([['b2']]);
    expect(said).toMatch(/you: Operation not permitted \(that is you; sudo insists\)/);
    expect(said).toMatch(/cpl-tan: Operation not permitted \(on your side; sudo insists\)/);
    expect(said).toMatch(/merc-vane-2: Device or resource busy \(already down\)/);
    expect(await run('sudo rm /game/actors/cpl-tan /game/actors/you')).toBe('');
    expect(engine.debugEliminate.mock.calls).toEqual([['b2'], ['b1'], ['me']]);
  });
});

describe('searching', () => {
  it('greps through a directory', async () => {
    fakeGame();
    expect(await run('grep -r mercenaries /game/actors')).toBe('/game/actors/merc-vane/faction:mercenaries\n/game/actors/merc-vane/stat:faction  mercenaries\n/game/actors/merc-vane-2/faction:mercenaries\n/game/actors/merc-vane-2/stat:faction  mercenaries');
    expect(await run('grep -c bot /game/actors/*/kind | grep -v ":1"')).toBe('/game/actors/you/kind:0');
    expect(await run('grep -in SQUALL /home/readme.txt')).toMatch(/^\d+: +echo "weather squall; time night" > storm.cfg$/);
    expect(await run('grep x /cfg')).toBe('grep: /cfg: Is a directory');
  });
  it('finds by name and kind', async () => {
    expect(await run('find /cfg -name "r_sc*"')).toBe('/cfg/video/r_scale');
    expect(await run('find /var -type d')).toBe('/var\n/var/log');
    expect(await run('cd /dev; find')).toBe('/dev\n/dev/null\n/dev/random\n/dev/console');
    expect(await run('find /nowhere')).toBe('find: /nowhere: No such file or directory');
  });
});

describe('text filters', () => {
  it('sorts, counts and trims lines', async () => {
    await run('echo b > t; echo a >> t; echo b >> t; echo 10 > n; echo 9 >> n');
    expect(await run('sort t | uniq -c')).toBe('   1 a\n   2 b');
    expect(await run('sort -u t')).toBe('a\nb');
    expect(await run('sort -n n')).toBe('9\n10');
    expect(await run('head -n 1 t')).toBe('b');
    expect(await run('tail -2 t')).toBe('a\nb');
    expect(await run('wc t')).toBe('3 3 5');
  });
});

describe('the match as processes', () => {
  it('lists it, ranks it and kills by number', async () => {
    const { engine } = fakeGame();
    expect(await run('ps')).toMatch(/^ PID  STAT[^\n]+\n   1  R[^\n]+You \(you\)\n   2  R[^\n]+Cpl Tan\n   3  R[^\n]+Merc Vane\n   4  Z[^\n]+Merc Vane$/);
    expect(await run('top')).toMatch(/^up 1:15 · 4 in the match, 3 standing\n[^\n]+\n   3 [^\n]+\n   1 /);
    expect(await run('kill 3')).toBe('kill: (3) - Operation not permitted (needs cheats 1)');
    expect(await run('cheats 1; kill -9 3 1 99')).toMatch(/Killed Merc Vane\.\nkill: \(1\) - Operation not permitted \(that is you; sudo insists\)\nkill: \(99\) - No such process$/);
    expect(engine.debugEliminate.mock.calls).toEqual([['b2']]);
  });
  it('shows no more of an opponent online than the scoreboard does', async () => {
    fakeGame({ debugAvailable: false });
    expect(await run('cat /game/actors/merc-vane/stat')).toBe('name     Merc Vane\nkind     bot\nfaction  mercenaries\nrole     rifleman\nkills    5\ndeaths   0');
    expect(await run('cat /game/actors/merc-vane/kills /game/actors/merc-vane/position')).toBe('5\ncat: /game/actors/merc-vane/position: Permission denied (an opponent, in an online match)');
    expect(await run('cat /game/actors/cpl-tan/position')).toBe('1.0 2.0');
    expect(await run('ls -l /game/actors/merc-vane')).toMatch(/-r--  name +Merc Vane\n[^]*\n----  state\n----  health\n----  armor\n----  position\n-r--  stat/);
    expect(await run('ls -l /game/actors/cpl-tan')).not.toContain('----');
    expect(await run('grep -c "position|health" /game/actors/*/stat')).toBe('/game/actors/cpl-tan/stat:2\n/game/actors/merc-vane/stat:0\n/game/actors/merc-vane-2/stat:0\n/game/actors/you/stat:2');
    expect(await run('grep -r . /game/actors/merc-vane | grep -c position')).toBe('0');
    expect(await run('ps')).toMatch(/\n   3  \?       -      5 [^\n]+Merc Vane\n   4  \?       - /);
    expect(await run('top')).toMatch(/^up 1:15 · 4 in the match\n/);
  });
  it('opens them to sudo, which still changes nothing online', async () => {
    fakeGame({ debugAvailable: false });
    expect(await run('sudo cat /game/actors/merc-vane/position')).toMatch(/not in the sudoers file/);
    sessionStorage.setItem('blockplay.console-cheats.v1', 'on'); uninstall?.(); resetConsole(); uninstall = installConsoleCommands(); const { engine } = fakeGame({ debugAvailable: false });
    expect(await run('sudo cat /game/actors/merc-vane/position')).toBe('1.0 2.0');
    expect(await run('sudo cat /game/actors/merc-vane/stat | grep -c "state|health|armor|position"')).toBe('4');
    expect(await run('sudo ps')).toMatch(/\n   3  R +100 /);
    expect(await run('cat /game/actors/merc-vane/position; ps')).toMatch(/Permission denied[^]*\n   3  \? /);
    expect(await run('sudo rm /game/actors/merc-vane; sudo kill 3')).toBe('rm: /game/actors/merc-vane: Operation not permitted (not in an online match)\nkill: (3) - Operation not permitted (not in an online match)');
    expect(engine.debugEliminate).not.toHaveBeenCalled();
  });
  it('says so when there is no match', async () => {
    expect(await run('ps')).toMatch(/no match is running/);
  });
  it('keeps the kill feed as a log', async () => {
    const { hud } = fakeGame();
    expect(await run('cat /var/log/killfeed')).toBe('[  75.0] You dropped Merc Vane');
    (hud.arena as unknown as { feed: object[] }).feed = [{ id: '2', text: 'Cpl Tan dropped Merc Vane' }];
    expect(await run('tail -1 /var/log/killfeed; wc -l /var/log/killfeed')).toBe('[  75.0] Cpl Tan dropped Merc Vane\n2');
  });
});

describe('watch', () => {
  it('runs a line again and again until unwatch', async () => {
    vi.useFakeTimers();
    const { hud } = fakeGame();
    expect(await run('watch cat /game/player/health')).toMatch(/^Watching "cat \/game\/player\/health" every 1 s/);
    await vi.advanceTimersByTimeAsync(0);
    expect(getWatch()).toEqual({ line: 'cat /game/player/health', seconds: 1, text: '40' });
    hud.health = 55;
    await vi.advanceTimersByTimeAsync(1000);
    expect(getWatch()?.text).toBe('55');
    expect(await run('watch -n 5 "ls /game/actors | wc -l"')).toMatch(/every 5 s/);
    await vi.advanceTimersByTimeAsync(0);
    expect(getWatch()?.text).toBe('4');
    expect(await run('unwatch')).toBe('Stopped watching.');
    expect(await run('unwatch')).toBe('Nothing is being watched.');
    expect(getWatch()).toBeNull();
  });
  it('follows a file with tail -f', async () => {
    vi.useFakeTimers(); fakeGame();
    await run('tail -f /var/log/killfeed');
    await vi.advanceTimersByTimeAsync(0);
    expect(getWatch()).toMatchObject({ line: 'tail -n 10 /var/log/killfeed', text: '[  75.0] You dropped Merc Vane' });
    expect(await run('tail -f /nowhere')).toBe('tail: /nowhere: No such file or directory');
  });
});

describe('the rest', () => {
  it('reports on the machine', async () => {
    expect(await run('df')).toMatch(/localStorage +64\.0K +\d\.\dK +\d+\.\dK +\d+% +\/home/);
    expect(await run('du /dev')).toMatch(/ 0  \/dev\/null\n[^]*\/dev$/);
    expect(await run('cat /proc/fps')).toMatch(/^idle/);
    expect(await run('which grep; which nonsense')).toBe('/bin/grep\nwhich: no nonsense in (/bin)');
    expect(await run('man pwd')).toBe('pwd\n  The directory you are in.');
    expect(await run('whoami; sudo echo hi')).toMatch(/^recruit\nrecruit is not in the sudoers file/);
    expect(await run('cheats 1; whoami; sudo echo hi')).toMatch(/root\nhi$/);
    expect(await run('echo hi | cowsay')).toMatch(/^ ____\n< hi >\n ----\n/);
  });
});
