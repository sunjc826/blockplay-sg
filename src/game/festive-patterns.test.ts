import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARMORY_CATALOG } from './armory-catalog';
import { createProfile, previewLoadout } from './armory-state';
import { FESTIVE_PATTERNS, printedGeometry } from './festive-patterns';
import { flashPixels } from './festive-flash';
import { resolveEffectStyle } from './fps-effect-styles';

const printed = ARMORY_CATALOG.filter(i => i.pattern);
describe('printed skins and wraps', () => {
  it('are looks only: the gun shoots, weighs and handles as it does in service olive', () => {
    expect(printed.filter(i => i.category === 'skin')).toHaveLength(24); expect(printed.filter(i => i.category === 'vehicleSkin')).toHaveLength(2);
    const profile = createProfile(), looks = new Set(['id', 'requiredLevel', 'name', 'category', 'tier', 'price', 'currency', 'pattern', 'palette', 'flavorText', 'description']);
    for (const item of printed) {
      expect(FESTIVE_PATTERNS[item.pattern!], item.id).toBeDefined(); expect(Object.keys(item).filter(k => !looks.has(k)), item.id).toEqual([]);
      if (item.category !== 'skin') continue;
      const plain = previewLoadout(profile, ARMORY_CATALOG.find(i => i.id === 'skin-issued')!, 0), worn = previewLoadout(profile, item, 0);
      const { equipment: a, ...before } = plain.weapons[0], { equipment: b, ...after } = worn.weapons[0]; expect(after).toEqual(before); expect({ ...b, skin: a.skin }).toEqual(a); expect(b.skin).toBe(item.id);
    }
  });
  it('are laid on at one size whatever the part, its place and its scale', () => {
    const box = new THREE.BoxGeometry(1, 1, 1), at = new THREE.Matrix4().compose(new THREE.Vector3(.3, .1, -2), new THREE.Quaternion(), new THREE.Vector3(.05, .1, .4)), out = printedGeometry(box, at, .1), p = out.getAttribute('position'), uv = out.getAttribute('uv');
    expect(p.count).toBe(36); expect(out.groups).toEqual(box.groups);
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i).applyMatrix4(at); b.fromBufferAttribute(p, i + 1).applyMatrix4(at); expect(Math.hypot(uv.getX(i + 1) - uv.getX(i), uv.getY(i + 1) - uv.getY(i)) * .1).toBeCloseTo(a.distanceTo(b), 5); }
    // The part it was made from keeps its own mapping, for when the skin comes off.
    expect(box.index).not.toBeNull(); expect(box.getAttribute('uv').getX(0)).toBe(0);
  });
});

describe('the festive skins’ flashes', () => {
  it('each have a picture of their own, and flash as large and reach as far as the plain gun', () => {
    const shapes = new Set<string>();
    for (const item of printed.filter(i => i.category === 'skin')) for (const variant of ['sar-issued', 'sar-vanguard', 'p30-silent']) {
      const plain = resolveEffectStyle({ variant, skin: 'skin-issued' }), worn = resolveEffectStyle({ variant, skin: item.id });
      expect(worn.flare.shape, item.id).toBeDefined(); shapes.add(worn.flare.shape!); expect([worn.flare.size, worn.flare.reach]).toEqual([plain.flare.size, plain.flare.reach]);
      expect(worn.impact).toEqual(plain.impact); expect(worn.casing).toEqual(plain.casing); expect(worn.tracer.opacity).toBe(plain.tracer.opacity);
    }
    expect(shapes.size).toBe(24);
  });
  it('are clear at the edges and solid somewhere inside', () => {
    for (const shape of ['snowflake', 'peppermint', 'bow', 'star', 'coin', 'orange', 'tart', 'paper', 'ketupat', 'lapis', 'songket', 'flame', 'shell', 'mosaic', 'vanda', 'washing', 'coil', 'marigold', 'paisley', 'feather', 'grin', 'skull', 'bat', 'petal'] as const) {
      const size = 64, data = flashPixels(shape, size), alpha = (x: number, y: number) => data[(y * size + x) * 4 + 3];
      for (let i = 0; i < size; i++) for (const a of [alpha(i, 0), alpha(i, size - 1), alpha(0, i), alpha(size - 1, i)]) expect(a, shape).toBeLessThan(8);
      expect(data.filter((v, i) => i % 4 === 3 && v > 240).length, shape).toBeGreaterThan(100);
    }
  });
});
