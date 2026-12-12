/** The Esplanade's two theatre shells: long ovals with pointed ends, covered in folded sunshades over dark glass,
 * splayed open towards the bay, with a roofed lane between them. Nobody goes in: each shell is one solid shape.
 * World metres. The folded shades and the glazed band at the foot follow the accepted Esplanade references; the
 * pointed outline, the sizes and the splay were drawn from general knowledge of the building. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Obstacle } from './region-collision';

/** `z` is the centre of the long axis; `yaw` swings the bay end east (+) or west (−). */
export interface MarinaShell { id: string; name: string; x: number; z: number; length: number; width: number; height: number; yaw: number }
export const MARINA_SHELLS: readonly MarinaShell[] = [
  { id: 'concert-hall', name: 'Concert hall', x: -35, z: -112.3, length: 35, width: 25, height: 15, yaw: -.26 },
  { id: 'theatre', name: 'Theatre', x: 5.5, z: -112, length: 32, width: 23, height: 13, yaw: .26 },
];
/** The roof over the lane between the shells: a slab on four posts, high enough to walk and drive under. */
export const MARINA_SHELL_LANE = { x: -15, z: -119, width: 13, depth: 9, clear: 4.6, post: .45 };

/** Half the shell's width at `s`, from −1 (the landward end) to 1 (the bay end). Both ends come to a point. */
export const shellHalfWidth = (shell: MarinaShell, s: number) => shell.width / 2 * Math.pow(Math.max(0, 1 - s * s), .95);
/** A point given along and across a shell, turned and moved to where the shell stands. */
export function shellPoint(shell: MarinaShell, along: number, across: number): [number, number] {
  const c = Math.cos(shell.yaw), n = Math.sin(shell.yaw);
  return [shell.x + across * c + along * n, shell.z - across * n + along * c];
}
/** The shell's edge on the ground: a convex outline. */
export function shellOutline(shell: MarinaShell, steps = 14): [number, number][] {
  const side = (sign: number) => Array.from({ length: steps + 1 }, (_, i) => { const s = (i / steps * 2 - 1) * sign; return shellPoint(shell, s * shell.length / 2, sign * shellHalfWidth(shell, s)); });
  return [...side(1), ...side(-1).slice(1, -1)];
}
const lanePosts = () => { const l = MARINA_SHELL_LANE; return [-1, 1].flatMap(sx => [-1, 1].map(sz => ({ x: l.x + sx * (l.width / 2 - 1.2), z: l.z + sz * (l.depth / 2 - 1) }))); };
/** What stops a walker and a shot: each shell's outline as tall as the shell, and the four posts of the lane roof. `base` is the floor they stand on. */
export function shellObstacles(base: number): Obstacle[] {
  const post = MARINA_SHELL_LANE.post / 2 + .05;
  return [
    ...MARINA_SHELLS.map(shell => { const outline = shellOutline(shell).map(([x, z]) => ({ x, z })); return { minX: Math.min(...outline.map(p => p.x)), maxX: Math.max(...outline.map(p => p.x)), minZ: Math.min(...outline.map(p => p.z)), maxZ: Math.max(...outline.map(p => p.z)), maxY: base + shell.height, footprint: outline }; }),
    ...lanePosts().map(p => ({ minX: p.x - post, maxX: p.x + post, minZ: p.z - post, maxZ: p.z + post, maxY: base + MARINA_SHELL_LANE.clear })),
  ];
}

/** The shell's surface: `s` runs from the landward end (−1) to the bay end (1), `across` from one foot (0) over the
 * top to the other (1). It is highest behind its middle and drops towards the bay. Metres from the shell's centre. */
