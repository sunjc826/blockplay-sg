/** Two small proposals for Marina Bay's landmarks, drawn over the agreed basin plan: a bigger Esplanade with its own
 * shape, and conservatories that read as glasshouses instead of as two more Esplanade shells. Nothing here is built.
 * The shapes were drawn from general knowledge of the buildings; no reference image was captured or reviewed for them. */
import type { LevelPlan, PlanBlock, PlanPoint } from '../game/level-plan';
import { MARINA_BASIN_PLAN } from './marina-bay-basin';

const basin = MARINA_BASIN_PLAN.ground!;
const without = (...ids: string[]) => basin.blocks.filter(block => !ids.includes(block.id));
const place = (id: string) => MARINA_BASIN_PLAN.sketch.places.find(p => p.id === id)!;

/** A theatre shell: a long oval with pointed ends. `z` is the centre of its long axis, `yaw` swings the bay end east (+) or west (−). */
export interface EsplanadeShell { id: string; name: string; x: number; z: number; length: number; width: number; height: number; yaw: number }
/** The concourse the shells stand on, grown back from today's to the boulevard pavement. */
export const ESPLANADE_LOT = { minX: -56, maxX: 24, minZ: -134, maxZ: -94.2, y: 2.4 };
export const ESPLANADE_SHELLS: readonly EsplanadeShell[] = [
  { id: 'concert-hall', name: 'Concert hall', x: -37, z: -114, length: 38, width: 27, height: 16, yaw: -.26 },
  { id: 'theatre', name: 'Theatre', x: 5, z: -113, length: 34, width: 24, height: 14, yaw: .26 },
];
/** Where today's two shells stand, for comparison: centre and half sizes. */
export const ESPLANADE_TODAY = [{ x: -36, z: -109.8, rx: 12.6, rz: 7.8, height: 7.2 }, { x: 6, z: -109.8, rx: 12.6, rz: 7.8, height: 7.2 }];
/** Half the shell's width at `s`, from −1 (the landward end) to 1 (the bay end). Both ends come to a point. */
export const shellHalfWidth = (shell: EsplanadeShell, s: number) => shell.width / 2 * Math.pow(Math.max(0, 1 - s * s), .95);
/** A point given along and across a shell, turned and moved to where the shell stands. */
export function shellPoint(shell: EsplanadeShell, along: number, across: number): PlanPoint {
  const c = Math.cos(shell.yaw), n = Math.sin(shell.yaw);
  return [shell.x + across * c + along * n, shell.z - across * n + along * c];
}
function shellOutline(shell: EsplanadeShell, steps = 14): PlanPoint[] {
  const side = (sign: number) => Array.from({ length: steps + 1 }, (_, i) => { const s = (i / steps * 2 - 1) * sign; return shellPoint(shell, s * shell.length / 2, sign * shellHalfWidth(shell, s)); });
  return [...side(1), ...side(-1).slice(1, -1)];
}

/** A conservatory: an oval glass shell that leans, low on one side and standing tall over the other. */
export interface Glasshouse { id: string; name: string; x: number; z: number; rx: number; rz: number; height: number; lean: number }
export const GLASSHOUSES: readonly Glasshouse[] = [
  { id: 'flower-dome', name: 'Flower Dome', x: 172, z: -100, rx: 14, rz: 21, height: 13, lean: -6 },
  { id: 'cloud-forest', name: 'Cloud Forest', x: 173, z: -57, rx: 13, rz: 14, height: 22, lean: -7 },
];
const oval = (x: number, z: number, rx: number, rz: number): PlanPoint[] => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * Math.PI / 6) * rx, z + Math.sin(i * Math.PI / 6) * rz] as const);

const lot = ESPLANADE_LOT;
const shellBlocks: PlanBlock[] = ESPLANADE_SHELLS.map(shell => ({ id: shell.id, name: shell.name, smooth: false, base: lot.y, height: shell.height, outline: shellOutline(shell) }));

