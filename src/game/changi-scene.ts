import { leafShape } from './tree-wind';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { bumboat } from './bumboat';
import { CHANGI_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageCanopy } from './stage-props';
import { gridStreets } from './kerbed-streets';
import { gridKeepClear } from './grid-street-clearance';

const EW_ROADS = [-150, 80, 130], NS_ROADS = [-190, 80];
const EDGE_X = 255, EDGE_Z = 210;
/** The service road along the apron, where the east cross street ends. */
const APRON_ROAD = 130;
/**
 * The roads at street level (docs/STREET-LEVEL.md). The airport boulevard in front of the terminals is a four-lane
 * road under the departure viaduct, with a clipped verge and granite paving at the halls; the roads past the hotel
 * and the station have grass verges and concrete; the service road along the apron and the perimeter roads are plain,
 * the apron's with its kerbs painted, and the east cross street ends at it rather than crossing the apron. The east
 * edge is the coast road, the sand on its landward side and the sea past its footway. Zebras at the two terminal
 * halls, from the station, from Jewel and over the coast road to the jetty.
 */
export const CHANGI_KERBED = gridStreets({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z }, {
  default: { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'ew-150': { kerb: 'plain', verge: 'hedge', footway: 'pavers', lanes: 4 },
  ew80: { kerb: 'plain', verge: 'grass', footway: 'concrete' },
  ew130: { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'ns-190': { kerb: 'plain', verge: 'grass', footway: 'concrete' },
  // It stops at the apron's service road: the apron is not a public road's to cross.
  ns80: { kerb: 'painted', verge: 'grass', footway: 'concrete', span: [-EDGE_Z + .5, APRON_ROAD - .5] },
  'ring-z-': { kerb: 'plain', verge: 'none', footway: 'concrete', footwayWidth: 1.7, lanes: 4 },
}, [['ew-150', -115, -150], ['ew-150', 15, -150], ['ns-190', -190, -60], ['ew80', -55, 80], ['ring-x+', 255, 180]]);

// Between two planted terraces, looking down a clear radial at the falls.
export const CHANGI_SPAWN = { x: 16, z: -11, yaw: 1.31 };
export const CHANGI_BOUNDS = { minX: -280, maxX: 280, minZ: -240, maxZ: 240, groundHeight: CHANGI_KERBED.height };
export { CHANGI_STAMPS } from '../data/region-stamps.ts';
/** The glazed dome: centre, outer radius and the four entrance gaps. */
const DOME = { x: -55, z: -30, radius: 86 };
export const CHANGI_MAP_ROADS = [
  ...EW_ROADS.map(z => ({ points: [{ x: -EDGE_X, z }, { x: EDGE_X, z }] })),
  ...NS_ROADS.map(x => ({ points: [{ x, z: -EDGE_Z }, { x, z: x === 80 ? APRON_ROAD : EDGE_Z }] })),
  { points: [{ x: -EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: -EDGE_Z }] },
];

/**
 * An authored, compressed interpretation of the Changi airport landside: a
 * glazed toroidal dome with a falling-water oculus and terraced planting, a
 * terminal frontage under an elevated departure viaduct, a control tower and
 * an apron. Compressed for play; reviewed exterior features are listed in referenceFeatures.
 */
export function buildChangiScene() {
  const kit = createSceneKit({ look: 'coast',
    background: '#cfe0e8', fogNear: 320, fogFar: 950,
    sun: { x: -140, y: 220, z: 150 }, shadow: { extent: 270, far: 700 },
    hemisphere: { sky: '#f6fbff', ground: '#77796d', intensity: 1.9 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, tree, walker, stampRings, mat, geo } = kit;

  const asphalt = mat('#5a6064'), white = mat('#eceadc'), paving = mat('#c2beb2'), kerb = mat('#d2ccbe');
  const concrete = mat('#b3b1a7'), pale = mat('#e3ded0'), dark = mat('#38444a'), steel = roundMetalBars(mat('#aeb6ba', 0.28, 0.55));
  const glass = mat('#7fa3b0', 0.2, 0.35), deepGlass = mat('#6b8f9e', 0.18, 0.4), water = kit.water('#86b6c6'), falling = kit.water('#86b6c6', { falls: true });
  // Translucent roof panes keep the indoor forest readable in the browser.
  glass.transparent = true; glass.opacity = 0.52;
  deepGlass.transparent = true; deepGlass.opacity = 0.66;
  const leaf = mat('#41703f'), fern = mat('#5d8a4c'), lawn = mat('#8ba36d');
  const wood = mat('#7b6148'), orange = mat('#f0a044'), skin = mat('#b18c71'), tarmac = mat('#6b6f70');
  const livery = mat('#d8d6cf'), accent = mat('#b7423c'), tail = mat('#2a5f7a');

  // The streets a kerb below the lawns, which stop at their kerbs.
  const streets = kit.streetGrid({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z, asphalt, line: white, kerb,
    kerbed: { streets: CHANGI_KERBED, key: 'changi', land: [[-320, -280], [320, -280], [320, 280], [-320, 280]], water: x => x > 267 } });
  streets.lay('base', lawn, -320, -280, 320, 280);
  const nearCrossStreet = (x: number, room: number) => NS_ROADS.some(road => Math.abs(x - road) < room);

  /**
   * Glazed toroid. The profile rises from the perimeter to a ring peak and
   * dips to the oculus the water falls through. Mullions collide so the
   * dome reads as a building; four cardinal gaps are the entrances.
   */
  function jewelDome() {
    const profile: [number, number][] = [[86, 0], [78, 16], [68, 27], [56, 34], [44, 37], [32, 35], [22, 30], [16, 24]];
    const segments = 60, entrance = (angle: number) => [0, Math.PI / 2, Math.PI, Math.PI * 1.5].some(gap => {
      const delta = Math.abs(((angle - gap + Math.PI) % (Math.PI * 2)) - Math.PI);
      return delta < 0.16;
    });
    box(DOME.x, 0.16, DOME.z, 182, 0.32, 182, paving);
    for (let i = 0; i < segments; i++) {
      const angle = i * Math.PI * 2 / segments, cos = Math.cos(angle), sin = Math.sin(angle);
      if (!entrance(angle)) {
        const mx = DOME.x + cos * 86, mz = DOME.z + sin * 86;
        const mullion = box(mx, 8, mz, 1.3, 16, 2.6, steel, scene, true);
        mullion.rotation.y = -angle;
        // One collider per glazed segment, turned with it: the pane is as solid as its mullion.
        const cx = DOME.x + cos * 85.9, cz = DOME.z + sin * 85.9;
        const footprint = [[0.8, 4.5], [0.8, -4.5], [-0.8, -4.5], [-0.8, 4.5]].map(([r, t]) => ({ x: cx + cos * r - sin * t, z: cz + sin * r + cos * t }));
        kit.obstacles.push({ minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)),
          minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), footprint });
        const pane = box(DOME.x + cos * 85.4, 8, DOME.z + sin * 85.4, 0.4, 15, 8.6, glass);
        pane.rotation.y = -angle;
      }
      // Radial ribs, one per segment, following the roof profile outward-in.
      for (let p = 1; p < profile.length; p++) {
        const [r0, y0] = profile[p - 1], [r1, y1] = profile[p];
        const a = new THREE.Vector3(DOME.x + cos * r0, y0, DOME.z + sin * r0);
        const b = new THREE.Vector3(DOME.x + cos * r1, y1, DOME.z + sin * r1);
        if (i % 2 === 0) beam(a, b, 0.42, steel);
        // Jewel's glazing is triangular, rather than a radial garden gazebo.
        const nextAngle = angle + Math.PI * 2 / segments;
        beam(a, new THREE.Vector3(DOME.x + Math.cos(nextAngle) * r1, y1,
          DOME.z + Math.sin(nextAngle) * r1), 0.18, steel);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const panel = box(mid.x, mid.y, mid.z, a.distanceTo(b), 0.3, (r0 + r1) * Math.PI / segments * 1.05, i % 4 === 3 ? deepGlass : glass);
        panel.rotation.y = -angle; panel.rotation.z = -Math.atan2(y1 - y0, r0 - r1);
      }
    }
    for (const [r, y] of profile) for (let i = 0; i < segments; i += 2) {
      const angle = i * Math.PI * 2 / segments;
      beam(new THREE.Vector3(DOME.x + Math.cos(angle) * r, y, DOME.z + Math.sin(angle) * r),
        new THREE.Vector3(DOME.x + Math.cos(angle + Math.PI * 4 / segments) * r, y, DOME.z + Math.sin(angle + Math.PI * 4 / segments) * r), 0.3, steel);
    }
    // Oculus rim, the falling column of water and the basin it lands in.
    for (let i = 0; i < segments; i++) {
      const angle = i * Math.PI * 2 / segments;
      cylinder(DOME.x + Math.cos(angle) * 16, 24.4, DOME.z + Math.sin(angle) * 16, 0.5, 1.6, steel);
    }
    const fall: THREE.Mesh[] = [];
    for (let ring = 0; ring < 5; ring++) {
      const drop = cylinder(DOME.x, 13 + ring * 0.2, DOME.z, 6.4 + ring * 0.9, 23 - ring * 1.4, falling);
      drop.userData.phase = ring; fall.push(drop);
    }
    // Terraced basin: stepped stone rings under a low mist of planting.
    for (let step = 0; step < 4; step++) {
      cylinder(DOME.x, 0.4 + step * 0.5, DOME.z, 18 - step * 3, 1 + step * 0.4, step % 2 ? concrete : pale);
      cylinder(DOME.x, 1 + step * 0.5, DOME.z, 16.4 - step * 3, 0.5, water);
    }
    solid(DOME.x, DOME.z, 38, 38);
    // Concentrate forest planting in the central garden, leaving four ground
    // approaches, two inhabited viewing circuits and stair corridors clear.
    for (const dx of [-26, 26]) for (const dz of [-12, 0, 12]) {
      leafShape(blob(DOME.x + dx, 1.5, DOME.z + dz, 3, 2, 3, fern));
    }
    for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const label = sign('JEWEL', DOME.x + Math.cos(angle) * 84, 18.4, DOME.z + Math.sin(angle) * 84, 20, 2.6, '#1f4f5e');
      if (label) label.rotation.y = Math.PI / 2 - angle;
    }
    return fall;
  }
  const fall = jewelDome();

  // Terminal frontage: three halls with the cross streets running between them,
  // under a departure viaduct carried on piers down the access road's median.
  function terminal(x: number, width: number, label: string) {
    box(x, 9, -185, width, 18, 30, pale, scene, true); solid(x, -185, width, 30);
    for (let dx = -width / 2 + 7; dx < width / 2 - 5; dx += 14) { box(x + dx, 8, -170.4, 10, 12, 0.6, glass); box(x + dx, 15, -170.7, 11, 1.2, 1.6, steel); }
    for (const side of [-1, 1]) { const roof = box(x, 19.4, -185 + side * 8, width + 8, 0.8, 18, steel, scene, true); roof.rotation.x = side * 0.1; }
    box(x, 5.4, -176, width + 4, 0.5, 14, concrete, scene, true);
    sign(label, x, 13.4, -169.8, Math.min(42, width * 0.36), 2.8, '#1f4f5e');
  }
  terminal(-115, 110, 'TERMINAL 1');
  terminal(15, 100, 'TERMINAL 2');
  terminal(160, 130, 'TERMINAL 3');
  // Columns and piers clear of the cross streets; the piers stand in the boulevard's median, down on the road.
  for (let x = -210; x <= 210; x += 30) { if (nearCrossStreet(x, 12)) continue; cylinder(x, 10.4, -166, 1.2, 20.8, steel); solid(x, -166, 2.6, 2.6); }
  for (let x = -230; x <= 230; x += 34) { if (nearCrossStreet(x, 12)) continue; cylinder(x, 4.875, -150, 1.2, 10.25, concrete); solid(x, -150, 2.4, 2.4); }
  box(0, 10.6, -150, 500, 1.4, 13, concrete, scene, true);
  for (const side of [-1, 1]) box(0, 11.9, -150 + side * 6, 500, 1.4, 1, pale);
  for (let x = -244; x < 246; x += 8) box(x, 11.4, -150, 4.6, 0.12, 11, asphalt);

  /** Tapered control tower under a flared, glazed cab. */
  function controlTower(x: number, z: number) {
    box(x, 0.2, z, 60, 0.4, 60, paving);
    for (let level = 0; level < 9; level++) cylinder(x, 4 + level * 8, z, 7.4 - level * 0.45, 8.4, pale);
    solid(x, z, 16, 16);
    for (let rib = 0; rib < 16; rib++) {
      const a = rib * Math.PI / 8;
      beam(new THREE.Vector3(x + Math.cos(a) * 7.5, 2, z + Math.sin(a) * 7.5),
        new THREE.Vector3(x + Math.cos(a) * 3.9, 73, z + Math.sin(a) * 3.9), 0.22, concrete);
    }
    for (let level = 0; level < 9; level++) for (const side of [-1, 1]) box(x + side * (7.2 - level * 0.45), 4 + level * 8, z, 0.5, 7, 3.4, steel);
    cylinder(x, 78, z, 11, 3, steel);
    for (let ring = 0; ring < 4; ring++) cylinder(x, 80.4 + ring * 2.4, z, 12.4 - ring * 0.7, 2.6, ring === 1 ? deepGlass : glass);
    cylinder(x, 91.4, z, 13, 1.6, steel);
    cylinder(x, 94.4, z, 4.4, 4.6, pale);
    // July 2024 tower view: a pale spherical radome above the glazed cab.
    cylinder(x, 97.4, z, 2.4, 2, pale);
    blob(x, 101.4, z, 4.1, 4.1, 4.1, pale);
    for (const side of [-1, 1]) box(x, 38, z + side * 5.7, 1.9, 69, 0.35, tail);
    sign('CHANGI TOWER', x, 10.4, z + 9, 18, 2, '#1f4f5e');
  }
  controlTower(190, -60);

  /** Wide-body at a stand: fuselage, swept wings, engines and a tail fin. */
  function airliner(x: number, z: number, facing: 1 | -1) {
    const body = cylinder(x, 5.4, z, 3.6, 62, livery); body.rotation.z = Math.PI / 2;
    solid(x, z, 62, 8);
    const nose = new THREE.Mesh(geo(new THREE.ConeGeometry(3.5, 9, 10)), livery);
    nose.position.set(x + facing * 34, 5.4, z); nose.rotation.z = -facing * Math.PI / 2; scene.add(nose);
    for (let n = 0; n < 16; n++) box(x - 26 + n * 3.6, 6.6, z - 3.7, 1.4, 1, 0.3, glass);
    // The livery strip stays inside the tail's 1.4 m thickness instead of
    // sharing its side plane where the swept fin meets the fuselage.
    box(x, 6.4, z, 60, 0.5, 1.2, accent);
    for (const side of [-1, 1]) {
      const wing = box(x - facing * 4, 4.4, z + side * 20, 20, 0.9, 40, livery, scene, true);
      wing.rotation.y = -facing * side * 0.34; solid(x - facing * 4, z + side * 20, 24, 36);
      const engine = cylinder(x - facing * 2, 2.6, z + side * 17, 2.6, 9, steel);
      engine.rotation.z = Math.PI / 2; solid(x - facing * 2, z + side * 17, 9, 5.4);
      const strut = box(x - facing * 4, 3.6, z + side * 17, 1.2, 2.2, 5, livery); void strut;
    }
    const fin = box(x - facing * 26, 13, z, 14, 16, 1.4, tail, scene, true); fin.rotation.z = facing * 0.42;
    for (const side of [-1, 1]) { const plane = box(x - facing * 27, 6.6, z + side * 7, 11, 0.6, 14, livery); plane.rotation.y = -facing * side * 0.3; }
    for (const dx of [-facing * 22, facing * 26]) { cylinder(x + dx, 1.4, z, 0.5, 3, dark); box(x + dx, 0.5, z, 1.4, 1, 2.6, dark); }
  }

  // Apron: concrete slab, stand markings, two aircraft and ground equipment.
  // It stops at the perimeter road's footway, and the west cross street runs through it at its own level.
  streets.lay('apron', tarmac, -260, 145, 260, 198, .005);
  for (let x = -240; x < 250; x += 10) if (Math.abs(x - NS_ROADS[0]) >= 12) box(x, 0.34, 145, 6, 0.02, 0.5, white);
  for (const stand of [-40, 120]) {
    for (let z = 150; z < 200; z += 6) box(stand, 0.34, z, 0.6, 0.02, 4, white);
    box(stand, 0.34, 150, 26, 0.02, 0.6, white);
  }
  airliner(-40, 168, 1);
  airliner(120, 172, -1);
  for (const [x, z] of [[-90, 150], [-80, 194], [62, 152], [168, 194]] as const) {
    box(x, 1.1, z, 5, 2.2, 2.6, mat('#d8b24a')); solid(x, z, 5.2, 2.8);
    box(x + 3.4, 0.9, z, 2.6, 1.8, 2.2, dark); solid(x + 3.4, z, 2.8, 2.4);
  }
  for (let x = -230; x < 240; x += 46) { cylinder(x, 6, 196, 0.4, 12, steel); for (const dx of [-1.6, 1.6]) box(x + dx, 12.4, 196, 1.4, 1, 1.4, white); solid(x, 196, 1, 1); }

  /** Elevated station box over the western access road. */
  function station(x: number, z: number) {
    // The forecourt runs from the perimeter road's footway to the access road's.
    box(x - 7.5, 0.18, z, 41, 0.35, 90, paving);
    box(x, 7, z, 30, 14, 56, pale, scene, true); solid(x, z, 32, 58);
    for (let dz = -24; dz < 26; dz += 7) { box(x - 15.4, 7, z + dz, 0.5, 10, 5, glass); box(x + 15.4, 7, z + dz, 0.5, 10, 5, glass); }
    for (const side of [-1, 1]) { const roof = box(x, 15, z + side * 15, 34, 0.6, 32, steel, scene, true); roof.rotation.x = side * 0.14; }
    box(x, 3.4, z - 34, 16, 0.4, 14, steel, scene, true);
    for (const dx of [-6.4, 6.4]) { cylinder(x + dx, 1.7, z - 39, 0.4, 3.4, steel); solid(x + dx, z - 39, 0.9, 0.9); }
    sign('CG2  CHANGI AIRPORT', x, 4.4, z - 40.6, 16, 1.6, '#1f4f5e');
  }
  station(-215, -60);

  /** Slab hotel over a landscaped court. */
  function hotel(x: number, z: number) {
    // The court stops at the road's footway.
    box(x, 0.2, z - 5, 96, 0.4, 86, paving);
    // Every generated window on the slab is a hotel room.
    const rooms = mat('#e3ded0'); rooms.userData.nightRooms = 'hotel';
    box(x, 22, z, 70, 44, 40, rooms, scene, true); solid(x, z, 70, 40);
    for (let y = 5; y < 44; y += 4.2) for (let dx = -32; dx < 34; dx += 6) {
      box(x + dx, y, z - 20.4, 4.6, 2.6, 0.5, glass);
      box(x + dx, y, z + 20.4, 4.6, 2.6, 0.5, glass);
      if ((Math.round(dx / 6) + Math.round(y)) % 3 === 0) box(x + dx, y - 1.4, z - 21, 5, 0.4, 1.4, steel);
    }
    box(x, 45.4, z, 74, 2, 44, steel);
    box(x, 4.4, z - 24, 40, 0.5, 10, steel, scene, true);
    for (const dx of [-16, 16]) { cylinder(x + dx, 2.2, z - 28, 0.5, 4.4, steel); solid(x + dx, z - 28, 1.1, 1.1); }
    for (const dx of [-38, 38]) for (const dz of [-34, 34]) tree(x + dx, z + dz, 9, wood, leaf);
    sign('AIRPORT HOTEL', x, 6.2, z - 24.6, 26, 2.2, '#1f4f5e');
  }
  hotel(170, 30);

  // Coastal strip east, arrival garden west and perimeter planting.
  // The sand runs to the coast road's footway, the sea from the far one; the cross streets run through the sand.
  streets.lay('coast', mat('#d8cda6'), 202, -120, 243, 140, .012);
  box(273.5, 0.1, 10, 13, 0.3, 260, water);
  for (let z = -110; z < 130; z += 22) {
    if (EW_ROADS.some(road => Math.abs(z - road) < 12)) continue;
    const px = 222 + (z % 44 ? 8 : -6);
    // Coconut palms (Cocos nucifera) on the coastal strip.
    kit.palm('coconut', px, z, 8.4); solid(px, z, 0.9, 0.9);
  }
  for (const z of [-60, 40]) { kit.standOn(box(234, 0.85, z, 3.4, 0.22, 1.2, wood)); }
  streets.lay('arrival-garden', lawn, -243, -90, -202, 150, 0);
  for (let z = -80; z < 140; z += 26) tree(-238 + (z % 52 ? 12 : 0), z, 8, wood, leaf);
  for (const z of [-40, 60]) { box(-224, 0.85, z, 8, 0.22, 2.4, wood); solid(-224, z, 8, 2.4); }
  for (let x = -240; x < 250; x += 34) tree(x, -EDGE_Z - 18, 7, wood, leaf);

  // Authored Changi Village / Changi Point landing at the east boundary.
  // Its airport-to-village distance is compressed; no airport ferry is implied.
  // The terminal stands on the landward side of the coast road, its jetty on the sea side, a zebra between them.
  box(234,2.6,180,18,5.2,18,pale,scene,true);solid(234,180,18,18);
  box(235,5.6,180,22,.5,24,steel);
  for(const z of [170,190]) { cylinder(245,2.7,z,.25,5.4,steel);solid(245,z,.6,.6); }
  box(274.5,.025,180,15,.12,12,wood);
  box(440,.015,180,324,.04,100,water);
  const ferryPanel=sign('CHANGI POINT / UBIN BUMBOAT',244,4.5,180,33,1.8,'#376961');
  if(ferryPanel)ferryPanel.rotation.y=Math.PI/2;
  sign('UBIN BUMBOAT · BOARD ON FOOT',267,4,174,34,1.6,'#376961');
  const ubinFerry=bumboat(kit,293,180,Math.PI/2);
  scene.userData.ferryLanding={name:'Changi Point Ferry Terminal',x:267,z:180};

  const pedestrians = ['#eceadc', '#7fa3b0', '#d8b24a', '#5d8a4c'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(10 + index * 6, -30, shirt, skin, dark), walker(-120 + index * 22, -166, shirt, skin, dark)]);
  const car = kit.car(mat('#93a7ae'), glass, mat('#ddd8c8'), dark);
  const stamps = stampRings(CHANGI_STAMPS, orange);
  // Trees in the grass verges, bollards at the zebras.
  streets.furnish({ clear: gridKeepClear('changi', [CHANGI_SPAWN, ...CHANGI_STAMPS]), tree: (x, z) => tree(x, z, 8, wood, leaf) });
  scene.userData.districtFeatures = ['toroidal-glazed-roof', 'radial-rib-mullions', 'oculus-waterfall', 'terraced-basin', 'ring-walkways', 'terminal-viaduct', 'flared-control-cab', 'stand-markings', 'wide-body-airliner', 'coastal-palms', 'changi-point-bumboat-landing'];
  scene.userData.referenceFeatures = ['jewel-triangular-exterior-glazing', 'changi-tower-pale-shaft-blue-strip', 'changi-tower-spherical-radome'];

  // Levolution (docs/LEVOLUTION.md): A canopy in the arrival garden, south of the terminal.
  stageCanopy(kit, 'arrival-canopy', -215, -2, 12, 6);
  return withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      ubinFerry.animate(time);
      fall.forEach(drop => {
        const phase = (time * 0.9 + drop.userData.phase * 0.2) % 1;
        drop.scale.x = drop.scale.z = (6.4 + drop.userData.phase * 0.9) * (0.94 + phase * 0.12);
      });
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = -130 + ((time * 1.5 + index * 29) % 240); person.rotation.y = -Math.PI / 2; }
        else { person.position.z = -60 + ((time * 1.1 + index * 13) % 56); person.rotation.y = Math.PI; }
      });
    },
  }), [
  {
    "id": "jewel-forest-levels",
    "name": "Jewel forest valley viewing circuits",
    "note": "Authored connected playable interior in the existing compressed landmark footprint; not a surveyed interior or newly reference-verified layout.",
    "floors": [
      {
        "id": "garden-west",
        "x": -103.0,
        "z": -30,
        "y": 4.8,
        "width": 14.0,
        "depth": 110,
        "color": "#c8bdaa"
      },
      {
        "id": "garden-east",
        "x": -7.0,
        "z": -30,
        "y": 4.8,
        "width": 14.0,
        "depth": 110,
        "color": "#c8bdaa"
      },
      {
        "id": "garden-north",
        "x": -55,
        "z": -78.0,
        "y": 4.8,
        "width": 82,
        "depth": 14.0,
        "color": "#c8bdaa"
      },
      {
        "id": "garden-south",
        "x": -55,
        "z": 18.0,
        "y": 4.8,
        "width": 82,
        "depth": 14.0,
        "color": "#c8bdaa"
      },
      {
        "id": "canopy-west",
        "x": -103.0,
        "z": -30,
        "y": 9.6,
        "width": 14.0,
        "depth": 110,
        "color": "#c8bdaa"
      },
      {
        "id": "canopy-east",
        "x": -7.0,
        "z": -30,
        "y": 9.6,
        "width": 14.0,
        "depth": 110,
        "color": "#c8bdaa"
      },
      {
        "id": "canopy-north",
        "x": -55,
        "z": -78.0,
        "y": 9.6,
        "width": 82,
        "depth": 14.0,
        "color": "#c8bdaa"
      },
      {
        "id": "canopy-south",
        "x": -55,
        "z": 18.0,
        "y": 9.6,
        "width": 82,
        "depth": 14.0,
        "color": "#c8bdaa"
      }
    ],
    "connections": [
      {
        "id": "west-arrival",
        "from": {
          "x": -126,
          "z": -54,
          "y": 0
        },
        "to": {
          "x": -110,
          "z": -54,
          "y": 4.8
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "east-arrival",
        "from": {
          "x": 16,
          "z": -6,
          "y": 0
        },
        "to": {
          "x": 0,
          "z": -6,
          "y": 4.8
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "north-canopy",
        "from": {
          "x": -96,
          "z": -58,
          "y": 4.8
        },
        "to": {
          "x": -14,
          "z": -58,
          "y": 9.6
        },
        "width": 4,
        "stairs": true
      },
      {
        "id": "south-canopy",
        "from": {
          "x": -14,
          "z": -2,
          "y": 4.8
        },
        "to": {
          "x": -96,
          "z": -2,
          "y": 9.6
        },
        "width": 4,
        "stairs": true
      }
    ],
    "fixtures": [
      {
        "x": -104,
        "z": -69,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -104,
        "z": -30,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -104,
        "z": 9,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -6,
        "z": -69,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -6,
        "z": -30,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -6,
        "z": 9,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -104,
        "z": -69,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -104,
        "z": -30,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -104,
        "z": 9,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -6,
        "z": -69,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -6,
        "z": -30,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      },
      {
        "x": -6,
        "z": 9,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#56734b",
        "solid": true
      }
    ]
  }
]);
}
