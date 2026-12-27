import { haptic } from '../lib/gamepad-input';
import { itemById } from '../game/armory-catalog';
import { CommentaryEntry } from './CommentarySettings';
import { StreamerEntry, useStreamer, useStreamerActive } from './StreamerMode';
import { requestLeave } from '../lib/navigation-guard';
import TutorialGame from './TutorialGame';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { AppWindow, Backpack, ArrowLeft, ChevronRight, Crosshair, Download, GraduationCap, LogOut, Map as MapIcon, MapPin, Play, RefreshCw, Settings, Share, ShoppingBag, Siren, SquarePlus, Swords, Terminal, Trophy, Users, Wrench, X } from 'lucide-react';
import MatchGame from './MatchGame';
import FpsGame from './FpsGame';
import ExpeditionGame from './ExpeditionGame';
import LoadoutStore from './LoadoutStore';
import ArmorySettings from './ArmorySettings';
import BotRoster from './BotRoster';
import AccountScreen from './AccountScreen';
import { setConsoleOpen } from '../lib/game-console';
import { SettingsStoreContext } from './SettingsOverlay';
import ProfileBanner from './ProfileBanner';
import MenuHeader from './MenuHeader';
import MuralSoldiers from './MuralSoldiers';
import PlayLoading, { Skyline } from './PlayLoading';
import StartingPointPicker from './StartingPointPicker';
import { useMediaQuery } from '../game/use-media-query';
import { useArmory } from '../game/use-armory';
import { hasRegionGame } from '../game/region-selection';
import { REGIONS } from '../game/regions';
import { HARDPOINT_ARENAS } from '../game/hardpoint';
import { FFA_AREAS, TDM_AREAS, DEFAULT_FFA_AREA, inStory, type ArenaMatch, type MatchStory } from '../game/arena-match';
import { MATCH_STORIES, readMatchPreference, saveMatchPreference, storyModes } from '../game/match-menu';
import type { WorldZoneId } from '../game/world-zones';
import { locations } from '../data/locations';
import { subscribeDistrictRequests, takeDistrictRequest } from '../lib/console-commands';
import { enterMainMenu, getMenuPage, initializeMenuHistory, matchRoute, navigate, parentRoute, useBackAction, returnToTitleScreen, ROUTE_PATHS, routeLabel, type Route } from '../lib/routes';
import { returnToParent, transitionTo, useShift } from '../lib/route-transition';
import { DebugMode } from '../lib/debug-mode';
import { pwa, usePwa, type PwaState } from '../lib/pwa';
import { playMenuSound, prepareMenuAudio, stopMenuHover } from '../lib/menu-audio';
import { hasMenuTheme, setMusicCue } from '../lib/music';
import { markTitleScreenSeen, needsTitleScreen, startsFromTitleScreen, titleLogoPlacement } from '../lib/title-screen';
import { useMenuDesign } from '../lib/menu-design';
import { MODE_ARTWORK, panelArtworkUrl, preloadModeArtwork } from '../lib/menu-artwork';
import './game-menu.css';
import './next-gen-menu.css';
import './mode-selector-motion.css';

type Screen = Exclude<Route, 'debug' | 'faction-designs'>;

const SOUNDING_CONTROL = 'button:not(:disabled), a[href]';
/** The menu's sounds on screens with no sounds of their own: any control, by delegation, so new ones need no wiring. */
const plainScreenSounds = {
  onClickCapture: (event: ReactMouseEvent) => { if ((event.target as Element).closest?.(SOUNDING_CONTROL) && !(event.target as Element).closest?.('[data-store-outcome]')) playMenuSound('click'); },
  onPointerOver: (event: ReactPointerEvent) => { const button = (event.target as Element).closest?.(SOUNDING_CONTROL); if (event.pointerType === 'mouse' && button && !button.contains(event.relatedTarget as Node | null)) playMenuSound('hover'); },
};
const TRAINING_DISTRICTS = locations.filter(place => hasRegionGame(place.id));


const ENTRIES = [
  { route: 'play', icon: Play, title: 'Play', detail: 'Explore, train or play a match.', mode: true },
  { route: 'inventory', icon: Backpack, title: 'Inventory', detail: 'Your locker and rental time', mode: false },
  { route: 'store', icon: ShoppingBag, title: 'Store', detail: 'Build a loadout. Browse and rent gear.', mode: false },
  { route: 'settings', icon: Settings, title: 'Settings', detail: 'Difficulty, display and profile', mode: false },
] as const;

const NEXT_GEN_ENTRIES = [
  { route: 'single-player', icon: Play, title: 'Single Player', detail: 'Explore Singapore, train, or take on the bots.', mode: true },
  { route: 'multiplayer-menu', icon: Users, title: 'Multiplayer', detail: 'Host a match. Find your squad. Play together.', mode: true },
  { route: 'store', icon: ShoppingBag, title: 'Store', detail: 'Build a loadout. Browse and rent gear.', mode: false },
  { route: 'inventory', icon: Backpack, title: 'Inventory', detail: 'Your locker, rentals and supplies.', mode: false },
] as const;

/** Remembers the last district picked on each screen; storage may be unavailable. */
function useDistrict(key: string, allowed: readonly string[]) {
  const [id, setId] = useState<WorldZoneId>(() => {
    try { const saved = localStorage.getItem(key); if (saved && allowed.includes(saved)) return saved as WorldZoneId; } catch { /* private window */ }
    return 'marina-bay';
  });
  const choose = (next: WorldZoneId) => { setId(next); try { localStorage.setItem(key, next); } catch { /* private window */ } };
  return [id, choose] as const;
}

const locationName = (id: WorldZoneId) => locations.find(place => place.id === id)?.name ?? id;

/** A link that changes screen in place, with a shift unless it is plain. */
function link(route: Route, plain = false) {
  return { href: ROUTE_PATHS[route], onClick: (event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (plain) navigate(route); else transitionTo(route);
  } };
}

