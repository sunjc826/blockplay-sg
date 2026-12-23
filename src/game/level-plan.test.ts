import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { PLAN_LEVELS, planArea, planAreasInOrder, planLength, planLevelDrawn, planForThread, planLevelVerdict, planLinkLine, planOutline, planProblems, planRibbon, smoothPlanLine, type LevelPlan } from './level-plan';
import { buildPlanMassing, disposePlanGroup, planFloor } from './level-plan-scene';
import { getRegion } from './regions';
import { LEVEL_PLANS, plansFor } from '../plans';
import type { ReviewThread } from './level-review';
import type { RegionId } from './region-ids';

const bounds = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
const small: LevelPlan = {
  id: 'test', district: 'marina-bay', title: 'Test', summary: 'A test plan.', drawn: '2026-12-10',
  sketch: { places: [{ id: 'a', name: 'A', at: [-50, 0], radius: 10, role: 'spawn' }, { id: 'b', name: 'B', at: [50, 0], radius: 10, role: 'objective' }], links: [{ from: 'a', to: 'b', kind: 'main' }] },
  ground: {
    areas: [{ id: 'pond', kind: 'water', outline: [[-10, -10], [10, -10], [10, 10], [-10, 10]] }, { id: 'square', kind: 'plaza', outline: [[-20, -20], [20, -20], [20, 20], [-20, 20]], smooth: false }],
    streets: [{ id: 'main', name: 'Main Street', kind: 'road', width: 8, path: [[-50, 30], [0, 40], [50, 30]] }, { id: 'span', kind: 'bridge', width: 4, deck: 3, path: [[-10, 0], [10, 0]] }],
    blocks: [{ id: 'hall', name: 'Hall', height: 12, smooth: false, outline: [[30, -40], [60, -40], [60, -20], [30, -20]] }],
  },
  walk: [{ name: 'From A', at: [-50, 0], look: [50, 0] }],
  threads: { sketch: 'plan-sketch' },
};

