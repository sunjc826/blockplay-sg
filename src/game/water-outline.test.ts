import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { getRegion } from './regions';
import { createWaterFocus, distanceToFaces } from './water-focus';
import { ownWaterOutline, readWaterDepth } from './water-shore';

/** Ultra draws a square of detailed waves round the player. It may only show where the water is. */
describe('the outline of a water with a mesh of its own', () => {
  it.each(['sentosa', 'marina-bay'] as const)('keeps the detailed waves off the land in %s', id => {
    const world = getRegion(id).build(), own = createWaterFocus(world.scene, new THREE.PerspectiveCamera()).bodies.filter(body => !body.material.userData.slabs);
    expect(own.length).toBeGreaterThan(1);
    let dry = 0, wet = 0, seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, spilt: string[] = [];
    for (const body of own) {
      const map = ownWaterOutline(body), b = body.bounds;
      for (let i = 0; i < 1500; i++) {
        const x = b.x + random() * (b.z - b.x), z = b.y + random() * (b.w - b.y), away = Math.min(...body.faces.map(faces => distanceToFaces(faces, x, z)));
        const drawn = !map || readWaterDepth(map, b, x, z) > .02;
        if (away > .05) { dry++; if (drawn) spilt.push(`${body.meshes[0].name} ${x.toFixed(1)},${z.toFixed(1)}`); } else if (drawn) wet++;
      }
      map?.dispose();
    }
    world.dispose();
    expect(spilt).toEqual([]);
    expect(dry).toBeGreaterThan(300); expect(wet).toBeGreaterThan(300);
  }, 120_000);

  it('leaves the beach road at Beach View dry, and the sea as deep as its sand', () => {
    const world = getRegion('sentosa').build(), sea = createWaterFocus(world.scene, new THREE.PerspectiveCamera()).bodies.find(body => body.meshes[0].name === 'sentosa-beach-water')!;
    const map = ownWaterOutline(sea)!, depth = (x: number, z: number) => readWaterDepth(map, sea.bounds, x, z);
    expect([depth(84, 112), depth(24, 102), depth(166, 92)]).toEqual([0, 0, 0]);
    const authored = sea.material.uniforms, shallow = readWaterDepth(authored.uWaterDepthMap.value, authored.uWaterDepthBounds.value, 126, 190);
    expect(shallow).toBeGreaterThan(.3); expect(depth(126, 190)).toBeLessThanOrEqual(shallow + .35);
    map.dispose(); world.dispose();
  }, 120_000);
});
