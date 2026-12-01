import { describe, expect, it } from 'vitest';
import { ARMORY_CATALOG } from './armory-catalog';
import { isUtility, restoreUtility, spendUtility, utilityCapacity, utilityCharges, utilityNextIn, utilityRecharge, utilityRechargeLabel, UTILITY_TIMER_LIMIT, validUtilityTimers } from './utility-recharge';

describe('utility charges', () => {
  it('gives every utility in the catalogue its own capacity and recharge', () => {
    const utilities = ARMORY_CATALOG.filter(item => item.category === 'consumable' && !item.specialist);
    expect(utilities.filter(item => !isUtility(item.id)).map(item => item.id)).toEqual([]);
    for (const item of utilities) {
      expect(utilityCapacity(item.id)).toBeGreaterThanOrEqual(1);
      expect(utilityRecharge(item.id)).toBeGreaterThan(0);
    }
    expect(new Set(utilities.map(item => utilityRecharge(item.id))).size).toBeGreaterThan(5);
    expect(utilities.some(item => utilityCapacity(item.id) > 1)).toBe(true);
    // The two issued items are the ones to reach for without thinking.
    expect(utilityCapacity('kit-bandage')).toBe(3);
    expect(utilityCapacity('grenade-smoke')).toBe(3);
    expect(utilityCapacity('grenade-finale')).toBe(1);
  });

  it('spends charges one at a time and brings them back one after another', () => {
    const id = 'kit-bandage', seconds = utilityRecharge(id);
    let at: number | undefined;
    expect(utilityCharges(id, at, 10)).toBe(3);
    expect(utilityNextIn(id, at, 10)).toBe(0);
    at = spendUtility(id, at, 10);
    expect(utilityCharges(id, at, 10)).toBe(2);
    expect(utilityNextIn(id, at, 10)).toBeCloseTo(seconds);
    at = spendUtility(id, at, 10); at = spendUtility(id, at, 10);
    expect(utilityCharges(id, at, 10)).toBe(0);
    // The first comes back after one recharge, not after all three.
    expect(utilityCharges(id, at, 10 + seconds - .1)).toBe(0);
    expect(utilityCharges(id, at, 10 + seconds + .1)).toBe(1);
    expect(utilityNextIn(id, at, 10 + seconds + 5)).toBeCloseTo(seconds - 5);
    expect(utilityCharges(id, at, 10 + seconds * 2 + .1)).toBe(2);
    expect(utilityCharges(id, at, 10 + seconds * 3)).toBe(3);
  });

  it('keeps the part-filled charge when another is spent', () => {
    const id = 'grenade-frag', seconds = utilityRecharge(id);
    let at = spendUtility(id, undefined, 0);
    at = spendUtility(id, at, seconds - 5);
    expect(utilityCharges(id, at, seconds - 5)).toBe(0);
    expect(utilityNextIn(id, at, seconds - 5)).toBeCloseTo(5);
  });

  it('hands one charge back for a found duplicate', () => {
    const id = 'grenade-smoke';
    let at = spendUtility(id, spendUtility(id, undefined, 100), 100);
    expect(utilityCharges(id, at, 100)).toBe(1);
    at = restoreUtility(id, at, 100);
    expect(utilityCharges(id, at, 100)).toBe(2);
    at = restoreUtility(id, restoreUtility(id, at, 100), 100);
    expect(at).toBe(100);
    expect(utilityCharges(id, at, 100)).toBe(3);
  });

  it('drops timers that are spent, unknown or longer than the rules allow', () => {
    expect(validUtilityTimers({ 'kit-bandage': 30, 'grenade-frag': 9999, recovery: 40, combat: 12, 'kit-trauma': 0, 'kit-plates': 'soon' }, 0))
      .toEqual({ 'kit-bandage': 30, 'grenade-frag': utilityCapacity('grenade-frag') * utilityRecharge('grenade-frag') });
    expect(validUtilityTimers(null, 0)).toEqual({});
    expect(UTILITY_TIMER_LIMIT).toBe(360);
  });

  it('describes a stacking utility by its charges', () => {
    expect(utilityRechargeLabel('kit-bandage')).toBe('Holds 3 · 25s each');
    expect(utilityRechargeLabel('kit-trauma')).toBe('120s recharge');
  });
});
