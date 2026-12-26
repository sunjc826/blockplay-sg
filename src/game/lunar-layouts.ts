import type { Word } from './lunar-pieces';

/**
 * Who puts up what for Lunar New Year (docs/WORLD-EVENTS.md). The owner's split, 2026-12-26: tourist districts have one
 * showpiece each, the CBD is tidy and corporate, the old shophouse streets dress their shopfronts, HDB towns have a town-centre
 * piece and what residents hang under their blocks, the private suburbs, the gardens and the industrial estate have very little, and Kampong Glam and
 * Little India only what a few shops would. Chinatown's stays the largest. Built from one set of pieces (lunar-pieces.ts).
 */
type At = readonly [x: number, z: number];
export interface LunarLayout {
  /** Roads with something hung across every so often: Chinatown's beams, round lanterns, or blossom. `columns` of lit silk hold it up, or plain poles. */
  streets?: readonly { street: string; hang: 'beam' | 'lanterns' | 'blossom'; every: number; height: number; from: number; to: number; columns?: boolean }[];
  /** Walks with fairy lights over them: the middle line's ends, how wide and high, and how often a curtain hangs across. */
  curtains?: readonly { from: At; to: At; half: number; height: number; every: number }[];
  /** The year's animal, at a share of its full 8 m. It faces +x at yaw 0. */
  animals?: readonly { x: number; z: number; yaw: number; size: number }[];
  /** Round lanterns on a wire from post to post; `bright` ones are every colour. */
  strings?: readonly { from: At; to: At; height?: number; bright?: boolean }[];
  /** Red cloth and lanterns on the walls of a street's shops, on its right (-1) or left (1) as its line runs, no further than `reach` from the kerb. */
  fronts?: readonly { street: string; side: 1 | -1; from: number; to: number; height: number; every?: number; reach?: number }[];
  /** Large words of light. */
  words?: readonly { x: number; z: number; yaw: number; word: Word; size?: number }[];
  /** A lit arch over a path: its middle, the way it faces and half its width. */
  arches?: readonly { x: number; z: number; yaw: number; half: number }[];
  towers?: readonly { x: number; z: number; size: number }[];
  blossoms?: readonly At[];
  oranges?: readonly At[];
  /** Lotuses afloat, and how high the water is. */
  lotus?: { y: number; at: readonly At[] };
  lion?: { x: number; z: number; yaw: number };
  /** Under a block: as Christmas's decks. `homemade` in the older towns. */
  decks?: readonly { x: number; z: number; along: number; length: number; ceiling: number; homemade?: boolean }[];
}
const X = 0, Z = Math.PI / 2, NORTH = Math.PI / 2, SOUTH = -Math.PI / 2;
export const LUNAR_LAYOUTS: Readonly<Record<string, LunarLayout>> = {
  chinatown: {
    streets: [{ street: 'new-bridge-road', hang: 'beam', every: 19, height: 7.2, from: 40, to: 420, columns: true }, { street: 'south-bridge-road', hang: 'lanterns', every: 17, height: 7, from: 40, to: 420, columns: true }],
    curtains: [{ from: [-49, -15], to: [23, -15], half: 6.3, height: 9.35, every: 6 }, { from: [-49, 80], to: [23, 80], half: 6.3, height: 9.35, every: 6 }],
    animals: [{ x: -112.5, z: 78, yaw: SOUTH, size: 1 }],
  },
  // Tourist districts: one showpiece each.
  'marina-bay': {
    animals: [{ x: 17.5, z: 44.5, yaw: X, size: .9 }], towers: [{ x: 46.7, z: 139.3, size: .9 }, { x: -20, z: 44, size: .75 }],
    lotus: { y: -.2, at: [[-38, 22], [-24, 30], [-8, 33], [8, 32], [24, 29], [38, 19]] },
    streets: [{ street: 'bayfront-avenue', hang: 'lanterns', every: 20, height: 7, from: 14, to: 214 }], words: [{ x: 6, z: 76, yaw: 0, word: '春' }], blossoms: [[-34, 44], [2, 44.5]],
  },
  orchard: {
    streets: [{ street: 'boulevard', hang: 'blossom', every: 14, height: 7.4, from: 60, to: 540 }],
    animals: [{ x: 62, z: 29, yaw: NORTH, size: .8 }], blossoms: [[46, 26], [46, 38], [70, 44], [46, 62], [70, 66]], words: [{ x: 57, z: 52, yaw: 0, word: '福' }], oranges: [[52, 24], [70, 24]],
  },
  harbourfront: {
    animals: [{ x: 93, z: 121, yaw: Math.PI, size: .8 }], strings: [{ from: [16, 126.5], to: [80, 127], height: 5 }], lotus: { y: -.6, at: [[24, 158], [44, 160], [62, 156], [80, 152]] },
    streets: [{ street: 'harbourfront-avenue', hang: 'lanterns', every: 18, height: 7, from: 12, to: 175 }], blossoms: [[40, 124], [66, 125]],
  },
  sentosa: {
    animals: [{ x: 24, z: -164, yaw: 0, size: .75 }, { x: 13, z: -147, yaw: .5, size: .4 }], strings: [{ from: [4, -153], to: [44, -153], bright: true }, { from: [4, -137], to: [44, -137], bright: true }],
    streets: [{ street: 'siloso-beach-walk', hang: 'lanterns', every: 20, height: 7, from: 14, to: 260 }], blossoms: [[36, -166]],
  },
  changi: {
    animals: [{ x: -72.5, z: 13.7, yaw: 0, size: .55 }], blossoms: [[-78, 13.2], [-66, 13.5]], oranges: [[-75.8, 15.8], [-69.2, 15.8]],
    streets: [{ street: 'changi-village-road', hang: 'lanterns', every: 11, height: 6.6, from: 10, to: 120 }],
  },
  // The CBD: what the towers' landlords pay for.
  'raffles-place': {
    words: [{ x: 5, z: -20, yaw: 0, word: '福', size: 1.5 }, { x: -48, z: 24, yaw: .4, word: '春' }, { x: 50, z: 24, yaw: -.4, word: '吉' }], lion: { x: 0, z: 10, yaw: 0 },
    strings: [{ from: [-15, -56], to: [-15, -10] }, { from: [14, -56], to: [14, -10] }], blossoms: [[-12, -64], [12, -64]],
    streets: [{ street: 'telok-ayer', hang: 'lanterns', every: 18, height: 7, from: 20, to: 270 }], oranges: [[-28, 69], [-22, 69], [10, 69], [16, 69]],
  },
  // The old shophouse streets: the shops' own fronts.
  'katong-joo-chiat': {
    streets: [{ street: 'east-coast', hang: 'lanterns', every: 24, height: 6.8, from: 170, to: 440 }], fronts: [{ street: 'east-coast', side: 1, from: 310, to: 470, height: 3.5 }, { street: 'east-coast', side: -1, from: 310, to: 470, height: 3.5 }],
    animals: [{ x: 68, z: 159, yaw: 0, size: .4 }], oranges: [[62, 161], [73, 161.5]],
  },
  geylang: {
    streets: [{ street: 'lor29', hang: 'lanterns', every: 16, height: 6.6, from: 14, to: 130 }, { street: 'lor35', hang: 'lanterns', every: 16, height: 6.6, from: 14, to: 130 }],
    fronts: [{ street: 'lor29', side: 1, from: 14, to: 130, height: 3.5 }, { street: 'lor29', side: -1, from: 14, to: 130, height: 3.5 }], animals: [{ x: 178.5, z: -145.7, yaw: Z, size: .4 }],
  },
  // Other people's quarters: a few shops' own.
  'kampong-glam': { strings: [{ from: [214, -42], to: [228, -42] }], oranges: [[216, -46], [224, -45]] },
  'little-india': { fronts: [{ street: 'jalan-besar', side: -1, from: 110, to: 190, height: 3.5, every: 16 }], strings: [{ from: [146, 112], to: [160, 112] }] },
  // HDB towns: a piece at the town centre and what residents put up themselves.
  'toa-payoh': {
    animals: [{ x: -116, z: -148.5, yaw: SOUTH, size: .5 }], strings: [{ from: [-84, -163], to: [-84, -127], height: 5 }], arches: [{ x: -84.5, z: -168, yaw: 0, half: 5 }], oranges: [[-119, -145], [-113, -145]],
    decks: [{ x: 14, z: 113, along: Z, length: 8, ceiling: 3.4, homemade: true }, { x: 89, z: -187, along: X, length: 8, ceiling: 3.4, homemade: true }],
  },
  queenstown: {
    animals: [{ x: 4.3, z: 43.5, yaw: 0, size: .4 }], strings: [{ from: [12, 57], to: [44, 57] }],
    decks: [{ x: -69, z: -42, along: Z, length: 8, ceiling: 3.14, homemade: true }, { x: 57, z: 105, along: Z, length: 8, ceiling: 2.94, homemade: true }],
  },
  bishan: {
    animals: [{ x: 29.3, z: 56.5, yaw: NORTH, size: .5 }], arches: [{ x: 29, z: 38, yaw: 0, half: 4 }], strings: [{ from: [23.5, 42], to: [23.5, 58] }],
    decks: [{ x: -217, z: -148, along: Z, length: 8, ceiling: 3.4, homemade: true }, { x: -160, z: 41, along: X, length: 8, ceiling: 3.4, homemade: true }, { x: 44, z: -133, along: Z, length: 8, ceiling: 3.4, homemade: true }],
  },
  yishun: {
    animals: [{ x: -65, z: -70, yaw: SOUTH, size: .65 }], strings: [{ from: [-112, -83], to: [-34, -83], height: 5.4 }], arches: [{ x: -76, z: -100, yaw: 0, half: 5 }], decks: [{ x: -150, z: -104, along: X, length: 8, ceiling: 3.2, homemade: true }],
  },
  tampines: {
    animals: [{ x: 60.5, z: 9.6, yaw: 0, size: .6 }], strings: [{ from: [12, 8], to: [50, 8] }, { from: [69, 8], to: [98, 8] }], blossoms: [[36, 60], [66, 62]],
    decks: [{ x: -207, z: -42, along: Z, length: 8, ceiling: 3.3 }, { x: 177, z: -33, along: Z, length: 8, ceiling: 3.3 }, { x: -81, z: 138, along: Z, length: 8, ceiling: 3.3 }],
  },
  woodlands: {
    animals: [{ x: -16.3, z: 75.5, yaw: SOUTH, size: .65 }], strings: [{ from: [-31, 69], to: [-1, 69] }, { from: [-31, 88], to: [-1, 88] }], words: [{ x: -25.5, z: 81, yaw: .5, word: '福', size: .9 }],
    decks: [{ x: -120, z: -55, along: Z, length: 8, ceiling: 3.4 }, { x: 18, z: 149, along: Z, length: 8, ceiling: 3.4 }, { x: -123, z: 137, along: X, length: 8, ceiling: 3.4 }],
  },
  punggol: {
    animals: [{ x: 12.7, z: -34, yaw: NORTH, size: .6 }], strings: [{ from: [-28, -38], to: [2, -38] }, { from: [24, -38], to: [50, -38] }], lotus: { y: -.6, at: [[-20, -62], [0, -60], [12, -57], [44, -58]] },
    decks: [{ x: -244, z: 84, along: X, length: 8, ceiling: 3.4 }, { x: -220, z: 111, along: X, length: 8, ceiling: 3.4 }, { x: -175, z: -69, along: X, length: 8, ceiling: 3.4 }],
  },
  // An HDB town with the Chinese Garden in it.
  'jurong-lake': {
    animals: [{ x: 101, z: -82, yaw: Z, size: .65 }], towers: [{ x: -76, z: -44, size: .7 }], strings: [{ from: [-113, -45.5], to: [-87, -45.5] }, { from: [-79, -10], to: [-84, 20] }], lotus: { y: -.6, at: [[-52, -44], [-46, -18], [-38, -42], [-66, -78], [-50, 8]] },
    decks: [{ x: -256, z: 24, along: X, length: 8, ceiling: 3.4 }, { x: 149, z: 174, along: Z, length: 8, ceiling: 3.4 }, { x: -148, z: -189, along: Z, length: 8, ceiling: 3.4 }],
  },
  // Private suburbs: the shops, and a pot either side of the way in.
  'upper-thomson': { strings: [{ from: [50, -72], to: [50, -22] }], fronts: [{ street: 'upper-thomson-road', side: -1, from: 165, to: 245, height: 3.5, every: 11, reach: 26 }], oranges: [[56, -48], [56, -42]] },
  'bukit-timah': { strings: [{ from: [-52, 58], to: [-30, 64] }], oranges: [[-36, 65.5], [-33, 65.5]] },
  // Gardens, island and shipyard: hardly any.
  'botanic-gardens': { blossoms: [[24, 243.5], [32.5, 244.5], [44, 243.5], [6, 103]], animals: [{ x: 37.5, z: 243.2, yaw: 0, size: .4 }], oranges: [[28, 241], [47, 241]] },
  'pulau-ubin': { strings: [{ from: [-84, 131], to: [-67, 131], height: 4.2 }, { from: [-6, 150], to: [8, 150], height: 4.2 }] },
  tuas: { strings: [{ from: [-112, -107], to: [-94, -107], height: 4.2 }], oranges: [[-105, -105], [-99, -105]] },
};
