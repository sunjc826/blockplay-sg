import { Vector2, type DepthTexture, type PerspectiveCamera } from 'three';
import type { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Filter the linear scene colour and its sky coverage together, before tone mapping.
export const DEPTH_FOCUS_GLSL = /* glsl */ `
  uniform highp sampler2D sceneDepth;
  uniform vec2 cameraClip;
  uniform vec2 blurFootprint;
  uniform float focusSensitivity;

  float viewDistance(vec2 uv) {
    float depth = texture2D(sceneDepth, uv).r;
    return cameraClip.x * cameraClip.y / mix(cameraClip.y, cameraClip.x, depth);
  }

  vec4 focusedColour(sampler2D sceneColour, vec2 uv, vec4 colour) {
    float distanceHere = viewDistance(uv);
    float focus = viewDistance(vec2(0.5));
    // Inverse distance keeps the depth of field broad when aiming across a district.
    float defocus = abs(1.0 / distanceHere - 1.0 / focus) * focusSensitivity;
    float blur = smoothstep(0.008, 0.14, defocus);
    if (blur < 0.01) return colour;

    float total = 1.0;
    for (int i = 0; i < 12; ++i) {
      // Distribute samples over the area of a disc using the golden angle.
      float tap = float(i) + 0.5;
      float angle = tap * 2.399963;
      vec2 offset = vec2(cos(angle), sin(angle)) * sqrt(tap / 12.0);
      vec2 sampleUv = uv + offset * blurFootprint * blur;
      // Keep a sharp foreground silhouette from leaking onto a blurred background.
      float weight = smoothstep(0.85, 0.98, viewDistance(sampleUv) / distanceHere);
      colour += texture2D(sceneColour, sampleUv) * weight;
      total += weight;
    }
    return colour / total;
  }
`;

export function createDepthFocusUniforms(depth: DepthTexture | null = null) {
  return {
    sceneDepth: { value: depth }, cameraClip: { value: new Vector2() },
    blurFootprint: { value: new Vector2() }, focusSensitivity: { value: 1 },
  };
}

/** Reuse the world depth and output draw. The off variant keeps the original shader. */
export function createDepthOfField(output: OutputPass, depth: DepthTexture) {
  const material = output.material;
  const plain = material.fragmentShader;
  const focused = plain.replace('void main()', DEPTH_FOCUS_GLSL + '\nvoid main()')
    .replace('texture2D( tDiffuse, vUv )', 'focusedColour(tDiffuse, vUv, texture2D(tDiffuse, vUv))');
  const uniforms = createDepthFocusUniforms(depth);
  Object.assign(material.uniforms, uniforms);
  return (strength: number, camera: PerspectiveCamera, width: number, height: number) => {
    const desired = strength > 0 ? focused : plain;
    if (material.fragmentShader !== desired) {
      material.fragmentShader = desired;
      material.needsUpdate = true;
    }
    if (strength > 0) {
      uniforms.cameraClip.value.set(camera.near, camera.far);
      // A disc radius of 0.45% of the viewport height, independent of render scale.
      const radius = 0.0045 * strength;
      uniforms.blurFootprint.value.set(radius * height / width, radius);
    }
  };
}
