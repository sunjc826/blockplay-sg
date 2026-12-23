# Tuas: the strait, the port and the end of the line

Tuas was rebuilt in December 2026 from the `industrial-shore` level plan
(`src/plans/tuas-shore.ts`). The owner approved every remaining district in
advance on 2026-12-16 and asked on 2026-12-23 to go on with the next maps, so
the sketch and the ground plan were posted to the review board and the build
followed at once without waiting for a verdict. It is drawn from general
knowledge of the place. No new reference image was captured for it; the reviewed
images of 2024, Tuas Link's exterior and Tuas Avenue 12, and the published
photographs of terrace workshops still inform the station, the trees along the
avenue and the workshops' fronts.

Before the rebuild the district was a square grid of roads with the sea as a
strip down one side, a dock that could only be looked at, and a railway that ran
off the east edge.

## The place

North is up. The strait and Johor are to the west, the port and the shipyard
along the south, and the road and the railway to the rest of Singapore go off
to the east.

- **Tuas Checkpoint** and the **Second Link** are in the north-west corner:
  lanes under one roof with booths and barriers, offices behind, and the bridge
  going out over the strait to the far shore.
- **The marina** is south of it, behind a breakwater with a **lighthouse** on
  the end: pontoons with boats, a clubhouse and a court.
- **The seawall road** goes round the reclaimed corner: a walk along the top of
  the rocks with lamp posts, anglers and a parked excavator. It is the quiet
  side of the map.
- **Tuas Link** stands on the viaduct beside Tuas West Road. A stair goes from
  the forecourt to the concourse and another to the platform. The viaduct comes
  in beside Pioneer Road and bends north to it, and ends just past it.
- **The dormitory** is west of the station: four slabs round two courts, with a
  canteen, a minimart, washing on poles and a sports court.
- **The terrace workshops** are two rows of small units along a lane, with a
  lorry park. South of the crescent are the **machine workshop** and the **steel
  workshop**, two long halls entered from both ends and the sides, with gantry
  rails overhead, a mezzanine of offices, and a yard between them. A row of
  loading units faces Pioneer Road.
- **The factories** and a warehouse close the north-east, and the **laydown
  yard** lies open in the bend of the crescent. It carries the practice range.
- **The tank farm** has four tanks inside a bund wall broad enough to walk
  along, with steps up and over, and a pipe
  bridge from its middle to the plant. The **process plant** beside it has two working
  decks between its columns and vessels, pipe racks through it, a control room
  and the **flare stack**. A canteen and a fuel station fill the bend of the
  viaduct.
- **The container port** takes the south-west: four blocks of boxes under two
  rail gantries, stacks of empties and refrigerated boxes, a lorry apron, a
  workshop, an office and a gate, and three quay cranes over a container ship.
  Stairs go up to a deck on the cranes' legs.
- **The shipyard** takes the south-east. The **dry dock** has a ship
  standing in it on blocks, and its floor runs under the hull from end to end.
  Stairs go up to the docksides along both sides, gangways cross from them to the
  ship's deck, and a way goes through under them amidships. Jib cranes stand on
  the docksides, and round the dock are a goliath crane over all of it, a **slipway** with the ribs of
  a hull on it, a **fabrication hall** and a pipe shop.
- Transmission pylons walk down the east edge.

## What moved with the ground

| | Before | Now |
|---|---|---|
| Tuas Link and its viaduct | The east edge | The middle, beside Tuas West Road |
| Crossing to Jurong Lake | The east edge, x 235, z 110 | The east edge, x 243, z 6 |
| Container yard, gantries and stacks | The east, z -40 | The port, x -58, z 130 |
| Dry dock | The west shore, scenery | The shipyard in the south-east, open to its floor |
| Tank farm and process plant | The middle | West of the station's road, beside each other |
| Practice range | The laydown yard in the south-east | The laydown yard inside the crescent |

Jurong Lake's end of the crossing did not move. Stamps (thirteen), encounter
spawns, sectors (seventeen), street-prop strips, moving set pieces, the map
decor and the location card moved with the ground.

## The plan, as built

Where the build departs from the drawing, or stops short of it:

- The dormitory, the factories, the warehouse, the checkpoint's offices, the
  marina's clubhouse, the pipe shop, the loading units and the terrace units are
  not entered. The two workshops, the fabrication hall, the dry dock, the tank
  farm, the plant and the station are.
- The dry dock is not dug into the ground. Its floor is level with the yard and
  its two sides stand over it, so it is a real dock's section built upwards. The
  open end is to the north and the gate to the sea is at the south.
- The container ship and the far shore are scenery. Only the ship in the dock is
  boarded, and only her deck.
- The port is a yard of rail gantries and manned quay cranes. The real new port
  is far larger and mostly automatic.
- The Second Link's bridge is closed past the checkpoint; no traffic crosses.
  The checkpoint really stands some way inland of the bridge's end.
