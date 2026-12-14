/** A level plan as plain data, so a drawing can be pushed to the review board and shown without a deploy
 * (docs/LEVEL-PLANS.md, "Pushing a plan to the board"). Everything but the corner travels: a corner is built by
 * code, and code is never loaded from the board. The review page and the board's server both check a plan with
 * `parsePlanData` before using it; nothing in the game reads one. */
import { PLAN_LEVELS, planProblems, type LevelPlan, type PlanArea, type PlanBlock, type PlanChange, type PlanLevel, type PlanLink, type PlanPlace, type PlanPoint, type PlanStop, type PlanStreet } from './level-plan';
import { isRegionId } from './region-ids';

export type PlanData = Omit<LevelPlan, 'corner'>;
export const MAX_PLAN_BYTES = 400_000, MAX_BOARD_PLANS = 60;
export const planKey = (plan: { district: string; id: string }) => `${plan.district}/${plan.id}`;

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const bad = (what: string): never => { throw new Error(`Invalid plan: ${what}.`); };
const text = (value: unknown, what: string, max = 200): string => typeof value === 'string' && value.length > 0 && value.length <= max ? value : bad(what);
const optionalText = (value: unknown, what: string, max = 200) => value === undefined ? undefined : text(value, what, max);
const number = (value: unknown, what: string): number => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 100000 ? value : bad(what);
const optionalNumber = (value: unknown, what: string) => value === undefined ? undefined : number(value, what);
const flag = (value: unknown, what: string) => value === undefined ? undefined : typeof value === 'boolean' ? value : bad(what);
const list = <T>(value: unknown, what: string, max: number, each: (item: unknown, what: string) => T): T[] => Array.isArray(value) && value.length <= max ? value.map((item, i) => each(item, `${what} ${i + 1}`)) : bad(what);
const point = (value: unknown, what: string): PlanPoint => Array.isArray(value) && value.length === 2 ? [number(value[0], what), number(value[1], what)] : bad(what);
const points = (value: unknown, what: string) => list(value, what, 2000, point);
const one = <T extends string>(value: unknown, choices: readonly T[], what: string): T => choices.includes(value as T) ? value as T : bad(what);
/** Leaves out keys that were not given, so a plan read back is the plan that was sent. */
const given = <T extends object>(value: T): T => Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
const item = (value: unknown, what: string) => record(value) ? value : bad(what);

function street(value: unknown, what: string): PlanStreet {
  const s = item(value, what);
  return given({ id: text(s.id, `${what} id`, 60), name: optionalText(s.name, `${what} name`), kind: one(s.kind, ['road', 'walk', 'bridge'] as const, `${what} kind`), path: points(s.path, `${what} path`), width: number(s.width, `${what} width`), pavement: optionalNumber(s.pavement, `${what} pavement`), smooth: flag(s.smooth, `${what} smooth`), deck: optionalNumber(s.deck, `${what} deck`) });
}

