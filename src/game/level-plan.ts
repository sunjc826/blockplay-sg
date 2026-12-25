/** A level plan: one proposal for a district, drawn at five levels of detail before anything is built
 * (docs/LEVEL-PLANS.md). Data and plain geometry only; the 3D massing is in level-plan-scene.ts. */
import type { RegionId } from './region-ids';
import type { ReviewThread, ReviewVerdict } from './level-review';

/** World metres, `[x, z]`. North is −z. */
export type PlanPoint = readonly [number, number];
export const PLAN_LEVELS = ['sketch', 'ground', 'massing', 'walk', 'corner'] as const;
export type PlanLevel = typeof PLAN_LEVELS[number];
export const PLAN_LEVEL_NAMES: Record<PlanLevel, string> = { sketch: 'Sketch', ground: 'Ground plan', massing: 'Massing', walk: 'Walk', corner: 'Corner' };
export const PLAN_LEVEL_QUESTIONS: Record<PlanLevel, string> = {
  sketch: 'Is this the right set of places, and is any quarter empty?',
  ground: 'Does it read as a city from above?',
  massing: 'Do the shapes and skyline work, and what hides what?',
  walk: 'What do I see when I turn this corner?',
  corner: 'Is the finish believable before the whole district gets it?',
};

export type PlanPlaceRole = 'spawn' | 'objective' | 'landmark' | 'quarter';
export interface PlanPlace { id: string; name: string; at: PlanPoint; radius: number; role: PlanPlaceRole; note?: string }
export interface PlanLink { from: string; to: string; via?: readonly PlanPoint[]; kind: 'main' | 'side' | 'water' }
export type PlanAreaKind = 'water' | 'pavement' | 'plaza' | 'planting';
/** `smooth` (the default) rounds the outline through its points; false keeps straight edges. */
export interface PlanArea { id: string; kind: PlanAreaKind; outline: readonly PlanPoint[]; smooth?: boolean; name?: string }
/** A street is a centre line with a carriageway width and a pavement on each side. A walk has no carriageway. */
export interface PlanStreet { id: string; name?: string; kind: 'road' | 'walk' | 'bridge'; path: readonly PlanPoint[]; width: number; pavement?: number; smooth?: boolean; deck?: number }
/** `keep` marks a structure that stands today and is not being changed; it is drawn so the plan reads whole. */
export interface PlanBlock { id: string; name?: string; outline: readonly PlanPoint[]; smooth?: boolean; height: number; base?: number; keep?: boolean }
export interface PlanStop { name: string; at: PlanPoint; look: PlanPoint; note?: string }
/** `replaces` names the part of today's level the corner stands in for (a scene object's name). The walk then
 * shows the corner in its place in the level as it stands, at eye height, in place of the grey massing. */
export interface PlanCorner { name: string; at: PlanPoint; span: number; note?: string; replaces?: string; /** Where the orbit view first looks from, in radians, when the default shows the piece's back. */ yaw?: number; build(): Promise<import('three').Object3D> }
export interface LevelPlan {
  id: string; district: RegionId; title: string; summary: string; drawn: string;
  /** `water` is for a plan drawn at the sketch only: the shape of its river or bay, so the circles sit on something.
   * Once there is a ground plan the sketch takes its water from that. */
  sketch: { places: readonly PlanPlace[]; links: readonly PlanLink[]; water?: readonly { id: string; outline: readonly PlanPoint[]; smooth?: boolean }[] };
  ground?: { areas: readonly PlanArea[]; streets: readonly PlanStreet[]; blocks: readonly PlanBlock[] };
  walk?: readonly PlanStop[];
  corner?: PlanCorner;
  /** The review-board thread that carries each level's discussion and verdict. */
  threads?: Partial<Record<PlanLevel, string>>;
  /** The thread that introduces the plan, when it has one. Opening it opens the plan. */
  overview?: string;
  /** For a plan that changes one part of a district and is drawn over a wider ground. The views open on `frame`,
   * the places, areas, streets and blocks named in `adds` are drawn as the proposal, and the rest is drawn faded
   * as the setting. What stands today under a new block is marked as going. */
  change?: PlanChange;
}
/** `removes` are streets that stand today and are not in the plan: they are drawn marked as going, by name. */
export interface PlanChange { frame: { minX: number; maxX: number; minZ: number; maxZ: number }; adds: readonly string[]; removes?: readonly PlanStreet[] }
/** The plan a thread belongs to, and the level to show for it: the open one if the thread covers it, else the ground plan, else its first. */
export function planForThread(plans: readonly LevelPlan[], thread: string, current: PlanLevel): { plan: LevelPlan; level: PlanLevel } | undefined {
  for (const plan of plans) {
    const levels = PLAN_LEVELS.filter(l => plan.threads?.[l] === thread && planLevelDrawn(plan, l));
    if (plan.overview === thread) return { plan, level: plan.ground ? 'ground' : 'sketch' };
    if (levels.length) return { plan, level: levels.includes(current) ? current : levels.includes('ground') ? 'ground' : levels[0] };
  }
  return undefined;
}

