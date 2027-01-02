import { expect, it } from 'vitest';
import * as THREE from 'three';
import { createRangeDummyBar, DUMMY_BAR_COLORS } from './range-dummy-bar';

/** How much of the bar is painted each colour, in metres across. */
function painted(mesh: THREE.Mesh) {
  const { position, color } = mesh.geometry.attributes, widths = { health: 0, armor: 0, spent: 0 };
  for (let v = 0; v < position.count; v += 4) {
    const hex = `#${new THREE.Color().fromBufferAttribute(color as THREE.BufferAttribute, v).getHexString()}`;
    const part = (Object.keys(widths) as (keyof typeof widths)[]).find(key => DUMMY_BAR_COLORS[key] === hex)!;
    widths[part] += position.getX(v + 1) - position.getX(v);
  }
  return widths;
}

it('shows the health and the armour left, each on its own line', () => {
  const bar = createRangeDummyBar(new THREE.MeshBasicMaterial(), true), full = painted(bar.mesh);
  expect(full.armor).toBeCloseTo(full.health); expect(full.spent).toBeCloseTo(0);
  // Armour takes hits that health does not feel, and the other way round.
  bar.update(1, .25);
  let now = painted(bar.mesh); expect(now.health).toBeCloseTo(full.health); expect(now.armor).toBeCloseTo(full.armor * .25); expect(now.spent).toBeCloseTo(full.armor * .75);
  bar.update(.5, .25);
  now = painted(bar.mesh); expect(now.health).toBeCloseTo(full.health * .5); expect(now.armor).toBeCloseTo(full.armor * .25);
  // Broken armour leaves its dark track; a dummy stood up again is whole.
  bar.update(.5, 0);
  now = painted(bar.mesh); expect(now.armor).toBeCloseTo(0); expect(now.spent).toBeCloseTo(full.armor);
  bar.update(1, 1); expect(painted(bar.mesh)).toEqual(full);
});

it('has no armour line on a dummy without armour', () => {
  const bar = createRangeDummyBar(new THREE.MeshBasicMaterial(), false); bar.update(.5, 0);
  const now = painted(bar.mesh); expect(now.health).toBeCloseTo(.27); expect([now.armor, now.spent]).toEqual([0, 0]);
});