function surface(shell: MarinaShell, s: number, across: number, swell = 1) {
  const angle = across * Math.PI, half = shellHalfWidth(shell, s) * swell, rise = shell.height * Math.pow(Math.max(0, 1 - s * s), .55) * (1 - .2 * s) * swell;
  return new THREE.Vector3(Math.cos(angle) * half, Math.sin(angle) * rise, s * shell.length / 2);
}
const ALONG = 22, ACROSS = 14;
function shellGeometry(shell: MarinaShell) {
  const glass: number[] = [], shades: number[] = [], put = (list: number[], ...points: THREE.Vector3[]) => points.forEach(p => list.push(p.x, p.y, p.z));
  // The ends stop just short of their points, so no pane closes to nothing.
  const along = (i: number) => (i / ALONG * 2 - 1) * .985; let count = 0;
  for (let i = 0; i < ALONG; i++) for (let j = 0; j < ACROSS; j++) {
    const s0 = along(i), s1 = along(i + 1), a0 = j / ACROSS, a1 = (j + 1) / ACROSS;
    const g = [surface(shell, s0, a0, .97), surface(shell, s1, a0, .97), surface(shell, s1, a1, .97), surface(shell, s0, a1, .97)];
    put(glass, g[0], g[1], g[2], g[0], g[2], g[3]);
    // The lowest row on each side is left as glass: the glazed band the shell stands on.
    if (j === 0 || j === ACROSS - 1) continue;
    // One sunshade to a pane: a folded hood standing off the glass, opened wider near the top of the shell than at its feet.
    const c = [surface(shell, s0, a0), surface(shell, s1, a0), surface(shell, s1, a1), surface(shell, s0, a1)];
    const middle = c[0].clone().add(c[1]).add(c[2]).add(c[3]).multiplyScalar(.25), out = c[1].clone().sub(c[0]).cross(c[3].clone().sub(c[0])).normalize();
    if (out.dot(middle) < 0) out.negate();
    const open = .45 + .75 * Math.sin((a0 + a1) / 2 * Math.PI), peak = middle.clone().lerp(c[0].clone().add(c[3]).multiplyScalar(.5), .35).addScaledVector(out, open);
    put(shades, c[0], c[1], peak, c[1], c[2], peak, c[2], c[3], peak, c[3], c[0], peak); count++;
  }
  const made = (positions: number[]) => { const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); return geometry.rotateY(shell.yaw).translate(shell.x, 0, shell.z); };
  return { glass: made(glass), shades: made(shades), count };
}

/** Both shells and the lane roof, standing on a floor at `base`: three draws in all. `shades` is how many sunshades were folded. */
export function buildMarinaShells(base: number) {
  const group = new THREE.Group(), parts = MARINA_SHELLS.map(shellGeometry), l = MARINA_SHELL_LANE; group.name = 'Esplanade shells'; group.position.y = base;
  const merged = (list: THREE.BufferGeometry[]) => { const all = mergeGeometries(list)!; list.forEach(g => g.dispose()); all.computeVertexNormals(); return all; };
  const glass = new THREE.Mesh(merged(parts.map(p => p.glass)), new THREE.MeshStandardMaterial({ color: '#4f666c', roughness: .25, metalness: .2, side: THREE.DoubleSide, flatShading: true })); glass.name = 'Esplanade shell glass';
  const shades = new THREE.Mesh(merged(parts.map(p => p.shades)), new THREE.MeshStandardMaterial({ color: '#c9cabb', roughness: .6, metalness: .2, side: THREE.DoubleSide, flatShading: true })); shades.name = 'Esplanade sunshades'; shades.castShadow = true;
  const roof = [new THREE.BoxGeometry(l.width, .5, l.depth).translate(l.x, l.clear + .25, l.z), ...lanePosts().map(p => new THREE.BoxGeometry(l.post, l.clear, l.post).translate(p.x, l.clear / 2, p.z))].map(g => { const flat = g.toNonIndexed(); g.dispose(); flat.deleteAttribute('uv'); return flat; });
  const lane = new THREE.Mesh(merged(roof), new THREE.MeshStandardMaterial({ color: '#dedace', roughness: .85 })); lane.name = 'Esplanade lane roof'; lane.castShadow = true; lane.receiveShadow = true;
  group.add(glass, shades, lane);
  return { group, shades: parts.reduce((sum, p) => sum + p.count, 0) };
}
