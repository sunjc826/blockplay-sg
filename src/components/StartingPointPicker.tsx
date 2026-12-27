import { useStreamerActive } from './StreamerMode';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Crosshair, MapPin } from 'lucide-react';
import { locations, type Location } from '../data/locations';
import { hardpointArena } from '../game/hardpoint';
import { STORY_NAMES, TDM_AREAS, matchRules, type MatchStory, type TeamDeathmatchArea } from '../game/arena-match';
import type { ZoneSector } from '../game/zone-sectors';
import { getWorldZone, type WorldZoneId } from '../game/world-zones';
import { playMenuSound, prepareMenuAudio, stopMenuHover } from '../lib/menu-audio';
import { reducedMotion } from '../lib/route-transition';
import { LADDER_RULES } from '../game/weapon-ladder';
import './starting-point-picker.css';

// A schematic island: downtown is expanded so its districts have useful hit
// areas. These are game regions, not administrative or surveyed boundaries.
const CENTRES: Record<WorldZoneId, readonly [number, number]> = {
  tuas: [125, 365], 'jurong-lake': [260, 310], 'bukit-timah': [365, 275],
  woodlands: [355, 155], yishun: [495, 155], 'upper-thomson': [475, 250],
  bishan: [585, 260], 'toa-payoh': [590, 335], punggol: [710, 195],
  tampines: [795, 295], changi: [910, 285], geylang: [730, 370],
  'katong-joo-chiat': [845, 400], queenstown: [380, 395], orchard: [490, 375],
  'little-india': [585, 405], 'kampong-glam': [670, 415], chinatown: [515, 460],
  'raffles-place': [610, 485], 'marina-bay': [720, 480], harbourfront: [405, 480],
  sentosa: [430, 560], 'pulau-ubin': [870, 115], 'botanic-gardens': [432, 332],
};
const COAST = 'M65 400 L83 330 125 305 160 245 218 228 250 180 290 175 315 115 360 98 408 125 450 105 510 122 550 155 605 158 650 184 705 150 755 177 795 210 858 215 915 233 950 275 965 335 930 390 870 440 810 455 770 505 720 535 665 520 620 532 570 515 515 512 470 530 420 515 370 518 340 472 285 455 250 428 190 447 145 420 102 435 Z';
const OFFSHORE: Partial<Record<WorldZoneId, string>> = {
  sentosa: 'M350 552 L395 537 435 543 478 559 501 578 475 594 430 584 390 591 354 577 Z',
  'pulau-ubin': 'M798 113 L822 87 860 91 884 78 924 94 946 116 920 139 880 141 851 130 820 138 Z',
};

/** Clip each cell against the perpendicular bisectors of the other centres. */
function regionCell(id: WorldZoneId) {
  const [x, y] = CENTRES[id];
  let polygon = [[0, 0], [1000, 0], [1000, 620], [0, 620]];
  for (const other of locations) {
    if (other.id === id || OFFSHORE[other.id]) continue;
    const [ox, oy] = CENTRES[other.id], nx = ox - x, ny = oy - y;
    const edge = (ox * ox + oy * oy - x * x - y * y) / 2;
    const distance = ([px, py]: number[]) => px * nx + py * ny - edge;
    const next: number[][] = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length];
      const da = distance(a), db = distance(b);
      if (da <= 0) next.push(a);
      if ((da <= 0) !== (db <= 0)) {
        const t = da / (da - db);
        next.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      }
    }
    polygon = next;
  }
  return `M${polygon.map(point => point.map(n => n.toFixed(2)).join(' ')).join(' L')} Z`;
}
const CELLS = Object.fromEntries(locations.map(place => [place.id, OFFSHORE[place.id] ?? regionCell(place.id)]));
const LABELS: Partial<Record<WorldZoneId, string[]>> = {
  'upper-thomson': ['Upper', 'Thomson'], 'jurong-lake': ['Jurong Lake'],
  'bukit-timah': ['Bukit Timah'], 'katong-joo-chiat': ['Katong /', 'Joo Chiat'],
  'little-india': ['Little', 'India'], 'kampong-glam': ['Kampong', 'Glam'],
  'raffles-place': ['Raffles', 'Place'], 'marina-bay': ['Marina', 'Bay'],
};

