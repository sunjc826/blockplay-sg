import { expect, it, vi } from 'vitest';
import { createSignMotion, createViewFeed, SIGN_EASE, type ViewFrame } from './view-frame';

const home = { x: 10, y: 0, z: -40 }, dt = 1 / 60;
it('keeps a sign exactly on its place while the view turns', () => {
  const m = createSignMotion();
  for (let x = 20; x < 80; x += 1.7) expect(m.place('home', home, { x, y: 50, edge: false }, 0, dt)).toEqual({ x, y: 50 });
});
it('eases a sign to the edge of the screen and back instead of jumping, and ends up exactly there', () => {
  const m = createSignMotion(); m.place('home', home, { x: 89, y: 50, edge: false }, 0, dt);
  let shown = m.place('home', home, { x: 74, y: 34, edge: true }, 0, dt), last = shown;
  expect(shown.x).toBeGreaterThan(84);
  for (let t = 0; t < 60; t++) { shown = m.place('home', home, { x: 74, y: 34, edge: true }, 0, dt); expect(Math.abs(shown.x - last.x)).toBeLessThan(4); last = shown; }
  expect(shown.x).toBeCloseTo(74, 3); expect(shown.y).toBeCloseTo(34, 3);
});
it('eases a sign moved down out of another one’s way, without letting go of its place across the screen', () => {
  const m = createSignMotion(); m.place('home', home, { x: 50, y: 40, edge: false }, 0, dt);
  const next = m.place('home', home, { x: 53, y: 40, edge: false }, 6, dt);
  expect(next.x).toBe(53); expect(next.y).toBeGreaterThan(40); expect(next.y).toBeLessThan(42);
});
it('follows a carried thing smoothly between two reports, and goes at once to a thing put somewhere else', () => {
  const m = createSignMotion(), sign = (at: typeof home) => m.place('box', at, { x: 50, y: 50, edge: false }, 0, dt);
  sign(m.follow('box', home, dt));
  const step = m.follow('box', { ...home, x: 10.5 }, dt); expect(step.x).toBeGreaterThan(10); expect(step.x).toBeLessThan(10.2);
  expect(m.follow('box', { ...home, x: 10 + SIGN_EASE.far * 3 }, dt).x).toBe(10 + SIGN_EASE.far * 3);
  m.keep(new Set()); expect(m.follow('box', home, dt)).toEqual(home);
});
it('makes a frame only while somebody listens', () => {
  const feed = createViewFeed(), make = vi.fn(() => ({ dt }) as ViewFrame), seen = vi.fn();
  feed.send(make); expect(make).not.toHaveBeenCalled();
  const stop = feed.subscribe(seen); feed.send(make); expect(seen).toHaveBeenCalledTimes(1); expect(feed.last()?.dt).toBe(dt);
  stop(); feed.send(make); expect(seen).toHaveBeenCalledTimes(1); expect(feed.last()).toBeNull();
});
