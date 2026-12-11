import { roundMetalBars } from './metal-bar';
import { treePart, batchTrees, animateTrees } from './tree-wind';
import { createPalmKit } from './palm-models';
import { withMarinaInteriors } from './marina-interiors';
import { filterThinDetail } from './thin-detail';
import { buildMerlionModel } from './merlion-model';
import { withBuildingLifts } from './building-lift-scene';
import { MARINA_LANDMARK_PLACES, MARINA_LIFTS } from './marina-landmarks';
import { MARINA_LAYOUT_SCALE as S, marinaPoint, marinaBounds } from './marina-layout';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { instanceStaticMeshes } from './static-instances';
import { type VerticalRoute } from './vertical-routes';
import { withVerticalPlaces, type VerticalPlace } from './vertical-places';
import { MARINA_STAMPS } from '../data/region-stamps.ts';
import type { Obstacle } from './marina-collision';
import { createWaterMaterial } from './water';
import { captureRainReceivers } from './rain-receivers';
import { MARINA_GARDEN_PAVILIONS, MARINA_GARDEN_WALLS, MARINA_GARDEN_KIOSKS } from './marina-combat';
import { buildMarinaCamp } from './marina-camp';
import { marinaWaterObstacles, MARINA_CAMP_COVER, MARINA_ISLET } from './marina-water';
import { MARINA_HELIX, MARINA_ESPLANADE, MARINA_LAWN } from './marina-routes';
import { marinaHelixAt } from './marina-helix';
import { MARINA_LOOK } from './district-look';
import { captureFoliageDrift, registerFoliageDrift } from './ambient-drift';
import { BAND, BAY, DETAIL, RAIL, SHAPE_FREEFORM_ZONES, SLAB, STOREY, snap, snapFootprint, snapModuleBox } from './block-module';
import { createStageKit, stageTree } from './stage-props';
import { MARINA_RIVER, MARINA_WEST_ROADS } from './marina-river';
import { MARINA_BASIN } from './marina-basin';
import { buildMarinaWestBank } from './marina-west-bank';

export const MARINA_SPAWN = marinaPoint({ x: -44, z: 67, yaw: -0.82 });
// Authoring scale 0.54: SkyPark 340 × 38m, elevation 200m (Arup/MBS).
// The compact district applies a further uniform scale to the authored scene.
const AUTHORED_LANDMARKS = { towerHeight: 108, skyParkLength: 183.6, skyParkWidth: 20.52, museumHeight: 32.4 };
/**
 * The bay is a basin, not a painted floor: quay walls drop from the promenade
 * to a bed three metres down, and the water stands a little below the quay
 * edge, as it does at a real seawall. The surface is what shots and the eye
 * meet; the bed is what you see through it when looking down.
 */
const AUTHORED_BAY = { minX: -80, maxX: 80, minZ: -90, maxZ: 50, surface: -0.4, bed: -3 };
/** The straight roads, in authored units. West of the bay the rings gave way to the two curved streets in
 * marina-river.ts, so the inner ring is three sides and the outer ring stops at the south-west and north-east. */
const AUTHORED_ROADS = [
  { points: [{ x: -97, z: -112 }, { x: 103, z: -112 }, { x: 103, z: 94 }, { x: -103, z: 94 }] },
  { points: [{ x: 103, z: -218 }, { x: 238, z: -218 }, { x: 238, z: 164 }, { x: -310, z: 164 }] },
  { points: [{ x: -103, z: 94 }, { x: -103, z: 164 }] },
  { points: [{ x: 103, z: 94 }, { x: 103, z: 164 }] },
  { points: [{ x: 103, z: -112 }, { x: 103, z: -218 }] },
  { points: [{ x: 103, z: -295 }, { x: 350, z: -295 }, { x: 350, z: 252 }, { x: -310, z: 252 }, { x: -310, z: 164 }] },
  { points: [{ x: 238, z: 164 }, { x: 350, z: 164 }] },
  { points: [{ x: 103, z: -218 }, { x: 103, z: -295 }] },
  { points: [{ x: 0, z: 164 }, { x: 0, z: 252 }] },
];
export const MARINA_LANDMARKS = { towerHeight:108*S, skyParkLength:183.6*S, skyParkWidth:20.52*S, museumHeight:32.4*S };
export const MARINA_BAY = { ...marinaBounds(AUTHORED_BAY), surface:AUTHORED_BAY.surface*S, bed:AUTHORED_BAY.bed*S };
export const MARINA_MAP_ROADS = [...AUTHORED_ROADS.map(r => ({ points:r.points.map(marinaPoint) })), ...MARINA_WEST_ROADS];
export { MARINA_STAMPS } from '../data/region-stamps.ts';

/** Authored, compressed game map. Photos inform the promenade; geometry is not surveyed. */
export const MARINA_VERTICAL_ROUTES: VerticalRoute[] = [];
const AUTHORED_PLACES: VerticalPlace[] = [{
  id:'southern-civic-roofscape',name:'Southern civic galleries and roof gardens',
  note:'The existing southern arcade buildings become occupied ground rooms, first-floor galleries and linked roof gardens. Inspired by the district’s civic landscape, not a surveyed Marina Barrage reconstruction.',
  floors:[
    ...[-185,-133,-81,67,119,171].flatMap((x,i)=>[
      {id:`gallery-${i}`,x,z:201,y:5,width:40,depth:24,color:'#d4cec0'},
      {id:`roof-garden-${i}`,x,z:201,y:10.8,width:40,depth:24,color:'#8d9d71'},
    ]),
    ...[-159,-107,93,145].flatMap((x,i)=>[
      {id:`lower-court-link-${i}`,x,z:213,y:5,width:12,depth:8,color:'#cfcec3'},
      {id:`roof-court-link-${i}`,x,z:189,y:10.8,width:12,depth:8,color:'#8d9d71'},
    ]),
  ],
  connections:[
    ...[-185,-81,67,171].map((x,i)=>({id:`promenade-stair-${i}`,from:{x,y:0,z:237},to:{x,y:5,z:213},width:6,stairs:true})),
    ...[-159,-107,93,145].map((x,i)=>({id:`garden-stair-${i}`,from:{x,y:5,z:209},to:{x,y:10.8,z:193},width:5,stairs:true})),
  ],
  fixtures:[
    ...[-185,-133,-81,67,119,171].flatMap(x=>[
      ...[-1,1].flatMap(side=>[0,5].map(y=>({x:x+side*10,y:y+1.7,z:199,width:1,height:3.4,depth:11,color:'#d5d1bf'}))),
      {x,y:6.7,z:189.4,width:34,height:3.4,depth:.8,color:'#94a9a8'},
      ...[-1,1].flatMap(side=>[
        {x:x+side*11,y:11.05,z:201,width:7,height:.5,depth:4,color:'#bdbaa7'},
        {x:x+side*11,y:11.4,z:200,width:7,height:1.2,depth:2,color:'#bdbaa7'},
      ]),
    ]),
  ],
}];

// Keep the connecting galleries wide enough for full-size pedestrians and
// corner columns after compaction, including space to approach the stairs.
export const MARINA_VERTICAL_PLACES: VerticalPlace[] = AUTHORED_PLACES.map(p => ({ ...p,
  floors:p.floors.map(f => ({ ...marinaPoint(f), y:f.y*S, width:f.width*S, depth:f.id.startsWith('lower-court-link') ? 7.2 : f.id.startsWith('roof-court-link') ? 6 : f.depth*S })),
  connections:p.connections.map(c => ({ ...c, from:{...marinaPoint(c.from),y:c.from.y*S,z:c.from.z*S+(c.id.startsWith('garden-stair')?.6:0)}, to:{...marinaPoint(c.to),y:c.to.y*S,z:c.to.z*S+(c.id.startsWith('garden-stair')?.6:0)}, width:c.width*S })),
  fixtures:p.fixtures?.map(f => ({ ...marinaPoint(f), y:f.y*S, width:f.width*S, height:f.height*S, depth:f.depth*S })),
}));

