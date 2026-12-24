# HarbourFront: the harbour under Mount Faber

HarbourFront was rebuilt in December 2026 from the `harbour` level plan
(`src/plans/harbourfront-harbour.ts`). The owner approved the build in advance on
2026-12-16 ("they are sufficient for an end to end improvement without my
intervention") and asked on 2026-12-21 and 22 to go on with the next maps, so the
sketch and the ground plan were posted to the review board and the build
followed at once without waiting for a verdict. It is drawn from general
knowledge of the place. No reference image was captured for it.

Before the rebuild the district was three straight roads crossing three inside
a ring road. The harbour was one rectangle of water, VivoCity and the cruise
hall were two boxes side by side on a lawn, the cable car ran down the middle
of the map between them, and the north half was three sheds in a row.

## The place

North is up, as it was before. Mount Faber is to the north-west and the harbour
is along the south, with Sentosa beyond it. Telok Blangah Road bends across the
middle from edge to edge, and the West Coast Highway runs on a viaduct along
its north side. Three streets go down from the road to the water: HarbourFront
Avenue to Keppel Bay, HarbourFront Place between HarbourFront Centre and
VivoCity to the cruise centre, and Sentosa Gateway to St James. Three go up
from it: Telok Blangah Drive and Seah Im Road among the flats, and Mount Faber
Road off the north edge. Telok Blangah Heights runs along the north.

- **The harbour** has one shore from edge to edge: it cuts in at Keppel Bay,
  runs straight along the cruise quay, swells out in front of VivoCity and
  turns south down the wharf's west face. It lies half a metre below the town
  behind a kerb and a steel rail, a line of rocks in the cove by St James or
  the wharf's concrete coping, and nobody goes into it. South of the district
  it runs on to Sentosa, a low green island that cannot be reached except by
  the boardwalk's crossing.
- **Keppel Bay.** The marina fills the bay: a timber **pontoon** runs down its
  middle with yachts lying either side. **Reflections at Keppel Bay** is three
  glass towers that lean, on the west bank; the marina's **clubhouse** is at
  the head of the bay with tables on its terrace; **Caribbean at Keppel Bay**
  is two low blocks under pitched roofs on the east bank. A promenade goes
  round the bay from the towers to the cruise quay.
- **Telok Blangah green**, between HarbourFront Avenue and Telok Blangah Road,
  with **Masjid Temenggong Daeng Ibrahim** on it: cream walls under a hipped
  roof of two tiers, and the Temenggong's mausoleum beside it.
- **The HarbourFront towers.** Keppel Bay Tower, Tower One and Tower Two stand
  on one paved precinct with **Maritime Square** between them. The **cable
  car** runs from Mount Faber's peak, beyond the north-west corner, over the
  lookout on the hill's shoulder, through its station in Tower Two, over the
  cruise berth to a pylon in the harbour and on to Sentosa.
- **HarbourFront Centre**, the ferry terminal's mall: four blocks of shops
  under one roof with an arcade through it each way.
- **The Singapore Cruise Centre.** A departure hall open at the ground, with
  check-in desks, baggage belts and rows of seats between its columns, under a
  floor of offices and a run of vaults. Two covered gangways go out over the
  **cruise quay** to the **liner** alongside. West of the liner is the **ferry
  jetty**, with the Batam ferry lying along it.
- **VivoCity.** Two galleries of shops round an open court, with shop units
  under them, a way through on all four sides, a stair up from the court and a
  flight across it to each floor above. The **Sky Park** is its roof: a wading
  pool, seat tiers facing the sea, planters and the **Sentosa Express**
  station, whose beam runs out over the promenade and across the harbour. A
  long stair climbs the east face to the roof from the taxi stand, and steps
  go up from the promenade to the waterfront balcony. The waterfront face
  keeps the reviewed features: pale balcony rails and a white colonnade with a
  pergola over the restaurants' tables. The covered drop-off is on HarbourFront
  Place's side and the station's entrance on Telok Blangah Road's.
- **The promenade**, between VivoCity and the water: a playground, seat tiers
  in an arc where the shore swells out, royal palms, benches and racks. The
  **Sentosa Boardwalk** sets off from its east end over open water, with
  planters and two shelter pods along it, to the crossing at the south edge.
- **St James Power Station**, east of Sentosa Gateway: a long brick hall with
  tall windows and two chimneys. North of it is the **gateway lawn**, which
  carries the practice range; east of it the terminal's office.
- **Keppel wharf** in the south-east: the gate, the apron with the rails the
  two gantries stand on, a container ship alongside under their booms, and
  the container yard behind in rows with lanes between.
- **Mount Faber's shoulder** in the north-west is as it was: the stair up from
  under the highway (the Marang Trail), the contour path, the rest pad and the
  level lookout. Its trees are now the island's own species. The hill itself
  rises beyond the district's edge, with the cable car's station on its peak.
- **Seah Im**, north of the highway: the **food centre**, a hawker centre under
  one roof, and the **bus interchange** across Seah Im Road. HarbourFront
  station is underground and has a glass entrance here and one on VivoCity's
  forecourt.
- **Keppel Distripark** in the east: two warehouses with loading doors under a
  canopy, trailers backed up to them and containers on the apron.
- **The flats** are fourteen slab blocks, set a little off square: Telok
  Blangah Heights' along the north edge, Telok Blangah Drive's between the hill
  and Seah Im, and Bukit Purmei's north of Seah Im Road. Each has a void deck
  you can walk through, an access corridor down one long face, cream walls
  with a blue or terracotta band, a stair tower at each end and a water tank
  on its roof. Three courts between them have a playground under a shade sail
  and a fitness corner, and three covered walks join the blocks to the roads.
  A park connector runs round the hill's east foot.

The ground is data in `src/game/harbourfront-layout.ts` (streets, paved areas,
the slabs, the harbour's outline, the three decks, the landmarks' lots) and
`harbourfront-scene.ts` builds from it.

## What moved with the ground

Nearly everything south and east of the hill. The spawn is on VivoCity's
promenade, looking south across the harbour. The stamps (twenty-three), the
encounter spawns, the sectors (nineteen), their anchors and measured cover
labels, the arenas, the street-prop strips, the map decor, the location card and
HarbourFront's row of `cast-map-index.json`. The practice range stays on the
gateway lawn, turned to shoot west from its east end. The two gantries' moving
trolleys (`district-set-pieces.ts`) moved with the wharf, and the liner's horn
with the liner. Two things did not move: the Sentosa Boardwalk's crossing at
(109, 210) on the south edge, and Mount Faber's shoulder
(`harbourfront-sentosa-ground.ts`). The south edge stays open; the land wraps
round both ends of the harbour, so the water meets no other edge. The Queenstown checkpoint was on
the west edge beside Telok Blangah Road until 2026-12-24; it is now where Mount
Faber Road leaves in the north, as Queenstown is left southwards.

## The harbour plan, as built

Where the build departs from the drawing, or stops short of it:

- Nobody goes into the water. The harbour is collision from shore to shore,
  with the boardwalk, the ferry jetty and the marina's pontoon cut out of it.
  A soldier's eyes may not go below the town's level, so water to wade could be
  only half a metre deep.
- The harbour is half a metre below the quay. Lower than 0.6 m, the game's
  water would treat it as a pool and give it a tiled floor.
- The West Coast Highway's viaduct runs beside Telok Blangah Road, on its north
  side, and is straight. The real one stands over the road on piers in its
  median. Nobody goes up on it.
- Sentosa Gateway stops at St James. The real road goes on over a bridge to
  Sentosa; here vehicles cross by the boardwalk, as before.
- The Sentosa Express is a beam with a train standing on it. Nobody rides it,
  and its station on the roof is shut.
- The cable car's cabins ride the whole line but nobody boards one. Its station
  in Tower Two is a floor of the tower seen from outside. Mount Faber's peak
  is scenery beyond the district's edge, and Sentosa is a still picture of that
  district ([PASSAGES.md](PASSAGES.md), "The shore across the water").
- VivoCity is drawn as galleries round an open court. The real mall is
  enclosed. Its roof is flat; the real one rises and falls.
- The liner, the ferry, the container ship and the yachts stand still and
  cannot be boarded.
- HarbourFront Centre's upper floors, the three towers, the Reflections
  towers, Caribbean's blocks, the mosque, St James Power Station, the
  warehouses and the terminal's office are solid. The upper floors of the
  flats are not entered.
- The Reflections towers are three; the real development has six towers and
  rows of villas. Keppel Island and its bridge are not drawn.
- Keppel Bay Tower, the two HarbourFront towers, HarbourFront Centre, the
  cruise centre and VivoCity are square to the map. The roads, the shore, the
  walks and the flats bend or turn; these do not.
- The bus interchange and the food centre are larger against the mall than
  the real ones, and Seah Im Road runs on east as a through road.
- Mount Faber's shoulder is in the north-west and the hill beyond that corner.
  The real hill is north of the whole district.
- Buses, lorries, coaches and taxis stand still.

## Street level

The roads lie a kerb below their pavements (docs/STREET-LEVEL.md), on the route
the other rebuilt towns use (`heartland-streets.ts`); the district is off
`kit.streetGrid`. Telok Blangah Road has grey kerbs, a grass verge and a
concrete path, as the road behind the malls had before the rebuild.
HarbourFront Place has kerbs painted black and white, a clipped hedge in the
verge and granite pavers, as the quay street had. Sentosa Gateway has painted
kerbs and pavers with no verge, as the waterfront road had. Seah Im Road has
painted kerbs and a concrete path, as the depot road had. HarbourFront Avenue,
Telok Blangah Drive, Telok Blangah Heights and Mount Faber Road have grey
kerbs, a grass verge and a concrete path. There are twenty-seven zebras: seven
on Telok Blangah Road, four on Seah Im Road, three each on Telok Blangah
Heights, HarbourFront Place, HarbourFront Avenue and Sentosa Gateway, and two
each on Telok Blangah Drive and Mount Faber Road. HarbourFront Place and
Sentosa Gateway end at the waterfront without a turning circle. The old flat
tarmac, pavement ribbons and centre lines are gone, and the grass and every
square stop at the kerb. No new kind of pavement detail was made.

## What stands in the places

All of it is the district's own and is there in the open world as in a match.
Round Keppel Bay: the rail, lamps, benches, the pontoon's mooring posts, the
yachts, the clubhouse's tables under umbrellas, racks and planters. At the
mosque: a low wall, planters and a rack. On Maritime Square: a fountain, seat
walls, benches, flags, a planter and a rack. In HarbourFront Centre's arcades:
planters and benches. On the cruise centre's forecourt: coaches, baggage
trolleys, planters, lamps and a rack. In the hall: check-in desks, belts,
seats and a kiosk. On the quay: bollards, lamps, benches, planters, racks and
a ticket kiosk. On the ferry jetty: rails, bollards, a lamp and a shelter. In
VivoCity's court: planters, benches, a kiosk, a cart, seat walls and royal
palms in round planters. Under the pergola: café tables and planters. On the
promenade: the playground, the seat tiers, palms, lamps, benches, racks and a
map board. On the boardwalk: rails, planters, two shelter pods and lamps. At
the drop-off: queue rails, planters, a bench, a rack and lamps. At the taxi
stand: the shelter, a queue rail, two taxis, racks and a bench. On the mall's
forecourt: the station's entrance, racks, planters and a bench. At St James:
planters, a bench, racks, lamps and café tables. On the lawn: flags, seat walls
and benches. On the wharf: the gatehouse, a fence, the gantries' legs, landed
boxes, the container rows, crates and lamps. At the foot of Mount Faber's
stair: the trail's name wall, a bench and a rack. In the food centre: the
stalls, stone tables, a tray rack and a drinks stall. In the interchange:
three buses, queue rails, a ticket office and a route board. At the
Distripark: trailers, containers, crates and a gatehouse. Under every block: a
bench and a notice board, under the longer ones a bicycle rack, a shop, and
stone tables, letterboxes and a bin point (`street-prop-sites.ts`). On the
roads: nine bus stops and trees in the verges.

New planting is from the species kits: rain tree, yellow rain tree, tembusu,
young jelutong, jelawai jaha, and royal, coconut and sealing wax palms. The
legacy box-and-blob trees are gone, on Mount Faber's shoulder too.

## Arenas

Three. All are fought through the place with no match-only cover (LEVEL-DESIGN
principle 33).

- **Keppel wharf** (`harbour-gateway`, 4 v 4). The same id as before, redrawn
  with the ground: its barricades stood on what is now the gateway lawn and
  St James. The apron under the two gantries with the container ship
  alongside, the boxes landed between the gantries' legs, and the container
  yard: three columns of rows stacked one to three high, two lanes between
  them and a cross lane through the middle. One team starts inside the gate
  and the other at the yard's south end. Stations: the crane apron, the cross
  lane, the east stacks, in a row across the middle. The inspection canopy
  inside the gate comes down.

- **Cruise Centre** (`harbourfront-cruise`, 4 v 4). The forecourt between
  HarbourFront Centre and the departure hall, with its coaches, trolleys, a
  coach shelter and planters; the hall, shut at both ends by the customs block
  and the baggage hall and entered from its long sides, with check-in desks,
  belts and seats between its columns; and the cruise quay under the two
  gangways, with bollards, benches and planters beside the liner. One team
  starts at the hall's west end and the other at its east, so the fight is
  across the place and every ring is half way between them. Stations: the
  forecourt, the departure hall, the cruise quay. The coach shelter comes
  down.
- **VivoCity** (`harbourfront-vivocity`, 8 v 8). The mall, its court and
  galleries, the drop-off and the taxi stand. See
  [LARGE-MATCHES.md](LARGE-MATCHES.md).

### What the bots' matches showed

Bots have played all of them in tests; nobody has by hand beyond standing in
each as a player. The matches below were run on 2026-12-22 on a clean worktree
of the build, so with the bot code as committed (`arena-rules.ts`,
`fps-engine.ts` and `bot-routes.ts` last changed in `8e374acf`). Hardpoint
matches from seeds of their own, then as many again with the two teams' starts
swapped: three each way on the small arenas and six each way on the large one.

| Arena | As drawn | Swapped | Rings held |
| --- | --- | --- | --- |
| Keppel wharf | Bravo 2, a draw | Bravo 3, Alpha 0 | the crane apron three fifths, the cross lane about two thirds, the east stacks four fifths |
| Cruise Centre | Bravo 3, Alpha 0 | Bravo 3, Alpha 0 | the forecourt about two thirds, the departure hall four fifths, the cruise quay four fifths |
| VivoCity | Bravo 5, Alpha 1 | Bravo 6, Alpha 0 | the drop-off about half, the mall's court four fifths, the taxi stand three quarters |

Bravo wins most matches from either end on all three, so it is the factions'
weapons and not the ground, as every district since Kampong Glam has found.
Four things were changed because of what the matches and the checks showed.
The cruise centre's hall was first shut only at its west end, by the customs
block, and the team that started at its open east end won every match by two
hundred to a dozen from whichever side it was on; the hall is shut at both
ends now and entered from its long sides, with the same desks, belts and
seats either side of its middle. The large arena's two events first stood on
the southern team's side, a rain tree that fell along its start and a tent in
the court's south half, and the team that started in the north scored three
times what the southern one did; both events are on the line of rings now, a
coach bay matches the taxi stand north of its ring, and the losing team now
scores about sixty points a match from the north and fifty from the south,
over nine matches each way. (The six in the table were played with the
court's tent eight metres further east, where its posts shut the flight
across the court; with it where it stands, three more each way all went to
Bravo, with the rings held about as often.) The container
yard's first lanes were too narrow for a ring and its cross lane could be
seen down from end to end; it has three columns with wider lanes and a stack
left standing in the cross lane. The wharf arena's east edge was first a
metre from the district's own, where the district's edge scenery stands
where a barricade is looked for; it is four metres further in. The drop-off is the weakest
ring: it stands empty or contested about half the time, with two cars under
its roof for cover. Bots-only Team Deathmatch, first two minutes, four matches
an arena each way: the first kill came between twelve and twenty-four seconds in
and every bot had fired.


## Research and provenance

`scene.userData.referenceFeatures` is unchanged, and both features are still
built: VivoCity's pale vertical balcony rails and its white colonnade and
pergola over the restaurant frontage (the October 2017 waterfront view), on the
mall's waterfront face. The rebuild adds no reference feature and makes no
claim that the shore, the marina, the towers, the cable car, the mall's plan,
the cruise centre, the mosque, St James Power Station, the wharf or the flats
match a survey or a photograph. They are named here as places in a compressed
district, drawn from general knowledge; none is a reviewed likeness. No
capture, model or audio request was made. Mount Faber's shoulder keeps the
public sources listed in `harbourfront-sentosa-ground.ts`. The September 2026
review's notes are in `docs/district-reviews/coast-east.md`.
