# Upper Thomson: the road, the estates beside it and the reservoir forest

Upper Thomson was rebuilt in December 2026 from the `road-and-reservoir` level
plan (`src/plans/upper-thomson-road-and-reservoir.ts`). The owner approved the
build in advance on 2026-12-16 ("they are sufficient for an end to end
improvement without my intervention") and asked on 2026-12-21 and 22 to go on
with the next maps, so the sketch and the ground plan were posted to the review
board and the build followed at once without waiting for a verdict. It is
drawn from general knowledge of the place. No new reference image was captured
for it; the two reviewed images from September 2026 still inform the
shophouses' roofs and awning and Thomson Plaza's south front.

Before the rebuild the district was three straight roads crossing three inside
a ring road. The reservoir was two rectangles of water on the west edge with
the main road between them on a causeway, the forest was a strip of blob trees
six wide with one trail on a low rise, the eating strip was a row of shops
facing a second row across a coffee shop, and the mall, the station box and the
food centre stood alone on lawns. The road the district is named for ran east
and west.

## The place

North is up and the reservoir is in the west, as before. What changed is the
road: Upper Thomson Road now runs from the north edge to the south with bends
in it, and everything else hangs off it.

- **Upper Thomson Road** has painted kerbs and a plain footway. Old Upper
  Thomson Road leaves it in the north and winds north-west past the reservoir
  park; Sin Ming Avenue, Bright Hill Drive and Shunfu Road go east; Thomson
  Hills Drive, Venus Drive and Lornie Road go west. Sin Ming Road joins the
  three eastern roads, Soo Chow Garden Road and Windsor Park Road run through
  the landed estates.
- **The eating strip** is on the west side between Thomson Hills Drive and
  Venus Drive: two rows of two-storey shophouses under red pitched roofs, one
  long low zinc awning over a five-foot way with tables against the shopfronts
  and a clear lane outside them, signboards over the shopfronts, and cars
  parked nose-in beyond the awning's posts. A **roofed lane** ten metres wide
  runs between the two rows from the road to the **back lane**, where the
  shops' doors, air conditioners and bins are. The **coffee shop** is on the
  Venus Drive corner: open on two sides under a zinc roof, stalls along its
  back wall, round tables and ceiling fans.
- **Casuarina Road's row** (the prata shops) is north of Thomson Hills Drive
  and **Thomson Ridge's**, three storeys, south of Venus Drive.
- **The landed estates.** Forty-five houses in rows along the estates' roads:
  Thomson Hills in the north-west, Soo Chow Garden behind the strip and
  Windsor Park south of Venus Drive. Each has two storeys under a pitched tile
  roof, a car porch, a low front wall with a gateway and hedges down the sides
  of its garden. Windsor Park has a playground court in its middle.
- **Upper Thomson station** (TE8) is a glass entrance with a brown band on the
  plaza's forecourt. The line is underground and nobody goes down.
- **Thomson Plaza** is four blocks of shops under three more floors and a
  rooftop car park. Two arcades cross it, north to south and west to east, and
  meet in an atrium under a glass lantern. Its south front is white cladding
  with three blue-framed squares off to one side (the reviewed view); the
  south door has a canopy and raised planters, the west side a forecourt with a
  taxi shelter, the east side a loading bay with two lorries.
- **Shunfu Mart** is across Bright Hill Drive: a hawker centre under one roof
  on columns, stalls along its north side and across each end, stone tables
  and an aisle down the middle.
- **The flats.** Twelve slab blocks with void decks: Sin Ming's north of Sin
  Ming Avenue and east of Sin Ming Road, Shunfu's round the market. Three have
  a court between them.
- **The neighbourhood green** south of Shunfu Road carries the practice range.
  **Thomson Community Club** is east of it and a **plant nursery** is on the
  Lornie Road corner: beds of pots under shade nets, palms in tubs and a shed.
- **The forest** fills the west from the houses' back fences to the district's
  edge: young jelutong, jelawai and tembusu over tree ferns and cycads, thick
  everywhere off the trails. **Windsor Nature Park's pavilion** stands at the
  bend of Venus Drive. From it the **Venus Loop** goes west, the **Squirrel
  Trail** south and back to Venus Drive, the **Hanguana Trail's boardwalk**
  past a **marsh pool**, a spur to the **lookout tower** (a timber deck five
  metres up, by one stair), and the **Peirce Track** north to the reservoir. A
  track behind the Soo Chow Garden houses and the Casuarina Track join the
  estates to the same trails.
- **Lower Peirce Reservoir** is one sheet of water with a curved bank in the
  north-west. The **boardwalk** follows its south-east bank behind a timber
  rail, with a **bay** decked out over the water at its south end and a
  **fishing jetty** at the **reservoir park**, which has shelters, a toilet
  block, a small car park and the park's sign wall on Old Upper Thomson Road.
  The far bank is a strip of tall trees against the district's edge.

## What moved with the ground

| | Before | Now |
|---|---|---|
| Spawn | The old strip, looking west | The five-foot way at the shop lane's mouth, looking north along the strip |
| Yishun checkpoint | North edge, middle | Upper Thomson Road's north end (57, -206) |
| Woodlands checkpoint | East edge | Old Upper Thomson Road's north end (-78, -206) |
| Punggol checkpoint | South edge | Sin Ming Avenue's east end (240, -86) |
| Bishan checkpoint | West edge, north | Bright Hill Drive's east end (240, 16) |
| Orchard checkpoint | West edge, on the causeway | Lornie Road's south end (-98, 204) |
| Practice range | The east lawn | The neighbourhood green, shooting north |

The other districts' ends of the links did not move. The link to Toa Payoh was
taken out later in December 2026: the way there is through Bishan, whose west side
is where Bright Hill Drive now arrives. Stamps (twenty-nine),
encounter spawns, sectors (twenty), street-prop strips, planting sites, the
squirrel, the macaques' perches, the map decor and the location card moved with
the ground. The `thomson-crossing` arena was redrawn along the eating strip in
the same commit, because its barricades stood on what is now Windsor Park's
houses; two more arenas followed (see Arenas).

## The plan, as built

Where the build departs from the drawing, or stops short of it:

- Nobody goes into the water. The reservoir is collision from bank to bank,
  with the jetty and the bay cut out of it. A soldier's eyes may not go below
  the town's level, so water to wade could be only half a metre deep.
- The reservoir is half a metre below its bank. Lower than 0.6 m, the game's
  water would treat it as a pool and give it a tiled floor. The marsh pool is
  at the ground's level and gets the generated bed.
- The whole reservoir is inside the district, far bank and all, so that its
  water never meets the edge scenery. The real one is over a kilometre long.
- The district is flat. The low wooded rise beside the old trail went with the
  street grid: the heartland street route lays its ground at one level, and
  the forest's interest is its trails, the tower and the boardwalks instead.
  `upper-thomson-ground.ts` is gone.
- The jetty and the bay each run along one axis, so that the gap in the
  water's collision is exactly the deck.
- Thomson Plaza's raised entrance landing (a low terrace with steps and a side
  ramp) was not rebuilt: the south door is at the arcade's level, between
  raised planters. Its upper floors and the car park are not entered.
