import * as THREE from 'three';
import type { PlanPoint } from './level-plan';
import type { SceneKit } from './scene-kit';
import { bedRelief, lump, WATER_BED } from './water-beds';

/**
 * What stands in and beside water: rocks, lotus. A district gathers a pond's or a shore's worth into one mesh in the
 * beds' own kind of material (vertex colours, both sides; bed-light.ts), so it costs one draw and no shader of its own,
 * and the net of sunlight lies over what is under the surface. All of it is scenery: a round goes through to the water,
 * and what should stop anybody needs an obstacle from the district.
 */
export interface WaterScenery {
  /** `r` metres across from its middle, `squash` how high it is to that; `y` is where its middle lies. */
  rock(x: number, y: number, z: number, r: number, squash?: number, tone?: string): void;
  /** Lotus about a point: pads on the water, leaves standing over it and a few flowers. */
  lotus(x: number, z: number, reach?: number, stems?: number): void;
  /** Broad heart-shaped leaves on stalks at the water's edge, knee high, rooted at `y`. */
  broadleaf(x: number, y: number, z: number): void;
  /** Mangrove roots like pencils, standing up out of the mud at `y`. */
  pencil(x: number, y: number, z: number): void;
  /** Stones tumbled down a bank: `top` is the line along the top of it and `out` one `reach` metres down it, point for point. */
  bank(top: readonly PlanPoint[], out: readonly PlanPoint[], options: BankStones): void;
  /** Adds the whole of it to the scene, in pieces of about eighty metres, so that a shore behind you is not drawn. */
  finish(name: string): THREE.Mesh[];
}

export interface BankStones {
  reach: number;
  /** The ground's height this far down the bank. */
  height(along: number): number;
  tone?: string;
  /** Metres across from their middle, the smallest and the largest; most are small. */
  sizes?: readonly [number, number];
  /** How much of the bank has stones, from nought to one, in stretches; and how many metres apart they start there. */
  cover?: number; every?: number;
  /** Leaves out a jetty's end, a ramp. */
  skip?(x: number, z: number): boolean;
}
/** The bank most districts model: from the top of the shore down past the water's edge to the bed (`CHANGI_BANK` and the like). */
export const bankProfile = ({ run, surface, bed }: { run: number; surface: number; bed: number }) => (along: number) => along < run - .6
  ? THREE.MathUtils.lerp(-.02, surface + .1, along / (run - .6)) : THREE.MathUtils.lerp(surface + .1, bed, Math.min(1, (along - run + .6) / 3));

/** The material of beds, of what lies on them and of fish: one kind, for one pipeline. */
export function bedMaterial(kit: Pick<SceneKit, 'mat'>) { const made = kit.mat('#ffffff', .96); made.vertexColors = true; made.side = THREE.DoubleSide; return made; }

/** Metres from a point inside an outline to its nearest side. */
export const bankDistance = (outline: readonly PlanPoint[], x: number, z: number) => Math.min(...outline.map(([ax, az], i) => {
  const [bx, bz] = outline[(i + 1) % outline.length], dx = bx - ax, dz = bz - az, t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}));
/** How deep the bed that water-beds lays is, this far from the bank. */
export function laidDepth(bank: number, x: number, z: number, relief = 0) {
  const depth = THREE.MathUtils.lerp(WATER_BED.edge, WATER_BED.depth, THREE.MathUtils.smoothstep(bank / WATER_BED.shelf, 0, 1));
  return depth - bedRelief(x, z, depth, relief);
}

const UP = new THREE.Vector3(0, 1, 0), LEAF = 14;
const balls = [0, 1, 2].map(detail => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.getAttribute('position'), points = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i)); g.dispose(); return points; });

