/** The ArtScience Museum reworked, drawn in place of the tower north-east of the bay (marina-mall.ts): the owner
 * doubted the tower on 2026-12-13 and asked whether a better museum would do its job. The owner agreed this in
 * conversation the same day and it was built (src/game/marina-museum.ts); the plan now draws the built museum.
 * As it stood the museum was a small drum on legs under open petals: it could not be entered and shots passed through.
 * The shape is from general knowledge of the building and the owner's photographs of the Marina Bay Sands model,
 * not a reviewed image. */
import type { LevelPlan, PlanPoint } from '../game/level-plan';
import { MARINA_SHOPPES_PLAN } from './marina-shoppes';
import { MARINA_MUSEUM, MUSEUM_EAST_PATH, fingerAngle, fingerHeight } from '../game/marina-museum';

const base = MARINA_SHOPPES_PLAN.ground!;
const RAD = Math.PI / 180, built = MARINA_MUSEUM;

/** Ten fingers in a ring round a hall, standing in a moat, as built. Angles are degrees from east, turning towards south. */
export const MUSEUM = { x: built.x, z: built.z, hall: built.hall, body: built.body, pond: built.pond, slot: built.slot, first: built.first,
  doors: built.doors, doorWidth: built.doorWidth, clear: built.clear, gallery: built.gallery.y, rain: built.rainHole };
const m = MUSEUM;
export const museumPoint = (radius: number, degrees: number): PlanPoint => [m.x + Math.cos(degrees * RAD) * radius, m.z + Math.sin(degrees * RAD) * radius];
export { fingerAngle, fingerHeight };
const arc = (radius: number, from: number, to: number, steps = 6): PlanPoint[] => Array.from({ length: steps + 1 }, (_, k) => museumPoint(radius, from + (to - from) * k / steps));
const ring = (radius: number, steps = 40) => arc(radius, 0, 360 - 360 / steps, steps - 1);
const wedge = (from: number, to: number, inner = to, outer = to) => [...arc(m.hall, from, inner), ...arc(m.body, outer, from)];
/** How far round the ring half a doorway reaches, at a radius. */
const jamb = (radius: number) => Math.asin(m.doorWidth / 2 / radius) / RAD;

const fingers = Array.from({ length: 10 }, (_, i) => {
  const from = m.first + m.slot * i, to = from + m.slot, mid = fingerAngle(i), height = fingerHeight(i);
  if (!m.doors.includes(i)) return [{ id: `museum-finger-${i}`, smooth: false, height, outline: wedge(from, to) }];
  // A doorway in the plan is an open slot between two jambs. The finger closes over it; the corner drawing shows that.
  return [{ id: `museum-finger-${i}-a`, smooth: false, height, outline: wedge(from, to, mid - jamb(m.hall), mid - jamb(m.body)) },
    { id: `museum-finger-${i}-b`, smooth: false, height, outline: [...arc(m.hall, mid + jamb(m.hall), to), ...arc(m.body, to, mid + jamb(m.body))] }];
}).flat();
const [south, west, east] = m.doors.map(fingerAngle);
const door = (id: string, name: string, angle: number) => ({ id, name, kind: 'bridge' as const, width: m.doorWidth, deck: .6, smooth: false, path: [museumPoint(m.pond + 1.5, angle), museumPoint(m.hall - 1, angle)] });

