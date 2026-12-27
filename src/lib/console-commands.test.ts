import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FpsEngine, FpsHud } from '../game/fps-engine';
import { getEnvironmentSettings, setEnvironmentSettings } from '../game/environment-settings';
import { DEFAULT_FPS_DEBUG, readFpsDebug } from '../game/fps-debug';
import { getGraphicsSettings } from '../game/graphics-settings';
import { getPerfOverlay } from '../game/perf-overlay';
import { attachConsoleGame, cheatsWithholdRewards, installConsoleCommands, subscribeDistrictRequests, takeDistrictRequest } from './console-commands';
import { clearConsole, completeConsole, executeConsole, getConsoleState, resetConsole, setConsoleOpen } from './game-console';
import { getMusicVolume } from './music';

const store = () => { const data = new Map<string, string>(); return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); } }; };
const output = () => getConsoleState().lines.map(line => line.text);
const run = async (line: string) => { clearConsole(); await executeConsole(line); return output().slice(1).join('\n'); };

function fakeGame(overrides: Partial<FpsHud> = {}) {
  const hud = { phase: 'playing', debugAvailable: true, debug: { ...DEFAULT_FPS_DEBUG }, health: 40, maxHealth: 100, armor: 0, magazine: 30, reserve: 90, x: 12.345, z: -6.5, yaw: -Math.PI / 2, pitch: 0, sector: 'Bishan', expeditionZone: null, arena: null, combatEventsAvailable: true, levolutionEvents: [{ id: 'crane', name: 'Crane collapse' }], pilotEnabled: false, ...overrides } as unknown as FpsHud;
  const engine = {
    configureDebug: vi.fn((next: FpsHud['debug']) => { hud.debug = next; hud.maxHealth = 100 * next.healthMultiplier; }), refillHealth: vi.fn(), triggerCombatEvent: vi.fn(), triggerAmbient: vi.fn(), triggerLevolution: vi.fn(), reset: vi.fn(),
    pause: vi.fn(() => { if (hud.phase === 'playing') hud.phase = 'paused'; }), holdForConsole: vi.fn(), start: vi.fn(() => { hud.phase = 'playing'; }),
  };
  const detach = attachConsoleGame({ mode: 'match', engine: () => engine as unknown as FpsEngine, hud: () => hud, district: () => 'bishan' });
  return { hud, engine, detach };
}

let uninstall: () => void;
beforeEach(() => {
  vi.stubGlobal('localStorage', store()); vi.stubGlobal('sessionStorage', store());
  vi.stubGlobal('window', { location: { pathname: '/', search: '' }, history: { state: null, pushState() {}, replaceState() {}, back() {} }, scrollY: 0, matchMedia: () => ({ matches: true }) });
  vi.stubGlobal('document', { activeElement: null, body: null });
  uninstall?.(); resetConsole();
  uninstall = installConsoleCommands();
  setEnvironmentSettings({ weather: 'auto', timeOfDay: 'auto', shadows: true });
});

describe('settings', () => {
  it('shows a variable typed alone and sets it with a value', async () => {
    expect(await run('weather')).toMatch(/^weather is "auto"/);
    expect(await run('weather SQUALL')).toBe('weather set to "squall"');
    expect(getEnvironmentSettings().weather).toBe('squall');
    expect(await run('weather custard')).toMatch(/^weather takes: auto, sunny/);
    expect(getEnvironmentSettings().weather).toBe('squall');
  });
  it('chains commands', async () => {
    await run('time night; showfps profiler; r_scale 70');
    expect(getEnvironmentSettings().timeOfDay).toBe('night');
    expect(getPerfOverlay()).toBe('profiler');
    expect(getGraphicsSettings().scale).toBe(.7);
  });
  it('takes switches as 0/1 or on/off, and shadows as one setting', async () => {
    await run('r_bloom off'); expect(getGraphicsSettings().bloom).toBe(false);
    await run('r_bloom 1'); expect(getGraphicsSettings().bloom).toBe(true);
    await run('r_shadows off'); expect(getEnvironmentSettings().shadows).toBe(false);
    expect(await run('r_shadows')).toMatch(/^r_shadows is "off"/);
    await run('r_shadows ultra');
    expect(getEnvironmentSettings().shadows).toBe(true); expect(getGraphicsSettings().shadowDetail).toBe('ultra');
  });
  it('applies a preset and names it back', async () => {
    await run('r_preset battery');
    expect(getGraphicsSettings().frameCap).toBe(30);
    expect(await run('r_preset')).toMatch(/^r_preset is "battery"/);
  });
  it('bounds volumes to 0–100', async () => {
    await run('s_music 35'); expect(getMusicVolume()).toBeCloseTo(.35);
    expect(await run('s_music 140')).toMatch(/0 to 100/);
    expect(getMusicVolume()).toBeCloseTo(.35);
  });
  it('lists every visible command in help, and explains one', async () => {
    const help = await run('help');
    for (const name of ['map', 'weather', 'showfps', 'aimassist', 'status']) expect(help).toContain(`  ${name}`);
    expect(help).toMatch(/god .*\*$/m);
    expect(help.indexOf('CONSOLE')).toBeLessThan(help.indexOf('CHEATS'));
    expect(help).not.toContain('iddqd');
    expect(await run('help map')).toMatch(/^map <district> \[world\|training\|tdm\|hardpoint\|stock-take\|ladder\|ffa\|drill-tdm\|drill-hardpoint\]/);
  });
  it('completes values and districts', () => {
    expect(completeConsole('time ni').value).toBe('time night ');
    expect(completeConsole('map bis').value).toBe('map bishan ');
    expect(completeConsole('event art').options).toEqual(['artillery', 'artillery-creeping']);
  });
});

