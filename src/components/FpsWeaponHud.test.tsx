import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { initialFpsHud } from '../game/fps-engine';
import { FPS_WEAPONS } from '../game/fps-rules';
import FpsWeaponHud from './FpsWeaponHud';

const weapon = FPS_WEAPONS.find(weapon => weapon.id === 'ff-intervention')!;
const render = (value: number | null, extra = {}, touch = false) => renderToStaticMarkup(<FpsWeaponHud hud={{ ...initialFpsHud, phase: 'playing', scopeZoom: value === null ? null : { value, min: 3, max: 12 }, ...extra }} weapon={weapon} canFight onScopeZoom={() => {}} touch={touch} />);
const button = (html: string, name: string) => html.match(new RegExp(`<button[^>]*aria-label="${name} scope magnification"[^>]*>`))?.[0] ?? '';
it('shows selected magnification and hides variable controls on fixed scopes', () => {
  expect(render(9)).toContain('data-scope-zoom="9"');
  expect(render(9)).toContain('9×');
  expect(render(null)).not.toContain('aria-label="Scope magnification"');
  // A thumb zooms from the rocker on its pad instead.
  expect(render(6, {}, true)).not.toContain('aria-label="Scope magnification"');
});
it('disables only the unavailable direction at each end and both while reloading', () => {
  expect(button(render(3), 'Decrease')).toContain('disabled');
  expect(button(render(3), 'Increase')).not.toContain('disabled');
  expect(button(render(12), 'Increase')).toContain('disabled');
  expect(button(render(12), 'Decrease')).not.toContain('disabled');
  for (const name of ['Increase', 'Decrease']) expect(button(render(6, { reloading: .5 }), name)).toContain('disabled');
});
it('names the sight in use on a gun that has two', () => {
  const sight = (extra: object) => render(null, extra).match(/data-accessories[^>]*>(.*?)<\/p>/)?.[1].replace(/<[^>]*>/g, '') ?? '';
  expect(sight({ secondSight: 'irons', canted: false })).toBe('X SCOPE'); expect(sight({ secondSight: 'irons', canted: true })).toBe('X IRON SIGHTS');
  expect(sight({ secondSight: 'dot', canted: true })).toBe('X OFFSET DOT'); expect(sight({ secondSight: null })).toBe('');
});
it('gives a thumb all three looks at the gun, and lights the one under way', () => {
  const at = (id: string, extra: object = {}, touch = true) => renderToStaticMarkup(<FpsWeaponHud hud={{ ...initialFpsHud, phase: 'playing', weapon: FPS_WEAPONS.findIndex(w => w.id === id), ...extra }} weapon={weapon} canFight onInspect={() => {}} touch={touch} />).match(/<button[^>]*data-inspect-look[^>]*>/g) ?? [];
  const looks = (buttons: string[], having = '') => buttons.filter(b => b.includes(having)).map(b => b.match(/data-inspect-look="(\w+)"/)![1]);
  for (const { id } of FPS_WEAPONS) expect(looks(at(id)), id).toEqual(id === 'cc-qts11-launcher' ? ['over', 'chamber'] : ['over', 'magazine', 'chamber']);
  expect(at('sar21-inspired', {}, false)).toEqual([]);
  expect(looks(at('sar21-inspired', { inspecting: true, inspectLook: 'magazine' }), 'aria-pressed="true"')).toEqual(['magazine']);
  expect(looks(at('sar21-inspired', { inspecting: false, inspectLook: 'magazine' }), 'aria-pressed="true"')).toEqual([]);
  expect(looks(at('sar21-inspired', { magazineOut: true }), 'disabled=""')).toEqual(['magazine']); expect(looks(at('sar21-inspired', { reloading: .5 }), 'disabled=""')).toHaveLength(3);
});
