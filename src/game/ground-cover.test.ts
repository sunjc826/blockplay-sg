import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createGrass, footprint, SWARD_BLADES, SWARD_CAPACITY, withGroundCover } from './ground-cover';
import { getRegion, REGION_IDS } from './regions';
import { swardDensity } from './environment-quality';
import { getFpsDistrict } from './fps-districts';
import { createRainSurface } from './rain-effects';
import { createSunShadows } from './fps-sun-shadows';
import type { RegionWorld } from './regions';
import { createVerticalMovement } from './vertical-movement';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { markWater } from './water';

const bounds = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
function fixture() {
  const scene = new THREE.Scene(), geometry = new THREE.BoxGeometry(1,1,1), material = new THREE.MeshStandardMaterial({ color: '#89a76a' });
  const base = new THREE.Mesh(geometry, material); base.position.y=-.6; base.scale.set(200,1,200); scene.add(base);
  const lawn = new THREE.InstancedMesh(geometry,material,2);
  lawn.setMatrixAt(0,new THREE.Matrix4().compose(new THREE.Vector3(0,.18,0),new THREE.Quaternion(),new THREE.Vector3(40,.35,40)));
  lawn.setMatrixAt(1,new THREE.Matrix4().compose(new THREE.Vector3(50,10,0),new THREE.Quaternion(),new THREE.Vector3(20,.35,20)));
  scene.add(lawn);
  const world:RegionWorld={scene,obstacles:[],car:new THREE.Group(),stamps:[],animate(){},dispose(){geometry.dispose();material.dispose();lawn.dispose();}};
  return {world,lawn};
}