export const MARINA_ESPLANADE_PLAN: LevelPlan = {
  id: 'esplanade', district: 'marina-bay', drawn: '2026-12-12',
  title: 'A bigger Esplanade with its own shape',
  summary: 'The two theatre shells grow to about twice their length and height and become long pointed ovals covered in sunshades, splayed open towards the bay. A lane runs between them from the steps to the boulevard.',
  threads: { sketch: 'marina-esplanade-shells', ground: 'marina-esplanade-shells', massing: 'marina-esplanade-shells', corner: 'marina-esplanade-shells' },
  sketch: {
    places: [
      { ...place('steps') },
      { ...place('centre') },
      { id: 'hall', name: 'Concert hall', at: [-37, -114], radius: 15, role: 'landmark', note: 'The larger shell, on the city side.' },
      { id: 'stage', name: 'Theatre', at: [5, -113], radius: 13, role: 'landmark', note: 'The smaller shell, on the museum side.' },
    ],
    links: [{ from: 'steps', to: 'centre', kind: 'side', via: [[-18, -98], [-15, -128], [8, -146]] }],
  },
  ground: {
    areas: [...basin.areas, { id: 'concourse', kind: 'plaza', name: 'Theatre concourse', smooth: false, outline: [[lot.minX, lot.minZ], [lot.maxX, lot.minZ], [lot.maxX, lot.maxZ], [lot.minX, lot.maxZ]] }],
    streets: [...basin.streets, { id: 'shell-lane', name: 'Shell lane', kind: 'walk', width: 6, path: [[-18, -94], [-17, -112], [-15, -128], [-12, -138]] }],
    blocks: [...without('esplanade'), ...shellBlocks],
  },
  corner: {
    name: 'The two shells from the bay', at: [-16, -110], span: 92,
    note: 'Orange rings mark where today’s two shells stand and how big they are. The small red figures are people. Grey is the concourse and the steps.',
    build: () => import('./marina-esplanade-corner').then(m => m.buildEsplanadeCorner()),
  },
};

export const MARINA_GLASSHOUSE_PLAN: LevelPlan = {
  id: 'glasshouses', district: 'marina-bay', drawn: '2026-12-12',
  title: 'Conservatories that look like glasshouses',
  summary: 'The two conservatories stop being round domes. The Flower Dome becomes long and low, the Cloud Forest short and tall, and each leans so one side stands high over the boulevard. Both stay on the ground they stand on today, and both can be walked into, with a door at each end.',
  threads: { sketch: 'marina-glasshouses', ground: 'marina-glasshouses', massing: 'marina-glasshouses', corner: 'marina-glasshouses' },
  sketch: {
    places: [
      { ...place('forecourt') }, { ...place('sands') },
      { id: 'flower', name: 'Flower Dome', at: [172, -100], radius: 18, role: 'landmark', note: 'Long and low, with white arches standing outside the glass.' },
      { id: 'cloud', name: 'Cloud Forest', at: [173, -57], radius: 14, role: 'landmark', note: 'Shorter on the ground and nearly twice as tall.' },
    ],
    links: [{ from: 'forecourt', to: 'sands', kind: 'main', via: [[146, -50]] }],
  },
  ground: {
    areas: basin.areas, streets: basin.streets,
    blocks: [...without('flower-dome', 'cloud-dome'), ...GLASSHOUSES.map(g => ({ id: g.id, name: g.name, height: g.height, outline: oval(g.x + g.lean * .25, g.z, g.rx, g.rz) }))],
  },
  corner: {
    name: 'The two conservatories from the walk', at: [172, -80], span: 96,
    note: 'The glass is drawn see-through so the inside shows. The Flower Dome has a path between flower beds and three planted terraces; the Cloud Forest has a mountain with a ramp up to a ring walk. Orange rings mark today’s two domes. The small red figures are people.',
    build: () => import('./marina-esplanade-corner').then(m => m.buildGlasshouseCorner()),
  },
};
