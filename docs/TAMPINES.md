# Tampines: the eastern town

Tampines was rebuilt in December 2026 from the `town` level plan
(`src/plans/tampines-town.ts`). The owner approved the build in advance on
2026-12-16, so the sketch and the ground plan were posted to the review board
and the build followed the same day without waiting for a verdict. It is drawn
from general knowledge of the town. No reference image was captured for it.

Before the rebuild the district was three straight roads crossing three inside
a square ring road. The market, the Hub, three identical grey malls and three
pairs of slabs each sat alone in the middle of a square of lawn, the quarry
pond was a rectangle in the east, and the north and south thirds of the map
were empty.

## The place

North is up. Two avenues cross beside the Hub and bend on their way out:
Tampines Avenue 5 from west to east across the middle, and Tampines Avenue 4
from the north edge to the south. Tampines Street 82 runs across the north,
from the Geylang checkpoint at the west edge to the Changi checkpoint at the
east; Street 11 and Street 83 run north to south beside the market and the
Hub; Tampines Central 1 loops round the town centre. The railway viaduct runs
straight across the south of the map on piers.

- **The Round Market** stands where it stood, under the same radial roof. Four
  ways are opened into it, with tables in the ring inside and a block of drinks
  stalls under the cap. Shop rows with a covered walkway and flats above stand
  on its west and south, a coffee shop that is open to the market on its east,
  and a car park by Street 82 on its north.
- **Our Tampines Hub** is not touched: the block, its concourses and galleries
  and its arrival are as they were, because the district's two reviewed
  features are on it. Its court is marked out as a field with a running track
  round it and a goal at each end.
- **The town centre** is south of Avenue 5: Century Square with a way through
  it at the ground, the bus interchange under one roof, Tampines Mall, a paved
  square between the three, the station under the viaduct, and beyond it
  Tampines 1 and two office towers. A covered walk runs from the interchange
  through the square and the station to Central 1.
- **Tampines Central Park** is north of the Hub across Street 82: lawns, trees,
  a looping path, a pavilion, a fitness corner and the watermelon and
  mangosteen playgrounds on a circle of sand.
- **Tampines Quarry** is a lake in a hollow of sand in the north-east, with a
  track round it, reeds, boulders and a shelter.
- **Tampines Eco Green** is rough grassland in the south-west with a trail and
  a bird hide. The practice range is on it, where it was.
- **The flats** are thirty slab blocks in nine groups, set a little off square
  round nine courts. Each block stands on a void deck with a lift lobby, a
  bench and a notice board, and the longer ones have a shop at one end. Each
  court has a playground on rubber, a fitness corner and hedges, and a covered
  walk joins the blocks of each group. A multi-storey car park with a garden
  on its roof stands among the northern flats.

The ground is data in `src/game/tampines-layout.ts` (streets, paved areas,
the slabs, the lake, the landmarks' lots) and `tampines-scene.ts` builds from
it. The Hub's graded floor is still `tampines-ground.ts`.

## What moved with the ground

The spawn (to the lawn by Avenue 4, east of the market), the stamps (sixteen
now), the encounter spawns, the sectors (seventeen), their anchors and
measured cover labels, the street-prop strips, the map decor, the location
card and Tampines's row of `cast-map-index.json`. Both checkpoints are where
they were, at the two ends of Street 82. The practice range did not move.

## The town plan, as built

Where the build departs from the drawing, or stops short of it:

- The Hub and the market are still square to the map. Everything round them
  bends; they do not.
- The quarry moved. It was a rectangle in the east; it is a rounded lake in the
  north-east corner. Its graded banks went with the old pond: the new one lies
  on level sand, and the water cannot be swum or boated.
- No train runs on the viaduct and the platforms cannot be reached. The
  station is a roof over the line and a concourse at the ground.
- The three malls and the two towers are solid. Only Century Square has a way
  through it, and that is a passage, not a shop floor.
- The car park's decks and its roof garden are seen, not climbed. Its ground
  floor is open.
- The courts were drawn in the middle of each group of flats. Seven of the
  nine were moved to one side so that the covered walk does not cross the
  playground, and the two south-eastern courts moved off the viaduct and off a
  block.
- The sketch's two team starts (the northern flats and Street 45) are not
  wired to anything.
- The shop at the foot of a block is a plain box with shop windows. It has no
  inside.
- The Eco Green is flat and the park has no pond.
- Buses and parked cars stand still.
- The upper floors of the shop rows and the flats are not entered.

## Street level (2026-12-20)

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md). Avenue 5,
the main road past the hub, the interchange and the malls, has grey kerbs, a
clipped hedge in its verge and granite pavers. Tampines Central 1 round the
malls and the square has kerbs painted black and white and pavers to the
kerb. Avenue 4, Street 83 and Street 11 are estate roads with a grass verge
and a concrete path, and so is Street 82, with painted kerbs.

