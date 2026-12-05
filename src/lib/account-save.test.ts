import { describe, expect, it } from 'vitest';
import { accountName, planSync, PROFILE_KEY, saveHash, validPassword, type SyncState } from './account-save';

const SOUND = 'blockplay-sg-effects-volume-v1';
const local = (values: Record<string, string>) => values as Record<string, string | null>;
const agreed = (values: Record<string, [string, number]>): SyncState => ({ base: Object.fromEntries(Object.entries(values).map(([key, [value, rev]]) => [key, { rev, hash: saveHash(value) }])), dirty: {} });
const entry = (value: string, rev: number, at = 1000) => ({ value, rev, at });

describe('account save reconciliation', () => {
  it('sends a fresh browser\'s save to an empty account, and brings an account\'s save to an empty browser', () => {
    expect(planSync(local({ [PROFILE_KEY]: 'a' }), { base: {}, dirty: {} }, {}, 'ask')).toMatchObject({ push: { [PROFILE_KEY]: { value: 'a', base: 0 } }, pull: {}, conflicts: [] });
    expect(planSync(local({}), { base: {}, dirty: {} }, { [PROFILE_KEY]: entry('b', 3) }, 'ask')).toMatchObject({ push: {}, pull: { [PROFILE_KEY]: { value: 'b', rev: 3 } }, conflicts: [] });
  });

  it('moves a change made on one side only, and leaves agreed keys alone', () => {
    const state = agreed({ [PROFILE_KEY]: ['a', 2], [SOUND]: ['0.5', 1] });
    const remote = { [PROFILE_KEY]: entry('a', 2), [SOUND]: entry('0.5', 1) };
    expect(planSync(local({ [PROFILE_KEY]: 'a', [SOUND]: '0.5' }), state, remote, 'newest')).toMatchObject({ push: {}, pull: {}, conflicts: [] });
    expect(planSync(local({ [PROFILE_KEY]: 'a2', [SOUND]: '0.5' }), state, remote, 'newest').push).toEqual({ [PROFILE_KEY]: { value: 'a2', base: 2 } });
    expect(planSync(local({ [PROFILE_KEY]: 'a', [SOUND]: '0.5' }), state, { ...remote, [SOUND]: entry('0.9', 2) }, 'newest').pull).toEqual({ [SOUND]: entry('0.9', 2) });
  });

  it('settles a key changed on both sides by the caller\'s rule', () => {
    const state = { ...agreed({ [PROFILE_KEY]: ['a', 2] }), dirty: { [PROFILE_KEY]: 500 } };
    const mine = local({ [PROFILE_KEY]: 'mine' }), remote = { [PROFILE_KEY]: entry('theirs', 3, 1000) };
    expect(planSync(mine, state, remote, 'ask')).toMatchObject({ conflicts: [PROFILE_KEY], push: {}, pull: {} });
    expect(planSync(mine, state, remote, 'local').push).toEqual({ [PROFILE_KEY]: { value: 'mine', base: 3 } });
    expect(planSync(mine, state, remote, 'remote').pull).toEqual(remote);
    // The account's value is later than this browser's edit, then earlier.
    expect(planSync(mine, state, remote, 'newest').pull).toEqual(remote);
    expect(planSync(mine, { ...state, dirty: { [PROFILE_KEY]: 2000 } }, remote, 'newest').push[PROFILE_KEY].base).toBe(3);
  });

  it('treats equal values as agreed whatever the history, and restores a key this browser lost', () => {
    expect(planSync(local({ [PROFILE_KEY]: 'same' }), { base: {}, dirty: {} }, { [PROFILE_KEY]: entry('same', 4) }, 'ask')).toMatchObject({ conflicts: [], settled: { [PROFILE_KEY]: { rev: 4 } } });
    expect(planSync(local({}), agreed({ [PROFILE_KEY]: ['a', 2] }), { [PROFILE_KEY]: entry('a', 2) }, 'newest').pull).toEqual({ [PROFILE_KEY]: entry('a', 2) });
    // The account lost a key this browser still agrees it had: send it again.
    expect(planSync(local({ [PROFILE_KEY]: 'a' }), agreed({ [PROFILE_KEY]: ['a', 2] }), {}, 'newest').push).toEqual({ [PROFILE_KEY]: { value: 'a', base: 0 } });
  });

  it('ignores keys that are not part of a save', () => {
    expect(planSync(local({ 'blockplay-sg-graphics-v1': 'ultra' }), { base: {}, dirty: {} }, { 'blockplay-sg-graphics-v1': entry('low', 1) }, 'local')).toEqual({ pull: {}, push: {}, conflicts: [], settled: {} });
  });

  it('accepts sensible names and passwords only', () => {
    expect(accountName('  Ah_Beng-2 ')).toBe('ah_beng-2');
    for (const bad of ['ab', '_abc', 'has space', 'a'.repeat(21), 'émile', 42]) expect(accountName(bad)).toBe('');
    expect(validPassword('1234567')).toBe(false); expect(validPassword('12345678')).toBe(true); expect(validPassword('x'.repeat(129))).toBe(false);
  });
});
