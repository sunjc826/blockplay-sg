/** A piece of the Marina Bay basin plan, drawn before it was built: a shopping arcade beside the Esplanade and
 * a tower across Bayfront Road, on the two lawns north-east of the bay. The arcade is built as the Esplanade Mall
 * (src/game/marina-arcade.ts) after the owner agreed the mall on 2026-12-13: a metre narrower, to leave a grass verge
 * by the road, and with its second stair outside the south-west instead of at the north end. The tower is not
 * planned: the museum was rebuilt to do its job. This file is the drawing as it was proposed.
 * Drawn on today's roads and levels. The shapes are from general knowledge of Marina Centre, not a reviewed image. */
import type { LevelPlan, PlanPoint } from '../game/level-plan';
import { MARINA_ESPLANADE_PLAN } from './marina-esplanade';

const base = MARINA_ESPLANADE_PLAN.ground!;
const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** The arcade: two blocks with a passage between them, in line with the Esplanade's east stair. The ground floor
 * stands back behind columns on both long sides; the upper floor stands back on the west to leave an open gallery. */
export const MALL = {
  minX: 34, maxX: 54, minZ: -124, maxZ: -76, storey: 5.5, height: 11,
  /** The passage through, from the stair side to Bayfront Road. */
  passage: { minZ: -111, maxZ: -105 },
  /** How far the ground floor stands back behind its columns, and how deep the gallery above the west walk is. */
  walk: 3, bay: 6,
};
/** The tower: a low podium with a lobby cut through it, a square shaft, and a pointed crown. */
export const TOWER = {
  podium: { minX: 72, maxX: 106, minZ: -120, maxZ: -84, height: 9 },
  /** Set south of the arcade's passage, so the way from the stair to the forecourt bends at the road and nobody sees down all of it. */
  lobby: { minZ: -100, maxZ: -92, clear: 6 },
  shaft: { x: 89, z: -102, side: 24, top: 50 }, crown: 11,
};
const mall = MALL, tower = TOWER, half = tower.shaft.side / 2;