function BackLink({ to, className = 'play-nav-back' }: { to: Route; className?: string }) {
  return <a className={className} href={ROUTE_PATHS[to]} aria-label={`Back to ${routeLabel(to)}`} title={`Back to ${routeLabel(to)}`} onClick={event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    returnToParent(to);
  }}><ArrowLeft size={16} /><span>{routeLabel(to)}</span></a>;
}

type ActivityScreen = 'play' | 'single-player' | 'multiplayer-menu' | 'training-menu' | 'war-games' | 'not-a-drill' | 'host-war-games' | 'host-not-a-drill';
const isActivityScreen = (screen: Screen): screen is ActivityScreen => Object.hasOwn(ACTIVITY_MENUS, screen);
const storyCards = (story: MatchStory, host = false) => storyModes(story).map(mode => ({ route: pickerRoute(story, mode.mode, host), title: mode.name, detail: mode.description, format: mode.format, icon: Crosshair }));
const pickerRoute = (story: MatchStory, mode: ArenaMatch['mode'], host = false) => `${host ? 'host-' : ''}${story === 'not-a-drill' ? 'not-a-drill-' : ''}${mode}` as Route;
interface Activity { route: Route; title: string; detail: string; format?: string; icon: typeof Play }
const SOLO_ACTIVITIES: Activity[] = [
  { route: 'training-menu', title: 'Training', detail: 'Practise at the range or take the tutorial.', icon: GraduationCap },
  { route: 'war-games', title: MATCH_STORIES['war-games'].name, detail: MATCH_STORIES['war-games'].description, icon: Swords },
  { route: 'not-a-drill', title: MATCH_STORIES['not-a-drill'].name, detail: MATCH_STORIES['not-a-drill'].description, icon: Siren },
];
const ACTIVITY_MENUS: Record<ActivityScreen, { title: string; activities: Activity[]; about?: string }> = {
  play: { title: 'Choose how to play', activities: [
    { route: 'single-player', title: 'Single Player', detail: 'Explore Singapore, train, or play matches with bots.', icon: Play },
    { route: 'multiplayer-menu', title: 'Multiplayer', detail: 'Host a match or join an online room.', icon: Users },
  ] },
  'single-player': { title: 'Single Player', activities: SOLO_ACTIVITIES },
  'multiplayer-menu': { title: 'Multiplayer', activities: [
    { route: 'multiplayer', title: 'Find a Room', detail: 'Browse online rooms or enter a room code.', icon: Users },
    { route: 'host-war-games', title: MATCH_STORIES['war-games'].name, detail: MATCH_STORIES['war-games'].hosted, icon: Swords },
    { route: 'host-not-a-drill', title: MATCH_STORIES['not-a-drill'].name, detail: MATCH_STORIES['not-a-drill'].hosted, icon: Siren },
  ] },
  'war-games': { title: MATCH_STORIES['war-games'].name, about: MATCH_STORIES['war-games'].description, activities: storyCards('war-games') },
  'not-a-drill': { title: MATCH_STORIES['not-a-drill'].name, about: MATCH_STORIES['not-a-drill'].description, activities: [
    { route: 'world', title: 'Open World', detail: `Explore ${REGIONS.length} districts with patrols and supplies.`, icon: MapIcon },
    ...storyCards('not-a-drill'),
  ] },
  'host-war-games': { title: MATCH_STORIES['war-games'].name, about: MATCH_STORIES['war-games'].hosted, activities: storyCards('war-games', true) },
  'host-not-a-drill': { title: MATCH_STORIES['not-a-drill'].name, about: MATCH_STORIES['not-a-drill'].hosted, activities: storyCards('not-a-drill', true) },
  'training-menu': { title: 'Training', activities: [
    { route: 'training', title: 'Live-fire range', detail: 'Practise with your equipped loadout in any district.', icon: Crosshair },
    { route: 'tutorial', title: 'Tutorial', detail: 'Learn movement and weapon controls in a guided course.', icon: GraduationCap },
  ] },
};

// On touch, preview the card nearest the centre of the native scroll strip.
// Intersection changes cover swipes and resizes without a per-frame scroll handler.
function useTouchModePreview(enabled: boolean, screen: ActivityScreen) {
  const strip = useRef<HTMLElement>(null);
  const [preview, setPreview] = useState<string>();
  useEffect(() => {
    const root = strip.current;
    if (!enabled || !root || !window.IntersectionObserver) return;
    const cards = Array.from(root.querySelectorAll<HTMLAnchorElement>('.activity-card'));
    const observer = new IntersectionObserver(() => {
      const bounds = root.getBoundingClientRect();
      const middle = bounds.left + bounds.width / 2;
      const distance = (card: HTMLAnchorElement) => {
        const box = card.getBoundingClientRect();
        return Math.abs(box.left + box.width / 2 - middle);
      };
      const edge = root.scrollLeft <= 1 ? cards[0]
        : root.scrollWidth - root.clientWidth - root.scrollLeft <= 1 ? cards[cards.length - 1] : undefined;
      const nearest = edge ?? cards.reduce((best, card) => distance(card) < distance(best) ? card : best);
      setPreview(nearest.getAttribute('href') ?? undefined);
    }, { root, threshold: [0, .25, .5, .65, .8, .95, 1] });
    cards.forEach(card => observer.observe(card));
    return () => observer.disconnect();
  }, [enabled, screen]);
  return { strip, preview: enabled ? preview : undefined };
}

