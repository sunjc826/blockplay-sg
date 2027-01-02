/**
 * What the console can do: saved settings as variables (`weather squall`,
 * `r_scale 70`), getting around (`play tdm bishan`, `goto store`) and, in a solo
 * game with `cheats 1`, the debug panel's tools (`god`, `event artillery`).
 * The registry itself is `game-console.ts`; the file system that lays the same
 * things out as files (`cat /game/player/health`) is `console-files.ts`.
 */
import { useEffect, useRef } from 'react';
import type { FpsEngine, FpsHud } from '../game/fps-engine';
import { getAimAssist, setAimAssist } from '../game/aim-assist-setting';
import { AMBIENT_KINDS, type AmbientKind } from '../game/ambient-sky';
import { getBotDifficulty, setBotDifficulty } from '../game/bot-difficulty-setting';
import { bounceLightEnabled, setBounceLight } from '../game/bounce-volume';
import { compassBearing } from '../game/compass';
import { getEnvironmentSettings, setEnvironmentSettings } from '../game/environment-settings';
import { DEBUG_EVENTS, DEFAULT_FPS_DEBUG, readFpsDebug, saveFpsDebug, type FpsDebugSettings } from '../game/fps-debug';
import { FRAME_CAPS, GRAPHICS_PRESETS, getGraphicsSettings, matchingPreset, RENDER_SCALES, setGraphicsSettings, type FrameCap, type GraphicsSettings, type RenderScale } from '../game/graphics-settings';
import { getHaptics, setHaptics } from '../game/haptics-setting';
import { getHudHints, setHudHints } from '../game/hud-hints-setting';
import { getRawMouse, setRawMouse } from '../game/raw-mouse-setting';
import { getPerfOverlay, PERF_OVERLAY_MODES, setPerfOverlay, type PerfOverlayMode } from '../game/perf-overlay';
import { CELEBRATIONS, WEATHER } from '../game/world-events';
import { TIMES_OF_DAY } from '../game/world-lighting';
import type { WorldZoneId } from '../game/world-zones';
import { getEffectsVolume, setEffectsVolume } from './effects-volume';
import { createConsoleFiles } from './console-files';
import { districtName, DISTRICTS, findDistrict, findMode, findZone, isMatchMode, isZoneRoute, matchRoute, MODE_NAMES, modeOfRoute, PLAY_MODES, zoneDistricts, zonesOf, type MatchMode, type PlayMode } from './console-modes';
import { stopWatch } from './console-watch';
import { clearConsole, consolePrint, getCheats, getCommand, listCommands, onCheatsChange, onConsoleToggle, registerCommand, setCheats, setConsoleFiles, setConsoleOpen, type ConsoleCommand, type ConsoleContext } from './game-console';
import { getMusicVolume, setMusicVolume } from './music';
import { requestLeave } from './navigation-guard';
import { ROUTE_PATHS, routeFromPath, routeLabel, type Route } from './routes';
import { transitionTo } from './route-transition';
import { getVoiceVolume, setVoiceVolume } from './voice-volume';

// ── The game on screen ────────────────────────────────────────────────────

export type ConsoleGameMode = 'training' | 'match' | 'world' | 'tutorial';
export interface ConsoleGame { mode: ConsoleGameMode; engine(): FpsEngine | null; hud(): FpsHud; /** The district id, where the HUD does not carry it. */ district?(): string | undefined }
let game: ConsoleGame | null = null;
/** Cheats were on at some point in the game on screen: it pays nothing, even after `cheats 0`. */
let tainted = false;

/** Whether the game on screen should hold back credits and XP. */
export const cheatsWithholdRewards = () => tainted || getCheats();

export function attachConsoleGame(next: ConsoleGame) {
  game = next; tainted = getCheats();
  return () => { if (game === next) { game = null; tainted = false; } };
}
/** Makes a game view the one console commands act on, for as long as it is mounted. */
export function useConsoleGame(mode: ConsoleGameMode, engine: { current: FpsEngine | null }, hud: FpsHud, district?: string) {
  const latest = useRef({ hud, district }); latest.current = { hud, district };
  useEffect(() => attachConsoleGame({ mode, engine: () => engine.current, hud: () => latest.current.hud, district: () => latest.current.district }), [mode, engine]);
}

