/**
 * What the lens does to an intro (bot-stage): bright things glow, the corners fall off, there is grain, and a cut
 * lands on a flash with the colours pulled apart for a moment. Fetched only when an intro plays, so that the pictures
 * on a card and the lineup do not carry it.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export interface StagePost {
  /** Draws the frame. `flash` is 0 to 1; `time` moves the grain. */
  render(flash: number, time: number): void;
  resize(width: number, height: number, pixelRatio: number): void;
  dispose(): void;
}

/** The last pass, on the finished picture: the flash, the colours apart at the edges, the corners and the grain. */
const LENS = {
  uniforms: { tDiffuse: { value: null as THREE.Texture | null }, flash: { value: 0 }, time: { value: 0 }, vignette: { value: .62 }, grain: { value: .045 }, split: { value: .0012 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float flash, time, vignette, grain, split; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 from = vUv - .5; float far = dot(from, from);
      // Red and blue part company towards the corners, and more on a flash.
      vec2 apart = from * (split + flash * .012) * (1. + far * 4.);
      vec3 colour = vec3(texture2D(tDiffuse, vUv + apart).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - apart).b);
      colour *= 1. - vignette * smoothstep(.12, .62, far);
      colour += flash * .5;
      colour += (hash(vUv * vec2(1920., 1080.) + fract(time) * 71.) - .5) * grain;
      gl_FragColor = vec4(colour, 1.);
    }`,
};

export function createStagePost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): StagePost {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  // Half floats, so a light brighter than white is still brighter when the glow is taken from it; and smoothed edges.
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), .62, .55, .78), lens = new ShaderPass(LENS);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(lens);
  return {
    render(flash, time) { lens.uniforms.flash.value = flash; lens.uniforms.time.value = time; composer.render(); },
    resize(width, height, pixelRatio) { composer.setPixelRatio(pixelRatio); composer.setSize(width, height); },
    dispose() { composer.dispose(); target.dispose(); bloom.dispose(); lens.dispose(); },
  };
}
