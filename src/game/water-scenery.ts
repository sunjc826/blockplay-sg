import * as THREE from 'three';
import type { PlanPoint } from './level-plan';
import type { SceneKit } from './scene-kit';
import { bedRelief, WATER_BED } from './water-beds';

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
  /** Adds the whole of it to the scene. */
  finish(name: string): THREE.Mesh | undefined;
}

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
const balls = [1, 2].map(detail => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.getAttribute('position'), points = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i)); g.dispose(); return points; });

export function createWaterScenery(kit: Pick<SceneKit, 'mat' | 'geo' | 'scene'>, surface: number, seed = 1): WaterScenery {
  const positions: number[] = [], colors: number[] = [];
  let state = seed * 7919 % 2147483647 || 1; const random = () => (state = state * 16807 % 2147483647) / 2147483647, spread = (by: number) => (random() - .5) * by;
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ca: THREE.Color, cb = ca, cc = ca) => { for (const v of [a, b, c]) positions.push(v.x, v.y, v.z); for (const k of [ca, cb, cc]) colors.push(k.r, k.g, k.b); };
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, near: THREE.Color, far = near) => { tri(a, b, c, near, near, far); tri(a, c, d, near, far, far); };
  const moss = new THREE.Color('#4d5a33'), green = new THREE.Color('#5d7a43');

  function rock(x: number, y: number, z: number, r: number, squash = .6, tone = '#8a8577') {
    // A ball with a few flat faces cut off it; dark where the water wets it and green below.
    const cuts = Array.from({ length: 8 }, () => ({ n: new THREE.Vector3(spread(2), random() * 1.6 - .6, spread(2)).normalize(), d: .46 + random() * .34 }));
    const turn = random() * Math.PI * 2, c = Math.cos(turn), s = Math.sin(turn), wide = r * (.85 + random() * .5), deep = r * (.8 + random() * .4), base = new THREE.Color(tone).multiplyScalar(.82 + random() * .36);
    const made = balls[r > .45 ? 1 : 0].map(p => {
      const v = p.clone(); for (const cut of cuts) { const over = v.dot(cut.n) - cut.d; if (over > 0) v.addScaledVector(cut.n, -over); }
      return new THREE.Vector3(x + (v.x * c - v.z * s) * wide, y + v.y * r * squash, z + (v.x * s + v.z * c) * deep);
    });
    const tones = made.map(v => {
      const over = v.y - surface, k = base.clone().multiplyScalar((.92 + .1 * Math.sin(v.x * 7 + v.z * 5 + v.y * 9)) * (over < .1 ? .55 + .45 * Math.max(0, over) / .1 : 1));
      return over < 0 ? k.lerp(moss, .45 * Math.min(1, -over / .15)) : k;
    });
    for (let i = 0; i < made.length; i += 3) tri(made[i], made[i + 1], made[i + 2], tones[i], tones[i + 1], tones[i + 2]);
  }

  function leaf(at: THREE.Vector3, r: number, tiltX: number, tiltZ: number, cup: number, tone: string, notch = 0) {
    const up = new THREE.Vector3(tiltX, 1, tiltZ).normalize(), side = new THREE.Vector3(1, 0, 0).cross(up).normalize(), ahead = up.clone().cross(side), start = random() * Math.PI * 2, wave = random() * 9;
    const inner = new THREE.Color(tone).multiplyScalar(1.12), outer = new THREE.Color(tone).multiplyScalar(.86);
    const point = (i: number, out: number) => {
      const a = i / LEAF * (Math.PI * 2 - notch) + notch / 2, w = r * out * (1 + .05 * Math.sin(a * 5 + wave)), b = a + start;
      return at.clone().addScaledVector(side, Math.cos(b) * w).addScaledVector(ahead, Math.sin(b) * w).addScaledVector(up, r * out * out * (cup + .06 * Math.sin(a * 4 + wave)));
    };
    for (let i = 0; i < LEAF; i++) {
      const rib = i % 2 ? .94 : 1.04, near = inner.clone().multiplyScalar(rib), far = outer.clone().multiplyScalar(rib), a = point(i, .5), b = point(i + 1, .5);
      tri(at, b, a, inner, near, near); quad(a, b, point(i + 1, 1), point(i, 1), near, far);
    }
  }
  function stem(a: THREE.Vector3, b: THREE.Vector3, r: number) {
    const along = b.clone().sub(a).normalize(), s = new THREE.Vector3(.3, .1, 1).cross(along).normalize(), t = along.clone().cross(s);
    const round = (at: THREE.Vector3, i: number) => at.clone().addScaledVector(s, Math.cos(i * Math.PI / 2) * r).addScaledVector(t, Math.sin(i * Math.PI / 2) * r);
    for (let i = 0; i < 4; i++) quad(round(a, i), round(a, i + 1), round(b, i + 1), round(b, i), green);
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
    for (let i = 0; i < stems; i++) {
      const a = random() * Math.PI * 2, out = Math.sqrt(random()) * reach, px = x + Math.cos(a) * out, pz = z + Math.sin(a) * out;
      if (i % 3 === 0) { leaf(new THREE.Vector3(px, surface + .012, pz), .2 + random() * .14, 0, 0, .02, '#5f8a4a', .25); continue; }
      const top = new THREE.Vector3(px + spread(.15), surface + .22 + random() * .5, pz + spread(.15)); stem(new THREE.Vector3(px, surface - .7, pz), top, .011);
      if (i % 8 === 1) { const bud = top.clone().addScaledVector(UP, .22); stem(top, bud, .011); flower(bud, .17, .5 + random() * .5); }
      else leaf(top, .24 + random() * .14, spread(.5), spread(.5), .2, ['#5c8f55', '#6b9c5b', '#4f8250'][i % 3]);
    }
  }
  function finish(name: string) {
    if (!positions.length) return;
    const geometry = kit.geo(new THREE.BufferGeometry()); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, bedMaterial(kit)); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; mesh.userData.waterBed = surface;
    mesh.raycast = () => {}; kit.scene.add(mesh); return mesh;
  }
  return { rock, lotus, finish };
}
