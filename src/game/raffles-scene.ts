import { walkableBox } from './walkable-box';
import { roundMetalBars } from './metal-bar';
import { treePart, batchTrees, animateTrees } from './tree-wind';
import { captureFoliageDrift } from './ambient-drift';
import * as THREE from 'three';
import { type VerticalRoute } from './vertical-routes';
import { withVerticalPlaces, type VerticalPlace } from './vertical-places';
import { RAFFLES_STAMPS } from '../data/region-stamps.ts';
import type { Obstacle } from './raffles-collision';
import { createDistrictWater } from './water';
import { districtLook } from './district-look';
import { createStageKit, stageTree } from './stage-props';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { planRibbon, smoothPlanLine, type PlanPoint } from './level-plan';
import { createPlantKit } from './plant-models';
import type { PlantSpecies } from './plant-species';
import { FIVE_FOOT_WAY, insideRafflesWater, onRafflesDeck, RAFFLES_ALLEY_ROOF, RAFFLES_BOARDWALK, RAFFLES_DECKS, RAFFLES_FAR_EAST_COURT, RAFFLES_EXTENT, RAFFLES_FULLERTON, RAFFLES_GREENS, RAFFLES_SLANT_TOWERS, RAFFLES_TEMPLE, RAFFLES_LAND, RAFFLES_LANDING, RAFFLES_PIER, RAFFLES_ROADS, RAFFLES_ROWS, RAFFLES_SHORE, RAFFLES_WALKS, rafflesRoadLine, rafflesWaterRows, rowPoint, shoreDistance, stations, type ShophouseRow } from './raffles-layout';
import { RAFFLES_BOUNDS } from './raffles-collision';

export const RAFFLES_SPAWN = { x: 0, z: 52, yaw: 0 };
export { RAFFLES_STAMPS } from '../data/region-stamps.ts';
const roadPoints=(road:typeof RAFFLES_ROADS[number])=>rafflesRoadLine(road,3).map(([x,z])=>({x:Math.round(Math.max(-286,Math.min(286,x))*10)/10,z:Math.round(z*10)/10}));
/** Every street is a bent ribbon from the built layout; nothing of the old grid is left. */
export const RAFFLES_MAP_ROADS = RAFFLES_ROADS.map(road=>({points:roadPoints(road)}));

/** Street-view-informed, compressed playable composition, not a surveyed reconstruction. */
export const RAFFLES_VERTICAL_ROUTES: VerticalRoute[] = [];
export const RAFFLES_VERTICAL_PLACES: VerticalPlace[] = [{
  id:'market-podiums',name:'Market Street office podium and retail arcade',
  note:'Two existing sealed tower bases become occupied arcade floors surrounding internal voids. Upper office towers retain their silhouette; the connecting retail galleries are authored compressed circulation.',
  floors:[
    ...[{x:-27,z:91,w:54,d:45,hole:24},{x:39,z:94,w:28,d:44,hole:12}].flatMap((b,i)=>[6,11].flatMap(y=>[
      {id:`${i}-${y}-west`,x:b.x-(b.w+b.hole)/4,z:b.z,y,width:(b.w-b.hole)/2,depth:b.d,color:'#c7ccca'},
      {id:`${i}-${y}-east`,x:b.x+(b.w+b.hole)/4,z:b.z,y,width:(b.w-b.hole)/2,depth:b.d,color:'#c7ccca'},
      {id:`${i}-${y}-north`,x:b.x,z:b.z-(b.d+20)/4,y,width:b.hole,depth:(b.d-20)/2,color:'#b6bbaa'},
      {id:`${i}-${y}-south`,x:b.x,z:b.z+(b.d+20)/4,y,width:b.hole,depth:(b.d-20)/2,color:'#b6bbaa'},
    ])),
    {id:'retail-link',x:12.5,z:109,y:6,width:25,depth:8,color:'#a8b6b4'},
    {id:'upper-link',x:12.5,z:77,y:11,width:25,depth:8,color:'#bac0b7'},
  ],
  connections:[
    ...[[-27,91],[39,94]].flatMap(([x,z],i)=>[
      {id:`${i}-street-ascent`,from:{x:x-3,y:0,z:z-10},to:{x:x-3,y:6,z:z+10},width:3.5,stairs:true},
      {id:`${i}-upper-ascent`,from:{x:x+3,y:6,z:z+10},to:{x:x+3,y:11,z:z-10},width:3.5,stairs:true},
    ]),
  ],
  fixtures:[
    ...[0,6,11].flatMap(y=>[
      {x:-48,y:y+1.5,z:91,width:7,height:3,depth:1,color:'#557481'},
      {x:-6,y:y+1.5,z:91,width:7,height:3,depth:1,color:'#557481'},
      {x:-27,y:y+.6,z:110,width:6,height:1.2,depth:2,color:'#78916c'},
      {x:39,y:y+.6,z:112,width:4,height:1.2,depth:1.5,color:'#78916c'},
    ]),
  ],
}];