describe('game commands', () => {
  it('ask for a game when none is running', async () => {
    expect(await run('status')).toMatch(/No game is running/);
  });
  it('report status and position', async () => {
    const { detach } = fakeGame();
    expect(await run('pos')).toBe('x 12.35  z -6.50  yaw -1.571  pitch 0.000  bearing 90°');
    expect(await run('status')).toMatch(/^Bishan · match · playing\n/);
    expect(await run('status')).toContain('health 40/100 · armour 0 · magazine 30 · reserve 90');
    detach();
  });
  it('keep cheats behind cheats 1, and withhold rewards for the rest of that game', async () => {
    const { engine, hud, detach } = fakeGame();
    expect(await run('god')).toMatch(/is a cheat/);
    expect(engine.configureDebug).not.toHaveBeenCalled();
    expect(cheatsWithholdRewards()).toBe(false);
    await run('cheats 1; god');
    expect(hud.debug).toMatchObject({ healthMultiplier: 10, regeneration: true });
    expect(cheatsWithholdRewards()).toBe(true);
    await run('heal; event artillery; levolution crane; sky flak');
    expect(engine.refillHealth).toHaveBeenCalled();
    expect(engine.triggerCombatEvent).toHaveBeenCalledWith('artillery');
    expect(engine.triggerLevolution).toHaveBeenCalledWith('crane');
    expect(engine.triggerAmbient).toHaveBeenCalledWith('flak');
    expect(await run('cheats 0')).toMatch(/still pays nothing/);
    expect(hud.debug).toMatchObject({ healthMultiplier: 1, regeneration: false });
    expect(cheatsWithholdRewards()).toBe(true);
    detach();
    const next = fakeGame();
    expect(cheatsWithholdRewards()).toBe(false);
    next.detach();
  });
  it('refuse cheats in an online match', async () => {
    const { engine, detach } = fakeGame({ debugAvailable: false });
    expect(await run('cheats 1')).toBe('Not in an online match.');
    expect(await run('restart')).toBe('Not in an online match.');
    expect(engine.reset).not.toHaveBeenCalled();
    detach();
  });
  it('save health cheats for the next game when none is running', async () => {
    await run('cheats 1; regen 1');
    expect(readFpsDebug().regeneration).toBe(true);
    await run('cheats 0');
    expect(readFpsDebug().regeneration).toBe(false);
  });
  it('hold a game in play for the console without pausing it', () => {
    const { engine, hud, detach } = fakeGame();
    setConsoleOpen(true);
    expect(engine.holdForConsole).toHaveBeenLastCalledWith(true);
    expect(engine.pause).not.toHaveBeenCalled(); expect(hud.phase).toBe('playing');
    setConsoleOpen(false);
    expect(engine.holdForConsole).toHaveBeenLastCalledWith(false);
    expect(engine.start).not.toHaveBeenCalled(); expect(hud.phase).toBe('playing');
    detach();
  });
  it('do not resume after restart', async () => {
    const { engine, detach } = fakeGame();
    setConsoleOpen(true);
    await run('restart');
    expect(engine.reset).toHaveBeenCalled();
    expect(getConsoleState().open).toBe(false);
    expect(engine.start).not.toHaveBeenCalled();
    detach();
  });
});

