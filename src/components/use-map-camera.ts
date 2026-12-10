import { useCallback, useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import { centerKeeping, clampCenter, clampZoom, gestureCamera, stepFlight, stepGlide, worldAt, type MapBounds2D, type MapCamera, type MapFlight, type MapSize } from '../lib/map-camera';

/** Drives the flat review map: the wheel eases towards the cursor, a drag follows the hand and glides on release,
 * a double-click steps in, and anything else asks for a flight. The camera itself stays in the caller's state. */
export function useMapCamera({ surface, bounds, size, camera, apply, mount, panned, onPointer }: {
  surface: RefObject<HTMLElement | null>; bounds: MapBounds2D; size: MapSize; camera: MapCamera; apply(next: MapCamera): void;
  /** Changes when the surface element is replaced. */ mount: unknown;
  /** Set while a press has become a drag, so the click that ends it is not taken for a tap on a pin. */ panned: MutableRefObject<boolean>;
  /** The world point under the pointer, or null when it leaves. Called outside React, for a readout. */ onPointer?(world: { x: number; z: number } | null): void;
}) {
  const live = useRef({ bounds, size, camera, apply, onPointer }); live.current = { bounds, size, camera, apply, onPointer };
  const motion = useRef<{ flight?: MapFlight; glide?: { x: number; z: number }; frame: number; last: number }>({ frame: 0, last: 0 });
  const stop = useCallback(() => { cancelAnimationFrame(motion.current.frame); motion.current = { frame: 0, last: 0 }; }, []);
  const run = useCallback(() => {
    const state = motion.current; if (state.frame) return;
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = (now: number) => {
      const { bounds, size, camera, apply } = live.current, dt = state.last ? Math.min(.05, (now - state.last) / 1000) : 1 / 60; state.last = now; state.frame = 0;
      if (state.flight) {
        // Reduced motion arrives in one step.
        const step = stepFlight(bounds, size, camera, state.flight, calm ? 10 : dt); live.current.camera = step.camera; apply(step.camera);
        if (step.done) state.flight = undefined;
      } else if (state.glide) {
        const step = stepGlide(bounds, size, camera, state.glide, dt); live.current.camera = step.camera; apply(step.camera);
        state.glide = step.done || calm ? undefined : step.velocity;
      }
      if (state.flight || state.glide) state.frame = requestAnimationFrame(frame); else state.last = 0;
    };
    state.frame = requestAnimationFrame(frame);
  }, []);
  /** Ease to a zoom and, when given, a centre. */
  const fly = useCallback((target: { zoom?: number; center?: { x: number; z: number } }) => {
    const { bounds, camera } = live.current, heading = motion.current.flight;
    motion.current.glide = undefined;
    motion.current.flight = { zoom: clampZoom(target.zoom ?? heading?.zoom ?? camera.zoom), center: clampCenter(target.center ?? (heading?.anchor ? camera.center : heading?.center) ?? camera.center, bounds) };
    run();
  }, [run]);
  /** Ease the zoom by a factor about a point of the surface; the middle when none is given. */
  const zoomBy = useCallback((factor: number, u = .5, v = .5) => {
    const { bounds, size, camera } = live.current, from = motion.current.flight?.zoom ?? camera.zoom;
    motion.current.glide = undefined;
    motion.current.flight = { zoom: clampZoom(from * factor), anchor: { world: worldAt(bounds, size, camera, u, v), u, v } };
    run();
  }, [run]);
  /** A drag or pinch step, applied at once. */
  const nudge = useCallback((gesture: Parameters<typeof gestureCamera>[3]) => {
    stop(); const { bounds, size, camera, apply } = live.current, next = gestureCamera(bounds, size, camera, gesture); live.current.camera = next; apply(next);
  }, [stop]);

  useEffect(() => {
    const node = surface.current; if (!node) return;
    const at = (e: MouseEvent) => { const rect = node.getBoundingClientRect(); return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height }; };
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); const point = at(e);
      // A mouse wheel notch is about 100 units and a trackpad sends many small ones; both end up at the same rate. Pinch on a trackpad arrives as ctrl+wheel with small deltas.
      const delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      zoomBy(Math.exp(-delta * (e.ctrlKey ? .01 : .0022)), point.x, point.y);
    };
    let last: { x: number; y: number; t: number } | null = null, held = -1, speed = { x: 0, z: 0 };
    const down = (e: PointerEvent) => {
      panned.current = false; last = null; speed = { x: 0, z: 0 };
      if (e.isPrimary && e.button === 0 && !(e.target as Element).closest('.lr-placement, .lr-map-navigation')) { last = { ...at(e), t: e.timeStamp }; held = e.pointerId; if (motion.current.glide) stop(); }
    };
    const move = (e: PointerEvent) => {
      const point = at(e), { bounds, size, camera } = live.current;
      if (e.pointerType !== 'touch') live.current.onPointer?.(worldAt(bounds, size, camera, point.x, point.y));
      if (!last || e.pointerId !== held) return;
      // Capture only once the drag is real, so a plain tap or click still reaches the pin or drawing under it.
      if (!panned.current) { if (Math.hypot(point.x - last.x, point.y - last.y) <= .012) return; panned.current = true; node.dataset.dragging = 'true'; try { node.setPointerCapture(e.pointerId); } catch { /* The pointer may already be gone. */ } }
      const before = worldAt(bounds, size, camera, last.x, last.y), after = worldAt(bounds, size, camera, point.x, point.y), dt = Math.max(1, e.timeStamp - last.t) / 1000;
      // A short running average, so one late event does not fling the map.
      speed = { x: speed.x * .6 + (before.x - after.x) / dt * .4, z: speed.z * .6 + (before.z - after.z) / dt * .4 };
      nudge({ from: last, to: point, scale: 1 }); last = { ...point, t: e.timeStamp };
    };
    const up = (e: PointerEvent) => {
      if (last && panned.current && e.type === 'pointerup' && e.pointerType !== 'touch' && e.timeStamp - last.t < 60) { motion.current.glide = speed; run(); }
      last = null; delete node.dataset.dragging;
    };
    const leave = () => live.current.onPointer?.(null);
    const twice = (e: MouseEvent) => { if ((e.target as Element).closest('.lr-pin, .lr-shape, .lr-placement, .lr-map-navigation')) return; e.preventDefault(); const point = at(e); zoomBy(e.shiftKey ? .5 : 2, point.x, point.y); };
    node.addEventListener('wheel', wheel, { passive: false }); node.addEventListener('pointerdown', down); node.addEventListener('pointermove', move); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up); node.addEventListener('lostpointercapture', up); node.addEventListener('pointerleave', leave); node.addEventListener('dblclick', twice);
    return () => { stop(); node.removeEventListener('wheel', wheel); node.removeEventListener('pointerdown', down); node.removeEventListener('pointermove', move); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up); node.removeEventListener('lostpointercapture', up); node.removeEventListener('pointerleave', leave); node.removeEventListener('dblclick', twice); };
    // The handlers read everything else through `live`; only a new surface element needs new listeners.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mount]);
  return { fly, zoomBy, nudge, stop, centerFor: (zoom: number, world: { x: number; z: number }, u: number, v: number) => centerKeeping(live.current.bounds, live.current.size, zoom, world, u, v) };
}
