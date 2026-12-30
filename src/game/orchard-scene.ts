import { takeAllSteps } from './district-standby';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { type VerticalRoute } from './vertical-routes';
import { withVerticalPlaces, type VerticalPlace } from './vertical-places';
import { ORCHARD_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { stageFlood, stageTree } from './stage-props';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clearOfPassages } from './passages';
import { ORCHARD_AREAS, ORCHARD_BOULEVARD, ORCHARD_CAIRNHILL_TOWERS, ORCHARD_KERBED, ORCHARD_ROWS, ORCHARD_STREETS, ORCHARD_VERGES, orchardEdge, orchardStreet, type OrchardRow } from './orchard-layout';
import { planOutline, planPath, planRibbon, type PlanPoint } from './level-plan';
import { streetGroundSteps, quad } from './street-ground';
import { streetKeepClear } from './street-furniture';

// On the one-way shopping boulevard, looking along the belt.
export const ORCHARD_SPAWN = { x: 30, z: 5, yaw: Math.PI / 2 };
export const ORCHARD_BOUNDS = { minX: -260, maxX: 260, minZ: -205, maxZ: 205, groundHeight: ORCHARD_KERBED.height };
export { ORCHARD_STAMPS } from '../data/region-stamps.ts';
export { ORCHARD_MAP_ROADS } from './orchard-layout';

/**
 * An authored, compressed interpretation of the Orchard Road shopping belt, built to the `bends` plan
 * (src/plans/orchard-bends.ts; docs/ORCHARD.md). The boulevard turns at Scotts junction and again past Ngee Ann
 * City. ION, Wisma Atria and Ngee Ann City stand on the south side and TANGS, Somerset plaza and Emerald Hill on
 * the north, as in the real street. Orchard Turn bows behind the malls, Scotts Road and Cairnhill Road run behind
 * the north side, and Emerald Hill's terraces follow a bent lane up from Peranakan Place. Compressed for play;
 * selected Orchard exterior captures were visually reviewed in September 2026 (see
 * docs/evidence/central-district-review.md), and everything the plan added is drawn from general knowledge.
 *
 * Every mall takes a `facing` of 1 or -1 so its frontage, canopy and forecourt turn toward the boulevard from
 * whichever side of it the block sits on.
 */
export const ORCHARD_VERTICAL_ROUTES: VerticalRoute[] = [];
/** Public lower retail floors are authored compression, not surveyed interiors. */
export const ORCHARD_VERTICAL_PLACES: VerticalPlace[] = [{
  id: 'orchard-retail-circuit', name: 'Orchard retail atriums and linked galleries',
  note: 'Three opened retail podiums, each with two occupied gallery levels and an atrium; rear links are gameplay adaptations rather than claims about real inter-mall bridges.',
  floors: [
    ...[-115, 0, 117].flatMap((x, mall) => [5, 10].flatMap(y => [
      { id: `${mall}-${y}-west`, x:x-24,z:65,y,width:18,depth:78,color:mall===2?'#b98374':'#d7d3c8' },
      { id: `${mall}-${y}-east`, x:x+24,z:65,y,width:18,depth:78,color:mall===2?'#b98374':'#d7d3c8' },
      { id: `${mall}-${y}-north`, x,z:94,y,width:30,depth:20,color:'#c7c5b9' },
      { id: `${mall}-${y}-south`, x,z:36,y,width:30,depth:20,color:'#d9d3c0' },
    ])),
    { id:'ion-wisma-link',x:-57.5,z:94,y:5,width:49,depth:8,color:'#9aafb4' },
    { id:'wisma-ngeeann-link',x:58.5,z:94,y:10,width:51,depth:8,color:'#a7adb0' },
  ],
  connections: [-115,0,117].flatMap((x,mall)=>[
    {id:`${mall}-west-escalator`,from:{x:x-15,y:0,z:73},to:{x:x+15,y:5,z:73},width:4,stairs:true},
    {id:`${mall}-east-escalator`,from:{x:x+15,y:0,z:57},to:{x:x-15,y:5,z:57},width:4,stairs:true},
    {id:`${mall}-upper-escalator`,from:{x:x-15,y:5,z:65},to:{x:x+15,y:10,z:65},width:4,stairs:true},
    {id:`${mall}-rear-upper-stair`,from:{x:x+15,y:5,z:81},to:{x:x-15,y:10,z:81},width:4,stairs:true},
  ]),
  fixtures: [...[-115,0,117].flatMap((x,mall)=>[0,5,10].flatMap(y=>[
    // Retail rooms face the atrium; wall breaks keep galleries continuous.
    ...[-1,1].flatMap(side=>[88,42].map(z=>({x:x+side*29,y:y+1.6,z,width:7,height:3.2,depth:1,color:mall===2?'#9d655a':'#718f9b'}))),
    ...[-1,1].map(side=>({x:x+side*25,y:y+.55,z:65,width:3,height:1.1,depth:6,color:'#78906a'})),
    ...[-1,1].flatMap(side=>[79,51].map(z=>({x:x+side*29,y:y+.55,z,width:6,height:1.1,depth:2,color:mall===2?'#80594e':'#a6b5b8'}))),
  ])),
  // Wisma's rear bookshop has two offset doors and a reading room. It offers
  // a sheltered route across the back gallery, beside the exposed atrium loop.
  ...[0,5,10].flatMap(y=>[
    ...[-1,1].map(side=>({x:side*13,z:94,y:y+1.8,width:.35,height:3.6,depth:14,color:'#718b88'})),
    {x:-10.5,z:87,y:y+1.8,width:5,height:3.6,depth:.35,color:'#718b88'},
    {x:4.5,z:87,y:y+1.8,width:17,height:3.6,depth:.35,color:'#718b88'},
    {x:-4.5,z:101,y:y+1.8,width:17,height:3.6,depth:.35,color:'#718b88'},
    {x:10.5,z:101,y:y+1.8,width:5,height:3.6,depth:.35,color:'#718b88'},
    {x:0,z:94,y:y+3.7,width:26.4,height:.25,depth:14.4,color:'#ddd2b6'},
    {x:0,z:94,y:y+1.4,width:7,height:2.8,depth:.7,yaw:-.48,color:'#866446'},
    {x:-10.8,z:94,y:y+1.15,width:1.5,height:2.3,depth:7,color:'#866446'},
    {x:10,z:94,y:y+.6,width:2,height:1.2,depth:4,color:'#a28d69'},
  ]),
  ],
}];