- The shophouses, the plaza, the market, the club, the houses and the pavilion
  are square to the map. The roads, the bank, the trails and the flats bend or
  turn; these do not.
- The five-foot way is under an awning in front of the shops, as in the
  reviewed photograph, not under their upper floor.
- Upper Thomson Road is drawn with one lane each way. Before the rebuild the
  main road had four.
- The real Thomson Plaza is south of the station and the real Shunfu Mart is
  further east; Lower Peirce is three kilometres north of MacRitchie's
  Windsor Nature Park. All are compressed onto one road.
- The station is an entrance only. Buses, lorries and cars stand still.
- The far bank of the reservoir can be reached through the trees, though no
  trail leads there.

## Street level

The district moved off the street grid (`kit.streetGrid`) and onto the
heartland street route (`heartland-streets.ts`, `buildStreetGround`), like
Woodlands, Jurong Lake, HarbourFront and Changi. Every road is a kerb below its
pavements. The finishes are ones already in use:

| Road | Kerb | Verge | Footway |
|---|---|---|---|
| Upper Thomson Road | painted | none | concrete |
| Sin Ming Avenue | painted | none | concrete |
| Bright Hill Drive | plain | hedge | pavers |
| Shunfu Road, Sin Ming Road | plain | grass | concrete |
| Thomson Hills Drive, Soo Chow Garden Road, Windsor Park Road | plain | grass | concrete |
| Old Upper Thomson Road, Venus Drive, Lornie Road | plain | none | concrete |

