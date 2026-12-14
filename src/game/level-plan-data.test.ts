import { describe, expect, it } from 'vitest';
import { LEVEL_PLANS } from '../plans';
import { mergePlans, parsePlanData, planData, MAX_PLAN_BYTES } from './level-plan-data';
import type { LevelPlan } from './level-plan';

const small: LevelPlan = {
  id: 'test', district: 'orchard', title: 'Test', summary: 'A test plan.', drawn: '2026-12-14',
  sketch: { places: [{ id: 'a', name: 'A', at: [-50, 0], radius: 10, role: 'spawn' }, { id: 'b', name: 'B', at: [50, 0], radius: 10, role: 'objective' }], links: [{ from: 'a', to: 'b', kind: 'main' }] },
};

describe('a plan as data for the board', () => {
  it('carries every registered plan whole, except its corner, and small enough to store', () => {
    for (const plan of LEVEL_PLANS) {
      const { corner: _corner, ...rest } = plan, data = planData(plan);
      expect(data, `${plan.district}/${plan.id}`).toEqual(JSON.parse(JSON.stringify(rest)));
      expect('corner' in data).toBe(false);
      expect(JSON.stringify(data).length).toBeLessThan(MAX_PLAN_BYTES);
    }
  });
  it('refuses what is not a plan and drops what a plan may not hold', () => {
    const data = JSON.parse(JSON.stringify(small));
    expect(parsePlanData({ ...data, script: 'alert(1)', corner: { name: 'x' } })).toEqual(data);
    for (const broken of [null, [], { ...data, district: 'atlantis' }, { ...data, title: '' }, { ...data, sketch: { ...data.sketch, links: [{ from: 'a', to: 'nowhere', kind: 'main' }] } },
      { ...data, sketch: { ...data.sketch, places: [{ ...data.sketch.places[0], at: [0, Infinity] }] } }, { ...data, threads: { sketch: 'has spaces' } }, { ...data, ground: { areas: [], streets: [{ id: 's', kind: 'canal', path: [[0, 0], [1, 1]], width: 4 }], blocks: [] } }])
      expect(() => parsePlanData(broken)).toThrow('Invalid plan');
  });
  it('lets a drawing from the board replace the built-in one, keep its corner, and add a plan the site has not got', () => {
    const corner = { name: 'Piece', at: [0, 0] as const, span: 20, build: async () => { throw new Error('not built in a test'); } };
    const builtIn: LevelPlan[] = [{ ...small, corner }, { ...small, id: 'other' }];
    const merged = mergePlans(builtIn, [{ ...planData(small), title: 'Redrawn' }, { ...planData(small), id: 'fresh' }]);
    expect(merged.map(p => `${p.id}:${p.title}`)).toEqual(['test:Redrawn', 'other:Test', 'fresh:Test']);
    expect(merged[0].corner).toBe(corner); expect(merged[2].corner).toBeUndefined();
    expect(mergePlans(builtIn, [])).toEqual(builtIn);
  });
});