export function createWaterScenery(kit: Pick<SceneKit, 'mat' | 'geo' | 'scene'>, surface: number, seed = 1): WaterScenery {
  const CELL = 80, cells = new Map<string, { positions: number[]; colors: number[] }>(); let positions: number[] = [], colors: number[] = [];
  const near = (x: number, z: number) => { const key = `${Math.floor(x / CELL)}/${Math.floor(z / CELL)}`; let cell = cells.get(key); if (!cell) { cell = { positions: [], colors: [] }; cells.set(key, cell); } ({ positions, colors } = cell); };
  let state = seed * 7919 % 2147483647 || 1; const random = () => (state = state * 16807 % 2147483647) / 2147483647, spread = (by: number) => (random() - .5) * by;
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ca: THREE.Color, cb = ca, cc = ca) => { for (const v of [a, b, c]) positions.push(v.x, v.y, v.z); for (const k of [ca, cb, cc]) colors.push(k.r, k.g, k.b); };
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, near: THREE.Color, far = near) => { tri(a, b, c, near, near, far); tri(a, c, d, near, far, far); };
  const moss = new THREE.Color('#4d5a33'), green = new THREE.Color('#5d7a43'), bark = new THREE.Color('#6a5e4d');

  function rock(x: number, y: number, z: number, r: number, squash = .6, tone = '#8a8577') {
    near(x, z);
    // A ball with a few flat faces cut off it; dark where the water wets it and green below.
    const cuts = Array.from({ length: 8 }, () => ({ n: new THREE.Vector3(spread(2), random() * 1.6 - .6, spread(2)).normalize(), d: .46 + random() * .34 }));
    const turn = random() * Math.PI * 2, c = Math.cos(turn), s = Math.sin(turn), wide = r * (.85 + random() * .5), deep = r * (.8 + random() * .4), base = new THREE.Color(tone).multiplyScalar(.82 + random() * .36);
    const made = balls[r > .45 ? 2 : r > .17 ? 1 : 0].map(p => {
      const v = p.clone(); for (const cut of cuts) { const over = v.dot(cut.n) - cut.d; if (over > 0) v.addScaledVector(cut.n, -over); }
      return new THREE.Vector3(x + (v.x * c - v.z * s) * wide, y + v.y * r * squash, z + (v.x * s + v.z * c) * deep);
    });
    const tones = made.map(v => {
      const over = v.y - surface, k = base.clone().multiplyScalar((.92 + .1 * Math.sin(v.x * 7 + v.z * 5 + v.y * 9)) * (over < .1 ? .55 + .45 * Math.max(0, over) / .1 : 1));
      return over < 0 ? k.lerp(moss, .45 * Math.min(1, -over / .15)) : k;
    });
    for (let i = 0; i < made.length; i += 3) tri(made[i], made[i + 1], made[i + 2], tones[i], tones[i + 1], tones[i + 2]);
  }

  function leaf(at: THREE.Vector3, r: number, tiltX: number, tiltZ: number, cup: number, tone: string, notch = 0, heart = 0) {
    const up = new THREE.Vector3(tiltX, 1, tiltZ).normalize(), side = new THREE.Vector3(1, 0, 0).cross(up).normalize(), ahead = up.clone().cross(side), start = random() * Math.PI * 2, wave = random() * 9;
    const inner = new THREE.Color(tone).multiplyScalar(1.12), outer = new THREE.Color(tone).multiplyScalar(.86);
    const point = (i: number, out: number) => {
      const a = i / LEAF * (Math.PI * 2 - notch) + notch / 2, w = r * out * (1 + .05 * Math.sin(a * 5 + wave)) * (1 - heart * Math.cos(a) * .55), b = a + start;
      return at.clone().addScaledVector(side, Math.cos(b) * w).addScaledVector(ahead, Math.sin(b) * w).addScaledVector(up, r * out * out * (cup + .06 * Math.sin(a * 4 + wave)));
    };
    for (let i = 0; i < LEAF; i++) {
      const rib = i % 2 ? .94 : 1.04, near = inner.clone().multiplyScalar(rib), far = outer.clone().multiplyScalar(rib), a = point(i, .5), b = point(i + 1, .5);
      tri(at, b, a, inner, near, near); quad(a, b, point(i + 1, 1), point(i, 1), near, far);
    }
  }
  function stem(a: THREE.Vector3, b: THREE.Vector3, r: number, tone = green, end = r) {
    const along = b.clone().sub(a).normalize(), s = new THREE.Vector3(.3, .1, 1).cross(along).normalize(), t = along.clone().cross(s);
    const round = (at: THREE.Vector3, i: number, wide: number) => at.clone().addScaledVector(s, Math.cos(i * Math.PI / 2) * wide).addScaledVector(t, Math.sin(i * Math.PI / 2) * wide);
    for (let i = 0; i < 4; i++) quad(round(a, i, r), round(a, i + 1, r), round(b, i + 1, end), round(b, i, end), tone);
  }
  function flower(at: THREE.Vector3, r: number, open: number) {
    const white = new THREE.Color('#fbe6ea'), pink = new THREE.Color('#e07a9c');
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 8; i++) {
      const a = (i + ring * .5) / 8 * Math.PI * 2, lean = (.35 + ring * .3) * open * 1.5, across = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), length = r * (1 - ring * .04);
      const out = new THREE.Vector3(Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)), middle = at.clone().addScaledVector(out, length * .55), tip = at.clone().addScaledVector(out, length).addScaledVector(UP, length * .08);
      quad(at, middle.clone().addScaledVector(across, length * .24), tip, middle.clone().addScaledVector(across, -length * .24), white, pink);
    }
  }
  function lotus(x: number, z: number, reach = 1.5, stems = 26) {
    near(x, z);
    for (let i = 0; i < stems; i++) {
      const a = random() * Math.PI * 2, out = Math.sqrt(random()) * reach, px = x + Math.cos(a) * out, pz = z + Math.sin(a) * out;
      if (i % 3 === 0) { leaf(new THREE.Vector3(px, surface + .012, pz), .2 + random() * .14, 0, 0, .02, '#5f8a4a', .25); continue; }
      const top = new THREE.Vector3(px + spread(.15), surface + .22 + random() * .5, pz + spread(.15)); stem(new THREE.Vector3(px, surface - .7, pz), top, .011);
      if (i % 8 === 1) { const bud = top.clone().addScaledVector(UP, .22); stem(top, bud, .011); flower(bud, .17, .5 + random() * .5); }
      else leaf(top, .24 + random() * .14, spread(.5), spread(.5), .2, ['#5c8f55', '#6b9c5b', '#4f8250'][i % 3]);
    }
  }
  function broadleaf(x: number, y: number, z: number) {
    near(x, z);
    for (let i = 0, leaves = 4 + Math.floor(random() * 3); i < leaves; i++) {
      const a = random() * Math.PI * 2, top = new THREE.Vector3(x + Math.cos(a) * .24, Math.max(y, surface) + .28 + random() * .36, z + Math.sin(a) * .24);
      stem(new THREE.Vector3(x, y, z), top, .013); leaf(top, .13 + random() * .08, Math.cos(a) * .45, Math.sin(a) * .45, -.06, ['#4d8240', '#5f9448', '#6da252'][i % 3], .12, .5);
    }
  }
  function pencil(x: number, y: number, z: number) {
    near(x, z); stem(new THREE.Vector3(x, y - .05, z), new THREE.Vector3(x + spread(.04), Math.max(y, surface) + .05 + random() * .11, z + spread(.04)), .016, bark.clone().multiplyScalar(.7 + random() * .4), .006);
  }
  function bank(top: readonly PlanPoint[], out: readonly PlanPoint[], { reach, height, tone, sizes = [.12, .6], cover = .5, every = .45, skip }: BankStones) {
    let along = 0;
    for (let i = 0; i + 1 < top.length; i++) {
      const [ax, az] = top[i], [bx, bz] = top[i + 1], length = Math.hypot(bx - ax, bz - az);
      for (let at = every - along % every; at < length; at += every) {
        // Stretches of stones a few metres long, thinning out towards their ends.
        const t = at / length, x = ax + (bx - ax) * t, z = az + (bz - az) * t, i0 = Math.floor((along + at) / 7), f = (along + at) / 7 - i0, thick = THREE.MathUtils.lerp(lump(i0, seed), lump(i0 + 1, seed), THREE.MathUtils.smoothstep(f, 0, 1));
        if (random() > THREE.MathUtils.smoothstep(thick, 1 - cover - .15, 1 - cover + .15)) continue;
        const down = .12 + .88 * random(), px = x + (out[i][0] + (out[i + 1][0] - out[i][0]) * t - x) * down, pz = z + (out[i][1] + (out[i + 1][1] - out[i][1]) * t - z) * down;
        if (skip?.(px, pz)) continue;
        const r = sizes[0] + (sizes[1] - sizes[0]) * random() ** 2.4, squash = .5 + random() * .3; rock(px, height(down * reach) + r * squash * .3, pz, r, squash, tone);
      }
      along += length;
    }
  }
  function finish(name: string) {
    // One material for all the pieces.
    const material = cells.size ? bedMaterial(kit) : undefined;
    return [...cells.values()].map(cell => {
      const geometry = kit.geo(new THREE.BufferGeometry()); geometry.setAttribute('position', new THREE.Float32BufferAttribute(cell.positions, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(cell.colors, 3)); geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, material); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.waterBed = surface;
      mesh.raycast = () => {}; kit.scene.add(mesh); return mesh;
    });
  }
  return { rock, lotus, broadleaf, pencil, bank, finish };
}

