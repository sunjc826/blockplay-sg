import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIGHT_BLENDING } from './light-blending';
import type { KerbedStreets } from './kerbed-streets';
import type { StreetLamp } from './world-night-lights';
import { planPath, type PlanPoint } from './level-plan';
import { ORCHARD_BOULEVARD } from './orchard-layout';
import { letteringTexture } from './scene-kit';

/**
 * A district's own Christmas light-up (docs/WORLD-EVENTS.md). Orchard Road's follows photographs of its 2026 one: vines
 * and four-pointed stars strung across the road, a tree of light on each post, fairy lights round the rain trees, and
 * a gold arch at the ION end. Nothing here has a collider, so whatever stands within reach of a player is open wire
 * and light that can be seen through, and nobody takes it for something to hide behind.
 */
export interface ChristmasLayout {
  /** The street the strings hang over, how far apart, how far each post stands from the middle, how high the strings hang, and how tall the posts under them are. */
  street: readonly PlanPoint[]; every: number; half: number; height: number; post: number;
  /** Metres along the street where the strings start and stop. */
  from: number; to: number;
  /** Trees this near the street wear fairy lights up to this height. */
  trees: { within: number; height: number };
  arch?: { at: number; half: number; height: number; words: string };
  /** Big trees of light on open ground. */
  bigTrees?: readonly { x: number; z: number; height: number }[];
}
export const CHRISTMAS_LAYOUTS: Readonly<Record<string, ChristmasLayout>> = {
  orchard: { street: planPath({ path: ORCHARD_BOULEVARD }), every: 14, half: 9.1, height: 7.4, post: 3.3, from: 60, to: 540, trees: { within: 16, height: 5.2 },
    arch: { at: 116, half: 10.6, height: 8.4, words: 'ORCHARD ROAD' }, bigTrees: [{ x: 64, z: 27, height: 12 }] },
};

const WARM = '#ffe2ae', GOLD = '#ffc457', PALE = '#fff4dc', ROSE = '#ffb59a';
type Glow = { x: number; y: number; z: number; size: number; color: string };

/** Lines of light as thin square tubes, gathered into one coloured piece, with the soft glows that go with them. */
function strokes() {
  const parts: THREE.BufferGeometry[] = [], glows: Glow[] = [];
  const paint = (geometry: THREE.BufferGeometry, color: string) => {
    const c = new THREE.Color(color), n = geometry.getAttribute('position').count, colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    geometry.deleteAttribute('uv'); geometry.deleteAttribute('normal'); geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3)); parts.push(geometry.index ? geometry.toNonIndexed() : geometry);
  };
  return {
    glows, paint,
    line(points: readonly (readonly [number, number, number])[], radius: number, color: string, smooth = true) {
      const at = points.map(p => new THREE.Vector3(...p));
      if (smooth) paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at), Math.max(4, (points.length - 1) * 3), radius, 3), color);
      else for (let i = 1; i < at.length; i++) paint(new THREE.TubeGeometry(new THREE.LineCurve3(at[i - 1], at[i]), 1, radius, 3), color);
    },
    /** A flat four-pointed star facing along z. */
    star(x: number, y: number, z: number, size: number, color = PALE) {
      const shape = new THREE.Shape();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? size * .2 : i % 4 ? size * .72 : size, px = Math.sin(a) * r, py = Math.cos(a) * r; if (i) shape.lineTo(px, py); else shape.moveTo(px, py); }
      paint(new THREE.ExtrudeGeometry(shape, { depth: .06, bevelEnabled: false }).translate(x, y, z - .03), color);
      glows.push({ x, y, z, size: size * 2.6, color: WARM });
    },
    leaf(x: number, y: number, z: number, angle: number, size: number, color: string) {
      paint(new THREE.SphereGeometry(1, 6, 4).scale(size * .42, size, size * .3).rotateZ(angle).translate(x, y, z), color);
      glows.push({ x, y, z, size: size * 3, color });
    },
    geometry() { const merged = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return merged; },
  };
}

