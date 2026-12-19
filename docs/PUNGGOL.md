# Punggol: the waterway through the middle

Punggol was rebuilt in December 2026 from the `waterway-town` level plan
(`src/plans/punggol-waterway-town.ts`). The owner approved the build in advance
on 2026-12-16 ("they are sufficient for an end to end improvement without my
intervention") and asked for Punggol on 2026-12-19, so the sketch and the
ground plan were posted to the review board and the build followed the same day
without waiting for a verdict. It is drawn from general knowledge of the town.
No reference image was captured for it.

Before the rebuild the district was three straight roads crossing four inside a
ring road. The waterway was a straight channel of six boxes along one side and
the sea a square of water in the opposite corner, so the strait lay south of
the town. The mall stood alone on a lawn a hundred metres from the water, the
LRT ran down the east edge past nothing, and seven slabs stood each on its own
square.

## The place

North is up, and the Johor Strait is along the north edge: the old layout had
the town upside down. Punggol Central bends across the south of the town centre
between the Woodlands and Changi checkpoints. Punggol Road in the west and
Punggol Way in the east run from the south edge to the north bank, and each
crosses the waterway on a road bridge. Sentul Crescent joins their north ends,
Northshore Drive and Punggol Seventeenth Avenue lead off it to the west and
east edges, and Edgefield Plains and Punggol Field cross the south.

- **My Waterway @ Punggol** bends across the whole town. Its banks are planted
  and fall to water that lies half a metre below the town; a steel rail runs
  along the top of each bank and nobody goes down. A **promenade** follows each
  bank, with lamps, benches facing the water, rest shelters and bicycle racks.
  It swells into a basin in front of the town square.
- **Seven crossings**, west to east. The **Jewel Bridge** has a round deck half
  way over under a dome of steel ribs. The **Punggol Road bridge**. The
  **Kelong Bridge** is timber on stilts, with rough poles down both sides and a
  hut half way over. The **Adventure Bridge** is a suspension bridge between
  red pylons, from the town square to the north bank. A plain deck crosses
  under the LRT. The **Punggol Way bridge**. The **Sunrise Bridge** is the
  arched one: it rises over the water under two white arches, and the
  promenades pass under its ends.
- **The town square and Waterway Point**, on the south bank. The mall is two
  galleries of shops round an open court, with shop units under them and two
  ways through at the ground, one from the square to Punggol Central and one
  across. Its north side is open to the waterway. Steps go up to the first
  gallery from the square, from the court and from Punggol Central, and two
  flights cross the court to the second. Watertown's two slabs of flats stand
  over its street side. **SAFRA Punggol** is west of it on the bank.
- **Punggol station**: the LRT's platform on the viaduct, with stairs and a
  lift, and the North East Line's entrance in the plaza below. The **LRT** runs
  on a straight viaduct north over the waterway to **Riviera station**, and
  the park connector runs under it.
- **South of Punggol Central**: the **bus interchange**, and **One Punggol**,
  which is a hawker centre's open hall under a roof garden beside the library
  and community club. South of Edgefield Plains are **Edgefield Secondary
  School** and its field, which carries the practice range.
- **Punggol Point**, at the north tip. **Old Punggol Road** runs from Sentul
  Crescent under its old rain trees to the plaza at the foot of the **jetty**,
  which stands out over the strait on piles with bollards, lamps and a shelter
  at its end. West of it are **Punggol Beach**, sand strewn with boulders, and
  the **lookout**, a deck over the rocks with a mast. Behind them is **Punggol
  Point Park**: a lily pond, a sand playground, a shelter and a toilet block.
  **Punggol Ranch** is beside the old road: a long stable and a paddock with
  two horses in it. **The Punggol Settlement** is east of the Point: seafood
  restaurants under one tiled roof, with tables under umbrellas on a terrace
  facing the strait.
- **Punggol Promenade** follows the shore from edge to edge on red laterite,
  behind a bund of rocks, with coconut palms and nibong, lamps, benches and
  shelters.
- **The flats** are twenty-six slab blocks, set a little off square. Each has
  a void deck you can walk through, an access corridor down one long face,
  olive and white bands, a stair tower at each end and a sky terrace under a
  pergola on its roof. Six of them step one end down in two planted roofs,
  as the Waterway Terraces do. Four precincts have a **car park with a garden
  on its roof**, joined to the block beside it by a planted bridge. The courts
  between them have a playground under a shade sail, a fitness corner and
  hedges.

The ground is data in `src/game/punggol-layout.ts` (streets, paved areas, the
slabs, the waterway's line, the shore, the crossings, the landmarks' lots) and
`punggol-scene.ts` builds from it.

## What moved with the ground

Everything. The spawn is on the town square, looking north over the basin at
the Adventure Bridge. The stamps (twenty-five), the encounter spawns, the
sectors (seventeen), their anchors and measured cover labels, the street-prop
strips, the map decor, the location card and Punggol's row of
`cast-map-index.json`. The Woodlands and Changi checkpoints are where they
were, on Punggol Central's pavement. The Upper Thomson checkpoint moved from
the old north edge to the south one, at the end of a path off Punggol Field,
because north is now the strait. The practice range moved to the school field.
The LRT's route (`rail-routes.ts`) moved from the east edge to the viaduct
through the town; its train and platforms follow it. The edge scenery's sea
(`district-boundaries.ts`) and the side warships sail on (`ambient-sky.ts`)
moved from south to north.

## The waterway-town plan, as built

Where the build departs from the drawing, or stops short of it:

- Nobody goes into the water. The waterway lies behind a rail and the strait
  behind rocks, and both are collision from edge to edge. A soldier's eyes may
  not go below the town's level, so wading water could be only half a metre
  deep, and the waterway is a canal several metres deep.
- The waterway is half a metre below the promenades, not the metre and more
  of the real one. Lower than 0.6 m, the game's water treats it as a pool and
  gives it a tiled floor.
- Every deck runs north to south, so some cross the waterway at a slant. A
  bridge in this game follows one axis.
- The waterway ends at the district's east and west edges.
- The mall, the station, the interchange, One Punggol, SAFRA and the school
  are square to the map. The roads, the waterway, the shore, the paths and the
  flats bend or turn; these do not.
- The LRT is one straight viaduct with two stops. The real line is two loops.
- The crossings are not in their real order along the waterway, and there are
  seven of them, not the real park's five footbridges. The Sunrise Bridge is
  drawn as an arch because the district's one rising footbridge was already
  an arch.
- The mall's galleries are open decks with a kiosk on each side. The shop
  units under them, SAFRA, One Punggol's library block, the school, the
  stable, the car parks and the Settlement are solid.
- The jetty is thirty metres long. The district's edge is forty metres off
  the Point.
- Buses and the horses stand still.
- The upper floors of the flats are not entered.

## What stands in the places

All of it is the district's own and is there in the open world as in a match.
On the banks: the rails, gingers and heliconias on the slopes, a lamp and a
bench every so often, rest shelters and bicycle racks. On the bridges: the
Kelong's poles, hut and two seats; the Jewel's dome and seats; the Adventure's
pylons and cables; parapets and lamps on the road bridges. On the town square:
the two flights of steps, planters and bicycle racks. In the mall's court:
four flights of steps, two planters, two kiosks and two benches. At SAFRA: a
climbing wall, a porch, planters and a bicycle rack. On the station's plaza:
the North East Line's entrance, two trees in round planters, a bench, planters
and bicycle racks. In the interchange: four buses, queue rails, a ticket
office and a route board. In the hawker centre: six stalls with their
counters and signboards and two rows of fixed tables. On the field: goals and
benches. On the jetty: bollards, a bench and the shelter. On the Point's
plaza: bicycle racks, benches and two kiosks. On the beach: boulders. In the
park: the pond's kerb and lily pads, benches, the shelter with its stone
table, the playground's frame, slide and springers, the toilet block. At the
ranch: the stable's stall doors, the paddock's rails, hay bales and two
horses. At the Settlement: five tables under umbrellas, seafood tanks,
planters and bicycle racks. Down Old Punggol Road: heritage boards. Under
every block: a bench and a notice board, under the longer ones a bicycle rack,
a shop, and stone tables, letterboxes and a bin point (`street-prop-sites.ts`).
On the roads: ten bus stops and a tree every twenty-six metres of verge.

New planting is from the species kits: rain tree, yellow rain tree, tembusu,
young jelutong, heliconia, torch ginger, coconut and nibong. The legacy
box-and-blob trees and the blob reeds are gone.

## Arenas

One so far; the others follow in the next stage. It is fought through the
place with no match-only cover (LEVEL-DESIGN principle 33).

- **Precinct green** (`punggol-green`, 4 v 4). The same id and name as before,
  redrawn with the ground: its barricades stood on what is now Punggol Way.
  The west bank precinct: two blocks of flats on the lawn between the waterway
  and Punggol Central, with the promenade, the Jewel Bridge's landing and a
  pavilion of stone tables along the north. One team starts at the west edge,
  the other by Punggol Road. They come through the void decks, along the
  promenade or down the road side. Stations: the paved court in front of the
  pavilion, the lawn between the blocks, the verge of Punggol Central. All
  three are on the line between the teams. The waterway comes over its south
  bank and floods the promenade.

## Research and provenance

`scene.userData.referenceFeatures` is unchanged, and both features are still
built: the precinct flats' olive walls and pale horizontal bands, and
Waterway Point's louvred podium on Punggol Central with screened flats above
it. The rebuild adds no reference feature and makes no claim that the
waterway's line, the shore, the streets, the bridges, the mall's plan, the
station, One Punggol, the ranch, the Settlement or the jetty match a survey or
a photograph. The September 2026 review left the old footbridge unnamed
because no exterior view of the Jewel Bridge had been accepted. The bridges
are named here as places in a compressed town, drawn from general knowledge;
none is a reviewed likeness. No capture, model or audio request was made.
