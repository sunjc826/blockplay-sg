import { takeAllSteps } from './district-standby';
import { walkableBox } from './walkable-box';
import { treePart } from './tree-wind';
import { createSceneKit } from './scene-kit';
import { batchRigidMeshes } from './rigid-batches';
import { RAIL_ROUTES } from './rail-routes';
import { addRailTerminals } from './rail-stations';
import { onQueenstownDeck } from './queenstown-housing-layout';
import * as THREE from 'three';
import { buildQueenstownTerrain, QUEENSTOWN_TERRACES, QUEENSTOWN_TERRAIN_X, QUEENSTOWN_TERRAIN_Z } from './queenstown-terrain';
import { accelerateMeshRaycast } from './mesh-raycast';
import { addQueenstownVoidDeckFurniture } from './queenstown-void-deck-furniture';
import { type VerticalRoute } from './vertical-routes';
import { withVerticalPlaces, type VerticalPlace } from './vertical-places';
import { QUEENSTOWN_STAMPS } from '../data/region-stamps.ts';
import type { Obstacle } from './queenstown-collision';
import { QUEENSTOWN_HDB_BLOCKS, QUEENSTOWN_HOUSING_PLACES, HDB_CORE_OFFSET } from './queenstown-housing';
import { QUEENSTOWN_CAR_PARK, QUEENSTOWN_HILLSIDE_PATHS, QUEENSTOWN_LANDSCAPE_PLACES, QUEENSTOWN_PATHS, QUEENSTOWN_SHADE_TREES, QUEENSTOWN_SHRUB_BEDS, queenstownTerrainHeight } from './queenstown-landscape';
import { QUEENSTOWN_KERBED, QUEENSTOWN_ROAD_MAP, QUEENSTOWN_STREET_LAND, onQueenstownRoad } from './queenstown-roads';
import { streetGroundSteps } from './street-ground';
import { behindFootways } from './terrain-kerb-cut';
import { streetKeepClear } from './street-furniture';
import { clearOfPassages } from './passages';
import { arenaPoints } from './heartland-streets';
import { cutBands } from './kerbed-ground';
import { CROSSING } from './kerbed-streets';
import { QUEENSTOWN_CORRIDOR, queenstownCorridorAt } from './queenstown-corridor';

/** The Tanglin Halt market, as built: where the small team fight is played (district-team-arenas.ts). */
export const TANGLIN_HALT_MARKET = {
  hall: { minX: -172, maxX: -152, minZ: 50, maxZ: 88 },
  row: { minX: -246, maxX: -231.5, minZ: 40, maxZ: 66 },
  square: { minX: -222, maxX: -176, minZ: 52, maxZ: 82 },
} as const;
/** What the courts plan added besides the market, by footprint: `[minX, minZ, maxX, maxZ]`. */
export const QUEENSTOWN_COURT_BUILDINGS = {
  crescentNorth: [-138, -207, -62, -195], crescentWest: [-216, -114, -176, -100], crescentMarket: [-147, -166, -135, -140],
  stirlingUpper: [-136, -92, -122, -70], stirlingLower: [-136, -58, -122, -36], church: [-208, -40, -184, -16],
  shortWest: [-106, 42, -70, 56], shortEast: [-34, 44, -24, 68], hawker: [34, -82, 60, -56], cinema: [110, -76, 131, -34],
  grandstand: [150, -186, 204, -172], pool: [216, -152, 248, -112], poolRooms: [216, -108, 248, -100],
  carPark: [46, 100, 114, 128], secondTower: [151.5, 61, 176.5, 83],
} as const;
/** Ground that planting keeps off: the new buildings and the corridor's banks. */
const builtOver = (x: number, z: number, margin = 0) => onQueenstownRoad(x, z, margin + 2.4) || queenstownCorridorAt(x, z).distance < 11 + margin
  || [TANGLIN_HALT_MARKET.hall, TANGLIN_HALT_MARKET.row].some(r => x > r.minX - 1.5 - margin && x < r.maxX + 1.5 + margin && z > r.minZ - 1.5 - margin && z < r.maxZ + 1.5 + margin)
  || Object.values(QUEENSTOWN_COURT_BUILDINGS).some(([x0, z0, x1, z1]) => x > x0 - 1.5 - margin && x < x1 + 1.5 + margin && z > z0 - 1.5 - margin && z < z1 + 1.5 + margin);
import { stageTree } from './stage-props';
import { getStageParts } from './stage-parts';

/** Raise a stage part, every state of it and their colliders by `dy`: stage parts are authored on y = 0. */
function liftStagePart(scene: THREE.Scene, id: string, dy: number) {
  const part = getStageParts(scene).find(p => p.id === id);
  if (!part) throw new Error(`Unknown stage part "${id}"`);
  for (const { object, obstacles } of [part, ...Object.values(part.states)]) {
    object.position.y += dy;
    for (const o of obstacles as Obstacle[]) { o.minY = (o.minY ?? 0) + dy; if (o.maxY !== undefined) o.maxY += dy; }
  }
}

export const QUEENSTOWN_SPAWN ={ x: -18, z: 83, yaw: -0.35 };
export const QUEENSTOWN_MAP_ROADS = QUEENSTOWN_ROAD_MAP;
export { QUEENSTOWN_STAMPS } from '../data/region-stamps.ts';

/** Compressed heritage-inspired estate, not a surveyed model or exact present-day streets. */
export const QUEENSTOWN_VERTICAL_ROUTES: VerticalRoute[] = [];
export const QUEENSTOWN_VERTICAL_PLACES: VerticalPlace[] = [...QUEENSTOWN_HOUSING_PLACES, QUEENSTOWN_CAR_PARK, ...QUEENSTOWN_LANDSCAPE_PLACES];

