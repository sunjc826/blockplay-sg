import { useEffect, useRef, useState, type CSSProperties } from 'react';
import * as THREE from 'three';
import { useReviewGestures } from './use-review-gestures';
import { getRegion } from '../game/regions';
import { loadDistrictFiles } from './use-district-files';
import type { RegionId } from '../game/region-ids';
import type { RegionBounds } from '../game/region-collision';
import { clampDistrictView, districtOverview, DISTRICT_REVIEW_FOV, panDistrictView, placeDistrictCamera } from '../game/district-review';
import type { ReviewSceneView, ReviewThread } from '../game/level-review';
import { PLAN_LEVELS, PLAN_LEVEL_NAMES, PLAN_LEVEL_QUESTIONS, planLevelDrawn, planLevelVerdict, planLinkLine, planOutline, svgPlanPath, type LevelPlan, type PlanLevel, type PlanPoint, type PlanStop } from '../game/level-plan';
import { buildPlanMassing, disposePlanGroup, planFloor, planLights } from '../game/level-plan-scene';
import { createNightLights } from '../game/world-night-lights';
import { DISTRICT_INTERIORS } from '../game/district-interiors';
import { separateInstancedMaterials } from '../game/instanced-materials';
import PlanGroundLayer from './PlanGroundLayer';
import './level-plan.css';

const EYE = 1.6, WALK_FOV = 70;
const VERDICT_WORDS = { agree: 'Agreed', disagree: 'Rejected', rework: 'Rework' } as const;
const ROLE_COLORS = { spawn: '#c2571a', objective: '#b8860b', landmark: '#4b5d7a', quarter: '#2f7d6c' } as const;

export type PlanShow = 'today' | 'plan' | 'both';
/** The strip that goes with a plan wherever it is shown: its five levels, each with the owner's latest verdict,
 * the question the open level answers, and the way into its thread. Ground plan and massing open in the map and
 * the 3D layout; sketch, walk and corner have sheets of their own (docs/LEVEL-PLANS.md). */
