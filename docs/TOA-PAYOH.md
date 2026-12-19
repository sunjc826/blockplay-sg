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
round it and ends on Jalan Toa Payoh, which crosses the whole map from the
Bishan checkpoint in the west to the Bukit Timah checkpoint in the east.
Lorong 4 runs from the Upper Thomson checkpoint in the north to the Orchard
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
it was, under the dragon court's south block. All four checkpoints are where
they were, each at the end of a road now. The practice range did not move.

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

One, as before: the dragon courtyard (`dragon-courtyard`, 4 v 4), which the rebuild did not touch. New arenas drawn
from the new places are the next stage.

## Research and provenance

`scene.userData.referenceFeatures` is unchanged: the Town Park's straight,
shaded paver path, from the September 2026 review, which is where it was. The
rebuild adds no reference feature and makes no claim that the new streets, the
Hub, the market, the temple, the monastery or the stadium match a survey or a
photograph. No capture, model or audio request was made for it.
