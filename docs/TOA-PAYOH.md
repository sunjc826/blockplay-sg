# Toa Payoh: the first new town

Toa Payoh was rebuilt in December 2026 from the `town` level plan
(`src/plans/toa-payoh-town.ts`). The owner approved the build in advance on
2026-12-16 and said "Go on with Toa Payoh" on 2026-12-19, so the sketch and the
ground plan were posted to the review board and the build followed the same day
without waiting for a verdict. It is drawn from general knowledge of the town.
No reference image was captured for it.

Before the rebuild the district was three straight roads crossing three inside
a square ring road. The dragon court, the park, a hub with a row of bus berths,
a hawker centre, a Y-shaped block and a school field each sat alone in a square
of lawn, and four of the nine squares were empty or held one slab.

## The place

North is up. Toa Payoh Lorong 6 comes in at the west edge, runs between Toa
Payoh Central and the Town Park, passes north of the dragon court, bends south
round it and ends on Jalan Toa Payoh, which crosses the whole map. Its west end
bends between planted banks and goes on into Bukit Timah
([PASSAGES.md](PASSAGES.md)); its east end has no crossing.
Lorong 4 runs from the Bishan checkpoint in the north to the Orchard
checkpoint in the south, bending past the dragon court's west side. Lorong 2,
Lorong 8, Lorong 1 and Kim Keat Avenue come off them.

- **Toa Payoh Central** is in the north-west. The **HDB Hub** is a podium of
  shops under two towers. A way runs through it at the ground from Lorong 2 to
  the mall, and the **bus interchange** is under its south side, with three
  buses in their bays on Lorong 6. **Toa Payoh station** is a glass canopy over
  the way down, at the foot of the **pedestrian mall**. Two rows of shops with
  flats over them stand down the mall's east side with a back lane between
  them, and at its head is the **library square**: the library, a fountain and
  the amphitheatre's steps. Two point blocks stand east of the rows.
- **Toa Payoh Town Park** is where it was, south of Lorong 6. The pond has
  lost its corners and a footbridge crosses it from one bank walk to the other.
  The lookout tower, the paver path and the two walks are untouched. A path
  loops round the east side past an eight-sided pavilion.
- **The dragon court** is not touched: the dragon in its sand pit, the two
  blocks, their galleries and stairs, the tables and benches under them.
- **The Lorong 8 market and food centre** is in the north-east: two halls
  under vented tiled roofs with a covered lane between them, a yard on the
  east side with Block 211's shops beyond it, and a car park on Lorong 6's
  side.
- **The United Temple** stands where the old hub was, south of Jalan Toa
  Payoh: a hall behind a porch of red columns, a forecourt with an urn, a paper
  burner and two lions, and an opera stage facing the hall. West of it are the
  **community club** and its hard court.
- **Shuang Lin Monastery** is in the south-east: a walled compound with a gate
  hall, a main hall, a dharma hall, a bell tower and a drum tower, the monks'
  rooms down the east wall and a seven-storey **pagoda** in a garden.
- **Toa Payoh Stadium** and the **swimming complex** are in the south-west: a
  field inside a running track with a grandstand, and two pools on a paved
  deck with a stand, a diving tower and the sports hall behind.
- **The Y-shaped block** and **the school field** are where they were. The
  field still carries the practice range, and a school block stands on its
  east side.
- **The flats** are nineteen slab blocks in five groups, set a little off
  square round five courts: Lorong 5 between the park and the dragon, Lorong 4
  in the north, Lorong 7 in the east, Kim Keat in the south and Lorong 1 in the
  south-west. Each is a first-generation block: a void deck you can walk
  through, an access corridor down one long face behind a coloured balustrade,
  a stair tower at each end. Each court has a playground on rubber, a fitness
  corner and hedges, and a covered walk joins the blocks of each group. The
  walk through the Lorong 5 blocks is the way from the station to the dragon.

The ground is data in `src/game/toa-payoh-layout.ts` (streets, paved areas, the
slabs, the pond, the pools, the landmarks' lots) and `toa-payoh-scene.ts`
builds from it. The dragon court's and the park's walking heights are still
`toa-payoh-ground.ts`.

## What moved with the ground

The stamps (twenty-two now), the encounter spawns, the sectors (sixteen), their
anchors and measured cover labels, the street-prop strips, the map decor, the
location card and Toa Payoh's row of `cast-map-index.json`. The spawn is where
it was, under the dragon court's south block. All four checkpoints stayed where
they were, each at the end of a road, until 2026-12-24, when the east one was
taken out and the west one became the road to Bukit Timah. The practice range did not move.

## The town plan, as built

Where the build departs from the drawing, or stops short of it:

- The Hub, the dragon's two blocks, the temple, the monastery and the market
  are still square to the map. The roads, the flats and the shop rows bend or
  turn; these do not.
- The drawing has a walk through the Hub. The build has no path marked there:
  the Hub's whole floor is paved and the way through is the space between its
  columns.
- The pond's bank walk became a bridge. It was a raised walk along the south
  bank; with the pond rounded it would have stood over grass, so it crosses the
  water now, from one walk to the other.
- The lane between the market and the food centre is ten metres wide, two more
  than drawn, so that a Hardpoint ring fits in it.
- No train runs. The station is a canopy over a stair well you cannot go down.
- The Hub's podium and towers, the library, the club, the school, the sports
  hall and the monastery's halls are solid. The way through the Hub and the
  gate hall's passage are the only ways through a building.
- The grandstand's and the pool stand's tiers can be climbed; the diving tower
  cannot. The pools cannot be swum.
- The shop at the foot of a block is a plain box with shop windows. It has no
  inside. The upper floors of the shop rows and the flats are not entered,
  apart from the dragon court's galleries, which are as they were.
- The sketch's two team starts (the library square and the Kim Keat blocks)
  are not wired to anything.
- Buses and parked cars stand still.
- The monastery has three ways in, on the north and the west. Its east and
  south walls are whole.

## Street level (2026-12-20)

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md). Lorong 6
past Toa Payoh Central, the interchange and the station is the town centre's
street: kerbs painted black and white and granite pavers to the kerb. Jalan
Toa Payoh, the arterial road across the town, has grey kerbs and a clipped
hedge in its verge. Lorong 4 and Kim Keat Avenue are estate roads with a grass
verge and a concrete path, and so are the short Lorongs 2 and 8, with painted
kerbs. Lorong 1 has a plain concrete path to the kerb.

