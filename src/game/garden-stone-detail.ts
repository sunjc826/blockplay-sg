import * as THREE from 'three';
import { random } from './palm-models';

/** A four-metre swatch drawn with flat polygons. The same outlines drive colour, facet tilt and polish. */
export function addGardenStoneDetail(materials: THREE.MeshStandardMaterial[]) {
  if (typeof HTMLCanvasElement === 'undefined') return () => {};
  const size = 512, rand = random(4931);
  function layer(base: string) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    return { ctx, texture };
  }
  const pigment = layer('#c9c9c9'), tilt = layer('#8080ff'), polish = layer('#00ff00');
  pigment.texture.colorSpace = THREE.SRGBColorSpace;
  function face(points: THREE.Vector2[], color: string, tangentX: number, tangentY: number, roughness: number, mica = false) {
    const n = new THREE.Vector3(tangentX, tangentY, 1).normalize();
    const channel = (v: number) => Math.round(127.5 + 127.5 * v);
    function fill(ctx: CanvasRenderingContext2D, paint: string) {
      ctx.fillStyle = paint; ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
      for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.closePath(); ctx.fill();
    }
    fill(pigment.ctx, color);
    fill(tilt.ctx, `rgb(${channel(n.x)},${channel(n.y)},${channel(n.z)})`);
    fill(polish.ctx, `rgb(0,${Math.round(255 * roughness)},${mica ? 255 : 0})`);
  }

  // Leave most of the swatch bare. Mica follows short pockets in the stone with occasional split edges.
  for (let pocket = 0; pocket < 14; pocket++) {
    const cx = 54 + rand() * (size - 108), cy = 38 + rand() * (size - 76);
    const direction = (rand() - .5) * 1.6, count = 3 + Math.floor(rand() * 7);
    for (let i = 0; i < count; i++) {
      const along = (rand() - .5) * 68, across = (rand() - .5) * 21;
      const center = new THREE.Vector2(cx + along * Math.cos(direction) - across * Math.sin(direction),
        cy + along * Math.sin(direction) + across * Math.cos(direction));
      const angle = direction + (rand() - .5) * 1.3, cut = i === 0 && pocket % 2 === 0;
      const length = cut ? 12 + rand() * 13 : 4.3 + rand() * 6.8, width = length * (.22 + rand() * .28);
      const point = (x: number, y: number) => new THREE.Vector2(x * length, y * width).rotateAround(new THREE.Vector2(), angle).add(center);
      const left = point(-.5, .05), lip = point(.08, -.5), tip = point(.5, -.12), bottom = point(-.12, .45);
      if (cut) {
        face([left, lip, tip], '#afb2af', -.18, .23, .99);
        face([left, tip, bottom], '#c3c1bc', .1, -.2, .9);
      } else {
        face([left, lip, tip, bottom], rand() < .65 ? '#d6d6cf' : '#e4e3da', (rand() - .5) * 1.5, (rand() - .5) * 1.5, .22 + rand() * .18, true);
      }
    }
  }
  for (const material of materials) {
    // Keep the bare stone at its authored colour. The swatch leaves headroom for pale inclusions.
    material.color.multiplyScalar(1 / new THREE.Color('#c9c9c9').r);
    material.map = pigment.texture;
    material.normalMap = tilt.texture;
    material.roughnessMap = polish.texture;
    const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      // The blue channel isolates the flakes in the roughness sample Three already fetched.
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_ROUGHNESSMAP
          vec3 stoneSpecular = material.specularColor;
          material.specularColor = mix(stoneSpecular, vec3(0.78, 0.76, 0.72), texelRoughness.b);
        #endif`)
        // Keep the sky fill quiet between glints. The direct pass includes the light colour and shadows.
        .replace('#include <lights_fragment_maps>', `
          #ifdef USE_ROUGHNESSMAP
            material.specularColor = stoneSpecular;
          #endif
          #include <lights_fragment_maps>`);
    };
    material.customProgramCacheKey = () => key + '-garden-mica';
  }
  return () => { pigment.texture.dispose(); tilt.texture.dispose(); polish.texture.dispose(); };
}

/** Give each face of the waterfall the same physical grain size, including its narrow lip. */
export function fitStoneBoxUVs(geometry: THREE.BoxGeometry, width: number, height: number, depth: number) {
  const { normal, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const w = normal.getX(i) !== 0 ? depth : width, h = normal.getY(i) !== 0 ? depth : height;
    uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * h / 4);
  }
}