describe('map', () => {
  it('hands the district to the mode it names, once', async () => {
    const heard = vi.fn(); const stop = subscribeDistrictRequests(heard);
    Object.assign(window.location, { pathname: '/training' });
    expect(await run('map bishan')).toBe('Loading Bishan · Training');
    expect(heard).toHaveBeenCalledOnce();
    expect(takeDistrictRequest('world')).toBeNull();
    expect(takeDistrictRequest('training')).toBe('bishan');
    expect(takeDistrictRequest('training')).toBeNull();
    stop();
  });
  it('stays in the match mode it is run from', async () => {
    const pushed: string[] = [];
    Object.assign(window, { location: { pathname: '/play/hardpoint/bishan-court', search: '' }, history: { state: null, pushState: (_: unknown, __: string, url: string) => { pushed.push(url); }, replaceState() {}, back() {} } });
    expect(await run('map tampines')).toBe('Loading Tampines · Hub court · Hardpoint');
    expect(pushed.at(-1)).toBe('/play/hardpoint/tampines-hub');
    expect(await run('map tampines ffa')).toBe('Loading Tampines · Hub court · Free-for-all');
    expect(await run('map tampines chess')).toBe('The mode is one of: world, training, tdm, hardpoint, stock-take, ladder, ffa, drill-tdm, drill-hardpoint');
  });
  it('rejects unknown and ambiguous districts', async () => {
    expect(await run('map atlantis')).toMatch(/No district called "atlantis"/);
    expect(await run('map b')).toMatch(/could be: /);
    expect(takeDistrictRequest('world')).toBeNull();
  });
});

describe('play and host', () => {
  const visits = () => {
    const pushed: string[] = [];
    Object.assign(window, { history: { state: null, pushState: (_: unknown, __: string, url: string) => { pushed.push(url); }, replaceState() {}, back() {} } });
    return pushed;
  };
  it('loads a district for Open World and Training', async () => {
    expect(await run('play training bishan')).toBe('Loading Bishan · Training');
    expect(takeDistrictRequest('training')).toBe('bishan');
    expect(await run('play open-world marina')).toBe('Loading Marina Bay · Open World');
    expect(takeDistrictRequest('world')).toBe('marina-bay');
    expect(await run('play world bishan/shelter-court')).toMatch(/^Open World loads the whole district/);
  });
  it('starts a match in the district\'s first zone, or the one named', async () => {
    const pushed = visits();
    expect(await run('play tdm bishan')).toBe('Loading Bishan · Shelter court · Team Deathmatch');
    expect(pushed.at(-1)).toBe('/play/team-deathmatch/bishan-court');
    expect(await run('play hardpoint bishan/shelter-court')).toBe('Loading Bishan · Shelter court · Hardpoint');
    expect(pushed.at(-1)).toBe('/play/hardpoint/bishan-court');
    expect(await run('play ffa bukit/old')).toBe('Loading Bukit Timah · Old railway station · Free-for-all');
    expect(pushed.at(-1)).toBe('/play/free-for-all/timah-corridor');
    expect(await run('play tdm bishan/rooftop')).toBe('Bishan has no Team Deathmatch zone called "rooftop". It has: shelter-court, junction-8, river-park');
    expect(await run('play chess bishan')).toBe('The mode is one of: world, training, tdm, hardpoint, stock-take, ladder, ffa, drill-tdm, drill-hardpoint');
    expect(await run('play tdm')).toMatch(/^Usage: play /);
    expect(pushed).toHaveLength(3);
  });
  it('hosts a match, and nothing else', async () => {
    const pushed = visits();
    expect(await run('host hardpoint bishan')).toBe('Hosting Bishan · Shelter court · Hardpoint');
    expect(pushed.at(-1)).toBe('/play/multiplayer/hardpoint/bishan-court');
    expect(await run('host tdm tampines')).toBe('Hosting Tampines · Hub court · Team Deathmatch');
    expect(pushed.at(-1)).toBe('/play/multiplayer/team-deathmatch/tampines-hub');
    expect(await run('host world bishan')).toBe('host takes tdm, hardpoint, stock-take, ladder, ffa, drill-tdm, drill-hardpoint. Open World is played alone.');
    expect(pushed).toHaveLength(2);
  });
  it('completes modes, districts and zones', () => {
    expect(completeConsole('play hard').value).toBe('play hardpoint ');
    expect(completeConsole('host ').options).toEqual(['tdm', 'hardpoint', 'stock-take', 'ladder', 'ffa', 'drill-tdm', 'drill-hardpoint']);
    expect(completeConsole('play tdm bis').value).toBe('play tdm bishan ');
    expect(completeConsole('play tdm bishan/s').value).toBe('play tdm bishan/shelter-court ');
  });
  it('keeps goto for screens, still opening a zone by its old name', async () => {
    const pushed = visits(), offered = completeConsole('goto ').options;
    expect(offered).toContain('store'); expect(offered).toContain('team-deathmatch');
    expect(offered.some(option => option.includes('bishan-court'))).toBe(false);
    expect(await run('goto hardpoint-bishan-court')).toMatch(/^Opening /);
    expect(pushed.at(-1)).toBe('/play/hardpoint/bishan-court');
  });
});
