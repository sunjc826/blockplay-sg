import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { cutByHalves } from './district-passages';
import { clearOfPassages, passageOf, passagesOf, passageStations, reverseGateway } from './passages';
import { onLine } from './kerbed-streets';
import { getRegion } from './regions';
import { WORLD_GATEWAYS } from './world-zones';

const borders = WORLD_GATEWAYS.filter(g => passageOf(g));
describe('roads into the next district', () => {
  it('cuts a mesh along a line and loses nothing', () => {
    const area = (g: THREE.BufferGeometry) => { const p = g.attributes.position; let sum = 0; for (let i = 0; i < p.count; i += 3) sum += Math.abs((p.getX(i + 1) - p.getX(i)) * (p.getZ(i + 2) - p.getZ(i)) - (p.getZ(i + 1) - p.getZ(i)) * (p.getX(i + 2) - p.getX(i))) / 2; return sum; };
    const sheet = new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), corner = [{ nx: 1, nz: 0, at: 4 }, { nx: 0, nz: 1, at: -3 }, { nx: 0, nz: -1, at: -5 }];
    const inside = cutByHalves(sheet, corner, true), outside = cutByHalves(sheet, corner, false);
    expect(area(inside)).toBeCloseTo(6 * 8); expect(area(outside)).toBeCloseTo(400 - 48);
    for (let i = 0; i < inside.attributes.position.count; i++) expect(inside.attributes.position.getX(i)).toBeGreaterThanOrEqual(4 - 1e-6);
    expect(inside.attributes.uv.itemSize).toBe(2);
  });
  for (const gateway of borders) it(`${gateway.id}: the two roads meet`, () => {
    const here = passageOf(gateway)!, there = passageOf(reverseGateway(gateway))!, { axis, direction, halfWidth } = gateway.border!, across = axis === 'x' ? 'z' : 'x';
    expect(there, 'the way back has a road too').toBeTruthy();
    expect(there.gateway.border).toEqual({ axis, direction: -direction, halfWidth });
    // One road: as wide, and finished alike.
    for (const key of ['width', 'verge', 'vergeWidth', 'footway', 'footwayWidth', 'kerb'] as const) expect(here.street[key], key).toEqual(there.street[key]);
    // Straight over the border, through the middle of it, for the few metres both districts draw.
    for (const passage of [here, there]) for (const s of passageStations(passage, -4, 4, 1, 1)) expect(Math.abs(s[across] - passage.gateway.position[across]), passage.gateway.id).toBeLessThan(.12);
    // Its broken white line carries on in step.
    const at = onLine(here.street.line, gateway.position.x, gateway.position.z).at, back = onLine(there.street.line, there.gateway.position.x, there.gateway.position.z).at;
    const outward = (p: typeof here, along: number) => { const line = p.street.line, i = axis === 'x' ? 0 : 1, runsOut = (line[line.length - 1][i] - line[0][i]) * p.gateway.border!.direction > 0; return ((runsOut ? 4 - along : along - 4) % 9 + 9) % 9; };
    const gap = Math.abs(outward(here, at) - (9 - outward(there, back)) % 9);
    expect(Math.min(gap, 9 - gap)).toBeLessThan(.3);
    // The road has turned away before its banks end, so the next district is not seen down it.
    const [seam] = passageStations(here, 0, 1, 1, 1), end = passageStations(here, 0, Math.max(...here.end.banks.map(b => b.to)), 4, 1).at(-1)!;
    expect(Math.abs(end[across] - seam[across])).toBeGreaterThan(4);
  });
  it('keeps its banks off the road, stops a body at them and draws the far side without colliders', () => {
    const world = getRegion('toa-payoh').build();
    try {
      const [passage] = passagesOf('toa-payoh'), { canOccupy } = getRegion('toa-payoh');
      for (const s of passageStations(passage, 0, 40, 4, 1)) expect(canOccupy(s.x, s.z, 1.2, world.obstacles)).toBe(true);
      const [bank] = passageStations(passage, 12, 13, 1, -1), off = passage.edge + 3;
      expect(canOccupy(bank.x + bank.nx * off, bank.z + bank.nz * off, .4, world.obstacles)).toBe(false);
      expect(clearOfPassages('toa-payoh', bank.x + bank.nx * off, bank.z + bank.nz * off)).toBe(false);
      const beyond = world.scene.getObjectByName('beyond-bukit-timah')!; expect(beyond).toBeTruthy();
      beyond.traverse(node => expect(node.userData).toMatchObject({ fpsEffect: true, coverApart: true }));
      const { minX } = getRegion('toa-payoh').bounds; world.scene.updateMatrixWorld(true);
      expect(new THREE.Box3().setFromObject(beyond.getObjectByName('Passage banks beyond')!).max.x).toBeLessThan(minX + 2);
    } finally { world.dispose(); }
  });
});
