# Bishan: the river let out of its canal

Bishan was rebuilt in December 2026 from the `river-town` level plan
(`src/plans/bishan-river-town.ts`). The owner approved the build in advance on
2026-12-16 ("they are sufficient for an end to end improvement without my
intervention"), so the sketch and the ground plan were posted to the review
board and the build followed the same day without waiting for a verdict. It is
drawn from general knowledge of the town. No reference image was captured for
it.

Before the rebuild the district was two straight roads crossing three inside a
ring road. The river was a sine wave of boxes down a lawn, with a wall of
collision along each edge and one straight path beside it. North of it stood
two pairs of slabs and a shade court, each alone on a square of lawn; south of
it a windowless mall, a row of bus berths, a station and three more pairs of
slabs.

## The place

North is up. Ang Mo Kio Avenue 1 bends across the north, with Ang Mo Kio's
flats beyond it. Bishan-Ang Mo Kio Park fills the band south of it from edge to
edge, and Bishan Street 22 follows the park's south side. Marymount Road in the
west and Bishan Road in the east run from the north edge to Braddell Road,
which crosses the south, and each crosses the river on a causeway. Sin Ming
Avenue comes off Marymount Road in the south-west.

- **The river** bends across the whole map in a shallow valley. Its banks are
  grass and shelve to the water with no wall or rail, the bed is pebbles under
  knee-deep water, and you can walk down into it and wade across
  anywhere. It is crossed dry by three **footbridges** and three lines of
  **stepping stones**. Boulders lie on the banks and in the bed, and gingers
  and heliconias grow at the water's edge.
- **The park's middle**, between the two roads, has the **oval pavilion** where
  it stood, with the open lawn round it. The **park connector** runs down the
  north bank past it and the **river path** down the south bank. Where the
  river swings north it squeezes the connector against Avenue 1 (**the
  bend**), and inside that bend is a **peninsula** with a shelter on it, a
  **playground** of rubber mounds and the **Riverside Café** with its terrace.
  East of them the **riverside steps** go down the north bank to the water.
- **Pond Gardens**, west of Marymount Road, has a **lotus pond** too deep to
  wade, with a timber deck over its bank and a loop path. The Upper
  Thomson checkpoint is at the west end of the connector.
- **River Plains**, east of Bishan Road, has **Recycle Hill**, a mound with
  the old canal's concrete slabs stood on its top, a footbridge and a fenced
  **dog run**.
- **Ang Mo Kio's side**, north of Avenue 1: the **shelter court** where it
  stood, now between three blocks of flats, with a playground, a pavilion of
  stone tables and a bus stop on the avenue; a group of three blocks round a
  court at each end of the avenue; and the **Mayflower market and food
  centre**, one hall under a vented tiled roof with tables on its forecourt.
- **The town centre**, south of Bishan Street 22 and west of Bishan Road:
  the **bus interchange** on **Bishan Place**; **Junction 8**, four blocks of
  shops under one set of upper floors, with a way through it from Bishan
  Place to the pools and a second way across it; the **library**, with its
  reading pods of coloured glass sticking out over the lane, and the
  **community club** behind it; and the **swimming complex** south of the
  mall.
- **Across Bishan Road**: the **station**, at the ground as it was, with a
  forecourt, a taxi stand and a covered walk over to Bishan Place; **Bishan
  Stadium**, which is the field that carries the practice range, now inside
  a running track with a grandstand; and the **sports hall**.
- **The housing precinct** with its two gallery circuits is where it was and
  is not changed. The Toa Payoh checkpoint is south of it, on Braddell
  Road's pavement.
- **Sin Ming**, west of Marymount Road: four blocks round a court, and **Kong
  Meng San Phor Kark See Monastery**, a walled court entered through a
  three-arched gate, with the Hall of Great Compassion, the **Pagoda of
  10,000 Buddhas** under its golden stupa, a bell tower and the columbarium.
- **The flats** are sixteen slab blocks in six groups, set a little off
  square. Each has a void deck you can walk through, an access corridor down
  one long face behind a coloured balustrade, a stair tower at each end and
  Bishan's pitched tiled roof. The courts between them have a playground on
  rubber, a fitness corner and hedges, and covered walks join them to the bus
  stops.

The ground is data in `src/game/bishan-layout.ts` (streets, paved areas, the
slabs, the river's line, the landmarks' lots) and `bishan-scene.ts` builds from
it. The park's heights are `src/game/bishan-ground.ts`: one sampled grid that
is both the drawn ground and the height the game walks on, as on Sentosa's
beach.

## What moved with the ground

The stamps (twenty now), the encounter spawns, the sectors (seventeen), their
anchors and measured cover labels, the street-prop strips, the two planting
sites and the three animal sites, the map decor, the location card and
Bishan's row of `cast-map-index.json`. The spawn is where it was, beside the
pavilion, facing east down the connector. Both checkpoints are where they
were; since 2026-12-24 they have changed places, so that Upper Thomson is to the
west and Toa Payoh to the south, as they are. The practice range did not move.

## The river-town plan, as built

Where the build departs from the drawing, or stops short of it:

- The precinct, the station, Junction 8, the interchange, the library, the
  monastery and the market are still square to the map. The roads, the river,
  the paths and the flats bend or turn; these do not.
- The footbridges run straight north to south, so two of them cross the river
  at a slant. A bridge in this game follows one axis.
- The river runs under Marymount Road and Bishan Road in name only: the valley
  closes up to each road's embankment and opens again on the far side. There
  is a rail down each side of the causeway and a dark culvert mouth below it,
  and nobody goes through.
- The valley is half a metre deep. That is as deep as it can be: a soldier's
  eyes may not go below the town's level, lying prone included, and a weapon
  dropped in the bed has to lie within a metre of it. The first build was a
  metre deep and a bots' match in it sent a state the game's own check
  refused. The drawing shows the water bank to bank; the built water is
  narrower where the banks are wide.
- No train runs, and the station has no tracks leading out of it.
- Junction 8's four blocks, the library, the club, the sports hall and the
  monastery's halls are solid. The ways through Junction 8 and the monastery's
  gates are the only ways through a building.
- The grandstand's tiers and the pool block's step can be climbed. The pools
  and the lotus pond cannot be swum or waded.
- The shop at the foot of a block is a plain box with shop windows. It has no
  inside. The upper floors of the flats are not entered, apart from the
  precinct's galleries, which are as they were.
- The sketch's west team start was by Marymount Road. The large arena's west
  team starts further east, beside the pavilion, so that both teams are the
  same distance from the rings.
- Buses stand still.
- Recycle Hill has no path up it: you walk up the grass.

## Street level (2026-12-20)

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md). Bishan
Street 22 past Junction 8, the interchange and Bishan Place is the town
centre's street: kerbs painted black and white and granite pavers to the
kerb. Braddell Road along the south edge has grey kerbs and a clipped hedge in
its verge. Marymount Road and Bishan Road, which cross the park, are estate
roads with grey kerbs, a grass verge and a concrete path out to the
causeways' rails, and Sin Ming Avenue has a grass verge with painted kerbs.
Ang Mo Kio Avenue 1 along the park's north side has a plain concrete path to
the kerb, with nothing planted between its bus stops and the road.

