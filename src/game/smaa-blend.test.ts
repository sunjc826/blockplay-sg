import { expect, it } from 'vitest';
import { SMAABlendShader } from 'three/addons/shaders/SMAAShader.js';
import { dropNonFinite, finiteSmaaBlend, patchSmaaBlend } from './smaa-blend';

it('finds both gamma conversions in three\'s SMAA blend and keeps their bases non-negative', () => {
  const source = SMAABlendShader.fragmentShader, patched = finiteSmaaBlend(source);
  expect(source).toContain('C.xyz = pow(C.xyz, vec3(2.2));');
  expect(source).toContain('Cop.xyz = pow(Cop.xyz, vec3(2.2));');
  expect(patched).toContain('pow(max(C.xyz, vec3(0.0)), vec3(2.2))');
  expect(patched).toContain('pow(max(Cop.xyz, vec3(0.0)), vec3(2.2))');
  expect(patched).not.toMatch(/pow\(C(op)?\.xyz,/);
  expect(finiteSmaaBlend(patched)).toBe(patched);
});

it('tells NaN and infinity by their bits, which no compiler can simplify away', () => {
  expect(dropNonFinite('tap')).toBe('if (any(equal(floatBitsToUint(tap) & uvec4(0x7f800000u), uvec4(0x7f800000u)))) tap = vec4(0.0);');
  const bits = (value: number) => new Uint32Array(new Float32Array([value]).buffer)[0], dropped = (value: number) => (bits(value) & 0x7f800000) === 0x7f800000;
  expect([NaN, Infinity, -Infinity].map(dropped)).toEqual([true, true, true]);
  expect([0, -0, 1e-40, -1, 1.4, 65504, 3e38].some(dropped)).toBe(false);
});

it('patches the blend material under either name the pass has used', () => {
  const material = () => ({ fragmentShader: SMAABlendShader.fragmentShader, needsUpdate: false });
  for (const name of ['_materialBlend', 'materialBlend']) {
    const blend = material();
    expect(patchSmaaBlend({ [name]: blend })).toBe(true);
    expect(blend.fragmentShader).toContain('pow(max(C.xyz, vec3(0.0)), vec3(2.2))');
    expect(blend.needsUpdate).toBe(true);
  }
  expect(patchSmaaBlend({})).toBe(false);
});
