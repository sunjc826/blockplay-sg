import { describe, expect, it } from 'vitest';
import { BILL_LINES, createDamageCount, damageBill, dollars } from './damage-bill';
import { LIVE_PROPS, type LivePropKind } from './live-props';
import { STREET_PROPS } from './street-props';
import { LEVOLUTION_BINDINGS } from './levolution-bindings';

const at = (x: number) => ({ x, y: 1, z: 0 });
describe('the damage bill', () => {
  it('adds up what was broken, dearest first', () => {
    const c = createDamageCount(); expect(damageBill(c.items())).toBeUndefined();
    for (let i = 0; i < 3; i++) c.knocked('stool'); c.live('gas', 0, 12); c.mark('concrete', at(0));
    expect(damageBill(c.items())).toEqual({ total: 130, lines: [
      { id: 'live:gas', count: 1, name: 'gas cylinder', cost: 90 }, { id: 'knocked:stool', count: 3, name: 'stools', cost: 36 }, { id: 'mark:concrete', count: 1, name: 'hole in a wall', cost: 4 }] });
    c.reset(); expect(c.items()).toEqual([]);
  });
  it('bills a table once however often it is hit, and a prop again when it has come back', () => {
    const c = createDamageCount(); for (let i = 0; i < 9; i++) c.fixture('hawker-table', 4); c.fixture('hawker-table', 5);
    c.live('drum', 1, 20); c.live('drum', 1, 20); c.live('drum', 1, 130);
    expect(c.items()).toEqual([{ id: 'shot:hawker-table', count: 2 }, { id: 'live:drum', count: 2 }]);
  });
  it('takes rounds close together for one pane of glass, and ignores soil, leaves and people', () => {
    const c = createDamageCount(); for (const x of [0, .3, 1, 5]) c.mark('glass', at(x)); for (const s of ['dirt', 'foliage', 'flesh'] as const) c.mark(s, at(0));
    expect(c.items()).toEqual([{ id: 'mark:glass', count: 2 }]);
  });
  it('puts the small stuff in one line and still adds it to the total', () => {
    const c = createDamageCount(); for (const k of ['stool', 'crate', 'cone', 'trolley', 'drum', 'snake-pot'] as const) c.knocked(k); c.mark('wood', at(0)); c.mark('metal', at(0));
    const bill = damageBill(c.items())!; expect(bill.lines).toHaveLength(BILL_LINES); expect(bill.lines.at(-1)).toMatchObject({ id: 'rest', name: 'everything else' });
    expect(bill.lines.reduce((n, l) => n + l.cost, 0)).toBe(bill.total); expect(bill.total).toBe(12 + 45 + 18 + 95 + 60 + 35 + 6 + 9);
  });
  it('writes both kinds of money plant on one line', () => {
    const c = createDamageCount(); c.knocked('money-pot'); c.knocked('money-pole'); expect(damageBill(c.items())!.lines).toMatchObject([{ count: 2, cost: 56 }]);
  });
  it('has a price for everything that can fall over or burst, and for every map event but the shutters', () => {
    for (const p of STREET_PROPS) if (p.behavior !== 'fixed') { const c = createDamageCount(); c.knocked(p.kind); expect(damageBill(c.items()), p.kind).toBeDefined(); }
    for (const kind of Object.keys(LIVE_PROPS) as LivePropKind[]) { const c = createDamageCount(); c.live(kind, 0, 0); expect(damageBill(c.items()), kind).toBeDefined(); }
    for (const b of LEVOLUTION_BINDINGS) { const c = createDamageCount(); c.event(b.id, b.archetype, b.name); c.event(b.id, b.archetype, b.name); expect(c.items().length, b.id).toBe(b.archetype === 'lockdown' ? 0 : 1); }
    const c = createDamageCount(); c.event('a', 'cannonball', 'SkyPark pool'); expect(damageBill(c.items())!.lines[0]).toMatchObject({ count: 1, name: 'SkyPark pool' }); expect(dollars(1_400_000)).toBe('$1,400,000');
  });
});