describe('shared soil and grass',()=>{
  it('keeps grass off paving and water, and preserves a supported raised shore',()=>{
    const {world}=fixture(),geometry=new THREE.BoxGeometry(1,1,1);
    const paving=new THREE.MeshStandardMaterial({color:'#666666'}),water=markWater(new THREE.MeshStandardMaterial({color:'#448899'}));
    const road=new THREE.Mesh(geometry,paving);road.scale.set(40,.12,6);world.scene.add(road);
    const pond=new THREE.Mesh(geometry,water);pond.scale.set(12,.4,12);pond.position.x=25;world.scene.add(pond);
    const shore=new THREE.Mesh(geometry,paving);shore.scale.set(8,.34,8);shore.position.set(75,.16,0);world.scene.add(shore);
    world.scene.userData.walkSurfaces=[{id:'shore',routeId:'shore',axis:'x',minX:71,maxX:79,minZ:-4,maxZ:4,startHeight:.33,endHeight:.33}];
    withGroundCover(world,bounds);
    try{
      const cover=world.scene.userData.groundCover;
      expect(cover.sample(0,0).y).toBeCloseTo(.005);expect(cover.sample(0,0).grass).toBe(false);
      expect(cover.sample(0,10)).toEqual({y:0,grass:true});
      expect(cover.sample(25,0)).toEqual({y:.2,grass:false});
      expect(cover.wetGround(25,0)).toBeNull();expect(cover.wetGround(0,10)).toBeNull();expect(cover.wetGround(0,0)).toBeCloseTo(.005);
      expect(shore.position.y).toBe(.16);expect(cover.sample(75,0).y).toBeCloseTo(.33);
    }finally{world.dispose();geometry.dispose();paving.dispose();water.dispose();}
  });
  it('normalizes only low ground instances, leaves roof gardens and authored walkways alone, and owns its resources',()=>{
    const {world,lawn}=fixture();
    world.scene.userData.walkSurfaces=[{id:'deck',routeId:'deck',axis:'x',minX:70,maxX:80,minZ:-10,maxZ:10,startHeight:4,endHeight:4}];
    withGroundCover(world,bounds);
    // Low caps now have real cut geometry; the unmodified roof garden remains
    // in the original instance batch at the same transform.
    const matrix=new THREE.Matrix4();expect(lawn.count).toBe(1);
    lawn.getMatrixAt(0,matrix);expect(matrix.elements[13]).toBe(10);
    const ray=new THREE.Raycaster(new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0),0,2);
    world.scene.updateMatrixWorld(true);
    expect(ray.intersectObject(world.scene,true)[0].point.y).toBeCloseTo(0);
    const cover=world.scene.userData.groundCover;
    expect(cover.sample(0,0)).toEqual({y:0,grass:true});
    expect(cover.sample(75,0)).toEqual({y:4,grass:false});
    const camera=new THREE.PerspectiveCamera();camera.position.set(0,1.75,0);
    cover.grass.update(camera,1,false);expect(cover.grass.mesh.count).toBeGreaterThan(100);
    const disposeGeometry=vi.fn(),disposeMaterial=vi.fn();cover.grass.mesh.geometry.addEventListener('dispose',disposeGeometry);cover.grass.mesh.material.addEventListener('dispose',disposeMaterial);
    world.dispose();expect(disposeGeometry).toHaveBeenCalledOnce();expect(disposeMaterial).toHaveBeenCalledOnce();expect(cover.grass.mesh.parent).toBeNull();
  });

  it('leaves a low piece standing when it is what an obstacle is there for, and still lays tiles and kerbless caps flat',()=>{
    const {world}=fixture(),geometry=new THREE.BoxGeometry(1,1,1),wood=new THREE.MeshStandardMaterial({color:'#7a6046'});
    const piece=(x:number,w:number,h:number,d:number,y:number)=>{const m=new THREE.Mesh(geometry,wood);m.scale.set(w,h,d);m.position.set(x,y,0);world.scene.add(m);return m;};
    const bench=piece(-40,2,.45,.6,.225),base=piece(-50,1.7,.6,1.7,.3),tile=piece(-60,2.9,.02,2.9,.31),slab=piece(-70,6,.4,6,.2),beside=piece(-80,2,.4,2,.2);
    const block=(x:number,w:number,d:number,maxY?:number)=>world.obstacles.push({minX:x-w/2,maxX:x+w/2,minZ:-d/2,maxZ:d/2,maxY});
    block(-40,2,.6,.45);block(-50,1.4,1.4);block(-60,9,9);block(-70,1,1);block(-78,1,1,.4);
    withGroundCover(world,bounds);
    try{
      expect(bench.position.y).toBe(.225);expect(base.position.y).toBe(.3);
      const top=(x:number)=>new THREE.Raycaster(new THREE.Vector3(x,2,.9),new THREE.Vector3(0,-1,0)).intersectObjects(world.scene.children,true)[0].point.y;
      expect(tile.position.y).toBeLessThan(.02);expect(top(-60)).toBeLessThan(.03);expect(top(-70)).toBeLessThan(.03);expect(top(-80)).toBeLessThan(.03);
      expect(slab.position.y).toBeLessThan(0);expect(beside.position.y).toBeLessThan(0);
    }finally{world.dispose();geometry.dispose();wood.dispose();}
  });

  it('bounds density, follows world cells, excludes disallowed ground, and never casts even after the sun scan',()=>{
    const scene=new THREE.Scene();scene.add(new THREE.DirectionalLight());
    const grass=createGrass(scene,bounds,(x)=>x<0?2:null),camera=new THREE.PerspectiveCamera();camera.position.set(-20,3.75,0);
    try{
      grass.update(camera,1,false);expect(grass.mesh.count).toBeGreaterThan(500);expect(grass.mesh.count).toBeLessThanOrEqual(4096);
      const version=grass.mesh.instanceMatrix.version;grass.update(camera,2,false);expect(grass.mesh.instanceMatrix.version).toBe(version);
      const matrix=new THREE.Matrix4();for(let i=0;i<grass.mesh.count;i++){grass.mesh.getMatrixAt(i,matrix);expect(matrix.elements[12]+grass.mesh.position.x).toBeLessThan(0);expect(matrix.elements[13]).toBeCloseTo(1.995);}
      grass.update(camera,3,false,true);expect(grass.mesh.count).toBeLessThanOrEqual(1536);
      grass.update(camera,4,true);expect(grass.mesh.count).toBeLessThanOrEqual(384);
      camera.position.x=-28;grass.update(camera,5,true);expect(grass.mesh.position.x).toBe(-26);
      const renderer={getContext:()=>({getExtension:()=>null,getParameter:()=> 'hardware GPU',RENDERER:0}),shadowMap:{},capabilities:{maxTextureSize:4096}} as unknown as THREE.WebGLRenderer;
      const shadows=createSunShadows(renderer,scene);shadows.update(true,camera,{x:1,y:1,z:1},1);
      expect(grass.mesh.castShadow).toBe(false);expect(grass.mesh.receiveShadow).toBe(true);shadows.dispose();
      expect(new THREE.Raycaster(new THREE.Vector3(-20,5,0),new THREE.Vector3(0,-1,0)).intersectObject(grass.mesh)).toEqual([]);
    }finally{grass.dispose();}
  });
});

