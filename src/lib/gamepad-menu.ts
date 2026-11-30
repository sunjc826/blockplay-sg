/**
 * Menus by controller.
 *
 * Every menu here is ordinary buttons and links, so rather than teach each
 * screen about a pad, the D-pad (or left stick) moves focus to the nearest
 * control in that direction, A presses it, B is Escape, and the bumpers step
 * through a tab list. A screen that is reachable by keyboard is reachable by
 * controller with no work of its own.
 */
import { PAD } from '../game/gamepad';
import { setGamepadFallback, type PadClaim, type PadFrame } from './gamepad-input';

export type Direction = 'up' | 'down' | 'left' | 'right';
export interface Box { left: number; top: number; right: number; bottom: number }

/**
 * The index of the box to move to from `from`, or -1 when nothing lies that way.
 * Distance along the direction counts once and sideways drift counts double, so
 * the control straight ahead beats a nearer one off to the side; boxes that
 * overlap on the cross axis have no drift at all, which keeps a column a column.
 */
export function nearestInDirection(from: Box, boxes: readonly Box[], direction: Direction): number {
  const horizontal = direction === 'left' || direction === 'right', sign = direction === 'right' || direction === 'down' ? 1 : -1;
  const centre = (box: Box) => horizontal ? (box.left + box.right) / 2 : (box.top + box.bottom) / 2;
  let best = -1, bestScore = Infinity;
  boxes.forEach((box, index) => {
    const along = (centre(box) - centre(from)) * sign;
    if (along <= 1) return;
    const gap = horizontal
      ? Math.max(0, box.top - from.bottom, from.top - box.bottom)
      : Math.max(0, box.left - from.right, from.left - box.right);
    const score = along + gap * 2;
    if (score < bestScore) { bestScore = score; best = index; }
  });
  return best;
}

const FOCUSABLE = 'a[href], button, input, select, textarea, [role="tab"], [tabindex]:not([tabindex="-1"])';

function scope(): ParentNode {
  // The topmost open dialog owns the pad, as it owns the keyboard.
  const dialogs = document.querySelectorAll<HTMLElement>('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"]');
  for (let i = dialogs.length - 1; i >= 0; i--) if (dialogs[i].getClientRects().length) return dialogs[i];
  return document;
}

function candidates(): HTMLElement[] {
  return [...scope().querySelectorAll<HTMLElement>(FOCUSABLE)].filter(element => {
    if ((element as HTMLButtonElement).disabled || element.closest('[inert], [aria-hidden="true"]')) return false;
    if (element instanceof HTMLInputElement && element.type === 'hidden') return false;
    const rect = element.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    const style = getComputedStyle(element);
    if (style.visibility === 'hidden' || style.pointerEvents === 'none') return false;
    // Something drawn over a control (a title card, a sheet) owns that spot; controls scrolled out of view stay reachable.
    if (!onScreen(rect)) return true;
    const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, rect.left + rect.width / 2)), Math.min(innerHeight - 1, Math.max(0, rect.top + rect.height / 2)));
    return !top || element.contains(top) || top.contains(element);
  });
}

const onScreen = (rect: DOMRect) => rect.bottom > 0 && rect.right > 0 && rect.top < innerHeight && rect.left < innerWidth;

function focus(element: HTMLElement) {
  element.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function move(direction: Direction) {
  const items = candidates();
  if (!items.length) return;
  const current = document.activeElement instanceof HTMLElement && items.includes(document.activeElement) ? document.activeElement : null;
  if (!current) { focus(items.find(item => onScreen(item.getBoundingClientRect())) ?? items[0]); return; }
  // A slider or a list is adjusted sideways rather than left.
  if ((direction === 'left' || direction === 'right') && adjust(current, direction === 'right' ? 1 : -1)) return;
  const others = items.filter(item => item !== current);
  const index = nearestInDirection(current.getBoundingClientRect(), others.map(item => item.getBoundingClientRect()), direction);
  if (index >= 0) focus(others[index]);
}

function adjust(element: HTMLElement, step: number) {
  if (element instanceof HTMLInputElement && element.type === 'range') {
    if (step > 0) element.stepUp(); else element.stepDown();
    element.dispatchEvent(new Event('input', { bubbles: true })); element.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  if (element instanceof HTMLSelectElement) {
    const next = element.selectedIndex + step;
    if (next >= 0 && next < element.options.length) { element.selectedIndex = next; element.dispatchEvent(new Event('change', { bubbles: true })); }
    return true;
  }
  return false;
}

function key(name: string, code = name) {
  const target = document.activeElement ?? document.body;
  for (const type of ['keydown', 'keyup']) target.dispatchEvent(new KeyboardEvent(type, { key: name, code, bubbles: true, cancelable: true }));
}

function stepTab(step: number) {
  const tabs = [...scope().querySelectorAll<HTMLElement>('[role="tablist"] [role="tab"]')].filter(tab => tab.getClientRects().length && !(tab as HTMLButtonElement).disabled);
  // The tab list holding focus, else the first on the page.
  const list = (document.activeElement?.closest('[role="tablist"]') ?? tabs[0]?.closest('[role="tablist"]'));
  const row = tabs.filter(tab => tab.closest('[role="tablist"]') === list);
  if (!row.length) return;
  const selected = Math.max(0, row.findIndex(tab => tab.getAttribute('aria-selected') === 'true'));
  const next = row[(selected + step + row.length) % row.length];
  next.click(); focus(next);
}

function scrollable(from: Element | null): Element {
  for (let node = from; node && node !== document.body; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return document.scrollingElement ?? document.documentElement;
}

const REPEAT_DELAY = .38, REPEAT_EVERY = .13;
let heldDirection: Direction | null = null, heldFor = 0, nextRepeat = 0;

function stickDirection(x: number, y: number): Direction | null {
  if (Math.hypot(x, y) < .6) return null;
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'up' : 'down');
}

function navigate(frame: PadFrame, claim: PadClaim) {
  const { state } = frame, sticks = claim !== 'sticks';
  const direction: Direction | null = state.held[PAD.up] ? 'up' : state.held[PAD.down] ? 'down' : state.held[PAD.left] ? 'left' : state.held[PAD.right] ? 'right'
    : sticks ? stickDirection(state.move.x, state.move.y) : null;
  if (direction !== heldDirection) { heldDirection = direction; heldFor = 0; nextRepeat = REPEAT_DELAY; if (direction) move(direction); }
  else if (direction) { heldFor += frame.dt; if (heldFor >= nextRepeat) { nextRepeat += REPEAT_EVERY; move(direction); } }

  if (sticks && state.look.magnitude > 0) scrollable(document.activeElement).scrollBy({ top: -state.look.y * 1400 * frame.dt, left: 0 });
  // A screen with one thing to press ("press any key") takes any face button.
  if ([PAD.b, PAD.x, PAD.y, PAD.start].some(frame.pressed)) { const only = candidates(); if (only.length === 1) { only[0].click(); return; } }
  if (frame.pressed(PAD.a)) {
    const target = document.activeElement;
    if (target instanceof HTMLElement && target !== document.body) target.click(); else move('down');
  }
  if (frame.pressed(PAD.b)) key('Escape');
  if (frame.pressed(PAD.lb)) stepTab(-1);
  if (frame.pressed(PAD.rb)) stepTab(1);
}

/** Routes whatever no game claims to the menus. */
export function startGamepadMenus() { setGamepadFallback(navigate); }