export const MARINA_MUSEUM_PLAN: LevelPlan = {
  id: 'museum', district: 'marina-bay', drawn: '2026-12-13',
  title: 'A museum you can walk through, in place of the tower',
  summary: 'Built. The ArtScience Museum stands where it did, a little east of the old one, and does the job the tower was drawn for. It is wider and half as tall again, so it shows over the Shoppes from the Esplanade steps and the Flyer forecourt. Its ten fingers come down to the ground and close into a ring, so nothing can be shot through it. Three doors lead into a round hall: one towards the Shoppes street, one towards the Esplanade, one towards the Flyer forecourt. No door faces another. Rain falls from the roof into a pool in the middle of the hall. Two stairs by the east door climb to a gallery over the other two doors. The roads are as they were.',
  threads: { sketch: 'marina-museum-1-layout', ground: 'marina-museum-1-layout', massing: 'marina-museum-1-layout', walk: 'marina-museum-1-layout', corner: 'marina-museum-1-layout' },
  change: {
    frame: { minX: -45, maxX: 140, minZ: -130, maxZ: -22 },
    // What the proposal added. All of it has since been built.
    adds: ['museum-place', 'museum-hall', 'museum-rain', 'door-south', 'door-west', 'door-east', 'museum-east-walk', ...fingers.map(f => f.id)],
  },
  sketch: {
    places: [
      { id: 'steps', name: 'Esplanade steps', at: [-24, -78], radius: 14, role: 'objective' },
      { id: 'forecourt', name: 'Flyer forecourt', at: [124, -106], radius: 14, role: 'spawn', note: 'Flyer team starts here.' },
      { id: 'shoppes-street-place', name: 'Shoppes street', at: [66, -34], radius: 10, role: 'quarter' },
      { id: 'museum-place', name: 'ArtScience Museum', at: [m.x, m.z], radius: 18, role: 'landmark', note: 'Built. A round hall behind three doors, with rain falling into the middle of it and a gallery upstairs. The fingers close to the ground, so it is cover from every side.' },
      { id: 'hotel', name: 'Hotel', at: [91, -40], radius: 9, role: 'landmark' },
    ],
    links: [
      { from: 'steps', to: 'museum-place', kind: 'main', via: [[10, -58], [44, -58], [60, -72]] },
      { from: 'museum-place', to: 'forecourt', kind: 'main', via: [[104, -82], [112, -98]] },
      { from: 'museum-place', to: 'shoppes-street-place', kind: 'main', via: [[71, -52]] },
    ],
  },
  ground: {
    areas: [...base.areas,
      // The pond is a ring, so the hall floor inside it shows.
      { id: 'museum-pond', kind: 'water', name: 'Lily pond', smooth: false, outline: [...ring(m.pond), museumPoint(m.pond, 0), ...ring(m.hall).reverse(), museumPoint(m.hall, 0)] },
      { id: 'museum-hall', kind: 'plaza', name: 'Hall', smooth: false, outline: ring(m.hall + .2) }],
    streets: [...base.streets,
      door('door-south', 'South door', south), door('door-west', 'West door', west), door('door-east', 'East door', east),
      { id: 'museum-east-walk', kind: 'walk', width: 4, smooth: false, path: MUSEUM_EAST_PATH.map(p => [p.x, p.z] as PlanPoint) }],
    blocks: [...base.blocks.filter(b => b.id !== 'museum'), ...fingers,
      { id: 'museum-rain', smooth: false, height: 12, outline: ring(m.rain, 12) }],
  },
  walk: [
    { name: 'Off the Helix Bridge, towards the museum', at: [54, -42], look: [m.x, m.z] },
    { name: 'The north end of the Shoppes street', at: [66, -45], look: [m.x - 3, m.z + 6], note: 'The south door is ahead. The massing leaves the doorway open to the sky; the finger closes over it.' },
    { name: 'In the south door, looking through the hall', at: museumPoint(m.body + 1, south), look: [m.x, m.z], note: 'The column in the middle is the falling rain. Neither of the other doors is straight ahead.' },
    { name: 'Leaving the Flyer forecourt', at: [118, -104], look: [m.x, m.z], note: 'This is the view the tower was drawn to fill.' },
    { name: 'The Esplanade steps, towards the north-east', at: [-10, -80], look: [m.x, m.z], note: 'Whether the museum shows from across the bay.' },
  ],
  corner: {
    name: 'The museum', at: [m.x, m.z], span: 64,
    note: 'The drawing the museum was built from; the stairs and gallery are where they were built. The small red figures are people.',
    build: () => import('./marina-museum-corner').then(c => c.buildMuseumCorner()),
  },
};