export function PlanBar({ plans, plan, level, threads, onPlan, onLevel, onOpenThread }: {
  plans: readonly LevelPlan[]; plan: LevelPlan; level: PlanLevel; threads: readonly ReviewThread[];
  onPlan(id: string): void; onLevel(level: PlanLevel): void; onOpenThread(thread: ReviewThread): void;
}) {
  const drawn = planLevelDrawn(plan, level), thread = threads.find(t => t.id === plan.threads?.[level]);
  const waiting = PLAN_LEVELS.slice(0, PLAN_LEVELS.indexOf(level)).find(l => planLevelVerdict(plan, l, threads) !== 'agree');
  return <div className="lp-bar" data-plan={plan.id} data-level={level}>
    <div className="lp-bar-head"><span className="lp-kicker">Plan · not built</span>
      {plans.length > 1 ? <select aria-label="Plan" value={plan.id} onChange={e => onPlan(e.target.value)}>{plans.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select> : <strong title={plan.summary}>{plan.title}</strong>}</div>
    <div className="lp-levels" role="tablist" aria-label="Level of detail">{PLAN_LEVELS.map((l, i) => {
      const verdict = planLevelVerdict(plan, l, threads), has = planLevelDrawn(plan, l), state = verdict ? VERDICT_WORDS[verdict] : has ? 'No verdict yet' : 'Not drawn';
      return <button key={l} role="tab" aria-selected={l === level} data-verdict={verdict ?? (has ? 'open' : 'none')} title={`${PLAN_LEVEL_NAMES[l]}: ${state}`} aria-label={`${PLAN_LEVEL_NAMES[l]}, ${state}`} onClick={() => onLevel(l)}><b>{i + 1}</b><span>{PLAN_LEVEL_NAMES[l]}</span></button>;
    })}</div>
    <div className="lp-question"><strong>{PLAN_LEVEL_QUESTIONS[level]}</strong>
      {drawn && waiting && <span>Drawn ahead of your verdict on the {PLAN_LEVEL_NAMES[waiting].toLowerCase()}.</span>}
      {thread ? <button onClick={() => onOpenThread(thread)}>Discuss this level</button> : drawn ? <em>Not posted for review yet.</em> : null}</div>
  </div>;
}

/** The levels that are drawings of their own, not a layer on the map or the 3D layout. */
export function PlanSheet({ plan, level, district }: { plan: LevelPlan; level: PlanLevel; district: RegionId }) {
  const region = getRegion(district), [today, setToday] = useState(false);
  if (!planLevelDrawn(plan, level)) return <div className="lp-empty" data-level={level}><strong>The {PLAN_LEVEL_NAMES[level].toLowerCase()} is not drawn yet.</strong><p>{level === 'corner' ? 'One corner gets built properly once the massing is agreed, so the finish can be judged before the whole district gets it.' : 'It is drawn once the level before it is agreed.'}</p></div>;
  return <div className="level-plan" data-level={level}>
    {level === 'sketch' ? <>{!plan.change && <label className="lp-toggle"><input type="checkbox" checked={today} onChange={e => setToday(e.target.checked)} /> Show today’s roads</label>}<Sketch plan={plan} bounds={region.bounds} roads={today ? region.mapRoads : []} /></>
      : level === 'walk' ? <Walk key={plan.id} plan={plan} district={district} />
      : <Orbit key={`${plan.id}-corner`} district={district} bounds={region.bounds} focus={plan.corner} build={() => plan.corner!.build()} label={plan.corner!.name} note={plan.corner!.note} />}
  </div>;
}

type Roads = readonly { readonly points: readonly { x: number; z: number }[] }[];
const frame = (bounds: RegionBounds) => `${bounds.minX} ${bounds.minZ} ${bounds.maxX - bounds.minX} ${bounds.maxZ - bounds.minZ}`;
function TodayRoads({ roads }: { roads: Roads }) {
  return <g className="lp-today">{roads.map((road, i) => <polyline key={i} points={road.points.map(p => `${p.x},${p.z}`).join(' ')} />)}</g>;
}
function Furniture({ bounds, k = 1 }: { bounds: RegionBounds; k?: number }) {
  const x = bounds.minX + 14 * k, z = bounds.maxZ - 14 * k;
  return <g className="lp-furniture"><line x1={x} y1={z} x2={x + 50} y2={z} /><line x1={x} y1={z - 3 * k} x2={x} y2={z + 3 * k} /><line x1={x + 50} y1={z - 3 * k} x2={x + 50} y2={z + 3 * k} /><text x={x + 25} y={z - 5 * k} textAnchor="middle">50 m</text>
    <path d={`M${bounds.maxX - 20 * k} ${bounds.minZ + 34 * k}l${6 * k} ${-22 * k}l${6 * k} ${22 * k}l${-6 * k} ${-5 * k}z`} /><text x={bounds.maxX - 14 * k} y={bounds.minZ + 46 * k} textAnchor="middle">N</text></g>;
}

/** A plan that changes one part of the district is sketched over its own ground, framed on that part, so the
 * circles sit on streets and buildings that can be recognised. What it adds is ringed and marked New. */
function Sketch({ plan, bounds, roads }: { plan: LevelPlan; bounds: RegionBounds; roads: Roads }) {
  const { places, links } = plan.sketch, box = plan.change?.frame ?? bounds, adds = new Set(plan.change?.adds);
  const k = (box.maxX - box.minX) / (bounds.maxX - bounds.minX), vars = { '--lp-k': k, '--lr-u': (box.maxX - box.minX) / 900 } as CSSProperties;
  return <div className="lp-sheet"><svg viewBox={frame(box)} style={vars} data-sketch-frame={plan.change ? 'change' : 'district'} role="img" aria-label={`Sketch of ${plan.title}: ${places.length} places and how they connect`}>
    <rect className="lp-land" x={bounds.minX} y={bounds.minZ} width={bounds.maxX - bounds.minX} height={bounds.maxZ - bounds.minZ} />
    {plan.change ? <g className="lp-sketch-ground"><PlanGroundLayer plan={plan} today={null} outline={false} bare /></g>
      : (plan.ground?.areas.filter(a => a.kind === 'water') ?? plan.sketch.water ?? []).map(a => <path key={a.id} className="lp-sketch-water" d={svgPlanPath(planOutline(a), true)} />)}
    <TodayRoads roads={roads} />
    {links.map((link, i) => <path key={i} className={`lp-link ${link.kind}`} d={svgPlanPath(planLinkLine(link, places), false)} />)}
    {places.map(place => <g key={place.id} className={`lp-place ${place.role}${adds.has(place.id) ? ' new' : ''}`}><circle cx={place.at[0]} cy={place.at[1]} r={place.radius} fill={ROLE_COLORS[place.role]} stroke={ROLE_COLORS[place.role]} /><text x={place.at[0]} y={place.at[1] + (place.radius > 20 ? 3 : place.radius + 9) * k} textAnchor="middle">{adds.has(place.id) ? `New: ${place.name}` : place.name}</text></g>)}
    <Furniture bounds={box} k={k} />
  </svg>
  <div className="lp-legend">{plan.change && <span><i className="new" />New in this plan</span>}<span><i style={{ background: ROLE_COLORS.spawn }} />Team start</span><span><i style={{ background: ROLE_COLORS.objective }} />Flag</span><span><i style={{ background: ROLE_COLORS.quarter }} />Quarter</span><span><i style={{ background: ROLE_COLORS.landmark }} />Landmark</span><span><i className="line main" />Main way</span><span><i className="line side" />Side way</span><span><i className="line water" />Over the water</span></div>
  <ul className="lp-notes">{places.filter(p => p.note).map(p => <li key={p.id}><strong>{p.name}.</strong> {p.note}</li>)}</ul></div>;
}

/** One WebGL context, or null when the browser has none. Views draw on demand, so the frame is kept for stills and checks. */
function createRenderer(canvas?: HTMLCanvasElement) {
  try { const renderer = new THREE.WebGLRenderer({ antialias: true, canvas, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setClearColor('#dfe7ea'); return renderer; }
  catch { return null; }
}
/** Whether anything in a piece is glass the engine draws rooms behind. */
function hasRooms(object: THREE.Object3D) {
  let found = false;
  object.traverse(node => { const material = (node as THREE.Mesh).material as THREE.Material | undefined; if (material && !Array.isArray(material) && (material.userData.nightShopWindow || material.userData.nightWindow || material.userData.nightRooms)) found = true; });
  return found;
}
/** The engine's window rooms and shop windows for a review scene, by day. `draw` is called before each picture. */
function windowRooms(scene: THREE.Scene, district: RegionId, bounds: RegionBounds, obstacles: Parameters<typeof createNightLights>[1]['obstacles'], streets: boolean) {
  const region = getRegion(district), lights = createNightLights(scene, { roads: streets ? region.mapRoads : [], roadWidth: region.roadWidth, bounds, obstacles, interiors: DISTRICT_INTERIORS[district] });
  // A piece on its own has no streets: no lamps.
  if (!streets) lights.root.visible = false;
  let sun: THREE.Object3D | undefined; scene.traverse(node => { if (!sun && (node as THREE.DirectionalLight).isDirectionalLight) sun = node; });
  const key = (sun ? sun.position.clone() : new THREE.Vector3(-.4, .8, .5)).normalize(), elevation = Math.max(20, THREE.MathUtils.radToDeg(Math.asin(key.y)));
  return { draw: (camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer) => lights.update({ elevation, key }, 0, 0, camera, renderer), dispose: () => lights.dispose() };
}
const NO_WEBGL = 'This view needs WebGL, which this browser is not providing.';
function Orbit({ bounds, build, focus, label, note, district }: { bounds: RegionBounds; build(): Promise<THREE.Object3D>; focus?: { at: PlanPoint; span: number; yaw?: number }; label: string; note?: string; district?: RegionId }) {
  const stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), redraw = useRef(() => {});
  const home = (): ReviewSceneView => focus ? { x: focus.at[0], y: 2, z: focus.at[1], yaw: focus.yaw ?? .6, pitch: .45, distance: focus.span * 1.6 } : districtOverview(bounds);
  const view = useRef<ReviewSceneView>(home());
  const [state, setState] = useState<'building' | 'ready' | 'error'>('building'), [error, setError] = useState('');
  const change = (next: ReviewSceneView) => { view.current = clampDistrictView(next, bounds); redraw.current(); };
  useReviewGestures(stage, gesture => change({ ...panDistrictView(view.current, gesture.to.x - gesture.from.x, gesture.to.y - gesture.from.y), distance: view.current.distance / gesture.scale }));
  useEffect(() => {
    const node = canvas.current!, host = stage.current!, renderer = createRenderer(node);
    if (!renderer) { setError(NO_WEBGL); setState('error'); return; }
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(DISTRICT_REVIEW_FOV, 1.5, .5, 6000); let content: THREE.Object3D | null = null, gone = false, queued = 0, rooms: ReturnType<typeof windowRooms> | null = null;
    scene.add(planLights());
    const draw = () => {
      queued = 0; const rect = host.getBoundingClientRect(); if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false); camera.aspect = rect.width / rect.height; camera.updateProjectionMatrix(); placeDistrictCamera(camera, view.current);
      camera.updateMatrixWorld(true); rooms?.draw(camera, renderer);
      renderer.render(scene, camera);
    };
    redraw.current = () => { if (!queued) queued = requestAnimationFrame(draw); };
    build().then(object => { if (gone) { disposePlanGroup(object); return; } content = object; scene.add(object); if (district && hasRooms(object)) rooms = windowRooms(scene, district, bounds, [], false); setState('ready'); redraw.current(); }, cause => { if (!gone) { setError(cause instanceof Error ? cause.message : 'The view could not be built.'); setState('error'); } });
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
      rooms?.dispose(); if (content) disposePlanGroup(content); renderer.dispose();
    };
    // The plan and corner are fixed for the life of this component: the parent remounts it by key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div className="lp-orbit">
    <div className="lp-stage" ref={stage}><canvas ref={canvas} tabIndex={0} aria-label={`${label}. Drag to orbit, Shift-drag to slide, wheel to zoom.`} />
      {state !== 'ready' && <p className="lp-stage-note" role="status">{state === 'building' ? 'Building the view…' : error}</p>}
</div>
    <div className="lp-legend"><button onClick={() => change(home())}>Overview</button><button onClick={() => change({ ...view.current, yaw: 0, pitch: 1.5 })}>Top</button><button onClick={() => change({ ...view.current, pitch: .12, distance: Math.min(view.current.distance, 160) })}>Low</button>
      <span>Drag orbits · Shift-drag or two fingers slide · wheel or pinch zooms</span></div>
    {note && <p className="lp-caption">{note}</p>}
  </div>;
}

type Still = { plan?: string; today?: string; covered?: boolean };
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
    // A plan whose corner stands in for part of today's level is walked in that level, with the corner in place.
    const swap = plan.corner?.replaces ? plan.corner : null;
    let first: Still[] = stops.map(() => ({}));
    if (!swap) {
      const massing = new THREE.Scene(), group = buildPlanMassing(plan, region.bounds); massing.background = new THREE.Color('#dfe7ea'); massing.add(planLights(), group);
      massing.updateMatrixWorld(true);
      first = stops.map(stop => ({ plan: shoot(massing, stop, planFloor(group, stop.at[0], stop.at[1])) })); disposePlanGroup(group);
    }
    setStills(first); setState('today');
    let gone = false, world: ReturnType<typeof region.build> | null = null;
    const timer = window.setTimeout(async () => {
      let rooms: ReturnType<typeof windowRooms> | null = null, piece: THREE.Object3D | null = null;
      try {
        await loadDistrictFiles(district); if (gone) return;
        world = region.build(); world.scene.fog = null; world.animate(0); world.scene.updateMatrixWorld(true);
        const scene = world.scene, down = new THREE.Raycaster(), from = new THREE.Vector3(), straight = new THREE.Vector3(0, -1, 0);
        if (swap) { separateInstancedMaterials(scene); rooms = windowRooms(scene, district, region.bounds, world.obstacles, true); }
        const picture = (stop: PlanStop, base: number) => { if (rooms) { camera.position.set(stop.at[0], base + EYE, stop.at[1]); camera.lookAt(stop.look[0], base + EYE, stop.look[1]); camera.updateMatrixWorld(true); rooms.draw(camera, renderer); } return shoot(scene, stop, base); };
        let next = stops.map((stop, i) => {
          const base = ground(stop.at); from.set(stop.at[0], base + 300, stop.at[1]); down.set(from, straight);
          const top = down.intersectObject(scene, true).find(hit => (hit.object as THREE.Mesh).isMesh && hit.object.visible);
          return { ...first[i], today: picture(stop, base), covered: !!top && top.point.y > base + 2.5 };
        });
        if (swap) {
          if (!gone) setStills(next);
          piece = await swap.build(); const old = scene.getObjectByName(swap.replaces!);
          if (!old) throw new Error(`Today’s level has no “${swap.replaces}” to stand the proposal in for.`);
          // Windows are found when the rooms are set up, so they are set up again with the piece in place.
          old.visible = false; scene.add(piece); scene.updateMatrixWorld(true); rooms!.dispose(); rooms = windowRooms(scene, district, region.bounds, world.obstacles, true);
          next = next.map((still, i) => ({ ...still, plan: picture(stops[i], ground(stops[i].at)) }));
        }
        if (!gone) { setStills(next); setState('done'); }
      } catch (cause) { if (!gone) { setError(cause instanceof Error ? cause.message : 'Today’s level could not be built.'); setState('error'); } }
      rooms?.dispose(); if (piece) { piece.removeFromParent(); disposePlanGroup(piece); }
      world?.dispose?.(); renderer.dispose();
    }, 60);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [plan, region, stops]);
  return <div className="lp-walk">
    {state === 'error' && <p className="lp-stage-note" role="alert">{error}</p>}
    <ol>{stops.map((stop, i) => <li key={i}>
      <div className="lp-stop-head"><b>{i + 1}</b><strong>{stop.name}</strong>{stop.note && <span>{stop.note}</span>}</div>
      <div className="lp-pair">
        <figure>{stills[i]?.plan ? <img src={stills[i].plan} alt={`Proposed: ${stop.name}`} /> : <div className="lp-pending">{state === 'error' ? 'Not available' : 'Drawing…'}</div>}<figcaption>{plan.corner?.replaces ? 'Proposed · the finished piece in place' : 'Proposed'}</figcaption></figure>
        <figure>{stills[i]?.today ? <img src={stills[i].today} alt={`Today: ${stop.name}`} /> : <div className="lp-pending">{state === 'error' ? 'Not available' : 'Building today’s level…'}</div>}<figcaption>Today{stills[i]?.covered ? ' · something stands on this spot now' : ''}</figcaption></figure>
      </div></li>)}</ol>
  </div>;
}