export function buildQueenstownScene() { return takeAllSteps(buildQueenstownSteps()); }
/** `buildQueenstownScene`, able to stop between its parts. */
export function* buildQueenstownSteps() {
  const kit = createSceneKit({
    background: '#bcd9e7', fogNear: 240, fogFar: 650, look: 'heartland',
    hemisphere: { sky: '#eff8ff', ground: '#747454', intensity: 1.8 },
    sun: { x: -70, y: 150, z: 85, color: '#fff0dc', intensity: 2 },
    shadow: { extent: 275, depth: 230, far: 650, normalBias: 0.2 },
  });
  const { scene, obstacles, geo, keep } = kit;
  const raycastDisposers: (() => void)[] = [];
  const absoluteObstacles=new Set<Obstacle>();
  const mat = (color: string) => kit.mat(color, 0.85);
  const cream = mat('#ece7d6'), teal = mat('#6d9d92'), coral = mat('#c58c77'), glass = mat('#556f78'), dark = mat('#424b49');
  const concrete = mat('#b6b5a7'), leaf = mat('#487743'), white = mat('#f4f1df'), asphalt = mat('#555957');
  const red = mat('#b36655'), orange = mat('#f09a43'), wood = mat('#846b52');
  const stationBlue = mat('#668faa'), walkwayBlue = mat('#36799b');
  const paving = mat('#d6c7b2'), yellow = mat('#e2c566'), shrub = mat('#628548'), blue = mat('#729eaf');
  glass.roughness = 0.32; glass.metalness = 0.2;
  // Authored apartment panes receive occupancy lighting as whole panes, even
  // when their structure lives in the shared walkable-places renderer.
  const apartmentGlass = keep(glass.clone()); apartmentGlass.userData.nightWindow = true;
  stationBlue.roughness = 0.55; walkwayBlue.roughness = 0.55;
  const foliageLight = mat('#6a9050'), foliageDeep = mat('#3e693e');
  for (const foliage of [leaf, foliageLight, foliageDeep, shrub]) foliage.userData.visualCover = true;
  // Paving and markings are cut to the terrain's own triangles, so they lie on a warped slope as exactly as on a
  // level pad. Nothing is laid under a housing deck.
  type Flat = readonly [number, number];
  const clip = (poly: Flat[], a: number, b: number, c: number) => {
    const out: Flat[] = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], dp = a * p[0] + b * p[1] + c, dq = a * q[0] + b * q[1] + c;
      if (dp >= 0) out.push(p);
      if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    return out;
  };
  const cellOf = (axis: readonly number[], n: number) => { let low = 0, high = axis.length - 1; while (high - low > 1) { const mid = (low + high) >> 1; if (n < axis[mid]) high = mid; else low = mid; } return low; };
  /** A flat outline cut into the terrain's own triangles, so whatever is laid on it lies on the ground exactly. */
  const onTerrain = (outline: Flat[]) => {
    const X = QUEENSTOWN_TERRAIN_X, Z = QUEENSTOWN_TERRAIN_Z, xs = outline.map(p => p[0]), zs = outline.map(p => p[1]), triangles: Flat[][] = [];
    for (let cx = cellOf(X, Math.min(...xs)); cx <= Math.min(X.length - 2, cellOf(X, Math.max(...xs))); cx++) for (let cz = cellOf(Z, Math.min(...zs)); cz <= Math.min(Z.length - 2, cellOf(Z, Math.max(...zs))); cz++) {
      const x0 = X[cx], x1 = X[cx + 1], z0 = Z[cz], z1 = Z[cz + 1];
      const inCell = clip(clip(clip(clip(outline, 1, 0, -x0), -1, 0, x1), 0, 1, -z0), 0, -1, z1);
      if (inCell.length < 3) continue;
      // The cell's two triangles meet on its diagonal: u + v = 1.
      const a = 1 / (x1 - x0), b = 1 / (z1 - z0), c = -x0 * a - z0 * b - 1;
      for (const part of [clip(inCell, -a, -b, -c), clip(inCell, a, b, c)]) for (let n = 1; n < part.length - 1; n++) {
        const tri = [part[0], part[n], part[n + 1]];
        const up = (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]) - (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]);
        if (Math.abs(up) > 1e-6) triangles.push(up > 0 ? tri : [tri[0], tri[2], tri[1]]);
      }
    }
    return triangles;
  };
  function drape(x:number,y:number,z:number,w:number,h:number,d:number,material:THREE.Material) {
    const vertices:number[]=[];
    for(const tri of onTerrain([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]])) {
      if(onQueenstownDeck((tri[0][0]+tri[1][0]+tri[2][0])/3,(tri[0][1]+tri[1][1]+tri[2][1])/3)) continue;
      for(const [px,pz] of tri) vertices.push(px-x,queenstownTerrainHeight(px,pz)+h/2,pz-z);
    }
    const geometry=geo(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.userData.grounded=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, parent: THREE.Object3D = scene, shadow = false) {
    if(parent===scene && y<=.3 && h<=.3 && (w>=2||d>=2)) return drape(x,y,z,w,h,d,material);
    return kit.box(x, y, z, w, h, d, material, parent, shadow);
  }
  function solid(x: number, z: number, w: number, d: number, maxY?: number) { obstacles.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, ...(maxY === undefined ? {} : {maxY}) }); }
  function structure(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material) {
    const mesh = box(x,y,z,w,h,d,material,scene,true);
    const collider = { minX:x-w/2, maxX:x+w/2, minZ:z-d/2, maxZ:z+d/2, minY:y-h/2, maxY:y+h/2 };
    scene.userData.traversalObstacles ??= [];
    scene.userData.traversalObstacles.push(collider);
    if (collider.minY <= .01) solid(x,z,w,d,collider.maxY);
    return mesh;
  }
  function beam(a: THREE.Vector3, b: THREE.Vector3, width: number, material: THREE.Material) {
    const middle = a.clone().add(b).multiplyScalar(0.5), direction = b.clone().sub(a);
    const mesh = box(middle.x,middle.y,middle.z,width,direction.length(),width,material,scene,true);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
    return mesh;
  }
  // Each sign is its own draw (its own lettering); they sit together under one part of the scene.
  const signs = new THREE.Group(); signs.name = 'Lettered signs'; scene.add(signs);
  const sign = (text: string, x: number, y: number, z: number, w = 14, h = 2) => kit.sign(text, x, y, z, w, h, '#245d4f', '#fff9e8', { parent: signs, font: 'bold 55px sans-serif', maxWidth: 730 });
  // The roads lie at street level (street-ground, queenstown-roads.ts): carriageways a kerb below their pavements,
  // laid on the hillside, with kerbs, verges, footways and road paint. The hillside is cut back to their kerbs.
  const terrain=buildQueenstownTerrain(QUEENSTOWN_KERBED);scene.add(terrain.mesh,terrain.pieces!);
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [];
  yield;
  const beforeStreets = new Set(scene.children);
  const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, QUEENSTOWN_KERBED, {
    key: 'queenstown', land: QUEENSTOWN_STREET_LAND, tarmac: asphalt, base: queenstownTerrainHeight,
    within: (x, z) => Math.abs(x) < 259 && Math.abs(z) < 211,
  });
  // Laid at the hillside's own heights already: the rebase below leaves these alone.
  const streetGround = new Set(scene.children.filter(child => !beforeStreets.has(child)));
  // Roads (queenstown-roads.ts): strips laid along each line and cut to the terrain's own triangles, so a strip that
  // runs on the slant across the hillside lies on it exactly, as the square paving does.
  function ribbon(line: readonly (readonly [number, number])[], offset: number, width: number, lift: number, material: THREE.Material, keep?: (x: number, z: number, along: number) => boolean, piece = 6) {
    const samples: { x: number; z: number; along: number }[] = []; let along = 0;
    line.slice(1).forEach((b, i) => {
      const a = line[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]), count = Math.max(1, Math.ceil(length / piece));
      for (let n = i ? 1 : 0; n <= count; n++) samples.push({ x: a[0] + (b[0] - a[0]) * n / count, z: a[1] + (b[1] - a[1]) * n / count, along: along + length * n / count });
      along += length;
    });
    const edge = samples.map((_, i) => {
      const a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)], length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      return { nx: -(b.z - a.z) / length, nz: (b.x - a.x) / length };
    });
    const at = (i: number, side: number): Flat => [samples[i].x + edge[i].nx * side, samples[i].z + edge[i].nz * side];
    const vertices: number[] = [];
    for (let i = 0; i < samples.length - 1; i++) {
      if (keep && !keep((samples[i].x + samples[i + 1].x) / 2 + edge[i].nx * offset, (samples[i].z + samples[i + 1].z) / 2 + edge[i].nz * offset, (samples[i].along + samples[i + 1].along) / 2)) continue;
      for (const tri of onTerrain([at(i, offset - width / 2), at(i, offset + width / 2), at(i + 1, offset + width / 2), at(i + 1, offset - width / 2)])) for (const [x, z] of tri) vertices.push(x, queenstownTerrainHeight(x, z) + lift, z);
    }
    if (!vertices.length) return;
    const geometry = geo(new THREE.BufferGeometry()); geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material); mesh.userData.grounded = true; mesh.receiveShadow = true; scene.add(mesh);
  }
  // The rail corridor's trail, between its two banks.
  ribbon(QUEENSTOWN_CORRIDOR, 0, 4, .06, mat('#b9a98c'), undefined, 2);
  yield;
  // The old straight footpaths, cut where a road now crosses them. The zebras under the viaduct are the street ground's.
  for (const z of [-98, -10, 86]) for (let x = -131; x < 133; x += 2) if (!onQueenstownRoad(x, z, 3)) box(x, 0.05, z, 2, 0.12, 5, concrete);
  yield;
  // Cut the pedestrian links at carriageways; leave their asphalt visible.
  // Slightly raised edges read as pavement, not a second grass-coloured strip.
  for (const path of QUEENSTOWN_PATHS) {
    const alongX = path.width > path.depth, length = alongX ? path.width : path.depth;
    const count = Math.ceil(length / 2), run = length / count;
    for (let i = 0; i < count; i++) {
      const along = -length/2 + (i+.5)*run, x = path.x + (alongX ? along : 0), z = path.z + (alongX ? 0 : along);
      if (onQueenstownRoad(x,z,1) || queenstownCorridorAt(x,z).distance < 11) continue;
      box(x,.025,z,alongX ? run : path.width,.22,alongX ? path.depth : run,paving);
      for (const side of [-1,1]) box(x + (alongX ? 0 : side*(path.width/2-.08)),.12,z + (alongX ? side*(path.depth/2-.08) : 0),alongX ? run : .16,.08,alongX ? .16 : run,concrete);
      yield;
    }
  }
  // Contour routes bend around building pads instead of crossing repeated crests.
  for(const path of QUEENSTOWN_HILLSIDE_PATHS) for(let i=1;i<path.points.length;i++) {
    const a=path.points[i-1],b=path.points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const count=Math.ceil(length/.75),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
    for(let n=0;n<count;n++) {
      const run=length/count,t=(n+.5)/count,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
      if(onQueenstownRoad(x,z,1))continue;
      const vertices:number[]=[];
      for(const [along,side] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
        const px=x+dx*along*(run+.04)/2-dz*side*path.width/2,pz=z+dz*along*(run+.04)/2+dx*side*path.width/2;
        vertices.push(px,queenstownTerrainHeight(px,pz)+.12,pz);
      }
      const geometry=geo(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex([0,1,2,3,2,1]);geometry.computeVertexNormals();
      const strip=new THREE.Mesh(geometry,paving);strip.userData.grounded=true;strip.receiveShadow=true;scene.add(strip);
      yield;
    }
  }
  // Broad forecourts visibly belong to their housing terraces. Clear strips
  // lead to the stair shortcut and the longer western approach.
  for(const pad of QUEENSTOWN_TERRACES.slice(0,3)) {
    const front=pad.z+pad.depth/2-2;
    box(pad.x,.04,front,pad.width-2,.12,4,paving);
    box(pad.x,.04,pad.z-pad.depth/2+2,pad.width-2,.12,4,paving);
  }
  // Six older slab blocks share real void-deck/corridor/stair structure. All
  // solid housing geometry is authored in queenstown-housing with finite bounds.
  // The scene adds doors, grilles and services without sealing those spaces.
  for (const block of QUEENSTOWN_HDB_BLOCKS) {
    const { x, z, storeys, label } = block, height = storeys * 2.8;
    box(x, height + 3.7, z + .5, 60, .6, 17, concrete, scene, true);
    for (let floor = 0; floor < storeys; floor++) {
      const level = 3.4 + floor * 2.8, y = level + 1.4;
      // Apartment windows on the back; the south face is a recessed access
      // gallery with individual front doors, not a painted solid black strip.
      for (let dx = -22; dx < 28; dx += 5.5) {
        box(x + dx, y, z - 7.6, 2.5, 1.35, .12, apartmentGlass);
        box(x + dx + 1.8, y - .35, z - 7.8, .8, .65, .5, concrete);
        for (const offset of [-.72,.72]) box(x + dx, y + offset, z - 7.69, 2.7, .1, .28, cream);
        for (const offset of [-1.32,0,1.32]) box(x + dx + offset, y, z - 7.69, .09, 1.45, .28, cream);
      }
      for (const dx of [-22,-11,0,11,22]) {
        box(x + dx, level + 1.05, z + 4.56, 1.2, 2.1, .1, floor % 2 ? teal : wood);
        for (const edge of [-.67,.67]) box(x + dx + edge, level + 1.1, z + 4.65, .1, 2.2, .12, cream);
        box(x + dx, level + 2.18, z + 4.65, 1.44, .1, .12, cream);
        box(x + dx + .38, level + 1.02, z + 4.73, .08, .16, .09, dark);
        box(x + dx + 2.9, level + 1.55, z + 4.58, 2.2, 1.2, .1, apartmentGlass);
        for (const edge of [-1.15,0,1.15]) box(x + dx + 2.9 + edge, level + 1.55, z + 4.68, .07, 1.35, .12, cream);
        for (const dy of [1,1.55,2.1]) box(x + dx + 2.9, level + dy, z + 4.68, 2.3, .06, .12, cream);
        box(x + dx, level + 1.1, z + 8.4, 9.5, .1, .3, white);
      }
      for (const side of [-1,1]) {
        const cx = x + side * HDB_CORE_OFFSET;
        // Upper stair-tower vents continue the sheltered core up the building.
        if (floor > 1) {
          box(cx, y, z + 8.57, 4.5, 1.4, .12, dark);
          for (const dz of [-2,2]) box(cx + side * 4.28, y, z + 3 + dz, .12, 1.4, 2.4, apartmentGlass);
          for (const dy of [-.5,0,.5]) box(cx, y + dy, z + 8.66, 4.6, .08, .12, white);
          for (const edge of [-2.35,2.35]) box(cx + edge, y, z + 8.66, .1, 1.6, .12, cream);
        }
        yield;
        // Raised frames/lattice retain the reviewed end-facade vocabulary.
        box(x + side * 29.6, y, z - 2, .12, 1.5, 3.2, apartmentGlass);
        box(x + side * 29.8, y - 1.1, z - 2, .55, .16, 4.5, concrete);
        box(x + side * 29.72, y, z - 2, .12, .1, 3.5, white).rotation.x = .4;
        box(x + side * 29.72, y, z - 2, .12, .1, 3.5, white).rotation.x = -.4;
      }
    }
    // A readable lift lobby, mailboxes, services and seating stay in the deck.
    box(x + 19, 1.35, z + 1.85, 2.1, 2.7, .1, glass);
    box(x + 19, 1.35, z + 1.92, .08, 2.7, .08, concrete);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) {
      box(x + 17.25 + col * .65, .65 + row * .48, z - 3.05, .55, .38, .12, dark);
    }
    const light = mat('#eee7c7'); light.emissive.set('#dfd9b6'); light.emissiveIntensity = .65;
    for (const dx of [-19,-6,7,25]) box(x + dx, 2.8, z, 3, .06, .3, light);
    for (const level of [3.4,6.2]) for (const dx of [-19,-6,7,25]) box(x + dx, level + 2.48, z + 6.5, 3, .06, .3, light);
    for (const side of [-1,1]) sign('STAIRS  /  LIFT LOBBY', x + side * HDB_CORE_OFFSET, 2.55, z + 8.67, 7.2, .55);
    sign(label + '  /  VOID DECK', x - 14, 2.55, z + 8.63, 20, .65);
  }
  // Legacy ground-only consumers (map/spawn checks) receive the same finite
  // piers, lift shafts and stair walls, never a full rectangular block footprint.
  for (const place of QUEENSTOWN_HOUSING_PLACES) for (const f of place.fixtures ?? []) {
    if (f.solid === false || f.y - f.height / 2 > queenstownTerrainHeight(f.x,f.z)+.01) continue;
    const obstacle={ minX:f.x-f.width/2, maxX:f.x+f.width/2, minZ:f.z-f.depth/2, maxZ:f.z+f.depth/2, minY:f.y-f.height/2, maxY:f.y+f.height/2 };
    obstacles.push(obstacle);absoluteObstacles.add(obstacle);
  }
  // Covered walkways connect open decks, estate paths and the station entrance.
  function shelter(x: number, z: number, width: number) {
    box(x, 3.05, z, width, 0.3, 4.2, concrete, scene, true);
    box(x, 0.08, z, width, 0.16, 4.4, concrete);
    for(let dx=-width/2+1;dx<width/2;dx+=2) box(x+dx,2.84,z,0.12,0.18,4,dark);
    for(const side of [-1,1]) box(x,2.8,z+side*1.7,width,0.18,0.18,dark);
    for (let dx = -width / 2 + 2; dx < width / 2; dx += 8) {
      box(x + dx, 1.5, z - 1.7, 0.2, 3, 0.2, walkwayBlue); solid(x + dx, z - 1.7, 0.25, 0.25);
    }
  }
  shelter(-76, -20, 92); shelter(62, 52, 100);
  // Elevated railway: clear underside, piers in the center median, station above.
  const railRoute = RAIL_ROUTES.queenstown;
  scene.userData.railRoute = railRoute;
  box(0, 7.8, railRoute.cross, railRoute.max - railRoute.min, 1.4, 9, concrete, scene, true);
  for (const z of [18, 26]) box(0, 8.7, z, railRoute.max - railRoute.min, 0.6, 0.35, concrete);
  for (const z of [20.2, 23.8]) box(0, 8.55, z, railRoute.max - railRoute.min, 0.1, 0.12, dark);
  for (let x = -175; x < 175; x += 2) box(x, 8.4, 22, 0.4, 0.1, 5.5, dark);
  const pierGeo=geo(new THREE.CylinderGeometry(1,1,1,12));
  for (let x = -164; x <= 170; x += 28) {
    const pier=new THREE.Mesh(pierGeo,concrete);pier.position.set(x,3.6,22);pier.scale.set(0.8,7.2,1.1);pier.castShadow=true;scene.add(pier);solid(x,22,1.6,2.2);
    box(x,7.15,22,3.2,0.65,5.5,concrete,scene,true);
  }
  for(let x=-174;x<178;x+=7) for(const z of [17.45,26.55]) box(x,7.8,z,0.035,1.35,0.04,dark);
  for (const z of [15.2, 28.8]) box(0, 9.2, z, 74, .8, 4.5, cream, scene, true);
  addRailTerminals({ box, sign }, railRoute, { platform: cream, roof: teal, warning: yellow, dark }, ['WEST TERMINAL', 'EAST TERMINAL']);
  for (const z of [14, 30]) for (let x = -32; x <= 32; x += 8) box(x, 11.2, z, 0.35, 4, 0.35, cream);
  for (const z of [14, 30]) {
    box(0, 9.75, z, 71, 0.15, 0.3, yellow);
    box(0, 10.25, z, 72, 0.7, 0.12, glass);
    for (let x = -35; x <= 35; x += 3.5) box(x, 10.2, z, 0.13, 1.2, 0.16, concrete);
  }
  const roofSection = new THREE.Shape(); roofSection.moveTo(-10.4, 0); roofSection.quadraticCurveTo(0, 7, 10.4, 0); roofSection.lineTo(10.4, -0.3); roofSection.quadraticCurveTo(0, 6.6, -10.4, -0.3); roofSection.closePath();
  const roofGeo = geo(new THREE.ExtrudeGeometry(roofSection, { depth: 78, bevelEnabled: false, curveSegments: 12 }));
  const stationRoof = new THREE.Mesh(roofGeo, teal); stationRoof.rotation.y = Math.PI / 2; stationRoof.position.set(-39, 13, 22); stationRoof.castShadow = true; scene.add(stationRoof);
  sign('EW19  QUEENSTOWN', 0, 10.4, 31.7, 29, 2.2);
  for (const x of [-42, 42]) {
    box(x, 4.5, 39, 6, 9, 6, stationBlue, scene, true); solid(x, 39, 6, 6);
    box(x, 6.1, 42.1, 4.7, 2.6, 0.12, glass);
    for (let y = 5; y <= 7; y += 0.45) box(x, y, 42.25, 5.3, 0.11, 0.15, concrete);
    for(let y=5;y<=7;y+=0.45) {const louver=box(x,y,42.47,5.5,0.12,0.5,dark);louver.rotation.x=-0.18;}
    for(const dx of [-2.7,0,2.7]) box(x+dx,6,42.7,0.12,2.6,0.13,stationBlue);
    box(x, 9.2, 32, 6, 0.5, 14, cream);
    // station-east.png: trailing greenery over screened service bays, blue
    // lower walls and dark doors beneath projecting louver frames.
    box(x, 1.4, 42.12, 2.2, 2.8, 0.14, dark);
    box(x + 0.7, 1.35, 42.25, 0.08, 0.25, 0.1, white);
    for (const dx of [-2.1, 2.1]) {
      box(x + dx, 2.2, 42.14, 1.05, 3.6, 0.14, dark);
      for(let y=0.6;y<3.8;y+=0.25)box(x+dx,y,42.28,1.02,0.08,0.22,concrete);
      box(x + dx, 4.25, 42.4, 1.4, 0.4, 0.5, leaf);
      for(let n=0;n<4;n++) {
        const length=0.8+(n%3)*0.55;
        box(x+dx-0.5+n*0.33,4.1-length/2,42.5+n%2*0.08,0.3,length,0.22,n%2?foliageLight:foliageDeep);
      }
    }
    // Recessed blue link sides and window bays continue around the entrance.
    for(const side of [-1,1]) {
      box(x+side*3.08,6.2,39,0.14,3.7,5.8,stationBlue);
      for(const dz of [-1.8,0,1.8]) {
        box(x+side*3.18,6.4,39+dz,0.12,2,1.3,glass);
        box(x+side*3.28,5.3,39+dz,0.2,0.18,1.5,concrete);
      }
    }
    sign('MRT', x, 3.8, 42.75, 4, 1.2);
  }
  // Runs to a timetable, stopping at EW19 (district-set-pieces).
  const train = new THREE.Group(); train.name = 'queenstown-train'; scene.add(train);
  for (let n = 0; n < 3; n++) {
    const x = n * 13 - 13;
    box(x, 10, 22, 12, 2.8, 3.2, cream, train);
    for (const side of [-1, 1]) {
      box(x, 9.3, 22 + side * 1.65, 12, .35, .06, red, train);
      for (let dx = -4; dx <= 4; dx += 2) box(x + dx, 10.25, 22 + side * 1.65, 1.3, 1, .06, glass, train);
    }
  }
  batchRigidMeshes(train, { trackGeometry: geo });
  // Low-rise neighbourhood shops and market canopy, not tourist landmarks.
  box(73, 3, -13, 65, 6, 13, cream, scene, true); solid(73, -13, 65, 13);
  const shopNames = ['KOPI', 'PROVISIONS', 'BAKERY', 'MARKET'];
  // Each shop's glass shows the trade on its sign (world-night-lights SHOP_LAYOUTS).
  const shopGlass = ([['kopitiam'], ['provisionShop'], ['bakery'], ['driedGoods', 'florist']] as const).map(shops => { const m = keep(glass.clone()); m.userData.nightShopWindow = [...shops]; return m; });
  const tabletopGeo=geo(new THREE.CylinderGeometry(0.85,0.85,0.12,16));
  for (let i = 0; i < 4; i++) {
    const x = 49 + i * 16;
    box(x, 1.7, -6.4, 12, 2.9, 0.15, shopGlass[i]); box(x, 3.6, -4.7, 15, 0.25, 4, i % 2 ? teal : coral, scene, true);
    sign(shopNames[i], x, 4.9, -6.25, 12, 1.2);
    for (const dx of [-3, 3]) {
      const top=new THREE.Mesh(tabletopGeo,cream);top.position.set(x+dx,0.8,-1);scene.add(top);
      box(x+dx,0.4,-1,0.25,0.8,0.25,dark);solid(x+dx,-1,1.7,1.7);
      for(const side of [-1,1]) {box(x+dx+side*1.15,0.48,-1,0.55,0.12,0.55,dark);box(x+dx+side*1.15,0.23,-1,0.12,0.46,0.12,dark);}
    }
  }
  // margaret-90: blue barrel-roof neighbourhood hall and pale colonnaded frontage.
  // Reuse the authored station roof section, scaled to the compact market pavilion.
  const marketRoof = new THREE.Mesh(roofGeo, blue); marketRoof.rotation.y = Math.PI / 2;
  marketRoof.scale.set(0.67,0.48,0.88); marketRoof.position.set(38.7,6.4,-13); marketRoof.castShadow = true; scene.add(marketRoof);
  // Static market-roof: narrow standing seams follow the barrel, not flat bands.
  const ribPath=new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,6.42,-19.96),new THREE.Vector3(0,9.78,-13),new THREE.Vector3(0,6.42,-6.04));
  const ribGeo=geo(new THREE.TubeGeometry(ribPath,12,0.035,4,false));
  for(let x=40;x<106;x+=2.2) {const rib=new THREE.Mesh(ribGeo,stationBlue);rib.position.x=x;scene.add(rib);}
  for (let x = 44; x < 104; x += 8) { box(x,2.8,-6.2,0.45,5.6,0.7,white); solid(x,-6.2,0.45,0.7,5.6); }
  // Community court with accurately marked game-scale basketball half circles.
  box(85, 0.08, -53, 32, 0.16, 45, red);
  box(85, 0.18, -53, 27, 0.02, 40, mat('#729888'));
  for (const x of [71.5, 98.5]) box(x, 0.2, -53, 0.15, 0.02, 40, white);
  yield;
  for (const z of [-73, -53, -33]) box(85, 0.2, z, 27, 0.02, 0.15, white);
  const ringGeo = geo(new THREE.TorusGeometry(4, 0.075, 4, 32));
  const centerRing = new THREE.Mesh(ringGeo, white); centerRing.rotation.x = Math.PI / 2; centerRing.position.set(85, 0.22, -53); scene.add(centerRing);
  for (const z of [-76, -30]) { box(85, 1.6, z, 0.2, 3.2, 0.2, dark); solid(85, z, 0.4, 0.4); box(85, 3, z, 2.5, 1.4, 0.1, white); }
  // Permeable court fencing leaves the north/south entries and collectible unobstructed.
  for (const x of [66, 104]) {
    for (let z = -76; z <= -30; z += 4) { box(x, 1.4, z, 0.1, 2.8, 0.1, dark); solid(x, z, 0.15, 0.15); }
    for (const y of [0.4, 1.4, 2.6]) box(x, y, -53, 0.08, 0.07, 48, dark);
  }
  // Heritage-inspired library: low profile, red roof, long window wall and garden.
  box(23, 3.4, -103, 44, 6.8, 17, cream, scene, true); solid(23, -103, 44, 17);
  box(23, 3.4, -94.4, 35, 4.5, 0.15, glass);
  for (let x = 6; x < 42; x += 4) box(x, 3.4, -94.2, 0.2, 4.5, 0.2, white);
  for (const side of [-1, 1]) { const roof = box(23, 7.4, -103 + side * 4.3, 47, 0.45, 9.5, red, scene, true); roof.rotation.x = side * 0.15; }
  sign('QUEENSTOWN LIBRARY', 23, 5.7, -94.02, 29, 1.4);
  const crownGeo = geo(new THREE.IcosahedronGeometry(1, 1));
  const trunkGeo = geo(new THREE.CylinderGeometry(0.24,0.4,1,7));
  let treeCount = 0;
  function tree(x: number, z: number, height = 7, mature = false, base = 0) {
    // Nothing is planted on a carriageway or its pavement, or on the banks beside a road out of the district.
    if (builtOver(x, z, 1) || !clearOfPassages('queenstown', x, z, 2)) return;
    treeCount++;
    const thickness = mature ? 1.6 : 1;
    const trunk=new THREE.Mesh(trunkGeo,wood);trunk.position.set(x,base+height/2,z);trunk.scale.set(thickness,height,thickness);trunk.castShadow=true;scene.add(trunk);treePart(trunk,x,base,z,height);solid(x,z,.8*thickness,.8*thickness,base+height);
    const phase=(x*0.73+z*0.37),palette=[leaf,foliageLight,foliageDeep];
    for (let j = 0; j < 4; j++) {
      const angle=phase+j*Math.PI/2,spread=1.6+(j%2)*0.7,px=x+Math.cos(angle)*spread,pz=z+Math.sin(angle)*spread,py=base+height+(j%2)*0.7;
      treePart(beam(new THREE.Vector3(x,base+height*0.63,z),new THREE.Vector3(px,py-0.5,pz),0.22,wood),x,base,z,height);
      const crown=new THREE.Mesh(crownGeo,palette[j%3]);crown.position.set(px,py,pz);crown.scale.set(2.6+(j%2)*0.5,1.8+(j%3)*0.25,2.8);crown.rotation.y=angle;crown.castShadow=true;scene.add(crown);treePart(crown,x,base,z,height,1);
    }
  }
  for (let z = -126; z <= 126; z += 21) for (const x of [-170, 168]) {
    if (x===168 && Math.abs(z-22)<10) continue; // new eastern road connector
    tree(x, z, 6 + Math.abs(z % 3));
  }
  for (const [x, z] of [[-116,-103],[-125,-64],[-115,62],[119,79],[114,-97],[2,-75],[49,-85],[-29,92]]) tree(x, z);
  // Dense roadside canopy and planted pocket spaces still leave road and deck routes clear.
  for (const x of [-122, -100, -77, -54, 58, 82, 108, 123]) tree(x, -111, 6.5);
  for (const x of [-115, -91, -65, 61, 88, 117]) tree(x, 48, 6);
  for (const x of [-124, 124]) for (const z of [-83, -44, 63, 91]) tree(x, z, 7.5);
  for (const [x,z] of QUEENSTOWN_SHADE_TREES) tree(x,z,7.5,true);
  // Loose ellipsoid clusters have an irregular silhouette rather than solid
  // green boxes. No movement collider: these beds conceal, but rounds pass.
  const shrubGeo = geo(new THREE.IcosahedronGeometry(1,1));
  for (const bed of QUEENSTOWN_SHRUB_BEDS) {
    if (builtOver(bed.x,bed.z,3.1)) continue;
    const horizontal = bed.width > bed.depth;
    for (let i = 0; i < 5; i++) {
      const offset = (i-2)*1.3;
      const bush = new THREE.Mesh(shrubGeo, i%2 ? shrub : foliageLight);
      const x=bed.x+(horizontal?offset:0),z=bed.z+(horizontal?0:offset);
      bush.position.set(x,bed.height*.48,z);
      bush.scale.set(horizontal?1.5:1.1,bed.height*.55,horizontal?1.1:1.5);
      bush.rotation.y=i*.7; bush.castShadow=bush.receiveShadow=true; scene.add(bush);
    }
  }
  // Short masonry seats beside the field paths provide actual crouch cover.
  // Broken lengths leave exits in every direction; they never fence a lawn.
  for (const [x,z,alongX] of [[-207,-9,1],[-180,-9,1],[-207,89,1],[-180,89,1],
    [168,-107,1],[204,-107,1],[168,-11,1],[204,-11,1],[166,99,1],[204,99,1],
    [-128,-98,0],[-128,-26,0],[-128,48,0],[-128,102,0],[129,-80,0],[129,-18,0],[129,48,0],[129,138,0]] as const) {
    if (builtOver(x,z,3.1)) continue;
    structure(x,.66,z,alongX ? 6 : .65,1.32,alongX ? .65 : 6,concrete);
    box(x,1.35,z,alongX ? 6.2 : .8,.08,alongX ? .8 : 6.2,cream);
  }
  function bench(x: number, z: number) {
    obstacles.push(walkableBox(box(x, 0.6, z, 3, 0.16, 0.8, wood)), walkableBox(box(x, 1, z - 0.4, 3, 0.65, 0.12, wood)));
    for (const dx of [-1, 1]) box(x + dx, 0.28, z, 0.15, 0.56, 0.65, dark);
  }
  for (const [x,z] of [[-112,-13],[-43,-13],[55,58],[110,58],[52,-87],[-160,92],[-160,-55]]) bench(x,z);
  for (const [x,z] of [[-120,42],[-100,42],[-78,42],[-57,42],[60,42],[80,42],[100,42],[120,42],[9,-88],[22,-88]]) {
    if (builtOver(x,z,3)) continue;
    box(x, 0.3, z, 8, 0.6, 1.8, concrete); box(x, 0.8, z, 7.6, 0.7, 1.5, shrub); solid(x,z,8,1.8);
  }
  // Small estate playground and sheltered community pavilion in the western pocket.
  box(-50, 0.12, 57, 24, 0.22, 18, paving);
  box(-52, 0.26, 56, 17, 0.06, 12, blue);
  for (const dx of [-2, 2]) for (const dz of [-2, 2]) { box(-52 + dx, 1.6, 56 + dz, 0.22, 3.2, 0.22, yellow); solid(-52 + dx,56 + dz,0.3,0.3); }
  box(-52, 1.8, 56, 4.4, 0.2, 4.4, coral); box(-52, 3.3, 56, 5, 0.3, 5, teal);
  const slide = box(-52, 1.1, 61, 1.4, 0.12, 5.8, yellow); slide.rotation.x = 0.3;
  solid(-52,60,1.8,5);
  for (let i = 0; i < 4; i++) box(-49.5, 0.45 + i * 0.35, 53 + i * 0.65, 1.3, 0.16, 0.6, teal);
  shelter(15, -63, 24); bench(10,-62); bench(20,-62);
  sign('COMMUNITY GARDEN',15,2.5,-60.8,17,1.1);
  // stirling-90: warm red covered links and teal rails, distinct from station blue.
  for (const side of [-1,1]) { const canopy = box(15,3.4,-63+side,25,0.16,2.2,coral); canopy.rotation.x = side*0.13; }
  for (const z of [-66,-60]) { box(15,1.05,z,22,0.1,0.12,teal); for (let x=5;x<=25;x+=2) box(x,0.6,z,0.09,1.2,0.09,teal); }
  // margaret-0 and library-270: planted verges, pale kerbs and red parallel paths.
  // These frame the spawn approach without narrowing its twelve-unit lane.
  for (const x of [-25,-5]) {
    box(x,0.08,85,2.4,0.14,48,coral);
    for (const z of [66,78,90,102]) {
      box(x+(x< -15?-3:3),0.45,z,2.1,0.8,5,shrub); solid(x+(x< -15?-3:3),z,2.1,5);
      for (const dz of [-1.5,0,1.5]) box(x+(x< -15?-3:3),0.92,z+dz,0.35,0.25,0.35,orange);
    }
    box(x,3.3,72,0.14,6.6,0.14,dark); box(x,6.6,72,0.7,0.12,0.5,white); solid(x,72,0.25,0.25);
  }
  sign('MRT  ↑   ESTATE  ←',-3,2.5,92,10,1.2);
  box(-3,1.2,92,0.18,2.4,0.18,dark); solid(-3,92,0.25,0.25);
  // Newer Dawson towers form solid buildings in the expanded district.
  // margaret-0/90 and library-270 inform white fins, gray recesses, planted podiums.
  for (const [x,z,height] of [[-210,-75,90],[208,-75,105],[208,72,84],[95,-155,100],[164,72,84]]) {
    structure(x,height/2,z,25,height,22,white);
    for (let dx=-9;dx<=9;dx+=6) {
      box(x+dx,height/2,z+11.1,3.8,height-4,0.15,glass);
      structure(x+dx+2.2,height/2,z+11.5,0.55,height,1,concrete);
    }
    for (let y=6;y<height;y+=3.2) box(x,y,z+11.8,25,0.25,1.4,white);
    for(let y=10;y<height;y+=3.2) {
      box(x,y,z-11.15,24,0.22,0.9,concrete);
      for(const side of [-1,1]) {
        box(x+side*12.65,y,z,0.22,0.25,22,white);
        for(let dz=-7;dz<=7;dz+=4.7) box(x+side*12.55,y+1.25,z+dz,0.15,1.8,2.8,glass);
      }
      for(let dx=-9;dx<=9;dx+=6) box(x+dx,y+1.25,z-11.2,3.5,1.8,0.15,glass);
      yield;
    }
    for(const side of [-1,1]) {
      structure(x+side*12.85,height/2,z,0.6,height,2,concrete);
      box(x,3.7,z+side*11.3,20,6.5,0.15,dark);
      for(let dx=-10;dx<=10;dx+=5) structure(x+dx,3.7,z+side*11.75,0.75,7.4,1.1,white);
      for(let y=1;y<6.5;y+=0.5) box(x, y,z+side*11.5,19,0.12,0.35,concrete);
    }
    structure(x,7,z,32,2,29,concrete); box(x,8.2,z,31,0.6,28,shrub);
  }
  // A sheltered western residential garden and eastern civic forecourt create
  // destinations between the old estate circuit and the new outer district road.
  box(-194,0.08,-143,44,0.15,45,paving); shelter(-194,-153,36);
  for (const side of [-1,1]) { const roof=box(-194,3.45,-153+side*1.1,38,0.16,2.5,red); roof.rotation.x=side*0.12; }
  for (const x of [-211,-177]) { tree(x,-130,8); bench(x,-141); }
  for (const x of [-212,-176]) for (const z of [-165,-117]) tree(x,z,7);
  sign('COMMONWEALTH GARDENS',-194,3.3,-150.6,28,1.4);
  // commonwealth-close-90: segmented pale garden benches around a planted pocket.
  for (let i=0;i<6;i++) {
    const a=i*Math.PI/7,x=-194+Math.cos(a)*8,z=-131+Math.sin(a)*5;
    const seat=box(x,0.55,z,3,0.25,1.2,cream);seat.rotation.y=-a;
    box(x,0.22,z,1.8,0.45,0.75,blue);solid(x,z,3,1.5);
  }
  box(184,0.07,132,69,0.15,60,paving);
  shelter(184,108,58); bench(161,127); bench(207,127);
  for (const x of [158,210]) for (const z of [109,150]) tree(x,z,7.5);
  // Mei Ling courtyard references show gateway roofs, palms and open shop colonnades.
  for (const x of [-7,7]) { box(x,3.2,-162,0.7,6.4,0.7,cream); solid(x,-162,0.8,0.8); }
  for(const x of [-6.3,6.3]) for(let y=3.5;y<6.4;y+=0.23) box(x,y,-162,0.8,0.12,3.4,wood);
  for(let x=-7;x<=7;x+=1.4) box(x,6.35,-162,0.14,0.2,7.7,wood);
  for (const side of [-1,1]) { const roof=box(0,6.7,-162+side*2,18,0.25,4.4,coral,scene,true);roof.rotation.x=side*0.14; }
  sign('QUEENSTOWN DISTRICT',0,5.7,-159.7,14,1.1);
  // tanglin-market-road-90/180: older two-storey service row contrasts with
  // modern tower podiums. Shop identities and placement remain generic.
  box(-197,3.7,45,45,7.4,13,cream,scene,true);solid(-197,45,45,13);
  for (const side of [-1,1]) {const roof=box(-197,7.7,45+side*3.5,47,0.24,7.4,red);roof.rotation.x=side*0.15;}
  shelter(-197,54,44);
  // The row's shopfronts show the housing towns' trades behind their glass.
  const rowFront = keep(teal.clone()); rowFront.userData.nightShopWindow = ['kopitiam', 'provisionShop', 'clinic', 'salon', 'tuition', 'bakery'];
  for(let x=-214;x<=-178;x+=9) {
    box(x,5.6,51.6,3.5,1.8,0.15,glass);box(x+2.5,4.5,51.9,1.2,0.8,0.7,concrete);
    box(x,1.6,51.6,4.6,3.2,0.15,rowFront);
  }
  sign('NEIGHBOURHOOD SHOPS',-197,3.9,51.85,33,1.1);
  // The market square: the old row on its north side, the hall on the east, a second row on the west, and the
  // corridor's cutting along the south. The small team fight is played here.
  const { hall, row, square } = TANGLIN_HALT_MARKET;
  box((square.minX+square.maxX)/2,0.09,(square.minZ+square.maxZ)/2,square.maxX-square.minX,0.15,square.maxZ-square.minZ,paving);bench(-210,67);bench(-184,67);
  // Market hall: a tiled roof with a raised lantern on two rows of columns, open down both long sides, a gable
  // wall with a wide door at each end. The north third is an open eating floor; the rest is stalls.
  const hallX=(hall.minX+hall.maxX)/2,hallZ=(hall.minZ+hall.maxZ)/2,hallLong=hall.maxZ-hall.minZ;
  box(hallX,0.1,hallZ,hall.maxX-hall.minX+3,0.18,hallLong+3,concrete);
  for (let z=hall.minZ+1;z<=hall.maxZ-.9;z+=6) for (const x of [hall.minX+.5,hall.maxX-.5]) { box(x,3.1,z,0.55,6.2,0.55,cream,scene,true); solid(x,z,0.65,0.65,6.2); }
  for (const side of [-1,1]) { const roof=box(hallX+side*5.6,6.75,hallZ,11.8,0.3,hallLong+2.4,red,scene,true); roof.rotation.z=-side*0.15; }
  // A pale boarded ceiling under the tiles, so the hall is not a dark cave from inside.
  for (const side of [-1,1]) { const ceiling=box(hallX+side*5.6,6.52,hallZ,11.4,0.1,hallLong,cream); ceiling.rotation.z=-side*0.15; }
  for (const side of [-1,1]) for (let z=hall.minZ+4;z<hall.maxZ-3;z+=6) box(hallX+side*2.8,8,z,0.25,1.4,0.25,cream);
  for (const side of [-1,1]) { const top=box(hallX+side*1.7,8.9,hallZ,3.8,0.22,hallLong-4,red,scene,true); top.rotation.z=-side*0.2; }
  for (const side of [-1,1]) for (const y of [7.7,8.0,8.3]) box(hallX+side*2.8,y,hallZ,0.08,0.14,hallLong-6,wood);
  for (const z of [hall.minZ+.3,hall.maxZ-.3]) {
    for (const side of [-1,1]) structure(hallX+side*6.75,3.1,z,6.5,6.2,0.4,cream);
    box(hallX,5.3,z,7,1.8,0.4,cream,scene,true);
  }
  sign('TANGLIN HALT MARKET',hallX,5.3,hall.maxZ-.06,6.6,1.1);
  sign('TANGLIN HALT MARKET',hallX,5.3,hall.minZ+.06,6.6,1.1).rotation.y=Math.PI;
  // Stalls in two rows, back to the outer aisles: a counter to crouch behind, a tall partition between every pair,
  // and a board over each. The middle aisle and both side aisles run the length of the hall.
  const stallBoard = keep(teal.clone()); stallBoard.userData.nightShopWindow = ['driedGoods', 'provisionShop', 'kopitiam', 'bakery'];
  for (const side of [-1,1]) for (let n=0;n<4;n++) {
    const z=hall.minZ+16.5+n*5.8,x=hallX+side*5.2;
    structure(x,0.53,z,2.4,1.06,4.2,n%2?teal:coral); box(x,1.1,z,2.6,0.08,4.4,white);
    if (n%2===0) structure(x+side*.2,1.3,z+2.9,2.8,2.6,0.22,cream);
    for (const dz of [-1.9,1.9]) box(x+side*1.1,2.2,z+dz,0.1,2.3,0.1,dark);
    box(x+side*1.1,3.5,z,0.12,0.7,4.2,stallBoard);
    for (const dz of [-1,0.3,1.3]) box(x,1.3,z+dz,0.7,0.34,0.7,n%2?orange:yellow);
  }
  // Round tables on the eating floor, kept to the corners so the middle is clear.
  const tableGeo=geo(new THREE.CylinderGeometry(0.75,0.75,0.08,12));
  for (const [x,z] of [[hall.minX+3,hall.minZ+3],[hall.maxX-3,hall.minZ+3],[hall.minX+3,hall.minZ+11.2],[hall.maxX-3,hall.minZ+11.2]] as const) {
    const top=new THREE.Mesh(tableGeo,white);top.position.set(x,0.8,z);top.castShadow=true;scene.add(top);box(x,0.4,z,0.14,0.8,0.14,dark);solid(x,z,1.4,1.4,0.85);
    for (const [dx,dz] of [[1.1,0],[-1.1,0],[0,1.1],[0,-1.1]]) box(x+dx,0.24,z+dz,0.4,0.48,0.4,orange);
  }
  // West row: two storeys of shops behind a five-foot way.
  const rowZ=(row.minZ+row.maxZ)/2,rowLong=row.maxZ-row.minZ;
  structure(row.minX+5,3.7,rowZ,10,7.4,rowLong,cream);
  for (const side of [-1,1]) { const roof=box(row.minX+5+side*2.7,7.75,rowZ,5.8,0.24,rowLong+1.2,red,scene,true); roof.rotation.z=-side*0.16; }
  box(row.maxX-2.2,3.45,rowZ,4.6,0.22,rowLong,cream,scene,true); box(row.maxX-2.2,0.1,rowZ,4.6,0.16,rowLong,paving);
  const westFront = keep(teal.clone()); westFront.userData.nightShopWindow = ['clinic', 'salon', 'tuition', 'provisionShop', 'kopitiam'];
  for (let z=row.minZ+0.4;z<=row.maxZ;z+=5.04) { box(row.maxX-.3,1.7,z,0.4,3.4,0.4,cream,scene,true); solid(row.maxX-.3,z,0.5,0.5,3.4); }
  for (let z=row.minZ+2.9;z<row.maxZ;z+=5.04) {
    box(row.minX+10.08,1.6,z,0.15,3.2,4.2,westFront); box(row.minX+10.08,5.5,z,0.15,1.8,3.2,glass);
    for (const dz of [-1.1,0,1.1]) box(row.minX+10.2,5.5,z+dz,0.12,1.9,0.12,white);
  }
  // The old halt: a roofed platform on the cutting's east bank, where the trains once stopped.
  box(-124.5,0.1,134,4,0.18,16,paving);
  for (const z of [127.5,134,140.5]) for (const x of [-126,-123]) { box(x,1.5,z,0.2,3,0.2,dark); solid(x,z,0.3,0.3,3); }
  for (const side of [-1,1]) { const roof=box(-124.5+side*1.25,3.25,134,2.9,0.16,16.6,red,scene,true); roof.rotation.z=-side*0.2; }
  sign('TANGLIN HALT',-124.5,2.5,142.4,3.4,0.8); bench(-123.7,131); bench(-123.7,137);
  // Southern garden loop, community exercise posts and shaded outdoor seating.
  box(-93,0.08,149,60,0.15,37,paving); shelter(-96,137,48);
  for (const x of [-115,-95,-75]) { bench(x,145); tree(x,164,7); }
  for (const x of [-112,-100,-88,-76]) {
    box(x,1.3,155,0.16,2.6,0.16,blue); box(x+1.5,1.3,155,0.16,2.6,0.16,blue);
    box(x+0.75,2.6,155,1.7,0.12,0.12,yellow); solid(x+0.75,155,1.9,0.4);
  }
  // ---- The courts plan (docs/QUEENSTOWN-LANDSCAPE.md): the blocks, halls and grounds it added. ----
  const B = QUEENSTOWN_COURT_BUILDINGS;
  const mid = (r: readonly number[]) => [(r[0]+r[2])/2, (r[1]+r[3])/2, r[2]-r[0], r[3]-r[1]] as const;
  // A walk-up block of flats: a solid body, a band of windows to every floor on its two long faces, a parapet.
  function flats(r: readonly number[], height: number, paint: THREE.Material) {
    const [x,z,w,d] = mid(r), alongX = w >= d;
    structure(x,height/2,z,w,height,d,paint); box(x,height+.2,z,w+.5,.4,d+.5,white,scene,true);
    for (let y = 2.1; y < height - 1; y += 2.9) for (const side of [-1,1]) {
      if (alongX) { box(x,y,z+side*(d/2+.06),w-2.4,1.3,.12,apartmentGlass); box(x,y-1,z+side*(d/2+.2),w,.16,.4,white); }
      else { box(x+side*(w/2+.06),y,z,.12,1.3,d-2.4,apartmentGlass); box(x+side*(w/2+.2),y-1,z,.4,.16,d,white); }
    }
  }
  flats(B.crescentNorth, 23, teal); flats(B.crescentWest, 20, coral);
  flats(B.stirlingUpper, 12, teal); flats(B.stirlingLower, 12, coral);
  flats(B.shortWest, 12, teal); flats(B.shortEast, 12, coral);
  // Crescent market: a low open shed in the bend of the road.
  { const [x,z,w,d] = mid(B.crescentMarket);
    box(x,.1,z,w+2,.18,d+2,paving); structure(x-w/2+.4,1.6,z,.5,3.2,d,cream);
    for (const dz of [-d/2+1,-d/6,d/6,d/2-1]) { box(x+w/2-.5,1.6,z+dz,.3,3.2,.3,dark); solid(x+w/2-.5,z+dz,.4,.4,3.2); }
    const roof = box(x,3.6,z,w+1.6,.24,d+1.6,red,scene,true); roof.rotation.z = -.1;
    for (const dz of [-8,-2.7,2.7,8]) structure(x-2.2,.53,z+dz,3,1.06,3.4,teal);
    sign('CRESCENT MARKET',x+w/2+.9,4.2,z,9,.9).rotation.y = Math.PI/2; }
  yield;
  // The church: a walled yard, a hall, and one folded roof rising to the road like a tent.
  { const [x,z] = mid(B.church);
    box(-198,.1,-27,36,.16,38,paving);
    structure(x,2.3,z,24,4.6,24,cream);
    // Six pleats across the hall, their ridges running out over the road side, so the zigzag shows from the street.
    for (let i = 0; i < 6; i++) for (const side of [-1,1]) {
      const fold = box(x+1.5,5.5+i*.12,z-10+i*4+side*.95,29,.22,2.7,white,scene,true); fold.rotation.x = -side*.78;
    }
    box(x+12.1,1.7,z,.2,3.4,3,dark); for (const dz of [-8,-5,5,8]) box(x+12.1,2.5,z+dz,.2,3,.6,glass);
    box(x+15,8.5,z-9,.4,17,.4,white,scene,true); box(x+15,14.5,z-9,.4,.4,4,white,scene,true); solid(x+15,z-9,.5,.5,17);
    // The yard wall is low and broken: a gate on the road side, a gap at each back corner.
    for (const [wx,wz,ww,wd] of [[-198,-45.6,24,.5],[-198,-8.4,24,.5],[-215.6,-27,.5,26],[-180.4,-38,.5,12],[-180.4,-16,.5,12]] as const) structure(wx,.7,wz,ww,1.4,wd,cream);
    sign('CHURCH OF THE FOLDED ROOF',-180.1,2.3,-38,10,.8).rotation.y = Math.PI/2; }
  // Hawker centre: a butterfly roof on columns, a wall of stalls along the back, fixed tables in rows either side of a
  // middle aisle. The aisle is the town centre arena's Hardpoint ring (district-team-arenas.ts), so keep it clear.
  { const [x,z,w,d] = mid(B.hawker);
    box(x,.1,z,w+2,.18,d+2,concrete); structure(x,2,z-d/2+.5,w,4,1,cream);
    for (const side of [-1,1]) { const roof = box(x,5.1+.6,z+side*(d/4),w+2,.28,d/2+1.2,stationBlue,scene,true); roof.rotation.x = side*.16; }
    for (const dx of [-w/2+1,-w/6,w/6,w/2-1]) for (const dz of [-d/2+6,d/2-1]) { box(x+dx,2.6,z+dz,.5,5.2,.5,cream,scene,true); solid(x+dx,z+dz,.6,.6,5.2); }
    for (let n = 0; n < 5; n++) { structure(x-w/2+3.2+n*5.1,.55,z-d/2+3,4.2,1.1,2,n%2?teal:coral); box(x-w/2+3.2+n*5.1,3,z-d/2+1.1,4.2,.8,.12,n%2?orange:yellow); }
    for (const dx of [-9,9]) for (const dz of [-4.5,1,6.5]) { structure(x+dx,.4,z+dz,3.2,.8,1.1,white); for (const side of [-1,1]) box(x+dx,.24,z+dz+side*1.1,3.2,.48,.5,orange); }
    sign('QUEENSTOWN HAWKER CENTRE',x,4.3,z+d/2+.3,16,1); }
  // Town square: paving between the hawker centre, the ball court and the market row.
  box(50,.09,-37,32,.15,30,paving); bench(42,-30); bench(58,-30);
  // Raised planters round its middle, as the station's are: waist-high, so the open square has something to crouch
  // behind. They keep clear of the town centre arena's Hardpoint ring in the middle (district-team-arenas.ts).
  for (const [x,z,alongX] of [[48,-48,1],[48,-27.5,1],[37.5,-38,0],[58.5,-38,0]] as const) {
    const w = alongX ? 8 : 1.8, d = alongX ? 1.8 : 8;
    box(x,0.3,z,w,0.6,d,concrete); box(x,0.8,z,w-.4,0.7,d-.3,shrub); solid(x,z,w,d,1.15);
  }
  // The old cinema: a tall blank hall with a stepped front, a canopy on columns along the road and a fin sign.
  { const [x,z,w,d] = mid(B.cinema);
    structure(x,7,z,w,14,d,cream); structure(x,15,z+4,w-4,2,d-14,cream); box(x,16.1,z+4,w-3.4,.3,d-13.4,red,scene,true);
    box(x+w/2+2.2,4,z,4.4,.3,d-6,coral,scene,true);
    for (let dz = -d/2+5; dz <= d/2-5; dz += 6) { box(x+w/2+4,2,z+dz,.4,4,.4,dark); solid(x+w/2+4,z+dz,.5,.5,4); }
    for (const dz of [-12,-4,4,12]) box(x+w/2+.08,2.1,z+dz,.12,2.6,3.4,dz%8?orange:teal);
    structure(x+w/2+.6,11,z-d/2+3,1.2,12,1,red); sign('CINEMA',x+w/2+1.25,9,z-d/2+3,.9,8).rotation.y = Math.PI/2;
    box(x-w/2-.08,6,z,.12,5,d-8,glass); }
  // Stadium: a running track round the pitch, a grandstand of climbable tiers under a roof, four light masts.
  { const [x,z,w] = mid(B.grandstand);
    const track = Array.from({ length: 41 }, (_, i) => { const a = i/40*Math.PI*2; return [177+Math.cos(a)*27, -136+Math.sin(a)*21] as const; });
    ribbon(track,0,5,.06,red,undefined,2); ribbon(track,0,.14,.14,white,undefined,2);
    for (let tier = 0; tier < 6; tier++) structure(x,.3+tier*.3,z-tier*1.8+3.6,w,.6+tier*.6,1.8,tier%2?concrete:cream);
    structure(x,3,z-7.6,w,6,1,cream);
    for (let dx = -w/2+1; dx <= w/2; dx += (w-2)/6) { box(x+dx,3.4,z+5.6,.3,6.8,.3,dark); solid(x+dx,z+5.6,.4,.4,6.8); }
    const roof = box(x,7,z-.6,w+2,.3,15,stationBlue,scene,true); roof.rotation.x = -.09;
    sign('QUEENSTOWN STADIUM',x,5,z-8.14,22,1.4).rotation.y = Math.PI;
    for (const [mx,mz] of [[146,-160],[208,-160],[146,-112],[208,-112]]) { box(mx,8,mz,.35,16,.35,dark); box(mx,16,mz,3,1.4,.4,white); solid(mx,mz,.5,.5,16); } }
  // Swimming pool: a walled deck with the water in it, and a low changing block along the south side.
  { const [x,z,w,d] = mid(B.pool), wall = 2.2;
    box(x,.1,z,w,.18,d,paving); box(x,.3,z,w-12,.06,d-12,blue);
    for (let lane = -2; lane <= 2; lane++) box(x+lane*3.4,.42,z,.14,.02,d-12,white);
    for (const [wx,wz,ww,wd] of [[x,z-d/2,w,.5],[x+w/2,z,.5,d],[x-w/2,z-8,.5,d-16],[x-10,z+d/2,w-20,.5]] as const) structure(wx,wall/2,wz,ww,wall,wd,white);
    const [rx,rz,rw,rd] = mid(B.poolRooms); structure(rx,2,rz,rw,4,rd,cream); box(rx,4.2,rz,rw+1,.3,rd+1,stationBlue,scene,true);
    sign('SWIMMING COMPLEX',rx,2.8,rz+rd/2+.06,14,.9); }
  // The car park's ground floor (its decks and stairs are QUEENSTOWN_CAR_PARK).
  box(80,.08,114,52,.14,26,paving);
  // The sky bridge between the two Dawson towers.
  box(186,48,72,20,3.2,5,white,scene,true); box(186,48,72,19,1.6,5.2,glass);
  // Linear park: one walk that winds between the east towers under big trees (species kit), with seats in its bends.
  const parkWalk = [[224,-110],[228,-96],[206,-58],[222,-36],[198,-8],[218,8]] as const, parkWalkSouth = [[206,38],[196,48],[188,58],[184,100]] as const;
  for (const line of [parkWalk, parkWalkSouth]) ribbon(line.flatMap((p, i) => i ? [[(line[i-1][0]+p[0])/2,(line[i-1][1]+p[1])/2] as const, p] : [p]),0,3.4,.05,paving,undefined,3);
  yield;
  for (const [x,z,species,height] of [[236,-92,'rain-tree',13],[214,-48,'rain-tree',11],[232,-40,'rain-tree',14],[188,-22,'rain-tree',13],[226,-14,'rain-tree',11],[190,2,'rain-tree',10],[232,4,'rain-tree',13],
    [192,40,'rain-tree',13],[224,44,'rain-tree',11],[182,70,'rain-tree',10],[176,-44,'rain-tree',12],[240,-66,'rain-tree',10]] as const) {
    if (builtOver(x,z,1)) continue;
    kit.plant(species,x,z,height); solid(x,z,.9,.9,height*.5);
    yield;
  }
  for (const [x,z] of [[212,-50],[204,-10],[214,12],[192,52]]) bench(x,z);
  // Big trees for the estate green and the stadium's edge, from the same kit.
  for (const [x,z,species,height] of [[-232,128,'rain-tree',14],[-196,150,'rain-tree',11],[-170,176,'rain-tree',13],[-226,180,'rain-tree',11],[-186,124,'rain-tree',12],[140,-150,'rain-tree',10],[214,-170,'rain-tree',12]] as const) {
    if (builtOver(x,z,1)) continue;
    kit.plant(species,x,z,height); solid(x,z,.9,.9,height*.5);
  }
  // Boundary planting and lamps preserve the full 14-unit outer road clearance.
  for (let x=-215;x<=215;x+=24) for (const z of [-202,202]) tree(x,z,7);
  for (let z=-166;z<=166;z+=24) for (const x of [-252,252]) tree(x,z,7.5);
  // Bus waiting areas and street furniture: playable open shelters rather than solid boxes.
  for (const x of [-88, 85]) {
    box(x, 0.12, 4, 19, 0.24, 5, paving);
    box(x, 3.2, 3, 18, 0.3, 4, walkwayBlue, scene, true);
    for (const dx of [-7,7]) { box(x+dx,1.55,2,0.22,3.1,0.22,concrete); solid(x+dx,2,0.3,0.3); }
    bench(x,2); box(x+10,1.8,4,0.12,3.6,0.12,dark); box(x+10,3,4,1.2,0.9,0.12,orange);
    sign('BUS',x+10,3,4.08,1.1,0.65);
  }
  for (let x = -114; x < 130; x += 40) {
    box(x, 4, 6, 0.16, 8, 0.16, dark); box(x, 8, 5, 0.2, 0.2, 2, dark); solid(x, 6, 0.3, 0.3);
  }
  // Reviewed station images: planted curb strips, yellow/black bollards and metal guards.
  for (const x of [-31, 31]) {
    box(x, 0.3, 39, 11, 0.6, 2.6, concrete); box(x, 0.8, 39, 10.5, 0.7, 2.3, leaf); solid(x, 39, 11, 2.6);
    for (const dx of [-6.5, 6.5]) { box(x + dx, 0.5, 43, 0.22, 1, 0.22, dark); box(x + dx, 0.75, 43, 0.25, 0.15, 0.25, orange); solid(x + dx, 43, 0.3, 0.3); }
  }
  // estate-south.png: paved parking apron and double yellow edge lines.
  box(-75, 0.08, 99, 70, 0.12, 15, mat('#a99789'));
  for (let x = -105; x <= -46; x += 6) box(x, 0.16, 97, 0.12, 0.02, 9, white);
  for (const z of [106, 106.4]) box(-75, 0.16, z, 70, 0.02, 0.13, orange);
  // Parked vehicles stay wholly within marked bays, outside the estate loop.
  for (const [x,paint] of [[-99,teal],[-81,white],[-57,blue]] as const) {
    box(x,0.65,97,2.2,0.9,4.6,paint,scene,true); box(x,1.28,97,1.9,0.75,2.5,glass); box(x,1.68,97,2,0.12,2.6,paint);
    for (const dx of [-1.1,1.1]) for (const dz of [-1.4,1.4]) box(x+dx,0.38,97+dz,0.25,0.6,0.65,dark);
    solid(x,97,2.4,4.6);
  }
  // Cars parked on Strathmore car park's ground floor, nose in, in two staggered rows: they break the long view under
  // the decks, and keep clear of the Strathmore arena's ring in the middle of the floor (district-team-arenas.ts).
  for (const [x,z,paint] of [[64,104,white],[70,104,teal],[90,104,blue],[96,104,white],[60,124,blue],[74,124,white],[86,124,teal],[100,124,blue]] as const) {
    box(x,0.65,z,2.2,0.9,4.6,paint,scene,true); box(x,1.28,z,1.9,0.75,2.5,glass); box(x,1.68,z,2,0.12,2.6,paint);
    for (const dx of [-1.1,1.1]) for (const dz of [-1.4,1.4]) box(x+dx,0.38,z+dz,0.25,0.6,0.65,dark);
    solid(x,z,2.4,4.6,1.74);
  }
  for (const [x,z] of [[-115,90],[114,55],[-40,-16],[52,-90]]) { box(x,0.6,z,0.7,1.2,0.7,teal); box(x,1.22,z,0.8,0.1,0.8,dark); solid(x,z,0.8,0.8); }
  sign('TANGLIN HALT ROAD', -53, 3.2, 101, 34, 2);
  // The verges' rain trees, one in two of the places the street ground offers, and the crossings' bollards: each stops
  // a bullet and a body, and stands clear of the viaduct, the cutting, the decks, the spawn, the stamps, the arenas'
  // starts and patrols, and whatever stands there already.
  const laidFrom = scene.children.length, laid = yield* streets.finishSteps(), unclaimed = streetKeepClear('queenstown', [QUEENSTOWN_SPAWN, ...QUEENSTOWN_STAMPS, ...arenaPoints('queenstown')]);
  for (const child of scene.children.slice(laidFrom)) streetGround.add(child);
  for (const child of streetGround) child.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    // Old Queenstown has no granite: the pavers' piece is empty, and is not drawn.
    if (!node.geometry.getAttribute('position')?.count) { scene.remove(node); streetGround.delete(node); return; }
    // Ground laid on the hillside: the flight pass reads it from the ground's height, not from its district-wide box.
    node.userData.groundSurface = true;
  });
  const fits = (x: number, z: number, r: number) => Math.abs(x) < 255 && Math.abs(z) < 207 && clearOfPassages('queenstown', x, z, r) && !onQueenstownDeck(x, z) && queenstownCorridorAt(x, z).distance > 11
    && !obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  laid.trees.forEach((t, i) => {
    // Nothing tall grows under the viaduct's deck, and a crown keeps clear of the buildings' walls.
    const walls = [TANGLIN_HALT_MARKET.hall, TANGLIN_HALT_MARKET.row].some(r => t.x > r.minX - 4 && t.x < r.maxX + 4 && t.z > r.minZ - 4 && t.z < r.maxZ + 4)
      || Object.values(QUEENSTOWN_COURT_BUILDINGS).some(([x0, z0, x1, z1]) => t.x > x0 - 4 && t.x < x1 + 4 && t.z > z0 - 4 && t.z < z1 + 4);
    if (i % 2 || walls || (Math.abs(t.z - 22) < 9 && Math.abs(t.x) < 190) || !fits(t.x, t.z, 2.5) || !unclaimed(t.x, t.z, 4)) return;
    const height = 9 + t.species * 1.5; kit.plant('rain-tree', t.x, t.z, height); solid(t.x, t.z, .9, .9, height * .5); treeCount++;
  });
  yield;
  for (const b of laid.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5)) { box(b.x, .45, b.z, .2, .9, .2, dark); solid(b.x, b.z, .25, .25, .9); }
  const car = kit.car(coral, glass, cream, dark, white);
  const stamps = kit.stampRings(QUEENSTOWN_STAMPS, orange);
  for (const stamp of stamps) stamp.userData.coverMetricIgnore = true;
  scene.userData.referenceFeatures = ['station-east', 'estate-north', 'estate-south', 'stirling-90', 'stirling-270-retry', 'margaret-0', 'margaret-90', 'library-270'];
  scene.userData.detailFeatures = ['open-deck-lobbies', 'station-platform-edges', 'bus-shelters', 'playground', 'community-pavilion', 'court-fence', 'parked-cars', 'layered-roadside-planting'];
  scene.userData.qualityFeatures=['rounded-viaduct-piers','projecting-station-louvers','framed-lattice-galleries','barrel-roof-seams','round-kopi-tables','four-sided-tower-facades','branched-canopies','gateway-louver-panels'];
  scene.userData.materialRoughness={glass:glass.roughness,plaster:cream.roughness,paintedMetal:stationBlue.roughness};
  scene.userData.landscape = { trees: treeCount, addedTrees: QUEENSTOWN_SHADE_TREES.length, shrubBeds: QUEENSTOWN_SHRUB_BEDS.length, pavementLinks: QUEENSTOWN_PATHS.length+QUEENSTOWN_HILLSIDE_PATHS.length, earthBanks: 0, terraces: QUEENSTOWN_TERRACES.length, terrain: 'connected-hillside' };
  scene.userData.terrainProvenance={type:'authored-relative-levels',sources:['docs/SINGAPORE-ELEVATION-RESEARCH.md'],surveyed:false};
  // Rebase scenery and its collisions before instancing. Whole buildings sit on
  // level pads; draped paving and the terrain already use absolute elevations.
  const rebase = () => {
  for(const child of scene.children) {
    if(child===terrain.mesh || child===terrain.pieces || child===car || child===train || child instanceof THREE.Light || child.userData.grounded || streetGround.has(child)) continue;
    // The signs share one group at the origin: each panel takes the ground under itself.
    if(child===signs) { for(const panel of signs.children) panel.position.y+=queenstownTerrainHeight(panel.position.x,panel.position.z); continue; }
    const elevation = queenstownTerrainHeight(child.userData.treePart?.root.x ?? child.position.x,child.userData.treePart?.root.z ?? child.position.z);
    child.position.y+=elevation;
    if (child.userData.treePart) child.userData.treePart.root.y+=elevation;
  }
  for(const obstacle of obstacles) {
    if(absoluteObstacles.has(obstacle))continue;
    const base=queenstownTerrainHeight((obstacle.minX+obstacle.maxX)/2,(obstacle.minZ+obstacle.maxZ)/2);
    obstacle.minY=base; if(obstacle.maxY!==undefined)obstacle.maxY+=base;
  }
  for(const obstacle of scene.userData.traversalObstacles??[]) {
    const base=queenstownTerrainHeight((obstacle.minX+obstacle.maxX)/2,(obstacle.minZ+obstacle.maxZ)/2);
    obstacle.minY+=base;obstacle.maxY+=base;
  }
  for (const child of scene.children) {
    if (!(child instanceof THREE.Mesh) || child instanceof THREE.InstancedMesh || child.userData.grounded || child===terrain.mesh || child===terrain.pieces || streetGround.has(child) || Array.isArray(child.material) || stamps.includes(child)) continue;
    // Keep gameplay meaning on the mesh: thermal vision swaps its material.
    if (child.material.userData.visualCover) child.userData.visualCover = true;
  }
  };
  yield;
  // Batch static details while leaving car, train and collectible animation independent. Draped paving and the
  // terrain are each their own geometry, so the batching leaves them alone; the paving is merged by layer after it.
  const world = yield* kit.finishSteps({ car, stamps, beforeBatch: rebase,
    animate(time: number) { stamps.forEach((stamp, i) => { stamp.position.y = queenstownTerrainHeight(stamp.position.x,stamp.position.z) + 2.2 + Math.sin(time * 2 + i) * 0.2; }); },
  });
  yield;
  const draped=new Map<THREE.Material,THREE.Mesh[]>();
  for(const child of [...scene.children]) if(child instanceof THREE.Mesh && child.userData.grounded && !Array.isArray(child.material)) {
    const list=draped.get(child.material)??[];list.push(child);draped.set(child.material,list);
  }
  // Ground cover presses every one of these onto the terrain, a few millimetres up, so the authored lifts no longer
  // keep road, pavement and paint apart: from a roof or the air they flickered through the grass and each other.
  // Each keeps its place in the stack with a depth offset instead: paths and plazas at the bottom, so a road crosses
  // them cleanly, then lowest lift first, and line paint last.
  const layers=[...draped].map(([material,meshes])=>{
    const vertices:number[]=[];let lift=0;
    for(const mesh of meshes) {
      mesh.updateMatrix();const g=mesh.geometry,index=g.index,position=g.getAttribute('position');
      for(let i=0;i<(index?.count??position.count);i++) {
        const p=new THREE.Vector3().fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrix);vertices.push(p.x,p.y,p.z);
        lift+=p.y-queenstownTerrainHeight(p.x,p.z);
      }
      scene.remove(mesh);
    }
    return {material,vertices,lift:material===white?Infinity:material===paving?-Infinity:lift/(vertices.length/3)};
  }).sort((a,b)=>a.lift-b.lift);
  yield;
  // The paving stops behind the street ground's footways: what lay on a carriageway, a kerb below it now, is cut away. A triangle
  // clear of every kerb keeps its corners; one that is cut takes the hillside's height, which the ground cover then
  // lays it on, as it does all of this paving.
  // Behind the footways, rather: a path or apron laid over a footway would flicker through it.
  const field=behindFootways(QUEENSTOWN_KERBED);
  const offRoad=(vertices:number[])=>{
    const kept:number[]=[],cut:number[]=[];
    for(let t=0;t<vertices.length;t+=9) {
      const xs=[vertices[t],vertices[t+3],vertices[t+6]],zs=[vertices[t+2],vertices[t+5],vertices[t+8]];
      if(!field.near(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs))&&!field.inside(xs[0],zs[0])) for(let k=0;k<9;k++) kept.push(vertices[t+k]);
      else cut.push(xs[0],zs[0],xs[1],zs[1],xs[2],zs[2]);
    }
    // Fine where a crossing's dropped kerb slopes under it, so it lies on the ramp.
    const fine=(minX:number,minZ:number,maxX:number,maxZ:number)=>QUEENSTOWN_KERBED.crossings.some(c=>{const r=c.half+CROSSING.reach+CROSSING.flare+CROSSING.half;return maxX>c.x-r&&minX<c.x+r&&maxZ>c.z-r&&minZ<c.z+r;});
    const pieces=cutBands(cut,field,[0],{maxEdge:2,fine,fineEdge:.5}).bands[1].triangles;
    for(let p=0;p<pieces.length;p+=2) kept.push(pieces[p],queenstownTerrainHeight(pieces[p],pieces[p+1])+.012,pieces[p+1]);
    return kept;
  };
  for(const [order,{material,vertices:all}] of layers.entries()) {
    yield;
    const vertices=offRoad(all);if(!vertices.length)continue;
    const geometry=geo(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
    const surface=keep(material.clone());surface.polygonOffset=true;surface.polygonOffsetFactor=-1;surface.polygonOffsetUnits=-8*(order+1);
    const mesh=new THREE.Mesh(geometry,surface);mesh.name='Queenstown graded paving';mesh.userData.groundSurface=true;mesh.userData.pavingLayer=order;mesh.receiveShadow=true;scene.add(mesh);
    raycastDisposers.push(accelerateMeshRaycast(mesh));
  }
  yield;
  // Levolution (docs/LEVOLUTION.md): a rain tree in the market square comes down east across it, between the shop row and the cutting.
  stageTree(kit, 'green-tree', -212, 78, Math.PI / 2, 13);
  // And one at the south-west corner of the ball court comes down east across the court's south end (the town centre
  // arenas). Stage parts are built on y = 0; this one stands on the court's pad, so it is lifted onto it.
  stageTree(kit, 'court-tree', 64.5, -40, Math.PI / 2, 13);
  liftStagePart(scene, 'court-tree', queenstownTerrainHeight(64.5, -40));
  // At Strathmore one stands at the east end of the lane between the car park and the Dawson block and comes down
  // west along it (the Strathmore arena). The ground there is level at 0.
  stageTree(kit, 'lane-tree', 104, 135, -Math.PI / 2, 13);
  const kitDispose = world.dispose;
  world.dispose = () => { laid.dispose(); raycastDisposers.forEach(dispose=>dispose()); kitDispose(); terrain.dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); };
  withVerticalPlaces(world, QUEENSTOWN_HOUSING_PLACES);
  yield;
  withVerticalPlaces(world, [QUEENSTOWN_CAR_PARK]);
  withVerticalPlaces(world, QUEENSTOWN_LANDSCAPE_PLACES);
  // Terrain proximity uses the shared walk planes, never a hill's enclosing box.
  const landscapeRoot = scene.children.at(-1)!;
  landscapeRoot.name = 'Queenstown walkable landscape';
  landscapeRoot.traverse(node => { if (node instanceof THREE.Mesh) node.userData.terrain = true; });
  const furniture = addQueenstownVoidDeckFurniture(scene);
  yield;
  obstacles.push(...furniture.obstacles);
  const dispose = world.dispose;
  world.dispose = () => { furniture.dispose(); dispose(); };
  return world;
}