The causeways are earth, not decks: the park's ground is level under the two
roads where they cross the valley, so their carriageways are cut into it a
kerb down like any other road, and the park's ground stops at their kerbs.
The street ground is laid on the park's own heights.

There are zebras where the park connector and the river path cross Marymount
Road and Bishan Road on their causeways, where Bishan Place and the precinct's
approach meet Street 22, and at the station's covered walk on Bishan Road.
The old flat tarmac, pavement ribbons and centre lines are gone, and the grass
and every square stop at the kerb. The bus pulling in at Avenue 1's stop
stands on the sunken road, and the shade court's Avenue 1 control point is on
the road a kerb down.

## What stands in the places

All of it is the district's own and is there in the open world as in a match.
On the banks: boulders, flowering clumps, a lamp and a bench every so often
down both paths. In the park's middle: the pavilion, a toilet block and a
bicycle kiosk by Marymount Road, stone seat walls, two low walls and two
kiosks at the bend, the shelter with its stone table on the peninsula, the playground's three mounds, climbing frame and swing, the café
with four tables on its terrace and planters at the ends, and the three stone
tiers of the riverside steps. In Pond Gardens: the deck, lily pads and three
benches. In River Plains: the slabs on the hill, the dog run's fence and two
agility ramps. Round the shelter court: planters with gaps between them, two
bin centres, benches, the playground and the pavilion of stone tables. In the
market: six stalls in two banks with their counters and signboards, two rows of
fixed tables, and four tables under umbrellas outside. In the interchange: four
buses, queue rails, a ticket office and a route board. On Bishan Place: two
trees in round planters, a flower kiosk and a newsstand, planters, benches
and a clock. In Junction 8's ways through:
escalator blocks, planters, two kiosks and benches. Between the library and
the club: a tembusu in a round planter and two benches. At the pools: starting
blocks, two lifeguard chairs, hedges and benches. On the station's forecourt:
the taxi stand's roof, planters and benches. At the stadium: goals, floodlight
masts and a scoreboard. In the monastery: the urn, four stone lanterns,
planters, benches and a rain tree in a round planter. Under every block: a
bench and a notice board, and under the longer ones stone tables, letterboxes,
a bin point and a bicycle rack (`street-prop-sites.ts`). On the roads: nine
bus stops and a tree every thirty metres of verge.