/** Matches the push-in in starting-point-picker.css. */
const DEPLOY_MS = 300;

type Props = {
  mode: 'training' | 'world' | 'team-deathmatch' | 'hardpoint' | 'stock-take' | 'weapon-ladder' | 'free-for-all';
  /** Whose match it is, in the arena modes. */
  story?: MatchStory;
  initial: WorldZoneId;
  options: readonly Location[];
  /** The arena to open on, in the arena modes: the one played last. */
  initialArea?: string;
  back: React.ReactNode;
  /** `area` is the arena chosen, in the arena modes. */
  onDeploy: (id: WorldZoneId, area?: string) => void;
};

const short = (area: TeamDeathmatchArea) => area.name.split(' · ')[1] ?? area.name;
/**
 * The second step of choosing an arena: the district on its own, with each of its arenas drawn where it lies.
 * North is up. The named sectors behind are only there to say which part of the district an arena is in.
 */
function DistrictArenas({ district, areas, sectors, chosen, onChoose }: { district: string; areas: readonly TeamDeathmatchArea[]; sectors: readonly ZoneSector[]; chosen: string; onChoose: (id: string) => void }) {
  const boxes = [...sectors.map(s => s.bounds), ...areas.map(a => a.bounds)];
  const minX = Math.min(...boxes.map(b => b.minX)), maxX = Math.max(...boxes.map(b => b.maxX)), minZ = Math.min(...boxes.map(b => b.minZ)), maxZ = Math.max(...boxes.map(b => b.maxZ));
  const pad = Math.max(maxX - minX, maxZ - minZ) * .05, width = maxX - minX + pad * 2, unit = width / 100;
  const size = (b: { minX: number; maxX: number; minZ: number; maxZ: number }) => (b.maxX - b.minX) * (b.maxZ - b.minZ);
  const named = new Set([...sectors].sort((a, b) => size(b.bounds) - size(a.bounds)).slice(0, 9).map(s => s.id));
  const keyboard = (event: React.KeyboardEvent<SVGGElement>, id: string) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!event.repeat) { playMenuSound('click'); onChoose(id); } return; }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const next = areas[(areas.findIndex(a => a.id === id) + (event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1) + areas.length) % areas.length];
    event.currentTarget.ownerSVGElement?.querySelector<SVGGElement>(`[data-start-arena="${next.id}"]`)?.focus({ preventScroll: true });
  };
  return <svg className="starting-district" viewBox={`${minX - pad} ${minZ - pad} ${width} ${maxZ - minZ + pad * 2}`} role="group" aria-label={`Arenas in ${district}. Use arrow keys to browse and Enter or Space to select.`}>
    <rect x={minX} y={minZ} width={maxX - minX} height={maxZ - minZ} className="starting-district-ground" strokeWidth={unit * .3} />
    {[...sectors].sort((a, b) => size(b.bounds) - size(a.bounds)).map(s => <g key={s.id} className="starting-sector">
      <rect x={s.bounds.minX} y={s.bounds.minZ} width={s.bounds.maxX - s.bounds.minX} height={s.bounds.maxZ - s.bounds.minZ} strokeWidth={unit * .15} />
      {named.has(s.id) && s.name.length * unit * 1.2 <= (s.bounds.maxX - s.bounds.minX) * 1.3 && <text x={(s.bounds.minX + s.bounds.maxX) / 2} y={s.bounds.minZ + unit * 3} textAnchor="middle" fontSize={unit * 1.9}>{s.name}</text>}
    </g>)}
    {/* Largest first, so an arena inside a larger one stays on top and can be picked. A large arena is named in its corner, clear of the ones inside it. */}
    {[...areas].sort((a, b) => size(b.bounds) - size(a.bounds)).map(area => {
      const b = area.bounds, active = area.id === chosen, large = area.size === 'large', cx = large ? b.minX + unit * 11 : (b.minX + b.maxX) / 2, cz = large ? b.minZ + unit * 7 : (b.minZ + b.maxZ) / 2;
      return <g key={area.id} role="button" tabIndex={0} aria-pressed={active} aria-label={`${short(area)}, ${large ? 'large arena, 8 against 8' : 'arena'}`} data-start-arena={area.id} className={`starting-arena${active ? ' is-selected' : ''}${large ? ' is-large' : ''}`}
        onClick={() => onChoose(area.id)} onKeyDown={event => keyboard(event, area.id)}>
        <title>{short(area)}</title>
        <rect x={b.minX} y={b.minZ} width={b.maxX - b.minX} height={b.maxZ - b.minZ} rx={unit} strokeWidth={unit * (active ? .7 : .4)} />
        <text x={cx} y={cz} textAnchor="middle" dominantBaseline="middle" fontSize={unit * 2.6}>{[...short(area).split(' '), ...(large ? ['8 v 8'] : [])].map((word, i, all) => <tspan key={i} x={cx} dy={i ? unit * 3.2 : -(all.length - 1) * unit * 1.6}>{word}</tspan>)}</text>
      </g>;
    })}
    <text x={maxX} y={minZ - pad * .3} textAnchor="end" fontSize={unit * 1.7} className="starting-district-north">NORTH ↑</text>
  </svg>;
}

