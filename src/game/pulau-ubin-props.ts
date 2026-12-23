import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SceneKit } from './scene-kit';
import { leafShape } from './tree-wind';
import { ubinGroundHeight as ground } from './pulau-ubin-ground';

/**
 * What Pulau Ubin is built from: walls, roofs and furniture that can be turned any way, each with its own collision.
 * A frame is a floor with a front: `u` runs along it, `v` towards the front, and `yaw` turns the front from +z.
 */
export interface Frame { x: number; z: number; yaw: number; y: number }
/** An opening in a wall: its middle along the wall, its width, and a door, an open window, a glazed one or a shop's glass. */
export type Opening = readonly [at: number, width: number, kind: 'door' | 'window' | 'glass' | 'shop' | 'bay'];
export const hash = (x: number, z: number, salt = 0) => { const n = Math.sin(x * 127.1 + z * 311.7 + salt * 74.7) * 43758.5453; return n - Math.floor(n); };
/** An item of a list by a number that may be less than nothing. */
export const pick = <T,>(list: readonly T[], n: number) => list[(Math.floor(n) % list.length + list.length) % list.length];
interface Overhead { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number; footprint?: { x: number; z: number }[]; supportsTop?: boolean }

export function createUbinKit(k: SceneKit) {
  const { scene, mat, box, cylinder, blob } = k, over = (scene.userData.traversalObstacles ??= []) as Overhead[];
  const M = {
    timber: mat('#7d6148'), dark: mat('#4f4036'), pale: mat('#c2ae8c'), plank: mat('#a98d69'), iron: mat('#454b48', .6, .3), steel: mat('#a9b1b0', .4, .5), zinc: mat('#9ba09c', .55, .35), rust: mat('#8f6048', .8, .1),
    cream: mat('#e8dfc8'), white: mat('#ece7da'), sky: mat('#8fb0b4'), mint: mat('#a3bda1'), ochre: mat('#d0a95f'), rose: mat('#c58d7a'), tile: mat('#8c5742'), slate: mat('#5b5f5d'), concrete: mat('#b5b0a3'), red: mat('#a83f35'), green: mat('#3f6b53'), blue: mat('#3f6484'), gold: mat('#cda24a'), orange: mat('#c97a3a'), plastic: mat('#c4473c'), tarp: mat('#4a7ba0'), soil: mat('#6b5440'), clay: mat('#a5694c'),
    granite: mat('#a19d92'), grey: mat('#88867d'), stained: mat('#8d8270'), wet: mat('#6f6e67'), net: mat('#5f7f74'), straw: mat('#b9a77b'), black: mat('#33363a'),
  };
  const leaves = [mat('#4d7c3c'), mat('#6c9445'), mat('#3e6b37')], bloom = [mat('#c55f8e'), mat('#e2b740'), mat('#d4604a'), mat('#e9e2d2')], reeds = mat('#7f8d4b');
  for (const m of [...leaves, ...bloom, reeds]) m.userData.visualCover = true;
  const glass = mat('#a9c7c5', .15, .1); glass.transparent = true; glass.opacity = .42;
  const pane = mat('#5d7672', .3, .1); pane.userData.nightWindow = true;
  const lit = mat('#f3dfa6'); lit.emissive.set('#e8b95c'); lit.emissiveIntensity = .7;
  const shops = ([['bicycles'], ['provisionShop'], ['kopitiam']] as const).map(names => { const m = mat('#5d7b80', .24, .25); m.userData.nightShopWindow = [...names]; return m; });
  const boulder = k.geo(new THREE.IcosahedronGeometry(1, 1)), prism = k.geo(new THREE.CylinderGeometry(1, 1, 1, 3, 1));
  // A gable: a triangle a metre wide and a metre high, a metre thick.
  const gableShape = new THREE.Shape(); gableShape.moveTo(-.5, 0); gableShape.lineTo(.5, 0); gableShape.lineTo(0, 1); gableShape.closePath();
  const gable = k.geo(new THREE.ExtrudeGeometry(gableShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5));
  // A sampan's hull, pointed at one end, and its floor.
  const hullShape = new THREE.Shape(); hullShape.moveTo(-.5, -.42); hullShape.lineTo(.25, -.5); hullShape.quadraticCurveTo(.4, -.36, .5, 0); hullShape.quadraticCurveTo(.4, .36, .25, .5); hullShape.lineTo(-.5, .42); hullShape.closePath();
  const hull = k.geo(new THREE.ExtrudeGeometry(hullShape, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2));
  const wheels = k.geo(mergeGeometries([-.52, .52].map(u => new THREE.TorusGeometry(.33, .035, 5, 14).translate(u, .36, 0)), false)!);
  const rod = (a: readonly [number, number, number], b: readonly [number, number, number], r = .025) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize())); return g.translate(...p.add(q).multiplyScalar(.5).toArray()); };
  const bicycleFrame = k.geo(mergeGeometries([rod([-.52, .36, 0], [-.15, .4, 0]), rod([-.52, .36, 0], [-.22, .78, 0]), rod([-.15, .4, 0], [-.26, .92, 0]), rod([-.15, .4, 0], [.36, .76, 0]), rod([-.23, .8, 0], [.36, .8, 0]), rod([.52, .36, 0], [.34, .98, 0]), rod([.34, .98, -.27], [.34, .98, .27]), rod([-.36, .94, 0], [-.12, .94, 0], .07)], false)!);

  const extent = (x: number, z: number, w: number, d: number, yaw: number) => {
    if (!yaw) return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
    const c = Math.cos(yaw), s = Math.sin(yaw), footprint = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => ({ x: x + u * c + v * s, z: z - u * s + v * c }));
    return { minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), footprint };
  };
  /** Stops a walker from `y0` to `y1`, and holds up whoever jumps onto it unless `top` is false. Upstairs, `loft` keeps it off the floor below. */
  const stop = (x: number, z: number, w: number, d: number, y0: number, y1: number, yaw = 0, loft = false, top = true) => { (loft ? over : k.obstacles).push({ ...extent(x, z, w, d, yaw), minY: y0, maxY: y1, ...(top ? { supportsTop: true } : {}) }); };
  const piece = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material, yaw = 0, shadow = false) => k.freeform(() => { const mesh = box(x, y, z, w, h, d, m, scene, shadow); if (yaw) mesh.rotation.y = yaw; return mesh; });
  const round = (x: number, y: number, z: number, r: number, h: number, m: THREE.Material) => k.freeform(() => cylinder(x, y, z, r, h, m));
  const spot = (x: number, z: number, yaw: number, u: number, v: number) => [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)] as const;
  const beam = (a: readonly [number, number, number], b: readonly [number, number, number], r: number, m: THREE.Material) => k.freeform(() => k.beam(new THREE.Vector3(...a), new THREE.Vector3(...b), r, m));
  const mesh = (geometry: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) => { const made = new THREE.Mesh(geometry, m); made.position.set(x, y, z); made.scale.set(w, h, d); made.rotation.y = yaw; made.castShadow = made.receiveShadow = true; scene.add(made); return made; };
  const post = (x: number, z: number, base: number, height: number, size: number, m: THREE.Material, loft = false) => { piece(x, base + height / 2 - .2, z, size, height + .4, size, m, 0, true); stop(x, z, size, size, base - .4, base + height, 0, loft, false); };

  /** The pieces of one frame, placed by `u` along it, `h` up from its floor and `v` towards its front. */
  function frame(f: Frame) {
    const at = (u: number, v: number) => spot(f.x, f.z, f.yaw, u, v);
    const put = (u: number, h: number, v: number, w: number, tall: number, d: number, m: THREE.Material, shadow = false, turn = 0) => { const [x, z] = at(u, v); return piece(x, f.y + h, z, w, tall, d, m, f.yaw + turn, shadow); };
    const bar = (u: number, v: number, w: number, d: number, h0: number, h1: number, loft = false, top = true, turn = 0) => { const [x, z] = at(u, v); stop(x, z, w, d, f.y + h0, f.y + h1, f.yaw + turn, loft, top); };
    /** Something standing on the floor that stops a round and can be climbed on. */
    const thing = (u: number, v: number, w: number, h: number, d: number, m: THREE.Material, lift = 0, loft = false, turn = 0) => { const mesh = put(u, lift + h / 2, v, w, h, d, m, true, turn); bar(u, v, w, d, lift - .1, lift + h, loft, true, turn); return mesh; };
    const pole = (u: number, v: number, h: number, size: number, m: THREE.Material, lift = 0, loft = false) => { const [x, z] = at(u, v); post(x, z, f.y + lift, h, size, m, loft); };
    /** A wall along the frame (`u`) or across it (`v`), with its openings; a window's sill can be shot over. */
    function wall(axis: 'u' | 'v', fixed: number, from: number, to: number, height: number, m: THREE.Material, openings: readonly Opening[] = [], lift = 0, loft = false, thick = .24, shop: THREE.Material = pane) {
      const lay = (a: number, b: number, h0: number, h1: number, material = m, t = thick) => { if (b - a > .05 && h1 - h0 > .02) { if (axis === 'u') put((a + b) / 2, lift + (h0 + h1) / 2, fixed, b - a, h1 - h0, t, material, true); else put(fixed, lift + (h0 + h1) / 2, (a + b) / 2, t, h1 - h0, b - a, material, true); } };
      const shut = (a: number, b: number, h: number, top = false) => { if (axis === 'u') bar((a + b) / 2, fixed, b - a, thick, lift - .3, lift + h, loft, top); else bar(fixed, (a + b) / 2, thick, b - a, lift - .3, lift + h, loft, top); };
      let u = from;
      for (const [c, w, kind] of [...openings].sort((a, b) => a[0] - b[0])) {
        const a = Math.max(from, c - w / 2), b = Math.min(to, c + w / 2), head = Math.min(height, kind === 'bay' ? 2.7 : 2.4);
        if (a - u > .05) { lay(u, a, 0, height); shut(u, a, height); }
        lay(a, b, head, height);
        if (kind === 'window') { lay(a, b, 0, 1); shut(a, b, 1, true); if (hash(c, fixed, 3) < .6) for (const side of [-1, 1]) { const e = side < 0 ? a - .22 : b + .22; if (e > from && e < to) lay(e - .2, e + .2, 1, 2.3, M.green, thick + .1); } }
        if (kind === 'glass' || kind === 'shop') { lay(a, b, 0, .6); lay(a, b, .6, head, kind === 'shop' ? shop : pane, .1); shut(a, b, height); }
        u = b;
      }
      if (to - u > .05) { lay(u, to, 0, height); shut(u, to, height); }
    }
    /** Two slopes meeting at a ridge along `u` (or along `v`), over a footprint, with the gables closed in `ends`. */
    function pitched(u: number, v: number, w: number, d: number, eaves: number, rise: number, m: THREE.Material, options: { overhang?: number; along?: 'u' | 'v'; ends?: THREE.Material } = {}) {
      const alongU = (options.along ?? (w >= d ? 'u' : 'v')) === 'u', overhang = options.overhang ?? .9, span = (alongU ? d : w) / 2 + overhang, length = (alongU ? w : d) + overhang * 2, angle = Math.atan2(rise, span), run = Math.hypot(span, rise) + .08;
      for (const side of [-1, 1]) {
        const slope = put(u + (alongU ? 0 : side * span / 2), eaves + rise / 2, v + (alongU ? side * span / 2 : 0), alongU ? length : run, .16, alongU ? run : length, m, true); slope.rotation.order = 'YXZ';
        if (alongU) slope.rotation.x = side * angle; else slope.rotation.z = -side * angle;
      }
      put(u, eaves + rise + .06, v, alongU ? length : .4, .14, alongU ? .4 : length, m);
      if (options.ends) for (const side of [-1, 1]) { const reach = (alongU ? w : d) / 2 - .12, h = rise * (span - overhang) / span, [x, z] = at(u + (alongU ? side * reach : 0), v + (alongU ? 0 : side * reach)); mesh(gable, options.ends, x, f.y + eaves + rise - h - .04, z, (alongU ? d : w), h, .2, f.yaw + (alongU ? Math.PI / 2 : 0)); }
      const [x, z] = at(u, v); over.push({ ...extent(x, z, w + overhang * 1.6, d + overhang * 1.6, f.yaw), minY: f.y + eaves, maxY: f.y + eaves + rise });
    }
    /** A single slope of zinc, from `high` at the back (`v - d / 2`) down to `low` at the front. */
    function lean(u: number, v: number, w: number, d: number, high: number, low: number, m: THREE.Material) {
      const slope = put(u, (high + low) / 2, v, w, .12, Math.hypot(d, high - low), m, true); slope.rotation.order = 'YXZ'; slope.rotation.x = Math.atan2(high - low, d);
      const [x, z] = at(u, v); over.push({ ...extent(x, z, w, d, f.yaw), minY: f.y + low, maxY: f.y + high });
    }
    return { ...f, at, put, bar, thing, pole, wall, pitched, lean };
  }
  const on = (x: number, z: number, yaw = 0, y = ground(x, z)) => frame({ x, z, yaw, y });

  // Furniture: each stands on the ground (or the floor) where it is put.
  /** Bicycles on their stands in a row, handlebar to handlebar. */
  function bicycles(x: number, z: number, yaw: number, n: number, y = ground(x, z), loft = false) {
    const f = on(x, z, yaw, y), paint = [M.red, M.blue, M.green, M.ochre, M.orange, M.black];
    for (let i = 0; i < n; i++) { const [px, pz] = f.at((i - (n - 1) / 2) * .72, (hash(i, x) - .5) * .16), lean = (hash(i, z, 2) - .5) * .1; for (const [g, m] of [[wheels, M.black], [bicycleFrame, pick(paint, Math.floor(hash(i, x, 4) * 6))]] as const) { const made = mesh(g, m, px, y, pz, 1, 1, 1, yaw + Math.PI / 2 + lean); made.castShadow = false; } }
    f.put(0, .52, .5, n * .72, .06, .06, M.steel); for (const s of [-1, 1]) f.put(s * n * .35, .26, .5, .06, .56, .06, M.steel);
    f.bar(0, 0, n * .72, 1.5, -.2, .92, loft);
  }
  /** One left leaning or lying about, which stops nothing. */
  function bicycle(x: number, z: number, yaw: number, y = ground(x, z)) { const paint = pick([M.red, M.blue, M.green, M.orange], Math.floor(hash(x, z) * 4)); for (const [g, m] of [[wheels, M.black], [bicycleFrame, paint]] as const) { const made = mesh(g, m, x, y, z, 1, 1, 1, yaw); made.rotation.order = 'YXZ'; made.rotation.x = .12; made.castShadow = false; } }
  /** A round table with plastic stools about it. */
  function table(x: number, z: number, y = ground(x, z), loft = false, colour = M.plastic) {
    round(x, y + .73, z, .62, .07, M.white); round(x, y + .35, z, .07, .74, M.steel);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + hash(x, z) * 2, px = x + Math.cos(a) * 1.02, pz = z + Math.sin(a) * 1.02; round(px, y + .22, pz, .19, .46, colour); }
    stop(x, z, 1.5, 1.5, y - .2, y + .77, 0, loft);
  }
  function bench(x: number, z: number, yaw = 0, y = ground(x, z), loft = false) {
    const f = on(x, z, yaw, y); f.put(0, .43, 0, 1.9, .09, .5, M.plank); for (const u of [-.7, .7]) f.put(u, .16, 0, .14, .46, .44, M.concrete); f.put(0, .75, -.24, 1.9, .32, .07, M.plank); for (const u of [-.8, .8]) f.put(u, .6, -.24, .07, .4, .07, M.dark); f.bar(0, 0, 1.9, .6, -.3, .5, loft);
  }
  function bin(x: number, z: number, y = ground(x, z)) { round(x, y + .42, z, .28, 1, M.green); round(x, y + .95, z, .31, .1, M.black); stop(x, z, .55, .55, y - .3, y + 1); }
  /** A stack of drinks crates, fish boxes or gas cylinders: chest high at the most. */
  function crates(x: number, z: number, yaw = 0, n = 5, y = ground(x, z), loft = false) {
    const f = on(x, z, yaw, y), paint = [M.plastic, M.tarp, M.ochre, M.green]; let i = 0;
    for (const [u, layers] of [[-.62, n > 3 ? 4 : 2], [0, n > 4 ? 3 : 2], [.62, n > 5 ? 4 : 1]] as const) { for (let h = 0; h < layers; h++) f.put(u + (hash(x, h, i) - .5) * .06, .15 + h * .3, (hash(z, h, i) - .5) * .08, .56, .28, .42, pick(paint, Math.floor(hash(x + i, h) * 4)), h === layers - 1); f.bar(u, 0, .6, .5, -.2, layers * .3, loft); i++; }
  }
  /** Oil drums and gas cylinders stood together. */
  function drums(x: number, z: number, n = 3, y = ground(x, z)) { for (let i = 0; i < n; i++) { const a = i * 2.3 + hash(x, z) * 3, r = i ? .62 : 0, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; round(px, y + .42, pz, .3, 1, pick([M.blue, M.rust, M.green], Math.floor(hash(px, pz) * 3))); round(px, y + .92, pz, .27, .04, M.iron); } stop(x, z, n > 1 ? 1.5 : .62, n > 2 ? 1.5 : .62, y - .2, y + .93); }
  /** A generator in its zinc box, with the exhaust. */
  function generator(x: number, z: number, yaw = 0) { const f = on(x, z, yaw); f.thing(0, 0, 1.9, 1.15, 1, M.green); f.put(0, .7, .52, 1.3, .5, .04, M.iron); f.put(.6, 1.5, 0, .1, .8, .1, M.rust); f.put(0, 1.2, 0, 2.1, .08, 1.2, M.zinc); drums(...f.at(1.7, .1), 1); }
  /** A water tank up on a timber stand. */
  function tank(x: number, z: number, yaw = 0) { const f = on(x, z, yaw); for (const u of [-.75, .75]) for (const v of [-.75, .75]) f.pole(u, v, 2, .16, M.timber); f.put(0, 2.06, 0, 2, .12, 2, M.plank); round(x, f.y + 2.85, z, .82, 1.45, M.steel); round(x, f.y + 3.62, z, .5, .1, M.blue); over.push({ ...extent(x, z, 1.8, 1.8, 0), minY: f.y + 2, maxY: f.y + 3.6 }); f.thing(0, 0, 1.2, .7, .5, M.clay); }
  /** Washing on a line between two posts. Cloth hides and stops nothing. */
  function washing(x: number, z: number, yaw = 0, length = 5) {
    const f = on(x, z, yaw); for (const s of [-1, 1]) f.pole(s * length / 2, 0, 2.1, .1, M.timber); f.put(0, 1.95, 0, length, .025, .025, M.iron);
    for (let i = 0; i < Math.floor(length / .85); i++) { const u = -length / 2 + .7 + i * .85; if (hash(x, i, 6) < .18) continue; const drop = .6 + hash(z, i, 6) * .7; f.put(u, 1.93 - drop / 2, 0, .62, drop, .03, pick([M.white, M.sky, M.rose, M.ochre, M.blue], Math.floor(hash(x, i, 7) * 5))); }
  }
  /** A well: a round of concrete with a bucket on a beam. */
  function well(x: number, z: number) { const y = ground(x, z); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; piece(x + Math.cos(a) * .82, y + .35, z + Math.sin(a) * .82, .2, 1.1, .74, M.concrete, -a, true); } round(x, y + .3, z, .74, .3, M.wet); for (const s of [-1, 1]) piece(x + s * 1.02, y + 1, z, .12, 2, .12, M.timber); piece(x, y + 2, z, 2.3, .12, .12, M.timber); round(x, y + 1.25, z, .16, .3, M.zinc); piece(x, y + 1.7, z, .02, .7, .02, M.straw); stop(x, z, 1.9, 1.9, y - .3, y + .9); }
  /** A boat drawn up on blocks, or lying at a mooring when `afloat` gives its waterline. */
  function boat(x: number, z: number, yaw: number, length = 5, afloat?: number, paint = pick([M.blue, M.green, M.ochre, M.rose], Math.floor(hash(x, z, 8) * 4))) {
    const y = afloat ?? ground(x, z), w = length * .3; mesh(hull, paint, x, y + (afloat === undefined ? .22 : -.3), z, length, .62, w, yaw); mesh(hull, M.dark, x, y + (afloat === undefined ? .8 : .287), z, length * .9, .05, w * .82, yaw);
    const f = frame({ x, z, yaw, y: y + (afloat === undefined ? .22 : -.3) }); for (const u of [-.3, .05]) f.put(length * u, .653, 0, .3, .06, w * .9, M.plank);
    if (afloat === undefined) { for (const u of [-.3, .25]) f.put(length * u, -.12, 0, .2, .3, w * 1.1, M.timber); f.bar(-length * .06, 0, length * .86, w * .9, -.4, .66); }
  }
  /** Crab traps and fish pots heaped together, and nets on a rail. */
  function traps(x: number, z: number, yaw = 0) { const f = on(x, z, yaw); for (const [u, h, v] of [[-.7, 0, 0], [.1, 0, .1], [-.3, .5, 0], [.8, 0, -.1]] as const) { f.put(u, h + .25, v, .72, .48, .6, M.net); f.put(u, h + .5, v, .76, .04, .64, M.rust); f.put(u, h + .02, v, .76, .04, .64, M.rust); } f.bar(0, 0, 2.3, .8, -.2, .74); }
  function nets(x: number, z: number, yaw = 0, length = 4) { const f = on(x, z, yaw); for (const s of [-1, 0, 1]) f.pole(s * length / 2, 0, 1.5, .1, M.timber); f.put(0, 1.5, 0, length + .3, .08, .08, M.timber); for (let u = -length / 2 + .35; u < length / 2; u += .7) f.put(u, .95 - hash(x, u) * .15, 0, .6, 1.05 + hash(x, u) * .3, .1 + hash(z, u) * .12, M.net); }
  /** A board under a little roof: a map or a word about the place. */
  function board(x: number, z: number, yaw = 0, y = ground(x, z)) { const f = on(x, z, yaw, y); for (const u of [-1, 1]) f.put(u, .95, 0, .14, 2.2, .14, M.timber); f.put(0, 1.35, 0, 2, 1.1, .1, M.green); f.put(0, 1.35, .07, 1.7, .85, .04, M.cream); f.put(-.3, 1.4, .1, .8, .5, .02, leaves[1]); f.put(0, 2.12, 0, 2.5, .1, .7, M.rust); f.bar(0, 0, 2.2, .3, -.3, 2.1, false, false); }
  /** A finger post at a fork. */
  function finger(x: number, z: number, yaws: readonly number[]) { const y = ground(x, z); piece(x, y + 1.1, z, .14, 2.4, .14, M.timber); yaws.forEach((yaw, i) => { const [px, pz] = spot(x, z, yaw, .62, 0); piece(px, y + 2.05 - i * .3, pz, 1.2, .22, .06, M.green, yaw); }); stop(x, z, .24, .24, y - .3, y + 2.2, 0, false, false); }
  /** A lamp on a timber pole, as strung along the village and its lanes. */
  function lamp(x: number, z: number, yaw = 0) { const f = on(x, z, yaw); f.pole(0, 0, 4.4, .16, M.timber); f.put(0, 4.2, .45, .06, .06, .9, M.iron); const [px, pz] = f.at(0, .85); round(px, f.y + 4.1, pz, .26, .1, M.green); round(px, f.y + 3.98, pz, .11, .16, lit); }
  /** A lifebuoy on its post. */
  function buoy(x: number, z: number, yaw = 0, y = ground(x, z)) { const f = on(x, z, yaw, y); f.put(0, .7, 0, .1, 1.5, .1, M.white); f.put(0, 1.25, .06, .7, .7, .08, M.orange); f.put(0, 1.25, .11, .34, .34, .04, M.white); stop(x, z, .24, .24, y - .2, y + 1.5, 0, false, false); }
  /** A parked van, the island's taxi. */
  function van(x: number, z: number, yaw: number, paint: THREE.Material = M.white) {
    const f = on(x, z, yaw); f.put(0, .72, 0, 4.3, .8, 1.75, paint, true); f.put(-.25, 1.5, 0, 3.5, .85, 1.65, paint, true); for (const s of [-1, 1]) f.put(-.35, 1.52, s * .84, 2.9, .5, .02, M.slate); const wind = f.put(1.56, 1.45, 0, .5, .62, 1.5, M.slate); wind.rotation.order = 'YXZ'; wind.rotation.z = .5;
    for (const u of [-1.4, 1.4]) for (const v of [-.8, .8]) { const [px, pz] = f.at(u, v), wheel = round(px, f.y + .33, pz, .33, .2, M.black); wheel.rotation.order = 'YXZ'; wheel.rotation.set(Math.PI / 2, yaw, 0); }
    f.put(2.16, .55, 0, .06, .2, 1.4, M.iron); for (const s of [-1, 1]) f.put(2.17, .85, s * .62, .04, .16, .28, M.cream); f.bar(-.05, 0, 4.3, 1.75, -.2, 1.92, false, true);
  }
  /** A handcart or a trishaw's box on two wheels. */
  function cart(x: number, z: number, yaw: number) { const f = on(x, z, yaw); f.put(0, .68, 0, 1.9, .5, 1, M.timber, true); f.put(0, .96, 0, 1.7, .16, .8, M.straw); for (const v of [-.58, .58]) { const [px, pz] = f.at(-.2, v), wheel = round(px, f.y + .36, pz, .36, .08, M.black); wheel.rotation.order = 'YXZ'; wheel.rotation.set(Math.PI / 2, yaw, 0); } f.put(1.25, .8, 0, .7, .05, .6, M.iron); f.bar(0, 0, 2, 1.1, -.2, 1); }
  /** Planks, coconut husks or firewood stacked. */
  function stack(x: number, z: number, yaw = 0, w = 2.4, h = 1, m: THREE.Material = M.plank) { const f = on(x, z, yaw), n = Math.max(2, Math.round(h / .25)); for (let i = 0; i < n; i++) f.put((hash(x, i) - .5) * .2, h * (i + .5) / n, (hash(z, i) - .5) * .1, w - hash(x + i, z) * .3, h / n - .02, .9, i % 2 ? m : M.timber, i === n - 1); f.bar(0, 0, w, .9, -.2, h); }
  /** Pots of plants along a wall or a verandah's edge: knee high clay with leaves over it. */
  function pots(x: number, z: number, yaw = 0, n = 4, y = ground(x, z)) { const f = on(x, z, yaw, y); for (let i = 0; i < n; i++) { const [px, pz] = f.at((i - (n - 1) / 2) * .72, (hash(x, i) - .5) * .2), h = .36 + hash(i, z) * .2; round(px, y + h / 2, pz, .22, h, M.clay); leafShape(k.freeform(() => blob(px, y + h + .3, pz, .34, .42, .34, hash(px, pz) < .3 ? pick(bloom, i) : pick(leaves, i)))); } f.bar(0, 0, n * .72, .5, -.2, .5); }
  /** A rail fence, open enough to shoot through and high enough to stop a walker. */
  function fence(line: readonly (readonly [number, number])[], options: { m?: THREE.Material; h?: number; gap?: (x: number, z: number) => boolean; solid?: boolean } = {}) {
    const m = options.m ?? M.timber, h = options.h ?? 1.05;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(length / 2.2));
      for (let j = 0; j < n; j++) {
        const p = [ax + (bx - ax) * j / n, az + (bz - az) * j / n] as const, q = [ax + (bx - ax) * (j + 1) / n, az + (bz - az) * (j + 1) / n] as const, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if ([p, q, [mx, mz] as const].some(c => options.gap?.(c[0], c[1]))) continue;
        const yp = ground(...p), yq = ground(...q), yaw = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); piece(p[0], yp + h / 2 - .1, p[1], .12, h + .3, .12, m); piece(q[0], yq + h / 2 - .1, q[1], .12, h + .3, .12, m);
        if (options.solid) { piece(mx, (yp + yq) / 2 + h / 2 - .1, mz, length / n, h + .1, .06, m, yaw, true); stop(mx, mz, length / n, .14, Math.min(yp, yq) - .4, (yp + yq) / 2 + h, yaw, false, false); }
        else { for (const t of [.45, .95]) beam([p[0], yp + h * t, p[1]], [q[0], yq + h * t, q[1]], .04, m); stop(mx, mz, length / n, .1, Math.min(yp, yq) + h * .86, Math.max(yp, yq) + h, yaw, false, false); }
      }
    }
  }
  /** A clipped or a rough hedge of leaves about a yard: it hides, and stops nothing. */
  const shrub = (x: number, z: number, r: number, h: number, m: THREE.Material = pick(leaves, Math.floor(hash(x, z, 41) * 3)), y = ground(x, z)) => { leafShape(k.freeform(() => blob(x, y + h * .42, z, r, h * .6, r, m))); };
  const reed = (x: number, z: number, h: number, y = ground(x, z)) => { leafShape(k.freeform(() => blob(x, y + h * .45, z, h * .15, h * .55, h * .15, reeds))); };
  function rock(x: number, z: number, r: number, h: number, y = ground(x, z), m: THREE.Material = pick([M.granite, M.grey, M.stained], Math.floor(hash(x, z, 30) * 3))) { const yaw = hash(x, z, 31) * Math.PI * 2; mesh(boulder, m, x, y + h * .3, z, r, h * .8, r * .88, yaw); stop(x, z, r * 1.6, r * 1.4, y - .5, y + h * .93, yaw); }
  /** A block of cut granite: sheer on every side, as the quarrymen left it. `foot` is how far down it goes. */
  function block(x: number, z: number, w: number, h: number, d: number, yaw: number, y = ground(x, z), foot = .6, m: THREE.Material = pick([M.granite, M.granite, M.grey, M.stained], Math.floor(hash(x, z, 33) * 4))) {
    // A tall face is in courses, each set back a little and none a storey and a half high: one piece that size is given lit windows at night.
    const courses = Math.ceil((h + foot) / 6.4), high = (h + foot) / courses;
    for (let i = 0; i < courses; i++) piece(x, y - foot + high * (i + .5), z, w - i * .22, high, d - i * .3, courses > 1 && hash(x, z, 90 + i) < .4 ? M.grey : m, yaw, true);
    stop(x, z, w, d, y - foot, y + h, yaw);
  }
  /** A fallen trunk, chest high to a crouching figure. */
  function log(x: number, z: number, length: number, yaw: number) {
    const [ax, az] = spot(x, z, yaw, -length / 2, 0), [bx, bz] = spot(x, z, yaw, length / 2, 0); beam([ax, ground(ax, az) + .34, az], [bx, ground(bx, bz) + .34, bz], .46, M.dark);
    for (let i = 0; i < 3; i++) { const [px, pz] = spot(x, z, yaw, length * (i - 1) / 3, 0), y = ground(px, pz); stop(px, pz, length / 3, .86, y - .4, y + .78, yaw); }
  }
  return { M, leaves, bloom, glass, pane, lit, shops, over, extent, stop, piece, round, spot, beam, mesh, post, frame, on, prism, bicycles, bicycle, table, bench, bin, crates, drums, generator, tank, washing, well, boat, traps, nets, board, finger, lamp, buoy, van, cart, stack, pots, fence, shrub, reed, rock, block, log };
}
export type UbinKit = ReturnType<typeof createUbinKit>;
