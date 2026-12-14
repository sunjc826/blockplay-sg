import * as THREE from 'three';
import { expect, it, vi } from 'vitest';
import { createWaterMaterial } from './water';
import { createWaterReflections } from './water-reflections';

it.each(['marina-bay-water','sentosa-beach-water'])('%s: mirrors the surface, excludes water recursion and restores render state',name=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1.5,.08,400);
  const material=createWaterMaterial({deep:'#123456',shallow:'#456789',sky:'#abcdef',horizon:'#888888',sun:new THREE.Vector3(0,1,0)});
  const bay=new THREE.Mesh(new THREE.PlaneGeometry(100,100),material);bay.name=name;if(name!=='marina-bay-water')scene.userData.primaryWater=name;bay.rotation.x=-Math.PI/2;bay.position.y=-.24;scene.add(bay);
  const rain=new THREE.Group();rain.name='rain-effects';scene.add(rain);
  camera.position.set(0,2,5);camera.lookAt(0,-.24,0);camera.updateMatrixWorld(true);
  let mirroredY=Infinity;
  const renderer={getDrawingBufferSize:(v:THREE.Vector2)=>v.set(2400,1600),getRenderTarget:()=>null,setRenderTarget:vi.fn(),
    xr:{enabled:true},shadowMap:{autoUpdate:true},state:{buffers:{depth:{setMask:vi.fn()}}},autoClear:false,clear:vi.fn(),
    render:vi.fn((_scene:THREE.Scene,c:THREE.Camera)=>{mirroredY=c.position.y;expect(bay.visible).toBe(false);expect(rain.visible).toBe(false);}),
  } as unknown as THREE.WebGLRenderer;
  const reflections=createWaterReflections(renderer,scene,camera);
  try{
    expect(reflections.render(false)).toBe(false);expect(renderer.render).not.toHaveBeenCalled();
    expect(reflections.render(true)).toBe(true);expect(mirroredY).toBeCloseTo(-2.48,6);
    expect(material.uniforms.uReflectionMap.value.image).toMatchObject({width:768,height:512});
    expect(material.uniforms.uReflectionReady.value).toBe(1);
    expect(bay.visible).toBe(true);expect(rain.visible).toBe(true);expect(renderer.xr.enabled).toBe(true);expect(renderer.shadowMap.autoUpdate).toBe(true);
    expect(reflections.render(true,true)).toBe(true);
    expect(material.uniforms.uReflectionMap.value.image).toMatchObject({width:1024,height:683});
    expect(material.uniforms.uReflectionMap.value.generateMipmaps).toBe(true);
    expect(material.uniforms.uReflectionMap.value.minFilter).toBe(THREE.LinearMipmapLinearFilter);
    reflections.render(true,false);
    expect(material.uniforms.uReflectionMap.value.generateMipmaps).toBe(false);
    expect(material.uniforms.uReflectionMap.value.image).toMatchObject({width:768,height:512});
    expect(reflections.render(false)).toBe(false);expect(material.uniforms.uReflectionReady.value).toBe(0);
    camera.position.y=-1;camera.updateMatrixWorld(true);expect(reflections.render(true)).toBe(false);
  }finally{reflections.dispose();bay.geometry.dispose();material.dispose();}
});

it('leaves thin things and shadow stand-ins out of the picture, and the shadow map to the main view', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.5, .08, 400);
  const material = createWaterMaterial({ deep: '#123456', shallow: '#456789', sky: '#abcdef', horizon: '#888888', sun: new THREE.Vector3(0, 1, 0) });
  const bay = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), material); bay.name = 'marina-bay-water'; bay.rotation.x = -Math.PI / 2; scene.add(bay);
  const unit = new THREE.BoxGeometry(1, 1, 1), box = (w: number, h: number, d: number) => { const m = new THREE.Mesh(unit, new THREE.MeshStandardMaterial()); m.scale.set(w, h, d); scene.add(m); return m; };
  const tower = box(12, 40, 12), panel = box(.1, 3, 6), rail = box(.1, .1, 20), wheel = box(.6, .6, .3);
  const standIn = box(30, 30, 30); standIn.userData.shadowProxy = true;
  const rails = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial(), 2), blocks = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial(), 2);
  rails.setMatrixAt(0, new THREE.Matrix4().makeScale(.1, .1, 9)); rails.setMatrixAt(1, new THREE.Matrix4().makeScale(.1, 1, .1));
  blocks.setMatrixAt(0, new THREE.Matrix4().makeScale(.1, .1, 9)); blocks.setMatrixAt(1, new THREE.Matrix4().makeScale(4, 4, 4));
  scene.add(rails, blocks);
  camera.position.set(0, 2, 5); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(true);
  const drawn: boolean[] = []; let pendingDuringCapture = true;
  const shadowMap = { autoUpdate: true, needsUpdate: true };
  const renderer = { getDrawingBufferSize: (v: THREE.Vector2) => v.set(1600, 900), getRenderTarget: () => null, setRenderTarget: vi.fn(),
    xr: { enabled: true }, shadowMap, state: { buffers: { depth: { setMask: vi.fn() } } }, autoClear: false, clear: vi.fn(),
    render: vi.fn(() => { drawn.push(...[tower, panel, rail, wheel, standIn, rails, blocks].map(o => o.visible)); pendingDuringCapture = shadowMap.needsUpdate; }),
  } as unknown as THREE.WebGLRenderer;
  const reflections = createWaterReflections(renderer, scene, camera);
  try {
    expect(reflections.render(true)).toBe(true);
    expect(drawn).toEqual([true, true, false, false, false, false, true]);
    expect(pendingDuringCapture).toBe(false); expect(shadowMap.needsUpdate).toBe(true);
    expect([tower, panel, rail, wheel, standIn, rails, blocks].every(o => o.visible)).toBe(true);
  } finally { reflections.dispose(); bay.geometry.dispose(); material.dispose(); unit.dispose(); }
});