New planting is from the species kits: rain tree, yellow rain tree, tembusu,
young jelutong, heliconia and torch ginger. The legacy box-and-blob trees that
stood in the park and round the edge are gone.

## Arenas

Three. All are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33).

- **Shelter court** (`bishan-court`, 4 v 4). The same id and name as before,
  redrawn with the ground: its barricades stood where the flats now are. The
  shade court between three blocks, the lawn north of it with a playground
  and a pavilion of stone tables, and Avenue 1 on its south side with the bus
  stop and a bus standing at it. One team starts on the lawn by Marymount
  Road, behind the west block; the other on the lawn behind the east block.
  They come in under the void decks, round the ends of the blocks or along
  the road. Stations: under the shade court's sails, on the north lawn, on the
  avenue. All three are on the line between the teams. The shelter in front of
  the court comes down.
- **Junction 8** (`bishan-junction`, 4 v 4). Bishan Place between the bus
  interchange and the mall, the mall's way through to the pools and its way
  across, the bays with their four buses, the lane past the library and the
  forecourt on Bishan Road. One team starts on the lawn north of the library,
  the other on the lawn at the interchange's east end, with the buses between
  them. Stations: among the buses, where the mall's two ways cross, at its
  door to the pools. All three are on the line between the teams. The awning
  on Bishan Place comes down.
- **River park** (`bishan-river`, 8 v 8). The park between Marymount Road and
  Bishan Road, both banks. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all of them in tests; nobody has by hand. The matches below
were run on 2026-12-19 in the main checkout (the River park's on the final,
shallower bed), with the bot work up to "each
match rolls its own dice" (`6c98e2b7`) in it and no bot code uncommitted. Three
Hardpoint matches from three seeds, then three more with the two teams' starts
swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Shelter court | Bravo 3, Alpha 0 | Bravo 2, Alpha 1 | the shade court a half to three fifths, the north lawn three fifths to three quarters, the avenue a little over a half |
| Junction 8 | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the bus bays about a half, the crossing three fifths, the pool door seven tenths |
| River park | Bravo 2, Alpha 1 | Bravo 3, Alpha 0 | the bend about two fifths, the peninsula three fifths, the playground lawn seven tenths |

Bravo wins most matches from either end on all three, so it is the factions' weapons and
not the ground, as every district since Kampong Glam has found. Two things
were changed because of what the matches showed. Junction 8's first ring was
on Bishan Place and bots left it empty four fifths of the time: the plaza is
one long view from end to end, and a kiosk each side of it did not change
that, so the ring moved in among the buses and the starts moved down behind
them. On the River park a rest shelter was first put on the west side of the
bend only, and the east team then won all six matches whichever team it was;
the bend's cover is now the same on both sides. The bend's ring is still the
weakest: it is a strip of path between the river and the avenue, and bots hold
it two fifths of the time. Bots-only Team Deathmatch, first two minutes, four
matches an arena: the first kill came between thirteen and thirty-six seconds
in and every bot had fired.

## Research and provenance

`scene.userData.referenceFeatures` is unchanged: the park's oval shade
pavilion and the open lawn round it, from the September 2026 review, which are
where they were. The station is still at the ground, as that review corrected
it. The rebuild adds no reference feature and makes no claim that the river's
line, the new streets, Junction 8, the library, the stadium, the market or the
monastery match a survey or a photograph. No capture, model or audio request
was made for it.
