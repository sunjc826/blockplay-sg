import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { cutByHalves } from './district-passages';
import { clearOfPassages, passageOf, passagesOf, passageStations, reverseGateway } from './passages';
import { centreDashes, halfWidth as halfAt } from './kerbed-streets';
import { getRegion } from './regions';
import { WORLD_GATEWAYS } from './world-zones';
import { PASSAGE_VIEWS } from './passage-views';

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
    expect(there.gateway.border).toMatchObject({ axis, direction: -direction, halfWidth });
    // One road: as wide at the border, whatever its width further in.
    const wide = (p: typeof here) => halfAt(p.street, p.gateway.position.x, p.gateway.position.z);
    expect(wide(here)).toBe(wide(there)); expect(here.street.outs).toContainEqual({ axis, direction, x: gateway.position.x, z: gateway.position.z, width: 2 * wide(here) });
    // Straight over the border, through the middle of it, for the few metres both districts draw.
    for (const passage of [here, there]) for (const s of passageStations(passage, -4, 4, 1, 1)) expect(Math.abs(s[across] - passage.gateway.position[across]), passage.gateway.id).toBeLessThan(.12);
    // Its broken white line carries on in step.
    const dashes = (p: typeof here) => centreDashes(p.street).map(d => ({ out: (d[axis] - p.gateway.position[axis]) * direction, aside: Math.abs(d[across] - p.gateway.position[across]) })).filter(d => Math.abs(d.out) < 6 && d.aside < 6).map(d => d.out).sort((a, b) => a - b);
    expect(dashes(here)).toHaveLength(2); dashes(here).forEach((d, i) => expect(d).toBeCloseTo(dashes(there)[i], 1));
    // The road has turned away within some forty metres, or meets a street across its end by then, so the next district is not seen down it.
    const [seam] = passageStations(here, 0, 1, 1, 1), end = passageStations(here, 0, 42, 4, 1).at(-1)!;
    const left = here.line.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - here.line[i][0], z - here.line[i][1]), 0) - here.border;
    if (left > 40) expect(Math.abs(end[across] - seam[across])).toBeGreaterThan(4);
  });
  it('keeps its banks off the road, stops a body at them and draws the far side without colliders', () => {
    const world = getRegion('toa-payoh').build();
    try {
      const [passage] = passagesOf('toa-payoh'), { canOccupy } = getRegion('toa-payoh');
      for (const s of passageStations(passage, 0, 40, 4, 1)) expect(canOccupy(s.x, s.z, 1.2, world.obstacles)).toBe(true);
      const [bank] = passageStations(passage, 12, 13, 1, -1), off = bank.edge + 3;
      expect(canOccupy(bank.x + bank.nx * off, bank.z + bank.nz * off, .4, world.obstacles)).toBe(false);
      expect(clearOfPassages('toa-payoh', bank.x + bank.nx * off, bank.z + bank.nz * off)).toBe(false);
      const beyond = world.scene.getObjectByName('beyond-bukit-timah')!; expect(beyond).toBeTruthy();
      beyond.traverse(node => expect(node.userData).toMatchObject({ fpsEffect: true, coverApart: true }));
      const { minX } = getRegion('toa-payoh').bounds; world.scene.updateMatrixWorld(true);
      expect(new THREE.Box3().setFromObject(beyond.getObjectByName('Passage banks beyond')!).max.x).toBeLessThan(minX + 2);
    } finally { world.dispose(); }
  });
  it('keeps the buildings seen beyond one road off the next road out of the same district', () => {
    for (const gateway of borders) {
      const back = reverseGateway(gateway), view = PASSAGE_VIEWS[back.id]; expect(view, back.id).toBeTruthy();
      const dx = gateway.position.x - back.position.x, dz = gateway.position.z - back.position.z;
      for (const other of passagesOf(gateway.from)) if (other.gateway !== gateway) for (const [x, z, w, d, , turn] of view.blocks) {
        const there = passageOf(reverseGateway(other.gateway))!, ox = other.gateway.position.x - there.gateway.position.x, oz = other.gateway.position.z - there.gateway.position.z, a = turn * Math.PI / 180;
        for (const s of passageStations(there, 0, 40, 4, 1)) {
          const px = s.x + ox - (x + dx), pz = s.z + oz - (z + dz), u = px * Math.cos(a) + pz * Math.sin(a), v = -px * Math.sin(a) + pz * Math.cos(a);
          expect(Math.abs(u) < w / 2 && Math.abs(v) < d / 2, `${back.id}: a block at ${x},${z} on the road of ${other.gateway.id}`).toBe(false);
        }
      }
    }
  });
});
