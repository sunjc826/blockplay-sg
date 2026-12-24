# Sentosa: the resort shore, two hills and three beaches

Sentosa was rebuilt in December 2026 from the `island` level plan
(`src/plans/sentosa-island.ts`). The owner approved every remaining district in
advance on 2026-12-16 and asked on 2026-12-21 and 22 to go on with the next
maps, so the sketch and the ground plan were posted to the review board and the
build followed at once without waiting for a verdict. It is drawn from general
knowledge of the place. No new reference image was captured for it; the one
reviewed image, Palawan Beach in February 2015, still informs the suspension
bridge, the two roofed lookouts and the palms along the sand.

Before the rebuild the district was four straight roads in a ring, a monorail
straight across the north, a stepped ramp in the west for the fort, a lagoon in
a box and a straight strip of sand along the south edge.

## The place

North is up. The mainland is across the strait to the north, the fort at the
north-west end, the three beaches along the south and the cove in the east.

- **The boardwalk** comes ashore on the north side at a landing with shelters,
  a map and planters. It is the only way on or off on foot or by car. **Gateway
  Avenue** runs south from it.
- **Resorts World** stands either side of the landing. To the west is the
  **globe plaza**: a turning-globe fountain ringed by stalls, palms in tubs and
  a row of shops, under a tall hotel. The **oceanarium** closes the plaza's west
  side, with a passage through it between two walls of tanks to the **garden
  hotel**'s court. To the east are two **shore hotels** with porches, drives, a
  pool and gardens. A promenade runs along the strait in front of all of it.
- **The studio park** is south-east of the landing: a gate, a covered street of
  shop fronts between two stages, a lagoon with a walk round it, a carousel, a
  theatre and a coaster along the east side.
- **Imbiah** is the wooded hill in the middle, twenty-six metres high. A road
  winds up from Artillery Avenue past the **cable car station**, whose ropes go
  out over the strait, to the **lookout** on the summit, which has a roofed deck
  over the slope to the beaches. The **luge** runs down its south-west side from
  its own start. Four trails go down to Siloso Road, the beach and round the
  north side, with shelters on the west and east shoulders and steps up from the
  Express's station.
- **The garden walk** comes down from the plaza to the beach along the hill's
  east foot, under lattice pavilions and between flower beds. The old Merlion
  stood on this walk; it is gone from the real island and is not built.
- **The Sentosa Express** comes over the strait in a long bend and runs
  down past the garden walk to the back of the beach, with stations at the
  waterfront, Imbiah and the beach. Each has a stair up to its platform, and a
  footbridge joins Imbiah's to the hill.
- **Fort Siloso** has its own hill at the north-west end, seventeen metres high.
  A drive climbs from the guardhouse to three batteries of coastal guns behind
  low parapets, with magazines beside them. A **tunnel** runs level through the
  hill under the top battery, and a path goes round the sea side. The
  **Skywalk** starts at a stair tower in the wood by Siloso Road and crosses the
  treetops to the top battery.
- **Siloso, Palawan and Tanjong** beaches are three curved bays between
  headlands, with breakwater islets off them. Behind the sand are thatched bars,
  a promenade and the beach road. Siloso has a beach hotel in two wings round a
  pool. Palawan has a court under Beach Station, a children's play court, and
  the **suspension bridge** to its islet with the two lookouts. Tanjong has the
  beach club.
- **Sentosa Cove** is in the east: a marina with pontoons and yachts behind quay
  walls, a row of restaurants, and eleven villas along Cove Drive and Ocean
  Drive. The **golf lawn** and its clubhouse lie between the cove and the
  Express, and carry the practice range.

## What moved with the ground

| | Before | Now |
|---|---|---|
| Boardwalk landing and HarbourFront crossing | North shore, x 108 | The same |
| Sentosa Express | Straight across the north, x -200 to 200 at z -145 | North to south at x 52, over the strait to Beach Station |
| Fort Siloso | A ramp of terraces by the middle of the west side | Its own hill at the north-west end |
| Beaches | One straight strip along the south edge | Three bays, the water's edge at z 146 to 180 |
| Landing craft's lanes | x -155 and 155 | x -178, Siloso, and x 126, Tanjong |
| Practice range | The east lawn | The golf lawn, shooting north |

HarbourFront's end of the crossing did not move. Stamps (twelve), encounter
spawns, sectors (seventeen), street-prop strips, the map decor and the location
card moved with the ground.

## The plan, as built

Where the build departs from the drawing, or stops short of it:

- Both hills are ground with their own heights (`sentosa-ground.ts`), as Bukit
  Timah's is. The fort's half of `harbourfront-sentosa-ground.ts`, a stack of
  terraces, is gone; that file is HarbourFront's ridge alone now.
- Imbiah is twenty-six metres over the beach and the fort seventeen. The real
  hills are about sixty and forty. The trails are steep, up to forty degrees for
  a few metres near the summit.
- The tunnel is one straight passage. The real fort has several, with rooms.
  None of the magazines is entered.
- Only the passage through the oceanarium is entered. The hotels, the stages,
  the theatre, the shops, the villas, the clubhouse and the restaurants are not.
- The coaster, the carousel, the globe and the luge's carts stand still. The
  Express and the cable cars move.
- The studio park and the oceanarium carry no real operator's name, and no
  company's sign or logo is on anything.
- The sea can be waded to about half a metre, up to twelve metres out, and right
  across Palawan's lagoon to the islet. Past that, in the landing craft's lanes,
  in the marina and in the strait it is shut. The breakwater islets off Siloso
  and Tanjong are out of reach.