export function buildRafflesScene() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#b8d1da'); scene.fog = new THREE.Fog('#b8d1da', 280, 750);
  scene.userData.districtLook = districtLook('city', '#b8d1da');
  scene.add(new THREE.HemisphereLight('#f1f8ff', '#787366', 1.8));
  const sun = new THREE.DirectionalLight('#fff1dd', 2); sun.position.set(-110, 190, 100); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 180, bottom: -180, far: 540 }); sun.shadow.normalBias = 0.22; scene.add(sun);
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], textures: THREE.Texture[] = [], obstacles: Obstacle[] = [];
  const geo = <T extends THREE.BufferGeometry>(g: T) => { geometries.push(g); return g; };
  const mat = (color: string) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.76 }); materials.push(m); return m; };
  const unit = geo(new THREE.BoxGeometry(1, 1, 1)), crownGeo = geo(new THREE.IcosahedronGeometry(1, 1));
  const stone = mat('#b8b9b5'), pale = mat('#dadbd4'), glass = mat('#54717c'), blue = mat('#72909c'), dark = mat('#38474b');
  const paving = mat('#b8b1a3'), asphalt = mat('#575d60'), white = mat('#e9e7d8'), red = mat('#a94f49'), terra = mat('#bf8062');
  const grass = mat('#8e9d70'), leaf = mat('#4d7243'), wood = mat('#80654d'), orange = mat('#f0a044'), water = createDistrictWater('#598e9b', { sun: sun.position, background: scene.background as THREE.Color });
  materials.push(water);
  glass.roughness=0.28;glass.metalness=0.25;blue.roughness=0.34;blue.metalness=0.18;
  const glazingLight=mat('#90a7ad'),iron=mat('#36594a'),tileDark=mat('#965d48'),silver=mat('#b8c0c0');silver.roughness=0.24;silver.metalness=0.7;silver.envMapIntensity=1.4;roundMetalBars(silver);
  const cylinderGeo=geo(new THREE.CylinderGeometry(1,1,1,10));
  function cylinder(x:number,y:number,z:number,r:number,h:number,material:THREE.Material){const m=new THREE.Mesh(cylinderGeo,material);m.position.set(x,y,z);m.scale.set(r,h,r);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
  function box(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, parent: THREE.Object3D = scene, shadow = false) {
    const m = new THREE.Mesh(unit, material); m.position.set(x,y,z); m.scale.set(w,h,d); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  function solid(x: number,z: number,w: number,d: number) { obstacles.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2}); }
  function beam(a:THREE.Vector3,b:THREE.Vector3,r:number,material:THREE.Material){const m=cylinder(0,0,0,r,a.distanceTo(b),material);m.position.copy(a).add(b).multiplyScalar(0.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());return m;}
  // Each sign is its own draw (its own lettering); they sit together under one part of the scene.
  const signs=new THREE.Group();signs.name='Lettered signs';scene.add(signs);
  function sign(text: string,x: number,y: number,z: number,w=16,h=2,color='#235749') {
    // Built with or without a canvas, as scene-kit's sign is: the panel is cover, the lettering is optional.
    const material=new THREE.MeshBasicMaterial();materials.push(material);
    const canvas=typeof document==='undefined'?null:document.createElement('canvas'),ctx=canvas?.getContext('2d');
    if(canvas&&ctx){
      canvas.width=768;canvas.height=128;ctx.fillStyle=color;ctx.fillRect(0,0,768,128);ctx.fillStyle='#fff9e8';ctx.font='bold 54px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,66,740);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);material.map=texture;
    }else material.color.set(color);
    const panel=new THREE.Mesh(geo(new THREE.PlaneGeometry(w,h)),material);panel.position.set(x,y,z);signs.add(panel);return panel;
  }
  // The ground is cut to the shore, so the quay has a wall with the river below it. Ground and collision read one line (raffles-layout).
  const shapeOf=(outline:readonly PlanPoint[])=>{const shape=new THREE.Shape();outline.forEach((q,i)=>i?shape.lineTo(q[0],-q[1]):shape.moveTo(q[0],-q[1]));shape.closePath();return shape;};
  {const land=new THREE.Mesh(geo(new THREE.ExtrudeGeometry(shapeOf(RAFFLES_LAND),{depth:2.4,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,-2.504,0)),paving);land.receiveShadow=true;scene.add(land);}
  // Inland the paving is still the plain slab it was, a hair above the cut ground: the ground cover and the street props read a slab.
  box(-30,-0.6,96.5,540,1,361,paving);
  box(0,-0.95,(RAFFLES_EXTENT.minZ-82)/2,RAFFLES_EXTENT.maxX-RAFFLES_EXTENT.minX,0.15,-82-RAFFLES_EXTENT.minZ,water);box((240+RAFFLES_EXTENT.maxX)/2,-0.95,45,RAFFLES_EXTENT.maxX-240,0.15,254,water);
  // New district loop connects old streets without altering the original walk/drive routes.
  // Plaza tiles, terraced grass beds and broad pedestrian approaches.
  box(4,0.13,-25,115,0.25,137,pale);
  for(let x=-49;x<60;x+=8)box(x,0.28,-25,0.17,0.02,137,stone);
  for(let z=-90;z<42;z+=8)box(4,0.28,z,115,0.02,0.17,stone);
  // Focused paving image: smaller rectangular granite courses, not enormous square slabs.
  const paverWarm=mat('#aaa9a1'),paverCool=mat('#a5adb0');
  for(let z=-88;z<40;z+=4)for(let x=-48;x<57;x+=6){if(Math.abs(x-28)<13&&z>-58&&z<-10||Math.abs(x+28)<13&&z>-58&&z<-10)continue;if((Math.round(x/6)+Math.round(z/4))%4===0)box(x,0.296,z,5.94,0.012,3.94,z%8===0?paverWarm:paverCool);}
  for(const x of [-28,28]) {
    obstacles.push(walkableBox(box(x,0.36,-33,22,0.55,44,stone)));
    obstacles.push(walkableBox(box(x,0.68,-33,20,0.1,42,grass)));
  }
  function tree(x:number,z:number,h=8) {treePart(box(x,h/2,z,0.6,h,0.6,wood,scene,true),x,0,z,h);solid(x,z,0.8,0.8);for(let i=0;i<3;i++){const m=new THREE.Mesh(crownGeo,leaf);m.position.set(x+(i-1)*1.7,h+i%2,z);m.scale.set(3.6,2.5,3.5);m.castShadow=true;scene.add(m);treePart(m,x,0,z,h,1);}}
  for(const x of [-28,28])for(const z of [-48,-19])tree(x,z,7);
  // Paired MRT pavilions: red pitched canopies, low glass walls and recognizable station signs.
  for(const x of [-34,34]) {box(x,1.4,22,12,2.8,7,dark);solid(x,22,12,7);box(x,2,25.6,10,1.5,0.12,glass);for(const side of [-1,1]){const r=box(x+side*3.15,3.9,22,7,0.3,9,red,scene,true);r.rotation.z=-side*0.4;}sign('NS26 / EW14',x,2.8,26.6,11,1.1,'#944740');}
  sign('RAFFLES PLACE',51,2.4,31,7,0.9);
  for(const x of [48.5,53.5]) {box(x,1.2,30.9,0.14,2.4,0.14,dark);solid(x,30.9,0.2,0.2);}
  // Facade rhythms derived from square/Market references: cool glass, pale ribs, deep lobbies.
  function tower(x:number,z:number,w:number,d:number,h:number,style:number,label:string) {
    const shell=style%2?blue:glass, opened=x===-27||x===39;
    box(x,opened?(h+23)/2:h/2+6,z,w,opened?h-11:h,d,shell,scene,true);
    if (!opened) {box(x,3,z,w+4,6,d+4,dark,scene,true);solid(x,z,w+4,d+4);}
    else scene.userData.traversalObstacles=[...(scene.userData.traversalObstacles??[]),{minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY:17,maxY:h+6}];
    for(let y=opened?18:9;y<h+6;y+=4.5){box(x,y,z+d/2+0.15,w,0.3,0.25,stone);box(x,y,z-d/2-0.15,w,0.3,0.25,stone);box(x-w/2-0.15,y,z,0.25,0.3,d,stone);box(x+w/2+0.15,y,z,0.25,0.3,d,stone);}
    for(let dx=-w/2;dx<=w/2;dx+=style===2?3:7)for(const side of [-1,1])box(x+dx,h/2+6,z+side*(d/2+0.3),style===2?0.65:0.3,h,0.45,pale);
    for(let dz=-d/2;dz<=d/2;dz+=7)for(const side of [-1,1])box(x+side*(w/2+0.3),h/2+6,z+dz,0.45,h,0.35,stone);
    box(x,h+7,z,w+1,2,d+1,pale);box(x,h+11,z,w*0.65,6,d*0.65,stone);
    // Focused skyline/glazing references: differentiated crowns and alternating reflected panes.
    if(style===1){box(x,h+16,z,w*0.48,5,d*0.48,glass);for(const side of [-1,1])box(x+side*w*0.3,h+15,z,0.7,10,d*0.68,silver);}
    else if(style===2){for(let n=0;n<3;n++)box(x,h+13+n*2,z,w*(0.61-n*0.12),1.5,d*(0.61-n*0.12),n%2?glass:pale);}
    else for(const side of [-1,1])box(x+side*w*0.3,h+10,z,1,5,d*0.7,silver);
    for(let y=12;y<h;y+=13.5)for(let dx=-w/2+4;dx<w/2-3;dx+=7)if((Math.round(dx)+Math.round(y))%3===0)box(x+dx,y,z+d/2+0.18,5.8,3.9,0.08,glazingLight);
    if (!opened) box(x,6.3,z+d/2+4,w+5,0.5,8,pale,scene,true);
    for(const dx of [-w/2+2,w/2-2]){cylinder(x+dx,3,z+d/2+6,0.4,6,pale);solid(x+dx,z+d/2+6,0.8,0.8);}
    if (!opened) { box(x,0.5,z+d/2+0.2,w,1,0.6,dark);for(let dx=-w/2+4;dx<w/2;dx+=6){box(x+dx,3,z+d/2+2.15,0.18,5.7,0.2,silver);box(x+dx+2,3,z+d/2+2.12,3.7,5.6,0.12,glass);}
    }
    sign(label,x,5,z+d/2+4.3,w-3,1.7,'#3d5058');
  }
  tower(-120,-48,55,64,122,2,'ONE RAFFLES');tower(124,-42,55,72,150,1,'BATTERY ROAD');
  tower(-120,88,53,57,112,0,'CECIL STREET');tower(121,94,51,51,95,2,'MARKET STREET');
  tower(-27,91,54,45,156,2,'CITY TOWER');tower(39,94,28,44,103,1,'THE ARCADE');
  // The bank tower behind Boat Quay, on its own block between Circular Road and Chulia Street.
  tower(-196,-6,34,36,88,1,'CHULIA STREET');
  // Human-scale arcade frontages decorate the existing partitions, with
  // clear circulation retained on either side and no additional solid volume.
  const arcadeLight=mat('#eee6cb');arcadeLight.emissive.set('#ded8bd');arcadeLight.emissiveIntensity=.6;
  for (const y of [0,6,11]) for (const x of [-48,-6]) for (const side of [-1,1]) {
    const z=91+side*.53;
    box(x-1.55,y+1.45,z,2.5,2.35,.07,glazingLight);
    box(x+1.65,y+1.2,z,1.35,2.4,.07,dark);
    for (const dx of [-2.87,-.23,.91,2.38]) box(x+dx,y+1.24,z+side*.04,.1,2.5,.08,silver);
    for (const dy of [.2,2.48]) box(x-1.55,y+dy,z+side*.04,2.7,.09,.08,silver);
    box(x-1.55,y+1.38,z+side*.04,.08,2.3,.08,silver);
    box(x+1.18,y+1.1,z+side*.11,.07,.4,.08,pale);
    const label=sign(x===-48?'COFFEE / DELI':'SERVICES / OFFICE',x,y+2.77,z+side*.08,6,.38,'#324e59');
    if(label && side<0)label.rotation.y=Math.PI;
    box(x,y+.1,z,6.9,.16,.06,stone);
  }
  for(const y of [6,11])for(const x of [-46,-8,29,49])for(const z of [79,103])box(x,y+4.66,z,.28,.06,7,arcadeLight);
  // Larger southern/western financial district: clear streets around every block.
  // The bay side's two towers stand on street blocks behind the quay road, not on the old east road.
  tower(200,-20,46,36,118,2,'COLLYER QUAY');
  tower(204,48,46,20,84,0,'OCEAN TOWER');
  // Low-rise heritage arcade on the west and green market court on the south.
  box(-216,7,87,47,14,53,pale,scene,true);solid(-216,87,47,53);
  for(const z of [61,113]) {box(-216,4,z,48,0.5,8,terra);for(let x=-238;x<-193;x+=7){box(x,2,z+3.5,0.65,4,0.65,pale);solid(x,z+3.5,0.7,0.7);box(x,9,z,3,3.5,0.2,dark);}}
  sign('CROSS STREET',-216,5.8,114,35,1.6,'#7b6150');
  // church-expansion frames: white plaster, colorful opening shutters and cafe awnings.
  const shutterColors=[red,blue,orange];
  const archGeo=geo(new THREE.TorusGeometry(1.85,0.13,5,16,Math.PI));
  for(let n=0;n<6;n++){const x=-235+n*7.5;for(const y of [7.6,11.2]){
    box(x,y,114,3.2,2.5,0.2,glass);box(x,y+1.4,114.2,4.4,0.3,0.3,pale);
    for(const side of [-1,1]){const shutter=box(x+side*2,y,114.5,1,2.6,0.15,shutterColors[n%3]);shutter.rotation.y=side*0.55;}
    box(x,y-1.3,114.5,4,0.2,0.6,pale);
    if(y>10){const arch=new THREE.Mesh(archGeo,shutterColors[n%3]);arch.position.set(x,y+1.1,114.35);scene.add(arch);}
    for(const dx of [-1.2,-0.4,0.4,1.2])box(x+dx,y-0.8,114.75,0.12,0.8,0.12,pale);
    for(const side of [-1,1])for(let dy=-1;dy<=1;dy+=0.28)box(x+side*2,y+dy,114.65,0.8,0.08,0.15,stone);
  }const awning=box(x,4.5,116,7.3,0.18,5,dark);awning.rotation.x=0.08;obstacles.push(walkableBox(box(x,1,119,2.5,0.15,1.6,wood)));}
  const eaveGeo=geo(new THREE.CylinderGeometry(0.19,0.19,2,8));
  for(let x=-240;x<-192;x+=0.55){const tile=new THREE.Mesh(eaveGeo,iron);tile.position.set(x,4.9,114.9);tile.rotation.x=Math.PI/2;scene.add(tile);}
  const umbrellaGeo=geo(new THREE.ConeGeometry(0.42,2.4,6));
  for(let x=-237;x<-194;x+=7.5){cylinder(x,1.8,120.5,0.09,3.6,dark);const umbrella=new THREE.Mesh(umbrellaGeo,blue);umbrella.position.set(x,2.8,120.5);scene.add(umbrella);solid(x,120.5,0.9,0.9);}
  for(const x of [-139,-94])for(const z of [163,193])tree(x,z,7);
  for(let x=-134;x<-96;x+=9){obstacles.push(walkableBox(box(x,0.7,199,4,0.2,1.1,wood)));}
  // Market hall silhouette is an authored interpretation; reference review refines details.
  box(0,0.15,183,112,0.3,66,pale);
  for(const x of [-48,48])for(let z=161;z<=205;z+=11){box(x,3.5,z,0.6,7,0.6,dark);solid(x,z,0.7,0.7);}
  // Match the roof surface to its tile courses: the previous surface sat four
  // units below its ridge trim, leaving the detailing visibly suspended.
  const marketPitch = 0.16, marketRidge = 13.15;
  for(const side of [-1,1]){
    const roof=box(side*25,marketRidge-25*Math.tan(marketPitch),183,54/Math.cos(marketPitch),0.35,58,terra,scene,true);
    roof.rotation.z=-side*marketPitch;
  }
  // robinson-expansion-0: terracotta market roof, pale scalloped fascia, green ironwork.
  // Small tile courses follow the actual pitched roof plane, with a raised central cap.
  for(let x=-51;x<=51;x+=1.4)box(x,13.34-Math.abs(x)*Math.tan(0.16),183,0.12,0.13,57,tileDark);
  // Raised ventilator roof and open louver band visible in market-gable.jpg.
  for(const side of [-1,1]) {
    box(side*7.7,13.35,183,0.2,1.7,56,dark);
    for(let z=156;z<=210;z+=2)box(side*7.85,13.35,z,0.16,1.65,0.13,iron);
    const cap=box(side*4,14.55-4*Math.tan(marketPitch),183,9/Math.cos(marketPitch),0.25,59,terra,scene,true);
    cap.rotation.z=-side*marketPitch;
    for(let z=154;z<=212;z+=1.5)beam(new THREE.Vector3(0,14.7,z),new THREE.Vector3(side*8.5,13.33,z),0.045,tileDark);
  }
  for(let x=-49;x<=49;x+=2.8)for(const z of [154,212]){
    const y=marketRidge-Math.abs(x)*Math.tan(marketPitch);
    beam(new THREE.Vector3(x,y-0.25,z),new THREE.Vector3(x+Math.sign(x)*1.2,y-1.25,z),0.065,iron);
  }
  const scallopShape=new THREE.Shape();scallopShape.moveTo(-0.45,0);scallopShape.lineTo(0.45,0);scallopShape.lineTo(0.3,-0.45);scallopShape.quadraticCurveTo(0,-0.85,-0.3,-0.45);scallopShape.closePath();
  const scallopGeo=geo(new THREE.ExtrudeGeometry(scallopShape,{depth:0.15,bevelEnabled:false,curveSegments:4}));
  for(let x=-51;x<=51;x+=1.05){const m=new THREE.Mesh(scallopGeo,pale);m.position.set(x,13.1-Math.abs(x)*Math.tan(0.16),212.3);scene.add(m);}
  for(const side of [-1,1]){const beam=box(side*25,marketRidge-25*Math.tan(marketPitch)-0.35,212,53,0.35,0.35,leaf);beam.rotation.z=-side*0.16;}
  for(let n=0;n<11;n++){const angle=n*Math.PI/10;beam(new THREE.Vector3(0,6,212),new THREE.Vector3(Math.cos(angle)*6.6,6+Math.sin(angle)*6.6,212),0.09,iron);}
  for(const side of [-1,1])for(const z of [160,183,205])beam(new THREE.Vector3(side*48,5,z),new THREE.Vector3(side*40,8.5,z),0.16,iron);
  const marketPavers=[paverWarm,paverCool,mat('#bbb6aa'),mat('#aaa194')];for(let x=-50;x<50;x+=3)for(let z=154;z<213;z+=3)box(x,0.312,z,2.94,0.018,2.94,marketPavers[Math.abs(Math.round(x/3)*17+Math.round(z/3)*13+Math.round(x*z))%4]);
  box(0,13,183,9,9,9,pale,scene,true);solid(0,183,9,9);
  const clockGeo=geo(new THREE.CylinderGeometry(2.1,2.1,0.2,20));const clock=new THREE.Mesh(clockGeo,white);clock.rotation.x=Math.PI/2;clock.position.set(0,15,187.7);scene.add(clock);
  box(0,15.6,187.9,0.15,1.3,0.1,dark);box(0.55,15,187.9,1.2,0.15,0.1,dark);
  sign('MARKET HALL',0,6.1,212.2,20,1.6,'#735443');
  for(const x of [-32,-16,16,32])for(const z of [168,198]) {obstacles.push(walkableBox(box(x,0.9,z,3,0.2,2,terra)));box(x,0.45,z,0.3,0.9,0.3,dark);for(const dx of [-2.3,2.3]){obstacles.push(walkableBox(box(x+dx,0.55,z,0.8,0.15,0.8,wood)));}}
  // Keep the existing connector interior clear of the former overlapping tree.
  for(const x of [-280,280])for(let z=-103;z<247;z+=26)if(shoreDistance(x,z)>3)tree(x,z,7);
  for(let x=-236;x<246;x+=32)tree(x,258,6);
  // Red louvered gable motif observed at One Raffles Place entrance.
  const gable=new THREE.Shape();gable.moveTo(-15,0);gable.lineTo(0,17);gable.lineTo(15,0);gable.closePath();
  const gableMesh=new THREE.Mesh(geo(new THREE.ExtrudeGeometry(gable,{depth:0.5,bevelEnabled:false})),red);gableMesh.position.set(-120,6,-11);scene.add(gableMesh);
  for(let y=7;y<22;y+=0.7)box(-120,y,-10.4,(23-y)*1.75,0.13,0.18,stone);
  for(const side of [-1,1]){const edge=box(-120+side*7.5,14.5,-10.3,0.65,22.7,0.7,pale);edge.rotation.z=side*0.723;}
  // Fan palms and a planted wall from square-0/90; distinctive at pedestrian scale.
  const fanVertices:number[]=[];for(let i=0;i<18;i++){const a=-1.2+i*2.4/18,b=-1.2+(i+1)*2.4/18;fanVertices.push(0,0,0,Math.sin(a)*2.5,Math.cos(a)*2.5,i%2?0.15:-0.1,Math.sin(b)*2.5,Math.cos(b)*2.5,i%2?-0.1:0.15);}
  const fanGeo=geo(new THREE.BufferGeometry());fanGeo.setAttribute('position',new THREE.Float32BufferAttribute(fanVertices,3));fanGeo.computeVertexNormals();
  const fanGreen=mat('#3e7739');fanGreen.side=THREE.DoubleSide;
  for(const x of [-139,-101]){box(x,0.45,-5,5,0.9,5,stone);solid(x,-5,5,5);treePart(cylinder(x,2.2,-5,0.2,4.4,wood),x,0,-5,4.4);for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const frond=new THREE.Mesh(fanGeo,fanGreen);frond.position.set(x+Math.cos(a)*0.6,3.5+i%3*0.5,-5+Math.sin(a)*0.6);frond.rotation.set(0.9,a,0);frond.castShadow=true;scene.add(frond);treePart(frond,x,0,-5,4.4,1.8);}}
  box(39,9,70.7,27,11,0.7,leaf);
  for(let x=27;x<54;x+=3)for(let y=5;y<14;y+=3){const m=new THREE.Mesh(crownGeo,y%2?leaf:grass);m.position.set(x,y,71.4);m.scale.set(1.8,1.8,0.5);scene.add(m);}
  box(39,15,73,28,0.3,6,pale,scene,true);
  // Plaza sculpture silhouette and double-yellow curb paint seen in reviewed references.
  const sculptureGeo=geo(new THREE.TorusGeometry(2.2,0.28,6,28));
  for(let i=0;i<3;i++){const m=new THREE.Mesh(sculptureGeo,terra);m.position.set(45,3.8+i*1.2,-71);m.rotation.set(i*0.6,i*0.8,0.3);scene.add(m);}solid(45,-71,4.8,4.8);
  // Things that stand on the slant: a box turned on the spot, and its footprint as a convex outline.
  const turned=(x:number,y:number,z:number,w:number,h:number,d:number,yaw:number,material:THREE.Material,shadow=false)=>{const m=box(x,y,z,w,h,d,material,scene,shadow);m.rotation.y=yaw;return m;};
  const footprint=(corners:readonly PlanPoint[],maxY?:number)=>{const points=corners.map(([x,z])=>({x,z}));obstacles.push({minX:Math.min(...points.map(q=>q.x)),maxX:Math.max(...points.map(q=>q.x)),minZ:Math.min(...points.map(q=>q.z)),maxZ:Math.max(...points.map(q=>q.z)),footprint:points,...(maxY===undefined?{}:{minY:0,maxY})});};
  const overhead=(corners:readonly PlanPoint[],minY:number,maxY:number)=>{(scene.userData.traversalObstacles??=[]).push({minX:Math.min(...corners.map(q=>q[0])),maxX:Math.max(...corners.map(q=>q[0])),minZ:Math.min(...corners.map(q=>q[1])),maxZ:Math.max(...corners.map(q=>q[1])),minY,maxY});};
  // New planting is one of the island's own species (LEVEL-DESIGN principle 29), with a trunk that stops a bullet.
  const plants=createPlantKit({geometry:geo,material:m=>materials.push(m)});
  const shade=(species:PlantSpecies,x:number,z:number,height:number)=>{plants.place(species,scene,x,0,z,height);solid(x,z,0.9,0.9);};
  // Walks are laid flat on the paving, gathered into one piece so draws do not grow with them.
  {
    const walkStone=mat('#c9c0ad');walkStone.polygonOffset=true;walkStone.polygonOffsetFactor=-2;walkStone.polygonOffsetUnits=-8;
    const parts:THREE.BufferGeometry[]=RAFFLES_WALKS.map(walk=>{const part=new THREE.ShapeGeometry(shapeOf(planRibbon(smoothPlanLine(walk.path,false,6),walk.width))).rotateX(-Math.PI/2).translate(0,-0.01,0);return part.index?part.toNonIndexed():part;});
    {const C=RAFFLES_FAR_EAST_COURT,part=new THREE.ShapeGeometry(shapeOf([[C.minX,C.minZ],[C.maxX,C.minZ],[C.maxX,C.maxZ],[C.minX,C.maxZ]])).rotateX(-Math.PI/2).translate(0,-0.01,0);parts.push(part.index?part.toNonIndexed():part);}
    // Each row stands on an apron of the same stone, out past its five-foot way to where the café tables go.
    for(const row of RAFFLES_ROWS){const F=row.front*row.deep/2,part=new THREE.ShapeGeometry(shapeOf([[-row.long/2,-F],[row.long/2,-F],[row.long/2,F+row.front*4.5],[-row.long/2,F+row.front*4.5]].map(([u,v])=>rowPoint(row,u,v)))).rotateX(-Math.PI/2).translate(0,-0.01,0);parts.push(part.index?part.toNonIndexed():part);}
    // The streets' pavements are the same stone and join this piece below, so all of it is one draw.
    for(const road of RAFFLES_ROADS){const part=new THREE.ShapeGeometry(shapeOf(planRibbon(rafflesRoadLine(road),road.width+6))).rotateX(-Math.PI/2).translate(0,0.02,0);parts.push(part.index?part.toNonIndexed():part);}
    const mesh=new THREE.Mesh(geo(mergeGeometries(parts,false)!),walkStone);mesh.receiveShadow=true;scene.add(mesh);parts.forEach(part=>part.dispose());
  }
  // Shophouse rows: two storeys under a pitched tile roof, with the ground floor set back behind posts so the front
  // is a five-foot way to walk and fight under. The white house with green trim keeps the reviewed quay front.
  const shopColors=[mat('#c7957c'),mat('#d4c6a6'),mat('#9baea5'),mat('#c18675')];
  const quayWhite=mat('#eeeae1'),quayGreen=mat('#24775e'),quayRed=mat('#a3384d');
  function shophouses(row:ShophouseRow,index:number){
    const yaw=-row.turn*Math.PI/180,f=row.front,F=f*row.deep/2,B=-F,half=row.long/2,units=Math.max(2,Math.round(row.long/6)),wide=row.long/units;
    const put=(u:number,y:number,v:number,w:number,h:number,d:number,material:THREE.Material,shadow=false)=>{const [x,z]=rowPoint(row,u,v);return turned(x,y,z,w,h,d,yaw,material,shadow);};
    const quad=(u0:number,u1:number,v0:number,v1:number)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>rowPoint(row,u,v));
    footprint(quad(-half,half,Math.min(B,F-f*FIVE_FOOT_WAY),Math.max(B,F-f*FIVE_FOOT_WAY)));
    overhead(quad(-half,half,Math.min(F,F-f*FIVE_FOOT_WAY),Math.max(F,F-f*FIVE_FOOT_WAY)),4.2,10);
    // Nothing here ends flush against its neighbour: a build pass gives every coinciding surface one owner by cutting
    // pieces out of their batch, so units stop short of each other behind a party wall, and trims and roofs run the row.
    for(let i=0;i<=units;i++){const u=-half+wide*i;put(u,2.15,F-f*0.35,0.5,4.3,0.5,quayWhite);footprint(quad(u-0.3,u+0.3,F-f*0.35-0.3,F-f*0.35+0.3));put(u,7.9,0,0.4,7.3,row.deep+0.5,quayWhite);put(u,2.05,-f*FIVE_FOOT_WAY/2,0.4,4.7,row.deep-FIVE_FOOT_WAY+0.3,quayWhite);}
    put(0,4.42,F+f*0.1,row.long+0.2,0.3,0.3,pale);put(0,9.85,F+f*0.12,row.long+0.2,0.35,0.45,pale);put(0,3.75,F-f*(FIVE_FOOT_WAY-0.1),row.long-1,0.3,0.14,pale);
    for(const side of [-1,1]){const [x,z]=rowPoint(row,0,side*row.deep/4);const roof=box(x,11.15,z,row.long+0.3,0.3,(row.deep/2+0.7)/Math.cos(0.3),side===f?tileDark:terra,scene,true);roof.rotation.order='YXZ';roof.rotation.set(side*0.3,yaw,0);}
    for(let i=0;i<units;i++){
      const u=-half+wide*(i+0.5),refined=(i+index)%4===1,wall=refined?quayWhite:shopColors[(i+index*2)%4],body=wide-0.1;
      put(u,2.15,-f*FIVE_FOOT_WAY/2,body,4.3,row.deep-FIVE_FOOT_WAY,wall,true);put(u,7.1,0,body,5.8,row.deep,wall,true);
      put(u,1.9,F-f*(FIVE_FOOT_WAY-0.05),wide-1.5,3.2,0.12,dark);
      for(const du of [-wide/4,wide/4]){put(u+du,7.2,F+f*0.08,1.25,2.3,0.14,dark);for(const side of [-1,1])put(u+du+side*0.85,7.2,F+f*0.14,0.4,2.3,0.1,refined?quayGreen:shopColors[(i+index+1)%4]);for(let y=6.3;y<8.3;y+=0.5)put(u+du,y,F+f*0.17,1.2,0.07,0.08,quayWhite);}
      put(u,7,B-f*0.08,2,1.6,0.12,dark);put(u+wide/4,1.1,B-f*0.07,1.2,2.2,0.1,dark);put(u-wide/4,5,B-f*0.32,1,0.7,0.6,stone);
      if(i%2===index%2){const [x,z]=rowPoint(row,u,F+f*1);const awning=box(x,4,z,wide-0.5,0.14,2.2,i%4<2?quayRed:quayGreen);awning.rotation.order='YXZ';awning.rotation.set(-f*0.2,yaw,0);}
    }
    if(row.name){const [x,z]=rowPoint(row,0,F+f*0.3);sign(row.name,x,5.2,z,Math.min(row.long-6,18),1.1,'#765646').rotation.y=yaw+(f<0?Math.PI:0);}
  }
  RAFFLES_ROWS.forEach(shophouses);
  // The quay's edge: a stone kerb and an iron rail on the line the ground is cut to, open only where a deck goes out.
  const landing=RAFFLES_LANDING;
  const edge=stations(RAFFLES_SHORE,3).filter(p=>p.x>RAFFLES_BOUNDS.minX-6&&p.x<RAFFLES_BOUNDS.maxX+6&&p.z<RAFFLES_BOUNDS.maxZ);
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i];if(onRafflesDeck((a.x+b.x)/2,(a.z+b.z)/2,0.4))continue;
    // Land is on the right hand of the shore as it is listed, so the inland side is this normal.
    const length=Math.hypot(b.x-a.x,b.z-a.z),yaw=Math.atan2(-(b.z-a.z),b.x-a.x),ix=-(b.z-a.z)/length,iz=(b.x-a.x)/length,mx=(a.x+b.x)/2+ix*0.45,mz=(a.z+b.z)/2+iz*0.45;
    turned(mx,0.02,mz,length+0.1,0.26,0.7,yaw,stone);turned(mx,1.05,mz,length+0.1,0.1,0.1,yaw,dark);turned(mx,0.6,mz,length+0.1,0.06,0.06,yaw,dark);
    box(a.x+ix*0.45,0.6,a.z+iz*0.45,0.14,1.1,0.14,dark);
    footprint([[a.x,a.z],[b.x,b.z],[b.x+ix*0.8,b.z+iz*0.8],[a.x+ix*0.8,a.z+iz*0.8]],1.1);
  }
  // The water itself cannot be walked on, except under a deck.
  for(const row of rafflesWaterRows(RAFFLES_BOUNDS)){
    let parts=[row];
    for(const deck of RAFFLES_DECKS)parts=parts.flatMap(part=>part.maxZ<=deck.minZ||part.minZ>=deck.maxZ||part.maxX<=deck.minX||part.minX>=deck.maxX?[part]:[{...part,maxX:Math.min(part.maxX,deck.minX)},{...part,minX:Math.max(part.minX,deck.maxX)}]);
    for(const part of parts)if(part.maxX-part.minX>0.5)obstacles.push({...part,minY:0,maxY:0.2});
  }
  // Decks: timber at quay height, railed wherever an edge faces open water.
  for(const deck of RAFFLES_DECKS){
    const cx=(deck.minX+deck.maxX)/2,cz=(deck.minZ+deck.maxZ)/2,w=deck.maxX-deck.minX,d=deck.maxZ-deck.minZ;
    box(cx,-0.2,cz,w,0.4,d,wood,scene,true);
    for(let x=deck.minX+1;x<deck.maxX;x+=2)box(x,0.012,cz,0.06,0.02,d,dark);
    const sides:[number,number,number,number,number,number][]=[[deck.minX,deck.minZ,1,0,0,-1],[deck.minX,deck.maxZ,1,0,0,1],[deck.minX,deck.minZ,0,1,-1,0],[deck.maxX,deck.minZ,0,1,1,0]];
    for(const [x0,z0,dx,dz,ox,oz] of sides)for(let t=0,span=dx?w:d;t<span-0.01;t+=2){
      const step=Math.min(2,span-t),x=x0+dx*(t+step/2),z=z0+dz*(t+step/2);
      if(!insideRafflesWater(x+ox*0.6,z+oz*0.6)||onRafflesDeck(x+ox*0.6,z+oz*0.6))continue;
      box(x,1.05,z,dx?step:0.1,0.1,dz?step:0.1,dark);box(x,0.6,z,dx?step:0.06,0.06,dz?step:0.06,dark);box(x0+dx*t,0.6,z0+dz*t,0.14,1.2,0.14,dark);
      obstacles.push({minX:x-(dx?step/2:0.2),maxX:x+(dx?step/2:0.2),minZ:z-(dz?step/2:0.2),maxZ:z+(dz?step/2:0.2),minY:0,maxY:1.1});
    }
  }
  // River landing: benches that face the water, and its name over the way in.
  const landingSouth=landing.z+landing.depth/2;
  for(const dx of [-8,8]){obstacles.push(walkableBox(box(landing.x+dx,0.45,landing.z-1.5,3.4,0.2,1,wood)));for(const e of [-1.4,1.4])box(landing.x+dx+e,0.2,landing.z-1.5,0.2,0.4,0.8,dark);}
  sign('RIVER LANDING',landing.x,3.1,landingSouth+1.2,9,0.9,'#3d5058');for(const dx of [-4.2,4.2]){box(landing.x+dx,1.6,landingSouth+1.2,0.16,3.2,0.16,dark);solid(landing.x+dx,landingSouth+1.2,0.3,0.3);}
  // Quay furniture keeps to a band within two metres of the rail, so a lane stays clear between it and the house fronts:
  // mooring bollards, benches that face the water, lamps with paired lanterns, and shade trees where the quay widens.
  const fits=(x:number,z:number,room:number)=>!obstacles.some(o=>o.maxY!==0.2&&o.maxY!==1.1&&x>o.minX-room&&x<o.maxX+room&&z>o.minZ-room&&z<o.maxZ+room);
  stations(RAFFLES_SHORE,6).filter(p=>p.x>-284&&p.x<284&&p.z<240&&!onRafflesDeck(p.x,p.z,2)).forEach((p,i)=>{
    // Offsets are inland from the rail, at right angles to the shore; the shore runs west to east, so inland is south.
    const at=(d:number):[number,number]=>[p.x+Math.sin(p.yaw)*d,p.z+Math.cos(p.yaw)*d];
    if(i%2===0){const [x,z]=at(1.5);cylinder(x,0.35,z,0.28,0.7,dark);cylinder(x,0.74,z,0.36,0.1,dark);obstacles.push({minX:x-0.36,maxX:x+0.36,minZ:z-0.36,maxZ:z+0.36,minY:0,maxY:0.8});}
    if(i%4===1){const [x,z]=at(1.7);const seat=turned(x,0.5,z,3.2,0.16,0.9,p.yaw,wood),back=turned(x+Math.sin(p.yaw)*0.4,0.95,z+Math.cos(p.yaw)*0.4,3.2,0.7,0.12,p.yaw,wood);obstacles.push(walkableBox(seat),walkableBox(back));for(const e of [-1.3,1.3])turned(x+Math.cos(p.yaw)*e,0.21,z-Math.sin(p.yaw)*e,0.18,0.42,0.8,p.yaw,dark);}
    if(i%5===3){const [x,z]=at(1.4);box(x,2.6,z,0.2,5.2,0.2,dark);solid(x,z,0.3,0.3);for(const e of [-0.85,0.85]){turned(x+Math.cos(p.yaw)*e,4.8,z-Math.sin(p.yaw)*e,0.5,0.8,0.5,p.yaw,pale);turned(x+Math.cos(p.yaw)*e,5.3,z-Math.sin(p.yaw)*e,0.65,0.18,0.65,p.yaw,dark);}}
    if(i%7===5&&p.x>-86&&p.x<150){const [x,z]=at(4.6);if(fits(x,z,3))shade(p.x>60?'yellow-rain-tree':'rain-tree',x,z,9);}
  });
  // Circular Road: a tree where the street turns. The lanes between the rows are left clear.
  for(const [x,z] of [[-262,-64],[-222,-56],[-182,-50],[-150,-30],[-152,4]] as const)if(fits(x,z,2))shade('tembusu',x,z,8);
  // Bent streets: tarmac between two pavements, laid flat as ribbons, with a broken centre line.
  {
    const layer=(color:string,order:number)=>{const m=mat(color);m.polygonOffset=true;m.polygonOffsetFactor=-order;m.polygonOffsetUnits=-order*4;return m;};
    const tarmac=layer(`#${asphalt.color.getHexString()}`,5);
    const lay=(outlines:PlanPoint[][],material:THREE.Material,y:number)=>{const parts=outlines.map(outline=>{const part=new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI/2).translate(0,y,0);return part.index?part.toNonIndexed():part;});const mesh=new THREE.Mesh(geo(mergeGeometries(parts,false)!),material);mesh.receiveShadow=true;scene.add(mesh);parts.forEach(part=>part.dispose());};
    lay(RAFFLES_ROADS.map(road=>planRibbon(rafflesRoadLine(road),road.width)),tarmac,0.06);
    for(const road of RAFFLES_ROADS)stations(rafflesRoadLine(road),9,4).forEach(p=>turned(p.x,0.075,p.z,3.4,0.03,0.16,p.yaw,white));
  }
  // Fullerton: a stone block on the point, four storeys over a ground floor set back behind columns on every side.
  {
    const F=RAFFLES_FULLERTON,yaw=-F.turn*Math.PI/180,hl=F.long/2,hd=F.deep/2,c=F.colonnade,top=F.height,stoneF=mat('#cfc8b6'),stoneDark=mat('#b9b19d');
    const put=(u:number,y:number,v:number,w:number,h:number,d:number,material:THREE.Material,shadow=false)=>{const [x,z]=rowPoint(F,u,v);return turned(x,y,z,w,h,d,yaw,material,shadow);};
    const quad=(u0:number,u1:number,v0:number,v1:number)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>rowPoint(F,u,v));
    put(0,F.storey/2+0.1,0,F.long-2*c,F.storey+0.2,F.deep-2*c,stoneDark);footprint(quad(-hl+c,hl-c,-hd+c,hd-c));
    put(0,(F.storey+top)/2,0,F.long,top-F.storey,F.deep,stoneF,true);overhead(quad(-hl,hl,-hd,hd),F.storey,top);
    put(0,F.storey+0.3,0,F.long+0.8,0.6,F.deep+0.8,pale);put(0,top+0.4,0,F.long+1.4,0.8,F.deep+1.4,pale,true);put(0,top+2,0,F.long-8,2.4,F.deep-8,stoneF,true);
    const column=(u:number,v:number)=>{const [x,z]=rowPoint(F,u,v);cylinder(x,F.storey/2+0.1,z,0.6,F.storey+0.2,pale);box(x,0.3,z,1.5,0.6,1.5,stoneDark).rotation.y=yaw;footprint(quad(u-0.6,u+0.6,v-0.6,v+0.6));};
    for(let i=0,n=Math.round((F.long-1.6)/4.2);i<=n;i++)for(const v of [-hd+0.8,hd-0.8])column(-hl+0.8+(F.long-1.6)*i/n,v);
    for(let i=1,n=Math.round((F.deep-1.6)/4.2);i<n;i++)for(const u of [-hl+0.8,hl-0.8])column(u,-hd+0.8+(F.deep-1.6)*i/n);
    for(let y=F.storey+3;y<top-1;y+=5){
      for(let u=-hl+3;u<=hl-3;u+=3.6)for(const side of [-1,1]){put(u,y,side*(hd+0.06),1.6,3,0.12,dark);put(u,y-1.8,side*(hd+0.14),2,0.2,0.3,pale);}
      for(let v=-hd+3;v<=hd-3;v+=3.6)for(const side of [-1,1]){put(side*(hl+0.06),y,v,0.12,3,1.6,dark);put(side*(hl+0.14),y-1.8,v,0.3,0.2,2,pale);}
    }
    for(let u=-hl+c+3;u<=hl-c-3;u+=6)for(const side of [-1,1])put(u,2.3,side*(hd-c+0.06),2.4,4.6,0.12,dark);
    for(const side of [-1,1])put(side*(hl-c+0.06),2.3,0,0.12,4.6,5,dark);
    // A stepped gable over the river front, and a flagpole: the outline is a low, wide block, unlike the glass towers.
    [[16,0.9,1.6],[11,0.8,2.45],[6,0.7,3.2]].forEach(([w,h,y])=>put(0,top+y,-hd-0.1,w,h,1,pale));
    {const [x,z]=rowPoint(F,0,0);cylinder(x,top+7.2,z,0.12,8,dark);box(x+1.1,top+10.4,z,2,1.2,0.06,red);}
    {const [x,z]=rowPoint(F,0,hd+0.2);sign('FULLERTON',x,F.storey+1.6,z,14,1.5,'#6c6351').rotation.y=yaw;}
    scene.userData.landmarks=[...(scene.userData.landmarks??[]),{id:'fullerton',name:'Fullerton',x:F.x,z:F.z}];
  }
  // Clifford Pier: a hall of white arches under a red roof, out over the bay. Open at the quay end and down both
  // sides, with a ticket kiosk and benches inside for cover, and a boardwalk off its south side.
  {
    const P=RAFFLES_PIER,cx=(P.minX+P.maxX)/2,cz=(P.minZ+P.maxZ)/2,d=P.maxZ-P.minZ,w=P.maxX-P.minX,half=d/2-0.8,pitch=Math.atan((P.ridge-P.eaves)/(d/2+1));
    const archGeo=geo(new THREE.TorusGeometry(half,0.24,6,22,Math.PI));
    for(let x=P.minX+1.5;x<=P.maxX-1;x+=6.2){
      for(const side of [-1,1]){box(x,P.eaves/2,cz+side*half,0.7,P.eaves,0.7,quayWhite);solid(x,cz+side*half,0.7,0.7);}
      const arch=new THREE.Mesh(archGeo,quayWhite);arch.position.set(x,P.ridge-0.7-half,cz);arch.rotation.y=Math.PI/2;arch.castShadow=true;scene.add(arch);
      box(x,P.eaves+0.1,cz,0.3,0.3,d-1.6,quayWhite);
    }
    for(const side of [-1,1]){const roof=box(cx,(P.eaves+P.ridge)/2+0.25,cz+side*(d/4+0.5),w+2,0.3,(d/2+1)/Math.cos(pitch),terra,scene,true);roof.rotation.x=side*pitch;box(cx,P.eaves+0.2,cz+side*half,w+1,0.5,0.5,quayWhite);}
    box(cx,P.ridge+0.35,cz,w+2,0.5,1.2,tileDark);(scene.userData.traversalObstacles??=[]).push({minX:P.minX-1,maxX:P.maxX+1,minZ:P.minZ-1,maxZ:P.maxZ+1,minY:P.eaves,maxY:P.ridge+0.6});
    for(const x of [P.minX-0.4,P.maxX+0.4])box(x,P.eaves+0.7,cz,0.4,1.4,d,quayWhite);
    sign('CLIFFORD PIER',P.minX-0.7,P.eaves+0.7,cz,12,1.1,'#7a3a34').rotation.y=-Math.PI/2;
    box(cx-4,1.4,cz-6,4,2.8,3,quayWhite);box(cx-4,3,cz-6,4.6,0.3,3.6,quayRed);box(cx-4,1.7,cz-4.44,2.6,1.2,0.1,dark);solid(cx-4,cz-6,4,3);
    for(const [x,z] of [[cx+6,cz+7.4],[cx-9,cz+7.4],[cx+9,cz-7.4]] as const){obstacles.push(walkableBox(box(x,0.5,z,3.4,0.16,0.9,wood)),walkableBox(box(x,0.95,z+(z>cz?0.4:-0.4),3.4,0.7,0.12,wood)));for(const e of [-1.4,1.4])box(x+e,0.21,z,0.18,0.42,0.8,dark);}
    for(const [x,z] of [[cx+2,cz-7],[cx+3.4,cz-7.2],[cx+2.6,cz-5.7]] as const){box(x,0.55,z,1.2,1.1,1.2,wood,scene,true);obstacles.push({minX:x-0.6,maxX:x+0.6,minZ:z-0.6,maxZ:z+0.6,minY:0,maxY:1.1});}
    const B=RAFFLES_BOARDWALK;for(const x of [B.minX+1,B.maxX-1]){box(x,2.2,B.maxZ-1,0.18,4.4,0.18,dark);box(x,4.5,B.maxZ-1,0.5,0.5,0.5,pale);solid(x,B.maxZ-1,0.3,0.3);}
    scene.userData.landmarks=[...(scene.userData.landmarks??[]),{id:'clifford-pier',name:'Clifford Pier',x:cx,z:cz}];
  }
  // Change Alley's roofed stretch: a glazed roof on ribs between the two rows, so the passage is covered from end to end.
  {
    const R=RAFFLES_ALLEY_ROOF,cx=(R.minX+R.maxX)/2,cz=(R.minZ+R.maxZ)/2;
    box(cx,R.height,cz,R.maxX-R.minX,0.2,R.maxZ-R.minZ+1,glazingLight);for(let x=R.minX+1;x<=R.maxX;x+=5)box(x,R.height+0.25,cz,0.3,0.5,R.maxZ-R.minZ+1.4,pale);
    for(const z of [R.minZ,R.maxZ])box(cx,R.height-0.3,z,R.maxX-R.minX,0.5,0.4,pale);
    (scene.userData.traversalObstacles??=[]).push({minX:R.minX,maxX:R.maxX,minZ:R.minZ,maxZ:R.maxZ,minY:R.height-0.2,maxY:R.height+0.5});
    for(const x of [R.minX+22,R.maxX-16]){obstacles.push(walkableBox(box(x,0.5,cz,3.2,0.16,0.9,wood)));for(const e of [-1.3,1.3])box(x+e,0.21,cz,0.18,0.42,0.8,dark);box(x+4,0.6,cz,1.5,1.2,1.5,pale);box(x+4,1.4,cz,1.4,0.7,1.4,leaf);solid(x+4,cz,1.5,1.5);}
  }
  // Far East Square's court: paving between the two rows, a tree at each end and planters for cover.
  {
    const C=RAFFLES_FAR_EAST_COURT;
    for(const [x,z] of [[C.minX+6,C.minZ+8],[C.maxX-8,C.maxZ-8]] as const)if(fits(x,z,2))shade('tembusu',x,z,8);
    for(const [x,z] of [[C.minX+14,C.maxZ-10],[C.maxX-16,C.minZ+12],[(C.minX+C.maxX)/2,(C.minZ+C.maxZ)/2+2]] as const){box(x,0.55,z,3,1.1,1.4,pale);box(x,1.3,z,2.8,0.5,1.2,leaf);obstacles.push({minX:x-1.5,maxX:x+1.5,minZ:z-0.7,maxZ:z+0.7,minY:0,maxY:1.5});}
  }
  // Greens: grass where the city keeps it (LEVEL-DESIGN principle 28), one piece, with the island's own trees on it.
  {
    const turf=mat('#8e9d70');turf.polygonOffset=true;turf.polygonOffsetFactor=-1;turf.polygonOffsetUnits=-4;
    const parts=RAFFLES_GREENS.map(green=>{const part=new THREE.ShapeGeometry(shapeOf(smoothPlanLine(green.outline,true,5))).rotateX(-Math.PI/2).translate(0,0.03,0);return part.index?part.toNonIndexed():part;});
    const mesh=new THREE.Mesh(geo(mergeGeometries(parts,false)!),turf);mesh.receiveShadow=true;scene.add(mesh);parts.forEach(part=>part.dispose());
    for(const green of RAFFLES_GREENS)for(const [x,z,species,height] of green.trees)if(fits(x,z,2))shade(species,x,z,height);
    for(const [x,z,yaw] of [[-262,214,0.4],[-238,236,-0.3],[-226,196,1.2],[244,206,0.5],[262,182,-0.9],[226,232,0.2]] as const){const seat=turned(x,0.5,z,3.2,0.16,0.9,yaw,wood);obstacles.push(walkableBox(seat));for(const e of [-1.3,1.3])turned(x+Math.cos(yaw)*e,0.21,z-Math.sin(yaw)*e,0.18,0.42,0.8,yaw,dark);}
  }
  // Towers on the slant: each stands on a street block with its ground floor set back behind columns, so there is a
  // covered walk under it on every side.
  function slantTower(tower:typeof RAFFLES_SLANT_TOWERS[number],index:number){
    const {long:w,deep:d,height:h,turn}=tower,yaw=-turn*Math.PI/180,shell=index%2?blue:glass,base=7,inset=3.2;
    const put=(u:number,y:number,v:number,ww:number,hh:number,dd:number,material:THREE.Material,shadow=false)=>{const [x,z]=rowPoint(tower,u,v);return turned(x,y,z,ww,hh,dd,yaw,material,shadow);};
    const quad=(u0:number,u1:number,v0:number,v1:number)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>rowPoint(tower,u,v));
    put(0,base/2+0.1,0,w-2*inset,base+0.2,d-2*inset,dark,true);footprint(quad(-w/2+inset,w/2-inset,-d/2+inset,d/2-inset));
    put(0,base+h/2,0,w,h,d,shell,true);overhead(quad(-w/2,w/2,-d/2,d/2),base,base+h);
    put(0,base+0.25,0,w+0.8,0.5,d+0.8,pale);
    for(const [u,v] of [[-w/2+0.9,-d/2+0.9],[0,-d/2+0.9],[w/2-0.9,-d/2+0.9],[-w/2+0.9,d/2-0.9],[0,d/2-0.9],[w/2-0.9,d/2-0.9],[-w/2+0.9,0],[w/2-0.9,0]]){const [x,z]=rowPoint(tower,u,v);cylinder(x,base/2+0.1,z,0.55,base+0.2,pale);footprint(quad(u-0.55,u+0.55,v-0.55,v+0.55));}
    for(let y=base+4.5;y<base+h;y+=4.5)for(const side of [-1,1]){put(0,y,side*(d/2+0.15),w,0.3,0.25,stone);put(side*(w/2+0.15),y,0,0.25,0.3,d,stone);}
    for(let u=-w/2;u<=w/2;u+=index%2?3.5:7)for(const side of [-1,1])put(u,base+h/2,side*(d/2+0.3),0.3,h,0.45,pale);
    put(0,base+h+1,0,w+1,2,d+1,pale);put(0,base+h+5,0,w*0.65,6,d*0.65,stone);
    for(const side of [-1,1])put(0,2.6,side*(d/2-inset+0.08),w-2*inset-3,4.6,0.12,glass);
    {const [x,z]=rowPoint(tower,0,d/2+0.5);sign(tower.name,x,base+1.4,z,Math.min(w-6,18),1.5,'#3d5058').rotation.y=yaw;}
  }
  RAFFLES_SLANT_TOWERS.forEach(slantTower);
  // Trees and planters in the lanes between the slanted towers, clear of both streets.
  {
    const offRoad=(x:number,z:number)=>RAFFLES_ROADS.every(road=>{const line=rafflesRoadLine(road,3);for(let i=1;i<line.length;i++){const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));if(Math.hypot(x-ax-dx*t,z-az-dz*t)<road.width/2+4)return false;}return true;});
    for(const [x,z,species] of [[176,136,'yellow-rain-tree'],[198,150,'tembusu'],[150,176,'tembusu'],[172,186,'yellow-rain-tree'],[134,170,'rain-tree'],[130,204,'tembusu'],[198,108,'rain-tree'],[222,114,'yellow-rain-tree']] as const)if(fits(x,z,2.5)&&offRoad(x,z))shade(species,x,z,9);
    for(const [x,z] of [[186,140],[162,182],[140,186],[206,160]] as const)if(fits(x,z,1.5)&&offRoad(x,z)){box(x,0.6,z,1.5,1.2,1.5,pale);box(x,1.4,z,1.4,0.7,1.4,leaf);solid(x,z,1.5,1.5);}
  }
  // The temple on Telok Ayer Street: red walls under two green tiled roofs with upturned eaves, in a walled court
  // with a gate on the lane and a second gap on its north side.
  {
    const T=RAFFLES_TEMPLE,cx=(T.hall.minX+T.hall.maxX)/2,cz=(T.hall.minZ+T.hall.maxZ)/2,w=T.hall.maxX-T.hall.minX,d=T.hall.maxZ-T.hall.minZ,C=T.court;
    box(cx,2.6,cz,w,5.2,d,red);solid(cx,cz,w,d);box(cx,0.25,cz,w+2,0.5,d+2,stone);
    for(const [y,grow,rise] of [[5.6,3,1.5],[8.2,-3,1.8]] as const){
      box(cx,y-0.5,cz,w+grow-3,1.1,d+grow-3,red);
      for(const side of [-1,1]){const roof=box(cx,y+rise/2,cz+side*(d+grow)/4,w+grow,0.3,((d+grow)/2+0.4)/Math.cos(0.42),iron);roof.rotation.x=side*0.42;
        for(const end of [-1,1]){const tip=box(cx+end*(w+grow)/2,y+0.5,cz+side*((d+grow)/2-0.6),2.6,0.3,2.2,iron);tip.rotation.set(side*0.2,0,end*0.5);}}
      box(cx,y+rise+0.15,cz,w+grow+0.6,0.4,0.7,orange);
    }
    box(cx,2,T.hall.maxZ+0.08,3,4,0.12,dark);for(const dx of [-2.6,2.6]){box(cx+dx,2.3,T.hall.maxZ+0.3,0.5,4.6,0.5,orange);box(cx+dx*2.2,0.7,T.hall.maxZ+2.4,1.1,1.4,1.6,stone);obstacles.push({minX:cx+dx*2.2-0.55,maxX:cx+dx*2.2+0.55,minZ:T.hall.maxZ+1.6,maxZ:T.hall.maxZ+3.2,minY:0,maxY:1.4});}
    sign('THIAN HOCK KENG',cx,4.6,T.hall.maxZ+0.2,8,0.9,'#7a3a34');
    // The court wall, open at the gate on its east side and at a gap in its north side.
    const wall=(x0:number,z0:number,x1:number,z1:number)=>{const mx=(x0+x1)/2,mz=(z0+z1)/2,lx=Math.abs(x1-x0)+0.5,lz=Math.abs(z1-z0)+0.5;box(mx,1.2,mz,lx,2.4,lz,red);box(mx,2.55,mz,lx+0.4,0.3,lz+0.4,iron);obstacles.push({minX:mx-lx/2,maxX:mx+lx/2,minZ:mz-lz/2,maxZ:mz+lz/2,minY:0,maxY:2.7});};
    wall(C.minX,C.minZ,C.minX,C.maxZ);wall(C.minX,C.maxZ,C.maxX,C.maxZ);wall(C.maxX,C.minZ,C.maxX,T.gateZ-2.5);wall(C.maxX,T.gateZ+2.5,C.maxX,C.maxZ);wall(C.minX,C.minZ,T.gapX-2.5,C.minZ);wall(T.gapX+2.5,C.minZ,C.maxX,C.minZ);
    cylinder(cx,0.7,T.hall.maxZ+5,0.8,1.4,dark);obstacles.push({minX:cx-0.8,maxX:cx+0.8,minZ:T.hall.maxZ+4.2,maxZ:T.hall.maxZ+5.8,minY:0,maxY:1.4});
    scene.userData.landmarks=[...(scene.userData.landmarks??[]),{id:'temple',name:'Thian Hock Keng',x:cx,z:cz}];
  }
  // The bay promenade: shade trees between the rail's furniture and the quay road.
  stations(RAFFLES_SHORE,15).filter(p=>p.x>236&&p.z>-52&&p.z<126&&!onRafflesDeck(p.x,p.z,7)).forEach(p=>{const x=p.x+Math.sin(p.yaw)*5.5,z=p.z+Math.cos(p.yaw)*5.5;if(fits(x,z,2))shade('yellow-rain-tree',x,z,8);});
  for(const x of [-56,61])for(const z of [-75,0,67,121])tree(x,z,6);
  // Benches, waste bins, hydrants, bicycle stands and a few parked delivery vans.
  for(const x of [-51,54])for(const z of [-65,-10,17]){
    obstacles.push(walkableBox(box(x,0.8,z,3.6,0.22,1.1,wood)), walkableBox(box(x,1.25,z-0.5,3.6,0.8,0.12,wood)));
    for(const dx of [-1.3,1.3])box(x+dx,0.4,z,0.2,0.8,0.8,dark);
  }
  for(const x of [-156,156])for(const z of [-25,65]){if(x<0&&z<0)continue;box(x,0.7,z,0.9,1.4,0.9,dark);solid(x,z,1,1);box(x-2,0.55,z,0.3,1.1,0.3,red);}
  for(let i=0;i<5;i++){box(97+i*2,0.55,61.5,0.12,1.1,1.4,stone);solid(97+i*2,61.5,0.2,1.4);}
  const pedestrians:THREE.Group[]=[];const skin=mat('#b18c71');
  for(let i=0;i<12;i++){const p=new THREE.Group();box(0,1.1,0,0.5,0.7,0.35,i%2?white:blue,p);box(0,1.7,0,0.33,0.35,0.33,skin,p);for(const x of [-0.16,0.16])box(x,0.4,0,0.16,0.8,0.18,dark,p);p.position.set(-58+(i%2)*120,0,-80+Math.floor(i/2)*20);scene.add(p);pedestrians.push(p);}
  const car=new THREE.Group();scene.add(car);box(0,0.7,0,1.8,0.65,3.4,blue,car,true);box(0,1.18,0.1,1.5,0.62,1.65,glass,car);box(0,1.51,0.1,1.6,0.13,1.85,pale,car);box(0,0.65,-1.74,1.55,0.2,0.08,white,car);
  const wheelGeo=geo(new THREE.CylinderGeometry(0.36,0.36,0.24,10));for(const x of [-0.94,0.94])for(const z of [-1.05,1.05]){const wheel=new THREE.Mesh(wheelGeo,dark);wheel.rotation.z=Math.PI/2;wheel.position.set(x,0.38,z);car.add(wheel);}car.visible=false;
  const stampGeo=geo(new THREE.TorusGeometry(1.15,0.16,5,20));const stamps=RAFFLES_STAMPS.map(p=>{const m=new THREE.Mesh(stampGeo,orange);m.position.set(p.x,2.2,p.z);scene.add(m);return m;});
  scene.userData.referenceFeatures=['square-0','battery-90','boat-quay-270','cecil-180'];scene.userData.authoredMeshCount=scene.children.filter(c=>c instanceof THREE.Mesh).length;
  scene.userData.qualityFeatures=['folded-fan-palms','granite-paver-courses','arched-shutter-trim','market-tile-courses','scalloped-market-fascia','market-fan-ironwork','fullerton-colonnade','pier-arched-trusses','differentiated-tower-crowns','temple-double-eave'];
  scene.userData.materialContrast={glassRoughness:glass.roughness,stoneRoughness:stone.roughness,silverMetalness:silver.metalness};
  captureFoliageDrift(scene);
  const batches=new Map<string,THREE.Mesh[]>(),instances=batchTrees(scene,geo,m=>materials.push(m));
  for(const c of [...scene.children]){if(!(c instanceof THREE.Mesh)||c instanceof THREE.InstancedMesh||Array.isArray(c.material)||stamps.includes(c))continue;const key=`${c.geometry.uuid}:${c.material.uuid}:${c.castShadow}:${c.receiveShadow}`;const batch=batches.get(key)??[];batch.push(c);batches.set(key,batch);}
  for(const batch of batches.values()){if(batch.length<2)continue;const m=new THREE.InstancedMesh(batch[0].geometry,batch[0].material,batch.length);m.castShadow=batch[0].castShadow;m.receiveShadow=batch[0].receiveShadow;batch.forEach((b,i)=>{b.updateMatrix();m.setMatrixAt(i,b.matrix);scene.remove(b);});m.computeBoundingSphere();scene.add(m);instances.push(m);}
  // Levolution (docs/LEVOLUTION.md): a rain tree at the west edge of the central spine comes down east across it, north of the square's ring.
  const stageKit=createStageKit({scene,obstacles,geometries,materials});
  stageTree(stageKit,'square-tree',-12,-45,Math.PI/2,14);
  // Boat Quay: a tree behind the quay's row comes down south across Circular Road. Change Alley: one in the open
  // stretch by the Ocean tower comes down west along the passage.
  stageTree(stageKit,'quay-tree',-232,-70,0,12);stageTree(stageKit,'alley-tree',186,27,-Math.PI/2,12);
  return withVerticalPlaces({scene,obstacles,car,stamps,animate(time:number){animateTrees(scene,time);water.userData.setTime(time);stamps.forEach((s,i)=>{s.rotation.y=time*0.7;s.position.y=2.2+Math.sin(time*2+i)*0.2;});pedestrians.forEach((p,i)=>{p.position.z=-90+((time*1.1+i*19)%112);p.rotation.y=i%2?0:Math.PI;});},dispose(){instances.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());sun.shadow.dispose();}}, RAFFLES_VERTICAL_PLACES);
}