- The dry dock stays dry: its gate does not open. Its floor is concrete, and the
  sea behind the gate cannot be reached.
- The sea is shut along the quays, the marina and the rocks.
- No sign, livery or logo is any real company's. Boxes, ships, tanks and cranes
  are plain colours.
- All of it is compressed onto half a kilometre. The real Tuas is about ten
  kilometres long, and the tank farm would be on Jurong Island.

## Street level

The district moved off the street grid (`kit.streetGrid`), the last one on it,
and onto the heartland street route (`heartland-streets.ts`,
`buildStreetGround`). The finishes are ones already in use:

| Road | Kerb | Verge | Footway |
|---|---|---|---|
| Ayer Rajah Expressway, Tuas West Road, Pioneer Road, Tuas Avenue 12 | plain | grass | concrete |
| Tuas Crescent, Tuas View Crescent | painted | none | concrete |
| Tuas South Boulevard | plain | none | concrete |

There are twenty-two zebras. Drains are the `channel` style, as before.

## What stands in the places

- The container port: lorries with boxes, reach stackers, boxes set down on both
  aprons, refrigerated boxes on racks, empties, a chassis on stands, barriers,
  drums, light masts, a weighbridge and a gatehouse.
- The shipyard: racks of plate and pipe, spools, reels, gas bottles, generators,
  skips, keel blocks, staging, a cherry picker, half-built sections of a hull,
  spare anchors, a propeller, buoys and chain.
- The workshops: lathes, presses, plate racks, welding bays behind screens, a
  half-made frame, pallets and drums; lorries, a forklift, cable reels and a skip
  in the yard.
- The tank farm and the plant: pumps, pipes on sleepers, a loading gantry with a
  road tanker under it, a foam cart, exchangers on saddles, a sphere and cooling
  towers.
- The laydown yard: pipes, plates, reels, girders and a crawler crane with its
  boom laid out.
- Rain trees, yellow rain trees and tembusu from the species kits down the
  avenues, and coconut palms by the marina and the seawall.

## Arenas

All are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33).

- **Container yard** (`container-yard`, 4 v 4). The same id as before, redrawn on
  the port with its best idea kept: both rail gantries come down through the
  blocks of boxes under them. The teams start at the two ends of the blocks.
  Stations: the lane between the middle blocks, the lorry apron on the gate's
  side and the apron on the quay's side.
- **Workshops** (`tuas-workshops`, 4 v 4). The machine workshop, the lorry yard
  and the steel workshop side by side, with a station in the middle of each. The
  teams start on Tuas Crescent's side and by the loading units, so all three
  stations are half way. Doors in the halls' long walls join them, and an awning
  over the yard comes down.
- **Shipyard** (`tuas-shipyard`, 8 v 8). Round the dry dock and under the ship in
  it. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all three in tests; nobody has by hand beyond standing in each
as a player. The matches below were run on 2026-12-23 in a worktree of the
build, so with the bot code as committed (`arena-rules.ts`, `fps-engine.ts`
and `bot-routes.ts` as they stand at `e7aca8c5`). Three Hardpoint matches an
arena from seeds of their own, then three more with the two teams' starts
swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Container yard | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the gantry crossing about half the time, the lorry apron about four fifths, the quay apron about half |
| Workshops | Bravo 2, Alpha 1 | Bravo 2, Alpha 1 | the machine shop about seven tenths, the yard and the steel shop about three quarters |
| Shipyard | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the plate yard a little under half, under the ship about three quarters, the dock's end about nine tenths |

Bravo wins on the container yard and the shipyard from either end, as on most
arenas since Kampong Glam, which points to the factions' weapons more than to
the ground. The workshops are closer, two to one either way round, as Changi
Village, the Science Centre and Toa Payoh's old blocks were. There the team from the
crescent's side mostly holds the machine shop and the team from the loading
units mostly holds the steel shop, whichever team it is, and the yard goes
either way. In Team Deathmatch, two matches each way, the first kill came
between six and twenty-five seconds in and every bot fired.

What was changed because of what the checks showed. The container yard's teams
first started across the ends of both aprons and could see each other the length
of the yard; they start behind the blocks now. Its two apron stations moved
towards the middle, and two reach stackers moved out of the lane. No start in
any of the three can see a start of the other team. Every stair in the district
was made a little longer, since the steeper ones stopped a walker with a wide
load, and the ship's deck came down half a metre so that her gangways are easier.

## Research and provenance

`scene.userData.referenceFeatures` lists the same two features as before, from
the images of 2024 reviewed in September 2026 (`docs/ALL-DISTRICTS-REVIEW.md`):
Tuas Link's pale concrete elevation with its green louvers, and Tuas Avenue 12's
tall roadside trees over a grass verge. Each was rebuilt on the new ground, as
were the workshops' shutters, blue recesses and pale fins. Everything else,
including where each place stands and every height, is authored from general
knowledge and is not a survey.