export const MARINA_MALL_PLAN: LevelPlan = {
  id: 'mall', district: 'marina-bay', drawn: '2026-12-12',
  title: 'An arcade and a tower north-east of the bay',
  summary: 'The arcade is built, as the Esplanade Mall; the tower is not planned, since the museum was rebuilt to do its job. What follows is the drawing as it was proposed. The two lawns between the Esplanade and the Flyer get buildings. A shopping arcade stands beside the Esplanade with a passage through it in line with the east stair, and a tower with a pointed crown stands across Bayfront Road with a lobby you can walk through, set off the line of the passage so the way bends at the road. The two small towers that flank the road today go.',
  threads: { sketch: 'marina-mall-1-layout', ground: 'marina-mall-1-layout', massing: 'marina-mall-1-layout', walk: 'marina-mall-1-layout', corner: 'marina-mall-2-look' },
  overview: 'marina-mall-0-start',
  change: {
    frame: { minX: -62, maxX: 196, minZ: -190, maxZ: -40 },
    adds: ['arcade', 'lobby', 'arcade-court', 'tower-court', 'arcade-passage', 'lobby-walk', 'arcade-north', 'arcade-south', 'tower-podium-north', 'tower-podium-south', 'tower-shaft'],
  },
  sketch: {
    places: [
      { id: 'steps', name: 'Esplanade steps', at: [-24, -78], radius: 14, role: 'objective' },
      { id: 'forecourt', name: 'Flyer forecourt', at: [126, -108], radius: 16, role: 'spawn', note: 'Flyer team starts here.' },
      { id: 'arcade', name: 'Arcade', at: [44, -100], radius: 16, role: 'quarter', note: 'New. A covered walk on each long side, a passage through the middle, and an open gallery upstairs that looks over the Esplanade concourse.' },
      { id: 'lobby', name: 'Tower lobby', at: [89, -96], radius: 16, role: 'quarter', note: 'New. A lobby cut through the podium from Bayfront Road to the forecourt side. The tower above is solid.' },
      { id: 'shell', name: 'Esplanade', at: [-15, -112], radius: 30, role: 'landmark' },
      { id: 'wheel', name: 'Singapore Flyer', at: [155, -160], radius: 18, role: 'landmark' },
      { id: 'lotus', name: 'ArtScience Museum', at: [81, -62], radius: 12, role: 'landmark' },
    ],
    links: [
      { from: 'steps', to: 'arcade', kind: 'main', via: [[-10, -96], [20, -106], [30, -108]] },
      { from: 'arcade', to: 'lobby', kind: 'main', via: [[57, -108], [66, -97]] },
      { from: 'lobby', to: 'forecourt', kind: 'main' },
      { from: 'steps', to: 'forecourt', kind: 'side', via: [[30, -68], [62, -70], [112, -78]] },
    ],
  },
  ground: {
    areas: [...base.areas,
      { id: 'arcade-court', kind: 'plaza', name: 'Arcade court', smooth: false, outline: box(28, -127, 56, -73) },
      { id: 'tower-court', kind: 'plaza', name: 'Tower court', smooth: false, outline: box(69, -123, 110, -81) }],
    streets: [...base.streets,
      { id: 'arcade-passage', name: 'Passage', kind: 'walk', width: 6, smooth: false, path: [[28.4, -108], [56, -108]] },
      { id: 'lobby-walk', name: 'Lobby', kind: 'walk', width: 8, smooth: false, path: [[67, -96], [112, -96]] }],
    blocks: [...base.blocks.filter(b => b.id !== 'esplanade-mall' && b.id !== 'centre-tower' && b.id !== 'flyer-terminal'),
      // The wheel as it stands: thin, edge-on to the boulevard. It has no footprint in the level, so it is drawn here.
      { id: 'flyer-wheel', keep: true, smooth: false, height: 34, outline: box(139, -162, 171, -158) },
      { id: 'arcade-north', name: 'Arcade', smooth: false, height: mall.height, outline: box(mall.minX, mall.minZ, mall.maxX, mall.passage.minZ) },
      { id: 'arcade-south', name: 'Arcade', smooth: false, height: mall.height, outline: box(mall.minX, mall.passage.maxZ, mall.maxX, mall.maxZ) },
      { id: 'tower-podium-north', name: 'Tower', smooth: false, height: tower.podium.height, outline: box(tower.podium.minX, tower.podium.minZ, tower.podium.maxX, tower.lobby.minZ) },
      { id: 'tower-podium-south', name: 'Tower', smooth: false, height: tower.podium.height, outline: box(tower.podium.minX, tower.lobby.maxZ, tower.podium.maxX, tower.podium.maxZ) },
      { id: 'tower-shaft', name: 'Tower', smooth: false, base: tower.lobby.clear, height: tower.shaft.top + tower.crown - tower.lobby.clear, outline: box(tower.shaft.x - half, tower.shaft.z - half, tower.shaft.x + half, tower.shaft.z + half) }],
  },
  walk: [
    { name: 'Top of the Esplanade’s east stair, towards the arcade', at: [23, -108], look: [44, -108], note: 'The passage lines up with the stair. It ends on the tower’s podium, not on the lobby, which is off to the right.' },
    { name: 'Bayfront Road, looking north between the two', at: [62, -74], look: [62, -120] },
    { name: 'Leaving the Flyer forecourt, towards the lobby', at: [118, -96], look: [89, -96] },
    { name: 'The Esplanade steps, towards the north-east', at: [-10, -80], look: [60, -104], note: 'Whether the tower shows over the theatre shell.' },
  ],
  corner: {
    name: 'The arcade and the tower', at: [66, -102], span: 100,
    note: 'The arcade is on the left with its gallery facing the Esplanade; the tower is on the right. The small red figures are people. The white block is the east end of the Esplanade concourse and its stair.',
    build: () => import('./marina-mall-corner').then(m => m.buildMallCorner()),
  },
};
