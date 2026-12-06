import { leafShape } from './tree-wind';
import { roundMetalBars } from './metal-bar';
import * as THREE from 'three';
import { TAMPINES_STAMPS } from '../data/region-stamps.ts';
import { createSceneKit } from './scene-kit';
import { STOREY } from './block-module';
import { withVerticalPlaces } from './vertical-places';
import { addTampinesGround, tampinesGroundHeight } from './tampines-ground';
import { addTampinesSocialDetails } from './tampines-social-details';
import { stageShutters } from './stage-props';

// On the town-centre verge, looking across at the round market.
export const TAMPINES_SPAWN = { x: -20, z: 8, yaw: Math.PI / 2 };
export const TAMPINES_BOUNDS = { minX: -260, maxX: 260, minZ: -215, maxZ: 215, groundHeight: tampinesGroundHeight };
export { TAMPINES_STAMPS } from '../data/region-stamps.ts';

const EW_ROADS = [-100, 20, 130], NS_ROADS = [-140, -20, 110];
const EDGE_X = 235, EDGE_Z = 185;
/** Worked-out sand quarry, filled: one block, so no street runs into it. */
const POND = { x: 172, z: 75, width: 70, depth: 55 };
export const TAMPINES_MAP_ROADS = [
  ...EW_ROADS.map(z => ({ points: [{ x: -EDGE_X, z }, { x: EDGE_X, z }] })),
  ...NS_ROADS.map(x => ({ points: [{ x, z: -EDGE_Z }, { x, z: EDGE_Z }] })),
  { points: [{ x: -EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: -EDGE_Z }, { x: EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: EDGE_Z }, { x: -EDGE_X, z: -EDGE_Z }] },
];

/**
 * An authored, compressed interpretation of Tampines: a round market under a
 * radial roof, an integrated community hub around a sports court, three malls over the
 * interchange, slab precincts on their hawker decks, and a filled quarry in
 * the eastern block. Spatially compressed for play; researched changes are logged in docs/NORTH-EAST-REVIEW.md.
 */