function playing(context: ConsoleContext): { engine: FpsEngine; hud: FpsHud; mode: ConsoleGameMode } | null {
  const engine = game?.engine(), hud = game?.hud();
  if (!game || !engine || !hud || hud.phase === 'loading' || hud.phase === 'error') {
    context.print(game ? 'The game is still loading.' : 'No game is running. Start one first, for example: play world bishan', 'warn');
    return null;
  }
  return { engine, hud, mode: game.mode };
}
/** As `playing`, for commands only a solo game allows. */
function solo(context: ConsoleContext) {
  const current = playing(context);
  if (current && !current.hud.debugAvailable) { context.print('Not in an online match.', 'warn'); return null; }
  return current;
}

// ── District requests, served by the menu's play screens ──────────────────

type DistrictMode = Exclude<PlayMode, MatchMode>;
let districtRequest: { mode: DistrictMode; id: WorldZoneId } | null = null;
const districtListeners = new Set<() => void>();
/** The district `map` asked this mode to load, once. */
export function takeDistrictRequest(mode: DistrictMode): WorldZoneId | null {
  if (districtRequest?.mode !== mode) return null;
  const { id } = districtRequest; districtRequest = null;
  return id;
}
export function subscribeDistrictRequests(listener: () => void) { districtListeners.add(listener); return () => { districtListeners.delete(listener); }; }

// ── Variables ─────────────────────────────────────────────────────────────

interface Variable { name: string; summary: string; group: string; values: readonly string[]; get(): string; set(value: string): void; note?: string }
const TRUE = ['1', 'on', 'true', 'yes'], FALSE = ['0', 'off', 'false', 'no'];
/** Every setting, for the file system to show under /cfg. */
const variables: { name: string; group: string; get(): string }[] = [];
const listed = (name: string, group: string, get: () => string) => { variables.push({ name, group, get }); };

function variable({ name, summary, group, values, get, set, note }: Variable): ConsoleCommand {
  listed(name, group, get);
  return {
    name, summary, group, usage: `[${values.join('|')}]`, complete: index => index === 0 ? values : [],
    run([value], context) {
      if (value === undefined) { context.print(`${name} is "${get()}"   (${values.join(' | ')})`); return; }
      const wanted = value.toLowerCase();
      if (!values.includes(wanted)) { context.print(`${name} takes: ${values.join(', ')}`, 'error'); return; }
      set(wanted);
      context.print(`${name} set to "${get()}"${note ? `. ${note}` : ''}`, 'ok');
    },
  };
}
function toggle(name: string, summary: string, group: string, get: () => boolean, set: (on: boolean) => void, note?: string): ConsoleCommand {
  const base = variable({ name, summary, group, values: ['0', '1'], get: () => get() ? '1' : '0', set: value => set(value === '1'), note });
  // on/off and true/false are accepted too.
  return { ...base, run: ([value, ...rest], context) => base.run(value === undefined ? [] : [TRUE.includes(value.toLowerCase()) ? '1' : FALSE.includes(value.toLowerCase()) ? '0' : value, ...rest], context) };
}
function volume(name: string, summary: string, get: () => number, set: (value: number) => void): ConsoleCommand {
  listed(name, 'Sound', () => String(Math.round(get() * 100)));
  return {
    name, summary, group: 'Sound', usage: '[0-100]',
    run([value], context) {
      if (value === undefined) { context.print(`${name} is ${Math.round(get() * 100)}   (0 to 100)`); return; }
      const percent = Number(value);
      if (!Number.isFinite(percent) || percent < 0 || percent > 100) { context.print(`${name} takes a number from 0 to 100.`, 'error'); return; }
      set(percent / 100);
      context.print(`${name} set to ${Math.round(get() * 100)}`, 'ok');
    },
  };
}
const graphicsToggle = (name: string, key: { [K in keyof GraphicsSettings]: GraphicsSettings[K] extends boolean ? K : never }[keyof GraphicsSettings], summary: string) =>
  toggle(name, summary, 'Video', () => getGraphicsSettings()[key], on => setGraphicsSettings({ [key]: on }));