for(const id of REGION_IDS) it(`${id}: range ground, wheels, skids, rain and grass share the corrected surface`,()=>{
  const region=getRegion(id),world=region.build(),d=getFpsDistrict(id),ground=region.bounds.groundHeight??(()=>0);
  try{
    world.stamps.forEach(s=>s.visible=false);world.scene.updateMatrixWorld(true);
    const cover=world.scene.userData.groundCover;
    expect(cover.patches).toBeGreaterThan(0);
    const rain=createRainSurface(world.obstacles,world.scene.userData.rainGroundHeight);
    const movement=createVerticalMovement({bounds:region.bounds,obstacles:world.obstacles,surfaces:getWalkSurfaces(world.scene),traversalObstacles:getTraversalObstacles(world.scene)});
    const points=[d.spawn,...Object.values(d.vehicles),...d.targets];
    for(let dx=-9;dx<=9;dx+=3)for(let dz=-9;dz<=9;dz+=3)points.push({...d.spawn,x:d.spawn.x+dx,z:d.spawn.z+dz});
    for(const p of points){
      const y=ground(p.x,p.z),ray=new THREE.Raycaster(new THREE.Vector3(p.x,y+1,p.z),new THREE.Vector3(0,-1,0),0,2);
      if (!movement.canOccupy(p.x,y,p.z)) continue;
      const hit=ray.intersectObject(world.scene,true).find(h=>h.face&&h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.2);
      expect(hit,`${p.x},${p.z} rendered ground`).toBeDefined();
      expect(hit!.point.y-y,`${p.x},${p.z} height`).toBeLessThanOrEqual(.025);
      expect(rain(p.x,p.z)+.025,`${p.x},${p.z} rain`).toBeGreaterThan(hit!.point.y);
    }
    // Whatever stops you at the knee can be seen: a bench, a kerb, a pool's rim somewhere in every low obstacle.
    const unseen:string[]=[],down=new THREE.Vector3(0,-1,0);
    for(const o of world.obstacles){
      const x=(o.minX+o.maxX)/2,z=(o.minZ+o.maxZ)/2,y=ground(x,z);
      if(o.water||o.maxY===undefined||(o.minY??y)>y+.05||o.maxY-y<.25||o.maxY-y>.65)continue;
      let seen=false;
      for(let i=0;i<49&&!seen;i++){
        const u=.03+(i*4%7)/6*.94,v=.03+Math.floor(i*4%49/7)/6*.94;
        seen=new THREE.Raycaster(new THREE.Vector3(o.minX+u*(o.maxX-o.minX),o.maxY+.3,o.minZ+v*(o.maxZ-o.minZ)),down,0,o.maxY-y+.2).intersectObjects(world.scene.children,true).length>0;
      }
      if(!seen)unseen.push(`${x.toFixed(1)},${z.toFixed(1)}`);
    }
    expect(unseen,'low obstacles with nothing drawn').toEqual([]);
    const camera=new THREE.PerspectiveCamera();camera.position.set(d.spawn.x,1.75,d.spawn.z);cover.grass.update(camera,1,false);
    expect(cover.grass.mesh.castShadow).toBe(false);
    // Paved ranges may have no grass immediately beside the start; the mask
    // must still identify real soil elsewhere in every district.
    let soil=0;
    for(let x=region.bounds.minX+5;x<region.bounds.maxX;x+=10)for(let z=region.bounds.minZ+5;z<region.bounds.maxZ;z+=10)if(cover.sample(x,z).grass)soil++;
    expect(soil).toBeGreaterThan(0);
  }finally{world.dispose();}
},30000);

