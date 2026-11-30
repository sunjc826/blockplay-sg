import { expect, it } from 'vitest';
import { nearestInDirection, type Box } from './gamepad-menu';

const box = (left: number, top: number, width = 100, height = 40): Box => ({ left, top, right: left + width, bottom: top + height });

it('moves to the control straight ahead rather than a nearer one off to the side', () => {
  const from = box(0, 0);
  const boxes = [box(260, 50), box(0, 120), box(0, 300)];
  expect(nearestInDirection(from, boxes, 'down')).toBe(1);
  expect(nearestInDirection(from, boxes, 'right')).toBe(0);
});

it('has nowhere to go past the edge', () => {
  expect(nearestInDirection(box(0, 0), [box(0, 100), box(200, 0)], 'up')).toBe(-1);
  expect(nearestInDirection(box(0, 0), [box(0, 100), box(200, 0)], 'left')).toBe(-1);
});

it('stays in a row of tabs when moving sideways and leaves it downwards', () => {
  const tabs = [box(0, 0), box(110, 0), box(220, 0)], panel = box(40, 80, 400, 60);
  expect(nearestInDirection(tabs[0], [tabs[1], tabs[2], panel], 'right')).toBe(0);
  expect(nearestInDirection(tabs[1], [tabs[0], tabs[2], panel], 'down')).toBe(2);
});
