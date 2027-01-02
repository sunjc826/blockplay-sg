import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let saved: Map<string, string>;
beforeEach(() => {
  vi.resetModules();
  saved = new Map();
  vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value) });
});
afterEach(() => { vi.unstubAllGlobals(); });

it('starts off, and keeps the choice after a reload', async () => {
  const settings = await import('./raw-mouse-setting');
  expect(settings.getRawMouse()).toBe(false);
  const listener = vi.fn(), unsubscribe = settings.subscribeRawMouse(listener);
  settings.setRawMouse(true); unsubscribe();
  expect(listener).toHaveBeenCalledTimes(1);
  vi.resetModules();
  const reloaded = await import('./raw-mouse-setting');
  expect(reloaded.getRawMouse()).toBe(true);
  reloaded.setRawMouse(false); expect(listener).toHaveBeenCalledTimes(1);
});

it('still works for the visit when browser storage is blocked', async () => {
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('Storage blocked'); }, setItem: () => { throw new Error('Storage blocked'); } });
  const settings = await import('./raw-mouse-setting');
  expect(settings.getRawMouse()).toBe(false);
  settings.setRawMouse(true);
  expect(settings.getRawMouse()).toBe(true);
});
