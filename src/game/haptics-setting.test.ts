import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let saved: Map<string, string>;
beforeEach(() => {
  vi.resetModules();
  saved = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
});
afterEach(() => { vi.unstubAllGlobals(); });

it('starts on, and keeps a disabled preference after reloading the setting', async () => {
  const settings = await import('./haptics-setting');
  expect(settings.getHaptics()).toBe(true);
  settings.setHaptics(false);
  vi.resetModules();
  const reloaded = await import('./haptics-setting');
  expect(reloaded.getHaptics()).toBe(false);
  reloaded.setHaptics(true);
  vi.resetModules();
  expect((await import('./haptics-setting')).getHaptics()).toBe(true);
});

it('notifies subscribers until they unsubscribe', async () => {
  const settings = await import('./haptics-setting');
  const listener = vi.fn(() => settings.getHaptics());
  const unsubscribe = settings.subscribeHaptics(listener);
  settings.setHaptics(false);
  expect(listener).toHaveReturnedWith(false);
  unsubscribe();
  settings.setHaptics(true);
  expect(listener).toHaveBeenCalledTimes(1);
});

it('still keeps a session preference when browser storage is blocked', async () => {
  vi.stubGlobal('localStorage', {
    getItem: () => { throw new Error('Storage blocked'); },
    setItem: () => { throw new Error('Storage blocked'); },
  });
  const settings = await import('./haptics-setting');
  expect(settings.getHaptics()).toBe(true);
  settings.setHaptics(false);
  expect(settings.getHaptics()).toBe(false);
});
