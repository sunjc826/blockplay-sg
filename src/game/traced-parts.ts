import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Millimetres in a side photo scaled to the gun's published length: back from the muzzle, up from the bore. */
export type Traced = readonly [number, number];
interface PartOptions { x?: number; parent?: THREE.Object3D }
interface SideOptions extends PartOptions { holes?: readonly (readonly Traced[])[]; round?: number; /** The width at the top of the part as a share of that at its foot. */ narrow?: number }

/** The outline moved `by` inwards along its mitres, so that its bevel brings it back out to where it was traced. */
function inset(points: readonly THREE.Vector2[], by: number) {
  const n = points.length, turn = THREE.ShapeUtils.area(points as THREE.Vector2[]) > 0 ? 1 : -1;
  return points.map((p, i) => {
    const a = p.clone().sub(points[(i + n - 1) % n]).normalize(), b = points[(i + 1) % n].clone().sub(p).normalize();
    const reach = turn * by / Math.max(.45, 1 + a.dot(b));
    return new THREE.Vector2(p.x - (a.y + b.y) * reach, p.y + (a.x + b.x) * reach);
  });
}
const bend = (v: number, power: number) => Math.sign(v) * Math.abs(v) ** power;

/**
 * Draws a gun's parts straight from the millimetres of its side photo. `muzzle` is where the muzzle stands along Z and `bore`
 * how high the bore is, both in metres. `level` straightens a photo taken a little off level: a lift, and a rise per millimetre back.
 */
