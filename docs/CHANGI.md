# Changi: the airport and the point

Changi was rebuilt in December 2026 from the `airport-and-point` level plan
(`src/plans/changi-airport-and-point.ts`). The owner approved the build in
advance on 2026-12-16 ("they are sufficient for an end to end improvement
without my intervention") and asked on 2026-12-21 and 22 to go on with the next
maps, so the sketch and the ground plan were posted to the review board and the
build followed at once without waiting for a verdict. It is drawn from general
knowledge of the place. No reference image was captured for it.

Before the rebuild the district was three straight roads crossing two inside a
ring road. The terminals were three boxes in a row along the north edge, the
apron a strip along the south, Jewel's dome stood alone on a lawn in the
middle, the sea was a strip down the east edge and the ferry landing a shed in
the south-east corner. There was no village.

## The place

**The map was the wrong way up, and is turned round.** North is -z. The sea is
along the north, with Pulau Ubin beyond it, and all down the east side. Changi
Village and Changi Point are in the north and the airport fills the middle and
the south, as the real ones lie. Nothing kept its place: Jewel, the terminals,
the tower, the apron, the ferry landing and all six checkpoints moved.

Four roads join the village to the airport round the airfield: **Loyang
Avenue** in from the west edge, **Changi Village Road** through the village,
**Nicoll Drive** behind the beach and **Changi Coast Road** down the east
shore to the south edge. **Airport Boulevard** comes in from the south edge,
loops round Jewel in front of all three terminals and goes out again.
**Airport Cargo Road** joins the boulevard to Loyang Avenue on the west.
**Lorong Bekukong** runs down from the village road to the ferry terminal.

- **The sea** has one shore: a bay in the north-west, Changi Point, Changi
  Creek cutting in beside the village, Changi Beach curving round the
  north-east corner and the long shore down the east side. It lies half a
  metre below the land and nobody goes into it. Round the point and up both
  banks of the creek it is behind a sea wall and a steel rail, along the beach
  behind a low stepped wall at the foot of the sand, and west of the point
  behind a line of rocks.
- **Jewel** keeps its dome, a little smaller than it was: the triangular
  glazing on its ribs, the oculus and the **Rain Vortex** falling through it
  into a stepped basin. Inside is the **forest valley**: four planted terraces
  with tree ferns, palms and gingers between the four approaches, kiosks by
  each door, and two **galleries** round the valley with a flight across it
  between them each way. A door faces each terminal and the tower.
- **The terminals** stand round it: **Terminal 1** to the north, **Terminal
  2** to the east and **Terminal 3** to the west. Each is one long hall under
  a roof on columns, open to the kerb between its columns, shut at both ends
  by a block of offices, with rows of check-in desks and their belts across
  it, seats and a flight board. Terminals 1 and 2 are glazed to the apron with
  two gates in the glass.
- **The departure viaduct** runs in front of all three halls, over the
  pavement between the road and each hall, with a ramp down at each southern
  end. Under it are the arrival kerbs: trolleys, planters, benches, and a
  taxi stand with its queue rail at Terminal 1.
- **The Skytrain** is a beam from Terminal 3 through the dome to Terminal 2,
  with a station on each hall's front and a train standing on it. Two **link
  bridges** go from Jewel's first gallery over Airport Boulevard into
  Terminals 2 and 3, with a stair down into each hall.
- **The control tower** is south of Jewel on its own court: the pale fluted
  shaft, the blue strip, the flared cab and the radome. South of it is
  **Changi Airport station**: a long glass hall on the street, and the
  station itself under it ([below](#the-station)). **Crowne Plaza** is beside Terminal 3 and the **coach stand** beside
  Terminal 2.
- **The apron** wraps the north and the east of the airport behind a
  chain-link fence with five gates: north of Terminal 1, where two aircraft
  stand nose in at their jet bridges, and east of Terminal 2, where a
  wide-body and a smaller aircraft stand, with a fifth on a remote stand.
  Tugs with baggage trains, rows of cargo containers, steps, bowsers, cones
  and light masts are between them, and yellow lines lead to each stand.
- **Changi Airfreight Centre**, west of Airport Cargo Road: two sheds with
  loading doors under a canopy and lorries backed up to them.
- **The airport's fire station** is south of the apron with two crash tenders
  on its yard and a drill tower, and a **car park** is south of the hotel.
- **Changi Village.** The **hawker centre**: one tiled roof on columns over
  two rows of stalls with tables between them, open on every side. The **bus
  terminal** between it and the road, with two buses under its canopy. Two
  **rows of shops** under three floors of flats with a covered walk along
  each front, and the **village lane** between them set with coffee shop
  tables. **Village Hotel Changi** at the lane's west end.
- **Changi Point Ferry Terminal** on the point: a hall of two floors with a
  lookout, a canopy out towards the **jetty**, queue rails and a ticket
  kiosk. Bumboats lie either side of the jetty, and the crossing to Pulau
  Ubin is at its end.
- **Changi Creek** runs in beside the village with bumboats lying in it, and a
  **footbridge** crosses it to Changi Beach Park.
- **The Changi Point Coastal Boardwalk** goes west from the ferry terminal
  along the shore, over the bay on a timber deck, and round to the district's
  west edge. **Changi Sailing Club** is above the bay: a clubhouse with a
  terrace and a yard of dinghies with their masts up.
- **Changi Beach Park**, east of the creek: the beach, a park connector along
  the back of it, shelters with stone tables and barbecue pits, a playground
  on sand, a fitness corner, a block of toilets and the lawn that carries the
  practice range. The beach, the park connector and its shelters go on round
  the corner and down the whole east shore beside Changi Coast Road.

The ground is data in `src/game/changi-layout.ts` (streets, paved areas, the
shore and the sea's outline, the three decks, the apron and its fence, the
aircraft, the landmarks' lots) and `changi-scene.ts` builds from it.

## What moved with the ground

Everything. The spawn is inside Jewel on the east approach, looking west at
the Rain Vortex. The stamps (twenty-six), the encounter spawns, the sectors
(nineteen), their anchors and measured cover labels, the arenas, the street-prop strips, the planting sites, the map decor, the location card and
Changi's row of `cast-map-index.json`. The practice range is on Changi Beach
Park's lawn, shooting north towards the beach. The bounds are a little smaller
than they were (520 m by 450 m). The north and east edges are open to the
sea; the land wraps round both ends of the shore, so the water meets no
walled edge.

The checkpoints, in `world-zones.ts`:

| Link | Was | Is |
| --- | --- | --- |
| Pulau Ubin (bumboat) | (267, 180), the south-east corner | (-14, -216), the end of the jetty on Changi Point |
| Punggol | (80, 210), the south edge | (-235, -150), the west edge, on the Coastal Boardwalk's walk |
| Tampines | (255, 80), the east edge | (-235, -112), the west edge, beside Loyang Avenue |
| Geylang | (80, -210), the north edge | (-235, -30), the west edge, south of the airfreight sheds, since 2026-12-24 |
| Katong / Joo Chiat | (255, 130), the east edge | (-247, 178), the west edge beside Crowne Plaza, since 2026-12-24 |

Each arrival is twelve metres inside its checkpoint, facing in. On 2026-12-24
the link to Kampong Glam was taken out, as the two are nowhere near each other,
and Geylang's and Katong's came round from the south edge to the west, which is
where one arrives from after leaving either of them eastwards.

## The plan, as built

Where the build departs from the drawing, or stops short of it:

- Nobody goes into the sea. It is collision from the shore out, with the
  jetty, the footbridge and the boardwalk's deck cut out of it. A soldier's
  eyes may not go below the land's level, so water to wade could be only half
  a metre deep.
- The beach ends at a low stepped wall of concrete and does not run down into
  the water. The real beach does.
- The departure viaduct is over the pavement in front of each hall, not over
  the road, and its three legs meet at square corners. Nobody goes up on it,
  and its two ramps are scenery.
- The Skytrain is a beam with a train standing on it. Nobody rides it, and
  its two stations are glass boxes on the halls' fronts.
- The terminals are square to the map and the same hall three times. The real
  ones differ, and each has piers of gates behind it; here the aircraft stand
  at the halls' own glass. Terminal 3 has no aircraft behind it: a wall of
  shops closes its back.
- Jewel stands between the terminals as the real one does, but the real one is
  joined to Terminal 1 directly; here a road and a zebra are between them.
  Its inside is one floor with two galleries; the real one has ten storeys of
  shops round the valley.
- The aircraft stand still and cannot be boarded. A walker passes under their
  wings and jet bridges. The airliners that fly past off the coast are as
  they were.
- The runways are not drawn. The apron stands for the airfield, and the
  taxiway is a yellow line.
- The station's train stands with its doors open and goes nowhere, and the
  tunnels end at a shut gate.
- The offices at the ends of each hall, the upper floors of the shop rows,
  both hotels, the ferry terminal, the airfreight sheds and
  the fire station are solid.
- The village is two rows of shops, the hawker centre and the bus terminal.
  The real one has five blocks, a temple and a second hotel.
- Changi Creek is short and ends north of Changi Village Road. The real creek
  runs on inland under a road bridge.
- The bumboats, the dinghies, the buses, the coaches, the lorries, the taxis
  and the fire tenders stand still. The bumboat at the jetty's end bobs.
- The airport and the village are a few hundred metres apart. The real ones
  are three kilometres apart, with the airfield and an air base between.

## The station

Built on 2026-12-26, the first place in the game below the street. The plan is data in `changi-station-layout.ts`, built by
`changi-station.ts`. It is drawn from general knowledge and compressed: only the long bridge across an open platform hall
between two ticket halls is taken from the real station. No picture was looked at for it, so it adds no reference feature.

- **Street.** The glass hall, open in the middle of its floor so that daylight falls to the platform, with an escalator
  down at each end. A fire stair comes up on the lawn at each corner to the south.
- **Ticket halls**, 6 m down, one at each end, with gates, machines, shops and planters. The **bridge** joins them
  through the open hall and widens to a deck in the middle; the **gallery** of shops joins them along the north side.
- **Platform**, 13 m down: an island with glass screens along both edges. Escalators and stairs come down on either side
  of the bridge and at each end.
- **Tracks.** The north line is shut and can be walked, through the screen doors that have been forced. The train on the
  south line can be walked through from end to end. A **staff corridor** runs behind the north track, with its own stair up
  to each hall.

How floors below the street work, for the next one, is in [PROJECT-GUIDE.md](PROJECT-GUIDE.md), "Below the street".

## Street level

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md), on the
route the other rebuilt towns use (`heartland-streets.ts`); the district is
off `kit.streetGrid`. Each street has a finish the district's streets already
had before the rebuild. Airport Boulevard has grey kerbs, a clipped hedge in
the verge and granite pavers, as the boulevard in front of the terminals had.
Loyang Avenue and Airport Cargo Road have grey kerbs, a grass verge and a
concrete path, as the roads past the hotel and the station had. Nicoll Drive
and Changi Coast Road have kerbs painted black and white, a grass verge and a
concrete path, as the east cross street had. Changi Village Road and Lorong
Bekukong have painted kerbs and a concrete path with no verge, as the apron's
service road had. There are twenty-five zebras: nine on Airport Boulevard,
four on Changi Coast Road, three each on Loyang Avenue, Changi Village Road
and Nicoll Drive, two on Airport Cargo Road and one on Lorong Bekukong.
Lorong Bekukong ends at the ferry terminal's plaza without a turning circle.
The old flat tarmac, pavement ribbons and centre lines are gone, and the
grass, the apron and every square stop at the kerb. No new kind of pavement
detail was made.

## What stands in the places

All of it is the district's own and is there in the open world as in a match.
In Jewel: the four terraces' ferns, palms and gingers, the basin's steps, two
kiosks by each door, benches round the valley's floor, planters on the
galleries and an event tent inside the north door. Under the viaduct: rows of
baggage trolleys, planters, benches, the taxi stand's queue rail, shelter and
two taxis, and the viaduct's own piers. In each hall: check-in desks with
their belts and signs, seats by the glass, trolleys and a flight board. On
the tower's court: planters, seat walls, a shelter, a kiosk, flags and lamps. At the station:
racks, planters and a bench. At Crowne Plaza and Village Hotel Changi: a
canopy at the door and planters. On the coach stand: three coaches, a
shelter, queue rails, benches and a rack. On the apron: the fence, five gates
each with a boom and a guard's hut, light masts, five aircraft with their jet
bridges or steps, tugs with baggage trains, cargo containers on dollies,
bowsers, steps and cones. At the airfreight sheds: lorries, containers and a
gatehouse. At the fire station: two crash tenders and the drill tower. In the
car park: cars, a pay station and a shelter. In the hawker centre: the stalls
with their signboards, stone tables and a tray rack. In the bus terminal: two
buses and the route board. In the village lane: coffee shop tables under
umbrellas and an awning, a planter, a bench and racks. At the ferry terminal:
the canopy, queue rails, benches, a ticket kiosk, a rack and lamps; on the
jetty: rails, bollards, a shelter and two bumboats alongside. In the creek:
two bumboats. At the sailing club: tables on the terrace, seven dinghies on
the yard, a rack and a bench. In Changi Beach Park: shelters with a stone
table in each and barbecue pits beside them along the whole beach, a swing
and a climbing frame on sand, a fitness corner, the toilet block, a hire
kiosk, racks and the park's name wall. Along the walks: lamps, benches and
racks. On the roads: seven bus stops and trees in the verges.

New planting is from the species kits: rain tree, yellow rain tree and
tembusu on the lawns and along the roads, royal palms down Airport Boulevard,
coconut palms along the beach and the boardwalk, tree ferns, sealing wax and
footstool palms and torch ginger in Jewel, and gingers and heliconias on the
rocks. The legacy box-and-blob trees are gone.

## Arenas

Four. All are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33).

- **Terminal 2** (`changi-arrival`, 4 v 4). The same id as before, redrawn
  with the ground: its barricades stood on what is now Terminal 3's forecourt.
  The arrival kerb under the departure viaduct, with its piers, trolleys,
  planters, information kiosks, two cars set down and the link bridge
  overhead; the hall, shut at both ends by its office blocks and entered
  between its columns from the kerb or through two gates in the glass from
  the apron, with rows of check-in desks and their belts; and the stand
  beyond, with a wide-body at its jet bridge, containers, a baggage train and
  steps. Each team starts either side of the hall at one end, north or
  south, so every ring is half way between them. Stations: the arrival kerb,
  the check-in hall, the aircraft stand. The taxi queue's shelter on the kerb
  comes down.
- **Changi Village** (`changi-village`, 4 v 4). The lane between the two rows
  of shops with its coffee shop tables, awning and covered walks; the hawker
  centre under its one roof, stalls down both sides and tables between; the
  bus terminal with two buses under its canopy; and the pavement beside
  Lorong Bekukong. One team starts behind the shops on the sea's side and the
  other on Changi Village Road's pavement, and the rings are in a row between
  them. Stations: the village lane, the hawker centre, Lorong Bekukong. The
  awning over the lane's tables comes down.
- **Jewel** (`changi-jewel`, 8 v 8). The dome, its forest valley and
  galleries, the plazas outside its west and east doors and the control
  tower's court. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

- **Airport station** (`changi-station`, 8 v 8). The station under the ground
  and the court over it. See [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all of them in tests; nobody has by hand beyond standing in
each as a player. The matches below were run on 2026-12-22 on a clean worktree
of the build, so with the bot code as committed (`arena-rules.ts`,
`fps-engine.ts` and `bot-routes.ts` as they stand at `41f41caa`). Three
Hardpoint matches an arena from seeds of their own, then three more with the
two teams' starts swapped.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Terminal 2 | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the arrival kerb a little under half, the check-in hall two thirds, the aircraft stand three quarters |
| Changi Village | Bravo 2, Alpha 1 | Bravo 2, Alpha 1 | the village lane about half, the hawker centre nearly all, Lorong Bekukong nine tenths |
| Jewel | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the forest valley about three fifths, the north gallery two thirds, the tower's court about half |

Bravo wins most matches from either end on all three, so it is the factions'
weapons and not the ground, as every district since Kampong Glam has found.
On Terminal 2 the losing team scored about eighty points a match from either
end; in the village the two ends gave the same split; on Jewel the loser
scored about thirty a match from the west and seven from the east, over three
matches each way, which is too few to call. Five things were changed because
of what the matches and the checks showed. The large arena first ran from
Terminal 3's kerb to Terminal 2's with rings on Terminal 1's kerb, north of
the basin and on the tower's court: the teams started a hundred metres and
more from the rings and Terminal 1's ring stood empty four fifths of its
time. It is the dome and its plazas now, with the starts outside the west and
east doors. Its rings were then moved a few metres until both teams' ways to
each were the same length, because the dome's doors are not quite opposite
the starts. The village's hawker and Lorong Bekukong rings moved a few metres
north after the road's side won every match by a wide margin. Terminal 2's
check-in ring first had a column in it, and its flight board, which stood on
the floor beside the ring, now hangs from the roof. Terminal 2's kerb is a
hundred metres of straight pavement and its ring stood empty half the time;
two kiosks, two planters set crossways and two cars break the view, and it is
still the weakest ring there. On Jewel the tower's court is the weakest: an
open court outside the south door, held about half the time with two more
planters and a kiosk added. Bots-only Team Deathmatch, first two minutes,
four matches an arena, two each way: the first kill came between eight and
twenty-three seconds in and every bot had fired.

## Research and provenance

`scene.userData.referenceFeatures` is unchanged, and all three features are
still built: Jewel's triangular exterior glazing, on a dome a little smaller
than it was and moved with the airport, and the control tower's pale fluted
shaft with its blue strip and its spherical radome, on a new site south of
Jewel. The rebuild adds no reference feature and makes no claim that the
shore, the creek, the village, the ferry terminal, the boardwalk, the beach,
the terminals, the viaduct, the Skytrain, the apron or the aircraft match a
survey or a photograph. They are named here as places in a compressed
district, drawn from general knowledge; none is a reviewed likeness. No
capture, model or audio request was made. The September 2026 review's notes
are in `docs/district-reviews/coast-east.md`.
