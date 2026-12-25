import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { buildQueenstownScene, QUEENSTOWN_MAP_ROADS, QUEENSTOWN_SPAWN, QUEENSTOWN_STAMPS } from './queenstown-scene';
import { QUEENSTOWN_KERBED, QUEENSTOWN_ROADS, queenstownRoadEdge } from './queenstown-roads';
import { queenstownTerrainHeight } from './queenstown-terrain';
import * as THREE from 'three';
import { canOccupy, moveInQueenstown, QUEENSTOWN_BOUNDS } from './queenstown-collision';

it('creates a distinct estate with safe spawn and reachable driving collectibles', () => {
  const world = buildQueenstownScene();
  try {
    expect(world.scene.userData.authoredMeshCount).toBeGreaterThan(2000);
    expect(world.scene.children.length).toBeLessThan(104);
    expect(world.stamps).toHaveLength(8);
    expect((QUEENSTOWN_BOUNDS.maxX-QUEENSTOWN_BOUNDS.minX)*(QUEENSTOWN_BOUNDS.maxZ-QUEENSTOWN_BOUNDS.minZ)/(368*288)).toBeGreaterThan(2);
    expect(canOccupy(QUEENSTOWN_SPAWN.x, QUEENSTOWN_SPAWN.z, 1.35, world.obstacles)).toBe(true);
    const seen = new Set<string>(); const queue = [{ x: -18, z: 82 }];
    for (let index = 0; index < queue.length; index++) {
      const p = queue[index];
      for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
        const x = p.x + dx, z = p.z + dz, key = `${x},${z}`;
        if (seen.has(key) || !canOccupy(x, z, 1.35, world.obstacles)) continue;
        const moved = moveInQueenstown(p, dx, dz, 1.35, world.obstacles);
        if (Math.abs(moved.x - x) > 0.01 || Math.abs(moved.z - z) > 0.01) continue;
        seen.add(key); queue.push({ x, z });
      }
    }
    for (const stamp of QUEENSTOWN_STAMPS) expect(queue.some(p => Math.hypot(p.x - stamp.x, p.z - stamp.z) < 3), stamp.name).toBe(true);
    world.animate(12);
    expect(world.stamps.every(stamp => Number.isFinite(stamp.position.y))).toBe(true);
  } finally { world.dispose(); }
});

it('keeps every road and the sheltered waiting areas open while furniture is solid', () => {
  const world = buildQueenstownScene();
  try {
    // The avenue has the viaduct's piers down its middle, so its two carriageways are checked; every other road by its centre line.
    for (let x = -250; x <= 250; x += 4) for (const z of [17, 28]) expect(canOccupy(x,z,1.35,world.obstacles), `avenue ${x},${z}`).toBe(true);
    for (const road of QUEENSTOWN_ROADS.slice(1)) for (const [x,z] of road.line) {
      if (Math.abs(z) > 208 || Math.abs(x) > 256) continue; // Over a border, where a car changes district.
      expect(canOccupy(x,z,1.35,world.obstacles), `${road.id} ${x},${z}`).toBe(true);
      expect(queenstownRoadEdge(x,z), road.id).toBeLessThan(0);
    }
    expect(canOccupy(-88,4.5,0.65,world.obstacles)).toBe(true);
    expect(canOccupy(-99,97,0.65,world.obstacles)).toBe(false);
    expect(world.scene.userData.detailFeatures).toContain('bus-shelters');
    // The two ring roads are gone: nothing is paved where their corners were, but for the road to Jurong Lake at one.
    for (const [x,z] of [[235,185],[60,116],[-140,-60]]) expect(queenstownRoadEdge(x,z), `old ring ${x},${z}`).toBeGreaterThan(10);
  } finally { world.dispose(); }
});

it('allows passage through open void decks but stops at estate columns', () => {
  const world = buildQueenstownScene();
  try {
    expect(canOccupy(-73, -44, 1.35, world.obstacles)).toBe(true);
    expect(canOccupy(-73, -38.2, 0.65, world.obstacles)).toBe(false);
    expect(canOccupy(QUEENSTOWN_BOUNDS.maxX, 0, 1, [])).toBe(false);
    expect(moveInQueenstown({ x: 250, z: 0 }, 30, 0, 1, []).x).toBeLessThanOrEqual(259);
  } finally { world.dispose(); }
});