function ActivityMenu({ screen, profile }: { screen: ActivityScreen; profile: React.ReactNode }) {
  const { title, activities, about } = ACTIVITY_MENUS[screen], hosting = screen === 'multiplayer-menu' || screen.startsWith('host-');
  const nextGen = useMenuDesign() === 'next-gen';
  const modeMotion = nextGen && screen !== 'play' && screen !== 'training-menu';
  const touchStrip = useMediaQuery('(hover:none) and (max-width:900px) and (prefers-reduced-motion:no-preference)');
  const { strip, preview } = useTouchModePreview(modeMotion && touchStrip, screen);
  const [pressed, setPressed] = useState<string>();
  const pressMode = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch' && event.isPrimary)
      setPressed((event.target as Element).closest('a')?.getAttribute('href') ?? undefined);
  };
  const parent = parentRoute(screen);
  // A selector opened directly still has the next one's pictures to fetch.
  useEffect(() => { if (nextGen) preloadModeArtwork(); }, [nextGen]);
  return <div data-ai-screen={hosting ? undefined : screen} data-ai-title={title} className={`game-screen activity-screen${nextGen ? ' next-gen-activity' : ''}`} {...plainScreenSounds}>
    <MenuHeader className="activity-navigation" profile={profile} action={nextGen && <a className="menu-header-settings next-gen-mode-settings" {...link('settings')} aria-label="Settings" title="Settings"><Settings size={20} aria-hidden="true" /></a>}>
      <BackLink to={parent} />{nextGen && <span className="next-gen-mode-title" aria-hidden="true">{title}</span>}
    </MenuHeader>
    <main className="activity-main">
      <header><span className="starting-eyebrow">{nextGen ? 'SINGAPORE / OPERATIONS' : 'PLAY'}</span><h1>{title}</h1>{screen === 'multiplayer-menu' && <p>Join a room, or choose what to host.</p>}{about && <p>{about}</p>}{nextGen && screen === 'play' && <p>Your city. Your rules. Choose your next move.</p>}</header>
      <nav ref={strip} className={`activity-grid${nextGen ? ' next-gen-panels' : ''}${modeMotion ? ' mode-selector' : ''}`} aria-label={title} onKeyDown={nextGen ? panelKeys : undefined}
        onPointerDown={modeMotion ? pressMode : undefined} onPointerUp={() => setPressed(undefined)} onPointerCancel={() => setPressed(undefined)}>
        {activities.map(({ route, title, detail, icon: Icon, ...info }, index) => <a data-ai-action={['single-player','training-menu','war-games','not-a-drill','world','team-deathmatch','hardpoint','stock-take','weapon-ladder','free-for-all','not-a-drill-team-deathmatch','not-a-drill-hardpoint','training'].includes(route) ? route : undefined} data-ai-kind="navigate" aria-label={title} key={route}
          data-mode-art={modeMotion ? MODE_ARTWORK[route] : undefined} data-preview={preview === ROUTE_PATHS[route] || undefined} data-pressed={pressed === ROUTE_PATHS[route] || undefined}
          className={`activity-card${nextGen ? ' next-gen-panel' : ''}`} data-scene={panelScene(route)} {...link(route)}>
          {nextGen && <PanelArtwork route={route} index={index} modeMotion={modeMotion} />}
          <Icon size={21} aria-hidden="true" />
          <span className="activity-copy"><strong>{title}</strong><small>{detail}</small>{info.format && <small className="activity-format">{info.format}</small>}{nextGen && <span className="next-gen-enter" aria-hidden="true">{screen === 'play' ? 'SELECT MODE' : 'CONTINUE'} <ChevronRight size={16} /></span>}</span>
          <ChevronRight size={17} aria-hidden="true" />
        </a>)}
      </nav>
    </main>
  </div>;
}