There are twenty-four zebras, where the shop lane, the station, the plaza's
door, the market, the estates' lanes, the trails and the reservoir park meet a
road. None is at the middle of its street's line, where `street-level.test.ts`
walks across. The parking in front of the shops is tarmac at the pavement's
level, not part of the carriageway.

## What stands in the places

- The strip: tables and stools, pot racks and signboard stands under the
  awning; the awning's posts; parked cars and two delivery vans; a drinks stall
  at each corner of the shop lane's mouth; a stall, crates and a table in the
  roofed lane; bins, air conditioners, two bin centres, two vans and two garden
  sheds behind.
- The plaza: planters with rain trees, benches, racks, lamps and the taxi
  shelter on the forecourt; tall planters and two ticket kiosks at the south
  door; a kiosk, an escalator's foot, planters, benches and
  carts in the arcades; pallets, bins and lorries in the loading bay.
- The market: stalls with signboards and counters, stone tables, tray racks,
  three drinks kiosks, planters, benches and racks on its forecourt.
- The houses: porches with cars under every other one, front walls, hedges and
  gate posts.
- The flats: void-deck columns, lift lobbies, notice boards, benches, racks
  and shops under the longer blocks; playground courts under shade sails.
- The forest: boards where trails meet (four with a name on them), benches,
  five rain shelters, the boardwalk's rail towards the marsh, logs round the
  pool, the tower.
- The reservoir: the timber rail round the bank, gingers and heliconias on the
  slope, benches on the decks, the park's shelters, racks, toilets and cars.
- Ten bus stops.

## Arenas

Three. All are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33).

- **Eating strip** (`thomson-crossing`, 4 v 4). The same id as before, redrawn
  with the ground: its barricades stood on what is now Windsor Park's houses.
  The parking in front of the shophouses with its cars, the five-foot way under
  the awning with its tables, pot racks and posts, the roofed lane between the
  two rows with its stall and crates, the back lane with the shops' bins, and
  the coffee shop on the Venus Drive corner. One team starts at the Thomson
  Hills Drive end and the other at the Venus Drive end, and the rings are in a
  row across the strip half way between them. Stations: the back lane, the shop
  lane, the strip's parking. A rain tree on the pavement opposite the shop lane
  comes down along the pavement.
- **Windsor Nature Park** (`thomson-windsor`, 4 v 4). The forest off Venus
  Drive: the pavilion with its map board, racks and sign wall, the trunks of
  the jelutong and the tembusu, tree ferns and cycads, the junction where the
  Venus Loop, the Peirce Track and the Hanguana Trail's boardwalk meet, the
  boardwalk's rail, benches and trail boards. One team starts beside the
  pavilion and the other on the Venus Loop to the west, and the rings are in a
  row down the Peirce Track and the boardwalk between them. Stations: the trail
  junction, the Peirce Track, the Hanguana boardwalk. A tree beside the Peirce
  Track falls across it.
