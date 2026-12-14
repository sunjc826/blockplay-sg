/** Queenstown redrawn as an estate: the housing blocks grouped round courts, a town centre north of the station,
 * streets that curve up the hill, and the rail corridor as a green cutting across the map on the slant. A proposal
 * at the sketch only; nothing here is built and no ground plan is drawn until the sketch is agreed. Drawn from
 * general knowledge of the estate, with no reference image captured. The viaduct, the station, the six slab blocks
 * with their void decks and stairs, the hillside terraces, the library, the market row, the four towers and every
 * stamp are meant to stay where they are. The small team fight on the estate green is not kept: it is redrawn in the
 * market square and the cutting (docs/QUEENSTOWN-HDB-AUDIT.md, docs/QUEENSTOWN-LANDSCAPE.md). */
import type { LevelPlan } from '../game/level-plan';

export const QUEENSTOWN_COURTS_PLAN: LevelPlan = {
  id: 'courts', district: 'queenstown', drawn: '2026-12-14',
  title: 'Courts, a town centre and the rail corridor',
  summary: 'Today the estate is two square ring roads with one block alone in each lawn, and the blocks stand on columns, so on foot it is an open field with posts. This groups the blocks round courts with shops and a car park closing them, makes a town centre north of the station, lets the streets curve up the hill, and turns the green corridor into a real one that cuts across on the slant. The station, the viaduct, the six blocks, the hill, the library and the grass all stay.',
  threads: { sketch: 'queenstown-courts-1-sketch' },
  sketch: {
    places: [
      { id: 'crescent', name: 'Commonwealth Crescent', at: [-184, -148], radius: 16, role: 'spawn', note: 'One team starts here, at the top of the hill. The garden and the top block stay. Two more blocks follow a curved street round them, with a small market in the bend.' },
      { id: 'dawson', name: 'Dawson', at: [192, 136], radius: 16, role: 'spawn', note: 'The other team starts in the courtyard under the tall towers. The paved yard and its shelter stay and get a second tower and a sky bridge to close it in.' },
      { id: 'station', name: 'Queenstown station', at: [0, 28], radius: 16, role: 'objective', note: 'Stays as it is: the viaduct, the platforms, both entrances, the train and the avenue under it. The one straight line on the map, as it is in the real estate.' },
      { id: 'town-centre', name: 'Town centre', at: [74, -32], radius: 18, role: 'objective', note: 'The market row and the ball court stay. A hawker centre and the old cinema block close a square with them, so the middle of the estate has walls and roofs to fight round.' },
      { id: 'tanglin-halt', name: 'Tanglin Halt market', at: [-204, 52], radius: 16, role: 'objective', note: 'The old shop row stays and gains a market hall and a square. The small team fight moves off the lawn and into them: through the hall, along the shop row and down into the cutting. The estate green stays grass.' },
      { id: 'stirling', name: 'Stirling Road courts', at: [-78, -64], radius: 26, role: 'quarter', note: 'The two blocks stay on their terraces with their decks, stairs and steps. A short block across the west end and a few shops under the decks make the forecourts into courts.' },
      { id: 'tanglin-blocks', name: 'Tanglin Halt blocks', at: [-74, 86], radius: 25, role: 'quarter', note: 'The block, the playground and the car park stay. Two shorter blocks close the playground in. The start lane from the south stays clear.' },
      { id: 'strathmore', name: 'Strathmore courts', at: [82, 114], radius: 29, role: 'quarter', note: 'The two blocks stay. A car park of four open floors with a roof garden goes between them: solid at the ground, and a place to climb.' },
      { id: 'margaret', name: 'Margaret Drive', at: [2, -156], radius: 18, role: 'quarter', note: 'The gateway stays at the top. The road down to the station curves round the library in place of the straight stub.' },
      { id: 'stadium', name: 'Stadium and pool', at: [176, -132], radius: 27, role: 'quarter', note: 'New. A small grandstand you can climb and a walled swimming pool. Today this corner is one tower alone on a lawn.' },
      { id: 'linear-park', name: 'Linear park', at: [210, 0], radius: 22, role: 'quarter', note: 'A park walk that winds between the two east towers under big trees. Today this strip is two towers and grass with nothing between them.' },
      { id: 'corridor', name: 'Rail corridor', at: [-140, 102], radius: 15, role: 'quarter', note: 'The old railway line as a green trail in a shallow cutting, on the slant from the west edge to the south edge and on to Dawson, in place of the straight green strip. The long, sheltered way round, and the low side of the Tanglin Halt team fight.' },
      { id: 'library', name: 'Queenstown Library', at: [24, -100], radius: 14, role: 'landmark', note: 'Stays, with its garden. It becomes the building at the bend of Margaret Drive.' },
      { id: 'church', name: 'Church with the folded roof', at: [-196, -26], radius: 13, role: 'landmark', note: 'New. One big folded roof like a tent over a walled yard, on the empty lawn below the west tower.' },
    ],
    links: [
      { from: 'crescent', to: 'stirling', kind: 'main', via: [[-140, -122], [-118, -92]] },
      { from: 'crescent', to: 'margaret', kind: 'main', via: [[-128, -182], [-56, -176]] },
      { from: 'crescent', to: 'church', kind: 'main', via: [[-176, -104], [-186, -62]] },
      { from: 'church', to: 'tanglin-halt', kind: 'main', via: [[-212, 12]] },
      { from: 'stirling', to: 'station', kind: 'main', via: [[-34, -30], [-22, 2]] },
      { from: 'margaret', to: 'library', kind: 'main', via: [[-12, -126]] },
      { from: 'library', to: 'town-centre', kind: 'main', via: [[50, -76]] },
      { from: 'town-centre', to: 'station', kind: 'main', via: [[34, -8]] },
      { from: 'station', to: 'strathmore', kind: 'main', via: [[30, 66]] },
      { from: 'strathmore', to: 'dawson', kind: 'main', via: [[140, 152]] },
      { from: 'dawson', to: 'linear-park', kind: 'main', via: [[228, 72]] },
      { from: 'linear-park', to: 'town-centre', kind: 'main', via: [[150, -24]] },
      { from: 'tanglin-halt', to: 'tanglin-blocks', kind: 'main', via: [[-146, 44]] },
      { from: 'tanglin-blocks', to: 'station', kind: 'main', via: [[-34, 56]] },
      { from: 'stadium', to: 'margaret', kind: 'side', via: [[112, -184], [52, -170]] },
      { from: 'stadium', to: 'town-centre', kind: 'side', via: [[124, -84]] },
      { from: 'stadium', to: 'linear-park', kind: 'side', via: [[228, -72]] },
      { from: 'stirling', to: 'library', kind: 'side', via: [[-20, -84]] },
      { from: 'tanglin-blocks', to: 'strathmore', kind: 'side', via: [[-4, 124]] },
      { from: 'crescent', to: 'tanglin-halt', kind: 'side', via: [[-232, -112], [-248, -30]] },
      { from: 'tanglin-halt', to: 'corridor', kind: 'side', via: [[-172, 62]] },
      { from: 'corridor', to: 'dawson', kind: 'side', via: [[-92, 148], [-34, 190], [104, 192]] },
    ],
  },
};
