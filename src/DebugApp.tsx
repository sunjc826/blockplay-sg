import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Backpack, Box, Camera, Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Crosshair, Download, Footprints, Globe2, Link2, Map as MapIcon, MessageSquare, PanelLeft, Users, X } from 'lucide-react';
import StreetView from './components/StreetView';
import LevelReview from './components/LevelReview';
import MarinaGame from './components/MarinaGame';
import FpsGame from './components/FpsGame';
import ExpeditionGame from './components/ExpeditionGame';
import LanLobby from './components/LanLobby';
import type { WorldZoneId } from './game/world-zones';
import { getFpsDistrict } from './game/fps-districts';
import type { LanSession } from './game/lan-peer';
import ArmoryShop from './components/ArmoryShop';
import ArmorySettings from './components/ArmorySettings';
import BotGallery from './components/BotGallery';
import { useArmory } from './game/use-armory';
import RegionGame from './components/RegionGame';
import SingaporeMap from './components/SingaporeMap';
import { hasRegionGame } from './game/region-selection';
import { locations, type Location } from './data/locations';
import { REGIONS } from './game/regions';
import { IS_STATIC_SITE, HAS_LAN_SERVER } from './lib/deployment';
import { pwa, usePwa } from './lib/pwa';
import { DEBUG_WORKSPACE_KEY, debugWorkspaceUrl, readDebugWorkspace, type DebugTool, type DebugWorkspace } from './lib/debug-workspace';
import { requestLeave } from './lib/navigation-guard';
import { useModalFocus } from './lib/use-modal-focus';
import { clampSize, dragResize, storeSize, storedSize } from './lib/drag-resize';
import { useBuildStamp } from './lib/build-stamp';
import './debug-workspace.css';

const NAV_WIDTH = 208, NAV_MIN = 150, NAV_MAX = 420, NAV_RAIL = 52;

