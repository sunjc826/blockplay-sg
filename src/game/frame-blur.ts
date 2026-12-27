import { compileSettled } from './warm-render-objects';
import * as THREE from 'three';

const lensToClip = new THREE.Matrix4();

/** Map screen NDC onto the unit disc of the actual lens plane, including tilt and offset. */
export function projectEyepiece(eye: THREE.PerspectiveCamera, lens: THREE.Object3D, radius: number, ndcToLens: THREE.Matrix3) {
  eye.updateWorldMatrix(true, false);
  lens.updateWorldMatrix(true, false);
  lensToClip.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).multiply(lens.matrixWorld);
  const m = lensToClip.elements;
  ndcToLens.set(
    m[0] * radius, m[4] * radius, m[12],
    m[1] * radius, m[5] * radius, m[13],
    m[3] * radius, m[7] * radius, m[15],
  ).invert();
}

/** Filter the current frame before the HUD is composed. Deployment and scoped aim share one copy. */
export function createFrameBlur(renderer: THREE.WebGLRenderer) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const material = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      scoped: { value: false }, ndcToLens: { value: new THREE.Matrix3() }, footprint: { value: new THREE.Vector2() },
      tFrame: { value: null as THREE.Texture | null }, uAmount: { value: 0 },
    },
    vertexShader: 'varying vec2 vUv; void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tFrame; uniform float uAmount; varying vec2 vUv;
      uniform bool scoped;
      uniform mat3 ndcToLens;
      uniform vec2 footprint;
      void main(){
        if (scoped) {
          vec3 lens = ndcToLens * vec3(vUv * 2.0 - 1.0, 1.0);
          float r = length(lens.xy / lens.z);
          if (lens.z > 0.0 && r <= 1.0) discard;
          // Ramp up just beyond the rim so the blur cannot drag the reticle outside the glass.
          vec2 disc = footprint * smoothstep(1.0, 1.06, r);
          vec3 color = texture2D(tFrame, vUv).rgb;
          for (int i = 0; i < 12; ++i) {
            float tap = float(i) + 0.5;
            vec2 offset = vec2(cos(tap * 2.399963), sin(tap * 2.399963)) * sqrt(tap / 12.0);
            color += texture2D(tFrame, vUv + offset * disc).rgb;
          }
          gl_FragColor = vec4(color / 13.0, 1.0);
          return;
        }
        vec2 trail=(vUv-.5)*uAmount;
        vec3 color=vec3(0.); float weight=0.;
        for(int i=0;i<17;i++){
          float t=float(i)/16.; float w=1.-.55*t;
          color+=texture2D(tFrame,clamp(vUv-trail*t,vec2(.001),vec2(.999))).rgb*w;
          weight+=w;
        }
        gl_FragColor=vec4(color/weight,1.);
      }`,
  });
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; scene.add(mesh);
  const size = new THREE.Vector2();
  let frame: THREE.FramebufferTexture | null = null;
  const release = () => { frame?.dispose(); frame = null; material.uniforms.tFrame.value = null; };
  function draw() {
    renderer.getDrawingBufferSize(size);
    if (!frame || frame.image.width !== size.x || frame.image.height !== size.y) {
      release(); frame = new THREE.FramebufferTexture(size.x, size.y);
      frame.minFilter = frame.magFilter = THREE.LinearFilter;
    }
    const previous = renderer.getRenderTarget(), autoClear = renderer.autoClear;
    renderer.setRenderTarget(null); renderer.autoClear = false;
    // A previous post-process may have left another texture unit active.
    renderer.state.activeTexture(renderer.getContext().TEXTURE0);
    renderer.copyFramebufferToTexture(frame);
    material.uniforms.tFrame.value = frame;
    renderer.render(scene, camera);
    renderer.autoClear = autoClear; renderer.setRenderTarget(previous);
  }
  return {
    warm: () => compileSettled(renderer, scene, camera),
    /** Takes hold of the program without drawing. */
    compile() { renderer.compile(scene, camera); },
    /** Draws it once, on one pixel, while loading. A compiled shader is only checked, and the driver only makes its pipeline, on first use. The caller repaints. */
    use() {
      const previous = renderer.getRenderTarget(), autoClear = renderer.autoClear;
      renderer.setRenderTarget(null); renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1);
      try { renderer.render(scene, camera); }
      finally { renderer.setScissorTest(false); renderer.autoClear = autoClear; renderer.setRenderTarget(previous); }
    },
    presentDeployment(amount: number) {
      const strength = Number.isFinite(amount) ? THREE.MathUtils.clamp(amount, 0, .085) : 0;
      if (strength < .0005) { release(); return false; }
      material.uniforms.scoped.value = false;
      material.uniforms.uAmount.value = strength;
      draw();
      return true;
    },
    presentScope(strength: number, eye: THREE.PerspectiveCamera, lens: THREE.Object3D, radius: number) {
      projectEyepiece(eye, lens, radius, material.uniforms.ndcToLens.value);
      const blurRadius = .0055 * strength * Math.min(1, eye.aspect);
      material.uniforms.footprint.value.set(blurRadius / eye.aspect, blurRadius);
      material.uniforms.scoped.value = true;
      draw();
    },
    dispose() { release(); geometry.dispose(); material.dispose(); },
  };
}