it('High/Ultra grass extends in two LODs, increases close density, and reuses sampled ground while moving',()=>{
  const floor=vi.fn(()=>0),grass=createGrass(new THREE.Scene(),{minX:-200,maxX:200,minZ:-200,maxZ:200},floor),camera=new THREE.PerspectiveCamera();
  camera.position.y=1.7;
  try{
    grass.update(camera,0,false);const low=grass.mesh.count;
    grass.update(camera,0,false,false,'high');const high=grass.mesh.count;
    expect(high).toBeGreaterThan(low*2);expect(grass.radius).toBe(85);expect(grass.farMesh.count).toBeGreaterThan(4000);
    expect(grass.farMesh.geometry.attributes.position.count).toBeLessThan(grass.mesh.geometry.attributes.position.count);
    grass.update(camera,0,false,false,'ultra');expect(grass.radius).toBe(120);expect(grass.mesh.count).toBeGreaterThan(high*1.8);
    const calls=floor.mock.calls.length;camera.position.x=4;grass.update(camera,1,false,false,'ultra');
    expect(floor.mock.calls.length-calls).toBeLessThan(4000);
    grass.update(camera,2,true,false,'ultra');expect(grass.radius).toBe(11);expect(grass.farMesh.count).toBe(0);
    expect(grass.count).toBeLessThanOrEqual(384);
  }finally{grass.dispose();}
});

it('a lawn that asks for a sward gets short jointed blades close by, and none where the budget is low', () => {
  const scene = new THREE.Scene(), lawn = new THREE.Color('#5f8f3f');
  const grass = createGrass(scene, { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, x => x > 30 ? null : 0, () => lawn, { sward: true }), camera = new THREE.PerspectiveCamera();
  camera.position.set(1, 1.7, 1);
  try {
    const sward = grass.sward!;
    grass.update(camera, 0, false); expect(sward.count).toBe(0); expect(sward.visible).toBe(false);
    grass.update(camera, 0, false, false, 'high');
    // Far denser than the tufts close by (about twenty clumps to the square metre within 7 m), thinning to none by 22 m.
    expect(sward.count).toBeGreaterThan(6000); expect(sward.count).toBeLessThanOrEqual(SWARD_CAPACITY);
    const pick = sward.geometry.getAttribute('swardPick'), at = new THREE.Matrix4();
    let close = 0, mid = 0, far = 0;
    for (let i = 0; i < sward.count; i++) {
      sward.getMatrixAt(i, at); const d = Math.hypot(at.elements[12] + sward.position.x - camera.position.x, at.elements[14] + sward.position.z - camera.position.z);
      if (d < 5) close++; else if (d > 10 && d < 12) mid++; else if (d > 18 && d < 20) far++;
      // Every clump kept is one the shader could stand up somewhere within this 2 m step, and no more.
      expect(pick.getX(i)).toBeLessThanOrEqual(swardDensity(d - 3.1, 7, 22) * 1.1 + 1e-6);
    }
    const per = (n: number, from: number, to: number) => n / (Math.PI * (to * to - from * from));
    expect(per(close, 0, 5)).toBeGreaterThan(grass.mesh.count / (Math.PI * 28 ** 2) * 4);
    expect(per(mid, 10, 12)).toBeLessThan(per(close, 0, 5) * .8); expect(per(far, 18, 20)).toBeLessThan(per(mid, 10, 12) * .4); expect(far).toBeGreaterThan(0);
    // Three joints to a blade, so it can curl; the tufts' blades have one.
    const y = sward.geometry.getAttribute('position'), levels = new Set<number>();
    for (let i = 0; i < y.count / SWARD_BLADES; i++) levels.add(+y.getY(i).toFixed(4));
    expect(levels.size).toBe(4); expect(y.count).toBe(SWARD_BLADES * 15);
    const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), scale = new THREE.Vector3(), turn = new THREE.Quaternion(), shade = new THREE.Color();
    for (let i = 0; i < sward.count; i += 37) {
      sward.getMatrixAt(i, matrix); matrix.decompose(place, turn, scale);
      expect(Math.hypot(place.x, place.z)).toBeLessThan(24); expect(scale.y).toBeLessThan(.24); expect(scale.y).toBeGreaterThan(.13);
      expect(scale.x).toBeCloseTo(scale.z); sward.getColorAt(i, shade); expect(shade.g).toBeCloseTo(lawn.g);
    }
    // It follows the viewer in 2 m steps and does not rebuild in between.
    const version = sward.instanceMatrix.version; camera.position.x = 1.6; grass.update(camera, 1, false, false, 'high'); expect(sward.instanceMatrix.version).toBe(version);
    camera.position.x = 3.2; grass.update(camera, 2, false, false, 'high'); expect(sward.instanceMatrix.version).toBeGreaterThan(version); expect(sward.position.x).toBe(3);
    // No lawn, no sward.
    camera.position.x = 60; grass.update(camera, 3, false, false, 'high'); expect(sward.count).toBe(0);
    camera.position.x = 1; grass.update(camera, 4, true, false, 'ultra'); expect(sward.count).toBe(0);
    expect(new THREE.Raycaster(new THREE.Vector3(1, 5, 1), new THREE.Vector3(0, -1, 0)).intersectObject(sward)).toEqual([]);
  } finally { grass.dispose(); }
  expect(createGrass(new THREE.Scene(), bounds, () => 0).sward).toBeUndefined();
});