export function traceKit(root: THREE.Object3D, id: string, { muzzle, bore, level = [0, 0] }: { muzzle: number; bore: number; level?: Traced }) {
  const z = (px: number) => muzzle + px / 1000, up = (px: number, py: number) => bore + (py + level[0] + level[1] * px) / 1000;
  const mesh = (name: string, geometry: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = root) => {
    const part = new THREE.Mesh(geometry, m); part.name = `${id}__${name}`; parent.add(part); return part;
  };
  // Extrusions are mapped in metres; a skin's pattern is drawn for a part-sized square.
  const spread = (geometry: THREE.BufferGeometry) => { const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6); return geometry; };
  const surface = (positions: number[], uvs: number[], index: number[]) => {
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index); geometry.computeVertexNormals(); return geometry;
  };
  const caps = (index: number[], turns: number, last: number) => { for (let i = 1; i < turns - 1; i++) index.push(0, i, i + 1, last, last + i + 1, last + i); };
  return {
    z, up, mesh,
    /** A side outline, `width` across the gun, its edges rounded over by `round`. */
    side(name: string, points: readonly Traced[], width: number, m: THREE.Material, { holes = [], round = Math.min(.002, width / 5), narrow = 1, x = 0, parent = root }: SideOptions = {}) {
      const flat = (list: readonly Traced[]) => list.map(([px, py]) => new THREE.Vector2(z(px), up(px, py)));
      const shape = new THREE.Shape(inset(flat(points), round)); shape.closePath();
      for (const hole of holes) { const path = new THREE.Path(inset(flat(hole), -round)); path.closePath(); shape.holes.push(path); }
      const depth = width - round * 2, geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: round, bevelThickness: round, bevelSegments: round > .003 ? 3 : 2, steps: 1, curveSegments: 4 });
      geometry.rotateY(-Math.PI / 2); geometry.translate(depth / 2, 0, 0);
      if (narrow !== 1) {
        geometry.computeBoundingBox(); const { min, max } = geometry.boundingBox!, p = geometry.attributes.position;
        for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * THREE.MathUtils.lerp(1, narrow, (p.getY(i) - min.y) / (max.y - min.y)));
        geometry.computeVertexNormals();
      }
      geometry.translate(x, 0, 0); return mesh(name, spread(geometry), m, parent);
    },
    /** A block centred on a point of the photo: `w` across, `h` high and `long` in metres. */
    box(name: string, w: number, h: number, long: number, px: number, py: number, m: THREE.Material, { x = 0, parent = root, crisp = false }: PartOptions & { /** Square edges, for parts too small to show rounded ones. */ crisp?: boolean } = {}) {
      const part = mesh(name, crisp ? new THREE.BoxGeometry(w, h, long) : new RoundedBoxGeometry(w, h, long, 1, Math.min(.0012, w / 5, h / 5, long / 5)), m, parent); part.position.set(x, up(px, py), z(px)); return part;
    },
    /** A cross-section, given as [metres across, millimetres up] down one side, run along the gun and mirrored. */
    bar(name: string, half: readonly Traced[], from: number, to: number, m: THREE.Material, { parent = root }: PartOptions = {}) {
      const points = [...half, ...half.map(([x, y]) => [-x, y] as const).reverse()].map(([x, y]) => new THREE.Vector2(x, bore + y / 1000));
      const round = .0008, shape = new THREE.Shape(inset(points, round)); shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: (to - from) / 1000 - round * 2, bevelEnabled: true, bevelSize: round, bevelThickness: round, bevelSegments: 1, steps: 1 });
      geometry.translate(0, 0, z(from) + round); return mesh(name, spread(geometry), m, parent);
    },
    /** A tube along the gun, `y` millimetres above the bore; hollow when it has an `inner` radius. */
    tube(name: string, radius: number, from: number, to: number, m: THREE.Material, { inner = 0, y = 0, x = 0, turns = 20, parent = root, taper = radius }: PartOptions & { inner?: number; y?: number; turns?: number; taper?: number } = {}) {
      const h = (to - from) / 2000, lip = Math.min(.0008, h / 2, (radius - inner) / 2);
      const profile = [[inner, -h], [radius - lip, -h], [radius, -h + lip], [taper, h - lip], [taper - lip, h], [inner, h], ...(inner ? [[inner, -h]] : [])].map(([r, v]) => new THREE.Vector2(r, v));
      const part = mesh(name, new THREE.LatheGeometry(profile, turns), m, parent); part.rotation.x = Math.PI / 2; part.position.set(x, bore + y / 1000, z((from + to) / 2)); return part;
    },
    /** A pin or drum across the gun. */
    pin(name: string, radius: number, length: number, px: number, py: number, m: THREE.Material, { x = 0, parent = root }: PartOptions = {}) {
      const part = mesh(name, new THREE.CylinderGeometry(radius, radius, length, 18), m, parent); part.rotation.z = Math.PI / 2; part.position.set(x, up(px, py), z(px)); return part;
    },
    /** A round post standing on end. */
    post(name: string, radius: number, px: number, foot: number, head: number, m: THREE.Material, { x = 0, parent = root }: PartOptions = {}) {
      const part = mesh(name, new THREE.CylinderGeometry(radius, radius, (head - foot) / 1000, 14), m, parent); part.position.set(x, up(px, (foot + head) / 2), z(px)); return part;
    },
    /** A rounded part lying along the gun, through stations front to back: position, foot, top, half-width and how far its foot leans back. `peak` draws in its top. */
    loft(name: string, stations: readonly (readonly [number, number, number, number, number?])[], m: THREE.Material, { power = .8, peak = 0, turns = 24, parent = root }: PartOptions & { power?: number; peak?: number; turns?: number } = {}) {
      const positions: number[] = [], uvs: number[] = [], index: number[] = [], n = turns + 1;
      for (const [px, foot, top, half, lean = 0] of stations) for (let i = 0; i <= turns; i++) {
        const a = i / turns * Math.PI * 2, sx = bend(Math.sin(a), power), sy = bend(Math.cos(a), power), along = px + lean * (1 - sy) / 2;
        positions.push(sx * half * (1 - peak * (sy + 1) / 2), up(px, (foot + top) / 2 + sy * (top - foot) / 2), z(along)); uvs.push(i / turns, px / 160);
      }
      for (let r = 0; r < stations.length - 1; r++) for (let i = 0; i < turns; i++) { const a = r * n + i, c = a + n; index.push(a, c, a + 1, a + 1, c, c + 1); }
      caps(index, turns, (stations.length - 1) * n); return mesh(name, surface(positions, uvs, index), m, parent);
    },
    /** A grip rounded front to back, through rows from the top down: height, front edge, rear edge and half-width. */
    grip(name: string, rows: readonly (readonly [number, number, number, number])[], m: THREE.Material, { parent = root }: PartOptions = {}) {
      const turns = 26, positions: number[] = [], uvs: number[] = [], index: number[] = [], n = turns + 1;
      for (const [y, front, back, half] of rows) for (let i = 0; i <= turns; i++) {
        const a = i / turns * Math.PI * 2, px = (front + back) / 2 - bend(Math.cos(a), .8) * (back - front) / 2;
        positions.push(bend(Math.sin(a), .8) * half, up((front + back) / 2, y), z(px)); uvs.push(i / turns, y / 160);
      }
      for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < turns; i++) { const a = r * n + i, c = a + n; index.push(a, a + 1, c, a + 1, c + 1, c); }
      const last = (rows.length - 1) * n; for (let i = 1; i < turns - 1; i++) index.push(0, i + 1, i, last, last + i, last + i + 1);
      return mesh(name, surface(positions, uvs, index), m, parent);
    },
    /** An accessory rail: a bar with a tooth every ten millimetres, facing up, down or out to one side. `seat` is the millimetre it stands on. */
    rail(name: string, from: number, to: number, seat: number, face: 'up' | 'down' | -1 | 1, m: THREE.Material, { x = 0, parent = root, crisp = false }: PartOptions & { crisp?: boolean } = {}) {
      const out = face === 'down' ? -1 : 1, across = typeof face === 'number', middle = (from + to) / 2, long = (to - from) / 1000;
      const place = (part: string, thick: number, wide: number, length: number, at: number, px: number) => across
        ? this.box(part, thick, wide, length, px, seat, m, { x: x + face * at, parent, crisp }) : this.box(part, wide, thick, length, px, seat + out * at * 1000, m, { x, parent, crisp });
      place(name, .0052, .0158, long, .0026, middle); place(`${name}-lip`, .0024, .0212, long, .0050, middle);
      for (let i = 0, n = Math.floor((to - from) / 10); i < n; i++) place(`${name}-tooth`, .0030, .0196, .0053, .0072, from + 5 + i * 10);
    },
    /** A muzzle device: a hollow tube with slots cut round it. */
    birdcage(name: string, radius: number, from: number, to: number, slots: number, m: THREE.Material, dark: THREE.Material, { parent = root, reach = .72 }: PartOptions & { reach?: number } = {}) {
      this.tube(name, radius, from, to, m, { inner: radius * .46, parent }); const long = (to - from) / 1000 * reach, middle = z(from) + long / 2 + .0022;
      for (let i = 0; i < slots; i++) { const a = (i + .5) / slots * Math.PI * 2, slot = mesh(`${name}-slot`, new THREE.BoxGeometry(radius * .3, .0016, long), dark, parent); slot.position.set(Math.sin(a) * radius * .955, bore + Math.cos(a) * radius * .955, middle); slot.rotation.z = -a; }
    },
    /** Pressed ribs down both flanks of a magazine, following its curve; `rows` give a height and the front and rear edges there. */
    ribs(name: string, rows: readonly (readonly [number, number, number])[], shares: readonly number[], width: number, m: THREE.Material, { parent = root, thick = 2.4 }: PartOptions & { thick?: number } = {}) {
      for (const share of shares) {
        const line = rows.map(([y, front, back]) => [front + (back - front) * share, y] as const);
        this.side(name, [...line.map(([px, y]) => [px + thick / 2, y] as const), ...line.map(([px, y]) => [px - thick / 2, y] as const).reverse()], width, m, { parent, round: .0006 });
      }
    },
  };
}
export type TraceKit = ReturnType<typeof traceKit>;
