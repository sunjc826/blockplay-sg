import { expect, it } from 'vitest';
import * as THREE from 'three';
import { DECAL_ATLAS, DECAL_SHAPES, DECAL_TILES, decalTile, paintDecals, type DecalTile } from './decal-painters';
import { createBulletHoleMaterial, createDecalAtlas, decalRect } from './fps-impact-material';
import { DECAL_KINDS, FINISH_KINDS, SURFACE_LOOKS } from './fps-surfaces';

const unit = 64, made = paintDecals(unit);
const pixel = (tile: DecalTile, x: number, y: number) => ((tile.y * unit + y) * made.width + tile.x * unit + x) * 4;
const each = (tile: DecalTile, see: (i: number, x: number, y: number) => void) => { for (let y = 0; y < tile.size * unit; y++) for (let x = 0; x < tile.size * unit; x++) see(pixel(tile, x, y), x, y); };
const HARD = ['concrete', 'plaster', 'brick', 'tile', 'stone', 'asphalt', 'metal', 'painted', 'glass'] as const;

it('keeps every tile inside the atlas and clear of the others, at whole pixels', () => {
  const taken = new Set<string>();
  for (const tile of DECAL_TILES) {
    expect(tile.x + tile.size).toBeLessThanOrEqual(DECAL_ATLAS.columns); expect(tile.y + tile.size).toBeLessThanOrEqual(DECAL_ATLAS.rows);
    for (let y = tile.y; y < tile.y + tile.size; y += .5) for (let x = tile.x; x < tile.x + tile.size; x += .5) { const at = `${x},${y}`; expect(taken.has(at), at).toBe(false); taken.add(at); }
  }
  expect(new Set(DECAL_TILES.map(tile => tile.kind))).toEqual(new Set(DECAL_KINDS));
});
it('paints every shape opaque inside and clear at its border', () => {
  for (const tile of DECAL_TILES) {
    const name = `${tile.kind} ${tile.heavy} ${tile.shape}`, size = tile.size * unit; let border = 0, inside = 0, deep = 0;
    each(tile, (i, x, y) => {
      const edge = !x || !y || x === size - 1 || y === size - 1;
      if (edge) border = Math.max(border, made.colour[i + 3], made.normal[i + 3]); else inside = Math.max(inside, made.colour[i + 3]);
      deep = Math.max(deep, made.normal[i + 3]);
    });
    expect(border, name).toBe(0); expect(inside, name).toBeGreaterThan(200);
    if (tile.kind !== 'blood') expect(deep, name).toBeGreaterThan(60);
  }
});
it('gives every hard surface three small shapes and three broken-out ones, no two with the same hole', () => {
  for (const surface of HARD) {
    const kind = SURFACE_LOOKS[surface].decal!, tiles = [false, true].flatMap(heavy => Array.from({ length: DECAL_SHAPES }, (_, i) => decalTile(kind, heavy, i)));
    expect(new Set(tiles).size, surface).toBe(DECAL_SHAPES * 2);
    // The deep part of each, on one grid: where two agree they are the same hole.
    const holes = tiles.map(tile => { const size = tile.size * unit, cells = new Set<number>(); each(tile, (i, x, y) => { if (made.normal[i + 3] > 110) cells.add(Math.floor(y / size * 48) * 48 + Math.floor(x / size * 48)); }); return cells; });
    holes.forEach((a, i) => holes.slice(i + 1).forEach((b, j) => {
      const both = [...a].filter(cell => b.has(cell)).length, any = new Set([...a, ...b]).size;
      expect(a.size, `${surface} ${i}`).toBeGreaterThan(0); expect(both / any, `${surface} ${i} and ${i + 1 + j}`).toBeLessThan(.8);
    }));
  }
  // Anything else has one, whoever struck it.
  for (const surface of FINISH_KINDS.filter(kind => !(HARD as readonly string[]).includes(kind))) { const kind = SURFACE_LOOKS[surface].decal; if (kind) expect(decalTile(kind, true, 2)).toBe(decalTile(kind)); }
});
it('leaves one hole to a mark: the nicks round a broken patch are shallow', () => {
  for (const surface of ['concrete', 'plaster', 'brick', 'stone'] as const) for (let shape = 0; shape < DECAL_SHAPES; shape++) {
    const tile = decalTile(SURFACE_LOOKS[surface].decal!, true, shape), size = tile.size * unit; let outside = 0;
    each(tile, (i, x, y) => { if (Math.hypot(x / size - .5, y / size - .5) > .41) outside = Math.max(outside, made.normal[i + 3]); });
    expect(outside, `${surface} ${shape}`).toBeLessThan(110);
  }
});
it('paints blood red', () => {
  const tile = decalTile('blood'), i = pixel(tile, unit / 2, unit / 2); expect(made.colour[i]).toBeGreaterThan(made.colour[i + 1] * 4);
});
it('binds a lit normal map and keeps per-instance fade, depth and tile in the shader', () => {
  const atlas = createDecalAtlas(made), material = createBulletHoleMaterial(atlas);
  expect(atlas.map.colorSpace).toBe(THREE.SRGBColorSpace); expect(atlas.normalMap.colorSpace).toBe(THREE.NoColorSpace);
  const shader = { vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader, uniforms: {} };
  material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as THREE.WebGLRenderer);
  expect(material.normalMap).toBe(atlas.normalMap);
  expect(material.depthWrite).toBe(false);
  expect(shader.fragmentShader).toContain('normalScale * vImpactDepth');
  expect(shader.fragmentShader).toContain('diffuseColor.a *= vEffectOpacity');
  expect(shader.vertexShader).toContain('vImpactDepth = impactDepth');
  expect(shader.vertexShader).toContain('attribute vec4 decalTile');
  expect(shader.vertexShader).toContain('vNormalMapUv = decalTile.xy + vNormalMapUv * decalTile.zw');
  material.dispose(); atlas.map.dispose(); atlas.normalMap.dispose();
});
it('reads a mirrored tile from its other side', () => {
  const tile = decalTile('crater', true, 1), as = decalRect(tile, false, new THREE.Vector4()), turned = decalRect(tile, true, new THREE.Vector4());
  expect(turned.x).toBeCloseTo(as.x + as.z); expect(turned.x + turned.z).toBeCloseTo(as.x); expect([turned.y, turned.w]).toEqual([as.y, as.w]);
});
