import type { LevolutionBinding } from './levolution';
import './levolution-catalog';

/**
 * Which arena runs which Levolution event on which of its stage parts. No
 * coordinates: a part that moves in a redesign takes its event with it, and
 * levolution-bindings.test.ts builds every arena named here and fails on a
 * part that has been renamed or removed.
 */
export const LEVOLUTION_BINDINGS: readonly LevolutionBinding[] = [
  // Both gantries go on the same clock; the east one warns three seconds longer, so the yard comes down west then east.
  { id: 'container-yard-west', arena: 'container-yard', archetype: 'gantry-collapse', name: 'West gantry',
    parts: { crane: 'stacking-crane-west', first: 'container-stack-b', second: 'container-stack-a' },
    triggers: [{ kind: 'blast', role: 'crane', health: 300 }, { kind: 'clock', at: .6 }] },
  { id: 'container-yard-east', arena: 'container-yard', archetype: 'gantry-collapse', name: 'East gantry', warning: 9,
    parts: { crane: 'stacking-crane-east', first: 'container-stack-c', second: 'container-stack-d' },
    triggers: [{ kind: 'blast', role: 'crane', health: 300 }, { kind: 'clock', at: .6 }] },
  // Trees: a squall is not needed, only time or a blast at the roots.
  ...([['timah-corridor', 'corridor-tree'], ['timah-beauty-world', 'forecourt-tree'], ['thomson-crossing', 'street-tree'], ['thomson-windsor', 'trail-tree'], ['jurong-gardens', 'garden-tree'], ['ubin-village', 'village-tree'], ['gardens-cool-house', 'lawn-tree'],
    ['raffles-square', 'square-tree'], ['raffles-riverfront', 'square-tree'], ['raffles-boat-quay', 'quay-tree'], ['raffles-change-alley', 'alley-tree'], ['queenstown-green', 'green-tree'], ['queenstown-town-centre', 'court-tree'], ['queenstown-stirling', 'court-tree'], ['queenstown-strathmore', 'lane-tree'], ['kampong-istana', 'istana-tree'], ['marina-gardens', 'garden-tree'], ['orchard-emerald', 'hill-tree'], ['chinatown-temple', 'pagoda-tree'], ['yishun-interchange', 'avenue-tree'], ['geylang-village', 'village-tree'], ['toa-payoh-central', 'mall-tree']] as const).map(([arena, part]): LevolutionBinding => ({
    id: `${arena}-tree`, arena, archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: part }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .5 }] })),
  // Shelters and awnings: the overhead cover goes and what is left is low cover.
  ...([['smith-street', 'street-canopy', 'Street canopy'], ['sentosa-fort', 'battery-shade', 'Battery shade'], ['sentosa-imbiah', 'summit-shade', 'Summit shade'], ['tuas-workshops', 'lorry-awning', 'Lorry awning'], ['woodlands-park', 'lawn-shelter', 'Lawn shelter'], ['harbour-gateway', 'gate-canopy', 'Inspection canopy'], ['harbourfront-cruise', 'coach-awning', 'Coach shelter'], ['kampong-courts', 'court-awning', 'Court awning'], ['changi-arrival', 'arrival-canopy', 'Arrival canopy'], ['changi-village', 'lane-awning', 'Lane awning'], ['yishun-chong-pang', 'hawker-awning', 'Hawker awning'], ['yishun-northpoint', 'market-tent', 'Food tent'], ['little-india-temple', 'garland-shelter', 'Garland shelter'], ['little-india-tekka', 'tekka-shelter', 'Taxi shelter'], ['kampong-bazaar', 'bazaar-tent', 'Dining tent'], ['geylang-serai', 'bazaar-tent', 'Dining tent'], ['katong-food-centre', 'dunman-awning', 'Food centre awning'], ['tampines-market', 'market-awning', 'Market awning'], ['tampines-square', 'square-tent', 'Event tent'], ['toa-payoh-market', 'yard-awning', 'Yard awning'], ['bishan-court', 'court-shelter', 'Court shelter'], ['bishan-junction', 'place-awning', 'Place awning'], ['punggol-point', 'point-shelter', 'Park shelter'], ['punggol-hawker', 'hawker-awning', 'Hawker awning'], ['jurong-science', 'forecourt-tent', 'Event tent'], ['jurong-lakeside', 'ramble-shelter', 'Garden shelter'], ['woodlands-marsiling', 'forecourt-awning', 'Station awning'], ['gardens-tanglin-gate', 'court-awning', 'Court awning'], ['gardens-palm-valley', 'valley-shelter', 'Valley shelter'], ['ubin-quarry', 'quarry-shed', 'Stone shed'], ['ubin-chek-jawa', 'fork-shed', 'Bicycle shelter'], ['ubin-kampong', 'orchard-shed', 'Fruit shed']] as const).map(([arena, part, name]): LevolutionBinding => ({
    id: `${arena}-canopy`, arena, archetype: 'give-way', name, banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: part }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .55 }] })),
  { id: 'tampines-hub-lockdown', arena: 'tampines-hub', archetype: 'lockdown', name: 'West concourse', parts: { gate: 'west-concourse-shutters' }, triggers: [{ kind: 'clock', at: .5 }] },
  { id: 'chinatown-complex-lockdown', arena: 'chinatown-complex', archetype: 'lockdown', name: 'Market shutters', parts: { gate: 'market-shutters' }, triggers: [{ kind: 'clock', at: .5 }] },
  // Blackouts only show after dark; by day the kiosk burns out and nothing else changes.
  ...(['geylang-lorongs', 'little-india-lanes', 'yishun-courts'] as const).map((arena): LevolutionBinding => ({
    id: `${arena}-blackout`, arena, archetype: 'substation', name: 'Substation', parts: { kiosk: 'substation' }, triggers: [{ kind: 'blast', role: 'kiosk', health: 150 }, { kind: 'clock', at: .5 }] })),
  // Floods: the clock only. Nothing a player does brings the water.
  ...([['orchard-boulevard', 'boulevard-flood', 'Boulevard', .5], ['orchard-belt', 'boulevard-flood', 'Boulevard', .5], ['punggol-green', 'waterway-flood', 'Waterway', .5],
    ['dragon-courtyard', 'courtyard-flood', 'Water main', .5], ['katong-court', 'street-flood', 'Water main', .5], ['sentosa-palms', 'beach-tide', 'Tide', .45]] as const).map(([arena, part, name, at]): LevolutionBinding => ({
    id: `${arena}-flood`, arena, archetype: 'flash-flood', name, ...(name === 'Tide' ? { banner: 'TIDE COMING IN · THE BEACH SIDE FLOODS' } : name === 'Water main' ? { banner: 'WATER MAIN BURST · LOW GROUND FLOODS' } : {}),
    parts: { water: part }, triggers: [{ kind: 'clock', at }] })),
  // The clock only: nobody shoots a man off a springboard.
  { id: 'sands-cannonball', arena: 'sands-forecourt', archetype: 'cannonball', name: 'SkyPark pool',
    parts: { jumper: 'skypark-jumper', pool: 'skypark-pool', fall: 'sands-fall', water: 'sands-flood' }, triggers: [{ kind: 'clock', at: .5 }] },
  // The large Marina arena holds both of the district's events: the tree at one end first, the pool at the other after.
  { id: 'marina-bayfront-tree', arena: 'marina-bayfront', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'garden-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'marina-bayfront-cannonball', arena: 'marina-bayfront', archetype: 'cannonball', name: 'SkyPark pool',
    parts: { jumper: 'skypark-jumper', pool: 'skypark-pool', fall: 'sands-fall', water: 'sands-flood' }, triggers: [{ kind: 'clock', at: .6 }] },
  // The large Chinatown arena holds both of its two small arenas' events: the food street's roof first, then the tree.
  { id: 'chinatown-lanes-canopy', arena: 'chinatown-lanes', archetype: 'give-way', name: 'Street canopy', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'street-canopy' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'chinatown-lanes-tree', arena: 'chinatown-lanes', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'pagoda-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Yishun arena holds both of the town centre's events: the night market's tent first, then the tree across Avenue 2.
  { id: 'yishun-town-canopy', arena: 'yishun-town', archetype: 'give-way', name: 'Food tent', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'market-tent' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'yishun-town-tree', arena: 'yishun-town', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'avenue-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Little India arena holds both of its two small arenas' events: the arcade's substation first, then Tekka's taxi shelter.
  { id: 'little-india-serangoon-blackout', arena: 'little-india-serangoon', archetype: 'substation', name: 'Substation', parts: { kiosk: 'substation' }, triggers: [{ kind: 'blast', role: 'kiosk', health: 150 }, { kind: 'clock', at: .4 }] },
  { id: 'little-india-serangoon-canopy', arena: 'little-india-serangoon', archetype: 'give-way', name: 'Taxi shelter', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'tekka-shelter' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Kampong Glam arena has two events of its own: the awning on Muscat Street first, then the tree behind the mosque.
  { id: 'kampong-mosque-canopy', arena: 'kampong-mosque', archetype: 'give-way', name: 'Street awning', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'muscat-awning' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'kampong-mosque-tree', arena: 'kampong-mosque', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'mosque-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Geylang arena has two events of its own: the awning in front of the kopitiam first, then the tree by the temple.
  { id: 'geylang-road-canopy', arena: 'geylang-road', archetype: 'give-way', name: 'Kopitiam awning', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'kopitiam-awning' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'geylang-road-tree', arena: 'geylang-road', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'road-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Katong arena has two events of its own: the awning in front of the laksa corner first, then a tree on East Coast Road.
  { id: 'katong-east-coast-canopy', arena: 'katong-east-coast', archetype: 'give-way', name: 'Laksa corner awning', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'laksa-awning' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'katong-east-coast-tree', arena: 'katong-east-coast', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'east-coast-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Tampines arena has two events of its own: the event tent on the square first, then a tree by Tampines Mall's door.
  { id: 'tampines-central-canopy', arena: 'tampines-central', archetype: 'give-way', name: 'Event tent', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'square-tent' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'tampines-central-tree', arena: 'tampines-central', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'square-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Toa Payoh arena has two events of its own: a tree across Lorong 4 first, then the water main in the dragon court.
  { id: 'toa-payoh-blocks-tree', arena: 'toa-payoh-blocks', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'lorong-4-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'toa-payoh-blocks-flood', arena: 'toa-payoh-blocks', archetype: 'flash-flood', name: 'Water main', banner: 'WATER MAIN BURST · LOW GROUND FLOODS',
    parts: { water: 'courtyard-flood' }, triggers: [{ kind: 'clock', at: .6 }] },
  // The large Changi arena has two events of its own: the event tent inside Jewel's north door first, then the shelter on the tower's court.
  { id: 'changi-jewel-awning', arena: 'changi-jewel', archetype: 'give-way', name: 'Event tent', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'valley-tent' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'changi-jewel-canopy', arena: 'changi-jewel', archetype: 'give-way', name: 'Court shelter', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'court-shelter' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The station's arena: the two shelters on the forecourt, between the tower's foot and the glass hall, west and then east.
  ...([['west', .4], ['east', .6]] as const).map(([side, at]): LevolutionBinding => ({
    id: `changi-station-${side}`, arena: 'changi-station', archetype: 'give-way', name: side === 'west' ? 'West shelter' : 'East shelter', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: `station-shelter-${side}` }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at }] })),
  // The hill's arena: the steel shelter on Bukit Timah's summit comes down.
  { id: 'timah-hill-canopy', arena: 'timah-hill', archetype: 'give-way', name: 'Summit shelter', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'summit-shelter' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .5 }] },
  // The large Tuas arena has two events of its own: the awning at the dry dock's mouth first, then the welders' shelter at its far end.
  { id: 'tuas-shipyard-awning', arena: 'tuas-shipyard', archetype: 'give-way', name: 'Dock awning', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'dock-awning' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'tuas-shipyard-shelter', arena: 'tuas-shipyard', archetype: 'give-way', name: 'Welding shelter', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'welding-shelter' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Upper Thomson arena has two events of its own: the event tent on the plaza's south forecourt first, then a rain tree by the south door.
  { id: 'thomson-plaza-canopy', arena: 'thomson-plaza', archetype: 'give-way', name: 'Event tent', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'forecourt-tent' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'thomson-plaza-tree', arena: 'thomson-plaza', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'door-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large HarbourFront arena has two events of its own: the awning beside the taxi stand first, then the event tent in VivoCity's court.
  { id: 'harbourfront-vivocity-awning', arena: 'harbourfront-vivocity', archetype: 'give-way', name: 'Stand awning', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'stand-awning' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'harbourfront-vivocity-canopy', arena: 'harbourfront-vivocity', archetype: 'give-way', name: 'Event tent', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'court-tent' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Woodlands arena has two events of its own: a rain tree across the plaza's south mouth first, then the event tent in the station's plaza.
  { id: 'woodlands-centre-tree', arena: 'woodlands-centre', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'square-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'woodlands-centre-canopy', arena: 'woodlands-centre', archetype: 'give-way', name: 'Event tent', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'plaza-tent' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Jurong Lake arena has two events of its own: a rain tree across the plaza's south mouth first, then the event tent in the station's plaza.
  { id: 'jurong-gateway-tree', arena: 'jurong-gateway', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'forecourt-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'jurong-gateway-canopy', arena: 'jurong-gateway', archetype: 'give-way', name: 'Event tent', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'plaza-tent' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Punggol arena has two events of its own: a rain tree across the north promenade first, then the event tent in the mall's court.
  { id: 'punggol-waterway-tree', arena: 'punggol-waterway', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'promenade-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'punggol-waterway-canopy', arena: 'punggol-waterway', archetype: 'give-way', name: 'Event tent', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'court-tent' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
  // The large Bishan arena has two events of its own: a tree across the park connector at the bend first, then the shelter on the playground lawn.
  { id: 'bishan-river-tree', arena: 'bishan-river', archetype: 'give-way', name: 'Rain tree', banner: 'TREE COMING DOWN · GET CLEAR', cause: 'Falling tree',
    parts: { piece: 'bend-tree' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .4 }] },
  { id: 'bishan-river-canopy', arena: 'bishan-river', archetype: 'give-way', name: 'Lawn shelter', banner: 'ROOF COMING DOWN · GET OUT FROM UNDER IT', cause: 'Falling roof',
    parts: { piece: 'lawn-shelter' }, triggers: [{ kind: 'blast', role: 'piece', health: 200 }, { kind: 'clock', at: .6 }] },
];
