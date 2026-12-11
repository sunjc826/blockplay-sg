import { describe, expect, it } from 'vitest';
import { threadMark, type ReviewThread } from './level-review';

const thread = (anchor: ReviewThread['anchor'], extra: Partial<ReviewThread> = {}): ReviewThread =>
  ({ id: 't', district: 'marina-bay', title: 'T', kind: 'discussion', mapRevision: 'r', anchor, events: [{ id: 'e', at: '2026-12-10T09:00:00.000Z', author: 'ai', body: 'b' }], ...extra });

describe('threadMark', () => {
  it('takes a drawing by its tone and a placed comment as a pin', () => {
    expect(threadMark(thread({ x: 0, z: -8, level: 'In the bay', shape: { kind: 'zone', tone: 'proposal', points: [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }] } }))).toBe('proposal');
    expect(threadMark(thread({ x: 18, z: 66, level: 'Ground' }))).toBe('pin');
  });
  it('gives no mark to a thread about the whole district or a plan sheet', () => {
    expect(threadMark(thread({ x: 0, z: -12, level: 'Whole district' }))).toBe('general');
    expect(threadMark(thread({ x: 0, z: -12, level: 'Plan view, ground plan' }))).toBe('general');
  });
  it('still pins a model thread, whatever its level is called', () => {
    expect(threadMark(thread({ x: 0, z: 0, level: 'Whole district' }, { district: undefined, asset: 'prop/vending' }))).toBe('pin');
  });
});