There are zebras where the town's walk crosses Avenue 5, where the walk from
the park to the hub crosses Street 82, and where the park connector crosses
Avenue 4 and Street 11. The old flat tarmac, pavement ribbons and centre
lines are gone, and the grass and every square stop at the kerb. The hub's
raised court is off the roads and is as it was.

## What stands in the places

All of it is the district's own and is there in the open world as in a match.
Round the market: tables and stools in the ring inside, the drinks stalls
under the cap, crates at the ways in, tables at the four corners of the floor
and under the coffee shop, five bays of a car park with three cars and a
delivery lorry. In the interchange: three buses in their bays with one bay
left clear, queue rails, benches, a ticket office and a route board. On the
square: an advert hoarding, a round planter with a yellow rain tree, two
kiosks, four long planters, three pushcarts, an event tent and lamps. At the
station: two stair halls, a lift block, a control room, ticket machines and
rails. In the park: two watermelon slices and three mangosteens on the sand, a
pavilion with benches and a fitness corner. By the lake: boulders, reeds and a
shelter. Under every block: a bench and a notice board, and under the longer
ones stone tables, letterboxes, a bin point and a bicycle rack
(`street-prop-sites.ts`). On the roads: four bus stops and a tree every
thirty-odd metres of verge.

New planting is from the species kits: rain tree, yellow rain tree, tembusu
and heliconia. The Hub's roof shrubs and the reeds are the old blobs.

## Arenas

Four. The three new ones are fought through the place with no match-only
cover (LEVEL-DESIGN principle 33). The Hub court is as it was.

- **Hub court** (`tampines-hub`, 4 v 4). Unchanged: the Hub's court and its
  concourses, with the barricades and stores a match adds. The Hub was not
  touched, so the arena still fits; it is the one Tampines arena that still
  has match-only cover. The west concourse's shutters close at half time.
- **Round Market** (`tampines-market`, 4 v 4). The drum and what stands round
  it. One team starts behind the west shop row and comes through the way in
  its middle or round its ends; the other starts behind the coffee shop and
  comes between its two banks of stalls. Stations: the tables inside the drum,
  the paving on the car park's side, the paving on the south shop row's side.
  All three are the same distance from both teams. The awning at the
  north-east corner comes down.
- **Town square** (`tampines-square`, 4 v 4). From Avenue 5 to the walk south
  of the station. One team starts on the Hub's side of the avenue and comes
  through the bus bays or down either side of the interchange; the other
  starts between Tampines 1 and the towers and comes through the station.
  Stations: the square, between the hoarding and the kiosks; the clear bay
  between two buses; the station's concourse. The event tent comes down.
- **Town centre** (`tampines-central`, 8 v 8). The whole centre between
  Avenue 4 and Central 1. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all of them in tests; nobody has by hand. The matches below
were run on the committed tree in a separate checkout, without the bot AI
work that was uncommitted in the main checkout that day. Six Hardpoint
matches from slightly shifted starts, then six more with the two teams'
starts swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Round Market | Bravo 6, Alpha 0 | Bravo 5, Alpha 1 | a fifth to a half each |
| Town square | Bravo 6, Alpha 0 | Bravo 5, Alpha 1 | bays and station about half, the square a tenth to a third |
| Town centre | Bravo 4, Alpha 2 | Bravo 6, Alpha 0 | a third to two thirds each |

Bravo wins from either end on the two small ones, so it is the factions'
weapons and not the ground, as Kampong Glam found. On the town centre the team
from the avenue won eight of twelve. The square's own ring is the weakest: it
is open at both ends and bots trade shots across it. Bots-only Team
Deathmatch, first two minutes: the first kill came between nineteen and
forty-eight seconds in and every bot had fired.

## Research and provenance

`scene.userData.referenceFeatures` is unchanged: the Hub's sheltered arrival
columns and louvres, and its terracotta patchwork with coloured slit windows,
both from the September 2026 review and both still on the untouched Hub. The
rebuild adds no reference feature and makes no claim that the new streets,
malls, park or lake match a survey or a photograph. No capture, model or audio
request was made for it.
