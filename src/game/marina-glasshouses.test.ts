import { expect, it } from 'vitest';
import * as THREE from 'three';
import { MARINA_GLASSHOUSES, buildMarinaGlasshouse, glasshouseFootprint, glasshouseObstacles } from './marina-glasshouses';
import { buildMarinaScene } from './marina-scene';

it('builds each conservatory as see-through glass over a modelled inside, in three draws', () => {
  for (const house of MARINA_GLASSHOUSES) {
    const { group, bars } = buildMarinaGlasshouse(house); group.updateMatrixWorld(true);
    expect(group.children).toHaveLength(3); expect(bars).toBe(540);
    const glass = group.children.find(c => /glass$/.test(c.name)) as THREE.Mesh, material = glass.material as THREE.MeshStandardMaterial;
    expect(material.transparent).toBe(true); expect(material.opacity).toBeLessThan(.5); expect(material.depthWrite).toBe(false);
    // The tallest solid thing is an arch, standing just outside the glass; the garden is in the same mesh, under it.
    const shell = new THREE.Box3().setFromObject(glass), inside = group.children[0] as THREE.Mesh, at = inside.geometry.getAttribute('position');
    expect(shell.max.y).toBeCloseTo(house.height);
    let tallestInside = 0; for (let i = 0; i < at.count; i++) if (Math.hypot(at.getX(i) / house.rx, at.getZ(i) / house.rz) < .5) tallestInside = Math.max(tallestInside, at.getY(i));
    expect(tallestInside).toBeGreaterThan(4); expect(tallestInside).toBeLessThan(house.height * 1.06);
    group.traverse(node => { const mesh = node as THREE.Mesh; mesh.geometry?.dispose(); (mesh.material as THREE.Material | undefined)?.dispose(); });
  }
  const [flower, cloud] = MARINA_GLASSHOUSES;
  expect(cloud.height).toBeGreaterThan(flower.height * 1.5); expect(flower.rz).toBeGreaterThan(cloud.rz * 1.4);
});
it('stops a walker at the oval, not at the box round it', () => {
  const world = buildMarinaScene();
  try {
    for (const house of MARINA_GLASSHOUSES) {
      const [shell, lobby] = glasshouseObstacles(house);
      expect(world.obstacles).toContainEqual(shell); expect(world.obstacles).toContainEqual(lobby);
      expect(shell.footprint).toEqual(glasshouseFootprint(house)); expect(shell.maxY).toBe(house.height);
      // The corner of the box is open ground; the middle of the shell is not.
      const blocked = (x: number, z: number) => world.obstacles.some(o => o.maxY !== undefined && o.maxY > 2 && x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ && (!o.footprint || o.footprint.every((a, i) => { const b = o.footprint![(i + 1) % o.footprint!.length]; return (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) >= 0; })));
      expect(blocked(house.x, house.z)).toBe(true); expect(blocked(house.x + house.rx - .8, house.z - house.rz + .8)).toBe(false);
    }
  } finally { world.dispose(); }
});