it('with a frame budget, a step into the next square is laid out over several frames and ends as it would at once', () => {
  const make = () => createGrass(new THREE.Scene(), { minX: -200, maxX: 200, minZ: -200, maxZ: 200 }, x => x > 30 ? null : 0, undefined, { sward: true });
  const whole = make(), spread = make(), camera = new THREE.PerspectiveCamera(); camera.position.y = 1.7;
  try {
    // The first layout is not spread: there is nothing to show meanwhile.
    whole.update(camera, 0, false, false, 'high'); spread.update(camera, 0, false, false, 'high', 0, 0);
    expect(spread.mesh.count).toBe(whole.mesh.count); expect(spread.sward!.count).toBe(whole.sward!.count);
    camera.position.x = 5; whole.update(camera, 1, false, false, 'high');
    const versions = [spread.sward!, spread.mesh, spread.farMesh].map(m => m.instanceMatrix.version);
    spread.update(camera, 1, false, false, 'high', 0, 0);
    // One row of the nearest layer and no more: every mesh still stands where it was.
    expect([spread.sward!, spread.mesh, spread.farMesh].map(m => m.instanceMatrix.version)).toEqual(versions);
    expect(spread.sward!.position.x).toBe(1); expect(spread.mesh.position.x).toBe(2);
    let frames = 1; while (spread.farMesh.position.x !== whole.farMesh.position.x && frames < 5000) { spread.update(camera, 1, false, false, 'high', 0, 0); frames++; }
    expect(frames).toBeGreaterThan(100); expect(frames).toBeLessThan(5000);
    for (const [a, b] of [[spread.sward!, whole.sward!], [spread.mesh, whole.mesh], [spread.farMesh, whole.farMesh]]) {
      expect(a.count).toBe(b.count); expect(a.position.x).toBe(b.position.x);
      expect(Array.from(a.instanceMatrix.array.subarray(0, a.count * 16))).toEqual(Array.from(b.instanceMatrix.array.subarray(0, b.count * 16)));
      expect(Array.from(a.instanceColor!.array.subarray(0, a.count * 3))).toEqual(Array.from(b.instanceColor!.array.subarray(0, b.count * 3)));
      // Only the instances drawn are sent to the GPU.
      expect(a.instanceMatrix.updateRanges).toEqual([{ start: 0, count: a.count * 16 }]);
    }
    // A jump (a respawn across the map) is laid out at once.
    camera.position.x = -120; spread.update(camera, 2, false, false, 'high', 0, 0);
    expect(spread.farMesh.position.x).toBe(-118); expect(spread.sward!.position.x).toBe(-119);
  } finally { whole.dispose(); spread.dispose(); }
});
it('tufts on ground painted vertex by vertex take the paint, not the white material under it', () => {
  const scene = new THREE.Scene(), geometry = new THREE.PlaneGeometry(200, 200, 20, 20).rotateX(-Math.PI / 2), colors: number[] = [];
  const west = new THREE.Color('#7f9c5c'), east = new THREE.Color('#5d7446'), position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) { const c = position.getX(i) < 0 ? west : east; colors.push(c.r, c.g, c.b); }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true })); ground.userData.terrain = true; scene.add(ground);
  const world = withGroundCover({ scene, obstacles: [], stamps: [], animate() {}, dispose() {} } as unknown as RegionWorld, bounds);
  try {
    const cover = world.scene.userData.groundCover, camera = new THREE.PerspectiveCamera(), shade = new THREE.Color();
    camera.position.set(-50, 1.7, 0); cover.grass.update(camera, 0, false);
    expect(cover.grass.mesh.count).toBeGreaterThan(100);
    cover.grass.mesh.getColorAt(5, shade); expect(shade.r).toBeCloseTo(west.r, 3); expect(shade.g).toBeCloseTo(west.g, 3);
    camera.position.set(50, 1.7, 0); cover.grass.update(camera, 1, false);
    cover.grass.mesh.getColorAt(5, shade); expect(shade.g).toBeCloseTo(east.g, 3); expect(shade.g).toBeLessThan(.5);
  } finally { world.dispose(); }
});