export default function StartingPointPicker({ mode, story, initial, initialArea, options, back, onDeploy }: Props) {
  const [selected, setSelected] = useState(initial);
  /** Arena modes choose in two steps: a district on the island, then one of that district's arenas on its own map. */
  const [stage, setStage] = useState<'island' | 'district'>('island');
  const [arenaId, setArenaId] = useState(initialArea);
  const [sectors, setSectors] = useState<Record<string, readonly ZoneSector[]> | null>(null);
  const [districtView, setView] = useState<'map' | 'list'>(() => window.matchMedia('(max-width: 760px)').matches ? 'list' : 'map');
  const [query, setQuery] = useState('');
  const matches = options.filter(option => `${option.name} ${option.district}`.toLowerCase().includes(query.toLowerCase().trim()));
  const clip = useId();
  const arenas = mode !== 'training' && mode !== 'world';
  const modeLabel = (story ? `${STORY_NAMES[story].toUpperCase()} · ` : '') + (mode === 'hardpoint' ? 'HARDPOINT' : mode === 'free-for-all' ? 'FREE FOR ALL' : mode === 'stock-take' ? 'STOCK TAKE' : mode === 'weapon-ladder' ? 'WEAPON LADDER' : 'TEAM DEATHMATCH');
  const streaming = useStreamerActive();
  const view = streaming ? 'list' : arenas ? 'map' : districtView;
  const mapRegions = arenas ? locations : options;
  const availableRegions = new Set(options.map(option => option.id));
  const training = mode === 'training';
  const arenasIn = (id: WorldZoneId) => TDM_AREAS.filter(area => area.region === id);
  const arenaName = (option: Location) => arenasIn(option.id).map(short).join(', ');
  const optionDetail = (option: Location) => arenas ? arenaName(option) : training ? option.district : `${getWorldZone(option.id).risk} threat`;
  const viewport = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const [deploying, setDeploying] = useState(false);
  const deployTimer = useRef(0);
  useEffect(() => () => clearTimeout(deployTimer.current), []);
  const place = options.find(option => option.id === selected) ?? options[0];
  const zone = getWorldZone(place.id);
  const districtArenas = arenas ? arenasIn(place.id) : [];
  const arena = districtArenas.find(area => area.id === arenaId) ?? districtArenas[0];
  /** One arena, or one already picked: the button loads it. Otherwise it opens the district to choose. */
  const ready = !arenas || stage === 'district' || districtArenas.length < 2 || districtArenas.some(area => area.id === arenaId);
  const openDistrict = (id: WorldZoneId) => { if (id !== place.id) setArenaId(undefined); setSelected(id); if (arenas) setStage('district'); };
  const controls = mode === 'hardpoint' && arena ? hardpointArena(arena.id)?.sites : undefined;
  const index = options.findIndex(option => option.id === place.id);
  const step = (direction: number) => {
    if (stage === 'district' && arena) { setArenaId(districtArenas[(districtArenas.indexOf(arena) + direction + districtArenas.length) % districtArenas.length].id); return; }
    setArenaId(undefined); setSelected(options[(index + direction + options.length) % options.length].id);
  };
  // The district maps' background is only wanted once a district is opened; fetch it while the island is on screen.
  useEffect(() => { if (arenas) void import('../data/region-sectors').then(data => setSectors(data.REGION_SECTORS)); }, [arenas]);

  useEffect(() => {
    prepareMenuAudio();
    document.addEventListener('visibilitychange', stopMenuHover);
    return () => { stopMenuHover(); document.removeEventListener('visibilitychange', stopMenuHover); };
  }, []);

  // The map pushes in on the chosen district, then hands over to the loading screen.
  const deploy = () => {
    if (deploying) return;
    if (arenas && !ready) { playMenuSound('click'); setStage('district'); return; }
    if (arenas || reducedMotion()) { onDeploy(place.id, arena?.id); return; }
    // From the map's own coordinates, as a narrow map hides its pins.
    const toScreen = viewport.current?.querySelector('svg')?.getScreenCTM();
    const box = main.current?.getBoundingClientRect();
    if (toScreen && box && main.current) {
      const [x, y] = CENTRES[place.id];
      const screenX = toScreen.a * x + toScreen.e, screenY = toScreen.d * y + toScreen.f;
      // On a phone the map can be scrolled away from the button: head for the nearest point on screen.
      main.current.style.transformOrigin = `${Math.min(Math.max(screenX, 0), window.innerWidth) - box.left}px ${Math.min(Math.max(screenY, 0), window.innerHeight) - box.top}px`;
    }
    setDeploying(true);
    deployTimer.current = window.setTimeout(() => onDeploy(place.id), DEPLOY_MS);
  };

  // Delegate feedback so labels and icons do not each trigger another sound.
  const hover = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const control = (event.target as Element).closest('[data-start-region],button,a');
    if (control && control.getAttribute('aria-disabled') !== 'true' && !(event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) playMenuSound('hover');
  };
  const focus = (event: React.FocusEvent<HTMLDivElement>) => {
    if (event.target.matches(':focus-visible') && event.target.closest('[data-start-region],button,a')) playMenuSound('hover');
  };
  const click = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && (event.target as Element).closest('[data-start-region]:not([aria-disabled="true"]),button,a')) playMenuSound('click');
  };

  const keyboard = (event: React.KeyboardEvent<SVGGElement>, id: WorldZoneId) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!event.repeat) { playMenuSound('click'); openDistrict(id); } return; }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = options.findIndex(option => option.id === id);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
      : (index + (event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1) + options.length) % options.length;
    viewport.current?.querySelector<SVGGElement>(`[data-start-region="${options[next].id}"]`)?.focus({ preventScroll: true });
  };

  return <div data-ai-screen={(story==='not-a-drill'?'not-a-drill-':'')+mode+"-districts"} data-ai-title={mode+" districts"} className={`game-screen starting-picker${deploying ? ' is-deploying' : ''}`} data-mode={mode} onPointerOver={hover} onFocus={focus} onClickCapture={click}>
    <header className="starting-header">{back}<span>{arenas ? modeLabel : training ? 'TRAINING' : 'OPEN WORLD'} <i>/</i> {arenas && stage === 'district' ? 'SELECT ARENA' : 'SELECT DISTRICT'}</span><span className="starting-step">{arenas ? stage === 'district' ? '02 — ARENA' : '01 — DISTRICT' : '01 — STARTING POINT'}</span></header>
    <main className="starting-main" ref={main} aria-busy={deploying}>
      <div className="starting-title"><span className="starting-eyebrow">{arenas ? modeLabel : 'THE ISLAND IS YOURS'}</span><h1>{arenas && stage === 'district' ? 'Choose an arena' : 'Choose a district'}</h1><p>{arenas ? stage === 'district' ? `${place.name} has ${districtArenas.length === 1 ? 'one arena' : `${districtArenas.length} arenas`}. Choose one on its map.` : 'Choose a district on the map, then one of its arenas. Grey regions are currently unavailable.' : training ? 'Choose where to set up your live-fire range.' : 'Choose where your open world journey begins.'}</p></div>
      <div className="starting-layout">
        <section className="starting-map" aria-label={arenas ? 'Arena locations' : 'Starting districts'}>
          <div className="starting-map-heading">{arenas && stage === 'district' ? <><button className="starting-island" data-ai-action="back-to-island" data-ai-kind="select" onClick={() => setStage('island')}><ArrowLeft size={13} /> Island</button><span>{place.name.toUpperCase()} <b>/ {districtArenas.length} {districtArenas.length === 1 ? 'ARENA' : 'ARENAS'}</b></span></> : <span>SINGAPORE <b>/ {options.length} DISTRICTS</b></span>}{!arenas && !streaming && <div className="starting-view" role="group" aria-label="District view"><button aria-pressed={view === 'map'} onClick={() => setView('map')}>Map</button><button data-ai-action="district-list" data-ai-kind="select" aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button></div>}</div>
          {view === 'list' && <div className="starting-list"><label>Find a district<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by name" /></label><div className="starting-list-items" aria-label="Districts">{matches.map(option => <button data-ai-action={"district-"+option.id} data-ai-kind="select" key={option.id} aria-pressed={place.id === option.id} onClick={() => setSelected(option.id)}><span>{option.name}{option.id === initial && <small>Last selected</small>}</span><small>{optionDetail(option)}</small></button>)}{!matches.length && <p role="status">No districts match. Try another name.</p>}</div></div>}
          {arenas && stage === 'district' && view === 'map' && <div className="starting-map-viewport starting-district-viewport"><DistrictArenas district={place.name} areas={districtArenas} sectors={sectors?.[place.id] ?? []} chosen={arena?.id ?? ''} onChoose={setArenaId} /></div>}
          <div className="starting-map-viewport" ref={viewport} hidden={view !== 'map' || arenas && stage === 'district'}>
            <svg viewBox="45 65 940 540" role="group" aria-label={arenas ? 'Singapore arenas. Use arrow keys to browse and Enter or Space to select.' : 'Singapore districts. Use arrow keys to browse and Enter or Space to select.'}>
              <defs><clipPath id={clip}><path d={COAST} /></clipPath><pattern id={`${clip}-grid`} width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="currentColor" strokeWidth=".5" /></pattern></defs>
              <rect width="1000" height="620" fill={`url(#${clip}-grid)`} className="starting-grid" />
              <text x="110" y="180" className="starting-water">JOHOR STRAIT</text><text x="740" y="585" className="starting-water">SINGAPORE STRAIT</text>
              <path d="M416 518L430 550 M908 223L885 140" className="starting-crossings" />
              {mapRegions.map((option, number) => {
                const available = availableRegions.has(option.id);
                const active = option.id === place.id;
                const [x, y] = CENTRES[option.id];
                const lines = LABELS[option.id] ?? [option.name];
                return <g key={option.id} role="button" tabIndex={available ? 0 : -1} aria-disabled={available ? undefined : true} aria-label={!available ? `${option.name}, arena currently unavailable` : arenas ? `${option.name}, ${arenaName(option)}` : option.name} aria-pressed={active}
                  className={`starting-region${active ? ' is-selected' : ''}${available ? '' : ' is-unavailable'}`} data-start-region={option.id}
                  onClick={available ? () => openDistrict(option.id) : undefined} onKeyDown={available ? event => keyboard(event, option.id) : undefined}>
                  <title>{option.name} · {!available ? 'Arena currently unavailable' : training ? 'Live-fire training' : optionDetail(option)}</title>
                  <path d={CELLS[option.id]} clipPath={OFFSHORE[option.id] ? undefined : `url(#${clip})`} />
                  <g className="starting-region-label" transform={`translate(${x} ${y})`}>
                    <circle cy={-18 - (lines.length - 1) * 7} r={active ? 5 : 3} />
                    {lines.map((line, i) => <text key={line} textAnchor="middle" y={i * 17 - (lines.length - 1) * 7}>{line}</text>)}
                  </g>
                  <text className="starting-region-number" x={x} y={y} textAnchor="middle">{number + 1}</text>
                </g>;
              })}
              <path d={COAST} className="starting-coast" />
            </svg>
          </div>
          <div className="starting-map-footer"><span><i /> {arenas ? stage === 'district' ? 'Selected arena' : 'Selected district' : 'Selected region'}</span>{arenas && stage === 'island' && <span><i className="starting-unavailable-key" /> Unavailable</span>}<span>SCHEMATIC GAME REGIONS</span></div>
        </section>
        <aside className="starting-details" aria-label={arenas ? 'Selected arena' : 'Selected starting point'}>
          <div className="starting-detail-top"><span className="starting-detail-label"><MapPin size={16} />{arenas ? 'ARENA' : 'STARTING POINT'}</span><nav className="starting-browse" aria-label={arenas ? "Browse available arenas" : "Browse starting districts"}><button data-ai-action="previous-district" data-ai-kind="select" aria-label={arenas ? "Previous arena" : "Previous district"} onClick={() => step(-1)}><ChevronLeft size={18} /></button><span>{stage === 'district' && arena ? `${String(districtArenas.indexOf(arena) + 1).padStart(2, '0')} / ${String(districtArenas.length).padStart(2, '0')}` : `${String(index + 1).padStart(2, '0')} / ${String(options.length).padStart(2, '0')}`}</span><button data-ai-action="next-district" data-ai-kind="select" aria-label={arenas ? "Next arena" : "Next district"} onClick={() => step(1)}><ChevronRight size={18} /></button></nav></div>
          <div className="starting-place" aria-live="polite" aria-atomic="true"><span className="starting-eyebrow">{arenas ? place.name : place.district}</span><h2>{arenas ? ready && arena ? short(arena) : `${districtArenas.length} arenas` : place.name}</h2>{!arenas && <p className="starting-subtitle">{place.subtitle}</p>}</div>
          {districtArenas.length > 1 && <div className="starting-arena-choice" role="group" aria-label={`Arenas in ${place.name}`}>{districtArenas.map(area => <button key={area.id} data-ai-action={"arena-"+area.id} data-ai-kind="select" aria-pressed={ready && area.id === arena?.id} onClick={() => setArenaId(area.id)}>{short(area)}{area.size === 'large' && <small> 8 v 8</small>}</button>)}</div>}
          {arena && <div className="starting-brief"><span><Crosshair size={16} />{mode === 'free-for-all' || mode === 'weapon-ladder' ? 'EVERY OPERATOR FOR THEMSELVES' : `${matchRules(arena).teamSize} VS ${matchRules(arena).teamSize} · ${mode === 'hardpoint' ? 'ROTATING OBJECTIVES' : mode === 'stock-take' ? 'BRING THEIR STORES HOME' : 'TEAM ELIMINATIONS'}`}</span><p>{arena.description}</p>{mode === 'free-for-all' && <p>{arena.size === 'large' ? `${matchRules(arena).ffaBots + 1} players · ` : ''}Individual eliminations · {matchRules(arena).ffaDuration / 60} minutes · Shared spawn pockets</p>}{mode === 'weapon-ladder' && <p>{arena.size === 'large' ? `${matchRules(arena).ffaBots + 1} players · ` : ''}Two kills with each gun, one with the knife · Up to {LADDER_RULES.duration / 60} minutes</p>}{controls && <p>Rotation: {controls.map((site,i)=>`${i+1}. ${site.name}`).join(' → ')}</p>}</div>}
          {!arenas && <>
            <div className="starting-tags">{place.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
            <div className="starting-brief"><span>{training ? <Crosshair size={16} /> : <MapPin size={16} />}{training ? 'LIVE-FIRE RANGE' : `${zone.risk.toUpperCase()} THREAT`}</span><p>{training ? 'Practice with your equipped loadout. Targets, drills and vehicles will be ready when you arrive.' : zone.description}</p></div>
          </>}
          <div className="starting-launch">{!arenas && <p>{training ? 'Your loadout comes with you.' : 'You can travel between districts after deploying.'}</p>}<button data-ai-detail={place.name} data-ai-action="load-district" data-ai-kind="start" className="starting-deploy" onClick={deploy}>{arenas ? ready ? 'Load arena' : 'Choose arena' : training ? 'Continue to training' : 'Choose landing zone'}<ArrowRight size={18} /></button></div>
        </aside>
      </div>
      <footer className="starting-foot">{view === 'map' && <span><ArrowLeft size={13} /> <ArrowRight size={13} /> Browse {arenas ? 'arenas' : 'regions'} <kbd>Enter</kbd> Select</span>}<span>{arenas ? 'DISTRICT → ARENA → LOAD → SETTINGS & LOADOUT' : training ? 'DISTRICT → RANGE SETUP → START' : 'DISTRICT → LANDING ZONE → DEPLOY'}</span></footer>
    </main>
  </div>;
}
