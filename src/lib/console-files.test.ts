import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FpsEngine, FpsHud } from '../game/fps-engine';
import { getEnvironmentSettings, setEnvironmentSettings } from '../game/environment-settings';
import { DEFAULT_FPS_DEBUG } from '../game/fps-debug';
import { getGraphicsSettings, setGraphicsSettings } from '../game/graphics-settings';
import { attachConsoleGame, installConsoleCommands, takeDistrictRequest } from './console-commands';
import { clearConsole, completeConsole, executeConsole, getConsoleState, parseConsoleInvocations, resetConsole } from './game-console';

const store = () => { const data = new Map<string, string>(); return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } }; };
const output = () => getConsoleState().lines.map(line => line.text);
const run = async (line: string) => { clearConsole(); await executeConsole(line); return output().slice(1).join('\n'); };
const HOME_KEY = 'blockplay-sg-console-home-v1';

const actor = (id: string, name: string, faction: string, rest: object = {}) => ({ id, name, bot: true, faction, role: 'rifleman', alive: true, health: 100, armor: 0, x: 1, z: 2, kills: 0, deaths: 0, respawnIn: 0, ...rest });
function fakeGame(overrides: Partial<FpsHud> = {}) {
  const self = actor('me', 'You', 'saf', { bot: false });
  const hud = { phase: 'playing', debugAvailable: true, debug: { ...DEFAULT_FPS_DEBUG }, health: 40, maxHealth: 100, armor: 0, magazine: 30, reserve: 90, x: 12.345, z: -6.5, yaw: -Math.PI / 2, pitch: 0, sector: 'Junction 8', vehicle: 'on-foot', elapsed: 12, expeditionZone: null,
    arena: { actors: [self, actor('b1', 'Cpl Tan', 'saf'), actor('b2', 'Merc Vane', 'mercenaries'), actor('b3', 'Merc Vane', 'mercenaries', { alive: false })] }, arenaSelf: self,
    combatEventsAvailable: true, levolutionEvents: [{ id: 'crane', name: 'Crane collapse' }], pilotEnabled: false, ...overrides } as unknown as FpsHud;
  const engine = {
    configureDebug: vi.fn(), refillHealth: vi.fn(), triggerCombatEvent: vi.fn(), triggerAmbient: vi.fn(), triggerLevolution: vi.fn(), reset: vi.fn(), pause: vi.fn(), holdForConsole: vi.fn(), start: vi.fn(),
    debugSetHealth: vi.fn(() => true), debugTeleport: vi.fn((x: number) => x < 1000), debugEliminate: vi.fn(() => true),
  };
  attachConsoleGame({ mode: 'match', engine: () => engine as unknown as FpsEngine, hud: () => hud, district: () => 'bishan' });
  return { hud, engine };
}

let uninstall: (() => void) | undefined;
const install = () => { uninstall?.(); resetConsole(); uninstall = installConsoleCommands(); };
beforeEach(() => {
  vi.stubGlobal('localStorage', store()); vi.stubGlobal('sessionStorage', store());
  vi.stubGlobal('window', { location: { pathname: '/', search: '' }, history: { state: null, pushState() {}, replaceState() {}, back() {} }, scrollY: 0, matchMedia: () => ({ matches: true }) });
  vi.stubGlobal('document', { activeElement: null, body: null });
  install();
  setEnvironmentSettings({ weather: 'auto', timeOfDay: 'auto' }); setGraphicsSettings({ scale: 1 });
});

describe('redirection', () => {
  it('parses > and >> with or without spaces, and leaves a quoted > alone', () => {
    expect(parseConsoleInvocations('echo 70 > /cfg/video/r_scale; echo a>>b; echo "x > y"')).toEqual([
      { args: ['echo', '70'], redirect: { path: '/cfg/video/r_scale', append: false } },
      { args: ['echo', 'a'], redirect: { path: 'b', append: true } },
      { args: ['echo', 'x > y'] },
    ]);
  });
});