/** Native links keep tab, modified clicks and touch activation; arrows are an extra shortcut. */
function panelKeys(event: React.KeyboardEvent<HTMLElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
  if (!keys.includes(event.key)) return;
  const items = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[href]'));
  const at = items.indexOf(document.activeElement as HTMLAnchorElement);
  if (at < 0) return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (at + (event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
  items[next]?.focus();
}

function panelScene(route: Route) {
  if (['play', 'single-player', 'world'].includes(route)) return 'city';
  if (route.includes('training') || route === 'tutorial') return 'training';
  if (['inventory', 'store', 'settings'].includes(route)) return route;
  if (route === 'account') return 'settings';
  return route.includes('hardpoint') || route.includes('stock-take') ? 'objective' : route.includes('free-for-all') || route.includes('weapon-ladder') ? 'solo' : 'squad';
}

function PanelArtwork({ route, index, shared = false, modeMotion = false }: { route: Route; index: number; shared?: boolean; modeMotion?: boolean }) {
  const scene = panelScene(route);
  const caption = scene === 'city' ? 'EXPLORE' : route === 'multiplayer' || route === 'multiplayer-menu' ? 'CONNECT' : ['squad', 'solo', 'objective'].includes(scene) ? 'COMPETE' : 'PREPARE';
  return <span className="next-gen-artwork" aria-hidden="true">
    {!shared && <span className="next-gen-image" style={{ '--panel-picture': `url('${panelArtworkUrl(route)}')`, backgroundImage: 'var(--panel-picture)' } as CSSProperties}>
      {modeMotion && <span className="mode-light" />}
    </span>}
    <span className="next-gen-grid" />
    <span className="next-gen-index">{String(index + 1).padStart(2, '0')}<span> / {caption}</span></span>
    {!modeMotion && <span className="next-gen-reticle" />}
  </span>;
}

function MatchDistrictPicker({ online, mode, story }: { online: boolean; mode:ArenaMatch['mode']; story: MatchStory }) {
  const sandbox = useStreamerActive();
  const [preferred] = useState(() => sandbox ? null : readMatchPreference());
  const areas = mode === 'hardpoint' ? HARDPOINT_ARENAS.map(config=>config.area) : mode === 'free-for-all' || mode === 'weapon-ladder' ? FFA_AREAS : TDM_AREAS;
  const districts = locations.filter(place=>areas.some(area=>area.region===place.id));
  const initial = preferred?.mode === mode ? areas.find(area => area.id === preferred.area)?.region : undefined;
  return <StartingPointPicker mode={mode} story={story} initial={initial ?? (mode==='free-for-all' ? TDM_AREAS.find(a=>a.id===DEFAULT_FFA_AREA)!.region : areas[0].region)} initialArea={preferred?.mode === mode ? preferred.area : undefined} options={districts} back={<BackLink to={`${online ? 'host-' : ''}${story}`} />}
    onDeploy={(id, chosen) => {
      const area = areas.find(area => chosen ? area.id === chosen : area.region === id);
      if (!area) return;
      const match = inStory<ArenaMatch>(mode === 'hardpoint' ? {mode,area:area.id as import('../game/arena-match').HardpointAreaId} : mode === 'free-for-all' ? {mode,area:area.id} : mode === 'stock-take' || mode === 'weapon-ladder' ? {mode,area:area.id} : {mode,area:area.id},story);
      if (!sandbox) saveMatchPreference(match);
      navigate(matchRoute({...match,area:area.id}, online));
    }} />;
}

const TEAM_MATCHES: Exclude<ArenaMatch, { mode: 'free-for-all' | 'stock-take' | 'weapon-ladder' }>[] = [...TDM_AREAS.map(area => ({ mode: 'team-deathmatch' as const, area: area.id })), ...HARDPOINT_ARENAS.map(({ area }) => ({ mode: 'hardpoint' as const, area: area.id }))];
const SOLO_MATCH_BY_SCREEN: Partial<Record<Screen, ArenaMatch>> = Object.fromEntries(
  [...TEAM_MATCHES, ...TEAM_MATCHES.map(match => inStory(match, 'not-a-drill')), ...TDM_AREAS.map(area => ({ mode: 'stock-take' as const, area: area.id })), ...FFA_AREAS.map(area => ({ mode: 'weapon-ladder' as const, area: area.id })), ...FFA_AREAS.map(area => ({ mode: 'free-for-all' as const, area: area.id }))].map(match => [matchRoute(match), match]),
);
/** The screens a match's arena is chosen on. */
const PICKERS: Partial<Record<Screen, { mode: ArenaMatch['mode']; story: MatchStory; online: boolean }>> = Object.fromEntries(
  (['war-games', 'not-a-drill'] as const).flatMap(story => storyModes(story).flatMap(({ mode }) => [false, true].map(online => [pickerRoute(story, mode, online), { mode, story, online }]))),
);
const HOST_MATCH_BY_SCREEN: Partial<Record<Screen, ArenaMatch>> = Object.fromEntries(
  Object.entries(SOLO_MATCH_BY_SCREEN).map(([route,match])=>[`host-${route}`,match]),
);

/**
 * The way out and the district choice for a play screen. It sits at the top of
 * the game's own start and pause card, so the game can have the whole screen.
 * The active engine guards both exits once a run has meaningful progress.
 */
function PlayNav({ value, onChoose }: { value: WorldZoneId; onChoose: () => void }) {
  return <nav className="play-nav" aria-label="Game">
    <button data-ai-action="main-menu" data-ai-kind="navigate" type="button" className="play-nav-back" onClick={() => transitionTo('menu')}><LogOut size={15} /><span>Quit to main menu</span></button>
    <button type="button" className="play-nav-district" onClick={() => requestLeave(onChoose)} aria-label={`Back to districts. Current district: ${locationName(value)}`}><MapPin size={14} aria-hidden="true" /><span>Districts</span><MapIcon size={14} aria-hidden="true" /></button>
  </nav>;
}

function ReturnLink() {
  return <BackLink to="menu" className="game-back context-back" />;
}

/** A fresh route visit always starts at the map, including direct URLs. */
function PlaySession({ mode, initial, armory, suspended, onChoose }: { mode: 'training' | 'world'; initial: WorldZoneId; armory: ReturnType<typeof useArmory>; suspended: boolean; onChoose: (id: WorldZoneId) => void }) {
  const streamer = useStreamer(), sandbox = useStreamerActive();
  const [start, setStart] = useState<WorldZoneId | null>(() => sandbox ? streamer?.startRegion ?? null : null);
  useEffect(() => { if (sandbox && streamer) streamer.startRegion = undefined; },[sandbox,streamer]);
  const [zone, setZone] = useState(start ?? initial);
  // `map` in the console: load the district it names, over whatever this screen is showing.
  const [run, setRun] = useState(0);
  useLayoutEffect(() => {
    const serve = () => { const id = takeDistrictRequest(mode); if (id) { onChoose(id); setZone(id); setStart(id); setRun(n => n + 1); } };
    serve(); return subscribeDistrictRequests(serve);
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useBackAction(start ? () => setStart(null) : null);
  // The map's track runs on through loading, until the game takes over the music.
  useEffect(() => { if (!start) setMusicCue('map'); }, [start]);
  useEffect(() => () => setMusicCue(null), []);
  const back = <BackLink to={parentRoute(mode)} />;
  if (!start) return <StartingPointPicker mode={mode} initial={zone} options={mode === 'training' ? TRAINING_DISTRICTS : locations} back={back} onDeploy={id => { onChoose(id); setZone(id); setStart(id); }} />;
  const nav = <PlayNav value={zone} onChoose={() => setStart(null)} />;
  return <div className={`game-screen game-screen-play game-screen-${mode}`}>
    <main className="game-screen-body"><DebugMode.Provider value={false}>
      <PlayLoading key={run} mode={mode} district={locationName(start)} back={<button className="play-nav-back" onClick={() => setStart(null)}><ArrowLeft size={16} /> Districts</button>}>
        {(onLoaded, loadScreen) => mode === 'training'
          ? <FpsGame suspended={suspended} region={start} onRegionChange={setZone} profile={armory.profile} nav={nav} onLoaded={onLoaded} loadScreen={loadScreen} onReward={armory.award} onElimination={armory.awardElimination} onConsume={armory.consume} onRentalTime={armory.advanceRentalTime} onOpenShop={() => transitionTo('store')} />
          : <ExpeditionGame suspended={suspended} initialZone={start} onZoneChange={setZone} nav={nav} onLoaded={onLoaded} loadScreen={loadScreen} profile={armory.profile} onVendorPurchase={armory.buyFromVendor} onConsume={armory.consume} onRentalTime={armory.advanceRentalTime} onElimination={armory.awardElimination} onExit={() => transitionTo('menu')} onBackToDistricts={() => setStart(null)} />}
      </PlayLoading>
    </DebugMode.Provider></main>
  </div>;
}

export default function GameMenu({ screen, sandbox = false }: { screen: Screen; sandbox?:boolean }) {
  const player = useArmory();
  return sandbox ? <SandboxMenu screen={screen}/> : <MenuScreens screen={screen} armory={player} sandbox={false}/>;
}
function SandboxMenu({screen}:{screen:Screen}) {
  const streamer = useStreamer();
  const sandbox = useArmory(true, streamer?.preparedProfile);
  useLayoutEffect(() => { if (streamer) streamer.preparedProfile = undefined; }, [streamer]);
  return <MenuScreens screen={screen} armory={sandbox} sandbox/>;
}
function MenuScreens({screen,armory,sandbox}:{screen:Screen;armory:ReturnType<typeof useArmory>;sandbox:boolean}) {
  const streamer = useStreamer();
  useLayoutEffect(() => {
    if (streamer && sandbox) streamer.wallet = {credits:armory.profile.credits,tokens:armory.profile.tokens};
  },[streamer,sandbox,armory.profile]);
  const [storeTour, setStoreTour] = useState(false);
  const install = usePwa();
  useEffect(() => {
    if (!['store', 'inventory', 'settings', 'account', 'roster'].includes(screen)) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || (event.target instanceof Element && event.target.matches('input, select, textarea'))) return;
      const open = document.querySelector<HTMLDetailsElement>('details[open]');
      event.preventDefault();
      if (open) { open.open = false; open.querySelector('summary')?.focus(); return; }
      returnToParent('menu');
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [screen]);
  const [training, setTraining] = useDistrict('blockplay.menu.training'+(sandbox ? '.streamer' : ''), TRAINING_DISTRICTS.map(place => place.id));
  const [worldStart, setWorldStart] = useDistrict('blockplay.menu.world'+(sandbox ? '.streamer' : ''), locations.map(place => place.id));
  // Play screens set their own cues below; their effects run first, so this only speaks for the rest.
  useEffect(() => {
    if (hasMenuTheme(screen)) setMusicCue('menu');
    else if (PICKERS[screen]?.mode === 'team-deathmatch') setMusicCue('map');
    else if (screen === 'tutorial') setMusicCue(null);
  }, [screen]);
  useEffect(() => () => setMusicCue(null), []);

  const profile = <ProfileBanner store={armory} />;

  if (screen === 'tutorial') return <SettingsStoreContext.Provider value={armory}>
    <div className="game-screen game-screen-play"><main className="game-screen-body">
      <PlayLoading mode="tutorial" district="Field School" back={<BackLink to="training-menu" />}>
        {(onLoaded, loadScreen) => <TutorialGame suspended={install.updateReady} onLoaded={onLoaded} loadScreen={loadScreen}
          onStore={() => requestLeave(() => { setStoreTour(true); transitionTo('store', true); })} />}
      </PlayLoading>
    </main></div>
  </SettingsStoreContext.Provider>;

  if (isActivityScreen(screen)) return <ActivityMenu screen={screen} profile={profile} />;
  const picker = PICKERS[screen];
  if (picker) return <MatchDistrictPicker key={screen} {...picker} />;

  const solo = SOLO_MATCH_BY_SCREEN[screen];
  const hosted = HOST_MATCH_BY_SCREEN[screen];
  const match = solo ?? hosted;
  const online = !!hosted || screen === 'multiplayer';
  if (match || online) {
    const arenaPicker = !!match;
    const parent = parentRoute(screen);
    return <SettingsStoreContext.Provider value={armory}><div {...plainScreenSounds} style={{ display: 'contents' }}>
      <MatchGame key={screen} {...(solo ? { kind: 'solo', match: solo } : { kind: 'online', match: hosted })} backLabel={arenaPicker ? 'Arenas' : routeLabel(parent)} onBack={approved => approved ? transitionTo(parent, true) : returnToParent(parent)} armory={armory} suspended={install.updateReady} />
    </div></SettingsStoreContext.Provider>;
  }

  if (screen === 'training' || screen === 'world') {
    return <SettingsStoreContext.Provider value={armory}><PlaySession key={screen} mode={screen} initial={screen === 'training' ? training : worldStart} armory={armory} suspended={install.updateReady} onChoose={screen === 'training' ? setTraining : setWorldStart} /></SettingsStoreContext.Provider>;
  }

  if (screen === 'store' || screen === 'inventory') {
    // Both equipment routes keep one mounted shell, selection and wallet.
    return <div className="game-screen game-screen-store">
      <main className="game-screen-body"><DebugMode.Provider value={false}>
        <LoadoutStore store={sandbox && streamer ? {...armory,buyLoadout:(id,term,target,quantity) => {
          const bought = armory.buyLoadout(id,term,target,quantity);
          if (bought) {
            streamer.face?.signal('purchase');
            streamer.notes.add('Bought '+(quantity ?? 1)+' × '+(itemById(id)?.name ?? id)+(term ? ' · '+term+' rental' : ''),Date.now());
          }
          return bought;
        }} : armory} mode={screen} onModeChange={mode => { setStoreTour(false); navigate(mode); }} onPlay={route => transitionTo(route)} tutorial={storeTour ? { onComplete: () => setStoreTour(false), onExit: () => setStoreTour(false) } : undefined}
          onHelp={() => { if (screen === 'inventory') navigate('store'); setStoreTour(true); }}
          headerAction={<a className="menu-header-settings store-settings" {...link('settings')} aria-label="Settings" title="Settings"><Settings size={20} aria-hidden="true" /></a>}
          nav={<nav className="store-nav" aria-label="Equipment navigation"><a data-ai-action="main-menu" data-ai-kind="navigate" className="game-back" {...link('menu')} aria-label="Back to Main menu" title="Back to Main menu"><ArrowLeft size={15} /><span>Main menu</span></a></nav>} />
      </DebugMode.Provider></main>
    </div>;
  }

  if (screen === 'settings') {
    return <div {...plainScreenSounds} className="game-screen game-screen-settings">
      <MenuHeader className="game-screen-bar" profile={profile}>
        <ReturnLink />
        <h1>Settings</h1>
      </MenuHeader>
      <main className="game-screen-body"><ArmorySettings store={armory} /></main>
    </div>;
  }

  if (screen === 'roster') {
    return <div {...plainScreenSounds} className="game-screen game-screen-settings game-screen-roster">
      <MenuHeader className="game-screen-bar" profile={profile}>
        <ReturnLink />
        <h1>The Pros</h1>
      </MenuHeader>
      <main className="game-screen-body"><BotRoster /></main>
    </div>;
  }

  if (screen === 'account') {
    return <div {...plainScreenSounds} className="game-screen game-screen-settings game-screen-account">
      <MenuHeader className="game-screen-bar" profile={profile}>
        <ReturnLink />
        <h1>Account</h1>
      </MenuHeader>
      <main className="game-screen-body"><AccountScreen store={armory} /></main>
    </div>;
  }

  return <MainMenu profile={profile} install={install} />;
}

const INSTALL_HIDDEN_KEY = 'blockplay.menu.install-hidden';

/**
 * The install offer, as a card under the menu. Hidden by hand it folds down to
 * the footer's small Install button, so the way to install is never lost.
 */
function useInstallCard() {
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(INSTALL_HIDDEN_KEY) === '1'; } catch { return false; }
  });
  const hide = () => { setHidden(true); try { localStorage.setItem(INSTALL_HIDDEN_KEY, '1'); } catch { /* private window */ } };
  return [hidden, hide] as const;
}

/** Where an installed app is opened from, as far as a page can tell. */
const OPEN_APP_HINT = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  ? <>Open it from your home screen for full screen and offline play.</>
  : <>Use <b>Open in app</b> in the address bar, or open it from your apps.</>;

function InstallCard({ install, onHide, sounds }: { install: PwaState; onHide: () => void; sounds: { onPointerEnter: (event: React.PointerEvent<HTMLElement>) => void; onFocus: (event: React.FocusEvent<HTMLElement>) => void } }) {
  const [steps, setSteps] = useState(false);
  const hide = <button type="button" className="game-install-hide" {...sounds} aria-label="Hide install offer" title="Hide" onClick={() => { playMenuSound('click'); onHide(); }}><X size={16} /></button>;
  const style = { '--i': ENTRIES.length } as React.CSSProperties;
  // A page cannot open the app it belongs to, so this one only points the way.
  if (install.openInApp) return <section className="game-install-card is-open-app" aria-label="The app is installed" style={style}>
    <span className="game-install-icon" aria-hidden="true"><AppWindow size={22} /></span>
    <span className="game-install-copy"><strong>blockplaySG is installed</strong><small>{OPEN_APP_HINT}</small></span>
    {hide}
  </section>;
  const manual = !install.canInstall;
  return <section className={`game-install-card${steps ? ' is-showing-steps' : ''}`} aria-label="Install the app" style={style}>
    <span className="game-install-icon" aria-hidden="true"><Download size={22} /></span>
    <span className="game-install-copy" aria-live="polite">
      <strong>Install blockplaySG</strong>
      {steps
        ? <small>Tap <Share size={13} aria-label="Share" /> Share, then <SquarePlus size={13} aria-hidden="true" /> <b>Add to Home Screen</b>.</small>
        : <small>Full screen from your home screen. Districts you have opened play offline.</small>}
    </span>
    <button type="button" className="game-install-go" {...sounds} aria-expanded={manual ? steps : undefined} onClick={() => {
      playMenuSound('click');
      if (manual) setSteps(open => !open);
      else void pwa.install();
    }}>{manual && steps ? 'Got it' : 'Install'}</button>
    {hide}
  </section>;
}

/** Matches the logo's slide in game-menu.css. */
const TITLE_LEAVE_MS = 900;

function UpdateFeedback({ status, trigger }: { status: PwaState['updateCheck']; trigger: React.RefObject<HTMLButtonElement | null> }) {
  const popup = useRef<HTMLSpanElement>(null);
  const [fading, setFading] = useState(false);
  const dismiss = () => {
    if (popup.current?.contains(document.activeElement)) trigger.current?.focus();
    pwa.dismissUpdateCheck();
  };
  useEffect(() => {
    setFading(false);
    if (status !== 'current') return;
    const fade = setTimeout(() => setFading(true), 4000);
    const hide = setTimeout(dismiss, 4250);
    return () => { clearTimeout(fade); clearTimeout(hide); };
  }, [status, trigger]);
  const message = status === 'current' ? 'You’re up to date.' : status === 'error' ? 'Couldn’t check for updates. Check your connection and try again.' : status === 'unavailable' ? 'Update checks are unavailable right now. Try again shortly.' : '';
  return <span ref={popup} className={`game-update-feedback${fading ? ' is-fading' : ''}`}>
    <span role="status">{message}</span>
    {message && <button type="button" className="game-update-dismiss" aria-label="Dismiss update status" onClick={dismiss}><X size={16} aria-hidden="true" /></button>}
  </span>;
}

function MainMenu({ profile, install }: { profile: React.ReactNode; install: PwaState }) {
  const streaming = useStreamerActive();
  const nextGen = useMenuDesign() === 'next-gen';
  const entries = nextGen ? NEXT_GEN_ENTRIES : ENTRIES;
  const [installExpanded, setInstallExpanded] = useState(false);
  const installButton = useRef<HTMLButtonElement>(null);
  const updateButton = useRef<HTMLButtonElement>(null);
  const [installHidden, hideInstall] = useInstallCard();
  const installable = install.canInstall || install.manualInstall || install.openInApp;
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const [chosen, setChosen] = useState<number | null>(null);
  // Back from another screen the whole menu shifts in, so its entries do not rise in as well.
  const shift = useShift();
  const [arriving] = useState(() => shift?.phase === 'entering');
  const [ripple, setRipple] = useState<{ index: number; x: number; y: number; key: number } | null>(null);
  const [title, setTitle] = useState<'shown' | 'leaving' | 'gone'>(() => (getMenuPage() ? getMenuPage() === 'title' : needsTitleScreen()) ? 'shown' : 'gone');
  useLayoutEffect(() => { initializeMenuHistory(title === 'shown'); }, []);
  useEffect(() => {
    const syncTitle = () => {
      if (window.location.pathname === ROUTE_PATHS.menu) {
        setTitle(getMenuPage() === 'title' ? 'shown' : 'gone');
        setChosen(null);
      }
    };
    const back = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.repeat || title !== 'gone') return;
      if (event.target instanceof Element && event.target.matches('input, select, textarea')) return;
      const open = document.querySelector<HTMLDetailsElement>('details[open]');
      event.preventDefault();
      if (open) { open.open = false; open.querySelector('summary')?.focus(); return; }
      returnToTitleScreen();
    };
    window.addEventListener('blockplay:history', syncTitle);
    window.addEventListener('keydown', back);
    return () => {
      window.removeEventListener('blockplay:history', syncTitle);
      window.removeEventListener('keydown', back);
    };
  }, [title]);
  const brand = useRef<HTMLSpanElement>(null);
  const [titleTap] = useState(() => window.matchMedia?.('(pointer: coarse)').matches ?? false);
  // Measured with the logo at its natural place, so the slide ends exactly where the header puts it.
  useLayoutEffect(() => {
    if (title !== 'shown') return;
    const node = brand.current;
    const place = () => {
      if (!node) return;
      node.style.transform = 'none';
      const { left, top, width, height } = node.getBoundingClientRect();
      node.style.removeProperty('transform');
      const { x, y, scale } = titleLogoPlacement({ left, top, width, height }, { width: window.innerWidth, height: window.innerHeight });
      node.style.setProperty('--title-x', `${x}px`);
      node.style.setProperty('--title-y', `${y}px`);
      node.style.setProperty('--title-scale', String(scale));
    };
    place();
    // The display font can arrive after the first measure and change the logo's width.
    void document.fonts?.ready.then(place);
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [title]);
  useEffect(() => { if (title !== 'shown') markTitleScreenSeen(); }, [title]);
  useEffect(() => {
    if (title === 'gone') return;
    if (title === 'leaving') {
      const timer = setTimeout(() => setTitle('gone'), TITLE_LEAVE_MS);
      return () => clearTimeout(timer);
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (!startsFromTitleScreen(event)) return;
      // Later listeners on the window still run, so this gesture starts the music, but the menu's arrow keys do not.
      event.stopPropagation();
      event.preventDefault();
      leaveTitle();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [title]);
  const leaveTitle = () => {
    if (title !== 'shown') return;
    enterMainMenu();
    playMenuSound('click');
    setTitle(current => current === 'shown' ? 'leaving' : current);
  };
  // From the title screen on, so the mode selectors open with their artwork already loaded.
  useEffect(() => { if (nextGen) preloadModeArtwork(); }, [nextGen]);
  useEffect(() => {
    prepareMenuAudio();
    document.addEventListener('visibilitychange', stopMenuHover);
    return () => { stopMenuHover(); document.removeEventListener('visibilitychange', stopMenuHover); };
  }, []);
  const hover = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' && chosen === null && !shift) playMenuSound('hover');
  };
  const focus = (event: React.FocusEvent<HTMLElement>) => {
    if (event.currentTarget.matches(':focus-visible') && chosen === null && !shift) playMenuSound('hover');
  };
  // Nothing is chosen until the player picks; the arrow keys then move through
  // the entries the way a console menu would, starting from either end
  // (left and right too, for the row of tiles).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((!event.key.startsWith('Arrow') && !(nextGen && ['Home', 'End'].includes(event.key))) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const at = items.current.findIndex(item => item === document.activeElement);
      // Header and install controls keep their native keyboard behavior.
      if (nextGen && at < 0 && document.activeElement?.closest('a,button,input,select,textarea')) return;
      event.preventDefault();
      const down = event.key === 'ArrowDown' || event.key === 'ArrowRight';
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? entries.length - 1 : at < 0 ? (down ? 0 : entries.length - 1) : (at + (down ? 1 : -1) + entries.length) % entries.length;
      items.current[next]?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextGen, entries]);
  const press = (index: number, event: React.PointerEvent<HTMLAnchorElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setRipple({ index, x: event.clientX - box.left, y: event.clientY - box.top, key: event.timeStamp });
  };
  const choose = (index: number, event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const entry = entries[index];
    if (!transitionTo(entry.route)) return;
    playMenuSound('click');
    setChosen(index);
    haptic('tap', 1, true);
  };

  const item = (index: number) => {
    const entry = entries[index];
    return <a data-ai-action={['play','single-player','store','inventory'].includes(entry.route) ? entry.route : undefined} data-ai-kind="navigate" aria-label={entry.title} key={entry.route} ref={node => { items.current[index] = node; }} href={ROUTE_PATHS[entry.route]}
      className={`game-menu-item${entry.mode ? '' : ' is-tile'}${chosen === index ? ' is-chosen' : ''}${nextGen ? ' next-gen-panel' : ''}`} data-scene={panelScene(entry.route)} style={{ '--i': index } as React.CSSProperties}
      onPointerEnter={hover} onFocus={focus}
      onPointerDown={event => press(index, event)} onClick={event => choose(index, event)}>
      {nextGen && <PanelArtwork route={entry.route} index={index} shared />}
      {ripple?.index === index && <span key={ripple.key} className="game-menu-ripple" style={{ left: ripple.x, top: ripple.y }} onAnimationEnd={() => setRipple(null)} />}
      <entry.icon size={entry.mode ? 26 : 20} />
      <span className="game-menu-copy"><strong>{entry.title}</strong><small>{entry.detail}</small>{nextGen && <span className="next-gen-enter" aria-hidden="true">{entry.mode ? 'LET’S PLAY' : 'OPEN'} <ChevronRight size={16} /></span>}</span>
      {entry.mode && <ChevronRight className="game-menu-go" size={20} aria-hidden="true" />}
    </a>;
  };

  return <div data-ai-screen={title === "gone" ? "main-menu" : undefined} data-ai-title="Main menu" className={`game-menu${arriving ? ' is-arriving' : ''}${title === 'gone' ? '' : ` is-title-${title}`}${nextGen ? ' next-gen-main' : ''}`}>
    {nextGen && <div className="next-gen-panorama" aria-hidden="true">
      <div className="mural-art">
        <span className="mural-cloud mural-cloud-west" />
        <span className="mural-cloud mural-cloud-high" />
        <span className="mural-cloud mural-cloud-east" />
        <span className="mural-haze" />
        <span className="mural-sunset" />
        <MuralSoldiers />
        <span className="mural-lamp mural-lamp-near" />
        <span className="mural-lamp mural-lamp-far" />
      </div>
    </div>}
    <Skyline />
    {title !== 'gone' && <button type="button" className="game-title" autoFocus aria-label={titleTap ? 'Tap to start' : 'Press any key to start'} onClick={leaveTitle}>
      <span className="game-title-prompt" aria-hidden="true">{titleTap ? 'TAP TO START' : 'PRESS ANY KEY'}</span>
    </button>}
    <MenuHeader className="game-menu-top" profile={profile} action={nextGen && <a className="menu-header-settings next-gen-settings" {...link('settings')} aria-label="Settings" title="Settings" onPointerEnter={hover} onFocus={focus} onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      playMenuSound('click'); link('settings').onClick(event);
    }}><Settings size={20} aria-hidden="true" /></a>}>
      <span ref={brand} className="brand game-brand"><span className="brand-mark"><span /><span /><span /></span><span className="brand-name">blockplaySG<span className="brand-dot">.</span></span></span>
    </MenuHeader>

    <main className="game-menu-main">
      {nextGen ? <>
        <h1 className="next-gen-home-heading">Main menu</h1>
        <nav className="game-menu-list next-gen-home-panels" aria-label="Main menu">
          {item(0)}{item(1)}
          <div className="next-gen-equipment" role="group" aria-label="Equipment">{item(2)}{item(3)}</div>
        </nav>
        {installable && installExpanded && <InstallCard install={install} onHide={() => { setInstallExpanded(false); installButton.current?.focus(); }} sounds={{ onPointerEnter: hover, onFocus: focus }} />}
      </> : <>
        <div className="game-menu-title"><span>1° N, 103° E · SINGAPORE</span><h1>Your neighbourhood.<br /><em>Your playground.</em></h1></div>
        <nav className="game-menu-list" aria-label="Main menu">
          <div className="game-menu-modes">{ENTRIES.map((entry, index) => entry.mode && item(index))}</div>
          <div className="game-menu-more">{ENTRIES.map((entry, index) => !entry.mode && item(index))}</div>
          {installable && !installHidden && <InstallCard install={install} onHide={hideInstall} sounds={{ onPointerEnter: hover, onFocus: focus }} />}
        </nav>
      </>}
    </main>

    <footer className="game-menu-foot">{title === "gone" && !streaming && <div className="game-menu-cast"><StreamerEntry /><CommentaryEntry /></div>}
      <span className="game-menu-tools">
        <a className="game-debug-link" {...link('debug', true)} onPointerEnter={hover} onFocus={focus} onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          playMenuSound('click'); link('debug', true).onClick(event);
        }}><Wrench size={13} /> Debug</a>
        <a className="game-debug-link game-roster-link" {...link('roster')} onPointerEnter={hover} onFocus={focus} onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          playMenuSound('click'); link('roster').onClick(event);
        }}><Trophy size={13} aria-hidden="true" /> The Pros</a>
        {/* The ` key opens the console on a keyboard; a phone has only this. */}
        <button type="button" className="game-debug-link game-console-link" aria-label="Console" onPointerEnter={hover} onFocus={focus} onClick={() => { playMenuSound('click'); setConsoleOpen(true); }}><Terminal size={13} aria-hidden="true" /><span>Console</span></button>
      </span>
      {!nextGen && <span className="game-menu-hint"><kbd>↑</kbd><kbd>↓</kbd> choose · <kbd>Enter</kbd> select</span>}
      <span className="game-menu-edition">
        <span className="game-update-control">
          <button ref={updateButton} type="button" className={`game-install game-update-check${nextGen ? ' next-gen-install' : ''}`} disabled={install.updateCheck === 'checking'} onPointerEnter={hover} onFocus={focus} onClick={() => {
            playMenuSound('click'); void pwa.checkForUpdates();
          }}><RefreshCw size={13} aria-hidden="true" />{install.updateCheck === 'checking' ? 'Checking…' : 'Check for updates'}</button>
          <UpdateFeedback status={install.updateCheck} trigger={updateButton} />
        </span>
        {nextGen && installable ? <button ref={installButton} className="game-install next-gen-install" aria-expanded={install.canInstall ? undefined : installExpanded} onPointerEnter={hover} onFocus={focus} onClick={() => {
          playMenuSound('click');
          if (install.canInstall) void pwa.install(); else setInstallExpanded(open => !open);
        }}><Download size={13} /> {install.openInApp ? 'App info' : 'Install'}</button> : install.canInstall && installHidden && <button className="game-install" onPointerEnter={hover} onFocus={focus} onClick={() => { playMenuSound('click'); void pwa.install(); }}><Download size={13} /> Install</button>}
        {!nextGen && <span>SG / 2026 — PROTOTYPE 01</span>}
      </span>
    </footer>
  </div>;
}
