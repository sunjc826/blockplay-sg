import type { PointerEvent as ReactPointerEvent } from 'react';

/** Follow a pointer from a resize handle until it is released. `onMove` gets the pointer's page x.
 * The handle keeps the pointer even when it leaves the element, and text is not selected on the way. */
export function dragResize(event: ReactPointerEvent<HTMLElement>, onMove: (x: number) => void, onEnd?: () => void) {
  if (event.button !== 0) return;
  const handle = event.currentTarget, id = event.pointerId; event.preventDefault();
  try { handle.setPointerCapture(id); } catch { /* A pointer that is already gone ends the drag below. */ }
  const body = document.body, cursor = body.style.cursor, select = body.style.userSelect;
  body.style.cursor = 'col-resize'; body.style.userSelect = 'none'; handle.dataset.dragging = 'true';
  const move = (e: PointerEvent) => { if (e.pointerId === id) onMove(e.clientX); };
  const end = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', end); handle.removeEventListener('pointercancel', end);
    body.style.cursor = cursor; body.style.userSelect = select; delete handle.dataset.dragging; onEnd?.();
  };
  handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
}
export const clampSize = (value: number, min: number, max: number) => Math.round(Math.max(min, Math.min(Math.max(min, max), value)));
/** A remembered number from this browser, or the fallback when storage is closed or holds something else. */
export function storedSize(key: string, fallback: number | null): number | null {
  try { const raw = localStorage.getItem(key), value = raw === null ? NaN : Number(raw); return Number.isFinite(value) ? value : fallback; } catch { return fallback; }
}
export function storeSize(key: string, value: number | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, String(value)); } catch { /* Sizes are a convenience. */ }
}
