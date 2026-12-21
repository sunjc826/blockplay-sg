# Woodlands: the Causeway, the waterfront and the town by the station

Woodlands was rebuilt in December 2026 from the `town` level plan
(`src/plans/woodlands-town.ts`). The owner approved the build in advance on
2026-12-16 ("they are sufficient for an end to end improvement without my
intervention") and asked on 2026-12-21 to go on with the next maps, so the
sketch and the ground plan were posted to the review board and the build
followed at once without waiting for a verdict. It is drawn from general
knowledge of the place. No reference image was captured for it.

Before the rebuild the district was two straight roads crossing two inside a
ring road. The strait was three rectangles of water, the Causeway ran out from
the middle of the map so that the waterfront was cut in two, Admiralty Park was
a grid of blob trees west of it, the mall and the civic block stood alone on a
lawn, and the MRT ran down the east edge.

## The place

North is up, as it was before. The Johor Strait runs along the north edge with
Johor's towers beyond it. Woodlands Centre Road comes up the west side and runs
on over the Causeway. Admiralty Road West leaves it south of the checkpoint and
bends east behind the two parks to the east edge. Woodlands Avenue 3 crosses
the map north of the MRT and Avenue 5 south of the town centre; Woodlands
Square, the town centre's own street, runs down its west side to the Upper
Thomson checkpoint on the south edge, and Avenue 7 down its east side.

- **The Johor Strait** has a curved shore: it swells north where the
  Waterfront Park is and Sungei Cina's mouth cuts into it at Admiralty Park.
  It lies half a metre below the town behind a line of rocks, or a steel rail
  on a sea wall along the jetty's plaza, and nobody goes into it.
- **The Causeway** runs straight out from the checkpoint in the north-west: an
  embankment with a stone parapet each side, the road down its west side, lamps,
  and the railway on its east shoulder. A customs gantry and Johor's towers
  stand on the far shore, which cannot be reached.
- **Woodlands Checkpoint.** The road passes under one long canopy with a row
  of three booths on the pavement each side, their booms raised, and gantry
  boards over the lanes. The immigration hall and its tower are west of the
  lanes, with two lorries, a guard post and barrier blocks on the apron
  between. East of the railway is the **train checkpoint**, a long hall beside
  the platform where the shuttle to Johor stands, with a drop-off under a
  canopy. **Masjid An-Nur**, white under a blue dome with a minaret, is south
  of the hall.
- **Woodlands Waterfront Park**, between the shore and Admiralty Road West. A
  **promenade** follows the sea wall from the train checkpoint to Admiralty
  Park, with lamps, benches facing the water, rest shelters, bicycle racks and
  coconut palms. The **jetty** runs out from the middle of it towards Johor: a
  concrete deck on piles with steel rails, bollards, lamps, benches and a
  shelter at its end. At its foot is the **jetty's plaza**, where a player
  arrives looking down the jetty, with a drinks kiosk, the park's map board,
  seat walls and racks, and east of that the **pavilion**: a kitchen under a
  tiled roof with stone tables under its open half. West of the plaza are a
  block of toilets, a **playground** on sand with a ship to climb, and a
  fitness corner; east of the pavilion is the **event lawn** with a low stage
  and a shelter.
- **Admiralty Park**, round Sungei Cina's mouth in the north-east. A timber
  **boardwalk** crosses the creek among nibong palms. East of it are the
  **slides**, two timber towers on sand with chutes off them, and a café with
  a terrace.
- **The MRT.** The North-South Line's viaduct runs straight across the middle
  with **Marsiling station** above its forecourt and **Woodlands station** at
  the town centre, whose concourse hangs under the tracks. The Thomson-East
  Coast Line is underground and has three glass entrances with a brown band:
  Woodlands North by Admiralty Park, Woodlands in the station's plaza and
  Woodlands South by the Upper Thomson checkpoint.
- **The town centre**, south of the tracks. **Causeway Point** is two
  galleries of shops round an open court, with shop units under them, a way
  through on all four sides, a stair up from the court and a flight across it.
  Its front on Avenue 5 keeps the reviewed feature: silver panels with dark
  joints over a stone-tiled edge and a stainless rail. A **link bridge** joins
  its first gallery over the **station's plaza** to the **Civic Centre**, and
  runs on to the station's concourse, which has its own stair down to the bus
  interchange. The **civic square** with its row of flags is south of the
  Civic Centre. A taxi stand is on the mall's Avenue 7 side. Across the tracks
  are the **bus interchange**, one roof on columns with buses in its bays, and
  **Woods Square**, two glass office towers with a roofed lane between them.
- **Marsiling.** **Marsiling Mall**, a hawker centre under one roof with a row
  of stalls and stone tables, is north of Marsiling station. **Marsiling
  Park** is south of it: a pond inside a stone kerb with a walk round it, a
  pavilion, the red **lookout tower** and a playground.
- **Woodlands Stadium**, east of Avenue 7: a grandstand under a roof and four
  floodlight masts round a field, which carries the practice range.
- **888 Plaza** in the south-east: two rows of neighbourhood shops either side
  of a roofed lane, with a coffee shop's tables out in front.
- **The flats** are twenty slab blocks, set a little off square, between the
  roads: Street 13's north of Avenue 3, Woodlands North's east of Avenue 7,
  Marsiling Drive's down the west edge, Marsiling Lane's and Woodlands South's
  south of Avenue 5. Each has a void deck you can walk through, an access
  corridor down one long face, cream walls with a green or maroon band, a
  stair tower at each end and a water tank on its roof. Three courts between
  them have a playground under a shade sail and a fitness corner, and four
  covered walks join the blocks to the roads.

The ground is data in `src/game/woodlands-layout.ts` (streets, paved areas, the
slabs, the strait's two outlines, the jetty and the boardwalk, the landmarks'
lots) and `woodlands-scene.ts` builds from it.

## What moved with the ground

Nearly everything. The spawn is on the jetty's plaza, looking north. The
stamps (twenty-four), the encounter spawns, the sectors (eighteen), their
anchors and measured cover labels, the arenas, the street-prop strips, the map
decor, the location card and Woodlands' row of `cast-map-index.json`. The
practice range moved from the old town green to the stadium's field, shooting
west. The shuttle's railway moved with the Causeway (`rail-routes.ts`): it
runs down the east shoulder at x -134 and stops beside the train checkpoint.
The three checkpoints to other districts are where they were: Yishun's and
Punggol's on the east edge, either side of the viaduct, and Upper Thomson's on
the south edge beside Woodlands Square. The west and east edges are open to
the strait where it meets them (`district-boundaries.ts`).

## The town plan, as built

Where the build departs from the drawing, or stops short of it:

- Nobody goes into the water. The strait is collision from shore to shore,
  with the jetty and the boardwalk cut out of it. A soldier's eyes may not go
  below the town's level, so water to wade could be only half a metre deep.
- The strait is half a metre below the promenade. Lower than 0.6 m, the game's
  water would treat it as a pool and give it a tiled floor.
- The strait is about sixty metres wide; the real one is a kilometre. The
  jetty is under forty metres long. Nobody can cross the Causeway to the far
  shore: the district ends at the customs gantry.
- The jetty and the boardwalk each run along one axis, so that the gap in the
  water's collision is exactly the deck.
- The sea wall under a rail is only along the jetty's plaza. The rest of the
  shore is rocks.
- The real checkpoint's lanes are many and are entered from the Bukit Timah
  Expressway. Here there is one road of two lanes, called Woodlands Centre
  Road, and the old town centre beside it is not drawn.
- The shuttle's train stands with most of its length on the Causeway's
  shoulder, because the track has to end north of Admiralty Road West. Nobody
  boards it.
- The real Marsiling station is east of the expressway and the park is called
  Marsiling Park (it was Woodlands Town Garden). Both are compressed into the
  block between Woodlands Centre Road and Woodlands Square.
- The Thomson-East Coast Line's stations are entrances only: nobody goes down.
  The North-South Line's platforms are not reached, and no train runs on the
  viaduct.
- The bus interchange is beside the station, north of the tracks. The real
  one is under the station.
- Causeway Point, the Civic Centre, the interchange, Woods Square, Marsiling
  Mall, the stadium, 888 Plaza, the checkpoint's halls and the mosque are
  square to the map. The roads, the shore, the walks and the flats bend or
  turn; these do not.
- The Civic Centre, Woods Square's towers, the checkpoint's halls, the mosque
  and the stadium's stand are solid. The upper floors of the flats are not
  entered.
- Admiralty Park is much smaller than the real one, and its hill is flat.
  Republic Polytechnic is not drawn.
- Buses, lorries and taxis stand still.

## Street level

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md), on the route
the other rebuilt towns use (`heartland-streets.ts`); the district is off
`kit.streetGrid`. Woodlands Centre Road and the Causeway have grey kerbs, no
verge and a concrete path, as the causeway's road had before the rebuild.
Woodlands Square has kerbs painted black and white, a clipped hedge in the
verge and granite pavers, as the road past Causeway Point had. Avenue 7 has
painted kerbs and a concrete path. Admiralty Road West and Avenues 3 and 5
have grey kerbs, a grass verge and a concrete path. There are twenty-four
zebras: five on Admiralty Road West into the parks, five each on Avenues 3 and
5, four on Avenue 7, three on Woodlands Square and two on Woodlands Centre
Road. The old flat tarmac, pavement ribbons and centre lines are gone, and the
grass and every square stop at the kerb. No new kind of pavement detail was
made.

