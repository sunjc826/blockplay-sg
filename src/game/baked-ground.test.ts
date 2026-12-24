import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bakedGroundSettled, groundAssetsAt, loadBakedGround } from './baked-ground';
import { takeAllSteps } from './district-standby';
import { openGround, packGround, unpackPieceSteps, type Ground } from './ground-pack';
import type { RegionId } from './region-ids';
import { getRegion } from './regions';
import { takeCutGround } from './street-ground';

const cut = (id: RegionId) => { takeCutGround(); const world = getRegion(id).build(); return { world, ground: takeCutGround() }; };
const file = (ground: Ground) => new Uint8Array(gzipSync(packGround(ground)));
/** Every mesh's own numbers, in the order the scene holds them. */
const shapes = (scene: THREE.Scene) => { const out: { name: string; attributes: [string, ArrayLike<number>][] }[] = []; scene.traverse(o => { if (o instanceof THREE.Mesh) out.push({ name: o.name, attributes: Object.entries(o.geometry.attributes as Record<string, THREE.BufferAttribute>).map(([k, a]) => [k, a.array]) }); }); return out; };

describe('a stored ground', () => {
  it('comes back to a quarter of a millimetre, corner for corner', () => {
    const position = Float32Array.from([0, .006, 0, 2, .006, 0, 2, .006, -2, 0, .006, 0, 2, .006, -2, -271.33, 14.2, 3.0001]), normal = Float32Array.from({ length: 18 }, (_, i) => i % 3 === 1 ? 1 : 0);
    const { pieces, places } = openGround(packGround({ pieces: new Map([['a:land', [['position', position, 3], ['normal', normal, 3]]]]), places: new Map([['a', { trees: [{ x: 1 / 3, z: 2, species: 1 }], bollards: [] }]]) }));
    expect(places).toEqual([['a', { trees: [{ x: 1 / 3, z: 2, species: 1 }], bollards: [] }]]); expect(pieces[0]).toMatchObject({ id: 'a:land', corners: 6, own: 4 });
    const [[, at, size], [, up]] = takeAllSteps(unpackPieceSteps(pieces[0])); expect(size).toBe(3); expect([...up]).toEqual([...normal]);
    at.forEach((n, i) => expect(Math.abs(n - position[i])).toBeLessThan(.00013));
  });
  it('is refused when it is cut short or of another format', () => {
    const packed = packGround({ pieces: new Map([['a:land', [['position', new Float32Array(9), 3]]]]), places: new Map() });
    expect(() => openGround(packed.slice(0, -1))).toThrow('bytes long');
    expect(() => openGround(new TextEncoder().encode('\u001d\0\0\0{"format":0,"places":[],"pieces":[]}'))).toThrow();
  });
});

describe('a district built with its baked ground', () => {
  beforeEach(() => { takeCutGround(); });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); groundAssetsAt({}, false); takeCutGround(); });
  // A flat one, one on hills, and one cut by passages of its own.
  it.each(['queenstown', 'sentosa', 'bukit-timah'] as const)('%s stands as its code builds it', async id => {
    const { world: made, ground } = cut(id), warned = vi.spyOn(console, 'warn');
    expect(ground.pieces.size).toBeGreaterThan(4);
    groundAssetsAt({ [id]: `/ground-${id}.bin` }); vi.stubGlobal('fetch', vi.fn(async () => new Response(file(ground))));
    expect(bakedGroundSettled(id)).toBe(false); await loadBakedGround(id); expect(bakedGroundSettled(id)).toBe(true);
    const loaded = getRegion(id).build();
    // Nothing was cut for it.
    expect(takeCutGround().pieces.size).toBe(0); expect(warned).not.toHaveBeenCalled();
    expect(loaded.obstacles).toEqual(made.obstacles); expect(loaded.scene.userData.traversalObstacles).toEqual(made.scene.userData.traversalObstacles);
    const a = shapes(loaded.scene), b = shapes(made.scene); expect(a.map(s => s.name)).toEqual(b.map(s => s.name));
    let off = 0, longest = ''; a.forEach((shape, i) => shape.attributes.forEach(([k, numbers], j) => {
      const other = b[i].attributes[j][1]; if (numbers.length !== other.length) throw new Error(`${shape.name || i} ${k}: ${numbers.length} numbers, not ${other.length}`);
      for (let n = 0; n < numbers.length; n++) { const d = Math.abs(numbers[n] - other[n]); if (d > off) { off = d; longest = `${shape.name || i} ${k}`; } }
    }));
    expect(off, longest).toBeLessThan(.002);
    loaded.dispose(); made.dispose();
  }, 120_000);

  it('is built from its code when the file cannot be had, and the console says so once', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {}); groundAssetsAt({ chinatown: '/ground-chinatown.bin' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })));
    await loadBakedGround('chinatown'); expect(bakedGroundSettled('chinatown')).toBe(true); await loadBakedGround('chinatown');
    expect(warned).toHaveBeenCalledTimes(1); expect(warned.mock.calls[0][0]).toContain('[baked map] chinatown'); expect(String(warned.mock.calls[0][1])).toContain('503');
    getRegion('chinatown').build().dispose();
  }, 60_000);

  it('says so too where the deployed game has no file for it, or builds it without asking, and never in development', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    groundAssetsAt({}); expect(bakedGroundSettled('orchard')).toBe(true); getRegion('orchard').build().dispose(); await loadBakedGround('yishun'); expect(warned).not.toHaveBeenCalled();
    groundAssetsAt({}, true); getRegion('orchard').build().dispose(); expect(warned.mock.calls[0][0]).toContain('before the baked file was asked for');
    expect(bakedGroundSettled('geylang')).toBe(false); await loadBakedGround('geylang'); expect(warned.mock.calls[1][0]).toContain('no baked file'); expect(warned).toHaveBeenCalledTimes(2);
  }, 60_000);
});