describe('walking the tree', () => {
  it('lists the root and follows cd in the prompt', async () => {
    expect(await run('ls /')).toBe('bin/   cfg/   dev/   game/   home/   maps/   modes/   proc/   var/');
    expect(getConsoleState().prompt).toBe('~ ]');
    expect(await run('cd /cfg/video; pwd')).toBe('/cfg/video');
    expect(getConsoleState().prompt).toBe('/cfg/video ]');
    expect(await run('cd ..; cd nowhere')).toBe('cd: /cfg/nowhere: No such file or directory');
    expect(await run('cd; pwd')).toBe('/home');
  });
  it('explains refusals the way a shell does', async () => {
    expect(await run('cat /cfg')).toBe('cat: /cfg: Is a directory');
    expect(await run('cat /dev/null/x')).toBe('cat: /dev/null/x: Not a directory');
    expect(await run('echo hi > /maps/bishan')).toBe('/maps/bishan: Permission denied');
    expect(await run('mkdir /cfg/mine')).toBe('mkdir: /cfg/mine: Permission denied');
    expect(await run('rm -rf /')).toMatch(/^rm: \/: Operation not permitted/);
  });
  it('completes paths, into directories and after a >', () => {
    expect(completeConsole('cat /ga')).toEqual({ value: 'cat /game/', options: [] });
    expect(completeConsole('echo 70 > /cfg/video/r_sc')).toEqual({ value: 'echo 70 > /cfg/video/r_scale ', options: [] });
    expect(completeConsole('/maps/bisha')).toEqual({ value: '/maps/bishan ', options: [] });
    expect(completeConsole('cd /d').value).toBe('cd /dev/');
  });
});

describe('settings as files', () => {
  it('reads and writes a setting', async () => {
    expect(await run('cat /cfg/world/weather')).toBe('auto');
    expect(await run('echo squall > /cfg/world/weather')).toBe('weather set to "squall"');
    expect(getEnvironmentSettings().weather).toBe('squall');
    expect(await run('echo custard > /cfg/world/weather')).toMatch(/^weather takes:/);
    await run('echo 70 > /cfg/video/r_scale');
    expect(getGraphicsSettings().scale).toBe(.7);
    expect(await run('cp /cfg/video/r_scale /cfg/sound/s_music; cat /cfg/sound/s_music')).toMatch(/70$/);
  });
  it('keeps the cheat gate on cheat settings', async () => {
    expect(await run('echo 1 > /cfg/cheats/regen')).toMatch(/regen is a cheat/);
  });
});

describe('the home directory', () => {
  it('keeps files, appends, and runs them as scripts', async () => {
    expect(await run('ls')).toBe('autoexec.cfg*   readme.txt');
    await run('echo "weather squall; time night" > storm.cfg; echo "echo done" >> storm.cfg');
    expect(await run('cat storm.cfg')).toBe('weather squall; time night\necho done');
    expect(await run('storm.cfg')).toBe('weather set to "squall"\ntime set to "night"\ndone');
    expect(getEnvironmentSettings().timeOfDay).toBe('night');
    expect(JSON.parse(localStorage.getItem(HOME_KEY)!)['storm.cfg']).toContain('squall');
    expect(await run('mkdir saved; mv storm.cfg saved; ls saved; ls')).toBe('storm.cfg*\nautoexec.cfg*   readme.txt   saved/');
    expect(await run('rm saved')).toMatch(/^rm: \/home\/saved: Is a directory/);
    expect(await run('rm -r saved; ls')).toBe('autoexec.cfg*   readme.txt');
    expect(await run('readme.txt')).toMatch(/^Unknown command/);
    expect(await run('echo "echo ran" > notes.txt; exec notes.txt')).toBe('ran');
  });
  it('stops a script that runs itself, and a file that will not fit', async () => {
    await run('echo loop.cfg > loop.cfg');
    expect(await run('loop.cfg')).toMatch(/in a circle/);
    expect(await run(`echo ${'x'.repeat(70_000)} > big.txt`)).toMatch(/No space left on device/);
    expect(await run('ls')).not.toContain('big.txt');
  });
  it('runs autoexec.cfg at start-up when it holds a command', async () => {
    localStorage.setItem(HOME_KEY, JSON.stringify({ 'autoexec.cfg': '# mine\nweather haze\n' }));
    install(); await Promise.resolve(); await Promise.resolve();
    expect(getEnvironmentSettings().weather).toBe('haze');
    expect(output()).toContain('exec ~/autoexec.cfg');
  });
});

