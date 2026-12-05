import type { ShaderMaterial } from 'three';

/**
 * Three's SMAA blend converts both colours with `pow(colour, 2.2)` before mixing them. The pass runs here on
 * linear HDR colour, where a channel can dip a hair below zero, and `pow` of a negative base is NaN. Each such
 * pixel was a black speck on an edge; once vehicle glass began reading last frame's picture at its rims, a speck
 * behind a pane went back into the scene, and bloom spread it over the whole frame.
 */
export function finiteSmaaBlend(fragmentShader: string) {
  return fragmentShader
    .replace('C.xyz = pow(C.xyz, vec3(2.2));', 'C.xyz = pow(max(C.xyz, vec3(0.0)), vec3(2.2));')
    .replace('Cop.xyz = pow(Cop.xyz, vec3(2.2));', 'Cop.xyz = pow(max(Cop.xyz, vec3(0.0)), vec3(2.2));');
}

/**
 * Applies the fix to a built `SMAAPass`. The pass keeps its blend material under a private name
 * (`_materialBlend` in r180, `materialBlend` in the releases before it). Returns whether it was found.
 */
export function patchSmaaBlend(pass: object) {
  const holder = pass as { _materialBlend?: ShaderMaterial; materialBlend?: ShaderMaterial };
  const material = holder._materialBlend ?? holder.materialBlend;
  if (!material) return false;
  material.fragmentShader = finiteSmaaBlend(material.fragmentShader); material.needsUpdate = true;
  return true;
}

/**
 * GLSL statement that zeroes `name` (a vec4) when any channel is NaN or infinite. A comparison with NaN is
 * false, so the test is written as the failure of "is small".
 */
export const dropNonFinite = (name: string) => `if (!(dot(abs(${name}), vec4(1.0)) < 1.0e6)) ${name} = vec4(0.0);`;
