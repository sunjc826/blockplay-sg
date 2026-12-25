import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import { createPalmKit } from './palm-models';
import { withMarinaInteriors, skyparkPlanterPlants } from './marina-interiors';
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
import { MARINA_BOUNDS, type Obstacle } from './marina-collision';
import { createWaterMaterial } from './water';
import { captureRainReceivers } from './rain-receivers';
import { MARINA_GARDEN_PAVILIONS, MARINA_GARDEN_WALLS, MARINA_GARDEN_KIOSKS } from './marina-combat';
import { buildMarinaCamp } from './marina-camp';
import { marinaWaterObstacles, MARINA_CAMP_COVER, MARINA_ISLET } from './marina-water';
import { MARINA_HELIX, MARINA_ESPLANADE, MARINA_LAWN } from './marina-routes';
import { marinaHelixAt } from './marina-helix';
import { MARINA_LOOK } from './district-look';
import { BAND, BAY, DETAIL, RAIL, SHAPE_FREEFORM_ZONES, SLAB, STOREY, snap, snapFootprint, snapModuleBox } from './block-module';
import { stageTree } from './stage-props';
import { createSceneKit } from './scene-kit';
import { buildMarinaCannonball } from './marina-cannonball';
import { accelerateTriangleRaycast } from './triangle-raycast';
import { MARINA_RIVER, MARINA_WEST_ROADS } from './marina-river';
import { MARINA_BASIN } from './marina-basin';
import { buildMarinaWestBank } from './marina-west-bank';
import { buildMarinaShells, shellObstacles } from './marina-esplanade-shells';
import { buildMarinaShoppes, shoppesObstacles, shoppesPlanterPalms } from './marina-shoppes';
import { createPlantKit } from './plant-models';
import { buildMarinaArcade, arcadeObstacles, arcadeTrees } from './marina-arcade';
import { MARINA_GARDENS, buildMarinaGardens, gardenInLake, gardenObstacles, gardenPlants, gardenTrunkPlanting } from './marina-gardens';
import { buildMarinaMuseum, museumHeight, museumObstacles } from './marina-museum';
import { MARINA_GLASSHOUSES, buildMarinaGlasshouse, glasshouseObstacles, flowerDomeTrees } from './marina-glasshouses';
import { AUTHORED_ROADS, MARINA_KERBED } from './marina-streets';
import { buildMarinaStreetGround } from './marina-street-ground';
import { streetKeepClear } from './street-furniture';
import { getFpsDistrict } from './fps-districts';
import { FPS_SPAWN, FPS_TARGETS } from './fps-rules';
import { zoneSectors } from './zone-sectors';
import { DISTRICT_TEAM_ARENAS } from './district-team-arenas';

export const MARINA_SPAWN = marinaPoint({ x: -44, z: 67, yaw: -0.82 });
// Authoring scale 0.54: SkyPark 340 × 38m, elevation 200m (Arup/MBS).
// The compact district applies a further uniform scale to the authored scene.
const AUTHORED_LANDMARKS = { towerHeight: 108, skyParkLength: 183.6, skyParkWidth: 20.52 };
/**
 * The bay is a basin, not a painted floor: quay walls drop from the promenade
 * to a bed three metres down, and the water stands a little below the quay
 * edge, as it does at a real seawall. The surface is what shots and the eye
 * meet; the bed is what you see through it when looking down.
 */
const AUTHORED_BAY = { minX: -80, maxX: 80, minZ: -90, maxZ: 50, surface: -0.4, bed: -3 };
/** Shade trees on the south road's kerb, authored x at z 83.5. */
const SOUTH_SHADE_TREES = [-77, -7, 63];
export const MARINA_LANDMARKS = { towerHeight:108*S, skyParkLength:183.6*S, skyParkWidth:20.52*S, museumHeight:museumHeight() };
export const MARINA_BAY = { ...marinaBounds(AUTHORED_BAY), surface:AUTHORED_BAY.surface*S, bed:AUTHORED_BAY.bed*S };
/** The road out to Raffles Place runs on past the edge; the map's line stops where a car can still stand. */
export const MARINA_MAP_ROADS = [...AUTHORED_ROADS.map(r => ({ points:r.points.map(marinaPoint).map(p => ({ ...p, x:Math.max(-199, p.x) })) })), ...MARINA_WEST_ROADS];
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