/** Massing is the ground plan stood up, so it is drawn whenever the ground plan is. */
export const planLevelDrawn = (plan: LevelPlan, level: PlanLevel) =>
  level === 'sketch' ? true : level === 'ground' || level === 'massing' ? !!plan.ground : level === 'walk' ? !!plan.ground && !!plan.walk?.length : !!plan.corner;

/** A level's verdict is the designer's latest one on its thread. */
export function planLevelVerdict(plan: LevelPlan, level: PlanLevel, threads: readonly ReviewThread[]): ReviewVerdict | undefined {
  const thread = threads.find(t => t.id === plan.threads?.[level]);
  return thread?.events.filter(e => e.author === 'designer' && e.verdict).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)).at(-1)?.verdict;
}

/** Uniform Catmull-Rom through the points: the drawn curve passes through every point given. */
export function smoothPlanLine(points: readonly PlanPoint[], closed: boolean, steps = 8): PlanPoint[] {
  const n = points.length; if (n < 3) return points.map(p => [p[0], p[1]] as const);
  const at = (i: number) => closed ? points[(i % n + n) % n] : points[Math.max(0, Math.min(n - 1, i))];
  const out: PlanPoint[] = [], spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const axis = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
      out.push([axis(0), axis(1)]);
    }
  }
  if (!closed) out.push([points[n - 1][0], points[n - 1][1]]);
  return out;
}
export const planOutline = (shape: { outline: readonly PlanPoint[]; smooth?: boolean }, steps = 8) => shape.smooth === false ? shape.outline.map(p => [p[0], p[1]] as const) : smoothPlanLine(shape.outline, true, steps);
export const planPath = (street: { path: readonly PlanPoint[]; smooth?: boolean }, steps = 8) => street.smooth === false ? street.path.map(p => [p[0], p[1]] as const) : smoothPlanLine(street.path, false, steps);
export const planLength = (line: readonly PlanPoint[]) => line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
export const planArea = (outline: readonly PlanPoint[]) => Math.abs(outline.reduce((sum, p, i) => { const q = outline[(i + 1) % outline.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export const planCentre = (outline: readonly PlanPoint[]): PlanPoint => [outline.reduce((s, p) => s + p[0], 0) / outline.length, outline.reduce((s, p) => s + p[1], 0) / outline.length];
export const svgPlanPath = (line: readonly PlanPoint[], closed: boolean) => line.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('') + (closed ? 'Z' : '');

/** A line widened to a closed strip, for a street surface. Mitred at bends; a sampled curve keeps the mitres short. */
export function planRibbon(line: readonly PlanPoint[], width: number | ((p: PlanPoint) => number)): PlanPoint[] {
  const left: PlanPoint[] = [], right: PlanPoint[] = [];
  line.forEach((p, i) => {
    const half = (typeof width === 'number' ? width : width(p)) / 2;
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz) || 1, nx = -dz / length, nz = dx / length;
    left.push([p[0] + nx * half, p[1] + nz * half]); right.push([p[0] - nx * half, p[1] - nz * half]);
  });
  return [...left, ...right.reverse()];
}
/** Drawing order, bottom first: water is drawn over paving, so a quay can be one outline around the water. */
export const PLAN_AREA_ORDER: readonly PlanAreaKind[] = ['planting', 'pavement', 'plaza', 'water'];
export const planAreasInOrder = (areas: readonly PlanArea[]) => [...areas].sort((a, b) => PLAN_AREA_ORDER.indexOf(a.kind) - PLAN_AREA_ORDER.indexOf(b.kind));
export const streetPavement = (street: PlanStreet) => street.kind === 'road' ? street.pavement ?? 3 : 0;
/** Sketch links curve through `via` when given, and otherwise bow slightly so two-way pairs do not overlap. */
export function planLinkLine(link: PlanLink, places: readonly PlanPlace[]): PlanPoint[] {
  const from = places.find(p => p.id === link.from)!.at, to = places.find(p => p.id === link.to)!.at;
  if (link.via?.length) return smoothPlanLine([from, ...link.via, to], false, 10);
  const mx = (from[0] + to[0]) / 2, mz = (from[1] + to[1]) / 2, dx = to[0] - from[0], dz = to[1] - from[1];
  return smoothPlanLine([from, [mx - dz * .08, mz + dx * .08], to], false, 10);
}

/** Problems that would make a plan draw wrongly. Empty means the plan is sound; it says nothing about whether it is good. */
export function planProblems(plan: LevelPlan, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }, margin = 40): string[] {
  const problems: string[] = [], ids = new Set<string>();
  const id = (value: string, what: string) => { if (!/^[a-z][a-z0-9-]{0,59}$/.test(value)) problems.push(`${what} has a bad id "${value}"`); else if (ids.has(value)) problems.push(`id "${value}" is used twice`); ids.add(value); };
  const point = (p: PlanPoint, what: string) => {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)) { problems.push(`${what} has a point that is not two numbers`); return; }
    if (p[0] < bounds.minX - margin || p[0] > bounds.maxX + margin || p[1] < bounds.minZ - margin || p[1] > bounds.maxZ + margin) problems.push(`${what} has a point outside the district (${p[0]}, ${p[1]})`);
  };
  if (!/^[a-z][a-z0-9-]{0,59}$/.test(plan.id)) problems.push(`plan id "${plan.id}" is not usable in an address`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(plan.drawn)) problems.push('drawn must be a date like 2026-12-10');
  if (!plan.title.trim() || !plan.summary.trim()) problems.push('a plan needs a title and a summary');
  if (!plan.sketch.places.length) problems.push('the sketch has no places');
  for (const place of plan.sketch.places) { id(place.id, 'place'); point(place.at, `place ${place.id}`); if (!(place.radius > 0)) problems.push(`place ${place.id} needs a radius`); if (!place.name.trim()) problems.push(`place ${place.id} needs a name`); }
  for (const water of plan.sketch.water ?? []) { id(water.id, 'sketch water'); if (water.outline.length < 3) problems.push(`sketch water ${water.id} needs three points`); water.outline.forEach(p => point(p, `sketch water ${water.id}`)); }
  const places = new Set(plan.sketch.places.map(p => p.id));
  for (const link of plan.sketch.links) {
    if (!places.has(link.from) || !places.has(link.to)) problems.push(`link ${link.from} to ${link.to} names a place that is not in the sketch`);
    if (link.from === link.to) problems.push(`link ${link.from} goes nowhere`);
    link.via?.forEach(p => point(p, `link ${link.from} to ${link.to}`));
  }
  for (const place of plan.sketch.places) if (place.role !== 'landmark' && !plan.sketch.links.some(l => l.from === place.id || l.to === place.id)) problems.push(`place ${place.id} is not linked to anything`);
  if (plan.ground) {
    for (const area of plan.ground.areas) { id(area.id, 'area'); if (area.outline.length < 3) problems.push(`area ${area.id} needs three points`); area.outline.forEach(p => point(p, `area ${area.id}`)); }
    for (const street of plan.ground.streets) {
      id(street.id, 'street'); if (street.path.length < 2) problems.push(`street ${street.id} needs two points`); street.path.forEach(p => point(p, `street ${street.id}`));
      if (!(street.width >= 1.5 && street.width <= 40)) problems.push(`street ${street.id} needs a width between 1.5 and 40 m`);
      if (street.pavement !== undefined && !(street.pavement >= 0 && street.pavement <= 12)) problems.push(`street ${street.id} has a bad pavement width`);
      if (street.deck !== undefined && !(street.deck > 0 && street.deck <= 60)) problems.push(`street ${street.id} has a bad deck height`);
    }
    for (const block of plan.ground.blocks) {
      id(block.id, 'block'); if (block.outline.length < 3) problems.push(`block ${block.id} needs three points`); block.outline.forEach(p => point(p, `block ${block.id}`));
      if (!(block.height > 0 && block.height <= 320)) problems.push(`block ${block.id} needs a height up to 320 m`);
      if (block.base !== undefined && !(block.base >= 0 && block.base <= 200)) problems.push(`block ${block.id} has a bad base height`);
    }
  }
  for (const [i, stop] of (plan.walk ?? []).entries()) {
    point(stop.at, `walk stop ${i + 1}`); point(stop.look, `walk stop ${i + 1}`);
    if (!stop.name.trim()) problems.push(`walk stop ${i + 1} needs a name`);
    if (stop.at[0] === stop.look[0] && stop.at[1] === stop.look[1]) problems.push(`walk stop ${i + 1} looks at where it stands`);
  }
  if (plan.walk?.length && !plan.ground) problems.push('a walk needs a ground plan to walk through');
  if (plan.corner) { point(plan.corner.at, 'corner'); if (!(plan.corner.span >= 6 && plan.corner.span <= 160)) problems.push('corner span must be 6 to 160 m'); }
  if (plan.change) {
    const f = plan.change.frame;
    if (!(f.maxX - f.minX >= 40 && f.maxZ - f.minZ >= 40)) problems.push('the change frame must be at least 40 m each way');
    point([f.minX, f.minZ], 'change frame'); point([f.maxX, f.maxZ], 'change frame');
    if (!plan.change.adds.length) problems.push('a change must add something');
    for (const gone of plan.change.removes ?? []) { if (ids.has(gone.id)) problems.push(`change removes "${gone.id}", which is still in the plan`); if (gone.path.length < 2) problems.push(`removed street "${gone.id}" needs a path`); }
    for (const added of plan.change.adds) if (!ids.has(added)) problems.push(`change adds "${added}", which is not in the plan`);
  }
  if (plan.overview !== undefined && !/^[A-Za-z0-9_-]{1,100}$/.test(plan.overview)) problems.push('the overview thread id is not a board id');
  for (const [level, thread] of Object.entries(plan.threads ?? {})) {
    if (!(PLAN_LEVELS as readonly string[]).includes(level)) problems.push(`thread is filed under an unknown level "${level}"`);
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(thread)) problems.push(`thread id for ${level} is not a board id`);
  }
  return problems;
}
