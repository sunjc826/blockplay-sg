import * as THREE from 'three';
import { random } from './leaf-cards';

/**
 * The leaves of a tree seen from close by. From a distance a crown is a few large flat sprays (plant-models.ts);
 * near to, their planes show. Each is redrawn here as four smaller ones, folded along the twig, turned and hung each
 * its own way within the space of the large one, so the crown keeps its outline and its gaps.
 *
 * Presentation only: a round or a line of sight still meets the large sprays, and those still throw the shadow.
 * tree-wind.ts decides which trees wear these, and mixes the two over a few metres.
 */
export const NEAR_SPRAYS = 4;
/** Marks a tree's leaf mesh as having near leaves, which are only built once a camera draws it. */
export function nearLeaves(mesh: THREE.Mesh) { mesh.userData.nearLeaves = true; }

const NAMES = ['position', 'normal', 'color', 'leafCard', 'leafLever'] as const;
const SIZES = { position: 3, normal: 3, color: 3, leafCard: 4, leafLever: 3 } as const;

/** Fills `into` with the near leaves of a crown whose sprays are pairs of triangles, as plant-models.ts builds them. */
export function buildNearLeaves(crown: THREE.BufferGeometry, into = new THREE.BufferGeometry()) {
  const each = <T>(make: (name: typeof NAMES[number]) => T) => ({ position: make('position'), normal: make('normal'), color: make('color'), leafCard: make('leafCard'), leafLever: make('leafLever') });
  const from = each(name => crown.getAttribute(name).array as ArrayLike<number>);
  const count = crown.getAttribute('position').count, isCard = (i: number) => from.leafCard[i * 4 + 2] > 0;
  let cards = 0, rest = 0;
  for (let i = 0; i < count;) if (isCard(i)) { cards++; i += 6; } else { rest += 3; i += 3; }
  const corners = cards * NEAR_SPRAYS * 6 + rest, index = new Uint32Array(cards * NEAR_SPRAYS * 12 + rest);
  const to = each(name => new Float32Array(corners * SIZES[name]));
  let at = 0, slot = 0;
  const rand = random(count * 31 + 7), P = [0, 1, 2, 3].map(() => new THREE.Vector3()), N = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const middle = new THREE.Vector3(), out = new THREE.Vector3(), along = new THREE.Vector3(), across = new THREE.Vector3(), plane = new THREE.Vector3(), point = new THREE.Vector3(), lit = new THREE.Vector3();
  const mix4 = (target: THREE.Vector3, v: THREE.Vector3[], x: number, y: number) => target.set(0, 0, 0)
    .addScaledVector(v[0], (1 - x) * (1 - y)).addScaledVector(v[1], x * (1 - y)).addScaledVector(v[2], (1 - x) * y).addScaledVector(v[3], x * y);
  for (let i = 0; i < count;) {
    if (!isCard(i)) {
      for (let k = 0; k < 3; k++, i++) {
        for (const name of NAMES) for (let c = 0; c < SIZES[name]; c++) to[name][at * SIZES[name] + c] = from[name][i * SIZES[name] + c];
        index[slot++] = at++;
      }
      continue;
    }
    // The large spray's corners, by where they are across it (0 or 1) and along it (0 or 1).
    const which = [0, 0, 0, 0];
    for (let k = 0; k < 6; k++) which[(from.leafLever[(i + k) * 3] > 0 ? 1 : 0) + (from.leafLever[(i + k) * 3 + 1] > .5 ? 2 : 0)] = i + k;
    which.forEach((v, k) => { P[k].fromArray(from.position, v * 3); N[k].fromArray(from.normal, v * 3); });
    // The side it faces, from the way its first triangle is wound.
    plane.fromArray(from.position, i * 3); point.fromArray(from.position, (i + 1) * 3).sub(plane); lit.fromArray(from.position, (i + 2) * 3).sub(plane); plane.crossVectors(point, lit).normalize();
    const size = from.leafCard[i * 4 + 3], gloss = from.leafLever[i * 3 + 2];
    const uv = (x: number, y: number, c: 0 | 1) => { const [a, b, d, e] = which.map(v => from.leafCard[v * 4 + c]); return (a * (1 - x) + b * x) * (1 - y) + (d * (1 - x) + e * x) * y; };
    for (let n = 0; n < NEAR_SPRAYS; n++) {
      const left = n % 2, tip = n >> 1, x = .5 + (left ? -1 : 1) * (.2 + .1 * rand()), y = (tip ? .72 : .27) + .12 * (rand() - .5), small = size * (.46 + .14 * rand());
      mix4(middle, P, x, y); mix4(lit, N, x, y).normalize();
      // Turned part way from the large spray's plane to the crown's round, and then each its own way.
      out.copy(plane).multiplyScalar(.45).add(lit).normalize(); out.x += (rand() - .5) * .9; out.y += (rand() - .5) * .9; out.z += (rand() - .5) * .9; out.normalize();
      middle.addScaledVector(plane, size * .16 * (rand() - .5));
      // Side sprays leave the twig at an angle, as side twigs do.
      along.copy(P[2]).add(P[3]).sub(P[0]).sub(P[1]).normalize(); across.copy(P[1]).sub(P[0]).normalize();
      const lean = (left ? -1 : 1) * (.35 + .65 * rand()) * (tip ? .7 : 1);
      along.multiplyScalar(Math.cos(lean)).addScaledVector(across, Math.sin(lean)).addScaledVector(out, -along.dot(out)).normalize();
      across.crossVectors(out, along).normalize();
      const fold = small * (.12 + .14 * rand()), sag = small * .1, phase = .04 + .96 * rand(), turned = rand() < .5, tone = .9 + .2 * rand(), first = at;
      for (let row = 0; row < 2; row++) for (let column = 0; column < 3; column++) {
        const s = column / 2 - .5, edge = Math.abs(s) * 2;
        point.copy(middle).addScaledVector(along, small * (row ? .62 : -.58)).addScaledVector(across, s * small * 1.04).addScaledVector(out, -edge * fold + (row ? .04 : -.02) * small); point.y -= row * sag;
        point.toArray(to.position, at * 3);
        // Lit mostly as the crown is there, a little as its own two faces.
        lit.set(0, 0, 0); mix4(lit, N, x, y).normalize().addScaledVector(out, .45).addScaledVector(across, s * .5).normalize().toArray(to.normal, at * 3);
        for (let c = 0; c < 3; c++) { const near = from.color[which[0] * 3 + c], far = from.color[which[2] * 3 + c], k = Math.min(1, Math.max(0, y + (row - .5) * .5)); to.color[at * 3 + c] = Math.min(1, (near + (far - near) * k) * tone); }
        const u = turned ? .5 - s : .5 + s;
        to.leafCard[at * 4] = uv(u, row, 0); to.leafCard[at * 4 + 1] = uv(u, row, 1); to.leafCard[at * 4 + 2] = phase; to.leafCard[at * 4 + 3] = small;
        to.leafLever[at * 3] = s; to.leafLever[at * 3 + 1] = row; to.leafLever[at * 3 + 2] = gloss;
        at++;
      }
      // Wound to face `out`: across x along runs against it.
      for (const k of [0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5]) index[slot++] = first + k;
    }
    i += 6;
  }
  for (const name of NAMES) into.setAttribute(name, new THREE.BufferAttribute(to[name], SIZES[name]));
  into.setIndex(new THREE.BufferAttribute(index, 1));
  return into;
}
