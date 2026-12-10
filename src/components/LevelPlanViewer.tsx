import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useReviewGestures } from './use-review-gestures';
import { getRegion } from '../game/regions';
import type { RegionId } from '../game/region-ids';
import type { RegionBounds } from '../game/region-collision';
import { clampDistrictView, districtOverview, DISTRICT_REVIEW_FOV, panDistrictView, placeDistrictCamera } from '../game/district-review';
import type { ReviewSceneView, ReviewThread } from '../game/level-review';
import { PLAN_LEVELS, PLAN_LEVEL_NAMES, PLAN_LEVEL_QUESTIONS, planAreasInOrder, planCentre, planArea, planLevelDrawn, planLevelVerdict, planLinkLine, planOutline, planPath, streetPavement, svgPlanPath, type LevelPlan, type PlanLevel, type PlanPoint, type PlanStop } from '../game/level-plan';
import { PLAN_COLORS, buildPlanMassing, disposePlanGroup, planFloor, planLights } from '../game/level-plan-scene';
import { plansFor } from '../plans';
import './level-plan.css';

const EYE = 1.6, WALK_FOV = 70;
const VERDICT_WORDS = { agree: 'Agreed', disagree: 'Rejected', rework: 'Rework' } as const;
const ROLE_COLORS = { spawn: '#c2571a', objective: '#b8860b', landmark: '#4b5d7a', quarter: '#2f7d6c' } as const;
const query = (key: string) => new URLSearchParams(window.location.search).get(key);
function setQuery(values: Record<string, string>) {
  const next = new URLSearchParams(window.location.search); for (const [key, value] of Object.entries(values)) next.set(key, value);
  window.history.replaceState(window.history.state, '', `${window.location.pathname}?${next}${window.location.hash}`);
}