describe('the game as files', () => {
  it('is empty at the menus', async () => {
    expect(await run('ls /game')).toMatch(/^No game is running/);
    expect(await run('cat /game/player/health')).toBe('cat: /game/player/health: No such file or directory');
  });
  it('reads the game on screen', async () => {
    fakeGame();
    expect(await run('cat /game/player/health /game/player/position /game/district')).toBe('40\n12.35 -6.50\nbishan');
    expect(await run('ls /game/actors')).toBe('you/   cpl-tan/   merc-vane/   merc-vane-2/');
    expect(await run('cat /game/actors/merc-vane-2/state')).toMatch(/^down, back in \d+ s$/);
    expect(await run('cat /game/actors/merc-vane-2')).toBe('cat: /game/actors/merc-vane-2: Is a directory');
    expect(await run('ls /game/actors/you')).toBe('name   kind   faction   role   kills   deaths   state   health   armor   position   stat');
    expect(await run('cat /game/actors/you/stat')).toMatch(/^name     You \(you\)\nkind     player\n[^]*\nposition [^\n]+\nkills    \d+\ndeaths   \d+$/);
    expect(await run('echo 5 > /game/actors/you/health; rm /game/actors/you/health')).toBe('/game/actors/you/health: Permission denied\nrm: /game/actors/you/health: Permission denied');
    expect(await run('tree /game/player')).toContain('├── health = 40');
  });
  it('changes it only with cheats on', async () => {
    const { engine } = fakeGame();
    expect(await run('echo 500 > /game/player/health')).toBe('/game/player/health: Operation not permitted (needs cheats 1)');
    expect(await run('rm /game/actors/merc-vane')).toBe('rm: /game/actors/merc-vane: Operation not permitted (needs cheats 1)');
    expect(engine.debugSetHealth).not.toHaveBeenCalled();
    await run('cheats 1; echo 500 > /game/player/health; echo 3 -4 > /game/player/position; echo 9 > /game/player/x');
    expect(engine.debugSetHealth).toHaveBeenCalledWith(500);
    expect(engine.debugTeleport.mock.calls).toEqual([[3, -4], [9, -6.5]]);
    // Nothing left is a way out, and the game may refuse it.
    expect(await run('echo 0 > /game/player/health')).toBe('');
    expect(engine.debugSetHealth).toHaveBeenLastCalledWith(0);
    await run('echo -300 > /game/player/health');
    expect(engine.debugSetHealth).toHaveBeenLastCalledWith(-300);
    engine.debugSetHealth.mockReturnValueOnce(false);
    expect(await run('echo 0 > /game/player/health')).toBe('/game/player/health: Operation not permitted (this mode keeps you standing)');
    expect(await run('echo 5000 0 > /game/player/position')).toMatch(/Invalid argument \(nowhere to stand/);
  });
  it('removes a hostile bot, and nobody else', async () => {
    const { engine } = fakeGame();
    await run('cheats 1');
    expect(await run('rm /game/actors/merc-vane')).toBe('');
    expect(engine.debugEliminate).toHaveBeenCalledWith('b2');
    expect(await run('rm /game/actors/cpl-tan')).toMatch(/on your side/);
    expect(await run('rm /game/actors/you')).toMatch(/that is you/);
    expect(await run('rm /game/actors/merc-vane-2')).toMatch(/already down/);
    expect(engine.debugEliminate).toHaveBeenCalledTimes(1);
  });
  it('refuses all of it in an online match', async () => {
    fakeGame({ debugAvailable: false });
    sessionStorage.setItem('blockplay.console-cheats.v1', 'on'); install(); fakeGame({ debugAvailable: false });
    expect(await run('echo 500 > /game/player/health')).toMatch(/not in an online match/);
  });
  it('sets off events by touching or running them', async () => {
    const { engine } = fakeGame();
    expect(await run('touch /game/events/artillery')).toMatch(/is a cheat/);
    await run('cheats 1; touch /game/events/artillery; /game/levolution/crane; /game/sky/flak');
    expect(engine.triggerCombatEvent).toHaveBeenCalledWith('artillery');
    expect(engine.triggerLevolution).toHaveBeenCalledWith('crane');
    expect(engine.triggerAmbient).toHaveBeenCalledWith('flak');
  });
});

describe('running files', () => {
  it('loads a district by its path, or by moving the player into it', async () => {
    vi.stubGlobal('window', { ...window, location: { pathname: '/world', search: '' } });
    expect(await run('/maps/bishan')).toMatch(/^Loading Bishan/);
    expect(takeDistrictRequest('world')).toBe('bishan');
    fakeGame();
    await run('mv /game/player /maps/marina-bay');
    expect(takeDistrictRequest('world')).toBe('marina-bay');
  });
  it('lays the modes out with where each is played', async () => {
    expect(await run('ls /modes')).toBe('world/   training/   tdm/   hardpoint/   stock-take/   ladder/   ffa/   drill-tdm/   drill-hardpoint/');
    expect(await run('ls /modes/tdm/bishan')).toBe('shelter-court*   junction-8*   river-park*');
    expect(await run('ls /modes/*/bishan')).toBe('/modes/training/bishan*   /modes/world/bishan*\n\n/modes/drill-hardpoint/bishan:\nshelter-court*   junction-8*   river-park*\n\n/modes/drill-tdm/bishan:\nshelter-court*   junction-8*   river-park*\n\n/modes/ffa/bishan:\nshelter-court*   junction-8*   river-park*\n\n/modes/hardpoint/bishan:\nshelter-court*   junction-8*   river-park*\n\n/modes/ladder/bishan:\nshelter-court*   junction-8*   river-park*\n\n/modes/stock-take/bishan:\nshelter-court*   junction-8*   river-park*\n\n/modes/tdm/bishan:\nshelter-court*   junction-8*   river-park*');
    expect(await run('cat /modes/tdm/rules')).toContain('score_limit  30 kills');
    expect(await run('cat /modes/hardpoint/rules')).toContain('rotation     60 s');
    expect(await run('cat /modes/stock-take/rules')).toContain('10 points');
    expect(await run('echo 50 > /modes/tdm/rules')).toBe('/modes/tdm/rules: Permission denied');
    expect(await run('/modes/training/bishan')).toBe('Loading Bishan · Training');
    expect(takeDistrictRequest('training')).toBe('bishan');
    expect(await run('/modes/ffa/bishan/shelter-court')).toBe('Loading Bishan · Shelter court · Free-for-all');
    expect(await run('/modes/tdm/bishan')).toMatch(/Is a directory/);
  });
  it('runs a command from /bin and will not run a plain file or a directory', async () => {
    expect(await run('/bin/echo hello')).toBe('hello');
    expect(await run('cat /bin/god')).toContain('Needs cheats 1.');
    expect(await run('/cfg/world/weather')).toMatch(/Permission denied \(cat prints it\)/);
    expect(await run('/cfg')).toMatch(/Is a directory/);
    expect(await run('nonsense')).toMatch(/^Unknown command/);
  });
});
