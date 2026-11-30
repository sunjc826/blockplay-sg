import { useSyncExternalStore } from 'react';

/** Whether a controller rumbles and a phone buzzes. On by default; read live each time something would be felt. */
const KEY = 'blockplay-sg-haptics-v1';
let current: boolean | undefined;
const listeners = new Set<() => void>();

export function getHaptics(): boolean {
  if (current === undefined) {
    try { current = localStorage.getItem(KEY) !== 'off'; }
    catch { current = true; }
  }
  return current;
}

export function setHaptics(enabled: boolean) {
  current = enabled;
  try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* Play works without storage. */ }
  listeners.forEach(listener => listener());
}

export function subscribeHaptics(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const useHaptics = () => useSyncExternalStore(subscribeHaptics, getHaptics, getHaptics);