/** A proposal for the district at five levels of detail. Nothing here is the built level; see docs/LEVEL-PLANS.md. */
export default function LevelPlanViewer({ district, threads, onOpenThread }: { district: RegionId; threads: readonly ReviewThread[]; onOpenThread(thread: ReviewThread): void }) {
  const plans = plansFor(district), region = getRegion(district);
  const [planId, setPlanId] = useState(() => plans.find(p => p.id === query('plan'))?.id ?? plans[0]?.id ?? '');
  const plan = plans.find(p => p.id === planId) ?? plans[0];
  const [level, setLevel] = useState<PlanLevel>(() => PLAN_LEVELS.find(l => l === query('level')) ?? 'sketch');
  const [today, setToday] = useState(false);
  useEffect(() => { if (plan) setQuery({ plan: plan.id, level }); }, [plan, level]);
  if (!plan) return <div className="lp-empty"><strong>No plan drawn for {region.name} yet.</strong><p>A plan is a proposal drawn before anything is built: first as a sketch of places, then a ground plan, grey massing, a walk through it at eye height and one finished corner.</p></div>;
  const drawn = planLevelDrawn(plan, level), thread = threads.find(t => t.id === plan.threads?.[level]);
  const waiting = PLAN_LEVELS.slice(0, PLAN_LEVELS.indexOf(level)).find(l => planLevelVerdict(plan, l, threads) !== 'agree');
  return <div className="level-plan" data-level={level}>
    <header className="lp-head">
      <div><span className="lp-kicker">Plan · drawn {plan.drawn} · not built</span><h3>{plan.title}</h3><p>{plan.summary}</p></div>
      {plans.length > 1 && <label>Plan <select value={plan.id} onChange={e => setPlanId(e.target.value)}>{plans.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>}
    </header>
    <div className="lp-levels" role="tablist" aria-label="Level of detail">{PLAN_LEVELS.map((l, i) => {
      const verdict = planLevelVerdict(plan, l, threads), has = planLevelDrawn(plan, l);
      return <button key={l} role="tab" aria-selected={l === level} data-verdict={verdict ?? (has ? 'open' : 'none')} onClick={() => setLevel(l)}><b>{i + 1}</b><span>{PLAN_LEVEL_NAMES[l]}</span><small>{verdict ? VERDICT_WORDS[verdict] : has ? 'No verdict yet' : 'Not drawn'}</small></button>;
    })}</div>
    <div className="lp-question"><strong>{PLAN_LEVEL_QUESTIONS[level]}</strong>
      {drawn && waiting && <span>Drawn ahead of your verdict on the {PLAN_LEVEL_NAMES[waiting].toLowerCase()}.</span>}
      <span className="lp-actions">
        {drawn && level !== 'walk' && level !== 'corner' && <label className="lp-toggle"><input type="checkbox" checked={today} onChange={e => setToday(e.target.checked)} /> {level === 'massing' ? 'Ghost today’s level over it' : 'Show today’s roads'}</label>}
        {thread ? <button onClick={() => onOpenThread(thread)}>Discuss this level</button> : drawn ? <em>Not posted for review yet.</em> : null}
      </span>
    </div>
    {!drawn ? <div className="lp-empty"><strong>The {PLAN_LEVEL_NAMES[level].toLowerCase()} is not drawn yet.</strong><p>{level === 'corner' ? 'One corner gets built properly once the massing is agreed, so the finish can be judged before the whole district gets it.' : 'It is drawn once the level before it is agreed.'}</p></div>
      : level === 'sketch' ? <Sketch plan={plan} bounds={region.bounds} roads={today ? region.mapRoads : []} />
      : level === 'ground' ? <Ground plan={plan} bounds={region.bounds} roads={today ? region.mapRoads : []} />
      : level === 'massing' ? <Orbit key={plan.id} bounds={region.bounds} ghost={today ? district : undefined} build={async () => buildPlanMassing(plan, region.bounds)} label={`Grey massing of ${plan.title}`} />
      : level === 'walk' ? <Walk key={plan.id} plan={plan} district={district} />
      : <Orbit key={`${plan.id}-corner`} bounds={region.bounds} focus={plan.corner} build={() => plan.corner!.build()} label={plan.corner!.name} note={plan.corner!.note} />}
  </div>;
}

type Roads = readonly { readonly points: readonly { x: number; z: number }[] }[];
const frame = (bounds: RegionBounds) => `${bounds.minX} ${bounds.minZ} ${bounds.maxX - bounds.minX} ${bounds.maxZ - bounds.minZ}`;
function TodayRoads({ roads }: { roads: Roads }) {
  return <g className="lp-today">{roads.map((road, i) => <polyline key={i} points={road.points.map(p => `${p.x},${p.z}`).join(' ')} />)}</g>;
}
function Furniture({ bounds }: { bounds: RegionBounds }) {
  const x = bounds.minX + 14, z = bounds.maxZ - 14;
  return <g className="lp-furniture"><line x1={x} y1={z} x2={x + 50} y2={z} /><line x1={x} y1={z - 3} x2={x} y2={z + 3} /><line x1={x + 50} y1={z - 3} x2={x + 50} y2={z + 3} /><text x={x + 25} y={z - 5} textAnchor="middle">50 m</text>
    <path d={`M${bounds.maxX - 20} ${bounds.minZ + 34}l6 -22l6 22l-6 -5z`} /><text x={bounds.maxX - 14} y={bounds.minZ + 46} textAnchor="middle">N</text></g>;
}

function Sketch({ plan, bounds, roads }: { plan: LevelPlan; bounds: RegionBounds; roads: Roads }) {
  const { places, links } = plan.sketch;
  return <div className="lp-sheet"><svg viewBox={frame(bounds)} role="img" aria-label={`Sketch of ${plan.title}: ${places.length} places and how they connect`}>
    <rect className="lp-land" x={bounds.minX} y={bounds.minZ} width={bounds.maxX - bounds.minX} height={bounds.maxZ - bounds.minZ} />
    {plan.ground?.areas.filter(a => a.kind === 'water').map(a => <path key={a.id} className="lp-sketch-water" d={svgPlanPath(planOutline(a), true)} />)}
    <TodayRoads roads={roads} />
    {links.map((link, i) => <path key={i} className={`lp-link ${link.kind}`} d={svgPlanPath(planLinkLine(link, places), false)} />)}
    {places.map(place => <g key={place.id} className={`lp-place ${place.role}`}><circle cx={place.at[0]} cy={place.at[1]} r={place.radius} fill={ROLE_COLORS[place.role]} stroke={ROLE_COLORS[place.role]} /><text x={place.at[0]} y={place.at[1] + (place.radius > 20 ? 3 : place.radius + 9)} textAnchor="middle">{place.name}</text></g>)}
    <Furniture bounds={bounds} />
  </svg>
  <div className="lp-legend"><span><i style={{ background: ROLE_COLORS.spawn }} />Team start</span><span><i style={{ background: ROLE_COLORS.objective }} />Flag</span><span><i style={{ background: ROLE_COLORS.quarter }} />Quarter</span><span><i style={{ background: ROLE_COLORS.landmark }} />Landmark</span><span><i className="line main" />Main way</span><span><i className="line side" />Side way</span><span><i className="line water" />Over the water</span></div>
  <ul className="lp-notes">{places.filter(p => p.note).map(p => <li key={p.id}><strong>{p.name}.</strong> {p.note}</li>)}</ul></div>;
}

function Ground({ plan, bounds, roads }: { plan: LevelPlan; bounds: RegionBounds; roads: Roads }) {
  const ground = plan.ground!, [names, setNames] = useState(true);
  const streets = useMemo(() => ground.streets.map(street => ({ street, line: planPath(street) })), [ground]);
  const middle = (line: readonly PlanPoint[]) => line[Math.floor(line.length / 2)];
  return <div className="lp-sheet"><svg viewBox={frame(bounds)} role="img" aria-label={`Ground plan of ${plan.title}`}>
    <rect className="lp-land" x={bounds.minX} y={bounds.minZ} width={bounds.maxX - bounds.minX} height={bounds.maxZ - bounds.minZ} />
    {planAreasInOrder(ground.areas).map(area => <path key={area.id} d={svgPlanPath(planOutline(area), true)} fill={PLAN_COLORS[area.kind]} />)}
    {streets.filter(s => streetPavement(s.street)).map(({ street, line }) => <path key={street.id} className="lp-street" d={svgPlanPath(line, false)} stroke={PLAN_COLORS.pavement} strokeWidth={street.width + streetPavement(street) * 2} />)}
    {streets.filter(s => s.street.kind !== 'bridge').map(({ street, line }) => <path key={street.id} className="lp-street" d={svgPlanPath(line, false)} stroke={PLAN_COLORS[street.kind]} strokeWidth={street.width} />)}
    {ground.blocks.map(block => <path key={block.id} className={block.keep ? 'lp-block kept' : 'lp-block'} d={svgPlanPath(planOutline(block), true)} />)}
    {streets.filter(s => s.street.kind === 'bridge').map(({ street, line }) => <path key={street.id} className="lp-street lp-bridge" d={svgPlanPath(line, false)} stroke={PLAN_COLORS.bridge} strokeWidth={street.width} />)}
    <TodayRoads roads={roads} />
    {plan.sketch.places.filter(p => p.role === 'spawn' || p.role === 'objective').map(p => <g key={p.id} className="lp-marker"><circle cx={p.at[0]} cy={p.at[1]} r={5} fill={ROLE_COLORS[p.role]} /><text x={p.at[0]} y={p.at[1] - 8} textAnchor="middle">{p.name}</text></g>)}
    {names && <g className="lp-names">
      {streets.filter(s => s.street.name && s.line.length > 2).map(({ street, line }) => <text key={street.id} x={middle(line)[0]} y={middle(line)[1] - street.width / 2 - 2} textAnchor="middle">{street.name}</text>)}
      {ground.blocks.filter(b => b.name && !b.base && planArea(b.outline) > 500).map(b => { const c = planCentre(b.outline); return <text key={b.id} className="block" x={c[0]} y={c[1] + 2} textAnchor="middle">{b.name}</text>; })}
    </g>}
    <Furniture bounds={bounds} />
  </svg>
  <div className="lp-legend"><span><i style={{ background: PLAN_COLORS.block }} />New building</span><span><i style={{ background: PLAN_COLORS.kept }} />Stands today, unchanged</span><span><i style={{ background: PLAN_COLORS.road }} />Road</span><span><i style={{ background: PLAN_COLORS.walk }} />Walk</span><span><i style={{ background: PLAN_COLORS.plaza }} />Paved square</span><span><i style={{ background: PLAN_COLORS.planting }} />Planting</span><span><i style={{ background: PLAN_COLORS.water }} />Water</span>
    <label className="lp-toggle"><input type="checkbox" checked={names} onChange={e => setNames(e.target.checked)} /> Names</label></div></div>;
}

/** One WebGL context, or null when the browser has none. Views draw on demand, so the frame is kept for stills and checks. */
function createRenderer(canvas?: HTMLCanvasElement) {
  try { const renderer = new THREE.WebGLRenderer({ antialias: true, canvas, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setClearColor('#dfe7ea'); return renderer; }
  catch { return null; }
}
const NO_WEBGL = 'This view needs WebGL, which this browser is not providing.';
/** Today's level as a tint: cut to the playable bounds and lifted off the ground, so only what stands there shows. */
const ghostMaterial = (bounds: RegionBounds) => new THREE.MeshBasicMaterial({ color: '#c2571a', transparent: true, opacity: .3, depthWrite: false, clippingPlanes: [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), -bounds.minX), new THREE.Plane(new THREE.Vector3(-1, 0, 0), bounds.maxX), new THREE.Plane(new THREE.Vector3(0, 0, 1), -bounds.minZ), new THREE.Plane(new THREE.Vector3(0, 0, -1), bounds.maxZ), new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.2)] });