describe('level plans', () => {
  it('every registered plan is sound and sits inside its district', () => {
    for (const plan of LEVEL_PLANS) expect(planProblems(plan, getRegion(plan.district).bounds), `${plan.district}/${plan.id}`).toEqual([]);
    expect(new Set(LEVEL_PLANS.map(p => `${p.district}/${p.id}`)).size).toBe(LEVEL_PLANS.length);
    expect(plansFor('marina-bay').length).toBeGreaterThan(0); // Every district has a plan now, so the empty answer is asked of a name that is no district.
    expect(plansFor('nowhere' as RegionId)).toEqual([]);
  });
  it('reports what would make a plan draw wrongly', () => {
    expect(planProblems(small, bounds)).toEqual([]);
    const broken: LevelPlan = { ...small, sketch: { places: [...small.sketch.places, { id: 'a', name: 'Again', at: [400, 0], radius: 0, role: 'quarter' }], links: [{ from: 'a', to: 'nowhere', kind: 'side' }] },
      ground: { ...small.ground!, streets: [{ id: 'thin', kind: 'walk', width: .5, path: [[0, 0]] }], blocks: [{ id: 'flat', height: 0, outline: [[0, 0], [1, 1]] }] } };
    const problems = planProblems(broken, bounds).join('\n');
    for (const expected of ['used twice', 'outside the district', 'needs a radius', 'not in the sketch', 'needs two points', 'width between', 'needs three points', 'needs a height']) expect(problems).toContain(expected);
    expect(planProblems({ ...small, ground: undefined }, bounds)).toContain('a walk needs a ground plan to walk through');
  });
  it('rounds a line through every point it was given', () => {
    const points = [[0, 0], [10, 0], [10, 10], [0, 10]] as const;
    const closed = smoothPlanLine(points, true, 8), open = smoothPlanLine(points, false, 8);
    expect(closed).toHaveLength(32); expect(open).toHaveLength(25);
    for (const p of points) { expect(closed.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)).toBe(true); expect(open.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9)).toBe(true); }
    // A rounded square bulges past its corners' chords, and a straight-edged outline is left alone.
    expect(planArea(closed)).toBeGreaterThan(100); expect(planOutline({ outline: points, smooth: false })).toEqual(points.map(p => [...p]));
    expect(planLength(open)).toBeGreaterThan(30);
  });
  it('widens a line into a strip of the asked width', () => {
    const strip = planRibbon([[0, 0], [10, 0], [20, 0]], 6);
    expect(strip).toHaveLength(6); expect(planArea(strip)).toBeCloseTo(120); expect(Math.max(...strip.map(p => Math.abs(p[1])))).toBeCloseTo(3);
  });
  it('draws water over paving and bows an unrouted link', () => {
    expect(planAreasInOrder(small.ground!.areas).map(a => a.kind)).toEqual(['plaza', 'water']);
    const line = planLinkLine(small.sketch.links[0], small.sketch.places);
    expect(line[0]).toEqual([-50, 0]); expect(line.at(-1)).toEqual([50, 0]); expect(Math.max(...line.map(p => Math.abs(p[1])))).toBeGreaterThan(4);
  });
  it('knows which levels are drawn and takes the designer’s latest verdict', () => {
    expect(PLAN_LEVELS.map(l => planLevelDrawn(small, l))).toEqual([true, true, true, true, false]);
    expect(planLevelDrawn({ ...small, ground: undefined, walk: undefined }, 'massing')).toBe(false);
    const event = (id: string, at: string, author: 'ai' | 'designer', verdict?: 'agree' | 'rework') => ({ id, at, author, body: 'x', ...(verdict ? { verdict } : {}) });
    const thread = { id: 'plan-sketch', district: 'marina-bay', title: 'Sketch', kind: 'discussion', mapRevision: 'r', anchor: { x: 0, z: 0, level: 'Whole district' },
      events: [event('1', '2026-12-10T01:00:00.000Z', 'ai'), event('3', '2026-12-10T03:00:00.000Z', 'designer', 'agree'), event('2', '2026-12-10T02:00:00.000Z', 'designer', 'rework'), event('4', '2026-12-10T04:00:00.000Z', 'ai', 'rework')] } as unknown as ReviewThread;
    expect(planLevelVerdict(small, 'sketch', [thread])).toBe('agree'); expect(planLevelVerdict(small, 'ground', [thread])).toBeUndefined(); expect(planLevelVerdict(small, 'sketch', [])).toBeUndefined();
  });
  it('stands the ground plan up as named volumes a sight ray can strike', () => {
    const group = buildPlanMassing(small, bounds), names = group.children.map(c => c.name);
    expect(names).toEqual(['Plan ground', 'Plan plaza: square', 'Plan water: pond', 'Plan pavement: Main Street', 'Plan road: Main Street', 'Plan bridge: span', 'Plan block: Hall']);
    group.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 1.6, -30), new THREE.Vector3(1, 0, 0), 0, 200), hit = ray.intersectObject(group, true)[0];
    expect(hit.object.name).toBe('Plan block: Hall'); expect(hit.distance).toBeCloseTo(30);
    const box = new THREE.Box3().setFromObject(group.children.at(-1)!); expect(box.max.y).toBeCloseTo(12); expect(box.min.z).toBeCloseTo(-40); expect(box.max.z).toBeCloseTo(-20);
    const deck = new THREE.Box3().setFromObject(group.children[5]); expect(deck.max.y).toBeCloseTo(3);
    // A person stands on the bridge deck where there is one, on the road elsewhere, and never on a roof.
    expect(planFloor(group, 0, 0)).toBeCloseTo(3); expect(planFloor(group, 0, 40)).toBeCloseTo(.2); expect(planFloor(group, 45, -30)).toBe(0);
    disposePlanGroup(group);
    expect(buildPlanMassing({ ...small, ground: undefined, walk: undefined }, bounds).children).toHaveLength(1);
  });
});

describe('a plan that changes one part of a district', () => {
  const change: LevelPlan = { ...small, threads: { sketch: 'layout', ground: 'layout', massing: 'layout' }, overview: 'start', change: { frame: { minX: 0, maxX: 80, minZ: -60, maxZ: 0 }, adds: ['hall', 'b'] } };
  it('is sound when what it adds is in the plan', () => { expect(planProblems(change, bounds)).toEqual([]); });
  it('reports an added id that is not drawn, and a frame too small to read', () => {
    expect(planProblems({ ...change, change: { frame: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 }, adds: ['nowhere'] } }, bounds)).toEqual(['the change frame must be at least 40 m each way', 'change adds "nowhere", which is not in the plan']);
  });
  it('opens with its threads: the overview on the ground plan, a level thread on the level that is open', () => {
    expect(planForThread([small, change], 'start', 'walk')).toEqual({ plan: change, level: 'ground' });
    expect(planForThread([change], 'layout', 'massing')?.level).toBe('massing');
    expect(planForThread([change], 'layout', 'corner')?.level).toBe('ground');
    expect(planForThread([change], 'elsewhere', 'ground')).toBeUndefined();
  });
  it('gives every posted Marina Bay plan thread a plan to open', () => {
    for (const id of ['marina-mall-0-start', 'marina-mall-1-layout', 'marina-mall-2-look']) expect(planForThread(LEVEL_PLANS, id, 'ground')?.plan.id).toBe('mall');
    expect(planForThread(LEVEL_PLANS, 'marina-mall-2-look', 'ground')?.level).toBe('corner');
  });
});