export function buildMarinaScene(options: { batchFlyer?: boolean } = {}) { return takeAllSteps(buildMarinaSteps(options)); }
/** `buildMarinaScene`, able to stop between its parts. */
export function* buildMarinaSteps(options: { batchFlyer?: boolean } = {}) {
  // The trial district for the deliberate look: gradient sky, haze, baked indirect light and grade.
  const kit = createSceneKit({
    background: '#a8cde8', fogColor: '#b8cfdf', fogNear: 290, fogFar: 850, look: MARINA_LOOK,
    hemisphere: { sky: '#e4efff', ground: '#71746e', intensity: 1.65 },
    sun: { x: -120, y: 190, z: 90, color: '#fff5e7', intensity: 2.1 },
    shadow: { extent: 405, depth: 370, near: 1, far: 850, bias: -0.0006, normalBias: 0.3 },
  });
  const { scene, sun, geo, keep, box } = kit;
  // Prototype: sunlight bounced off walls and ground, baked into probes (`bounce-volume.ts`; `r_gi 0` in the console turns it off).
  scene.userData.bounceLight = true;
  /** Batches of whole buildings made by `instanceStaticMeshes`; the kit's own batches it frees itself. */
  const instances: THREE.InstancedMesh[] = [];
  const qualityDetails = { esplanadeSunshades: 0, wheelCapsules: 0, conservatoryGlazingSegments: 0, sandsMullions: 0 };
  const obstacles: Obstacle[] = kit.obstacles;
  obstacles.push({ minX: -80, maxX: 80, minZ: -90, maxZ: 50, maxY: 2 }); // stands in for the bay until its water patches replace it
  const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra }));
  const boxGeo = kit.unit;
  const cream = mat('#cbc9c1'), pale = mat('#efefeb'), glass = mat('#6287ab', { roughness: 0.3, metalness: 0.08 }), dark = mat('#424e53');
  const sand = mat('#92938f'), white = mat('#eeeeea'), leaf = mat('#316c35'), trunk = mat('#83776a');
  const orange = mat('#ed8e42'), mint = mat('#5dafa6');
  const water = keep(createWaterMaterial({ deep: '#1d4750', shallow: '#3d7c84', sky: '#8db6d4', horizon: '#557788', sun: sun.position, clarity: 0.55, choppiness: 0.9 }));
  const steel = roundMetalBars(mat('#a6afb2', { roughness: 0.24, metalness: 0.7, envMapIntensity: 1.4 })), wood = mat('#766257'), hedge = mat('#466b2d');
  const detail = (source: THREE.MeshStandardMaterial, width: number, backing?: THREE.Color) => {
    return keep(filterThinDetail(source, width * S, backing));
  };
  const frontBand = detail(steel, .09, glass.color), frontFrame = detail(steel, .1, glass.color);
  const rearBand = detail(pale, .12, glass.color), rearFrame = detail(pale, .13, glass.color);
  const collider = (x: number, z: number, w: number, d: number, maxY = 6.8) => obstacles.push({ maxY, minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  function beam(from: THREE.Vector3, to: THREE.Vector3, width: number, material: THREE.Material, parent: THREE.Object3D = scene) {
    const middle = from.clone().add(to).multiplyScalar(0.5);
    const mesh = box(middle.x, middle.y, middle.z, width, from.distanceTo(to), width, material, parent, true);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()); return mesh;
  }
  // Curved steel authored after compaction, already in world metres.
  const curvedMembersWorld: THREE.BufferGeometry[] = [], forecourt = mat('#9c9d97');
  // Ground and the sand apron are laid round the basin rather than across it,
  // so looking down into the bay shows its bed and walls, not a lawn.
  const bay = AUTHORED_BAY;
  const grass = mat('#687d4e');
  // West of the bay the ground is the paved city laid by marina-west-bank, with the river cut through it,
  // so the lawn and the sand apron stop at its edge (world x -44 north of the bay).
  const westEdge = -44 / S;
  // Round the bowl the ground is the bay apron, also laid by marina-west-bank: paving out to world x 53 on the
  // east and z 39.5 on the south. The lawns and the sand start at its edge.
  const apron = { x: 53 / S, z: 39.5 / S };
  // The lawn itself is laid after compaction, cut back to the kerbs (marina-street-ground).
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
  // The roads are laid after compaction, a kerb below the pavements (marina-streets, marina-street-ground). Round the
  // bay they run on three sides; Raffles Quay (marina-river) closes the ring on the west.
  box(0, 0, (apron.z + 80) / 2, 185, 0.15, 80 - apron.z, sand);
  box(121, 0, 62, 32, 0.15, 24, sand);
  // Promenade paving, boardwalk and bay rails are laid after compaction, in
  // world metres on the block module (see `promenadeOnModule`).
  // Curbside planting and human-scale street lights.
  for (let x = -76; x <= 76; x += 38) {
    box(x, 3.7, 81, 0.17, 7.4, 0.17, steel, scene, true);
    box(x, 7.45, 80.4, 0.65, 0.16, 1.5, dark);
    box(x, 0.6, 80.5, 0.75, 1.2, 0.65, dark); collider(x, 81, 0.8, 0.8, 7.8);
  }
  // Royal palms (Roystonea regia, palm-species.ts): the waterfront promenade's allee is Roystonea.
  const palms = createPalmKit({ geometry: geo, material: keep });
  function palm(x: number, z: number, height = 11, parent: THREE.Object3D = scene, collision = true, base = 0) {
    palms.place('royal', parent, x, base, z, height);
    if (collision) collider(x, z, 1, 1, base + height + 1);
  }
  // Palms on the raised lawn (marina-routes) are rooted in it, not in the paving below.
  for (let x = -84; x <= 84; x += 14) {
    const base = x * S > MARINA_LAWN.minX && x * S < MARINA_LAWN.maxX ? MARINA_LAWN.y / S : 0;
    if (Math.abs(x * S - (MARINA_LAWN.minX - MARINA_LAWN.ramp)) < 1.5) continue; // the foot of the west ramp
    palm(x, 75, 8.5 + Math.abs(x % 3), scene, true, base); box(x, base + 0.12, 75, 2, 0.24, 2, hedge);
    yield;
  }
  // The two northern pairs made way for the Helix Bridge stairs on each shore.
  // The east row stands back from the bowl; the west row and the south benches follow its rim (marina-bay-edge).
  // Three palms on the east promenade, clear of the two squares that open onto it.
  for (const z of [-47, 3, 53]) palm(92, z);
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
  // The kerb planters' row is a planter shorter at each end, where the south road's two zebra crossings are (marina-streets).
  const southCrossing = (x: number) => MARINA_KERBED.crossings.some(c => c.road === 'south-road' && Math.abs(x * S - c.x) < 4.5);
  /** Planting on the Supertree trunks, in world metres: where on the trunk, and which way out. */
  const trunkPlanting: { x: number; z: number; y: number; angle: number; r: number; n: number }[] = [];
  for (let x = -84; x <= 84; x += 7) if (!southCrossing(x)) {
    box(x,.2,82.5,5.6,.4,1.5,cream); collider(x,82.5,5.6,1.5,1.25); // planted after compaction
  }
  // The shade trees themselves are planted from the species kit after compaction; only their trunks collide.
  for (const x of SOUTH_SHADE_TREES) collider(x, 83.5, 1, 1, 10);

  // The Shoppes is built after compaction, in world metres (marina-shoppes).
  const bollardGeo = geo(new THREE.CylinderGeometry(0.2, 0.2, 1, 8));
  for (const x of [-70, -14, 42, 70]) { box(x, 0.35, 81, 11, 0.7, 2.6, cream); box(x, 0.9, 81, 10.5, 0.6, 2.1, hedge); collider(x, 81, 11, 2.6, 1.6); }

  // Three slender blue-glass towers. Curved/splayed lower legs are approximated
  // by offset floor bands; dimensions share the same 0.54 landmark scale.
  const h = AUTHORED_LANDMARKS.towerHeight;
  // Each floor band is too short for automatic building windows. Author the
  // room panes between its mullions so occupancy lighting follows the splay.
  // Every pane is a hotel room's window: the room shows behind it up close.
  const sandsGlass = keep(glass.clone()); sandsGlass.userData.nightWindow = true; sandsGlass.userData.nightRooms = 'hotel';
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
        yield;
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
  // The ArtScience Museum is built after compaction, in world metres (marina-museum).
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
  // The western one made way for the river, and the one west of Bayfront Road for the Esplanade Mall (marina-arcade).
  for (const i of [7]) tower(-130 + i * 36, -153, 19 + i % 3 * 3, 30 + (i * 17) % 48, 20, i);

  // New connected district circuit: original bay retained, with a longer route
  // behind the skyline and Sands. Distances remain compressed for game pacing.
  const gardenSoil = mat('#746957');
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
  // Sheares Link reference: alternating black/white curbs and double yellow roadside lines (Bayfront Avenue's
  // painted kerbs, marina-streets), dense planting and a broad rain-tree canopy.
  for (let z = -158; z <= 122; z += 28) {
    box(201, 0.35, z, 3, 0.7, 15, hedge);
    collider(260, z, 1, 1); // a rain tree, planted from the species kit after compaction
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
  yield;
  // The two shells are built after compaction, in world metres (marina-esplanade-shells).
  // The middle palm made way for the stair that drops from the concourse between the shells; the west one stands clear of the grown concourse.
  for (const x of [-98, 43]) { palm(x, -202, 9); box(x, 0.5, -202, 6, 1, 3, hedge); collider(x, -202, 6, 3); }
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
  // The straight avenue and its three cross paths made way for the winding walks of marina-gardens.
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
      // The trunk's planting is set after compaction, from the species kit.
      for (const y of [3, 6, 9, 12, 15]) trunkPlanting.push({ x: x * S, z: z * S, y: (y + (i % 3) * .35) * S, angle, r: (2.5 - 1.1 * y / 21) * S, n: i });
    }
  }
  // Golden rails and grey decking echo the skywalk palette at ground level;
  // elevated walkability is deliberately not implied by this flat controller.
  // The two conservatories are built after compaction, in world metres (marina-glasshouses).
  // Promenade-road references show planted flyover supports and coach bays.
  // This is scenery above the ground route, not a second driveable level.
  // It stands 3 m north of where it was drawn: its south piers stood in Raffles Avenue's carriageway.
  const flyoverZ = -232;
  box(257, 16, flyoverZ, 150, 1.7, 14, cream);
  for (let x = 185; x <= 329; x += 8) box(x, 14.6, flyoverZ, 0.75, 1.2, 13.6, cream);
  for (const z of [flyoverZ - 6.7, flyoverZ + 6.7]) box(257, 17.3, z, 150, 1, 0.4, pale);
  for (const x of [193, 253, 313]) {
    for (const z of [flyoverZ - 4, flyoverZ + 4]) {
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
  const roofPlanting: { x: number; z: number; n: number }[] = [];
  for (const x of [-185, -133, -81, 67, 119, 171]) for (const side of [-1, 1]) {
    const px = x + side * 11;
    box(px, 12.02, 200, 6.7, .05, 1.7, gardenSoil);
    for (const dz of [201.25, 201.6, 201.95, 202.3, 202.65]) box(px, 11.38, dz, 6.6, .12, .25, wood);
    for (const dx of [-2.4, -1.2, 0, 1.2, 2.4]) {
      roofPlanting.push({ x: (px + dx) * S, z: 200 * S, n: Math.round(dx / 1.2) });
    }
    // Paving seams mark a clear route around the planted seating island.
    if (side === -1) for (const z of [190, 194, 208, 212]) box(x, 10.812, z, 38, .014, .06, sand);
  }
  // Consistent street furniture fills long walks while preserving lane edges.
  for (let x = -280; x <= 325; x += 30) for (const z of [239, -282]) {
    if (z < 0 && x < 140) continue; // the north road west of the Flyer gave way to the Padang and Marina Centre, and Bayfront Road runs where the first lamp stood
    box(x, 3.6, z, 0.14, 7.2, 0.14, steel); box(x + 0.7, 7.2, z, 1.5, 0.15, 0.45, dark); collider(x, z, 0.35, 0.35);
    if (x % 60 === 20) { box(x + 7, 0.6, z, 3.5, 0.3, 0.8, wood); collider(x + 7, z, 3.5, 0.8); }
  }
  for (let z = -260; z <= 235; z += 33) for (const x of [-325, 368]) {
    if (x < 0 && z > -240 && z < -180) continue; // the river
    if (x < 0 && z > 195) continue; // the road to Raffles Place and its banks
    if (x > 0 && (gardenInLake(x * S, z * S, 3) || Math.abs(z * S - MARINA_GARDENS.boardwalk.z) < 6)) continue; // the garden lake and its boardwalk
    palm(x, z, 9 + Math.abs(z % 3));
    box(x, 0.25, z, 4, 0.5, 4, cream); collider(x, z, 4, 4);
  }
  // Black/white kerb blocks, paired yellow edge lines and gullies observed in
  // the 2024 Marina Gardens Drive and 2018 Esplanade exterior references are the street ground's now
  // (marina-streets): painted kerbs on the stretch of that road that still stands, south of the gardens.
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
  yield;
  { const built = buildMarinaShells(MARINA_ESPLANADE.concourse.y); scene.add(built.group); obstacles.push(...shellObstacles(MARINA_ESPLANADE.concourse.y)); qualityDetails.esplanadeSunshades = built.shades;
    built.group.traverse(node => { const part = node as THREE.Mesh; if (part.geometry) { geo(part.geometry); keep(part.material as THREE.Material); } }); }
  yield;
  { const built = buildMarinaShoppes(); scene.add(built.group); obstacles.push(...shoppesObstacles());
    built.group.traverse(node => { const part = node as THREE.Mesh; if (part.geometry) { geo(part.geometry); keep(part.material as THREE.Material); } }); }
  yield;
  { const built = buildMarinaArcade(); scene.add(built.group); obstacles.push(...arcadeObstacles());
    built.group.traverse(node => { const part = node as THREE.Mesh; if (part.geometry) { geo(part.geometry); keep(part.material as THREE.Material); } }); }
  yield;
  { const built = buildMarinaGardens({ water }); scene.add(built.group); obstacles.push(...gardenObstacles());
    built.group.traverse(node => { const part = node as THREE.Mesh; if (part.geometry) { geo(part.geometry); keep(part.material as THREE.Material); } }); }
  yield;
  // What grows in the new places is the island's own species, modelled as the Botanic Gardens' are (plant-models,
  // palm-models), in world metres: the gardens' trees and beds, the mall's rain trees and the Shoppes' palm clumps.
  const plants = createPlantKit({ geometry: geo, material: keep });
  { for (const p of gardenPlants()) { if (p.kit === 'plant') plants.place(p.species as Parameters<typeof plants.place>[0], scene, p.x, -.08, p.z, p.height); else palms.place(p.species as Parameters<typeof palms.place>[0], scene, p.x, -.08, p.z, p.height); yield; }
    for (const t of arcadeTrees()) plants.place('yellow-rain-tree', scene, t.x, 0, t.z, 8.5);
    // The older rows, once box trunks under blobs: shade trees along the south road and the rain trees east of the hotel.
    for (const x of SOUTH_SHADE_TREES) plants.place('tembusu', scene, x * S, 0, 83.5 * S, 8 + Math.abs(x % 3) * .5);
    // Smaller beside the glasshouses, so no crown grows into their arches.
    for (let z = -158; z <= 122; z += 28) plants.place('rain-tree', scene, 260 * S, 0, z * S, (z < -60 ? 8.5 : 10.5) + Math.abs(z % 3) * .5);
    // Roof-garden troughs, the SkyPark's planters and the Flower Dome's trees.
    for (const p of roofPlanting) plants.place(p.n % 2 ? 'heliconia' : 'torch-ginger', scene, p.x, 12.04 * S, p.z, .8);
    for (const p of skyparkPlanterPlants()) plants.place(p.n % 2 ? 'torch-ginger' : 'heliconia', scene, p.x, p.base, p.z, .85);
    for (const t of flowerDomeTrees()) plants.place('tembusu', scene, t.x, t.base, t.z, t.height);
    // Supertree trunks: tufts of ginger and heliconia leaning out of the trunk, as a planted column does.
    for (const p of [...trunkPlanting, ...gardenTrunkPlanting()]) {
      const placed = plants.place(p.n % 3 ? 'heliconia' : 'torch-ginger', scene, p.x + Math.cos(p.angle) * p.r, p.y, p.z + Math.sin(p.angle) * p.r, 1.5);
      for (const mesh of [placed.wood, placed.leaf]) if (mesh) { mesh.rotation.order = 'YXZ'; mesh.rotation.y = Math.atan2(Math.cos(p.angle), Math.sin(p.angle)); mesh.rotation.x = .85; }
    }
    // The south road's kerb planters: heliconia and torch ginger by turns, where red and lime blobs lay.
    for (let x = -84; x <= 84; x += 7) if (!southCrossing(x)) for (const dx of [-1.4, 1.4])
      plants.place(x % 2 ? 'heliconia' : 'torch-ginger', scene, (x + dx) * S, .4 * S, 82.5 * S, 1.3 + Math.abs((x + dx) % 2) * .2);
    for (const p of shoppesPlanterPalms()) palms.place('sealing-wax', scene, p.x, p.base, p.z, p.height); }
  { const built = buildMarinaMuseum({ water }); scene.add(built.group); obstacles.push(...museumObstacles());
    built.group.traverse(node => { const part = node as THREE.Mesh; if (part.geometry) { geo(part.geometry); keep(part.material as THREE.Material); } }); }
  yield;
  for (const house of MARINA_GLASSHOUSES) {
    const built = buildMarinaGlasshouse(house); scene.add(built.group); obstacles.push(...glasshouseObstacles(house)); qualityDetails.conservatoryGlazingSegments += built.bars;
    built.group.traverse(node => { const part = node as THREE.Mesh; if (part.geometry) { geo(part.geometry); keep(part.material as THREE.Material); } });
    yield;
  }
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
    for(let offset=-length/2+.8;offset<length/2-.4;offset+=1){
      // Kept under head height, so a low wall's bed never hides who stands behind it.
      plants.place(Math.round(offset)%3?'heliconia':'torch-ginger',scene,px+(alongZ?0:offset),.64,pz+(alongZ?offset:0),.95);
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
    yield;
    curvedMembersWorld.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 336, thickness, 5, false));
  }
  const helixTubes = mergeGeometries(curvedMembersWorld); curvedMembersWorld.forEach(g => g.dispose());
  if (helixTubes) { const mesh = new THREE.Mesh(geo(helixTubes), helixSteel); mesh.name = 'marina-helix-bridge'; mesh.castShadow = true; accelerateTriangleRaycast(mesh); scene.add(mesh); }
  yield;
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
    yield;
  }
  const protectedObstacles = new Set([...marinaWaterObstacleSet, ...campCover]);
  obstacles.forEach((o, i) => {
    if (protectedObstacles.has(o) || o.minY !== undefined || freeform((o.minX + o.maxX) / 2, (o.minZ + o.maxZ) / 2)) return;
    obstacles[i] = snapFootprint(o);
  });

  // The streets, a kerb below the pavements (marina-streets, docs/STREET-LEVEL.md): tarmac, kerbs, verges, footways,
  // road paint and zebras, with the lawn cut back to the kerb. The flat slabs laid above (aprons, courts, forecourts)
  // are trimmed back to the footways, and the gardens' walks stop where the footways begin.
  const streetTextures: THREE.Texture[] = [];
  yield;
  const streetGround = buildMarinaStreetGround({ scene, geo, material: m => { keep(m); }, texture: t => { streetTextures.push(t); }, unit: boxGeo, box, tarmac: mat('#50565a'), grass });
  yield;
  streetGround.trimBoxes();
  for (const name of ['Marina gardens path', 'Marina gardens edge']) { const walk = scene.getObjectByName(name); if (walk instanceof THREE.Mesh) streetGround.behindFootways(walk); yield; }

  // The west bank: paved ground, the river, the curved streets and the city blocks (marina-river.ts).
  buildMarinaWestBank({ scene, obstacles, box, geo, mat, water, offRoad: streetGround.offRoad, underFootways: streetGround.underFootways,
    plant: (species, x, z, height) => { plants.place(species, scene, x, 0, z, height); },
    palm: (x, z, height) => { palms.place('royal', scene, x, 0, z, height); obstacles.push({ minX: x - .3, maxX: x + .3, minZ: z - .3, maxZ: z + .3, maxY: height + .6 }); },
    own: material => { keep(material); },
    m: { cream, pale, glass, dark, steel, stone, wood, hedge, leaf, trunk, quay, paving: forecourt, slab: slabTones[0], sett: bandSlab, grass } });
  yield;

  // The verges' trees and the crossings' bollards, which stop a bullet and a body: clear of what already stands, of
  // the district's edge and of every place someone is put down or sent to (the spawn and stamps, both ranges, the
  // sectors' anchors, the arenas' starts, patrols and control points with their stations).
  const streetLaid = streetGround.finish();
  {
    const range = getFpsDistrict('marina-bay'), vehicles = Object.values(range.vehicles), arenas = DISTRICT_TEAM_ARENAS.filter(a => a.region === 'marina-bay');
    const marks: { x: number; z: number }[] = [range.spawn, ...range.targets, FPS_SPAWN, ...FPS_TARGETS, ...zoneSectors('marina-bay').flatMap(sector => [...sector.anchors, ...sector.foodAnchors ?? []]),
      ...arenas.flatMap(a => [...Object.values(a.spawns).flat(), ...a.patrols, ...(a.sites ?? []).flatMap(site => [site, { x: site.x, z: site.z - 5.5 }])])];
    const kept = streetKeepClear('marina-bay', [MARINA_SPAWN, ...MARINA_STAMPS]), edge = MARINA_BOUNDS;
    const unclaimed = (x: number, z: number, room: number) => kept(x, z, room) && marks.every(p => Math.hypot(p.x - x, p.z - z) > room + 1.5) && vehicles.every(v => Math.hypot(v.x - x, v.z - z) > room + 6);
    const fits = (x: number, z: number, r: number) => x > edge.minX + 4 && x < edge.maxX - 4 && z > edge.minZ + 4 && z < edge.maxZ - 4
      && !obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
    const field = MARINA_KERBED.field(), street = (x: number, z: number) => MARINA_KERBED.streets[field.nearest(x, z)]?.id;
    for (const t of streetLaid.trees) {
      const id = street(t.x, t.z), alongX = id !== 'bayfront-avenue';
      // One tree in two: every 24 m. Bayfront Avenue's east side has the gardens' own rain trees, and the flyover
      // stands over Raffles Avenue's north verge east of x 107.
      if (Math.floor(((alongX ? t.x : t.z) + 1200) / 12) % 2) continue;
      if (id === 'bayfront-avenue' && t.x > 142.8 || id === 'raffles-avenue' && t.z < -130.8 && t.x > 105) continue;
      if (!fits(t.x, t.z, 1.5) || !unclaimed(t.x, t.z, 4)) continue;
      plants.place(id === 'harbour-road' ? 'tembusu' : id === 'bayfront-avenue' ? 'yellow-rain-tree' : 'rain-tree', scene, t.x, 0, t.z, id === 'harbour-road' ? 7.5 : 8.5);
      obstacles.push({ minX: t.x - .4, maxX: t.x + .4, minZ: t.z - .4, maxZ: t.z + .4, maxY: 9 });
    }
    // Two rows of trees across the end of the road from Raffles Place, so that it does not look out over an empty lawn.
    for (const [x, zs] of [[-173, [111, 121, 131, 141]], [-164, [116, 126, 136]]] as const) for (const z of zs) {
      if (!fits(x, z, 1.5) || !unclaimed(x, z, 2)) continue;
      plants.place('rain-tree', scene, x, 0, z, 9 + (z % 3) * .5);
      obstacles.push({ minX: x - .4, maxX: x + .4, minZ: z - .4, maxZ: z + .4, maxY: 9 });
    }
    const bollard = geo(new THREE.CylinderGeometry(.1, .1, .9, 8));
    for (const b of streetLaid.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5)) {
      const post = new THREE.Mesh(bollard, dark); post.position.set(b.x, .45, b.z); post.castShadow = true; scene.add(post);
      obstacles.push({ minX: b.x - .125, maxX: b.x + .125, minZ: b.z - .125, maxZ: b.z + .125, maxY: .9 });
    }
  }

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
  yield;
  // Repeated façade/paving/railing and palm details share batched draw calls.
  // Leave unique landmark geometry, the water surfaces and car/boat children alone.
  // Capture actual foliage surfaces after compaction, before batching removes
  // the individual crowns/fronds. Trunks never emit leaves.
  const world = kit.finish({ car, stamps, receiveShadows: true,
    foliageColors: ['#5d8a3c', '#7e9c40', '#b19a45', '#8b6b3c', '#4f7d3d'],
    beforeBatch() {
      captureRainReceivers(scene);
      scene.userData.rainReceivers.push(...camp.root.userData.rainReceivers);
      // Small planting (gingers, heliconia, cycads) throws no sun shadow: several hundred plants a metre high were
      // each drawn a second time into the shadow map for a shadow nobody reads.
      scene.traverse(node => { const part = node.userData.treePart as { height: number } | undefined; if (part && part.height < 3) { node.userData.noShadowCast = true; node.castShadow = false; } });
    },
    animate(time: number) { water.userData.setTime(time); cannonball.animate(time); stamps.forEach((stamp, i) => { stamp.rotation.y = time * 0.5; stamp.position.y = 3 + Math.sin(time * 1.7 + i) * 0.35; });
      walkers.forEach(({ group, x, z, axis, phase }) => { const offset = Math.sin(time * 0.09 + phase) * 10; group.position.set((x + (axis === 'x' ? offset : 0))*S, Math.abs(Math.sin(time * 4 + phase))*0.04*S, (z + (axis === 'z' ? offset : 0))*S); group.rotation.y = (axis === 'x' ? Math.PI / 2 : 0) + (Math.cos(time * 0.09 + phase) > 0 ? Math.PI : 0); });
    },
  });
  yield;
  // Levolution (docs/LEVOLUTION.md): a rain tree north of the garden road comes down south across it, clear of the carriageway until it falls.
  stageTree(kit, 'garden-tree', 24, 88, 0, 13);
  // The Sands forecourt arena's event: the SkyPark pool, emptied down the hotel's bay face (marina-cannonball).
  const cannonball = buildMarinaCannonball(kit, { sun: sun.position, background: '#a8cde8', geo, keep });
  const kitDispose = world.dispose;
  world.dispose = () => { merlion.dispose(); camp.dispose(); cannonball.dispose(); instances.forEach(mesh => mesh.dispose()); streetLaid.dispose(); streetTextures.forEach(t => t.dispose()); kitDispose(); };
  yield;
  return withMarinaInteriors(withBuildingLifts(withVerticalPlaces(world, [...MARINA_VERTICAL_PLACES,...MARINA_LANDMARK_PLACES]),MARINA_LIFTS));
}