There are zebras where the mall and the back lane meet Lorong 6, where the
covered walk from the station to the dragon crosses Lorong 4, and on Jalan
Toa Payoh at the park's paver path, the stadium's walk and the temple. The old
flat tarmac, pavement ribbons and centre lines are gone, and the grass and
every square stop at the kerb. The paver path used to run half a metre into
Jalan Toa Payoh and now stops at the back of its footway, by its crossing.

## What stands in the places

All of it is the district's own and is there in the open world as in a match.
In the Hub's way through: an information counter, two escalator blocks,
planters and benches. In the interchange: three buses, queue rails, a ticket
office and a route board. At the station: the stair well's wall and the lift.
Down the mall: two trees in round planters, benches, three pushcarts, lamps,
and bicycles by the station. On the library square: the fountain, the
amphitheatre's three tiers and a stage, planters. In the food centre: six
stalls in two banks with their counters and signboards, two rows of fixed
tables, a tray return and a drinks stall. In the market: three rows of counters
with a tall shelf at every other stall. Between the halls: crates. In the yard:
tables under umbrellas and the kopitiam's own. In the temple's forecourt: the
urn, the paper burner, two lions, flag poles, a side hall, offering tables and
a row of seats before the stage. At the club: two hoops, benches and a low
wall. In the monastery: the urn, four stone lanterns, planters, benches, and
stones and gingers in the pagoda's garden. At the stadium: goals, floodlight
masts, a scoreboard and a ticket booth. At the pools: starting blocks, two
lifeguard chairs, benches and hedges. In the park: the pavilion, benches,
boulders on the bank and flowering clumps at the water. Under every block: a
bench and a notice board, and under the longer ones stone tables, letterboxes,
a bin point and a bicycle rack (`street-prop-sites.ts`). On the roads: four bus
stops and a tree every thirty metres of verge.

New planting is from the species kits: rain tree, yellow rain tree, tembusu,
young jelutong, heliconia and torch ginger. The four trees of the dragon court
and the trees round the school field were replanted from the kit where they
stood.

## Arenas

Four. The three new ones are fought through the place with no match-only
cover (LEVEL-DESIGN principle 33). The dragon courtyard is as it was.

- **Dragon courtyard** (`dragon-courtyard`, 4 v 4). Unchanged: the playground
  between its two blocks, with their galleries. The court was not touched, so
  the arena still fits. It never had match-only cover. The water main still
  bursts at half time.
- **Central mall** (`toa-payoh-central`, 4 v 4). The pedestrian mall, the back
  lane between the two shop rows and the lawn by the point block, side by
  side, joined by the way through the middle of each row and round its ends.
  One team starts at the mall's mouth on Lorong 6, either side of the station;
  the other on the library square, either side of the fountain. Stations: the
  mall between its two trees, the back lane between its planters, the lawn by
  the point block. All three are on the middle line. A rain tree by the Hub's
  wall falls across the mall.
- **Lorong 8 market** (`toa-payoh-market`, 4 v 4). The food centre, the
  covered lane, the market hall, the car park and the yard. One team starts on
  the forecourt by Lorong 8, the other in the yard by Block 211's shops, and
  each has a blocker in front of it down the food centre: the tray return at
  one end, the drinks stall at the other. Stations: between the food centre's
  tables, in the lane, on the car park. All three are the same distance from
  both teams. The awning over the yard's tables comes down.
- **The old blocks** (`toa-payoh-blocks`, 8 v 8). The Lorong 5 blocks and the
  dragon court, from Lorong 6 to Jalan Toa Payoh. See
  [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all of them in tests; nobody has by hand. The matches below
were run on the committed tree of 2026-12-19, with the bot work up to "each
match rolls its own dice" (`6c98e2b7`) in it and no uncommitted bot code.
Three Hardpoint matches from three seeds, then three more with the two teams'
starts swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Central mall | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the mall about two thirds, the back lane and the lawn four fifths or more |
| Lorong 8 market | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the food centre two thirds to three quarters, the lane five sixths, the car park about half |
| The old blocks | Alpha 2, Bravo 1 | Alpha 2, Bravo 1 | a half to three quarters each |

Bravo still wins the two small ones from either end, so it is the factions'
weapons and not the ground, as every district since Kampong Glam has found. On
the large one the counts are the same as drawn and swapped, which is what a
fair pair of starts looks like in six matches; it is not many matches. The car
park's ring is the weakest: it is open tarmac between parked cars. Bots-only
Team Deathmatch, first two minutes, four matches an arena: the first kill came
between six and twenty-five seconds in and every bot had fired.

## Research and provenance

`scene.userData.referenceFeatures` is unchanged: the Town Park's straight,
shaded paver path, from the September 2026 review, which is where it was. The
rebuild adds no reference feature and makes no claim that the new streets, the
Hub, the market, the temple, the monastery or the stadium match a survey or a
photograph. No capture, model or audio request was made for it.
