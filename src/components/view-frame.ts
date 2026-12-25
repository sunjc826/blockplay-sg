import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { ObjectiveHint } from '../game/objective-beacons';
import { createSignMotion, type ViewFeed, type ViewFrame } from '../game/view-frame';

/** Runs on every frame the game draws, and once after each render so that nothing new appears out of place. */
export function useViewFrame(view: ViewFeed | null | undefined, move: (frame: ViewFrame) => void) {
  const latest = useRef(move);
  useLayoutEffect(() => { latest.current = move; const last = view?.last(); if (last) move({ ...last, dt: 0 }); });
  useEffect(() => view?.subscribe(frame => latest.current(frame)), [view]);
}

type Sign = ObjectiveHint & { at?: { x: number; y: number; z: number } };
/**
 * Signs that stand over places in the world. Each child of the returned element is one sign, in the order of `signs`: a
 * layer the size of the screen, moved in percent of itself, with the sign at its corner (`world-signs` in fps-hud-layout.css).
 */
export function useWorldSigns(view: ViewFeed | null | undefined, signs: readonly Sign[], above: number, arrange?: (signs: { x: number; y: number }[], width: number, height: number) => { x: number; y: number }[]): RefObject<HTMLDivElement | null> {
  const root = useRef<HTMLDivElement>(null), motion = useRef<ReturnType<typeof createSignMotion> | null>(null);
  const put = (index: number, x: number, y: number, edge: boolean, bearing: number) => {
    const layer = root.current?.children[index] as HTMLElement | undefined; if (!layer) return;
    layer.style.transform = `translate(${x.toFixed(3)}%,${y.toFixed(3)}%)`;
    if (layer.dataset.edge !== String(edge)) layer.dataset.edge = String(edge);
    if (edge) layer.style.setProperty('--sign-bearing', `${bearing.toFixed(1)}deg`);
  };
  // Without a game behind it (a fixture), a sign stands where the HUD says.
  useLayoutEffect(() => { if (!view?.last()) signs.forEach((s, i) => put(i, s.x, s.y, s.edge, s.bearing)); });
  useViewFrame(view, frame => {
    const m = motion.current ??= createSignMotion(); m.keep(new Set(signs.map(s => s.id)));
    const places = signs.map(s => { const at = m.follow(s.id, s.at ?? { x: 0, y: 0, z: 0 }, frame.dt); return { at, raw: s.at ? frame.sign(at, above) : s }; });
    const read = arrange?.(places.map(p => p.raw), frame.width, frame.height);
    places.forEach(({ at, raw }, i) => { const shown = m.place(signs[i].id, at, raw, read ? read[i].y - raw.y : 0, frame.dt); put(i, shown.x, shown.y, raw.edge, raw.bearing); });
  });
  return root;
}
