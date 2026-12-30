import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeStaticParts } from './weapon-part-merge';

type Pt = readonly [number, number];
/**
 * The P30, traced from the maker's side photo scaled to its published 181 mm (docs/ARMORY.md, "The P30's shape"). Points are that
 * photo's millimetres: back from the muzzle, up from the foot of the magazine. The bore is at .197, where the game's rounds leave.
 */
const at = (x: number, y: number): [number, number] => [(x - 67) / 1000, y / 1000 + .076];
export const P30_SIGHT_LINE = .2158;

export function buildP30() {
  const id = 'p30-inspired', root = new THREE.Group(); root.name = id;
  // Material names matter: armory-visuals paints skins onto "Polymer".
  const material = (name: string, color: string, roughness: number, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); m.name = name; return m; };
  const steel = material('Metal anodised', '#2b3033', .42, .6), polymer = material('Polymer', '#2a2e30', .78), dark = material('Dark metal', '#15191b', .62, .3);
  const texture = material('Grip texture', '#101314', 1), bright = material('Machined edges', '#6d7679', .4, .7);
  const dot = material('Sight dot', '#e9ece4', .6); dot.emissive.set('#e9ece4'); dot.emissiveIntensity = .35;
  const mesh = (name: string, geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = root) => {
    const part = new THREE.Mesh(geometry, m); part.name = `${id}__${name}`; part.position.set(x, y, z); parent.add(part); return part;
  };
  const box = (name: string, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = steel, parent: THREE.Object3D = root) =>
    mesh(name, new RoundedBoxGeometry(w, h, d, 1, Math.min(.0012, w / 5, h / 5, d / 5)), m, x, y, z, parent);
  // Extrusions are mapped in metres; a skin's pattern is drawn for a part-sized square.
  const spread = (geometry: THREE.BufferGeometry) => { const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6); return geometry; };
  /** A side outline in the photo's millimetres, extruded `width` across the gun with rounded edges. `x` sets it off to one side. */
  const side = (name: string, points: readonly Pt[], width: number, m: THREE.Material, { hole, round = Math.min(.003, width / 5), x = 0, parent = root }: { hole?: readonly Pt[]; round?: number; x?: number; parent?: THREE.Object3D } = {}) => {
    const flat = (list: readonly Pt[]) => list.map(([px, py]) => new THREE.Vector2(...at(px, py)));
    const shape = new THREE.Shape(flat(points)); shape.closePath();
    if (hole) { const path = new THREE.Path(flat(hole)); path.closePath(); shape.holes.push(path); }
    const depth = width - round * 2, geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: round * .4, bevelThickness: round, bevelSegments: 3, steps: 1 });
    geometry.rotateY(-Math.PI / 2); geometry.translate(depth / 2 + x, 0, 0);
    return mesh(name, spread(geometry), m, 0, 0, 0, parent);
  };
  /**
   * A grip, rounded front to back. Rows give a height, the front and rear edges there and the half-width; `from` and `to` take
   * only part of the way round (0 is the front strap, 1 the backstrap), standing `lift` proud, for a panel let into it.
   */
  const grip = (name: string, rows: readonly (readonly [number, number, number, number])[], m: THREE.Material, from = 0, to = 1, lift = 0, mirror = false) => {
    const whole = from === 0 && to === 1, turns = whole ? 28 : 12, positions: number[] = [], uvs: number[] = [], index: number[] = [];
    const bend = (v: number) => Math.sign(v) * Math.abs(v) ** .86;
    for (const [y, front, back, half] of rows) for (let i = 0; i <= turns; i++) {
      const a = whole ? i / turns * Math.PI * 2 : (from + (to - from) * i / turns) * Math.PI, sx = bend(Math.sin(a)) * (mirror ? -1 : 1), cz = bend(Math.cos(a));
      const [z, up] = at((front + back) / 2 - cz * ((back - front) / 2 + lift * 1000), y);
      positions.push(sx * (half + lift), up, z); uvs.push(i / turns * .35, y / 160);
    }
    const n = turns + 1;
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < turns; i++) { const a = r * n + i, b = a + 1, c = a + n, d = c + 1; index.push(...(mirror ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
    if (whole) for (const [r, flip] of [[0, false], [rows.length - 1, true]] as const) for (let i = 1; i < turns - 1; i++) index.push(...(flip ? [r * n, r * n + i, r * n + i + 1] : [r * n, r * n + i + 1, r * n + i]));
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index); geometry.computeVertexNormals(); return mesh(name, geometry, m);
  };
  const socket = (name: string, x: number, y: number, z: number) => { const node = new THREE.Object3D(); node.name = `${id}__socket_${name}`; node.position.set(x, y, z); root.add(node); };

  // Slide: a bevelled bar whose nose is undercut and whose tail slopes. It, its serrations and both sights travel together when
  // it is racked; the hand clasps it by its bounds.
  const section: Pt[] = [[-.0137, 107.3], [.0137, 107.3], [.0140, 109], [.0140, 113.6], [.0140, 129.5], [.0088, 136], [-.0088, 136], [-.0140, 129.5], [-.0140, 113.6], [-.0140, 109]];
  const slideGeometry = new THREE.ExtrudeGeometry(new THREE.Shape(section.map(([x, y]) => new THREE.Vector2(x, y / 1000))), { depth: 1, bevelEnabled: false, steps: 1 });
  const ends = (y: number): [number, number] => [y > 113.5 ? Math.max(.4, (y - 129.5) * .5) : 7.6 - (y - 107.3) * .9, y > 130 ? 171.3 - (y - 130) * 2.2 : 176.2 - (y - 109) * .24];
  const p = slideGeometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) * 1000, [front, back] = ends(y), [z, up] = at(p.getZ(i) < .5 ? front : back, y); p.setXYZ(i, p.getX(i), up, z); }
  slideGeometry.computeVertexNormals(); const [, middle] = at(0, 121.6), centre = (at(0, 0)[0] + at(176, 0)[0]) / 2;
  slideGeometry.translate(0, -middle, -centre); const slide = mesh('slide', spread(slideGeometry), steel, 0, middle, centre);
  const onSlide = (x: number, y: number) => { const [z, up] = at(x, y); return [up - middle, z - centre] as const; };
  const [portY, portZ] = onSlide(83, 131.4);
  box('ejection-port', .0205, .0098, .0300, .0040, portY, portZ, dark, slide); box('barrel-hood', .0150, .0098, .0270, .0066, portY - .0008, portZ, bright, slide);
  const [hookY, hookZ] = onSlide(107, 126); box('extractor', .0008, .0040, .0180, .0141, hookY, hookZ, dark, slide);
  for (const [count, first, gap, low, high] of [[7, 13.5, 4.1, 116, 127.5], [9, 126, 4.6, 110.5, 127.5]] as const) for (let i = 0; i < count; i++) for (const s of [-1, 1]) {
    const [z, up] = at(first + i * gap, (low + high) / 2), cut = box('slide-serration', .0012, (high - low) / 1000, .0016, s * .0138, up, z, dark); cut.rotation.x = -.16;
  }
  side('rear-sight', [[143.5, 135.2], [154.5, 138.4], [162.8, 139.4], [164.6, 137.6], [168.6, 132.5], [168.6, 131.5], [143.5, 131.5]], .0205, dark, { round: .001 });
  for (const x of [-.0058, .0058]) { const [z, up] = at(163.2, 139.2), post = box('rear-sight', .0072, .0052, .0045, x, up, z, dark); mesh('sight-dot', new THREE.CircleGeometry(.00095, 12), dot, x < 0 ? .0008 : -.0008, .0002, .00235, post); }
  side('front-sight', [[6.6, 135.5], [9.3, 139.6], [15.2, 139.9], [17.2, 135.5]], .0042, dark, { round: .0006 });
  { const [z, up] = at(15.9, 138.6); mesh('sight-dot', new THREE.CircleGeometry(.0010, 12), dot, 0, up, z + .0003); }
  const [nose] = at(0, 0), muzzle = mesh('muzzle', new THREE.LatheGeometry([[.0046, -.006], [.0071, -.006], [.0076, -.0055], [.0076, .006], [.0046, .006], [.0046, -.006]].map(([r, v]) => new THREE.Vector2(r, v)), 24), bright, 0, .197, nose + .0052);
  muzzle.rotation.x = Math.PI / 2; mesh('bore', new THREE.CircleGeometry(.0046, 18), dark, 0, .197, nose - .0002).rotation.y = Math.PI;
  mesh('spring-rod', new THREE.CylinderGeometry(.0038, .0038, .004, 16), dark, 0, at(0, 111.4)[1], at(7.4, 0)[0]).rotation.x = Math.PI / 2;

  // Frame: dust cover with its accessory rail, the body behind it and the tang.
  side('frame', [[4.2, 107.2], [3.7, 104], [5.7, 100.5], [7, 95.9], [10, 93.4], [11.7, 93.4], [13, 95.9], [16.4, 96.1], [17.2, 93.6], [21.6, 93.5], [21.8, 95.9], [26.4, 96.2], [27.3, 93.6], [31.8, 93.7], [32.5, 96.2], [36.7, 96.2], [37.4, 93.7], [41.8, 93.6], [42.4, 96.2], [46.8, 96.3], [47.6, 93.7],
    [58, 93.4], [101.6, 93.3], [104, 91.2], [106.6, 87.4], [163, 87.4], [166.2, 91.7], [176, 95.8], [178, 98.6], [178.2, 107.2]], .0276, polymer, { round: .0022 });
  for (const s of [-1, 1]) { side('rail-groove', [[8, 99.4], [55, 99.4], [57, 101.4], [55, 103.4], [8, 103.4]], .0012, dark, { round: .0003, x: s * .0137 }); side('tang-pin', [[151.3, 104.6], [152.8, 105.2], [154.3, 104.6], [154.9, 103.1], [154.3, 101.6], [152.8, 101], [151.3, 101.6], [150.7, 103.1]], .0012, dark, { round: .0003, x: s * .0137 }); }
  side('trigger-guard', [[54, 95.5], [55, 93.3], [58.7, 90.8], [60.3, 87.3], [59.8, 77.9], [58, 70.4], [58.2, 67.8], [58.9, 66.7], [71.5, 63.9], [87.7, 63.1], [96.9, 63.7], [108.5, 65.4], [116, 64], [116, 95.5]], .0128, polymer,
    { round: .002, hole: [[63.7, 90], [63.7, 73.7], [64.1, 71.9], [65.4, 70.5], [67.8, 69.7], [72.8, 69.2], [82.6, 70], [93.6, 69.5], [99.8, 70], [103.6, 71.2], [105.3, 72.9], [108.3, 79.2], [108.7, 82.1], [106.8, 88], [103.7, 91.9], [101.6, 93.3], [67.4, 93.8], [64.8, 92.4]] });
  side('trigger', [[94.6, 95.5], [92.6, 90], [92.7, 84.6], [90.8, 79], [88.5, 76.2], [86.2, 74.5], [80.1, 72.2], [76.3, 72.2], [75.7, 73.3], [82.8, 76.8], [85.1, 78.6], [86.7, 80.9], [88, 85.4], [87.6, 90], [86.6, 95.5]], .0075, dark, { round: .0014 });
  side('hammer', [[168, 129.5], [173.1, 129.1], [175.7, 124], [175.9, 122.4], [174.6, 120.4], [174.4, 117.6], [168, 117]], .0072, dark, { round: .001 });
  for (const s of [-1, 1]) {
    side('slide-release', [[78.2, 101.2], [79.2, 104.6], [81.6, 106.6], [84.2, 106.4], [105, 102.6], [109, 102.9], [112.6, 106.4], [113.2, 100.2], [106, 99], [84, 97.8], [80, 98.8]], .0016, dark, { round: .0005, x: s * .0146 });
    side('slide-release', [[114.4, 99.4], [114.8, 104.6], [135.2, 105.4], [137.2, 99.4]], .0032, dark, { round: .0008, x: s * .0149 });
    side('takedown-lever', [[66.4, 97.6], [66.4, 102.8], [71.6, 102.8], [71.6, 97.6]], .001, dark, { round: .0003, x: s * .0138 });
    side('magazine-release', [[96.8, 67.4], [98.6, 70], [106.4, 70.6], [109.4, 76.6], [111.4, 71], [110.6, 66.8]], .0022, dark, { round: .0006, x: s * .0074 });
  }
  // Grip: three finger grooves in front, a palm swell behind, and the pebbled panels let into it.
  const rows = [[94, 103, 165, .0134], [88, 106.4, 162, .0136], [80, 108.6, 160.3, .0141], [72, 110.6, 161.6, .0147], [65, 112.8, 164.4, .0155], [60.5, 116.4, 166.6, .0160], [55, 118.4, 169.4, .0164], [48, 118.4, 173.0, .0164], [44, 120.6, 174.8, .0166], [39.5, 122.4, 176.4, .0168],
    [34, 123.5, 178.1, .0168], [29.5, 124, 179.2, .0168], [25, 127.2, 180.1, .0168], [20.5, 128.9, 180.7, .0167], [16.4, 129.1, 180.9, .0165], [12, 127.8, 181, .0163], [8.6, 125.7, 180.7, .0161], [5, 127.4, 178, .0157]] as const;
  grip('grip', rows, polymer);
  const band = (top: number, low: number) => { const edge = (y: number) => { const i = Math.max(1, rows.findIndex(row => row[0] <= y)), a = rows[i - 1], b = rows[i], t = (a[0] - y) / (a[0] - b[0]); return [y, ...[1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t)] as unknown as readonly [number, number, number, number]; }; return [edge(top), ...rows.filter(row => row[0] < top && row[0] > low), edge(low)]; };
  for (const mirror of [false, true]) {
    for (const [top, low] of [[71, 52], [49, 33], [30, 23]] as const) grip('grip-panel', band(top, low), texture, .38, .68, .0004, mirror);
    for (const [top, low] of [[62, 47], [42.5, 29], [24, 12]] as const) grip('grip-panel', band(top, low), texture, 0, .31, .0004, mirror);
    for (const [top, low] of [[80, 63], [60, 43], [40, 13]] as const) grip('grip-panel', band(top, low), texture, .755, 1, .0004, mirror);
  }
  // Base plate and a steel body hidden up the grip, on the grip's rake while the plate sits level, so what leaves the well is a whole magazine.
  const plate = new RoundedBoxGeometry(.030, .0072, .044, 2, .0022); plate.rotateX(.19);
  const [footZ, footY] = at(151, 3.4), magazine = mesh('magazine', plate, dark, 0, footY, footZ); magazine.rotation.x = -.19;
  mesh('magazine-body', new RoundedBoxGeometry(.0215, .104, .033, 3, .0075), steel, 0, .053, 0, magazine);
  mergeStaticParts(root);
  socket('muzzle', 0, .197, nose); socket('eject', .018, at(0, 131)[1], at(83, 0)[0]);
  root.userData.weaponHands = { right: [.0215, .103, .080], support: [-.0240, .094, .064], magazine: [-.021, .092, .092] };
  return root;
}