it('retains Static-reference model depth and differentiated materials within the draw budget', () => {
  const world=buildQueenstownScene();
  try {
    expect(world.scene.userData.authoredMeshCount).toBeGreaterThan(14000);
    expect(world.scene.children.length).toBeLessThan(104);
    expect(world.scene.userData.qualityFeatures).toEqual(expect.arrayContaining(['rounded-viaduct-piers','projecting-station-louvers','framed-lattice-galleries','barrel-roof-seams','round-kopi-tables','four-sided-tower-facades','branched-canopies','gateway-louver-panels']));
    const geometryTypes=new Set<string>();world.scene.traverse(child=>{if(child instanceof Mesh)geometryTypes.add(child.geometry.type);});
    expect(geometryTypes.has('CylinderGeometry')).toBe(true);
    expect(geometryTypes.has('TubeGeometry')).toBe(true);
    expect(world.scene.userData.materialRoughness.glass).toBeLessThan(world.scene.userData.materialRoughness.plaster);
    expect(world.scene.userData.materialRoughness.paintedMetal).toBeLessThan(world.scene.userData.materialRoughness.plaster);
  } finally {world.dispose();}
});

it('lays every road strip just clear of the graded hillside, and maps the same lines', () => {
  const world = buildQueenstownScene();
  try {
    expect(QUEENSTOWN_MAP_ROADS).toHaveLength(QUEENSTOWN_ROADS.length);
    // Only the avenue, the estate lane and the short road to Jurong Lake are straight, or nearly.
    const bends = QUEENSTOWN_ROADS.filter(road => { const [a, b] = [road.line[0], road.line.at(-1)!]; return road.line.some(p => Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/Math.hypot(b[0]-a[0],b[1]-a[1]) > 4); });
    expect(bends.map(road => road.id)).toEqual(QUEENSTOWN_ROADS.slice(2).filter(road => road.id !== 'commonwealth-drive').map(road => road.id));
    // The roads themselves are the street ground (street-ground.ts, QUEENSTOWN_KERBED), a kerb below their
    // pavements; the graded paving stops behind the kerb, never on a carriageway.
    const paving = world.scene.children.filter(child => child.name === 'Queenstown graded paving') as THREE.Mesh[], field = QUEENSTOWN_KERBED.field();
    let checked = 0;
    for (const mesh of paving) {
      const position = mesh.geometry.getAttribute('position');
      for (let i = 0; i < position.count; i += 3) {
        // The middle of each paved triangle against the ground under it: never sunk, never floating.
        const x = (position.getX(i)+position.getX(i+1)+position.getX(i+2))/3, y = (position.getY(i)+position.getY(i+1)+position.getY(i+2))/3, z = (position.getZ(i)+position.getZ(i+1)+position.getZ(i+2))/3;
        if (queenstownRoadEdge(x,z) > 3) continue;
        expect(field.signed(x,z), `paving at ${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThan(.29);
        const clear = y - queenstownTerrainHeight(x,z); checked++;
        expect(clear, `paving at ${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThan(.005);
        expect(clear, `paving at ${x.toFixed(1)},${z.toFixed(1)}`).toBeLessThan(.25);
      }
    }
    expect(checked).toBeGreaterThan(1000);
  } finally { world.dispose(); }
});

it('stacks ground surfaces by depth offset, since ground cover presses them all onto the terrain', () => {
  const world = buildQueenstownScene();
  try {
    const layers = (world.scene.children.filter(child => child.name === 'Queenstown graded paving') as THREE.Mesh[]).map(mesh => mesh.material as THREE.MeshStandardMaterial);
    expect(layers.length).toBeGreaterThan(5);
    // Every surface has its own place in the stack, so no two can flicker through each other or the grass.
    expect(layers.every(material => material.polygonOffset && material.polygonOffsetUnits < 0)).toBe(true);
    expect(new Set(layers.map(material => material.polygonOffsetUnits)).size).toBe(layers.length);
    const units = (colour: string) => layers.find(material => material.color.getHexString() === colour)!.polygonOffsetUnits;
    // Paths under the concrete, line paint over everything. The roads are the street ground's, not a layer here.
    expect(units('d6c7b2')).toBeGreaterThan(units('b6b5a7'));
    expect(Math.min(...layers.map(material => material.polygonOffsetUnits))).toBe(units('f4f1df'));
  } finally { world.dispose(); }
});
