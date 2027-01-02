import { useSyncExternalStore } from 'react';

/**
 * Whether play asks the browser for the mouse's own movement rather than the system pointer's.
 * Chrome on Windows plays the usual capture with a real cursor, which it keeps moving back to the
 * middle of the window; raw input has no cursor to move. It also skips the system's pointer speed
 * and acceleration, so aim can feel different. Off by default; read each time the mouse is captured.
 */
const KEY = 'blockplay-sg-raw-mouse-v1';
let current: boolean | undefined;
const listeners = new Set<() => void>();

export function getRawMouse(): boolean {
  if (current === undefined) {
    try { current = localStorage.getItem(KEY) === 'on'; }
    catch { current = false; }
  }
  return current;
}

export function setRawMouse(enabled: boolean) {
  current = enabled;
  try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* Play works without storage. */ }
  listeners.forEach(listener => listener());
}

export function subscribeRawMouse(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const useRawMouse = () => useSyncExternalStore(subscribeRawMouse, getRawMouse, getRawMouse);