/**
 * Boulders to get behind. Each is a mesh of its own in one of three shapes, that a round stops at; the district adds the
 * obstacle. `w`, `h` and `d` are the box it fills, `y` the box's middle.
 */
export function createBoulders(kit: Pick<SceneKit, 'mat' | 'geo' | 'scene'>, tone: string) {
  const material = kit.mat('#ffffff', .95); material.vertexColors = true;
  const shapes = [11, 23, 37].map(seed => {
    let state = seed * 7919; const random = () => (state = state * 16807 % 2147483647) / 2147483647, base = new THREE.Color(tone);
    const cuts = Array.from({ length: 9 }, () => ({ n: new THREE.Vector3(random() * 2 - 1, random() * 1.6 - .6, random() * 2 - 1).normalize(), d: .56 + random() * .26 })), geometry = kit.geo(new THREE.BufferGeometry());
    geometry.setFromPoints(balls[2].map(p => { const v = p.clone(); for (const cut of cuts) { const over = v.dot(cut.n) - cut.d; if (over > 0) v.addScaledVector(cut.n, -over); } return v; }));
    geometry.computeBoundingBox(); const box = geometry.boundingBox!, size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3()); geometry.translate(-middle.x, -middle.y, -middle.z).scale(1 / size.x, 1 / size.y, 1 / size.z);
    const at = geometry.getAttribute('position'), colors = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) { const k = (.9 + .1 * Math.sin(at.getX(i) * 9 + at.getZ(i) * 7 + at.getY(i) * 11)) * (.68 + .32 * THREE.MathUtils.smoothstep(at.getY(i), -.4, 0)); colors.set([base.r * k, base.g * k, base.b * k], i * 3); }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geometry.computeVertexNormals(); return geometry;
  });
  return (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number) => {
    const mesh = new THREE.Mesh(shapes[Math.floor(lump(x, z) * shapes.length)], material); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); mesh.rotation.y = yaw; mesh.castShadow = mesh.receiveShadow = true; kit.scene.add(mesh); return mesh;
  };
}
