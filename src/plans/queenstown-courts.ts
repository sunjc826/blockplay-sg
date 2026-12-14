/** Queenstown redrawn as an estate: the housing blocks grouped round courts, a town centre north of the station,
 * streets that curve up the hill, and the rail corridor as a green cutting across the map on the slant. A proposal
 * drawn at the sketch and the ground plan; nothing here is built. The owner asked for the ground plan on 2026-12-14,
 * before a verdict on the sketch. Drawn from general knowledge of the estate, with no reference image captured. The viaduct, the station, the six slab blocks
 * with their void decks and stairs, the hillside terraces, the library, the market row, the four towers and every
 * stamp are meant to stay where they are. The small team fight on the estate green is not kept: it is redrawn in the
 * market square and the cutting (docs/QUEENSTOWN-HDB-AUDIT.md, docs/QUEENSTOWN-LANDSCAPE.md). */
import type { LevelPlan, PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A slab block as it stands: the void deck with a stair core at each end (queenstown-housing-layout.ts). */
const slab = (x: number, z: number) => box(x - 38, z - 7.5, x + 38, z + 8.5);
const tower = (x: number, z: number) => box(x - 12.5, z - 11, x + 12.5, z + 11);

export const QUEENSTOWN_COURTS_PLAN: LevelPlan = {
  id: 'courts', district: 'queenstown', drawn: '2026-12-14',
  title: 'Courts, a town centre and the rail corridor',
  summary: 'Today the estate is two square ring roads with one block alone in each lawn, and the blocks stand on columns, so on foot it is an open field with posts. This groups the blocks round courts with shops and a car park closing them, makes a town centre north of the station, lets the streets curve up the hill, and turns the green corridor into a real one that cuts across on the slant. The station, the viaduct, the six blocks, the hill, the library and the grass all stay.',
  threads: { sketch: 'queenstown-courts-1-sketch', ground: 'queenstown-courts-2-ground' },
  sketch: {
    places: [
      { id: 'crescent', name: 'Commonwealth Crescent', at: [-184, -148], radius: 16, role: 'spawn', note: 'One team starts here, at the top of the hill. The garden and the top block stay. Two more blocks follow a curved street round them, with a small market in the bend.' },
      { id: 'dawson', name: 'Dawson', at: [192, 136], radius: 16, role: 'spawn', note: 'The other team starts in the courtyard under the tall towers. The paved yard and its shelter stay and get a second tower and a sky bridge to close it in.' },
      { id: 'station', name: 'Queenstown station', at: [0, 28], radius: 16, role: 'objective', note: 'Stays as it is: the viaduct, the platforms, both entrances, the train and the avenue under it. The one straight line on the map, as it is in the real estate.' },
      { id: 'town-centre', name: 'Town centre', at: [50, -38], radius: 18, role: 'objective', note: 'The market row and the ball court stay. A hawker centre and the old cinema block close a square with them, so the middle of the estate has walls and roofs to fight round.' },
      { id: 'tanglin-halt', name: 'Tanglin Halt market', at: [-196, 66], radius: 16, role: 'objective', note: 'The old shop row stays and gains a market hall and a square. The small team fight moves off the lawn and into them: through the hall, along the shop row and down into the cutting. The estate green stays grass.' },
      { id: 'stirling', name: 'Stirling Road courts', at: [-78, -64], radius: 26, role: 'quarter', note: 'The two blocks stay on their terraces with their decks, stairs and steps. A short block across the west end and a few shops under the decks make the forecourts into courts.' },
      { id: 'tanglin-blocks', name: 'Tanglin Halt blocks', at: [-74, 86], radius: 25, role: 'quarter', note: 'The block, the playground and the car park stay. Two shorter blocks close the playground in. The start lane from the south stays clear.' },
      { id: 'strathmore', name: 'Strathmore courts', at: [82, 114], radius: 29, role: 'quarter', note: 'The two blocks stay. A car park of four open floors with a roof garden goes between them: solid at the ground, and a place to climb.' },
      { id: 'margaret', name: 'Margaret Drive', at: [2, -156], radius: 18, role: 'quarter', note: 'The gateway stays at the top. The road down to the station bends past the library in place of the straight stub.' },
      { id: 'stadium', name: 'Stadium and pool', at: [176, -132], radius: 27, role: 'quarter', note: 'New. A small grandstand you can climb and a walled swimming pool. Today this corner is one tower alone on a lawn.' },
      { id: 'linear-park', name: 'Linear park', at: [210, 0], radius: 22, role: 'quarter', note: 'A park walk that winds between the two east towers under big trees. Today this strip is two towers and grass with nothing between them.' },
      { id: 'corridor', name: 'Rail corridor', at: [-146, 112], radius: 15, role: 'quarter', note: 'The old railway line as a green trail in a shallow cutting, on the slant from the west edge to the south edge, with a walk on to Dawson, in place of the straight green strip. The long, sheltered way round, and the low side of the Tanglin Halt team fight.' },
      { id: 'library', name: 'Queenstown Library', at: [24, -100], radius: 14, role: 'landmark', note: 'Stays, with its garden. It becomes the building at the bend of Margaret Drive.' },
      { id: 'church', name: 'Church with the folded roof', at: [-196, -26], radius: 13, role: 'landmark', note: 'New. One big folded roof like a tent over a walled yard, on the empty lawn below the west tower.' },
    ],
    links: [
      { from: 'crescent', to: 'stirling', kind: 'main', via: [[-152, -112], [-120, -107]] },
      { from: 'crescent', to: 'margaret', kind: 'main', via: [[-128, -182], [-56, -176]] },
      { from: 'crescent', to: 'church', kind: 'main', via: [[-160, -112], [-176, -62]] },
      { from: 'church', to: 'tanglin-halt', kind: 'main', via: [[-170, -8], [-160, 30]] },
      { from: 'stirling', to: 'station', kind: 'main', via: [[-34, -30], [-22, 2]] },
      { from: 'margaret', to: 'library', kind: 'main', via: [[-12, -126]] },
      { from: 'library', to: 'town-centre', kind: 'main', via: [[50, -76]] },
      { from: 'town-centre', to: 'station', kind: 'main', via: [[34, -8]] },
      { from: 'station', to: 'strathmore', kind: 'main', via: [[30, 66]] },
      { from: 'strathmore', to: 'dawson', kind: 'main', via: [[140, 152]] },
      { from: 'dawson', to: 'linear-park', kind: 'main', via: [[188, 62]] },
      { from: 'linear-park', to: 'town-centre', kind: 'main', via: [[150, -24]] },
      { from: 'tanglin-halt', to: 'tanglin-blocks', kind: 'main', via: [[-140, 62], [-122, 98]] },
      { from: 'tanglin-blocks', to: 'station', kind: 'main', via: [[-34, 56]] },
      { from: 'stadium', to: 'margaret', kind: 'side', via: [[112, -184], [52, -170]] },
      { from: 'stadium', to: 'town-centre', kind: 'side', via: [[124, -84]] },
      { from: 'stadium', to: 'linear-park', kind: 'side', via: [[228, -72]] },
      { from: 'stirling', to: 'library', kind: 'side', via: [[-20, -84]] },
      { from: 'tanglin-blocks', to: 'strathmore', kind: 'side', via: [[-4, 124]] },
      { from: 'crescent', to: 'tanglin-halt', kind: 'side', via: [[-232, -112], [-248, -30]] },
      { from: 'tanglin-halt', to: 'corridor', kind: 'side', via: [[-186, 92]] },
      { from: 'corridor', to: 'dawson', kind: 'side', via: [[-126, 150], [-84, 192], [30, 196], [110, 190]] },
    ],
  },  ground: {
    areas: [
      // The estate is grass from edge to edge today and stays so (principle 28): roads, yards and blocks sit on it.
      { id: 'lawns', kind: 'planting', smooth: false, outline: box(-260, -212, 260, 212) },
      { id: 'corridor-green', kind: 'planting', name: 'Rail corridor', outline: [[-260, 75], [-214, 81], [-170, 91], [-131, 112], [-119, 144], [-104, 170], [-74, 189], [-49, 212], [-67, 212], [-88, 203], [-121, 178], [-137, 148], [-146, 124], [-174, 109], [-214, 99], [-260, 93]] },
      { id: 'estate-green', kind: 'planting', name: 'Estate green', outline: [[-250, 106], [-178, 114], [-152, 130], [-144, 160], [-156, 196], [-250, 198]] },
      { id: 'library-garden', kind: 'planting', name: 'Library garden', outline: [[-2, -92], [48, -92], [50, -80], [30, -74], [0, -78]] },
      { id: 'stadium-pitch', kind: 'planting', name: 'Queenstown Stadium', outline: [[156, -150], [176, -158], [200, -152], [206, -134], [198, -116], [176, -110], [154, -118], [148, -134]] },
      { id: 'linear-park-green', kind: 'planting', name: 'Linear park', outline: [[176, -56], [240, -58], [247, 0], [240, 52], [180, 52], [170, 0]] },
      // The paved pads the six slab blocks stand on, as built (QUEENSTOWN_TERRACES).
      { id: 'pad-stirling-lower', kind: 'pavement', smooth: false, outline: box(-117, -59, -29, -29) },
      { id: 'pad-stirling-upper', kind: 'pavement', smooth: false, outline: box(-117, -98, -29, -68) },
      { id: 'pad-commonwealth', kind: 'pavement', smooth: false, outline: box(-129, -168, -53, -138) },
      { id: 'pad-home', kind: 'pavement', smooth: false, outline: box(-120, 61, -32, 93) },
      { id: 'pad-hdb', kind: 'pavement', smooth: false, outline: box(34, 60, 122, 92) },
      { id: 'pad-dawson', kind: 'pavement', smooth: false, outline: box(34, 135, 122, 167) },
      { id: 'commonwealth-gardens', kind: 'plaza', name: 'Commonwealth Gardens', smooth: false, outline: box(-216, -165.5, -172, -120.5) },
      { id: 'church-yard', kind: 'plaza', smooth: false, outline: box(-216, -46, -178, -8) },
      { id: 'tanglin-square', kind: 'plaza', name: 'Market square', smooth: false, outline: box(-222, 52, -176, 86) },
      { id: 'town-square', kind: 'plaza', name: 'Town square', smooth: false, outline: box(34, -52, 66, -22) },
      { id: 'ball-court', kind: 'plaza', name: 'Ball court', smooth: false, outline: box(69, -75.5, 101, -30.5) },
      { id: 'playground', kind: 'plaza', smooth: false, outline: box(-62, 48, -38, 66) },
      { id: 'garden-loop', kind: 'plaza', smooth: false, outline: box(-123, 130.5, -63, 167.5) },
      { id: 'start-apron', kind: 'plaza', smooth: false, outline: box(-24, 106, 8, 126) },
      { id: 'dawson-yard', kind: 'plaza', name: 'Dawson courtyard', smooth: false, outline: box(149.5, 102, 218.5, 162) },
      { id: 'pool-deck', kind: 'plaza', name: 'Swimming pool', smooth: false, outline: box(216, -152, 248, -112) },
      { id: 'pool', kind: 'water', smooth: false, outline: box(222, -146, 242, -120) },
    ],
    streets: [
      { id: 'commonwealth-avenue', name: 'Commonwealth Avenue', kind: 'road', width: 24, smooth: false, path: [[-260, 22], [260, 22]] },
      { id: 'margaret-drive', name: 'Margaret Drive', kind: 'road', width: 9, path: [[0, -212], [2, -166], [-10, -134], [-14, -100], [-8, -64], [-14, -30], [-6, -4], [-2, 10]] },
      { id: 'commonwealth-crescent', name: 'Commonwealth Crescent', kind: 'road', width: 9, path: [[1, -178], [-50, -183], [-112, -187], [-150, -177], [-162, -146], [-158, -116], [-166, -88], [-174, -56], [-170, -22], [-158, 2], [-152, 12]] },
      { id: 'stirling-road', name: 'Stirling Road', kind: 'road', width: 7, path: [[-161, -106], [-136, -109], [-90, -111], [-40, -106], [-13, -103]] },
      { id: 'queens-crescent', name: 'Queen’s Crescent', kind: 'road', width: 9, path: [[-10, -133], [30, -128], [72, -126], [114, -128], [134, -106], [140, -60], [146, -16], [137, 12]] },
      { id: 'strathmore-avenue', name: 'Strathmore Avenue', kind: 'road', width: 9, path: [[136, 32], [130, 58], [136, 98], [130, 132], [138, 164], [156, 190], [172, 212]] },
      { id: 'tanglin-halt-road', name: 'Tanglin Halt Road', kind: 'road', width: 9, path: [[-151, 32], [-143, 48], [-131, 78], [-120, 100], [-96, 112], [-50, 113], [-15, 110]] },
      { id: 'mei-ling-street', name: 'Mei Ling Street', kind: 'road', width: 8, smooth: false, path: [[-15, 36], [-15, 190]] },
      { id: 'rail-corridor', name: 'Rail corridor', kind: 'walk', width: 7, path: [[-260, 84], [-214, 90], [-172, 100], [-138, 118], [-128, 146], [-112, 174], [-80, 196], [-58, 212]] },
      { id: 'dawson-walk', kind: 'walk', width: 4, path: [[-80, 196], [-34, 193], [30, 196], [104, 192], [150, 178], [176, 160]] },
      { id: 'corridor-steps', kind: 'walk', width: 6, smooth: false, path: [[-200, 86], [-198, 94]] },
      { id: 'hill-path', name: 'Hill path', kind: 'walk', width: 3.2, path: [[-214, -120], [-234, -100], [-244, -50], [-240, 0], [-228, 36]] },
      { id: 'stirling-steps', kind: 'walk', width: 4, path: [[-24, -102], [-24, -62], [-30, -28], [-22, 0], [-20, 10]] },
      { id: 'library-walk', kind: 'walk', width: 3.2, path: [[-9, -84], [20, -84], [52, -90], [64, -82], [64, -52]] },
      { id: 'square-walk', kind: 'walk', width: 4, path: [[-11, -46], [14, -45], [34, -38]] },
      { id: 'market-lane', kind: 'walk', width: 4, path: [[66, -26], [106, -26], [138, -30]] },
      { id: 'station-walk', kind: 'walk', width: 4, path: [[46, -22], [37, -6], [36, 10]] },
      { id: 'stadium-walk', kind: 'walk', width: 3.2, path: [[146, -178], [112, -186], [52, -173], [5, -172]] },
      { id: 'pool-walk', kind: 'walk', width: 3.2, path: [[206, -134], [216, -130]] },
      { id: 'park-walk', name: 'Park walk', kind: 'walk', width: 4, path: [[224, -112], [228, -84], [206, -58], [222, -36], [198, -8], [218, 16], [200, 40], [190, 58], [184, 100]] },
      { id: 'cinema-walk', kind: 'walk', width: 3.2, path: [[145, -40], [176, -34], [200, -30]] },
      { id: 'strathmore-walk', kind: 'walk', width: 4, path: [[42, 44], [30, 66], [28, 96], [40, 114], [52, 114]] },
      { id: 'start-walk', kind: 'walk', width: 4, path: [[8, 116], [24, 122], [40, 114]] },
      { id: 'viaduct', name: 'Viaduct', kind: 'bridge', width: 9, deck: 7.8, smooth: false, path: [[-176, 22], [176, 22]] },
      { id: 'sky-bridge', name: 'Sky bridge', kind: 'bridge', width: 5, deck: 48, smooth: false, path: [[176, 73], [195, 73]] },
    ],
    blocks: [
      // Commonwealth Crescent, at the top of the hill.
      { id: 'crescent-north-block', name: 'Crescent block', height: 35, outline: [[-138, -207], [-100, -209], [-62, -205], [-62, -195], [-100, -199], [-136, -197]] },
      { id: 'crescent-west-block', name: 'Crescent block', smooth: false, height: 32, outline: [[-216, -114], [-176, -117], [-175, -103], [-216, -100]] },
      { id: 'crescent-market', name: 'Crescent market', smooth: false, height: 6, outline: box(-147, -166, -135, -140) },
      // Stirling Road courts.
      { id: 'stirling-west-block', name: 'Stirling short block', smooth: false, height: 15, outline: box(-136, -84, -122, -44) },
      { id: 'stirling-shops-lower', name: 'Shops under the deck', smooth: false, height: 3.4, outline: box(-108, -51, -80, -37) },
      { id: 'stirling-shops-upper', smooth: false, height: 3.4, outline: box(-108, -90, -80, -76) },
      // The church below the west tower.
      { id: 'church-hall', name: 'Church', smooth: false, height: 16, outline: [[-208, -40], [-196, -44], [-184, -40], [-184, -16], [-196, -12], [-208, -16]] },
      // Tanglin Halt: the market, and the small team fight.
      { id: 'market-hall', name: 'Market hall', smooth: false, height: 9, outline: box(-172, 50, -152, 88) },
      { id: 'tanglin-west-row', name: 'Tanglin Halt row', smooth: false, height: 8, outline: box(-246, 40, -230, 66) },
      { id: 'old-halt', name: 'The old halt', smooth: false, height: 4, outline: [[-143, 122], [-136, 119], [-126, 142], [-133, 145]] },
      // Tanglin Halt blocks.
      { id: 'tanglin-short-west', name: 'Short block', smooth: false, height: 15, outline: box(-106, 42, -70, 56) },
      { id: 'tanglin-short-east', smooth: false, height: 15, outline: box(-34, 44, -24, 68) },
      // The town centre.
      { id: 'hawker-centre', name: 'Hawker centre', smooth: false, height: 7, outline: box(34, -82, 62, -56) },
      { id: 'cinema', name: 'Cinema', smooth: false, height: 16, outline: box(110, -76, 131, -34) },
      // Stadium and pool.
      { id: 'grandstand', name: 'Grandstand', height: 9, outline: [[150, -166], [176, -174], [204, -166], [208, -177], [176, -187], [146, -177]] },
      { id: 'pool-rooms', smooth: false, height: 4, outline: box(216, -108, 248, -100) },
      // Strathmore and Dawson.
      { id: 'strathmore-car-park', name: 'Car park', smooth: false, height: 12, outline: box(54, 101, 106, 127) },
      { id: 'dawson-second-tower', name: 'Second tower', smooth: false, height: 84, outline: tower(163.5, 73) },
      // Standing today, unchanged.
      { id: 'kept-estate', name: 'Stirling blocks', keep: true, smooth: false, height: 32, outline: slab(-73, -44) },
      { id: 'kept-queens', keep: true, smooth: false, height: 38, outline: slab(-73, -83) },
      { id: 'kept-commonwealth', name: 'Top block', keep: true, smooth: false, height: 35, outline: slab(-91, -153) },
      { id: 'kept-home', name: 'Tanglin Halt block', keep: true, smooth: false, height: 29, outline: slab(-76, 77) },
      { id: 'kept-hdb', name: 'Strathmore blocks', keep: true, smooth: false, height: 49, outline: slab(78, 76) },
      { id: 'kept-dawson', keep: true, smooth: false, height: 40, outline: slab(78, 151) },
      { id: 'kept-tower-west', keep: true, smooth: false, height: 90, outline: tower(-210, -75) },
      { id: 'kept-tower-east', keep: true, smooth: false, height: 105, outline: tower(208, -75) },
      { id: 'kept-tower-dawson', keep: true, smooth: false, height: 84, outline: tower(208, 72) },
      { id: 'kept-tower-north', keep: true, smooth: false, height: 100, outline: tower(95, -155) },
      { id: 'kept-station', name: 'Queenstown station', keep: true, smooth: false, height: 14, outline: box(-36, 13, 36, 31) },
      { id: 'kept-station-entry-west', keep: true, smooth: false, height: 9, outline: box(-45, 36, -39, 42) },
      { id: 'kept-station-entry-east', keep: true, smooth: false, height: 9, outline: box(39, 36, 45, 42) },
      { id: 'kept-library', name: 'Library', keep: true, smooth: false, height: 7.5, outline: box(1, -111.5, 45, -94.5) },
      { id: 'kept-market-row', name: 'Market row', keep: true, smooth: false, height: 5, outline: box(41, -20, 106, -7) },
      { id: 'kept-shop-row', name: 'Old shop row', keep: true, smooth: false, height: 8, outline: box(-219.5, 38.5, -174.5, 51.5) },
      { id: 'kept-gateway', keep: true, smooth: false, height: 7, outline: box(-8, -164, 8, -160) },
    ],
  },
};
