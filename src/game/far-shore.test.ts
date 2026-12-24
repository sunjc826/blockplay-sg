import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { farShoreOffset, farShoreSettled, FAR_SHORE_OF, loadFarShore, openFarShore, storeFarShore } from './far-shore';
import { FAR_COLUMNS } from './far-shore-format';
import { getRegion, REGIONS } from './regions';
import { STRAIT_OFFSET, straitRail } from './strait-links';

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const crossing = Object.entries(FAR_SHORE_OF) as ['harbourfront' | 'sentosa', 'harbourfront' | 'sentosa'][];

const file = (id: string) => new Uint8Array(readFileSync(new URL(`./far-shores/${id}.bin`, import.meta.url)));

describe('fetching it', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('lets a district be built without it when it cannot be had, and asks again', async () => {
    const fetched = vi.fn(async () => new Response(null, { status: 503 })); vi.stubGlobal('fetch', fetched); vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(farShoreSettled('queenstown')).toBe(true); expect(farShoreSettled('sentosa')).toBe(false);
    await Promise.all([loadFarShore('sentosa'), loadFarShore('sentosa')]); expect(fetched).toHaveBeenCalledTimes(1); expect(farShoreSettled('sentosa')).toBe(true);
    const bare = getRegion('sentosa').build({ farShore: true }); expect(bare.scene.getObjectByName('far-shore')).toBeUndefined(); bare.dispose();
    fetched.mockImplementation(async () => new Response(file('harbourfront'))); await loadFarShore('sentosa'); await loadFarShore('sentosa');
    expect(fetched).toHaveBeenCalledTimes(2); expect(openFarShore('harbourfront').header.boxes.length).toBeGreaterThan(5);
  }, 60_000);
  it('is waited for by a build taken a step at a time', async () => {
    let arrive = (_: Response) => {}; vi.stubGlobal('fetch', () => new Promise<Response>(resolve => { arrive = resolve; }));
    const steps = getRegion('harbourfront').steps({ farShore: 'wait' }); let step = steps.next(), waited = 0;
    while (!step.done && waited < 5) { if (step.value === 'frame') waited++; step = steps.next(); }
    expect(waited).toBe(5);
    arrive(new Response(file('sentosa'))); await vi.waitFor(() => expect(farShoreSettled('harbourfront')).toBe(true));
    while (!step.done) step = steps.next();
    expect(step.value.scene.getObjectByName('far-shore')).toBeDefined(); step.value.dispose();
  }, 60_000);
});

describe('the shore across the water', () => {
  beforeEach(() => { for (const id of ['harbourfront', 'sentosa'] as const) storeFarShore(id, file(id)); });
  it.each(crossing)('%s draws %s and is otherwise the same district', (id, to) => {
    const region = getRegion(id), without = region.build({ farShore: false }), world = region.build({ farShore: true });
    const root = world.scene.getObjectByName('far-shore')!, { header } = openFarShore(to);
    expect(without.scene.getObjectByName('far-shore')).toBeUndefined();
    const at = farShoreOffset(id, to); expect([root.position.x, root.position.z]).toEqual([at.x, at.z]);
    expect(world.obstacles).toEqual(without.obstacles);
    expect(world.scene.userData.traversalObstacles).toEqual(without.scene.userData.traversalObstacles);
    // Everything stored for it is standing there, and nothing of it can be shot or taken for cover.
    let boxes = 0, faces = 0;
    root.traverse(node => {
      expect(node.userData).toMatchObject({ coverApart: true, coverMetricIgnore: true, noShadowCast: true });
      if (!(node instanceof THREE.Mesh) || node.geometry.getAttribute('treeRootHeight')) return;
      if (node instanceof THREE.InstancedMesh && node.geometry.type === 'BoxGeometry') boxes += node.count; else if (node.geometry.type === 'BufferGeometry' && !(node instanceof THREE.InstancedMesh)) faces += node.geometry.getAttribute('position').count / 3;
    });
    expect(boxes).toBe(sum(header.boxes)); expect(faces).toBe(sum(header.faces));
    world.scene.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(at.x, 60, at.z), new THREE.Vector3(0, -1, 0)).intersectObject(root, true)).toEqual([]);
    // It is on its own side of the border.
    const bounds = new THREE.Box3(); root.children.forEach(child => { if (child instanceof THREE.Mesh && child.geometry.type === 'BufferGeometry' && !child.geometry.getAttribute('treeRootHeight')) bounds.expandByObject(child); });
    if (id === 'sentosa') expect(bounds.max.z).toBeLessThan(-200); else expect(bounds.min.z).toBeGreaterThan(205);
    without.dispose(); world.dispose(); expect(root.parent).toBeNull();
  }, 60_000);

  it.each(crossing)('stores for %s exactly what its header says', (_, to) => {
    const { header, columns, tints } = openFarShore(to);
    expect(columns.length).toBe(sum(header.boxes) * FAR_COLUMNS.box + sum(header.corners) * FAR_COLUMNS.corner + sum(header.faces) * 3 + sum(header.planted) * FAR_COLUMNS.tree);
    expect(tints.length).toBe(3 * sum(header.surfaces.map((s, i) => (s.dyed ? header.boxes[i] : 0) + (s.tinted ? header.faces[i] : 0))));
  });

  it('keeps the beam over the water in one place whichever side draws it', () => {
    const here = straitRail('sentosa'), there = straitRail('harbourfront');
    here.forEach((p, i) => { expect(there[i].x - p.x).toBeCloseTo(STRAIT_OFFSET.x); expect(there[i].z - p.z).toBeCloseTo(STRAIT_OFFSET.z); expect(there[i].y).toBe(p.y); });
    expect(farShoreOffset('harbourfront', 'sentosa')).toEqual(STRAIT_OFFSET);
  });

  it('is only for districts there are', () => { for (const id of Object.keys(FAR_SHORE_OF)) expect(REGIONS.some(r => r.id === id)).toBe(true); });
});