/** Reads untrusted JSON as a plan, keeping only what a plan may hold. Throws on anything that would draw wrongly. */
export function parsePlanData(value: unknown): PlanData {
  const p = item(value, 'not an object'), sketch = item(p.sketch, 'sketch');
  if (!isRegionId(p.district)) bad('unknown district');
  const places = list(sketch.places, 'places', 200, (v, what): PlanPlace => { const q = item(v, what); return given({ id: text(q.id, `${what} id`, 60), name: text(q.name, `${what} name`), at: point(q.at, what), radius: number(q.radius, `${what} radius`), role: one(q.role, ['spawn', 'objective', 'landmark', 'quarter'] as const, `${what} role`), note: optionalText(q.note, `${what} note`, 1000) }); });
  const links = list(sketch.links, 'links', 600, (v, what): PlanLink => { const q = item(v, what); return given({ from: text(q.from, `${what} from`, 60), to: text(q.to, `${what} to`, 60), via: q.via === undefined ? undefined : points(q.via, `${what} via`), kind: one(q.kind, ['main', 'side', 'water'] as const, `${what} kind`) }); });
  const water = sketch.water === undefined ? undefined : list(sketch.water, 'sketch water', 50, (v, what) => { const q = item(v, what); return given({ id: text(q.id, `${what} id`, 60), outline: points(q.outline, what), smooth: flag(q.smooth, `${what} smooth`) }); });
  let ground: PlanData['ground'];
  if (p.ground !== undefined) {
    const g = item(p.ground, 'ground');
    ground = {
      areas: list(g.areas, 'areas', 600, (v, what): PlanArea => { const q = item(v, what); return given({ id: text(q.id, `${what} id`, 60), kind: one(q.kind, ['water', 'pavement', 'plaza', 'planting'] as const, `${what} kind`), outline: points(q.outline, what), smooth: flag(q.smooth, `${what} smooth`), name: optionalText(q.name, `${what} name`) }); }),
      streets: list(g.streets, 'streets', 400, street),
      blocks: list(g.blocks, 'blocks', 1500, (v, what): PlanBlock => { const q = item(v, what); return given({ id: text(q.id, `${what} id`, 60), name: optionalText(q.name, `${what} name`), outline: points(q.outline, what), smooth: flag(q.smooth, `${what} smooth`), height: number(q.height, `${what} height`), base: optionalNumber(q.base, `${what} base`), keep: flag(q.keep, `${what} keep`) }); }),
    };
  }
  const walk = p.walk === undefined ? undefined : list(p.walk, 'walk', 60, (v, what): PlanStop => { const q = item(v, what); return given({ name: text(q.name, `${what} name`), at: point(q.at, what), look: point(q.look, what), note: optionalText(q.note, `${what} note`, 1000) }); });
  let threads: PlanData['threads'];
  if (p.threads !== undefined) {
    const t = item(p.threads, 'threads'); threads = {};
    for (const [level, id] of Object.entries(t)) { if (!PLAN_LEVELS.includes(level as PlanLevel) || typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(id)) bad('threads'); threads[level as PlanLevel] = id as string; }
  }
  let change: PlanChange | undefined;
  if (p.change !== undefined) {
    const c = item(p.change, 'change'), f = item(c.frame, 'change frame');
    change = given({ frame: { minX: number(f.minX, 'frame'), maxX: number(f.maxX, 'frame'), minZ: number(f.minZ, 'frame'), maxZ: number(f.maxZ, 'frame') }, adds: list(c.adds, 'change adds', 2000, (v, what) => text(v, what, 60)), removes: c.removes === undefined ? undefined : list(c.removes, 'change removes', 200, street) });
  }
  const plan: PlanData = given({ id: text(p.id, 'id', 60), district: p.district as PlanData['district'], title: text(p.title, 'title'), summary: text(p.summary, 'summary', 2000), drawn: text(p.drawn, 'drawn', 10), sketch: given({ places, links, water }), ground, walk, threads, overview: optionalText(p.overview, 'overview', 100), change });
  // The district's own bounds are checked where the regions are known; here only that the plan hangs together.
  const problems = planProblems(plan, { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 });
  if (problems.length) bad(problems[0]);
  return plan;
}

/** A plan with its corner left behind, in the form it is stored and sent in. */
export function planData(plan: LevelPlan): PlanData {
  const { corner: _corner, ...rest } = plan;
  return parsePlanData(JSON.parse(JSON.stringify(rest)));
}

/** The plans to show for a district: a plan from the board replaces the built-in drawing of the same id and keeps
 * its corner; one the site has never heard of is added after the built-in ones. */
export function mergePlans(builtIn: readonly LevelPlan[], board: readonly PlanData[]): LevelPlan[] {
  const fresh = new Map(board.map(plan => [planKey(plan), plan] as const));
  const merged = builtIn.map(plan => { const next = fresh.get(planKey(plan)); fresh.delete(planKey(plan)); return next ? { ...next, ...(plan.corner ? { corner: plan.corner } : {}) } : plan; });
  return [...merged, ...fresh.values()];
}
