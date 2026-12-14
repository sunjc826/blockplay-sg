import { Fragment, memo, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { clampSize, dragResize, storeSize, storedSize } from '../lib/drag-resize';
import { getRegion, type RegionMapShape } from '../game/regions';
import type { RegionId } from '../game/region-ids';
import { minimapProjection } from '../game/minimap';
import { minimapLabels } from '../game/minimap-presentation';
import { emptyReview, mapRevision, MAX_REVIEW_BYTES, mergeReviews, parseReview, reviewBrief, reviewPoint, reviewSessions, shapeLength, sortEvents, threadMark, threadSnapshot, threadStatus, threadVerdict, MAX_SHAPE_POINTS, type ReviewMark, type ReviewAnchor, type ReviewShape, type ReviewShapeKind, type ReviewShapePoint, type ReviewShapeTone, type ReviewVerdict, type ReviewCollection, type ReviewDocument, type ReviewEvent, type ReviewSession, type ReviewThread } from '../game/level-review';
import developerNotes from '../../docs/level-reviews/developer-notes.json';
import levelMaps from '../../docs/level-reviews/level-maps.json';
import modelNotes from '../../docs/level-reviews/asset-notes.json';
import './level-review.css';
import { reviewCacheKey } from '../lib/level-review-cloud';
import { useLevelReviewCloud } from './use-level-review-cloud';
import AccountPanel from './AccountPanel';
import { attachReview, detachReview, useAccount } from '../lib/account';
import { getReviewAsset, REVIEW_ASSETS } from '../game/review-assets';
import ModelReviewViewer from './ModelReviewViewer';
import DistrictReviewViewer from './DistrictReviewViewer';
import { PlanBar, PlanSheet, type PlanShow } from './LevelPlanViewer';
import PlanGroundLayer from './PlanGroundLayer';
import { plansFor } from '../plans';
import { PLAN_LEVELS, planForThread, planProblems, type LevelPlan, type PlanLevel } from '../game/level-plan';
import { mergePlans, type PlanData } from '../game/level-plan-data';
import { fetchBoardPlans, planEndpoint } from '../lib/level-plan-cloud';
import { useBuiltMap } from './use-built-map';
import { useMapCamera } from './use-map-camera';
import { MAP_ZOOM_MAX, clampZoom, gridStep, scaleBar, type MapCamera } from '../lib/map-camera';
import type { BuiltMapFeature } from '../game/built-map';
import { changedNear, decodeFeatures, decodeRoads, encodeLevel, levelChanges, snapshotKey, type LevelChange, type ReviewMapSnapshot } from '../game/level-snapshot';
import { planCentre, svgPlanPath } from '../game/level-plan';
import { DISTRICT_PIN_REACH, REVIEW_SHAPE_COLORS } from '../game/district-review';
import ReviewPointer from './ReviewPointer';
import { useReviewGestures } from './use-review-gestures';
import { requestLeave, useNavigationGuard } from '../lib/navigation-guard';

// Maps of levels as they stood before a rebuild, for reviews written before the board kept its own.
const seeds = parseReview(JSON.stringify({ ...developerNotes, maps: levelMaps })), assetSeeds = parseReview(JSON.stringify(modelNotes));
function loadReview(collection: ReviewCollection): { document: ReviewDocument; error: string } {
  try { const raw = localStorage.getItem(reviewCacheKey(collection)); return { document: mergeReviews(collection === 'asset' ? assetSeeds : seeds, raw ? parseReview(raw) : emptyReview(collection)), error: '' }; }
  catch { return { document: collection === 'asset' ? assetSeeds : seeds, error: 'Saved review could not be loaded. Export the saved backup before repairing browser storage; writing is blocked to protect it.' }; }
}
function download(text: string, filename: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Shapes({ shapes }: { shapes: readonly RegionMapShape[] }) {
  return <>{shapes.map((shape, i) => shape.kind === 'rect'
    ? <rect key={i} x={shape.x} y={shape.z} width={shape.width} height={shape.depth} rx={shape.radius} fill={shape.fill} />
    : <path key={i} d={`M${shape.from.x},${shape.from.z}L${shape.to.x},${shape.to.z}`} fill="none" stroke={shape.stroke} strokeWidth={shape.width} />)}</>;
}
const SHAPE_NAMES: Record<ReviewShapeKind, string> = { route: 'Route', zone: 'Area', sightline: 'Sightline' };
const TONE_NAMES: Record<ReviewShapeTone, string> = { existing: 'As built', problem: 'Problem', proposal: 'Proposal' };
const VERDICT_NAMES: Record<ReviewVerdict, string> = { agree: 'Agree', disagree: 'Disagree', rework: 'Needs rework' };
const sessionLabel = (s: ReviewSession) => `${new Date(s.from).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · ${s.author === 'ai' ? 'AI developer' : 'Designer'} · ${s.threads.length} ${s.threads.length === 1 ? 'thread' : 'threads'} · ${s.title.length > 60 ? `${s.title.slice(0, 59)}…` : s.title}`;
/** The marks a thread can have, in the order the legend and the list give them. */
const MARKS = ['general', 'pin', 'proposal', 'problem', 'existing'] as const satisfies readonly ReviewMark[];
const MARK_NAMES: Record<Exclude<ReviewMark, 'general'>, (count: number) => string> = {
  pin: n => n === 1 ? 'pin' : 'pins', proposal: n => n === 1 ? 'proposal drawn' : 'proposals drawn', problem: n => n === 1 ? 'problem drawn' : 'problems drawn', existing: () => 'drawn as built',
};
/** A change to the level counts against a thread when it lies within this many metres of the thread's mark. */
const NEAR_METRES = 25;
/** Past this many changes the rings would cover the map, so the strip says so in words. */
const MAX_RINGS = 120;
interface Standing { then?: ReviewMapSnapshot; changes: LevelChange[]; near: boolean }
const shapeSummary = (shape: ReviewShape) => `${TONE_NAMES[shape.tone]} · ${SHAPE_NAMES[shape.kind].toLowerCase()} · ${shape.points.length} points · ${Math.round(shapeLength(shape))} m${shape.kind === 'zone' ? ' round' : ''}`;
const SIDE_KEY = 'blockplay.review.discussion-width';
type GroundRegion = ReturnType<typeof getRegion>;
/** Everything of the map that does not change while the camera moves. Memoised, so a frame of motion only rewrites the transform around it. */
const MapGround = memo(function MapGround({ region, features: built, plan, outline, then, decor = true }: { region: GroundRegion; features: BuiltMapFeature[] | null; plan?: LevelPlan; outline: boolean; /** Draw this kept map in place of today's. */ then?: ReviewMapSnapshot; decor?: boolean }) {
  const old = useMemo(() => then ? { features: decodeFeatures(then), roads: decodeRoads(then), bounds: { minX: then.bounds[0] / 10, minZ: then.bounds[1] / 10, maxX: then.bounds[2] / 10, maxZ: then.bounds[3] / 10 } } : null, [then]);
  const bounds = old?.bounds ?? region.bounds, features = old ? old.features : built, roads = old ? old.roads : region.mapRoads.map(road => road.points), roadWidth = then?.roadWidth ?? region.roadWidth;
  if (plan) return <><rect data-review-bounds x={bounds.minX} y={bounds.minZ} width={bounds.maxX - bounds.minX} height={bounds.maxZ - bounds.minZ} fill="#b9b4a8" stroke="#7b8b7e" strokeWidth={1} vectorEffect="non-scaling-stroke" /><PlanGroundLayer plan={plan} today={features} outline={outline} /></>;
  const line = (road: readonly { x: number; z: number }[]) => road.map(p => `${p.x},${p.z}`).join(' ');
  return <>
    <rect data-review-bounds x={bounds.minX} y={bounds.minZ} width={bounds.maxX - bounds.minX} height={bounds.maxZ - bounds.minZ} fill={region.mapPaper} stroke="#7b8b7e" strokeWidth={1} vectorEffect="non-scaling-stroke" />
    {decor && <Shapes shapes={region.decor.filter(s => s.layer === 'under')} />}
    {roads.map((road, i) => <polyline key={`kerb${i}`} points={line(road)} fill="none" stroke="#d6d2c8" strokeWidth={roadWidth + 5} strokeLinejoin="round" />)}
    {roads.map((road, i) => <polyline key={i} points={line(road)} fill="none" stroke="#565a60" strokeWidth={roadWidth} strokeLinejoin="round" />)}
    {decor && <Shapes shapes={region.decor.filter(s => s.layer !== 'under')} />}
    {features && <g data-built-map={features.length} pointerEvents="none">{features.map((f, i) => <path key={i} className={`lr-built ${f.kind}${f.area < 2 ? ' tiny' : ''}`} d={svgPlanPath(f.outline, true)} />)}{features.filter(f => f.kind !== 'water' && f.top !== undefined && f.area >= 40).map((f, i) => { const c = planCentre(f.outline); return <text key={`h${i}`} className="lr-built-height" x={c[0]} y={c[1] + 1} textAnchor="middle">{f.top! < 10 ? f.top!.toFixed(1) : f.top!.toFixed(0)} m</text>; })}</g>}
  </>;
});
/** Faint lines every `step` metres, a heavier one every fifth. */
const MapGrid = memo(function MapGrid({ bounds, step }: { bounds: GroundRegion['bounds']; step: number }) {
  const lines: ReactElement[] = [];
  for (let x = Math.ceil(bounds.minX / step) * step; x <= bounds.maxX; x += step) lines.push(<line key={`x${x}`} className={Math.round(x / step) % 5 === 0 ? 'major' : undefined} x1={x} x2={x} y1={bounds.minZ} y2={bounds.maxZ} />);
  for (let z = Math.ceil(bounds.minZ / step) * step; z <= bounds.maxZ; z += step) lines.push(<line key={`z${z}`} className={Math.round(z / step) % 5 === 0 ? 'major' : undefined} x1={bounds.minX} x2={bounds.maxX} y1={z} y2={z} />);
  return <g className="lr-grid" pointerEvents="none">{lines}</g>;
});
export default function LevelReview({ district, assetId, onAssetChange, onWorkspaceChange }: { district: RegionId; assetId?: string; onAssetChange?: (id: string) => void; onWorkspaceChange?: (tool: 'maps' | 'models') => void }) {
  const collection: ReviewCollection = assetId ? 'asset' : 'level';
  const asset = assetId ? getReviewAsset(assetId) : undefined;
  const target = assetId ?? district;
  const targetQuery = assetId ? `asset=${encodeURIComponent(assetId)}` : `review=${district}`;
  const testQuery = new URLSearchParams(window.location.search).has('reviewCloudTest') ? '&reviewCloudTest=1' : '';
  const [assetRevision, setAssetRevision] = useState('unverified-model');
  const [initial] = useState(() => loadReview(collection));
  const [document, setDocument] = useState(initial.document);
  const [error, setError] = useState(initial.error);
  const [notice, setNotice] = useState('');
  const current = useRef(document); current.current = document;
  const [access, setAccess] = useState('');
  const cloud = useLevelReviewCloud(document, () => current.current, incoming => {
    if (initial.error) throw new Error(initial.error);
    const raw = localStorage.getItem(reviewCacheKey(collection));
    const merged = mergeReviews(incoming, current.current, raw ? parseReview(raw) : emptyReview(collection));
    if (JSON.stringify(merged) !== JSON.stringify(current.current)) {
      localStorage.setItem(reviewCacheKey(collection), JSON.stringify(merged)); current.current = merged; setDocument(merged);
    }
  }, !!initial.error, collection);
  // An account keeps this board's access, so a lost link or a new device only needs a sign-in.
  const account = useAccount(), accountHeldAccess = useRef(false);
  useEffect(() => {
    if (account.name && cloud.token && !account.review) void attachReview(cloud.token);
    else if (account.reviewKey && !cloud.token) cloud.connect(account.reviewKey);
    else if (!account.name && accountHeldAccess.current && cloud.token) cloud.disconnect();
    accountHeldAccess.current = !!account.name && account.review;
  }, [account.name, account.review, account.reviewKey, cloud.token]);
  const [panel, setPanel] = useState<'canvas' | 'discussion'>(() => new URLSearchParams(window.location.search).has('thread') ? 'discussion' : 'canvas');
  const [cloudOpen, setCloudOpen] = useState(false);
  const [selected, setSelected] = useState(() => new URLSearchParams(window.location.search).get('thread') ?? '');
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved' | 'design-note'>('all');
  const [search, setSearch] = useState('');
  // '' follows the newest session, so a pass that arrives by sync is the one shown; 'all' overlays every session.
  const [sessionId, setSessionId] = useState(() => new URLSearchParams(window.location.search).get('session') ?? '');
  const showSession = (next: string) => {
    setSessionId(next); const query = new URLSearchParams(window.location.search); query.set('session', next);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${query}${window.location.hash}`);
  };
  const [placing, setPlacing] = useState(false);
  const [anchor, setAnchor] = useState<ReviewAnchor | null>(null);
  const [title, setTitle] = useState(''), [body, setBody] = useState(''), [level, setLevel] = useState('Ground / unspecified');
  const [kind, setKind] = useState<ReviewThread['kind']>('discussion');
  const [reply, setReply] = useState('');
  // A thread may carry a drawing: the pin is its label, further points make a route, an area or a sightline.
  const [points, setPoints] = useState<ReviewShapePoint[]>([]), [extending, setExtending] = useState(false);
  const [shapeKind, setShapeKind] = useState<ReviewShapeKind>('route'), [shapeTone, setShapeTone] = useState<ReviewShapeTone>('problem');
  const panned = useRef(false);
  // Seventeen drawings at once are unreadable; each kind of claim can be put away while reading another.
  const [hiddenTones, setHiddenTones] = useState<readonly ReviewMark[]>([]);
  /** Which ground an older review is read over: today's, or the map kept from when it was written. */
  const [ground, setGround] = useState<'now' | 'then'>('now');
  useNavigationGuard(!!((anchor && (title.trim() || body.trim())) || reply.trim()), { title: 'Leave this draft?', detail: 'This comment has not been posted. Stay to finish it, or leave and discard the draft. Saved threads are unaffected.', confirmLabel: 'Discard draft & leave' });
  // The schematic is the light default; the built district only loads when the 3D layout is asked for.
  // What is on screen is two choices: the view (flat map, 3D layout, or one of a plan's own sheets) and what it
  // shows (today's level, a plan, or both). A plan's ground plan is the map showing it; its massing is the 3D layout.
  // Drawings pushed to the board show without a deploy: one replaces the built-in plan of the same id.
  const [boardPlans, setBoardPlans] = useState<readonly PlanData[]>([]);
  useEffect(() => {
    if (assetId || !cloud.token) { setBoardPlans([]); return; }
    const controller = new AbortController();
    const load = () => { void fetchBoardPlans({ token: cloud.token, endpoint: planEndpoint(), signal: controller.signal }).then(next => setBoardPlans(current => JSON.stringify(current) === JSON.stringify(next) ? current : next), () => { /* The built-in plans still show. */ }); };
    load(); const timer = window.setInterval(load, 60000); window.addEventListener('focus', load);
    return () => { controller.abort(); window.clearInterval(timer); window.removeEventListener('focus', load); };
  }, [assetId, cloud.token]);
  const plans = useMemo(() => assetId ? [] : mergePlans(plansFor(district), boardPlans.filter(plan => plan.district === district && !planProblems(plan, getRegion(district).bounds).length)), [assetId, district, boardPlans]);
  const [start] = useState(() => {
    const query = new URLSearchParams(window.location.search), view = assetId ? null : query.get('view'), asked = PLAN_LEVELS.find(l => l === query.get('level'));
    const show: PlanShow = !plans.length ? 'today' : query.get('show') === 'both' ? 'both' : query.get('show') === 'plan' || view === 'plan' ? 'plan' : 'today';
    // Links from before the plan moved onto the map: view=plan with a level.
    const level: PlanLevel = asked ?? (view === 'plan' ? 'sketch' : view === '3d' ? 'massing' : 'ground');
    const layout: 'map' | 'scene' | 'plan' = view === '3d' || (view === 'plan' && level === 'massing') ? 'scene' : view === 'plan' && plans.length && level !== 'ground' ? 'plan' : 'map';
    return { show, level, layout, plan: plans.find(p => p.id === query.get('plan'))?.id ?? plans[0]?.id ?? '', asked: { show: query.get('show') === 'both' ? 'both' as const : 'plan' as const, plan: query.get('plan'), level, wanted: query.get('show') === 'both' || query.get('show') === 'plan' || view === 'plan' } };
  });
  const [layout, setLayout] = useState(start.layout), [show, setShow] = useState<PlanShow>(start.show), [planLevel, setPlanLevel] = useState<PlanLevel>(start.level), [planId, setPlanId] = useState(start.plan);
  const activePlan: LevelPlan | undefined = show === 'today' ? undefined : plans.find(p => p.id === planId) ?? plans[0];
  const [detached, setDetached] = useState<string[] | null>(null);
  // The discussion panel's width is dragged and remembered; null keeps the stylesheet's share of the page.
  const layoutNode = useRef<HTMLDivElement>(null), [sideWidth, setSideWidth] = useState<number | null>(() => storedSize(SIDE_KEY, null));
  const sizeSide = (width: number) => { const next = clampSize(width, 260, (layoutNode.current?.getBoundingClientRect().width ?? 1200) - 320); setSideWidth(next); storeSize(SIDE_KEY, next); };
  const showLayout = (next: 'map' | 'scene' | 'plan') => { setLayout(next); setPlacing(false); if (next !== 'scene') setDetached(null); if (next === 'map') setPlanLevel('ground'); if (next === 'scene') setPlanLevel('massing'); };
  const showLevel = (level: PlanLevel) => { if (show === 'today') setShow('plan'); setPlanLevel(level); setPlacing(false); setLayout(level === 'ground' ? 'map' : level === 'massing' ? 'scene' : 'plan'); if (level !== 'massing') setDetached(null); };
  const showWhat = (next: PlanShow) => { setShow(next); if (next === 'today' && layout === 'plan') showLayout('map'); };
  // A link to a plan the site has not been deployed with yet: it opens once the board's drawing has arrived.
  const awaited = useRef(start.asked.wanted && !plans.some(p => p.id === start.asked.plan) ? start.asked : null);
  useEffect(() => {
    const asked = awaited.current, found = asked && plans.find(p => p.id === asked.plan); if (!asked || !found) return;
    awaited.current = null; setPlanId(found.id); setShow(asked.show); setPlanLevel(asked.level); setLayout(asked.level === 'ground' ? 'map' : asked.level === 'massing' ? 'scene' : 'plan');
  }, [plans]);
  // A thread that belongs to a plan opens that plan with it, at the level the thread is about.
  const openedFor = useRef('');
  useEffect(() => {
    // Once per selected thread, so a drawing that arrives from the board later still opens with its thread.
    if (openedFor.current === selected) return;
    const owner = planForThread(plans, selected, planLevel); if (!selected) openedFor.current = '';
    if (owner) { openedFor.current = selected; setPlanId(owner.plan.id); showLevel(owner.level); }
  }, [selected, plans]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (assetId) return;
    const query = new URLSearchParams(window.location.search);
    if (layout === 'scene') query.set('view', '3d'); else if (layout === 'plan') query.set('view', 'plan'); else query.delete('view');
    if (show === 'today' || !activePlan) { query.delete('show'); query.delete('plan'); query.delete('level'); } else { query.set('show', show); query.set('plan', activePlan.id); query.set('level', planLevel); }
    const text = query.toString(); window.history.replaceState(window.history.state, '', `${window.location.pathname}${text ? `?${text}` : ''}${window.location.hash}`);
  }, [assetId, layout, show, planLevel, activePlan]);
  const scene = !assetId && layout === 'scene';
  // Today's footprints are read from the built district, so they are only asked for when the flat map is showing.
  const built = useBuiltMap(district, !assetId);
  const plan = !assetId && layout === 'plan' && !!activePlan;
  const [zoom, setZoom] = useState(1), [center, setCenter] = useState<{ x: number; z: number } | null>(null);
  const more = useRef<HTMLDetailsElement>(null);
  useEffect(() => { const close = (event: PointerEvent) => { if (more.current && !more.current.contains(event.target as Node)) more.current.open = false; }; window.document.addEventListener('pointerdown', close); return () => window.document.removeEventListener('pointerdown', close); }, []);
  const discussion = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 560 });
  const { width: WIDTH, height: HEIGHT } = size;
  const file = useRef<HTMLInputElement>(null), titleInput = useRef<HTMLInputElement>(null), svg = useRef<SVGSVGElement>(null);
  const clip = useId();
  const region = getRegion(district), bounds = region.bounds, schematic = mapRevision(region);
  // Today's level as a snapshot. Its key names this version; threads written now carry it.
  const today = useMemo(() => assetId || !built.features ? null : encodeLevel(region, built.features, schematic, new Date().toISOString()), [assetId, built.features, region, schematic]);
  const todayKey = useMemo(() => today ? snapshotKey(today) : null, [today]);
  const revision = assetId ? assetRevision : todayKey ?? schematic;
  /** Whether the level has changed since a thread was written, whether that is near the thread, and the map from then if the board kept it. */
  const standings = useMemo(() => {
    const result = new Map<string, Standing>(), compared = new Map<string, LevelChange[]>();
    if (assetId) return result;
    for (const thread of document.threads) {
      if (thread.district !== district) continue;
      const kept = threadSnapshot(thread, document.maps);
      if (kept && kept.key === todayKey) continue;
      if (kept && today) {
        let changes = compared.get(kept.key); if (!changes) compared.set(kept.key, changes = levelChanges(kept.snapshot, today));
        if (!changes.length) continue;
        const points = threadMark(thread) === 'general' ? [] : [thread.anchor, ...(thread.anchor.shape?.points ?? [])];
        result.set(thread.id, { then: kept.snapshot, changes, near: changedNear(changes, points, NEAR_METRES) });
      } else if (!kept && (thread.mapRevision.startsWith('level-') ? todayKey !== null && thread.mapRevision !== todayKey : thread.mapRevision !== schematic)) result.set(thread.id, { changes: [], near: false });
    }
    return result;
  }, [assetId, district, document, today, todayKey, schematic]);
  // Threads from before snapshots: keep today's map for them once, while it is still the map they describe.
  const backfilled = useRef('');
  useEffect(() => {
    if (!today || !todayKey || backfilled.current === todayKey) return;
    const owed = document.threads.some(t => t.district === district && t.mapRevision === schematic) && !Object.values(document.maps ?? {}).some(m => m.district === district && m.schematic === schematic);
    if (owed) { backfilled.current = todayKey; save({ ...emptyReview(collection), maps: { [todayKey]: today } }, true); }
  }, [today, todayKey, document, district, schematic]); // eslint-disable-line react-hooks/exhaustive-deps
  const middle = { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 };
  const focus = center ?? middle, spanX = (bounds.maxX - bounds.minX) / zoom, spanZ = (bounds.maxZ - bounds.minZ) / zoom;
  const view = { minX: focus.x - spanX / 2, maxX: focus.x + spanX / 2, minZ: focus.z - spanZ / 2, maxZ: focus.z + spanZ / 2 };
  const mapSurface = useRef<HTMLDivElement>(null), liveMapView = useRef({ zoom, center: focus }); liveMapView.current = { zoom, center: focus };
  // Keyed on the view, not on 3D alone: the map is unmounted for the plan view too, and comes back as a new element.
  const gestures = useReviewGestures(mapSurface, gesture => mapGesture.current(gesture), undefined, layout);
  // The camera lives in this state; use-map-camera eases it for the wheel, glides it after a drag and flies it to a place.
  const readout = useRef<HTMLOutputElement>(null);
  const applyCamera = (next: MapCamera) => { liveMapView.current = next; setZoom(next.zoom); setCenter(next.center); };
  const mapCamera = useMapCamera({ surface: mapSurface, bounds, size, camera: { zoom, center: focus }, apply: applyCamera, mount: layout, panned,
    onPointer: world => { if (readout.current) readout.current.textContent = world ? `x ${world.x.toFixed(0)} · z ${world.z.toFixed(0)}` : ''; } });
  const mapGesture = useRef(mapCamera.nudge); mapGesture.current = mapCamera.nudge;
  // A plan that changes one part of the district opens the map on that part.
  const changeFrame = layout === 'map' ? activePlan?.change?.frame : undefined, framed = changeFrame && `${activePlan!.id}:${WIDTH > 800}`;
  useEffect(() => {
    if (!changeFrame) return;
    const zoom = Math.max(1, Math.min((bounds.maxX - bounds.minX) / (changeFrame.maxX - changeFrame.minX), (bounds.maxZ - bounds.minZ) / (changeFrame.maxZ - changeFrame.minZ)));
    mapCamera.fly({ zoom, center: reviewPoint((changeFrame.minX + changeFrame.maxX) / 2, (changeFrame.minZ + changeFrame.maxZ) / 2, bounds) });
  }, [framed]); // eslint-disable-line react-hooks/exhaustive-deps
  const map = minimapProjection(view, WIDTH, HEIGHT, 24), bar = scaleBar(map.scale);
  const labels = minimapLabels(region.stamps.map((stamp, i) => ({ id: String(i), name: stamp.name, x: map.x(stamp.x), y: map.y(stamp.z) - 8, priority: 1 })).filter(p => p.x > 0 && p.x < WIDTH && p.y > 0 && p.y < HEIGHT), WIDTH, HEIGHT);
  useEffect(() => {
    if (!frame.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(240, entry.contentRect.width);
      const height = frame.current?.closest('.debug-shell') ? Math.max(160, entry.contentRect.height) : Math.max(300, width * .7);
      setSize({ width, height });
    });
    observer.observe(frame.current); return () => observer.disconnect();
  }, [layout]);
  const threads = document.threads.filter(t => assetId ? t.asset === assetId : t.district === district);
  // Each pass over a district is read on its own: three sets of drawings on one map cannot be told apart.
  const sessions = reviewSessions(threads), session = sessionId === 'all' ? undefined : sessions.find(s => s.id === sessionId) ?? sessions[sessions.length - 1];
  const scoped = session ? threads.filter(t => session.threads.includes(t)) : threads;
  // A session written before the level changed says so, and can be read over the map it was written on.
  const earlier = scoped.filter(t => standings.has(t.id)), thenStanding = earlier.map(t => standings.get(t.id)!).find(standing => standing.then);
  const nearCount = earlier.filter(t => standings.get(t.id)!.near).length, showThen = ground === 'then' && !!thenStanding;
  const scope = `${district}:${session?.id ?? 'all'}`;
  useEffect(() => { setGround('now'); }, [scope]);
  const visible = scoped.filter(t => t.id === selected || !hiddenTones.includes(threadMark(t)) && (filter === 'all' || (filter === 'design-note' ? t.kind === filter : threadStatus(t) === filter)) && `${t.title} ${t.anchor.level} ${t.events.map(e => e.body).join(' ')}`.toLowerCase().includes(search.toLowerCase()));
  // Threads about the whole district or a plan sheet have no place, so nothing is drawn for them on the map or in 3D.
  const placed = visible.filter(t => threadMark(t) !== 'general'), general = visible.filter(t => threadMark(t) === 'general');
  const active = threads.find(t => t.id === selected);
  // A thread opened by link, or one just posted, brings its own session with it.
  const activeSession = active && session && !session.threads.includes(active) ? sessions.find(s => s.threads.includes(active))?.id : undefined;
  useEffect(() => { if (activeSession) showSession(activeSession); }, [activeSession]);
  const chooseSession = (next: string) => { const kept = next === 'all' || !active || sessions.find(s => s.id === next)?.threads.includes(active); if (kept) showSession(next); else requestLeave(() => { showSession(next); setSelected(''); setReply(''); }); };
  const sessionPicker = sessions.length > 1 && <label className="lr-session">Review session<select value={session?.id ?? 'all'} onChange={e => chooseSession(e.target.value)}>{[...sessions].reverse().map(s => <option key={s.id} value={s.id}>{sessionLabel(s)}{s.threads.some(t => standings.has(t.id)) ? ' · earlier level' : ''}</option>)}<option value="all">All sessions together · {threads.length} threads</option></select></label>;
  useEffect(() => { if (active && panel === 'discussion') { const pane = discussion.current, item = pane?.querySelector('.lr-thread'); if (pane && item) { if (pane.scrollHeight > pane.clientHeight) pane.scrollTo({ top: pane.scrollTop + item.getBoundingClientRect().top - pane.getBoundingClientRect().top - 90 }); else item.scrollIntoView({ block: 'nearest' }); } pane?.focus({ preventScroll: true }); } }, [active?.id, panel]);
  const select = (thread: ReviewThread) => requestLeave(() => { setPanel('discussion'); setSelected(thread.id); setAnchor(null); setPlacing(false); setReply(''); if (!assetId) mapCamera.fly({ center: reviewPoint(thread.anchor.x, thread.anchor.z, bounds) }); });
  // Refreshes and other tabs merge their append-only histories before any write.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== reviewCacheKey(collection) || !event.newValue) return;
      try { const incoming = parseReview(event.newValue); setDocument(current => { try { return mergeReviews(current, incoming); } catch { setError('Another tab contains a conflicting review. Export your review before importing it manually.'); return current; } }); }
      catch { setError('Another tab saved an unreadable review. Export your current review before repairing storage.'); }
    };
    window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => { if (anchor) setPanel('discussion'); else { setPoints([]); setExtending(false); } }, [anchor]);
  useEffect(() => { if (anchor && panel === 'discussion') titleInput.current?.focus({ preventScroll: true }); }, [anchor, panel]);
  function save(next: ReviewDocument, quiet = false) {
    try {
      if (initial.error) throw new Error(initial.error);
      const raw = localStorage.getItem(reviewCacheKey(collection));
      const merged = mergeReviews(document, next, raw ? parseReview(raw) : emptyReview(collection));
      localStorage.setItem(reviewCacheKey(collection), JSON.stringify(merged));
      current.current = merged; setDocument(merged); cloud.changed(); if (quiet) return true; setError(''); setNotice(cloud.token ? 'Saved in this browser. Cloud sync follows automatically.' : 'Saved in this browser. Connect cloud sync or export to share.'); return true;
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save. Your draft is still here.'); return false; }
  }
  const event = (text: string, status?: 'open' | 'resolved', verdict?: ReviewVerdict): ReviewEvent => ({ id: crypto.randomUUID(), at: new Date().toISOString(), author: 'designer', body: text.trim(), ...(status ? { status } : {}), ...(verdict ? { verdict } : {}) });
  function addReply(status?: 'open' | 'resolved', verdict?: ReviewVerdict) {
    // A verdict alone is a complete answer; the comment box adds the reason when there is one.
    const text = reply.trim() || (verdict ? `${VERDICT_NAMES[verdict]}.` : '');
    if (!active || !text) return;
    if (save({ ...emptyReview(collection), threads: [{ ...active, events: [...active.events, event(text, status, verdict)] }] })) setReply('');
  }
  async function importFile(upload: File) {
    try {
      if (upload.size > MAX_REVIEW_BYTES) throw new Error('Review file is too large (2 MB maximum).');
      const incoming = parseReview(await upload.text());
      if (incoming.format !== emptyReview(collection).format) throw new Error('Import this file in its matching map or model workspace.');
      if (save(incoming)) setNotice(`Merged ${incoming.threads.length} threads. Existing comments were preserved; repeated imports do not duplicate replies.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not import this file.'); }
  }
  async function copy(text: string, message: string, filename: string) {
    try { await navigator.clipboard.writeText(text); setNotice(message); }
    catch { download(text, filename, 'text/plain'); setNotice('Clipboard unavailable. Downloaded the text instead.'); }
  }
  function pickMap(u: number, v: number): ReviewAnchor | null {
    const x = (u * WIDTH - map.offsetX) / map.scale, z = (v * HEIGHT - map.offsetY) / map.scale;
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return null;
    return { ...reviewPoint(x, z, bounds), level: activePlan ? `On the plan: ${activePlan.title}`.slice(0, 80) : 'Ground / unspecified' };
  }
  const shapePoint = (point: ReviewAnchor): ReviewShapePoint => ({ x: point.x, z: point.z, ...(point.space ? { y: point.space.y } : {}) });
  const confirmPin = (point: ReviewAnchor) => {
    if (extending && anchor) { const next = shapePoint(point); setPoints(current => { const last = current[current.length - 1]; return last && last.x === next.x && last.z === next.z && last.y === next.y ? current : [...current, next].slice(0, MAX_SHAPE_POINTS); }); setExtending(false); setPlacing(false); setPanel('discussion'); return; }
    setAnchor(point); setPoints([shapePoint(point)]); setLevel(point.level); setSelected(''); setPlacing(false);
  };
  // Two points cannot enclose an area and a sightline has exactly two ends; until the drawing fits, it is a route.
  const draftKind: ReviewShapeKind = (shapeKind === 'zone' && points.length < 3) || (shapeKind === 'sightline' && points.length > 2) ? 'route' : shapeKind;
  const draftShape: ReviewShape | null = anchor && points.length >= 2 ? { kind: draftKind, tone: shapeTone, points } : null;
  const drawing = (shape: ReviewShape, key: string, chosen: boolean, thread?: ReviewThread) => {
    const path = shape.points.map(p => `${map.x(p.x)},${map.y(p.z)}`).join(' '), color = REVIEW_SHAPE_COLORS[shape.tone], open = () => { if (thread && !panned.current) select(thread); };
    return <g key={key} className="lr-shape" data-review-shape={key} data-kind={shape.kind} data-tone={shape.tone} data-selected={chosen} pointerEvents={placing || !thread ? 'none' : undefined}>
      {thread && <title>{thread.title} · {shapeSummary(shape)}</title>}
      {shape.kind === 'zone' ? <polygon points={path} fill={color} fillOpacity={chosen ? .3 : .15} stroke={color} strokeWidth={chosen ? 4 : 2.5} strokeLinejoin="round" pointerEvents="stroke" onClick={open} />
        : <><polyline points={path} fill="none" stroke={color} strokeWidth={chosen ? 6 : 4} strokeOpacity={chosen ? 1 : .85} strokeDasharray={shape.kind === 'sightline' ? '9 7' : undefined} strokeLinecap="round" strokeLinejoin="round" markerEnd={shape.kind === 'route' ? `url(#${clip}-${shape.tone})` : undefined} pointerEvents="none" />
          <polyline points={path} fill="none" stroke="transparent" strokeWidth="16" pointerEvents="stroke" onClick={open} /></>}
      {shape.kind === 'sightline' && shape.points.map((p, i) => <circle key={i} cx={map.x(p.x)} cy={map.y(p.z)} r="5" fill={color} pointerEvents="none" />)}
    </g>;
  };
  const pan = (dx: number, dz: number) => mapCamera.fly({ center: reviewPoint(focus.x + dx * spanX * .2, focus.z + dz * spanZ * .2, bounds) });
  const closeThread = () => requestLeave(() => { setReply(''); setSelected(''); });
  // The open thread unfolds inside its own row, so the rest of the list stays in view around it.
  const threadDetail = active && <div className="lr-thread">
          <div className="lr-thread-meta">{active.kind === 'design-note' ? 'DESIGN NOTE' : 'DISCUSSION'} · {threadStatus(active).toUpperCase()}</div><h3>{active.title}</h3>
          <p className="lr-coordinate">{assetId ? active.anchor.surface ? `Surface · X ${active.anchor.x.toFixed(3)} · Y ${active.anchor.surface.y.toFixed(3)} · Z ${active.anchor.z.toFixed(3)}` : "Whole model" : active.anchor.space ? `X ${active.anchor.x} · Y ${active.anchor.space.y} · Z ${active.anchor.z} · placed in 3D` : `X ${active.anchor.x} · Z ${active.anchor.z} · schematic pin, no height recorded`}<br />{active.anchor.level}{active.anchor.shape && <><br /><span className="lr-shape-key" style={{ background: REVIEW_SHAPE_COLORS[active.anchor.shape.tone] }} />{shapeSummary(active.anchor.shape)}</>}</p>
          {(assetId ? active.mapRevision !== revision : standings.has(active.id)) && <p className="lr-warning">{assetId ? "The model changed or this note predates a verified model revision. Verify the part before acting; stale surface pins are hidden." : standings.get(active.id)?.near ? `The level has changed within ${NEAR_METRES} m of this since it was written. Read it over the map from then, and check the place in game before acting.` : standings.get(active.id)?.then ? "The level has changed since this was written, though not close to it." : "The level has changed since this was written and the map from then was not kept. Check the place in game before acting."}</p>}
          {scene && detached?.includes(active.id) && <p className="lr-warning" data-pin-detached>No surface lies within {DISTRICT_PIN_REACH} m of this pin in the district as it is built now, so the geometry here has changed since the comment. The pin is kept where it was; check the place before acting.</p>}
          {!assetId && !scene && active.anchor.space && <button onClick={() => showLayout('scene')}>View in 3D</button>}
          <div className="lr-actions lr-thread-actions"><button onClick={() => void copy(`${window.location.origin}/debug?${targetQuery}${testQuery}${active.anchor.space ? '&view=3d' : ''}&thread=${encodeURIComponent(active.id)}`, 'Thread link copied. Other devices need cloud access or the exported review file.', 'review-link.txt')}>Copy thread link</button><button onClick={closeThread}>Close thread</button></div>
          <ol className="lr-messages">{sortEvents(active.events).map(item => <li key={item.id} className={item.author === 'ai' ? 'by-ai' : ''}><div><strong>{item.author === 'ai' ? 'AI developer' : 'Designer'}</strong><time dateTime={item.at}>{new Date(item.at).toLocaleString()}</time></div>{item.status && <small>{item.status === 'resolved' ? 'Marked resolved' : 'Reopened'}</small>}{item.verdict && <small className={`lr-verdict ${item.verdict}`}>{VERDICT_NAMES[item.verdict]}</small>}<p>{item.body}</p></li>)}</ol>
          <form onSubmit={e => { e.preventDefault(); addReply(); }}><label>Reply as designer<textarea maxLength={8000} rows={4} value={reply} onChange={e => setReply(e.target.value)} placeholder="Add feedback, a decision, or a playtest result…" /></label><div className="lr-actions"><button className="lr-primary" disabled={!reply.trim()}>Reply</button><button type="button" disabled={!reply.trim()} onClick={() => addReply(threadStatus(active) === 'open' ? 'resolved' : 'open')}>{threadStatus(active) === 'open' ? 'Reply & resolve' : 'Reply & reopen'}</button></div>{!assetId && <div className="lr-actions lr-verdicts" role="group" aria-label="Your verdict on this thread (the comment above is optional)"><span>Verdict</span>{(['agree', 'disagree', 'rework'] as const).map(verdict => <button key={verdict} type="button" className={`lr-verdict ${verdict}`} aria-pressed={threadVerdict(active) === verdict} onClick={() => addReply(undefined, verdict)}>{VERDICT_NAMES[verdict]}</button>)}</div>}</form><small className="lr-id">Thread {active.id}</small>
        </div>;
  return <section className={`level-review ${assetId ? "asset-review" : ""}`} aria-label={assetId ? "3D asset review" : "Level design review"} data-map-revision={revision} data-review-panel={panel}>
    <header className="lr-header"><div><span className="lr-eyebrow">DESIGN WORKSPACE / {assetId ? asset?.category ?? "ASSET" : region.shortName}</span><h2>{assetId ? "Model review" : "Level review"}<span>●</span></h2><p>{assetId ? "Point to a surface. Discuss the detail. Revisit the same view." : "Point to a place. Discuss the intent. Test the change."}</p></div><button className="lr-local" aria-live="polite" aria-expanded={cloudOpen} aria-controls="review-cloud-panel" disabled={!cloud.available} onClick={() => setCloudOpen(!cloudOpen)}><span data-cloud-status>{cloud.status}</span> · Sync</button></header>
    <nav className="lr-workspaces" aria-label="Design review workspaces"><a onClick={e => { if (onWorkspaceChange) { e.preventDefault(); onWorkspaceChange('maps'); } }} href={`/debug?review=${district}${testQuery}`} aria-current={!assetId ? 'page' : undefined}>Maps</a><a onClick={e => { if (onWorkspaceChange) { e.preventDefault(); onWorkspaceChange('models'); } }} href={`/debug?asset=prop/vending${testQuery}`} aria-current={assetId ? 'page' : undefined}>3D models</a></nav>
    {assetId && <label className="lr-asset-picker">Review asset<select value={assetId} onChange={e => onAssetChange ? onAssetChange(e.target.value) : window.location.assign(`/debug?asset=${encodeURIComponent(e.target.value)}${testQuery}`)}>{!asset && <option value={assetId}>Unavailable asset: {assetId}</option>}{(['Street props', 'Animals', 'Weapons', 'Operators'] as const).map(category => <optgroup key={category} label={category}>{REVIEW_ASSETS.filter(a => a.category === category).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</optgroup>)}</select></label>}
    <div className="lr-tools">
      <button className="lr-primary" aria-pressed={placing} onClick={() => extending ? (setPlacing(false), setExtending(false), setPanel('discussion')) : requestLeave(() => { setPanel('canvas'); setKind('discussion'); setReply(''); setPlacing(!placing); setAnchor(null); setSelected(''); setTitle(''); setBody(''); setLevel('Ground / unspecified'); })}>＋ {placing ? extending ? 'Cancel point' : 'Cancel pin' : 'Pin a comment'}</button>
      {assetId && <button onClick={() => requestLeave(() => { setKind('discussion'); setReply(''); setPlacing(false); setSelected(''); setAnchor({ x: 0, z: 0, level: 'Whole model' }); setLevel('Whole model'); setTitle(''); setBody(''); })}>Comment on whole model</button>}
      <details ref={more} className="lr-more" onKeyDown={e => { if (e.key === 'Escape') { e.currentTarget.open = false; e.currentTarget.querySelector('summary')?.focus(); } }} onClick={e => { if ((e.target as HTMLElement).closest('button')) e.currentTarget.open = false; }}><summary>Share & files</summary><div className="lr-more-actions"><button onClick={() => download(JSON.stringify(document, null, 2), `blockplay-${collection}-review.json`)}>Export review</button>
      <button onClick={() => file.current?.click()}>Import replies</button>
      <button onClick={() => void copy(reviewBrief(document, target), 'Review brief copied. Attach the exported JSON for editable replies.', `${target.replace("/", "-")}-review.txt`)}>Copy AI brief</button>
      </div></details>
      <input ref={file} hidden type="file" accept=".json,application/json" aria-label="Import review JSON" onChange={e => { const upload = e.target.files?.[0]; if (upload) void importFile(upload); e.target.value = ''; }} />
    </div>
    {cloud.available && <details id="review-cloud-panel" className="lr-cloud" open={cloudOpen} onToggle={e => setCloudOpen(e.currentTarget.open)}>
      <summary>{cloud.token ? 'Private cloud workspace' : 'Connect cloud sync'}</summary>
      <p>{cloud.token ? 'Connected to the shared board. Changes sync automatically; other devices refresh within 15 seconds. Anyone with the private link can read and edit.' : 'Open your private collaboration link, or paste it below. Connecting merges this browser’s threads into the shared board.'}</p>
      {cloud.token ? <div className="lr-actions"><button onClick={cloud.retry}>Sync now</button><button onClick={() => void copy(`${window.location.origin}/debug?${targetQuery}${testQuery}#review-key=${cloud.token}`, 'Private collaboration link copied. Anyone with it can read and edit this board.', 'private-level-review-link.txt')}>Copy private link</button><button onClick={() => { cloud.disconnect(); if (account.review) void detachReview(); }}>{account.review ? 'Disconnect and remove from account' : 'Disconnect'}</button></div> : <form onSubmit={event => { event.preventDefault(); if (cloud.connect(access)) setAccess(''); }}><label>Private collaboration link<input type="password" autoComplete="off" value={access} onChange={event => setAccess(event.target.value)} /></label><button type="submit">Connect & sync threads</button></form>}
      {cloud.problem && <p role="alert" className="lr-warning">{cloud.problem} <button onClick={cloud.retry}>Retry sync</button></p>}
      {account.name
        ? <p data-review-account>Signed in as <strong>{account.name}</strong>. {account.review ? 'This access is saved on your account: signing in on another device connects it, with no link to keep.' : cloud.token ? 'Saving this access on your account…' : 'Connect once with the private link and the access stays on your account.'}</p>
        : account.available && <details className="lr-account"><summary>{cloud.token ? 'Sign in to keep this access on your account' : 'Sign in, if your account already has access'}</summary><AccountPanel plain /></details>}
      <small>Cloud threads remain saved when you disconnect. A copy stays in this browser; export it before clearing site data while offline.</small>
    </details>}
    {(error || notice || cloud.problem) && <div className="lr-feedback" aria-live="polite">{error ? <><strong role="alert">{error}</strong><button onClick={() => { try { download(localStorage.getItem(reviewCacheKey(collection)) ?? '', 'level-review-storage-backup.txt', 'text/plain'); } catch { setNotice('Browser storage is unavailable. Export review still downloads the loaded threads.'); } }}>Export saved backup</button></> : cloud.problem || notice}<button className="lr-dismiss" aria-label="Dismiss notification" onClick={() => setNotice('')} hidden={!notice || !!error || !!cloud.problem}>×</button></div>}
    <div className="lr-panel-switch" role="group" aria-label="Review panels"><button aria-pressed={panel === 'canvas'} onClick={() => setPanel('canvas')}>{assetId ? 'Model' : scene ? '3D layout' : plan ? 'Plan' : 'Map'}</button><button aria-pressed={panel === 'discussion'} onClick={() => setPanel('discussion')}>Discussion · {scoped.length}{anchor ? ' · Draft' : ''}</button></div>
    <div className="lr-layout" ref={layoutNode} style={sideWidth === null ? undefined : { '--lr-side': `${sideWidth}px` } as CSSProperties}>
      <div className="lr-side-resizer" role="separator" aria-orientation="vertical" aria-label="Resize discussion panel" tabIndex={0} title="Drag to resize · double-click to reset"
        onPointerDown={e => dragResize(e, x => sizeSide((layoutNode.current?.getBoundingClientRect().right ?? window.innerWidth) - x))} onDoubleClick={() => { setSideWidth(null); storeSize(SIDE_KEY, null); }}
        onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); sizeSide((sideWidth ?? layoutNode.current?.querySelector('.lr-discussion')?.getBoundingClientRect().width ?? 360) + (e.key === 'ArrowLeft' ? 24 : -24)); } }} />
      <div className="lr-map-column">
        <div className="lr-map-heading"><strong>{assetId ? asset?.name ?? assetId : region.name}</strong>{assetId ? <span>3D / STATIC STUDY</span> : <div className="lr-view-switch" role="group" aria-label="Review view"><button aria-pressed={!scene && !plan} onClick={() => showLayout('map')}>Map</button><button aria-pressed={scene} onClick={() => showLayout('scene')}>3D layout</button>{plans.length > 0 && <div className="lr-show-switch" role="group" aria-label="What the view shows">{(['today', 'plan', 'both'] as const).map(option => <button key={option} aria-pressed={show === option} title={option === 'today' ? 'The level as it is built' : option === 'plan' ? 'The proposal on its own' : 'The proposal, with what stands today drawn over it'} onClick={() => showWhat(option)}>{option === 'today' ? 'Today' : option === 'plan' ? 'Plan' : 'Both'}</button>)}</div>}</div>}</div>
        {activePlan && <PlanBar plans={plans} plan={activePlan} level={planLevel} threads={threads} onPlan={setPlanId} onLevel={showLevel} onOpenThread={select} />}
        {sessionPicker}
        {!assetId && scoped.length > 0 && <div className="lr-tones" role="group" aria-label="What marks the threads on the map">
          <span className="lr-tones-label">{scoped.length} {scoped.length === 1 ? 'thread' : 'threads'}</span>
          {MARKS.map(mark => { const count = scoped.filter(t => threadMark(t) === mark).length, shown = !hiddenTones.includes(mark); return count > 0 && (mark === 'general'
            ? <span key={mark} className="lr-tone-off" title="About the whole district or a plan sheet, so there is no mark for them on the map. They head the list."><span className="lr-mark general" />{count} not on the map</span>
            : <button key={mark} aria-pressed={shown} data-tone={mark} title={`${shown ? 'Hide' : 'Show'} these on the map and in the list`} onClick={() => setHiddenTones(current => current.includes(mark) ? current.filter(t => t !== mark) : [...current, mark])}><span className={`lr-mark ${mark}`} />{count} {MARK_NAMES[mark](count)}</button>); })}
        </div>}
        {!assetId && earlier.length > 0 && <div className="lr-level-note" role="status">
          <span><strong>Written on an earlier version of this level.</strong> {!thenStanding ? 'The map from then was not kept, so check each mark against today.' : nearCount ? `${nearCount} of its ${earlier.length} ${earlier.length === 1 ? 'thread' : 'threads'} ${nearCount === 1 ? 'has' : 'have'} a change within ${NEAR_METRES} m.${thenStanding.changes.length <= MAX_RINGS ? ' Changes are ringed on the map.' : ' Much of the level has changed.'}` : 'Nothing has changed close to its marks.'}</span>
          {thenStanding && layout === 'map' && <span className="lr-ground-switch" role="group" aria-label="Which map to read this review over"><button aria-pressed={!showThen} onClick={() => setGround('now')}>Map now</button><button aria-pressed={showThen} onClick={() => setGround('then')}>Map then</button></span>}
        </div>}
        {assetId ? <><ModelReviewViewer assetId={assetId} placing={placing} draft={anchor} threads={placed} numbers={Object.fromEntries(threads.map((thread, i) => [thread.id, i + 1]))} selected={active} onPick={confirmPin} onCancel={() => setPlacing(false)} onSelect={select} onRevision={setAssetRevision} />
          {asset && <details className="lr-method"><summary>Developer context · {asset.name}</summary><p>{asset.description}</p><p>{asset.rationale}</p><p>Source: {asset.source.startsWith('https://') ? <a href={asset.source} target="_blank" rel="noreferrer">Species reference ↗</a> : <code>{asset.source}</code>} · <a href={asset.gallery}>Original gallery ↗</a></p><button onClick={() => requestLeave(() => { setReply(''); setPlacing(false); setAnchor({ x: 0, z: 0, level: 'Whole model' }); setLevel('Whole model'); setTitle(`Design intent: ${asset.name}`.slice(0, 160)); setBody(''); setKind('design-note'); setSelected(''); })}>Discuss the design intent</button></details>}</> : scene ? <DistrictReviewViewer district={district} plan={activePlan} planShow={show} placing={placing} draft={anchor} draftShape={draftShape} threads={placed} numbers={Object.fromEntries(threads.map((thread, i) => [thread.id, i + 1]))} selected={active} onPick={confirmPin} onCancel={() => setPlacing(false)} onSelect={select} onDetached={setDetached} /> : plan ? <PlanSheet plan={activePlan!} level={planLevel} district={district} /> : <>
        <div ref={frame} className={`lr-map ${placing ? 'is-placing' : ''}`}>
          <div ref={mapSurface} className="lr-map-surface" data-map-zoom={zoom} data-map-center={JSON.stringify(focus)}><svg ref={svg} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} tabIndex={0} role="group" aria-label="Review map. In pin mode drag the pointer, then choose Pin here. Enter focuses the pointer. Arrows pan the map; plus and minus zoom." onKeyDown={e => {
            if (e.target !== e.currentTarget) return;
            const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
            if (directions[e.key]) { e.preventDefault(); pan(...directions[e.key]); }
            if (e.key === '+' || e.key === '=') { e.preventDefault(); mapCamera.zoomBy(1.5); }
            if (e.key === '-') { e.preventDefault(); mapCamera.zoomBy(1 / 1.5); }
            if (e.key === '0') { e.preventDefault(); mapCamera.fly({ zoom: 1, center: middle }); }
            if (e.key === 'Enter' && placing) { e.preventDefault(); frame.current?.querySelector<HTMLButtonElement>('.lr-pointer-handle')?.focus(); }
            if (e.key === 'Escape') setPlacing(false);
          }}>
            <defs><clipPath id={clip}><rect width={WIDTH} height={HEIGHT} /></clipPath>{(['existing', 'problem', 'proposal'] as const).map(tone => <marker key={tone} id={`${clip}-${tone}`} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0L10,5L0,10z" fill={REVIEW_SHAPE_COLORS[tone]} /></marker>)}</defs>
            <g clipPath={`url(#${clip})`}>
              <g transform={map.transform} data-detail={map.scale > 2.6 ? 'fine' : 'coarse'} style={{ '--lr-u': 1 / map.scale } as CSSProperties}>
                <MapGround region={region} features={built.features} plan={activePlan?.ground ? activePlan : undefined} outline={show === 'both'} then={showThen && !activePlan?.ground ? thenStanding!.then : undefined} decor={!showThen || thenStanding!.then!.schematic === schematic} />
                {thenStanding && !activePlan?.ground && thenStanding.changes.length <= MAX_RINGS && <g className="lr-level-changes" pointerEvents="none">{thenStanding.changes.map((c, i) => <circle key={i} cx={c.x} cy={c.z} r={Math.max(c.radius, 3) + 2} vectorEffect="non-scaling-stroke" />)}</g>}
                <MapGrid bounds={bounds} step={gridStep(map.scale)} />
              </g>
              {!activePlan && region.stamps.map((stamp, i) => <g key={i} className="lr-landmark" pointerEvents="none"><circle cx={map.x(stamp.x)} cy={map.y(stamp.z)} r="3" />{labels.has(String(i)) && <text x={labels.get(String(i))!.x} y={labels.get(String(i))!.y} textAnchor="middle">{stamp.name}</text>}</g>)}
              {placed.map(thread => thread.anchor.shape && drawing(thread.anchor.shape, thread.id, selected === thread.id, thread))}
              {draftShape && drawing(draftShape, 'draft', true)}
              {placed.map((thread) => <g key={thread.id} className={`lr-pin ${threadStatus(thread)} ${thread.kind}${standings.has(thread.id) && !showThen ? ' earlier' : ''}`} data-review-pin={thread.id} transform={`translate(${map.x(thread.anchor.x)},${map.y(thread.anchor.z)})`} role="button" tabIndex={placing ? -1 : 0} pointerEvents={placing ? "none" : undefined} aria-label={`${thread.title}, ${threadStatus(thread)}`} aria-pressed={selected === thread.id} onClick={e => { e.stopPropagation(); if (!panned.current) select(thread); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); select(thread); } }}>
                <title>{thread.title} · {thread.anchor.level}</title><circle className="lr-pin-ring" r="20" /><circle r="14" /><text textAnchor="middle" dy="5">{threadStatus(thread) === 'resolved' ? '✓' : threads.indexOf(thread) + 1}</text>
              </g>)}
              {anchor && <g transform={`translate(${map.x(anchor.x)},${map.y(anchor.z)})`} className="lr-draft-pin"><circle r="17" /><text textAnchor="middle" dy="5">＋</text></g>}
            </g>
            <g className="lr-scale" pointerEvents="none"><path d={`M16 ${HEIGHT - 22}v6h${bar.pixels}v-6`} /><text x={16 + bar.pixels / 2} y={HEIGHT - 26} textAnchor="middle">{bar.metres >= 1 ? bar.metres : bar.metres.toFixed(1)} m</text></g>
          </svg>{placing && <ReviewPointer resetKey={`${zoom}:${focus.x}:${focus.z}:${gestures.version}`} gesturing={gestures.active} pick={pickMap} onConfirm={confirmPin} onCancel={() => setPlacing(false)} surface="map" />}</div>
          <div className="lr-map-navigation" role="group" aria-label="Map navigation">
            <output ref={readout} className="lr-map-readout" aria-hidden="true" /><input type="range" aria-label="Zoom" min={0} max={Math.log2(MAP_ZOOM_MAX)} step={.01} value={Math.log2(zoom)} onChange={e => { mapCamera.stop(); applyCamera({ zoom: clampZoom(2 ** Number(e.target.value)), center: focus }); }} /><output>{zoom < 10 ? zoom.toFixed(1) : zoom.toFixed(0)}×</output><button disabled={zoom === 1 && Math.hypot(focus.x - middle.x, focus.z - middle.z) < .5} onClick={() => mapCamera.fly({ zoom: 1, center: middle })}>Fit</button>
          </div>
        </div>
        {activePlan ? <p className="lr-built-key" data-built-state={built.failed ? 'failed' : built.features ? 'ready' : 'loading'}>{activePlan.change ? <><span><i className="plan-added" />New in this plan</span><span><i className="plan-going" />Goes</span></> : <span><i className="plan-new" />Proposed building</span>}<span><i className="plan-kept" />Stands today, kept</span>{show === 'both' && <span><i className="plan-today" />Stands today, not in the plan</span>}<em>{built.features ? 'Kept landmarks are drawn from the real level.' : 'Kept landmarks are stand-in boxes until today’s level is read.'} A pin made here is marked as on the plan.</em></p> :
          <p className="lr-built-key" data-built-state={built.failed ? 'failed' : built.features ? 'ready' : 'loading'}>{built.failed ? 'Today’s buildings could not be drawn here; the map shows roads only.' : !built.features ? 'Drawing today’s buildings…' : <><span><i className="solid" />Solid</span><span><i className="low" />Low cover</span><span><i className="overhead" />Deck or roof overhead</span><span><i className="water" />Water</span><em>Generated from what the level collides with, as it is built now.</em></>}</p>}
        <p className="lr-map-hint">{placing ? 'Drag the pointer, release, then choose Pin here. Arrow keys move the pointer; Enter offers Pin here. Two fingers pan and pinch to zoom.' : 'Scroll or pinch to zoom on the cursor, drag to slide, double-click to step in. With the map focused: arrows, + − and 0 to fit. Select a pin or a drawing to read its thread. Gold: discussion · Teal: design note · ✓: resolved. Drawings: blue as built · red problem · green proposal · dashed sightline.'}</p>
        </>}
        <details className="lr-method"><summary>How we collaborate</summary><ol><li><strong>You point and explain.</strong> Pin a place on the schematic or on the 3D layout, name it, describe the problem or desired experience.</li><li><strong>Sync the discussion.</strong> Connect your private cloud workspace. The AI can fetch its threads and reply to the same IDs with intent, alternatives, tradeoffs and a test plan.</li><li><strong>Read replies here.</strong> Connected boards refresh automatically. Export/import is still available for backups and offline handoffs.</li><li><strong>Review in game, then resolve.</strong> Record what changed and how it played. Reopen with a comment if the result misses the intent.</li></ol><p>Connected threads are stored on Cloudflare. This board does not call an AI automatically. Author labels describe contributors, not verified identities. Schematic pins use world X/Z plus a floor label you type. 3D layout pins sit on a surface of the built district and save world X/Y/Z with the view they were placed from. Model pins store a mesh-local surface point and viewing angle in the frozen study pose; changed geometry asks for re-verification.</p></details>
      </div>
      <aside ref={discussion} className="lr-discussion" aria-label="Review threads" tabIndex={-1}>
        {anchor ? <form className="lr-compose" onSubmit={e => { e.preventDefault(); if (!title.trim() || !body.trim() || !level.trim()) return; const thread: ReviewThread = { id: crypto.randomUUID(), ...(assetId ? { asset: assetId } : { district }), title: title.trim(), kind, anchor: { ...anchor, level: level.trim(), ...(draftShape ? { shape: draftShape } : {}) }, mapRevision: revision, events: [event(body)] }; if (save({ ...emptyReview(collection), threads: [thread], ...(today && todayKey && !document.maps?.[todayKey] ? { maps: { [todayKey]: today } } : {}) })) { setSelected(thread.id); setAnchor(null); setFilter('all'); setSearch(''); } }}>
          <span className="lr-eyebrow">NEW THREAD · {assetId && !anchor.surface ? "WHOLE MODEL" : `${anchor.x.toFixed(2)}, ${anchor.z.toFixed(2)}${anchor.surface ? ` · Y ${anchor.surface.y.toFixed(2)}` : ""}${anchor.space ? ` · HEIGHT ${anchor.space.y.toFixed(2)} M` : ""}`}</span><h3>{assetId ? "What should we refine?" : "What should happen here?"}</h3>
          <label>Title<input ref={titleInput} required maxLength={160} value={title} onChange={e => setTitle(e.target.value)} placeholder={assetId ? "e.g. This edge needs a softer profile" : "e.g. This crossing feels too exposed"} /></label>
          <label>{assetId ? "Part / detail" : anchor.space ? "Surface / height (from the 3D scene; edit to name the place)" : "Floor / height (the schematic records none; pin in 3D layout to capture it)"}<input required maxLength={100} value={level} onChange={e => setLevel(e.target.value)} /></label>
          {!assetId && <fieldset className="lr-draw"><legend>Drawing (optional)</legend>
            <p>{points.length < 2 ? 'One point: a pin. Add points to draw a route, an area or a sightline through this place.' : `${points.length} points · ${shapeSummary(draftShape!)}`}</p>
            <div className="lr-actions"><button type="button" disabled={points.length >= MAX_SHAPE_POINTS} onClick={() => { setExtending(true); setPlacing(true); setPanel('canvas'); }}>＋ Add a point</button><button type="button" disabled={points.length < 2} onClick={() => setPoints(points.slice(0, -1))}>Undo last point</button></div>
            {points.length >= 2 && <><label>Drawn as<select value={draftKind} onChange={e => setShapeKind(e.target.value as ReviewShapeKind)}><option value="route">Route (a path people take)</option><option value="zone" disabled={points.length < 3}>Area (needs 3 points)</option><option value="sightline" disabled={points.length > 2}>Sightline (2 points)</option></select></label>
              <label>It shows<select value={shapeTone} onChange={e => setShapeTone(e.target.value as ReviewShapeTone)}><option value="problem">A problem</option><option value="proposal">A proposal</option><option value="existing">The level as built</option></select></label></>}
          </fieldset>}
          <label>Thread type<select value={kind} onChange={e => setKind(e.target.value as ReviewThread['kind'])}><option value="discussion">Discussion</option><option value="design-note">Design rationale</option></select></label>
          <label>Comment<textarea required maxLength={8000} rows={5} value={body} onChange={e => setBody(e.target.value)} placeholder="What you notice, what you want, and how we could test it…" /></label>
          <div className="lr-actions"><button className="lr-primary" type="submit">Post comment</button><button type="button" onClick={() => requestLeave(() => { setAnchor(null); setTitle(''); setBody(''); })}>Cancel</button></div>
        </form> : <><div className="lr-list-heading"><h3>Conversations <span>{scoped.length}</span></h3><span>{scoped.filter(t => threadStatus(t) === 'open').length} open</span></div>
          {sessionPicker}
          {active && !visible.includes(active) && threadDetail}
          {selected && !active && <p className="lr-warning">This thread is not available here. Import its review file, or choose a thread below.</p>}
          <label className="lr-search">Search threads<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Title, comment or floor…" /></label>
          <div className="lr-filters" role="group" aria-label="Filter threads">{(['all', 'open', 'resolved', 'design-note'] as const).map(value => <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value === 'design-note' ? 'Design notes' : value[0].toUpperCase() + value.slice(1)}</button>)}</div>
          {([['general', general, 'About the whole map'], ['placed', placed, 'Marked on the map']] as const).map(([group, list, heading]) => list.length > 0 && <Fragment key={group}>
            {!assetId && general.length > 0 && <h4 className="lr-list-group">{heading} <span>{list.length}</span></h4>}
            <div className="lr-thread-list">{list.map(thread => { const mark = threadMark(thread), status = threadStatus(thread); const open = thread.id === active?.id; return <div key={thread.id} className="lr-thread-item" data-open={open || undefined}><button className="lr-thread-row" aria-expanded={open} onClick={() => open ? closeThread() : select(thread)}><span className={`lr-number ${thread.kind} ${status} ${mark === 'general' ? 'general' : ''}`}>{status === 'resolved' ? '✓' : threads.indexOf(thread) + 1}</span><span><small className="lr-thread-tags">{!assetId && <span className="lr-tag"><span className={`lr-mark ${mark}`} />{mark === 'general' ? 'Not on the map' : mark === 'pin' ? 'Pin' : `${TONE_NAMES[mark]} ${SHAPE_NAMES[thread.anchor.shape!.kind].toLowerCase()}`}</span>}{standings.has(thread.id) && <span className={`lr-tag earlier${standings.get(thread.id)!.near ? ' near' : ''}`}>{standings.get(thread.id)!.near ? 'Level changed here' : 'Earlier level'}</span>}{thread.kind === 'design-note' && <span className="lr-tag">Design note</span>}{status === 'resolved' && <span className="lr-tag">Resolved</span>}{threadVerdict(thread) && <em className={`lr-verdict ${threadVerdict(thread)}`}>{VERDICT_NAMES[threadVerdict(thread)!]}</em>}</small><strong>{thread.title}</strong><p>{thread.events[0].body}</p><small>{thread.events.length} {thread.events.length === 1 ? 'comment' : 'comments'} · {thread.anchor.level}</small></span><span className="lr-chevron" aria-hidden="true">{open ? '▾' : '▸'}</span></button>{open && threadDetail}</div>; })}</div>
          </Fragment>)}
          {!visible.length && <div className="lr-empty"><span>＋</span><h3>{threads.length ? 'No matching threads' : assetId ? 'Start with a detail' : 'Start with a place'}</h3><p>{threads.length ? 'Try another filter or search.' : assetId ? 'Pin a surface detail, or comment on the whole model. We can discuss shape, materials and visual clarity in context.' : 'Pin a confusing route, a strong viewpoint, or an idea worth testing. We can discuss it in context.'}</p></div>}
        </>}
      </aside>
    </div>
  </section>;
}