- The boardwalk's traffic and the island's share one road. The real gateway is a
  separate bridge beside the boardwalk.
- The cable car's line from Imbiah to Siloso is not built, nor are the
  observation tower, the wave house, Fort Serapong's hill or the nature trail
  round Mount Serapong.
- HarbourFront, across the strait, is a still picture of that district
  ([PASSAGES.md](PASSAGES.md), "The shore across the water").
- All of it is compressed onto half a kilometre: the real island is four
  kilometres long.

## Street level

The district moved off the street grid (`kit.streetGrid`) and onto the
heartland street route (`heartland-streets.ts`, `buildStreetGround`), like the
other districts rebuilt this month. The finishes are ones already in use:

| Road | Kerb | Verge | Footway |
|---|---|---|---|
| Gateway Avenue, Resort Drive | plain | hedge | pavers |
| Beach View | painted | grass | pavers |
| Artillery Avenue, Siloso Road, Allanbrooke Road | plain | grass | concrete |
| The beach road, Ocean Drive | plain | none | concrete |
| Cove Drive | plain | hedge | concrete |

There are twenty zebras. All the roads lie on level ground at the hills' feet.

## What stands in the places

- The beaches: seven thatched bars with counters, stools, shelves and tables
  under umbrellas; changing cabins, pedal boats, stacked kayaks, clipped hedges; deckchairs, five volleyball nets, four lifeguard posts,
  showers, tram stops, a surfboard rack, kayaks and bicycle racks; coconut palms
  from the species kit along the sand.
- The plaza and the landing: stalls, tubs with royal palms, benches, lamps,
  shelters, maps and racks. The hotels: porches over their drives, cars, planters
  and pools with loungers and umbrellas.
- The stations: ticket halls, benches, maps, planters; the beach tram waiting at
  Beach Station.
- Imbiah: the station's hall, wheels and cabins, a rack of luge carts under the
  start gate, trail steps, shelters, benches, boards, telescopes and a map table.
- The fort: five coastal guns, parapets, magazines, shells, crates, the flagpole,
  the guardhouse, a gun on show at the gate and boards.
- Seven bus stops, and jelutong, jelawai and tembusu over tree ferns and cycads
  on both hills.

## Arenas

All are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33).

- **Palawan Beach** (`sentosa-palms`, 4 v 4). The same id as before, redrawn
  with the ground: the old palm court is gone. The teams start on the lawns
  behind the two beach bars, west and east. Stations: the court under Beach
  Station with its kiosks and planters, the sand west of the bridge among the
  cabins, the pedal boats and the lifeguard's post, and the islet, reached over
  the suspension bridge or by wading the lagoon, with a lookout to climb either
  side of the ring. The tide comes up over the promenade and the back of the
  court before half time.
- **Fort Siloso** (`sentosa-fort`, 4 v 4). The fort's hill, seventeen metres
  high, with the three batteries in a row along it from south to north. One
  team starts on the sea path round the hill's west side and the other at the
  hill's foot below the drive. Stations: the upper battery, the lower guns and
  the strait guns. The drive and the sea path go round to the two lower ones,
  steps go up between them, and the tunnel runs level through the hill under
  the upper battery. Cover is the guns, the parapets, the magazines, the shell
  crates and the trees. A steel shade beside the upper battery's magazine
  comes down.
- **Imbiah** (`sentosa-imbiah`, 8 v 8). Imbiah's wooded hill. See
  [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all three in tests; nobody has by hand beyond standing in each
as a player. The matches below were run on 2026-12-23 in a worktree of the
build, so with the bot code as committed (`arena-rules.ts`, `fps-engine.ts`
and `bot-routes.ts` as they stand at `eb6cc785`). Three Hardpoint matches an
arena from seeds of their own, then three more with the two teams' starts
swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Palawan Beach | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the court about half the time, the sand about seven tenths, the islet about six tenths |
| Fort Siloso | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the upper battery about seven tenths, the lower guns about three quarters, the strait guns about half |
| Imbiah | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the summit about seven tenths, the cable car station about three quarters, the luge's start about half |

Bravo wins from either end, as every district since Kampong Glam has found, so
that is the factions' weapons and not the ground. Before the shade on the
fort's upper battery was moved a metre and a half, the same three seeds gave
Alpha two narrow wins from the sea path, so a match there can turn on little.
In Team Deathmatch, two matches each way, the first kill came between
thirteen and twenty-five seconds in and every bot fired.

What was changed because of what the matches and the checks showed. Palawan's
teams first started out on the open sand and could see each other across the
bay; they start on the lawns behind the bars now, with a hedge and a row of
changing cabins between. The court and the islet stood empty about two thirds
of the time until the teams were moved in. The lower guns' magazine and the
strait battery's gun moved to the edge of their batteries, since they stood in
the rings. No start in any of the three
can see a start of the other team. On Imbiah the longest view between two
patrol points is about seventy metres, down the hill's south side.
## Research and provenance

`scene.userData.referenceFeatures` lists the same three features as before, all
from the Palawan Beach view of February 2015 reviewed in September 2026
(`docs/ALL-DISTRICTS-REVIEW.md`): the suspension bridge, the paired roofed
lookouts and the palm-lined shore. Each was rebuilt on the new ground. The Fort
Siloso Skywalk and the gun parapets were kept and rebuilt too. Everything else,
including where each place stands and every height, is authored from general
knowledge and is not a survey.