export default function DebugApp() {
  const [workspace, setWorkspace] = useState(() => { let saved: string | null = null; try { saved = localStorage.getItem(DEBUG_WORKSPACE_KEY); } catch { /* Preferences are optional. */ } return readDebugWorkspace(window.location.search, saved); });
  const { tool, asset: assetId } = workspace;
  const location = locations.find(place => place.id === workspace.district)!;
  const reviewOpen = tool === 'maps' || tool === 'models', expeditionOpen = tool === 'world', fpsOpen = tool === 'fps';
  const [navOpen, setNavOpen] = useState(false), [focus, setFocus] = useState(() => { try { return localStorage.getItem('blockplay.debug.focus') === 'true'; } catch { return false; } });
  // The tools column: its width is dragged, and it folds to a rail of icons. Both are remembered in this browser.
  const [navWidth, setNavWidth] = useState(() => clampSize(storedSize('blockplay.debug.nav-width', NAV_WIDTH) ?? NAV_WIDTH, NAV_MIN, NAV_MAX));
  const [navFolded, setNavFolded] = useState(() => { try { return localStorage.getItem('blockplay.debug.nav-folded') === 'true'; } catch { return false; } });
  const workspaceNode = useRef<HTMLElement>(null);
  const foldNav = (folded: boolean) => { setNavFolded(folded); try { localStorage.setItem('blockplay.debug.nav-folded', String(folded)); } catch { /* Optional. */ } };
  const sizeNav = (width: number) => { const next = clampSize(width, NAV_MIN, NAV_MAX); setNavWidth(next); storeSize('blockplay.debug.nav-width', next); };
  /** Dragging well inside the minimum folds the column; dragging back out unfolds it. */
  const navBeforeDrag = useRef(NAV_WIDTH);
  const dragNav = (x: number) => { const width = x - (workspaceNode.current?.getBoundingClientRect().left ?? 0); if (width < NAV_MIN - 50) { foldNav(true); sizeNav(navBeforeDrag.current); } else { foldNav(false); sizeNav(width); } };
  const navColumn = navFolded ? NAV_RAIL : navWidth;
  const [expeditionStart, setExpeditionStart] = useState<WorldZoneId>(workspace.district);
  const [destination, setDestination] = useState<WorldZoneId | undefined>();
  const [arena, setArena] = useState<{ session: LanSession; botCount: number; composition: string } | undefined>();
  const lanSession = useRef<LanSession | null>(null), navigationButton = useRef<HTMLButtonElement>(null);
  useEffect(() => () => { lanSession.current?.close(); }, []);
  const armory = useArmory();
  const [dialog, setDialog] = useState<'about' | 'privacy' | 'terms' | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  useModalFocus(modal, !!dialog, () => setDialog(null));
  const install = usePwa();
  useEffect(() => { try { localStorage.setItem(DEBUG_WORKSPACE_KEY, JSON.stringify(workspace)); } catch { /* Core tools still work without preferences. */ } }, [workspace]);
  const closeNav = () => { if (navOpen) { setNavOpen(false); navigationButton.current?.focus(); } };
  const applyWorkspace = (next: DebugWorkspace) => {
    if (next.tool !== tool || next.district !== workspace.district) { lanSession.current?.close(); lanSession.current = null; setArena(undefined); }
    if (next.tool === 'world' && tool !== 'world') { setExpeditionStart(next.district); setDestination(undefined); }
    window.history.replaceState(window.history.state, '', debugWorkspaceUrl(next, window.location.search) + window.location.hash);
    setWorkspace(next); closeNav();
  };
  const changeWorkspace = (next: DebugWorkspace) => {
    if (JSON.stringify(next) === JSON.stringify(workspace)) { closeNav(); return; }
    requestLeave(() => applyWorkspace(next));
  };
  const chooseLocation = (next: Location) => { if (expeditionOpen) { setDestination(next.id); closeNav(); return; } changeWorkspace({ ...workspace, district: next.id }); };
  const openTool = (next: DebugTool) => changeWorkspace({ ...workspace, tool: next });
  const openFps = () => openTool('fps'), openLobby = () => openTool('arena');
  const launchArena = (session: LanSession, bots: number, squad: 'mixed' | 'assault' | 'tank' | 'sniper' | 'heavy') => {
    lanSession.current?.close(); lanSession.current = session; setArena({ session, botCount: bots, composition: squad });
    setWorkspace(current => ({ ...current, tool: 'fps', district: 'marina-bay' })); closeNav();
  };
  // Grouped by what the tool is for. The order is also the Alt+number shortcut, so it stays put.
  const tools = [
    { id: 'maps', group: 'Review', label: 'Level review', detail: 'Layouts and discussions', icon: MapIcon },
    { id: 'models', group: 'Review', label: '3D model review', detail: 'Surfaces and design intent', icon: Box },
    { id: 'walk', group: 'Playtest', label: 'Walk / drive', detail: 'Explore the selected district', icon: Footprints },
    { id: 'fps', group: 'Playtest', label: 'FPS playtest', detail: 'Weapons, targets and vehicles', icon: Crosshair },
    { id: 'world', group: 'Playtest', label: 'Open world', detail: `${REGIONS.length} connected districts`, icon: Globe2 },
    { id: 'arena', group: 'Playtest', label: HAS_LAN_SERVER ? 'LAN arena' : 'Solo arena', detail: HAS_LAN_SERVER ? 'Local multiplayer and bots' : 'Practice against bots', icon: Users },
    { id: 'armory', group: 'Reference', label: 'Equipment', detail: 'Loadout and progression', icon: Backpack },
    { id: 'street', group: 'Reference', label: 'Street View', detail: IS_STATIC_SITE ? 'Unavailable in this build' : 'Real-world reference', icon: Camera },
    { id: 'bots', group: 'Reference', label: 'Bot gallery', detail: 'Named bots, their skill and what they say', icon: MessageSquare },
  ] as const;
  const shownTool = arena ? 'arena' : tool;
  const activeTool = tools.find(item => item.id === shownTool)!;
  // The district means nothing to a model or to the arena lobby, so the picker is not offered there.
  const districtShown = tool !== 'models' && tool !== 'bots' && shownTool !== 'arena';
  const stepDistrict = (by: number) => { const at = locations.findIndex(item => item.id === location.id); chooseLocation(locations[(at + by + locations.length) % locations.length]); };
  const toggleFocus = () => { setFocus(!focus); try { localStorage.setItem('blockplay.debug.focus', String(!focus)); } catch { /* Optional. */ } };
  const [copied, setCopied] = useState(false);
  const copyLink = () => { void navigator.clipboard?.writeText(window.location.href).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600); }, () => { /* The address bar still has it. */ }); };
  const build = useBuildStamp();
  // Alt shortcuts, so the games keep every plain key. They are read through a ref to see the latest state.
  const shortcut = useRef<(event: KeyboardEvent) => void>(() => { /* Set below. */ });
  shortcut.current = event => {
    if (!event.altKey || event.ctrlKey || event.metaKey || dialog) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, [contenteditable=true]')) return;
    const digit = /^Digit([1-9])$/.exec(event.code);
    if (digit) { const next = tools[Number(digit[1]) - 1]; if (!(next.id === 'street' && IS_STATIC_SITE)) { event.preventDefault(); openTool(next.id); } }
    else if ((event.code === 'BracketLeft' || event.code === 'BracketRight') && districtShown && !expeditionOpen) { event.preventDefault(); stepDistrict(event.code === 'BracketLeft' ? -1 : 1); }
    else if (event.code === 'Backslash') { event.preventDefault(); if (focus) toggleFocus(); else foldNav(!navFolded); }
    else if (event.code === 'KeyF') { event.preventDefault(); toggleFocus(); }
  };
  useEffect(() => { const onKey = (event: KeyboardEvent) => shortcut.current(event); window.addEventListener('keydown', onKey, true); return () => window.removeEventListener('keydown', onKey, true); }, []);

  return <div className={`app-shell debug-shell ${focus ? 'debug-focus' : ''}`} data-debug-tool={tool} onKeyDown={e => { if (e.key === 'Escape' && navOpen) closeNav(); }}>
    <a className="debug-skip" href="#debug-experience">Skip to workspace</a>
    <header className="debug-header">
      <a className="debug-brand" href="/" onClick={e => { e.preventDefault(); requestLeave(() => window.location.assign('/')); }} aria-label="blockplaySG game menu">blockplaySG<span>.</span></a>
      <div className="debug-heading"><span>Debug</span><h1>{activeTool.label}</h1></div>
      {districtShown && <div className="debug-district">
        <label htmlFor="debug-district">{expeditionOpen ? 'Travel to' : 'District'}</label>
        {!expeditionOpen && <button className="debug-step" onClick={() => stepDistrict(-1)} aria-label="Previous district" title="Previous district · Alt+["><ChevronLeft size={15} /></button>}
        <select id="debug-district" aria-label={expeditionOpen ? 'Travel destination' : 'Review district'} value={expeditionOpen ? destination ?? location.id : location.id} onChange={e => chooseLocation(locations.find(item => item.id === e.target.value)!)}>{locations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        {!expeditionOpen && <button className="debug-step" onClick={() => stepDistrict(1)} aria-label="Next district" title="Next district · Alt+]"><ChevronRight size={15} /></button>}
      </div>}
      <div className="debug-header-actions">
        <span className="debug-build" title={build.detail}>{build.label}</span>
        <button className="debug-copy-link" onClick={copyLink} aria-label="Copy a link to this view" title="Copy a link to this view">{copied ? <Check size={15} /> : <Link2 size={15} />}<span aria-live="polite">{copied ? 'Copied' : ''}</span></button>
        {install.canInstall && <button onClick={() => { void pwa.install(); }} aria-label="Install app" title="Install app"><Download size={15} /></button>}
        <button className="debug-focus-button" aria-pressed={focus} onClick={toggleFocus} aria-label={focus ? 'Show the tools column' : 'Hide the tools column'} title={`${focus ? 'Show' : 'Hide'} the tools column · Alt+F`}><PanelLeft size={15} /></button>
        <button ref={navigationButton} className="debug-mobile-menu" aria-expanded={navOpen} aria-controls="debug-navigation" aria-label={`Tools, ${activeTool.label} open`} onClick={() => setNavOpen(!navOpen)}><PanelLeft size={16} />{activeTool.label}</button>
        <a className="debug-game-link" href="/" onClick={e => { e.preventDefault(); requestLeave(() => window.location.assign('/')); }}>Play <ArrowUpRight size={14} /></a>
      </div>
    </header>
    <main className="debug-main">
      <section ref={workspaceNode} className="workspace" aria-label="Debug workspace" style={{ '--debug-nav': `${navColumn}px` } as CSSProperties}>
        <aside id="debug-navigation" className={`sidebar debug-navigation ${navOpen ? 'is-open' : ''} ${navFolded ? 'is-folded' : ''}`} onKeyDown={e => { if (e.key === 'Escape') closeNav(); }}>
          <div className="debug-nav-heading"><span>Tools</span><button className="debug-nav-fold" onClick={() => foldNav(!navFolded)} aria-expanded={!navFolded} aria-controls="debug-navigation" aria-label={navFolded ? 'Expand tools' : 'Collapse tools to icons'} title={`${navFolded ? 'Expand tools' : 'Collapse to icons'} · Alt+\\`}>{navFolded ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}</button><button className="debug-mobile-close" onClick={closeNav} aria-label="Close tools"><X size={16} /></button></div>
          <nav className="mode-list" aria-label="Debug tools">{tools.map(({ id, group, label, detail, icon: Icon }, i) => <Fragment key={id}>
            {group !== tools[i - 1]?.group && <span className="debug-tool-group">{group}</span>}
            <button data-tool={id} disabled={id === 'street' && IS_STATIC_SITE} className={`mode-card ${shownTool === id ? 'selected' : ''}`} aria-pressed={shownTool === id} title={`${navFolded ? `${label} · ` : ''}${detail} · Alt+${i + 1}`} aria-label={navFolded ? label : undefined} onClick={() => openTool(id)}><Icon size={16} /><strong>{label}</strong><kbd aria-hidden="true">{i + 1}</kbd></button>
          </Fragment>)}</nav>
          {districtShown && <details className="debug-overview"><summary>Island overview</summary><SingaporeMap selected={location} onSelect={chooseLocation} expedition={expeditionOpen} destination={destination} /></details>}
          <details className="debug-resources"><summary>Galleries and help</summary><a href="/prop-designs" onClick={e => { e.preventDefault(); requestLeave(() => window.location.assign('/prop-designs')); }}>Street props ↗</a><a href="/faction-designs?study=weapons" onClick={e => { e.preventDefault(); requestLeave(() => window.location.assign('/faction-designs?study=weapons')); }}>Weapon studies ↗</a><a href="/faction-designs" onClick={e => { e.preventDefault(); requestLeave(() => window.location.assign('/faction-designs')); }}>Operator studies ↗</a><button onClick={() => setDialog('about')}>About & controls</button><button onClick={() => setDialog('privacy')}>Privacy</button><button onClick={() => setDialog('terms')}>Terms</button></details>
          <dl className="debug-keys" aria-label="Keyboard shortcuts, all with Alt"><dt><kbd>Alt</kbd> <kbd>1</kbd>–<kbd>9</kbd></dt><dd>Tool</dd><dt><kbd>Alt</kbd> <kbd>[</kbd> <kbd>]</kbd></dt><dd>District</dd><dt><kbd>Alt</kbd> <kbd>{'\\'}</kbd></dt><dd>Fold tools</dd><dt><kbd>Alt</kbd> <kbd>F</kbd></dt><dd>Focus</dd></dl>
        </aside>
        <div className="debug-nav-resizer" role="separator" aria-orientation="vertical" aria-label="Resize tools column" aria-valuemin={NAV_MIN} aria-valuemax={NAV_MAX} aria-valuenow={navColumn} tabIndex={0} title="Drag to resize · double-click to collapse"
          onPointerDown={e => { navBeforeDrag.current = navWidth; dragResize(e, dragNav); }} onDoubleClick={() => foldNav(!navFolded)}
          onKeyDown={e => { if (e.key === 'Enter') foldNav(!navFolded); else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (navFolded) { if (e.key === 'ArrowRight') foldNav(false); } else if (e.key === 'ArrowLeft' && navWidth <= NAV_MIN) foldNav(true); else sizeNav(navWidth + (e.key === 'ArrowRight' ? 16 : -16)); } }} />
        <div className="debug-work-area">
        <div className="experience" id="debug-experience" tabIndex={-1}>

          {reviewOpen ? <LevelReview key={tool === 'models' ? assetId : location.id} district={location.id} assetId={tool === 'models' ? assetId : undefined} onAssetChange={asset => changeWorkspace({ ...workspace, asset })} onWorkspaceChange={next => openTool(next)} /> : expeditionOpen ? <ExpeditionGame initialZone={expeditionStart} destination={destination} onZoneChange={zone => setWorkspace(current => ({ ...current, district: zone }))} profile={armory.profile} onVendorPurchase={armory.buyFromVendor} onConsume={armory.consume} onRentalTime={armory.advanceRentalTime} onElimination={armory.awardElimination} onExit={openFps} suspended={dialog !== null || install.updateReady || navOpen} /> : tool === 'arena' ? <LanLobby onLaunch={launchArena} onBack={openFps} /> : tool === 'bots' ? <BotGallery /> : tool === 'armory' ? <><ArmoryShop store={armory} rangeLabel={getFpsDistrict(location.id).label} onEnterRange={openFps} /><ArmorySettings store={armory} /></> : fpsOpen ? <FpsGame key={arena?.session.id || "practice"} region={location.id} onRegionChange={zone => changeWorkspace({ ...workspace, district: zone })} arena={arena} onLeaveArena={openLobby} profile={armory.profile} onReward={armory.award} onElimination={armory.awardElimination} onConsume={armory.consume} onRentalTime={armory.advanceRentalTime} onOpenShop={() => openTool('armory')} suspended={dialog !== null || install.updateReady || navOpen} /> : tool === 'walk' && hasRegionGame(location.id) ? (location.id === 'marina-bay' ? <MarinaGame key={location.id} /> : <RegionGame key={location.id} region={location.id} />) : <>
          <div className="viewport"><StreetView key={location.id} location={location} /></div>
          </>}
        </div>
        </div>
      </section>
    </main>

    {dialog && <div className="modal-backdrop" onClick={() => setDialog(null)}><dialog ref={modal} open aria-modal="true" aria-labelledby="dialog-title" onCancel={() => setDialog(null)} onClick={event => event.stopPropagation()}><button autoFocus className="icon-button modal-close" aria-label="Close dialog" onClick={() => setDialog(null)}><X size={20} /></button>
      <span className="eyebrow">blockplaySG / SINGAPORE</span><h2 id="dialog-title">{dialog === 'about' ? 'The whole island deserves to be playable.' : dialog === 'privacy' ? 'Privacy' : 'Prototype terms'}</h2>
      {dialog === 'about' ? <><p>Singapore is more than its postcards. blockplaySG explores the places we know through playable 3D scenes.</p><p>Twenty-four districts are walkable and driveable: a waterfront with gardens and landmarks, a city core of towers and riverfront streets, a heritage estate with an elevated station, shophouse lanes under lanterns, a domed mosque above a palm mall, a garden lake with a pagoda across a causeway, a glazed dome with water falling through it, an eating strip in front of a reservoir, a town built around its waterway, a cruise quay under a cable line, a resort island reached by one boardwalk, terraces down close-set numbered lanes, a tank farm and dry dock where the island runs out, a causeway north across the strait, a round market beside a community hub, a mosaic dragon over its sand pit, a forested ridge with an old rail line beneath it, a canal let out into a meandering river, a shopping boulevard under rain trees, Yishun’s market, elevated MRT and pond park, Little India’s market and painted lanes, Katong/Joo Chiat’s pastel terraces and sheltered five-foot ways, Pulau Ubin’s village jetty, quarry and wetland boardwalk, and the Botanic Gardens’ hills, Palm Valley and two lakes. Geography is compressed and authored, not reconstructed or surveyed. Reviewed photographs inform selected landmark and streetscape features in the original nineteen districts. Marina Bay’s hotel atrium also draws on published architectural photographs. Yishun, Little India, Katong/Joo Chiat and Pulau Ubin are later schematic additions. Yishun’s exaggerated high-threat combat preset is a fictional joke. The September 2026 pass corrects misleading landmarks and sectors; many connecting streets remain schematic.</p><p>Collect each region’s orange stamps on foot or in the car. Live Street View remains available separately. Luna powers Marina’s optional Change the adventure companion, with GPT-Live-1 for voice. Educational text/voice guides in Marina Bay, Raffles Place and Queenstown offer source-linked facts and reflection questions without changing your progress; the twenty later districts have no reviewed learning cards yet, so they show no guide. Objective changes remain Marina-only. Movement, collisions and stamp collection stay local; exploring alone makes no model calls.</p><p>blockplaySG installs as an app: use <strong>Install</strong> in the header, or Share → Add to Home Screen on iPhone. An installed copy keeps the game itself on your device, so districts you have already opened still play without a network; the optional companion needs one.</p><p>Each region’s FPS mode adds a target exercise, an equipment shop, XP progression and driveable/flyable vehicles on its selected map. FPS and vehicle sessions support immersive fullscreen, with an expanded-view fallback when fullscreen is unavailable. No live map or model requests are made during FPS play. On a touchscreen every 3D mode draws twin thumb sticks and on-screen actions over the scene; the left stick is analog and the trigger can be held and slid to keep aiming.</p></> : dialog === 'privacy' ? <><p>This prototype has no user accounts or analytics. Connected level review boards use private Cloudflare storage. Stamps and conversation history stay in memory and reset when you reset the region, leave its game mode, switch regions, or reload. Switching between Walk and Drive within a region preserves stamps. Map and 3D model review pins and comment threads are cached in browser local storage. Connecting a private cloud review board uploads and syncs these threads to Cloudflare; anyone with its collaboration link can read and edit them. Disconnecting leaves both the cloud history and browser copy intact. Exported review files can also be shared manually, and published developer notes ship with the app. Your demo armory wallet, XP, permanent unlocks and equipped loadout are saved in this browser’s local storage. Clearing site data removes them. Installing the app, or simply visiting it, stores the game’s own files — code, scenes, models and voice lines — in a browser cache so it opens offline; that cache holds no game progress and is cleared with site data or by uninstalling. There are no real payments or account synchronization. Using Marina’s companion sends your request and game-state snapshot to OpenAI. Starting the microphone sends audio to OpenAI and plays an AI-generated voice; Stop ends the session. The app does not save microphone recordings or conversation history to a database.</p><p>Each region builds its game geometry locally in your browser. Live Street View connects your browser to Google, which processes connection and usage data under its <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>. Your hosting provider may also retain standard access logs.</p></> : <><p>blockplaySG is an experimental hackathon prototype, provided as available. Its game maps are stylized interpretations with approximate or fictional layouts, not navigation tools. Marina FPS has no affiliation to the Singapore Armed Forces.</p><p>The owner confirmed permission for the saved imagery used as reference and in the earlier depth experiment; its source credits are preserved with those assets. Soldier figures are built from MakeHuman’s CC0 base mesh, skins, eyes, hair and clothes; the tactical vest, KZ45 helmet, patrol cap and fishing hat are by Mindfront, shared under CC BY through the <a href="https://static.makehumancommunity.org/assets/assetpacks.html" target="_blank" rel="noreferrer">MakeHuman asset repository</a>. The separate live Street View mode uses Google's official viewer. Google Maps features are also subject to <a href="https://www.google.com/help/terms_maps/" target="_blank" rel="noreferrer">Google Maps / Google Earth Additional Terms of Service</a> and the <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google Privacy Policy</a>.</p></>}
    </dialog></div>}
  </div>;
}
