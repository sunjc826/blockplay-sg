/** Two small proposals for Marina Bay's landmarks, drawn over the agreed basin plan: a bigger Esplanade with its own
 * shape, and conservatories that read as glasshouses instead of as two more Esplanade shells. Nothing here is built.
 * The shapes were drawn from general knowledge of the buildings; no reference image was captured or reviewed for them. */
import type { LevelPlan, PlanBlock, PlanPoint } from '../game/level-plan';
import { MARINA_BASIN_PLAN } from './marina-bay-basin';
import { MARINA_GLASSHOUSES } from '../game/marina-glasshouses';
import { MARINA_SHELLS, shellOutline } from '../game/marina-esplanade-shells';

const basin = MARINA_BASIN_PLAN.ground!;
const without = (...ids: string[]) => basin.blocks.filter(block => !ids.includes(block.id));
const place = (id: string) => MARINA_BASIN_PLAN.sketch.places.find(p => p.id === id)!;

/** The shells as drawn. They have since been built from these numbers (src/game/marina-esplanade-shells.ts), a
 * little smaller than first drawn so the concourse could stop short of the boulevard pavement. */
export const ESPLANADE_SHELLS = MARINA_SHELLS;
/** The concourse the shells stand on, grown back from the old one towards the boulevard. */
export const ESPLANADE_LOT = { minX: -52, maxX: 22, minZ: -130, maxZ: -94.2, y: 2.4 };
/** Where the two domes they replaced stood, for comparison: centre and half sizes. */
export const ESPLANADE_TODAY = [{ x: -36, z: -109.8, rx: 12.6, rz: 7.8, height: 7.2 }, { x: 6, z: -109.8, rx: 12.6, rz: 7.8, height: 7.2 }];

/** The conservatories as drawn. They have since been built from these numbers (src/game/marina-glasshouses.ts). */
export const GLASSHOUSES = MARINA_GLASSHOUSES;
const oval = (x: number, z: number, rx: number, rz: number): PlanPoint[] => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * Math.PI / 6) * rx, z + Math.sin(i * Math.PI / 6) * rz] as const);

const lot = ESPLANADE_LOT;
const shellBlocks: PlanBlock[] = ESPLANADE_SHELLS.map(shell => ({ id: shell.id, name: shell.name, smooth: false, base: lot.y, height: shell.height, outline: shellOutline(shell) }));

export const MARINA_ESPLANADE_PLAN: LevelPlan = {
  id: 'esplanade', district: 'marina-bay', drawn: '2026-12-12',
  title: 'A bigger Esplanade with its own shape',
  summary: 'The two theatre shells grow to about half as long again and twice the height, and become long pointed ovals covered in sunshades, splayed open towards the bay. A roofed lane runs between them from the steps to a stair down to the boulevard.',
  threads: { sketch: 'marina-esplanade-shells', ground: 'marina-esplanade-shells', massing: 'marina-esplanade-shells', corner: 'marina-esplanade-shells' },
  sketch: {
    places: [
      { ...place('steps') },
      { ...place('centre') },
      { id: 'hall', name: 'Concert hall', at: [-35, -112], radius: 15, role: 'landmark', note: 'The larger shell, on the city side.' },
      { id: 'stage', name: 'Theatre', at: [5.5, -112], radius: 13, role: 'landmark', note: 'The smaller shell, on the museum side.' },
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
    note: 'These are the pieces the game now builds. Orange rings mark the two domes they replaced. The small red figures are people. Grey is the concourse and the steps.',
    build: () => import('./marina-esplanade-corner').then(m => m.buildEsplanadeCorner()),
  },
};

export const MARINA_GLASSHOUSE_PLAN: LevelPlan = {
  id: 'glasshouses', district: 'marina-bay', drawn: '2026-12-12',
  title: 'Conservatories that look like glasshouses',
  summary: 'The two conservatories stop being round domes. The Flower Dome becomes long and low, the Cloud Forest short and tall, and each leans so one side stands high over the boulevard. Both stay on the ground they stand on today. The glass is see-through and a garden is modelled inside each; nobody goes in.',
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
    note: 'These are the pieces the game now builds. The Flower Dome has a path between flower beds and a planted bank with trees; the Cloud Forest has a mountain with a ramp up to a ring walk. Both are seen into, not entered. Orange rings mark the two domes they replaced. The small red figures are people.',
    build: () => import('./marina-esplanade-corner').then(m => m.buildGlasshouseCorner()),
  },
};