- **Thomson Plaza** (`thomson-plaza`, 8 v 8). The plaza's arcades and atrium,
  its forecourt and loading bay, the south door, Bright Hill Drive and Shunfu
  Mart's hawker hall. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all of them in tests; nobody has by hand beyond standing in
each as a player. The matches below were run on 2026-12-22 on a clean worktree
of the build, so with the bot code as committed (`arena-rules.ts`,
`fps-engine.ts` and `bot-routes.ts` as they stand at `5e0a5aa5`). Three
Hardpoint matches an arena from seeds of their own, then three more with the
two teams' starts swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Eating strip | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the back lane about seven tenths, the shop lane nearly all, the parking about four fifths |
| Windsor Nature Park | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the trail junction about seven tenths, the Peirce Track and the boardwalk about two thirds |
| Thomson Plaza | Bravo 3, Alpha 0 | Bravo 2, Alpha 1 | the atrium about three fifths, the south door about seven tenths, the hawker hall three quarters |

Bravo wins nearly every match from either end on all three, so it is the
factions' weapons and not the ground, as every district since Kampong Glam
has found. The losing team's score swung widely between seeds. On the strip
Alpha scored under ten points in five of the six matches and 129 in the
sixth; in the forest about twenty a match from either end; in the plaza about
forty-five from the west and eighty from the east, where it won one. Three
matches each way are too few to call any of these a difference between the
ends, and earlier runs of the strip and the plaza, before the last props went
in, leaned the other way.

Six things were changed because of what the matches, the checks and standing
in each as a player showed. The strip's tree first stood south of the middle
and fell across the parking and the five-foot way: the team that started north
then won two of three as Alpha and scored half as much from the south, because
the southern team's way up the strip was cut for the second half. It stands
opposite the shop lane now and falls along the pavement, as far north of the
middle as south. The strip's two outer rings each moved a little inwards,
because a ring has to be reached from seven metres either side of it and the
arena is only forty-two metres wide; the zebra opposite the lane moved ten
metres north so that the parking's ring is not approached over its dropped
kerb. The plaza's atrium stood empty over half the time, with a straight view
down each arcade to its middle: a shop kiosk now stands in each arm, off the
middle and on alternate sides, and the atrium is still the weakest ring there
(it is also the first of the match, which stands empty while the teams walk
to it). In the forest a trail board and a rest bench stood in the junction's
ring and the boardwalk's rail crossed its ring; the board and the bench moved
and the rail is open there. And playing the strip as a player showed what the
bots' numbers had not: a soldier at one end of the back lane was shot from the
other end, nearly eighty metres away, ten seconds into the match. The back
lane, the parking and the five-foot way each ran straight from one start to
the other. A bin centre, a parked van and a garden shed now stand on alternate
sides of the back lane behind each row, a delivery van stands among the cars
a third of the way from each end of the parking, and a drinks stall stands on
the five-foot way at each corner of the shop lane's mouth, so that the walk
under the awning bends round it. The plaza's south forecourt and the pavement
north of the market had the same fault between the large arena's starts: the
planters beside the south door now carry tall shrubs, a ticket kiosk stands
further out each side, and two drinks kiosks stand north of the hall. Alpha
hardly ever held the strip's parking from either end. Bots-only Team
Deathmatch, first two minutes, four matches an arena, two each way, run
before those last props: the first kill came between nine and twenty-six
seconds in and every bot had fired.

## Research and provenance

`scene.userData.referenceFeatures` still lists three features, all from the
September 2026 pass (`docs/ALL-DISTRICTS-REVIEW.md`,
`docs/NORTH-CENTRAL-REVIEW.md`): the shophouses' two storeys under pitched red
roofs, their continuous low awning, and Thomson Plaza's white-clad front with
its offset blue squares. Each was rebuilt on the new ground as it was. The
plaza's entrance landing, which was adapted from the same photograph but never
listed, was not rebuilt. Everything else, including where each place stands,
is authored from general knowledge and is not a survey.
