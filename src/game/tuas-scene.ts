import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { TUAS_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { withVerticalPlaces } from './vertical-places';
import { stageFall, stageImpact, stageTip } from './stage-parts';
import { gridStreets } from './kerbed-streets';
import { gridKeepClear } from './grid-street-clearance';

/** Industrial blocks are large, so the grid is coarse: two roads each way. */
const EW_ROADS = [-110, 30], NS_ROADS = [-130, 40];
const EDGE_X = 235, EDGE_Z = 185;
/**
 * The roads at street level (docs/STREET-LEVEL.md), finished as an industrial estate's are: grey kerbs and plain
 * concrete footways nearly everywhere. The avenues round the estate have four lanes and a grass verge with tall
 * trees, as Tuas Avenue 12 has; the coast road runs along the quay wall with a narrow footway and no verge; the plant
 * road has a grass verge; the two roads the lorries use past the yard and the truck park have their kerbs painted
 * black and white. Two zebras: at the station, and over the plant road where the tank farm's footway meets the
 * process plant, the one dropped kerb off the block the day starts on.
 */
export const TUAS_KERBED = gridStreets({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z }, {
  default: { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'ring-z-': { kerb: 'plain', verge: 'grass', footway: 'concrete', lanes: 4 },
  'ring-z+': { kerb: 'plain', verge: 'grass', footway: 'concrete', lanes: 4 },
  'ring-x+': { kerb: 'plain', verge: 'grass', footway: 'concrete', lanes: 4 },
  'ring-x-': { kerb: 'plain', verge: 'none', footway: 'concrete', footwayWidth: 1.2 },
  ew30: { kerb: 'plain', verge: 'grass', footway: 'concrete' },
  'ew-110': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  ns40: { kerb: 'painted', verge: 'none', footway: 'concrete' },
}, [['ring-x+', 235, 49], ['ew30', -60, 30]]);

// On the verge between the tank farm and the plant road, looking west.
export const TUAS_SPAWN = { x: -70, z: 18, yaw: Math.PI / 2 };
export const TUAS_BOUNDS = { minX: -280, maxX: 260, minZ: -215, maxZ: 215, groundHeight: TUAS_KERBED.height };
export { TUAS_STAMPS } from '../data/region-stamps.ts';
/** The strait sits outside the perimeter loop, so no street runs into it. */
const SEA = { minX: -280, maxX: -248 };
/** The dock is a hole in the ground: a collider, with the vessel inside it. */
const DOCK = { x: -182, z: -40, width: 56, depth: 96 };
export const TUAS_MAP_ROADS = [
  ...EW_ROADS.map(z => ({ points: [{ x: -EDGE_X, z }, { x: EDGE_X, z }] })),
  ...NS_ROADS.map(x => ({ points: [{ x, z: -EDGE_Z }, { x, z: EDGE_Z }] })),
  { points: [{ x: -EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: -EDGE_Z }] },
];

/**
 * An authored, compressed interpretation of the Tuas industrial west: a tank
 * farm behind its bunds, a process plant of columns and pipe racks under a
 * flare, a dry dock with a hull in it, automated container stacks, and the
 * coast road along the strait. Compressed for play; see docs/WEST-DISTRICT-REVIEW.md for researched
 * corrections. Lower station elevation and industrial streetscape Street View are reviewed.
 */
export function buildTuasScene() {
  const kit = createSceneKit({ look: 'industrial',
    background: '#c6ced3', fogNear: 300, fogFar: 940,
    sun: { x: 160, y: 205, z: -90 }, shadow: { extent: 270, far: 700 },
    hemisphere: { sky: '#eef4f7', ground: '#7a776c', intensity: 1.75 },
  });
  const { scene, box, cylinder, beam, blob, solid, sign, tree, walker, stampRings, mat, geo } = kit;

  const asphalt = mat('#4f5558'), white = mat('#e6e4d6'), paving = mat('#b0aca0'), kerb = mat('#c4bfb2');
  const sea = kit.water('#3d7b90'), gravel = mat('#9a958a');
  gravel.userData.soil = true;
  const concrete = mat('#a8a79e'), pale = mat('#dcd6c8'), stone = mat('#b0afa6'), dark = mat('#333e44');
  // Bare metal is all reflection: its colour is what it reflects head-on, and it takes more of the sky than the
  // fill light alone carries, or it reads as dark paint.
  const metal = (color: string, roughness: number) => { const m = mat(color, roughness, 1); m.envMapIntensity = 1.7; return m; };
  const steel = roundMetalBars(metal('#bcc3c7', 0.3)), galv = metal('#d3d8da', 0.26), tank = metal('#d9dbd8', 0.42);
  const rust = mat('#a05a38'), safety = mat('#d8a02a'), hazard = mat('#c4472e'), pipe = metal('#aab1b4', 0.34);
  const glass = mat('#6d90a0', 0.24, 0.3), hull = mat('#2b4652'), boot = mat('#8c3a2c'), deck = mat('#cfc9b8');
  const orange = mat('#f0a044'), skin = mat('#b18c71'), wood = mat('#7b6148'), leaf = mat('#4a7040');
  // Container paint: a semi-gloss coat, so a stack catches the sky along its ribs.
  const boxes = ['#a8563a', '#2f6b78', '#4f7a45', '#93938a', '#b08a3a', '#7a5c86'].map(color => mat(color, .58));

  // The streets a kerb below the estate's gravel, which stops at their kerbs.
  const streets = kit.streetGrid({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z, asphalt, line: white, kerb,
    kerbed: { streets: TUAS_KERBED, key: 'tuas', land: [[-300, -250], [300, -250], [300, 250], [-300, 250]], turf: mat('#829767'), water: x => x < SEA.maxX + 6 } });
  streets.lay('base', gravel, -300, -250, 300, 250);

  // The strait, beyond the coast road, with a quay edge on the landward side.
  box((SEA.minX + SEA.maxX) / 2, -0.06, 0, SEA.maxX - SEA.minX, 0.4, 460, sea);
  solid((SEA.minX + SEA.maxX) / 2, 0, SEA.maxX - SEA.minX, 460);
  // The wall stands behind the coast road's footway, clear of its kerb.
  box(SEA.maxX + 1.75, 0.7, 0, 3.5, 1.4, 460, concrete);
  for (let z = -210; z <= 210; z += 14) { cylinder(SEA.maxX + 2.8, 1.3, z, 0.55, 1.6, dark); solid(SEA.maxX + 2.8, z, 1.3, 1.3); }

  /** Storage tank: a shell in plate courses, a domed top and a spiral stair. */
  function storageTank(x: number, z: number, radius: number, height: number) {
    cylinder(x, height / 2, z, radius, height, tank); solid(x, z, radius * 2, radius * 2);
    for (let course = 1; course * 4 < height; course++) cylinder(x, course * 4, z, radius + 0.12, 0.3, steel);
    cylinder(x, height + 0.4, z, radius + 0.5, 0.8, galv);
    // The dome is the top of a sphere: lowered by the height of its own rim, so the rim sits on the tank's.
    const DOME = Math.PI / 2.6;
    const cap = new THREE.Mesh(geo(new THREE.SphereGeometry(radius, 14, 6, 0, Math.PI * 2, 0, DOME)), tank);
    cap.position.set(x, height + 0.8 - radius * Math.cos(DOME), z); cap.castShadow = true; scene.add(cap);
    // Spiral stair wrapping the shell, with a landing at the top.
    for (let n = 0; n < 26; n++) {
      const angle = n * 0.34, y = n * height / 26;
      const tread = box(x + Math.cos(angle) * (radius + 1.1), y, z + Math.sin(angle) * (radius + 1.1), 2.2, 0.18, 1.1, galv);
      tread.rotation.y = -angle;
      if (n % 3 === 0) cylinder(x + Math.cos(angle) * (radius + 2), y / 2, z + Math.sin(angle) * (radius + 2), 0.1, y, galv);
    }
    for (let n = 0; n < 10; n++) {
      const angle = n * 0.3 + 0.2;
      box(x + Math.cos(angle) * (radius - 1), height + 1.4, z + Math.sin(angle) * (radius - 1), 2.4, 0.12, 0.8, galv);
    }
    for (const dy of [0.6, height * 0.5]) box(x + radius + 0.4, dy + 1.2, z, 0.5, 1.2, 1.2, safety);
  }

  /** Bund: a low wall around a tank group. Drawn only — the tanks collide. */
  function bund(x: number, z: number, width: number, depth: number) {
    for (const side of [-1, 1]) {
      box(x, 1.1, z + side * depth / 2, width, 2.2, 1.4, concrete);
      box(x + side * width / 2, 1.1, z, 1.4, 2.2, depth, concrete);
    }
    for (const side of [-1, 1]) box(x, 2.3, z + side * depth / 2, width, 0.3, 2, stone);
  }

  /** Distillation column: a slim vessel ringed with platforms and a cage ladder. */
  function column(x: number, z: number, radius: number, height: number) {
    cylinder(x, height / 2, z, radius, height, pale); solid(x, z, radius * 2.4, radius * 2.4);
    const top = new THREE.Mesh(geo(new THREE.SphereGeometry(radius, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)), pale);
    top.position.set(x, height, z); scene.add(top);
    for (let level = 1; level * 9 < height; level++) {
      const y = level * 9;
      cylinder(x, y, z, radius + 1.6, 0.25, galv);
      for (let n = 0; n < 10; n++) { const angle = n * 0.63; cylinder(x + Math.cos(angle) * (radius + 1.5), y + 0.7, z + Math.sin(angle) * (radius + 1.5), 0.07, 1.3, galv); }
      box(x + radius + 1, y + 0.7, z, 0.6, 1.4, 0.6, safety);
    }
    for (let y = 1; y < height; y += 1.4) box(x - radius - 0.8, y, z, 1.2, 0.12, 0.7, galv);
    for (let y = 2; y < height; y += 6) box(x - radius - 1.2, y, z, 0.12, 1.4, 1.6, galv);
  }

  /** Pipe rack: trestles carrying bundles, with an expansion loop midway. */
  function pipeRack(fromX: number, toX: number, z: number) {
    for (let x = fromX; x <= toX; x += 18) {
      if (NS_ROADS.some(road => Math.abs(x - road) < 20)) continue;
      for (const dz of [-4, 4]) { cylinder(x, 5, z + dz, 0.5, 10, steel); solid(x, z + dz, 1.2, 1.2); }
      box(x, 10.2, z, 1.4, 0.6, 9.6, steel);
      box(x, 6.4, z, 1, 0.5, 9.6, steel);
    }
    for (const dz of [-3.2, -1, 1.2, 3.4]) {
      const r = 0.3 + Math.abs(dz) * 0.06;
      cylinder((fromX + toX) / 2, 10.9, z + dz, r, toX - fromX, [pipe, galv, rust, pipe][Math.abs(Math.round(dz)) % 4]).rotation.z = Math.PI / 2;
      cylinder((fromX + toX) / 2, 7, z + dz, r * 0.8, toX - fromX, pipe).rotation.z = Math.PI / 2;
    }
    // Expansion loop: the bundle steps up and back before carrying on.
    const loop = (fromX + toX) / 2 + 30;
    for (const dz of [-3.2, -1, 1.2, 3.4]) {
      for (const dy of [0, 3.4]) cylinder(loop, 10.9 + dy, z + dz, 0.3, 9, pipe).rotation.z = Math.PI / 2;
      for (const dx of [-4.5, 4.5]) cylinder(loop + dx, 12.6, z + dz, 0.3, 3.4, pipe);
    }
  }

  /** Flare: a lattice mast with a tip, guyed, burning a small plume. */
  function flareStack(x: number, z: number) {
    for (const dx of [-2.6, 2.6]) for (const dz of [-2.6, 2.6]) cylinder(x + dx, 28, z + dz, 0.4, 56, steel);
    for (let y = 5; y < 56; y += 5) {
      for (const dx of [-2.6, 2.6]) box(x + dx, y, z, 0.32, 0.32, 5.4, steel);
      for (const dz of [-2.6, 2.6]) box(x, y, z + dz, 5.4, 0.32, 0.32, steel);
      const brace = box(x, y + 2.5, z + 2.6, 5.4, 0.28, 0.28, steel); brace.rotation.z = 0.7;
    }
    solid(x, z, 7, 7);
    cylinder(x, 58, z, 1.1, 8, rust);
    cylinder(x, 63, z, 1.6, 2.4, hazard);
    for (let i = 0; i < 3; i++) blob(x, 65 + i * 1.6, z, 1.5 - i * 0.35, 1.9 - i * 0.4, 1.5 - i * 0.35, i ? safety : hazard);
    for (const angle of [2.5, 4.6]) beam(new THREE.Vector3(x, 48, z), new THREE.Vector3(x + Math.cos(angle) * 26, 0.5, z + Math.sin(angle) * 26), 0.12, galv);
  }

  /** Dry dock: a stepped pit with a hull sitting on blocks inside it. */
  function dryDock() {
    const { x, z, width, depth } = DOCK;
    box(x, 0.12, z, width + 26, 0.3, depth + 26, concrete);
    solid(x, z, width, depth);
    for (let step = 0; step < 4; step++) {
      const w = width - step * 6, d = depth - step * 6;
      for (const side of [-1, 1]) {
        box(x, -0.4 - step * 1.4, z + side * d / 2, w, 1.4, 3, step % 2 ? concrete : stone);
        box(x + side * w / 2, -0.4 - step * 1.4, z, 3, 1.4, d, step % 2 ? concrete : stone);
      }
    }
    box(x, -5.4, z, width - 22, 1.2, depth - 22, stone);
    // Hull on keel blocks, boot-topping showing where the waterline sits.
    for (let dz = -34; dz <= 34; dz += 8) box(x, -4.2, z + dz, 12, 1.6, 3.4, concrete);
    box(x, 0.4, z, 26, 9, 74, hull, scene, true);
    for (const end of [-1, 1]) { const bow = box(x, 0.4, z + end * 39, 18, 8.4, 12, hull, scene, true); bow.rotation.y = end * 0.2; }
    box(x, -2.6, z, 26.6, 3, 76, boot);
    box(x, 5.2, z, 27, 1.4, 76, deck);
    box(x - 1, 11, z - 22, 16, 10, 20, deck, scene, true);
    for (let y = 8; y < 15; y += 2.6) for (let dx = -6; dx <= 6; dx += 4) box(x - 1 + dx, y, z - 32.2, 3, 1.4, 0.5, glass);
    cylinder(x - 1, 19, z - 22, 2.2, 6, rust);
    for (const dz of [-6, 12]) { cylinder(x, 11, z + dz, 0.8, 12, galv); box(x, 17.4, z + dz, 12, 0.5, 0.9, galv); }
    // Dockside cranes on rails, one each side.
    for (const side of [-1, 1]) for (const dz of [-24, 22]) {
      const cx = x + side * (width / 2 + 9);
      cylinder(cx, 11, z + dz, 1.1, 22, safety); solid(cx, z + dz, 3, 3);
      box(cx - side * 6, 22.6, z + dz, 14, 1.4, 2.4, safety);
      beam(new THREE.Vector3(cx, 28, z + dz), new THREE.Vector3(cx - side * 12, 22.6, z + dz), 0.22, steel);
      cylinder(cx, 25, z + dz, 0.6, 5, rust);
    }
    sign('DRY DOCK NO. 1', x, 8.4, z + depth / 2 + 14, 30, 2.4, '#2c4450');
  }

  const CRANE = { span: 17, legs: 8, height: 22, yaw: -8 * Math.PI / 180, fall: 3 };
  /**
   * The gantry in its own space, for tipping over: the origin is on the ground at one of the pair of feet
   * it falls over (`toward` +1 south, -1 north), so turning `parent` about X lays it down that way and
   * turning it about Y slews it round that foot. The foot is the one whose leg would otherwise swing back
   * into the stacks; the other leg swings out over the apron.
   */
  function craneFrame(parent: THREE.Object3D, toward: 1 | -1, hoist: boolean) {
    const mid = -toward * CRANE.legs, centre = toward * CRANE.span;
    parent = parent.add(new THREE.Group()).children.at(-1)!; parent.position.x = centre;
    for (const dx of [-CRANE.span, CRANE.span]) {
      for (const dz of [-CRANE.legs, CRANE.legs]) cylinder(dx, 11, mid + dz, 0.75, CRANE.height, safety, parent);
      box(dx, 22.4, mid, 2.4, 1.6, 18, safety, parent);
    }
    box(0, 23.6, mid, 38, 2, 4.4, safety, parent);
    for (const dz of [-1.6, 1.6]) box(0, 24.8, mid + dz, 38, 0.5, 0.5, steel, parent);
    box(6, 21.6, mid, 5.4, 3.4, 5.4, dark, parent);
    if (!hoist) return;
    for (const dz of [-1.4, 1.4]) cylinder(6, 17, mid + dz, 0.07, 9, steel, parent);
    box(6, 12.6, mid, 7, 1.2, 3, galv, parent);
  }
  /** Stacking crane: a rail gantry straddling the container rows beneath it. */
  function stackingCrane(x: number, z: number) {
    for (const dx of [-17, 17]) {
      for (const dz of [-8, 8]) { cylinder(x + dx, 11, z + dz, 0.75, 22, safety); solid(x + dx, z + dz, 2, 2); }
      box(x + dx, 22.4, z, 2.4, 1.6, 18, safety);
    }
    box(x, 23.6, z, 38, 2, 4.4, safety);
    for (const dz of [-1.6, 1.6]) box(x, 24.8, z + dz, 38, 0.5, 0.5, steel);
    box(x + 6, 21.6, z, 5.4, 3.4, 5.4, dark);
    for (const dz of [-1.4, 1.4]) cylinder(x + 6, 17, z + dz, 0.07, 9, steel);
    box(x + 6, 12.6, z, 7, 1.2, 3, galv);
    for (const dx of [-17, 17]) for (let dz = -9; dz <= 9; dz += 18) box(x + dx, 0.3, z + dz, 3.4, 0.1, 1, steel);
  }
  /**
   * The same crane going over towards `toward`, pivoting on that pair of feet and slewing as it goes:
   * the Levolution `falling` state (docs/LEVOLUTION.md). Nothing collides while it is in the air.
   */
  function fallingCrane(x: number, z: number, toward: 1 | -1) {
    const pivot = new THREE.Group(); pivot.position.set(x - toward * CRANE.span, 0, z + toward * CRANE.legs); pivot.rotation.order = 'YXZ'; scene.add(pivot);
    craneFrame(pivot, toward, true);
    stageTip(pivot, { tip: toward * Math.PI / 2, yaw: CRANE.yaw, seconds: CRANE.fall });
  }
  /**
   * And where it comes to rest, the `fallen` state: the near legs lie across the apron as two long
   * chest-high barriers a player can climb onto, the end frames stand as pillars at their far end, and
   * the far legs, the main beam and the trolley hang overhead. Placed from the crane's own position.
   */
  function fallenCrane(x: number, z: number, toward: 1 | -1) {
    const pivot = new THREE.Group(); pivot.position.set(x - toward * CRANE.span, 0, z + toward * CRANE.legs); pivot.rotation.order = 'YXZ'; pivot.rotation.set(toward * Math.PI / 2, CRANE.yaw, 0); scene.add(pivot);
    craneFrame(pivot, toward, false);
    stageImpact(pivot, 1.8);
    // `u` across the crane, `a` along the fall from the pivot; turned by the slew and moved to the pivot.
    const cos = Math.cos(CRANE.yaw), sin = Math.sin(CRANE.yaw);
    const place = (u: number, a: number) => ({ x: pivot.position.x + u * cos + toward * a * sin, z: pivot.position.z - u * sin + toward * a * cos });
    const slab = (u: number, halfWidth: number, from: number, to: number, top: number) => {
      const footprint = [place(u - halfWidth, from), place(u + halfWidth, from), place(u + halfWidth, to), place(u - halfWidth, to)];
      kit.obstacles.push({ minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)),
        minY: 0, maxY: top, footprint, supportsTop: top < 2 });
    };
    for (const u of [0, toward * 2 * CRANE.span]) { slab(u, .75, 0, 21.5, 1.5); slab(u, 1.2, 21.6, 23.2, 17); }
  }

  const CONTAINER = { pitch: 3.2, width: 3, height: 2.6, storey: 2.7, length: 12.2 };
  /**
   * A shipping container about (`cx`, `cy`, `z`) in `parent`: corrugated walls on the long sides that show
   * (`left` is -x, `right` +x; a side against a neighbour is left plain), a corrugated closed end, and at the
   * +z end two door leaves under a header and over a sill, with their locking bars, handles and a data plate.
   * Nothing is thinner than the 0.1 m detail floor.
   */
  function containerShell(parent: THREE.Object3D, cx: number, cy: number, z: number, body: THREE.Material, shadow: boolean, left = true, right = true) {
    box(cx, cy, z, CONTAINER.width, CONTAINER.height, CONTAINER.length, body, parent, shadow);
    for (const side of [left ? -1 : 0, right ? 1 : 0]) if (side)
      for (let n = -5.4; n <= 5.41; n += .6) box(cx + side * 1.55, cy, z + n, .16, 2.3, .3, body, parent);
    for (let n = -1.2; n <= 1.21; n += .6) box(cx + n, cy, z - 6.15, .3, 2.3, .16, body, parent);
    const door = z + 6.15;
    for (const dy of [-1.2, 1.2]) box(cx, cy + dy, door, CONTAINER.width, .2, .1, dark, parent);
    box(cx, cy, door, .1, 2.2, .1, dark, parent);
    for (const dx of [-1.1, -.4, .4, 1.1]) box(cx + dx, cy, door, .1, 2.2, .1, galv, parent);
    for (const dx of [-.6, .6]) box(cx + dx, cy - .3, door + .05, .4, .1, .1, galv, parent);
    box(cx + .75, cy + .6, door, .5, .3, .1, white, parent);
  }
  function container(cx: number, level: number, z: number, body: THREE.Material, shadow: boolean, left = true, right = true) {
    containerShell(scene, cx, 1.4 + level * CONTAINER.storey, z, body, shadow, left, right);
  }
  /** Container rows: stacked boxes, corrugated where a side shows, doors to the south. */
  function containerStack(x: number, z: number, rows: number, tall: number) {
    for (let r = 0; r < rows; r++) for (let level = 0; level < tall; level++) {
      const cx = x + (r - (rows - 1) / 2) * CONTAINER.pitch, body = boxes[(r + level * 3) % boxes.length];
      const stacked = (row: number) => row >= 0 && row < rows && !((row + level) % 7 === 5 && level);
      if (!stacked(r)) continue;
      container(cx, level, z, body, level === tall - 1, !stacked(r - 1), !stacked(r + 1));
      if (!level) solid(cx, z, 3.2, 12.4);
    }
  }
  /**
   * The same stack after a falling gantry leg has gone through it towards `toward` (+1 south, -1 north):
   * the Levolution `toppled` state (docs/LEVOLUTION.md). Everything is placed from the stack's own
   * position, so moving the stack moves this; `flip` mirrors it east to west, which with `toward` gives
   * the yard's two halves the same layout turned half a turn. The leg takes out the two middle rows,
   * which opens a lane through the block; the rows on one side step down 1, 2 and 4 high, with spilled
   * crates as the steps between, so a player can climb to the second tier; and what was knocked out
   * lies across the apron beyond as cover, clear of where the leg itself comes to rest.
   * Rows left standing have real tops; a fallen box starts from where it was stacked.
   */
  function toppledStack(x: number, z: number, toward: 1 | -1, flip: 1 | -1) {
    const rowX = (r: number) => x + flip * (r - 3) * CONTAINER.pitch, face = z + toward * 6.2;
    const heights = [4, 2, 1, 0, 0, 4, 4];
    heights.forEach((high, r) => {
      // `flip` turns the rows round, so the neighbour on the -x side is the row before or the row after.
      for (let level = 0; level < high; level++) container(rowX(r), level, z, boxes[(r + level * 3) % boxes.length], level === high - 1,
        !((heights[r - flip] ?? 0) > level), !((heights[r + flip] ?? 0) > level));
      if (high) kit.obstacles.push({ minX: rowX(r) - 1.6, maxX: rowX(r) + 1.6, minZ: z - 6.2, maxZ: z + 6.2, minY: 0, maxY: high * CONTAINER.storey, supportsTop: true });
    });
    /** A spilled crate: a 1.35 m step, which is a mantle. `dx` across from the stack's middle, `dz` out from its face. */
    const crate = (dx: number, dz: number, base: number, from: [number, number, number], delay: number) => {
      const cx = x + flip * dx, cz = face + toward * dz;
      stageFall(box(cx, base + .675, cz, 1.5, 1.35, 1.5, wood, scene, true), { position: from, delay });
      kit.obstacles.push({ minX: cx - .75, maxX: cx + .75, minZ: cz - .75, maxZ: cz + .75, minY: base, maxY: base + 1.35, supportsTop: true });
    };
    crate(-3.2, .9, 0, [rowX(3), 6.8, z], .1);
    crate(-3.9, -7.2, CONTAINER.storey, [rowX(2), 9.5, z], 0);
    crate(6, 2.2, 0, [rowX(4), 6.8, z], .25);
    crate(-5, 4, 0, [rowX(3), 9.5, z], .3);
    crate(-7.5, 8.5, 0, [rowX(4), 9.5, z], .45);
    /** A fallen container lying on the ground, turned `yaw` from square; its collider is its turned footprint. */
    const fallen = (dx: number, dz: number, alongX: boolean, yaw: number, body: THREE.Material, from: [number, number, number], delay: number) => {
      const cx = x + flip * dx, cz = face + toward * dz;
      const group = new THREE.Group(); group.position.set(cx, 0, cz); group.rotation.y = flip * toward * yaw + (alongX ? Math.PI / 2 : 0); scene.add(group);
      containerShell(group, 0, 1.4, 0, body, true);
      stageFall(group, { position: from, yaw: 0, delay });
      const angle = group.rotation.y, cos = Math.cos(angle), sin = Math.sin(angle);
      const footprint = [[-1.6, -6.2], [1.6, -6.2], [1.6, 6.2], [-1.6, 6.2]].map(([px, pz]) => ({ x: cx + px * cos + pz * sin, z: cz - px * sin + pz * cos }));
      kit.obstacles.push({ minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)),
        minY: 0, maxY: CONTAINER.storey, footprint, supportsTop: true });
    };
    // One across the mouth of the new lane, leaving a way out to either side; one further out on each side.
    fallen(7.6, 6, true, .08, boxes[1], [rowX(3), 1.4 + 2 * CONTAINER.storey, z], 0);
    fallen(16.5, 12, false, -.2, boxes[4], [rowX(4), 1.4 + 3 * CONTAINER.storey, z], .2);
    fallen(6, 12.5, true, .25, boxes[0], [rowX(2), 1.4 + 3 * CONTAINER.storey, z], .35);
  }

  /** Lattice pylon carrying a catenary span to the next tower. */
  function pylon(x: number, z: number, next?: number) {
    for (const dx of [-5, 5]) for (const dz of [-5, 5]) {
      const legTop = new THREE.Vector3(x + dx * 0.24, 34, z + dz * 0.24);
      beam(new THREE.Vector3(x + dx, 0, z + dz), legTop, 0.28, galv);
    }
    solid(x, z, 11, 11);
    for (let y = 6; y < 34; y += 7) {
      const spread = 5 - (y / 34) * 3.8;
      for (const dx of [-spread, spread]) box(x + dx, y, z, 0.3, 0.3, spread * 2, galv);
      for (const dz of [-spread, spread]) box(x, y, z + dz, spread * 2, 0.3, 0.3, galv);
    }
    for (const y of [26, 33, 40]) {
      box(x, y, z, 26, 0.4, 0.4, galv);
      for (const dx of [-12, 12]) { cylinder(x + dx, y - 1.4, z, 0.16, 2.4, dark); cylinder(x + dx, y - 2.8, z, 0.5, 0.5, galv); }
    }
    cylinder(x, 42, z, 0.3, 4, galv);
    if (next === undefined) return;
    for (const y of [26, 33, 40]) for (const dx of [-12, 12]) for (let n = 0; n < 8; n++) {
      const t0 = n / 8, t1 = (n + 1) / 8;
      beam(new THREE.Vector3(x + dx, y - 2.8 - Math.sin(Math.PI * t0) * 5, z + (next - z) * t0),
        new THREE.Vector3(x + dx, y - 2.8 - Math.sin(Math.PI * t1) * 5, z + (next - z) * t1), 0.07, dark);
    }
  }

  /** Industrial frontage: long low shed with loading doors and a small office.
   * The same footprint keeps the truck apron open; container operations remain
   * farther inside the compressed industrial district.
   */
  function industrialShed(x: number, z: number) {
    // Every generated window on the shed is a factory floor.
    const works = mat('#dcd6c8'); works.userData.nightRooms = 'factory';
    box(x, 8, z, 110, 16, 20, works, scene, true); solid(x, z, 110, 20);
    for (const side of [-1, 1]) {
      const roof = box(x, 17.2, z + side * 5.5, 114, 0.6, 12, galv, scene, true);
      roof.rotation.x = side * 0.18;
    }
    const workshopBlue = mat('#3377aa');
    for (let dx = -45; dx <= 45; dx += 18) {
      box(x + dx, 4.6, z - 10.2, 12, 8.4, 0.3, dark);
      for (let y = 1; y < 9; y += 0.6) box(x + dx, y, z - 10.4, 11.4, 0.1, 0.15, steel);
      box(x + dx, 12.2, z - 10.3, 12, 4.3, 0.4, workshopBlue);
      for (const offset of [-3.8, 0, 3.8]) {
        box(x + dx + offset, 13.2, z - 10.55, 2.7, 2.1, 0.25, glass);
        box(x + dx + offset - 1.6, 12.2, z - 10.7, 0.35, 4.6, 1.1, pale);
      }
      box(x + dx, 9.2, z - 12.5, 14, 0.4, 5, galv);
    }
    sign('TUAS INDUSTRIAL WORKSHOPS', x, 14, z - 10.6, 44, 2, '#3b555d')?.rotateY(Math.PI);
  }

  /** Elevated terminus over the eastern approach. */
  function terminus(x: number, z: number) {
    // The piers stand in the avenue's median, down on the road.
    for (let dz = -40; dz <= 40; dz += 20) { cylinder(x, 5.875, z + dz, 1.8, 12.25, concrete); solid(x, z + dz, 4, 4); }
    box(x, 12.8, z, 9, 1.6, 100, concrete);
    // Station box rides over the road; only the piers and the stair core stand
    // in it, in the manner of Queenstown's viaduct.
    box(x, 19, z, 30, 11, 56, pale, scene, true);
    for (let dz = -24; dz < 26; dz += 6) for (const side of [-1, 1]) box(x + side * 15.4, 19, z + dz, 0.5, 7, 4.4, glass);
    // Tuas Link's unusual concourse sits above the platforms.
    box(x, 27.6, z, 28, 5, 50, glass, scene, true);
    for (const side of [-1, 1]) box(x + side * 14.4, 25.2, z, 0.8, 0.8, 52, pale);
    for (let n = 0; n < 12; n++) {
      const a = Math.PI * (n + 0.5) / 12;
      const panel = box(x + Math.cos(a) * 17, 30 + Math.sin(a) * 6, z, 4.6, 0.45, 60, steel, scene, true);
      panel.rotation.z = Math.atan2(-6 * Math.cos(a), 17 * Math.sin(a));
    }
    // Reviewed roadside station elevation: green louver bands and deep pale
    // concrete beams, not an all-glass facade at the lower level.
    const louverGreen = mat('#1d593e');
    for (const side of [-1, 1]) {
      for (const y of [16, 21]) {
        box(x + side * 15.7, y, z, 0.4, 1.8, 52, louverGreen);
        for (let dz = -25; dz < 26; dz += 1) box(x + side * 16, y, z + dz, 0.12, 1.7, 0.06, dark);
      }
      box(x + side * 16.2, 13.2, z, 3, 2.6, 58, concrete);
    }
    box(x - 13, 8, z - 34, 8, 16, 7, concrete); solid(x - 13, z - 34, 8, 7);
    sign('EW33  TUAS LINK', x, 15.4, z - 30, 22, 2.1, '#1c6b4f');
  }

  // Tank farm: two bunded groups behind the coast road.
  for (const [cz, radii] of [[-62, [13, 10, 13]], [-18, [10, 13]]] as const) {
    radii.forEach((r, i) => storageTank(-92 + i * 34, cz, r, 14 + (i % 2) * 6));
    bund(-92 + (radii.length - 1) * 17, cz, radii.length * 34 + 8, 40);
  }

  // Process plant: columns, the rack that feeds them and the flare beyond.
  for (const [dx, h] of [[-60, 46], [-32, 34], [-8, 40], [18, 28]] as const) column(dx, 100, 4.4, h);
  pipeRack(-110, 20, 140);
  flareStack(-96, 72);
  dryDock();
  // The four stacks and the two gantries over them are stage parts: a Levolution event brings a gantry
  // down through the pair of stacks under it (levolution-bindings.ts). The west gantry goes south and
  // the east one north, so the yard's two halves change the same way, turned half a turn.
  const YARD = [{ crane: 'west', x: 97, stacks: [0, 1], toward: 1, flip: 1 }, { crane: 'east', x: 165, stacks: [2, 3], toward: -1, flip: -1 }] as const;
  for (const half of YARD) {
    for (const i of half.stacks) {
      const id = `container-stack-${'abcd'[i]}`, sx = 80 + i * 34;
      kit.stage(id, { tags: ['container-stack'] }, () => containerStack(sx, -40, 7, 4));
      kit.stageState(id, 'toppled', () => toppledStack(sx, -40, half.toward, half.flip));
    }
    const id = `stacking-crane-${half.crane}`;
    kit.stage(id, { tags: ['crane', 'overhead'] }, () => stackingCrane(half.x, -40));
    kit.stageState(id, 'falling', () => fallingCrane(half.x, -40, half.toward));
    kit.stageState(id, 'fallen', () => fallenCrane(half.x, -40, half.toward));
  }
  containerStack(112, 100, 9, 3);
  industrialShed(137, -160);
  terminus(235, 100);
  for (const [z, next] of [[-200, -60], [-60, 70], [70, 200]] as const) pylon(200, z, next);
  pylon(200, 200);

  // Laydown yard: hardstanding for the range, with stacked plant at its edges.
  // It stops at the northern avenue's footway.
  box(137, 0.18, 136.5, 150, 0.35, 73, paving);
  for (let x = 74; x <= 200; x += 18) box(x, 0.36, 136.5, 1, 0.02, 71, white);
  for (const z of [112, 168]) for (const x of [72, 202]) { box(x, 1.2, z, 6, 2.4, 6, boxes[(x + z) % boxes.length]); solid(x, z, 6.2, 6.2); }
  for (const z of [114, 166]) { box(64, 1.4, z, 4.4, 2.8, 9, safety); solid(64, z, 4.6, 9.2); }

  // Coast road strip, truck park and perimeter planting.
  // Soil verges beneath the existing perimeter trees, clear of hardstanding.
  const verge = mat('#829767');
  box(EDGE_X + 16, -.175, 0, 8, .35, 360, verge);
  box(80, -.175, -EDGE_Z - 16, 250, .35, 8, verge);
  // Containers parked behind the coast road's footway; the truck park's hardstanding stops at the lorry road's kerbs.
  for (let z = -200; z <= 200; z += 40) { box(-219, 1.6, z, 9, 3.2, 3.4, boxes[Math.abs(Math.round(z / 40)) % boxes.length]); solid(-219, z, 9.2, 3.6); }
  box(-44.15, 0.18, -148, 151.7, 0.35, 34, asphalt);
  box(84.15, 0.18, -148, 71.7, 0.35, 34, asphalt);
  for (const x of [-100, -75, -50, -25, 0, 25, 60, 75, 100]) {
    box(x, 2.2, -148, 10, 4.4, 4.4, [pale, boxes[1], boxes[4]][Math.abs(Math.round(x / 25)) % 3]); solid(x, -148, 10.2, 4.6);
    box(x - 6.4, 1.6, -148, 3.4, 3.2, 4, dark); solid(x - 6.4, -148, 3.4, 4.2);
  }
  sign('BENOI TRUCK PARK', 0, 6.4, -166, 30, 2.4, '#4a5560');
  for (let z = -170; z <= 170; z += 34) tree(EDGE_X + 16, z, 14, wood, leaf);
  for (let x = -60; x <= 200; x += 36) tree(x, -EDGE_Z - 16, 14, wood, leaf);

  const pedestrians = ['#e6e4d6', '#d8a02a', '#6d90a0', '#a05a38'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-70 + index * 18, 20, shirt, skin, dark), walker(137 + index * 12, -145, shirt, skin, dark)]);
  const car = kit.car(mat('#c2a34a'), glass, mat('#d6d1c1'), dark);
  const stamps = stampRings(TUAS_STAMPS, orange);
  // Tall trees in the avenues' verges, as on Tuas Avenue 12, and bollards at the station's crossing.
  streets.furnish({ clear: gridKeepClear('tuas', [TUAS_SPAWN, ...TUAS_STAMPS]), tree: (x, z) => tree(x, z, 11, wood, leaf) });
  scene.userData.districtFeatures = ['plate-course-tank-shells', 'spiral-stair-wraps', 'bund-walls', 'trayed-columns', 'pipe-rack-expansion-loop', 'guyed-flare-mast', 'stepped-dry-dock', 'boot-topping-hull', 'rail-stacking-gantry', 'lattice-pylon-catenary', 'industrial-loading-bays', 'upper-concourse-terminus'];
  scene.userData.referenceFeatures = ['tuas-link-2024-green-louver-concrete-elevation', 'tuas-avenue-12-2024-tall-roadside-tree-verge'];

  return withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.x = 90 + ((time * 1.1 + index * 17) % 110); person.rotation.y = -Math.PI / 2; }
        else { person.position.x = -100 + ((time * 1.3 + index * 23) % 120); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [
  {
    "id": "process-working-levels",
    "name": "Process plant working levels",
    "note": "Authored industrial maintenance decks encircle existing distillation equipment at two levels, with separate ground approaches and cross-level loops; dimensions are not surveyed.",
    "floors": [
      {
        "id": "process-6-north",
        "x": -22,
        "z": 84.0,
        "y": 6,
        "width": 88,
        "depth": 12,
        "color": "#929c9c"
      },
      {
        "id": "process-6-south",
        "x": -22,
        "z": 116.0,
        "y": 6,
        "width": 88,
        "depth": 12,
        "color": "#929c9c"
      },
      {
        "id": "process-12-north",
        "x": -22,
        "z": 84.0,
        "y": 12,
        "width": 88,
        "depth": 12,
        "color": "#929c9c"
      },
      {
        "id": "process-12-south",
        "x": -22,
        "z": 116.0,
        "y": 12,
        "width": 88,
        "depth": 12,
        "color": "#929c9c"
      },
      {
        "id": "west-6-north",
        "x": -72,
        "z": 81,
        "y": 6,
        "width": 12,
        "depth": 6,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "west-6-middle",
        "rails": false,
        "x": -72,
        "z": 100,
        "y": 6,
        "width": 12,
        "depth": 8,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "west-6-south",
        "x": -72,
        "z": 119,
        "y": 6,
        "width": 12,
        "depth": 6,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "east-6-north",
        "x": 26.5,
        "z": 81,
        "y": 6,
        "width": 11,
        "depth": 6,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "east-6-middle",
        "rails": false,
        "x": 26.5,
        "z": 100,
        "y": 6,
        "width": 11,
        "depth": 8,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "east-6-south",
        "x": 26.5,
        "z": 119,
        "y": 6,
        "width": 11,
        "depth": 6,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "west-12-north",
        "x": -72,
        "z": 81,
        "y": 12,
        "width": 12,
        "depth": 6,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "west-12-middle",
        "rails": false,
        "x": -72,
        "z": 100,
        "y": 12,
        "width": 12,
        "depth": 8,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "west-12-south",
        "x": -72,
        "z": 119,
        "y": 12,
        "width": 12,
        "depth": 6,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "east-12-north",
        "x": 26.5,
        "z": 81,
        "y": 12,
        "width": 11,
        "depth": 6,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "east-12-middle",
        "rails": false,
        "x": 26.5,
        "z": 100,
        "y": 12,
        "width": 11,
        "depth": 8,
        "color": "#929c9c",
        "foundation": "open"
      },
      {
        "id": "east-12-south",
        "x": 26.5,
        "z": 119,
        "y": 12,
        "width": 11,
        "depth": 6,
        "color": "#929c9c",
        "foundation": "open"
      }
    ],
    "connections": [
      {
        "id": "north-plant-entry",
        "from": {
          "x": -70,
          "y": 0,
          "z": 62
        },
        "to": {
          "x": -70,
          "y": 6,
          "z": 78
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "south-plant-entry",
        "from": {
          "x": 26,
          "y": 0,
          "z": 142
        },
        "to": {
          "x": 26,
          "y": 6,
          "z": 122
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "upper-west",
        "from": {
          "x": -70,
          "y": 6,
          "z": 78
        },
        "to": {
          "x": -70,
          "y": 12,
          "z": 96
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "upper-east",
        "from": {
          "x": 26,
          "y": 6,
          "z": 122
        },
        "to": {
          "x": 26,
          "y": 12,
          "z": 104
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "west-level-walk",
        "from": {
          "x": -75,
          "y": 6,
          "z": 84
        },
        "to": {
          "x": -75,
          "y": 6,
          "z": 116
        },
        "width": 3,
        "stairs": true
      },
      {
        "id": "east-level-walk",
        "from": {
          "x": 30.1,
          "y": 6,
          "z": 84
        },
        "to": {
          "x": 30.1,
          "y": 6,
          "z": 116
        },
        "width": 3,
        "stairs": true
      },
      {
        "id": "west-upper-level-walk",
        "from": {
          "x": -75,
          "y": 12,
          "z": 84
        },
        "to": {
          "x": -75,
          "y": 12,
          "z": 116
        },
        "width": 3
      },
      {
        "id": "east-upper-level-walk",
        "from": {
          "x": 30.1,
          "y": 12,
          "z": 84
        },
        "to": {
          "x": 30.1,
          "y": 12,
          "z": 116
        },
        "width": 3
      }
    ],
    "fixtures": [
      {
        "x": -48,
        "y": 6.8,
        "z": 116,
        "width": 5,
        "height": 1.6,
        "depth": 2,
        "color": "#d8a02a"
      },
      {
        "x": -20,
        "y": 12.8,
        "z": 84,
        "width": 6,
        "height": 1.6,
        "depth": 2,
        "color": "#596d73"
      }
    ]
  }
]);
}