export function buildTampinesScene() {
  const kit = createSceneKit({ look: 'heartland',
    background: '#cdd9dd', fogNear: 290, fogFar: 900,
    sun: { x: -130, y: 205, z: 130 }, shadow: { extent: 265, far: 680 },
    hemisphere: { sky: '#f4f8fa', ground: '#787563', intensity: 1.8 },
    module: true,
  });
  const { scene, box, cylinder, beam, blob, solid, sign, tree, walker, stampRings, mat, geo } = kit;

  const asphalt = mat('#565c5f'), white = mat('#e9e7d8'), paving = mat('#bbb6a9'), kerb = mat('#cec8ba');
  const water = kit.water('#4a8a9c'), lawn = mat('#8ca86e'), grass = mat('#7e9762');
  const concrete = mat('#aaa99f'), pale = mat('#e6e0d2'), stone = mat('#b4b3aa'), dark = mat('#36434a');
  const glass = mat('#6f95a6', 0.22, 0.32), steel = roundMetalBars(mat('#b0b8bb', 0.28, 0.55)), wood = mat('#7b6148');
  const terra = mat('#b0644a'), teal = mat('#2f7b84'), rust = mat('#a8563a'), safety = mat('#d8a02a');
  const leaf = mat('#45713e'), fern = mat('#5b8a4c'), reed = mat('#94a558'), orange = mat('#f0a044'), skin = mat('#b18c71');
  const clay = mat('#9c6a4a');
  const panels = ['#dcc98f', '#8fb6ae', '#c9a2a8', '#9db2c6', '#cfd3b6'].map(color => mat(color));

  box(0, -0.6, 0, 620, 1, 520, grass);
  kit.streetGrid({ ew: EW_ROADS, ns: NS_ROADS, edgeX: EDGE_X, edgeZ: EDGE_Z, asphalt, line: white, kerb });
  // Cut the street-grid kerb at the Hub's broad arrival. Its shared graded
  // ground replaces this strip, rather than disappearing under a raised kerb.
  for (const mesh of [...scene.children]) if (mesh instanceof THREE.Mesh && mesh.geometry.type === 'BoxGeometry' && mesh.position.z === 9.5 && mesh.scale.z === 3 && mesh.scale.x === EDGE_X * 2) scene.remove(mesh);
  box((-EDGE_X + 40) / 2, .12, 9.5, EDGE_X + 40, .22, 3, kerb);
  box((70 + EDGE_X) / 2, .12, 9.5, EDGE_X - 70, .22, 3, kerb);

  /** Round market: a drum of stalls under a radial roof and a vented cap. */
  function roundMarket(x: number, z: number) {
    const radius = 26;
    box(x, 0.2, z, radius * 2 + 16, 0.4, radius * 2 + 16, paving);
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI * 2 / 24;
      const px = x + Math.cos(angle) * radius, pz = z + Math.sin(angle) * radius;
      cylinder(px, 3.4, pz, 0.45, 6.8, pale); solid(px, pz, 1.1, 1.1);
      // Stall bays face outward around the drum, with shutters between piers.
      const sx = x + Math.cos(angle + 0.13) * (radius - 3), sz = z + Math.sin(angle + 0.13) * (radius - 3);
      const stall = box(sx, 2, sz, 5.4, 4, 6, panels[i % panels.length]);
      stall.rotation.y = -angle;
      // The stall's own turned outline, so its corners are as solid as its faces.
      const footprint = [[-2.7, -3], [2.7, -3], [2.7, 3], [-2.7, 3]].map(([dx, dz]) =>
        ({ x: sx + Math.cos(angle) * dx - Math.sin(angle) * dz, z: sz + Math.sin(angle) * dx + Math.cos(angle) * dz }));
      kit.obstacles.push({ minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)),
        minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), footprint });
      const board = box(x + Math.cos(angle + 0.13) * (radius + 0.6), 5.4, z + Math.sin(angle + 0.13) * (radius + 0.6), 5.6, 1.3, 0.3, [teal, rust, safety][i % 3]);
      board.rotation.y = -angle;
    }
    // Radial roof: one rafter and one panel per bay, rising to a vented cap.
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI * 2 / 24;
      beam(new THREE.Vector3(x + Math.cos(angle) * (radius + 3), 6.6, z + Math.sin(angle) * (radius + 3)),
        new THREE.Vector3(x + Math.cos(angle) * 5, 14, z + Math.sin(angle) * 5), 0.24, steel);
      const mid = (radius + 3 + 5) / 2, panel = box(x + Math.cos(angle + 0.13) * mid, 10.4, z + Math.sin(angle + 0.13) * mid, radius, 0.35, mid * 0.55, terra);
      panel.rotation.y = -angle - 0.13; panel.rotation.z = 0.28;
    }
    for (let ring = 0; ring < 3; ring++) cylinder(x, 14.4 + ring * 1.6, z, 7 - ring * 1.8, 1.4, ring % 2 ? steel : terra);
    const cap = new THREE.Mesh(geo(new THREE.ConeGeometry(5.4, 5, 12)), terra);
    cap.position.set(x, 20.4, z); cap.castShadow = true; scene.add(cap);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; box(x + Math.cos(a) * 6.4, 15.6, z + Math.sin(a) * 6.4, 1.6, 1.1, 0.4, dark); }
    solid(x, z, 11, 11);
    sign('ROUND MARKET', x, 8.4, z - radius - 7, 26, 2.3, '#8a4a20');
  }

  /** OTH's sports court sits inside a deep, mixed-use community block.
   * Massing follows DP Architects' interlocking volumes and planted terraces;
   * the footprint remains compressed to preserve the town-centre loop.
   */
  function stadium(x: number, z: number) {
    // Shared ground mesh owns the arrival and level sports surface below.
    // Court and lower community wings are now enterable.
    // Structural piers continue above the upper concourse to the retained wings.
    for (const side of [-1, 1]) for (const along of [-18, 18]) {
      for (const [dx, dz] of [[side * 37, along], [along, side * 34]]) {
        box(x + dx, 7, z + dz, 0.9, 14, 0.9, pale);
        solid(x + dx, z + dz, 0.9, 0.9); kit.obstacles[kit.obstacles.length - 1].maxY = 14;
      }
    }
    // Retain the court as a visible central void rather than a freestanding bowl.
    for (const dx of [-27, 0, 27]) box(x + dx, 0.704, z, 0.35, 0.008, 40, white);
    for (const dz of [-20, 20]) box(x, 0.704, z + dz, 54, 0.008, 0.35, white);
    for (const side of [-1, 1]) {
      box(x + side * 37, 23, z, 14, 18, 80, pale, scene, true);
      // Set 0.2 m back from the wings' ends, not flush with them, so their lit walls do not fight where they meet.
      box(x, 24, z + side * 33.9, 74, 20, 11.8, pale, scene, true);
      // July 2024 exterior: solid warm patchwork upper block, not a
      // uniformly glazed office facade. Sparse colored slit windows puncture it.
      const warmPanels = [terra, mat('#b87960'), mat('#c29370'), mat('#a76858')];
      const windowFrames = [mat('#d5b54f'), mat('#559895'), mat('#6491ac')];
      for (let column = 0; column < 22; column++) {
        const dx = -42 + column * 4;
        for (let row = 0; row < 4; row++) {
          box(x + dx, 16 + row * 4, z + side * 40.5, 4, 4.05, 0.8, warmPanels[(column * 3 + row) % 4]);
        }
        if (column % 3 === 1) {
          const y = 18 + (column % 4) * 3;
          box(x + dx, y, z + side * 41.1, 1.65, 4.4, 0.3, windowFrames[column % 3]);
          box(x + dx, y, z + side * 41.3, 1.15, 3.9, 0.15, glass);
        }
      }
      for (let column = 0; column < 20; column++) {
        const dz = -38 + column * 4;
        for (let row = 0; row < 4; row++) box(x + side * 44.5, 16 + row * 4, z + dz, 0.8, 4.05, 4, warmPanels[(column + row * 3) % 4]);
        if (column % 4 === 1) {
          const y = 19 + (column % 3) * 3;
          box(x + side * 45.1, y, z + dz, 0.3, 4.4, 1.65, windowFrames[column % 3]);
          box(x + side * 45.3, y, z + dz, 0.15, 3.9, 1.15, glass);
        }
      }
      for (const y of [12]) {
        box(x, y, z + side * 40.5, 87, 1.6, 0.9, dark);
        box(x + side * 44.5, y, z, 0.9, 1.6, 80, dark);
      }
      box(x, 31.8, z + side * 40.5, 86, 3, 0.7, glass);
      box(x + side * 44.5, 31.8, z, 0.7, 3, 80, glass);
      box(x + side * 35, 33, z, 18, 0.8, 78, lawn);
      for (let dz = -28; dz <= 28; dz += 14) leafShape(blob(x + side * 35, 34.2, z + dz, 3, 1.2, 3, fern));
    }
    // A broad central arrival opening and lightweight entrance canopy.
    // The arrival portal remains physically open.
    box(x, 8.5, z + 43, 31, 0.5, 7, glass);
    // January 2023 Hub arrival: round white piers and dark louvred entry.
    for (const dx of [-10, 10]) {
      cylinder(x + dx, 3.8, z + 40, 0.8, 7.6, pale);
    }
    for (let y = 6; y <= 7; y += 0.5) box(x + 7, y, z + 41.2, 7, 0.13, 0.25, steel);
    sign('OUR TAMPINES HUB', x, 13, z + 41.1, 38, 2.6, '#6b4236');
    const backSign = sign('OUR TAMPINES HUB', x, 13, z - 41.1, 38, 2.6, '#6b4236');
    if (backSign) backSign.rotation.y = Math.PI;
  }

  /** Three malls over the interchange, tied by link bridges at first storey. */
  function mallCluster(x: number, z: number) {
    const spans: [number, number][] = [[-30, 34], [14, 30], [52, 26]];
    for (const [dx, w] of spans) {
      box(x + dx, 13, z, w, 26, 44, concrete, scene, true); solid(x + dx, z, w, 44);
      for (let y = 5; y < 26; y += 5) {
        for (let ddx = -w / 2 + 4; ddx < w / 2 - 2; ddx += 7) for (const side of [-1, 1]) box(x + dx + ddx, y, z + side * 22.4, 5.6, 3.4, 0.6, glass);
        for (let dz = -18; dz < 20; dz += 7) for (const side of [-1, 1]) box(x + dx + side * (w / 2 + 0.4), y, z + dz, 0.6, 3.4, 5.6, glass);
      }
      box(x + dx, 27.6, z, w + 4, 2, 48, steel);
    }
    for (const [a, b] of [[-30 + 17, 14 - 15], [14 + 15, 52 - 13]] as const) {
      box(x + (a + b) / 2, 9, z + 10, b - a, 4.4, 9, pale, scene, true);
      for (let dz = -3; dz <= 3; dz += 3) box(x + (a + b) / 2, 9, z + 10 + dz, b - a, 2.4, 0.4, glass);
    }
    // Interchange: sawtooth berths under a long roof on the town-centre side.
    box(x + 10, 0.18, z + 32, 130, 0.35, 26, asphalt);
    for (let dx = -50; dx <= 50; dx += 20) {
      box(x + 10 + dx, 1.6, z + 38, 9, 3.2, 3.4, panels[Math.abs(Math.round(dx / 20)) % panels.length]);
      solid(x + 10 + dx, z + 38, 9, 3.4);
    }
    box(x + 10, 4.4, z + 28, 124, 0.4, 11, steel, scene, true);
    for (let dx = -54; dx <= 54; dx += 18) { cylinder(x + 10 + dx, 2.2, z + 24, 0.24, 4.4, steel); solid(x + 10 + dx, z + 24, 0.65, 0.65); }
    sign('TAMPINES INTERCHANGE', x + 10, 6.6, z + 26, 34, 2.3, '#2f4a56');
  }

  /** Slab precinct: long blocks on a hawker deck, with corner stair towers. */
  function precinct(x: number, z: number) {
    for (const [dz, len, h] of [[-24, 86, 36], [24, 74, 42]] as const) {
      box(x, 4, z + dz, len, 8, 18, concrete); solid(x, z + dz - 0.35, len, 18.7); // out to the shop glazing
      for (let dx = -len / 2 + 6; dx < len / 2 - 4; dx += 9) box(x + dx, 4, z + dz - 9.4, 5, 5.4, 0.6, glass);
      box(x, h / 2 + 8.4, z + dz, len - 6, h, 15, pale, scene, true);
      for (let y = 11; y < h + 7; y += STOREY) {
        const band = panels[(Math.round(y / STOREY) + Math.abs(Math.round(dz))) % panels.length];
        for (const side of [-1, 1]) {
          box(x, y, z + dz + side * 7.8, len - 8, 2.2, 0.5, band);
          for (let dx = -len / 2 + 6; dx < len / 2 - 4; dx += 6) box(x + dx, y, z + dz + side * 8.1, 3.4, 1.5, 0.4, glass);
        }
      }
      box(x, h + 9.4, z + dz, len - 2, 1.4, 17, stone);
      for (const dx of [-len / 2 + 8, 0, len / 2 - 8]) box(x + dx, h / 2 + 9, z + dz + 9, 7, h, 5, concrete);
    }
    for (const dx of [-30, 30]) { box(x + dx, 2.6, z, 9, 0.35, 42, pale, scene, true); for (let dz = -18; dz <= 18; dz += 9) { cylinder(x + dx, 1.3, z + dz, 0.2, 2.6, pale); solid(x + dx, z + dz, 0.55, 0.55); } }
  }

  /** Filled quarry: steep worked faces on two sides, a shelving beach on one. */
  function quarry() {
    const { x, z, width, depth } = POND;
    // Keep the lawn base below the water surface instead of hiding the pond.
    box(x, -0.35, z, width + 24, 0.35, depth + 24, lawn);
    box(x, -0.06, z, width, 0.4, depth, water); solid(x, z, width, depth);
    // Former sand quarry: the repeated exposed-rock stair blocks are replaced
    // by connected vegetated banks and dirt approaches in tampines-ground.
    for (let dx = -width / 2 + 6; dx < width / 2; dx += 9) for (let r = 0; r < 4; r++) leafShape(blob(x + dx + r * 1.2, 1.4, z + depth / 2 + 3, 0.8, 2.2, 0.6, reed));
    sign('TAMPINES QUARRY', x, 5.4, z - depth / 2 - 14, 28, 2.3, '#2f6b78');
  }

  /** Cycle path: a coloured run with lane markings, weaving past the blocks. */
  function cyclePath(points: readonly (readonly [number, number])[]) {
    for (let i = 1; i < points.length; i++) {
      const [x0, z0] = points[i - 1], [x1, z1] = points[i];
      const length = Math.hypot(x1 - x0, z1 - z0);
      const run = box((x0 + x1) / 2, 0.22, (z0 + z1) / 2, 5, 0.3, length, clay);
      run.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      for (let n = 3; n < length; n += 7) {
        const t = n / length;
        box(x0 + (x1 - x0) * t, 0.4, z0 + (z1 - z0) * t, 0.3, 0.02, 2.4, white).rotation.y = run.rotation.y;
      }
    }
  }

  // Landmarks keep their authored shapes off the module (docs/SHAPE-LANGUAGE.md).
  kit.freeform(() => roundMarket(-80, -40));
  kit.freeform(() => stadium(55, -40));
  mallCluster(40, 75);
  precinct(-188, -40); precinct(-188, 75); precinct(172, -40);
  quarry();
  // Graded ground carries authored walking heights; it stays as authored.
  const disposeGround = kit.freeform(() => addTampinesGround(kit));
  addTampinesSocialDetails(kit);
  cyclePath([[-20, -170], [-20, -60], [-52, 6], [-52, 96], [-20, 150]]);

  // Eco green: rough grassland with scattered scrub, and the range within it.
  box(-188, 0.18, 150, 80, 0.35, 56, lawn);
  for (let x = -228; x <= -212; x += 9) for (let z = 124; z <= 176; z += 9) {
    if ((Math.round(x) + Math.round(z)) % 4) continue;
    for (let r = 0; r < 3; r++) leafShape(blob(x + r * 0.9, 0.9, z, 0.7, 1.8, 0.6, reed));
  }
  for (const z of [-160, -128]) { tree(-206, z, 9, wood, leaf); tree(-170, z + 14, 8, wood, fern); }
  for (const z of [130, 160]) { tree(-222, z, 9, wood, fern); tree(-154, z + 12, 8, wood, leaf); }

  // Town green at the north, and perimeter planting along the outer loop.
  box(-80, 0.18, 158, 110, 0.35, 40, lawn);
  for (const x of [-124, -36]) for (const z of [146, 172]) tree(x, z, 9, wood, leaf);
  for (const z of [150, 168]) { kit.standOn(box(-80, 0.85, z, 3.4, 0.22, 1.2, wood)); }
  for (let x = -210; x <= 210; x += 32) tree(x, -EDGE_Z - 16, 8, wood, leaf);
  for (const x of [-EDGE_X - 16, EDGE_X + 16]) for (let z = -150; z <= 150; z += 28) tree(x, z, 8, wood, fern);

  const pedestrians = ['#e9e7d8', '#6f95a6', '#a8563a', '#8fb6ae'].map(color => mat(color))
    .flatMap((shirt, index) => [walker(-80 + index * 18, 10, shirt, skin, dark), walker(-20, -60 + index * 22, shirt, skin, dark)]);
  const car = kit.car(mat('#8aa0a6'), glass, mat('#dad5c5'), dark);
  const stamps = stampRings(TAMPINES_STAMPS, orange);
  scene.userData.districtFeatures = ['radial-market-roof', 'vented-drum-cap', 'outward-stall-bays', 'integrated-hub-courtyard', 'screened-community-block', 'planted-roof-terraces', 'mall-link-bridges', 'sawtooth-berths', 'hawker-deck-slabs', 'vegetated-quarry-banks', 'cycle-path-run'];
  scene.userData.referenceFeatures = ['hub-exterior-0:sheltered-arrival-columns-and-louvres-only', 'hub-outdoor02-0:terracotta-patchwork-and-colored-slit-windows'];

  // Levolution (docs/LEVOLUTION.md): Roller shutters across the west ground concourse, beside the raised court.
  stageShutters(kit, 'west-concourse-shutters', 6, 24.5, -35);
  const world = withVerticalPlaces(kit.finish({
    car, stamps,
    animate(time: number) {
      pedestrians.forEach((person, index) => {
        if (index % 2) { person.position.z = -80 + ((time * 1.2 + index * 19) % 150); person.rotation.y = Math.PI; }
        else { person.position.x = -110 + ((time * 1.3 + index * 25) % 130); person.rotation.y = -Math.PI / 2; }
      });
    },
  }), [
  {
    "id": "hub-court",
    "name": "Our Tampines Hub court and community concourses",
    "note": "Authored connected playable interior in the existing compressed landmark footprint; not a surveyed interior or newly reference-verified layout.",
    "floors": [
      {
        "id": "community-west",
        "x": 18.5,
        "z": -40,
        "y": 4.8,
        "width": 15.0,
        "depth": 80,
        "color": "#c8bdaa"
      },
      {
        "id": "community-east",
        "x": 91.5,
        "z": -40,
        "y": 4.8,
        "width": 15.0,
        "depth": 80,
        "color": "#c8bdaa"
      },
      {
        "id": "community-north",
        "x": 55,
        "z": -72.0,
        "y": 4.8,
        "width": 58,
        "depth": 16.0,
        "color": "#c8bdaa"
      },
      {
        "id": "community-south",
        "x": 55,
        "z": -8.0,
        "y": 4.8,
        "width": 58,
        "depth": 16.0,
        "color": "#c8bdaa"
      },
      {
        "id": "sports-west",
        "x": 18.5,
        "z": -40,
        "y": 9.6,
        "width": 15.0,
        "depth": 80,
        "color": "#c8bdaa"
      },
      {
        "id": "sports-east",
        "x": 91.5,
        "z": -40,
        "y": 9.6,
        "width": 15.0,
        "depth": 80,
        "color": "#c8bdaa"
      },
      {
        "id": "sports-north",
        "x": 55,
        "z": -72.0,
        "y": 9.6,
        "width": 58,
        "depth": 16.0,
        "color": "#c8bdaa"
      },
      {
        "id": "sports-south",
        "x": 55,
        "z": -8.0,
        "y": 9.6,
        "width": 58,
        "depth": 16.0,
        "color": "#c8bdaa"
      }
    ],
    "connections": [
      {
        "id": "west-court-stair",
        "from": {
          "x": 44,
          "z": -40,
          "y": 0.7
        },
        "to": {
          "x": 26,
          "z": -40,
          "y": 4.8
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "east-court-stair",
        "from": {
          "x": 66,
          "z": -40,
          "y": 0.7
        },
        "to": {
          "x": 84,
          "z": -40,
          "y": 4.8
        },
        "width": 5,
        "stairs": true
      },
      {
        "id": "west-upper-stair",
        "from": {
          "x": 31,
          "z": -64,
          "y": 4.8
        },
        "to": {
          "x": 31,
          "z": -16,
          "y": 9.6
        },
        "width": 4,
        "stairs": true
      },
      {
        "id": "east-upper-stair",
        "from": {
          "x": 79,
          "z": -16,
          "y": 4.8
        },
        "to": {
          "x": 79,
          "z": -64,
          "y": 9.6
        },
        "width": 4,
        "stairs": true
      }
    ],
    "fixtures": [
      {
        "x": 18,
        "z": -70,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -40,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -10,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -70,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -40,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -10,
        "y": 5.45,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -70,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -40,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 18,
        "z": -10,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -70,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -40,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      },
      {
        "x": 92,
        "z": -10,
        "y": 10.25,
        "width": 4,
        "height": 1.3,
        "depth": 2,
        "color": "#a96850",
        "solid": true
      }
    ]
  }
]);
  const dispose = world.dispose;
  world.dispose = () => { disposeGround(); dispose(); };
  return world;
}
