import { describe, expect, it, vi } from 'vitest';
import { fetchBoardPlans } from './level-plan-cloud';

const plan = { id: 'test', district: 'orchard', title: 'Test', summary: 'A test plan.', drawn: '2026-12-14',
  sketch: { places: [{ id: 'a', name: 'A', at: [-50, 0], radius: 10, role: 'spawn' }, { id: 'b', name: 'B', at: [50, 0], radius: 10, role: 'objective' }], links: [{ from: 'a', to: 'b', kind: 'main' }] } };
describe('reading plan drawings from the board', () => {
  it('sends the key, keeps the plans that parse and leaves out one that does not', async () => {
    const request = vi.fn(async () => Response.json({ plans: [{ plan, updatedAt: 'x' }, { plan: { ...plan, district: 'atlantis' } }, null] }));
    expect(await fetchBoardPlans({ token: 'a'.repeat(64), endpoint: '/api/level-plans', request })).toEqual([plan]);
    expect((request.mock.calls[0] as unknown as [string, RequestInit])[1].headers).toEqual({ Authorization: `Bearer ${'a'.repeat(64)}` });
  });
  it('asks nothing without a key and reports a refused read', async () => {
    const request = vi.fn(async () => Response.json({ error: 'no' }, { status: 401 }));
    expect(await fetchBoardPlans({ token: '', endpoint: '/api/level-plans', request })).toEqual([]); expect(request).not.toHaveBeenCalled();
    await expect(fetchBoardPlans({ token: 'a'.repeat(64), endpoint: '/api/level-plans', request })).rejects.toThrow('401');
  });
});