function Orbit({ bounds, build, ghost, focus, label, note }: { bounds: RegionBounds; build(): Promise<THREE.Object3D>; ghost?: RegionId; focus?: { at: PlanPoint; span: number }; label: string; note?: string }) {
  const stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), redraw = useRef(() => {});
  const home = (): ReviewSceneView => focus ? { x: focus.at[0], y: 2, z: focus.at[1], yaw: .6, pitch: .45, distance: focus.span * 1.6 } : districtOverview(bounds);
  const view = useRef<ReviewSceneView>(home()), built = useRef<{ scene: THREE.Scene; dispose?: () => void } | null>(null);
  const [state, setState] = useState<'building' | 'ready' | 'error'>('building'), [error, setError] = useState(''), [ghostState, setGhostState] = useState<'off' | 'loading' | 'on' | 'error'>('off');
  const change = (next: ReviewSceneView) => { view.current = clampDistrictView(next, bounds); redraw.current(); };
  useReviewGestures(stage, gesture => change({ ...panDistrictView(view.current, gesture.to.x - gesture.from.x, gesture.to.y - gesture.from.y), distance: view.current.distance / gesture.scale }));
  useEffect(() => {
    const node = canvas.current!, host = stage.current!, renderer = createRenderer(node);
    if (!renderer) { setError(NO_WEBGL); setState('error'); return; }
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(DISTRICT_REVIEW_FOV, 1.5, .5, 6000); let content: THREE.Object3D | null = null, gone = false, queued = 0;
    scene.add(planLights()); renderer.autoClear = false; renderer.localClippingEnabled = true; const tint = ghostMaterial(bounds);
    const draw = () => {
      queued = 0; const rect = host.getBoundingClientRect(); if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false); camera.aspect = rect.width / rect.height; camera.updateProjectionMatrix(); placeDistrictCamera(camera, view.current);
      renderer.clear(); renderer.render(scene, camera);
      if (built.current) { const world = built.current.scene, fog = world.fog, background = world.background; world.overrideMaterial = tint; world.fog = null; world.background = null; renderer.render(world, camera); world.overrideMaterial = null; world.fog = fog; world.background = background; }
    };
    redraw.current = () => { if (!queued) queued = requestAnimationFrame(draw); };
    build().then(object => { if (gone) { disposePlanGroup(object); return; } content = object; scene.add(object); setState('ready'); redraw.current(); }, cause => { if (!gone) { setError(cause instanceof Error ? cause.message : 'The view could not be built.'); setState('error'); } });
    let drag: { x: number; y: number; slide: boolean } | null = null;
    const down = (e: PointerEvent) => { if (e.pointerType === 'touch' && !e.isPrimary) return; drag = { x: e.clientX, y: e.clientY, slide: e.shiftKey || e.button === 2 }; node.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!drag) return; const rect = host.getBoundingClientRect(), dx = (e.clientX - drag.x) / rect.height, dy = (e.clientY - drag.y) / rect.height; drag = { ...drag, x: e.clientX, y: e.clientY };
      change(drag.slide ? panDistrictView(view.current, dx, dy) : { ...view.current, yaw: view.current.yaw - dx * 3, pitch: view.current.pitch + dy * 2 });
    };
    const up = () => { drag = null; }, wheel = (e: WheelEvent) => { e.preventDefault(); change({ ...view.current, distance: view.current.distance * Math.exp(e.deltaY * .0012) }); }, menu = (e: Event) => e.preventDefault();
    const key = (e: KeyboardEvent) => {
      const step = e.shiftKey ? .12 : .06, moves: Record<string, () => ReviewSceneView> = {
        ArrowLeft: () => e.shiftKey ? { ...view.current, yaw: view.current.yaw - step } : panDistrictView(view.current, step, 0), ArrowRight: () => e.shiftKey ? { ...view.current, yaw: view.current.yaw + step } : panDistrictView(view.current, -step, 0),
        ArrowUp: () => e.shiftKey ? { ...view.current, pitch: view.current.pitch + step } : panDistrictView(view.current, 0, step), ArrowDown: () => e.shiftKey ? { ...view.current, pitch: view.current.pitch - step } : panDistrictView(view.current, 0, -step),
        '+': () => ({ ...view.current, distance: view.current.distance / 1.15 }), '=': () => ({ ...view.current, distance: view.current.distance / 1.15 }), '-': () => ({ ...view.current, distance: view.current.distance * 1.15 }),
      };
      if (moves[e.key]) { e.preventDefault(); change(moves[e.key]()); }
    };
    node.addEventListener('pointerdown', down); node.addEventListener('pointermove', move); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up); node.addEventListener('contextmenu', menu); node.addEventListener('keydown', key); host.addEventListener('wheel', wheel, { passive: false });
    const resize = new ResizeObserver(() => redraw.current()); resize.observe(host);
    return () => {
      gone = true; resize.disconnect(); cancelAnimationFrame(queued); redraw.current = () => {};
      node.removeEventListener('pointerdown', down); node.removeEventListener('pointermove', move); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up); node.removeEventListener('contextmenu', menu); node.removeEventListener('keydown', key); host.removeEventListener('wheel', wheel);
      if (content) disposePlanGroup(content); built.current?.dispose?.(); built.current = null; tint.dispose(); renderer.dispose();
    };
    // The plan and corner are fixed for the life of this component: the parent remounts it by key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ghost) { built.current?.dispose?.(); built.current = null; setGhostState('off'); redraw.current(); return; }
    let gone = false; setGhostState('loading');
    // Building a district blocks the page for a few seconds; let the "loading" label paint first.
    const timer = window.setTimeout(() => {
      try { const world = getRegion(ghost).build(); world.animate(0); world.scene.updateMatrixWorld(true); if (gone) { world.dispose?.(); return; } built.current = world; setGhostState('on'); redraw.current(); }
      catch { if (!gone) setGhostState('error'); }
    }, 60);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [ghost]);
  return <div className="lp-orbit">
    <div className="lp-stage" ref={stage}><canvas ref={canvas} tabIndex={0} aria-label={`${label}. Drag to orbit, Shift-drag to slide, wheel to zoom.`} />
      {state !== 'ready' && <p className="lp-stage-note" role="status">{state === 'building' ? 'Building the view…' : error}</p>}
      {ghostState === 'loading' && <p className="lp-stage-note" role="status">Building today’s level…</p>}{ghostState === 'error' && <p className="lp-stage-note" role="alert">Today’s level could not be built here.</p>}</div>
    <div className="lp-legend"><button onClick={() => change(home())}>Overview</button><button onClick={() => change({ ...view.current, yaw: 0, pitch: 1.5 })}>Top</button><button onClick={() => change({ ...view.current, pitch: .12, distance: Math.min(view.current.distance, 160) })}>Low</button>
      <span>Drag orbits · Shift-drag or two fingers slide · wheel or pinch zooms</span>{ghostState === 'on' && <span><i style={{ background: '#c2571a', opacity: .5 }} />Today’s level</span>}</div>
    {note && <p className="lp-caption">{note}</p>}
  </div>;
}