/** One string across the road, hung on a wire in the gap the rain trees leave: a star in the middle and a curling vine out to each side. */
function streetString(half: number) {
  const s = strokes();
  s.line([[-half, 1.5, 0], [-half * .5, 1.12, 0], [0, 1, 0], [half * .5, 1.12, 0], [half, 1.5, 0]], .012, '#6b6250');
  for (const side of [-1, 1]) {
    const p = (x: number, y: number) => [side * x, y, 0] as const;
    s.line([p(1.15, -.75), p(1.7, -.05), p(2.6, .4), p(3.5, .25), p(4.3, -.05), p(5.1, .05), p(5.8, .4)], .04, PALE);
    s.line([p(3.2, .33), p(4, .75), p(4.4, 1.3), p(4.1, 1.75), p(3.6, 1.7), p(3.5, 1.35)], .035, PALE);
    s.line([p(1.6, -.12), p(1.95, .6), p(1.8, 1.15)], .03, PALE);
    for (const [x, y, a, c] of [[1.1, -.86, .6, ROSE], [1.76, 1.28, .1, GOLD], [2.1, .5, -.9, ROSE], [2.75, .14, 2.4, GOLD], [2.95, .62, -.6, PALE], [3.46, 1.22, 2.9, ROSE], [4.3, 1.82, -.8, GOLD], [4.55, .18, -.5, ROSE], [4.75, -.24, 2.3, GOLD], [5.4, .5, -.8, ROSE]] as const) s.leaf(side * x, y, 0, side * a, .17, c);
    s.star(side * 2.75, 1.5, 0, .48); s.star(side * 5.3, 1.2, 0, .32);
  }
  s.star(0, .3, 0, 1.15);
  return s;
}

/** A tree of light in outline: tiers with turned-up tips, drawn on planes that cross up its middle. */
function wireTree(s: ReturnType<typeof strokes>, x: number, y: number, z: number, height: number, width: number, planes: number, radius: number, beads = 0) {
  const outline: [number, number][] = [[.02, 1]];
  // Each tier sweeps out and turns up at its tip, then steps back in under it to where the next begins.
  for (const [top, bottom, reach, inner] of [[1, .67, .5, .02], [.67, .34, .76, .26], [.34, 0, 1, .42]] as const) { for (const f of [.35, .65, .88]) outline.push([inner + (reach - inner) * f ** 1.35, top - (top - bottom) * f]); outline.push([reach, bottom + .035], [reach * .86, bottom], [bottom ? reach * .4 : .1, bottom + .012]); }
  for (let i = 0; i < planes; i++) {
    const a = i * Math.PI * 2 / planes, at = ([r, h]: [number, number]) => [x + Math.cos(a) * r * width / 2, y + Math.max(0, h) * height, z + Math.sin(a) * r * width / 2] as const;
    s.line(outline.map(at), radius, i % 2 ? GOLD : PALE, false);
  }
  // Small bulbs all over it, spread by the golden angle so that they fall in no rows.
  for (let k = 0; k < beads; k++) { const h = 1 - Math.sqrt((k + .5) / beads), tier = h > .67 ? [1, .67, .5, .02] : h > .34 ? [.67, .34, .76, .26] : [.34, 0, 1, .42], f = (tier[0] - h) / (tier[0] - tier[1]), r = tier[3] + (tier[2] - tier[3]) * f ** 1.35, a = k * 2.399963; s.glows.push({ x: x + Math.cos(a) * r * width / 2, y: y + h * height, z: z + Math.sin(a) * r * width / 2, size: .2 + height * .018, color: k % 3 ? GOLD : PALE }); }
  for (const [h, r] of [[.03, 1], [.375, .76], [.705, .5]] as const) s.line(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [x + Math.cos(a) * r * width / 2, y + h * height, z + Math.sin(a) * r * width / 2] as const; }), radius, GOLD);
  s.star(x, y + height * 1.06, z, height * .09);
}

