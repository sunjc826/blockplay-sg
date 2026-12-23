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
  along, with steps up and over. The **process plant** beside it has two working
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
- The pipe bridge drawn between the plant and the tank farm is a rack overhead.
  The way across on foot is at the ground and from the bund's steps.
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