const scaleName = (scale: number) => String(Math.round(scale * 100));
const shadows = () => getEnvironmentSettings().shadows ? getGraphicsSettings().shadowDetail : 'off';

function debugSettings(): FpsDebugSettings { return game?.hud().debug ?? readFpsDebug(); }
/** Applies to the game on screen, or to the next one when there is none. */
function configureDebug(patch: Partial<FpsDebugSettings>) {
  const next = { ...debugSettings(), ...patch }, engine = game?.engine();
  if (engine && game?.hud().debugAvailable) engine.configureDebug(next); else saveFpsDebug(next);
}

function go(route: Route, context: ConsoleContext, before?: () => void) {
  // Leaving, or being asked to confirm it, is no moment to carry on playing: the pause menu waits behind the question.
  game?.engine()?.pause(); context.close();
  requestLeave(() => { before?.(); if (routeFromPath(window.location.pathname) !== route) transitionTo(route, true); });
}

const GROUP_ORDER = ['Console', 'Files', 'Text', 'System', 'Travel', 'Game', 'World', 'Video', 'Sound', 'Controls', 'Cheats'];
function buildCommands(): ConsoleCommand[] {
  variables.length = 0;
  const general: ConsoleCommand[] = [
    {
      name: 'help', usage: '[command]', summary: 'List the commands, or explain one.', group: 'Console',
      complete: index => index === 0 ? listCommands().map(command => command.name) : [],
      run([name], context) {
        if (name) {
          const command = getCommand(name);
          if (!command || command.hidden) { context.print(`No command called "${name}".`, 'error'); return; }
          context.print(`${command.name}${command.usage ? ` ${command.usage}` : ''}\n  ${command.summary}${command.cheat ? '\n  Needs cheats 1.' : ''}`);
          return;
        }
        const groups = new Map<string, ConsoleCommand[]>();
        for (const command of listCommands()) groups.set(command.group, [...groups.get(command.group) ?? [], command]);
        for (const [group, members] of [...groups].sort(([a], [b]) => GROUP_ORDER.indexOf(a) - GROUP_ORDER.indexOf(b))) {
          context.print(`${group.toUpperCase()}`, 'ok');
          const width = Math.max(...members.map(command => command.name.length));
          context.print(members.map(command => `  ${command.name.padEnd(width)}  ${command.summary}${command.cheat ? ' *' : ''}`).join('\n'));
        }
        context.print('* needs cheats 1.  A setting typed alone shows its value.  Tab completes, ↑ recalls, ; chains, | pipes, > writes to a file, * matches file names.\nThe game is also laid out as files: cat ~/readme.txt');
      },
    },
    { name: 'clear', summary: 'Empty the scrollback.', group: 'Console', run: () => clearConsole() },
    { name: 'echo', usage: '<text>', summary: 'Print the text.', group: 'Console', run: (args, context) => context.print(args.join(' ')) },
    {
      name: 'version', summary: 'Which build of the game this is.', group: 'Console',
      async run(_, context) {
        try {
          const stamp = await (await fetch(`${import.meta.env.BASE_URL}deploy.json`, { cache: 'no-store' })).json() as { sha?: unknown; depth?: unknown; builtAt?: unknown; dirty?: unknown };
          if (typeof stamp.sha !== 'string') throw new Error('no stamp');
          context.print(`blockplaySG ${stamp.sha.slice(0, 7)}${stamp.dirty === true ? ' (modified)' : ''} · build ${String(stamp.depth)}${typeof stamp.builtAt === 'string' ? ` · ${stamp.builtAt}` : ''}`);
        } catch { context.print('blockplaySG, a local build with no deploy stamp.'); }
      },
    },
  ];

  /** Loads a place in a mode: a district for Open World and Training, one of its zones for a match. */
  const launch = (name: string, mode: PlayMode, place: string, host: boolean, context: ConsoleContext) => {
    const [word, zoneWord, ...more] = place.split('/');
    const district = findDistrict(word);
    if (typeof district !== 'string') { context.print(district.length ? `"${word}" could be: ${district.join(', ')}` : `No district called "${word}". Type maps for the list.`, 'error'); return; }
    if (!isMatchMode(mode)) {
      if (host) { context.print(`${name} takes ${MATCH_MODES.join(', ')}. ${MODE_NAMES[mode]} is played alone.`, 'error'); return; }
      if (zoneWord !== undefined) { context.print(`${MODE_NAMES[mode]} loads the whole district: ${name} ${mode} ${district}`, 'error'); return; }
      context.print(`Loading ${districtName(district)} · ${MODE_NAMES[mode]}`, 'ok');
      go(mode, context, () => { districtRequest = { mode, id: district }; districtListeners.forEach(listener => listener()); });
      return;
    }
    const zones = zonesOf(mode, district);
    if (!zones.length) { context.print(`${districtName(district)} has no ${MODE_NAMES[mode]} zone. ls /modes/${mode} lists the districts that do.`, 'error'); return; }
    const zone = zoneWord === undefined ? zones[0] : more.length ? null : findZone(zones, zoneWord);
    if (!zone || 'length' in zone) { context.print(`${districtName(district)} has no ${MODE_NAMES[mode]} zone called "${[zoneWord, ...more].join('/')}". It has: ${zones.map(entry => entry.slug).join(', ')}`, 'error'); return; }
    context.print(`${host ? 'Hosting' : 'Loading'} ${districtName(district)} · ${zone.name} · ${MODE_NAMES[mode]}`, 'ok');
    go(matchRoute(mode, zone, host), context);
  };
  /** Districts, or a district's zones once the word has a slash in it. */
  const places = (mode: PlayMode | null, partial: string): readonly string[] => {
    if (!mode) return [];
    if (!isMatchMode(mode)) return DISTRICTS;
    const cut = partial.indexOf('/'), district = cut < 0 ? null : findDistrict(partial.slice(0, cut));
    return typeof district === 'string' ? zonesOf(mode, district).map(zone => `${partial.slice(0, cut)}/${zone.slug}`) : zoneDistricts(mode);
  };
  const MATCH_MODES = PLAY_MODES.filter(isMatchMode);
  const travel: ConsoleCommand[] = [
    {
      name: 'play', usage: `<${PLAY_MODES.join('|')}> <district>[/<zone>]`, summary: 'Start a game: play tdm bishan. A match takes the district\'s first zone unless one is named.', group: 'Travel',
      complete: (index, args, partial) => index === 0 ? PLAY_MODES : index === 1 ? places(findMode(args[0]), partial) : [],
      run([modeWord, place], context) {
        const mode = findMode(modeWord);
        if (!mode || !place) { context.print(modeWord && !mode ? `The mode is one of: ${PLAY_MODES.join(', ')}` : `Usage: play <${PLAY_MODES.join('|')}> <district>[/<zone>]. ls /modes shows what there is.`, modeWord && !mode ? 'error' : 'warn'); return; }
        launch('play', mode, place, false, context);
      },
    },
    {
      name: 'host', usage: `<${MATCH_MODES.join('|')}> <district>[/<zone>]`, summary: 'Open an online room for a match: host hardpoint bishan.', group: 'Travel',
      complete: (index, args, partial) => index === 0 ? MATCH_MODES : index === 1 ? places(findMode(args[0]), partial) : [],
      run([modeWord, place], context) {
        const mode = findMode(modeWord);
        if (!mode || !place) { context.print(modeWord && !mode ? `The mode is one of: ${MATCH_MODES.join(', ')}` : `Usage: host <${MATCH_MODES.join('|')}> <district>[/<zone>]`, modeWord && !mode ? 'error' : 'warn'); return; }
        launch('host', mode, place, true, context);
      },
    },
    {
      name: 'map', usage: `<district> [${PLAY_MODES.join('|')}]`, summary: 'Change district. Stays in the current mode; Open World otherwise.', group: 'Travel',
      complete: index => index === 0 ? DISTRICTS : index === 1 ? PLAY_MODES : [],
      run([word, wantedMode], context) {
        if (!word) { context.print('Usage: map <district> [mode]. Type maps for the districts.', 'warn'); return; }
        const mode = wantedMode === undefined ? modeOfRoute(routeFromPath(window.location.pathname)) ?? 'world' : findMode(wantedMode);
        if (!mode) { context.print(`The mode is one of: ${PLAY_MODES.join(', ')}`, 'error'); return; }
        launch('map', mode, word.split('/')[0], false, context);
      },
    },
    { name: 'maps', summary: 'List the districts.', group: 'Travel', run: (_, context) => context.print(DISTRICTS.map(id => `  ${id.padEnd(18)} ${districtName(id)}`).join('\n')) },
    {
      name: 'goto', usage: '<screen>', summary: 'Open a screen: menu, store, inventory, settings… To start a game, use play.', group: 'Travel',
      complete: index => index === 0 ? Object.keys(ROUTE_PATHS).filter(route => !isZoneRoute(route)) : [],
      run([screen], context) {
        const route = screen?.toLowerCase();
        if (!route || !Object.hasOwn(ROUTE_PATHS, route)) { context.print(route ? `No screen called "${route}". Press Tab after goto for the list.` : 'Usage: goto <screen>', 'error'); return; }
        context.print(`Opening ${routeLabel(route as Route)}`, 'ok');
        go(route as Route, context);
      },
    },
    { name: 'quit', summary: 'Leave for the main menu.', group: 'Travel', run: (_, context) => go('menu', context) },
  ];

  const settings: ConsoleCommand[] = [
    variable({ name: 'weather', summary: 'The weather; auto follows the forecast cycle.', group: 'World', values: ['auto', ...Object.keys(WEATHER)], get: () => getEnvironmentSettings().weather, set: value => setEnvironmentSettings({ weather: value as keyof typeof WEATHER | 'auto' }) }),
    variable({ name: 'time', summary: 'The time of day; auto follows the clock in Singapore.', group: 'World', values: ['auto', ...Object.keys(TIMES_OF_DAY)], get: () => getEnvironmentSettings().timeOfDay, set: value => setEnvironmentSettings({ timeOfDay: value as keyof typeof TIMES_OF_DAY | 'auto' }) }),
    variable({ name: 'celebration', summary: 'Festive decorations; auto follows the calendar.', group: 'World', values: ['auto', ...Object.keys(CELEBRATIONS)], get: () => getEnvironmentSettings().celebration, set: value => setEnvironmentSettings({ celebration: value as keyof typeof CELEBRATIONS | 'auto' }) }),
    variable({ name: 'bot_skill', summary: 'How well bots fight.', group: 'World', values: ['easy', 'normal', 'hard'], get: getBotDifficulty, set: value => setBotDifficulty(value as ReturnType<typeof getBotDifficulty>), note: 'Applies from the next game' }),

    variable({ name: 'showfps', summary: 'The frame counter: off, fps or the full profiler.', group: 'Video', values: PERF_OVERLAY_MODES.map(mode => mode.value), get: getPerfOverlay, set: value => setPerfOverlay(value as PerfOverlayMode) }),
    variable({
      name: 'r_preset', summary: 'A graphics preset.', group: 'Video', values: GRAPHICS_PRESETS.map(preset => preset.id),
      get: () => matchingPreset(getGraphicsSettings(), getEnvironmentSettings()) ?? 'custom',
      set(id) {
        const { shadows, occlusion, reducedEffects, ...rest } = GRAPHICS_PRESETS.find(preset => preset.id === id)!.values;
        setEnvironmentSettings({ shadows, occlusion, reducedEffects }); setGraphicsSettings(rest);
      },
    }),
    variable({ name: 'r_scale', summary: 'Render resolution, as a percentage.', group: 'Video', values: RENDER_SCALES.map(scale => scaleName(scale.value)), get: () => scaleName(getGraphicsSettings().scale), set: value => setGraphicsSettings({ scale: Number(value) / 100 as RenderScale }) }),
    variable({ name: 'r_maxfps', summary: 'Frame-rate cap; 0 follows the display.', group: 'Video', values: FRAME_CAPS.map(cap => String(cap.value)), get: () => String(getGraphicsSettings().frameCap), set: value => setGraphicsSettings({ frameCap: Number(value) as FrameCap }) }),
    variable({
      name: 'r_shadows', summary: 'Sun shadows.', group: 'Video', values: ['off', 'low', 'high', 'ultra'], get: shadows,
      set(value) {
        if (value === 'off') setEnvironmentSettings({ shadows: false });
        else { setEnvironmentSettings({ shadows: true }); setGraphicsSettings({ shadowDetail: value as GraphicsSettings['shadowDetail'] }); }
      },
    }),
    variable({ name: 'r_godrays', summary: 'Sunlight shafts.', group: 'Video', values: ['off', 'low', 'high'], get: () => getGraphicsSettings().godRays, set: value => setGraphicsSettings({ godRays: value as GraphicsSettings['godRays'] }) }),
    variable({ name: 'r_volumetrics', summary: 'Smoke with depth to it, and light hanging in the air.', group: 'Video', values: ['off', 'smoke', 'full'], get: () => getGraphicsSettings().volumetrics, set: value => setGraphicsSettings({ volumetrics: value as GraphicsSettings['volumetrics'] }) }),
    toggle('r_ao', 'Ambient occlusion.', 'Video', () => getEnvironmentSettings().occlusion, on => setEnvironmentSettings({ occlusion: on })),
    toggle('r_gi', 'Baked bounce light (Marina Bay prototype).', 'Video', bounceLightEnabled, setBounceLight, 'Not saved: back on at the next load.'),
    graphicsToggle('r_bloom', 'bloom', 'Glow around bright lights.'),
    graphicsToggle('r_dof', 'depthOfField', 'Depth of field while aiming.'),
    graphicsToggle('r_lens', 'lensEffects', 'Sun flare, haze dust and rain on the lens.'),
    graphicsToggle('r_smaa', 'smaa', 'Extra edge smoothing on world scenery.'),

    volume('s_music', 'Music volume.', getMusicVolume, setMusicVolume),
    volume('s_effects', 'Effects volume.', getEffectsVolume, setEffectsVolume),
    volume('s_voice', 'Voice volume.', getVoiceVolume, setVoiceVolume),

    toggle('aimassist', 'Aim assist for touch and controllers.', 'Controls', getAimAssist, setAimAssist),
    toggle('vibration', 'Controller and phone vibration.', 'Controls', getHaptics, setHaptics),
    toggle('m_rawinput', 'Raw mouse input, from the next time the mouse is captured.', 'Controls', getRawMouse, setRawMouse),
    toggle('hud_hints', 'HUD instructions and key reminders.', 'Controls', getHudHints, setHudHints),
  ];

  const god = (context: ConsoleContext) => {
    if (!solo(context)) return;
    const on = !(debugSettings().healthMultiplier === 10 && debugSettings().regeneration);
    configureDebug({ healthMultiplier: on ? 10 : 1, regeneration: on });
    context.print(on ? 'God mode on: 1000 HP, regenerating. A direct bomb can still do it.' : 'God mode off.', 'ok');
  };
  const play: ConsoleCommand[] = [
    {
      name: 'status', summary: 'The game on screen: district, health, ammunition, position.', group: 'Game',
      run(_, context) {
        const current = playing(context); if (!current) return;
        const { hud, mode } = current, bots = hud.arena?.actors.length;
        context.print([
          `${districtName(hud.expeditionZone ?? game?.district?.() ?? mode)} · ${mode} · ${hud.phase}${hud.debugAvailable ? '' : ' · online'}`,
          `health ${Math.round(hud.health)}/${hud.maxHealth} · armour ${Math.round(hud.armor)} · magazine ${hud.magazine} · reserve ${hud.reserve}`,
          `x ${hud.x.toFixed(1)} · z ${hud.z.toFixed(1)} · bearing ${compassBearing(hud.yaw)}°${bots === undefined ? '' : ` · ${bots} combatants`}`,
          `cheats ${getCheats() ? 'on' : 'off'}${cheatsWithholdRewards() ? ' · this game pays no credits or XP' : ''}`,
        ].join('\n'));
      },
    },
    {
      name: 'pos', summary: 'Where you stand and face, in district metres.', group: 'Game',
      run(_, context) {
        const current = playing(context); if (!current) return;
        const { hud } = current;
        context.print(`x ${hud.x.toFixed(2)}  z ${hud.z.toFixed(2)}  yaw ${hud.yaw.toFixed(3)}  pitch ${hud.pitch.toFixed(3)}  bearing ${compassBearing(hud.yaw)}°`);
      },
    },
    {
      name: 'restart', summary: 'Start the drill or match again.', group: 'Game',
      run(_, context) {
        const current = playing(context); if (!current) return;
        if (current.mode === 'world' || current.mode === 'tutorial') { context.print('Open World and the tutorial restart from their own pause cards.', 'warn'); return; }
        if (!current.hud.debugAvailable) { context.print('Not in an online match.', 'warn'); return; }
        current.engine.reset(); context.print('Restarted.', 'ok'); context.close();
      },
    },
    {
      name: 'sky', usage: `<${AMBIENT_KINDS.join('|')}>`, summary: 'Stage a battle in the distant sky. Scenery only.', group: 'Game',
      complete: index => index === 0 ? AMBIENT_KINDS : [],
      run([kind], context) {
        const current = playing(context); if (!current) return;
        if (!AMBIENT_KINDS.includes(kind as AmbientKind)) { context.print(`sky takes: ${AMBIENT_KINDS.join(', ')}`, 'error'); return; }
        current.engine.triggerAmbient(kind as AmbientKind); context.print(`${kind} called in ahead of you.`, 'ok');
      },
    },
    {
      name: 'cheats', usage: '[0|1]', summary: 'Unlock the cheat commands. A game played with cheats pays no credits or XP.', group: 'Cheats',
      complete: index => index === 0 ? ['0', '1'] : [],
      run([value], context) {
        if (value === undefined) { context.print(`cheats is "${getCheats() ? 1 : 0}"   (0 | 1)`); return; }
        const on = TRUE.includes(value.toLowerCase());
        if (!on && !FALSE.includes(value.toLowerCase())) { context.print('cheats takes 0 or 1.', 'error'); return; }
        if (on && game && !game.hud().debugAvailable) { context.print('Not in an online match.', 'warn'); return; }
        setCheats(on);
        if (on) context.print('Cheats on. No credits or XP are earned until you start a new game with cheats off.', 'warn');
        else {
          configureDebug({ healthMultiplier: DEFAULT_FPS_DEBUG.healthMultiplier, regeneration: DEFAULT_FPS_DEBUG.regeneration });
          context.print(tainted ? 'Cheats off, health back to normal. This game still pays nothing; the next one will.' : 'Cheats off.', 'ok');
        }
      },
    },
    { name: 'god', summary: 'Toggle 10× health with regeneration.', group: 'Cheats', cheat: true, run: (_, context) => god(context) },
    { name: 'iddqd', summary: '', group: 'Cheats', cheat: true, hidden: true, run: (_, context) => { context.print('Degreelessness mode, more or less.'); god(context); } },
    {
      name: 'hp', usage: '[1|5|10]', summary: 'Maximum health multiplier.', group: 'Cheats', cheat: true, complete: index => index === 0 ? ['1', '5', '10'] : [],
      run([value], context) {
        if (value === undefined) { context.print(`hp is "${debugSettings().healthMultiplier}"   (1 | 5 | 10)`); return; }
        if (!['1', '5', '10'].includes(value)) { context.print('hp takes 1, 5 or 10.', 'error'); return; }
        if (!solo(context)) return;
        configureDebug({ healthMultiplier: Number(value) as 1 | 5 | 10 }); context.print(`Maximum health ${Number(value) * 100}.`, 'ok');
      },
    },
    { ...toggle('regen', 'Regenerate health after three seconds unhurt.', 'Cheats', () => debugSettings().regeneration, on => configureDebug({ regeneration: on })), cheat: true },
    {
      name: 'heal', summary: 'Refill health.', group: 'Cheats', cheat: true,
      run(_, context) {
        const current = solo(context); if (!current) return;
        if (current.hud.health <= 0) { context.print('Too late for that.', 'warn'); return; }
        current.engine.refillHealth(); context.print(`Health ${current.hud.maxHealth}.`, 'ok');
      },
    },
    {
      name: 'event', usage: '<kind>', summary: 'Call in a combat event: artillery, drone, supply-drop… Tab lists them.', group: 'Cheats', cheat: true,
      complete: index => index === 0 ? DEBUG_EVENTS.map(([kind]) => kind) : [],
      run([kind], context) {
        if (!kind) { context.print(DEBUG_EVENTS.map(([id, label, note]) => `  ${id.padEnd(19)} ${label}, ${note}`).join('\n')); return; }
        const current = solo(context); if (!current) return;
        const event = DEBUG_EVENTS.find(([id]) => id === kind.toLowerCase());
        if (!event) { context.print(`No event called "${kind}". Type event alone for the list.`, 'error'); return; }
        if (!current.hud.combatEventsAvailable) { context.print('This mode has no combat events. Try a solo match or Open World.', 'warn'); return; }
        current.engine.triggerCombatEvent(event[0]); context.print(`${event[1]} requested: ${event[2]}. It shows on the HUD if fire control accepts.`, 'ok');
      },
    },
    { ...toggle('events', 'Random combat events in Open World.', 'Cheats', () => debugSettings().combatEvents, on => configureDebug({ combatEvents: on })), cheat: true },
    {
      name: 'levolution', usage: '[event]', summary: "Set off one of this map's map-changing events.", group: 'Cheats', cheat: true,
      complete: index => index === 0 ? game?.hud().levolutionEvents.map(event => event.id) ?? [] : [],
      run([id], context) {
        const current = solo(context); if (!current) return;
        const events = current.hud.levolutionEvents;
        if (!events.length) { context.print('This map has none.', 'warn'); return; }
        if (!id) { context.print(events.map(event => `  ${event.id.padEnd(22)} ${event.name}`).join('\n')); return; }
        const event = events.find(candidate => candidate.id === id);
        if (!event) { context.print(`No event called "${id}" on this map.`, 'error'); return; }
        current.engine.triggerLevolution(event.id); context.print(`${event.name} set off, if it has not already happened this match.`, 'ok');
      },
    },
  ];
  // The cheat settings that are commands of their own rather than variables.
  listed('cheats', 'Cheats', () => getCheats() ? '1' : '0'); listed('hp', 'Cheats', () => String(debugSettings().healthMultiplier));
  return [...general, ...travel, ...settings, ...play];
}

let installed: (() => void) | null = null;
/** Registers every command and ties the console to the game on screen. Safe to call twice. */
export function installConsoleCommands() {
  if (installed) return installed;
  const removals = buildCommands().map(registerCommand);
  const fileSystem = createConsoleFiles({ game: () => game, variables: () => variables });
  removals.push(...fileSystem.commands.map(registerCommand), setConsoleFiles(fileSystem.files));
  removals.push(onCheatsChange(on => { if (on) tainted = true; }), stopWatch);
  removals.push(onConsoleToggle(open => {
    // A round in play carries on under the console: the engine lets go of the controls and the mouse, with no pause menu.
    game?.engine()?.holdForConsole(open);
  }));
  consolePrint('blockplaySG console. Type help for commands; ` or Esc puts it away.');
  void fileSystem.autoexec({ print: consolePrint, close: () => setConsoleOpen(false) });
  installed = () => { removals.forEach(remove => remove()); installed = null; };
  return installed;
}