/** The gate over the road: an open lattice of gold wire with trees and stars along the top and the street's name in the middle. */
function gate(half: number, height: number) {
  const s = strokes(), inner: [number, number][] = [], outer: [number, number][] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28 * 2 - 1, u = Math.abs(t), rise = u > .72 ? 1 - ((u - .72) / .28) ** 2.2 : 1, wave = .28 * Math.cos(t * Math.PI * 3) * rise;
    const x = Math.sign(t) * Math.min(half, u / .8 * half), y = rise * height * .8 + wave; inner.push([x, Math.max(0, y)]);
    outer.push([Math.sign(t) * Math.min(half + 1.5, u / .8 * (half + 1.5)), Math.max(0, y + 1.7 * Math.min(1, rise * 1.4))]);
  }
  for (const z of [-.45, .45]) {
    s.line(inner.map(([x, y]) => [x, y, z] as const), .07, PALE); s.line(outer.map(([x, y]) => [x, y, z] as const), .07, PALE);
    for (let i = 1; i < 28; i++) s.line([[...inner[i], z], [...outer[i + (i % 2 ? 1 : -1)], z]] as [number, number, number][], .022, GOLD, false);
  }
  for (let i = 0; i <= 28; i += 2) s.line([[...inner[i], -.45], [...inner[i], .45]] as [number, number, number][], .03, GOLD, false);
  for (const [i, h] of [[6, 1.5], [8, 2.4], [10, 1.5], [18, 1.5], [20, 2.4], [22, 1.5]] as const) wireTree(s, outer[i][0], outer[i][1] - .15, 0, h, h * .62, 6, .025, 16);
  for (const side of [-1, 1]) {
    for (const [dx, h] of [[2.6, 3], [4.1, 2]] as const) wireTree(s, side * (half + dx), 0, 0, h, h * .6, 8, .025, 40);
    s.line([[side * (half + 1.5), height * .5, 0], [side * (half + 2.5), height * .72, 0], [side * (half + 2.2), height * 1, 0], [side * (half + 1.2), height * 1.08, 0], [side * (half + .9), height * .92, 0]], .045, PALE);
    s.star(side * (half + 1.6), height * 1.2, 0, .55); s.star(side * half * .5, height * 1.32, 0, .45);
  }
  s.star(0, height * 1.36, 0, .95);
  for (let i = 1; i < 28; i++) for (let k = 0; k < 44; k++) { const f = (k * .618034 + i * .37) % 1, g = (k * .754878 + i * .21) % 1, a = inner[i], b = outer[i], c = inner[Math.min(28, i + 1)], d = outer[Math.min(28, i + 1)], mix = (n: 0 | 1) => (a[n] + (b[n] - a[n]) * f) * (1 - g) + (c[n] + (d[n] - c[n]) * f) * g; s.glows.push({ x: mix(0), y: mix(1), z: (k % 2 ? -1 : 1) * .45, size: .34, color: k % 4 ? GOLD : PALE }); }
  return s;
}

/** Fairy lights wound round the trunks and low limbs the scene already has, read off the trees' own bark. */
function trunkLights(scene: THREE.Scene, near: (x: number, z: number) => boolean, height: number) {
  const out: Glow[] = [], feet: THREE.Vector3[] = [], matrix = new THREE.Matrix4(), world = new THREE.Matrix4(), p = new THREE.Vector3(), foot = new THREE.Vector3(), seen = new Set<string>();
  scene.updateMatrixWorld(true);
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh) || Array.isArray(object.material) || !/bark/.test(object.material.name) || object.visible === false) return;
    const at = object.geometry.getAttribute('position'), count = object instanceof THREE.InstancedMesh ? object.count : 1;
    for (let i = 0; i < count; i++) {
      if (object instanceof THREE.InstancedMesh) { object.getMatrixAt(i, matrix); world.multiplyMatrices(object.matrixWorld, matrix); } else world.copy(object.matrixWorld);
      foot.setFromMatrixPosition(world); const key = `${foot.x.toFixed(1)},${foot.z.toFixed(1)}`;
      if (!near(foot.x, foot.z) || seen.has(key)) continue; seen.add(key); feet.push(foot.clone());
      // One light to each small cell of bark, which spaces them evenly whatever the trunk's own triangles are.
      const cells = new Set<string>();
      for (let v = 0; v + 2 < at.count; v += 3) for (const [a, b] of [[.34, .33], [.8, .1], [.1, .8], [.1, .1]] as const) {
        const c = 1 - a - b; p.set(at.getX(v) * a + at.getX(v + 1) * b + at.getX(v + 2) * c, at.getY(v) * a + at.getY(v + 1) * b + at.getY(v + 2) * c, at.getZ(v) * a + at.getZ(v + 1) * b + at.getZ(v + 2) * c).applyMatrix4(world);
        const up = p.y - foot.y; if (up < .25 || up > height) continue;
        const cell = `${Math.round(p.x / .3)},${Math.round(p.y / .3)},${Math.round(p.z / .3)}`; if (cells.has(cell)) continue; cells.add(cell);
        const dx = p.x - foot.x, dz = p.z - foot.z, d = Math.hypot(dx, dz) || 1;
        out.push({ x: p.x + dx / d * .05, y: p.y + Math.sin(p.x * 91 + p.z * 57) * .09, z: p.z + dz / d * .05, size: .2, color: (v / 3) % 4 ? WARM : GOLD });
      }
    }
  });
  return { lights: out, feet };
}