type Still = { plan: string; today?: string; covered?: boolean };
/** The same spot and heading twice: in the grey massing, and in the level as it stands. */
function Walk({ plan, district }: { plan: LevelPlan; district: RegionId }) {
  const stops = plan.walk!, region = getRegion(district);
  const [stills, setStills] = useState<Still[]>([]), [state, setState] = useState<'plan' | 'today' | 'done' | 'error'>('plan'), [error, setError] = useState('');
  useEffect(() => {
    const renderer = createRenderer(); if (!renderer) { setError(NO_WEBGL); setState('error'); return; }
    renderer.setPixelRatio(1); renderer.setSize(640, 360, false);
    const camera = new THREE.PerspectiveCamera(WALK_FOV, 640 / 360, .1, 3000), ground = (p: PlanPoint) => region.bounds.groundHeight?.(p[0], p[1]) ?? 0;
    const shoot = (scene: THREE.Scene, stop: PlanStop, base: number) => {
      camera.position.set(stop.at[0], base + EYE, stop.at[1]); camera.lookAt(stop.look[0], base + EYE, stop.look[1]); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/jpeg', .82);
    };
    const massing = new THREE.Scene(), group = buildPlanMassing(plan, region.bounds); massing.background = new THREE.Color('#dfe7ea'); massing.add(planLights(), group);
    massing.updateMatrixWorld(true);
    const first: Still[] = stops.map(stop => ({ plan: shoot(massing, stop, planFloor(group, stop.at[0], stop.at[1])) })); disposePlanGroup(group);
    setStills(first); setState('today');
    let gone = false, world: ReturnType<typeof region.build> | null = null;
    const timer = window.setTimeout(() => {
      try {
        world = region.build(); world.scene.fog = null; world.animate(0); world.scene.updateMatrixWorld(true);
        const down = new THREE.Raycaster(), from = new THREE.Vector3(), straight = new THREE.Vector3(0, -1, 0);
        const next = stops.map((stop, i) => {
          const base = ground(stop.at); from.set(stop.at[0], base + 300, stop.at[1]); down.set(from, straight);
          const top = down.intersectObject(world!.scene, true).find(hit => (hit.object as THREE.Mesh).isMesh && hit.object.visible);
          return { ...first[i], today: shoot(world!.scene, stop, base), covered: !!top && top.point.y > base + 2.5 };
        });
        if (!gone) { setStills(next); setState('done'); }
      } catch (cause) { if (!gone) { setError(cause instanceof Error ? cause.message : 'Today’s level could not be built.'); setState('error'); } }
      world?.dispose?.(); renderer.dispose();
    }, 60);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [plan, region, stops]);
  return <div className="lp-walk">
    {state === 'error' && <p className="lp-stage-note" role="alert">{error}</p>}
    <ol>{stops.map((stop, i) => <li key={i}>
      <div className="lp-stop-head"><b>{i + 1}</b><strong>{stop.name}</strong>{stop.note && <span>{stop.note}</span>}</div>
      <div className="lp-pair">
        <figure>{stills[i] ? <img src={stills[i].plan} alt={`Proposed: ${stop.name}`} /> : <div className="lp-pending">Drawing…</div>}<figcaption>Proposed</figcaption></figure>
        <figure>{stills[i]?.today ? <img src={stills[i].today} alt={`Today: ${stop.name}`} /> : <div className="lp-pending">{state === 'error' ? 'Not available' : 'Building today’s level…'}</div>}<figcaption>Today{stills[i]?.covered ? ' · something stands on this spot now' : ''}</figcaption></figure>
      </div></li>)}</ol>
  </div>;
}