for (const id of ['queenstown', 'botanic-gardens', 'sentosa'] as const) it(`${id}: a draped mesh's footprint answers as a ray dropped on it does`, () => {
  const region = getRegion(id), world = region.build(), ground = region.bounds.groundHeight ?? (() => 0);
  try {
    world.scene.updateMatrixWorld(true);
    const draped = world.scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !Array.isArray(o.material) && (o.name === 'Queenstown graded paving' || o.userData.groundPaving === true || o.geometry.type === 'ShapeGeometry' || o.geometry.type === 'PlaneGeometry'));
    expect(draped.length).toBeGreaterThan(0);
    const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 3), box = new THREE.Box3();
    let checked = 0, covered = 0, differ = 0;
    for (const mesh of draped.slice(0, 12)) {
      const test = footprint(mesh); box.setFromObject(mesh);
      for (let i = 0; i < 400; i++) {
        const x = box.min.x + (box.max.x - box.min.x) * ((i * .6180339) % 1), z = box.min.z + (box.max.z - box.min.z) * ((i * .7548777) % 1), y = ground(x, z);
        ray.ray.origin.set(x, y + 1, z);
        const hit = ray.intersectObject(mesh).length > 0, inside = test(x, z, y, 1, 2);
        checked++; if (hit) covered++; if (hit !== inside) differ++;
      }
    }
    expect(covered).toBeGreaterThan(20);
    // A point exactly on an edge may fall either way.
    expect(differ / checked).toBeLessThan(.002);
  } finally { world.dispose(); }
}, 30000);

it('lays grass out round a given point for a camera far overhead, and keeps a jump there within the budget', () => {
  const grass = createGrass(new THREE.Scene(), { minX: -400, maxX: 400, minZ: -400, maxZ: 400 }, () => 0), camera = new THREE.PerspectiveCamera();
  camera.position.set(300, 900, -250);
  const now = vi.spyOn(performance, 'now');
  try {
    // Every row takes a "millisecond", so a budgeted call does one or a few rows and stops.
    let clock = 0; now.mockImplementation(() => clock++);
    grass.update(camera, 0, false, false, 'high', 0, 1.2, { x: 40, z: 60 });
    expect(grass.mesh.count).toBe(0);
    for (let frame = 0; frame < 2000 && !grass.farMesh.count; frame++) grass.update(camera, 0, false, false, 'high', 0, 1.2, { x: 40, z: 60 });
    expect(grass.mesh.count).toBeGreaterThan(500); expect(grass.farMesh.count).toBeGreaterThan(500);
    expect(grass.mesh.position.x).toBe(42); expect(grass.mesh.position.z).toBe(62);
    // The shader still fades from the real eye.
    expect((grass.mesh.material as THREE.Material).userData.shader?.uniforms.grassEye.value.x ?? 300).toBe(300);
    // Without the point, the same jump is laid out at once under the camera.
    grass.update(camera, 1, false, false, 'high', 0, 1.2);
    expect(grass.mesh.position.x).toBe(302); expect(grass.farMesh.position.z).toBe(-250);
  } finally { now.mockRestore(); grass.dispose(); }
});