export function buildOrchardScene() { return takeAllSteps(buildOrchardSteps()); }
/** `buildOrchardScene`, able to stop between its parts. */
export function* buildOrchardSteps() {
  const kit = createSceneKit({ look: 'city',
    background: '#cddbe4', fogNear: 280, fogFar: 840,
    sun: { x: -140, y: 205, z: -110 }, shadow: { extent: 250, far: 640 },
    hemisphere: { sky: '#f5f8fc', ground: '#79766b', intensity: 1.8 },
  });
  const { scene, box, cylinder, solid, walker, stampRings, mat, geo } = kit;
  // Boards with the same words share a panel, so the malls' repeated shop names cost one draw each, not one a board.
  const boards = new Map<string, THREE.Mesh>();
  const sign = (text: string, x: number, y: number, z: number, w = 16, h = 2, color = '#235749') => {
    const key = `${text}|${w}|${h}|${color}`, first = boards.get(key);
    if (!first) { const board = kit.sign(text, x, y, z, w, h, color); boards.set(key, board); return board; }
    const copy = first.clone(); copy.position.set(x, y, z); copy.rotation.set(0, 0, 0); scene.add(copy); return copy;
  };

  const white = mat('#eae8da'), paving = mat('#bdb8ac');
  const granite = mat('#9d655a'), pale = mat('#e4ded0'), cream = mat('#e8dfc9'), concrete = mat('#aeaca2');
  const glass = mat('#7ba0b2', 0.22, 0.34), deepGlass = mat('#5f8798', 0.18, 0.42), steel = roundMetalBars(mat('#b0b7ba', 0.3, 0.55));
  // The malls' shop units: glazed walls that show a designed shop window in every bay, matching the sign over them.
  const fashionGlass = mat('#5f8798', 0.18, 0.42), lifestyleGlass = mat('#5f8798', 0.18, 0.42);
  fashionGlass.userData.nightShopWindow = ['fashion', 'jeweller', 'bags', 'beauty', 'sports'];
  lifestyleGlass.userData.nightShopWindow = ['bookshop', 'cafe', 'toys', 'florist', 'electronics'];
  const brass = mat('#c0982f', 0.4, 0.6), dark = mat('#36434a'), wood = mat('#7d6248'), skin = mat('#b18c71');
  const tileGreen = mat('#39614a'), orange = mat('#f0a044'), banner = mat('#a8402f'), awning = mat('#d8b24a');
  const teal = mat('#3f6f8c'), terracotta = mat('#a8624a'), sand = mat('#d9c9a8'), slate = mat('#6c7f8a');
  const peranakan = ['#e7e5dc', '#e1e6d9', '#f1eee3', '#e2e7df', '#e9e6db'].map(color => mat(color));
  const shopfronts = ['#d9b98a', '#a8c3b0', '#e0c2ae', '#9fb4c6', '#e3d39a'].map(color => mat(color));

  // Ground. The streets at street level (street-ground): carriageways a kerb down, kerbs, footways and road paint,
  // with the district paved wall to wall in concrete off the carriageway. Then every patch and lane of the layout laid
  // flat on it, cut back to the kerb: planting, squares, yards and lanes. Nothing here collides.
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [];
  // Orchard Road is one way: arrows down the carriageway and two broken lane lines, laid with the street paint.
  const markings: number[] = [];
  walkLine(planPath(orchardStreet('boulevard')), 30, 12, f => {
    for (const side of [-1, 1]) { const [x, z] = f.at(4, side * 1.2), yaw = f.yaw + side * 0.7; quad(markings, x, z, Math.cos(yaw), -Math.sin(yaw), 1.7, 0.175); }
    const [x, z] = f.at(0, 0); quad(markings, x, z, Math.cos(f.yaw), -Math.sin(f.yaw), 4.5, 0.175);
  });
  for (const offset of [-2.7, 2.7]) walkLine(orchardEdge(orchardStreet('boulevard').path, offset, 0, orchardStreet('boulevard').path.length - 1), 9, 2, f => { const [x, z] = f.at(0, 0); quad(markings, x, z, Math.cos(f.yaw), -Math.sin(f.yaw), 1.7, 0.08); });
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, ORCHARD_KERBED, {
    key: 'orchard', land: [[-300, -250], [300, -250], [300, 250], [-300, 250]], tarmac: mat('#565c60', 0.9), pave: -0.018,
    pavement: { greens: ORCHARD_AREAS.filter(area => area.kind === 'planting').map(area => planOutline(area)) },
    markings: [{ triangles: markings, color: 'white' }],
  });
  // Flat layers a few centimetres apart flicker from across the district, so each is also pulled towards the camera.
  const layer = (color: string, order: number) => { const material = mat(color, 0.9); material.polygonOffset = true; material.polygonOffsetFactor = -order; material.polygonOffsetUnits = -order * 4; return material; };
  const lawn = layer('#8ea86d', 1), yard = layer('#aeaaa0', 2), square = layer('#c9c0ac', 2), lane = layer('#a9a396', 4);
  const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };
  // Flat patches are gathered by material and added as one piece each, so the district's draws do not grow with the number of streets.
  const pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function flat(outline: readonly PlanPoint[], material: THREE.Material, y: number) {
    const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0);
    pieces.set(material, [...pieces.get(material) ?? [], part.index ? part.toNonIndexed() : part]);
  }
  // Planting is two pieces, the verges and the gardens, each still a shape: ground cover grows grass inside a
  // green shape's own outline, and would fill the whole box round a merged one.
  for (const verges of [true, false]) {
    const mesh = new THREE.Mesh(geo(new THREE.ShapeGeometry(ORCHARD_AREAS.filter(area => area.kind === 'planting' && area.id.startsWith('verge-') === verges).map(area => shapeOf(planOutline(area)))).rotateX(-Math.PI / 2).translate(0, -0.07, 0)), lawn);
    mesh.receiveShadow = true; scene.add(mesh);
  }
  for (const area of ORCHARD_AREAS) if (area.kind !== 'planting') flat(planOutline(area), area.kind === 'pavement' ? yard : square, 0.002);
  yield;
  for (const street of ORCHARD_STREETS) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), lane, 0.006);
  // Draped paving: ground cover keeps grass off exactly where it lies and leaves its height alone. Each piece stops
  // at the kerb.
  [...pieces].forEach(([material, parts], i) => {
    const mesh = new THREE.Mesh(geo(streets.offRoad(`layer-${i}`, mergeGeometries(parts, false)!)), material);
    mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
  });

  /** A local frame: +x along the frontage, +z out of the front, turned by `yaw`. Boxes placed through it are still
   * top-level meshes, so `finish` batches them with every other box. */
  function frame(ox: number, oz: number, yaw: number) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const at = (px: number, pz: number) => [ox + px * cos + pz * sin, oz - px * sin + pz * cos] as const;
    return {
      at, yaw,
      b(px: number, y: number, pz: number, w: number, h: number, d: number, material: THREE.Material, shadow = false, tilt = 0) {
        const [x, z] = at(px, pz), mesh = box(x, y, z, w, h, d, material, scene, shadow);
        mesh.rotation.order = 'YXZ'; mesh.rotation.y = yaw; mesh.rotation.x = tilt; return mesh;
      },
      c(px: number, y: number, pz: number, r: number, h: number, material: THREE.Material) { const [x, z] = at(px, pz); return cylinder(x, y, z, r, h, material); },
      s(px: number, pz: number, w: number, d: number, maxY?: number) {
        const footprint = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([dx, dz]) => { const [x, z] = at(px + dx, pz + dz); return { x, z }; });
        kit.obstacles.push({ minX: Math.min(...footprint.map(q => q.x)), maxX: Math.max(...footprint.map(q => q.x)), minZ: Math.min(...footprint.map(q => q.z)), maxZ: Math.max(...footprint.map(q => q.z)), footprint, ...(maxY === undefined ? {} : { minY: 0, maxY }) });
      },
      sign(text: string, px: number, y: number, pz: number, w: number, h: number, color: string) { const [x, z] = at(px, pz), board = sign(text, x, y, z, w, h, color); board.rotation.y = yaw; return board; },
    };
  }
  /** The frame whose front runs from `a` to `b`; the front faces the right of travel. */
  const along = (a: PlanPoint, b: PlanPoint) => ({ ...frame(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), length: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  /** A plain block on a convex outline: one extruded piece and its footprint. */
  function mass(outline: readonly PlanPoint[], height: number, material: THREE.Material) {
    const mesh = new THREE.Mesh(geo(new THREE.ExtrudeGeometry(shapeOf(outline), { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2)), material);
    mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    const footprint = outline.map(([x, z]) => ({ x, z }));
    kit.obstacles.push({ minX: Math.min(...footprint.map(q => q.x)), maxX: Math.max(...footprint.map(q => q.x)), minZ: Math.min(...footprint.map(q => q.z)), maxZ: Math.max(...footprint.map(q => q.z)), footprint });
  }
  /** Calls `each` at even steps along a line, with the frame standing there and facing the right of travel. */
  function walkLine(line: readonly PlanPoint[], step: number, start: number, each: (f: ReturnType<typeof frame>, index: number) => void) {
    let next = start, index = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
      for (; next <= length; next += step) each(frame(ax + (bx - ax) * next / length, az + (bz - az) * next / length, yaw), index++);
      next -= length;
    }
  }
  const streetLines = ORCHARD_STREETS.map(street => ({ line: planPath(street), half: street.width / 2 }));
  const nearLine = (x: number, z: number, line: readonly PlanPoint[]) => { let best = Infinity; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
  /** Whether a thing of this radius can stand here: off every street and clear of everything built so far. */
  const clear = (x: number, z: number, r = 2) => clearOfPassages('orchard', x, z, r) && Math.abs(x) < 256 && Math.abs(z) < 201 && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r) && streetLines.every(({ line, half }) => nearLine(x, z, line) > half + r);
  /** A tree of the island's own species, with a trunk that stops a bullet and a view. */
  const shade = (species: 'rain-tree' | 'yellow-rain-tree' | 'tembusu', x: number, z: number, height: number) => { if (!clearOfPassages('orchard', x, z, 1.5)) return; kit.plant(species, x, z, height); solid(x, z, 1.2, 1.2); };
  const turn = (mesh: THREE.Object3D, facing: 1 | -1) => { if (facing === -1) mesh.rotation.y = Math.PI; return mesh; };
  yield;


  // Rain trees stand in the grass verge down both footways, broken at the junctions, lanes and station entrances.
  for (const [from, to] of ORCHARD_VERGES) for (const side of [-1, 1]) walkLine(orchardEdge(ORCHARD_BOULEVARD, side * 11.5, from, to), 18, 5, f => { const [x, z] = f.at(0, 0); shade('rain-tree', x, z, 13); });
  yield;

  /** Faceted glass shell over a retail podium, twisted a little at each ring. */
  function crystalMall(x: number, z: number, facing: 1 | -1) {
    box(x, 23.5, z, 66, 1, 78, concrete, scene, true); // Open the entire retail volume below the roof.
    // Draped, scalloped metallic/glass skin seen in junction-road-02-180.
    // Alternating diagonal mullions form the visible triangular net.
    for (let col = 0; col < 18; col++) {
      const dx = -34 + col * 4, crown = 24 + 6 * Math.cos(dx / 11);
      for (let row = 0; row < 6; row++) {
        const y = 3 + row * (crown - 3) / 6;
        if (Math.abs(dx) < 10 && row < 3) continue; // Three-storey atrium entrance opening.
        const bulge = 3.5 * Math.sin(row / 6 * Math.PI);
        box(x + dx, y, z + facing * (40 + bulge), 4.1, (crown - 3) / 6, 0.6, (col + row) % 4 ? glass : steel);
        const mesh = box(x + dx, y, z + facing * (40.6 + bulge), 0.24, 6.2, 0.25, steel);
        mesh.rotation.z = (col + row) % 2 ? 0.65 : -0.65;
      }
    }
    // The shell is a wall either side of the atrium opening, which stays clear.
    for (const side of [-1, 1]) solid(x + side * 22, z + facing * 40.3, 28, 1.2);
    // Slender tower set back from the frontage, banded in glass and steel.
    box(x + 6, 52, z - facing * 8, 30, 56, 34, pale, scene, true);
    for (let y = 28; y < 78; y += 3.8) for (const side of [-1, 1]) {
      box(x + 6 + side * 15.4, y, z - facing * 8, 0.6, 2.6, 30, glass);
      box(x + 6, y, z - facing * 8 + side * 17.4, 26, 2.6, 0.6, glass);
    }
    box(x + 6, 81, z - facing * 8, 34, 2.4, 38, steel);
    for (const dx of [-11, 11]) cylinder(x + 6 + dx, 86, z - facing * 8, 0.5, 8, steel);
    // Entrance: a cantilevered canopy over a glazed wall facing the boulevard.
    box(x, 9.4, z + facing * 44, 34, 0.7, 14, steel, scene, true);
    for (const dx of [-13, 13]) { cylinder(x + dx, 4.6, z + facing * 49, 0.6, 9.2, steel); solid(x + dx, z + facing * 49, 1.3, 1.3); }
    for (const dx of [-15, 15]) box(x + dx, 6.4, z + facing * 39.2, 4.4, 12.8, 0.5, glass);
    turn(sign('ION ORCHARD', x, 12.4, z + facing * 44.4, 30, 2.4, '#26343d'), facing);
  }

  /** Twin granite towers on a banded podium, behind a civic forecourt. */
  function civicTwins(x: number, z: number, facing: 1 | -1) {
    // Retail podium opened into an atrium; granite piers retain its street identity.
    box(x, 16.6, z, 80, 1.4, 84, pale);
    for (const dx of [-19, 19]) box(x + dx, 52, z - facing * 6, 28, 64, 30, granite, scene, true);
    for (const dx of [-19, 19]) for (let y = 20; y < 82; y += 4.4) for (const side of [-1, 1]) {
      box(x + dx, y, z - facing * 6 + side * 15.4, 24, 3, 0.6, glass);
      box(x + dx + side * 14.4, y, z - facing * 6, 0.6, 3, 26, glass);
    }
    for (const dx of [-19, 19]) { box(x + dx, 85, z - facing * 6, 30, 3.4, 32, pale); cylinder(x + dx, 92, z - facing * 6, 0.6, 10, steel); }
    // Forecourt: granite grid paving, monumental columns and flag masts.
    // It stops at the boulevard's footway, behind the kerb.
    box(x - 2, 0.2, z + facing * 44, 74, 0.4, 20, paving);
    // Takashimaya Square is a tiled forecourt, not the invented fountain.
    for (let dx = -36; dx <= 27; dx += 9) box(x + dx, 0.43, z + facing * 44, 0.7, 0.04, 20, granite);
    for (let dz = 36; dz <= 52; dz += 8) box(x - 2, 0.43, z + facing * dz, 74, 0.04, 0.7, granite);
    for (const dx of [-29, -14, 14, 29]) {
      box(x + dx, 7, z + facing * 40.8, 3.4, 14, 3.2, granite);
      solid(x + dx, z + facing * 40.8, 3.4, 3.2);
    }
    for (const dx of [-30, -22, 22, 30]) {
      cylinder(x + dx, 7, z + facing * 40, 0.22, 14, steel); solid(x + dx, z + facing * 40, 0.6, 0.6);
      box(x + dx + 1.8, 12.4, z + facing * 40, 3.4, 2.2, 0.16, banner);
    }
    for (let dx = -32; dx <= 32; dx += 8) { box(x + dx, 9, z - facing * 33.4, 5.4, 16, 0.6, deepGlass); solid(x + dx, z - facing * 33.4, 5.4, 0.7); }
    turn(sign('NGEE ANN CITY', x, 12.6, z + facing * 41.8, 34, 2.4, '#3a3a36'), facing);
  }

  /** Cream retail block under layered green eaves. */
  function pitchedStore(x: number, z: number, facing: 1 | -1) {
    box(x, 9, z, 70, 18, 74, cream, scene, true); solid(x, z, 70, 74);
    for (const side of [-1, 1]) {
      const roof = box(x, 22.4, z + side * 19, 72, 0.8, 40, tileGreen, scene, true);
      roof.rotation.x = side * 0.42;
    }
    for (let t = -30; t <= 30; t += 2.4) box(x, 23.2 - Math.abs(t) * 0.42, z + t, 71, 0.16, 2.1, tileGreen);
    box(x, 30.6, z, 74, 1.2, 5, tileGreen);
    for (const dx of [-28, 0, 28]) { const ridge = box(x + dx, 31.8, z, 6.4, 1.6, 6.4, brass, scene, true); ridge.rotation.y = 0.4; }
    // Broad stacked green eaves, as seen from tangs-road-02-0. The old
    // free-standing corner rotunda was invented and has been removed.
    for (const y of [11, 18, 25]) {
      box(x, y, z + facing * 37, 72, 0.7, 6, tileGreen);
      for (const side of [-1, 1]) {
        const tip = box(x + side * 35, y + 0.8, z + facing * 37, 6, 0.6, 6, tileGreen);
        tip.rotation.z = side * 0.24;
      }
    }
    for (let dx = -30; dx < 32; dx += 7.5) { box(x + dx, 5.4, z + facing * 37.4, 6, 10.4, 0.5, glass); box(x + dx, 11.4, z + facing * 37.8, 6.6, 1.5, 0.9, tileGreen); }
    for (let dz = -26; dz < 28; dz += 7.5) box(x + 35.4, 5.4, z + dz, 0.5, 10.4, 6, glass);
    const tangsSign = sign('TANGS', x + 8, 13.4, z + facing * 37.9, 16, 2.6, '#2f5140');
    if (tangsSign && facing === -1) tangsSign.rotation.y = Math.PI;
  }

  /** Wisma Atria: a blue glazed frontage, broad retail podium and tower. */
  function terraceMall(x: number, z: number, facing: 1 | -1) {
    box(x, 20, z, 68, .5, 76, deepGlass, scene, true); // Shell roof above usable retail floors.
    for (let dx = -32; dx <= 32; dx += 4) {
      box(x + dx, 10, z + facing * 38.4, 0.35, 20, 0.6, steel);
    }
    for (const y of [5, 10, 15, 20]) box(x, y, z + facing * 38.6, 68, 0.4, 0.5, steel);
    box(x, 42, z - facing * 15, 36, 44, 34, pale, scene, true);
    for (let y = 24; y < 64; y += 3.6) box(x, y, z - facing * 15 + facing * 17.3, 33, 2.4, 0.6, glass);
    box(x, 16, z + facing * 43, 56, 0.6, 10, glass);
    turn(sign('WISMA ATRIA', x, 13, z + facing * 39, 28, 2.4, '#23455e'), facing);
  }

  /** Open youth plaza: a screen wall, seating steps and a skate bowl rim. */
  function youthPlaza(x: number, z: number, facing: 1 | -1) {
    box(x, 0.2, z, 74, 0.4, 82, paving);
    box(x + 24, 14, z + facing * 16, 26, 28, 48, concrete, scene, true); solid(x + 24, z + facing * 16, 26, 48);
    for (let y = 4; y < 27; y += 3.6) for (let dz = -20; dz < 22; dz += 6) box(x + 10.6, y, z + facing * 16 + dz, 0.6, 2.6, 4.6, glass);
    box(x + 24, 29.4, z + facing * 16, 30, 1.6, 52, steel);
    // Screen wall and its frame, turned toward the plaza.
    box(x - 16, 10, z + facing * 30, 34, 20, 2.4, dark, scene, true); solid(x - 16, z + facing * 30, 36.2, 2.6);
    box(x - 16, 11.4, z + facing * 28.6, 29, 15, 0.4, deepGlass);
    for (const dx of [-17.4, 17.4]) cylinder(x - 16 + dx, 10, z + facing * 30, 0.7, 20, steel);
    // Bowl rim: low blocks the player walks between, not a closed ring wall.
    for (let i = 0; i < 14; i++) {
      const angle = i * Math.PI * 2 / 14, bx = x - 10 + Math.cos(angle) * 20, bz = z - facing * 22 + Math.sin(angle) * 14;
      const lip = box(bx, 0.6, bz, 5, 1.2, 3, concrete); lip.rotation.y = -angle; kit.standOn(lip);
    }
    for (const dx of [-30, 30]) for (const dz of [-34, 34]) shade('yellow-rain-tree', x + dx, z + dz, 9);
    const somersetSign = sign('SOMERSET', x - 16, 21.4, z + facing * 31.4, 28, 2.3, '#2c3a44');
    if (somersetSign && facing === -1) somersetSign.rotation.y = Math.PI;
  }

  /** Street-level MRT entrance under a glass shell. */
  function mrtEntrance(x: number, z: number, label: string, facing: 1 | -1) {
    box(x, 1.5, z, 13, 3, 8, dark); solid(x, z, 13, 8);
    box(x, 3.5, z, 15, 0.4, 10, glass, scene, true);
    for (const dx of [-6, 6]) { cylinder(x + dx, 1.8, z + facing * 4.2, 0.26, 3.6, steel); solid(x + dx, z + facing * 4.2, 0.7, 0.7); }
    box(x, 1.7, z + facing * 4.3, 12, 2.9, 0.14, glass);
    turn(sign(label, x, 4.5, z + facing * 5.2, 12, 1.3, '#b8342c'), facing);
  }

  /** Covered footway: paired columns under a shallow roof, set behind the kerb. */
  function covered(fromX: number, toX: number, z: number) {
    box((fromX + toX) / 2, 5.2, z, toX - fromX, 0.4, 7, pale, scene, true);
    for (let x = fromX + 3; x < toX; x += 9) for (const dz of [-3, 3]) { cylinder(x, 2.6, z + dz, 0.26, 5.2, pale); solid(x, z + dz, 0.7, 0.7); }
    for (let x = fromX + 4; x < toX; x += 18) box(x, 4.7, z, 4.4, 0.3, 6, awning);
  }

  /**
   * A terrace along a bent frontage: pastel houses with louvred shutters, a porch on columns and a pitched roof,
   * set out in frames so the row follows its street. Where two stretches meet on the outside of a bend, a plain
   * end runs on past the corner to close the gap behind it. `shops` gives the ground floor a glazed shopfront and an awning.
   */
  function terrace(row: OrchardRow, options: { shops?: boolean; porch?: number } = {}) {
    const porch = options.porch ?? 2.4, depth = row.depth;
    let house = Math.abs(Math.round(row.front[0][0] / 7 + row.front[0][1] / 5));
    for (let i = 1; i < row.front.length; i++) {
      const f = along(row.front[i - 1], row.front[i]), count = Math.max(1, Math.round(f.length / 11)), width = Math.round(f.length / count), lead = (f.length - count * width) / 2;
      // Plain ends run on past each corner that opens, so the backs of two stretches meet.
      const before = past(row.front[i - 2], row.front[i - 1], row.front[i], depth), after = past(row.front[i - 1], row.front[i], row.front[i + 1], depth);
      f.s((f.length + after - before) / 2, -depth / 2, f.length + before + after, depth);
      for (const [x, w] of [[-before / 2, before], [f.length + after / 2, after]] as const) if (w > 0.3) { f.b(x, 6, -depth / 2, w, 12, depth, cream, true); f.b(x, 12.5, -depth / 2, w, 1, depth + 0.8, cream); for (const side of [-1, 1]) f.b(x, 13.6, -depth / 2 + side * depth * 0.27, w, 0.4, depth * 0.6, terracotta, true, side * 0.22); }
      for (let k = 0; k < count; k++, house++) {
        const x = lead + (k + 0.5) * width, body = (options.shops ? shopfronts : peranakan)[house % 5];
        f.b(x, 6, -depth / 2, width - 0.3, 12, depth, body, true);
        f.b(x, 12.5, -depth / 2, width, 1, depth + 0.8, cream);
        for (const side of [-1, 1]) f.b(x, 13.6, -depth / 2 + side * depth * 0.27, width, 0.4, depth * 0.6, terracotta, true, side * 0.22);
        for (const dx of [-width / 2 + 0.6, width / 2 - 0.6]) f.b(x + dx, 6.4, 0.2, 1.1, 12.8, 0.5, cream);
        for (const dx of [-width * 0.26, width * 0.26]) {
          f.b(x + dx, 8.4, 0.12, 2.4, 4, 0.24, options.shops ? slate : wood);
          for (const y of [7.2, 8.4, 9.6]) f.b(x + dx, y, 0.26, 2.2, 0.14, 0.16, cream);
          f.b(x + dx, 10.8, 0.34, 3, 0.4, 0.5, cream);
        }
        if (options.shops) { f.b(x, 2.1, 0.14, width - 2.4, 3.6, 0.22, house % 2 ? fashionGlass : lifestyleGlass); f.b(x, 4.6, porch / 2 + 0.3, width - 0.6, 0.3, porch + 0.6, house % 3 ? awning : banner, true, 0.12); }
        else { f.b(x, 2.3, 0.14, 3.6, 4.6, 0.22, wood); f.b(x, 4.9, 0.5, width - 1, 0.35, 1.4, awning); }
        f.b(x, 4.7, porch / 2 + 0.2, width, 0.4, porch + 0.4, cream, true);
        for (const dx of [-width / 2 + 1.2, width / 2 - 1.2]) { f.c(x + dx, 2.3, porch, 0.3, 4.6, cream); f.s(x + dx, porch, 0.8, 0.8); }
      }
    }
  }
  /** How far a piece of this depth runs on past a corner to close the gap behind it, where a row turns towards its
   * own front: the two pieces meet on the line that halves the corner. Nothing where the row turns the other way. */
  function past(a: PlanPoint | undefined, p: PlanPoint, c: PlanPoint | undefined, depth: number) {
    if (!a || !c) return 0;
    const ux = p[0] - a[0], uz = p[1] - a[1], vx = c[0] - p[0], vz = c[1] - p[1], cross = ux * vz - uz * vx;
    return cross <= 0 ? 0 : depth * Math.tan(Math.atan2(cross, ux * vx + uz * vz) / 2);
  }
  /** Rows of windows on the front of a frame: one pane size, so every wall in the district shares a draw. */
  function panes(f: ReturnType<typeof along>, from: number, to: number, pane: THREE.Material, pz = 0.12, inset = 3) {
    for (let y = from; y < to; y += 3.8) for (let x = inset; x <= f.length - inset + 0.01; x += 5) f.b(x, y, pz, 3.6, 2.2, 0.3, pane);
  }
  /** A slab that fronts a street: a hotel, a block of flats, a loading dock or a car park, one straight piece a stretch. */
  function slab(row: OrchardRow) {
    const wall = { hotel: pale, flats: cream, dock: concrete, 'car-park': concrete, terrace: cream, shophouse: cream }[row.kind];
    for (let i = 1; i < row.front.length; i++) {
      const f = along(row.front[i - 1], row.front[i]), L = f.length, h = row.height + (i % 2 ? 0 : 0.6), d = row.depth, back = { ...frame(...f.at(L, -d), f.yaw + Math.PI), length: L };
      // The piece runs on past each corner that opens, so the backs of two stretches meet.
      const before = past(row.front[i - 2], row.front[i - 1], row.front[i], d), after = past(row.front[i - 1], row.front[i], row.front[i + 1], d), mid = (L + after - before) / 2, run = L + before + after;
      f.b(mid, h / 2, -d / 2, run, h, d, wall, true); f.s(mid, -d / 2, run, d);
      f.b(mid, h + 0.4, -d / 2, run + 1, 0.8, d + 1, row.kind === 'hotel' ? steel : concrete);
      if (row.kind === 'hotel') {
        f.b(L / 2, 2.3, 0.14, L - 5, 3.6, 0.25, deepGlass); panes(f, 7.5, h - 2, glass); panes(back, 4, h - 2, glass);
        if (i === 1) {
          // A porch on the pavement: the hotels sit close to the kerb, so it is shallow.
          f.b(L / 2, 5.6, 1.9, 18, 0.5, 3.8, steel, true);
          for (const dx of [-7.5, 7.5]) { f.c(L / 2 + dx, 2.8, 3.3, 0.35, 5.6, steel); f.s(L / 2 + dx, 3.3, 0.9, 0.9); }
          if (row.name) f.sign(row.name, L / 2, 7.2, 3.9, 14, 1.6, '#2c3a44');
          for (const dx of [-11, 11]) { const [x, z] = f.at(L / 2 + dx, 2.2); kit.palm('royal', x, z, 9); solid(x, z, 0.8, 0.8); }
        }
      } else if (row.kind === 'flats') {
        // Walk-up flats: a balcony band and a row of windows on each floor, shops under them on the road.
        for (const y of [4.4, 7.6, 10.8]) { f.b(L / 2, y - 1.1, 0.5, L - 2, 0.9, 1, pale); for (let x = 3; x <= L - 3; x += 5) { f.b(x, y, 0.12, 3.6, 1.6, 0.3, glass); back.b(x, y, 0.12, 3.6, 1.6, 0.3, glass); } }
        f.b(L / 2, 1.7, 0.14, L - 4, 2.8, 0.25, i % 2 ? lifestyleGlass : fashionGlass);
      } else if (row.kind === 'dock') {
        // Roller doors over a raised platform you can climb on, under a canopy.
        for (let x = 6; x <= L - 6; x += 9) { f.b(x, 3.4, 0.12, 5.4, 4.4, 0.25, dark); f.b(x, 1.2, 3.2, 0.5, 0.9, 0.5, awning); }
        f.b(L / 2, 0.6, 1.3, L - 8, 1.2, 2.6, concrete); f.s(L / 2, 1.3, L - 8, 2.6, 1.2);
        f.b(L / 2, 6.2, 2, L - 4, 0.35, 4.4, steel, true);
        f.sign('LOADING BAY', L / 2, 7.2, 0.3, 12, 1.2, '#4a4f52');
      } else {
        // Car park decks: open bands between the floors, a way in at each end.
        for (const y of [4.6, 8.2, 11.8]) { f.b(L / 2, y, 0.14, L - 3, 1.6, 0.3, dark); back.b(L / 2, y, 0.14, L - 3, 1.6, 0.3, dark); }
        for (const x of [5, L - 5]) f.b(x, 1.6, 0.14, 6, 3.2, 0.3, dark);
        f.sign('CAR PARK', L / 2, 2.6, 0.32, 10, 1.4, '#2c4450');
      }
    }
  }
  /** A plain block square to the map: walls, a cap, windows on all four sides and a glazed ground floor on the sides named. */
  function block(x0: number, z0: number, x1: number, z1: number, height: number, wall: THREE.Material, pane: THREE.Material, shops: readonly ('n' | 's' | 'e' | 'w')[] = []) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    box(x, height / 2, z, w, height, d, wall, scene, true); solid(x, z, w, d);
    box(x, height + 0.4, z, w + 1, 0.8, d + 1, concrete);
    const faces = { n: along([x1, z0], [x0, z0]), s: along([x0, z1], [x1, z1]), e: along([x1, z1], [x1, z0]), w: along([x0, z0], [x0, z1]) };
    for (const [side, f] of Object.entries(faces) as ['n' | 's' | 'e' | 'w', ReturnType<typeof along>][]) {
      panes(f, 7.5, height - 2, pane);
      if (shops.includes(side)) { f.b(f.length / 2, 2.3, 0.14, f.length - 3, 3.6, 0.25, side === 'n' || side === 'e' ? lifestyleGlass : fashionGlass); f.b(f.length / 2, 4.9, 1.4, f.length - 1, 0.35, 3, steel, true); } else panes(f, 3.7, 7, pane);
    }
    return faces;
  }
  /** A block on a slanted outline, with windows up each wall longer than a few metres. Outlines run clockwise on the map. */
  function slanted(outline: readonly PlanPoint[], height: number, wall: THREE.Material, pane: THREE.Material) {
    mass(outline, height, wall);
    outline.forEach((a, i) => { const f = along(a, outline[(i + 1) % outline.length]); if (f.length > 12) panes(f, 3.7, height - 2, pane); });
  }

  const retailLight = mat('#f5ebd1'); retailLight.emissive.set('#efe0ba'); retailLight.emissiveIntensity = .6;
  for(const y of [0,5,10]) {
    turn(sign('BOOKSHOP / READING ROOM',0,y+3.15,86.75,18,.65,'#365d55'),-1);
    box(-6,y+3.45,92,5,.06,.28,retailLight);
    box(6,y+3.45,97,5,.06,.28,retailLight);
    // Shelves and books sit against the solid partition, not across the doors.
    for(const dy of [.55,1.15,1.75]) for(let dz=-2.7;dz<3;dz+=.65) {
      box(-9.94,y+dy,94+dz,.14,.45,.42,dz>0?granite:teal);
    }
    // Book spines and shelf lips give the diagonal sightline break a readable
    // purpose at eye height. Transforms match its rotated collision footprint.
    const shelf=(dx:number,dy:number,dz:number,w:number,h:number,d:number,material:THREE.Material)=>{
      const mesh=box(dx*Math.cos(.48)-dz*Math.sin(.48),y+dy,94+dx*Math.sin(.48)+dz*Math.cos(.48),w,h,d,material);
      mesh.rotation.y=-.48;
    };
    for(const side of [-1,1]) for(const tier of [0,1,2,3]) {
      shelf(0,.2+tier*.65,side*.39,7,.09,.16,pale);
      for(let n=0;n<14;n++) shelf(-3.1+n*.47,.47+tier*.65,side*.43,.3,.42+(n%3)*.05,.12,[granite,teal,cream][(n+tier)%3]);
    }
    turn(sign('ATRIUM ↗',6,y+2.7,100.7,3,.45,'#365d55'),-1);
  }
  // Store bays and circulation signs make the opened volumes read as retail,
  // with continuous clear galleries on the atrium side of the counters.
  for (const x of [-115, 0, 117]) for (const y of [0, 5, 10]) {
    for (const side of [-1, 1]) for (const z of [87, 65, 43]) box(x + side * 21, y + 4.67, z, .3, .05, 9, retailLight);
    turn(sign(y === 0 ? 'SHOPS / ATRIUM' : `LEVEL ${y / 5 + 1}  RETAIL`, x, y + 2.8, 43, 16, .8, '#465f62'), -1);
    for (const side of [-1, 1]) for (const z of [79, 51]) {
      box(x + side * 32.6, y + 1.7, z, .4, 3.4, 12, z === 79 ? fashionGlass : lifestyleGlass);
      if (!y) solid(x + side * 32.6, z, .5, 12);
      box(x + side * 28.5, y + 3.6, z, 8, .3, 12, pale);
      // Framed display walls, shop headers and stock on the already-solid
      // counters give the occupied floors a retail scale without narrowing aisles.
      // Mullions stand on the 3 m bays the shop windows are drawn in (world-night-lights SHOP_WINDOWS.bay).
      for (const dz of [-5.95, -3, 0, 3, 5.95]) box(x + side * 32.3, y + 1.7, z + dz, .12, 3.4, .1, steel);
      for (const dy of [.2, 2.8]) box(x + side * 32.3, y + dy, z, .14, .12, 11.4, steel);
      const shop = sign(z === 79 ? 'DESIGN / FASHION' : 'BOOKS / LIFESTYLE', x + side * 32.15, y + 3.08, z, 9, .55, x === 117 ? '#654b42' : '#365964');
      if (shop) shop.rotation.y = -side * Math.PI / 2;
      box(x + side * 28.5, y + 3.39, z, 6.8, .05, .25, retailLight);
      for (const dz of [-.5, .15, .65]) for (const dx of [-1.6, 0, 1.6]) {
        box(x + side * 29 + dx, y + 1.32, z + dz, .6, .42, .34, (dx === 0 ? cream : (z === 79 ? granite : teal)));
      }
    }
  }

  // The south side: ION on the Paterson Road corner, Wisma Atria, then Ngee Ann City behind its square.
  crystalMall(-115, 65, -1);
  terraceMall(0, 65, -1);
  yield;
  civicTwins(117, 65, -1);
  mrtEntrance(-33, 16, 'NS22 / TE14  ORCHARD', -1);
  mrtEntrance(147, 16, 'NS23  SOMERSET', -1);
  covered(22, 50, 17); covered(62, 96, 17);
  // The north side: TANGS on the Scotts Road corner under its hotel tower, Cuppage Terrace, Somerset plaza, Centrepoint.
  pitchedStore(-115, -70, 1);
  box(-112, 54, -76, 30, 70, 30, cream);
  for (let y = 24; y < 89; y += 3.8) for (const side of [-1, 1]) {
    box(-112, y, -76 + side * 15.2, 26, 1.8, 0.4, glass);
    box(-112 + side * 15.2, y, -76, 0.4, 1.8, 26, glass);
  }
  const hotelRoof = new THREE.Mesh(geo(new THREE.ConeGeometry(21, 17, 8)), tileGreen);
  yield;
  hotelRoof.position.set(-112, 97, -76); scene.add(hotelRoof);
  youthPlaza(0, -70, 1);
  yield;
  covered(-98, -72, -17); covered(-60, -24, -17);
  for (const [name, front] of [['cuppage-south', [[-54, -68], [-54, -34]]], ['cuppage-north', [[-54, -104], [-54, -72]]]] as const) terrace({ id: name, kind: 'shophouse', front: front.map(p => [p[0], p[1]] as const), depth: 14, height: 12 }, { shops: true });
  sign('CUPPAGE TERRACE', -57.6, 6.3, -51, 12, 1.1, '#5a3b2c').rotation.y = -Math.PI / 2;
  const centrepoint = block(44, -60, 86, -28, 26, pale, glass, ['s', 'w', 'e']);
  block(44, -100, 86, -66, 26, pale, glass, ['w']);
  centrepoint.s.sign('THE CENTREPOINT', 21, 8.6, 0.5, 26, 2.2, '#7a2f2a');
  slanted([[146, -24], [176, -10], [184, -40], [178, -76], [148, -76]], 22, sand, deepGlass);
  along([146, -24], [176, -10]).sign('ORCHARD POINT', 16.5, 8, 0.4, 20, 1.9, '#2c4450');

  // Peranakan Place: a paved court of bar tables at the foot of Emerald Hill, under a gate on the boulevard side.
  for (const dx of [-7, 7]) { box(128 + dx, 3.4, -19.5, 1.2, 6.8, 1.2, cream); solid(128 + dx, -19.5, 1.2, 1.2); }
  box(128, 7.2, -19.5, 16.4, 0.9, 1.6, tileGreen, scene, true);
  turn(sign('PERANAKAN PLACE', 128, 5.9, -18.6, 12, 1.1, '#2f5140'), 1);
  // The tables keep to the rim: the middle of the court stays clear to stand and fight in.
  for (const [dx, dz] of [[-9, -6], [9, -6], [-6, -14], [6, -14]] as const) {
    cylinder(128 + dx, 0.55, -24 + dz, 0.7, 1.1, wood); kit.obstacles.push({ minX: 127.3 + dx, maxX: 128.7 + dx, minZ: -24.7 + dz, maxZ: -23.3 + dz, minY: 0, maxY: 1.1 });
    cylinder(128 + dx, 1.9, -24 + dz, 0.06, 1.7, steel); box(128 + dx, 2.8, -24 + dz, 2.8, 0.12, 2.8, (dx + dz) % 2 ? awning : banner);
  }

  // Rows that follow the streets behind: terraces on the hills, shophouses across Orchard Turn, hotels, flats, docks.
  for (const row of ORCHARD_ROWS) {
    if (row.kind === 'terrace') terrace(row, { porch: row.id.startsWith('emerald') ? 1.1 : 2.4 });
    else if (row.kind === 'shophouse') terrace(row, { shops: true });
    else slab(row);
    yield;
    yield;
  }
  for (const line of ORCHARD_CAIRNHILL_TOWERS) {
    const f = along(line[0], line[line.length - 1]);
    f.b(f.length / 2, 36.3, -9, f.length, 48, 18, pale, true); f.b(f.length / 2, 60.7, -9, f.length + 1, 0.8, 19, concrete);
    panes(f, 15, 58, glass); panes({ ...frame(...f.at(f.length, -18), f.yaw + Math.PI), length: f.length }, 15, 58, glass);
  }

  // Paterson Road: the hotel slab on its garden, its porch on the boulevard, and a block that closes the west view.
  box(-202, 26, 60, 24, 52, 88, pale, scene, true); solid(-202, 60, 24, 88);
  for (let y = 5; y < 52; y += 4) for (let dz = -38; dz < 40; dz += 6) {
    box(-189.6, y, 60 + dz, 0.5, 2.6, 4.6, glass); box(-214.4, y, 60 + dz, 0.5, 2.6, 4.6, glass);
    if ((Math.round(dz / 6) + Math.round(y)) % 3 === 0) box(-189.2, y - 1.4, 60 + dz, 1.2, 0.4, 5, steel);
  }
  box(-202, 53.4, 60, 28, 2.2, 92, steel);
  box(-202, 6.4, 10, 20, 0.6, 12, steel, scene, true);
  for (const dx of [-8, 8]) { cylinder(-202 + dx, 3.2, 5.5, 0.5, 6.4, steel); solid(-202 + dx, 5.5, 1.1, 1.1); }
  turn(sign('ORCHARD PARADE HOTEL', -202, 8, 4.2, 18, 1.6, '#2c3a44'), -1);
  slanted([[-256, 24], [-222, 24], [-222, -2], [-240, -20], [-256, -34]], 30, slate, deepGlass);
  along([-222, -2], [-240, -20]).sign('WHEELOCK PLACE', 12.7, 8, 0.4, 18, 1.8, '#26343d');

  // The Tanglin end: a hotel behind a round forecourt with a taxi stand, where one team starts.
  const tanglin = block(-256, -150, -226, -106, 24, sand, glass);
  box(-241, 5.6, -103, 18, 0.5, 6, steel, scene, true);
  for (const dx of [-7.5, 7.5]) { cylinder(-241 + dx, 2.8, -100.6, 0.35, 5.6, steel); solid(-241 + dx, -100.6, 0.9, 0.9); }
  tanglin.n.sign('TANGLIN HOTEL', 15, 7.4, 6.4, 14, 1.5, '#5a3b2c');
  for (const [x, z, yaw] of [[-250, -84, 0.2], [-246, -75, 0.75], [-222, -92, 1.5]] as const) { const f = frame(x, z, yaw); f.b(0, 0.9, 0, 4.6, 1.5, 2, teal); f.b(0, 1.9, 0, 2.4, 0.7, 1.8, glass); f.s(0, 0, 4.6, 2, 2.2); }
  sign('TAXI STAND', -247, 3.4, -71, 8, 1.1, '#2c4450');
  for (const [x, z] of [[-225, -76], [-222, -101], [-250, -96]] as const) { kit.palm('royal', x, z, 10); solid(x, z, 0.8, 0.8); }

  // Dhoby Ghaut: a bandstand at the foot of the green that ends the view down the boulevard, a mall in two halves with
  // an arcade through it, and the station on its plaza, where the other team starts.
  for (let step = 0; step < 3; step++) cylinder(214, 0.5 + step * 0.5, -8, 11 - step * 2.6, 1 + step * 0.4, step % 2 ? pale : concrete);
  for (let i = 0; i < 8; i++) { const angle = i * Math.PI / 4; cylinder(214 + Math.cos(angle) * 8, 3.4, -8 + Math.sin(angle) * 8, 0.35, 6.8, pale); }
  const dome = new THREE.Mesh(geo(new THREE.SphereGeometry(9, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2)), tileGreen);
  dome.position.set(214, 7, -8); dome.castShadow = true; scene.add(dome); solid(214, -8, 20, 20);
  slanted([[204, 6], [232, 6], [232, 92], [220, 92], [210, 50]], 28, pale, deepGlass);
  const plazaEast = block(238, 6, 256, 92, 28, pale, deepGlass, ['w']);
  along([232, 6], [232, 92]).b(43, 2.3, 0.14, 80, 3.6, 0.25, fashionGlass);
  box(235, 9, 49, 6.6, 0.5, 84, glass, scene, true);
  along([210, 50], [204, 6]).sign('PLAZA SINGAPURA', 22, 9, 0.4, 26, 2.2, '#7a2f2a');
  plazaEast.s.sign('ARCADE', -3, 5, 0.3, 5, 0.9, '#2c4450');
  box(245, 3, 159, 22, 6, 14, dark, scene, true); solid(245, 159, 22, 14);
  box(245, 6.6, 150, 26, 0.4, 10, glass, scene, true);
  for (const dx of [-11, 0, 11]) { cylinder(245 + dx, 3.2, 146, 0.3, 6.4, steel); solid(245 + dx, 146, 0.8, 0.8); }
  turn(sign('NS24 / NE6 / CC1  DHOBY GHAUT', 245, 4.6, 151.8, 18, 1.3, '#b8342c'), -1);
  for (const [x, z] of [[229, 110], [252, 108], [228, 138]] as const) { kit.palm('royal', x, z, 10); solid(x, z, 0.8, 0.8); }
  for (const [x, z] of [[236, 112], [246, 136]] as const) kit.standOn(box(x, 0.45, z, 3.4, 0.9, 1.2, wood));

  // The lanes between the malls and the yards behind them: kiosks, planters, parked vans and stacked crates, so a
  // walk from the boulevard to Orchard Turn has things to stand behind and the yards read as working ground.
  const kiosk = (x: number, z: number, yaw: number, name: string) => { const f = frame(x, z, yaw); if (name === 'KOPI') kit.life.foodStalls(x, z, 4.4, 3, yaw, 2); else { f.b(0, 1.5, 0, 4.4, 3, 3, dark); f.sign(name, 0, 2.6, 1.56, 3.6, 0.6, '#2c4450'); const [px, pz] = f.at(0, 1.75); kit.life.produceStalls(px, pz, 4, .5, yaw); } f.s(0, 0, 4.4, 3); f.b(0, 3.3, 0.6, 5.4, 0.25, 4.6, awning, true); };
  const planter = (x: number, z: number, yaw: number) => { const f = frame(x, z, yaw); kit.life.planter(x, z, 6, 2, 1, 0, yaw); f.s(0, 0, 6, 2, 1); for (const dx of [-1.8, 1.8]) { const [px, pz] = f.at(dx, 0); kit.palm('sealing-wax', px, pz, 4.5, 1); } };
  const van = (x: number, z: number, yaw: number, paint: THREE.Material) => { const f = frame(x, z, yaw); f.b(0, 1.25, 0, 5.4, 2.1, 2.2, paint, true); f.b(1.9, 1.7, 0, 1.3, 0.8, 2.24, glass); f.b(0, 0.25, 0, 4.6, 0.5, 2.1, dark); f.s(0, 0, 5.4, 2.2, 2.4); };
  const crates = (x: number, z: number, yaw: number) => { const f = frame(x, z, yaw); for (const [u, v, long, y] of [[0, 0, 2.4, 0], [2.5, 0.2, 2.4, 0], [1.2, 0.1, 2.2, 1.2]] as const) { const [px, pz] = f.at(u, v); kit.life.crates(px, pz, long, y ? 1.5 : 1.6, y ? .9 : 1.2, yaw, y); } f.s(1.25, 0.1, 5, 1.9, 1.2); };
  yield;
  kiosk(-71, 40, Math.PI / 2, 'KOPI'); kiosk(-45, 78, -Math.PI / 2, 'NEWS'); kiosk(45, 46, -Math.PI / 2, 'KOPI'); kiosk(68, 82, Math.PI / 2, 'NEWS');
  for (const [x, z, yaw] of [[-66, 64, 1.5], [-49, 52, 1.6], [-68, 94, 1.45], [64, 60, 1.6], [47, 72, 1.5], [66, 104, 1.6]] as const) planter(x, z, yaw);
  yield;
  van(-46, 114, 1.4, white); van(66, 118, 1.7, teal); van(-100, 124, 0.1, teal); van(8, 126, -0.1, white); van(100, 114, 0.15, white);
  crates(-70, 118, 0.3); crates(46, 122, -0.4); crates(-128, 118, 0); crates(36, 114, 1.2); crates(140, 112, 0.2);

  // Bus shelters and banner poles down both footways, wherever the footway is clear.
  walkLine(orchardEdge(ORCHARD_BOULEVARD, 20, 3, 17), 34, 12, f => { for (const side of [0, -40]) {
    const [x, z] = f.at(0, side); if (!clear(x, z, 5)) continue;
    const g = frame(x, z, side ? f.yaw + Math.PI : f.yaw);
    g.b(0, 2.9, 0, 9, 0.3, 4.4, awning, true);
    for (const dx of [-4, 4]) { g.c(dx, 1.45, -1.6, 0.16, 2.9, steel); g.s(dx, -1.6, 0.5, 0.5); }
    g.b(-4.6, 1.6, 0, 0.3, 3.2, 4.2, deepGlass); g.s(-4.6, 0.4, 0.5, 3.4);
  } });
  yield;
  walkLine(orchardEdge(ORCHARD_BOULEVARD, 15.5, 3, 17), 50, 30, f => { for (const side of [0, -31]) {
    const [x, z] = f.at(0, side); if (!clear(x, z, 1.5)) continue;
    cylinder(x, 5.4, z, 0.2, 10.8, dark); solid(x, z, 0.6, 0.6);
    for (const dy of [-1.4, 1.6]) frame(x, z, f.yaw).b(1.6, 8.4 + dy, 0, 2.8, 1.4, 0.12, banner);
  } });
  yield;

  // Levolution: an old tree in the Emerald Hill gardens comes down across the hill steps (the Emerald Hill arena).
  stageTree(kit, 'hill-tree', 150, -110, 0, 12);

  // Planting: trees in the gardens and on the green, clear of the practice range on its east side; palms and gingers by the hotels.
  const range = (x: number, z: number) => x > 216 && z > -96 && z < -4;
  const scatter = (species: 'rain-tree' | 'yellow-rain-tree' | 'tembusu', spots: readonly (readonly [number, number])[], height: number) => { for (const [x, z] of spots) if (clear(x, z, 2.5) && !range(x, z)) shade(species, x, z, height); };
  scatter('rain-tree', [[194, -22], [190, -50], [192, -78], [196, -104], [212, -118], [232, -112], [250, -108], [206, -66], [210, -36]], 12);
  yield;
  scatter('tembusu', [[152, -92], [166, -100], [164, -118], [58, -118], [80, -114], [90, -130], [54, -128], [164, 60], [168, 82], [166, 96]], 11);
  yield;
  scatter('yellow-rain-tree', [[-244, 44], [-236, 68], [-246, 92], [-240, 128], [-244, 160], [-236, 186], [-222, 178], [-240, -168], [-226, -186], [-246, -190], [-212, -192]], 11);
  yield;
  walkLine(orchardEdge(orchardStreet('cairnhill-road').path, 10, 0.6, 5.4), 22, 6, f => { const [x, z] = f.at(0, 0); if (clear(x, z, 2)) shade('tembusu', x, z, 9); });
  for (const [x, z] of [[-232, 36], [-226, 98], [-250, 118], [-232, -160], [148, -106], [172, -90], [70, -124]] as const) if (clear(x, z, 1.5)) kit.plant((x + z) % 2 ? 'heliconia' : 'torch-ginger', x, z);

  const pedestrians = ['#eae8da', '#7ba0b2', '#d8b24a', '#8fb6ae'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-40 + index * 24, -17, shirt, skin, dark), walker(-30 + index * 20, 17, shirt, skin, dark)]);
  const car = kit.car(mat('#8a9fae'), glass, mat('#dcd7c7'), dark);
  const stamps = stampRings(ORCHARD_STAMPS, orange);
  scene.userData.districtFeatures = ['one-way-boulevard', 'rain-tree-crowns', 'faceted-glass-shell', 'granite-twin-towers', 'steep-pitched-tile-roof', 'tangs-layered-eaves', 'wisma-blue-glass', 'peranakan-shutters', 'covered-footway', 'bent-boulevard', 'back-streets'];
  scene.userData.referenceFeatures = ['orchard-one-way-carriageway', 'ion-scalloped-diagrid', 'tangs-green-eaves-hotel-tower', 'ngee-ann-red-granite-square', 'emerald-pale-arcades', 'gateway-glass-link'];
  yield;

  // Levolution (docs/LEVOLUTION.md): The middle of the boulevard floods; the canopies and mall edges either side stay dry.
  stageFlood(kit, 'boulevard-flood', [{ minX: -62, maxX: 38, minZ: -12, maxZ: 2 }]);
  // The verges' trees and the crossings' bollards, which stop a bullet and a body; clear of the spawn and the stamps.
  const streetGround = yield* streets.finishSteps(), unclaimed = streetKeepClear('orchard', [ORCHARD_SPAWN, ...ORCHARD_STAMPS]);
  const fits = (x: number, z: number, r: number) => clearOfPassages('orchard', x, z, r) && Math.abs(x) < 256 && Math.abs(z) < 201 && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  for (const t of streetGround.trees) if (fits(t.x, t.z, 1.5) && unclaimed(t.x, t.z, 4)) shade((['yellow-rain-tree', 'tembusu', 'rain-tree'] as const)[t.species], t.x, t.z, 8);
  for (const b of streetGround.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5)) { cylinder(b.x, 0.45, b.z, 0.1, 0.9, dark); solid(b.x, b.z, 0.25, 0.25); }
  const world = withVerticalPlaces(yield* kit.finishSteps({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        const lane = index % 2 ? 17 : -17;
        person.position.x = -120 + ((time * 1.4 + index * 31) % 250);
        person.position.z = lane + (index % 4 - 1.5) * 1.3;
        person.rotation.y = -Math.PI / 2;
      });
    },
  }), ORCHARD_VERTICAL_PLACES);
  yield;
  const dispose = world.dispose;
  world.dispose = () => { streetGround.dispose(); dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); };
  return world;
}