## What stands in the places

All of it is the district's own and is there in the open world as in a match.
On the Causeway: parapets and lamps. At the checkpoint: the booths, the
canopy's posts, the lorries, the guard post, barrier blocks, and at the train
checkpoint benches, a rack, a planter and a taxi. At the mosque: planters and a
rack. Along the promenade: lamps, benches, rest shelters and racks. On the
jetty: rails, bollards, lamps, benches and the shelter. On the jetty's plaza:
the kiosk, the map board, seat walls, planters, benches and racks. In the
pavilion: stone tables. South of the plaza: two seat walls, a rack and a bench.
At the playground: the ship, steppers, swings and benches. On the event lawn:
the stage, seat walls and the shelter. In Admiralty Park: the slide towers,
steppers, the café's tables, a rack, a planter and the park's name wall. At
Marsiling station: the stairs, the lift, a ticket hall, racks and planters. In
Marsiling Mall: the stalls, stone tables, a tray rack and a drinks stall. In
Marsiling Park: the pond's kerb and lily pads, the pavilion, the tower,
benches, swings and a slide. In the station's plaza: two trees in round
planters, a kiosk, racks, the two flights of steps and the link bridge. In the
mall's court: a kiosk, a cart, planters and benches. At the taxi stand: the
shelter, a queue rail and two taxis. In the civic square: the flags, seat
walls, a fountain, a planter, a bench and a rack. In the interchange: three
buses, queue rails, a ticket office and a route board. At Woods Square: a
planter and benches in the lane. At the stadium: the masts, a scoreboard and
benches. Under every block: a bench and a notice board, under the longer ones
a bicycle rack, a shop, and stone tables, letterboxes and a bin point
(`street-prop-sites.ts`). On the roads: eleven bus stops and trees in the
verges.