export function buildMarinaScene(options: { batchFlyer?: boolean } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#a8cde8');
  // The trial district for the deliberate look: gradient sky, haze, baked indirect light and grade.
  scene.userData.districtLook = MARINA_LOOK;
  scene.fog = new THREE.Fog('#b8cfdf', 290, 850);
  scene.add(new THREE.HemisphereLight('#e4efff', '#71746e', 1.65));
  const sun = new THREE.DirectionalLight('#fff5e7', 2.1);
  sun.position.set(-120, 190, 90); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -405, right: 405, top: 370, bottom: -370, near: 1, far: 850 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.3; scene.add(sun);
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [];
  const instances: THREE.InstancedMesh[] = [];
  const qualityDetails = { esplanadeSunshades: 0, wheelCapsules: 0, conservatoryGlazingSegments: 0, sandsMullions: 0 };
  const obstacles: Obstacle[] = [{ minX: -80, maxX: 80, minZ: -90, maxZ: 50, maxY: 2 }]; // stands in for the bay until its water patches replace it
  const geo = <T extends THREE.BufferGeometry>(g: T) => { geometries.push(g); return g; };
  const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra }); materials.push(material); return material;
  };
  const boxGeo = geo(new THREE.BoxGeometry(1, 1, 1));
  const cream = mat('#cbc9c1'), pale = mat('#efefeb'), glass = mat('#6287ab', { roughness: 0.3, metalness: 0.08 }), dark = mat('#424e53');
  const sand = mat('#92938f'), road = mat('#45494c'), white = mat('#eeeeea'), leaf = mat('#316c35'), trunk = mat('#83776a');
  const orange = mat('#ed8e42'), mint = mat('#5dafa6');
  const water = createWaterMaterial({ deep: '#1d4750', shallow: '#3d7c84', sky: '#8db6d4', horizon: '#557788', sun: sun.position, clarity: 0.55, choppiness: 0.9 });
  materials.push(water);
  const steel = roundMetalBars(mat('#a6afb2', { roughness: 0.24, metalness: 0.7, envMapIntensity: 1.4 })), wood = mat('#766257'), hedge = mat('#466b2d');
  const detail = (source: THREE.MeshStandardMaterial, width: number, backing?: THREE.Color) => {
    const material = filterThinDetail(source, width * S, backing); materials.push(material); return material;
  };
  const frontBand = detail(steel, .09, glass.color), frontFrame = detail(steel, .1, glass.color);
  const rearBand = detail(pale, .12, glass.color), rearFrame = detail(pale, .13, glass.color);
  const collider = (x: number, z: number, w: number, d: number, maxY = 6.8) => obstacles.push({ maxY, minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  function box(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, parent: THREE.Object3D = scene, shadow = false) {
    const mesh = new THREE.Mesh(boxGeo, material); mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
    mesh.castShadow = shadow; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function beam(from: THREE.Vector3, to: THREE.Vector3, width: number, material: THREE.Material, parent: THREE.Object3D = scene) {
    const middle = from.clone().add(to).multiplyScalar(0.5);
    const mesh = box(middle.x, middle.y, middle.z, width, from.distanceTo(to), width, material, parent, true);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()); return mesh;
  }
  // Unique curved members (Shoppes roof arches, conservatory ribs) share one
  // merged draw per material instead of one draw per tube.
  const curved = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const curvedMembers = (material: THREE.Material) => { const list = curved.get(material) ?? []; curved.set(material, list); return list; };
  // Curved steel authored after compaction, already in world metres.
  const curvedMembersWorld: THREE.BufferGeometry[] = [], forecourt = mat('#9c9d97');
  // Ground and the sand apron are laid round the basin rather than across it,
  // so looking down into the bay shows its bed and walls, not a lawn.
  const bay = AUTHORED_BAY;
  const grass = mat('#687d4e');
  // West of the bay the ground is the paved city laid by marina-west-bank, with the river cut through it,
  // so the lawn and the sand apron stop at its edge (world x -44 north of the bay).
  const westEdge = -44 / S;
  // The south lawn stops at the west bank's paving too (world x -56.4, as far south as z 106).
  const paved = { x: -94, z: 106 / S };
  // Round the bowl the ground is the bay apron, also laid by marina-west-bank: paving out to world x 53 on the
  // east and z 39.5 on the south. The lawns and the sand start at its edge.
  const apron = { x: 53 / S, z: 39.5 / S };
  box((paved.x + apron.x) / 2, -0.6, (apron.z + paved.z) / 2, apron.x - paved.x, 1, paved.z - apron.z, grass); box((apron.x + 410) / 2, -0.6, (50 + paved.z) / 2, 410 - apron.x, 1, paved.z - 50, grass);
  box(25, -0.6, (paved.z + 310) / 2, 770, 1, 310 - paved.z, grass);
  box((westEdge + 410) / 2, -0.6, -220, 410 - westEdge, 1, 260, grass);
  box((apron.x + 410) / 2, -0.6, -20, 410 - apron.x, 1, 140, grass);
  box((westEdge + 94) / 2, -0.18, -97, 94 - westEdge, 0.35, 14, sand);
  box((apron.x + 94) / 2, -0.18, -20, 94 - apron.x, 0.35, 140, sand);
  const quay = mat('#8d8a80'), silt = mat('#3d4b43');
  // The bed and the water are one sheet each under the whole bay; round the bowl the apron's paving hides what lies beyond the rim.
  const basin = MARINA_BASIN.bounds, basinX = (basin.minX + basin.maxX) / 2 / S, basinZ = (basin.minZ + basin.maxZ) / 2 / S, basinW = (basin.maxX - basin.minX) / S, basinD = (basin.maxZ - basin.minZ) / S;
  box(basinX, bay.bed - 0.25, basinZ, basinW, 0.5, basinD, silt);
  // The west wall is in two lengths: the river comes out between them.
  const mouth = { north: MARINA_RIVER.mouth.north / S, south: MARINA_RIVER.mouth.south / S };
  // The straight walls are the square north end only; the bowl's wall follows its rim (marina-bay-edge).
  const chord = MARINA_BASIN.chord / S;
  // The north and east walls stop where the rounded north-east corner starts; its wall is marina-bay-edge's too.
  const cornerX = MARINA_BASIN.corner[0][0] / S, cornerZ = MARINA_BASIN.corner[8][1] / S;
  for (const [x, z, w, d] of [[(bay.minX - .5 + cornerX) / 2, bay.minZ - 0.25, cornerX - bay.minX + .5, 0.5], [bay.maxX + 0.25, (cornerZ + chord) / 2, 0.5, chord - cornerZ],
    [bay.minX - 0.25, (bay.minZ + mouth.north) / 2, 0.5, mouth.north - bay.minZ], [bay.minX - 0.25, (mouth.south + chord) / 2, 0.5, chord - mouth.south]])
    box(x, bay.bed / 2, z, w, -bay.bed, d, quay);
  // Enough vertices for the slow swell to move the plane; the chop and the
  // shot ripples are per pixel and need none.
  const bayWater = new THREE.Mesh(geo(new THREE.PlaneGeometry(basinW, basinD, 54, 46)), water);
  bayWater.rotation.x = -Math.PI / 2; bayWater.position.set(basinX, bay.surface, basinZ); bayWater.name = 'marina-bay-water';
  bayWater.userData.fpsWater = true; bayWater.userData.rainContact = 'water'; bayWater.renderOrder = 1; bayWater.receiveShadow = true; scene.add(bayWater);
  // The road completes a continuous loop around the bay.
  // The road rounds the bay on three sides; Raffles Quay (marina-river) closes the ring on the west.
  for (const z of [-112, 94]) {
    const from = z < 0 ? -97 : -110;
    box((from + 110) / 2, 0, z, 110 - from, 0.08, 15, road);
    for (let x = -100; x <= 100; x += 12) if (x > from) box(x, 0.06, z, 5, 0.03, 0.15, white);
  }
  box(103, 0, -9, 15, 0.08, 206, road);
  for (let z = -100; z < 90; z += 12) box(103, 0.06, z, 0.15, 0.03, 5, white);
  box(0, 0, (apron.z + 80) / 2, 185, 0.15, 80 - apron.z, sand);
  box(121, 0, 62, 32, 0.15, 24, sand);
  // Promenade paving, boardwalk and bay rails are laid after compaction, in
  // world metres on the block module (see `promenadeOnModule`).
  for (const z of [85, 103, -103, -121]) box(0, 0.14, z, 220, 0.28, 0.45, cream);
  // Crosswalks, curbside planting and human-scale street lights.
  for (const x of [-103, 103]) for (let z = 84; z < 104; z += 2.8) box(x, 0.07, z, 11, 0.02, 1.3, white);
  for (let x = -76; x <= 76; x += 38) {
    box(x, 3.7, 81, 0.17, 7.4, 0.17, steel, scene, true);
    box(x, 7.45, 80.4, 0.65, 0.16, 1.5, dark);
    box(x, 0.6, 80.5, 0.75, 1.2, 0.65, dark); collider(x, 81, 0.8, 0.8, 7.8);
  }
  // Royal palms (Roystonea regia, palm-species.ts): the waterfront promenade's allee is Roystonea.
  const palms = createPalmKit({ geometry: geo, material: m => materials.push(m) });
  function palm(x: number, z: number, height = 11, parent: THREE.Object3D = scene, collision = true, base = 0) {
    palms.place('royal', parent, x, base, z, height);
    if (collision) collider(x, z, 1, 1, base + height + 1);
  }
  // Palms on the raised lawn (marina-routes) are rooted in it, not in the paving below.
  for (let x = -84; x <= 84; x += 14) {
    const base = x * S > MARINA_LAWN.minX && x * S < MARINA_LAWN.maxX ? MARINA_LAWN.y / S : 0;
    if (Math.abs(x * S - (MARINA_LAWN.minX - MARINA_LAWN.ramp)) < 1.5) continue; // the foot of the west ramp
    palm(x, 75, 8.5 + Math.abs(x % 3), scene, true, base); box(x, base + 0.12, 75, 2, 0.24, 2, hedge);
  }
  // The two northern pairs made way for the Helix Bridge stairs on each shore.
  // The east row stands back from the bowl; the west row and the south benches follow its rim (marina-bay-edge).
  for (let z = -28; z < 50; z += 26) palm(92, z);
  // Curved steel frames in south-palms.png replace the generic box pergola.
  for (const x of [-55, -40, -25]) {
    box(x, 3.2, 70, 0.24, 6.4, 0.24, pale, scene, true);
    box(x, 3.2, 82, 0.24, 6.4, 0.24, pale, scene, true);
    box(x, 6.5, 76, 0.25, 0.25, 12.5, pale);
    collider(x, 70, 0.5, 0.5); collider(x, 82, 0.5, 0.5);
  }
  for (const z of [70, 76, 82]) {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-55, 6.5, z), new THREE.Vector3(-40, 4.8, z), new THREE.Vector3(-25, 6.5, z));
    const mesh = new THREE.Mesh(geo(new THREE.TubeGeometry(curve, 18, 0.13, 5, false)), steel); mesh.castShadow = true; scene.add(mesh);
  }
  // Dense red/green curb planting and broad shade trees from the entrance shots.
  const redLeaf = mat('#8e4545'), limeLeaf = mat('#78994e');
  const shrubGeo = geo(new THREE.IcosahedronGeometry(1, 0));
  for (let x = -84; x <= 84; x += 7) {
    const shrub = new THREE.Mesh(shrubGeo, x % 2 ? redLeaf : limeLeaf);
    box(x,.2,82.5,5.6,.4,1.5,cream); collider(x,82.5,5.6,1.5,1.25);
    shrub.position.set(x, 0.55, 82.5); shrub.scale.set(2.8, 0.7, 0.75); scene.add(shrub);
  }
  for (const x of [-77, -7, 63]) {
    treePart(box(x, 2.8, 83.5, 0.65, 5.6, 0.65, trunk, scene, true),x,0,83.5,6.3); collider(x, 83.5, 1, 1, 10);
    for (let j = 0; j < 5; j++) {
      const crown = new THREE.Mesh(shrubGeo, j % 2 ? leaf : hedge); crown.position.set(x + Math.cos(j * 2.4) * 1.8, 6.3 + j % 2, 83.5 + Math.sin(j * 2.4)); crown.scale.set(3.3, 2.3, 2.8); crown.castShadow = true; scene.add(crown); treePart(crown,x,0,83.5,6.3,1);
    }
  }

  // Shoppes podium: low glazed frontage and a segmented barrel roof.
  box(123, 4, -12, 20, 8, 134, glass, scene, true); collider(123, -12, 20, 134, 12);
  for (let z = -76; z <= 52; z += 8) {
    box(112.8, 4, z, 0.45, 8, 0.45, steel);
    const archPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; archPoints.push(new THREE.Vector3(123 + Math.cos(a) * 11, 8 + Math.sin(a) * 4, z)); }
    curvedMembers(steel).push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPoints), 16, 0.18, 4, false));
  }
  const roofShape = new THREE.Shape(); roofShape.moveTo(-11, 0); roofShape.quadraticCurveTo(0, 8, 11, 0); roofShape.lineTo(-11, 0);
  const roof = new THREE.Mesh(geo(new THREE.ExtrudeGeometry(roofShape, { depth: 134, bevelEnabled: false, curveSegments: 12 })), mat('#597887', { roughness: 0.4, metalness: 0.25 }));
  roof.position.set(123, 8, -79); scene.add(roof);
  // Bronze roof louvers, sail masts and suspension stays seen across the pond.
  const bronze = mat('#a49a7d', { roughness: 0.5, metalness: 0.2 });
  for (let a = 0.15; a < Math.PI; a += 0.22) box(123 + Math.cos(a) * 11, 8 + Math.sin(a) * 4 + 0.2, -12, 0.25, 0.18, 134, bronze);
  for (const z of [-58, -20, 18]) {
    const top = new THREE.Vector3(123, 23, z);
    beam(new THREE.Vector3(123, 9, z), top, 0.3, pale);
    for (const dx of [-10, 10]) for (const dz of [-12, 12]) beam(top, new THREE.Vector3(123 + dx, 10, z + dz), 0.08, pale);
  }
  for (let z = -73; z < 52; z += 5) {
    box(112.6, 2.9, z, 0.14, 5.6, 0.15, pale);
    box(112.55, 5.8, z, 0.18, 0.25, 4.9, bronze);
  }
  // Entrance canopy / blue fins / black-yellow bollards, on the plaza side.
  box(122, 6.8, 62, 25, 0.35, 12, steel, scene, true);
  for (const x of [112, 132]) { box(x, 3.4, 66, 0.6, 6.8, 0.6, pale, scene, true); collider(x, 66, 0.7, 0.7); }
  for (let x = 112; x <= 132; x += 2) box(x, 6.95, 62, 0.16, 0.25, 12, pale);
  const blueFin = mat('#385f9a');
  for (let x = 114; x <= 132; x += 1.5) { box(x, 3.2, 55.25, 0.35, 6.4, 0.5, x % 3 === 0 ? pale : blueFin); }
  const bollardGeo = geo(new THREE.CylinderGeometry(0.2, 0.2, 1, 8));
  for (const x of [113, 116, 130, 133]) {
    const bollard = new THREE.Mesh(bollardGeo, steel); bollard.position.set(x, 0.5, 70); scene.add(bollard); collider(x, 70, 0.4, 0.4, 1);
    box(x, 0.74, 70.21, 0.35, 0.25, 0.025, orange);
    const stripe = box(x, 0.74, 70.23, 0.07, 0.29, 0.025, dark); stripe.rotation.z = -0.5;
  }
  for (const x of [-70, -14, 42, 70]) { box(x, 0.35, 81, 11, 0.7, 2.6, cream); box(x, 0.9, 81, 10.5, 0.6, 2.1, hedge); collider(x, 81, 11, 2.6, 1.6); }

  // Three slender blue-glass towers. Curved/splayed lower legs are approximated
  // by offset floor bands; dimensions share the same 0.54 landmark scale.
  const h = AUTHORED_LANDMARKS.towerHeight;
  // Each floor band is too short for automatic building windows. Author the
  // room panes between its mullions so occupancy lighting follows the splay.
  // Every pane is a hotel room's window: the room shows behind it up close.
  const sandsGlass = glass.clone(); sandsGlass.userData.nightWindow = true; sandsGlass.userData.nightRooms = 'hotel'; materials.push(sandsGlass);
  for (const z of [-65, -15, 35]) {
    // A 24m-high compressed atrium replaces the old 4.8m lobby boxes.
    // Upper hotel volumes retain clear express shafts.
    const shaftZ=z+5;
    for(const [x,w] of [[143.1,8.2],[159.1,8.2]])obstacles.push({minX:x-w/2,maxX:x+w/2,minZ:z-16,maxZ:z+16,minY:40,maxY:108});
    for(const [lo,hi] of [[z-16,shaftZ-3.84],[shaftZ+3.84,z+16]])obstacles.push({minX:147.2,maxX:154.8,minZ:lo,maxZ:hi,minY:40,maxY:108});
    for (let floor = 20; floor < 54; floor++) {
      const y = floor * 2 + 1, splay = Math.pow(1 - y / h, 2) * 8;
      box(142.64 - splay * 0.2, y, z, .28, 1.94, 30, glass, scene, true);
      box(159.36 + splay, y, z, .28, 1.94, 30, glass, scene, true);
      box(142.35 - splay * 0.2, y - 0.95, z, 0.16, 0.09, 30, frontBand);
      box(151, y, z - 15.2, 18 + splay, 2, 0.6, cream);
      box(151, y, z + 15.2, 18 + splay, 2, 0.6, cream);
      // Follow both splayed faces rather than floating a straight grille in
      // front of the curved lower legs. Rear frames read pale against glass.
      box(159.65 + splay, y - 0.93, z, 0.13, 0.12, 30, rearBand);
      for (let dz = -13.5; dz <= 13.5; dz += 3) {
        box(142.35 - splay * 0.2, y, z + dz, 0.1, 1.96, 0.1, frontFrame);
        box(159.65 + splay, y, z + dz, 0.13, 1.96, 0.13, rearFrame);
        qualityDetails.sandsMullions += 2;
      }
      if (floor >= 2) for (let dz = -12; dz <= 12; dz += 3) {
        box(142.45 - splay * 0.2, y, z + dz, 0.04, 1.68, 2.8, sandsGlass);
        box(159.55 + splay, y, z + dz, 0.04, 1.68, 2.8, sandsGlass);
      }
    }
  }
  const boat = new THREE.Shape();
  const halfWidth = AUTHORED_LANDMARKS.skyParkWidth / 2, halfLength = AUTHORED_LANDMARKS.skyParkLength / 2;
  boat.moveTo(-halfWidth, -halfLength + 8); boat.quadraticCurveTo(-halfWidth, -halfLength, 0, -halfLength); boat.quadraticCurveTo(halfWidth, -halfLength, halfWidth, -halfLength + 8);
  boat.lineTo(halfWidth, halfLength - 22); boat.quadraticCurveTo(halfWidth, halfLength - 4, 0, halfLength); boat.quadraticCurveTo(-halfWidth, halfLength - 4, -halfWidth, halfLength - 22); boat.closePath();
  for(const lift of MARINA_LIFTS){
    const hole=new THREE.Path(),x=lift.x/S-151,z=-(lift.z/S+15),w=lift.width/S/2,d=lift.depth/S/2;
    hole.moveTo(x-w,z-d);hole.lineTo(x+w,z-d);hole.lineTo(x+w,z+d);hole.lineTo(x-w,z+d);hole.closePath();boat.holes.push(hole);
  }
  const deckGeo = geo(new THREE.ExtrudeGeometry(boat, { depth: 2.6, bevelEnabled: false, steps: 1, curveSegments: 12 }));
  const deck = new THREE.Mesh(deckGeo, cream); deck.name = 'marina-skypark'; deck.rotation.x = -Math.PI / 2; deck.position.set(151, h, -15); deck.castShadow = true; scene.add(deck);
  // Human-scale rooftop cover and walking surfaces are added after compaction.
  // Lotus-like ArtScience Museum, fully modeled petals.
  const baseGeo = geo(new THREE.CylinderGeometry(8, 5, 7, 10));
  const museumBase = new THREE.Mesh(baseGeo, pale); museumBase.position.set(135, 9, -110); scene.add(museumBase); collider(135, -110, 44, 44, 34);
  const pondBed = new THREE.Mesh(geo(new THREE.CircleGeometry(22, 40)), silt); pondBed.rotation.x = -Math.PI / 2; pondBed.position.set(135, 0.03, -110); scene.add(pondBed);
  const pond = new THREE.Mesh(geo(new THREE.CircleGeometry(22, 40)), water); pond.rotation.x = -Math.PI / 2; pond.position.set(135, 0.19, -110);
  pond.name = 'marina-pond-water'; pond.userData.fpsWater = true; pond.userData.rainContact = 'water'; pond.renderOrder = 1; pond.receiveShadow = true; scene.add(pond);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const support = box(135 + Math.cos(a) * 5, 4, -110 + Math.sin(a) * 5, 0.8, 8, 0.8, pale); support.rotation.z = Math.cos(a) * 0.2;
  }
  // Broad tapering shells, not rounded flower blobs: reference museum-shell.png.
  for (let i = 0; i < 10; i++) {
    const angle = i / 10 * Math.PI * 2;
    const vertices: number[] = [], indices: number[] = [];
    const tip = AUTHORED_LANDMARKS.museumHeight - (i % 4) * 3;
    for (let j = 0; j < 5; j++) {
      const t = j / 4, radius = 5 + t * 15, y = 10 + (tip - 10) * t * t, width = [2.4, 4.2, 5.1, 4.6, 3.5][j];
      vertices.push(radius, y, -width, radius, y, width, radius, y - 2.2, -width, radius, y - 2.2, width);
      if (j < 4) { const a = j * 4, b = a + 4; indices.push(a,b,a+1,a+1,b,b+1,a+2,a+3,b+2,a+3,b+3,b+2,a,a+2,b,a+2,b+2,b,a+1,b+1,a+3,a+3,b+1,b+3); }
    }
    indices.push(16,18,17,17,18,19);
    for (let k = 0; k < indices.length; k += 3) [indices[k + 1], indices[k + 2]] = [indices[k + 2], indices[k + 1]];
    const geometry = geo(new THREE.BufferGeometry()); geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
    const petal = new THREE.Mesh(geometry, pale); petal.position.set(135, 0, -110); petal.rotation.y = angle; petal.castShadow = true; scene.add(petal);
    const tipWindow = box(135 + Math.cos(angle) * 20.06, tip - 1.1, -110 - Math.sin(angle) * 20.06, 0.12, 1.4, 5.5, glass); tipWindow.rotation.y = angle;
    beam(new THREE.Vector3(135 + Math.cos(angle) * 8, 0.2, -110 - Math.sin(angle) * 8), new THREE.Vector3(135 + Math.cos(angle) * 4, 12, -110 - Math.sin(angle) * 4), 0.6, pale);
  }
  const pondRim = new THREE.Mesh(geo(new THREE.TorusGeometry(22.5, 0.5, 4, 64)), cream); pondRim.rotation.x = Math.PI / 2; pondRim.position.set(135, 0.3, -110); scene.add(pondRim);
  // Static close-ups distinguish dark outer struts from the white inner legs.
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * Math.PI * 2;
    beam(new THREE.Vector3(135 + Math.cos(angle) * 17, 0.2, -110 + Math.sin(angle) * 17), new THREE.Vector3(135 + Math.cos(angle) * 14, 13.8, -110 + Math.sin(angle) * 14), 0.65, dark);
  }
  const lilyGeo = geo(new THREE.CircleGeometry(0.45, 7));
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4, r = 13 + i % 8;
    const lily = new THREE.Mesh(lilyGeo, hedge); lily.rotation.x = -Math.PI / 2; lily.position.set(135 + Math.cos(a) * r, 0.22, -110 + Math.sin(a) * r); scene.add(lily);
  }
  // City-side skyline uses the same colored solid façades as Joyride.
  const towerColors = ['#557c96', '#81969f', '#607c94', '#98a1a4'];
  function tower(x: number, z: number, w: number, h: number, d: number, index: number) {
    const face = mat(towerColors[index % towerColors.length], { roughness: 0.35, metalness: 0.1 });
    box(x, h / 2, z, w, h, d, face, scene, true); collider(x, z, w, d, h + 4);
    box(x, h + 1, z, w - 3, 2, d - 3, cream);
    // Module facade (docs/SHAPE-LANGUAGE.md): a band at every 3 m storey on
    // all four faces and a mullion at every 3 m bay, in authored units here
    // and snapped to the world grid after compaction.
    const storey = STOREY / S, bay = BAY / S, band = BAND / S, proud = DETAIL / S;
    for (let y = storey; y < h - storey / 2; y += storey) for (const side of [-1, 1]) {
      box(x + side * (w + proud) / 2, y, z, proud, band, d + 2 * proud, steel);
      box(x, y, z + side * (d + proud) / 2, w, band, proud, steel);
    }
    for (const side of [-1, 1]) {
      for (let dx = -w / 2 + bay; dx < w / 2 - bay / 3; dx += bay) box(x + dx, h / 2, z + side * (d + proud) / 2, 2 * proud, h, proud, steel);
      for (let dz = -d / 2 + bay; dz < d / 2 - bay / 3; dz += bay) box(x + side * (w + proud) / 2, h / 2, z + dz, proud, h, 2 * proud, steel);
    }
    box(x, h + 3, z, w * 0.55, 4, d * 0.65, dark);
    if (index % 2) box(x, h + 9, z, 0.5, 10, 0.5, steel);
  }
  // The row keeps its ends only: the five towers that stood between the bay and
  // the theatres are gone, so the Esplanade faces the water across its steps.
  // The western one made way for the river.
  for (const i of [6, 7]) tower(-130 + i * 36, -153, 19 + i % 3 * 3, 30 + (i * 17) % 48, 20, i);

  // New connected district circuit: original bay retained, with a longer route
  // behind the skyline and Sands. Distances remain compressed for game pacing.
  const asphaltEdge = mat('#70726e'), gardenSoil = mat('#746957');
  for (const route of AUTHORED_ROADS.slice(1)) for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i], horizontal = a.z === b.z;
    const length = Math.abs(horizontal ? b.x - a.x : b.z - a.z);
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    box(x, -0.025, z, horizontal ? length + 16 : 22, 0.1, horizontal ? 22 : length + 16, asphaltEdge);
    box(x, 0.035, z, horizontal ? length + 16 : 16, 0.08, horizontal ? 16 : length + 16, road);
    for (let step = 10; step < length - 8; step += 12) {
      const t = step / length;
      box(a.x + (b.x - a.x) * t, 0.085, a.z + (b.z - a.z) * t, horizontal ? 5 : 0.16, 0.015, horizontal ? 0.16 : 5, white);
    }
  }
  // Bayfront greenway: broad stone cycle path between the hotel and new road.
  box(212, 0.015, -15, 19, 0.12, 320, sand);
  box(218, 0.09, -15, 3.2, 0.03, 315, mat('#9f665b'));
  for (let z = -165; z <= 135; z += 20) {
    palm(198, z, 10 + Math.abs(z % 3));
    box(198, 0.12, z, 3, 0.25, 3, gardenSoil);
    box(225, 3.7, z, 0.15, 7.4, 0.15, steel);
    box(224.5, 7.4, z, 1.2, 0.15, 0.5, dark);
    collider(225, z, 0.4, 0.4);
    if (z % 40 === 15) { box(204, 0.7, z, 1, 0.25, 4, wood); collider(204, z, 1, 4); }
  }
  // Sheares Link reference: alternating black/white curbs, double yellow
  // roadside lines, dense planting and a broad rain-tree canopy.
  const yellow = mat('#d4b549');
  for (let z = -170; z < 142; z += 3) box(229, 0.2, z, 0.45, 0.4, 2.9, z % 2 ? white : dark);
  for (const x of [230.2, 230.6]) box(x, 0.09, -14, 0.12, 0.025, 311, yellow);
  for (let z = -158; z <= 122; z += 28) {
    box(201, 0.35, z, 3, 0.7, 15, hedge);
    for (let i = 0; i < 3; i++) {
      const tree = new THREE.Mesh(shrubGeo, leaf); tree.position.set(258 + i * 2.4, 9 + i % 2 * 2, z + i * 1.6); tree.scale.set(7, 3.5, 6); tree.castShadow = true; scene.add(tree); treePart(tree,260,0,z,9,1);
    }
    treePart(box(260, 4.5, z, 0.8, 9, 0.8, trunk),260,0,z,9); collider(260, z, 1, 1);
  }
  box(221, 3, 42, 0.15, 6, 0.15, steel); collider(221, 42, 0.4, 0.4);
  box(221, 5.5, 42, 0.18, 2.5, 5, mat('#246d55'));
  for (const y of [5, 5.7, 6.2]) box(221.11, y, 42, 0.02, 0.1, 3.8, white);
  // Southern garden court and west-side waterfront terraces. The stepped
  // civic terrace is now reached by two ramps, with a ground path alongside it.
  box(0, 0.015, 135, 180, 0.13, 25, sand);
  for (let x = -75; x <= 75; x += 25) {
    palm(x, 118, 10);
    box(x, 0.5, 117, 9, 1, 5, cream); box(x, 1.05, 117, 8.5, 0.25, 4.5, hedge); collider(x, 117, 9, 5);
    box(x, 0.65, 149, 5, 0.22, 1, wood); collider(x, 149, 5, 1);
  }
  // Original sculpted model: cached references support the scale relief and tiled base.
  const merlion=buildMerlionModel();merlion.root.position.set(0,0,-20);scene.add(merlion.root);

  // Park pavilions extend the northern district beyond the original skyline.
  // Their radial roof fins are a stylized architectural motif, not a measured
  // reconstruction of the Esplanade shells.
  box(-25, 0.01, -190, 137, 0.12, 32, sand);
  const pavilionGeo = geo(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2));
  // Folded triangular plates read as sunshades, with a visible glazed shell
  // between them, instead of rows of freestanding cone spikes.
  const sunshadeGeo = geo(new THREE.BufferGeometry());
  sunshadeGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    -1, 0, -0.75, 0, 0.38, 0, 1, 0, -0.75,
    1, 0, -0.75, 0, 0.38, 0, 0, 0, 1,
    0, 0, 1, 0, 0.38, 0, -1, 0, -0.75,
  ], 3));
  sunshadeGeo.computeVertexNormals();
  const sunshade = mat('#b8b9a6', { roughness: 0.65, metalness: 0.15, side: THREE.DoubleSide });
  // Both shells stand on the theatre concourse (marina-routes), not on the lawn.
  const lift = MARINA_ESPLANADE.concourse.y / S;
  for (const x of [-60, 10]) {
    const dome = new THREE.Mesh(pavilionGeo, mat('#899996', { roughness: 0.5, metalness: 0.18 }));
    dome.position.set(x, 1 + lift, -183); dome.scale.set(21, 12, 13); scene.add(dome); collider(x, -183, 42, 26, 14 + lift);
    for (let i = 0; i < 18; i++) {
      const angle = i / 18 * Math.PI * 2;
      beam(new THREE.Vector3(x + Math.cos(angle) * 21, 1 + lift, -183 + Math.sin(angle) * 13), new THREE.Vector3(x + Math.cos(angle) * 10, 11.5 + lift, -183 + Math.sin(angle) * 6), 0.45, cream);
    }
    // Reviewed esplanade-distant/shell images: a glazed lower drum under each
    // segmented roof. All additions sit inside its existing collision footprint.
    box(x, 1.4 + lift, -183, 38, 2.8, 24, dark);
    for (const side of [-1, 1]) {
      box(x, 1.35 + lift, -183 + side * 12.1, 37.5, 2.4, 0.15, glass);
      box(x, 2.85 + lift, -183 + side * 12.3, 39, 0.3, 0.5, pale);
      for(let dx=-18;dx<=18;dx+=3)box(x+dx,1.4+lift,-183+side*12.35,0.14,2.6,0.18,steel);
    }
    // Dense triangular sunshades, rather than a smooth pumpkin-like dome.
    for (let row = 0; row < 8; row++) {
      const polar = (row + 0.6) / 8.6 * Math.PI / 2, count = 12 + row * 5;
      for (let i = 0; i < count; i++) {
        const azimuth = (i + (row % 2) * 0.5) / count * Math.PI * 2;
        const dx = Math.sin(polar) * Math.cos(azimuth), dy = Math.cos(polar), dz = Math.sin(polar) * Math.sin(azimuth);
        const facet = new THREE.Mesh(sunshadeGeo, sunshade);
        facet.position.set(x + dx * 21.1, 1 + lift + dy * 12.1, -183 + dz * 13.1);
        facet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / 21, dy / 12, dz / 13).normalize());
        facet.scale.set(1.35, 1, 1.15); scene.add(facet); qualityDetails.esplanadeSunshades++;
      }
    }
  }
  // The middle palm made way for the stair that drops from the concourse between the shells.
  for (const x of [-88, 43]) { palm(x, -202, 9); box(x, 0.5, -202, 6, 1, 3, hedge); collider(x, -202, 6, 3); }
  // Additional city blocks put an inhabited edge around the expanded route.
  // The city blocks west and north of the bay are built by marina-west-bank; one tower stays north-east.
  tower(-150 + 4 * 74, -245, 26, 32 + 4 % 3 * 14, 18, 4);
  // MBFC entrance reference: transparent-looking blue glazing, dark canopy
  // beams and a line of silver cylindrical bollards outside the drop-off.
  // It now stands at the boulevard door of the middle quay block (marina-river), wall to the east.
  const mbfc = { x: -221.5, z: 5 };
  box(mbfc.x, 5, mbfc.z, 8, 0.18, 18, glass);
  for (const z of [-8, 0, 8]) {
    box(mbfc.x, 4.9, mbfc.z + z, 8, 0.3, 0.25, dark);
    const bollard = new THREE.Mesh(bollardGeo, steel); bollard.position.set(mbfc.x - 5, 0.5, mbfc.z + z); scene.add(bollard); collider(mbfc.x - 5, mbfc.z + z, 0.4, 0.4);
  }
  box(mbfc.x + 3.6, 2.5, mbfc.z, 0.3, 5, 18, glass);

  // Third district ring: a walkable garden/observation-wheel district and
  // inhabited southern/western edges. This is a compressed authored layout.
  // New source captures refine materials, not an assertion of surveyed placement.
  const canopyFrame = mat('#703b5d'); // gardens-grove-03: wine-purple steel, not timber.
  box(324, 0.025, -25, 10, 0.16, 355, sand);
  for (const z of [-130, 80, 135]) box(291, 0.035, z, 67, 0.17, 7, sand);
  for (const [x, z, radius] of [[291, 15, 11], [304, 65, 14], [289, 116, 10]]) {
    const stem = new THREE.Mesh(geo(new THREE.CylinderGeometry(1.4, 2.5, 21, 9)), sand);
    stem.position.set(x, 10.5, z); scene.add(stem); collider(x, z, 5, 5, 28);
    const rim = new THREE.Mesh(geo(new THREE.TorusGeometry(radius, 0.2, 5, 18)), canopyFrame);
    rim.rotation.x = Math.PI / 2; rim.position.set(x, 25, z); scene.add(rim);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const trunkPoint = new THREE.Vector3(x + Math.cos(angle) * 2.4, 17, z + Math.sin(angle) * 2.4);
      const shoulder = new THREE.Vector3(x + Math.cos(angle) * radius * 0.58, 22, z + Math.sin(angle) * radius * 0.58);
      beam(new THREE.Vector3(x + Math.cos(angle) * 2, 1, z + Math.sin(angle) * 2), trunkPoint, 0.3, canopyFrame);
      beam(trunkPoint, shoulder, 0.3, canopyFrame);
      beam(shoulder, new THREE.Vector3(x + Math.cos(angle) * radius, 25, z + Math.sin(angle) * radius), 0.23, canopyFrame);
      for (const fork of [-0.16, 0.16]) beam(new THREE.Vector3(x + Math.cos(angle) * radius * 0.7, 22, z + Math.sin(angle) * radius * 0.7), new THREE.Vector3(x + Math.cos(angle + fork) * (radius + 2), 26, z + Math.sin(angle + fork) * (radius + 2)), 0.15, canopyFrame);
      for (const y of [3, 6, 9, 12, 15]) {
        const planting = new THREE.Mesh(shrubGeo, i % 3 ? hedge : leaf); planting.position.set(x + Math.cos(angle) * 2.2, y + (i % 3) * 0.35, z + Math.sin(angle) * 2.2); planting.scale.set(0.75, 1.8, 0.75); scene.add(planting);
      }
    }
  }
  // Golden rails and grey decking echo the skywalk palette at ground level;
  // elevated walkability is deliberately not implied by this flat controller.
  for (const x of [319, 329]) {
    box(x, 1.1, 92, 0.08, 0.08, 24, yellow);
    for (let z = 80; z <= 104; z += 3) box(x, 0.55, z, 0.08, 1.1, 0.08, yellow);
  }
  // Ribbed conservatory-inspired shells, kept to the side of the public path.
  const conservatoryGlass = mat('#718e89', { roughness: 0.35, metalness: 0.08 });
  for (const [x, z, width, height, depth] of [[287, -168, 22, 20, 32], [289, -95, 25, 15, 26]]) {
    const shell = new THREE.Mesh(pavilionGeo, conservatoryGlass); shell.position.set(x, 0.4, z); shell.scale.set(width, height, depth); scene.add(shell); collider(x, z, width * 2, depth * 2, height + 1);
    for (let rib = -4; rib <= 4; rib++) {
      const fraction = rib / 5, ringRadius = Math.sqrt(1 - fraction * fraction);
      const curve: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) {
        const angle = i / 16 * Math.PI;
        curve.push(new THREE.Vector3(x + Math.cos(angle) * width * ringRadius, 0.7 + Math.sin(angle) * height * ringRadius, z + depth * fraction));
      }
      curvedMembers(pale).push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 20, 0.4, 4, false));
    }
    // Fine dark longitudinal mullions subdivide the glass between white ribs.
    // Box beams join the shared instance batch instead of adding draw calls.
    for (let row = 1; row < 8; row++) {
      const angle = row / 8 * Math.PI;
      let previous: THREE.Vector3 | undefined;
      for (let i = 0; i <= 16; i++) {
        const latitude = -Math.PI / 2 + i / 16 * Math.PI, radius = Math.cos(latitude);
        const point = new THREE.Vector3(x + Math.cos(angle) * width * radius * 1.003, 0.55 + Math.sin(angle) * height * radius, z + Math.sin(latitude) * depth * 1.003);
        if (previous) { beam(previous, point, 0.075, dark); qualityDetails.conservatoryGlazingSegments++; }
        previous = point;
      }
    }
    box(x, 1.8, z + depth + 0.5, 12, 3.6, 1, dark); collider(x, z + depth + 0.55, 12, 1.2, 3.8);
    for (const dx of [-4, 0, 4]) box(x + dx, 1.8, z + depth + 1.05, 3.5, 3.2, 0.1, glass);
  }
  for (let z = -190; z <= -70; z += 15) { box(317, 0.65, z, 0.25, 1.3, 0.25, canopyFrame); collider(317, z, 0.3, 0.3); }
  // Promenade-road references show planted flyover supports and coach bays.
  // This is scenery above the ground route, not a second driveable level.
  box(257, 16, -227, 150, 1.7, 14, cream);
  for (let x = 185; x <= 329; x += 8) box(x, 14.6, -227, 0.75, 1.2, 13.6, cream);
  for (const z of [-233.7, -220.3]) box(257, 17.3, z, 150, 1, 0.4, pale);
  for (const x of [193, 253, 313]) {
    for (const z of [-231, -223]) {
      box(x, 4, z, 1.8, 8, 1.8, cream); collider(x, z, 2, 2, 12);
      beam(new THREE.Vector3(x, 7, z), new THREE.Vector3(x - 4, 15.5, z), 1.4, cream);
      beam(new THREE.Vector3(x, 7, z), new THREE.Vector3(x + 4, 15.5, z), 1.4, cream);
      box(x + 0.95, 5.5, z, 0.18, 10, 1.6, hedge);
    }
  }
  // Observation wheel with paired rims, radial spokes, capsule glazing and
  // splayed supports; the ground-level forecourt remains flat and accessible.
  box(250, 0.015, -267, 70, 0.12, 35, sand);
  const capsuleGeo = geo(new THREE.CapsuleGeometry(1.05, 4.5, 3, 8));
  const capsuleGlass = mat('#587c7c', { roughness: 0.32, metalness: 0.15 });
  const axle = new THREE.Mesh(geo(new THREE.CylinderGeometry(1.1, 1.1, 7.2, 12)), steel); axle.rotation.x = Math.PI / 2; axle.position.set(258, 30, -267); scene.add(axle);
  // The turning part is one group about the axle; each capsule hangs on its
  // own pivot so it can be counter-turned to stay level (district-set-pieces).
  const flyer = new THREE.Group(); flyer.name = 'marina-flyer-wheel'; flyer.position.set(258, 30, -267); scene.add(flyer);
  const rimGeo = geo(new THREE.TorusGeometry(25, 0.4, 5, 40));
  for (const z of [-270, -264]) {
    const local = z + 267;
    const rim = new THREE.Mesh(rimGeo, pale); rim.position.set(0, 0, local); flyer.add(rim);
    for (let i = 0; i < 16; i++) {
      const angle = i / 16 * Math.PI * 2;
      beam(new THREE.Vector3(0, 0, local), new THREE.Vector3(Math.cos(angle) * 25, Math.sin(angle) * 25, local), 0.12, steel, flyer);
      if (z === -264) {
        const pod = new THREE.Group(); pod.name = 'marina-flyer-capsule'; pod.position.set(Math.cos(angle) * 25, Math.sin(angle) * 25, 0); flyer.add(pod);
        const capsule = new THREE.Mesh(capsuleGeo, capsuleGlass); capsule.rotation.x = Math.PI / 2; capsule.scale.x = 1.5; pod.add(capsule); qualityDetails.wheelCapsules++;
        box(0, -0.95, 0, 2.5, 0.18, 5.5, pale, pod);
        box(0, 1.05, 0, 2.3, 0.13, 5.7, pale, pod);
        for (const dx of [-1.53, 1.53]) for (const dz of [-2, -1, 0, 1, 2]) box(dx, 0, dz, 0.07, 1.55, 0.07, steel, pod);
      }
    }
    for (const x of [245, 271]) { beam(new THREE.Vector3(x, 0, z + (z === -270 ? -6 : 6)), new THREE.Vector3(258, 30, z), 1, pale); collider(x, z + (z === -270 ? -6 : 6), 2, 2); }
  }
  // Keep each capsule's counter-rotation pivot; only fixed siblings share a draw.
  if (options.batchFlyer !== false) for (const parent of [flyer, ...flyer.children.filter(c => c.name === 'marina-flyer-capsule')])
    instances.push(...instanceStaticMeshes(parent));
  // Southern civic promenade with arcaded retail, loading bays and planted
  // central reservations. Keep the north/south connector at x=0 unobstructed.
  box(33, 0.015, 227, 480, 0.12, 18, sand);
  for (const x of [-185, -133, -81, 67, 119, 171]) {
    // Open occupied rooms replace the old sealed 40 × 24 building masses.
    // Roof garden slabs are generated by the shared walkable building geometry.
    box(x, 4.2, 215, 44, 0.3, 5, steel);
    for (let dx = -17; dx <= 17; dx += 6.8) {
      if (Math.abs(dx) > 8) { box(x + dx, 2, 213.1, 5.3, 3.7, 0.15, glass); collider(x + dx, 213.1, 5.3, 0.4, 3.9); }
      if (Math.abs(dx) > 8) box(x + dx, 7.3, 213.1, 4.8, 2.7, 0.15, glass);
    }
    box(x, 3.5, 213.3, 35, 0.7, 0.1, dark);
    for (const y of [3.05, 3.3, 3.55]) box(x, y, 215.2, 42, 0.08, 0.12, pale);
    for (const dx of [-18, 18]) { box(x + dx, 2, 217, 0.3, 4, 0.3, steel); collider(x + dx, 217, 0.4, 0.4); }
  }
  // Roof-garden furniture stays inside the existing planter footprints.
  // A planted rear trough and slatted front bench distinguish it from a box.
  const roofPlantGeo = geo(new THREE.IcosahedronGeometry(1, 1));
  for (const x of [-185, -133, -81, 67, 119, 171]) for (const side of [-1, 1]) {
    const px = x + side * 11;
    box(px, 12.02, 200, 6.7, .05, 1.7, gardenSoil);
    for (const dz of [201.25, 201.6, 201.95, 202.3, 202.65]) box(px, 11.38, dz, 6.6, .12, .25, wood);
    for (const dx of [-2.4, -1.2, 0, 1.2, 2.4]) {
      const shrub = new THREE.Mesh(roofPlantGeo, dx % 2 ? leaf : hedge);
      shrub.position.set(px + dx, 12.38 + (dx === 0 ? .15 : 0), 200);
      registerFoliageDrift(shrub, 12.02 * S);
      shrub.scale.set(.83, .55, .65); shrub.castShadow = true; scene.add(shrub);
      for (const dz of [-.35, .35]) box(px + dx, 12.03, 200 + dz, .08, .48, .08, trunk);
    }
    // Paving seams mark a clear route around the planted seating island.
    if (side === -1) for (const z of [190, 194, 208, 212]) box(x, 10.812, z, 38, .014, .06, sand);
  }
  // Consistent street furniture fills long walks while preserving lane edges.
  for (let x = -280; x <= 325; x += 30) for (const z of [239, -282]) {
    if (z < 0 && x < 110) continue; // the north road west of the Flyer gave way to the Padang and Marina Centre
    box(x, 3.6, z, 0.14, 7.2, 0.14, steel); box(x + 0.7, 7.2, z, 1.5, 0.15, 0.45, dark); collider(x, z, 0.35, 0.35);
    if (x % 60 === 20) { box(x + 7, 0.6, z, 3.5, 0.3, 0.8, wood); collider(x + 7, z, 3.5, 0.8); }
  }
  for (let z = -260; z <= 235; z += 33) for (const x of [-325, 368]) {
    if (x < 0 && z > -240 && z < -180) continue; // the river
    palm(x, z, 9 + Math.abs(z % 3));
    box(x, 0.25, z, 4, 0.5, 4, cream); collider(x, z, 4, 4);
  }
  for (let z = -235; z <= 110; z += 27) { box(320, 0.45, z, 3.5, 0.9, 8, hedge); collider(320, z, 3.5, 8); }
  // Black/white kerb blocks, paired yellow edge lines and gullies observed in
  // the 2024 Marina Gardens Drive and 2018 Esplanade exterior references.
  for (let z = -270; z < 240; z += 3) {
    if (z > 151 && z < 177) continue; // Open the connector junction.
    box(340, 0.16, z, 0.4, 0.32, 2.85, Math.abs(z / 3) % 2 ? white : dark); // 0.1 m module joints
  }
  for (const x of [341.1, 341.5]) box(x, 0.085, -15, 0.12, 0.025, 510, yellow);
  // Gullies are dark paint on the module: their 2.4 cm grate bars were below the detail floor.
  for (let z = -260; z < 230; z += 30) box(338.8, 0.1, z, 0.65, 0.05, 1.1, dark);
  // Bicycle racks, litter bins and sheltered seating add human-scale detail.
  for (const [x, z] of [[313, 134], [315, -130], [95, 230]]) {
    box(x, 0.65, z, 0.8, 1.3, 0.8, dark); collider(x, z, 0.8, 0.8);
    box(x, 1.34, z, 0.95, 0.12, 0.95, steel);
    for (let i = 0; i < 4; i++) {
      box(x + 3 + i * 1.4, 0.6, z, 0.1, 1.2, 0.1, steel);
      box(x + 3 + i * 1.4, 0.6, z + 1.2, 0.1, 1.2, 0.1, steel);
      box(x + 3 + i * 1.4, 1.2, z + 0.6, 0.1, 0.1, 1.3, steel);
    }
  }
  const walkers: { group: THREE.Group; x: number; z: number; axis: 'x' | 'z'; phase: number }[] = [];
  const headGeo = geo(new THREE.IcosahedronGeometry(0.27, 1));
  for (const [index, [x, z, axis]] of ([[327, 105, 'z'], [305, 135, 'x'], [120, 229, 'x'], [-104, 0, 'z']] as const).entries()) {
    const group = new THREE.Group(); scene.add(group);
    box(0, 1, 0, 0.55, 0.85, 0.3, index % 2 ? mint : orange, group);
    box(-0.17, 0.35, 0, 0.2, 0.7, 0.24, dark, group); box(0.17, 0.35, 0, 0.2, 0.7, 0.24, dark, group);
    const head = new THREE.Mesh(headGeo, wood); head.position.y = 1.65; group.add(head);
    walkers.push({ group, x, z, axis, phase: index * 1.7 });
  }

  // Fullerton-side stone arcade: arched openings, cornices and planted frontage
  // observed in fullerton-materials.png, compressed into the city-side block.
  // It is the quay front of the middle block on Raffles Quay (marina-river), which stands behind it.
  const stone = mat('#b3b6b4'), insetGlass = mat('#273f4a', { roughness: 0.4 }), fx = -164, fz = 5;
  box(fx, 6.5, fz, 24, 13, 38, stone, scene, true); collider(fx, fz, 24, 38, 15);
  box(fx, 13.4, fz, 25.5, 0.8, 39.5, cream);
  for (const y of [1.1, 3.5, 6, 8.5, 11, 12.7]) box(fx + 12.3, y, fz, 0.55, 0.22, 38.5, cream);
  const arch = new THREE.Shape(); arch.moveTo(-1.8, 0); arch.lineTo(-1.8, 4.5); arch.absarc(0, 4.5, 1.8, Math.PI, 0, true); arch.lineTo(1.8, 0); arch.closePath();
  const archGeo = geo(new THREE.ShapeGeometry(arch, 12));
  for (let z = fz - 14; z <= fz + 14; z += 7) {
    const opening = new THREE.Mesh(archGeo, insetGlass); opening.rotation.y = Math.PI / 2; opening.position.set(fx + 12.65, 0.2, z); scene.add(opening);
    box(fx + 12.8, 3, z + 2.3, 0.6, 6, 0.5, pale);
    box(fx + 12.8, 3, z - 2.3, 0.6, 6, 0.5, pale);
    box(fx + 16, 0.35, z, 1.5, 0.7, 4.5, cream); box(fx + 16, 1, z, 1.2, 0.9, 4.2, hedge); collider(fx + 16, z, 1.5, 4.5, 1.5);
  }
  for (const [material, list] of curved) {
    // Each member keeps its own flight and cover bounds (flight-obstacles.ts).
    const bounds = list.map(g => { g.computeBoundingBox(); return g.boundingBox!.clone(); });
    const merged = mergeGeometries(list); list.forEach(g => g.dispose());
    if (merged) { const mesh = new THREE.Mesh(geo(merged), material); mesh.userData.flightBounds = bounds; scene.add(mesh); }
  }
  // Compact the authored district before adding human-scale tactical cover and
  // dynamic actors. Scaling all three axes preserves the landmark silhouettes.
  // No parent transform is left on the scene: subsequently spawned actors, cars,
  // bullets and movement retain their normal physical dimensions and speed.
  for (const child of scene.children) if (!(child instanceof THREE.Light)) {
    child.position.multiplyScalar(S); child.scale.multiplyScalar(S);
    if (child.userData.treePart) { child.userData.treePart.root.multiplyScalar(S); child.userData.treePart.height *= S; }
  }
  for (const {group} of walkers) group.scale.divideScalar(S);
  for (const obstacle of obstacles) Object.assign(obstacle, marinaBounds(obstacle),
    obstacle.maxY === undefined ? {} : {maxY:obstacle.maxY*S},obstacle.minY===undefined?{}:{minY:obstacle.minY*S});
  // Replace the basin blocker with exact water patches around the floating decks.
  const marinaWaterObstacleSet = marinaWaterObstacles(), campCover = MARINA_CAMP_COVER.map(c=>({...c}));
  obstacles.splice(0,1,...marinaWaterObstacleSet);
  obstacles.push(...campCover);
  const camp=buildMarinaCamp();scene.add(camp.root);

  scene.userData.marinaCamp={center:{x:0,z:-12},radius:MARINA_ISLET.radius,landings:3,landmark:'Merlion',authoredGameplayLocation:true};

  // Authored combat gardens replace the southern lawns with connected courts.
  // Reuse the existing materials/instance batches; solid screens stop both
  // sight and shots, while low planters allow standing fire over their tops.
  for (const [x,z,w,d] of [[0,129,184,50],[147,126,70,54],[-27,180,132,12],[119,180,128,12]]) {
    box(x*S, .025, z*S, w*S, .09, d*S, sand);
    // Paving seams stop one detail short of the court edge, so their ends never share its faces.
    for (let offset=-w/2+4;offset<w/2;offset+=8) box((x+offset)*S,.078,z*S,.07,.012,d*S-2*DETAIL,dark);
    for (let offset=-d/2+4;offset<d/2;offset+=8) box(x*S,.078,(z+offset)*S,w*S-2*DETAIL,.012,.07,dark);
  }
  for (const wall of MARINA_GARDEN_WALLS) {
    const {x,z,width,depth,height}=wall;
    box(x,height/2,z,width,height,depth,cream,scene,true);collider(x,z,width,depth,height);
    box(x,height+.06,z,width+.16,.12,depth+.16,pale);
    // Narrow planted beds at the wall foot; foliage is scenery above masonry.
    const alongZ=depth>width,px=x+(alongZ?1.7:0),pz=z+(alongZ?0:1.7);
    box(px,.3,pz,alongZ?2:width,.6,alongZ?depth:2,cream);
    collider(px,pz,alongZ?2:width,alongZ?depth:2,.6);
    box(px,.62,pz,alongZ?1.7:width-.3,.04,alongZ?depth-.3:1.7,gardenSoil);
    const length=alongZ?depth:width;
    if(height>2) for(let offset=-length/2+.4;offset<length/2;offset+=1.5)
      box(x+(alongZ?-.63:offset),height/2,z+(alongZ?offset:-.73),alongZ?.08:.14,height-.25,alongZ?.14:.08,wood);
    for(let offset=-length/2+1;offset<length/2;offset+=2){
      const plant=new THREE.Mesh(shrubGeo,offset%3?leaf:hedge);
      registerFoliageDrift(plant, .62);
      plant.position.set(px+(alongZ?0:offset),1.05,pz+(alongZ?offset:0));plant.scale.set(1.1,.65,1.1);plant.castShadow=true;scene.add(plant);
    }
  }
  for (const {x,z} of MARINA_GARDEN_PAVILIONS) {
    // Open-sided garden kiosks: substantial end walls break east/west fire,
    // two generous openings let infantry pass through instead of dead-ending.
    box(x,3.35,z,9,.35,5.4,wood,scene,true);
    box(x,3.58,z,9.6,.12,6,pale);
    for (const dx of [-3.6,3.6]) {
      box(x+dx,1.55,z,.6,3.1,4.2,cream,scene,true);collider(x+dx,z,.6,4.2,3.1);
      for(const dz of [-2.3,2.3])box(x+dx,1.65,z+dz,.8,3.3,.15,wood);
    }
    box(x,.6,z+1.3,3,1.2,.6,cream);collider(x,z+1.3,3,.6,1.2);
    box(x,1.25,z+1.3,3.3,.1,.85,wood);
    for(const dx of [-2,0,2])box(x+dx,3.12,z,1.4,.08,.8,pale);
    // A short path joins the front opening to the garden loop.
    box(x,.04,z-3.5,3,.08,3,sand);
  }
  for(const {x,z} of MARINA_GARDEN_KIOSKS){
    box(x,1.8,z,10,3.6,8,cream,scene,true);collider(x,z,10,8,3.6);
    box(x,3.75,z,11.4,.3,9.4,wood,scene,true);
    box(x,3.95,z,11.8,.1,9.8,pale);
    box(x,2.1,z+4.03,7,1.5,.08,dark);
    box(x,1.3,z+4.25,7.4,.16,.65,wood);
    for(const dx of [-4.7,4.7])for(let y=.35;y<3.5;y+=.35)box(x+dx,y,z+4.1,.5,.14,.12,wood);
    box(x,3.1,z+4.12,4,.35,.15,mint);
  }
  scene.userData.marinaCombat = { name:'Compact landmark circuit', authored:true, layoutScale:S,
    walls:MARINA_GARDEN_WALLS.length,pavilions:MARINA_GARDEN_PAVILIONS.length,kiosks:MARINA_GARDEN_KIOSKS.length };

  // Helix Bridge, in world metres. The deck, stairs and piers are walkable
  // structure (marina-routes); this is the steel that names it: two pairs of
  // counter-wound tubes round the deck, clear of anyone standing on it.
  const hx = MARINA_HELIX, helixSteel = roundMetalBars(mat('#c2cacc', { roughness: .22, metalness: .75, envMapIntensity: 1.4 }));
  for (const [turns, radius, thickness] of [[7, 1, .1], [-7, .93, .07]]) for (const phase of [0, Math.PI]) {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= 168; i++) {
      // The tubes wind round the bridge's own line, bow and all.
      const t = i / 168, theta = t * Math.PI * 2 * turns + phase, at = marinaHelixAt((t * 2 - 1) * (hx.halfSpan - .4)), out = Math.cos(theta) * 3.3 * radius;
      points.push(new THREE.Vector3(at.x - at.dz * out, hx.deck + 1.5 + Math.sin(theta) * 2.7 * radius, at.z + at.dx * out));
    }
    curvedMembersWorld.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 336, thickness, 5, false));
  }
  const helixTubes = mergeGeometries(curvedMembersWorld); curvedMembersWorld.forEach(g => g.dispose());
  if (helixTubes) { const mesh = new THREE.Mesh(geo(helixTubes), helixSteel); mesh.name = 'marina-helix-bridge'; mesh.castShadow = true; scene.add(mesh); }
  // Hoops tie the tubes to the deck edge every 5.5 m and light the walk at night.
  for (let x = -hx.halfSpan + 2.75; x < hx.halfSpan; x += 5.5) for (const side of [-1, 1]) {
    const at = marinaHelixAt(x), out = side * (hx.width / 2 + .55);
    box(at.x - at.dz * out, hx.deck + 1.75, at.z + at.dx * out, .1, 3.5, .1, helixSteel);
  }
  // Paved landings where the stairs meet each quay.
  // The west one stops at the river mouth, which is why that landing has no north stair (marina-routes).
  box(hx.stairX, .05, hx.east, 6.4, .1, hx.width + 2 * hx.stairRun + 3, forecourt);
  box(-hx.stairX, .05, hx.west + hx.stairRun / 2 + .5, 6.4, .1, hx.width + hx.stairRun + 2, forecourt);

  // Esplanade forecourt: a paved plaza at the road, planting on the blocks that
  // split the steps, and lamp standards on the concourse edge.
  const ep = MARINA_ESPLANADE, epWidth = ep.maxX - ep.minX, epX = (ep.minX + ep.maxX) / 2;
  box(epX, .05, (ep.plazaZ + ep.foot) / 2, epWidth + 8, .1, ep.plazaZ - ep.foot, forecourt);
  for (let x = ep.minX + 5; x < ep.maxX; x += 8) box(x, .105, (ep.plazaZ + ep.foot) / 2, .1, .012, ep.plazaZ - ep.foot - 2 * DETAIL, dark);
  for (const [from, to] of ep.lowerBlocks) {
    box((from + to) / 2, ep.terrace.y + .3, (ep.foot + ep.terrace.minZ) / 2, to - from - .6, .6, 1.6, hedge);
    collider((from + to) / 2, (ep.foot + ep.terrace.minZ) / 2, to - from - .6, 1.6, ep.terrace.y + .6);
  }
  for (const [from, to] of ep.upperBlocks) if (to - from > 4) {
    const z = (ep.terrace.maxZ + ep.concourse.minZ) / 2;
    box((from + to) / 2, ep.concourse.y + .35, z, to - from - .8, .7, 1.4, hedge);
    obstacles.push({ minX: from + .4, maxX: to - .4, minZ: z - .7, maxZ: z + .7, minY: ep.concourse.y, maxY: ep.concourse.y + .7 });
    for (const x of [from + 1.2, to - 1.2]) { box(x, ep.concourse.y + 2.2, z, .16, 4.4, .16, steel, scene, true); box(x, ep.concourse.y + 4.45, z + .5, .5, .12, 1.3, dark); }
  }
  // Promenade lawn: a stone kerb round the turf and a clipped hedge on the road side.
  const lw = MARINA_LAWN, lawnX = (lw.minX + lw.maxX) / 2, lawnWidth = lw.maxX - lw.minX;
  box(lawnX, lw.y + .05, lw.minZ + .3, lawnWidth, .1, .6, forecourt);
  // The hedge stops short of both ramp heads, leaving their full width to walk.
  box(lawnX, lw.y + .35, lw.maxZ - .4, lawnWidth - 3.2, .7, .6, hedge);
  obstacles.push({ minX: lw.minX + 1.6, maxX: lw.maxX - 1.6, minZ: lw.maxZ - .7, maxZ: lw.maxZ - .1, minY: lw.y, maxY: lw.y + .7 });
  box((lw.block[0] + lw.block[1]) / 2, lw.y + .3, (lw.foot + lw.minZ) / 2, lw.block[1] - lw.block[0] - .6, .6, 1.6, hedge);
  collider((lw.block[0] + lw.block[1]) / 2, (lw.foot + lw.minZ) / 2, lw.block[1] - lw.block[0] - .6, 1.6, lw.y + .6);
  // Flyer forecourt reaches the road, so the grand stair has an approach.
  box(154.8, .05, -142.7, 14, .1, 14.2, forecourt);

  // Promenade on the block module, in world metres: 1 m granite slabs that
  // abut with no joints (their tone varies instead), a boardwalk of 0.5 m
  // planks, and a rail of 0.1 m posts and rails. The earlier 1.4 cm
  // paver joints exposed the slab below as dotted lines and AO shimmer.
  const slabTones = ['#a7a7a2', '#a3a39e', '#9f9f9a'].map(c => mat(c)), bandSlab = mat('#7d817f');
  const paving = { minX: -54, maxX: 54, minZ: 39.5, maxZ: 47.5, top: .0645 };
  const slabs = new Map<THREE.Material, THREE.Matrix4[]>(), slabMatrix = new THREE.Object3D();
  for (let x = paving.minX; x < paving.maxX; x += SLAB) for (let z = paving.minZ; z < paving.maxZ; z += SLAB) {
    // Darker expansion bands (south-waterfront.png) are whole slab columns.
    const column = Math.round(x + SLAB / 2 - paving.minX), band = [15, 34, 53, 72, 91].includes(column);
    const ix = Math.round(x - paving.minX), iz = Math.round(z - paving.minZ);
    const hash = Math.sin(ix * 12.9898 + iz * 78.233) * 43758.5453;
    const material = band ? bandSlab : slabTones[Math.floor((hash - Math.floor(hash)) * 3)];
    slabMatrix.position.set(x + SLAB / 2, paving.top - .015, z + SLAB / 2); slabMatrix.scale.set(SLAB, .03, SLAB); slabMatrix.updateMatrix();
    const list = slabs.get(material) ?? []; list.push(slabMatrix.matrix.clone()); slabs.set(material, list);
  }
  for (const [material, list] of slabs) {
    const slabMesh = new THREE.InstancedMesh(boxGeo, material, list.length); slabMesh.name = 'marina-promenade-slabs';
    list.forEach((m, i) => slabMesh.setMatrixAt(i, m)); slabMesh.receiveShadow = true; slabMesh.computeBoundingSphere(); scene.add(slabMesh); instances.push(slabMesh);
  }
  const railStart = scene.children.length;
  const railRuns: [number, number, number, 'x' | 'z'][] = [
    [-48.3, 19, -54.35, 'x'], [22, MARINA_BASIN.corner[0][0], -54.35, 'x'],
    [-54.3, MARINA_RIVER.mouth.north - .2, -48.35, 'z'], [MARINA_RIVER.mouth.south + .2, MARINA_BASIN.chord, -48.35, 'z'], [MARINA_BASIN.corner[8][1], MARINA_BASIN.chord, 48.35, 'z'],
  ];
  // The bay rail keeps its compacted 0.7 m height (1.16 authored), so it stays
  // below crouching eye height and leaves the bayfront's cover and sightlines as they were.
  const railHeight = snap(1.16 * S);
  for (const [from, to, at, axis] of railRuns) {
    const along = (a: number, y: number, size: number, h: number) => axis === 'x' ? box(a, y, at, size, h, RAIL.rail, steel) : box(at, y, a, RAIL.rail, h, size, steel);
    // The lower rail stays above 0.35 m, where ground cover would take it for a kerb.
    for (const y of [railHeight - 3 * DETAIL + DETAIL / 2, railHeight - DETAIL / 2]) along((from + to) / 2, y, to - from, DETAIL);
    const posts = Math.max(1, Math.round((to - from) / RAIL.spacing));
    for (let i = 0; i <= posts; i++) along(from + (to - from) * i / posts, railHeight / 2, RAIL.post, railHeight);
  }
  for (const rail of scene.children.slice(railStart)) rail.userData.rainContact = 'rail';

  // Snap every generic box and its collider to the 0.1 m detail grid with the
  // 0.1 m thickness floor, in world metres. Landmarks with curves or
  // distinctive silhouettes keep their authored geometry, as do groups
  // (Merlion, camp, Flyer, people), rotated members and the water.
  scene.userData.blockModule = true;
  const freeform = (x: number, z: number) => SHAPE_FREEFORM_ZONES['marina-bay'].some(r => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
  for (const child of scene.children) {
    if (!(child instanceof THREE.Mesh) || child.geometry !== boxGeo || child instanceof THREE.InstancedMesh) continue;
    if (child.rotation.x || child.rotation.y || child.rotation.z || freeform(child.position.x, child.position.z)) continue;
    const b = snapModuleBox(child.position.x, child.position.y, child.position.z, child.scale.x, child.scale.y, child.scale.z);
    child.position.set(b.x, b.y, b.z); child.scale.set(b.w, b.h, b.d);
  }
  const protectedObstacles = new Set([...marinaWaterObstacleSet, ...campCover]);
  obstacles.forEach((o, i) => {
    if (protectedObstacles.has(o) || o.minY !== undefined || freeform((o.minX + o.maxX) / 2, (o.minZ + o.maxZ) / 2)) return;
    obstacles[i] = snapFootprint(o);
  });

  // The west bank: paved ground, the river, the curved streets and the city blocks (marina-river.ts).
  buildMarinaWestBank({ scene, obstacles, box, geo, mat, crownGeo: shrubGeo, water,
    palm: (x, z, height) => { palms.place('royal', scene, x, 0, z, height); obstacles.push({ minX: x - .3, maxX: x + .3, minZ: z - .3, maxZ: z + .3, maxY: height + .6 }); },
    own: material => { materials.push(material); },
    m: { cream, pale, glass, dark, steel, stone, wood, hedge, leaf, trunk, road, white, quay, paving: forecourt, slab: slabTones[0], sett: bandSlab, grass } });

  // Record which reviewed images informed authored features (not photogrammetry).
  scene.userData.qualityDetails = qualityDetails;
  scene.userData.referenceFeatures = ['museum-shell', 'bay-skyline', 'fullerton-materials', 'fullerton-glazing', 'sands-canopy', 'sands-streetscape', 'south-waterfront', 'south-palms', 'merlion-waterfront-east', 'bayfront-gardens-east', 'south-promenade-north', 'gardens-grove-03-0', 'conservatory-road-03-90', 'barrage-approach-03-180', 'east-garden-03-180', 'flyer-road-03-270', 'float-waterfront-03-90', 'esplanade-road-03-180', 'promenade-road-03-180', 'downtown-green-03-180', 'marina-one-street-03-90'];

  const stamps = MARINA_STAMPS.map(point => {
    const group = new THREE.Group(); group.position.set(point.x, 3, point.z);
    const ring = new THREE.Mesh(geo(new THREE.TorusGeometry(1.5, 0.16, 6, 20)), orange); group.add(ring);
    const gem = new THREE.Mesh(geo(new THREE.OctahedronGeometry(0.65)), cream); group.add(gem); scene.add(group); return group;
  });
  const car = new THREE.Group(); car.visible = false; scene.add(car);
  box(0, 0.8, 0, 2.3, 0.7, 4.4, mint, car, true); box(0, 1.4, -0.3, 1.85, 0.9, 2.3, glass, car, true); box(0, 1.95, -0.3, 1.95, 0.18, 2.45, mint, car);
  box(0, 0.72, -2.23, 2.1, 0.2, 0.12, pale, car); box(0, 0.75, 2.23, 2.1, 0.2, 0.12, orange, car);
  const wheelGeo = geo(new THREE.CylinderGeometry(0.48, 0.48, 0.3, 10));
  for (const x of [-1.15, 1.15]) for (const z of [-1.35, 1.35]) { const wheel = new THREE.Mesh(wheelGeo, dark); wheel.rotation.z = Math.PI / 2; wheel.position.set(x, 0.5, z); car.add(wheel); }
  captureRainReceivers(scene);
  scene.userData.rainReceivers.push(...camp.root.userData.rainReceivers);
  // Repeated façade/paving/railing and palm details share batched draw calls.
  // Leave unique landmark geometry, the water surfaces and car/boat children alone.
  // Capture actual foliage surfaces after compaction, before batching removes
  // the individual crowns/fronds. Trunks never emit leaves.
  captureFoliageDrift(scene, ['#5d8a3c', '#7e9c40', '#b19a45', '#8b6b3c', '#4f7d3d']);
  instances.push(...batchTrees(scene, geo, m => materials.push(m)));
  const batches = new Map<string, THREE.Mesh[]>();
  for (const child of [...scene.children]) {
    if (!(child instanceof THREE.Mesh) || child instanceof THREE.InstancedMesh || Array.isArray(child.material)) continue;
    const material = child.material as THREE.Material, key = `${child.geometry.uuid}:${material.uuid}:${child.castShadow}`;
    const batch = batches.get(key) || []; batch.push(child); batches.set(key, batch);
  }
  for (const batch of batches.values()) {
    if (batch.length < 2) continue;
    const mesh = new THREE.InstancedMesh(batch[0].geometry, batch[0].material, batch.length);
    mesh.castShadow = batch[0].castShadow; mesh.receiveShadow = true;
    batch.forEach((item, i) => { item.updateMatrix(); mesh.setMatrixAt(i, item.matrix); scene.remove(item); });
    mesh.computeBoundingSphere(); scene.add(mesh); instances.push(mesh);
  }
  // Levolution (docs/LEVOLUTION.md): a rain tree north of the garden road comes down south across it, clear of the carriageway until it falls. The Flyer and
  // SkyPark events are a different matter and stand outside this arena.
  stageTree(createStageKit({ scene, obstacles, geometries, materials }), 'garden-tree', 24, 88, 0, 13);
  return withMarinaInteriors(withBuildingLifts(withVerticalPlaces({
    scene, obstacles, car, stamps,
    animate(time: number) { animateTrees(scene, time); water.userData.setTime(time); stamps.forEach((stamp, i) => { stamp.rotation.y = time * 0.5; stamp.position.y = 3 + Math.sin(time * 1.7 + i) * 0.35; });
      walkers.forEach(({ group, x, z, axis, phase }) => { const offset = Math.sin(time * 0.09 + phase) * 10; group.position.set((x + (axis === 'x' ? offset : 0))*S, Math.abs(Math.sin(time * 4 + phase))*0.04*S, (z + (axis === 'z' ? offset : 0))*S); group.rotation.y = (axis === 'x' ? Math.PI / 2 : 0) + (Math.cos(time * 0.09 + phase) > 0 ? Math.PI : 0); });
    },
    dispose() { merlion.dispose(); camp.dispose(); instances.forEach(mesh => mesh.dispose()); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); sun.shadow.map?.dispose(); },
  }, [...MARINA_VERTICAL_PLACES,...MARINA_LANDMARK_PLACES]),MARINA_LIFTS));
}
