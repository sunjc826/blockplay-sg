/** The rail corridor: the old railway line as a trail in a shallow cutting, on the slant from the west edge to the
 * south edge (docs/QUEENSTOWN-LANDSCAPE.md, "Tanglin Halt market and the corridor"). An authored line, not a survey.
 * The terrain raises its banks from this, the scene lays the trail on it, and the map draws it. */
type Point = readonly [number, number];
const CONTROL: readonly Point[] = [[-260, 84], [-214, 90], [-172, 100], [-142, 118], [-136, 146], [-130, 172], [-108, 194], [-78, 212]];
/** The trail runs at lawn level between two earth banks: the game's ground cannot go below zero (arena snapshots
 * reject it), so the cutting is made by raising its sides. `floor` is the flat floor's half width; each bank climbs
 * to `height` by `crest`, stays there to `shoulder` and is back on the lawn by `foot`. */
export const QUEENSTOWN_CUTTING = { height: 1.6, floor: 3, crest: 5.5, shoulder: 7.5, foot: 10.5, fade: 22 } as const;
/** Where the banks are left open so the trail can be reached on the level: the market square, and the old halt. */
const GAPS: readonly Point[] = [[-199, 93], [-138, 134]];
export const QUEENSTOWN_CORRIDOR: readonly Point[] = (() => {
  const n = CONTROL.length, at = (i: number) => CONTROL[Math.max(0, Math.min(n - 1, i))], out: Point[] = [];
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < 6; s++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = s / 6, t2 = t * t, t3 = t2 * t;
    const axis = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
    out.push([axis(0), axis(1)]);
  }
  out.push(CONTROL[n - 1]); return out;
})();
const starts: number[] = [0];
for (let i = 1; i < QUEENSTOWN_CORRIDOR.length; i++) starts.push(starts[i - 1] + Math.hypot(QUEENSTOWN_CORRIDOR[i][0] - QUEENSTOWN_CORRIDOR[i - 1][0], QUEENSTOWN_CORRIDOR[i][1] - QUEENSTOWN_CORRIDOR[i - 1][1]));
const LENGTH = starts.at(-1)!;
/** Distance from the trail's centre line, and how far along it the nearest point is. */
export function queenstownCorridorAt(x: number, z: number) {
  let distance = Infinity, along = 0;
  for (let i = 1; i < QUEENSTOWN_CORRIDOR.length; i++) {
    const a = QUEENSTOWN_CORRIDOR[i - 1], b = QUEENSTOWN_CORRIDOR[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < distance) { distance = d; along = starts[i - 1] + (starts[i] - starts[i - 1]) * t; }
  }
  return { distance, along };
}
const gapsAlong = GAPS.map(([x, z]) => queenstownCorridorAt(x, z).along);
/** How far the banks stand above the lawn here. They run out to nothing at both edges of the district and at each gap. */
export function queenstownCuttingBank(x: number, z: number) {
  if (x > -60 || z < 60) return 0;
  const { distance, along } = queenstownCorridorAt(x, z), { height, floor, crest, shoulder, foot, fade } = QUEENSTOWN_CUTTING;
  if (distance <= floor || distance >= foot) return 0;
  const ends = Math.max(0, Math.min(1, along / fade, (LENGTH - along) / fade));
  const open = Math.min(1, ...gapsAlong.map(gap => Math.max(0, (Math.abs(along - gap) - 5) / 6)));
  return height * ends * open * (distance < crest ? (distance - floor) / (crest - floor) : distance <= shoulder ? 1 : (foot - distance) / (foot - shoulder));
}