New planting is from the species kits: rain tree, yellow rain tree, tembusu,
young jelutong, jelawai jaha, heliconia, torch ginger, and coconut, nibong and
sealing wax palms. The legacy box-and-blob trees are gone.

## Arenas

Three. All are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33).

- **Waterfront Park** (`woodlands-park`, 4 v 4). The same id as before, redrawn
  with the ground: its barricades stood on what is now the stadium. The
  waterfront between the ship playground and the event lawn: the promenade
  along the sea wall, the jetty's plaza with its kiosk, map board, seat walls
  and planters, the pavilion and its tables, the toilets, the lawn south of
  the plaza with two seat walls, and the park's trees. One team starts west
  of the playground and the other on the event lawn. Stations: the sea wall,
  the kiosk court, the park lawn, in a row down the middle. The shelter on
  the event lawn comes down.
- **Marsiling Mall** (`woodlands-marsiling`, 4 v 4). The hawker centre's hall
  with its row of stalls and stone tables, Marsiling station's piers, ticket
  hall, stairs and lift under the tracks, the station's forecourt and the
  north end of Marsiling Park. One team starts on Woodlands Centre Road's
  side and the other on Woodlands Square's, so the fight is across the place
  and every ring is about half way between them. Stations: the hawker hall,
  under the tracks, the park's gate. An awning on the forecourt comes down.
- **Town centre** (`woodlands-centre`, 8 v 8). Causeway Point, the station's
  plaza and the civic square. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all of them in tests; nobody has by hand. The matches below
were run on 2026-12-22 in the main checkout with the bot code as committed
(`arena-rules.ts`, `fps-engine.ts` and `bot-routes.ts` last changed in
`8e374acf`; none of it was uncommitted). Three Hardpoint matches from three
seeds, then three more with the two teams' starts swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Waterfront Park | Alpha 2, Bravo 1 | Bravo 3, Alpha 0 | the sea wall about a third, the kiosk court three quarters, the park lawn three quarters |
| Marsiling Mall | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the hawker hall about two thirds, under the tracks four fifths, the park's gate over four fifths |
| Town centre | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the station's plaza two fifths, the mall's court three quarters, the taxi stand nineteen in twenty |

Bravo wins most matches from either end on all three, so it is the factions'
weapons and not the ground, as every district since Kampong Glam has found.
Three things were changed because of what the matches and the checks showed.
The Waterfront Park's third ring was first in the pavilion, which stood twice
as far from one team as from the other; the three rings are in a row half way
between the starts now. With its eastern team starting at the event lawn's
far edge the western team won by two hundred to nothing; the eastern start is
twelve metres further in. The station's plaza is the weakest ring: it stood
empty or contested three fifths of the time, and two planters either side of
it did not change that. Bots-only Team Deathmatch, first two minutes, four
matches an arena each way: the first kill came between seven and forty-four
seconds in and every bot had fired.

## Research and provenance

`scene.userData.referenceFeatures` is unchanged, and its one feature is still
built: Causeway Point's silver-clad arcade over a stone-tiled raised edge with
a stainless handrail (the February 2022 outdoor view), now on the mall's
Avenue 5 front. The rebuild adds no reference feature and makes no claim that
the shore, the Causeway, the checkpoint, the jetty, the parks, the stations,
the mall's plan, the Civic Centre, Woods Square, the mosque or the stadium
match a survey or a photograph. They are named here as places in a compressed
district, drawn from general knowledge; none is a reviewed likeness. No
capture, model or audio request was made. The September 2026 review's notes
are in `docs/NORTH-EAST-REVIEW.md`.
