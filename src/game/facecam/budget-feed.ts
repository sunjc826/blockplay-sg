import * as T from 'three';

// A soft, low-detail sensor image, upsampled into a 320 × 240 picture.
export function budgetFeed() {
  const sensor = new T.WebGLRenderTarget(192, 144, { colorSpace: T.SRGBColorSpace });
  const triangle = new T.BufferGeometry();
  triangle.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const material = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { feed: { value: sensor.texture }, grainFrame: { value: 0 } },
    vertexShader: `
      varying vec2 texCoord;
      void main() {
        texCoord = position.xy * 0.5 + 0.5;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D feed;
      uniform float grainFrame;
      varying vec2 texCoord;

      float hash(vec2 p) {
        vec3 v = fract(vec3(p.xyx) * 0.1031);
        v += dot(v, v.yzx + 33.33);
        return fract((v.x + v.y) * v.z);
      }
      void main() {
        vec2 pixel = floor(gl_FragCoord.xy);
        vec2 size = vec2(320.0, 240.0);
        vec3 rgb = linearToOutputTexel(texture2D(feed, texCoord)).rgb;
        // Keep brightness edges readable while colour bleeds across small groups of pixels.
        vec2 chromaUV = (floor(pixel / 4.0) * 4.0 + 2.0) / size;
        vec3 chroma = linearToOutputTexel(texture2D(feed, chromaUV)).rgb;
        vec3 weights = vec3(0.299, 0.587, 0.114);
        float luma = dot(rgb, weights);
        float blocks = hash(floor(pixel / 8.0) + floor(grainFrame / 3.0)) - 0.5;
        float noise = hash(pixel + vec2(grainFrame * 5.0, grainFrame * 11.0)) - 0.5;
        float exposed = 0.033 + 0.91 * luma;
        float encoded = floor(exposed * 53.0 + 0.5 + blocks * 0.85) / 53.0;
        vec3 colour = mix(rgb - luma, chroma - dot(chroma, weights), 0.56);
        gl_FragColor = vec4(vec3(encoded + noise * (0.08 - 0.045 * luma)) + colour * 0.86, 1.0);
      }`,
  });
  const scene = new T.Scene(), camera = new T.Camera();
  const screen = new T.Mesh(triangle, material);
  screen.frustumCulled = false;
  scene.add(screen);
  let frame = 0;
  return {
    render(renderer: T.WebGLRenderer, room: T.Scene, view: T.Camera, reduced: boolean) {
      renderer.setRenderTarget(sensor);
      renderer.render(room, view);
      renderer.setRenderTarget(null);
      frame = (frame + 1) % 1024;
      material.uniforms.grainFrame.value = reduced ? 0 : frame;
      renderer.render(scene, camera);
    },
    dispose() { sensor.dispose(); triangle.dispose(); material.dispose(); },
  };
}