export interface ChristmasLights { root: THREE.Group; /** The warm pools it throws on the ground, for the night's light map. */ lamps: StreetLamp[]; counts: { strings: number; lights: number; triangles: number }; update(time: number, night: number, reduced: boolean, fog: THREE.Fog): void; dispose(): void }
export function createChristmasLights(scene: THREE.Scene, layout: ChristmasLayout, ground: (x: number, z: number) => number = () => 0): ChristmasLights {
  const root = new THREE.Group(); root.name = 'christmas-lights'; root.userData.fpsEffect = true;
  const owned: { dispose(): void }[] = [], glows: Glow[] = [], wire = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), steel = new THREE.MeshStandardMaterial({ color: '#6c7377', roughness: .6, metalness: .4 });
  owned.push(wire, steel);
  const lengths = [0]; for (let i = 1; i < layout.street.length; i++) lengths.push(lengths[i - 1] + Math.hypot(layout.street[i][0] - layout.street[i - 1][0], layout.street[i][1] - layout.street[i - 1][1]));
  /** The street so many metres along: where, and the turn that lies a thing across it. */
  const along = (s: number) => {
    let i = 1; while (i < lengths.length - 1 && lengths[i] < s) i++;
    const [ax, az] = layout.street[i - 1], [bx, bz] = layout.street[i], f = (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    return { x: ax + (bx - ax) * f, z: az + (bz - az) * f, yaw: Math.atan2(bx - ax, bz - az) };
  };
  let triangles = 0;
  const lamps: StreetLamp[] = [], pool = (x: number, z: number, height: number, reach: number, power: number) => { lamps.push({ x, z, y: ground(x, z), dx: 0, dz: 0, height, reach, power }); };
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  /** Stands copies of a motif about, and its glows with each. */
  const stand = (motif: ReturnType<typeof strokes>, spots: readonly { x: number; y: number; z: number; yaw: number }[]) => {
    const geometry = motif.geometry(), mesh = new THREE.InstancedMesh(geometry, wire, spots.length); owned.push(geometry, mesh);
    spots.forEach((s, i) => { matrix.compose(v.set(s.x, s.y, s.z), turn.setFromAxisAngle(up, s.yaw), one); mesh.setMatrixAt(i, matrix); for (const g of motif.glows) { v.set(g.x, g.y, g.z).applyMatrix4(matrix); glows.push({ ...g, x: v.x, y: v.y, z: v.z }); } });
    mesh.computeBoundingSphere(); root.add(mesh); triangles += geometry.getAttribute('position').count / 3 * spots.length;
  };
  // No post stands in a side road or the mouth of a zebra.
  const streets = scene.userData.kerbedStreets as KerbedStreets | undefined, footway = (x: number, z: number) => !streets || streets.height(x, z) > -.01 && !streets.crossingAt(x, z, .3);
  const strings: { x: number; y: number; z: number; yaw: number }[] = [], posts: typeof strings = [];
  for (let s = layout.from; s <= Math.min(layout.to, lengths.at(-1)! - 6); s += layout.every) {
    if (layout.arch && Math.abs(s - layout.arch.at) < layout.every * .7) continue;
    const { x, z, yaw } = along(s), y = ground(x, z); strings.push({ x, y: y + layout.height, z, yaw }); pool(x, z, layout.height, 14, .7);
    for (const side of [-1, 1]) { const px = x + Math.cos(yaw) * side * layout.half, pz = z - Math.sin(yaw) * side * layout.half; if (footway(px, pz)) posts.push({ x: px, y: ground(px, pz), z: pz, yaw }); }
  }
  if (strings.length) {
    stand(streetString(layout.half), strings);
    const topper = strokes(); wireTree(topper, 0, layout.post, 0, 2.3, 1.45, 6, .02, 22); stand(topper, posts);
    const pole = new THREE.CylinderGeometry(.05, .07, layout.post + .2, 6).translate(0, layout.post / 2 + .1, 0), poles = new THREE.InstancedMesh(pole, steel, posts.length); owned.push(pole, poles);
    posts.forEach((s, i) => poles.setMatrixAt(i, matrix.makeTranslation(s.x, s.y, s.z))); poles.computeBoundingSphere(); poles.name = 'posts'; root.add(poles);
  }
  if (layout.arch) {
    const { at, half, height, words } = layout.arch, { x, z, yaw } = along(at), y = ground(x, z); stand(gate(half, height), [{ x, y, z, yaw }]); for (const side of [-1, 0, 1]) pool(x + Math.cos(yaw) * side * half, z - Math.sin(yaw) * side * half, side ? 4 : height, side ? 9 : 14, .6);
    const face = letteringTexture({ text: words, color: '#8a6420', textColor: '#fff3d2', font: 'bold 74px Georgia, serif' });
    if (face) {
      const plate = new THREE.PlaneGeometry(7.2, 1.2), paint = new THREE.MeshBasicMaterial({ map: face }); owned.push(face, plate, paint);
      for (const side of [0, 1]) { const board = new THREE.Mesh(plate, paint), out = side ? -.52 : .52; board.position.set(x + Math.sin(yaw) * out, y + height * .8 + 1.05, z + Math.cos(yaw) * out); board.rotation.y = yaw + side * Math.PI; root.add(board); }
    }
  }
  for (const { x, z, height } of layout.bigTrees ?? []) { const tree = strokes(); wireTree(tree, 0, .1, 0, height, height * .6, 16, .035, 620); stand(tree, [{ x, y: ground(x, z), z, yaw: 0 }]); pool(x, z, height * .4, 15, .9); }
  const near = (x: number, z: number) => { for (let i = 1; i < layout.street.length; i++) { const [ax, az] = layout.street[i - 1], [bx, bz] = layout.street[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < layout.trees.within) return true; } return false; };
  const wrapped = trunkLights(scene, near, layout.trees.height); for (const g of wrapped.lights) glows.push(g); for (const f of wrapped.feet) pool(f.x, f.z, 3, 6, .4);

  // Every bulb and glow in the district is one draw: points that keep a small bright heart and lose their skirt by day.
  const points = new THREE.BufferGeometry(), place = new Float32Array(glows.length * 3), tint = new Float32Array(glows.length * 3), size = new Float32Array(glows.length), beat = new Float32Array(glows.length), c = new THREE.Color();
  glows.forEach((g, i) => { place.set([g.x, g.y, g.z], i * 3); c.set(g.color); tint.set([c.r, c.g, c.b], i * 3); size[i] = g.size; beat[i] = (i * .618034) % 1; });
  points.setAttribute('position', new THREE.BufferAttribute(place, 3)); points.setAttribute('tint', new THREE.BufferAttribute(tint, 3)); points.setAttribute('size', new THREE.BufferAttribute(size, 1)); points.setAttribute('beat', new THREE.BufferAttribute(beat, 1));
  const glow = new THREE.ShaderMaterial({
    uniforms: { level: { value: 0 }, clock: { value: 0 }, scale: { value: 700 }, fogNear: { value: 150 }, fogFar: { value: 700 } },
    vertexShader: `uniform float scale, clock; attribute float size, beat; attribute vec3 tint; varying vec3 vTint; varying float vDepth;
      void main() { vec4 view = modelViewMatrix * vec4(position, 1.0); vDepth = -view.z; gl_Position = projectionMatrix * view;
        float px = scale * size / max(1.0, vDepth); gl_PointSize = clamp(px, 1.5, 150.0);
        vTint = tint * (.78 + .22 * sin(clock * 1.7 + beat * 6.2832)) * min(1.0, px / 1.5); }`,
    fragmentShader: `uniform float level, fogNear, fogFar; varying vec3 vTint; varying float vDepth;
      void main() { float r = length(gl_PointCoord - .5) * 2.0; if (r > 1.0) discard;
        float light = pow(1.0 - r, 2.4) * .5 + exp(-r * r * 26.0) * 1.1;
        vec3 c = vTint * light * level * (1.0 - smoothstep(fogNear, fogFar, vDepth)); gl_FragColor = vec4(c, 1.0); }`,
    ...LIGHT_BLENDING,
  });
  owned.push(points, glow);
  const lights = new THREE.Points(points, glow); lights.frustumCulled = false; lights.renderOrder = 2; root.add(lights);
  root.traverse(object => { object.raycast = () => {}; object.userData.fpsEffect = true; });
  return {
    root, lamps, counts: { strings: strings.length, lights: glows.length, triangles },
    update(time, night, reduced, fog) {
      // Lit by day as well, as the real ones are, but only just: the wire reads as pale gold against the sky.
      wire.color.setScalar(.8 + 1.5 * night); glow.uniforms.level.value = .12 + 1.1 * night; glow.uniforms.clock.value = reduced ? 0 : time;
      glow.uniforms.fogNear.value = fog.near; glow.uniforms.fogFar.value = fog.far;
    },
    dispose() { root.removeFromParent(); owned.forEach(o => o.dispose()); },
  };
}
