import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hitSurface } from './fps-surfaces';
import { createLifeSize, LIFE_SIZE } from './life-size';

const build = (furnish: (life: ReturnType<typeof createLifeSize>) => void) => {
  const scene = new THREE.Scene(), life = createLifeSize({ scene, geo: g => g }); furnish(life); const undo = life.finish();
  return { scene, undo, box: new THREE.Box3().setFromObject(scene) };
};
const player = { height: 1.83, reach: 1.1 };

describe('life-size furniture', () => {
  it('stays inside the ground a district gave it, whichever way it is turned', () => {
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const { box, undo } = build(life => life.foodStalls(40, -30, 15, 4.4, yaw)), across = Math.abs(Math.sin(yaw)) > .5;
      const [w, d] = across ? [4.4, 15] : [15, 4.4];
      expect(box.min.x).toBeGreaterThan(40 - w / 2 - .2); expect(box.max.x).toBeLessThan(40 + w / 2 + .2);
      expect(box.min.z).toBeGreaterThan(-30 - d / 2 - .2); expect(box.max.z).toBeLessThan(-30 + d / 2 + .2);
      expect(box.min.y).toBeCloseTo(0, 2); expect(box.max.y).toBeLessThan(3.2); undo();
    }
  });
  it('is made to a person\'s measure', () => {
    expect(LIFE_SIZE.stall.counter).toBeLessThan(player.reach); expect(LIFE_SIZE.produce.counter).toBeLessThan(player.reach);
    expect(LIFE_SIZE.stall.window).toBeGreaterThan(player.height); expect(LIFE_SIZE.awning.front).toBeGreaterThan(player.height);
    const bench = build(life => life.bench(0, 0)); expect(bench.box.max.y).toBeLessThan(.55); bench.undo();
  });
  it('says what a table fills, and the table fills it', () => {
    for (const yaw of [0, Math.PI / 2]) {
      const scene = new THREE.Scene(), life = createLifeSize({ scene, geo: g => g }), solids = life.table(10, 20, yaw); const undo = life.finish(), box = new THREE.Box3().setFromObject(scene);
      const wide = Math.max(...solids.map(s => s.x + s.w / 2)) - Math.min(...solids.map(s => s.x - s.w / 2)), deep = Math.max(...solids.map(s => s.z + s.d / 2)) - Math.min(...solids.map(s => s.z - s.d / 2));
      expect(wide).toBeCloseTo(box.max.x - box.min.x, 1); expect(deep).toBeCloseTo(box.max.z - box.min.z, 1); undo();
    }
  });
  it('is the same on every machine, one mesh in each square whatever it is made of, and stops a round', () => {
    const furnish = (life: ReturnType<typeof createLifeSize>) => { life.produceStalls(0, 0, 7.6, 2.2); life.shelves(5, 0, 2.2, Math.PI / 2); life.crates(9, 0, 1.2, 1.2, 1.2); life.awningStall(14, 0, 3, 2, 0, 1, '#b3261e'); life.stoneTable(20, 0); life.trayReturn(24, 0, 3); };
    const a = build(furnish), b = build(furnish), positions = (scene: THREE.Scene) => scene.children.map(m => Array.from((m as THREE.Mesh).geometry.attributes.position.array));
    expect(positions(a.scene)).toEqual(positions(b.scene)); expect(a.scene.children).toHaveLength(1);
    a.scene.updateMatrixWorld(true);
    const hit = new THREE.Raycaster(new THREE.Vector3(0, .5, 8), new THREE.Vector3(0, 0, -1)).intersectObjects(a.scene.children)[0];
    expect(hitSurface(hit)).toBe('concrete'); expect(hit.point.z).toBeCloseTo(1.06, 1); a.undo(); b.undo();
  });
  it('sounds of what each part is made of, though they are one mesh', () => {
    const { scene, undo } = build(life => { life.planter(0, 0, 4, 1.4); life.crates(10, 0, 1.2, 1.2, 1.2); life.bikes(20, 0); }); scene.updateMatrixWorld(true);
    const struck = (x: number, y: number) => hitSurface(new THREE.Raycaster(new THREE.Vector3(x, y, 8), new THREE.Vector3(0, 0, -1)).intersectObjects(scene.children)[0]);
    expect(struck(0, .3)).toBe('concrete'); expect(struck(0, .8)).toBe('foliage'); expect(struck(10, .35)).toBe('wood'); expect(struck(20.45, .78)).toBe('metal'); undo();
  });
  it('keeps every new piece on its own ground', () => {
    for (const [furnish, w, d, h] of [[life => life.planter(0, 0, 6, 1.4), 6.1, 1.5, 1.15], [life => life.bikes(0, 0), 4.6, 1.8, 1.1], [life => life.backedBench(0, 0, 1.2, 5), 1.25, 5.05, 1], [life => life.cafeTable(0, 0, '#a8563a'), 2.7, 2.7, 2.6], [life => life.fittings(0, 0, 3.4, 3, 2.7), 3.9, 3.6, 2.7]] as [(life: ReturnType<typeof createLifeSize>) => void, number, number, number][]) {
      const { box, undo } = build(furnish), size = box.getSize(new THREE.Vector3());
      expect(size.x).toBeLessThanOrEqual(w); expect(size.z).toBeLessThanOrEqual(d); expect(box.max.y).toBeLessThanOrEqual(h); expect(box.min.y).toBeGreaterThan(-.02); undo();
    }
  });
  it('adds nothing to a district that asks for nothing', () => { const { scene, undo } = build(() => {}); expect(scene.children).toHaveLength(0); undo(); });
});
