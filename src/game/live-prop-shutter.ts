/**
 * A roller shutter in a doorway: the box it rolls into, its guides and switch, which are always there, and the curtain of
 * slats that comes down, whole or with a hole worn through it. The mockup the owner approved on 2026-12-28. It faces +z.
 */
import * as THREE from 'three';
import { LIVE_PROP } from './live-props';
import { hash, hex, join, mix, painted, part } from './prop-parts';

export const SLAT = .078;
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => (o: THREE.Object3D) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); };

/** What stays put in a doorway `w` wide and `h` high, in a wall `wall` thick either side of its middle. */
export function shutterFrame(w: number, h: number, wall: number) {
  const STEEL = '#8d9496', p = [part(box(w - .02, .36, .34), '#a9afb0', at(0, h - .18, 0)), part(box(w - .02, .02, .36), '#878e90', at(0, h - .36, 0))];
  for (const s of [-1, 1]) {
    p.push(part(box(.02, h - .36, .1), STEEL, at(s * (w / 2 - .012), (h - .36) / 2, 0))); for (const z of [-.05, .05]) p.push(part(box(.075, h - .36, .012), STEEL, at(s * (w / 2 - .038), (h - .36) / 2, z)));
    // A switch on the wall outside, and one inside.
    p.push(part(box(.13, .2, .05), '#d9d6cc', at(s * (w / 2 + .2), 1.3, s * (wall + .025)))); for (const [i, c] of ['#2f9a45', '#c5302a'].entries()) p.push(part(new THREE.CylinderGeometry(.022, .022, .016, 10), c, at(s * (w / 2 + .2), 1.34 - i * .075, s * (wall + .055), Math.PI / 2)));
  }
  return join(p);
}
/** Slats from the bottom edge up, so that drawing only the first of them is a curtain part of the way down. `tear` leaves a ragged hole. */
export function shutterCurtain(w: number, h: number, tear?: readonly [number, number]) {
  const n = Math.ceil((h - .2) / SLAT), p: number[] = [], uv: number[] = [], normal: number[] = [], steps: number[] = [], wide = w - .09, bend = [0, .55, 1, .55, 0];
  const strip = (x0: number, x1: number, y: number) => {
    if (x1 - x0 < .03) return;
    for (let k = 0; k < 4; k++) {
      const y0 = y + k / 4 * SLAT, y1 = y0 + SLAT / 4, z0 = bend[k] * .018, z1 = bend[k + 1] * .018, ny = -(z1 - z0), nz = SLAT / 4, l = Math.hypot(ny, nz);
      for (const [x, yy, z] of [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y0, z0], [x1, y1, z1], [x0, y1, z1]]) { p.push(x, yy, z); normal.push(0, ny / l, nz / l); uv.push(x * 2, (yy - y) / SLAT); }
    }
  };
  for (let i = 0; i < n; i++) {
    const y = i * SLAT, dy = tear ? y + SLAT / 2 - tear[1] : 9, cut = tear && Math.abs(dy) < LIVE_PROP.tear ? Math.sqrt(LIVE_PROP.tear ** 2 - dy * dy) : 0;
    if (cut) { strip(-wide / 2, tear![0] - cut * (.86 + hash(i, 1) * .28), y); strip(tear![0] + cut * (.86 + hash(i, 2) * .28), wide / 2, y); } else strip(-wide / 2, wide / 2, y);
    steps.push(p.length / 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  /** How many vertices the first so many slats take. */
  g.userData.steps = steps; return g;
}
/** The torn ends round a hole, bent out of the curtain. */
export function shutterRags(tear: readonly [number, number]) {
  const p: THREE.BufferGeometry[] = [], R = LIVE_PROP.tear;
  for (let i = 0; i * SLAT < R * 2; i++) { const y = -R + (i + .5) * SLAT, cut = Math.sqrt(Math.max(0, R * R - y * y)); for (const s of [-1, 1]) if (hash(i, s + 5) > .25) { const long = .1 + hash(i, s + 3) * .14; p.push(part(box(long, SLAT * .8, .006), '#a4aaab', at(tear[0] + s * (cut - long * .2), tear[1] + y, (hash(i, s + 9) - .5) * .14, (hash(i, 4) - .5) * .7, s * (.5 + hash(i, s + 7) * .8), (hash(i, 6) - .5) * .5))); } }
  return join(p);
}
/** Slats lying about on the floor. */
export function shutterScrap(w: number, count: number, reach: number) {
  return join(Array.from({ length: count }, (_, i) => part(box(.2 + hash(i, 1) * (count > 12 ? .9 : .28), .012, .07), i % 3 ? '#a4aaab' : '#878e90', at((hash(i, 2) - .5) * w * .8, .012 + i * .0006, (hash(i, 3) - .5) * reach, (hash(i, 4) - .5) * .1, hash(i, 5) * 3, (hash(i, 6) - .5) * .06))));
}
export const slatSheet = () => painted(16, 64, (_, v) => {
  const stops: [number, string][] = [[0, '#4c5254'], [.05, '#767d7f'], [.16, '#aeb4b5'], [.45, '#dfe2e1'], [.7, '#c9cdcd'], [.92, '#8f9698'], [1, '#6d7375']]; let i = 1; while (i < stops.length - 1 && v > stops[i][0]) i++;
  const [a, from] = stops[i - 1], [b, to] = stops[i]; return mix(hex(from), hex(to), Math.max(0, Math.min(1, (v - a) / (b - a))));
}, undefined, 1);
