import { expect, it } from 'vitest';
import * as THREE from 'three';
import { buildJurongLakeScene } from './jurong-lake-scene';
import { JURONG_KOI_POND, JURONG_KOI_POND_OUTLINE } from './jurong-lake-layout';
import { insideOutline } from './bukit-timah-layout';
import { bankDistance, laidDepth } from './water-scenery';

it('keeps every koi in the pond, under the surface and off the bed, and still while nobody looks', () => {
  const world = buildJurongLakeScene(), koi = world.scene.getObjectByName('koi') as THREE.Mesh, at = koi.geometry.getAttribute('position');
  const camera = new THREE.PerspectiveCamera(); camera.position.set(JURONG_KOI_POND.x, 2, JURONG_KOI_POND.z - 9); camera.updateMatrixWorld();
  const surface: number = koi.userData.waterBed, still = Array.from(at.array);
  world.animate(5); expect(Array.from(at.array)).toEqual(still);
  let moved = 0;
  for (let time = 0; time < 240; time += 7.3) {
    koi.onBeforeRender(undefined as never, world.scene, camera, undefined as never, undefined as never, undefined as never); world.animate(time);
    for (let i = 0; i < at.count; i += 3) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]; moved = Math.max(moved, Math.abs(x - still[i * 3]));
      if (!insideOutline(JURONG_KOI_POND_OUTLINE, x, z) || y > surface || y < surface - laidDepth(bankDistance(JURONG_KOI_POND_OUTLINE, x, z), x, z, .3)) throw new Error(`A koi at ${x.toFixed(2)}, ${(y - surface).toFixed(3)}, ${z.toFixed(2)} at ${time} s`);
    }
  }
  expect(moved).toBeGreaterThan(1);
  world.dispose();
}, 60_000);
