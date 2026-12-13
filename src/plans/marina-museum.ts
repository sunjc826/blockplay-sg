/** The ArtScience Museum reworked, drawn in place of the tower north-east of the bay (marina-mall.ts): the owner
 * doubted the tower on 2026-12-13 and asked whether a better museum would do its job. A proposal; nothing is built.
 * As it stands the museum is a small drum on legs under open petals: it cannot be entered and shots pass through it.
 * Here it is wider, half as tall again, closed to the ground, and has a hall you walk through with a gallery above.
 * Drawn over the bigger Shoppes (marina-shoppes.ts). The shape is from general knowledge of the building and the
 * owner's photographs of the Marina Bay Sands model, not a reviewed image. */
import type { LevelPlan, PlanPoint } from '../game/level-plan';
import { MARINA_SHOPPES_PLAN } from './marina-shoppes';

const base = MARINA_SHOPPES_PLAN.ground!;
const RAD = Math.PI / 180;

/** Ten fingers in a ring round a hall, standing in a pond. Angles are degrees from east, turning towards south. */
export const MUSEUM = {
  x: 82, z: -70, hall: 8.5, body: 15, pond: 17, slot: 36, first: -4,
  /** The fingers with a door under them: towards the Shoppes street, the Esplanade and the Flyer forecourt. */
  doors: [3, 5, 9], doorWidth: 5, clear: 4.2,
  /** The gallery inside, and the rain that falls from the roof into the middle of the hall. */
  gallery: 4.8, rain: 1.2,
};
const m = MUSEUM;
export const museumPoint = (radius: number, degrees: number): PlanPoint => [m.x + Math.cos(degrees * RAD) * radius, m.z + Math.sin(degrees * RAD) * radius];
/** The middle of a finger, in degrees. */
export const fingerAngle = (i: number) => m.first + m.slot * (i + .5);
/** The tallest fingers face the bay; the lowest are on the hotel side. Every other one is a little shorter. */
export const fingerHeight = (i: number) => Math.round(22 + 7 * Math.cos((fingerAngle(i) - 190) * RAD) + (i % 2 ? -2 : 1));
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
const drive = base.streets.find(street => street.id === 'esplanade-drive')!, road = base.streets.find(street => street.id === 'east-quay')!;

export const MARINA_MUSEUM_PLAN: LevelPlan = {
  id: 'museum', district: 'marina-bay', drawn: '2026-12-13',
  title: 'A museum you can walk through, in place of the tower',
  summary: 'The ArtScience Museum stays where it is and does the job the tower was drawn for. It grows wider and half as tall again, so it shows over the Shoppes from the Esplanade steps and the Flyer forecourt. Its ten fingers come down to the ground and close into a ring, so nothing can be shot through it. Three doors lead into a round hall: one towards the Shoppes street, one towards the Esplanade, one towards the Flyer forecourt. No door faces another. Rain falls from the roof into the middle of the hall, and a gallery upstairs looks out between the fingers. Bayfront Road bends into Esplanade Drive instead of running on past the museum. The lawn north of it stays a lawn, with a path across it.',
  threads: { sketch: 'marina-museum-1-layout', ground: 'marina-museum-1-layout', massing: 'marina-museum-1-layout', walk: 'marina-museum-1-layout', corner: 'marina-museum-1-layout' },
  change: {
    frame: { minX: -45, maxX: 140, minZ: -130, maxZ: -22 },
    adds: ['museum-place', 'museum-hall', 'museum-rain', 'door-south', 'door-west', 'door-east', 'museum-south-walk', 'museum-east-walk', ...fingers.map(f => f.id)],
    removes: [{ id: 'bayfront-road-end', name: 'Road end', kind: 'road', width: 8, smooth: false, path: [[60, -52], [60, -64]] }],
  },
  sketch: {
    places: [
      { id: 'steps', name: 'Esplanade steps', at: [-24, -78], radius: 14, role: 'objective' },
      { id: 'forecourt', name: 'Flyer forecourt', at: [124, -106], radius: 14, role: 'spawn', note: 'Flyer team starts here.' },
      { id: 'shoppes-street-place', name: 'Shoppes street', at: [66, -34], radius: 10, role: 'quarter' },
      { id: 'museum-place', name: 'ArtScience Museum', at: [m.x, m.z], radius: 18, role: 'landmark', note: 'Reworked. A round hall behind three doors, with rain falling into the middle of it and a gallery upstairs. The fingers close to the ground, so it is cover from every side.' },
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
    streets: [...base.streets.filter(street => street !== drive && street !== road),
      // One bent road: Esplanade Drive turns north into Bayfront Road, short of the museum's pond.
      { ...drive, path: [[40, -65], [10, -65], [-30, -65], [-60, -64]] },
      { ...road, path: [[40, -65], [52, -67], [58, -74], [58.5, -86], [64, -112], [70, -134]] },
      door('door-south', 'South door', south), door('door-west', 'West door', west), door('door-east', 'East door', east),
      { id: 'museum-south-walk', kind: 'walk', width: 5, path: [museumPoint(m.pond + 1.5, south), [69, -49], [66, -44]] },
      { id: 'museum-east-walk', kind: 'walk', width: 5, path: [museumPoint(m.pond + 1.5, east), [107, -88], [114, -100], [122, -106]] }],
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
    note: 'The small red figures are people. Turn the view to look in through a door: the gallery and its two stairs are inside.',
    build: () => import('./marina-museum-corner').then(c => c.buildMuseumCorner()),
  },
};
