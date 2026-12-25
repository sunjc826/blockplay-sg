import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bakedMapSettled, bakedMapsAt, loadBakedMap } from './baked-map';
import { takeAllSteps } from './district-standby';
import { openMap, packMap, unpackPieceSteps, EXPOSURE_LAYERS } from './map-pack';
import { createNightExposure, EXPOSURE_HEIGHTS, type ExposureExtension } from './night-exposure';
import { beforePacking, packDistrict } from '../../scripts/lib/pack-district';
import type { RegionId } from './region-ids';
import { getRegion, type RegionWorld } from './regions';
import { takeCutGround } from './street-ground';

const cut = (id: RegionId) => { beforePacking(id); const world = getRegion(id).build(); return { world, packed: packDistrict(id, world) }; };
const lit = (id: RegionId, world: RegionWorld) => { world.stamps.forEach(stamp => { stamp.visible = false; }); return createNightExposure(world.scene, {} as ExposureExtension, getRegion(id).bounds.groundHeight); };
/** Every mesh's own numbers, in the order the scene holds them. */
const shapes = (scene: THREE.Scene) => { const out: { name: string; attributes: [string, ArrayLike<number>][] }[] = []; scene.traverse(o => { if (o instanceof THREE.Mesh) out.push({ name: o.name, attributes: Object.entries(o.geometry.attributes as Record<string, THREE.BufferAttribute>).map(([k, a]) => [k, a.array]) }); }); return out; };

describe('a stored ground', () => {
  it('knows how many heights the shade is taken at', () => { expect(EXPOSURE_LAYERS).toBe(EXPOSURE_HEIGHTS.length); });
  it('comes back to a quarter of a millimetre, corner for corner', () => {
    const position = Float32Array.from([0, .006, 0, 2, .006, 0, 2, .006, -2, 0, .006, 0, 2, .006, -2, -271.33, 14.2, 3.0001]), normal = Float32Array.from({ length: 18 }, (_, i) => i % 3 === 1 ? 1 : 0);
    const { pieces, places } = openMap(packMap({ pieces: new Map([['a:land', [['position', position, 3], ['normal', normal, 3]]]]), places: new Map([['a', { trees: [{ x: 1 / 3, z: 2, species: 1 }], bollards: [] }]]) }));
    expect(places).toEqual([['a', { trees: [{ x: 1 / 3, z: 2, species: 1 }], bollards: [] }]]); expect(pieces[0]).toMatchObject({ id: 'a:land', corners: 6, own: 4 });
    const [[, at, size], [, up]] = takeAllSteps(unpackPieceSteps(pieces[0])); expect(size).toBe(3); expect([...up]).toEqual([...normal]);
    at.forEach((n, i) => expect(Math.abs(n - position[i])).toBeLessThan(.00013));
  });
  it('is refused when it is cut short or of another format', () => {
    const packed = packMap({ pieces: new Map([['a:land', [['position', new Float32Array(9), 3]]]]), places: new Map() });
    expect(() => openMap(packed.slice(0, -1))).toThrow('bytes long');
    expect(() => openMap(new TextEncoder().encode('\u001d\0\0\0{"format":0,"places":[],"pieces":[]}'))).toThrow();
  });
});

describe('a district built with its baked map', () => {
  beforeEach(() => { takeCutGround(); });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); bakedMapsAt({}, false); takeCutGround(); });
  // A flat one, one on hills, and one cut by passages of its own.
  it.each(['queenstown', 'sentosa', 'bukit-timah'] as const)('%s stands as its code builds it', async id => {
    const { world: made, packed } = cut(id), shade = lit(id, made), warned = vi.spyOn(console, 'warn');
    shade.finishDay(); expect(openMap(packed).pieces.length).toBeGreaterThan(4); expect(openMap(packed).answers.cuts!.parts.length).toBeGreaterThan(4);
    bakedMapsAt({ [id]: `/ground-${id}.bin` }); vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array(gzipSync(packed)))));
    expect(bakedMapSettled(id)).toBe(false); await loadBakedMap(id); expect(bakedMapSettled(id)).toBe(true);
    const loaded = getRegion(id).build(), stored = lit(id, loaded);
    // Nothing was worked out for it.
    expect(takeCutGround().pieces.size).toBe(0); expect(stored.dayReady).toBe(true); expect(Buffer.from(stored.field.data.buffer).equals(Buffer.from(shade.field.data.buffer))).toBe(true); expect(warned).not.toHaveBeenCalled();
    expect(loaded.obstacles).toEqual(made.obstacles); expect(loaded.scene.userData.traversalObstacles).toEqual(made.scene.userData.traversalObstacles);
    const a = shapes(loaded.scene), b = shapes(made.scene); expect(a.map(s => s.name)).toEqual(b.map(s => s.name));
    let off = 0, longest = ''; a.forEach((shape, i) => shape.attributes.forEach(([k, numbers], j) => {
      const other = b[i].attributes[j][1]; if (numbers.length !== other.length) throw new Error(`${shape.name || i} ${k}: ${numbers.length} numbers, not ${other.length}`);
      for (let n = 0; n < numbers.length; n++) { const d = Math.abs(numbers[n] - other[n]); if (d > off) { off = d; longest = `${shape.name || i} ${k}`; } }
    }));
    // The store's quarter of a millimetre grows where a passage then cuts along the border an edge that meets it at a
    // slant: 4 mm, at one point of Bukit Timah's lawn on the border itself.
    expect(off, longest).toBeLessThan(.005);
    // Walls put up since are another scene: its shade is its own, and the console says why.
    warned.mockImplementation(() => {}); const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 2), new THREE.MeshStandardMaterial()); wall.position.set(3, 2.5, 5); loaded.scene.add(wall);
    const other = lit(id, loaded); expect(other.dayReady).toBe(false); expect(other.sample({ x: 3, y: .5, z: 5 }).sky).toBeLessThan(.01); expect(warned.mock.calls[0][0]).toContain('its shade');
    loaded.dispose(); made.dispose();
  }, 120_000);

  it('is built from its code when the file cannot be had, and the console says so once', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {}); bakedMapsAt({ chinatown: '/ground-chinatown.bin' });
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 503 })));
    await loadBakedMap('chinatown'); expect(bakedMapSettled('chinatown')).toBe(true); await loadBakedMap('chinatown');
    expect(warned).toHaveBeenCalledTimes(1); expect(warned.mock.calls[0][0]).toContain('[baked map] chinatown'); expect(String(warned.mock.calls[0][1])).toContain('503');
    getRegion('chinatown').build().dispose();
  }, 60_000);

  it('says so too where the deployed game has no file for it, or builds it without asking, and never in development', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    bakedMapsAt({}); expect(bakedMapSettled('orchard')).toBe(true); getRegion('orchard').build().dispose(); await loadBakedMap('yishun'); expect(warned).not.toHaveBeenCalled();
    bakedMapsAt({}, true); getRegion('orchard').build().dispose(); expect(warned.mock.calls[0][0]).toContain('before the baked file was asked for');
    expect(bakedMapSettled('geylang')).toBe(false); await loadBakedMap('geylang'); expect(warned.mock.calls[1][0]).toContain('no baked file'); expect(warned).toHaveBeenCalledTimes(2);
  }, 60_000);
});
