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
  grass and shelve to the water with no wall or rail, the bed is pebbles a
  little over knee deep, and you can walk down into it and wade across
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
  wade, with a timber deck over its bank and a loop path. The Toa Payoh
  checkpoint is at the west end of the connector.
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
  is not changed. The Upper Thomson checkpoint is south of it, on Braddell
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
were. The practice range did not move.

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
- The valley is a little over a metre deep at most. The drawing shows the
  water bank to bank; the built water is narrower where the banks are wide.
- No train runs, and the station has no tracks leading out of it.
- Junction 8's four blocks, the library, the club, the sports hall and the
  monastery's halls are solid. The ways through Junction 8 and the monastery's
  gates are the only ways through a building.
- The grandstand's tiers and the pool block's step can be climbed. The pools
  and the lotus pond cannot be swum or waded.
- The shop at the foot of a block is a plain box with shop windows. It has no
  inside. The upper floors of the flats are not entered, apart from the
  precinct's galleries, which are as they were.
- The sketch's two team starts are where the large arena's teams start.
- Buses stand still.
- Recycle Hill has no path up it: you walk up the grass.

## What stands in the places

All of it is the district's own and is there in the open world as in a match.
On the banks: boulders, flowering clumps, a lamp and a bench every so often
down both paths. In the park's middle: the pavilion, a toilet block and a
bicycle kiosk by Marymount Road, the shelter with its stone table on the
peninsula, the playground's three mounds, climbing frame and swing, the café
with four tables on its terrace and planters at the ends, and the three stone
tiers of the riverside steps. In Pond Gardens: the deck, lily pads and three
benches. In River Plains: the slabs on the hill, the dog run's fence and two
agility ramps. Round the shelter court: planters with gaps between them, two
bin centres, benches, the playground and the pavilion of stone tables. In the
market: six stalls in two banks with their counters and signboards, two rows of
fixed tables, and four tables under umbrellas outside. In the interchange: four
buses, queue rails, a ticket office and a route board. On Bishan Place: two
trees in round planters, benches and a clock. In Junction 8's ways through:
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

## Research and provenance

`scene.userData.referenceFeatures` is unchanged: the park's oval shade
pavilion and the open lawn round it, from the September 2026 review, which are
where they were. The station is still at the ground, as that review corrected
it. The rebuild adds no reference feature and makes no claim that the river's
line, the new streets, Junction 8, the library, the stadium, the market or the
monastery match a survey or a photograph. No capture, model or audio request
was made for it.
